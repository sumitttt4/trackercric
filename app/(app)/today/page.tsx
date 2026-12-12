"use client";
import { Mascot } from "@/components/mascot";
import { AdaptDay } from "@/components/plan/adapt-day";
import { ThemeButton } from "@/components/theme-toggle";
import { HabitStack } from "@/components/today/habit-stack";
import { NorthStar } from "@/components/today/north-star";
import { QuickActions } from "@/components/today/quick-actions";
import { ReadinessCard, useReadiness } from "@/components/today/readiness-card";
import { UpNext } from "@/components/today/up-next";
import { ZONE_TONE } from "@/components/ui/zone";
import { fmtLong, today } from "@/lib/dates";
import { ZONE_COPY } from "@/lib/science";
import { useStore } from "@/lib/store";
import { prefs } from "@/lib/prefs";
import { SimpleToday } from "@/components/today/simple-today";
import { useUI } from "@/lib/ui";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Morning" : h < 18 ? "Afternoon" : "Evening";
}

export default function TodayPage() {
  const simple = useStore((s) => prefs(s.profile).simple);
  return simple ? <SimpleToday /> : <FullToday />;
}

function FullToday() {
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
        <div className="mt-2 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <h1 className="display text-[34px] leading-[1.05] sm:text-[56px]">
              {greeting()}, {first}.
            </h1>
            <button onClick={() => open("checkin")} className="mt-2 text-left text-[15px] text-ink-2 sm:text-[17px]">
              <span style={{ color: ZONE_TONE[r.zone].hex }} className="font-semibold">{ZONE_COPY[r.zone].label}.</span>{" "}
              {ZONE_COPY[r.zone].verdict}
            </button>
          </div>
          <Mascot pose={r.zone === "green" ? "wave" : r.zone === "amber" ? "stretch" : "rest"} size={64} className="hidden shrink-0 sm:block" />
        </div>
        <div className="mt-3"><NorthStar /></div>
      </header>

      <AdaptDay compact />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-5">
          <QuickActions />
          <UpNext />
          <HabitStack />
        </div>
        <div className="min-w-0 space-y-5">
          <ReadinessCard />
        </div>
      </div>
    </div>
  );
}
