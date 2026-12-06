"use client";
import { AnimatePresence, motion } from "framer-motion";
import { Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { LoadChart, type LoadPoint } from "@/components/training/load-chart";
import { Button } from "@/components/ui/button";
import { PanelHeader, Segmented } from "@/components/ui/controls";
import { ZONE_TONE, ZonePill } from "@/components/ui/zone";
import { SPRING } from "@/lib/cn";
import { addDays, fmtShort, fmtWeekday, today } from "@/lib/dates";
import { daysAgoLabel } from "@/lib/insights";
import { acwr, acwrZone, dailyAcwrSeries, weeklyLoads } from "@/lib/science";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/ui";

const rpeColor = (r: number) => (r <= 3 ? ZONE_TONE.green.hex : r <= 6 ? "#141413" : r <= 8 ? ZONE_TONE.amber.hex : ZONE_TONE.red.hex);

export default function TrainingPage() {
  const sessions = useStore((s) => s.sessions);
  const del = useStore((s) => s.deleteSession);
  const open = useUI((s) => s.open);
  const t = today();
  const [view, setView] = useState<"weekly" | "daily">("weekly");
  const [days, setDays] = useState(14);

  const now = acwr(sessions, t);
  const zone = acwrZone(now.ratio);
  const points: LoadPoint[] = useMemo(() => view === "weekly"
    ? weeklyLoads(sessions, t, 6).map((w, i, a) => ({ label: fmtShort(w.end), sub: `Week ending ${fmtShort(w.end)}, ${w.sessions} sessions`, load: w.load, acwr: w.acwr, highlight: i === a.length - 1 }))
    : dailyAcwrSeries(sessions, t, 28).map((d, i, a) => ({ label: fmtShort(d.date), sub: `${fmtWeekday(d.date)} ${fmtShort(d.date)}`, load: d.load, acwr: d.acwr, highlight: i >= a.length - 7 })),
  [sessions, t, view]);

  const feed = useMemo(() => {
    const sorted = [...sessions].filter((s) => s.date > addDays(t, -days)).sort((a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at));
    const groups = new Map<string, typeof sorted>();
    for (const s of sorted) groups.set(s.date, [...(groups.get(s.date) ?? []), s]);
    return [...groups.entries()];
  }, [sessions, days, t]);

  const week = sessions.filter((s) => s.date > addDays(t, -7));
  const monotonyLoads = Array.from({ length: 7 }, (_, i) => week.filter((s) => s.date === addDays(t, -i)).reduce((a, b) => a + b.load_au, 0));
  const mean = monotonyLoads.reduce((a, b) => a + b, 0) / 7;
  const sd = Math.sqrt(monotonyLoads.reduce((a, b) => a + (b - mean) ** 2, 0) / 7);
  const monotony = sd > 0 ? mean / sd : null;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="serif text-[44px] leading-none sm:text-[52px]">Training load</h1>
          <p className="mt-2 max-w-[56ch] text-[15px] text-ink-2">Session load is minutes × effort (RPE). Your workload ratio compares this week with your four-week average.</p>
        </div>
        <Button onClick={() => open("session")}><Plus className="size-4" />Log session</Button>
      </header>

      <section className="grid grid-cols-2 gap-px overflow-hidden rounded-[20px] border border-line bg-line sm:grid-cols-4">
        <Metric label="Workload ratio" value={now.ratio?.toFixed(2) ?? "–"} color={zone === "red" ? ZONE_TONE.red.hex : zone === "amber" ? ZONE_TONE.amber.hex : undefined}
          foot={zone === "low" ? <span className="text-[12px] text-ink-2">Below 0.8</span> : zone ? <ZonePill zone={zone} className="h-6 text-[12px]" label={zone === "green" ? "Sweet spot" : zone === "amber" ? "Caution" : "High risk"} /> : null} />
        <Metric label="This week" value={now.acute.toLocaleString()} unit="AU" foot={<span className="text-[12px] text-ink-2">{week.length} sessions</span>} />
        <Metric label="4-week average" value={now.chronic.toLocaleString()} unit="AU" foot={<span className="text-[12px] text-ink-2">per week</span>} />
        <Metric label="Monotony" value={monotony?.toFixed(2) ?? "–"} foot={<span className="text-[12px] text-ink-2">{monotony && monotony > 2 ? "Too samey, vary intensity" : "Healthy variation"}</span>} />
      </section>

      <section className="panel p-5">
        <PanelHeader title={view === "weekly" ? "Weekly load, last 6 weeks" : "Daily load, last 28 days"} sub="Tap a bar for details">
          <Segmented id="load-view" value={view} onChange={setView} options={[{ value: "weekly", label: "Weekly" }, { value: "daily", label: "Daily" }]} />
        </PanelHeader>
        <div className="mt-4"><LoadChart points={points} /></div>
      </section>

      <section className="panel p-5">
        <PanelHeader title="Sessions" sub={`Last ${days} days`} />
        <div className="mt-2">
          {feed.length === 0 && <p className="py-8 text-center text-sm text-ink-2">No sessions yet. Log your first one to start tracking load.</p>}
          {feed.map(([date, items]) => (
            <div key={date} className="border-t border-line py-3 first:border-t-0">
              <div className="flex items-baseline justify-between text-[12px] text-ink-2">
                <span>{daysAgoLabel(date, t)}{daysAgoLabel(date, t).includes("ago") ? `, ${fmtWeekday(date)} ${fmtShort(date)}` : ""}</span>
                <span className="num">{items.reduce((a, b) => a + b.load_au, 0)} AU</span>
              </div>
              <AnimatePresence initial={false}>
                {items.map((s) => (
                  <motion.div key={s.id} layout exit={{ opacity: 0, height: 0 }} transition={SPRING} className="group mt-2 flex items-center gap-3">
                    <span className="num grid size-9 shrink-0 place-items-center rounded-[10px] text-[13px] font-medium text-white" style={{ background: rpeColor(s.rpe) }} title={`RPE ${s.rpe}`}>
                      {s.rpe}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[15px] font-medium">{s.session_type}</div>
                      <div className="truncate text-[13px] text-ink-2">
                        <span className="num">{s.duration_minutes} min × RPE {s.rpe}</span>{s.notes ? `. ${s.notes}` : ""}
                      </div>
                    </div>
                    <span className="num text-[15px]">{s.load_au}<span className="ml-0.5 text-[11px] text-ink-3">AU</span></span>
                    <button onClick={() => confirm(`Delete ${s.session_type} on ${fmtShort(s.date)}?`) && del(s.id)} aria-label={`Delete ${s.session_type}`}
                      className="grid size-8 place-items-center rounded-full text-ink-3 opacity-0 transition-opacity hover:bg-black/5 hover:text-ink focus:opacity-100 group-hover:opacity-100">
                      <Trash2 className="size-4" />
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          ))}
          {sessions.some((s) => s.date <= addDays(t, -days)) && (
            <button onClick={() => setDays((d) => d + 14)} className="mt-2 w-full rounded-full border border-line py-2.5 text-[13px] text-ink-2 hover:border-line-strong hover:text-ink">
              Show two more weeks
            </button>
          )}
        </div>
      </section>
    </div>
  );
}

function Metric({ label, value, unit, foot, color }: { label: string; value: string; unit?: string; foot?: React.ReactNode; color?: string }) {
  return (
    <div className="bg-card p-4 sm:p-5">
      <div className="text-[13px] text-ink-2">{label}</div>
      <div className="num mt-2 text-[34px] leading-none" style={{ color }}>{value}{unit && <span className="ml-1 text-[13px] text-ink-3">{unit}</span>}</div>
      <div className="mt-2.5 min-h-6">{foot}</div>
    </div>
  );
}
