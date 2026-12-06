"use client";
import { AnimatePresence, motion } from "framer-motion";
import { SPRING } from "@/lib/cn";
import { bodyPartLabel } from "@/lib/science";

type Shape = { id: string; sided: boolean; r?: [number, number, number, number, number]; e?: [number, number, number, number] };
// r = [x, y, w, h, radius], e = [cx, cy, rx, ry]; coordinates are for the viewer's left half (x < 100) or centred.

const COMMON: Shape[] = [
  { id: "head", sided: false, e: [100, 34, 19, 23] },
  { id: "neck", sided: false, r: [92, 58, 16, 11, 4] },
  { id: "shoulder", sided: true, e: [69, 80, 15, 11] },
  { id: "elbow", sided: true, e: [55, 143, 7, 7] },
  { id: "forearm", sided: true, r: [43, 152, 14, 44, 7] },
  { id: "hand", sided: true, e: [49, 210, 8, 12] },
  { id: "knee", sided: true, e: [87, 272, 10, 9] },
  { id: "ankle", sided: true, e: [87, 366, 7, 5] },
  { id: "foot", sided: true, e: [86, 381, 11, 6] },
];

const FRONT: Shape[] = [
  ...COMMON,
  { id: "chest", sided: false, r: [78, 70, 44, 42, 12] },
  { id: "abdomen", sided: false, r: [83, 115, 34, 44, 9] },
  { id: "oblique", sided: true, r: [71, 117, 10, 40, 5] },
  { id: "biceps", sided: true, r: [49, 92, 15, 44, 7.5] },
  { id: "hip", sided: true, r: [76, 162, 22, 18, 8] },
  { id: "groin", sided: false, e: [100, 189, 3.5, 8] },
  { id: "quad", sided: true, r: [75, 183, 21, 78, 10.5] },
  { id: "shin", sided: true, r: [80, 285, 14, 74, 7] },
];

const BACK: Shape[] = [
  ...COMMON,
  { id: "upper_back", sided: false, r: [78, 70, 44, 44, 12] },
  { id: "lower_back", sided: false, r: [83, 117, 34, 40, 9] },
  { id: "triceps", sided: true, r: [49, 92, 15, 44, 7.5] },
  { id: "glute", sided: true, r: [76, 160, 23, 32, 11] },
  { id: "hamstring", sided: true, r: [76, 196, 21, 66, 10.5] },
  { id: "calf", sided: true, r: [79, 285, 16, 60, 8] },
  { id: "achilles", sided: true, r: [84, 348, 6, 13, 3] },
];

function mirror(s: Shape): Shape {
  if (s.r) { const [x, y, w, h, rr] = s.r; return { ...s, r: [200 - x - w, y, w, h, rr] }; }
  const [cx, cy, rx, ry] = s.e!; return { ...s, e: [200 - cx, cy, rx, ry] };
}

const center = (s: Shape): [number, number] => (s.r ? [s.r[0] + s.r[2] / 2, s.r[1] + s.r[3] / 2] : [s.e![0], s.e![1]]);

export interface Marker { part: string; severity: number; color: string }

export function BodyFigure({ view, markers, selected, onSelect }: {
  view: "front" | "back"; markers: Marker[]; selected: string | null; onSelect: (part: string) => void;
}) {
  const shapes = view === "front" ? FRONT : BACK;
  // Front view: the viewer's left is the athlete's right. Back view: viewer's left is athlete's left.
  const leftSide = view === "front" ? "right" : "left";
  const rightSide = view === "front" ? "left" : "right";
  const regions = shapes.flatMap((s) => s.sided
    ? [{ ...s, part: `${leftSide}_${s.id}` }, { ...mirror(s), part: `${rightSide}_${s.id}` }]
    : [{ ...s, part: s.id }]);
  const byPart = new Map(markers.map((m) => [m.part, m]));

  return (
    <svg viewBox="20 0 160 400" className="h-full w-full" role="group" aria-label={`Body map, ${view} view`}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.g key={view} initial={{ opacity: 0, scaleX: 0.6 }} animate={{ opacity: 1, scaleX: 1 }} exit={{ opacity: 0, scaleX: 0.6 }}
          transition={SPRING} style={{ transformOrigin: "100px 200px" }}>
          {regions.map((s) => {
            const m = byPart.get(s.part);
            const isSel = selected === s.part;
            const common = {
              role: "button", tabIndex: 0, "aria-label": `${bodyPartLabel(s.part)}${m ? `, pain ${m.severity} out of 10` : ""}`,
              onClick: () => onSelect(s.part),
              onKeyDown: (e: React.KeyboardEvent) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onSelect(s.part)),
              className: "cursor-pointer outline-none transition-[fill] duration-150 hover:fill-[var(--color-figure-hover)] focus-visible:stroke-accent",
              fill: m ? m.color : "var(--color-figure)",
              fillOpacity: m ? 0.22 + (m.severity / 10) * 0.6 : 1,
              stroke: isSel ? "var(--color-ink)" : m ? m.color : "var(--color-figure-line)",
              strokeWidth: isSel ? 1.6 : 0.8,
            };
            return s.r
              ? <rect key={s.part} x={s.r[0]} y={s.r[1]} width={s.r[2]} height={s.r[3]} rx={s.r[4]} {...common} />
              : <ellipse key={s.part} cx={s.e![0]} cy={s.e![1]} rx={s.e![2]} ry={s.e![3]} {...common} />;
          })}
          {/* pins */}
          {regions.filter((s) => byPart.has(s.part)).map((s) => {
            const m = byPart.get(s.part)!;
            const [cx, cy] = center(s);
            return (
              <motion.g key={`pin-${s.part}`} initial={{ y: -24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ ...SPRING, delay: 0.08 }} pointerEvents="none">
                <circle cx={cx} cy={cy} r={7.5} fill={m.color} stroke="#fff" strokeWidth={1.5} />
                <text x={cx} y={cy + 3} textAnchor="middle" fontSize={8.5} fontWeight={600} fill="#fff" className="num">{m.severity}</text>
              </motion.g>
            );
          })}
        </motion.g>
      </AnimatePresence>
      <text x={34} y={396} fontSize={8} fill="var(--color-ink-3)">{view === "front" ? "R" : "L"}</text>
      <text x={166} y={396} fontSize={8} fill="var(--color-ink-3)" textAnchor="end">{view === "front" ? "L" : "R"}</text>
    </svg>
  );
}

export const FRONT_PARTS = new Set(FRONT.map((s) => s.id));
export const BACK_PARTS = new Set(BACK.map((s) => s.id));
