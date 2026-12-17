-- Tie each company to the database login that belongs to it, and the two demo
-- companies themselves. RLS policies read db_role to decide who sees what.
alter table companies add column db_role text unique;

-- raw_rows can name a company that does not exist (for example GAMMA), so this
-- stays null for those rows and only the import login can see them.
alter table raw_rows add column company_id uuid references companies (id);

insert into companies (code, name, db_role) values
    ('ALPHA', 'Alpha Trading', 'alpha_user'),
    ('BETA', 'Beta Cafe', 'beta_user');
