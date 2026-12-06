/** Snapshots and narrative summaries built from the dataset. Shared by the UI, the coach tools and the offline coach. */
import { addDays, daysBetween, fmtShort, monthDates, range } from "./dates";
import {
  acwr, bodyPartLabel, habitStats, hooperState, needsPhysio, painEpisodes, readiness, weeklyLoads,
} from "./science";
import { goalSummary } from "./goals";
import { blocksOn } from "./schedule";
import type { Dataset } from "./seed";
import type { ISODate } from "./types";

export function athleteSnapshot(d: Dataset, asOf: ISODate, days: number) {
  const from = addDays(asOf, -(days - 1));
  const within = <T extends { date: ISODate }>(rows: T[]) => rows.filter((r) => r.date >= from && r.date <= asOf);
  const r = readiness({ checkins: d.checkins, sessions: d.sessions, pain: d.pain }, asOf);
  const habits = d.habits.filter((h) => !h.archived);
  const period = range(asOf, days);
  return {
    as_of: asOf,
    window_days: days,
    athlete: { name: d.profile.full_name, sport: d.profile.primary_sport, body_weight_kg: d.profile.body_weight_kg ?? null },
    readiness: {
      zone: r.zone,
      reasons: r.reasons,
      acwr: r.acwr.ratio === null ? null : Number(r.acwr.ratio.toFixed(2)),
      acute_7d_au: r.acwr.acute,
      chronic_weekly_au: r.acwr.chronic,
      hooper_latest: r.hooper.latest?.hooper_total ?? null,
      hooper_baseline_14d: r.hooper.baseline === null ? null : Number(r.hooper.baseline.toFixed(1)),
      hooper_flagged: r.hooper.flagged,
    },
    checkins: within(d.checkins)
      .sort((a, b) => a.date.localeCompare(b.date))
      .map(({ date, sleep_hours, sleep_quality, stress, fatigue, soreness, hooper_total, mood_note }) =>
        ({ date, sleep_hours, sleep_quality, stress, fatigue, soreness, hooper_total, mood_note })),
    training_sessions: within(d.sessions)
      .sort((a, b) => a.date.localeCompare(b.date))
      .map(({ date, session_type, duration_minutes, rpe, load_au, notes }) => ({ date, session_type, duration_minutes, rpe, load_au, notes })),
    habits: habits.map((h) => {
      const s = habitStats(h, d.habitLogs, period, asOf);
      return { title: h.title, cadence: h.cadence, completion_pct: Math.round(s.pct * 100), current_streak: s.currentStreak, done_today: d.habitLogs.some((l) => l.habit_id === h.id && l.date === asOf) };
    }),
    pain: painEpisodes(d.pain, asOf)
      .filter((e) => e.status !== "resolved" || e.latest.date >= from)
      .map((e) => ({ body_part: e.body_part, label: bodyPartLabel(e.body_part), status: e.status, latest_severity: e.latest.severity, peak_severity: e.peak, pain_type: e.latest.pain_type, started: e.started, days: e.days, escalating: e.escalating, physio_flag: needsPhysio(e) })),
    life_notes: within(d.notes).map(({ date, content, tags }) => ({ date, content, tags })),
    today_blocks: blocksOn(d.blocks, d.blockLogs, asOf).map((p) => ({ block_id: p.block.id, title: p.title, category: p.category, start: p.start, duration_minutes: p.block.duration_minutes, status: p.status, alarm: p.block.alarm_enabled, adapted: p.adapted })),
    goals: goalSummary(d.goals, d.milestones, d, asOf).goals.map(({ milestones: _m, ...g }) => g),
  };
}

export type Snapshot = ReturnType<typeof athleteSnapshot>;

/** Two-sentence morning brief from yesterday's load, the 3-day sleep trend and active pain. */
export function morningBrief(d: Dataset, asOf: ISODate): string {
  const yesterday = addDays(asOf, -1);
  const ySessions = d.sessions.filter((s) => s.date === yesterday);
  const yLoad = ySessions.reduce((s, x) => s + x.load_au, 0);
  const sleep = d.checkins.filter((c) => c.date >= addDays(asOf, -3) && c.date <= asOf).sort((a, b) => a.date.localeCompare(b.date));
  const hours = sleep.map((c) => c.sleep_hours).filter((h): h is number => h !== null);
  const avg = hours.length ? hours.reduce((a, b) => a + b, 0) / hours.length : null;
  const trend = sleep.length >= 2 ? sleep.at(-1)!.sleep_quality - sleep[0].sleep_quality : 0;
  const r = readiness({ checkins: d.checkins, sessions: d.sessions, pain: d.pain }, asOf);
  const pain = r.painOpen[0];

  const first = ySessions.length
    ? `Yesterday's ${ySessions.map((s) => s.session_type.toLowerCase()).join(" and ")} came to ${yLoad} AU, putting your workload ratio at ${r.acwr.ratio?.toFixed(2) ?? "n/a"}`
    : `Yesterday was a rest day and your workload ratio sits at ${r.acwr.ratio?.toFixed(2) ?? "n/a"}`;
  const sleepBit = avg !== null
    ? `, with ${avg.toFixed(1)} h of sleep a night over the last three days${trend > 0 ? " and quality slipping" : trend < 0 ? " and quality improving" : ""}.`
    : ".";
  const second = pain
    ? `Your ${bodyPartLabel(pain.body_part).toLowerCase()} ${pain.latest.pain_type} is on day ${pain.days} at ${pain.latest.severity}/10, so warm it up properly and stop if it sharpens.`
    : r.zone === "green"
      ? "Nothing is flagged, so today is a good day to hit your key session hard."
      : `${r.reasons[0]}, so keep intensity controlled today.`;
  return first + sleepBit + " " + second;
}

