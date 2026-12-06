-- Cadence Athlete OS: initial schema (SPEC.md §4) with row-level security.

-- 1. Athlete profile & identity anchor
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  primary_sport text,
  affirmation_text text,
  affirmation_image_url text,
  created_at timestamptz default now()
);

-- 2. Morning readiness check-ins (Hooper Index)
create table if not exists daily_checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade not null,
  date date not null,
  sleep_hours numeric(3,1),
  sleep_quality int check (sleep_quality between 1 and 7),
  stress int check (stress between 1 and 7),
  fatigue int check (fatigue between 1 and 7),
  soreness int check (soreness between 1 and 7),
  hooper_total int generated always as (sleep_quality + stress + fatigue + soreness) stored,
  mood_note text,
  created_at timestamptz default now(),
  unique(user_id, date)
);

-- 3. Habits & daily logs
create table if not exists habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade not null,
  title text not null,
  cadence text check (cadence in ('daily', 'weekly', 'monthly')) default 'daily',
  category text, -- hydration, nutrition, mobility, recovery, mindset, training
  target_per_month int default 30,
  archived boolean default false,
  created_at timestamptz default now()
);

create table if not exists habit_logs (
  id uuid primary key default gen_random_uuid(),
  habit_id uuid references habits(id) on delete cascade not null,
  user_id uuid references profiles(id) on delete cascade not null,
  date date not null,
  completed boolean default true,
  unique(habit_id, date)
);

-- 4. Training sessions & Foster sRPE load
create table if not exists training_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade not null,
  date date not null,
  session_type text not null,
  duration_minutes int not null,
  rpe int check (rpe between 1 and 10) not null,
  load_au int generated always as (duration_minutes * rpe) stored,
  notes text,
  created_at timestamptz default now()
);

-- 5. Pain & injury surveillance
create table if not exists pain_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade not null,
  date date not null,
  body_part text not null,
  side text check (side in ('left', 'right', 'center')),
  pain_type text check (pain_type in ('sharp', 'dull', 'tightness', 'stiffness', 'ache')),
  severity int check (severity between 1 and 10) not null,
  trigger_context text,
  status text check (status in ('active', 'recovering', 'resolved')) default 'active',
  created_at timestamptz default now()
);

-- 6. Episodic life journal
create table if not exists life_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade not null,
  date date not null,
  content text not null,
  tags text[],
  created_at timestamptz default now()
);

create index if not exists daily_checkins_user_date on daily_checkins(user_id, date);
create index if not exists habit_logs_user_date on habit_logs(user_id, date);
create index if not exists training_sessions_user_date on training_sessions(user_id, date);
create index if not exists pain_logs_user_date on pain_logs(user_id, date);
create index if not exists life_notes_user_date on life_notes(user_id, date);

-- Row-level security: every athlete sees only their own rows.
alter table profiles enable row level security;
alter table daily_checkins enable row level security;
alter table habits enable row level security;
alter table habit_logs enable row level security;
alter table training_sessions enable row level security;
alter table pain_logs enable row level security;
alter table life_notes enable row level security;

create policy "own profile" on profiles for all using (auth.uid() = id) with check (auth.uid() = id);
create policy "own checkins" on daily_checkins for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own habits" on habits for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own habit logs" on habit_logs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own sessions" on training_sessions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own pain" on pain_logs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own notes" on life_notes for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ACWR view for SQL-side analysis (acute 7-day ÷ chronic 28-day weekly average).
create or replace view athlete_daily_load with (security_invoker = true) as
select
  d.user_id,
  d.day::date as date,
  coalesce((select sum(load_au) from training_sessions t where t.user_id = d.user_id and t.date = d.day::date), 0) as load_au,
  coalesce((select sum(load_au) from training_sessions t where t.user_id = d.user_id and t.date between d.day::date - 6 and d.day::date), 0) as acute_7d,
  coalesce((select sum(load_au) from training_sessions t where t.user_id = d.user_id and t.date between d.day::date - 27 and d.day::date), 0) / 4.0 as chronic_weekly
from (
  select distinct user_id, generate_series(min(date), current_date, interval '1 day') as day
  from training_sessions group by user_id
) d;
