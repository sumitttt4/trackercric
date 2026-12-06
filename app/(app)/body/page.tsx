"use client";
import { FileDown, Plus } from "@/components/ui/icons";
import Link from "next/link";
import { useMemo, useState } from "react";
import { BACK_PARTS, BodyFigure, FRONT_PARTS, type Marker } from "@/components/body/figure";
import { PhysioBanner } from "@/components/physio-banner";
import { Button } from "@/components/ui/button";
import { PanelHeader, Segmented } from "@/components/ui/controls";
import { ZONE_TONE, severityTone } from "@/components/ui/zone";
import { cn } from "@/lib/cn";
import { fmtShort, range, today } from "@/lib/dates";
import { bodyPartLabel, needsPhysio, painEpisodes, type PainEpisode } from "@/lib/science";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/ui";

const baseOf = (part: string) => part.replace(/^(left|right)_/, "");

export default function BodyPage() {
  const pain = useStore((s) => s.pain);
  const setStatus = useStore((s) => s.setPainStatus);
  const open = useUI((s) => s.open);
  const notify = useUI((s) => s.notify);
  const [view, setView] = useState<"front" | "back">("back");
  const t = today();

  const episodes = useMemo(() => painEpisodes(pain, t), [pain, t]);
  const openEps = episodes.filter((e) => e.status !== "resolved");
  const resolved = episodes.filter((e) => e.status === "resolved");
  const markers: Marker[] = openEps.map((e) => ({ part: e.body_part, severity: e.latest.severity, color: ZONE_TONE[severityTone(e.latest.severity)].hex }));
  const hiddenOnView = openEps.filter((e) => !(view === "front" ? FRONT_PARTS : BACK_PARTS).has(baseOf(e.body_part)));

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display text-[44px] leading-none sm:text-[52px]">Body &amp; pain</h1>
          <p className="mt-2 max-w-[52ch] text-[15px] text-ink-2">Tap where it hurts to log it. Catching niggles early is how you stay on the field.</p>
        </div>
        <Link href="/report" className="inline-flex h-10 items-center gap-2 rounded-full bg-ink px-4 text-sm font-medium text-on-ink hover:opacity-90">
          <FileDown className="size-4" /> Export physio summary
        </Link>
      </header>

      {openEps.map((e) => needsPhysio(e) && <PhysioBanner key={e.body_part} reason={`${bodyPartLabel(e.body_part)}: ${needsPhysio(e)}`} />)}

      <div className="grid gap-5 lg:grid-cols-[400px_minmax(0,1fr)]">
        <section className="panel flex flex-col items-center p-5">
          <Segmented id="body-view" value={view} onChange={setView} options={[{ value: "front", label: "Front" }, { value: "back", label: "Back" }]} />
          <div className="mt-3 h-[460px] w-full max-w-[300px] sm:h-[520px]">
            <BodyFigure view={view} markers={markers} selected={null} onSelect={(part) => open("pain", { painPart: part })} />
          </div>
          {hiddenOnView.length > 0 && (
            <button onClick={() => setView(view === "front" ? "back" : "front")} className="mt-1 text-[13px] text-ink-2 underline-offset-4 hover:text-ink hover:underline">
              {hiddenOnView.length} more on the {view === "front" ? "back" : "front"}
            </button>
          )}
          <div className="mt-3 flex gap-4 text-[12px] text-ink-2">
            {(["green", "amber", "red"] as const).map((z, i) => (
              <span key={z} className="flex items-center gap-1.5"><span className={cn("size-2.5 rounded-full", ZONE_TONE[z].dot)} />{["1–3", "4–5", "6–10"][i]}</span>
            ))}
          </div>
        </section>

        <div className="space-y-5">
          <section className="panel p-5">
            <PanelHeader title="Active pain" sub={openEps.length ? `${openEps.length} open` : "Nothing open"}>
              <Button size="sm" variant="outline" onClick={() => open("pain")}><Plus className="size-4" />Log pain</Button>
            </PanelHeader>
            {openEps.length === 0 && <p className="py-10 text-center text-sm text-ink-2">No active pain. Tap the figure if anything flares up.</p>}
            <div className="mt-2 divide-y divide-line">
              {openEps.map((e) => (
                <Episode key={e.body_part} e={e} asOf={t}
                  onUpdate={() => open("pain", { painPart: e.body_part })}
                  onStatus={(s) => { setStatus(e.body_part, s); notify(`${bodyPartLabel(e.body_part)} marked ${s}`); }} />
              ))}
            </div>
          </section>

          {resolved.length > 0 && (
            <section className="panel p-5">
              <PanelHeader title="Resolved" sub="Kept for your history and physio summary" />
              <ul className="mt-3 divide-y divide-line">
                {resolved.map((e) => (
                  <li key={e.body_part} className="flex items-baseline justify-between py-2.5 text-[14px]">
                    <span>{bodyPartLabel(e.body_part)} <span className="text-ink-2">{e.latest.pain_type}</span></span>
                    <span className="num text-[13px] text-ink-2">{fmtShort(e.started)} to {fmtShort(e.latest.date)}, {e.days}d, peak {e.peak}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

function Episode({ e, asOf, onUpdate, onStatus }: { e: PainEpisode; asOf: string; onUpdate: () => void; onStatus: (s: "recovering" | "resolved") => void }) {
  const days = range(asOf, 21);
  const byDate = new Map(e.logs.map((l) => [l.date, l.severity]));
  let carry: number | null = null;
  const tone = ZONE_TONE[severityTone(e.latest.severity)];
  return (
    <div className="py-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-[16px] font-medium">{bodyPartLabel(e.body_part)}</div>
          <div className="mt-0.5 text-[13px] text-ink-2">
            {e.latest.pain_type[0].toUpperCase() + e.latest.pain_type.slice(1)}, {e.status}, day {e.days}
            {e.escalating && <span className="text-stop">, getting worse</span>}
          </div>
          {e.latest.trigger_context && <div className="mt-1 text-[13px] text-ink-2">Trigger: {e.latest.trigger_context}</div>}
        </div>
        <div className="num text-[28px] leading-none" style={{ color: tone.hex }}>{e.latest.severity}<span className="text-sm text-ink-3">/10</span></div>
      </div>
      {/* 21-day severity strip */}
      <div className="mt-3 flex items-end gap-[3px]" aria-label={`Severity over the last 21 days`}>
        {days.map((d) => {
          const v = byDate.get(d) ?? null;
          if (v !== null) carry = v; // severity carries forward between logs
          const shown = d >= e.started ? (v ?? carry) : null;
          return (
            <div key={d} className="flex-1" title={shown ? `${fmtShort(d)}: ${shown}/10` : fmtShort(d)}>
              <div className="w-full rounded-[2px]" style={{
                height: shown ? 6 + shown * 3 : 4,
                background: shown ? ZONE_TONE[severityTone(shown)].hex : "var(--color-line)",
                opacity: shown && v === null ? 0.35 : 1,
              }} />
            </div>
          );
        })}
      </div>
      <div className="mt-1 flex justify-between text-[10px] text-ink-3"><span>{fmtShort(days[0])}</span><span>Today</span></div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={onUpdate}>Update</Button>
        {e.status === "active" && <Button size="sm" variant="ghost" onClick={() => onStatus("recovering")}>Mark recovering</Button>}
        <Button size="sm" variant="ghost" onClick={() => onStatus("resolved")}>Mark resolved</Button>
      </div>
    </div>
  );
}
