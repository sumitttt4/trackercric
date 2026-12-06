"use client";
/**
 * On-device coach used on the Basic plan or when no Gemini/Grok key is configured. It understands the common
 * logging phrases, runs the same tools as the model would, and answers questions from the
 * computed snapshot. Its replies use the same part shape as AI SDK UI messages.
 */
import { uid } from "../dates";
import type { PhysioBrief, Snapshot } from "../insights";
import { BODY_PARTS, bodyPartLabel } from "../science";
import { fmtTime, parseClock } from "../time";
import type { goalSummary } from "../goals";
import { executeCoachTool, findHabit } from "./execute";
import { matchGuide, type guideSection } from "./knowledge";

type GuideAnswer = ReturnType<typeof guideSection>;

type GoalSummary = ReturnType<typeof goalSummary>;

export type CoachPart =
  | { type: "text"; text: string }
  | { type: `tool-${string}`; toolCallId: string; state: "output-available"; input: Record<string, unknown>; output: unknown };

const SESSION_WORDS: Array<[RegExp, string]> = [
  [/\bmatch|game|fixture\b/, "Match"],
  [/\bnets?\b.*\bbat|batting/, "Nets: batting"],
  [/\bnets?\b|bowling|bowled/, "Nets: bowling"],
  [/football|soccer|futsal/, "Football"],
  [/basketball/, "Basketball"],
  [/tennis/, "Tennis"],
  [/sprint/, "Turf sprints"],
  [/strength|gym|lift|weights|squat|deadlift/, "Strength"],
  [/fielding/, "Fielding drills"],
  [/swim/, "Swim"],
  [/cycl|bike|ride/, "Bike"],
  [/yoga|mobility|stretch/, "Mobility"],
  [/recovery|easy jog|flush/, "Recovery"],
  [/\brun|jog|tempo|intervals?\b/, "Run"],
  [/training|session|practice|workout/, "Training"],
];

const RPE_WORDS: Array<[RegExp, number]> = [
  [/very easy|super easy|light/, 2], [/\beasy\b/, 3], [/moderate|steady|okay|ok\b/, 5],
  [/\bhard\b|tough|heavy/, 7], [/very hard|brutal|killer|max(imal)?|destroyed/, 9],
];

const PAIN_TYPES: Array<[RegExp, "sharp" | "dull" | "tightness" | "stiffness" | "ache"]> = [
  [/sharp|stabb|twing|pinch/, "sharp"], [/tight/, "tightness"], [/stiff/, "stiffness"],
  [/dull/, "dull"], [/sore|ache|aching|hurt|pain|niggle/, "ache"],
];

const PART_ALIASES: Record<string, string> = {
  hammy: "hamstring", hamstrings: "hamstring", quads: "quad", quadricep: "quad", calves: "calf",
  "lower back": "lower_back", "upper back": "upper_back", back: "lower_back", shoulders: "shoulder",
  shins: "shin", ankles: "ankle", knees: "knee", hips: "hip", glutes: "glute", achilles: "achilles",
  feet: "foot", wrists: "wrist", elbows: "elbow",
};

function parseSession(t: string) {
  const dur = t.match(/(\d+(?:\.\d+)?)\s*(hours?|hrs?|h)\b/) ? Number(t.match(/(\d+(?:\.\d+)?)\s*(hours?|hrs?|h)\b/)![1]) * 60
    : t.match(/(\d{1,3})\s*(?:min(?:ute)?s?|m)\b/) ? Number(t.match(/(\d{1,3})\s*(?:min(?:ute)?s?|m)\b/)![1]) : null;
  if (!dur) return null;
  const type = SESSION_WORDS.find(([re]) => re.test(t))?.[1] ?? "Training";
  const n = t.match(/(?:rpe|felt like an?|like an?|was an?|a solid|an?)\s*(\d{1,2})(?:\s*\/\s*10)?\b/) ?? t.match(/\b(\d{1,2})\s*\/\s*10\b/);
  let rpe = n ? Number(n[1]) : RPE_WORDS.filter(([re]) => re.test(t)).at(-1)?.[1] ?? 6;
  rpe = Math.max(1, Math.min(10, rpe));
  return { session_type: type, duration_minutes: Math.round(dur), rpe };
}

