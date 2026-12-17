-- Money is stored in whole fils (1 BHD = 1000 fils) as integers, never floats.
create table invoices (
    company_id uuid not null references companies (id),
    invoice_no text not null,
    customer_id text not null,
    invoice_date date not null,
    due_date date not null,
    amount_ex_vat_fils bigint not null check (amount_ex_vat_fils > 0),
    vat_fils bigint not null check (vat_fils > 0),
    total_fils bigint not null,
    currency text not null check (currency = 'BHD'),
    status text not null check (status in ('loaded', 'cleaned')),
    clean_note text,
    import_run_id uuid not null references import_runs (id),
    source_row integer not null,
    loaded_at timestamptz not null default now(),
    primary key (company_id, invoice_no),
    -- The customer must belong to the same company as the invoice.
    foreign key (company_id, customer_id)
        references customers (company_id, customer_id),
    check (due_date >= invoice_date),
    check (total_fils = amount_ex_vat_fils + vat_fils),
    -- Bahrain VAT is 10%: within half a fil of the exact figure, so a tie
    -- rounded either way still passes.
    check (abs(vat_fils * 10 - amount_ex_vat_fils) <= 5),
    check ((status = 'cleaned') = (clean_note is not null))
);
