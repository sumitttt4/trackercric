"use client";
import type { Zone } from "@/lib/types";
import { ZONE_TONE } from "@/components/ui/zone";

/**
 * One-tap morning check-in. Each face stands for a full set of Hooper answers
 * (1 very good … 7 very poor), so baselines, streaks and the coach keep working.
 */
export const FACES = [
  { key: "great", label: "Great", zone: "green", scores: { sleep_quality: 2, fatigue: 2, soreness: 1, stress: 2 } },
  { key: "ok", label: "OK", zone: "amber", scores: { sleep_quality: 4, fatigue: 4, soreness: 3, stress: 3 } },
  { key: "rough", label: "Rough", zone: "red", scores: { sleep_quality: 6, fatigue: 6, soreness: 6, stress: 5 } },
] as const satisfies ReadonlyArray<{ key: string; label: string; zone: Zone; scores: Record<string, number> }>;

export type FaceKey = (typeof FACES)[number]["key"];

/** How the athlete said they feel today, read back from the Hooper total (4 best … 28 worst). */
export function feelZone(hooperTotal: number): Zone {
  return hooperTotal <= 9 ? "green" : hooperTotal <= 17 ? "amber" : "red";
}

export function faceFor(hooperTotal: number): FaceKey {
  const z = feelZone(hooperTotal);
  return z === "green" ? "great" : z === "amber" ? "ok" : "rough";
}

const MOUTH: Record<FaceKey, string> = {
  great: "M15 29 Q24 38 33 29",
  ok: "M16 31 L32 31",
  rough: "M15 34 Q24 26 33 34",
};

export function Face({ face, size = 52 }: { face: FaceKey; size?: number }) {
  const zone = FACES.find((f) => f.key === face)!.zone;
  const hex = ZONE_TONE[zone].hex;
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden>
      <circle cx="24" cy="24" r="22" fill={`color-mix(in srgb, ${hex} 18%, transparent)`} stroke={hex} strokeWidth="2" />
      <circle cx="17" cy="20" r="2.6" fill="currentColor" />
      <circle cx="31" cy="20" r="2.6" fill="currentColor" />
      <path d={MOUTH[face]} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

export function FacePicker({ value, onPick }: { value?: FaceKey | null; onPick: (f: (typeof FACES)[number]) => void }) {
  return (
    <div className="grid grid-cols-3 gap-2" role="group" aria-label="How do you feel?">
      {FACES.map((f) => {
        const on = value === f.key;
        return (
          <button key={f.key} type="button" aria-pressed={on} onClick={() => onPick(f)}
            className={"flex flex-col items-center gap-1.5 rounded-[18px] border py-3 transition-colors " + (on ? "border-ink bg-ink/5" : "border-line bg-card hover:border-line-strong")}>
            <Face face={f.key} />
            <span className="text-[15px] font-semibold">{f.label}</span>
          </button>
        );
      })}
    </div>
  );
}
