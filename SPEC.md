# Cadence: personal Athlete OS

A 60-second daily life tracker for athletes that combines habit streaks, readiness telemetry, training load and pain logging with an AI performance assistant that knows your daily history.

## 1. Product concept and sports-science engine

Carried over from the original spreadsheets:

- **Tracker 1:** 31-day habit grid grouped into Weeks 1–5, longest streaks, completion percentages, Top 10 Habits leaderboard, weekly/monthly habit blocks, and the Visual Affirmation + Identity Anchor ("I am…") header.
- **Tracker 2:** top-level Summary progress ring for instant completion visibility.

Computed automatically from daily logs (no hardware):

- **Hooper Readiness Index (morning):** Sleep quality, Stress, Fatigue, Muscle soreness, each 1–7 (1 = very good, 7 = very poor), total 4–28. Flag when the score is more than 20% above the athlete's 14-day rolling baseline for two consecutive days.
- **Session load (Foster sRPE):** `duration (min) × RPE (1–10) = load (AU)`.
- **ACWR:** `current 7-day load ÷ 28-day average weekly load`.
  - Green: 0.8–1.3 with a stable Hooper baseline.
  - Amber: ACWR above 1.3, rising Hooper score, or mild pain logged.
  - Red: ACWR above 1.5, Hooper degraded for 2–3 days, or escalating pain.

Implementation: `lib/science.ts`.

## 2. Design system

Editorial light-mode minimalism, tactile, high contrast. No purple or blue gradients.

| Token | Value | Usage |
| --- | --- | --- |
| Canvas | `#F9F8F6` | App background with a 2–3% SVG paper-grain overlay |
| Card | `#FAF7F2` / `#FFFFFF` | Cards with `1px solid #E7E5E0` hairlines |
| Primary ink | `#141413` | Headings, telemetry figures, active labels |
| Secondary ink | `#6B6963` | Sublabels, dates, metadata, axis ticks |
| Accent | `#F95700` | Primary CTAs, streaks, completion rings, AI pulse |
| Status | Green `#1F8A5B`, Amber `#D97706`, Red `#DC2626` | Readiness, ACWR zones, pain severity |
| Type | Instrument Serif (greetings, affirmation), Geist (UI), Geist Mono (tabular numerals) | `tabular-nums` on every metric |
| Motion | Framer Motion springs (`stiffness: 380, damping: 30`) | Habit check pops, bottom sheets, body-map pins, layoutId tabs |

## 3. Screens

Mobile-first: bottom tab bar on mobile, left rail on desktop.

1. **Today:** date, readiness pill, collapsible affirmation banner, AI morning brief, quick actions (Morning check-in, Log session, Log pain or note), today's habits with a completion ring and streaks.
2. **Habits:** 31-day matrix grouped by Weeks 1–5, Top 10 leaderboard, Daily/Weekly/Monthly tabs, AI-assisted monthly reflection.
3. **Training & load:** weekly sRPE bars with the ACWR line and a shaded 0.8–1.3 band; session feed.
4. **Body & pain map:** front/back silhouette; tap a region to log pain type, severity, trigger and status; active pain timeline; Export physio summary (printable one-pager).
5. **Coach AI:** persistent drawer plus a dedicated tab, with voice input (Web Speech API) and inline confirmation cards when the AI writes to the log.

## 4. Database

Supabase/PostgreSQL schema: `supabase/migrations/20261206000000_cadence_init.sql` (profiles, daily_checkins, habits, habit_logs, training_sessions, pain_logs, life_notes, with RLS).

## 5. AI assistant (Vercel AI SDK v7)

`app/api/chat/route.ts` uses `streamText()` with typed `tool()` definitions and Zod schemas:

1. `getAthleteSnapshot(days)`
2. `logTrainingSession({ session_type, duration_minutes, rpe, notes, date })`
3. `logPainEntry({ body_part, side, pain_type, severity, trigger_context })`
4. `toggleHabit({ habit_title, date, completed })`
5. `generatePhysioBrief()`

Guardrails: never diagnose or prescribe; act as a performance and pattern-spotting partner; show a Physio Escalation Banner when pain reaches severity 6+ or stays active for more than 5 consecutive days.

---

## 7. All-Day Routine, Alarms & Smart Notification Engine

Replace scattered phone alarms and calendar apps with a single **Day Timeline** built around an athlete's physiological rhythm.

