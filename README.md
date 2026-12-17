# Multi-tenant Excel import

Two companies (ALPHA and BETA) share one workbook. The import loads the good rows, rejects the bad ones with a plain-English reason, and keeps a raw copy of what it received. Each company signs in and sees only its own rows. Money is BHD with 3 decimals; Bahrain VAT is 10%.

**Status:** main, login, import and sign-in work. The dashboard still shows sample rows until it is connected to the database.

## Run it

```bash
docker compose up        # Postgres 17 on localhost:5433, schema and company walls included
```

The schema is applied on the first start only. To start again from scratch: `docker compose down -v`. The web app (`npm install && npm run dev`, then http://localhost:3000) shows sample rows for now. Sign in at /login with `user@alpha.example` / `alpha` (ALPHA) or `user@beta.example` / `beta` (BETA). Sessions last 8 hours and live in Postgres (`docs/decision/003-database-sessions-for-login.md`). Test them with `docker compose exec -T db psql -U postgres -d excel_import -v ON_ERROR_STOP=1 < db/tests/auth.sql`. *(One command for both is planned.)*

**Import:** open `/import`, choose the .xlsx (5 MB max) and press Import. The same file can be imported once. To import it again, clear the loaded data first: `docker compose exec -T db psql -U postgres -d excel_import < db/maintenance/clear-import-data.sql`. Run the rule tests with `npm test`.

## Company walls

The wall is in Postgres, not in the page. Each company has its own database login, and row-level security is forced on every table. A company login can read and write its own rows only, cannot delete, and cannot read the uploaded file. Details: `docs/decision/001-company-walls-in-postgres.md`.

Prove it with the SQL tests (14 checks, stops at the first failure):

```bash
docker compose exec -T db psql -U postgres -d excel_import -v ON_ERROR_STOP=1 < db/tests/rls.sql
```

Or try it by hand, as a real login (any client works: host `localhost`, port `5433`, database `excel_import`):

| Login | Password | Sees |
|---|---|---|
| `alpha_user` | `alpha_demo` | ALPHA rows only |
| `beta_user` | `beta_demo` | BETA rows only |
| `import_admin` | `import_demo` | everything, insert only (used by the import) |

```bash
psql -h localhost -p 5433 -U alpha_user excel_import
# select * from invoices where invoice_no like 'B-%';   -> 0 rows
# insert into invoices ... for BETA                      -> violates row-level security policy
```

These are demo passwords for local use only.

## What the import checks, and why

The raw file is stored exactly as received before anything else happens.

| Check | Outcome | Why |
|---|---|---|
| Extra spaces, capitals in codes/ids/method, phone spacing, amounts typed as text like "1,200.500" | Cleaned and accepted, with a note | Meaning cannot change. The note says what was done. |
| Unknown company, blank name, phone not +973 and 8 digits | Rejected | Guessing would put wrong data in. |
| Same id twice, or same name and phone under a new id | Rejected | Loading it twice would double the money. |
| Date not real (`31/02/2026`) or in the future | Rejected | Day and month order cannot be guessed. |
| Due date before invoice date; payment before its invoice | Rejected | Cannot happen in that order. |
| VAT not 10% (half a fil of rounding allowed), total not amount plus VAT, currency not BHD, zero or negative or more than 3 decimals | Rejected | Money rows are never fixed silently. |
| Invoice or payment links to a missing, rejected or other company's customer or invoice | Rejected | Each company only links to its own rows. The reason does not reveal the other company. |
| Payment method not allowed, or payment would exceed the invoice total | Rejected | Not a valid payment. |
| Same file again | Refused, nothing changes | Matched by SHA-256 of the file. |
| Not .xlsx, over 5 MB, empty, damaged, missing sheet or column | Refused with a message | Nothing is stored. |

Full list and the reasons for each rule: `docs/decision/004-import-pipeline.md`.

Rule of thumb: clean only when the meaning is certain. When a human would have to guess, reject and say why.

## What I would do next

1. Finish the database, RLS and the real import, then replace the sample data in the UI.
2. Rate-limit sign-in attempts and add email one-time codes.
3. Run the RLS tests in CI, and add import tests for every rule above.
4. Move the import to a background job for large files.

## Reading 1,000 supplier invoices (PDFs) a month

Use **Claude Haiku 5.5** (`claude-haiku-5-5`) as the first pass, with structured output so every invoice returns the same fields. Check the result in code: line items add up and VAT is 10%. Send only the invoices that fail the check, or that are scanned and unclear, to **Claude Sonnet 5.5** (`claude-sonnet-5-5`). Anything still failing goes to a person.

Cost, assuming about 3,000 input tokens and 500 output tokens per invoice (list prices, Nov 2026):

| Plan | Per 1,000 invoices |
|---|---|
| Haiku 5.5 only ($0.10 in / $0.50 out per 1M tokens) | about $0.55 |
| Haiku 5.5, then Sonnet 5.5 for the 10% that fail ($2 in / $10 out) | about $1.65 |
| Sonnet 5.5 for all | about $11 |
| Opus 5.5 for all ($4 in / $20 out) | about $22 |

So roughly **$2 a month**, and under $25 even with the most expensive model. Scanned PDFs use more tokens than text PDFs, so measure a real sample with the token-counting endpoint before committing. The Batch API halves these prices when results are not needed straight away.
