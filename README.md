# Cadence

A 60-second daily tracker for athletes: morning readiness (Hooper Index), training load (Foster sRPE and ACWR), a 31-day habit matrix, a body and pain map, and a coach that reads your history before it answers. The full brief is in [SPEC.md](SPEC.md).

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000 for the landing page, or http://localhost:3000/today for the app. It works straight away with no keys: you get 45 days of demo history for a club fast bowler, saved in your browser.

### Optional keys (`.env.local`, see `.env.example`)

| Variable | What it turns on |
| --- | --- |
| `GOOGLE_GENERATIVE_AI_API_KEY` or `XAI_API_KEY` | Coach AI on Gemini (default `gemini-2.5-flash`) or Grok (`grok-4-1-fast-non-reasoning`) through Vercel AI SDK v7, plus a written morning brief. Override the model with `GEMINI_MODEL` / `XAI_MODEL`; `AI_PROVIDER=grok` prefers Grok when both are set. Without a key, the on-device coach still parses entries like "75 min football, felt like an 8, left hamstring tight" or "remind me to ice at 8pm" and logs them through the same tools. |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Sync to Supabase. Run the files in `supabase/migrations/` in order and enable anonymous sign-ins. The first visit writes the demo history to the new account. |
| `DODO_PAYMENTS_API_KEY`, `DODO_PRODUCT_ID`, `DODO_PAYMENTS_WEBHOOK_KEY` | Pro checkout. See Pricing below. |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `CRON_SECRET` | Background alerts (Web Push) while the app is closed. Needs Supabase and `SUPABASE_SERVICE_ROLE_KEY` too. See Your day below. |
| `NEXT_PUBLIC_PLAY_STORE_URL` | The Google Play listing the "Get it on Google Play" badges link to (e.g. `https://play.google.com/store/apps/details?id=your.package`). Until it's set, they open a Play Store search for Cadence. |

## Pricing

- **Basic, free:** check-in and readiness, habits, to-dos and alarms, training and pain logs with the body map, the physio alert, and quick-log commands in Coach.
- **Pro, ₹99 a month:** Coach AI (Gemini or Grok) with voice, the load chart, the printable physio report, and the written morning brief.
- **Trial:** every new athlete gets 7 days of Pro with no card. After that, Pro features lock and nothing is deleted.

To take payments, create a monthly subscription product in Dodo Payments priced at ₹99, put its id in `DODO_PRODUCT_ID`, and add a webhook to `/api/billing/webhook` for the `subscription.*` events (its signing secret goes in `DODO_PAYMENTS_WEBHOOK_KEY`). Use `DODO_PAYMENTS_ENVIRONMENT=test_mode` until you go live.

With Supabase, the plan is stored in the `billing` table: the trial starts when the account is created, only the webhook (with `SUPABASE_SERVICE_ROLE_KEY`) can change it, and `/api/chat` and `/api/brief` refuse non-Pro accounts on the server. Without Supabase there are no accounts, so the plan lives in the browser and the gate is client-side only. That's fine for a demo, but use Supabase for real billing.

## Simple mode

Cadence is for people learning a sport, on their own phones. It starts in **Simple mode**: under 5 minutes a day, free.

- **Today** is three steps, then "All done for today" with the streak:
  1. Morning check-in in four taps (sleep, energy, soreness, pain), answered with one line: Go hard, Go easy or Rest. The Hooper and workload maths stays underneath.
  2. Three to five habits picked once, sport and life mixed.
  3. Training: what, how long, how hard from 1 to 10, or a rest day.
- **One evening reminder** to tick off the day; a morning reminder is optional. Timeline alarms are off in Simple mode; the Android app schedules the reminders on the phone.
- **Welcome screen**: name and year of birth. Under-13s can't continue; under-18s need a parent or guardian's agreement, who also decides whether the AI coach is on.
- Turn Simple mode off in Profile for the full app: timeline, training load, body map and goals.

Run `supabase/migrations/20261212000000_simple_mode_guardian.sql` to add these settings to `profiles`.

## Your day, alarms and goals

Plan is one vertical timeline from 5:00 to 23:00. Each block (wake, fuel, training, hydration, recovery, mindset, sleep) has a start, a length, repeat days and an optional alarm, so the timeline and the alarms are the same schedule. Tap an empty slot to add a block; tick a block to finish it, which also ticks a linked habit. A block set to "only if not done yet" stays quiet when its habit is already ticked. The sleep card turns wake time and a sleep target into lights-out and moves the wind-down alarm to 45 minutes before it. On an amber or red morning, "Adapt my day" turns the training still ahead into mobility and recovery for today only.

Due blocks ring in the open app with a chime, vibration and a full-screen prompt: Mark done, Snooze 15m or Shift 30m. Alerts more than 30 minutes late are dropped.

