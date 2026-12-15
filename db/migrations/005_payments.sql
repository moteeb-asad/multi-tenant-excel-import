create table payments (
    company_id uuid not null references companies (id),
    payment_id text not null,
    invoice_no text not null,
    paid_on date not null,
    amount_fils bigint not null check (amount_fils > 0),
    method text not null
        check (method in ('cash', 'card', 'bank transfer', 'benefit pay')),
    status text not null check (status in ('loaded', 'cleaned')),
    clean_note text,
    import_run_id uuid not null references import_runs (id),
    source_row integer not null,
    loaded_at timestamptz not null default now(),
    primary key (company_id, payment_id),
    -- The invoice must belong to the same company as the payment.
    foreign key (company_id, invoice_no)
        references invoices (company_id, invoice_no),
    check ((status = 'cleaned') = (clean_note is not null))
);
