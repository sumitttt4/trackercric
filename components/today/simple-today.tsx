"use client";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Mascot } from "@/components/mascot";
import { ThemeButton } from "@/components/theme-toggle";
import { HabitCheck } from "@/components/today/habit-stack";
import { useReadiness } from "@/components/today/readiness-card";
import { ZONE_TONE } from "@/components/ui/zone";
import { Face, FacePicker, faceFor, feelZone } from "@/components/today/face-checkin";
import { SPRING, cn } from "@/lib/cn";
import { fmtLong, toISO, today } from "@/lib/dates";
import { useStore } from "@/lib/store";
import type { Zone } from "@/lib/types";
import { useUI } from "@/lib/ui";

/** Plain words for the readiness verdict. The science stays underneath. */
const PLAIN: Record<Zone, { title: string; line: string }> = {
  green: { title: "Go hard today", line: "Your body is ready. Train as planned." },
  amber: { title: "Go easy today", line: "Train lighter than usual, and stop if anything hurts." },
  red: { title: "Rest today", line: "Walk, stretch and sleep early. Tell your coach how you feel." },
};

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Hi" : "Good evening";
}

/** "Rest day" is a tap, not a log, so it's kept on this phone only. */
function useRestDay(date: string) {
  const key = `cadence-rest-${date}`;
  const [rest, setRest] = useState(false);
  useEffect(() => setRest(localStorage.getItem(key) === "1"), [key]);
  return [rest, (v: boolean) => { if (v) localStorage.setItem(key, "1"); else localStorage.removeItem(key); setRest(v); }] as const;
}

/**
 * Simple mode's Today: three steps, under 5 minutes in all, then "All done for today" and the streak.
 * 1. Morning check-in  2. Tick today's habits  3. Log training (or mark a rest day)
 */
