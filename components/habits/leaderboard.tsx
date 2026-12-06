"use client";
import { motion } from "framer-motion";
import { PanelHeader } from "@/components/ui/controls";
import { SPRING } from "@/lib/cn";
import type { HabitStats } from "@/lib/science";

export function Leaderboard({ stats }: { stats: HabitStats[] }) {
  return (
    <section className="panel p-5">
      <PanelHeader title="Top 10 habits" sub="Daily habits, ranked by completion this month, then longest streak" />
      <ol className="mt-4 space-y-3">
        {stats.map((s, i) => (
          <motion.li layout transition={SPRING} key={s.habit.id} className="grid grid-cols-[22px_1fr_auto] items-center gap-x-3 gap-y-1">
            <span className={`num text-[13px] ${i < 3 ? "text-accent" : "text-ink-3"}`}>{i + 1}</span>
            <span className="truncate text-[14px]">{s.habit.title}</span>
            <span className="num text-[13px]">{Math.round(s.pct * 100)}%</span>
            <span />
            <div className="h-1.5 overflow-hidden rounded-full bg-card-warm">
              <motion.div className="h-full rounded-full" style={{ background: i < 3 ? "var(--color-accent)" : "var(--color-ink)" }}
                initial={false} animate={{ width: `${s.pct * 100}%` }} transition={{ type: "spring", stiffness: 140, damping: 24 }} />
            </div>
            <span className="num text-[11px] text-ink-2">best {s.longestStreak}d</span>
          </motion.li>
        ))}
      </ol>
    </section>
  );
}
