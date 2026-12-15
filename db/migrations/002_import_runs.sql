-- One row per uploaded file. The file itself is kept byte for byte as received.
create table import_runs (
    id uuid primary key default gen_random_uuid(),
    file_name text not null,
    file_size_bytes integer not null check (file_size_bytes >= 0),
    file_sha256 text not null,
    file_bytes bytea not null,
    uploaded_at timestamptz not null default now()
);

-- Every row of every sheet exactly as it was read, before any cleaning.
-- company_code is kept as text because it can be wrong (for example GAMMA).
create table raw_rows (
    id bigint generated always as identity primary key,
    import_run_id uuid not null references import_runs (id),
    sheet text not null check (sheet in ('customers', 'invoices', 'payments')),
    row_number integer not null check (row_number >= 2),
    company_code text,
    cells jsonb not null,
    unique (import_run_id, sheet, row_number)
);
