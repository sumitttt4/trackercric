-- Cadence Phase 5: all-day timeline, smart alarms and push, multi-horizon goals.
-- Day blocks replace the separate alarms table: one schedule drives the timeline, the alarms and push.

alter table profiles add column if not exists wake_time time default '06:00';
alter table profiles add column if not exists sleep_target_hours numeric default 8;
alter table profiles add column if not exists timezone text; -- IANA name, set by the app; the push dispatcher uses it

create table if not exists goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade not null,
  title text not null,
  goal_type text check (goal_type in ('performance', 'process', 'recovery', 'event')) not null,
  metric_label text,
  start_value numeric,
  current_value numeric,
  target_value numeric,
  target_date date,
  linked_habit_id uuid references habits(id) on delete set null,
  is_north_star boolean default false,
  status text check (status in ('active', 'completed', 'paused')) default 'active',
  created_at timestamptz default now()
);

create table if not exists goal_milestones (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid references goals(id) on delete cascade not null,
  title text not null,
  due_date date,
  completed boolean default false
);

create table if not exists day_blocks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade not null,
  title text not null,
  category text check (category in ('wake', 'fuel', 'training', 'hydration', 'recovery', 'mindset', 'sleep', 'other')) default 'other',
  start_time time not null,
  duration_minutes int default 30,
  repeat_days int[] default '{1,2,3,4,5,6,7}', -- 1 = Mon … 7 = Sun
  alarm_enabled boolean default true,
  push_enabled boolean default true,
  only_if_incomplete boolean default false, -- skip the alert if the linked habit is already done
  linked_habit_id uuid references habits(id) on delete set null,
  linked_goal_id uuid references goals(id) on delete set null,
  created_at timestamptz default now()
);

create table if not exists day_block_logs (
  id uuid primary key default gen_random_uuid(),
  block_id uuid references day_blocks(id) on delete cascade not null,
  user_id uuid references profiles(id) on delete cascade not null,
  date date not null,
  status text check (status in ('pending', 'completed', 'skipped', 'snoozed')) default 'pending',
  snoozed_until timestamptz,
  notified_at timestamptz,          -- set when an alarm or push went out, so it fires once
  shifted_start time,               -- today-only start ("Shift 30m", Adapt my day)
  override_title text,              -- today-only title (Adapt my day)
  override_category text,
  unique (block_id, date)
);

create table if not exists push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade not null,
  endpoint text unique not null,
  p256dh text not null,
  auth text not null,
  created_at timestamptz default now()
);

create index if not exists goals_user on goals(user_id);
create index if not exists goal_milestones_goal on goal_milestones(goal_id);
create index if not exists day_blocks_user on day_blocks(user_id);
create index if not exists day_block_logs_user_date on day_block_logs(user_id, date);
create index if not exists push_subscriptions_user on push_subscriptions(user_id);

alter table goals enable row level security;
alter table goal_milestones enable row level security;
alter table day_blocks enable row level security;
alter table day_block_logs enable row level security;
alter table push_subscriptions enable row level security;

create policy "own goals" on goals for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own goal milestones" on goal_milestones for all
  using (exists (select 1 from goals g where g.id = goal_id and g.user_id = auth.uid()))
  with check (exists (select 1 from goals g where g.id = goal_id and g.user_id = auth.uid()));
create policy "own day blocks" on day_blocks for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own day block logs" on day_block_logs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own push subscriptions" on push_subscriptions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Carry existing alarms over as day blocks (0 = Sunday becomes ISO 7; one-off alarms become daily).
-- The alarms table is left in place so nothing is lost; the app no longer reads it.
insert into day_blocks (user_id, title, category, start_time, duration_minutes, repeat_days, alarm_enabled, push_enabled)
select a.user_id, a.label,
  case a.kind when 'wake' then 'wake' when 'training' then 'training' when 'hydration' then 'hydration'
              when 'recovery' then 'recovery' when 'sleep' then 'sleep' else 'other' end,
  a.time, 15,
  case when coalesce(array_length(a.days, 1), 0) = 0 then '{1,2,3,4,5,6,7}'::int[]
       else array(select case when d = 0 then 7 else d end from unnest(a.days) d order by 1) end,
  a.enabled, a.enabled
from alarms a
where not exists (select 1 from day_blocks b where b.user_id = a.user_id);
