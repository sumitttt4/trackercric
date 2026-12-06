"use client";
import { addDays, today, toISO } from "./dates";
import { nowMinutes, toMinutes } from "./time";
import type { Alarm, Todo } from "./types";

const WINDOW_MIN = 30; // don't ring for alarms more than 30 min old (e.g. app opened late)

export function nextAlarmAt(a: Alarm, now = new Date()): Date | null {
  if (!a.enabled) return null;
  if (a.snooze_until && new Date(a.snooze_until) > now) return new Date(a.snooze_until);
  const [h, m] = a.time.split(":").map(Number);
  for (let i = 0; i < 8; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, h, m);
    if (d <= now) continue;
    if (a.days.length && !a.days.includes(d.getDay())) continue;
    if (i === 0 && a.last_fired === toISO(d)) continue;
    return d;
  }
  return null;
}

export function upcomingAlarm(alarms: Alarm[], now = new Date()) {
  return alarms
    .map((a) => ({ a, at: nextAlarmAt(a, now) }))
    .filter((x): x is { a: Alarm; at: Date } => x.at !== null)
    .sort((x, y) => x.at.getTime() - y.at.getTime())[0] ?? null;
}

export function dueAlarms(alarms: Alarm[], now = new Date()): Alarm[] {
  const t = toISO(now);
  const mins = nowMinutes(now);
  return alarms.filter((a) => {
    if (!a.enabled) return false;
    if (a.snooze_until) return new Date(a.snooze_until) <= now;
    if (a.last_fired === t) return false;
    if (a.days.length && !a.days.includes(now.getDay())) return false;
    const diff = mins - toMinutes(a.time);
    return diff >= 0 && diff < WINDOW_MIN;
  });
}

export function dueTodos(todos: Todo[], now = new Date()): Todo[] {
  const t = toISO(now);
  const mins = nowMinutes(now);
  // Same window as alarms: a reminder that's hours late (app was closed) shouldn't go off on open.
  return todos.filter((x) => {
    if (!x.remind || x.done || x.notified || !x.due_time || x.date !== t) return false;
    const diff = mins - toMinutes(x.due_time);
    return diff >= 0 && diff < WINDOW_MIN;
  });
}

/** To-dos that belong on today's list: today's plus anything unfinished from the last week. */
export function todaysTodos(todos: Todo[]) {
  const t = today();
  const since = addDays(t, -7);
  return todos
    .filter((x) => x.date === t || (x.date < t && x.date >= since && !x.done))
    .sort((a, b) => Number(a.done) - Number(b.done) || (a.date < t ? -1 : 0) - (b.date < t ? -1 : 0) || (a.due_time ?? "99").localeCompare(b.due_time ?? "99"));
}
