"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect } from "react";
import { Mascot } from "@/components/mascot";
import { Button } from "@/components/ui/button";
import { Check } from "@/components/ui/icons";
import { SPRING } from "@/lib/cn";
import { toISO } from "@/lib/dates";
import { registerServiceWorker, showNotification, startRinging, stopRinging } from "@/lib/notify";
import { dueTodos } from "@/lib/reminders";
import { CATEGORY, SNOOZE_MIN, dueBlocks } from "@/lib/schedule";
import { useStore } from "@/lib/store";
import { fmtTime, toMinutes } from "@/lib/time";
import { isNativeApp, syncNativeAlarms } from "@/lib/native-alarms";
import { syncWidget, takeWidgetTicks } from "@/lib/native-widget";
import { prefs } from "@/lib/prefs";
import { useUI } from "@/lib/ui";

const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;

/** Snooze, shift or finish a block for today. Shared by the ringing screen and notification buttons. */
export function blockAction(action: "done" | "snooze" | "shift", blockId: string, date: string) {
  const st = useStore.getState();
  if (action === "done") st.completeBlock(blockId, date, true);
  if (action === "snooze") st.setBlockLog(blockId, date, { status: "snoozed", snoozed_until: new Date(Date.now() + SNOOZE_MIN * 60_000).toISOString() });
  if (action === "shift") {
    const b = st.blocks.find((x) => x.id === blockId);
    const log = st.blockLogs.find((l) => l.block_id === blockId && l.date === date);
    const from = toMinutes(log?.shifted_start ?? b?.start_time ?? hhmm(new Date()));
    const to = Math.min(23 * 60 + 30, Math.max(from, toMinutes(hhmm(new Date()))) + 30);
    st.setBlockLog(blockId, date, { status: "pending", snoozed_until: null, notified_at: null, shifted_start: `${String(Math.floor(to / 60)).padStart(2, "0")}:${String(to % 60).padStart(2, "0")}` });
  }
}

/**
 * Simple mode on the web: a gentle notification at the morning and evening times, only if that part
 * of the day isn't done yet. No ringing screen. (The Android app schedules these natively instead.)
 */
function simpleReminders(st: ReturnType<typeof useStore.getState>, pf: ReturnType<typeof prefs>, now: Date, date: string) {
  if (isNativeApp()) return;
  const mins = now.getHours() * 60 + now.getMinutes();
  const due = (at: string | null) => at !== null && mins >= toMinutes(at) && mins - toMinutes(at) < 60;
  const once = (key: string, fn: () => void) => {
    const k = `cadence-reminded-${key}-${date}`;
    if (localStorage.getItem(k)) return;
    localStorage.setItem(k, "1");
    fn();
  };
  if (due(pf.morning) && !st.checkins.some((c) => c.date === date))
    once("morning", () => void showNotification("Morning check-in", "30 seconds: how did you sleep, how do you feel?", "simple-morning", "/today"));
  const daily = st.habits.filter((h) => !h.archived && h.cadence === "daily");
  const left = daily.filter((h) => !st.habitLogs.some((l) => l.habit_id === h.id && l.date === date && l.completed)).length;
  if (due(pf.evening) && left > 0)
    once("evening", () => void showNotification("Tick off today", `${left} habit${left === 1 ? "" : "s"} left, about 2 minutes.`, "simple-evening", "/today"));
}

