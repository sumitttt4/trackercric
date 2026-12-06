"use client";
import { Trash2 } from "@/components/ui/icons";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Chips, TextField } from "@/components/ui/controls";
import { Sheet } from "@/components/ui/sheet";
import { cn } from "@/lib/cn";
import { useStore } from "@/lib/store";
import { repeatLabel } from "@/lib/time";
import type { AlarmKind } from "@/lib/types";
import { useUI } from "@/lib/ui";

const PRESETS: Record<AlarmKind, { label: string; time: string; days: number[] }> = {
  wake: { label: "Wake up", time: "06:30", days: [1, 2, 3, 4, 5] },
  training: { label: "Leave for training", time: "16:30", days: [] },
  hydration: { label: "Drink water", time: "11:00", days: [0, 1, 2, 3, 4, 5, 6] },
  recovery: { label: "Mobility and prehab", time: "07:15", days: [0, 1, 2, 3, 4, 5, 6] },
  sleep: { label: "Lights out", time: "22:15", days: [0, 1, 2, 3, 4, 5, 6] },
  custom: { label: "", time: "08:00", days: [] },
};
const DAYS = ["S", "M", "T", "W", "T", "F", "S"];
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function AlarmSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const id = useUI((s) => s.alarmId);
  const notify = useUI((s) => s.notify);
  const alarms = useStore((s) => s.alarms);
  const add = useStore((s) => s.addAlarm);
  const update = useStore((s) => s.updateAlarm);
  const del = useStore((s) => s.deleteAlarm);
  const existing = alarms.find((a) => a.id === id) ?? null;
  const [kind, setKind] = useState<AlarmKind>("wake");
  const [label, setLabel] = useState("Wake up");
  const [time, setTime] = useState("06:30");
  const [days, setDays] = useState<number[]>([1, 2, 3, 4, 5]);

  useEffect(() => {
    if (!open) return;
    if (existing) { setKind(existing.kind); setLabel(existing.label); setTime(existing.time); setDays(existing.days); }
    else {
      const h = (new Date().getHours() + 1) % 24;
      setKind("custom"); setLabel(""); setTime(`${String(h).padStart(2, "0")}:00`); setDays([]);
    }
  }, [open, existing]);

  return (
    <Sheet open={open} onClose={onClose} title={existing ? "Edit alarm" : "New alarm"} description={`${repeatLabel(days)}. Rings while Cadence is open or installed.`}>
      <label className="block py-3">
        <span className="sr-only">Time</span>
        <input type="time" value={time} onChange={(e) => setTime(e.target.value)} data-autofocus
          className="num display h-20 w-full rounded-[16px] border border-line bg-card text-center text-[48px] outline-none focus:border-ink" />
      </label>
      {!existing && (
        <Chips label="Type" value={kind} onChange={(k) => { setKind(k); if (k !== "custom") { setLabel(PRESETS[k].label); setTime(PRESETS[k].time); setDays(PRESETS[k].days); } }}
          options={[
            { value: "wake", label: "Wake" }, { value: "training", label: "Training" }, { value: "hydration", label: "Water" },
            { value: "recovery", label: "Recovery" }, { value: "sleep", label: "Sleep" }, { value: "custom", label: "Custom" },
          ]} />
      )}
      <TextField label="Label" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Pre-match meal" />
      <div className="py-3">
        <div className="text-[15px] font-semibold">Repeat</div>
        <div className="mt-2.5 flex gap-1.5">
          {DAYS.map((d, i) => (
            <button key={i} type="button" aria-pressed={days.includes(i)} aria-label={DAY_NAMES[i]}
              onClick={() => setDays((s) => (s.includes(i) ? s.filter((x) => x !== i) : [...s, i]))}
              className={cn("h-10 flex-1 rounded-full border text-[13px] font-semibold transition-colors", days.includes(i) ? "border-ink bg-ink text-on-ink" : "border-line bg-card text-ink-2")}>
              {d}
            </button>
          ))}
        </div>
        <p className="mt-1.5 text-xs text-ink-2">Leave every day off for a one-time alarm.</p>
      </div>
      <Button size="lg" className="mt-4 w-full" disabled={!label.trim() || !time} onClick={() => {
        if (existing) update(existing.id, { label: label.trim(), time, days, enabled: true, snooze_until: null, last_fired: null });
        else add({ label: label.trim(), time, days, kind });
        notify(existing ? "Alarm updated" : "Alarm set");
        onClose();
      }}>
        {existing ? "Save alarm" : "Set alarm"}
      </Button>
      {existing && (
        <button onClick={() => { del(existing.id); notify("Alarm deleted"); onClose(); }}
          className="mx-auto mt-3 flex items-center gap-2 py-2 text-sm text-ink-2 hover:text-stop">
          <Trash2 className="size-3.5" /> Delete alarm
        </button>
      )}
    </Sheet>
  );
}
