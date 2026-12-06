"use client";
import Link from "next/link";
import { AlarmClock, ListTodo } from "@/components/ui/icons";
import { todaysTodos } from "@/lib/reminders";
import { CATEGORY, nextAlarm } from "@/lib/schedule";
import { useStore } from "@/lib/store";
import { fmtIn, fmtTime, nowMinutes, toMinutes } from "@/lib/time";
import { useNow } from "@/lib/use-now";

/** The next block on the timeline and the next timed to-do, so the day has a shape at a glance. */
export function UpNext() {
  const blocks = useStore((s) => s.blocks);
  const logs = useStore((s) => s.blockLogs);
  const todos = useStore((s) => s.todos);
  const now = useNow();
  const next = nextAlarm(blocks, logs, now);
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
        <Row icon={AlarmClock} tint={next ? CATEGORY[next.p.category].hex : undefined} time={next ? fmtTime(next.p.start) : null}
          title={next ? next.p.title : "Nothing else on your day"}
          meta={next ? `${CATEGORY[next.p.category].label} · ${fmtIn(next.at.getTime() - now.getTime())}` : "Add a block in Plan"} />
        <Row icon={ListTodo} time={nextTodo ? fmtTime(nextTodo.due_time!) : null} title={nextTodo ? nextTodo.title : "No timed to-dos left today"}
          meta={nextTodo ? (nextTodo.remind ? "Reminder on" : "No reminder") : "Add a time to get reminded"} />
      </ul>
    </section>
  );
}

function Row({ icon: Icon, time, title, meta, tint }: { icon: typeof AlarmClock; time: string | null; title: string; meta: string; tint?: string }) {
  return (
    <li className="flex items-center gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-[12px] bg-card-warm" style={tint ? { background: `color-mix(in srgb, ${tint} 14%, var(--color-card))` } : undefined}>
        <Icon className="size-[18px] text-ink-2" strokeWidth={1.8} style={tint ? { color: tint } : undefined} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="truncate text-[15px] font-medium">{title}</div>
        <div className="text-[12px] text-ink-2">{meta}</div>
      </div>
      {time && <span className="num display text-[20px]">{time}</span>}
    </li>
  );
}
