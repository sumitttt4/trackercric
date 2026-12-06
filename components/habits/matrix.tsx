"use client";
import { motion } from "framer-motion";
import { Archive } from "@/components/ui/icons";
import { Fragment, useMemo } from "react";
import { SPRING, cn } from "@/lib/cn";
import { fmtWeekday, fromISO, today } from "@/lib/dates";
import { habitStats } from "@/lib/science";
import { useStore } from "@/lib/store";
import type { Habit, ISODate } from "@/lib/types";

const WEEKS = [[1, 7], [8, 14], [15, 21], [22, 28], [29, 31]] as const;

/** 31-day matrix, grouped into Weeks 1–5 like the original spreadsheet. */
export function DailyMatrix({ habits, dates }: { habits: Habit[]; dates: ISODate[] }) {
  const logs = useStore((s) => s.habitLogs);
  const toggle = useStore((s) => s.toggleHabit);
  const archive = useStore((s) => s.archiveHabit);
  const t = today();
  const done = useMemo(() => new Set(logs.filter((l) => l.completed).map((l) => `${l.habit_id}|${l.date}`)), [logs]);
  const weeks = WEEKS.map(([a, b]) => dates.filter((d) => { const n = fromISO(d).getDate(); return n >= a && n <= b; })).filter((w) => w.length);
  const dayTotals = dates.map((d) => habits.filter((h) => done.has(`${h.id}|${d}`)).length);

  return (
    <div className="overflow-x-auto scrollbar-none rounded-[20px] border border-line bg-card">
      <table className="w-max min-w-full border-separate border-spacing-0 text-[13px]">
        <thead>
          <tr>
            <th className="sticky left-0 z-10 bg-card px-4 pb-1 pt-4 text-left font-normal text-ink-2" rowSpan={2}>Habit</th>
            {weeks.map((w, i) => (
              <th key={i} colSpan={w.length} className={cn("pt-4 pb-1 text-left font-medium text-ink", i > 0 && "border-l border-line")}>
                <span className="pl-2">Week {i + 1}</span>
              </th>
            ))}
            <th colSpan={3} className="border-l border-line pt-4 pb-1 pl-3 pr-4 text-left font-medium">Month</th>
          </tr>
          <tr>
            {weeks.map((w, wi) => w.map((d, di) => (
              <th key={d} className={cn("px-[3px] xl:px-[2px] pb-2 text-center font-normal", wi > 0 && di === 0 && "border-l border-line pl-2", wi === 0 && di === 0 && "pl-2")}>
                <span className={cn("num block text-[11px] leading-tight", d === t ? "font-semibold text-accent" : "text-ink-2")}>{fromISO(d).getDate()}</span>
                <span className="block text-[9px] leading-tight text-ink-3">{fmtWeekday(d).slice(0, 2)}</span>
              </th>
            )))}
            <th className="border-l border-line px-3 pb-2 text-right text-[11px] font-normal text-ink-2">Done</th>
            <th className="px-2 pb-2 text-right text-[11px] font-normal text-ink-2">%</th>
            <th className="px-4 pb-2 text-right text-[11px] font-normal text-ink-2">Best</th>
          </tr>
        </thead>
        <tbody>
          {habits.map((h) => {
            const s = habitStats(h, logs, dates, t);
            return (
              <tr key={h.id} className="group">
                <td className="sticky left-0 z-10 max-w-[180px] border-t border-line bg-card py-1.5 pl-4 pr-3">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-[13px] text-ink" title={h.title}>{h.title}</span>
                    <button onClick={() => confirm(`Archive "${h.title}"? Its history is kept.`) && archive(h.id)}
                      className="opacity-0 transition-opacity focus:opacity-100 group-hover:opacity-100" aria-label={`Archive ${h.title}`}>
                      <Archive className="size-3.5 text-ink-3 hover:text-ink" />
                    </button>
                  </div>
                </td>
                {weeks.map((w, wi) => w.map((d, di) => {
                  const on = done.has(`${h.id}|${d}`);
                  const future = d > t;
                  return (
                    <td key={d} className={cn("border-t border-line px-[3px] xl:px-[2px] py-1.5", wi > 0 && di === 0 && "border-l pl-2", wi === 0 && di === 0 && "pl-2")}>
                      <motion.button
                        disabled={future} onClick={() => toggle(h.id, d)} whileTap={{ scale: 0.75 }} transition={SPRING}
                        aria-label={`${h.title}, ${d}: ${on ? "done" : "not done"}`} aria-pressed={on}
                        className={cn("block size-[22px] rounded-[5px] transition-colors xl:size-[19px] xl:rounded-[4px]",
                          on ? "bg-accent" : future ? "border border-dashed border-line" : "bg-card-warm hover:bg-line",
                          d === t && !on && "ring-[1.5px] ring-ink ring-inset")}
                      />
                    </td>
                  );
                }))}
                <td className="num border-l border-t border-line px-3 text-right">{s.done}</td>
                <td className="num border-t border-line px-2 text-right">{Math.round(s.pct * 100)}</td>
                <td className="num border-t border-line px-4 text-right text-ink-2">{s.longestStreak}</td>
              </tr>
            );
          })}
          {/* Daily completion row (Tracker 1 progress line) */}
          <tr>
            <td className="sticky left-0 z-10 border-t border-line bg-card py-3 pl-4 text-[12px] text-ink-2">Completed</td>
            {weeks.map((w, wi) => w.map((d, di) => {
              const n = dayTotals[dates.indexOf(d)];
              const pct = habits.length ? n / habits.length : 0;
              return (
                <td key={d} className={cn("border-t border-line px-[3px] xl:px-[2px] py-3 align-bottom", wi > 0 && di === 0 && "border-l pl-2", wi === 0 && di === 0 && "pl-2")}>
                  {d <= t && (
                    <div className="flex h-8 w-[22px] items-end xl:w-[19px]" title={`${n} of ${habits.length}`}>
                      <div className="w-full rounded-[3px] bg-ink" style={{ height: `${Math.max(6, pct * 100)}%`, opacity: 0.25 + pct * 0.75 }} />
                    </div>
                  )}
                </td>
              );
            }))}
            <td colSpan={3} className="border-l border-t border-line" />
          </tr>
        </tbody>
      </table>
    </div>
  );
}

