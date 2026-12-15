-- Accepted customers. Rows that fail checks go to rejected_rows instead.
create table customers (
    company_id uuid not null references companies (id),
    customer_id text not null,
    customer_name text not null
        check (customer_name = btrim(customer_name) and customer_name <> ''),
    phone text not null check (phone ~ '^\+973 [0-9]{8}$'),
    created_on date not null,
    -- 'cleaned' means the value was fixed on the way in; clean_note says how.
    status text not null check (status in ('loaded', 'cleaned')),
    clean_note text,
    import_run_id uuid not null references import_runs (id),
    source_row integer not null,
    loaded_at timestamptz not null default now(),
    primary key (company_id, customer_id),
    check ((status = 'cleaned') = (clean_note is not null))
);
