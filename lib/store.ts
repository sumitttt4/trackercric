"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { addDays, today, uid } from "./dates";
import { hooperTotal, sessionLoad } from "./science";
import { buildSeed, type Dataset } from "./seed";
import { ensureUser, remoteDelete, remoteLoad, remoteSeed, remoteUpsert, supabaseEnabled } from "./supabase";
import type {
  Alarm, DailyCheckin, Habit, HabitLog, ISODate, LifeNote, PainLog, Profile, Todo, TrainingSession,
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
  addHabit: (h: Pick<Habit, "title" | "cadence" | "category">) => Habit;
  archiveHabit: (id: string) => void;
  addNote: (content: string, tags?: string[], date?: ISODate) => LifeNote;
  addTodo: (t: Pick<Todo, "title"> & Partial<Pick<Todo, "date" | "due_time" | "remind">>) => Todo;
  updateTodo: (id: string, patch: Partial<Todo>) => void;
  toggleTodo: (id: string) => void;
  deleteTodo: (id: string) => void;
  addAlarm: (a: Pick<Alarm, "label" | "time"> & Partial<Pick<Alarm, "days" | "kind">>) => Alarm;
  updateAlarm: (id: string, patch: Partial<Alarm>) => void;
  deleteAlarm: (id: string) => void;
}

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
          target_per_month: h.cadence === "daily" ? 30 : h.cadence === "weekly" ? 4 : 1, archived: false, created_at: stamp(),
        };
        set({ habits: [...get().habits, row] });
        void remoteUpsert("habits", row);
        return row;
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

      addAlarm(a) {
        const row: Alarm = {
          id: uid(), user_id: get().profile.id, label: a.label, time: a.time, days: a.days ?? [], kind: a.kind ?? "custom",
          enabled: true, last_fired: null, snooze_until: null, created_at: stamp(),
        };
        set({ alarms: [...get().alarms, row] });
        void remoteUpsert("alarms", row);
        return row;
      },

      updateAlarm(id, patch) {
        const alarms = get().alarms.map((a) => (a.id === id ? { ...a, ...patch } : a));
        set({ alarms });
        const row = alarms.find((a) => a.id === id);
        if (row) void remoteUpsert("alarms", row);
      },

      deleteAlarm(id) {
        set({ alarms: get().alarms.filter((a) => a.id !== id) });
        void remoteDelete("alarms", { id });
      },
    }),
    {
      name: "cadence-v1",
      partialize: ({ profile, checkins, habits, habitLogs, sessions, pain, notes, alarms, todos }) =>
        ({ profile, checkins, habits, habitLogs, sessions, pain, notes, alarms, todos }),
      // A demo opened weeks later should still look alive: shift the seed forward if it went stale.
      merge: (persisted, current) => {
        const p = persisted as Partial<Dataset> | undefined;
        if (!p?.profile) return current;
        const lastActivity = [...(p.checkins ?? []), ...(p.sessions ?? [])].map((x) => x.date).sort().at(-1);
        if (lastActivity && lastActivity < addDays(today(), -21)) return current;
        return { ...current, ...p };
      },
    },
  ),
);

export function useDataset(): Dataset {
  const s = useStore();
  return { profile: s.profile, checkins: s.checkins, habits: s.habits, habitLogs: s.habitLogs, sessions: s.sessions, pain: s.pain, notes: s.notes, alarms: s.alarms, todos: s.todos };
}
