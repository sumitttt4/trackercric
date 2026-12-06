"use client";
import { today } from "../dates";
import { athleteSnapshot, physioBrief } from "../insights";
import { bodyPartLabel, habitStats, needsPhysio, openEpisodes, readiness } from "../science";
import { useStore } from "../store";
import type { CoachToolName } from "./tools";
import { monthDates } from "../dates";

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();

export function normalizeBodyPart(part: string, side?: string | null) {
  let p = part.toLowerCase().trim().replace(/[\s-]+/g, "_");
  const m = p.match(/^(left|right)_(.+)$/);
  if (m) { side = m[1]; p = m[2]; }
  p = p.replace(/s$/, "").replace(/^hammy$|^hamstring_muscle$/, "hamstring").replace(/^back$/, "lower_back");
  if (side === "left" || side === "right") return `${side}_${p}`;
  return p;
}

export function findHabit(title: string) {
  const habits = useStore.getState().habits.filter((h) => !h.archived);
  const q = norm(title);
  const scored = habits.map((h) => {
    const t = norm(h.title);
    if (t === q) return { h, s: 100 };
    if (t.includes(q) || q.includes(t)) return { h, s: 80 };
    const qw = new Set(q.split(" ").filter((w) => w.length > 2));
    const hits = t.split(" ").filter((w) => qw.has(w)).length;
    return { h, s: hits * 20 };
  });
  const best = scored.sort((a, b) => b.s - a.s)[0];
  return best && best.s >= 20 ? best.h : null;
}

/** Runs a coach tool against the store and returns a JSON-serialisable result for the model and the card. */
export function executeCoachTool(name: CoachToolName | string, input: Record<string, unknown>): unknown {
  const st = useStore.getState();
  const asOf = today();
  const data = { profile: st.profile, checkins: st.checkins, habits: st.habits, habitLogs: st.habitLogs, sessions: st.sessions, pain: st.pain, notes: st.notes, alarms: st.alarms, todos: st.todos };

  switch (name) {
    case "getAthleteSnapshot":
      return athleteSnapshot(data, asOf, Number(input.days ?? 14));

    case "logTrainingSession": {
      const row = st.logSession({
        session_type: String(input.session_type),
        duration_minutes: Number(input.duration_minutes),
        rpe: Number(input.rpe),
        notes: (input.notes as string) ?? null,
        date: (input.date as string) || undefined,
      });
      const s = useStore.getState();
      const r = readiness({ checkins: s.checkins, sessions: s.sessions, pain: s.pain }, asOf);
      return { saved: true, id: row.id, date: row.date, session_type: row.session_type, duration_minutes: row.duration_minutes, rpe: row.rpe, load_au: row.load_au, acwr_after: r.acwr.ratio === null ? null : Number(r.acwr.ratio.toFixed(2)), zone_after: r.zone };
    }

    case "logPainEntry": {
      const body_part = normalizeBodyPart(String(input.body_part), input.side as string);
      const row = st.logPain({
        body_part,
        side: (input.side as "left" | "right" | "center") ?? undefined,
        pain_type: input.pain_type as "tightness",
        severity: Number(input.severity),
        trigger_context: (input.trigger_context as string) ?? null,
      });
      const ep = openEpisodes(useStore.getState().pain, asOf).find((e) => e.body_part === body_part);
      return { saved: true, id: row.id, body_part, label: bodyPartLabel(body_part), pain_type: row.pain_type, severity: row.severity, trigger_context: row.trigger_context, episode_days: ep?.days ?? 1, physio_flag: ep ? needsPhysio(ep) : null };
    }

    case "toggleHabit": {
      const habit = findHabit(String(input.habit_title));
      if (!habit) return { saved: false, error: `No habit matches "${input.habit_title}"`, habits: st.habits.filter((h) => !h.archived).map((h) => h.title) };
      const date = (input.date as string) || asOf;
      const completed = st.toggleHabit(habit.id, date, input.completed === undefined ? true : Boolean(input.completed));
      const s = useStore.getState();
      const stats = habitStats(habit, s.habitLogs, monthDates(asOf), asOf);
      return { saved: true, habit_title: habit.title, date, completed, current_streak: stats.currentStreak, month_pct: Math.round(stats.pct * 100) };
    }

    case "addTodo": {
      const time = typeof input.time === "string" && /^\d{1,2}:\d{2}$/.test(input.time) ? input.time.padStart(5, "0") : null;
      const row = st.addTodo({
        title: String(input.title).trim(),
        date: (input.date as string) || asOf,
        due_time: time,
        remind: time ? input.remind !== false : false,
      });
      return { saved: true, id: row.id, title: row.title, date: row.date, time: row.due_time, remind: row.remind };
    }

    case "setAlarm": {
      const time = String(input.time ?? "");
      if (!/^\d{1,2}:\d{2}$/.test(time)) return { saved: false, error: "Time must be HH:MM" };
      const days = Array.isArray(input.days) ? (input.days as number[]).filter((d) => d >= 0 && d <= 6) : [];
      const row = st.addAlarm({ label: String(input.label).trim() || "Alarm", time: time.padStart(5, "0"), days });
      return { saved: true, id: row.id, label: row.label, time: row.time, days: row.days };
    }

    case "generatePhysioBrief":
      return physioBrief(data, asOf);

    default:
      return { error: `Unknown tool ${name}` };
  }
}
