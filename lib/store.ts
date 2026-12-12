"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { addDays, today, uid } from "./dates";
import { hooperTotal, sessionLoad } from "./science";
import { buildSeed, seedSchedule, type Dataset } from "./seed";
import type { Adjustment } from "./schedule";
import { ensureUser, remoteDelete, remoteLoad, remoteSeed, remoteUpsert, supabaseEnabled } from "./supabase";
import type {
  DailyCheckin, DayBlock, DayBlockLog, Goal, GoalMilestone, Habit, HabitLog, ISODate, LifeNote, PainLog, Profile, Todo, TrainingSession,
} from "./types";

export type CheckinInput = Pick<DailyCheckin, "sleep_quality" | "stress" | "fatigue" | "soreness"> &
  Partial<Pick<DailyCheckin, "sleep_hours" | "mood_note" | "date">>;
export type SessionInput = Pick<TrainingSession, "session_type" | "duration_minutes" | "rpe"> &
  Partial<Pick<TrainingSession, "notes" | "date">>;
export type PainInput = Pick<PainLog, "body_part" | "pain_type" | "severity"> &
  Partial<Pick<PainLog, "side" | "trigger_context" | "status" | "date">>;

interface State extends Dataset {
  mode: "local" | "supabase";
  ready: boolean;
  init: () => Promise<void>;
  resetDemo: () => void;
  updateProfile: (p: Partial<Profile>) => void;
  saveCheckin: (c: CheckinInput) => DailyCheckin;
  logSession: (s: SessionInput) => TrainingSession;
  deleteSession: (id: string) => void;
  logPain: (p: PainInput) => PainLog;
  setPainStatus: (bodyPart: string, status: PainLog["status"]) => PainLog | null;
  toggleHabit: (habitId: string, date: ISODate, completed?: boolean) => boolean;
  addHabit: (h: Pick<Habit, "title" | "cadence" | "category"> & { target_per_month?: number }) => Habit;
  /** Drop the sample data and start with just these habits. Keeps the profile. */
  startFresh: (habits: Array<Pick<Habit, "title" | "category">>) => Promise<void>;
  updateHabit: (id: string, patch: Partial<Pick<Habit, "title" | "category" | "target_per_month">>) => void;
  archiveHabit: (id: string) => void;
  addNote: (content: string, tags?: string[], date?: ISODate) => LifeNote;
  addTodo: (t: Pick<Todo, "title"> & Partial<Pick<Todo, "date" | "due_time" | "remind">>) => Todo;
  updateTodo: (id: string, patch: Partial<Todo>) => void;
  toggleTodo: (id: string) => void;
  deleteTodo: (id: string) => void;
  addBlock: (b: BlockInput) => DayBlock;
  updateBlock: (id: string, patch: Partial<DayBlock>) => void;
  deleteBlock: (id: string) => void;
  /** Today-only state for a block: done, snoozed, shifted or renamed. */
  setBlockLog: (blockId: string, date: ISODate, patch: Partial<DayBlockLog>) => DayBlockLog;
  completeBlock: (blockId: string, date: ISODate, done?: boolean) => void;
  adaptDay: (adjustments: Adjustment[], date?: ISODate) => number;
  addGoal: (g: GoalInput) => Goal;
  updateGoal: (id: string, patch: Partial<Goal>) => void;
  deleteGoal: (id: string) => void;
  addMilestone: (goalId: string, title: string, due?: ISODate | null) => GoalMilestone;
  toggleMilestone: (id: string) => void;
  deleteMilestone: (id: string) => void;
}

export type BlockInput = Pick<DayBlock, "title" | "start_time"> & Partial<Omit<DayBlock, "id" | "user_id" | "created_at">>;
export type GoalInput = Pick<Goal, "title" | "goal_type"> & Partial<Omit<Goal, "id" | "user_id" | "created_at">>;

