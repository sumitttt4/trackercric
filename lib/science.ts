/**
 * Cadence sports-science engine. Pure functions over raw daily logs.
 *
 * - Hooper Index: sleep quality + stress + fatigue + soreness, each 1 (very good) … 7 (very poor). Total 4–28.
 * - Foster session-RPE: load (AU) = duration (min) × RPE (1–10).
 * - ACWR: acute 7-day load ÷ chronic 28-day average weekly load.
 */
import { addDays, daysBetween, range } from "./dates";
import type {
  DailyCheckin, Habit, HabitLog, ISODate, PainLog, TrainingSession, Zone,
} from "./types";

export const HOOPER_FLAG_PCT = 0.2; // 20% above personal baseline
export const HOOPER_BASELINE_DAYS = 14;

export const sessionLoad = (duration: number, rpe: number) => Math.round(duration * rpe);
export const hooperTotal = (c: Pick<DailyCheckin, "sleep_quality" | "stress" | "fatigue" | "soreness">) =>
  c.sleep_quality + c.stress + c.fatigue + c.soreness;

/* ---------- Hooper ---------- */

export interface HooperState {
  latest: DailyCheckin | null;
  baseline: number | null; // mean of the 14 days before the latest check-in
  deltaPct: number | null; // latest vs baseline
  elevatedStreak: number; // consecutive check-ins > baseline × 1.2, ending at the latest
  flagged: boolean; // ≥ 2 consecutive elevated days
  rising: boolean;
}

export function hooperBaseline(checkins: DailyCheckin[], before: ISODate): number | null {
  const from = addDays(before, -HOOPER_BASELINE_DAYS);
  const window = checkins.filter((c) => c.date >= from && c.date < before);
  if (window.length < 4) return null;
  return window.reduce((s, c) => s + c.hooper_total, 0) / window.length;
}

export function hooperState(checkins: DailyCheckin[], asOf: ISODate): HooperState {
  const sorted = checkins.filter((c) => c.date <= asOf).sort((a, b) => a.date.localeCompare(b.date));
  const latest = sorted.at(-1) ?? null;
  if (!latest) return { latest, baseline: null, deltaPct: null, elevatedStreak: 0, flagged: false, rising: false };

  let streak = 0;
  for (let i = sorted.length - 1; i >= 0; i--) {
    const c = sorted[i];
    const prev = sorted[i + 1];
    if (prev && daysBetween(c.date, prev.date) > 1) break; // must be consecutive days
    const base = hooperBaseline(sorted, c.date);
    if (base !== null && c.hooper_total > base * (1 + HOOPER_FLAG_PCT)) streak++;
    else break;
  }
  const baseline = hooperBaseline(sorted, latest.date);
  const deltaPct = baseline ? (latest.hooper_total - baseline) / baseline : null;
  return {
    latest,
    baseline,
    deltaPct,
    elevatedStreak: streak,
    flagged: streak >= 2,
    rising: streak === 1 || (deltaPct !== null && deltaPct > 0.1),
  };
}

/* ---------- Load / ACWR ---------- */

export function loadOn(sessions: TrainingSession[], date: ISODate) {
  return sessions.filter((s) => s.date === date).reduce((s, x) => s + x.load_au, 0);
}

export function loadBetween(sessions: TrainingSession[], from: ISODate, to: ISODate) {
  return sessions.filter((s) => s.date >= from && s.date <= to).reduce((s, x) => s + x.load_au, 0);
}

export interface Acwr {
  acute: number; // 7-day total
  chronic: number; // 28-day average weekly load
  ratio: number | null;
}

export const ACWR_MIN_HISTORY_DAYS = 21;

export function acwr(sessions: TrainingSession[], asOf: ISODate): Acwr {
  const acute = loadBetween(sessions, addDays(asOf, -6), asOf);
  const chronic = loadBetween(sessions, addDays(asOf, -27), asOf) / 4;
  // With less than three weeks of history the chronic average is artificially low, inflating the ratio.
  let first: ISODate | null = null;
  for (const s of sessions) if (!first || s.date < first) first = s.date;
  const enough = first !== null && daysBetween(first, asOf) >= ACWR_MIN_HISTORY_DAYS;
  return { acute, chronic: Math.round(chronic), ratio: chronic > 0 && enough ? acute / chronic : null };
}

export function acwrZone(ratio: number | null): Zone | "low" | null {
  if (ratio === null) return null;
  if (ratio > 1.5) return "red";
  if (ratio > 1.3) return "amber";
  if (ratio < 0.8) return "low";
  return "green";
}

export interface WeekLoad {
  start: ISODate;
  end: ISODate;
  load: number;
  acwr: number | null; // ACWR as of the last day of the week
  sessions: number;
}