### Time-Blocked Day View (New "Day" Tab or Expanded Today View)

* **Chronological Vertical Timeline (5:00 AM – 11:00 PM):** Color-coded blocks with crisp `#E7E5E0` borders and a live vibrant orange (`#F95700`) current-time hairline indicator.
* **Athlete Block Presets:** One-tap templates for **Wake & Readiness**, **Pre-Session Fuel**, **Training Block**, **Hydration Check**, **Rehab / Mobility**, **Meal / Protein**, and **Sleep Wind-Down**.
* **Alarm & Notification Controls per Block:**
  * Toggle **Push Notification**, **In-App Chime / Alarm** (Web Audio API gentle chime or sharp interval tone), and **Repeat Cadence** (Daily, Training Days, Rest Days, Custom Days).
  * **Quick Actions on Notification:** `Mark Done` (auto-checks the linked habit or logs completion), `Snooze 15m`, or `Shift Block`.
* **Auto-Calculated Sleep Wind-Down Alarm:** Set a target wake time + sleep target (e.g., 6:00 AM wake + 8h sleep) and the app automatically schedules a **Wind-Down Alarm** 45 minutes before lights-out (9:15 PM).

### Context-Aware Smart Notifications (What Makes It Better Than a Clock)

* **Readiness-Adaptive Prompts:** If the athlete's Morning Hooper score hits **Amber/Red**, the app offers a one-tap **"Adapt My Day"** prompt—converting an intense afternoon block into mobility/recovery and shifting reminders accordingly.
* **Conditional Nudges:** Only fire the 4:00 PM hydration or 8:00 PM mobility alarm if the linked `habit_log` for today is still unchecked.
* **Technical Delivery Stack (Web + PWA):**
  * **Installable PWA (`manifest.json` + Service Worker):** Uses the **Web Push API (`web-push` + VAPID keys)** so notifications arrive even when the browser tab is closed on Android, desktop, and iOS (when added to Home Screen).
  * **Scheduler:** Vercel Cron or Supabase `pg_cron` + Edge Function running every 5 minutes to dispatch due push notifications from the `day_blocks` table.
  * **In-App Alarm Fallback:** Client-side timer + Web Audio API chime + full-screen dismiss/snooze modal when the app is open.

---

## 8. Multi-Horizon Goal System (Season → Month → Week → Today)

Tie the **Visual Affirmation** (*"I am..."*) from **TRACKER 1** directly to measurable targets so every daily alarm and habit ladder up to a clear outcome.

### 4 Structured Athlete Goal Types

| Goal Type | Example | How Progress Updates |
| --- | --- | --- |
| **Performance** | Run 5K under 19:00 · Squat 140 kg | Manual benchmark log or Coach AI chat log |
| **Process / Consistency** | Hit 90% hydration & mobility for 30 days | **Auto-synced** from `habit_logs` completion % |
| **Recovery / Body** | Bring left hamstring pain to 0/10 · Avg 7.5h sleep | **Auto-synced** from `pain_logs` & `daily_checkins` |
| **Event / Competition** | District Tournament in 42 days | Live countdown chip + weekly prep milestones |

### Goal UI & Daily Connection

* **Goals View:** Clean bento cards showing target metric, current value in `Geist Mono`, orange progress bar, days remaining, and expandable **Weekly Milestones** checklist.
* **North Star Strip on Today Dashboard:** Pins the athlete's #1 active goal (e.g., *"42 days to Match Day · 78% weekly consistency"*) right under the Visual Affirmation.
* **Goal-to-Alarm Linking:** Creating a goal immediately prompts *"Attach a daily habit & alarm to this goal?"* (e.g., setting a "7.5h sleep" goal auto-creates the Wind-Down alarm).

---

## 9. Extended Database Schema (Supabase / PostgreSQL)

Add these tables to your Supabase migration to power alarms, Web Push delivery, and goal tracking:

