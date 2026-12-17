-- Proves the company walls. Run from the repo root:
--   docker compose exec -T db psql -U postgres -d excel_import -v ON_ERROR_STOP=1 < db/tests/rls.sql
-- It stops at the first failure. Everything runs in one transaction that is
-- rolled back at the end, so it leaves no data behind.
\set ON_ERROR_STOP on
begin;

-- The checks count rows, so start from empty tables. The rollback at the end
-- puts any data that was there back.
truncate payments, invoices, customers, rejected_rows, raw_rows, import_runs;

-- Fixtures, created as the owner (a superuser is not held to row-level security).
insert into import_runs (id, file_name, file_size_bytes, file_sha256, file_bytes)
values ('00000000-0000-0000-0000-000000000001', 'test.xlsx', 1, 'x', '\x00');

insert into customers (company_id, customer_id, customer_name, phone, created_on, status, import_run_id, source_row)
select id, code || '-C001', code || ' Customer W.L.L.', '+973 35798914', '2025-01-01', 'loaded',
       '00000000-0000-0000-0000-000000000001', 2
from companies;

insert into invoices (company_id, invoice_no, customer_id, invoice_date, due_date, amount_ex_vat_fils, vat_fils, total_fils, currency, status, import_run_id, source_row)
select id, code || '-INV-1', code || '-C001', '2026-01-01', '2026-01-31', 100000, 10000, 110000, 'BHD', 'loaded',
       '00000000-0000-0000-0000-000000000001', 2
from companies;

insert into payments (company_id, payment_id, invoice_no, paid_on, amount_fils, method, status, import_run_id, source_row)
select id, code || '-PAY-1', code || '-INV-1', '2026-01-05', 50000, 'cash', 'loaded',
       '00000000-0000-0000-0000-000000000001', 2
from companies;

insert into raw_rows (import_run_id, sheet, row_number, company_code, company_id, cells)
select '00000000-0000-0000-0000-000000000001', 'customers', 9 + (row_number() over (order by code))::int, code, id, '{}' from companies;
insert into raw_rows (import_run_id, sheet, row_number, company_code, company_id, cells)
values ('00000000-0000-0000-0000-000000000001', 'customers', 20, 'GAMMA', null, '{}');

insert into rejected_rows (import_run_id, sheet, row_number, company_id, reason)
select '00000000-0000-0000-0000-000000000001', 'customers', 9 + (row_number() over (order by code))::int, id, 'Test reason for ' || code from companies;
insert into rejected_rows (import_run_id, sheet, row_number, company_id, reason)
values ('00000000-0000-0000-0000-000000000001', 'customers', 20, null, 'Company GAMMA does not exist.');

-- Readable by every login, so the tests can name the other company's id.
select set_config('test.alpha_id', (select id::text from companies where code = 'ALPHA'), true);
select set_config('test.beta_id', (select id::text from companies where code = 'BETA'), true);

\echo === alpha_user
set local role alpha_user;
do $$
declare n int;
begin
    select count(*) into n from customers;
    if n <> 1 then raise exception 'FAIL: alpha sees % customers, expected 1', n; end if;
    select count(*) into n from invoices;
    if n <> 1 then raise exception 'FAIL: alpha sees % invoices, expected 1', n; end if;
    select count(*) into n from payments;
    if n <> 1 then raise exception 'FAIL: alpha sees % payments, expected 1', n; end if;
    raise notice 'PASS: alpha reads only its own customers, invoices and payments';

    -- The hand-written queries Qasim described.
    select count(*) into n from invoices where company_id = current_setting('test.beta_id')::uuid;
    if n <> 0 then raise exception 'FAIL: alpha read % BETA invoices by company_id', n; end if;
    select count(*) into n from invoices where invoice_no like 'BETA-%';
    if n <> 0 then raise exception 'FAIL: alpha read % BETA invoices by number', n; end if;
    select count(*) into n from payments where payment_id like 'BETA-%';
    if n <> 0 then raise exception 'FAIL: alpha read % BETA payments', n; end if;
    raise notice 'PASS: a query for BETA rows returns nothing';

    select count(*) into n from companies;
    if n <> 1 then raise exception 'FAIL: alpha sees % companies, expected 1', n; end if;
    select count(*) into n from raw_rows;
    if n <> 1 then raise exception 'FAIL: alpha sees % raw rows, expected 1', n; end if;
    select count(*) into n from rejected_rows;
    if n <> 1 then raise exception 'FAIL: alpha sees % rejected rows, expected 1', n; end if;
    raise notice 'PASS: alpha sees only its own company, raw rows and rejected rows';

    -- Changing a setting does not change the company.
    perform set_config('app.company_id', current_setting('test.beta_id'), true);
    select count(*) into n from invoices where company_id = current_setting('test.beta_id')::uuid;
    if n <> 0 then raise exception 'FAIL: a session setting switched the company'; end if;
    raise notice 'PASS: setting app.company_id does not switch company';