function parsePain(t: string) {
  const type = PAIN_TYPES.find(([re]) => re.test(t))?.[1];
  if (!type) return null;
  let part: string | null = null;
  for (const [alias, canon] of Object.entries(PART_ALIASES)) if (new RegExp(`\\b${alias}\\b`).test(t)) { part = canon; break; }
  if (!part) for (const key of Object.keys(BODY_PARTS)) if (new RegExp(`\\b${key.replace("_", " ")}s?\\b`).test(t)) { part = key; break; }
  if (!part) return null;
  const side = /\bleft\b/.test(t) ? "left" : /\bright\b/.test(t) ? "right" : "center";
  const sev = t.match(/(\d{1,2})\s*(?:\/|out of)\s*10/);
  const sevNum = sev ? Number(sev[1]) : /really|very|bad|sharp/.test(t) ? 5 : /bit|slight|little|mild/.test(t) ? 3 : 4;
  const trigger = t.match(/\b(near the end|at the end|during [a-z ]+|on the [a-z ]+|after [a-z ]+|when [a-z ]+)/)?.[0] ?? null;
  return { body_part: part, side, pain_type: type, severity: Math.max(1, Math.min(10, sevNum)), trigger_context: trigger };
}

function call(name: string, input: Record<string, unknown>): CoachPart {
  return { type: `tool-${name}`, toolCallId: uid(), state: "output-available", input, output: executeCoachTool(name, input) };
}

