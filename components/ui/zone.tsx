import { cn } from "@/lib/cn";
import { ZONE_COPY } from "@/lib/science";
import type { Zone } from "@/lib/types";

export const ZONE_TONE: Record<Zone, { fg: string; bg: string; dot: string; hex: string }> = {
  green: { fg: "text-go", bg: "bg-go-soft", dot: "bg-go", hex: "var(--color-go)" },
  amber: { fg: "text-watch", bg: "bg-watch-soft", dot: "bg-watch", hex: "var(--color-watch)" },
  red: { fg: "text-stop", bg: "bg-stop-soft", dot: "bg-stop", hex: "var(--color-stop)" },
};

export function ZonePill({ zone, className, label }: { zone: Zone; className?: string; label?: string }) {
  const t = ZONE_TONE[zone];
  return (
    <span className={cn("inline-flex h-7 items-center gap-2 rounded-full pl-2.5 pr-3 text-[13px] font-medium", t.bg, t.fg, className)}>
      <span className={cn("size-2 rounded-full", t.dot)} />
      {label ?? ZONE_COPY[zone].label}
    </span>
  );
}

export function severityTone(sev: number): Zone {
  return sev >= 6 ? "red" : sev >= 4 ? "amber" : "green";
}
