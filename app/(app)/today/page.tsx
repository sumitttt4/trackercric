"use client";
import { Mascot } from "@/components/mascot";
import Link from "next/link";
import { AdaptDay } from "@/components/plan/adapt-day";
import { TodoList } from "@/components/plan/todo-list";
import { ThemeButton } from "@/components/theme-toggle";
import { HabitStack } from "@/components/today/habit-stack";
import { NorthStar } from "@/components/today/north-star";
import { MorningBrief } from "@/components/today/morning-brief";
import { QuickActions } from "@/components/today/quick-actions";
import { ReadinessCard, useReadiness } from "@/components/today/readiness-card";
import { UpNext } from "@/components/today/up-next";
import { ZONE_TONE, ZonePill } from "@/components/ui/zone";
import { fmtLong, today } from "@/lib/dates";
import { ZONE_COPY } from "@/lib/science";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/ui";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Morning" : h < 18 ? "Afternoon" : "Evening";
}

export default function TodayPage() {
  const profile = useStore((s) => s.profile);
  const r = useReadiness();
  const open = useUI((s) => s.open);
  const first = profile.full_name.split(" ")[0] || "athlete";
  const t = today();

  return (
    <div className="space-y-5">
      <header className="pt-1">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[13px] text-ink-2">{fmtLong(t)}</p>
          <div className="flex items-center gap-1.5">
            <ThemeButton className="md:hidden" />
            <button onClick={() => open("profile")} aria-label="Profile and plan"
              className="grid size-9 place-items-center rounded-full border border-line bg-card text-[13px] font-bold">
              {first.charAt(0).toUpperCase()}
            </button>
          </div>
        </div>
        <div className="mt-1 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="display text-[44px] leading-[1.02] sm:text-[60px]">
              {greeting()}, {first}.
            </h1>
            <p className="mt-2 text-[17px] text-ink-2">
              <span style={{ color: ZONE_TONE[r.zone].hex }} className="font-medium">{ZONE_COPY[r.zone].label}.</span>{" "}
              {ZONE_COPY[r.zone].verdict}
            </p>
            <div className="mt-3"><NorthStar /></div>
          </div>
          <div className="flex flex-row-reverse items-end justify-end gap-2 self-start sm:flex-row sm:self-auto">
            <Mascot pose={r.zone === "green" ? "wave" : r.zone === "amber" ? "stretch" : "rest"} size={80} />
            <button onClick={() => open("checkin")} aria-label="Open morning check-in">
              <ZonePill zone={r.zone} className="h-9 px-4 text-sm" />
            </button>
          </div>
        </div>
      </header>

      <AdaptDay compact />

      {/* Phones: the two things you act on first, before the longer lists. */}
      <div className="space-y-5 lg:hidden">
        <QuickActions />
        <UpNext />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-5">
          <MorningBrief />
          <section className="panel p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-[15px] font-semibold">To-dos</h2>
              <Link href="/plan" className="text-[13px] text-ink-2 hover:text-ink">Plan tomorrow</Link>
            </div>
            <TodoList date={t} />
          </section>
          <HabitStack />
        </div>
        <div className="min-w-0 space-y-5">
          <div className="hidden space-y-5 lg:block">
            <QuickActions />
            <UpNext />
          </div>
          <ReadinessCard />
        </div>
      </div>
    </div>
  );
}
