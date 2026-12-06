"use client";
import { motion } from "framer-motion";
import { Activity, AlarmClock, CalendarClock, Check, FileText, HeartPulse, ListTodo, Loader2, Search, Target, BookOpen } from "@/components/ui/icons";
import Link from "next/link";
import { PhysioBanner } from "@/components/physio-banner";
import { ZONE_TONE, ZonePill, severityTone } from "@/components/ui/zone";
import { SPRING, cn } from "@/lib/cn";
import type { PhysioBrief, Snapshot } from "@/lib/insights";
import { bodyPartLabel } from "@/lib/science";
import { daysLeftLabel, fmtValue } from "@/lib/goals";
import { CATEGORY } from "@/lib/schedule";
import { fmtTime } from "@/lib/time";
import type { BlockCategory, Zone } from "@/lib/types";

const PENDING: Record<string, string> = {
  getAthleteSnapshot: "Reading your history",
  logTrainingSession: "Logging session",
  logPainEntry: "Logging pain",
  toggleHabit: "Updating habit",
  generatePhysioBrief: "Compiling physio brief",
  addTodo: "Adding to-do",
  createDayBlockAndAlarm: "Adding to your day",
  setOrUpdateGoal: "Updating goal",
  rescheduleTodayForReadiness: "Rebalancing today",
  getGoalProgressSummary: "Checking your goals",
  getAthleteGuide: "Reading the athlete guide",
};

function Frame({ icon: Icon, title, children, tone = "accent" }: { icon: typeof Check; title: string; children?: React.ReactNode; tone?: "accent" | "ink" }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={SPRING}
      className="max-w-md overflow-hidden rounded-[16px] border border-line bg-card">
      <div className="flex items-center gap-2 border-b border-line bg-card-warm px-3.5 py-2 text-[12px] font-medium text-ink-2">
        <span className={cn("grid size-5 place-items-center rounded-full", tone === "accent" ? "bg-accent text-white" : "bg-ink text-on-ink")}>
          <Icon className="size-3" strokeWidth={2.5} />
        </span>
        {title}
      </div>
      {children && <div className="px-3.5 py-3">{children}</div>}
    </motion.div>
  );
}

function Stat({ label, value, unit, color }: { label: string; value: React.ReactNode; unit?: string; color?: string }) {
  return (
    <div>
      <div className="text-[11px] text-ink-2">{label}</div>
      <div className="num mt-0.5 text-[20px] leading-none" style={{ color }}>{value}{unit && <span className="ml-0.5 text-[11px] text-ink-3">{unit}</span>}</div>
    </div>
  );
}

