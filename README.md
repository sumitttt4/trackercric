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
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Sync to Supabase. Run the three files in `supabase/migrations/` in order and enable anonymous sign-ins. The first visit writes the demo history to the new account. |
| `DODO_PAYMENTS_API_KEY`, `DODO_PRODUCT_ID`, `DODO_PAYMENTS_WEBHOOK_KEY` | Pro checkout. See Pricing below. |
| `NEXT_PUBLIC_PLAY_STORE_URL` | The Google Play listing the landing page links to. Until it's set, the badge reads "Coming soon on Google Play" and the page points to the web app. |

## Pricing

- **Basic, free:** check-in and readiness, habits, to-dos and alarms, training and pain logs with the body map, the physio alert, and quick-log commands in Coach.
- **Pro, ₹99 a month:** Coach AI (Gemini or Grok) with voice, the load chart, the printable physio report, and the written morning brief.
- **Trial:** every new athlete gets 7 days of Pro with no card. After that, Pro features lock and nothing is deleted.

To take payments, create a monthly subscription product in Dodo Payments priced at ₹99, put its id in `DODO_PRODUCT_ID`, and add a webhook to `/api/billing/webhook` for the `subscription.*` events (its signing secret goes in `DODO_PAYMENTS_WEBHOOK_KEY`). Use `DODO_PAYMENTS_ENVIRONMENT=test_mode` until you go live.

With Supabase, the plan is stored in the `billing` table: the trial starts when the account is created, only the webhook (with `SUPABASE_SERVICE_ROLE_KEY`) can change it, and `/api/chat` and `/api/brief` refuse non-Pro accounts on the server. Without Supabase there are no accounts, so the plan lives in the browser and the gate is client-side only. That's fine for a demo, but use Supabase for real billing.

## Alarms and reminders

Plan holds the day's to-dos and your alarms. Alarms ring with sound, vibration and a full-screen prompt (snooze 9 minutes), and send a system notification once you allow them. A web page can't wake itself, so alarms only ring while Cadence is open in a tab or installed to your home screen. Keep it open on training days, or install it from the browser menu.

## How it fits together

- `lib/science.ts`: the sports-science engine: Hooper baseline and flags, sRPE, ACWR (needs 21 days of history), readiness zone, pain episodes, physio escalation, habit streaks.
- `lib/store.ts`: Zustand store persisted to localStorage, mirrored to Supabase when it's configured.
- `app/api/chat/route.ts`: `streamText` with seven Zod-typed `tool()`s (snapshot, log session, log pain, habits, physio brief, add to-do, set alarm). The tools have no server `execute`; the browser runs them against the athlete's store via `onToolCall`, so a single implementation covers local and Supabase (RLS) storage.
- `lib/coach/offline.ts`: the on-device fallback coach.
- `app/report`: printable one-page physio summary.
- `lib/reminders.ts`, `components/plan/reminder-engine.tsx`: the alarm and reminder loop.
- `lib/plan.ts`, `lib/billing.ts`, `lib/server/billing.ts`, `app/api/billing/*`: trial, plans, Dodo checkout, verification and webhook.

## Design

Warm ivory canvas with a 2.5% paper grain, hairline cards, one orange accent (`#F95700`) reserved for action, streaks and progress; green, amber and red only for readiness and severity. Manrope is the only typeface: heavy and tightly tracked for the greeting and big numbers, with tabular figures for every metric. Light, dark and system themes come from `next-themes`; dark mode swaps the same tokens for a warm charcoal palette. Motion uses Framer Motion springs (stiffness 380, damping 30), applied to check pops, sheets, body-map pins and tab indicators, and respects reduced motion.
