-- Row-level security on every table. FORCE makes the table owner obey the
-- policies too (a superuser still bypasses them, so the app never connects as one).
alter table companies enable row level security;
alter table companies force row level security;
alter table customers enable row level security;
alter table customers force row level security;
alter table invoices enable row level security;
alter table invoices force row level security;
alter table payments enable row level security;
alter table payments force row level security;
alter table rejected_rows enable row level security;
alter table rejected_rows force row level security;
alter table raw_rows enable row level security;
alter table raw_rows force row level security;
alter table import_runs enable row level security;
alter table import_runs force row level security;

-- Privileges: the least each login needs. Policies below narrow them to rows.
grant select on companies to alpha_user, beta_user, import_admin;
grant select, insert, update on customers, invoices, payments
    to alpha_user, beta_user;
grant select on rejected_rows, raw_rows to alpha_user, beta_user;
-- The import only adds rows. It never edits or deletes what it loaded.
grant select, insert on customers, invoices, payments, rejected_rows,
    raw_rows, import_runs to import_admin;

-- companies: a company login sees only its own row.
create policy companies_own on companies
    for select to alpha_user, beta_user
    using (db_role = current_user);
create policy companies_import on companies
    for select to import_admin using (true);

-- customers, invoices, payments: own company only, for reads and writes.
-- USING hides other rows. WITH CHECK refuses a write that would put a row
-- into another company, so a hand-written insert or update cannot cross over.
create policy customers_own on customers
    for all to alpha_user, beta_user
    using (company_id = (select app.current_company_id()))
    with check (company_id = (select app.current_company_id()));
create policy customers_import_read on customers
    for select to import_admin using (true);
create policy customers_import_write on customers
    for insert to import_admin with check (true);

create policy invoices_own on invoices
    for all to alpha_user, beta_user
    using (company_id = (select app.current_company_id()))
    with check (company_id = (select app.current_company_id()));
create policy invoices_import_read on invoices
    for select to import_admin using (true);
create policy invoices_import_write on invoices
    for insert to import_admin with check (true);

create policy payments_own on payments
    for all to alpha_user, beta_user
    using (company_id = (select app.current_company_id()))
    with check (company_id = (select app.current_company_id()));
create policy payments_import_read on payments
    for select to import_admin using (true);
create policy payments_import_write on payments
    for insert to import_admin with check (true);

-- rejected_rows and raw_rows: a company reads its own. Rows with no company
-- (company_id is null) match nobody, so only the import login sees them.
create policy rejected_rows_own on rejected_rows
    for select to alpha_user, beta_user
    using (company_id = (select app.current_company_id()));
create policy rejected_rows_import_read on rejected_rows
    for select to import_admin using (true);
create policy rejected_rows_import_write on rejected_rows
    for insert to import_admin with check (true);

create policy raw_rows_own on raw_rows
    for select to alpha_user, beta_user
    using (company_id = (select app.current_company_id()));
create policy raw_rows_import_read on raw_rows
    for select to import_admin using (true);
create policy raw_rows_import_write on raw_rows
    for insert to import_admin with check (true);

-- import_runs holds the uploaded file with both companies in it. Company
-- logins have no privilege on it at all; only the import login does.
create policy import_runs_import_read on import_runs
    for select to import_admin using (true);
create policy import_runs_import_write on import_runs
    for insert to import_admin with check (true);
