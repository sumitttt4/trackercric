/** Goal progress, auto-synced from habit logs, check-ins and pain logs where the goal type allows. */
import { addDays, daysBetween, range } from "./dates";
import { openEpisodes } from "./science";
import type { DailyCheckin, Goal, GoalMilestone, Habit, HabitLog, ISODate, PainLog } from "./types";

export interface GoalData { habits: Habit[]; habitLogs: HabitLog[]; checkins: DailyCheckin[]; pain: PainLog[] }

export const GOAL_TYPES: Record<Goal["goal_type"], { label: string; how: string }> = {
  performance: { label: "Performance", how: "Update your benchmark when you test it" },
  process: { label: "Consistency", how: "Synced from the linked habit" },
  recovery: { label: "Recovery", how: "Synced from check-ins and the pain log" },
  event: { label: "Event", how: "Countdown and prep milestones" },
};

export interface Progress {
  current: number | null;
  target: number | null;
  unit: string;
  pct: number; // 0..1
  daysLeft: number | null;
  synced: boolean;
  caption: string;
}

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
const round1 = (n: number) => Math.round(n * 10) / 10;

/** Share of the last `days` days the habit was done, as a percentage. */
export function habitConsistency(habitId: string, logs: HabitLog[], asOf: ISODate, days = 30) {
  const window = range(asOf, days);
  const done = new Set(logs.filter((l) => l.habit_id === habitId && l.completed).map((l) => l.date));
  return Math.round((window.filter((d) => done.has(d)).length / days) * 100);
}

/** All daily habits over the last 7 days, as a percentage. */
export function weeklyConsistency(d: GoalData, asOf: ISODate) {
  const daily = d.habits.filter((h) => !h.archived && h.cadence === "daily");
  if (!daily.length) return 0;
  const week = range(asOf, 7);
  const ids = new Set(daily.map((h) => h.id));
  const done = d.habitLogs.filter((l) => ids.has(l.habit_id) && l.completed && week.includes(l.date)).length;
  return Math.round((done / (daily.length * 7)) * 100);
}

function recoveryCurrent(g: Goal, d: GoalData, asOf: ISODate): number | null {
  const unit = (g.metric_label ?? "").toLowerCase();
  if (unit.includes("sleep") || unit === "h" || unit.includes("hour")) {
    const s = d.checkins.filter((c) => c.date > addDays(asOf, -7) && c.sleep_hours !== null).map((c) => c.sleep_hours!);
    return s.length ? round1(s.reduce((a, b) => a + b, 0) / s.length) : null;
  }
  if (unit.includes("pain") || unit.includes("/10")) {
    const t = g.title.toLowerCase();
    const eps = openEpisodes(d.pain, asOf).filter((e) => t.includes(e.body_part.replace(/^(left|right)_/, "").replace("_", " ")));
    return eps.length ? Math.max(...eps.map((e) => e.latest.severity)) : 0;
  }
  return g.current_value;
}

export function goalProgress(g: Goal, d: GoalData, milestones: GoalMilestone[], asOf: ISODate): Progress {
  const daysLeft = g.target_date ? daysBetween(asOf, g.target_date) : null;
  const unit = g.metric_label ?? "";
  const mine = milestones.filter((m) => m.goal_id === g.id);
  const msDone = mine.filter((m) => m.completed).length;

  if (g.goal_type === "event") {
    const pct = mine.length ? msDone / mine.length : 0;
    return { current: daysLeft, target: null, unit: "days", pct, daysLeft, synced: true, caption: mine.length ? `${msDone} of ${mine.length} prep milestones done` : "Add prep milestones to track readiness" };
  }

  if (g.goal_type === "process" && g.linked_habit_id) {
    const current = habitConsistency(g.linked_habit_id, d.habitLogs, asOf);
    const target = g.target_value ?? 90;
    return { current, target, unit: "%", pct: clamp01(current / target), daysLeft, synced: true, caption: "Last 30 days, from your habit log" };
  }

  if (g.goal_type === "recovery") {
    const current = recoveryCurrent(g, d, asOf);
    const target = g.target_value;
    const start = g.start_value ?? current;
    let pct = 0;
    if (current !== null && target !== null && start !== null) {
      pct = target < start ? (start - current) / (start - target || 1) : (current - start) / (target - start || 1);
      if ((target < start && current <= target) || (target >= start && current >= target)) pct = 1;
    }
    return { current, target, unit, pct: clamp01(pct), daysLeft, synced: true, caption: unit.includes("sleep") || unit === "h" ? "7-day average, from check-ins" : "Latest severity, from the pain log" };
  }

  // performance (and process goals without a linked habit): manual benchmark
  const { start_value: s, current_value: c, target_value: t } = g;
  let pct = 0;
  if (s !== null && c !== null && t !== null && t !== s) pct = (c - s) / (t - s);
  return { current: c, target: t, unit, pct: clamp01(pct), daysLeft, synced: false, caption: "Update when you test it" };
}

export const northStar = (goals: Goal[]) => goals.find((g) => g.is_north_star && g.status === "active") ?? goals.find((g) => g.status === "active") ?? null;

/** What the coach sees when asked how the goals are going. */
export function goalSummary(goals: Goal[], milestones: GoalMilestone[], d: GoalData, asOf: ISODate) {
  return {
    as_of: asOf,
    weekly_habit_consistency_pct: weeklyConsistency(d, asOf),
    goals: goals.filter((g) => g.status === "active").map((g) => {
      const p = goalProgress(g, d, milestones, asOf);
      return {
        title: g.title, type: g.goal_type, north_star: g.is_north_star,
        current: p.current, target: p.target, unit: p.unit, progress_pct: Math.round(p.pct * 100),
        days_left: p.daysLeft, auto_synced: p.synced, note: p.caption,
        milestones: milestones.filter((m) => m.goal_id === g.id).map((m) => ({ title: m.title, due: m.due_date, done: m.completed })),
      };
    }),
  };
}

export const fmtValue = (v: number | null, unit: string) =>
  v === null ? "–" : unit === "%" ? `${v}%` : `${Number.isInteger(v) ? v : v.toFixed(1)}${unit && unit !== "days" ? ` ${unit}` : ""}`;

export const daysLeftLabel = (n: number | null) =>
  n === null ? "No date" : n < 0 ? `${-n} days ago` : n === 0 ? "Today" : n === 1 ? "Tomorrow" : `${n} days to go`;
