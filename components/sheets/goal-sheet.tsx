"use client";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Chips, Switch, TextField } from "@/components/ui/controls";
import { Trash2 } from "@/components/ui/icons";
import { Sheet } from "@/components/ui/sheet";
import { addDays, today } from "@/lib/dates";
import { GOAL_TYPES } from "@/lib/goals";
import { EVERY_DAY, windDown } from "@/lib/schedule";
import { useStore } from "@/lib/store";
import { fmtTime } from "@/lib/time";
import type { GoalType } from "@/lib/types";
import { useUI } from "@/lib/ui";

const num = (s: string) => (s.trim() === "" || Number.isNaN(Number(s)) ? null : Number(s));

export function GoalSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const id = useUI((s) => s.goalId);
  const notify = useUI((s) => s.notify);
  const goals = useStore((s) => s.goals);
  const habits = useStore((s) => s.habits);
  const profile = useStore((s) => s.profile);
  const addGoal = useStore((s) => s.addGoal);
  const updateGoal = useStore((s) => s.updateGoal);
  const deleteGoal = useStore((s) => s.deleteGoal);
  const addBlock = useStore((s) => s.addBlock);
  const existing = goals.find((g) => g.id === id) ?? null;

  const [type, setType] = useState<GoalType>("performance");
  const [title, setTitle] = useState("");
  const [unit, setUnit] = useState("");
  const [start, setStart] = useState("");
  const [current, setCurrent] = useState("");
  const [target, setTarget] = useState("");
  const [date, setDate] = useState(addDays(today(), 42));
  const [habitId, setHabitId] = useState("");
  const [star, setStar] = useState(false);
  const [attach, setAttach] = useState(true);
  const [alarmTime, setAlarmTime] = useState("07:00");

  useEffect(() => {
    if (!open) return;
    const g = existing;
    setType(g?.goal_type ?? "performance"); setTitle(g?.title ?? ""); setUnit(g?.metric_label ?? "");
    setStart(g?.start_value?.toString() ?? ""); setCurrent(g?.current_value?.toString() ?? ""); setTarget(g?.target_value?.toString() ?? "");
    setDate(g?.target_date ?? addDays(today(), 42)); setHabitId(g?.linked_habit_id ?? ""); setStar(g?.is_north_star ?? goals.length === 0);
    setAttach(true); setAlarmTime("07:00");
  }, [open, existing, goals.length]);

  const sleepGoal = type === "recovery" && unit === "h sleep";
  const wd = windDown(profile.wake_time ?? "06:00", num(target) ?? profile.sleep_target_hours ?? 8);

  const save = () => {
    const base = {
      title: title.trim(), goal_type: type, metric_label: type === "event" ? null : type === "process" ? "%" : unit.trim() || null,
      start_value: type === "event" || type === "process" ? null : num(start),
      current_value: type === "performance" ? num(current) : null,
      target_value: type === "event" ? null : num(target), target_date: date || null,
      linked_habit_id: type === "process" ? habitId || null : null, is_north_star: star,
    };
    if (existing) { updateGoal(existing.id, base); notify("Goal updated"); onClose(); return; }
    const g = addGoal(base);
    // Goal-to-alarm linking: a daily block that ladders up to this goal.
    if (attach && type !== "event") {
      if (sleepGoal) {
        addBlock({ title: "Wind-down: screens off", category: "sleep", start_time: wd.windDown, duration_minutes: 30, repeat_days: EVERY_DAY, linked_goal_id: g.id });
      } else {
        const habit = habits.find((h) => h.id === habitId);
        addBlock({
          title: habit?.title ?? `Work on: ${g.title}`, category: type === "recovery" ? "recovery" : type === "process" ? "hydration" : "training",
          start_time: alarmTime, duration_minutes: 15, repeat_days: EVERY_DAY, linked_goal_id: g.id,
          linked_habit_id: habit?.id ?? null, only_if_incomplete: Boolean(habit),
        });
      }
    }
    notify(attach && type !== "event" ? "Goal set, with a daily alarm" : "Goal set");
    onClose();
  };

  return (
    <Sheet open={open} onClose={onClose} title={existing ? "Edit goal" : "New goal"} description={GOAL_TYPES[type].how}>
      <Chips label="Kind of goal" value={type} onChange={(t) => { setType(t); if (t === "recovery" && !unit) setUnit("h sleep"); }}
        options={(Object.keys(GOAL_TYPES) as GoalType[]).map((t) => ({ value: t, label: GOAL_TYPES[t].label }))} />
      <TextField label="Goal" value={title} onChange={(e) => setTitle(e.target.value)} data-autofocus
        placeholder={type === "performance" ? "Squat 140 kg" : type === "process" ? "Hit 90% hydration for 30 days" : type === "recovery" ? "Average 7.5 h sleep" : "District T20 final"} />

      {type === "performance" && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <TextField label="Unit" value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="kg" />
          <TextField label="Start" inputMode="decimal" value={start} onChange={(e) => setStart(e.target.value)} />
          <TextField label="Now" inputMode="decimal" value={current} onChange={(e) => setCurrent(e.target.value)} />
          <TextField label="Target" inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} />
        </div>
      )}
      {type === "process" && (
        <div className="grid grid-cols-[1fr_120px] gap-3">
          <label className="block py-3">
            <span className="text-[15px] font-medium">Habit to track</span>
            <select value={habitId} onChange={(e) => setHabitId(e.target.value)} className="mt-2 h-12 w-full rounded-[12px] border border-line bg-card px-3 text-[15px] outline-none focus:border-ink">
              <option value="">Choose a habit</option>
              {habits.filter((h) => !h.archived && h.cadence === "daily").map((h) => <option key={h.id} value={h.id}>{h.title}</option>)}
            </select>
          </label>
          <TextField label="Target %" inputMode="numeric" value={target} onChange={(e) => setTarget(e.target.value)} placeholder="90" />
        </div>
      )}
      {type === "recovery" && (
        <>
          <Chips label="Measure" value={unit === "h sleep" || unit === "/10 pain" ? unit : null} onChange={setUnit}
            options={[{ value: "h sleep", label: "Sleep hours" }, { value: "/10 pain", label: "Pain score" }]} />
          <div className="grid grid-cols-2 gap-3">
            <TextField label="Starting from" inputMode="decimal" value={start} onChange={(e) => setStart(e.target.value)} placeholder={unit === "/10 pain" ? "4" : "6.8"} />
            <TextField label="Target" inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} placeholder={unit === "/10 pain" ? "0" : "7.5"} />
          </div>
          {unit === "/10 pain" && <p className="-mt-1 text-[12px] text-ink-2">Name the body part in the goal (e.g. &ldquo;left hamstring&rdquo;) so it syncs from your pain log.</p>}
        </>
      )}

      <label className="block py-3">
        <span className="text-[15px] font-medium">{type === "event" ? "Event date" : "Target date"}</span>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="num mt-2 h-12 w-full rounded-[12px] border border-line bg-card px-3 text-[15px] outline-none focus:border-ink" />
      </label>

      <div className="mt-1 divide-y divide-line rounded-[16px] border border-line bg-card px-4">
        <div className="flex items-center justify-between gap-3 py-3">
          <div><div className="text-[15px] font-medium">North star</div><div className="text-[12px] text-ink-2">Pinned on Today</div></div>
          <Switch checked={star} onChange={setStar} label="North star" />
        </div>
        {!existing && type !== "event" && (
          <div className="py-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-[15px] font-medium">Attach a daily alarm</div>
                <div className="text-[12px] text-ink-2">{sleepGoal ? `Wind-down at ${fmtTime(wd.windDown)}, 45 min before lights out at ${fmtTime(wd.lightsOut)}` : "A block in your day that works toward this goal"}</div>
              </div>
              <Switch checked={attach} onChange={setAttach} label="Attach a daily alarm" />
            </div>
            {attach && !sleepGoal && (
              <input type="time" value={alarmTime} onChange={(e) => setAlarmTime(e.target.value)} aria-label="Alarm time"
                className="num mt-3 h-11 w-32 rounded-[12px] border border-line bg-canvas px-3 text-[16px] font-semibold outline-none focus:border-ink" />
            )}
          </div>
        )}
      </div>

      <Button size="lg" className="mt-5 w-full" disabled={!title.trim() || (type === "process" && !habitId)} onClick={save}>
        {existing ? "Save goal" : "Set goal"}
      </Button>
      {existing && (
        <button onClick={() => { deleteGoal(existing.id); notify("Goal deleted"); onClose(); }}
          className="mx-auto mt-3 flex items-center gap-2 py-2 text-sm text-ink-2 hover:text-stop">
          <Trash2 className="size-3.5" /> Delete goal
        </button>
      )}
    </Sheet>
  );
}
