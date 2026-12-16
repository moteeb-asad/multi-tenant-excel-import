# 001. Company walls live in Postgres

## Context

ALPHA and BETA share one database. A user of one company must never read or
write the other's rows, even with a hand-written SQL query. A check in the
application code alone cannot promise that: anyone who reaches the database
directly skips it.

## Decision

Row-level security (RLS) on every table, tied to the database login.

- One login per company (`alpha_user`, `beta_user`) and one for the import
  (`import_admin`). `companies.db_role` says which login belongs to which company.
- Policies compare a row's `company_id` to `app.current_company_id()`, which looks
  the company up from `current_user`. The company comes from who logged in, not
  from a setting the user can change.
- `USING` hides other companies' rows. `WITH CHECK` refuses a write that would put
  a row into another company.
- `FORCE ROW LEVEL SECURITY` is on, so the table owner obeys the policies too.
  The app never connects as the owner or as a superuser, who bypass RLS.
- Foreign keys include `company_id`, so an invoice cannot point at another
  company's customer and a payment cannot point at another company's invoice,
  even before RLS.
- Company logins get the fewest privileges that work: no delete, and no access to
  `import_runs`, which holds the uploaded file with both companies in it.
- `import_admin` can read and insert everywhere but cannot update or delete.

## Alternatives considered

- **A session setting such as `app.company_id`**, set by the app per request.
  Rejected: any user with SQL access can set it to the other company.
- **Supabase auth claims (`auth.jwt()`) in the policies.** Rejected: ties the
  schema to Supabase. Client data may move to a Gulf-hosted Postgres, and moving
  should be a copy, not a rebuild.
- **Filtering in application code only.** Rejected: nothing protects a direct
  query.

## Consequences

- The app must open connections as the signed-in company's login, so it needs a
  connection pool per company login.
- Passwords in `008_roles.sql` are demo values for local use. Real deployments
  must set their own outside the repo.
- Adding a company means adding a login and a `companies` row.
- `db/tests/rls.sql` proves the walls, and the README shows how to try it with a
  real login.
