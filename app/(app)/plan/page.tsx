"use client";
import { useState } from "react";
import { AlarmList } from "@/components/plan/alarm-list";
import { NotifyBanner } from "@/components/plan/notify-banner";
import { PlanTabs } from "@/components/plan/plan-tabs";
import { TodoList } from "@/components/plan/todo-list";
import { Segmented } from "@/components/ui/controls";
import { addDays, fmtLong, today } from "@/lib/dates";

export default function PlanPage() {
  const t = today();
  const [day, setDay] = useState<"today" | "tomorrow">("today");
  const date = day === "today" ? t : addDays(t, 1);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display text-[40px] leading-none sm:text-[48px]">Plan</h1>
          <p className="mt-2 text-[15px] text-ink-2">{fmtLong(date)}</p>
        </div>
        <PlanTabs />
      </header>

      <NotifyBanner />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className="panel min-w-0 p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-[17px] font-bold">To-dos</h2>
            <Segmented id="todo-day" value={day} onChange={setDay} options={[{ value: "today", label: "Today" }, { value: "tomorrow", label: "Tomorrow" }]} />
          </div>
          <TodoList key={date} date={date} />
        </section>
        <section className="panel min-w-0 p-5">
          <h2 className="mb-1 text-[17px] font-bold">Alarms</h2>
          <AlarmList />
        </section>
      </div>
      <p className="text-center text-[12px] text-ink-3">
        Alarms ring while Cadence is open in a tab or installed to your home screen. Browsers can&apos;t ring a closed web page.
      </p>
    </div>
  );
}