export function weeklyLoads(sessions: TrainingSession[], asOf: ISODate, weeks: number): WeekLoad[] {
  return Array.from({ length: weeks }, (_, i) => {
    const end = addDays(asOf, -7 * (weeks - 1 - i));
    const start = addDays(end, -6);
    const inWeek = sessions.filter((s) => s.date >= start && s.date <= end);
    return {
      start,
      end,
      load: inWeek.reduce((s, x) => s + x.load_au, 0),
      acwr: acwr(sessions, end).ratio,
      sessions: inWeek.length,
    };
  });
}

export function dailyAcwrSeries(sessions: TrainingSession[], asOf: ISODate, days: number) {
  return range(asOf, days).map((d) => ({ date: d, load: loadOn(sessions, d), acwr: acwr(sessions, d).ratio }));
}

/* ---------- Pain ---------- */

export interface PainEpisode {
  body_part: string;
  side: PainLog["side"];
  logs: PainLog[]; // oldest first, since last resolution
  latest: PainLog;
  started: ISODate;
  days: number; // inclusive duration up to asOf (or resolution)
  peak: number;
  escalating: boolean;
  status: PainLog["status"];
}

export function painEpisodes(logs: PainLog[], asOf: ISODate): PainEpisode[] {
  const byPart = new Map<string, PainLog[]>();
  for (const l of logs.filter((l) => l.date <= asOf)) {
    const arr = byPart.get(l.body_part) ?? [];
    arr.push(l);
    byPart.set(l.body_part, arr);
  }
  const episodes: PainEpisode[] = [];
  for (const [part, all] of byPart) {
    const sorted = all.sort((a, b) => a.date.localeCompare(b.date) || a.created_at.localeCompare(b.created_at));
    // episode = logs after the most recent resolved log that precedes a later non-resolved log
    let startIdx = 0;
    for (let i = 0; i < sorted.length - 1; i++) if (sorted[i].status === "resolved") startIdx = i + 1;
    const ep = sorted.slice(startIdx);
    const latest = ep.at(-1)!;
    const prev = ep.at(-2);
    episodes.push({
      body_part: part,
      side: latest.side,
      logs: ep,
      latest,
      started: ep[0].date,
      days: daysBetween(ep[0].date, latest.status === "resolved" ? latest.date : asOf) + 1,
      peak: Math.max(...ep.map((l) => l.severity)),
      escalating: !!prev && latest.severity > prev.severity && latest.status !== "resolved",
      status: latest.status,
    });
  }
  return episodes.sort((a, b) => b.latest.date.localeCompare(a.latest.date));
}

export const openEpisodes = (logs: PainLog[], asOf: ISODate) =>
  painEpisodes(logs, asOf).filter((e) => e.status !== "resolved");

/** Physio escalation: severity ≥ 6, or still active for more than 5 consecutive days. */
export function needsPhysio(e: PainEpisode): string | null {
  if (e.status === "resolved") return null;
  if (e.latest.severity >= 6) return `severity ${e.latest.severity}/10`;
  if (e.status === "active" && e.days > 5) return `active for ${e.days} days`;
  return null;
}

/* ---------- Readiness traffic light ---------- */

export interface Readiness {
  zone: Zone;
  reasons: string[];
  hooper: HooperState;
  acwr: Acwr;
  painOpen: PainEpisode[];
}

export function readiness(
  data: { checkins: DailyCheckin[]; sessions: TrainingSession[]; pain: PainLog[] },
  asOf: ISODate,
): Readiness {
  const h = hooperState(data.checkins, asOf);
  const a = acwr(data.sessions, asOf);
  const pain = openEpisodes(data.pain, asOf);
  const red: string[] = [];
  const amber: string[] = [];

  if (a.ratio !== null && a.ratio > 1.5) red.push(`Workload ratio ${a.ratio.toFixed(2)} is above 1.5`);
  else if (a.ratio !== null && a.ratio > 1.3) amber.push(`Workload ratio ${a.ratio.toFixed(2)} is above 1.3`);
  else if (a.ratio !== null && a.ratio < 0.8) amber.push(`Workload ratio ${a.ratio.toFixed(2)} is below 0.8, so fitness may be dropping`);

  if (h.flagged) red.push(`Hooper score has been more than 20% above your baseline for ${h.elevatedStreak} days`);
  else if (h.rising) amber.push(`Hooper score is rising (${h.latest?.hooper_total} against a baseline of ${h.baseline?.toFixed(1)})`);

  for (const e of pain) {
    const name = bodyPartLabel(e.body_part);
    if (e.escalating) red.push(`${name} pain is getting worse (${e.latest.severity}/10)`);
    else if (e.latest.severity >= 6) red.push(`${name} pain is at ${e.latest.severity}/10`);
    else amber.push(`${name} ${e.latest.pain_type} logged at ${e.latest.severity}/10`);
  }

  const zone: Zone = red.length ? "red" : amber.length ? "amber" : "green";
  const reasons = red.length ? [...red, ...amber] : amber.length ? amber : ["Workload in range and recovery stable"];
  return { zone, reasons, hooper: h, acwr: a, painOpen: pain };
}

