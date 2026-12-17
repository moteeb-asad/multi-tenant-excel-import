import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getPool, isDbLogin, type DbLogin } from "@/shared/db/pools";
import { ROUTES } from "@/shared/lib/routes";
import type { Company } from "../types";

export const SESSION_HOURS = 8;

// "__Host-" pins the cookie to this host and the root path, but browsers only
// accept it over HTTPS. Plain-http local development uses a normal name.
// Docker Compose runs the production build on plain http://localhost, so it
// sets SESSION_COOKIE_SECURE=false. Any real deployment keeps the default.
const USE_SECURE_COOKIE =
  process.env.SESSION_COOKIE_SECURE !== undefined
    ? process.env.SESSION_COOKIE_SECURE === "true"
    : process.env.NODE_ENV === "production";
const COOKIE_NAME = USE_SECURE_COOKIE ? "__Host-session" : "session";

export type CurrentUser = {
  userId: string;
  email: string;
  companyId: string;
  companyCode: Company;
  companyName: string;
  dbLogin: DbLogin;
};

// The database stores only this hash. A copy of the table cannot be turned
// back into a cookie that works.
function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSession(
  userId: string,
  companyId: string,
): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_HOURS * 60 * 60 * 1000);

  const pool = getPool("auth_reader");
  // Expired rows are removed here, so the table does not grow forever.
  await pool.query("delete from sessions where expires_at < now()");
  await pool.query(
    "insert into sessions (id, user_id, company_id, expires_at) values ($1, $2, $3, $4)",
    [hashToken(token), userId, companyId, expiresAt],
  );

  (await cookies()).set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: USE_SECURE_COOKIE,
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

// Looks the cookie up in the database on every request, so a deleted or
// expired session stops working at once. cache() runs it once per request.
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return null;

  const { rows } = await getPool("auth_reader").query<{
    user_id: string;
    email: string;
    company_id: string;
    code: Company;
    name: string;
    db_role: string;
  }>(
    `select u.id as user_id, u.email, c.id as company_id, c.code, c.name, c.db_role
       from sessions s
       join app_users u on u.id = s.user_id
       join companies c on c.id = s.company_id
      where s.id = $1 and s.expires_at > now()`,
    [hashToken(token)],
  );
  const row = rows[0];
  if (!row || !isDbLogin(row.db_role)) return null;

  return {
    userId: row.user_id,
    email: row.email,
    companyId: row.company_id,
    companyCode: row.code,
    companyName: row.name,
    dbLogin: row.db_role,
  };
});

// For pages and actions that need a signed-in user. Call it close to the
// data, not only in the layout: layouts do not re-run on every navigation.
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(ROUTES.login);
  return user;
}

// Ends the session on the server, so a copied cookie stops working too.
export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (token) {
    await getPool("auth_reader").query("delete from sessions where id = $1", [
      hashToken(token),
    ]);
  }
  cookieStore.delete(COOKIE_NAME);
}
