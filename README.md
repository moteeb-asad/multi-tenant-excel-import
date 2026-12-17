# Multi-tenant Excel import

Two companies (ALPHA, BETA) share one workbook. The import loads good rows, rejects bad ones with a plain-English reason, and keeps a raw copy of the file. Each company signs in and sees only its own rows. Money is BHD, 3 decimals, stored as whole fils. VAT is 10%.

## Run it (Docker only, one command)

```bash
docker compose up --build    # database on localhost:5433, app on http://localhost:3000
```

1. Open `/import` (no login needed), choose the .xlsx (5 MB max), press Import.
2. Sign in at `/login`: `user@alpha.example` / `alpha` or `user@beta.example` / `beta`. Each sees its own clean rows and rejected rows with reasons.
3. Import the same file again? It is refused. To reload, clear first: `docker compose exec -T db psql -U postgres -d excel_import < db/maintenance/clear-import-data.sql`.

Start from scratch: `docker compose down -v`. Port taken? `APP_PORT=3100 POSTGRES_PORT=5434 docker compose up --build`. To work on the code: `docker compose up db`, then `npm install && npm run dev`. Unit tests: `npm test`.

## Company walls (enforced in Postgres)

Each company has its own database login and row-level security is forced on every table, so the walls hold for any hand-written query. Try it:

```bash
psql -h localhost -p 5433 -U alpha_user excel_import     # password: alpha_demo
# select * from invoices where invoice_no like 'B-%';    -> 0 rows
# insert into invoices ... as BETA                        -> violates row-level security policy
```

`beta_user` / `beta_demo` is the mirror. `import_admin` / `import_demo` can insert for both companies (the import uses it) but cannot delete. Company logins cannot read the uploaded file, delete, or see the users and sessions tables. Automated proof: `docker compose exec -T db psql -U postgres -d excel_import -v ON_ERROR_STOP=1 < db/tests/rls.sql` (also `auth.sql`). These are demo passwords for local use.

## What the import checks, and why

The raw file and every raw row are stored first, untouched.

| Check | Result | Why |
|---|---|---|
| Spaces, capitals in ids/method, phone spacing, amounts typed as text (`1,200.500`) | Cleaned, accepted, with a note | Meaning cannot change. |
| Unknown company (GAMMA), blank name, bad phone, impossible or future date, text date | Rejected | A guess would load wrong data. |
| Duplicate id, or same name and phone under a new id | Rejected | Loading twice doubles the money. |
| VAT not 10% (half a fil allowed), total wrong, not BHD, zero, negative, over 3 decimals | Rejected | Money is never fixed silently. |
| Due before invoice date, payment before invoice, payment above invoice total | Rejected | Cannot happen in that order. |
| Customer or invoice missing, or from the other company | Rejected, reason never names the other company | Each company links only to its own rows. |
| Same file twice, not .xlsx, over 5 MB, damaged, missing sheet or column | Refused, nothing stored | Protects the data and the server. |

Rule: clean only when the meaning is certain; when a human would have to guess, reject and say why. Real workbook result: 270 rows, 246 loaded, 1 cleaned, 23 rejected. Full rules: `docs/decision/`.

## What I would do next

1. Email one-time-code sign-in, the five roles, and rate limiting on sign-in.
2. Run the SQL wall tests in CI on every change.
3. Hosted Postgres with SSL, real passwords and a connection pooler (the demo passwords are for local use only).
4. Move large imports to a background job.

## Reading 1,000 supplier invoice PDFs a month

Use **Claude Haiku 5.5** (`claude-haiku-5-5`) first, with structured output so every invoice returns the same fields. Check in code that lines add up and VAT is 10%. Send failures and unclear scans to **Claude Sonnet 5.5** (`claude-sonnet-5-5`); anything still failing goes to a person.

Cost per 1,000 invoices, assuming 3,000 input and 500 output tokens each (list prices, Nov 2026):

| Plan | Cost |
|---|---|
| Haiku 5.5 only ($0.10 in / $0.50 out per 1M tokens) | about $0.55 |
| Haiku 5.5, then Sonnet 5.5 ($2 / $10) for the 10% that fail | about $1.65 |
| Sonnet 5.5 for all | about $11 |

So roughly **$2 a month**. Scanned PDFs use more tokens: measure a real sample first. The Batch API halves these prices.
