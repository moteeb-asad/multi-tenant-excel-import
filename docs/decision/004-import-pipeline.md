# 004. How the Excel import works

## Context

The workbook holds two companies and some rows that are wrong on purpose. The
import must load the good rows, reject the bad ones with a plain-English reason,
keep a raw copy of what it received, and clean only what is safe to clean. The
reviewer will upload the file from a public page, so the import must also cope
with the same file twice and with files that are not what they should be.

## Decision

- **A Route Handler** (`POST /api/import`), not a Server Action. Server Actions
  are capped at 1 MB by default; the limit here is 5 MB.
- **exceljs** reads the workbook. The `xlsx` package on npm has known
  vulnerabilities and is not used. exceljs reports advisories only through
  transitive packages (`glob` via `archiver`), which it uses when *writing* zip
  files. This code only reads, and rejects non-zip bytes before exceljs sees them.
- **Checks before parsing:** size at most 5 MB, `.xlsx` name, not empty, starts
  with the zip signature. After parsing: the three sheets and all expected
  columns exist (matched by header name, any order and case), and each sheet has
  at most 20,000 rows. Blank rows are skipped.
- **Pure rules.** Parsing, cleaning and validation are plain functions with no
  database access (`validate.ts`, `clean.ts`), tested with vitest. The database
  code (`load.ts`) only reads existing keys and writes results.
- **Runs as `import_admin`**, which can insert and read but not edit or delete.
- **Two steps.** (1) Save the file bytes and every row exactly as read
  (`import_runs`, `raw_rows`) and commit. (2) Validate, then save accepted rows,
  rejected rows and `status = 'completed'` in one transaction. If step 2 fails,
  nothing from it is kept, the run is marked `failed`, and the raw copy stays.
- **The same file once.** `import_runs.file_sha256` has a unique index for runs that
  are not `failed`. The app checks first for a friendly message; the index is what
  stops two uploads at the same instant. The user is told to clear the data first
  (`db/maintenance/clear-import-data.sql`) if they want to import it again.
- **A different file with overlapping rows.** Each row is checked against what is
  already loaded. A customer, invoice or payment that exists is rejected as
  "already imported", and a customer with the same name and phone as an existing
  one under a new ID is rejected as a probable duplicate. Nothing is overwritten.
- **All reasons are kept.** A row can fail several checks; every reason is
  stored, in plain English. Cross-row checks (duplicates, links, overpayment) run
  in sheet order, so an earlier row wins.

### What is cleaned (accepted, with a note saying what changed)

Only changes that cannot alter the meaning:

- Spaces around any text value are removed.
- Upper case for `company_code` and ids, lower case for the payment `method`
  ("alpha " is ALPHA, "Cash" is cash). Customer names keep their own case.
- Phone spacing: `+97335798914` or `+973 3579-8914` becomes `+973 35798914`.
  Anything that is not +973 and 8 digits is rejected, never guessed.
- Amounts stored as text in an obvious layout (`1200.500`, `1,200.500`) become
  numbers. `1.200,500` is ambiguous and is rejected.

Everything else is rejected. In particular dates are never guessed: a text date
such as `31/02/2026` is rejected because its day and month order is unknown.

### What is rejected

Unknown company; blank name; bad phone; customer, invoice or payment id seen
twice; same customer under two ids; dates that are not real or are in the
future (a due date may be in the future); due date before invoice date; currency
other than BHD; amounts that are zero, negative, text or have more than 3
decimals; VAT not 10% (half a fil of rounding either way is allowed, as three
real invoices sit exactly on a tie); total not equal to amount plus VAT; invoice
for a customer that is missing, rejected or not the company's own; payment with a
method that is not allowed, dated before its invoice, for a missing or foreign
invoice, or that would take the total paid above the invoice total.

### Reasons never reveal the other company

A reason is stored on a row and shown to that company. "Customer B-C005 was not
found among ALPHA's customers" is used both when the id does not exist and when it
belongs to BETA, so a company cannot learn what the other holds.

## Alternatives considered

- **One transaction for everything.** Simpler, but a failure would also lose the
  raw copy. Two steps keep the copy of what was received.
- **Reject a file with any error.** Would throw away good rows; the task asks to
  load the good ones.
- **Replace or update rows when a file is imported again.** Risky for money
  data and needs a delete grant. The reviewer is told to clear the data instead.
- **Detect duplicates only by file hash.** A re-saved file has different bytes, so
  row-level checks are needed as well.
- **Guess day/month order for text dates.** Not safe for invoices.

## Consequences

- A file is imported once per database state. Importing a changed file is safe
  but only new rows load; edits to existing rows are rejected as duplicates.
- A run left in `received` (server stopped mid-import) blocks that file until the
  data is cleared.
- Rows with the same name and phone under a new ID are rejected even if they are
  genuinely two customers. Judged the safer error for this data.
- The import page and API are public by design (see decision 003).
