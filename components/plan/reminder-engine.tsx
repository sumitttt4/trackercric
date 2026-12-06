"use client";
import { Mascot } from "@/components/mascot";
import { AnimatePresence, motion } from "framer-motion";
import { AlarmClock, Check, ListTodo } from "@/components/ui/icons";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { SPRING } from "@/lib/cn";
import { toISO } from "@/lib/dates";
import { registerServiceWorker, showNotification, startRinging, stopRinging } from "@/lib/notify";
import { dueAlarms, dueTodos } from "@/lib/reminders";
import { useStore } from "@/lib/store";
import { fmtTime } from "@/lib/time";
import { useUI } from "@/lib/ui";

const SNOOZE_MIN = 9;

/** Checks every 10 s (and whenever the app comes back into view) for alarms and timed to-dos that are due. */
export function useReminderEngine() {
  useEffect(() => {
    void registerServiceWorker();
    const tick = () => {
      const now = new Date();
      const st = useStore.getState();
      const ui = useUI.getState();
      for (const a of dueAlarms(st.alarms, now)) {
        st.updateAlarm(a.id, { last_fired: toISO(now), snooze_until: null, enabled: a.days.length > 0 });
        ui.ring({ kind: "alarm", id: a.id, title: a.label, time: a.time });
        void showNotification(a.label, `Alarm, ${fmtTime(a.time)}`, `alarm-${a.id}`);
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
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", onVis); };
  }, []);

  const ringing = useUI((s) => s.ringing);
  useEffect(() => {
    if (ringing.length) startRinging(ringing[0].kind === "todo");
    else stopRinging();
  }, [ringing]);
}

export function RingingOverlay() {
  const ringing = useUI((s) => s.ringing);
  const hush = useUI((s) => s.hush);
  const updateAlarm = useStore((s) => s.updateAlarm);
  const updateTodo = useStore((s) => s.updateTodo);
  const r = ringing[0];

  const snooze = () => {
    const until = new Date(Date.now() + SNOOZE_MIN * 60_000);
    if (r.kind === "alarm") updateAlarm(r.id, { snooze_until: until.toISOString(), enabled: true });
    else updateTodo(r.id, { notified: false, due_time: `${String(until.getHours()).padStart(2, "0")}:${String(until.getMinutes()).padStart(2, "0")}` });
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
            <motion.div animate={{ rotate: [0, -6, 6, -4, 4, 0] }} transition={{ repeat: Infinity, duration: 1.2, repeatDelay: 0.8 }}
              className="mx-auto w-fit">
              <Mascot pose={r.kind === "alarm" ? "stretch" : "cheer"} size={112} />
            </motion.div>
            <div className="num display mt-5 text-[56px] leading-none">{fmtTime(r.time)}</div>
            <p className="mt-3 text-[18px] font-semibold">{r.title}</p>
            <p className="mt-1 text-[13px] text-ink-2">{r.kind === "alarm" ? "Alarm" : "To-do reminder"}{ringing.length > 1 ? `, ${ringing.length - 1} more waiting` : ""}</p>
            <div className="mt-7 grid gap-2">
              {r.kind === "todo" && (
                <Button size="lg" onClick={() => { updateTodo(r.id, { done: true }); hush(r.id); }}><Check className="size-4" />Mark done</Button>
              )}
              <Button size="lg" variant={r.kind === "alarm" ? "primary" : "outline"} onClick={snooze}>Snooze {SNOOZE_MIN} min</Button>
              <Button size="lg" variant="ghost" data-autofocus onClick={() => hush(r.id)}>{r.kind === "alarm" ? "Stop alarm" : "Dismiss"}</Button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
