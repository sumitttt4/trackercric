"use client";
import { motion } from "framer-motion";
import { Fragment, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { SPRING, cn } from "@/lib/cn";
import { addDays, fmt, fmtWeekday, fromISO, today } from "@/lib/dates";
import { ChevronLeft, ChevronRight } from "@/components/ui/icons";
import { habitStats } from "@/lib/science";
import { useStore } from "@/lib/store";
import type { Habit, HabitCategory, ISODate } from "@/lib/types";

export const HABIT_CATEGORIES: HabitCategory[] = ["training", "school", "sleep", "nutrition", "hydration", "mobility", "recovery", "mindset"];

/** Starter habits for people learning a sport: training and everyday life side by side, like the paper tracker. */
export const STARTER_HABITS: Array<{ title: string; category: HabitCategory }> = [
  { title: "Practise a skill for 15 minutes", category: "training" },
  { title: "Sleep 8 hours", category: "sleep" },
  { title: "Drink 2 litres of water", category: "hydration" },
  { title: "Stretch for 10 minutes", category: "mobility" },
  { title: "Eat fruit or veg with lunch", category: "nutrition" },
  { title: "No phone an hour before bed", category: "sleep" },
  { title: "Warm up before training", category: "training" },
  { title: "Read or study for 20 minutes", category: "school" },
];
export const catLabel = (c: HabitCategory | null) => (c === "school" ? "Study" : c ? c[0].toUpperCase() + c.slice(1) : "Other");

const WEEKS = [[1, 7], [8, 14], [15, 21], [22, 28], [29, 31]] as const;
export const monthWeeks = (dates: ISODate[]) =>
  WEEKS.map(([a, b]) => dates.filter((d) => { const n = fromISO(d).getDate(); return n >= a && n <= b; })).filter((w) => w.length);

const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

/**
 * The monthly habit sheet: habits down the side, days across, split into weeks.
 * Phones show one week at a time (tap a week to switch); wide screens show the whole month.
 */
export function HabitTracker({ habits, dates }: { habits: Habit[]; dates: ISODate[] }) {
  const logs = useStore((s) => s.habitLogs);
  const toggle = useStore((s) => s.toggleHabit);
  const t = today();
  const done = useMemo(() => new Set(logs.filter((l) => l.completed).map((l) => `${l.habit_id}|${l.date}`)), [logs]);
  const weeks = monthWeeks(dates);
  const current = Math.max(0, weeks.findIndex((w) => w.includes(t)));
  const [week, setWeek] = useState<number | null>(null);
  const sel = Math.min(week ?? (weeks.some((w) => w.includes(t)) ? current : weeks.length - 1), weeks.length - 1);
  const [editing, setEditing] = useState<string | null>(null);

  const dayDone = (d: ISODate) => habits.filter((h) => done.has(`${h.id}|${d}`)).length;
  const weekPct = (w: ISODate[]) => {
    const past = w.filter((d) => d <= t);
    return pct(past.reduce((s, d) => s + dayDone(d), 0), past.length * habits.length);
  };

  if (!habits.length) return <p className="rounded-[20px] border border-dashed border-line p-6 text-center text-[14px] text-ink-2">No daily habits yet. Add one to start your sheet.</p>;

  return (
    <div className="space-y-3">
      {/* Weekly summary, which doubles as the week picker on phones */}
      <div className="grid grid-cols-5 gap-1.5" role="tablist" aria-label="Weeks">
        {weeks.map((w, i) => {
          const future = w[0] > t;
          return (
            <button key={i} role="tab" aria-selected={i === sel} onClick={() => setWeek(i)}
              className={cn("rounded-[12px] border px-1 py-2 text-center transition-colors xl:pointer-events-none",
                i === sel ? "border-ink bg-ink text-on-ink xl:border-line xl:bg-card xl:text-ink" : "border-line bg-card")}>
              <span className={cn("block text-[11px]", i === sel ? "text-on-ink/70 xl:text-ink-2" : "text-ink-2")}>Week {i + 1}</span>
              <span className="num block text-[15px] font-semibold">{future ? "–" : `${weekPct(w)}%`}</span>
            </button>
          );
        })}
      </div>

      <div className="overflow-x-auto scrollbar-none rounded-[20px] border border-line bg-card">
        <table className="w-full table-fixed border-separate border-spacing-0 text-[13px] xl:w-max xl:min-w-full xl:table-auto">
          <thead>
            <tr>
              <th className="sticky left-0 z-10 w-auto bg-card py-3 pl-3.5 pr-2 text-left text-[12px] font-normal text-ink-2 sm:pl-4">Habit</th>
              {weeks.map((w, wi) => w.map((d, di) => (
                <th key={d} className={cn("w-[33px] px-0.5 py-3 text-center font-normal sm:w-[40px] xl:w-auto xl:px-[2px]", wi !== sel && "hidden xl:table-cell", wi > 0 && di === 0 && "xl:border-l xl:border-line xl:pl-1.5")}>
                  <span className="block text-[10px] leading-tight text-ink-3">{fmtWeekday(d).slice(0, 1)}</span>
                  <span className={cn("num block text-[12px] leading-tight", d === t ? "font-semibold text-accent" : "text-ink-2")}>{fromISO(d).getDate()}</span>
                </th>
              )))}
              <th className="hidden w-[124px] py-3 pl-3 pr-4 text-right text-[12px] font-normal text-ink-2 lg:table-cell xl:w-auto">Progress</th>
            </tr>
          </thead>
          <tbody>
            {habits.map((h) => {
              const s = habitStats(h, logs, dates, t);
              const goal = h.target_per_month || dates.length;
              const p = pct(s.done, goal); // can pass 100%: beating the goal counts
              return (
                <Fragment key={h.id}>
                  <tr>
                    <td className="sticky left-0 z-10 border-t border-line bg-card py-2 pl-3.5 pr-2 sm:pl-4 xl:min-w-[200px] xl:max-w-[240px]">
                      <button onClick={() => setEditing(editing === h.id ? null : h.id)} className="block w-full text-left" aria-expanded={editing === h.id}>
                        <span className="line-clamp-2 text-[13px] leading-snug text-ink">{h.title}</span>
                        <span className={cn("num mt-0.5 block text-[11px] lg:hidden", p >= 100 ? "font-semibold text-accent" : "text-ink-2")}>{s.done} / {goal} · {p}%</span>
                      </button>
                    </td>
                    {weeks.map((w, wi) => w.map((d, di) => {
                      const on = done.has(`${h.id}|${d}`);
                      const future = d > t;
                      return (
                        <td key={d} className={cn("border-t border-line px-0.5 py-2 text-center xl:px-[2px]", wi !== sel && "hidden xl:table-cell", wi > 0 && di === 0 && "xl:border-l xl:pl-1.5")}>
                          <motion.button disabled={future} onClick={() => toggle(h.id, d)} whileTap={{ scale: 0.8 }} transition={SPRING}
                            aria-label={`${h.title}, ${d}: ${on ? "done" : "not done"}`} aria-pressed={on}
                            className={cn("mx-auto grid size-[28px] place-items-center rounded-[8px] transition-colors sm:size-[30px] xl:size-[22px] xl:rounded-[5px]",
                              on ? "bg-accent text-white" : future ? "border border-dashed border-line" : "border border-line bg-canvas hover:border-line-strong",
                              d === t && !on && "border-ink")}>
                            {on && <svg viewBox="0 0 16 16" className="size-3.5 xl:size-3" aria-hidden><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                          </motion.button>
                        </td>
                      );
                    }))}
                    <td className="hidden border-t border-line py-2 pl-3 pr-4 lg:table-cell">
                      <div className="num text-right text-[13px]">{s.done} / {goal}</div>
                      <div className="mt-1 flex items-center gap-2">
                        <div className="h-1.5 w-16 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-accent" style={{ width: `${Math.min(100, p)}%` }} /></div>
                        <span className={cn("num w-9 text-right text-[11px]", p >= 100 ? "font-semibold text-accent" : "text-ink-2")}>{p}%</span>
                      </div>
                    </td>
                  </tr>
                  {editing === h.id && (
                    <tr><td colSpan={99} className="border-t border-line bg-card-warm p-0"><HabitEditor habit={h} onDone={() => setEditing(null)} /></td></tr>
                  )}
                </Fragment>
              );
            })}
            <tr>
              <td className="sticky left-0 z-10 border-t border-line bg-card py-2.5 pl-3.5 pr-2 text-[12px] text-ink-2 sm:pl-4">Done</td>
              {weeks.map((w, wi) => w.map((d, di) => (
                <td key={d} className={cn("num border-t border-line px-0.5 py-2.5 text-center text-[11px] xl:px-[2px]", wi !== sel && "hidden xl:table-cell", wi > 0 && di === 0 && "xl:border-l xl:pl-1.5", d > t ? "text-ink-3" : "text-ink")}>
                  {d > t ? "" : `${pct(dayDone(d), habits.length)}%`}
                </td>
              )))}
              <td className="hidden border-t border-line lg:table-cell" />
            </tr>
          </tbody>
        </table>
      </div>
      {(() => {
        const over = habits.filter((h) => habitStats(h, logs, dates, t).done >= (h.target_per_month || dates.length)).length;
        return over > 0 ? <p className="text-[14px] font-medium text-accent">Goal reached on {over} habit{over === 1 ? "" : "s"} this month. Keep going!</p> : null;
      })()}
      <p className="text-[12px] text-ink-3">Tap a box to tick it off. Tap a habit to change its name, category or monthly goal.</p>
    </div>
  );
}

function HabitEditor({ habit, onDone }: { habit: Habit; onDone: () => void }) {
  const update = useStore((s) => s.updateHabit);
  const archive = useStore((s) => s.archiveHabit);
  const [title, setTitle] = useState(habit.title);
  const [category, setCategory] = useState<HabitCategory | "">(habit.category ?? "");
  const [goal, setGoal] = useState(String(habit.target_per_month));
  return (
    <form className="flex flex-wrap items-end gap-2 p-3 sm:p-4" onSubmit={(e) => {
      e.preventDefault();
      if (!title.trim()) return;
      update(habit.id, { title: title.trim(), category: category || null, target_per_month: Math.max(1, Math.min(31, Number(goal) || 1)) });
      onDone();
    }}>
      <label className="min-w-0 flex-[1_1_100%] sm:flex-[1_1_220px]">
        <span className="text-[12px] text-ink-2">Habit</span>
        <input value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1 h-10 w-full rounded-[10px] border border-line bg-card px-3 text-[14px] outline-none focus:border-ink" />
      </label>
      <label className="flex-1 sm:flex-none">
        <span className="text-[12px] text-ink-2">Category</span>
        <select value={category} onChange={(e) => setCategory(e.target.value as HabitCategory)} className="mt-1 h-10 w-full rounded-[10px] border border-line bg-card px-2 text-[14px] outline-none focus:border-ink">
          <option value="">Other</option>
          {HABIT_CATEGORIES.map((c) => <option key={c} value={c}>{catLabel(c)}</option>)}
        </select>
      </label>
      <label className="w-24">
        <span className="text-[12px] text-ink-2">Month goal</span>
        <input type="number" inputMode="numeric" min={1} max={31} value={goal} onChange={(e) => setGoal(e.target.value)} className="num mt-1 h-10 w-full rounded-[10px] border border-line bg-card px-3 text-[14px] outline-none focus:border-ink" />
      </label>
      <div className="flex w-full items-center gap-2 sm:w-auto">
        <Button size="sm" type="submit">Save</Button>
        <Button size="sm" variant="ghost" type="button" onClick={onDone}>Cancel</Button>
        <button type="button" onClick={() => { if (confirm(`Remove "${habit.title}"? Its history is kept.`)) { archive(habit.id); onDone(); } }}
          className="ml-auto px-2 text-[13px] text-ink-2 hover:text-stop sm:ml-2">Remove</button>
      </div>
    </form>
  );
}

/** Weekly goal from the monthly one: a goal of 25 a month is 6 a week. */
export const weekGoal = (h: Habit) => Math.max(1, Math.min(7, Math.round(((h.target_per_month || 30) * 7) / 30)));

/**
 * Simple mode's habit view: one week, Monday to Sunday, with each habit's % of its weekly goal.
 * Beating the goal counts, so it can pass 100%.
 */
export function WeekTracker({ habits }: { habits: Habit[] }) {
  const logs = useStore((s) => s.habitLogs);
  const toggle = useStore((s) => s.toggleHabit);
  const t = today();
  const [offset, setOffset] = useState(0);
  const [editing, setEditing] = useState<string | null>(null);
  const monday = addDays(t, -((fromISO(t).getDay() + 6) % 7) + offset * 7);
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const done = useMemo(() => new Set(logs.filter((l) => l.completed).map((l) => `${l.habit_id}|${l.date}`)), [logs]);
  const rows = habits.map((h) => {
    const n = days.filter((d) => done.has(`${h.id}|${d}`)).length;
    const goal = weekGoal(h);
    return { h, n, goal, p: pct(n, goal) };
  });
  const total = rows.reduce((a, r) => a + Math.min(r.n, r.goal), 0);
  const goals = rows.reduce((a, r) => a + r.goal, 0);

  if (!habits.length) return <p className="rounded-[20px] border border-dashed border-line p-6 text-center text-[14px] text-ink-2">No habits yet. Add 3 to 5 to start.</p>;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="-ml-2 flex items-center">
          <button onClick={() => setOffset(offset - 1)} className="grid size-9 place-items-center rounded-full hover:bg-ink/5" aria-label="Previous week"><ChevronLeft className="size-4" /></button>
          <span className="min-w-[128px] text-center text-[14px] font-medium">
            {offset === 0 ? "This week" : offset === -1 ? "Last week" : `${fmt(days[0], { day: "numeric", month: "short" })} – ${fmt(days[6], { day: "numeric", month: "short" })}`}
          </span>
          <button onClick={() => setOffset(offset + 1)} disabled={offset >= 0} className="grid size-9 place-items-center rounded-full hover:bg-ink/5 disabled:opacity-30" aria-label="Next week"><ChevronRight className="size-4" /></button>
        </div>
        <span className="num text-[15px] font-semibold">{pct(total, goals)}%</span>
      </div>

      <div className="rounded-[20px] border border-line bg-card">
        <div className="grid grid-cols-[minmax(0,1fr)_repeat(7,32px)] items-center gap-y-0 px-3 pt-3 sm:grid-cols-[minmax(0,1fr)_repeat(7,40px)] sm:px-4">
          <span className="text-[12px] text-ink-2">Habit</span>
          {days.map((d) => (
            <span key={d} className="text-center">
              <span className="block text-[10px] text-ink-3">{fmtWeekday(d).slice(0, 1)}</span>
              <span className={cn("num block text-[12px]", d === t ? "font-semibold text-accent" : "text-ink-2")}>{fromISO(d).getDate()}</span>
            </span>
          ))}
        </div>
        <ul className="mt-2">
          {rows.map(({ h, n, goal, p }) => (
            <li key={h.id} className="border-t border-line">
              <div className="grid grid-cols-[minmax(0,1fr)_repeat(7,32px)] items-center px-3 py-2.5 sm:grid-cols-[minmax(0,1fr)_repeat(7,40px)] sm:px-4">
                <button onClick={() => setEditing(editing === h.id ? null : h.id)} className="min-w-0 pr-2 text-left" aria-expanded={editing === h.id}>
                  <span className="line-clamp-2 text-[13px] leading-snug">{h.title}</span>
                  <span className={cn("num mt-0.5 block text-[11px]", p >= 100 ? "font-semibold text-accent" : "text-ink-2")}>{n} / {goal} · {p}%</span>
                </button>
                {days.map((d) => {
                  const on = done.has(`${h.id}|${d}`);
                  const future = d > t;
                  return (
                    <motion.button key={d} disabled={future} onClick={() => toggle(h.id, d)} whileTap={{ scale: 0.8 }} transition={SPRING}
                      aria-label={`${h.title}, ${d}: ${on ? "done" : "not done"}`} aria-pressed={on}
                      className={cn("mx-auto grid size-[28px] place-items-center rounded-[8px] sm:size-8",
                        on ? "bg-accent text-white" : future ? "border border-dashed border-line" : "border border-line bg-canvas", d === t && !on && "border-ink")}>
                      {on && <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                    </motion.button>
                  );
                })}
              </div>
              {editing === h.id && <div className="border-t border-line bg-card-warm"><HabitEditor habit={h} onDone={() => setEditing(null)} /></div>}
            </li>
          ))}
        </ul>
      </div>
      {rows.some((r) => r.p >= 100) && <p className="text-[14px] font-medium text-accent">Weekly goal reached on {rows.filter((r) => r.p >= 100).length} habit{rows.filter((r) => r.p >= 100).length === 1 ? "" : "s"}. Keep going!</p>}
      <p className="text-[12px] text-ink-3">Tap a habit to change its name or goal. Weekly goal comes from the monthly one.</p>
    </div>
  );
}
