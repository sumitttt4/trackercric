/** The day timeline: which blocks run today, when they're due, and how to adapt them. */
import { addDays, toISO } from "./dates";
import { nowMinutes, toMinutes } from "./time";
import type { BlockCategory, DayBlock, DayBlockLog, HabitLog, ISODate, Zone } from "./types";

export const TIMELINE_START = 5; // 5:00
export const TIMELINE_END = 23; // 23:00
export const ALERT_WINDOW_MIN = 30; // an alert more than 30 min late is dropped (app was closed)
export const SNOOZE_MIN = 15;

export const CATEGORY: Record<BlockCategory, { label: string; hex: string }> = {
  wake: { label: "Wake", hex: "#E8A33D" },
  fuel: { label: "Fuel", hex: "#3FA772" },
  training: { label: "Training", hex: "#F95700" },
  hydration: { label: "Hydration", hex: "#3B8FD9" },
  recovery: { label: "Recovery", hex: "#8C6BD8" },
  mindset: { label: "Mindset", hex: "#D45C9A" },
  sleep: { label: "Sleep", hex: "#5865C9" },
  other: { label: "Other", hex: "#8A877F" },
};

export interface BlockPreset { name: string; title: string; category: BlockCategory; start_time: string; duration_minutes: number }
export const PRESETS: BlockPreset[] = [
  { name: "Wake & readiness", title: "Wake up and check in", category: "wake", start_time: "06:00", duration_minutes: 15 },
  { name: "Rehab / mobility", title: "Mobility and prehab", category: "recovery", start_time: "06:30", duration_minutes: 20 },
  { name: "Pre-session fuel", title: "Pre-session fuel", category: "fuel", start_time: "15:30", duration_minutes: 20 },
  { name: "Training block", title: "Training", category: "training", start_time: "17:00", duration_minutes: 90 },
  { name: "Hydration check", title: "Drink water", category: "hydration", start_time: "11:00", duration_minutes: 5 },
  { name: "Meal / protein", title: "Protein meal", category: "fuel", start_time: "13:00", duration_minutes: 30 },
  { name: "Sleep wind-down", title: "Wind-down", category: "sleep", start_time: "21:30", duration_minutes: 30 },
];

export const EVERY_DAY = [1, 2, 3, 4, 5, 6, 7];
export const WEEKDAYS = [1, 2, 3, 4, 5];
export const DAY_LETTERS = ["M", "T", "W", "T", "F", "S", "S"]; // index = iso - 1
export const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/** ISO weekday: Monday 1 … Sunday 7. */
export const isoDow = (d: Date) => ((d.getDay() + 6) % 7) + 1;
export const isoDowOf = (date: ISODate) => isoDow(new Date(date + "T12:00:00"));

/** Days that have a training block; rest days are the others. */
export function trainingDays(blocks: DayBlock[]) {
  const s = new Set(blocks.filter((b) => b.category === "training").flatMap((b) => b.repeat_days));
  return s.size ? [...s].sort() : [2, 4, 6];
}
export const restDays = (blocks: DayBlock[]) => EVERY_DAY.filter((d) => !trainingDays(blocks).includes(d));

export function repeatText(days: number[], blocks: DayBlock[] = []) {
  const d = [...days].sort();
  const eq = (x: number[]) => x.length === d.length && x.every((v, i) => v === d[i]);
  if (eq(EVERY_DAY)) return "Every day";
  if (eq(WEEKDAYS)) return "Weekdays";
  if (eq([6, 7])) return "Weekends";
  if (blocks.length && eq(trainingDays(blocks))) return "Training days";
  if (blocks.length && eq(restDays(blocks))) return "Rest days";
  if (!d.length) return "Never";
  return d.map((x) => DAY_NAMES[x - 1].slice(0, 3)).join(", ");
}

export const logId = (blockId: string, date: ISODate) => `${blockId}:${date}`;
export const findLog = (logs: DayBlockLog[], blockId: string, date: ISODate) =>
  logs.find((l) => l.block_id === blockId && l.date === date) ?? null;

export interface PlacedBlock {
  block: DayBlock;
  log: DayBlockLog | null;
  title: string;
  category: BlockCategory;
  start: string; // effective HH:MM today
  status: DayBlockLog["status"];
  adapted: boolean;
}