export function SimpleToday() {
  const profile = useStore((s) => s.profile);
  const todayCheckin = useStore((s) => s.checkins.find((c) => c.date === today()));
  const checkedIn = !!todayCheckin;
  const saveCheckin = useStore((s) => s.saveCheckin);
  const notify = useUI((s) => s.notify);
  const [changing, setChanging] = useState(false);
  const habits = useStore((s) => s.habits);
  const logs = useStore((s) => s.habitLogs);
  const sessions = useStore((s) => s.sessions);
  const toggle = useStore((s) => s.toggleHabit);
  const open = useUI((s) => s.open);
  const r = useReadiness();
  const t = today();
  const [rest, setRest] = useRestDay(t);
  const first = profile.full_name.split(" ")[0] || "athlete";

  const daily = useMemo(() => habits.filter((h) => !h.archived && h.cadence === "daily"), [habits]);
  const doneIds = useMemo(() => new Set(logs.filter((l) => l.date === t && l.completed).map((l) => l.habit_id)), [logs, t]);
  const habitsLeft = daily.filter((h) => !doneIds.has(h.id)).length;
  const trainedToday = sessions.filter((s) => s.date === t);
  const trainingDone = trainedToday.length > 0 || rest;

  const steps = 1 + daily.length + 1;
  const done = Number(checkedIn) + (daily.length - habitsLeft) + Number(trainingDone);
  const allDone = done === steps;
  const minsLeft = Math.max(1, Math.ceil((checkedIn ? 0.5 : 0) + habitsLeft / 6 + (trainingDone ? 0 : 1)));
  const checkins = useStore((s) => s.checkins);
  // Streak: days in a row with a check-in and every daily habit ticked.
  const streak = useMemo(() => {
    const full = (d: string) => checkins.some((c) => c.date === d) && daily.length > 0 && daily.every((h) => logs.some((l) => l.habit_id === h.id && l.date === d && l.completed));
    let n = 0;
    let d = new Date(t + "T12:00:00");
    if (!full(t)) d.setDate(d.getDate() - 1);
    while (n < 366 && full(toISO(d))) { n++; d = new Date(d.getTime() - 86_400_000); }
    return n;
  }, [checkins, daily, logs, t]);
  // The verdict is the more careful of how they say they feel and what the numbers show.
  const RANK = { green: 0, amber: 1, red: 2 } as const;
  const said = todayCheckin ? feelZone(todayCheckin.hooper_total) : "green";
  const zone = RANK[said] > RANK[r.zone] ? said : r.zone;
  const plain = PLAIN[zone];
  // Finishing the last step scrolls up to the celebration.
  const [wasDone, setWasDone] = useState(allDone);
  useEffect(() => {
    if (allDone && !wasDone) window.scrollTo({ top: 0, behavior: "smooth" });
    setWasDone(allDone);
  }, [allDone, wasDone]);

  return (
    <div className="mx-auto max-w-[560px] space-y-4">
      <header className="pt-1">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[13px] text-ink-2">{fmtLong(t)}</p>
          <div className="flex items-center gap-1.5">
            <ThemeButton className="md:hidden" />
            <button onClick={() => open("profile")} aria-label="Profile and settings"
              className="grid size-9 place-items-center rounded-full border border-line bg-card text-[13px] font-bold">
              {first.charAt(0).toUpperCase()}
            </button>
          </div>
        </div>
        <h1 className="display mt-2 text-[32px] leading-tight sm:text-[44px]">{greeting()}, {first}.</h1>
      </header>

      {/* Progress through the day */}
      <AnimatePresence mode="wait" initial={false}>
        {allDone ? (
          <motion.section key="done" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={SPRING}
            className="flex items-center gap-4 rounded-[24px] bg-accent p-5 text-white">
            <span className="grid size-[84px] shrink-0 place-items-center rounded-full bg-white"><Mascot pose="cheer" size={64} /></span>
            <div>
              <p className="display text-[26px] leading-tight">All done for today!</p>
              <p className="mt-1 text-[14px] text-white/85">{streak > 1 ? `${streak} days in a row. ` : streak === 1 ? "Day 1 of your streak. " : ""}Put the phone down and see you tomorrow.</p>
            </div>
          </motion.section>
        ) : (
          <motion.section key="progress" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="rounded-[20px] border border-line bg-card p-4">
            <div className="flex items-baseline justify-between gap-3">
              <span className="num text-[15px] font-semibold">{done} of {steps} done{streak > 0 ? <span className="ml-2 font-medium text-accent">{streak}-day streak</span> : null}</span>
              <span className="text-[13px] text-ink-2">about {minsLeft} min left</span>
            </div>
            <div className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-line">
              <motion.div className="h-full rounded-full bg-accent" initial={false} animate={{ width: `${(done / steps) * 100}%` }} transition={SPRING} />
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* 1. Check-in */}
      <Step n={1} title="How do you feel?" time="1 tap" done={checkedIn && !changing}>
        {checkedIn && !changing ? (
          <button onClick={() => setChanging(true)} aria-label="Change how you feel"
            className="mt-3 flex w-full items-center gap-3 rounded-[14px] p-3 text-left" style={{ background: `color-mix(in srgb, ${ZONE_TONE[zone].hex} 12%, transparent)` }}>
            <Face face={faceFor(todayCheckin!.hooper_total)} size={44} />
            <span className="min-w-0">
              <span className="block text-[17px] font-semibold" style={{ color: ZONE_TONE[zone].hex }}>{plain.title}</span>
              <span className="mt-0.5 block text-[14px] text-ink-2">{plain.line}</span>
            </span>
          </button>
        ) : (
          <div className="mt-3">
            <FacePicker value={todayCheckin ? faceFor(todayCheckin.hooper_total) : null} onPick={(f) => {
              saveCheckin({ ...f.scores, sleep_hours: todayCheckin?.sleep_hours ?? null });
              notify(checkedIn ? "Updated" : "Saved");
              setChanging(false);
            }} />
            <button onClick={() => { setChanging(false); open("checkin"); }} className="mt-2.5 text-[13px] text-ink-2 underline underline-offset-2">More detail: sleep, energy, soreness</button>
          </div>
        )}
      </Step>

      {/* 2. Habits */}
      <Step n={2} title="Today's habits" time={habitsLeft ? `${habitsLeft} left` : "all ticked"} done={daily.length > 0 && habitsLeft === 0}>
        {daily.length ? (
          <ul className="mt-2 divide-y divide-line">
            {daily.map((h) => {
              const on = doneIds.has(h.id);
              return (
                <li key={h.id}>
                  <label className="flex cursor-pointer items-center gap-3 py-2.5">
                    <HabitCheck done={on} onToggle={() => toggle(h.id, t)} label={h.title} />
                    <span className={cn("min-w-0 flex-1 text-[15px]", on ? "text-ink-3 line-through decoration-line-strong" : "text-ink")}>{h.title}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        ) : (
          <Link href="/habits" className="mt-2 inline-block text-[14px] text-ink-2 underline">Pick a few habits to track</Link>
        )}
      </Step>

      {/* 3. Training */}
      <Step n={3} title="Training" time="1 min" done={trainingDone}>
        {trainedToday.length ? (
          <p className="mt-1 text-[14px] text-ink-2">
            Logged: {trainedToday.map((s) => `${s.duration_minutes} min ${s.session_type}`).join(", ")}.{" "}
            <button onClick={() => open("session")} className="underline">Add another</button>
          </p>
        ) : rest ? (
          <p className="mt-1 text-[14px] text-ink-2">Rest day. Recovery counts as training. <button onClick={() => setRest(false)} className="underline">Undo</button></p>
        ) : (
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button onClick={() => open("session")} className="h-12 rounded-full bg-ink text-[15px] font-semibold text-on-ink">I trained</button>
            <button onClick={() => setRest(true)} className="h-12 rounded-full border border-line bg-card text-[15px] font-semibold">Rest day</button>
          </div>
        )}
      </Step>

      <button onClick={() => open("pain")} className="w-full rounded-[16px] border border-dashed border-line-strong p-3.5 text-[14px] text-ink-2 hover:text-ink">
        Something hurts? Tell us in 20 seconds
      </button>

      {profile.affirmation_text && (
        <p className="px-1 pt-2 text-center text-[14px] italic text-ink-2">&ldquo;{profile.affirmation_text}&rdquo;</p>
      )}
    </div>
  );
}

function Step({ n, title, time, done, children }: { n: number; title: string; time: string; done: boolean; children: React.ReactNode }) {
  return (
    <section className={cn("rounded-[20px] border bg-card p-4 transition-colors", done ? "border-line" : "border-line-strong")}>
      <div className="flex items-center gap-3">
        <span className={cn("grid size-7 shrink-0 place-items-center rounded-full text-[13px] font-bold", done ? "bg-accent text-white" : "bg-ink text-on-ink")}>
          {done ? <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg> : n}
        </span>
        <h2 className="flex-1 text-[17px] font-semibold">{title}</h2>
        <span className="text-[12px] text-ink-2">{done ? "Done" : time}</span>
      </div>
      {children}
    </section>
  );
}