/** Structured hand-off summary for a sports physiotherapist (last 30 days). */
export function physioBrief(d: Dataset, asOf: ISODate) {
  const from = addDays(asOf, -29);
  const episodes = painEpisodes(d.pain, asOf).filter((e) => e.status !== "resolved" || e.latest.date >= from);
  const weeks = weeklyLoads(d.sessions, asOf, 4);
  const spikes = range(asOf, 30)
    .map((date) => ({ date, ratio: acwr(d.sessions, date).ratio }))
    .filter((x) => x.ratio !== null && x.ratio > 1.3);
  const h = hooperState(d.checkins, asOf);
  const checkins = d.checkins.filter((c) => c.date >= from && c.date <= asOf);
  const avg = (k: "sleep_quality" | "stress" | "fatigue" | "soreness" | "hooper_total") =>
    checkins.length ? Number((checkins.reduce((s, c) => s + c[k], 0) / checkins.length).toFixed(1)) : null;
  return {
    athlete: d.profile.full_name,
    sport: d.profile.primary_sport,
    period: `${fmtShort(from)} to ${fmtShort(asOf)}`,
    pain_episodes: episodes.map((e) => ({
      region: bodyPartLabel(e.body_part),
      status: e.status,
      started: e.started,
      duration_days: e.days,
      current_severity: e.latest.severity,
      peak_severity: e.peak,
      type: e.latest.pain_type,
      triggers: [...new Set(e.logs.map((l) => l.trigger_context).filter(Boolean))] as string[],
      escalating: e.escalating,
      physio_flag: needsPhysio(e),
      log: e.logs.map((l) => ({ date: l.date, severity: l.severity, status: l.status })),
    })),
    weekly_load_au: weeks.map((w) => ({ week_ending: w.end, load: w.load, acwr: w.acwr === null ? null : Number(w.acwr.toFixed(2)), sessions: w.sessions })),
    acwr_spike_days: spikes.length,
    current_acwr: acwr(d.sessions, asOf).ratio,
    hooper_30d_avg: { total: avg("hooper_total"), sleep_quality: avg("sleep_quality"), stress: avg("stress"), fatigue: avg("fatigue"), soreness: avg("soreness") },
    hooper_flagged: h.flagged,
    context_notes: d.notes.filter((n) => n.date >= from).map((n) => `${fmtShort(n.date)}: ${n.content}`),
    days_since_last_rest: (() => {
      const dates = new Set(d.sessions.map((s) => s.date));
      for (let i = 1; i <= 30; i++) if (!dates.has(addDays(asOf, -i))) return i;
      return 30;
    })(),
  };
}

export type PhysioBrief = ReturnType<typeof physioBrief>;

/** Monthly reflection for the habits view. */
export function monthlyReflection(d: Dataset, asOf: ISODate): string {
  const period = monthDates(asOf).filter((x) => x <= asOf);
  const stats = d.habits.filter((h) => !h.archived && h.cadence === "daily").map((h) => habitStats(h, d.habitLogs, period, asOf));
  if (!stats.length || period.length < 2) return "Log a few days this month and your reflection will appear here.";
  const best = [...stats].sort((a, b) => b.pct - a.pct)[0];
  const worst = [...stats].sort((a, b) => a.pct - b.pct)[0];
  const overall = stats.reduce((s, x) => s + x.pct, 0) / stats.length;
  const sleepHabit = stats.find((s) => /lights|sleep/i.test(s.habit.title));
  const sleepCorr = sleepHabit
    ? (() => {
        const done = new Set(d.habitLogs.filter((l) => l.habit_id === sleepHabit.habit.id).map((l) => l.date));
        const next = (x: ISODate) => d.checkins.find((c) => c.date === addDays(x, 1));
        const on = period.filter((x) => done.has(x)).map(next).filter(Boolean);
        const off = period.filter((x) => !done.has(x)).map(next).filter(Boolean);
        if (on.length < 2 || off.length < 2) return "";
        const m = (a: typeof on) => a.reduce((s, c) => s + c!.hooper_total, 0) / a.length;
        const diff = m(off) - m(on);
        return diff > 0.4 ? ` On mornings after "${sleepHabit.habit.title}", your Hooper score averaged ${diff.toFixed(1)} points better.` : "";
      })()
    : "";
  return `You've completed ${Math.round(overall * 100)}% of your daily habits in the first ${period.length} days. "${best.habit.title}" is leading at ${Math.round(best.pct * 100)}%, while "${worst.habit.title}" is lagging at ${Math.round(worst.pct * 100)}%: pair it with a habit you already do every day.${sleepCorr}`;
}

export const daysAgoLabel = (date: ISODate, asOf: ISODate) => {
  const n = daysBetween(date, asOf);
  return n === 0 ? "Today" : n === 1 ? "Yesterday" : `${n} days ago`;
};
