"use client";
import { useId } from "react";
import { cn } from "@/lib/cn";

/**
 * Kip, Cadence's mascot: a round orange athlete with a black headband, big eyes and sneakers.
 */
export type Pose = "wave" | "run" | "rest" | "cheer" | "stretch";

// Kip keeps his own colours in light and dark mode: orange body, near-black headband and eyes.
const ORANGE = "var(--color-accent)";
const SHADE = "#C84300";
const LIGHT = "#FFB184";
const DARK = "#1C1A18";
const WHITE = "#FFFFFF";
const CHEEK = "#FF8F5E";

const BODY_PATH = "M80 24 C106 24 119 46 119 74 C119 102 104 118 80 118 C56 118 41 102 41 74 C41 46 54 24 80 24 Z";
const limb = (w = 11) => ({ stroke: SHADE, strokeWidth: w, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" });

/** Arm and leg end points per pose: [from, to] in the 160 x 160 box. */
const ARMS: Record<Pose, Array<[number, number, number, number]>> = {
  wave: [[50, 82, 32, 100], [110, 80, 130, 52]],
  cheer: [[50, 76, 26, 48], [110, 76, 134, 48]],
  run: [[50, 80, 30, 66], [110, 82, 128, 100]],
  stretch: [[54, 58, 66, 8], [106, 58, 94, 8]],
  rest: [[50, 88, 64, 102], [110, 88, 96, 102]],
};
const LEGS: Record<Pose, Array<[number, number, number, number]>> = {
  wave: [[68, 110, 66, 134], [92, 110, 94, 134]],
  cheer: [[68, 110, 64, 134], [92, 110, 96, 134]],
  run: [[70, 110, 54, 130], [90, 110, 108, 124]],
  stretch: [[68, 110, 58, 134], [92, 110, 102, 134]],
  rest: [[68, 112, 56, 128], [92, 112, 104, 128]],
};

export function Mascot({ pose = "wave", size = 120, className, title }: { pose?: Pose; size?: number; className?: string; title?: string }) {
  const id = useId().replace(/:/g, "");
  const sleepy = pose === "rest";
  const tilt = pose === "run" ? -8 : 0;
  const drop = pose === "rest" ? 8 : 0;
  const [backArm, frontArm] = ARMS[pose];

  return (
    <svg viewBox="0 0 160 160" width={size} height={size} className={cn("shrink-0 overflow-visible", className)} role={title ? "img" : undefined} aria-hidden={title ? undefined : true}>
      {title && <title>{title}</title>}
      <defs>
        <clipPath id={`kip-${id}`}><path d={BODY_PATH} /></clipPath>
      </defs>
      <ellipse cx="80" cy="146" rx={sleepy ? 50 : 36} ry="5" fill={DARK} opacity="0.1" />

      <g transform={`translate(0 ${drop}) rotate(${tilt} 80 110)`}>
        {/* legs and sneakers, behind the body */}
        {LEGS[pose].map(([x1, y1, x2, y2], i) => (
          <g key={i}>
            <path d={`M${x1} ${y1} L${x2} ${y2}`} {...limb(12)} />
            <Shoe x={x2} y={y2} flip={x2 < 80} />
          </g>
        ))}

        {/* back arm */}
        <Arm a={backArm} />
        {pose === "stretch" && <Arm a={frontArm} />}

        {/* body with soft shading and a lighter belly */}
        <path d={BODY_PATH} fill={ORANGE} />
        <g clipPath={`url(#kip-${id})`}>
          <ellipse cx="106" cy="104" rx="40" ry="34" fill={SHADE} opacity="0.35" />
          <ellipse cx="62" cy="40" rx="22" ry="14" fill={WHITE} opacity="0.18" />
          <ellipse cx="80" cy="100" rx="21" ry="15" fill={LIGHT} opacity="0.55" />
          {/* headband */}
          <rect x="36" y="36" width="90" height="13" fill={DARK} />
          <rect x="36" y="41" width="90" height="3" fill={ORANGE} opacity="0.9" />
        </g>
        {/* headband knot and tails */}
        <g className={pose === "run" ? "mascot-flap" : undefined} style={{ transformOrigin: "117px 43px" }}>
          <path d="M116 38 q16 -8 24 2 q-10 2 -22 8 z" fill={DARK} />
          <path d="M116 46 q14 2 18 14 q-10 -3 -20 -8 z" fill={DARK} />
        </g>
        <circle cx="117" cy="43" r="4.5" fill={DARK} />

        {/* face */}
        {sleepy ? (
          <g stroke={DARK} strokeWidth="3.5" strokeLinecap="round" fill="none">
            <path d="M61 66 q6 5 12 0" /><path d="M87 66 q6 5 12 0" />
          </g>
        ) : (
          <g>
            <ellipse cx="67" cy="65" rx="8.5" ry="10" fill={WHITE} />
            <ellipse cx="93" cy="65" rx="8.5" ry="10" fill={WHITE} />
            <circle cx={pose === "run" ? 64 : 68.5} cy="66.5" r="5.2" fill={DARK} />
            <circle cx={pose === "run" ? 90 : 94.5} cy="66.5" r="5.2" fill={DARK} />
            <circle cx={pose === "run" ? 66 : 70.5} cy="64" r="1.9" fill={WHITE} />
            <circle cx={pose === "run" ? 92 : 96.5} cy="64" r="1.9" fill={WHITE} />
          </g>
        )}
        <ellipse cx="56" cy="80" rx="5.5" ry="3.5" fill={CHEEK} />
        <ellipse cx="104" cy="80" rx="5.5" ry="3.5" fill={CHEEK} />
        {pose === "cheer" ? (
          <g><path d="M71 79 q9 13 18 0 z" fill={DARK} /><path d="M75 85 q5 4 10 0 q-5 -3 -10 0 z" fill="#FF6F61" /></g>
        ) : sleepy ? (
          <ellipse cx="80" cy="81" rx="3" ry="2.4" fill={DARK} />
        ) : (
          <path d="M73 79 q7 6 14 0" stroke={DARK} strokeWidth="3.5" strokeLinecap="round" fill="none" />
        )}

        {/* front arm */}
        {pose === "wave"
          ? <g className="mascot-wave" style={{ transformOrigin: "110px 80px" }}><Arm a={frontArm} band /></g>
          : pose !== "stretch" && <Arm a={frontArm} band={pose === "cheer" || pose === "run"} />}
      </g>

      {pose === "run" && <g stroke={DARK} strokeWidth="4" strokeLinecap="round" opacity="0.2"><path d="M8 62 h18" /><path d="M2 78 h22" /><path d="M10 94 h14" /></g>}
      {sleepy && <g fill={DARK} opacity="0.5" fontFamily="inherit" fontWeight="800"><text x="118" y="44" fontSize="17">z</text><text x="132" y="28" fontSize="12">z</text></g>}
      {pose === "cheer" && <g>{[[22, 28, ORANGE], [138, 20, DARK], [146, 70, ORANGE], [12, 80, DARK], [118, 4, LIGHT], [40, 8, LIGHT]].map(([x, y, c], i) => (
        <rect key={i} x={x as number} y={y as number} width="8" height="8" rx="2" fill={c as string} opacity={c === DARK ? 0.35 : 1} transform={`rotate(${i * 25} ${x} ${y})`} />
      ))}</g>}
    </svg>
  );
}

function Arm({ a: [x1, y1, x2, y2], band }: { a: [number, number, number, number]; band?: boolean }) {
  // a sweatband a third of the way from the hand
  const bx = x2 + (x1 - x2) * 0.32, by = y2 + (y1 - y2) * 0.32;
  return (
    <g>
      <path d={`M${x1} ${y1} L${x2} ${y2}`} {...limb(11)} />
      {band && <path d={`M${bx} ${by} L${bx + (x1 - x2) * 0.12} ${by + (y1 - y2) * 0.12}`} stroke={WHITE} strokeWidth="11" strokeLinecap="butt" />}
      <circle cx={x2} cy={y2} r="7.5" fill={ORANGE} />
    </g>
  );
}

function Shoe({ x, y, flip }: { x: number; y: number; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`}>
      <path d="M-9 4 q-1 -11 9 -11 q7 0 10 7 q6 1 7 5 q0 3 -3 3 h-21 q-2 0 -2 -4 z" fill={WHITE} />
      <path d="M-10 6 h24 q2 0 2 2 q0 2 -2 2 h-22 q-2 0 -2 -2 z" fill={DARK} />
      <path d="M-2 -2 l5 0 M0 1 l6 0" stroke={ORANGE} strokeWidth="2" strokeLinecap="round" />
    </g>
  );
}

/** A lane-line illustration for headers: a running track bending away, with Kip mid-stride. */
export function TrackScene({ className }: { className?: string }) {
  return (
    <div className={cn("relative", className)} aria-hidden>
      <svg viewBox="0 0 320 140" className="absolute inset-0 size-full" preserveAspectRatio="xMidYMax slice">
        <path d="M-10 140 Q120 60 330 70 L330 140 Z" fill="var(--color-accent)" opacity="0.14" />
        {[0, 1, 2].map((i) => (
          <path key={i} d={`M${-10 + i * 30} 140 Q${130 + i * 10} ${72 + i * 12} 330 ${80 + i * 14}`} stroke="var(--color-accent)" strokeWidth="2" fill="none" opacity="0.45" strokeDasharray={i === 1 ? "6 8" : undefined} />
        ))}
      </svg>
      <Mascot pose="run" size={124} className="absolute bottom-3 right-8" />
    </div>
  );
}
