-- Cadence: all-day planning (alarms and to-dos with reminders).

create table if not exists alarms (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade not null,
  label text not null,
  time time not null,
  days int[] not null default '{}', -- 0 = Sunday … 6; empty = one-off
  kind text check (kind in ('wake', 'training', 'hydration', 'recovery', 'sleep', 'custom')) default 'custom',
  enabled boolean default true,
  last_fired date,
  snooze_until timestamptz,
  created_at timestamptz default now()
);

create table if not exists todos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade not null,
  title text not null,
  date date not null,
  due_time time,
  remind boolean default false,
  done boolean default false,
  notified boolean default false,
  created_at timestamptz default now()
);

create index if not exists alarms_user on alarms(user_id);
create index if not exists todos_user_date on todos(user_id, date);

alter table alarms enable row level security;
alter table todos enable row level security;
create policy "own alarms" on alarms for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own todos" on todos for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
