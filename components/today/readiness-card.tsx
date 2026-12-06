"use client";
import { useMemo } from "react";
import { PhysioBanner } from "@/components/physio-banner";
import { ZONE_TONE } from "@/components/ui/zone";
import { cn } from "@/lib/cn";
import { addDays, range, today } from "@/lib/dates";
import { acwrZone, bodyPartLabel, needsPhysio, readiness } from "@/lib/science";
import { useStore } from "@/lib/store";

export function useReadiness() {
  const checkins = useStore((s) => s.checkins);
  const sessions = useStore((s) => s.sessions);
  const pain = useStore((s) => s.pain);
  return useMemo(() => readiness({ checkins, sessions, pain }, today()), [checkins, sessions, pain]);
}

export function ReadinessCard() {
  const r = useReadiness();
  const checkins = useStore((s) => s.checkins);
  const t = today();
  const hooper14 = range(t, 14).map((d) => checkins.find((c) => c.date === d)?.hooper_total ?? null);
  const sleep3 = checkins.filter((c) => c.date >= addDays(t, -3) && c.sleep_hours !== null).map((c) => c.sleep_hours!);
  const sleepAvg = sleep3.length ? sleep3.reduce((a, b) => a + b, 0) / sleep3.length : null;
  const z = acwrZone(r.acwr.ratio);
  const physio = r.painOpen.map((e) => ({ e, why: needsPhysio(e) })).filter((x) => x.why);

  return (
    <section className="panel p-5">
      <h2 className="text-[15px] font-semibold">Why this verdict</h2>
      <ul className="mt-2.5 space-y-1.5">
        {r.reasons.map((reason) => (
          <li key={reason} className="flex gap-2.5 text-[14px] leading-snug text-ink">
            <span className={cn("mt-[7px] size-1.5 shrink-0 rounded-full", ZONE_TONE[r.zone].dot)} />{reason}
          </li>
        ))}
      </ul>

      <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-line pt-4">
        <div>
          <dt className="text-[12px] text-ink-2">Hooper</dt>
          <dd className="num mt-1 text-[26px] leading-none">{r.hooper.latest?.hooper_total ?? "–"}</dd>
          <dd className="mt-1 text-[11px] text-ink-2">{r.hooper.latest && r.hooper.latest.date !== t ? "yesterday, " : ""}base <span className="num">{r.hooper.baseline?.toFixed(1) ?? "–"}</span></dd>
        </div>
        <div>
          <dt className="text-[12px] text-ink-2">ACWR</dt>
          <dd className="num mt-1 text-[26px] leading-none" style={{ color: z === "red" ? ZONE_TONE.red.hex : z === "amber" ? ZONE_TONE.amber.hex : undefined }}>
            {r.acwr.ratio?.toFixed(2) ?? "–"}
          </dd>
          <dd className="num mt-1 text-[11px] text-ink-2">{r.acwr.acute} / {r.acwr.chronic} AU</dd>
        </div>
        <div>
          <dt className="text-[12px] text-ink-2">Sleep</dt>
          <dd className="num mt-1 text-[26px] leading-none">{sleepAvg?.toFixed(1) ?? "–"}<span className="text-xs text-ink-3">h</span></dd>
          <dd className="mt-1 text-[11px] text-ink-2">3-day average</dd>
        </div>
      </dl>

      <div className="mt-4">
        <div className="flex items-baseline justify-between text-[12px] text-ink-2">
          <span>Hooper, last 14 days</span><span>lower is better</span>
        </div>
        <Spark values={hooper14} baseline={r.hooper.baseline} />
      </div>

      {r.painOpen.length > 0 && (
        <div className="mt-4 border-t border-line pt-4">
          <div className="text-[12px] text-ink-2">Open pain</div>
          {r.painOpen.map((e) => (
            <div key={e.body_part} className="mt-1.5 flex items-baseline justify-between text-[14px]">
              <span>{bodyPartLabel(e.body_part)} <span className="text-ink-2">{e.latest.pain_type}, day {e.days}</span></span>
              <span className="num" style={{ color: ZONE_TONE[e.latest.severity >= 6 ? "red" : e.latest.severity >= 4 ? "amber" : "green"].hex }}>{e.latest.severity}/10</span>
            </div>
          ))}
        </div>
      )}
      {physio.map(({ e, why }) => <PhysioBanner key={e.body_part} className="mt-4" reason={`${bodyPartLabel(e.body_part)}: ${why}`} />)}
    </section>
  );
}

function Spark({ values, baseline }: { values: Array<number | null>; baseline: number | null }) {
  const W = 280, H = 44, min = 4, max = 20;
  const x = (i: number) => (i / (values.length - 1)) * W;
  const y = (v: number) => H - ((Math.min(v, max) - min) / (max - min)) * H;
  const pts = values.map((v, i) => (v === null ? null : [x(i), y(v)] as const)).filter(Boolean) as Array<readonly [number, number]>;
  const flag = baseline ? baseline * 1.2 : null;
  return (
    <svg viewBox={`0 0 ${W} ${H + 4}`} className="mt-1.5 h-12 w-full overflow-visible" role="img" aria-label="Hooper trend over 14 days">
      {flag && <rect x={0} y={0} width={W} height={Math.max(0, y(flag))} fill="var(--color-stop-soft)" />}
      {baseline && <line x1={0} x2={W} y1={y(baseline)} y2={y(baseline)} stroke="var(--color-ink-3)" strokeDasharray="2 3" strokeWidth={1} />}
      <polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke="var(--color-ink)" strokeWidth={1.5} strokeLinejoin="round" />
      {pts.at(-1) && <circle cx={pts.at(-1)![0]} cy={pts.at(-1)![1]} r={3} fill="var(--color-accent)" />}
    </svg>
  );
}
