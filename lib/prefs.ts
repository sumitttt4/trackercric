/** Settings with their defaults, so profiles saved before these existed still work. */
import type { Profile } from "./types";

export const ageOf = (p: Profile) => (p.birth_year ? new Date().getFullYear() - p.birth_year : null);
export const isMinor = (p: Profile) => { const a = ageOf(p); return a !== null && a < 18; };
/** Age not asked yet, or an under-18 without a parent's agreement. */
export const needsConsent = (p: Profile) => !p.birth_year || (isMinor(p) && !p.guardian_consent_at);

export function prefs(p: Profile) {
  return {
    simple: p.simple_mode ?? true,
    minor: isMinor(p),
    coachAllowed: isMinor(p) ? Boolean(p.coach_ai_allowed) : p.coach_ai_allowed !== false,
    morning: p.reminder_morning === undefined ? null : p.reminder_morning, // optional, off by default
    evening: p.reminder_evening === undefined ? "20:00" : p.reminder_evening,
  };
}
