"use client";
import { cn } from "@/lib/cn";

/**
 * Kip, Cadence's mascot: a chunky little athlete in an orange headband.
 * Drawn with theme tokens so it sits right in light and dark mode.
 */
export type Pose = "wave" | "run" | "rest" | "cheer" | "stretch";

const INK = "var(--color-ink)";
const BODY = "var(--color-card)";
const ACCENT = "var(--color-accent)";
const BLUSH = "var(--color-accent-soft)";

const limb = { stroke: INK, strokeWidth: 5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };

export function Mascot({ pose = "wave", size = 120, className, title }: { pose?: Pose; size?: number; className?: string; title?: string }) {
  const tilt = pose === "run" ? -10 : 0;
  const sleepy = pose === "rest";
  return (
    <svg viewBox="0 0 160 160" width={size} height={size} className={cn("shrink-0 overflow-visible", className)} role={title ? "img" : undefined} aria-hidden={title ? undefined : true}>
      {title && <title>{title}</title>}
      <ellipse cx="80" cy="146" rx={pose === "rest" ? 52 : 38} ry="5" fill={INK} opacity="0.08" />

      {/* legs */}
      {pose === "run" && <><path d="M88 106 L106 122 L118 116" {...limb} /><path d="M72 106 L60 126 L46 130" {...limb} /><Shoe x={120} y={116} r={-20} /><Shoe x={44} y={131} r={10} /></>}
      {pose === "rest" && <><path d="M70 112 L98 128" {...limb} /><path d="M86 110 L116 124" {...limb} /><Shoe x={101} y={130} r={20} /><Shoe x={119} y={125} r={15} /></>}
      {(pose === "wave" || pose === "cheer" || pose === "stretch") && <>
        <path d={pose === "stretch" ? "M72 106 L58 138" : "M72 106 L70 136"} {...limb} />
        <path d={pose === "stretch" ? "M90 106 L104 138" : "M90 106 L92 136"} {...limb} />
        <Shoe x={pose === "stretch" ? 55 : 68} y={139} /><Shoe x={pose === "stretch" ? 107 : 95} y={139} />
      </>}

      <g transform={`rotate(${tilt} 80 ${pose === "rest" ? 100 : 70})`} {...(pose === "rest" ? { transform: "translate(0 14)" } : {})}>
        {/* back arm */}
        {pose === "run" && <path d="M56 80 L40 72 L34 84" {...limb} />}
        {pose === "wave" && <path d="M54 82 L42 102" {...limb} />}
        {pose === "cheer" && <path d="M54 76 L36 50" {...limb} />}
        {pose === "stretch" && <><path d="M53 74 L62 12" {...limb} /><path d="M107 74 L98 12" {...limb} />
          <circle cx="62" cy="11" r="4.5" fill={BODY} stroke={INK} strokeWidth="4" /><circle cx="98" cy="11" r="4.5" fill={BODY} stroke={INK} strokeWidth="4" /></>}
        {pose === "rest" && <path d="M54 84 L50 104" {...limb} />}

        {/* body */}
        <rect x="50" y="26" width="60" height="84" rx="30" fill={BODY} stroke={INK} strokeWidth="5" />
        {/* vest stripe */}
        <path d="M51 92 Q80 100 109 92" stroke={ACCENT} strokeWidth="5" fill="none" opacity="0.9" />
        {/* headband + tails */}
        <path d="M51 46 Q80 38 109 46" stroke={ACCENT} strokeWidth="9" fill="none" strokeLinecap="round" />
        <path d="M108 45 q14 -4 20 6 M108 47 q12 4 14 15" stroke={ACCENT} strokeWidth="5" fill="none" strokeLinecap="round"
          className={pose === "run" ? "mascot-flap" : undefined} />

        {/* face */}
        {sleepy ? (
          <><path d="M65 64 q5 4 10 0" {...limb} strokeWidth={3.5} /><path d="M85 64 q5 4 10 0" {...limb} strokeWidth={3.5} /></>
        ) : (
          <><circle cx="70" cy="63" r="4.2" fill={INK} /><circle cx="90" cy="63" r="4.2" fill={INK} />
            <circle cx="71.5" cy="61.5" r="1.3" fill={BODY} /><circle cx="91.5" cy="61.5" r="1.3" fill={BODY} /></>
        )}
        <circle cx="62" cy="73" r="5" fill={BLUSH} /><circle cx="98" cy="73" r="5" fill={BLUSH} />
        {pose === "cheer" ? <path d="M72 73 q8 10 16 0 Z" fill={INK} />
          : sleepy ? <circle cx="80" cy="76" r="2.6" fill={INK} />
          : <path d="M74 74 q6 5 12 0" {...limb} strokeWidth={3.5} />}

        {/* front arm */}
        {pose === "run" && <path d="M106 80 L120 92 L132 84" {...limb} />}
        {pose === "wave" && <g className="mascot-wave" style={{ transformOrigin: "106px 80px" }}><path d="M106 80 L122 56" {...limb} /><circle cx="123" cy="53" r="5" fill={BODY} stroke={INK} strokeWidth="4" /></g>}
        {pose === "cheer" && <path d="M106 76 L124 50" {...limb} />}
        {pose === "rest" && <path d="M106 84 L112 104" {...limb} />}
        {/* wristband */}
        {(pose === "cheer" || pose === "run") && <circle cx={pose === "cheer" ? 121 : 120} cy={pose === "cheer" ? 54 : 91} r="4" fill={ACCENT} />}
      </g>

      {pose === "run" && <g stroke={INK} strokeWidth="4" strokeLinecap="round" opacity="0.25"><path d="M18 60 h18" /><path d="M10 76 h22" /><path d="M20 92 h14" /></g>}
      {pose === "rest" && <g fill={INK} opacity="0.55" fontFamily="inherit" fontWeight="800"><text x="116" y="40" fontSize="16">z</text><text x="128" y="26" fontSize="12">z</text></g>}
      {pose === "cheer" && <g>{[[28, 30, ACCENT], [136, 22, INK], [140, 70, ACCENT], [22, 82, INK], [118, 8, ACCENT]].map(([x, y, c], i) => (
        <rect key={i} x={x as number} y={y as number} width="7" height="7" rx="2" fill={c as string} opacity={c === INK ? 0.3 : 1} transform={`rotate(${i * 25} ${x} ${y})`} />
      ))}</g>}
    </svg>
  );
}

function Shoe({ x, y, r = 0 }: { x: number; y: number; r?: number }) {
  return (
    <g transform={`rotate(${r} ${x} ${y})`}>
      <path d={`M${x - 9} ${y + 3} q0 -9 9 -9 q8 0 11 6 l0 3 z`} fill={INK} />
      <path d={`M${x - 9} ${y + 3} h20`} stroke={ACCENT} strokeWidth="2.5" strokeLinecap="round" />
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
