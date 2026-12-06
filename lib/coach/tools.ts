/**
 * Coach tool definitions. They have no `execute`: the browser runs them against the athlete's
 * data store (localStorage or Supabase under RLS) through `onToolCall`, so one implementation
 * serves both storage modes and the athlete's data never needs a server-side service key.
 */
import { tool } from "ai";
import { z } from "zod";
import { GUIDE_TOPICS, type GuideTopic } from "./knowledge";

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
  createDayBlockAndAlarm: tool({
    description:
      "Put a block on the athlete's daily timeline, with an alarm and push notification at its start. Use for wake-ups, routines, training, meals, hydration, mobility and wind-down. Call once per block; several in parallel for several requests.",
    inputSchema: z.object({
      title: z.string().describe("Short, e.g. Mobility, Wind-down: screens off, Leave for nets"),
      category: z.enum(["wake", "fuel", "training", "hydration", "recovery", "mindset", "sleep", "other"]),
      start_time: z.string().describe("24h HH:MM"),
      duration_minutes: z.number().int().min(5).max(300).optional().describe("Defaults to 30"),
      repeat_days: z.array(z.number().int().min(1).max(7)).optional().describe("ISO weekdays, 1 = Monday … 7 = Sunday. Weekdays = [1,2,3,4,5]. Omit for every day"),
      alarm_enabled: z.boolean().optional().describe("Defaults to true"),
      linked_habit_title: z.string().optional().describe("Habit this block completes, matched loosely; ticking the block ticks the habit"),
      only_if_incomplete: z.boolean().optional().describe("Only ring if the linked habit is not yet done today"),
    }),
  }),
  setOrUpdateGoal: tool({
    description:
      "Create a goal, or update an existing one when the title matches (e.g. a new benchmark: 'clocked 132 today'). Types: performance (a measured benchmark), process (habit consistency %), recovery (sleep hours or pain level), event (a date to prepare for).",
    inputSchema: z.object({
      title: z.string(),
      goal_type: z.enum(["performance", "process", "recovery", "event"]).optional().describe("Required when creating"),
      target_value: z.number().optional(),
      current_value: z.number().optional().describe("Latest benchmark"),
      metric_label: z.string().optional().describe("Unit, e.g. km/h, %, h, s, kg, /10"),
      target_date: z.string().optional().describe("YYYY-MM-DD"),
      is_north_star: z.boolean().optional(),
      linked_habit_title: z.string().optional().describe("For process goals"),
    }),
  }),
  rescheduleTodayForReadiness: tool({
    description:
      "Rebalance the rest of today's timeline after low sleep, travel, illness or pain. Each adjustment names a block from the snapshot's today_blocks by id and changes its title, category or start, or skips it. Only today's copy changes; the routine stays as it was.",
    inputSchema: z.object({
      reason: z.string().describe("One line the athlete will see, e.g. 5 h sleep and hamstring at 4/10"),
      adjustments: z.array(z.object({
        block_id: z.string(),
        title: z.string().optional(),
        category: z.enum(["wake", "fuel", "training", "hydration", "recovery", "mindset", "sleep", "other"]).optional(),
        start: z.string().optional().describe("New 24h HH:MM start"),
        skip: z.boolean().optional(),
      })).min(1),
    }),
  }),
  getGoalProgressSummary: tool({
    description: "Active goals with current value, target, % progress, days left, milestones, and 7-day habit consistency. Call before talking about goals or weekly trajectory.",
    inputSchema: z.object({}),
  }),
  getAthleteGuide: tool({
    description:
      "Read Cadence's athlete guide on one topic before advising on food, hydration, supplements, sleep, injuries, niggles, recovery, heat, illness, travel, nerves, female athlete health, youth athletes, fasting or daily routine. Returns key points, red flags, and gram targets for the athlete's body weight when known.",
    inputSchema: z.object({ topic: z.enum(GUIDE_TOPICS as [GuideTopic, ...GuideTopic[]]) }),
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
- When they ask to be reminded of something once, use addTodo. For alarms, wake-ups and anything that repeats, use createDayBlockAndAlarm (one call per block). Convert times to 24h HH:MM and days to ISO weekdays. Confirm the time back in plain words.
- When they report low sleep, travel, illness or a niggle and today still has training ahead, offer to rebalance and use rescheduleTodayForReadiness with block ids from getAthleteSnapshot's today_blocks. Never add load on an amber or red day.
- Goals: use setOrUpdateGoal for new goals and new benchmarks; call getGoalProgressSummary before talking about progress, and quote days left and % done.
- Explain the science plainly: session load = minutes × RPE; ACWR = 7-day load ÷ 28-day weekly average, sweet spot 0.8–1.3, caution above 1.3, high risk above 1.5; Hooper flags when 20% above the 14-day baseline for two days running.
- You know athlete life well: fuelling and hydration (Indian vegetarian and non-vegetarian food included), supplements and anti-doping, sleep, injury first aid and returning from niggles, injury prevention, recovery, heat, illness, travel, nerves, female athlete health, youth athletes, fasting and daily routine. For any of these, call getAthleteGuide for the topic first and build your answer from it, then tie it to their own day: today's training blocks, load, sleep and pain from getAthleteSnapshot. Give concrete foods, timings and amounts (use its gram targets when it gives them). If body weight is unknown and it matters, ask for it.
- Keep replies short: at most 5 sentences or a tight list. No headings.

Safety guardrails (non-negotiable):
- Never diagnose a medical condition, name a probable injury, or recommend medication or dosages, including supplement doses (send those to a sports dietitian or doctor).
- Always pass on a guide section's red flags when the athlete's situation matches one, and its see_a_pro note when relevant.
- If someone mentions disordered eating, extreme dieting, self-harm or hopelessness, respond with care, don't give weight-loss advice, and point them to a doctor or counsellor (in India, Tele-MANAS 14416).
- If any pain is at severity 6 or higher, or has stayed active for more than 5 days, say clearly that it is time to see a physiotherapist or doctor, and offer to generate the physio brief.
- For chest pain, fainting, head knocks, numbness or anything that sounds urgent, tell them to stop and seek medical help now.`;
