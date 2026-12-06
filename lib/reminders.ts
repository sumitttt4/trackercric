"use client";
import { addDays, today, toISO } from "./dates";
import { nowMinutes, toMinutes } from "./time";
import type { Todo } from "./types";

const WINDOW_MIN = 30; // a reminder more than 30 min late (app was closed) is dropped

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
