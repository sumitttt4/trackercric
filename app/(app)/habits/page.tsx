"use client";
import { ChevronLeft, ChevronRight, Plus } from "@/components/ui/icons";
import { useMemo, useState } from "react";
import { Leaderboard } from "@/components/habits/leaderboard";
import { PeriodMatrix } from "@/components/habits/matrix";
import { HABIT_CATEGORIES, HabitTracker, STARTER_HABITS, WeekTracker, catLabel, monthWeeks } from "@/components/habits/tracker";
import { cn } from "@/lib/cn";
import { prefs } from "@/lib/prefs";
import { Button } from "@/components/ui/button";
import { Ring } from "@/components/ui/ring";
import { fmt, fromISO, monthDates, toISO, today } from "@/lib/dates";
import { PlanTabs } from "@/components/plan/plan-tabs";
import { habitStats, topHabits } from "@/lib/science";
import { useDataset, useStore } from "@/lib/store";
import type { Cadence, HabitCategory, ISODate } from "@/lib/types";

const shiftMonth = (iso: ISODate, n: number) => { const d = fromISO(iso); return toISO(new Date(d.getFullYear(), d.getMonth() + n, 1)); };

export default function HabitsPage() {
  const data = useDataset();
  const t = today();
  const [month, setMonth] = useState(t.slice(0, 8) + "01");
  const dates = useMemo(() => monthDates(month), [month]);
  const isCurrent = month.slice(0, 7) === t.slice(0, 7);
  const asOf = isCurrent ? t : dates.at(-1)!;

  const active = data.habits.filter((h) => !h.archived);
  const dailyStats = active.filter((h) => h.cadence === "daily").map((h) => habitStats(h, data.habitLogs, dates, asOf));
  const done = dailyStats.reduce((s, x) => s + x.done, 0);
  const possible = dailyStats.reduce((s, x) => s + x.possible, 0);

  const periods = useMemo(() => {
    return Array.from({ length: 6 }, (_, i) => {
      const m = shiftMonth(month, i - 5);
      return { label: fmt(m, { month: "short" }), dates: monthDates(m) };
    });
  }, [month]);

  const weekly = active.filter((h) => h.cadence === "weekly");
  const monthly = active.filter((h) => h.cadence === "monthly");
  const daily = active.filter((h) => h.cadence === "daily");
  const weekPeriods = useMemo(() => monthWeeks(dates).map((w, i) => ({ label: `Week ${i + 1}`, dates: w })), [dates]);
  const pctAll = possible ? Math.round((done / possible) * 100) : 0;
  const simple = useStore((s) => prefs(s.profile).simple);
  const affirmation = useStore((s) => s.profile.affirmation_text);

  // The year at a glance: daily-habit completion for each month so far.
  const year = useMemo(() => {
    const y = fromISO(month).getFullYear();
    return Array.from({ length: 12 }, (_, i) => {
      const m = toISO(new Date(y, i, 1));
      if (m > t) return { m, pct: null as number | null };
      const md = monthDates(m);
      if (!data.habitLogs.some((l) => l.date >= md[0] && l.date <= md.at(-1)!)) return { m, pct: null }; // not tracking yet
      const st = data.habits.filter((h) => !h.archived && h.cadence === "daily").map((h) => habitStats(h, data.habitLogs, md, t < md.at(-1)! ? t : md.at(-1)!));
      const pos = st.reduce((a, x) => a + x.possible, 0);
      return { m, pct: pos ? Math.round((st.reduce((a, x) => a + x.done, 0) / pos) * 100) : null };
    });
  }, [month, data.habits, data.habitLogs, t]);

  if (simple) return (
    <div className="mx-auto max-w-[560px] space-y-6">
      <header>
        <h1 className="display text-[36px] leading-none sm:text-[52px]">Habits</h1>
        {affirmation && <p className="mt-3 text-[15px] italic text-ink-2">I am… {affirmation.replace(/^I am\s*/i, "")}</p>}
      </header>
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[17px] font-semibold">Your week</h2>
          {daily.length < 5 && <AddHabit cadence="daily" />}
        </div>
        <WeekTracker habits={daily} />
      </section>
      {weekly.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-[17px] font-semibold">Weekly habits</h2>
          <PeriodMatrix habits={weekly} periods={weekPeriods} />
        </section>
      )}
      <Leaderboard stats={topHabits(dailyStats, 5)} />
    </div>
  );

  return (
    <div className="space-y-6">
      <header>
        <div className="mb-4"><PlanTabs /></div>
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <h1 className="display text-[36px] leading-none sm:text-[52px]">Habits</h1>
            <div className="-ml-2 mt-2 flex items-center gap-0.5">
              <button onClick={() => setMonth(shiftMonth(month, -1))} className="grid size-9 place-items-center rounded-full hover:bg-ink/5" aria-label="Previous month"><ChevronLeft className="size-4" /></button>
              <span className="min-w-[120px] text-center text-[15px] font-medium">{fmt(month, { month: "long", year: "numeric" })}</span>
              <button onClick={() => setMonth(shiftMonth(month, 1))} disabled={isCurrent} className="grid size-9 place-items-center rounded-full hover:bg-ink/5 disabled:opacity-30" aria-label="Next month"><ChevronRight className="size-4" /></button>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <div className="text-right">
              <div className="num text-[15px] font-semibold">{done} / {possible}</div>
              <div className="text-[12px] text-ink-2">ticked this month</div>
            </div>
            <Ring value={possible ? done / possible : 0} size={56}>
              <span className="num text-[13px]">{pctAll}%</span>
            </Ring>
          </div>
        </div>
      </header>

      {affirmation && <p className="-mt-2 text-[15px] italic text-ink-2">I am… {affirmation.replace(/^I am\s*/i, "")}</p>}

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[17px] font-semibold">Daily habits</h2>
          <AddHabit cadence="daily" />
        </div>
        <HabitTracker habits={daily} dates={dates} />
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[17px] font-semibold">Weekly habits</h2>
          <AddHabit cadence="weekly" />
        </div>
        {weekly.length ? <PeriodMatrix habits={weekly} periods={weekPeriods} /> : <p className="text-[13px] text-ink-2">Things you do once a week, like a long run or meal prep.</p>}
      </section>

      {monthly.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-[17px] font-semibold">Monthly habits</h2>
          <PeriodMatrix habits={monthly} periods={periods} />
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-[17px] font-semibold">This year</h2>
        <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-12">
          {year.map(({ m, pct }) => (
            <button key={m} onClick={() => pct !== null && setMonth(m)} disabled={pct === null}
              className={cn("rounded-[12px] border px-1 py-2 text-center", m === month ? "border-ink" : "border-line", pct === null ? "bg-transparent" : "bg-card")}>
              <span className="block text-[11px] text-ink-2">{fmt(m, { month: "short" })}</span>
              <span className={cn("num block text-[14px] font-semibold", pct === null && "text-ink-3")}>{pct === null ? "–" : `${pct}%`}</span>
            </button>
          ))}
        </div>
      </section>

      <Leaderboard stats={topHabits(dailyStats, 5)} />
    </div>
  );
}

