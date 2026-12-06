export type ISODate = string; // YYYY-MM-DD, local

export interface Profile {
  id: string;
  full_name: string;
  primary_sport: string;
  affirmation_text: string;
  affirmation_image_url: string | null;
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
export type HabitCategory = "hydration" | "nutrition" | "mobility" | "recovery" | "mindset" | "training";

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
