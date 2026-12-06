"use client";
import { useMemo, useState } from "react";
import { Mascot } from "@/components/mascot";
import { useReadiness } from "@/components/today/readiness-card";
import { today } from "@/lib/dates";
import { adaptPlan, blocksOn } from "@/lib/schedule";
import { useStore } from "@/lib/store";
import { useNow } from "@/lib/use-now";

/** Amber or red morning: offer to turn the training still ahead today into recovery. */
export function AdaptDay({ compact = false }: { compact?: boolean }) {
  const r = useReadiness();
  const blocks = useStore((s) => s.blocks);
  const logs = useStore((s) => s.blockLogs);
  const adaptDay = useStore((s) => s.adaptDay);
  const now = useNow(60_000);
  const [done, setDone] = useState(0);
  const t = today();
  const adjustments = useMemo(() => adaptPlan(blocksOn(blocks, logs, t), r.zone, now), [blocks, logs, t, r.zone, now]);

  if (done) return (
    <div className="panel flex items-center gap-3 p-4 text-[14px]">
      <Mascot pose="rest" size={44} />
      <p><b>Day adapted.</b> {done} training {done === 1 ? "block is" : "blocks are"} now recovery. Tomorrow runs as planned.</p>
    </div>
  );
  if (!adjustments.length) return null;

  const red = r.zone === "red";
  return (
    <div className="panel flex flex-col gap-3 p-4 sm:flex-row sm:items-center" style={{ borderColor: red ? "var(--color-stop)" : "var(--color-watch)" }}>
      <Mascot pose="stretch" size={compact ? 44 : 56} />
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-semibold">{red ? "Your body is asking for a lighter day." : "Readiness is down today."}</p>
        <p className="mt-0.5 text-[13px] text-ink-2">
          Swap {adjustments.length} training {adjustments.length === 1 ? "block" : "blocks"} for {red ? "a recovery walk and mobility" : "mobility and light skills"}. Your alarms move with them.
        </p>
      </div>
      <button onClick={() => setDone(adaptDay(adjustments, t))}
        className="h-10 shrink-0 rounded-full bg-ink px-4 text-[14px] font-semibold text-on-ink">Adapt my day</button>
    </div>
  );
}
