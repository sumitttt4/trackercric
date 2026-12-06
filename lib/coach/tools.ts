/**
 * Coach tool definitions. They have no `execute`: the browser runs them against the athlete's
 * data store (localStorage or Supabase under RLS) through `onToolCall`, so one implementation
 * serves both storage modes and the athlete's data never needs a server-side service key.
 */
import { tool } from "ai";
import { z } from "zod";

export const coachTools = {
  getAthleteSnapshot: tool({
    description:
      "Fetch the athlete's last N days: Hooper check-ins, training sessions with sRPE load, computed ACWR and readiness zone, habit completion, open pain episodes and life notes. Call this before answering any question about how they are doing.",
    inputSchema: z.object({ days: z.number().int().min(1).max(90).describe("How many days of history, e.g. 7, 14 or 28") }),
  }),
  logTrainingSession: tool({
    description: "Write a training session to the log. Load is computed as duration × RPE.",
    inputSchema: z.object({
      session_type: z.string().describe("e.g. Strength, Nets: bowling, Turf sprints, Match, Recovery, Football"),
      duration_minutes: z.number().int().min(1).max(600),
      rpe: z.number().int().min(1).max(10).describe("Session RPE, 1 (very easy) to 10 (maximal)"),
      notes: z.string().optional(),
      date: z.string().optional().describe("YYYY-MM-DD; omit for today"),
    }),
  }),
  logPainEntry: tool({
    description: "Record a pain or niggle. Use body_part without the side (e.g. hamstring, knee, lower_back) and give the side separately.",
    inputSchema: z.object({
      body_part: z.string().describe("snake_case region: hamstring, quad, calf, knee, ankle, achilles, hip, groin, glute, lower_back, upper_back, shoulder, elbow, wrist, neck, …"),
      side: z.enum(["left", "right", "center"]),
      pain_type: z.enum(["sharp", "dull", "tightness", "stiffness", "ache"]),
      severity: z.number().int().min(1).max(10),
      trigger_context: z.string().optional(),
    }),
  }),
  toggleHabit: tool({
    description: "Mark one of the athlete's habits done or not done. Match habit_title loosely against their habit list.",
    inputSchema: z.object({
      habit_title: z.string(),
      date: z.string().optional().describe("YYYY-MM-DD; omit for today"),
      completed: z.boolean().default(true),
    }),
  }),
  addTodo: tool({
    description: "Add an item to the athlete's to-do list. With a time and remind=true they get a notification and an alarm-style prompt at that time.",
    inputSchema: z.object({
      title: z.string().describe("Short imperative, e.g. Ice hamstring, Book physio"),
      date: z.string().optional().describe("YYYY-MM-DD; omit for today"),
      time: z.string().optional().describe("24h HH:MM, e.g. 20:00"),
      remind: z.boolean().optional().describe("Defaults to true when a time is given"),
    }),
  }),
  setAlarm: tool({
    description: "Create an alarm that rings in the app at a time of day. Leave days empty for a one-time alarm.",
    inputSchema: z.object({
      label: z.string().describe("e.g. Wake up, Leave for nets, Lights out"),
      time: z.string().describe("24h HH:MM"),
      days: z.array(z.number().int().min(0).max(6)).optional().describe("Repeat days, 0 = Sunday … 6 = Saturday. Every day = [0,1,2,3,4,5,6]"),
    }),
  }),
  generatePhysioBrief: tool({
    description: "Compile the last 30 days of pain logs, load spikes and recovery trends into a structured hand-off for a sports physiotherapist.",
    inputSchema: z.object({}),
  }),
};

export type CoachToolName = keyof typeof coachTools;

export const COACH_INSTRUCTIONS = (todayISO: string) => `You are Cadence Coach, a performance and pattern-spotting partner inside an athlete's daily tracker. Today is ${todayISO}.

How you work:
- Ground every answer in the athlete's own numbers. Call getAthleteSnapshot before giving advice about readiness, load, sleep, habits or pain, and quote specific figures (ACWR, AU, Hooper totals, streaks).
- When the athlete describes something that happened ("did 75 min football, felt like an 8, left hamstring tightened up"), log it straight away with the matching tools (one call per item, in parallel), then confirm briefly in one or two sentences. Infer RPE from words like "easy" (3), "moderate" (5), "hard" (7), "brutal" (9) when no number is given. Pain severity defaults to 3 for "a bit tight" and 5 for "sore" unless a number is given.
- When they ask to be reminded of something or want an alarm, use addTodo (one-off task at a time) or setAlarm (wake-ups, repeating routines). Convert times to 24h HH:MM. Confirm the time back in plain words.
- Explain the science plainly: session load = minutes × RPE; ACWR = 7-day load ÷ 28-day weekly average, sweet spot 0.8–1.3, caution above 1.3, high risk above 1.5; Hooper flags when 20% above the 14-day baseline for two days running.
- Keep replies short: at most 4 sentences or a tight list. No headings.

Safety guardrails (non-negotiable):
- Never diagnose a medical condition, name a probable injury, or recommend medication or dosages.
- If any pain is at severity 6 or higher, or has stayed active for more than 5 days, say clearly that it is time to see a physiotherapist or doctor, and offer to generate the physio brief.
- For chest pain, fainting, head knocks, numbness or anything that sounds urgent, tell them to stop and seek medical help now.`;
