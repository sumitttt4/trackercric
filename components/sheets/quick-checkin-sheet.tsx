"use client";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { cn } from "@/lib/cn";
import { today } from "@/lib/dates";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/ui";

/**
 * Simple mode's check-in: four taps. Answers map onto the Hooper scale (1 good … 7 poor),
 * so the Go hard / Go easy / Rest line keeps the same science underneath.
 */
const Q = [
  { key: "sleep", label: "How did you sleep?", options: [["Great", 2], ["OK", 4], ["Badly", 6]] },
  { key: "energy", label: "Energy today?", options: [["High", 2], ["OK", 4], ["Low", 6]] },
  { key: "soreness", label: "Sore muscles?", options: [["None", 1], ["A bit", 4], ["Very", 6]] },
  { key: "pain", label: "Any pain or injury?", options: [["No", 0], ["Yes", 1]] },
] as const;
type Answers = Partial<Record<(typeof Q)[number]["key"], number>>;

export function QuickCheckinSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const checkins = useStore((s) => s.checkins);
  const save = useStore((s) => s.saveCheckin);
  const ui = useUI();
  const existing = checkins.find((c) => c.date === today());
  const [a, setA] = useState<Answers>({});

  useEffect(() => {
    if (!open) return;
    setA(existing ? { sleep: existing.sleep_quality, energy: existing.fatigue, soreness: existing.soreness } : {});
  }, [open, existing]);

  const complete = Q.every((q) => a[q.key] !== undefined);

  return (
    <Sheet open={open} onClose={onClose} title="Morning check-in" description="Four taps.">
      <div className="space-y-5 py-2">
        {Q.map((q) => (
          <div key={q.key}>
            <div className="text-[16px] font-semibold">{q.label}</div>
            <div className={cn("mt-2 grid gap-2", q.options.length === 2 ? "grid-cols-2" : "grid-cols-3")}>
              {q.options.map(([label, val]) => {
                const on = a[q.key] === val;
                return (
                  <button key={label} type="button" aria-pressed={on} onClick={() => setA((s) => ({ ...s, [q.key]: val }))}
                    className={cn("h-12 rounded-[14px] border text-[15px] font-semibold transition-colors", on ? "border-ink bg-ink text-on-ink" : "border-line bg-card hover:border-line-strong")}>
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <Button size="lg" className="mt-4 w-full" disabled={!complete} onClick={() => {
        const energy = a.energy!;
        // Stress isn't asked; low energy days usually come with it, so follow energy halfway from neutral.
        save({ sleep_quality: a.sleep!, fatigue: energy, soreness: a.soreness!, stress: Math.round((energy + 3) / 2), sleep_hours: existing?.sleep_hours ?? null });
        ui.notify(existing ? "Check-in updated" : "Check-in saved");
        if (a.pain) ui.open("pain"); else onClose();
      }}>
        {a.pain ? "Save and tell us where it hurts" : "Save check-in"}
      </Button>
    </Sheet>
  );
}
