"use client";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Scale, TextField } from "@/components/ui/controls";
import { Sheet } from "@/components/ui/sheet";
import { ZONE_TONE } from "@/components/ui/zone";
import { today } from "@/lib/dates";
import { hooperBaseline, HOOPER_FLAG_PCT } from "@/lib/science";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/ui";

const tone = (v: number) => (v <= 2 ? ZONE_TONE.green.hex : v <= 4 ? "var(--color-ink)" : v <= 5 ? ZONE_TONE.amber.hex : ZONE_TONE.red.hex);

export function CheckinSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const checkins = useStore((s) => s.checkins);
  const save = useStore((s) => s.saveCheckin);
  const notify = useUI((s) => s.notify);
  const existing = checkins.find((c) => c.date === today());
  const [v, setV] = useState({ sleep_quality: 3, stress: 3, fatigue: 3, soreness: 3 });
  const [hours, setHours] = useState("7.5");

  useEffect(() => {
    if (!open) return;
    if (existing) {
      setV({ sleep_quality: existing.sleep_quality, stress: existing.stress, fatigue: existing.fatigue, soreness: existing.soreness });
      setHours(String(existing.sleep_hours ?? ""));
    }
  }, [open, existing]);

  const total = v.sleep_quality + v.stress + v.fatigue + v.soreness;
  const baseline = useMemo(() => hooperBaseline(checkins, today()), [checkins]);
  const delta = baseline ? (total - baseline) / baseline : null;
  const set = (k: keyof typeof v) => (n: number) => setV((s) => ({ ...s, [k]: n }));

  return (
    <Sheet open={open} onClose={onClose} title="Morning check-in" description="Rate each item from 1 (very good) to 7 (very poor). Takes about 30 seconds.">
      <Scale label="Sleep quality" value={v.sleep_quality} onChange={set("sleep_quality")} low="Very good" high="Very poor" tone={tone} />
      <Scale label="Stress" value={v.stress} onChange={set("stress")} low="Very low" high="Very high" tone={tone} />
      <Scale label="Fatigue" value={v.fatigue} onChange={set("fatigue")} low="Fresh" high="Exhausted" tone={tone} />
      <Scale label="Muscle soreness" value={v.soreness} onChange={set("soreness")} low="None" high="Very sore" tone={tone} />
      <TextField label="Hours slept" inputMode="decimal" value={hours} onChange={(e) => setHours(e.target.value)} placeholder="7.5" />

      <div className="mt-3 flex items-center justify-between rounded-[14px] border border-line bg-card-warm px-4 py-3.5">
        <div>
          <div className="text-[13px] text-ink-2">Hooper total</div>
          <div className="mt-0.5 text-[13px] text-ink-2">
            {baseline ? <>14-day baseline <span className="num text-ink">{baseline.toFixed(1)}</span></> : "Baseline builds after 4 check-ins"}
          </div>
        </div>
        <div className="text-right">
          <div className="num text-[32px] leading-none">{total}<span className="text-base text-ink-3">/28</span></div>
          {delta !== null && (
            <div className="num mt-1 text-xs" style={{ color: delta > HOOPER_FLAG_PCT ? ZONE_TONE.red.hex : delta > 0.1 ? ZONE_TONE.amber.hex : ZONE_TONE.green.hex }}>
              {delta >= 0 ? "+" : ""}{Math.round(delta * 100)}% vs baseline
            </div>
          )}
        </div>
      </div>

      <Button size="lg" className="mt-5 w-full" onClick={() => {
        const h = parseFloat(hours);
        save({ ...v, sleep_hours: Number.isFinite(h) ? h : null });
        notify(existing ? "Check-in updated" : "Check-in saved");
        onClose();
      }}>
        {existing ? "Update check-in" : "Save check-in"}
      </Button>
    </Sheet>
  );
}