/* ---------- Habits ---------- */

export interface HabitStats {
  habit: Habit;
  done: number; // completions in the period
  possible: number; // opportunities elapsed in the period
  pct: number; // 0–1
  currentStreak: number;
  longestStreak: number;
}

function doneSet(logs: HabitLog[], habitId: string) {
  return new Set(logs.filter((l) => l.habit_id === habitId && l.completed).map((l) => l.date));
}

export function habitStats(habit: Habit, logs: HabitLog[], period: ISODate[], asOf: ISODate): HabitStats {
  const done = doneSet(logs, habit.id);
  const elapsed = period.filter((d) => d <= asOf);
  let doneCount = 0;
  let possible = 0;

  if (habit.cadence === "daily") {
    possible = elapsed.length;
    doneCount = elapsed.filter((d) => done.has(d)).length;
  } else if (habit.cadence === "weekly") {
    for (let i = 0; i < elapsed.length; i += 7) {
      const wk = elapsed.slice(i, i + 7);
      possible++;
      if (wk.some((d) => done.has(d))) doneCount++;
    }
  } else {
    possible = elapsed.length ? 1 : 0;
    doneCount = elapsed.some((d) => done.has(d)) ? 1 : 0;
  }

  // streaks (daily semantics; weekly/monthly count consecutive periods via units)
  const unit = habit.cadence === "daily" ? 1 : habit.cadence === "weekly" ? 7 : 30;
  let current = 0;
  let cursor = done.has(asOf) ? asOf : addDays(asOf, -unit);
  const hit = (d: ISODate) => {
    for (let i = 0; i < unit; i++) if (done.has(addDays(d, -i))) return true;
    return false;
  };
  if (unit === 1) {
    while (done.has(cursor)) { current++; cursor = addDays(cursor, -1); }
  } else {
    cursor = asOf;
    while (hit(cursor) && current < 52) { current++; cursor = addDays(cursor, -unit); }
  }

  let longest = 0;
  if (unit === 1) {
    const dates = [...done].sort();
    let run = 0;
    let prev: ISODate | null = null;
    for (const d of dates) {
      run = prev && daysBetween(prev, d) === 1 ? run + 1 : 1;
      longest = Math.max(longest, run);
      prev = d;
    }
  } else longest = Math.max(current, doneCount);

  return {
    habit,
    done: doneCount,
    possible,
    pct: possible ? doneCount / possible : 0,
    currentStreak: current,
    longestStreak: Math.max(longest, current),
  };
}

export function topHabits(stats: HabitStats[], n = 10) {
  return [...stats]
    .sort((a, b) => b.pct - a.pct || b.longestStreak - a.longestStreak || a.habit.title.localeCompare(b.habit.title))
    .slice(0, n);
}

/* ---------- Labels ---------- */

export const BODY_PARTS: Record<string, string> = {
  head: "Head", neck: "Neck", shoulder: "Shoulder", chest: "Chest", upper_back: "Upper back",
  lower_back: "Lower back", abdomen: "Abdomen", oblique: "Oblique", biceps: "Biceps", triceps: "Triceps",
  forearm: "Forearm", elbow: "Elbow", wrist: "Wrist", hand: "Hand", hip: "Hip", glute: "Glute",
  groin: "Groin", quad: "Quad", hamstring: "Hamstring", knee: "Knee", calf: "Calf", shin: "Shin",
  achilles: "Achilles", ankle: "Ankle", foot: "Foot",
};

export function bodyPartLabel(part: string) {
  const m = part.match(/^(left|right)_(.+)$/);
  const base = m ? m[2] : part;
  const name = BODY_PARTS[base] ?? base.replace(/_/g, " ");
  return m ? `${m[1] === "left" ? "Left" : "Right"} ${name.toLowerCase()}` : name;
}

export const ZONE_COPY: Record<Zone, { label: string; verdict: string }> = {
  green: { label: "Ready", verdict: "Cleared for full training." },
  amber: { label: "Watch", verdict: "Train, but keep an eye on it." },
  red: { label: "High risk", verdict: "Reduce load today." },
};