/** Weekly or monthly habits: one cell per period. */
export function PeriodMatrix({ habits, periods }: { habits: Habit[]; periods: Array<{ label: string; dates: ISODate[] }> }) {
  const logs = useStore((s) => s.habitLogs);
  const toggle = useStore((s) => s.toggleHabit);
  const t = today();
  if (!habits.length) return <p className="rounded-[20px] border border-dashed border-line px-5 py-8 text-center text-sm text-ink-2">No habits on this cadence yet. Add one below.</p>;
  return (
    <div className="rounded-[20px] border border-line bg-card [--col:38px] sm:[--col:64px]">
      <div className="grid" style={{ gridTemplateColumns: `minmax(0,1fr) repeat(${periods.length}, var(--col))` }}>
        <div className="py-3 pl-3.5 text-[12px] text-ink-2 sm:pl-4">Habit</div>
        {periods.map((p, i) => (
          <div key={p.label} className="py-3 text-center text-[12px] text-ink-2">
            <span className="sm:hidden">{p.label.startsWith("Week") ? `W${i + 1}` : p.label}</span><span className="hidden sm:inline">{p.label}</span>
          </div>
        ))}
        {habits.map((h) => (
          <Fragment key={h.id}>
            <div className="flex items-center border-t border-line py-2.5 pl-3.5 pr-2 text-[13px] leading-snug sm:pl-4 sm:text-[14px]"><span className="line-clamp-2">{h.title}</span></div>
            {periods.map((p) => {
              const hit = logs.find((l) => l.habit_id === h.id && l.completed && p.dates.includes(l.date));
              const started = p.dates[0] <= t;
              const target = p.dates.includes(t) ? t : p.dates.filter((d) => d <= t).at(-1) ?? p.dates[0];
              return (
                <div key={p.label} className="grid place-items-center border-t border-line py-2">
                  <motion.button whileTap={{ scale: 0.85 }} transition={SPRING} disabled={!started}
                    onClick={() => (hit ? toggle(h.id, hit.date, false) : toggle(h.id, target, true))}
                    aria-pressed={!!hit} aria-label={`${h.title}, ${p.label}: ${hit ? "done" : "not done"}`}
                    className={cn("grid size-[30px] place-items-center rounded-[8px] transition-colors sm:size-8",
                      hit ? "bg-accent text-white" : started ? "border border-line bg-canvas hover:border-line-strong" : "border border-dashed border-line")}>
                    {hit && <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                  </motion.button>
                </div>
              );
            })}
          </Fragment>
        ))}
      </div>
    </div>
  );
}
