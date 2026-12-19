"use client";
/**
 * In the Android app, block alarms are scheduled with the phone's own notification system,
 * so they fire with Cadence closed and need no push server. On the web this does nothing.
 */
import { Capacitor } from "@capacitor/core";
import type { DayBlock } from "./types";

export const isNativeApp = () => typeof window !== "undefined" && Capacitor.isNativePlatform();

// Stable 31-bit id per block and weekday.
function nid(blockId: string, dow: number) {
  let h = 0;
  for (const c of blockId) h = (h * 31 + c.charCodeAt(0)) | 0;
  return (Math.abs(h) % 200_000_000) * 10 + dow;
}

let last = "";

export interface DailyReminders { morning: string | null; evening: string | null }

/** Simple mode passes `reminders`: only the morning and evening nudges ring, not the timeline. */
export async function syncNativeAlarms(blocks: DayBlock[], reminders: DailyReminders | null = null) {
  if (!isNativeApp()) return;
  const wanted = reminders ? [] : blocks.filter((b) => b.alarm_enabled);
  const sig = JSON.stringify([reminders, wanted.map((b) => [b.id, b.title, b.start_time, b.repeat_days])]);
  if (sig === last) return;
  last = sig;
  const { LocalNotifications } = await import("@capacitor/local-notifications");
  const perm = await LocalNotifications.checkPermissions();
  if (perm.display !== "granted" && (await LocalNotifications.requestPermissions()).display !== "granted") return;

  const pending = await LocalNotifications.getPending();
  if (pending.notifications.length) await LocalNotifications.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) });

  const notifications = wanted.flatMap((b) => {
    const [hour, minute] = b.start_time.split(":").map(Number);
    // Cadence uses ISO weekdays (1 = Monday); Capacitor uses 1 = Sunday.
    return b.repeat_days.map((d) => ({
      id: nid(b.id, d),
      title: b.title,
      body: "Tap to open your day in Cadence",
      schedule: { on: { weekday: (d % 7) + 1, hour, minute }, allowWhileIdle: true },
      extra: { blockId: b.id },
    }));
  });
  if (reminders) {
    for (const [i, at, title, body] of [
      [1, reminders.morning, "Morning check-in", "30 seconds: how did you sleep, how do you feel?"],
    ] as const) {
      // The evening reminder is scheduled by the app itself (see native-widget.ts), with buttons.
      if (!at) continue;
      const [hour, minute] = at.split(":").map(Number);
      notifications.push({ id: i, title, body, schedule: { on: { hour, minute }, allowWhileIdle: true } as never, extra: { blockId: "" } });
    }
  }
  if (notifications.length) await LocalNotifications.schedule({ notifications });
}
