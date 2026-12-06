"use client";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { Leaderboard } from "@/components/habits/leaderboard";
import { DailyMatrix, PeriodMatrix } from "@/components/habits/matrix";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/controls";
import { Ring } from "@/components/ui/ring";
import { fmt, fromISO, monthDates, toISO, today } from "@/lib/dates";
import { monthlyReflection } from "@/lib/insights";
import { habitStats, topHabits } from "@/lib/science";
import { useDataset, useStore } from "@/lib/store";
import type { Cadence, HabitCategory, ISODate } from "@/lib/types";

const shiftMonth = (iso: ISODate, n: number) => { const d = fromISO(iso); return toISO(new Date(d.getFullYear(), d.getMonth() + n, 1)); };

export default function HabitsPage() {
  const data = useDataset();
  const t = today();
  const [month, setMonth] = useState(t.slice(0, 8) + "01");
  const [cadence, setCadence] = useState<Cadence>("daily");
  const dates = useMemo(() => monthDates(month), [month]);
  const isCurrent = month.slice(0, 7) === t.slice(0, 7);
  const asOf = isCurrent ? t : dates.at(-1)!;

  const active = data.habits.filter((h) => !h.archived);
  const list = active.filter((h) => h.cadence === cadence);
  const dailyStats = active.filter((h) => h.cadence === "daily").map((h) => habitStats(h, data.habitLogs, dates, asOf));
  const done = dailyStats.reduce((s, x) => s + x.done, 0);
  const possible = dailyStats.reduce((s, x) => s + x.possible, 0);

  const periods = useMemo(() => {
    if (cadence === "weekly") {
      return [0, 1, 2, 3, 4].map((i) => ({ label: `Week ${i + 1}`, dates: dates.slice(i * 7, i * 7 + 7) })).filter((p) => p.dates.length);
    }
    return Array.from({ length: 6 }, (_, i) => {
      const m = shiftMonth(month, i - 5);
      return { label: fmt(m, { month: "short" }), dates: monthDates(m) };
    });
  }, [cadence, dates, month]);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="serif text-[44px] leading-none sm:text-[52px]">Habits</h1>
          <div className="mt-3 flex items-center gap-1">
            <button onClick={() => setMonth(shiftMonth(month, -1))} className="grid size-8 place-items-center rounded-full hover:bg-black/5" aria-label="Previous month"><ChevronLeft className="size-4" /></button>
            <span className="min-w-[132px] text-center text-[15px] font-medium">{fmt(month, { month: "long", year: "numeric" })}</span>
            <button onClick={() => setMonth(shiftMonth(month, 1))} disabled={isCurrent} className="grid size-8 place-items-center rounded-full hover:bg-black/5 disabled:opacity-30" aria-label="Next month"><ChevronRight className="size-4" /></button>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-[13px] text-ink-2">Daily habits this month</div>
            <div className="num text-[15px]">{done} of {possible} done</div>
          </div>
          <Ring value={possible ? done / possible : 0} size={64}>
            <span className="num text-[14px]">{possible ? Math.round((done / possible) * 100) : 0}%</span>
          </Ring>
        </div>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented id="cadence" value={cadence} onChange={setCadence} options={[
          { value: "daily", label: "Daily" }, { value: "weekly", label: "Weekly" }, { value: "monthly", label: "Monthly" },
        ]} />
        <AddHabit cadence={cadence} />
      </div>

      {cadence === "daily" ? <DailyMatrix habits={list} dates={dates} /> : <PeriodMatrix habits={list} periods={periods} />}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Leaderboard stats={topHabits(dailyStats, 10)} />
        <section className="rounded-[20px] border border-line bg-card-warm p-5">
          <div className="flex items-center gap-2.5 text-[13px] text-ink-2">
            <span className="ai-pulse grid size-2 place-items-center"><span className="relative size-2 rounded-full bg-accent" /></span>
            Monthly reflection
          </div>
          <p className="serif mt-3 text-[24px] leading-snug">{monthlyReflection(data, asOf)}</p>
          <ReflectionPrompt key={month} month={month} />
        </section>
      </div>
    </div>
  );
}

function ReflectionPrompt({ month }: { month: ISODate }) {
  const key = `cadence-reflection-${month.slice(0, 7)}`;
  const [text, setText] = useState(() => (typeof window === "undefined" ? "" : localStorage.getItem(key) ?? ""));
  return (
    <label className="mt-5 block">
      <span className="text-[13px] text-ink-2">What will you change next month?</span>
      <textarea value={text} onChange={(e) => { setText(e.target.value); localStorage.setItem(key, e.target.value); }}
        placeholder="Phone stays in the kitchen until after breakfast."
        className="mt-2 min-h-20 w-full resize-none rounded-[12px] border border-line bg-card px-3.5 py-3 text-[15px] outline-none placeholder:text-ink-3 focus:border-ink" />
    </label>
  );
}

function AddHabit({ cadence }: { cadence: Cadence }) {
  const add = useStore((s) => s.addHabit);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<HabitCategory>("recovery");
  if (!open) return <Button variant="outline" size="sm" onClick={() => setOpen(true)}><Plus className="size-4" />Add {cadence} habit</Button>;
  return (
    <form className="flex flex-wrap items-center gap-2" onSubmit={(e) => {
      e.preventDefault();
      if (!title.trim()) return;
      add({ title: title.trim(), cadence, category });
      setTitle(""); setOpen(false);
    }}>
      <input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. 10 minutes of breathwork"
        className="h-9 w-56 rounded-full border border-line bg-card px-3.5 text-[13px] outline-none focus:border-ink" aria-label="Habit title" />
      <select value={category} onChange={(e) => setCategory(e.target.value as HabitCategory)} aria-label="Category"
        className="h-9 rounded-full border border-line bg-card px-3 text-[13px] outline-none focus:border-ink">
        {["hydration", "nutrition", "mobility", "recovery", "mindset", "training"].map((c) => <option key={c} value={c}>{c[0].toUpperCase() + c.slice(1)}</option>)}
      </select>
      <Button size="sm" type="submit">Add habit</Button>
      <Button size="sm" variant="ghost" type="button" onClick={() => setOpen(false)}>Cancel</Button>
    </form>
  );
}
