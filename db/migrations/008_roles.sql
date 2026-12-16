-- One database login per company, plus one for the import.
-- The passwords are local demo values. Set real ones outside the repo
-- anywhere that is not a developer laptop.
-- None of these logins is a superuser or can bypass row-level security.
create role alpha_user login password 'alpha_demo'
    nosuperuser nocreatedb nocreaterole nobypassrls;
create role beta_user login password 'beta_demo'
    nosuperuser nocreatedb nocreaterole nobypassrls;
create role import_admin login password 'import_demo'
    nosuperuser nocreatedb nocreaterole nobypassrls;

revoke all on schema public from public;
grant usage on schema public to alpha_user, beta_user, import_admin;

-- Which company is the current login? Read from the login itself, never from a
-- setting the user could change. Runs with the caller's rights, so on
-- companies it only ever sees the caller's own row.
create schema app;
grant usage on schema app to alpha_user, beta_user, import_admin;

create function app.current_company_id() returns uuid
    language sql stable
    set search_path = public
    as $$ select id from companies where db_role = current_user $$;

revoke all on function app.current_company_id() from public;
grant execute on function app.current_company_id()
    to alpha_user, beta_user, import_admin;
