# Multi-tenant Excel import

Two companies (ALPHA and BETA) share one workbook. The import loads the good rows, rejects the bad ones with a plain-English reason, and keeps a raw copy of what it received. Each company signs in and sees only its own rows. Money is BHD with 3 decimals; Bahrain VAT is 10%.

**Status:** the four screens (main, login, import, dashboard) are built with sample data. Postgres, row-level security, the real import and sign-in are not built yet. Sections marked *(planned)* describe what will be true when they land, and are updated as each part ships.

## Run it

```bash
docker compose up        # (planned) Postgres + app, schema and demo data included
```

Today, the UI only: `npm install && npm run dev`, then open http://localhost:3000.

## Company walls (planned)

The wall is in Postgres, not in the page. Each company has its own database login (`alpha_user`, `beta_user`). Row-level security is forced on every table, with `USING` and `WITH CHECK` policies, and the app never connects as the table owner. To test it by hand:

```bash
docker compose exec db psql -U alpha_user   # then try: select * from invoices where company = 'BETA';
```

It must return nothing, and any insert or update for BETA must be refused. The import runs under a separate admin login, because it writes both companies. SQL tests for this live in `db/tests/`.

## What the import checks, and why (planned)

The raw file is stored exactly as received before anything else happens.

| Check | Outcome | Why |
|---|---|---|
| Spaces, capitals, numbers stored as text with commas | Cleaned and accepted | No information changes. The "Why" column says what was done. |
| Phone is not +973 with 8 digits | Rejected | Guessing a number would put wrong data in. |
| Duplicate customer or payment (same name and phone, or same id) | Rejected | Loading it twice would double the money. |
| Invoice dated in the future | Rejected | Cannot be a real invoice yet. |
| VAT is not exactly 10% of the amount, or the total does not add up | Rejected | Money rows are never "fixed" silently. |
| Payment is zero or negative, or the method is not accepted | Rejected | Not a valid payment. |
| Payment dated before its invoice | Rejected | Cannot be paid before it exists. |
| Payment points at a missing invoice, or at another company's invoice | Rejected | Each company's rows only link to its own. The reason never reveals the other company's data. |

Rule of thumb: clean only when the meaning is certain. When a human would have to guess, reject and say why.

## What I would do next

1. Finish the database, RLS and the real import, then replace the sample data in the UI.
2. Real sign-in tied to the company database login.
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
