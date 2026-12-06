import { Stethoscope } from "@/components/ui/icons";
import Link from "next/link";
import { cn } from "@/lib/cn";

/** Physio Escalation Banner: severity ≥ 6, or active for more than 5 consecutive days. */
export function PhysioBanner({ reason, compact, className }: { reason: string; compact?: boolean; className?: string }) {
  return (
    <div role="alert" className={cn("flex items-start gap-3 rounded-[16px] border border-stop/25 bg-stop-soft text-stop", compact ? "px-3.5 py-3" : "px-4 py-4", className)}>
      <Stethoscope className="mt-0.5 size-[18px] shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-semibold">Time to see a physio</p>
        <p className="mt-0.5 text-[13px] leading-relaxed text-stop/90">
          {reason}. Cadence tracks patterns but can&apos;t assess an injury. Book a physiotherapist and bring your summary.
        </p>
      </div>
      {!compact && (
        <Link href="/report" className="no-print shrink-0 self-center rounded-full bg-stop px-3.5 py-2 text-[12px] font-medium text-white hover:bg-stop/90">
          Physio summary
        </Link>
      )}
    </div>
  );
}
