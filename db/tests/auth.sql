-- Proves the sign-in tables are walled off. Run from the repo root:
--   docker compose exec -T db psql -U postgres -d excel_import -v ON_ERROR_STOP=1 < db/tests/auth.sql
-- Stops at the first failure. One transaction, rolled back at the end.
\set ON_ERROR_STOP on
begin;

insert into sessions (id, user_id, company_id, expires_at)
select 'test-session', u.id, u.company_id, now() + interval '1 hour'
from app_users u join companies c on c.id = u.company_id where c.code = 'ALPHA';

-- A company login can read its own company's data but never the sign-in tables.
do $$
declare
    login text;
    n int;
begin
    foreach login in array array['alpha_user', 'beta_user', 'import_admin'] loop
        execute format('set local role %I', login);
        begin
            perform count(*) from app_users;
            raise exception 'FAIL: % read app_users', login;
        exception when insufficient_privilege then
            null;
        end;
        begin
            perform count(*) from sessions;
            raise exception 'FAIL: % read sessions', login;
        exception when insufficient_privilege then
            null;
        end;
        begin
            insert into sessions (id, user_id, company_id, expires_at)
            select 'forged', id, company_id, now() + interval '1 day' from app_users;
            raise exception 'FAIL: % forged a session', login;
        exception when insufficient_privilege then
            null;
        end;
        reset role;
    end loop;
    raise notice 'PASS: company and import logins cannot read app_users or sessions, or forge a session';
end $$;

-- The sign-in login can do its job...
set local role auth_reader;
do $$
declare n int;
begin
    select count(*) into n from app_users;
    if n < 2 then raise exception 'FAIL: auth_reader sees % users', n; end if;
    select count(*) into n from sessions where id = 'test-session';
    if n <> 1 then raise exception 'FAIL: auth_reader cannot see sessions'; end if;
    delete from sessions where id = 'test-session';
    raise notice 'PASS: auth_reader reads users and manages sessions';

    -- ...and nothing else: no company data, no password changes.
    begin
        perform count(*) from invoices;
        raise exception 'FAIL: auth_reader read invoices';
    exception when insufficient_privilege then
        null;
    end;
    begin
        perform count(*) from customers;
        raise exception 'FAIL: auth_reader read customers';
    exception when insufficient_privilege then
        null;
    end;
    begin
        update app_users set password_hash = 'x';
        raise exception 'FAIL: auth_reader changed a password hash';
    exception when insufficient_privilege then
        null;
    end;
    begin
        update sessions set expires_at = now() + interval '10 years';
        raise exception 'FAIL: auth_reader extended a session';
    exception when insufficient_privilege then
        null;
    end;
    raise notice 'PASS: auth_reader cannot read company data or edit users and sessions';
end $$;

reset role;
rollback;
\echo ALL AUTH TESTS PASSED
