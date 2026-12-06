"use client";
import Link from "next/link";
import { usePlan } from "@/lib/billing";
import { cn } from "@/lib/cn";
import { TRIAL_DAYS } from "@/lib/plan";

/** Rail footer: where the athlete stands on their plan, linking to pricing. */
export function PlanChip({ className }: { className?: string }) {
  const p = usePlan();
  const label = p.tier === "pro" ? (p.cancelling ? `Pro until ${new Date(p.renewsAt!).toLocaleDateString([], { day: "numeric", month: "short" })}` : "Pro")
    : p.tier === "trial" ? `Pro trial, ${p.daysLeft} ${p.daysLeft === 1 ? "day" : "days"} left` : "Basic plan";
  return (
    <Link href="/pricing" className={cn("block rounded-[12px] border border-line bg-card px-3 py-2.5 transition-colors hover:border-line-strong", className)}>
      <div className="text-[13px] font-semibold">{label}</div>
      {p.tier === "trial" && (
        <div className="mt-2 h-1 overflow-hidden rounded-full bg-line">
          <div className="h-full rounded-full bg-accent" style={{ width: `${(p.daysLeft / TRIAL_DAYS) * 100}%` }} />
        </div>
      )}
      {p.tier !== "pro" && <div className="mt-1.5 text-[12px] text-ink-2">{p.tier === "trial" ? "Keep Pro for ₹99 a month" : "Upgrade for Coach AI"}</div>}
    </Link>
  );
}
