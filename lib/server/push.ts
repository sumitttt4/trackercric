import "server-only";
import crypto from "node:crypto";
import { sendNotification, setVapidDetails } from "web-push";
import { isoDowOf } from "@/lib/schedule";

const PUBLIC = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
const PRIVATE = process.env.VAPID_PRIVATE_KEY;

/** VAPID needs a contact: a mailto: address or an https URL. Falls back to the app's public URL. */
function subject() {
  const s = process.env.VAPID_SUBJECT || process.env.NEXT_PUBLIC_APP_URL || "";
  return /^(mailto:|https:\/\/)/.test(s) ? s : null;
}

export const pushEnabled = () => Boolean(PUBLIC && PRIVATE && subject());

let ready = false;
export function webPush() {
  if (!ready) { setVapidDetails(subject()!, PUBLIC!, PRIVATE!); ready = true; }
  return { sendNotification };
}

/** Signs a notification action so the service worker can mark a block done or snoozed without a session. */
const secret = () => process.env.PUSH_ACTION_SECRET || PRIVATE || "";
const sign = (s: string) => crypto.createHmac("sha256", secret()).update(s).digest("base64url");
export const actionToken = (userId: string, blockId: string, date: string) => sign(`${userId}.${blockId}.${date}`);
export function verifyActionToken(userId: string, blockId: string, date: string, token: string) {
  if (!secret()) return false;
  const a = Buffer.from(actionToken(userId, blockId, date));
  const b = Buffer.from(token);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/** The athlete's wall clock: local date and minutes since midnight in their IANA time zone. */
export function localClock(timeZone: string | null, now = new Date()) {
  let parts: Intl.DateTimeFormatPart[];
  try {
    parts = new Intl.DateTimeFormat("en-CA", { timeZone: timeZone || "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now);
  } catch {
    return localClock("Asia/Kolkata", now);
  }
  const get = (t: string) => parts.find((p) => p.type === t)!.value;
  const date = `${get("year")}-${get("month")}-${get("day")}`;
  return { date, mins: Number(get("hour")) * 60 + Number(get("minute")), dow: isoDowOf(date) };
}