export function offlineReply(message: string): CoachPart[] {
  const t = message.toLowerCase();
  const parts: CoachPart[] = [];
  const said: string[] = [];

  const question = /\?|how am i|how's my|how is my|should i|ready|readiness|acwr|load|sleep|brief|summary|trend/.test(t);

  // "Remind me to ice my hamstring at 8pm" / "set an alarm for 6:30am every day"
  const clock = parseClock(t);
  if (clock && /\b(alarm|wake me|wind[- ]?down|every ?day|daily|weekdays?)\b/.test(t) && !/remind me/.test(t)) {
    const daily = /every ?day|daily/.test(t);
    const weekdays = /weekdays?/.test(t);
    const wake = /wake/.test(t);
    const wind = /wind[- ]?down|lights out|bed/.test(t);
    const named = message.match(/(?:alarm|reminder) (?:for|to) ([a-z ]+?)(?: at| every| on| for|$)/i)?.[1]?.trim()
      ?? message.match(/(?:a |an )?(?:[\d.:]+\s*(?:am|pm)?\s+)?([a-z]+) (?:alarm|reminder)/i)?.[1]?.trim();
    const title = wake ? "Wake up and check in" : wind ? "Wind-down: screens off" : named ? named.charAt(0).toUpperCase() + named.slice(1) : "Alarm";
    const category = wake ? "wake" : wind ? "sleep" : /mobility|stretch|prehab|rehab/.test(t) ? "recovery" : /water|hydrat/.test(t) ? "hydration"
      : /eat|meal|fuel|protein|breakfast|lunch|dinner/.test(t) ? "fuel" : /nets|train|gym|session|practice/.test(t) ? "training" : "other";
    const p = call("createDayBlockAndAlarm", { title, category, start_time: clock, duration_minutes: wind ? 45 : 30, ...(daily ? {} : weekdays ? { repeat_days: [1, 2, 3, 4, 5] } : {}) });
    parts.push(p);
    said.push(`${title} is on your day at ${fmtTime(clock)}${weekdays ? " on weekdays" : " every day"}, with an alarm. Edit it in Plan.`);
    parts.push({ type: "text", text: said.join("\n\n") });
    return parts;
  }
  const remind = message.match(/remind me (?:to )?(.+?)(?:\s+(?:at|by|around)\s+[\d.:]+\s*(?:am|pm)?)?(?:\s+(tomorrow|today|tonight))?[.!]?$/i);
  if (remind) {
    const title = remind[1].replace(/\s+(tomorrow|today|tonight)$/i, "").trim();
    const tomorrow = /tomorrow/.test(t);
    const d = new Date(); if (tomorrow) d.setDate(d.getDate() + 1);
    const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const p = call("addTodo", { title: title.charAt(0).toUpperCase() + title.slice(1), date, ...(clock ? { time: clock, remind: true } : {}) });
    parts.push(p);
    said.push(clock ? `I'll remind you ${tomorrow ? "tomorrow" : "today"} at ${fmtTime(clock)}.` : `Added to your ${tomorrow ? "tomorrow" : "today"} list. Give me a time if you want a reminder.`);
    parts.push({ type: "text", text: said.join("\n\n") });
    return parts;
  }

  const session = parseSession(t);
  if (session) {
    const p = call("logTrainingSession", session);
    parts.push(p);
    const o = p.type !== "text" ? (p.output as { load_au: number; acwr_after: number | null }) : null;
    said.push(`Logged ${session.duration_minutes} min of ${session.session_type.toLowerCase()} at RPE ${session.rpe}: ${o?.load_au} AU, which moves your workload ratio to ${o?.acwr_after ?? "n/a"}.`);
  }

  const pain = parsePain(t);
  if (pain) {
    const p = call("logPainEntry", pain);
    parts.push(p);
    const o = p.type !== "text" ? (p.output as { label: string; physio_flag: string | null; episode_days: number }) : null;
    said.push(o?.physio_flag
      ? `I've logged the ${o.label.toLowerCase()} (${pain.severity}/10). It's ${o.physio_flag}, which is the point to book a physio rather than train through it. I can put together a physio brief if that helps.`
      : `I've logged the ${o?.label.toLowerCase()} ${pain.pain_type} at ${pain.severity}/10${o && o.episode_days > 1 ? `, now on day ${o.episode_days}` : ""}. Warm it up gradually tomorrow and stop if it turns sharp.`);
  }

  if (/\b(done|did|finished|completed|ticked|mark|drank|had my)\b/.test(t) && !session) {
    const h = findHabit(t.replace(/\b(mark|as|done|did|i|my|finished|completed|ticked|today)\b/g, " "));
    if (h) {
      const p = call("toggleHabit", { habit_title: h.title, completed: !/\bnot\b|undo|untick/.test(t) });
      parts.push(p);
      const o = p.type !== "text" ? (p.output as { current_streak: number; completed: boolean }) : null;
      said.push(o?.completed ? `Ticked off "${h.title}", ${o.current_streak} days running.` : `Unticked "${h.title}".`);
    }
  }

  // Guide questions: "what should I eat before nets?", "how do I sleep better?", "rolled my ankle, what now?"
  const asks = /\?|what|how|should|can i|tips?|advice|help|best|need/.test(t);
  const topics = asks && !session ? matchGuide(t, 1) : [];
  if (topics.length && !/\bgoals?\b|readiness|acwr|physio brief/.test(t)) {
    if (pain) {
      const lp = call("logPainEntry", pain);
      parts.push(lp);
    }
    const p = call("getAthleteGuide", { topic: topics[0] });
    parts.push(p);
    const g = p.type !== "text" ? (p.output as GuideAnswer) : null;
    if (g) {
      const lines = [g.summary, ...(g.for_you ?? []), ...g.points.slice(0, 3).map((x) => `• ${x}`)];
      if (g.red_flags?.length) lines.push(`Get help now if: ${g.red_flags[0].replace(/^[A-Z]/, (c) => c.toLowerCase())}`);
      if (g.see_a_pro) lines.push(g.see_a_pro);
      said.push(lines.join("\n"));
    }
    parts.push({ type: "text", text: said.join("\n\n") });
    return parts;
  }

  if (/\bgoals?\b|north star|on track/.test(t) && !session && !pain) {
    const p = call("getGoalProgressSummary", {});
    parts.push(p);
    const o = p.type !== "text" ? (p.output as GoalSummary) : null;
    if (o?.goals.length) {
      said.push(o.goals.map((g) => `${g.title}: ${g.progress_pct}% there${g.days_left !== null && g.days_left >= 0 ? `, ${g.days_left} days left` : ""}.`).join(" ")
        + ` Your daily habits are at ${o.weekly_habit_consistency_pct}% this week.`);
    } else said.push("You have no active goals yet. Set one in Plan, Goals.");
    parts.push({ type: "text", text: said.join("\n\n") });
    return parts;
  }

  if (/physio|handoff|hand-off|report for/.test(t)) {
    const p = call("generatePhysioBrief", {});
    parts.push(p);
    const b = p.type !== "text" ? (p.output as PhysioBrief) : null;
    said.push(b?.pain_episodes.length
      ? `Here's your physio brief: ${b.pain_episodes.length} pain episode${b.pain_episodes.length > 1 ? "s" : ""} in the last 30 days and ${b.acwr_spike_days} days with your workload ratio above 1.3. You can also export it as a printable page from the Body tab.`
      : "Here's your physio brief. No pain logged in the last 30 days.");
  } else if (question || parts.length === 0) {
    const p = call("getAthleteSnapshot", { days: 14 });
    parts.unshift(p);
    const s = p.type !== "text" ? (p.output as Snapshot) : null;
    if (s) {
      const r = s.readiness;
      const pain = s.pain.find((x) => x.status !== "resolved");
      const lines = [
        `You're in the ${r.zone} zone: ${r.reasons[0].charAt(0).toLowerCase() + r.reasons[0].slice(1)}.`,
        `Your workload ratio is ${r.acwr ?? "n/a"} (${r.acute_7d_au} AU this week against a ${r.chronic_weekly_au} AU weekly average), and your Hooper score is ${r.hooper_latest ?? "not logged"} against a baseline of ${r.hooper_baseline_14d ?? "n/a"}.`,
      ];
      if (pain) lines.push(`Your ${pain.label.toLowerCase()} is still ${pain.status} at ${pain.latest_severity}/10 on day ${pain.days}.`);
      if (!said.length && parts.length === 1 && !question) lines.push(`To log something, tell me what you did, for example "60 min strength, RPE 7" or "left calf tight, 3/10".`);
      said.unshift(lines.join(" "));
    }
  }

  parts.push({ type: "text", text: said.join("\n\n") });
  return parts;
}

export { bodyPartLabel };