end $$;

do $$
declare n int;
begin
    -- Write into BETA: refused by row-level security.
    begin
        insert into invoices (company_id, invoice_no, customer_id, invoice_date, due_date, amount_ex_vat_fils, vat_fils, total_fils, currency, status, import_run_id, source_row)
        values (current_setting('test.beta_id')::uuid, 'BETA-INV-X', 'BETA-C001', '2026-01-01', '2026-01-31', 100000, 10000, 110000, 'BHD', 'loaded', '00000000-0000-0000-0000-000000000001', 3);
        raise exception 'FAIL: alpha inserted an invoice into BETA';
    exception when insufficient_privilege then
        raise notice 'PASS: insert into BETA is refused';
    end;

    -- Edit a BETA row: it is invisible, so nothing is touched.
    update invoices set total_fils = 1 where company_id = current_setting('test.beta_id')::uuid;
    get diagnostics n = row_count;
    if n <> 0 then raise exception 'FAIL: alpha updated % BETA invoices', n; end if;
    raise notice 'PASS: update of BETA rows touches nothing';

    -- Hand an own row over to BETA: refused.
    begin
        update invoices set company_id = current_setting('test.beta_id')::uuid;
        raise exception 'FAIL: alpha moved an invoice into BETA';
    exception when insufficient_privilege then
        raise notice 'PASS: moving a row into BETA is refused';
    end;

    -- No delete privilege at all.
    begin
        delete from invoices;
        raise exception 'FAIL: alpha deleted invoices';
    exception when insufficient_privilege then
        raise notice 'PASS: delete is refused';
    end;

    -- Tables a company must never touch.
    begin
        perform 1 from import_runs;
        raise exception 'FAIL: alpha read import_runs';
    exception when insufficient_privilege then
        raise notice 'PASS: the uploaded file (import_runs) is not readable';
    end;
end $$;
-- Not tested here: switching to another login. This script is a superuser
-- session using SET ROLE, which may switch to any role. A real alpha_user
-- login cannot; see "Try it by hand" in the README.

\echo === beta_user
reset role;
set local role beta_user;
do $$
declare n int;
begin
    select count(*) into n from customers;
    if n <> 1 then raise exception 'FAIL: beta sees % customers, expected 1', n; end if;
    select count(*) into n from invoices where invoice_no like 'ALPHA-%';
    if n <> 0 then raise exception 'FAIL: beta read % ALPHA invoices', n; end if;
    select count(*) into n from rejected_rows where reason like '%ALPHA%';
    if n <> 0 then raise exception 'FAIL: beta read ALPHA rejected rows'; end if;
    raise notice 'PASS: beta reads only its own rows';
    begin
        insert into payments (company_id, payment_id, invoice_no, paid_on, amount_fils, method, status, import_run_id, source_row)
        values (current_setting('test.alpha_id')::uuid, 'ALPHA-PAY-X', 'ALPHA-INV-1', '2026-01-05', 1000, 'cash', 'loaded', '00000000-0000-0000-0000-000000000001', 3);
        raise exception 'FAIL: beta inserted a payment into ALPHA';
    exception when insufficient_privilege then
        raise notice 'PASS: insert into ALPHA is refused';
    end;
end $$;

\echo === import_admin
reset role;
set local role import_admin;
do $$
declare n int;
begin
    select count(*) into n from customers;
    if n <> 2 then raise exception 'FAIL: import sees % customers, expected 2', n; end if;
    select count(*) into n from raw_rows;
    if n <> 3 then raise exception 'FAIL: import sees % raw rows, expected 3', n; end if;
    select count(*) into n from rejected_rows where company_id is null;
    if n <> 1 then raise exception 'FAIL: import cannot see the rejected row with no company'; end if;
    select count(*) into n from import_runs;
    if n <> 1 then raise exception 'FAIL: import cannot read import_runs'; end if;
    raise notice 'PASS: import reads both companies and the rows with no company';
    begin
        update invoices set total_fils = 1;
        raise exception 'FAIL: import edited loaded invoices';
    exception when insufficient_privilege then
        raise notice 'PASS: import cannot edit what it loaded';
    end;
    begin
        delete from customers;
        raise exception 'FAIL: import deleted customers';
    exception when insufficient_privilege then
        raise notice 'PASS: import cannot delete';
    end;
end $$;

reset role;
rollback;
\echo ALL RLS TESTS PASSED
