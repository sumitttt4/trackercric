/** Deterministic demo athlete: 45 days of history ending today. */
import { addDays, uid } from "./dates";
import { hooperTotal, sessionLoad } from "./science";
import type {
  DailyCheckin, DayBlock, DayBlockLog, Goal, GoalMilestone, Habit, HabitLog, ISODate, LifeNote, PainLog, Profile, Todo, TrainingSession,
} from "./types";

export interface Dataset {
  profile: Profile;
  checkins: DailyCheckin[];
  habits: Habit[];
  habitLogs: HabitLog[];
  sessions: TrainingSession[];
  pain: PainLog[];
  notes: LifeNote[];
  blocks: DayBlock[];
  blockLogs: DayBlockLog[];
  goals: Goal[];
  milestones: GoalMilestone[];
  todos: Todo[];
}

function prng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

const HABITS: Array<[string, Habit["cadence"], Habit["category"], number]> = [
  // title, cadence, category, adherence probability
  ["Drink 3 litres of water", "daily", "hydration", 0.9],
  ["Hamstring prehab (Nordics)", "daily", "mobility", 0.72],
  ["15 minutes of mobility", "daily", "mobility", 0.8],
  ["Protein with every meal", "daily", "nutrition", 0.85],
  ["Lights out by 10:30 pm", "daily", "recovery", 0.6],
  ["5 minutes of visualisation", "daily", "mindset", 0.66],
  ["Three-line journal", "daily", "mindset", 0.55],
  ["No phone in the first hour", "daily", "mindset", 0.45],
  ["Foam roll after training", "daily", "recovery", 0.7],
  ["Fruit and veg at lunch", "daily", "nutrition", 0.78],
  ["Review bowling footage", "weekly", "training", 0.8],
  ["Recovery swim", "weekly", "recovery", 0.7],
  ["Sunday meal prep", "weekly", "nutrition", 0.9],
  ["Body composition check", "monthly", "training", 1],
  ["Physio screening", "monthly", "recovery", 1],
];

// Weekly microcycle for a club fast bowler. index = day of week (0 Sun)
const MICRO: Record<number, Array<[string, number, number]>> = {
  0: [],
  1: [["Strength", 60, 7]],
  2: [["Nets: bowling", 90, 7]],
  3: [["Recovery", 40, 3]],
  4: [["Turf sprints", 45, 8], ["Fielding drills", 40, 5]],
  5: [["Nets: bowling", 75, 6]],
  6: [["Match", 150, 7]],
};

