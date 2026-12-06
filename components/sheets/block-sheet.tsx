"use client";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Chips, Switch, TextField } from "@/components/ui/controls";
import { Trash2 } from "@/components/ui/icons";
import { Sheet } from "@/components/ui/sheet";
import { cn } from "@/lib/cn";
import { CATEGORY, DAY_LETTERS, DAY_NAMES, EVERY_DAY, PRESETS, WEEKDAYS, repeatText, restDays, trainingDays } from "@/lib/schedule";
import { useStore } from "@/lib/store";
import type { BlockCategory } from "@/lib/types";
import { useUI } from "@/lib/ui";

const DURATIONS = [5, 15, 20, 30, 45, 60, 90, 120];

export function BlockSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const id = useUI((s) => s.blockId);
  const startHint = useUI((s) => s.blockStart);
  const notify = useUI((s) => s.notify);
  const blocks = useStore((s) => s.blocks);
  const habits = useStore((s) => s.habits);
  const goals = useStore((s) => s.goals);
  const add = useStore((s) => s.addBlock);
  const update = useStore((s) => s.updateBlock);
  const del = useStore((s) => s.deleteBlock);
  const existing = blocks.find((b) => b.id === id) ?? null;

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<BlockCategory>("other");
  const [start, setStart] = useState("07:00");
  const [duration, setDuration] = useState(30);
  const [days, setDays] = useState<number[]>(EVERY_DAY);
  const [alarm, setAlarm] = useState(true);
  const [push, setPush] = useState(true);
  const [onlyIf, setOnlyIf] = useState(false);
  const [habitId, setHabitId] = useState<string>("");
  const [goalId, setGoalId] = useState<string>("");

  useEffect(() => {
    if (!open) return;
    const b = existing;
    setTitle(b?.title ?? ""); setCategory(b?.category ?? "other"); setStart(b?.start_time ?? startHint ?? "07:00");
    setDuration(b?.duration_minutes ?? 30); setDays(b?.repeat_days ?? EVERY_DAY); setAlarm(b?.alarm_enabled ?? true);
    setPush(b?.push_enabled ?? true); setOnlyIf(b?.only_if_incomplete ?? false); setHabitId(b?.linked_habit_id ?? ""); setGoalId(b?.linked_goal_id ?? "");
  }, [open, existing, startHint]);

  const others = blocks.filter((b) => b.id !== id);
  const repeatOptions: Array<{ value: string; label: string; days: number[] }> = [
    { value: "daily", label: "Daily", days: EVERY_DAY },
    { value: "weekdays", label: "Weekdays", days: WEEKDAYS },
    { value: "training", label: "Training days", days: trainingDays(others) },
    { value: "rest", label: "Rest days", days: restDays(others) },
  ];
  const sameDays = (a: number[], b: number[]) => a.length === b.length && [...a].sort().every((v, i) => v === [...b].sort()[i]);
  const repeatValue = repeatOptions.find((o) => sameDays(o.days, days))?.value ?? null;

  const save = () => {
    const row = {
      title: title.trim(), category, start_time: start, duration_minutes: duration, repeat_days: [...days].sort(),
      alarm_enabled: alarm, push_enabled: alarm && push, only_if_incomplete: Boolean(habitId) && onlyIf,
      linked_habit_id: habitId || null, linked_goal_id: goalId || null,
    };
    if (existing) update(existing.id, row); else add(row);
    notify(existing ? "Block updated" : alarm ? "Block and alarm set" : "Block added");
    onClose();
  };

  return (
    <Sheet open={open} onClose={onClose} title={existing ? "Edit block" : "New block"} description={`${repeatText(days, others)}${alarm ? ", with an alarm" : ""}`}>
      {!existing && (
        <div className="py-3">
          <div className="text-[15px] font-medium">Start from a template</div>
          <div className="scrollbar-none -mx-1 mt-2.5 flex gap-2 overflow-x-auto px-1 pb-1">
            {PRESETS.map((p) => (
              <button key={p.name} type="button" onClick={() => { setTitle(p.title); setCategory(p.category); setStart(p.start_time); setDuration(p.duration_minutes); }}
                className="flex h-9 shrink-0 items-center gap-2 rounded-full border border-line bg-card px-3.5 text-[13px] font-medium hover:border-line-strong">
                <span className="size-2 rounded-full" style={{ background: CATEGORY[p.category].hex }} />{p.name}
              </button>
            ))}
          </div>
        </div>
      )}
      <TextField label="Title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Mobility and prehab" data-autofocus />
      <div className="grid grid-cols-2 gap-3 py-3">
        <label className="block">
          <span className="text-[15px] font-medium">Starts</span>
          <input type="time" value={start} onChange={(e) => setStart(e.target.value)}
            className="num mt-2 h-12 w-full rounded-[12px] border border-line bg-card px-3 text-[18px] font-semibold outline-none focus:border-ink" />
        </label>
        <label className="block">
          <span className="text-[15px] font-medium">Length</span>
          <select value={duration} onChange={(e) => setDuration(Number(e.target.value))}
            className="mt-2 h-12 w-full rounded-[12px] border border-line bg-card px-3 text-[16px] outline-none focus:border-ink">
            {[...new Set([...DURATIONS, duration])].sort((a, b) => a - b).map((d) => <option key={d} value={d}>{d < 60 ? `${d} min` : `${Math.floor(d / 60)} h${d % 60 ? ` ${d % 60} min` : ""}`}</option>)}
          </select>
        </label>
      </div>
      <Chips label="Type" value={category} onChange={setCategory}
        options={(Object.keys(CATEGORY) as BlockCategory[]).map((c) => ({ value: c, label: CATEGORY[c].label }))} />
      <div className="py-3">
        <Chips label="Repeat" value={repeatValue} onChange={(v) => setDays(repeatOptions.find((o) => o.value === v)!.days)}
          options={repeatOptions.map(({ value, label }) => ({ value, label }))} />
        <div className="mt-1 flex gap-1.5">
          {DAY_LETTERS.map((d, i) => (
            <button key={i} type="button" aria-pressed={days.includes(i + 1)} aria-label={DAY_NAMES[i]}
              onClick={() => setDays((s) => (s.includes(i + 1) ? s.filter((x) => x !== i + 1) : [...s, i + 1]))}
              className={cn("h-10 flex-1 rounded-full border text-[13px] font-semibold transition-colors", days.includes(i + 1) ? "border-ink bg-ink text-on-ink" : "border-line bg-card text-ink-2")}>
              {d}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-2 divide-y divide-line rounded-[16px] border border-line bg-card px-4">
        <Row label="Alarm" hint="Chime and full-screen prompt in the app"><Switch checked={alarm} onChange={setAlarm} label="Alarm" /></Row>
        {alarm && <Row label="Push notification" hint="Reaches you with the app closed, once background alerts are on"><Switch checked={push} onChange={setPush} label="Push notification" /></Row>}
        <Row label="Linked habit" hint="Mark done ticks it off">
          <select value={habitId} onChange={(e) => setHabitId(e.target.value)} className="max-w-[170px] rounded-[10px] border border-line bg-canvas px-2 py-1.5 text-[13px] outline-none">
            <option value="">None</option>
            {habits.filter((h) => !h.archived && h.cadence === "daily").map((h) => <option key={h.id} value={h.id}>{h.title}</option>)}
          </select>
        </Row>
        {habitId && alarm && <Row label="Only if not done yet" hint="Skip the alert when the habit is already ticked"><Switch checked={onlyIf} onChange={setOnlyIf} label="Only if not done yet" /></Row>}
        <Row label="Goal" hint="Count this block toward a goal">
          <select value={goalId} onChange={(e) => setGoalId(e.target.value)} className="max-w-[170px] rounded-[10px] border border-line bg-canvas px-2 py-1.5 text-[13px] outline-none">
            <option value="">None</option>
            {goals.filter((g) => g.status === "active").map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}
          </select>
        </Row>
      </div>

      <Button size="lg" className="mt-5 w-full" disabled={!title.trim() || !start || !days.length} onClick={save}>
        {existing ? "Save block" : "Add block"}
      </Button>
      {existing && (
        <button onClick={() => { del(existing.id); notify("Block deleted"); onClose(); }}
          className="mx-auto mt-3 flex items-center gap-2 py-2 text-sm text-ink-2 hover:text-stop">
          <Trash2 className="size-3.5" /> Delete block
        </button>
      )}
    </Sheet>
  );
}

function Row({ label, hint, children }: { label: string; hint: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <div className="text-[15px] font-medium">{label}</div>
        <div className="text-[12px] text-ink-2">{hint}</div>
      </div>
      {children}
    </div>
  );
}