const LOCAL_USER = "00000000-0000-4000-8000-000000000001";
const stamp = () => new Date().toISOString();

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      ...buildSeed(LOCAL_USER, today()),
      mode: "local",
      ready: false,

      async init() {
        if (!supabaseEnabled) { set({ ready: true }); return; }
        try {
          const userId = await ensureUser();
          if (!userId) { set({ ready: true }); return; }
          let data = await remoteLoad(userId);
          if (!data) {
            data = buildSeed(userId, today());
            await remoteSeed(data);
          }
          set({ ...data, mode: "supabase", ready: true });
        } catch (e) {
          console.warn("[cadence] Supabase unavailable, staying on local data", e);
          set({ ready: true });
        }
      },

      resetDemo() {
        const d = buildSeed(get().profile.id, today());
        // The demo replaces the data, not the athlete's age or their parent's agreement.
        const p = get().profile;
        d.profile = { ...d.profile, full_name: p.full_name, birth_year: p.birth_year, guardian_name: p.guardian_name, guardian_contact: p.guardian_contact,
          guardian_consent_at: p.guardian_consent_at, coach_ai_allowed: p.coach_ai_allowed };
        set(d);
        if (get().mode === "supabase") void remoteSeed(d);
      },

      updateProfile(p) {
        const profile = { ...get().profile, ...p };
        set({ profile });
        void remoteUpsert("profiles", profile);
      },

      saveCheckin(c) {
        const date = c.date ?? today();
        const existing = get().checkins.find((x) => x.date === date);
        const row: DailyCheckin = {
          id: existing?.id ?? uid(), user_id: get().profile.id, date,
          sleep_hours: c.sleep_hours ?? null, mood_note: c.mood_note ?? null,
          sleep_quality: c.sleep_quality, stress: c.stress, fatigue: c.fatigue, soreness: c.soreness,
          hooper_total: hooperTotal(c), created_at: existing?.created_at ?? stamp(),
        };
        set({ checkins: [...get().checkins.filter((x) => x.date !== date), row] });
        void remoteUpsert("daily_checkins", row);
        return row;
      },

      logSession(s) {
        const row: TrainingSession = {
          id: uid(), user_id: get().profile.id, date: s.date ?? today(),
          session_type: s.session_type, duration_minutes: Math.round(s.duration_minutes),
          rpe: Math.round(s.rpe), load_au: sessionLoad(s.duration_minutes, s.rpe),
          notes: s.notes ?? null, created_at: stamp(),
        };
        set({ sessions: [...get().sessions, row] });
        void remoteUpsert("training_sessions", row);
        return row;
      },

      deleteSession(id) {
        set({ sessions: get().sessions.filter((s) => s.id !== id) });
        void remoteDelete("training_sessions", { id });
      },

      logPain(p) {
        const side = p.side ?? (p.body_part.startsWith("left_") ? "left" : p.body_part.startsWith("right_") ? "right" : "center");
        const row: PainLog = {
          id: uid(), user_id: get().profile.id, date: p.date ?? today(), body_part: p.body_part, side,
          pain_type: p.pain_type, severity: Math.round(p.severity), trigger_context: p.trigger_context ?? null,
          status: p.status ?? "active", created_at: stamp(),
        };
        set({ pain: [...get().pain, row] });
        void remoteUpsert("pain_logs", row);
        return row;
      },

      setPainStatus(bodyPart, status) {
        const last = get().pain.filter((p) => p.body_part === bodyPart).sort((a, b) => a.created_at.localeCompare(b.created_at)).at(-1);
        if (!last) return null;
        return get().logPain({ ...last, status, severity: status === "resolved" ? Math.min(last.severity, 1) : last.severity, date: today() });
      },

      toggleHabit(habitId, date, completed) {
        const logs = get().habitLogs;
        const existing = logs.find((l) => l.habit_id === habitId && l.date === date);
        const next = completed ?? !(existing?.completed ?? false);
        if (next && !existing) {
          const row: HabitLog = { id: uid(), habit_id: habitId, user_id: get().profile.id, date, completed: true };
          set({ habitLogs: [...logs, row] });
          void remoteUpsert("habit_logs", row);
        } else if (!next && existing) {
          set({ habitLogs: logs.filter((l) => l.id !== existing.id) });
          void remoteDelete("habit_logs", { id: existing.id });
        }
        return next;
      },

      addHabit(h) {
        const row: Habit = {
          id: uid(), user_id: get().profile.id, title: h.title, cadence: h.cadence, category: h.category,
          target_per_month: h.target_per_month ?? (h.cadence === "daily" ? 30 : h.cadence === "weekly" ? 4 : 1), archived: false, created_at: stamp(),
        };
        set({ habits: [...get().habits, row] });
        void remoteUpsert("habits", row);
        return row;
      },

      async startFresh(list) {
        const uidNow = get().profile.id;
        if (get().mode === "supabase") {
          // Logs go with their parents (on delete cascade); the rest are cleared by owner. Wait, so the new habits aren't deleted too.
          await Promise.all((["habits", "daily_checkins", "training_sessions", "pain_logs", "life_notes", "todos", "day_blocks", "goals"] as const)
            .map((t) => remoteDelete(t, { user_id: uidNow })));
        }
        set({ checkins: [], habits: [], habitLogs: [], sessions: [], pain: [], notes: [], blocks: [], blockLogs: [], goals: [], milestones: [], todos: [] });
        for (const h of list) get().addHabit({ title: h.title, category: h.category, cadence: "daily", target_per_month: 25 });
      },

      updateHabit(id, patch) {
        const habits = get().habits.map((h) => (h.id === id ? { ...h, ...patch } : h));
        set({ habits });
        void remoteUpsert("habits", habits.find((h) => h.id === id)!);
      },

      archiveHabit(id) {
        const habits = get().habits.map((h) => (h.id === id ? { ...h, archived: true } : h));
        set({ habits });
        void remoteUpsert("habits", habits.find((h) => h.id === id)!);
      },

      addNote(content, tags = [], date) {
        const row: LifeNote = { id: uid(), user_id: get().profile.id, date: date ?? today(), content, tags, created_at: stamp() };
        set({ notes: [...get().notes, row] });
        void remoteUpsert("life_notes", row);
        return row;
      },

      addTodo(t) {
        const row: Todo = {
          id: uid(), user_id: get().profile.id, title: t.title, date: t.date ?? today(), due_time: t.due_time ?? null,
          remind: t.remind ?? Boolean(t.due_time), done: false, notified: false, created_at: stamp(),
        };
        set({ todos: [...get().todos, row] });
        void remoteUpsert("todos", row);
        return row;
      },

      updateTodo(id, patch) {
        const todos = get().todos.map((t) => (t.id === id ? { ...t, ...patch } : t));
        set({ todos });
        const row = todos.find((t) => t.id === id);
        if (row) void remoteUpsert("todos", row);
      },

      toggleTodo(id) {
        const t = get().todos.find((x) => x.id === id);
        if (t) get().updateTodo(id, { done: !t.done });
      },

      deleteTodo(id) {
        set({ todos: get().todos.filter((t) => t.id !== id) });
        void remoteDelete("todos", { id });
      },

      addBlock(b) {
        const row: DayBlock = {
          id: uid(), user_id: get().profile.id, title: b.title, category: b.category ?? "other", start_time: b.start_time,
          duration_minutes: b.duration_minutes ?? 30, repeat_days: b.repeat_days ?? [1, 2, 3, 4, 5, 6, 7],
          alarm_enabled: b.alarm_enabled ?? true, push_enabled: b.push_enabled ?? b.alarm_enabled ?? true,
          only_if_incomplete: b.only_if_incomplete ?? false, linked_habit_id: b.linked_habit_id ?? null,
          linked_goal_id: b.linked_goal_id ?? null, created_at: stamp(),
        };
        set({ blocks: [...get().blocks, row] });
        void remoteUpsert("day_blocks", row);
        return row;
      },

      updateBlock(id, patch) {
        const blocks = get().blocks.map((b) => (b.id === id ? { ...b, ...patch } : b));
        set({ blocks });
        const row = blocks.find((b) => b.id === id);
        if (row) void remoteUpsert("day_blocks", row);
      },

      deleteBlock(id) {
        set({ blocks: get().blocks.filter((b) => b.id !== id), blockLogs: get().blockLogs.filter((l) => l.block_id !== id) });
        void remoteDelete("day_blocks", { id });
      },

      setBlockLog(blockId, date, patch) {
        const existing = get().blockLogs.find((l) => l.block_id === blockId && l.date === date);
        const row: DayBlockLog = {
          ...(existing ?? {
            id: uid(), block_id: blockId, user_id: get().profile.id, date, status: "pending",
            snoozed_until: null, notified_at: null, shifted_start: null, override_title: null, override_category: null,
          }),
          ...patch,
        };
        set({ blockLogs: existing ? get().blockLogs.map((l) => (l === existing ? row : l)) : [...get().blockLogs, row] });
        void remoteUpsert("day_block_logs", row);
        return row;
      },

      completeBlock(blockId, date, done = true) {
        get().setBlockLog(blockId, date, { status: done ? "completed" : "pending", snoozed_until: null });
        const habitId = get().blocks.find((b) => b.id === blockId)?.linked_habit_id;
        if (habitId) get().toggleHabit(habitId, date, done);
      },

      adaptDay(adjustments, date = today()) {
        for (const a of adjustments) {
          get().setBlockLog(a.block_id, date, {
            ...(a.title ? { override_title: a.title } : {}),
            ...(a.category ? { override_category: a.category } : {}),
            ...(a.start ? { shifted_start: a.start, notified_at: null } : {}),
            ...(a.skip ? { status: "skipped" as const } : {}),
          });
        }
        return adjustments.length;
      },

      addGoal(g) {
        const row: Goal = {
          id: uid(), user_id: get().profile.id, title: g.title, goal_type: g.goal_type, metric_label: g.metric_label ?? null,
          start_value: g.start_value ?? g.current_value ?? null, current_value: g.current_value ?? null, target_value: g.target_value ?? null,
          target_date: g.target_date ?? null, linked_habit_id: g.linked_habit_id ?? null, is_north_star: g.is_north_star ?? false,
          status: g.status ?? "active", created_at: stamp(),
        };
        let goals = [...get().goals, row];
        if (row.is_north_star) goals = goals.map((x) => (x.id === row.id ? x : { ...x, is_north_star: false }));
        set({ goals });
        void remoteUpsert("goals", row.is_north_star ? goals : row);
        return row;
      },

      updateGoal(id, patch) {
        const before = get().goals;
        let goals = before.map((g) => (g.id === id ? { ...g, ...patch } : g));
        if (patch.is_north_star) goals = goals.map((g) => (g.id === id ? g : { ...g, is_north_star: false }));
        set({ goals });
        void remoteUpsert("goals", goals.filter((g, i) => g !== before[i]));
      },

      deleteGoal(id) {
        set({ goals: get().goals.filter((g) => g.id !== id), milestones: get().milestones.filter((m) => m.goal_id !== id) });
        void remoteDelete("goals", { id });
      },

      addMilestone(goalId, title, due = null) {
        const row: GoalMilestone = { id: uid(), goal_id: goalId, title, due_date: due, completed: false };
        set({ milestones: [...get().milestones, row] });
        void remoteUpsert("goal_milestones", row);
        return row;
      },

      toggleMilestone(id) {
        const milestones = get().milestones.map((m) => (m.id === id ? { ...m, completed: !m.completed } : m));
        set({ milestones });
        const row = milestones.find((m) => m.id === id);
        if (row) void remoteUpsert("goal_milestones", row);
      },

      deleteMilestone(id) {
        set({ milestones: get().milestones.filter((m) => m.id !== id) });
        void remoteDelete("goal_milestones", { id });
      },
    }),
    {
      name: "cadence-v1",
      partialize: ({ profile, checkins, habits, habitLogs, sessions, pain, notes, todos, blocks, blockLogs, goals, milestones }) =>
        ({ profile, checkins, habits, habitLogs, sessions, pain, notes, todos, blocks, blockLogs, goals, milestones }),
      // A demo opened weeks later should still look alive: shift the seed forward if it went stale.
      merge: (persisted, current) => {
        const p = persisted as Partial<Dataset> | undefined;
        if (!p?.profile) return current;
        const lastActivity = [...(p.checkins ?? []), ...(p.sessions ?? [])].map((x) => x.date).sort().at(-1);
        if (lastActivity && lastActivity < addDays(today(), -21)) return current;
        // Saved before the day timeline existed: build a schedule around the saved habits.
        if (!p.blocks) Object.assign(p, seedSchedule(p.profile.id, p.habits ?? [], today()));
        return { ...current, ...p, profile: { ...current.profile, ...p.profile } };
      },
    },
  ),
);

export function useDataset(): Dataset {
  const s = useStore();
  return {
    profile: s.profile, checkins: s.checkins, habits: s.habits, habitLogs: s.habitLogs, sessions: s.sessions, pain: s.pain, notes: s.notes,
    todos: s.todos, blocks: s.blocks, blockLogs: s.blockLogs, goals: s.goals, milestones: s.milestones,
  };
}