export function buildSeed(userId: string, end: ISODate, days = 45): Dataset {
  const rnd = prng(20261206);
  const now = new Date().toISOString();
  const start = addDays(end, -(days - 1));

  const profile: Profile = {
    id: userId,
    full_name: "Amit Sharma",
    primary_sport: "Cricket, fast bowler",
    affirmation_text: "I am the bowler who finishes the spell as fast as I started it.",
    affirmation_image_url: null,
    simple_mode: true,
    // Asked on the welcome screen, never pre-filled: an under-18 needs a real parent's agreement.
    birth_year: null,
    guardian_name: null,
    guardian_contact: null,
    guardian_consent_at: null,
    coach_ai_allowed: null,
    reminder_morning: "07:00",
    reminder_evening: "20:00",
    wake_time: "06:00",
    sleep_target_hours: 8,
    timezone: null, body_weight_kg: 72,
    created_at: now,
  };

  const habits: Habit[] = HABITS.map(([title, cadence, category], i) => ({
    id: uid(), user_id: userId, title, cadence, category,
    target_per_month: cadence === "daily" ? 30 : cadence === "weekly" ? 4 : 1,
    archived: false, created_at: addDays(start, -1) + `T08:0${i % 10}:00.000Z`,
  }));

  const checkins: DailyCheckin[] = [];
  const sessions: TrainingSession[] = [];
  const habitLogs: HabitLog[] = [];

  for (let i = 0; i < days; i++) {
    const date = addDays(start, i);
    const daysAgo = days - 1 - i;
    const dow = new Date(date + "T12:00:00").getDay();

    // Morning check-in (none yet today, so the first screen invites one)
    if (daysAgo > 0) {
      const late = daysAgo <= 3 ? 1 : 0; // slight soreness bump during the hamstring flare
      const sq = clamp(Math.round(2 + rnd() * 1.6 + (daysAgo === 2 ? 1 : 0)), 1, 7);
      const st = clamp(Math.round(2 + rnd() * 1.8 + (daysAgo >= 18 && daysAgo <= 23 ? 1.5 : 0)), 1, 7);
      const fa = clamp(Math.round(2.2 + rnd() * 1.6 + (dow === 0 ? 1 : 0)), 1, 7);
      const so = clamp(Math.round(2 + rnd() * 1.5 + late + (dow === 0 ? 1 : 0)), 1, 7);
      const c = { sleep_quality: sq, stress: st, fatigue: fa, soreness: so };
      checkins.push({
        id: uid(), user_id: userId, date, sleep_hours: Math.round((8.4 - sq * 0.35 + rnd() * 0.6) * 2) / 2,
        ...c, hooper_total: hooperTotal(c), mood_note: null, created_at: date + "T07:10:00.000Z",
      });
    }

    // Training: build gradually so the most recent week runs ~15% above chronic
    if (daysAgo > 0) {
      const ramp = daysAgo <= 7 ? 1.12 : daysAgo <= 21 ? 1 : 0.94;
      for (const [type, dur, rpe] of MICRO[dow]) {
        if (rnd() < 0.06) continue; // occasional missed session
        const d = Math.round((dur * ramp + (rnd() - 0.5) * 12) / 5) * 5;
        const r = clamp(Math.round(rpe + (rnd() - 0.45) * 1.6), 1, 10);
        sessions.push({
          id: uid(), user_id: userId, date, session_type: type, duration_minutes: d, rpe: r,
          load_au: sessionLoad(d, r),
          notes: type === "Match" ? (rnd() > 0.5 ? "4 overs, 1/28" : "4 overs, 2/31") : type === "Nets: bowling" && daysAgo === 3 ? "Left hamstring tightened in the last 2 overs" : null,
          created_at: date + "T18:30:00.000Z",
        });
      }
    }

    // Habit logs
    for (const [h, idx] of habits.map((h, j) => [h, j] as const)) {
      const p = HABITS[idx][3];
      if (h.cadence === "daily") {
        if (daysAgo === 0 && idx > 2) continue; // today: only the first few done so far
        if (rnd() < p) habitLogs.push({ id: uid(), habit_id: h.id, user_id: userId, date, completed: true });
      } else if (h.cadence === "weekly" && dow === (idx % 2 === 0 ? 0 : 3) && daysAgo > 0) {
        if (rnd() < p) habitLogs.push({ id: uid(), habit_id: h.id, user_id: userId, date, completed: true });
      } else if (h.cadence === "monthly" && new Date(date + "T12:00:00").getDate() === (idx === 13 ? 2 : 4) && daysAgo > 0) {
        habitLogs.push({ id: uid(), habit_id: h.id, user_id: userId, date, completed: true });
      }
    }
  }

  const pain: PainLog[] = [
    { body_part: "right_shoulder", side: "right", pain_type: "stiffness", severity: 3, trigger_context: "Long spell in cold conditions", status: "active", d: -19 },
    { body_part: "right_shoulder", side: "right", pain_type: "stiffness", severity: 2, trigger_context: null, status: "recovering", d: -16 },
    { body_part: "right_shoulder", side: "right", pain_type: "stiffness", severity: 1, trigger_context: null, status: "resolved", d: -13 },
    { body_part: "left_hamstring", side: "left", pain_type: "tightness", severity: 4, trigger_context: "Last two overs of a nets spell", status: "active", d: -3 },
    { body_part: "left_hamstring", side: "left", pain_type: "tightness", severity: 4, trigger_context: "Felt it on the follow-through during sprints", status: "active", d: -1 },
  ].map(({ d, ...p }) => ({
    ...(p as Omit<PainLog, "id" | "user_id" | "date" | "created_at">),
    id: uid(), user_id: userId, date: addDays(end, d), created_at: addDays(end, d) + "T19:00:00.000Z",
  }));

  const notes: LifeNote[] = [
    [-22, "Semester exams start this week. Revising late most nights.", ["exams", "stress"]],
    [-9, "Started breaking in new bowling spikes.", ["equipment"]],
    [-5, "Four-hour drive to Pune for the T20 fixture.", ["travel"]],
    [-2, "Slept badly in the team hotel. Room was too warm.", ["sleep", "travel"]],
  ].map(([d, content, tags]) => ({
    id: uid(), user_id: userId, date: addDays(end, d as number), content: content as string,
    tags: tags as string[], created_at: addDays(end, d as number) + "T21:00:00.000Z",
  }));

  const todos: Todo[] = ([
    ["Book a physio check for the hamstring", "10:00", true, false],
    ["Pack kit bag for Tuesday nets", null, false, false],
    ["Ice the hamstring for 15 minutes", "20:00", true, false],
    ["Reply to coach about match availability", null, false, true],
  ] as const).map(([title, due_time, remind, done]) => ({
    id: uid(), user_id: userId, title, date: end, due_time, remind, done, notified: false, created_at: now,
  }));

  return { profile, checkins, habits, habitLogs, sessions, pain, notes, todos, ...seedSchedule(userId, habits, end) };
}

