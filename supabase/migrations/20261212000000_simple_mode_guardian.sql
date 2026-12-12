-- Simple mode, age and parent consent for under-18 athletes, and two daily reminders.
alter table profiles
  add column if not exists simple_mode boolean default true,
  add column if not exists birth_year int check (birth_year between 1900 and 2100),
  add column if not exists guardian_name text,
  add column if not exists guardian_contact text,
  add column if not exists guardian_consent_at timestamptz,
  add column if not exists coach_ai_allowed boolean,
  add column if not exists reminder_morning time, -- optional, off by default
  add column if not exists reminder_evening time default '20:00';