Background alerts reach the phone while Cadence is closed:

1. Generate keys with `npx web-push generate-vapid-keys` and set `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and `VAPID_SUBJECT` (a `mailto:` or your https URL).
2. Set `SUPABASE_SERVICE_ROLE_KEY` and `CRON_SECRET`, and run the Phase 5 migration.
3. Deploy. `vercel.json` calls `/api/notifications/dispatch` every 5 minutes; it works out each athlete's local time from their saved time zone and sends a push for blocks due in the last 30 minutes. Vercel's Hobby plan only runs crons once a day, so use Pro, or call the route from any scheduler with `Authorization: Bearer $CRON_SECRET`.
4. In the app, turn on Background alerts (Plan banner or Profile). Mark done and Snooze work from the notification itself.

Goals sit next to Habits under Plan. Performance goals take a benchmark you log; consistency goals sync from a linked habit; recovery goals sync from sleep in check-ins or the pain log; event goals count down and track prep milestones. The north-star goal shows under the greeting on Today.

## Coach knowledge

Coach draws on a built-in athlete guide (`lib/coach/knowledge.ts`): daily fuelling, eating before, during and after sessions, hydration, vegetarian protein, weight and body composition, supplements and anti-doping, caffeine and alcohol, sleep, fresh injuries (PEACE & LOVE), niggles and return to training, injury prevention, recovery methods, heat, illness, travel, nerves, female athlete health, youth athletes, fasting and daily routine. Coach AI reads the relevant section through the `getAthleteGuide` tool and ties it to the athlete's own day, and the on-device coach quotes it directly. Add body weight in Profile to get gram targets. It never diagnoses or gives medication or supplement doses, and always passes on red flags.

## Android app

The Android app is the same screens packaged with Capacitor. Data stays on the phone (or syncs to Supabase), and block alarms are scheduled with Android's own notifications, so they fire with the app closed and need no push server.

- **Every push** to `main` or the working branch runs `.github/workflows/android.yml`, which builds a debug-signed APK and attaches it to the `android-latest` release (Releases → Cadence Android (latest build) → `cadence.apk`).
- **Locally:** install JDK 21 and the Android SDK (set `ANDROID_HOME`), use Node 24, then `npm run android`. The APK lands in `android/app/build/outputs/apk/debug/`.
- **Coach AI and payments in the app** call your web deployment: set `NEXT_PUBLIC_API_BASE` (as an Actions variable for CI builds) to its URL, and allow the app's origin (`https://localhost`) for CORS. Without it, the app uses the on-device coach.
- **Google Play:** Play needs a signed release bundle. Run `npm run android:release` to build the AAB, sign it with your upload key (or set up signing in `android/app/build.gradle`), and upload it in Play Console. The app id is `app.cadence.athlete`; change it with `CADENCE_APP_ID` before your first upload, because it can't change afterwards.

## How it fits together

- `lib/science.ts`: the sports-science engine: Hooper baseline and flags, sRPE, ACWR (needs 21 days of history), readiness zone, pain episodes, physio escalation, habit streaks.
- `lib/store.ts`: Zustand store persisted to localStorage, mirrored to Supabase when it's configured.
- `app/api/chat/route.ts`: `streamText` with ten Zod-typed `tool()`s (snapshot, log session, log pain, habits, physio brief, add to-do, add a day block with an alarm, set or update a goal, rebalance today for readiness, goal summary). The tools have no server `execute`; the browser runs them against the athlete's store via `onToolCall`, so a single implementation covers local and Supabase (RLS) storage.
- `lib/coach/offline.ts`: the on-device fallback coach.
- `app/report`: printable one-page physio summary.
- `lib/schedule.ts`, `components/plan/reminder-engine.tsx`: the day timeline, due checks and the in-app alarm loop.
- `lib/goals.ts`: goal progress and auto-sync.
- `lib/server/push.ts`, `app/api/notifications/*`, `public/sw.js`: Web Push subscribe, cron dispatch and notification actions.
- `lib/plan.ts`, `lib/billing.ts`, `lib/server/billing.ts`, `app/api/billing/*`: trial, plans, Dodo checkout, verification and webhook.

## Design

Warm ivory canvas with a 2.5% paper grain, hairline cards, one orange accent (`#F95700`) reserved for action, streaks and progress; green, amber and red only for readiness and severity. Manrope is the only typeface: heavy and tightly tracked for the greeting and big numbers, with tabular figures for every metric. Light, dark and system themes come from `next-themes`; dark mode swaps the same tokens for a warm charcoal palette. Motion uses Framer Motion springs (stiffness 380, damping 30), applied to check pops, sheets, body-map pins and tab indicators, and respects reduced motion.
