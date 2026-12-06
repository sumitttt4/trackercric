"use client";
import { ArrowLeft, Printer } from "@/components/ui/icons";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Wordmark } from "@/components/shell/shell";
import { fmtLong, fmtShort, today } from "@/lib/dates";
import { useBilling, usePlan } from "@/lib/billing";
import { physioBrief } from "@/lib/insights";
import { useDataset, useStore } from "@/lib/store";

/** One-page printable hand-off for a sports physiotherapist. */
export default function ReportPage() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    void useStore.getState().init();
    void useBilling.getState().load();
    if (useStore.persist.hasHydrated()) setReady(true);
    return useStore.persist.onFinishHydration(() => setReady(true));
  }, []);
  const data = useDataset();
  const plan = usePlan();
  const t = today();
  const b = useMemo(() => physioBrief(data, t), [data, t]);
  if (!ready) return null;
  if (!plan.pro) {
    return (
      <div className="mx-auto max-w-[560px] px-6 py-24 text-center">
        <h1 className="display text-[34px] leading-tight">The physio report is on Pro</h1>
        <p className="mt-3 text-[15px] text-ink-2">It turns your pain log, sleep and load into one page your physio can read in a minute. Your logs stay free on Basic.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/body" className="inline-flex h-11 items-center rounded-full border border-line px-5 text-[14px] font-semibold">Back to body map</Link>
          <Link href="/pricing" className="inline-flex h-11 items-center rounded-full bg-ink px-5 text-[14px] font-semibold text-on-ink">See Pro</Link>
        </div>
      </div>
    );
  }
  const maxLoad = Math.max(1, ...b.weekly_load_au.map((w) => w.load));

  return (
    <div className="min-h-dvh bg-canvas print:bg-white">
      <div className="no-print mx-auto flex max-w-[800px] items-center justify-between px-6 py-5">
        <Link href="/body" className="flex items-center gap-2 text-sm text-ink-2 hover:text-ink"><ArrowLeft className="size-4" />Back to body map</Link>
        <button onClick={() => window.print()} className="inline-flex h-10 items-center gap-2 rounded-full bg-accent px-4 text-sm font-medium text-white hover:bg-accent-deep">
          <Printer className="size-4" />Print or save as PDF
        </button>
      </div>

      <article className="mx-auto mb-12 paper max-w-[800px] bg-white px-10 py-10 text-[13px] leading-relaxed shadow-[0_1px_0_var(--color-line),0_20px_60px_-30px_rgba(20,20,19,0.25)] print:mb-0 print:max-w-none print:px-0 print:py-0 print:shadow-none sm:rounded-[6px]">
        <header className="flex items-start justify-between border-b border-ink pb-4">
          <div>
            <h1 className="display text-[34px] leading-none">Physio summary</h1>
            <p className="mt-2 text-ink-2">{b.athlete}, {b.sport}. Period {b.period}. Prepared {fmtLong(t)}.</p>
          </div>
          <Wordmark className="scale-75 origin-top-right" />
        </header>

        <section className="mt-6">
          <h2 className="text-[14px] font-semibold">Pain episodes</h2>
          {b.pain_episodes.length === 0 ? <p className="mt-1 text-ink-2">No pain logged in this period.</p> : (
            <table className="mt-2 w-full border-collapse text-left">
              <thead className="text-ink-2">
                <tr className="border-b border-line"><th className="py-1.5 font-normal">Region</th><th className="font-normal">Type</th><th className="font-normal">Status</th><th className="font-normal">Started</th><th className="text-right font-normal">Days</th><th className="text-right font-normal">Now</th><th className="text-right font-normal">Peak</th></tr>
              </thead>
              <tbody className="num">
                {b.pain_episodes.map((e) => (
                  <tr key={e.region} className="border-b border-line align-top [&>td]:py-2">
                    <td className="font-sans font-medium">{e.region}{e.physio_flag && <div className="font-sans text-[11px] font-normal text-stop">Flag: {e.physio_flag}</div>}</td>
                    <td className="font-sans">{e.type}</td>
                    <td className="font-sans">{e.status}{e.escalating ? ", worsening" : ""}</td>
                    <td>{fmtShort(e.started)}</td>
                    <td className="text-right">{e.duration_days}</td>
                    <td className="text-right">{e.current_severity}/10</td>
                    <td className="text-right">{e.peak_severity}/10</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {b.pain_episodes.some((e) => e.triggers.length) && (
            <div className="mt-3">
              <div className="text-ink-2">Reported triggers</div>
              <ul className="mt-1 list-disc pl-5">
                {b.pain_episodes.flatMap((e) => e.triggers.map((tr) => <li key={e.region + tr}><span className="font-medium">{e.region}:</span> {tr}</li>))}
              </ul>
            </div>
          )}
        </section>

        <section className="mt-6 grid grid-cols-2 gap-8">
          <div>
            <h2 className="text-[14px] font-semibold">Training load (sRPE) and ACWR</h2>
            <div className="mt-2 space-y-1.5">
              {b.weekly_load_au.map((w) => (
                <div key={w.week_ending} className="grid grid-cols-[72px_1fr_64px_40px] items-center gap-2">
                  <span className="text-ink-2">w/e {fmtShort(w.week_ending)}</span>
                  <div className="h-2.5 bg-card-warm"><div className="h-full bg-ink" style={{ width: `${(w.load / maxLoad) * 100}%` }} /></div>
                  <span className="num text-right">{w.load} AU</span>
                  <span className="num text-right text-ink-2">{w.acwr?.toFixed(2) ?? "–"}</span>
                </div>
              ))}
            </div>
            <p className="mt-2 text-ink-2">Current ACWR <span className="num text-ink">{b.current_acwr?.toFixed(2) ?? "n/a"}</span>. {b.acwr_spike_days} of the last 30 days above 1.3. {b.days_since_last_rest} days since a full rest day.</p>
          </div>
          <div>
            <h2 className="text-[14px] font-semibold">Recovery (Hooper, 30-day average)</h2>
            <dl className="num mt-2 grid grid-cols-2 gap-y-1">
              <dt className="font-sans text-ink-2">Total (4–28)</dt><dd className="text-right">{b.hooper_30d_avg.total ?? "–"}</dd>
              <dt className="font-sans text-ink-2">Sleep quality</dt><dd className="text-right">{b.hooper_30d_avg.sleep_quality ?? "–"}</dd>
              <dt className="font-sans text-ink-2">Stress</dt><dd className="text-right">{b.hooper_30d_avg.stress ?? "–"}</dd>
              <dt className="font-sans text-ink-2">Fatigue</dt><dd className="text-right">{b.hooper_30d_avg.fatigue ?? "–"}</dd>
              <dt className="font-sans text-ink-2">Soreness</dt><dd className="text-right">{b.hooper_30d_avg.soreness ?? "–"}</dd>
            </dl>
            <p className="mt-2 text-ink-2">{b.hooper_flagged ? "Hooper score currently flagged (more than 20% above baseline for 2+ days)." : "Hooper score within 20% of the athlete's 14-day baseline."}</p>
          </div>
        </section>

        {b.context_notes.length > 0 && (
          <section className="mt-6">
            <h2 className="text-[14px] font-semibold">Context from the athlete&apos;s journal</h2>
            <ul className="mt-1 list-disc pl-5">{b.context_notes.map((n) => <li key={n}>{n}</li>)}</ul>
          </section>
        )}

        <footer className="mt-8 border-t border-line pt-3 text-[11px] text-ink-2">
          Self-reported data from Cadence. Load = session minutes × RPE (Foster). ACWR = 7-day load ÷ 28-day weekly average. This summary records patterns and is not a diagnosis.
        </footer>
      </article>
    </div>
  );
}