/** A full athlete day plus three goals. Also used to upgrade older saved data that has no schedule. */
export function seedSchedule(userId: string, habits: Habit[], end: ISODate) {
  const now = new Date().toISOString();
  const habit = (needle: string) => habits.find((h) => h.title.toLowerCase().includes(needle))?.id ?? null;
  const water = habit("water");
  const mobility = habit("mobility");

  const goals: Goal[] = [
    { title: "Bowl at 135 km/h in matches", goal_type: "performance" as const, metric_label: "km/h", start_value: 128, current_value: 131, target_value: 135, target_date: addDays(end, 84), linked_habit_id: null, is_north_star: false },
    { title: "Hit 90% hydration for 30 days", goal_type: "process" as const, metric_label: "%", start_value: null, current_value: null, target_value: 90, target_date: addDays(end, 30), linked_habit_id: water, is_north_star: false },
    { title: "District T20 final", goal_type: "event" as const, metric_label: null, start_value: null, current_value: null, target_value: null, target_date: addDays(end, 42), linked_habit_id: null, is_north_star: true },
  ].map((g) => ({ ...g, id: uid(), user_id: userId, status: "active" as const, created_at: now }));

  const [speed, , final] = goals;
  const milestones: GoalMilestone[] = [
    [final.id, "Hamstring back to 0/10", 7, false],
    [final.id, "Two full-intensity spells in nets", 14, false],
    [final.id, "Practice match: 4 overs at match pace", 28, false],
    [final.id, "Taper week: load down 30%", 35, false],
    [speed.id, "Video run-up and front-foot landing", -6, true],
    [speed.id, "Speed-gun session at nets", 21, false],
  ].map(([goal_id, title, d, done]) => ({ id: uid(), goal_id: goal_id as string, title: title as string, due_date: addDays(end, d as number), completed: done as boolean }));

  const blocks: DayBlock[] = ([
    ["Wake up and check in", "wake", "06:00", 15, [1, 2, 3, 4, 5, 6, 7], true, false, null, null],
    ["Mobility and hamstring prehab", "recovery", "06:30", 20, [1, 2, 3, 4, 5, 6, 7], true, true, mobility, null],
    ["Breakfast: protein and carbs", "fuel", "08:00", 30, [1, 2, 3, 4, 5, 6, 7], true, false, null, null],
    ["Hydration check", "hydration", "11:00", 5, [1, 2, 3, 4, 5, 6, 7], true, true, water, goals[1].id],
    ["Pre-session fuel", "fuel", "16:00", 20, [1, 2, 4, 5, 6], true, false, null, null],
    ["Nets and conditioning", "training", "17:00", 105, [1, 2, 4, 5, 6], true, false, null, speed.id],
    ["Hydration check", "hydration", "16:00", 5, [3, 7], true, true, water, goals[1].id],
    ["Recovery walk and foam roll", "recovery", "17:30", 40, [3, 7], false, false, null, null],
    ["Visualisation", "mindset", "20:30", 10, [1, 2, 3, 4, 5, 6, 7], false, false, null, null],
    ["Wind-down: screens off", "sleep", "21:30", 30, [1, 2, 3, 4, 5, 6, 7], true, false, null, null],
  ] as const).map(([title, category, start_time, duration_minutes, repeat_days, alarm_enabled, only_if_incomplete, linked_habit_id, linked_goal_id]) => ({
    id: uid(), user_id: userId, title, category, start_time, duration_minutes, repeat_days: [...repeat_days],
    alarm_enabled, push_enabled: alarm_enabled, only_if_incomplete, linked_habit_id, linked_goal_id, created_at: now,
  }));

  return { blocks, blockLogs: [] as DayBlockLog[], goals, milestones };
}
