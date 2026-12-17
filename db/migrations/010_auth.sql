-- Sign-in data. Kept apart from the company data and readable by one login only,
-- so alpha_user and beta_user (the logins a company can hand-query) never see
-- password hashes or other people's sessions.
create table app_users (
    id            uuid primary key default gen_random_uuid(),
    company_id    uuid not null references companies (id),
    email         text not null check (email = lower(btrim(email)) and email <> ''),
    password_hash text not null,
    created_at    timestamptz not null default now(),
    unique (company_id, email)
);

-- id is the SHA-256 of the cookie value, not the value itself. A leaked copy
-- of this table cannot be turned back into a working cookie.
create table sessions (
    id         text primary key,
    user_id    uuid not null references app_users (id) on delete cascade,
    company_id uuid not null references companies (id),
    expires_at timestamptz not null,
    created_at timestamptz not null default now()
);
create index sessions_expires_at_idx on sessions (expires_at);

-- The only login that can touch the two tables above.
create role auth_reader login password 'auth_demo'
    nosuperuser nocreatedb nocreaterole nobypassrls;
grant usage on schema public to auth_reader;
grant select on app_users to auth_reader;
grant select, insert, delete on sessions to auth_reader;
grant select on companies to auth_reader;

alter table app_users enable row level security;
alter table app_users force row level security;
alter table sessions enable row level security;
alter table sessions force row level security;

create policy app_users_auth on app_users
    for select to auth_reader using (true);
create policy sessions_auth on sessions
    for all to auth_reader using (true) with check (true);
-- companies is already under row-level security; the sign-in login must be
-- able to look up which company a user belongs to.
create policy companies_auth on companies
    for select to auth_reader using (true);
