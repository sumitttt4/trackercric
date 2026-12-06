"use client";
import { Affirmation } from "@/components/today/affirmation";
import { HabitStack } from "@/components/today/habit-stack";
import { MorningBrief } from "@/components/today/morning-brief";
import { QuickActions } from "@/components/today/quick-actions";
import { ReadinessCard, useReadiness } from "@/components/today/readiness-card";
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

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-4 pt-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <p className="text-[13px] text-ink-2">{fmtLong(today())}</p>
            <ZonePill zone={r.zone} className="sm:hidden" />
          </div>
          <h1 className="serif mt-1 text-[44px] leading-[1.02] sm:text-[60px]">
            {greeting()}, {first}.
          </h1>
          <p className="mt-2 text-[17px] text-ink-2">
            <span style={{ color: ZONE_TONE[r.zone].hex }} className="font-medium">{ZONE_COPY[r.zone].label}.</span>{" "}
            {ZONE_COPY[r.zone].verdict}
          </p>
        </div>
        <button onClick={() => open("checkin")} className="hidden sm:block" aria-label="Open morning check-in">
          <ZonePill zone={r.zone} className="h-9 px-4 text-sm" />
        </button>
      </header>

      <Affirmation />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-5">
          <MorningBrief />
          <QuickActions />
          <HabitStack />
        </div>
        <div className="space-y-5">
          <ReadinessCard />
        </div>
      </div>
    </div>
  );
}
