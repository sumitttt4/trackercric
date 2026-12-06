"use client";
import { Mascot } from "@/components/mascot";
import { motion } from "framer-motion";
import { Plus } from "@/components/ui/icons";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/controls";
import { SPRING, cn } from "@/lib/cn";
import { upcomingAlarm } from "@/lib/reminders";
import { useStore } from "@/lib/store";
import { fmtIn, fmtTime, repeatLabel } from "@/lib/time";
import { useUI } from "@/lib/ui";

/** Re-render every 30 s so "in 2 h 10 min" stays current. */
export function useNow(ms = 30_000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const id = setInterval(() => setNow(new Date()), ms); return () => clearInterval(id); }, [ms]);
  return now;
}

export function AlarmList() {
  const alarms = useStore((s) => s.alarms);
  const update = useStore((s) => s.updateAlarm);
  const open = useUI((s) => s.open);
  const now = useNow();
  const next = upcomingAlarm(alarms, now);
  const sorted = [...alarms].sort((a, b) => a.time.localeCompare(b.time));

  return (
    <div>
      <p className="text-[13px] text-ink-2">
        {next ? <>Next: <span className="font-semibold text-ink">{next.a.label}</span> {fmtIn(next.at.getTime() - now.getTime())}</> : "No alarms on"}
      </p>
      {alarms.length === 0 && (
        <div className="flex flex-col items-center py-6 text-center">
          <Mascot pose="rest" size={104} />
          <p className="mt-2 text-sm text-ink-2">No alarms yet. Set one for your wake-up or training.</p>
        </div>
      )}
      <ul className="mt-3 space-y-2">
        {sorted.map((a) => {
          const snoozed = a.snooze_until && new Date(a.snooze_until) > now;
          return (
            <motion.li layout transition={SPRING} key={a.id}
              className={cn("flex items-center gap-3 rounded-[16px] border border-line bg-card px-4 py-3 transition-opacity", !a.enabled && "opacity-55")}>
              <button onClick={() => open("alarm", { alarmId: a.id })} className="min-w-0 flex-1 text-left" aria-label={`Edit ${a.label} alarm`}>
                <div className="num display text-[30px] leading-none">{fmtTime(a.time)}</div>
                <div className="mt-1.5 truncate text-[13px] text-ink-2">
                  <span className="font-semibold text-ink">{a.label}</span>, {repeatLabel(a.days)}
                  {snoozed && <span className="text-accent">, snoozed to {new Date(a.snooze_until!).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</span>}
                </div>
              </button>
              <Switch checked={a.enabled} label={`${a.label} alarm`} onChange={(v) => update(a.id, { enabled: v, snooze_until: null })} />
            </motion.li>
          );
        })}
      </ul>
      <Button variant="outline" className="mt-3 w-full" onClick={() => open("alarm", { alarmId: null })}><Plus className="size-4" />Add alarm</Button>
    </div>
  );
}
