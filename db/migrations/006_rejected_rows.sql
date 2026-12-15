-- Rows that were not loaded, each with a plain-English reason.
-- The raw values are in raw_rows; this table points at them.
create table rejected_rows (
    id bigint generated always as identity primary key,
    import_run_id uuid not null references import_runs (id),
    sheet text not null,
    row_number integer not null,
    -- Null when the row named a company that does not exist (for example GAMMA).
    company_id uuid references companies (id),
    reason text not null check (btrim(reason) <> ''),
    rejected_at timestamptz not null default now(),
    unique (import_run_id, sheet, row_number),
    foreign key (import_run_id, sheet, row_number)
        references raw_rows (import_run_id, sheet, row_number)
);
