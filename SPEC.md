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
