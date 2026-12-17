-- The tenants. Every business table carries company_id pointing here.
create table companies (
    id uuid primary key default gen_random_uuid(),
    code text not null unique check (code ~ '^[A-Z]+$'),
    name text not null,
    created_at timestamptz not null default now()
);
