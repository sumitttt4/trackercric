"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { useGoalData } from "@/components/goals/use-goal-data";
import { Mascot } from "@/components/mascot";
import { PlanTabs } from "@/components/plan/plan-tabs";
import { HabitCheck } from "@/components/today/habit-stack";
import { ChevronDown, Pencil, Plus, Target, Trash2 } from "@/components/ui/icons";
import { SPRING, cn } from "@/lib/cn";
import { fmtShort, today } from "@/lib/dates";
import { GOAL_TYPES, daysLeftLabel, fmtValue, goalProgress, weeklyConsistency } from "@/lib/goals";
import { useStore } from "@/lib/store";
import type { Goal } from "@/lib/types";
import { useUI } from "@/lib/ui";

export default function GoalsPage() {
  const goals = useStore((s) => s.goals);
  const open = useUI((s) => s.open);
  const d = useGoalData();
  const active = goals.filter((g) => g.status !== "completed").sort((a, b) => Number(b.is_north_star) - Number(a.is_north_star));
  const doneGoals = goals.filter((g) => g.status === "completed");

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display text-[40px] leading-none sm:text-[48px]">Goals</h1>
          <p className="mt-2 text-[15px] text-ink-2"><b className="num text-ink">{weeklyConsistency(d, today())}%</b> of your daily habits done this week</p>
        </div>
        <div className="flex items-center gap-2">
          <PlanTabs />
          <button onClick={() => open("goal")} className="flex h-10 items-center gap-1.5 rounded-full bg-ink px-4 text-[14px] font-semibold text-on-ink">
            <Plus className="size-4" />New goal
          </button>
        </div>
      </header>

      {active.length === 0 ? (
        <div className="panel flex flex-col items-center gap-3 px-6 py-12 text-center">
          <Mascot pose="cheer" size={96} />
          <h2 className="text-[20px] font-bold">What are you training for?</h2>
          <p className="max-w-sm text-[14px] text-ink-2">A match, a speed, a streak. Set one goal and Cadence keeps your day pointed at it.</p>
          <button onClick={() => open("goal")} className="mt-2 h-11 rounded-full bg-accent px-5 text-[15px] font-semibold text-white">Set a goal</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {active.map((g) => <GoalCard key={g.id} g={g} wide={g.is_north_star} />)}
        </div>
      )}

      {doneGoals.length > 0 && (
        <section>
          <h2 className="mb-2 text-[15px] font-semibold text-ink-2">Achieved</h2>
          <ul className="space-y-2">
            {doneGoals.map((g) => (
              <li key={g.id} className="panel flex items-center gap-3 px-4 py-3 text-[14px]">
                <Target className="size-4 text-go" /><span className="flex-1">{g.title}</span>
                <button onClick={() => open("goal", { goalId: g.id })} className="text-[13px] text-ink-2 hover:text-ink">Edit</button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function GoalCard({ g, wide }: { g: Goal; wide: boolean }) {
  const milestones = useStore((s) => s.milestones);
  const updateGoal = useStore((s) => s.updateGoal);
  const open = useUI((s) => s.open);
  const d = useGoalData();
  const [expanded, setExpanded] = useState(wide);
  const t = today();
  const p = goalProgress(g, d, milestones, t);
  const mine = milestones.filter((m) => m.goal_id === g.id);
  const pct = Math.round(p.pct * 100);
  const [bench, setBench] = useState("");

  return (
    <motion.article layout transition={SPRING} className={cn("panel min-w-0 p-5", wide && "md:col-span-2")}>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-card-warm px-2.5 py-0.5 text-[12px] font-semibold text-ink-2">{GOAL_TYPES[g.goal_type].label}</span>
            {g.is_north_star && <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-[12px] font-semibold text-accent-deep">North star</span>}
            {p.synced && <span className="text-[12px] text-ink-3">Auto-synced</span>}
          </div>
          <h2 className={cn("mt-2 font-bold leading-tight", wide ? "text-[24px] sm:text-[28px]" : "text-[19px]")}>{g.title}</h2>
        </div>
        <button onClick={() => open("goal", { goalId: g.id })} aria-label={`Edit ${g.title}`} className="grid size-9 shrink-0 place-items-center rounded-full border border-line hover:border-ink">
          <Pencil className="size-4" />
        </button>
      </div>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <div className={cn("num display leading-none", wide ? "text-[48px]" : "text-[38px]")}>
            {g.goal_type === "event" ? (p.daysLeft ?? "–") : fmtValue(p.current, p.unit)}
            {g.goal_type === "event" && <span className="ml-1.5 text-[16px] font-semibold text-ink-2">days</span>}
          </div>
          <div className="mt-1 text-[13px] text-ink-2">
            {g.goal_type === "event" ? (g.target_date ? fmtShort(g.target_date) : "No date") : <>target <b className="num text-ink">{fmtValue(p.target, p.unit)}</b></>}
          </div>
        </div>
        <div className="text-right text-[13px] text-ink-2">
          <div className="num text-[15px] font-semibold text-ink">{pct}%</div>
          {g.goal_type !== "event" && daysLeftLabel(p.daysLeft)}
        </div>
      </div>
      <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-figure" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${g.title} progress`}>
        <motion.div className="h-full rounded-full bg-accent" initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={SPRING} />
      </div>
      <p className="mt-2 text-[12px] text-ink-3">{p.caption}</p>

      {!p.synced && g.goal_type !== "event" && (
        <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); const v = Number(bench); if (bench && !Number.isNaN(v)) { updateGoal(g.id, { current_value: v, ...(g.target_value !== null && (g.target_value >= (g.start_value ?? 0) ? v >= g.target_value : v <= g.target_value) ? { status: "completed" as const } : {}) }); setBench(""); } }}>
          <input value={bench} onChange={(e) => setBench(e.target.value)} inputMode="decimal" placeholder={`New benchmark${p.unit ? ` (${p.unit})` : ""}`}
            className="num h-10 min-w-0 flex-1 rounded-[12px] border border-line bg-card px-3 text-[14px]" aria-label="New benchmark" />
          <button className="h-10 rounded-full border border-line px-4 text-[14px] font-semibold hover:border-ink">Log</button>
        </form>
      )}

      <button onClick={() => setExpanded(!expanded)} aria-expanded={expanded}
        className="mt-4 flex w-full items-center justify-between border-t border-line pt-3 text-[14px] font-semibold">
        <span>Milestones <span className="num font-normal text-ink-2">{mine.filter((m) => m.completed).length}/{mine.length}</span></span>
        <ChevronDown className={cn("size-4 transition-transform", expanded && "rotate-180")} />
      </button>
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={SPRING} className="overflow-hidden">
            <Milestones goalId={g.id} />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.article>
  );
}

function Milestones({ goalId }: { goalId: string }) {
  const all = useStore((s) => s.milestones);
  const add = useStore((s) => s.addMilestone);
  const toggle = useStore((s) => s.toggleMilestone);
  const remove = useStore((s) => s.deleteMilestone);
  const [title, setTitle] = useState("");
  const [due, setDue] = useState("");
  const list = all.filter((m) => m.goal_id === goalId).sort((a, b) => (a.due_date ?? "9").localeCompare(b.due_date ?? "9"));

  return (
    <div className="pt-2">
      <ul className="space-y-1">
        {list.map((m) => (
          <li key={m.id} className="group flex items-center gap-3 py-1.5">
            <HabitCheck done={m.completed} onToggle={() => toggle(m.id)} label={m.title} size="sm" />
            <span className={cn("min-w-0 flex-1 text-[14px]", m.completed && "text-ink-3 line-through")}>{m.title}</span>
            {m.due_date && <span className="num text-[12px] text-ink-3">{fmtShort(m.due_date)}</span>}
            <button onClick={() => remove(m.id)} aria-label={`Delete ${m.title}`} className="text-ink-3 opacity-0 hover:text-stop group-hover:opacity-100 focus:opacity-100"><Trash2 className="size-4" /></button>
          </li>
        ))}
      </ul>
      <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (title.trim()) { add(goalId, title.trim(), due || null); setTitle(""); setDue(""); } }}>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Add a milestone" aria-label="Milestone"
          className="h-10 min-w-0 flex-1 rounded-[12px] border border-line bg-card px-3 text-[14px]" />
        <input type="date" value={due} onChange={(e) => setDue(e.target.value)} aria-label="Due date"
          className="h-10 w-[132px] rounded-[12px] border border-line bg-card px-2 text-[13px]" />
        <button aria-label="Add milestone" className="grid size-10 shrink-0 place-items-center rounded-full bg-ink text-on-ink"><Plus className="size-4" /></button>
      </form>
    </div>
  );
}
