# Cadence

A 60-second daily tracker for athletes: morning readiness (Hooper Index), training load (Foster sRPE and ACWR), a 31-day habit matrix, a body and pain map, and a coach that reads your history before it answers. The full brief is in [SPEC.md](SPEC.md).

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000. It works straight away with no keys: you get 45 days of demo history for a club fast bowler, saved in your browser.

### Optional keys (`.env.local`, see `.env.example`)

| Variable | What it turns on |
| --- | --- |
| `ANTHROPIC_API_KEY` | Coach AI on Claude (`claude-opus-5-5`) through Vercel AI SDK v7, plus a rewritten morning brief. Without it, an on-device coach still parses entries like "75 min football, felt like an 8, left hamstring tight" and logs them through the same tools. |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Sync to Supabase. Run `supabase/migrations/20261206000000_cadence_init.sql` and enable anonymous sign-ins. The first visit writes the demo history to the new account. |

## How it fits together

- `lib/science.ts`: the sports-science engine: Hooper baseline and flags, sRPE, ACWR (needs 21 days of history), readiness zone, pain episodes, physio escalation, habit streaks.
- `lib/store.ts`: Zustand store persisted to localStorage, mirrored to Supabase when it's configured.
- `app/api/chat/route.ts`: `streamText` with five Zod-typed `tool()`s. The tools have no server `execute`; the browser runs them against the athlete's store via `onToolCall`, so a single implementation covers local and Supabase (RLS) storage.
- `lib/coach/offline.ts`: the on-device fallback coach.
- `app/report`: printable one-page physio summary.

## Design

Warm ivory canvas with a 2.5% paper grain, hairline cards, one orange accent (`#F95700`) reserved for action, streaks and progress; green, amber and red only for readiness and severity. Instrument Serif carries the greeting and the identity anchor, Geist the interface, Geist Mono every number. Motion uses Framer Motion springs (stiffness 380, damping 30), applied to check pops, sheets, body-map pins and tab indicators, and respects reduced motion.
