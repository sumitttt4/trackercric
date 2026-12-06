"use client";
import { motion } from "framer-motion";
import { Check, Flame } from "@/components/ui/icons";
import Link from "next/link";
import { useMemo } from "react";
import { PanelHeader } from "@/components/ui/controls";
import { Ring } from "@/components/ui/ring";
import { SPRING, cn } from "@/lib/cn";
import { monthDates, today } from "@/lib/dates";
import { habitStats } from "@/lib/science";
import { useStore } from "@/lib/store";

export function HabitCheck({ done, onToggle, label, size = "md" }: { done: boolean; onToggle: () => void; label: string; size?: "sm" | "md" }) {
  return (
    <motion.button
      onClick={onToggle} aria-pressed={done} aria-label={`${done ? "Untick" : "Tick"} ${label}`}
      whileTap={{ scale: 0.82 }} transition={SPRING}
      className={cn("grid shrink-0 place-items-center rounded-full border-[1.5px] transition-colors",
        size === "md" ? "size-7" : "size-6",
        done ? "border-accent bg-accent text-white" : "border-line-strong bg-card hover:border-ink")}
    >
      <motion.span initial={false} animate={done ? { scale: [0.4, 1.25, 1], opacity: 1 } : { scale: 0.4, opacity: 0 }} transition={SPRING}>
        <Check className={size === "md" ? "size-4" : "size-3.5"} strokeWidth={3} />
      </motion.span>
    </motion.button>
  );
}

export function HabitStack() {
  const habits = useStore((s) => s.habits);
  const logs = useStore((s) => s.habitLogs);
  const toggle = useStore((s) => s.toggleHabit);
  const t = today();

  const daily = useMemo(() => habits.filter((h) => !h.archived && h.cadence === "daily"), [habits]);
  const rows = useMemo(() => daily.map((h) => ({
    h, done: logs.some((l) => l.habit_id === h.id && l.date === t), stats: habitStats(h, logs, monthDates(t), t),
  })), [daily, logs, t]);
  const doneCount = rows.filter((r) => r.done).length;
  const sorted = [...rows].sort((a, b) => Number(a.done) - Number(b.done));

  return (
    <section className="panel p-5">
      <PanelHeader title="Today's habits" sub={doneCount === rows.length ? "All done. Nice work." : `${rows.length - doneCount} left today`}>
        <Ring value={rows.length ? doneCount / rows.length : 0} size={60} stroke={6}>
          <span className="num text-[13px]">{doneCount}/{rows.length}</span>
        </Ring>
      </PanelHeader>
      <ul className="mt-4 divide-y divide-line">
        {sorted.map(({ h, done, stats }) => (
          <motion.li layout transition={SPRING} key={h.id} className="flex items-center gap-3 py-2.5">
            <HabitCheck done={done} onToggle={() => toggle(h.id, t)} label={h.title} />
            <span className={cn("min-w-0 flex-1 truncate text-[15px] transition-colors", done ? "text-ink-3 line-through decoration-line-strong" : "text-ink")}>{h.title}</span>
            {stats.currentStreak > 1 && (
              <span className={cn("num flex items-center gap-1 text-[13px]", stats.currentStreak >= 5 ? "text-accent" : "text-ink-2")} title={`${stats.currentStreak}-day streak`}>
                <Flame className="size-3.5" />{stats.currentStreak}
              </span>
            )}
          </motion.li>
        ))}
      </ul>
      <Link href="/habits" className="mt-3 inline-block text-[13px] text-ink-2 underline-offset-4 hover:text-ink hover:underline">See the month</Link>
    </section>
  );
}
