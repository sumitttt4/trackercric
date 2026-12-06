"use client";
import { useState } from "react";
import { AdaptDay } from "@/components/plan/adapt-day";
import { DayTimeline } from "@/components/plan/day-timeline";
import { NotifyBanner } from "@/components/plan/notify-banner";
import { PlanTabs } from "@/components/plan/plan-tabs";
import { SleepPlanner } from "@/components/plan/sleep-planner";
import { TodoList } from "@/components/plan/todo-list";
import { Segmented } from "@/components/ui/controls";
import { addDays, fmtLong, today } from "@/lib/dates";
import { CATEGORY } from "@/lib/schedule";

export default function PlanPage() {
  const t = today();
  const [day, setDay] = useState<"today" | "tomorrow">("today");
  const date = day === "today" ? t : addDays(t, 1);

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display text-[40px] leading-none sm:text-[48px]">Plan</h1>
          <p className="mt-2 text-[15px] text-ink-2">{fmtLong(date)}</p>
        </div>
        <PlanTabs />
      </header>

      <NotifyBanner />
      {day === "today" && <AdaptDay />}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section className="panel min-w-0 p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[17px] font-bold">Your day</h2>
            <Segmented id="plan-day" value={day} onChange={setDay} options={[{ value: "today", label: "Today" }, { value: "tomorrow", label: "Tomorrow" }]} />
          </div>
          <DayTimeline key={date} date={date} />
          <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1">
            {Object.entries(CATEGORY).filter(([k]) => k !== "other").map(([k, c]) => (
              <span key={k} className="flex items-center gap-1.5 text-[11px] text-ink-2"><span className="size-2 rounded-full" style={{ background: c.hex }} />{c.label}</span>
            ))}
          </div>
        </section>
        <div className="min-w-0 space-y-5">
          <section className="panel min-w-0 p-5">
            <h2 className="mb-4 text-[17px] font-bold">To-dos</h2>
            <TodoList key={date} date={date} />
          </section>
          <SleepPlanner />
        </div>
      </div>
      <p className="text-center text-[12px] text-ink-3">
        Tap an empty slot to add a block. Alarms ring in the app; turn on background alerts to get them when it&apos;s closed.
      </p>
    </div>
  );
}
