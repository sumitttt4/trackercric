"use client";
import { today } from "../dates";
import { athleteSnapshot, physioBrief } from "../insights";
import { bodyPartLabel, habitStats, needsPhysio, openEpisodes, readiness } from "../science";
import { useStore } from "../store";
import type { CoachToolName } from "./tools";
import { monthDates } from "../dates";
import { goalProgress, goalSummary } from "../goals";
import { GUIDE_TOPICS, guideSection, matchGuide, type GuideTopic } from "./knowledge";
import { CATEGORY, EVERY_DAY, blocksOn, repeatText, type Adjustment } from "../schedule";
import type { BlockCategory } from "../types";

const CATEGORY_KEYS = Object.keys(CATEGORY) as BlockCategory[];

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
  const data = {
    profile: st.profile, checkins: st.checkins, habits: st.habits, habitLogs: st.habitLogs, sessions: st.sessions, pain: st.pain, notes: st.notes,
    todos: st.todos, blocks: st.blocks, blockLogs: st.blockLogs, goals: st.goals, milestones: st.milestones,
  };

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

    case "createDayBlockAndAlarm": {
      const time = String(input.start_time ?? "");
      if (!/^\d{1,2}:\d{2}$/.test(time)) return { saved: false, error: "start_time must be HH:MM" };
      const days = Array.isArray(input.repeat_days) ? [...new Set((input.repeat_days as number[]).filter((d) => d >= 1 && d <= 7))].sort() : [];
      const habit = input.linked_habit_title ? findHabit(String(input.linked_habit_title)) : null;
      const alarm = input.alarm_enabled !== false;
      const row = st.addBlock({
        title: String(input.title).trim() || "Block",
        category: (CATEGORY_KEYS.includes(input.category as BlockCategory) ? input.category : "other") as BlockCategory,
        start_time: time.padStart(5, "0"),
        duration_minutes: Number(input.duration_minutes) || 30,
        repeat_days: days.length ? days : EVERY_DAY,
        alarm_enabled: alarm, push_enabled: alarm,
        linked_habit_id: habit?.id ?? null,
        only_if_incomplete: Boolean(input.only_if_incomplete && habit),
      });
      return { saved: true, id: row.id, title: row.title, category: row.category, start_time: row.start_time, duration_minutes: row.duration_minutes, repeat: repeatText(row.repeat_days, useStore.getState().blocks), alarm: row.alarm_enabled, linked_habit: habit?.title ?? null };
    }

    case "setOrUpdateGoal": {
      const title = String(input.title ?? "").trim();
      const q = norm(title);
      const existing = st.goals.find((g) => norm(g.title) === q) ?? st.goals.find((g) => g.status === "active" && (norm(g.title).includes(q) || q.includes(norm(g.title))));
      const habit = input.linked_habit_title ? findHabit(String(input.linked_habit_title)) : null;
      const num = (v: unknown) => (typeof v === "number" && !Number.isNaN(v) ? v : undefined);
      const patch = {
        ...(num(input.target_value) !== undefined ? { target_value: num(input.target_value)! } : {}),
        ...(num(input.current_value) !== undefined ? { current_value: num(input.current_value)! } : {}),
        ...(input.metric_label ? { metric_label: String(input.metric_label) } : {}),
        ...(typeof input.target_date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(input.target_date) ? { target_date: input.target_date } : {}),
        ...(typeof input.is_north_star === "boolean" ? { is_north_star: input.is_north_star } : {}),
        ...(habit ? { linked_habit_id: habit.id } : {}),
      };
      let goal;
      let created = false;
      if (existing) {
        st.updateGoal(existing.id, patch);
        goal = useStore.getState().goals.find((g) => g.id === existing.id)!;
      } else {
        const type = (["performance", "process", "recovery", "event"] as const).find((t) => t === input.goal_type) ?? (patch.target_date && patch.target_value === undefined ? "event" : "performance");
        goal = st.addGoal({ title: title || "New goal", goal_type: type, ...patch });
        created = true;
      }
      const s = useStore.getState();
      const p = goalProgress(goal, s, s.milestones, asOf);
      return { saved: true, created, id: goal.id, title: goal.title, goal_type: goal.goal_type, current: p.current, target: p.target, unit: p.unit, progress_pct: Math.round(p.pct * 100), days_left: p.daysLeft, north_star: goal.is_north_star };
    }

    case "rescheduleTodayForReadiness": {
      const ids = new Set(st.blocks.map((b) => b.id));
      const raw = Array.isArray(input.adjustments) ? (input.adjustments as Adjustment[]) : [];
      const adjustments = raw.filter((a) => ids.has(a.block_id)).map((a) => ({
        block_id: a.block_id,
        ...(a.title ? { title: String(a.title) } : {}),
        ...(a.category && CATEGORY_KEYS.includes(a.category) ? { category: a.category } : {}),
        ...(a.start && /^\d{1,2}:\d{2}$/.test(a.start) ? { start: a.start.padStart(5, "0") } : {}),
        ...(a.skip ? { skip: true } : {}),
      }));
      if (!adjustments.length) return { saved: false, error: "No adjustment named a block on today's timeline", today_blocks: blocksOn(st.blocks, st.blockLogs, asOf).map((p) => ({ block_id: p.block.id, title: p.title, start: p.start })) };
      st.adaptDay(adjustments, asOf);
      const s = useStore.getState();
      const placed = blocksOn(s.blocks, s.blockLogs, asOf);
      return {
        saved: true, reason: String(input.reason ?? ""),
        changes: adjustments.map((a) => {
          const p = placed.find((x) => x.block.id === a.block_id)!;
          return { block_id: a.block_id, from: st.blocks.find((b) => b.id === a.block_id)!.title, title: p.title, category: p.category, start: p.start, skipped: p.status === "skipped" };
        }),
      };
    }

    case "getGoalProgressSummary":
      return goalSummary(st.goals, st.milestones, data, asOf);

    case "getAthleteGuide": {
      const raw = String(input.topic ?? "");
      const topic = (GUIDE_TOPICS as string[]).includes(raw) ? (raw as GuideTopic) : matchGuide(raw, 1)[0];
      if (!topic) return { error: `Unknown topic ${raw}`, topics: GUIDE_TOPICS };
      return guideSection(topic, st.profile.body_weight_kg ?? null);
    }

    case "generatePhysioBrief":
      return physioBrief(data, asOf);

    default:
      return { error: `Unknown tool ${name}` };
  }
}
