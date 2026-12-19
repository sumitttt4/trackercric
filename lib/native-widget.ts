"use client";
/**
 * Android only: keeps the home screen widget and the evening reminder in step with the app.
 * Ticks made on the widget or the reminder's "All done" button are queued on the phone;
 * the app takes them when it opens or comes back to the front.
 */
import { Capacitor, registerPlugin } from "@capacitor/core";
import type { Habit, HabitLog, ISODate } from "./types";

interface WidgetHabit { id: string; title: string; done: boolean }
interface CadenceWidget {
  sync(o: { date: ISODate; habits: WidgetHabit[]; evening: string | null }): Promise<void>;
  takePending(): Promise<{ items: { date: ISODate; id: string; done: boolean }[] }>;
}

const plugin = () => (Capacitor.getPlatform() === "android" ? registerPlugin<CadenceWidget>("CadenceWidget") : null);
let widget: CadenceWidget | null | undefined;
const get = () => (widget === undefined ? (widget = plugin()) : widget);

let last = "";

export async function syncWidget(habits: Habit[], logs: HabitLog[], date: ISODate, evening: string | null) {
  const w = get();
  if (!w) return;
  const list = habits
    .filter((h) => !h.archived && h.cadence === "daily")
    .map((h) => ({ id: h.id, title: h.title, done: logs.some((l) => l.habit_id === h.id && l.date === date && l.completed) }));
  const sig = JSON.stringify([date, list, evening]);
  if (sig === last) return;
  last = sig;
  try {
    await w.sync({ date, habits: list, evening });
  } catch {
    last = "";
  }
}

export async function takeWidgetTicks(apply: (habitId: string, date: ISODate, done: boolean) => void) {
  const w = get();
  if (!w) return;
  try {
    const { items } = await w.takePending();
    for (const t of items) apply(t.id, t.date, t.done);
  } catch {
    // An older app build without the widget: nothing to take.
  }
}
