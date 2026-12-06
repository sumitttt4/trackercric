"use client";
import { useEffect, useMemo, useState } from "react";
import { today } from "@/lib/dates";
import { athleteSnapshot, morningBrief } from "@/lib/insights";
import { useDataset } from "@/lib/store";
import { useUI } from "@/lib/ui";
import { usePlan } from "@/lib/billing";
import { authHeaders } from "@/lib/supabase";
import { api } from "@/lib/api";

export function MorningBrief() {
  const data = useDataset();
  const setCoach = useUI((s) => s.setCoach);
  const t = today();
  const draft = useMemo(() => morningBrief(data, t), [data, t]);
  const [ai, setAi] = useState<string | null>(null);
  const { pro } = usePlan();

  // Pro: ask the model to rewrite the computed brief once a day when a key is configured.
  useEffect(() => {
    if (!pro) return;
    const key = `cadence-brief-${t}`;
    const cached = sessionStorage.getItem(key);
    if (cached) return setAi(cached);
    const ctl = new AbortController();
    authHeaders().then((auth) => fetch(api("/api/brief"), {
      method: "POST", signal: ctl.signal, headers: { "content-type": "application/json", ...auth },
      body: JSON.stringify({ draft, snapshot: athleteSnapshot(data, t, 3) }),
    })).then((r) => (r.ok ? r.json() : null)).then((j) => {
      if (j?.brief) { sessionStorage.setItem(key, j.brief); setAi(j.brief); }
    }).catch(() => {});
    return () => ctl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t, pro]);

  return (
    <section className="relative overflow-hidden rounded-[20px] bg-ink p-5 text-on-ink sm:p-6">
      <div className="flex items-center gap-2.5 text-[13px] text-on-ink/60">
        <span className="ai-pulse grid size-2 place-items-center"><span className="relative size-2 rounded-full bg-accent" /></span>
        Morning brief
      </div>
      <p className="mt-3 max-w-[60ch] text-[17px] leading-relaxed text-on-ink">{ai ?? draft}</p>
      <button onClick={() => setCoach(true)} className="mt-4 text-[13px] text-on-ink/60 underline-offset-4 hover:text-on-ink hover:underline">
        Ask a follow-up
      </button>
    </section>
  );
}
