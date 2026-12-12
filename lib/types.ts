export type ISODate = string; // YYYY-MM-DD, local

export interface Profile {
  id: string;
  full_name: string;
  primary_sport: string;
  affirmation_text: string;
  affirmation_image_url: string | null;
  wake_time: string | null; // HH:MM
  sleep_target_hours: number | null;
  timezone: string | null; // IANA, so the server can time push alerts
  body_weight_kg: number | null; // for gram-per-kg fuelling targets
  /** Simple mode: check-in, habits and training only, two reminders a day. On by default. */
  simple_mode?: boolean;
  birth_year?: number | null;
  /** Under-18s: who agreed, how to reach them and when. */
  guardian_name?: string | null;
  guardian_contact?: string | null;
  guardian_consent_at?: string | null;
  /** For under-18s the AI coach is off until a parent turns it on. */
  coach_ai_allowed?: boolean | null;
  reminder_morning?: string | null; // HH:MM, null = off
  reminder_evening?: string | null;
  created_at: string;
}

export interface DailyCheckin {
  id: string;
  user_id: string;
  date: ISODate;
  sleep_hours: number | null;
  sleep_quality: number; // 1 very good … 7 very poor
  stress: number;
  fatigue: number;
  soreness: number;
  hooper_total: number; // generated: sum of the four
  mood_note: string | null;
  created_at: string;
}

export type Cadence = "daily" | "weekly" | "monthly";
export type HabitCategory = "hydration" | "nutrition" | "mobility" | "recovery" | "mindset" | "training" | "school" | "sleep";

export interface Habit {
  id: string;
  user_id: string;
  title: string;
  cadence: Cadence;
  category: HabitCategory | null;
  target_per_month: number;
  archived: boolean;
  created_at: string;
}

export interface HabitLog {
  id: string;
  habit_id: string;
  user_id: string;
  date: ISODate;
  completed: boolean;
}

export interface TrainingSession {
  id: string;
  user_id: string;
  date: ISODate;
  session_type: string;
  duration_minutes: number;
  rpe: number; // 1–10
  load_au: number; // generated: duration × rpe
  notes: string | null;
  created_at: string;
}

export type PainType = "sharp" | "dull" | "tightness" | "stiffness" | "ache";
export type PainStatus = "active" | "recovering" | "resolved";
export type Side = "left" | "right" | "center";

export interface PainLog {
  id: string;
  user_id: string;
  date: ISODate;
  body_part: string; // e.g. left_hamstring
  side: Side | null;
  pain_type: PainType;
  severity: number; // 1–10
  trigger_context: string | null;
  status: PainStatus;
  created_at: string;
}

export interface LifeNote {
  id: string;
  user_id: string;
  date: ISODate;
  content: string;
  tags: string[];
  created_at: string;
}

export type Zone = "green" | "amber" | "red";

export type BlockCategory = "wake" | "fuel" | "training" | "hydration" | "recovery" | "mindset" | "sleep" | "other";

/** A repeating slot in the athlete's day. Alarms are blocks with alarm_enabled. */
export interface DayBlock {
  id: string;
  user_id: string;
  title: string;
  category: BlockCategory;
  start_time: string; // HH:MM, 24h local
  duration_minutes: number;
  repeat_days: number[]; // ISO weekdays: 1 = Monday … 7 = Sunday
  alarm_enabled: boolean;
  push_enabled: boolean;
  only_if_incomplete: boolean; // skip the alert when the linked habit is already done today
  linked_habit_id: string | null;
  linked_goal_id: string | null;
  created_at: string;
}

export type BlockStatus = "pending" | "completed" | "skipped" | "snoozed";

/** One block on one date: done, snoozed, or changed for today only. */
export interface DayBlockLog {
  id: string;
  block_id: string;
  user_id: string;
  date: ISODate;
  status: BlockStatus;
  snoozed_until: string | null;
  notified_at: string | null;
  shifted_start: string | null; // HH:MM, today only
  override_title: string | null;
  override_category: BlockCategory | null;
}

export type GoalType = "performance" | "process" | "recovery" | "event";

export interface Goal {
  id: string;
  user_id: string;
  title: string;
  goal_type: GoalType;
  metric_label: string | null;
  start_value: number | null;
  current_value: number | null;
  target_value: number | null;
  target_date: ISODate | null;
  linked_habit_id: string | null;
  is_north_star: boolean;
  status: "active" | "completed" | "paused";
  created_at: string;
}

export interface GoalMilestone {
  id: string;
  goal_id: string;
  title: string;
  due_date: ISODate | null;
  completed: boolean;
}

export interface Todo {
  id: string;
  user_id: string;
  title: string;
  date: ISODate;
  due_time: string | null; // HH:MM
  remind: boolean;
  done: boolean;
  notified: boolean;
  created_at: string;
}
