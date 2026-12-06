"use client";
import Link from "next/link";
import { useGoalData } from "@/components/goals/use-goal-data";
import { Target } from "@/components/ui/icons";
import { today } from "@/lib/dates";
import { goalProgress, northStar, weeklyConsistency } from "@/lib/goals";
import { useStore } from "@/lib/store";

/** One line under the greeting: what all of this is for. */
export function NorthStar() {
  const goals = useStore((s) => s.goals);
  const milestones = useStore((s) => s.milestones);
  const d = useGoalData();
  const t = today();
  const g = northStar(goals);
  const week = weeklyConsistency(d, t);

  if (!g) return (
    <Link href="/goals" className="inline-flex items-center gap-2 rounded-full border border-dashed border-line-strong px-3 py-1.5 text-[13px] text-ink-2 hover:text-ink">
      <Target className="size-4" strokeWidth={1.8} />Set a north-star goal
    </Link>
  );
  const p = goalProgress(g, d, milestones, t);
  const lead = g.goal_type === "event" && p.daysLeft !== null && p.daysLeft >= 0
    ? <><b className="num">{p.daysLeft}</b> {p.daysLeft === 1 ? "day" : "days"} to {g.title}</>
    : <>{g.title}: <b className="num">{Math.round(p.pct * 100)}%</b> there</>;

  return (
    <Link href="/goals" className="group inline-flex max-w-full items-center gap-2 rounded-full border border-line bg-card py-1.5 pl-2 pr-3.5 text-[13px] hover:border-ink">
      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-accent text-white"><Target className="size-3.5" strokeWidth={2} /></span>
      <span className="truncate">{lead}<span className="text-ink-3"> · </span><b className="num">{week}%</b> <span className="text-ink-2">habits this week</span></span>
    </Link>
  );
}
