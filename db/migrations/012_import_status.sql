-- Track whether an import finished. The raw copy is saved first and the rows
-- are loaded second, so a run can stop half way and must say so.
alter table import_runs
    add column status text not null default 'received'
        check (status in ('received', 'completed', 'failed')),
    add column error text;

-- The same file can be imported once. A failed run does not count, so it can be
-- retried. The index (not just a check in code) also stops two uploads of the
-- same file arriving at the same moment.
create unique index import_runs_one_per_file
    on import_runs (file_sha256) where status <> 'failed';

-- The import may only move a run to its final state, nothing else on the row.
grant update (status, error) on import_runs to import_admin;
create policy import_runs_import_update on import_runs
    for update to import_admin using (true) with check (true);