```sql
-- 7. Multi-Horizon Goals & Milestones
create table goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade not null,
  title text not null,
  goal_type text check (goal_type in ('performance', 'process', 'recovery', 'event')) not null,
  metric_label text, -- e.g. "kg", "minutes", "%", "hours"
  start_value numeric,
  current_value numeric,
  target_value numeric,
  target_date date,
  linked_habit_id uuid references habits(id) on delete set null,
  is_north_star boolean default false,
  status text check (status in ('active', 'completed', 'paused')) default 'active',
  created_at timestamptz default now()
);

create table goal_milestones (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid references goals(id) on delete cascade not null,
  title text not null,
  due_date date,
  completed boolean default false
);

-- 8. All-Day Schedule Blocks & Alarms
create table day_blocks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade not null,
  title text not null,
  category text check (category in ('wake', 'fuel', 'training', 'hydration', 'recovery', 'mindset', 'sleep', 'other')) default 'other',
  start_time time not null, -- e.g. '06:30:00'
  duration_minutes int default 30,
  repeat_days int[] default '{1,2,3,4,5,6,7}', -- 1=Mon ... 7=Sun
  alarm_enabled boolean default true,
  push_enabled boolean default true,
  only_if_incomplete boolean default false, -- skips notification if linked habit is already done
  linked_habit_id uuid references habits(id) on delete set null,
  linked_goal_id uuid references goals(id) on delete set null,
  created_at timestamptz default now()
);

-- Track daily completion / snooze state of scheduled blocks
create table day_block_logs (
  id uuid primary key default gen_random_uuid(),
  block_id uuid references day_blocks(id) on delete cascade not null,
  user_id uuid references profiles(id) on delete cascade not null,
  date date not null,
  status text check (status in ('pending', 'completed', 'skipped', 'snoozed')) default 'pending',
  snoozed_until timestamptz,
  unique(block_id, date)
);

-- 9. Web Push Notification Subscriptions (PWA)
create table push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade not null,
  endpoint text unique not null,
  p256dh text not null,
  auth text not null,
  created_at timestamptz default now()
);
```

---

## 10. Extended Coach AI Tools & Phase 5 Build Prompt

### 4 Additional Vercel AI SDK v7 Tools

1. `createDayBlockAndAlarm({ title, category, start_time, duration_minutes, repeat_days, alarm_enabled, linked_habit_id })` — Lets the athlete say *"Set a 7:00 AM mobility alarm every weekday and a 10:15 PM wind-down reminder"* and schedules both immediately.
2. `setOrUpdateGoal({ title, goal_type, target_value, current_value, metric_label, target_date, is_north_star })` — Creates a structured goal or updates a benchmark from chat.
3. `rescheduleTodayForReadiness({ reason, adjustments })` — Rebalances remaining `day_blocks` for today when the athlete logs low sleep, travel, or pain.
4. `getGoalProgressSummary()` — Pulls active goals, milestone completion, and linked habit consistency so the AI can give concrete weekly trajectory updates.

### Copy-Paste Phase 5 Prompt for Claude Code

```text
Append Sections 7–10 to SPEC.md and implement Phase 5: All-Day Schedule, Smart Alarms/Notifications, and Multi-Horizon Goals.

Build requirements:
1. Database & Seed: Add the `goals`, `goal_milestones`, `day_blocks`, `day_block_logs`, and `push_subscriptions` tables to the Supabase migration, and seed a full realistic athlete day (6:00 AM wake, 6:30 AM mobility, 8:00 AM fuel, 5:00 PM training, 9:30 PM wind-down) plus 3 active goals (1 Performance, 1 Process auto-linked to Hydration, 1 Event countdown).
2. Day Timeline & Alarms UI: Build a vertical all-day timeline view matching the warm ivory (#F9F8F6) + vibrant orange (#F95700) design system, with a live current-time line, quick add/edit block drawer, alarm toggle, Web Audio API chime, and snooze/done modal.
3. PWA Web Push Setup: Add `public/manifest.json`, a Service Worker (`public/sw.js`) handling `push` and `notificationclick` actions (Mark Done / Snooze 15m), a notification permission banner in Settings, and a `/api/notifications/dispatch` route ready for Vercel Cron.
4. Goals View & Today Integration: Build the Goals tab with progress cards, milestone checkboxes, auto-synced progress from `habit_logs` / `daily_checkins`, and a pinned "North Star" strip on the Today Dashboard.
5. Coach AI Integration: Add `createDayBlockAndAlarm`, `setOrUpdateGoal`, `rescheduleTodayForReadiness`, and `getGoalProgressSummary` tools to `/api/chat` with inline confirmation cards.

Verify `npm run build` passes cleanly when finished.
```
