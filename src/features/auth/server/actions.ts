"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getPool } from "@/shared/db/pools";
import { ROUTES } from "@/shared/lib/routes";
import { LoginSchema } from "../schema";
import type { LoginState } from "../types";
import { DUMMY_HASH, verifyPassword } from "./password";
import { createSession, destroySession } from "./session";

// One message for every credential failure, so the response never says which
// part was wrong.
const BAD_LOGIN = "Email or password is wrong for this company.";

export async function login(
  _previous: LoginState | undefined,
  formData: FormData,
): Promise<LoginState> {
  const parsed = LoginSchema.safeParse({
    company: formData.get("company"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    const { fieldErrors } = z.flattenError(parsed.error);
    const email = formData.get("email");
    return {
      error: fieldErrors.company?.[0],
      fieldErrors: {
        email: fieldErrors.email?.[0],
        password: fieldErrors.password?.[0],
      },
      company: String(formData.get("company") ?? ""),
      email: typeof email === "string" ? email : "",
    };
  }

  const { company, email, password } = parsed.data;
  const kept = { company, email };

  const { rows } = await getPool("auth_reader").query<{
    id: string;
    company_id: string;
    password_hash: string;
  }>(
    `select u.id, u.company_id, u.password_hash
       from app_users u
       join companies c on c.id = u.company_id
      where c.code = $1 and u.email = $2`,
    [company, email],
  );
  const user = rows[0];

  // Always hash once, even for an unknown email, so timing does not leak it.
  const valid = await verifyPassword(password, user?.password_hash ?? DUMMY_HASH);
  if (!user || !valid) return { error: BAD_LOGIN, ...kept };

  await createSession(user.id, user.company_id);
  redirect(ROUTES.dashboard);
}

export async function logout(): Promise<void> {
  await destroySession();
  redirect(ROUTES.login);
}