function AddHabit({ cadence }: { cadence: Cadence }) {
  const add = useStore((s) => s.addHabit);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<HabitCategory>("recovery");
  const [goal, setGoal] = useState(cadence === "daily" ? "25" : "4");
  if (!open) return <Button variant="outline" size="sm" onClick={() => setOpen(true)}><Plus className="size-4" />Add</Button>;
  return (
    <form className="flex basis-full flex-wrap items-end gap-2 rounded-[16px] border border-line bg-card p-3" onSubmit={(e) => {
      e.preventDefault();
      if (!title.trim()) return;
      add({ title: title.trim(), cadence, category, target_per_month: Math.max(1, Number(goal) || 1) });
      setTitle(""); setOpen(false);
    }}>
      {cadence === "daily" && (
        <div className="scrollbar-none -mx-1 flex basis-full gap-1.5 overflow-x-auto px-1 pb-1">
          {STARTER_HABITS.map((s) => (
            <button key={s.title} type="button" onClick={() => { setTitle(s.title); setCategory(s.category); }}
              className={cn("h-8 shrink-0 rounded-full border px-3 text-[12px] font-medium", title === s.title ? "border-ink bg-ink text-on-ink" : "border-line bg-canvas")}>
              {s.title}
            </button>
          ))}
        </div>
      )}
      <input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder={cadence === "daily" ? "e.g. Wake up by 6" : "e.g. Long run"}
        className="h-10 min-w-0 flex-[1_1_100%] rounded-[10px] border border-line bg-canvas px-3 text-[14px] outline-none focus:border-ink sm:flex-[1_1_200px]" aria-label="Habit" />
      <select value={category} onChange={(e) => setCategory(e.target.value as HabitCategory)} aria-label="Category"
        className="h-10 flex-1 rounded-[10px] border border-line bg-canvas px-2 text-[14px] outline-none focus:border-ink sm:flex-none">
        {HABIT_CATEGORIES.map((c) => <option key={c} value={c}>{catLabel(c)}</option>)}
      </select>
      <label className="flex h-10 items-center gap-2 rounded-[10px] border border-line bg-canvas px-3 text-[13px] text-ink-2">
        Goal
        <input type="number" inputMode="numeric" min={1} max={cadence === "daily" ? 31 : 5} value={goal} onChange={(e) => setGoal(e.target.value)}
          className="num w-10 bg-transparent text-[14px] text-ink outline-none" aria-label="Month goal" />
      </label>
      <div className="flex gap-2">
        <Button size="sm" type="submit">Add habit</Button>
        <Button size="sm" variant="ghost" type="button" onClick={() => setOpen(false)}>Cancel</Button>
      </div>
    </form>
  );
}
