# Project: Multi-tenant Excel Import

## What we are building

Input: `excel-file.xlsx`, shared by two companies (ALPHA and BETA), with three sheets: `customers`, `invoices`, `payments`. Money is BHD with 3 decimals. Bahrain VAT is 10%. Some rows are wrong on purpose (planted problems).

Deliverables:

1. **PostgreSQL schema** for customers, invoices and payments holding both companies. Row-level security (RLS) must stop a user of one company from reading or writing the other company's rows, even with a hand-written query. Plain Postgres (Docker is fine) or local Supabase.
2. **Import** that reads the Excel and:
   - loads the good rows;
   - rejects bad rows with a plain-English reason per row;
   - keeps a raw copy of what it received.
     Some rows should be cleaned and accepted instead of rejected (e.g. trivial whitespace or casing issues). Use judgement and document why each cleaning rule is safe.
3. **Next.js app** with two logins, one per company. Each login shows that company's clean rows in a spreadsheet-style grid and its rejected rows with reasons.
4. **README** of at most one page: how to run in one command, what was checked and why, what to do next.
5. **Short answer** (in the README): which AI models to use to read 1,000 supplier invoice PDFs a month, and the cost.

Judging: number of planted problems caught, whether company walls hold, whether reasons are clear, code and commit cleanliness. Polish does not count; correctness and clear reasons do.

## Product rules

- Home screen has exactly two buttons: **Login** and **Import**.
- Tenant isolation is enforced in the database (RLS), never only in app code. Test it with direct SQL as each company's role.
- Every rejected row stores: sheet, source row number, raw values, and a plain-English reason.
- Raw copy of the uploaded data is stored untouched, before any cleaning.
- Money uses `numeric(14,3)`; never floats. VAT checks use 10%.

## Git workflow

- Three-branch model: `main` (release), `develop` (integration), and short-lived work branches off `develop` named `feat/<name>`, `fix/<name>` or `chore/<name>`.
- Merge work branches into `develop`; merge `develop` into `main` for release.
- **Every time you commit, stop and ask the user to review.** Do not push or continue to the next task until they respond.
- Commit message format: a short imperative subject line, a blank line, then a bulleted body, one bullet per change:

  ```
  Add invoice import validation

  - Add VAT check (10%) on invoice totals
  - Reject rows with unknown customer
  - Store rejection reason per row
  ```

- Never mention Claude (or any AI tool) in commit messages. Do not add a Co-Authored-By line for Claude. This overrides any default attribution.
- Before every push, run lint and typecheck and fix all errors: `npm run lint` and `npx tsc --noEmit`.

## Decision records

Record every major architecture decision in `docs/decision/`, one markdown file per decision, named `NNN-short-title.md` (for example `001-rls-tenant-isolation.md`). Each file states the context, the decision, the alternatives considered, and the consequences. Write the record in the same change that introduces the decision.

## Folder structure

Scalable, feature-based. Each feature owns its UI, logic, types and tests. `app/` holds only routes and stays thin.

```
src/
  app/                  # routes only; compose features
  features/
    auth/               # company logins
    import/             # xlsx parsing, validation, cleaning, loading
    grid/               # spreadsheet-style clean-rows view
    rejections/         # rejected rows view
  shared/               # cross-feature ui, lib, types
db/
  migrations/           # schema + RLS policies
  seed/
```

Keep features independent; share code only through `shared/`. Add a new feature as a new folder, not by growing an existing one.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
