-- Plan state per athlete. The 7-day trial starts when the account is created; no card needed.
create table if not exists public.billing (
  user_id uuid primary key references auth.users (id) on delete cascade,
  trial_started_at timestamptz not null default now(),
  trial_ends_at timestamptz not null default now() + interval '7 days',
  status text not null default 'trialing'
    check (status in ('trialing','active','on_hold','past_due','paused','cancelled','expired','failed','pending')),
  current_period_end timestamptz,
  dodo_customer_id text,
  dodo_subscription_id text,
  updated_at timestamptz not null default now()
);

alter table public.billing enable row level security;

-- Athletes can read their own plan. Only the service role (the Dodo webhook) writes.
create policy "billing: read own" on public.billing for select using (auth.uid() = user_id);

create or replace function public.start_trial() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.billing (user_id) values (new.id) on conflict do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created_billing on auth.users;
create trigger on_auth_user_created_billing
  after insert on auth.users for each row execute function public.start_trial();

-- Accounts created before this migration get their trial now.
insert into public.billing (user_id) select id from auth.users on conflict do nothing;
