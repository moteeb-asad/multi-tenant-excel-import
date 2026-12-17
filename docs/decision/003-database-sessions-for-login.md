# 003. Email and password login with database sessions

## Context

Each company needs its own login, and every page and request after that must act
as that company. The company walls (decision 001) depend on the server running
queries as the company's own database login, so the server must know, from
something the browser cannot forge, which company a request belongs to.

The task brief asks for two logins, one per company. The browser must not be
trusted with the company, the role or the database login.

## Decision

- **Email and password**, checked on the server in a Server Action.
- **Database sessions.** The cookie holds only a random 256-bit value. The
  `sessions` table stores its SHA-256 hash, the user, the company and an expiry.
  Everything else (company, database login) is looked up from the database on
  every request, never read from the cookie.
- **Lifetime: 8 hours**, fixed. It is not extended by activity.
- **Cookie:** `HttpOnly`, `SameSite=Lax`, path `/`, with an expiry. In production
  it is `Secure` and named `__Host-session`, which pins it to this host. Plain-http
  local development uses the name `session` because browsers refuse `__Host-`
  cookies without HTTPS.
- **Passwords:** scrypt from `node:crypto` (N=2^17, r=8, p=1, random 16-byte salt),
  compared with `timingSafeEqual`. The cost is stored with each hash so it can be
  raised later. An unknown email is hashed against a dummy value so timing does
  not reveal which emails exist, and every failure shows the same message.
- **Separate database login `auth_reader`** is the only login that can read
  `app_users` (password hashes) and `sessions`. `alpha_user`, `beta_user` and
  `import_admin` have no access to either table, so a hand-written query as a
  company cannot reach other people's hashes or sessions. `db/tests/auth.sql`
  proves it.
- **One connection pool per database login** (`src/shared/db/pools.ts`). After
  sign-in, company data is queried through the pool of the session's `db_role`,
  so row-level security applies to it.
- **Checks sit close to the data.** The company layout and the dashboard page each
  call `requireUser()`; layouts do not re-run on every navigation.

## Alternatives considered

- **Signed or encrypted cookie session (jose, iron-session).** Simpler and needs
  no table, but a stolen cookie works until it expires and cannot be revoked.
  Deleting the cookie in the browser does not end the session on the server.
  Rejected because logout must really end the session.
- **Argon2id.** OWASP's first choice. `crypto.argon2` exists on the Node version
  used here (v24.14.1) but I did not confirm which Node versions ship it, and the
  alternative is a native npm package. scrypt is on OWASP's list, is in every
  Node version, and needs no dependency.
- **A hardened `SECURITY DEFINER` function to check passwords** so company logins
  could call it. Works, but needs careful `search_path` handling. A separate login
  with its own two tables is simpler to reason about and to test.
- **Email one-time codes.** The full product asks for them; this task asks for two
  logins. Left for later.

## Consequences

- Every request that needs the user costs one indexed query. `cache()` keeps it to
  one per request.
- Logout and expiry take effect immediately, because the row is deleted or too old.
- No brute-force limit. Login attempts are not rate-limited, so a guesser is only
  slowed by the hash cost. Accepted on purpose: this is a test task with one
  reviewer and demo data. Add a limit before real use.
- The import page and `/api/import` need no login, on purpose, so the reviewer can
  upload the workbook without signing in. The import runs as the `import_admin`
  database login, which can only insert. Put it behind a login before real use.
- The demo passwords in the migrations are for local use only.
- A cookie named `__Host-session` is dropped by browsers over plain `http` in a
  production build (`next start`). Use HTTPS, or Chrome on `localhost`.

## Update: Docker Compose

The cookie's `Secure` flag (and the `__Host-` name that needs it) now follows `SESSION_COOKIE_SECURE` when it is set, and `NODE_ENV` otherwise. Docker Compose runs the production build on plain `http://localhost`, where a Secure cookie is not guaranteed to work in every browser (Safari refuses it), so Compose sets it to `false`. A real deployment leaves it unset and keeps `Secure`.
