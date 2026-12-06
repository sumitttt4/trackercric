"use client";
import { useEffect, useRef, useState } from "react";

export interface LoadPoint { label: string; sub?: string; load: number; acwr: number | null; highlight?: boolean }

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(640);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

/** sRPE load bars with the ACWR line on a second axis and the 0.8–1.3 sweet spot shaded. */
export function LoadChart({ points, height = 280 }: { points: LoadPoint[]; height?: number }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const pad = { l: 44, r: 40, t: 16, b: 34 };
  const W = Math.max(280, width);
  const H = height;
  const iw = W - pad.l - pad.r;
  const ih = H - pad.t - pad.b;
  const maxLoad = Math.max(500, ...points.map((p) => p.load)) * 1.1;
  const loadStep = maxLoad > 3000 ? 1000 : maxLoad > 1500 ? 500 : 250;
  const ACWR_MAX = 2;
  const slot = iw / points.length;
  const bw = Math.max(4, Math.min(36, slot * 0.58));
  const x = (i: number) => pad.l + slot * i + slot / 2;
  const yL = (v: number) => pad.t + ih - (v / maxLoad) * ih;
  const yA = (v: number) => pad.t + ih - (Math.min(v, ACWR_MAX) / ACWR_MAX) * ih;
  const line = points.map((p, i) => (p.acwr === null ? null : `${x(i)},${yA(p.acwr)}`)).filter(Boolean).join(" ");
  const labelEvery = Math.ceil(points.length / Math.max(4, Math.floor(iw / 56)));
  const h = hover !== null ? points[hover] : null;

  return (
    <div ref={ref} className="relative w-full select-none">
      <svg width={W} height={H} role="img" aria-label="Training load bars with the acute to chronic workload ratio line">
        {/* sweet spot */}
        <rect x={pad.l} width={iw} y={yA(1.3)} height={yA(0.8) - yA(1.3)} fill="var(--color-go-soft)" />
        <line x1={pad.l} x2={pad.l + iw} y1={yA(1.5)} y2={yA(1.5)} stroke="var(--color-stop)" strokeOpacity={0.45} strokeDasharray="3 4" />
        {/* load gridlines */}
        {Array.from({ length: Math.floor(maxLoad / loadStep) + 1 }, (_, i) => i * loadStep).map((v) => (
          <g key={v}>
            <line x1={pad.l} x2={pad.l + iw} y1={yL(v)} y2={yL(v)} stroke="var(--color-line)" strokeWidth={v === 0 ? 1 : 0.6} />
            <text x={pad.l - 8} y={yL(v) + 3.5} textAnchor="end" className="num" fontSize={10} fill="var(--color-ink-2)">{v >= 1000 ? `${v / 1000}k` : v}</text>
          </g>
        ))}
        {/* ACWR axis */}
        {[0.8, 1.3, 1.5].map((v) => (
          <text key={v} x={pad.l + iw + 8} y={yA(v) + 3.5} className="num" fontSize={10} fill={v === 1.5 ? "var(--color-stop)" : "var(--color-go)"}>{v.toFixed(1)}</text>
        ))}
        {points.map((p, i) => (
          <g key={i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onClick={() => setHover(hover === i ? null : i)}>
            <rect x={pad.l + slot * i} y={pad.t} width={slot} height={ih} fill="transparent" />
            {p.load > 0 && (
              <rect x={x(i) - bw / 2} y={yL(p.load)} width={bw} height={yL(0) - yL(p.load)} rx={Math.min(4, bw / 3)}
                fill={p.highlight ? "var(--color-accent)" : hover === i ? "var(--color-ink)" : "var(--color-bar)"} />
            )}
            {i % labelEvery === 0 || i === points.length - 1 ? (
              <text x={x(i)} y={H - pad.b + 16} textAnchor="middle" fontSize={10} fill={p.highlight ? "var(--color-ink)" : "var(--color-ink-2)"}>{p.label}</text>
            ) : null}
          </g>
        ))}
        <polyline points={line} fill="none" stroke="var(--color-ink)" strokeWidth={1.75} strokeLinejoin="round" strokeLinecap="round" pointerEvents="none" />
        {points.map((p, i) => p.acwr !== null && (i === points.length - 1 || hover === i) && (
          <circle key={i} cx={x(i)} cy={yA(p.acwr)} r={4} fill="var(--color-card)" stroke="var(--color-ink)" strokeWidth={1.75} pointerEvents="none" />
        ))}
      </svg>
      {h && hover !== null && (
        <div className="pointer-events-none absolute top-1 z-10 rounded-[10px] bg-ink px-3 py-2 text-[12px] text-on-ink shadow-lg"
          style={{ left: Math.min(Math.max(0, x(hover) - 70), W - 150) }}>
          <div className="opacity-60">{h.sub ?? h.label}</div>
          <div className="num mt-0.5">{h.load} AU, ACWR {h.acwr?.toFixed(2) ?? "n/a"}</div>
        </div>
      )}
      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 pl-11 text-[12px] text-ink-2">
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-[3px] bg-bar" />Load (AU)</span>
        <span className="flex items-center gap-1.5"><span className="h-[2px] w-4 bg-ink" />Workload ratio</span>
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-[3px] bg-go-soft ring-1 ring-go/30" />Sweet spot 0.8–1.3</span>
      </div>
    </div>
  );
}
