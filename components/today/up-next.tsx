"use client";
import { AlarmClock, ListTodo } from "@/components/ui/icons";
import Link from "next/link";
import { useNow } from "@/components/plan/alarm-list";
import { todaysTodos, upcomingAlarm } from "@/lib/reminders";
import { useStore } from "@/lib/store";
import { fmtIn, fmtTime, nowMinutes, toMinutes } from "@/lib/time";

/** The next alarm and the next timed to-do, so the day has a shape at a glance. */
export function UpNext() {
  const alarms = useStore((s) => s.alarms);
  const todos = useStore((s) => s.todos);
  const now = useNow();
  const next = upcomingAlarm(alarms, now);
  const mins = nowMinutes(now);
  const nextTodo = todaysTodos(todos)
    .filter((t) => !t.done && t.due_time && toMinutes(t.due_time) >= mins)
    .sort((a, b) => a.due_time!.localeCompare(b.due_time!))[0];

  return (
    <section className="panel p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-[15px] font-semibold">Up next</h2>
        <Link href="/plan" className="text-[13px] text-ink-2 hover:text-ink">Open plan</Link>
      </div>
      <ul className="mt-3 space-y-3">
        <Row icon={AlarmClock} time={next ? fmtTime(next.a.time) : null} title={next ? next.a.label : "No alarms on"}
          meta={next ? fmtIn(next.at.getTime() - now.getTime()) : "Set one in Plan"} />
        <Row icon={ListTodo} time={nextTodo ? fmtTime(nextTodo.due_time!) : null} title={nextTodo ? nextTodo.title : "No timed to-dos left today"}
          meta={nextTodo ? (nextTodo.remind ? "Reminder on" : "No reminder") : "Add a time to get reminded"} />
      </ul>
    </section>
  );
}

function Row({ icon: Icon, time, title, meta }: { icon: typeof AlarmClock; time: string | null; title: string; meta: string }) {
  return (
    <li className="flex items-center gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-[12px] bg-card-warm"><Icon className="size-[18px] text-ink-2" strokeWidth={1.8} /></span>
      <div className="min-w-0 flex-1">
        <div className="truncate text-[15px] font-medium">{title}</div>
        <div className="text-[12px] text-ink-2">{meta}</div>
      </div>
      {time && <span className="num display text-[20px]">{time}</span>}
    </li>
  );
}
