"use client";
import { Mascot } from "@/components/mascot";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, BellOff, Clock, Plus, X } from "@/components/ui/icons";
import { useMemo, useState } from "react";
import { HabitCheck } from "@/components/today/habit-stack";
import { SPRING, cn } from "@/lib/cn";
import { addDays, fmtShort, today } from "@/lib/dates";
import { useStore } from "@/lib/store";
import { fmtTime } from "@/lib/time";
import type { ISODate, Todo } from "@/lib/types";

export function AddTodo({ date, compact }: { date: ISODate; compact?: boolean }) {
  const add = useStore((s) => s.addTodo);
  const [title, setTitle] = useState("");
  const [time, setTime] = useState("");
  const [remind, setRemind] = useState(true);
  return (
    <form
      onSubmit={(e) => { e.preventDefault(); if (!title.trim()) return; add({ title: title.trim(), date, due_time: time || null, remind: Boolean(time) && remind }); setTitle(""); setTime(""); }}
      className="flex items-center gap-2 rounded-[14px] border border-line bg-card-warm p-1.5 pl-3 focus-within:border-ink"
    >
      <Plus className="size-4 shrink-0 text-ink-3" />
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={compact ? "Add a to-do" : "Add a to-do, e.g. Ice hamstring"} aria-label="New to-do"
        className="h-9 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-ink-3" />
      <label className="relative flex h-9 items-center gap-1 rounded-[10px] px-2 text-[13px] text-ink-2 hover:bg-ink/5">
        <Clock className="size-3.5" />
        <input type="time" value={time} onChange={(e) => setTime(e.target.value)} aria-label="Time (optional)" className="num w-[74px] min-w-0 bg-transparent outline-none" />
      </label>
      {time && (
        <button type="button" onClick={() => setRemind((r) => !r)} aria-pressed={remind} aria-label={remind ? "Reminder on" : "Reminder off"}
          className={cn("grid size-9 place-items-center rounded-[10px]", remind ? "text-accent" : "text-ink-3")}>
          {remind ? <Bell className="size-4" /> : <BellOff className="size-4" />}
        </button>
      )}
      <button type="submit" disabled={!title.trim()} className="h-9 rounded-[10px] bg-ink px-3 text-[13px] font-semibold text-on-ink disabled:opacity-30">Add</button>
    </form>
  );
}

export function TodoRow({ t }: { t: Todo }) {
  const toggle = useStore((s) => s.toggleTodo);
  const update = useStore((s) => s.updateTodo);
  const del = useStore((s) => s.deleteTodo);
  const late = t.date < today() && !t.done;
  return (
    <motion.li layout transition={SPRING} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }}
      className="group flex items-center gap-3 py-2.5">
      <HabitCheck done={t.done} onToggle={() => toggle(t.id)} label={t.title} />
      <div className="min-w-0 flex-1">
        <div className={cn("truncate text-[15px] transition-colors", t.done ? "text-ink-3 line-through decoration-line-strong" : "text-ink")}>{t.title}</div>
        {late && <div className="text-[12px] text-watch">From {fmtShort(t.date)}</div>}
      </div>
      {t.due_time && (
        <button onClick={() => update(t.id, { remind: !t.remind, notified: false })} title={t.remind ? "Reminder on" : "Reminder off"}
          className={cn("num flex items-center gap-1 rounded-full px-2 py-1 text-[12px] font-medium", t.remind && !t.done ? "bg-accent-soft text-accent" : "text-ink-3")}>
          {t.remind ? <Bell className="size-3" /> : <BellOff className="size-3" />}{fmtTime(t.due_time)}
        </button>
      )}
      <button onClick={() => del(t.id)} aria-label={`Delete ${t.title}`}
        className="grid size-7 place-items-center rounded-full text-ink-3 hover:bg-ink/5 hover:text-ink sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100">
        <X className="size-4" />
      </button>
    </motion.li>
  );
}

export function TodoList({ date }: { date: ISODate }) {
  const todos = useStore((s) => s.todos);
  const t = today();
  const items = useMemo(() => {
    const own = todos.filter((x) => x.date === date);
    const carried = date === t ? todos.filter((x) => x.date < t && x.date >= addDays(t, -7) && !x.done) : [];
    const byTime = (a: Todo, b: Todo) => (a.due_time ?? "99").localeCompare(b.due_time ?? "99");
    return { open: [...carried, ...own.filter((x) => !x.done).sort(byTime)], done: own.filter((x) => x.done) };
  }, [todos, date, t]);
  const [showDone, setShowDone] = useState(false);

  return (
    <div>
      <AddTodo date={date} />
      {items.open.length === 0 && items.done.length === 0 && (
        <div className="flex flex-col items-center py-6 text-center">
          <Mascot pose="cheer" size={96} />
          <p className="mt-2 text-sm text-ink-2">Nothing planned yet. Add what you need to get done.</p>
        </div>
      )}
      <ul className="mt-2 divide-y divide-line">
        <AnimatePresence initial={false}>{items.open.map((x) => <TodoRow key={x.id} t={x} />)}</AnimatePresence>
      </ul>
      {items.done.length > 0 && (
        <div className="mt-2 border-t border-line pt-2">
          <button onClick={() => setShowDone((v) => !v)} className="py-1.5 text-[13px] text-ink-2 hover:text-ink">
            {showDone ? "Hide" : "Show"} {items.done.length} done
          </button>
          {showDone && <ul className="divide-y divide-line"><AnimatePresence initial={false}>{items.done.map((x) => <TodoRow key={x.id} t={x} />)}</AnimatePresence></ul>}
        </div>
      )}
    </div>
  );
}