/** Checks every 10 s (and whenever the app comes back into view) for blocks and timed to-dos that are due. */
export function useReminderEngine() {
  useEffect(() => {
    void registerServiceWorker();
    const st0 = useStore.getState();
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && st0.profile.timezone !== tz) st0.updateProfile({ timezone: tz });

    const tick = () => {
      const now = new Date();
      const date = toISO(now);
      const st = useStore.getState();
      const ui = useUI.getState();
      const pf = prefs(st.profile);
      if (pf.simple) return simpleReminders(st, pf, now, date);
      const { ring, silenced } = dueBlocks(st.blocks, st.blockLogs, st.habitLogs, now);
      for (const p of silenced) st.setBlockLog(p.block.id, date, { notified_at: now.toISOString() });
      for (const p of ring) {
        st.setBlockLog(p.block.id, date, { notified_at: now.toISOString(), ...(p.status === "snoozed" ? { status: "pending", snoozed_until: null } : {}) });
        ui.ring({ kind: "block", id: p.block.id, title: p.title, time: p.start, date, category: CATEGORY[p.category].label });
        void showNotification(p.title, `${CATEGORY[p.category].label}, ${fmtTime(p.start)}`, `block-${p.block.id}-${date}`, "/plan", { blockId: p.block.id, date });
      }
      for (const t of dueTodos(st.todos, now)) {
        st.updateTodo(t.id, { notified: true });
        ui.ring({ kind: "todo", id: t.id, title: t.title, time: t.due_time! });
        void showNotification("Reminder", t.title, `todo-${t.id}`);
      }
    };
    tick();
    const id = setInterval(tick, 10_000);
    const onVis = () => document.visibilityState === "visible" && tick();
    document.addEventListener("visibilitychange", onVis);

    // Notification buttons tapped while the app is open arrive from the service worker.
    const onMsg = (e: MessageEvent) => {
      const m = e.data as { type?: string; action?: "done" | "snooze"; blockId?: string; date?: string };
      if (m?.type === "block-action" && m.action && m.blockId && m.date) {
        blockAction(m.action, m.blockId, m.date);
        useUI.getState().hush(m.blockId);
      }
    };
    navigator.serviceWorker?.addEventListener("message", onMsg);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
      navigator.serviceWorker?.removeEventListener("message", onMsg);
    };
  }, []);

  // Android app: keep the phone's scheduled alarms in step with the timeline.
  const blocks = useStore((s) => s.blocks);
  const profile = useStore((s) => s.profile);
  const pf = prefs(profile);
  useEffect(() => {
    void syncNativeAlarms(blocks, pf.simple ? { morning: pf.morning, evening: pf.evening } : null);
  }, [blocks, pf.simple, pf.morning, pf.evening]);

  // Android app: home screen widget and the evening reminder with its buttons.
  const habits = useStore((s) => s.habits);
  const habitLogs = useStore((s) => s.habitLogs);
  const evening = pf.simple ? pf.evening : null;
  useEffect(() => {
    if (!isNativeApp()) return;
    const take = () => takeWidgetTicks((id, date, done) => useStore.getState().toggleHabit(id, date, done));
    void take();
    const onVis = () => { if (document.visibilityState === "visible") void take(); };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);
  useEffect(() => {
    void syncWidget(habits, habitLogs, toISO(new Date()), evening);
  }, [habits, habitLogs, evening]);

  const ringing = useUI((s) => s.ringing);
  useEffect(() => {
    if (ringing.length) startRinging(ringing[0].kind === "todo");
    else stopRinging();
  }, [ringing]);
}

export function RingingOverlay() {
  const ringing = useUI((s) => s.ringing);
  const hush = useUI((s) => s.hush);
  const updateTodo = useStore((s) => s.updateTodo);
  const r = ringing[0];

  const act = (action: "done" | "snooze" | "shift") => {
    if (r.kind === "block") blockAction(action, r.id, r.date!);
    else if (action === "done") updateTodo(r.id, { done: true });
    else {
      const until = new Date(Date.now() + SNOOZE_MIN * 60_000);
      updateTodo(r.id, { notified: false, due_time: hhmm(until) });
    }
    hush(r.id);
  };

  return (
    <AnimatePresence>
      {r && (
        <motion.div key={r.id} role="alertdialog" aria-modal="true" aria-label={r.title}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-[80] grid place-items-center bg-black/50 p-4 backdrop-blur-sm">
          <motion.div initial={{ scale: 0.92, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, opacity: 0 }} transition={SPRING}
            className="w-full max-w-sm rounded-[28px] border border-line bg-canvas p-7 text-center shadow-2xl">
            <motion.div animate={{ rotate: [0, -6, 6, -4, 4, 0] }} transition={{ repeat: Infinity, duration: 1.2, repeatDelay: 0.8 }} className="mx-auto w-fit">
              <Mascot pose={r.kind === "block" ? (r.category === "Sleep" ? "rest" : r.category === "Training" ? "run" : "stretch") : "cheer"} size={112} />
            </motion.div>
            <div className="num display mt-5 text-[56px] leading-none">{fmtTime(r.time)}</div>
            <p className="mt-3 text-[18px] font-semibold">{r.title}</p>
            <p className="mt-1 text-[13px] text-ink-2">{r.kind === "block" ? r.category : "To-do reminder"}{ringing.length > 1 ? `, ${ringing.length - 1} more waiting` : ""}</p>
            <div className="mt-7 grid gap-2">
              <Button size="lg" onClick={() => act("done")}><Check className="size-4" />Mark done</Button>
              <div className="grid grid-cols-2 gap-2">
                <Button size="lg" variant="outline" onClick={() => act("snooze")}>Snooze {SNOOZE_MIN}m</Button>
                {r.kind === "block"
                  ? <Button size="lg" variant="outline" onClick={() => act("shift")}>Shift 30m</Button>
                  : <Button size="lg" variant="outline" onClick={() => hush(r.id)}>Dismiss</Button>}
              </div>
              {r.kind === "block" && <Button size="lg" variant="ghost" data-autofocus onClick={() => hush(r.id)}>Stop</Button>}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