/** Blocks scheduled on a date, with today-only changes applied, in time order. */
export function blocksOn(blocks: DayBlock[], logs: DayBlockLog[], date: ISODate): PlacedBlock[] {
  const dow = isoDowOf(date);
  return blocks
    .filter((b) => b.repeat_days.includes(dow))
    .map((b) => {
      const log = findLog(logs, b.id, date);
      return {
        block: b, log,
        title: log?.override_title ?? b.title,
        category: log?.override_category ?? b.category,
        start: log?.shifted_start ?? b.start_time,
        status: log?.status ?? "pending",
        adapted: Boolean(log?.override_title || log?.override_category || log?.shifted_start),
      };
    })
    .sort((a, b) => a.start.localeCompare(b.start));
}

const habitDoneOn = (habitLogs: HabitLog[], habitId: string, date: ISODate) =>
  habitLogs.some((l) => l.habit_id === habitId && l.date === date && l.completed);

export interface DueResult { ring: PlacedBlock[]; silenced: PlacedBlock[] }

/**
 * Blocks whose alert is due now. "silenced" are due but skipped because their linked habit
 * is already done (conditional nudges); the caller marks them notified so they aren't checked again.
 */
export function dueBlocks(blocks: DayBlock[], logs: DayBlockLog[], habitLogs: HabitLog[], now = new Date()): DueResult {
  return dueBlocksAt(blocks, logs, habitLogs, { date: toISO(now), mins: nowMinutes(now), nowMs: now.getTime() });
}

/** Same check for a wall clock given explicitly, so the push dispatcher can run it in each athlete's time zone. */
export function dueBlocksAt(blocks: DayBlock[], logs: DayBlockLog[], habitLogs: HabitLog[], at: { date: ISODate; mins: number; nowMs: number }): DueResult {
  const { date, mins, nowMs } = at;
  const ring: PlacedBlock[] = [];
  const silenced: PlacedBlock[] = [];
  for (const p of blocksOn(blocks, logs, date)) {
    if (!p.block.alarm_enabled || p.status === "completed" || p.status === "skipped") continue;
    let due: boolean;
    if (p.status === "snoozed" && p.log?.snoozed_until) due = new Date(p.log.snoozed_until).getTime() <= nowMs;
    else {
      if (p.log?.notified_at) continue;
      const diff = mins - toMinutes(p.start);
      due = diff >= 0 && diff < ALERT_WINDOW_MIN;
    }
    if (!due) continue;
    if (p.block.only_if_incomplete && p.block.linked_habit_id && habitDoneOn(habitLogs, p.block.linked_habit_id, date)) silenced.push(p);
    else ring.push(p);
  }
  return { ring, silenced };
}

/** The next block with an alarm, today or in the coming week. */
export function nextAlarm(blocks: DayBlock[], logs: DayBlockLog[], now = new Date()) {
  const today = toISO(now);
  for (let i = 0; i < 8; i++) {
    const date = addDays(today, i);
    const list = blocksOn(blocks, logs, date).filter((p) => p.block.alarm_enabled && p.status !== "completed" && p.status !== "skipped");
    for (const p of list) {
      const [h, m] = (p.status === "snoozed" && p.log?.snoozed_until && i === 0
        ? [new Date(p.log.snoozed_until).getHours(), new Date(p.log.snoozed_until).getMinutes()]
        : p.start.split(":").map(Number));
      const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, h, m);
      if (at > now) return { p, at };
    }
  }
  return null;
}

/** Lights-out from wake time and sleep target, and a wind-down alarm 45 minutes before it. */
export function windDown(wake: string, hours: number) {
  const lights = (toMinutes(wake) - Math.round(hours * 60) + 24 * 60) % (24 * 60);
  const wind = (lights - 45 + 24 * 60) % (24 * 60);
  const fmt = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  return { lightsOut: fmt(lights), windDown: fmt(wind) };
}

export interface Adjustment { block_id: string; title?: string; category?: BlockCategory; start?: string; skip?: boolean }

/**
 * Default "Adapt my day" for an amber or red morning: every training block still ahead today
 * becomes mobility and recovery. Red also drops conditioning-style blocks.
 */
export function adaptPlan(placed: PlacedBlock[], zone: Zone, now = new Date()): Adjustment[] {
  if (zone === "green") return [];
  const mins = nowMinutes(now);
  return placed
    .filter((p) => p.category === "training" && toMinutes(p.start) >= mins && p.status === "pending" && !p.adapted)
    .map((p) => ({ block_id: p.block.id, title: zone === "red" ? "Recovery: walk, mobility, foam roll" : "Mobility and light skills", category: "recovery" as const }));
}