export function ToolCard({ name, state, input, output, errorText }: {
  name: string; state: string; input?: Record<string, unknown>; output?: unknown; errorText?: string;
}) {
  if (state === "output-error") return <Frame icon={Activity} title={`${PENDING[name] ?? name} failed`} tone="ink"><p className="text-[13px] text-stop">{errorText}</p></Frame>;
  if (state !== "output-available") {
    return (
      <div className="flex items-center gap-2 text-[13px] text-ink-2">
        <Loader2 className="size-3.5 animate-spin" /> {PENDING[name] ?? name}
      </div>
    );
  }

  switch (name) {
    case "logTrainingSession": {
      const o = output as { session_type: string; duration_minutes: number; rpe: number; load_au: number; acwr_after: number | null; zone_after: Zone };
      return (
        <Frame icon={Check} title="Session logged">
          <div className="text-[15px] font-medium">{o.session_type}</div>
          <div className="mt-3 grid grid-cols-4 gap-3">
            <Stat label="Minutes" value={o.duration_minutes} />
            <Stat label="RPE" value={o.rpe} />
            <Stat label="Load" value={o.load_au} unit="AU" color="var(--color-accent)" />
            <Stat label="ACWR" value={o.acwr_after?.toFixed(2) ?? "n/a"} color={o.acwr_after && o.acwr_after > 1.3 ? ZONE_TONE[o.acwr_after > 1.5 ? "red" : "amber"].hex : undefined} />
          </div>
        </Frame>
      );
    }
    case "logPainEntry": {
      const o = output as { label: string; pain_type: string; severity: number; trigger_context: string | null; episode_days: number; physio_flag: string | null };
      const tone = ZONE_TONE[severityTone(o.severity)];
      return (
        <div className="space-y-2">
          <Frame icon={HeartPulse} title="Pain logged">
            <div className="flex items-baseline justify-between">
              <div className="text-[15px] font-medium">{o.label} <span className="font-normal text-ink-2">{o.pain_type}</span></div>
              <div className="num text-[20px]" style={{ color: tone.hex }}>{o.severity}<span className="text-xs text-ink-3">/10</span></div>
            </div>
            <div className="mt-2 flex gap-0.5">
              {Array.from({ length: 10 }, (_, i) => (
                <span key={i} className="h-1.5 flex-1 rounded-full" style={{ background: i < o.severity ? tone.hex : "var(--color-line)" }} />
              ))}
            </div>
            <p className="mt-2 text-[12px] text-ink-2">
              {o.episode_days > 1 ? `Day ${o.episode_days} of this episode` : "New episode"}{o.trigger_context ? `. ${o.trigger_context[0].toUpperCase()}${o.trigger_context.slice(1)}` : ""}
            </p>
          </Frame>
          {o.physio_flag && <PhysioBanner reason={`${o.label}: ${o.physio_flag}`} compact />}
        </div>
      );
    }
    case "toggleHabit": {
      const o = output as { saved: boolean; habit_title?: string; completed?: boolean; current_streak?: number; month_pct?: number; error?: string };
      if (!o.saved) return <Frame icon={Activity} title="Habit not found" tone="ink"><p className="text-[13px] text-ink-2">{o.error}</p></Frame>;
      return (
        <Frame icon={Check} title={o.completed ? "Habit done" : "Habit unticked"}>
          <div className="flex items-center justify-between gap-3">
            <div className="text-[15px] font-medium">{o.habit_title}</div>
            <div className="flex gap-4">
              <Stat label="Streak" value={o.current_streak} unit="d" color="var(--color-accent)" />
              <Stat label="Month" value={`${o.month_pct}%`} />
            </div>
          </div>
        </Frame>
      );
    }
    case "addTodo": {
      const o = output as { title: string; date: string; time: string | null; remind: boolean };
      return (
        <Frame icon={ListTodo} title={o.remind ? "Reminder set" : "To-do added"}>
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 truncate text-[15px] font-medium">{o.title}</div>
            {o.time && <span className="num display text-[20px]">{fmtTime(o.time)}</span>}
          </div>
        </Frame>
      );
    }
    case "createDayBlockAndAlarm": {
      const o = output as { saved: boolean; title?: string; category?: BlockCategory; start_time?: string; duration_minutes?: number; repeat?: string; alarm?: boolean; linked_habit?: string | null; error?: string };
      if (!o.saved) return <Frame icon={AlarmClock} title="Block not added" tone="ink"><p className="text-[13px] text-ink-2">{o.error}</p></Frame>;
      const c = CATEGORY[o.category ?? "other"];
      return (
        <Frame icon={AlarmClock} title={o.alarm ? "On your day, alarm set" : "On your day"}>
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <div className="num display text-[30px] leading-none">{fmtTime(o.start_time!)}</div>
              <div className="mt-1 flex items-center gap-1.5 truncate text-[13px] text-ink-2"><span className="size-2 shrink-0 rounded-full" style={{ background: c.hex }} />{o.title}, {o.repeat?.toLowerCase()}{o.linked_habit ? `, ticks "${o.linked_habit}"` : ""}</div>
            </div>
            <Link href="/plan" className="shrink-0 text-[13px] text-ink-2 hover:text-ink">Edit in Plan</Link>
          </div>
        </Frame>
      );
    }
    case "setOrUpdateGoal": {
      const o = output as { saved: boolean; created: boolean; title: string; goal_type: string; current: number | null; target: number | null; unit: string; progress_pct: number; days_left: number | null; north_star: boolean };
      return (
        <Frame icon={Target} title={o.created ? "Goal set" : "Goal updated"}>
          <div className="flex items-baseline justify-between gap-3">
            <div className="min-w-0 truncate text-[15px] font-medium">{o.title}</div>
            <span className="num text-[13px] text-ink-2">{o.goal_type === "event" ? daysLeftLabel(o.days_left) : `${fmtValue(o.current, o.unit)} of ${fmtValue(o.target, o.unit)}`}</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-figure"><div className="h-full rounded-full bg-accent" style={{ width: `${o.progress_pct}%` }} /></div>
          <Link href="/goals" className="mt-2 inline-block text-[12px] text-ink-2 hover:text-ink">{o.progress_pct}% there · Open goals</Link>
        </Frame>
      );
    }
    case "rescheduleTodayForReadiness": {
      const o = output as { saved: boolean; reason?: string; error?: string; changes?: Array<{ block_id: string; from: string; title: string; start: string; category: BlockCategory; skipped: boolean }> };
      if (!o.saved) return <Frame icon={CalendarClock} title="Day not changed" tone="ink"><p className="text-[13px] text-ink-2">{o.error}</p></Frame>;
      return (
        <Frame icon={CalendarClock} title="Today rebalanced">
          {o.reason && <p className="mb-2 text-[12px] text-ink-2">{o.reason}</p>}
          <ul className="space-y-1.5">
            {o.changes!.map((c) => (
              <li key={c.block_id} className="flex items-center gap-2 text-[13px]">
                <span className="size-2 shrink-0 rounded-full" style={{ background: CATEGORY[c.category].hex }} />
                <span className="num w-16 shrink-0 text-ink-2">{fmtTime(c.start)}</span>
                <span className={cn("min-w-0 truncate", c.skipped && "text-ink-3 line-through")}>{c.skipped ? c.from : c.title}</span>
              </li>
            ))}
          </ul>
          <Link href="/plan" className="mt-2 inline-block text-[12px] text-ink-2 hover:text-ink">See the timeline</Link>
        </Frame>
      );
    }
    case "getGoalProgressSummary": {
      const o = output as { weekly_habit_consistency_pct: number; goals: Array<{ title: string; progress_pct: number; days_left: number | null }> };
      return (
        <Frame icon={Target} title={`Read ${o.goals.length} goal${o.goals.length === 1 ? "" : "s"}`} tone="ink">
          <ul className="space-y-2">
            {o.goals.map((g) => (
              <li key={g.title}>
                <div className="flex items-baseline justify-between gap-3 text-[13px]"><span className="truncate font-medium">{g.title}</span><span className="num text-ink-2">{g.progress_pct}%</span></div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-figure"><div className="h-full rounded-full bg-accent" style={{ width: `${g.progress_pct}%` }} /></div>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[12px] text-ink-2">Habits this week: <span className="num">{o.weekly_habit_consistency_pct}%</span></p>
        </Frame>
      );
    }
    case "getAthleteGuide": {
      const o = output as { title?: string; for_you?: string[]; red_flags?: string[]; error?: string };
      if (!o.title) return null;
      return (
        <Frame icon={BookOpen} title={`Athlete guide: ${o.title}`} tone="ink">
          {o.for_you?.length ? <ul className="space-y-1 text-[13px]">{o.for_you.map((x) => <li key={x}>{x}</li>)}</ul> : <p className="text-[13px] text-ink-2">Evidence-based guidance, matched to your day.</p>}
          {o.red_flags?.length ? <p className="mt-2 text-[12px] text-stop">Red flags covered: see a professional if any apply.</p> : null}
        </Frame>
      );
    }
    case "getAthleteSnapshot": {
      const o = output as Snapshot;
      return (
        <Frame icon={Search} title={`Read ${input?.days ?? o.window_days} days of your history`} tone="ink">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <ZonePill zone={o.readiness.zone} />
            <Stat label="ACWR" value={o.readiness.acwr?.toFixed(2) ?? "n/a"} />
            <Stat label="Hooper" value={o.readiness.hooper_latest ?? "n/a"} />
            <Stat label="Sessions" value={o.training_sessions.length} />
          </div>
        </Frame>
      );
    }
    case "generatePhysioBrief": {
      const o = output as PhysioBrief;
      return (
        <Frame icon={FileText} title="Physio brief ready">
          <div className="space-y-1.5">
            {o.pain_episodes.length ? o.pain_episodes.map((e) => (
              <div key={e.region} className="flex items-baseline justify-between text-[13px]">
                <span><span className="font-medium">{e.region}</span> <span className="text-ink-2">{e.type}, {e.status}, {e.duration_days}d</span></span>
                <span className="num" style={{ color: ZONE_TONE[severityTone(e.current_severity)].hex }}>{e.current_severity}/10</span>
              </div>
            )) : <p className="text-[13px] text-ink-2">No pain episodes in the last 30 days.</p>}
            <p className="pt-1 text-[12px] text-ink-2">{o.acwr_spike_days} days above 1.3 ACWR; Hooper 30-day average {o.hooper_30d_avg.total ?? "n/a"}.</p>
          </div>
          <Link href="/report" className="mt-3 inline-flex h-8 items-center rounded-full bg-ink px-3 text-[12px] font-medium text-on-ink">Open printable summary</Link>
        </Frame>
      );
    }
    default:
      return null;
  }
}

export { bodyPartLabel };
