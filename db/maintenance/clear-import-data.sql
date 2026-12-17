-- Removes everything an import loaded, so the same file can be imported again.
-- Keeps companies, users and sessions. Run from the repo root as the owner:
--   docker compose exec -T db psql -U postgres -d excel_import < db/maintenance/clear-import-data.sql
truncate payments, invoices, customers, rejected_rows, raw_rows, import_runs;
