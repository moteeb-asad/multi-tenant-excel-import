import "server-only";
import { Pool } from "pg";

// One pool per database login. A company's queries always run as that
// company's own login, so Postgres row-level security applies to them.
export type DbLogin = "auth_reader" | "alpha_user" | "beta_user" | "import_admin";

const DEMO_PASSWORDS: Record<DbLogin, string> = {
  auth_reader: "auth_demo",
  alpha_user: "alpha_demo",
  beta_user: "beta_demo",
  import_admin: "import_demo",
};

export function isDbLogin(value: string): value is DbLogin {
  return Object.hasOwn(DEMO_PASSWORDS, value);
}

// Kept on globalThis so dev hot reloads reuse pools instead of opening more.
const globalForPools = globalThis as unknown as {
  dbPools?: Partial<Record<DbLogin, Pool>>;
};

export function getPool(login: DbLogin): Pool {
  const pools = (globalForPools.dbPools ??= {});
  return (pools[login] ??= new Pool({
    host: process.env.POSTGRES_HOST ?? "localhost",
    port: Number(process.env.POSTGRES_PORT ?? 5433),
    database: process.env.POSTGRES_DB ?? "excel_import",
    user: login,
    password:
      process.env[`${login.toUpperCase()}_PASSWORD`] ?? DEMO_PASSWORDS[login],
    max: 5,
  }));
}
