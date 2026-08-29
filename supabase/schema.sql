-- Run this once in the Supabase SQL editor (or via `supabase db push`).

create table if not exists tasks (
  id bigint generated always as identity primary key,
  task_name text not null,
  owner_username text not null, -- Telegram @username, stored without the leading "@"
  deadline date not null,
  status text not null default 'Yet to start'
    check (status in ('Yet to start', 'Started', 'In Progress', 'Stuck', 'Cancelled', 'Done')),
  completion_note text, -- required when status = 'Done'
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_reminded_at timestamptz
);

create index if not exists tasks_status_idx on tasks (status);

-- Keep updated_at current on every change.
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists tasks_set_updated_at on tasks;
create trigger tasks_set_updated_at
  before update on tasks
  for each row
  execute function set_updated_at();
