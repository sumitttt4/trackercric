"use client";
import { motion } from "framer-motion";
import { useEffect, useMemo, useRef } from "react";
import { HabitCheck } from "@/components/today/habit-stack";
import { Bell, Plus } from "@/components/ui/icons";
import { SPRING, cn } from "@/lib/cn";
import { today } from "@/lib/dates";
import { CATEGORY, TIMELINE_END, TIMELINE_START, blocksOn, type PlacedBlock } from "@/lib/schedule";
import { useStore } from "@/lib/store";
import { fmtTime, nowMinutes, toMinutes } from "@/lib/time";
import { useUI } from "@/lib/ui";
import { useNow } from "@/lib/use-now";

const HOUR = 64; // px per hour
const START = TIMELINE_START * 60;
const END = TIMELINE_END * 60;
const y = (min: number) => ((Math.min(Math.max(min, START), END) - START) / 60) * HOUR;

/** Side-by-side lanes for blocks that overlap in time. */
function layout(list: PlacedBlock[]) {
  const out: Array<{ p: PlacedBlock; lane: number; lanes: number }> = [];
  let group: typeof out = [];
  let groupEnd = -1;
  const flush = () => { const n = Math.max(...group.map((g) => g.lane)) + 1; group.forEach((g) => (g.lanes = n)); out.push(...group); group = []; };
  for (const p of list) {
    const s = toMinutes(p.start);
    const e = s + Math.max(p.block.duration_minutes, 25);
    if (group.length && s >= groupEnd) flush();
    const used = new Set(group.filter((g) => toMinutes(g.p.start) + Math.max(g.p.block.duration_minutes, 25) > s).map((g) => g.lane));
    let lane = 0; while (used.has(lane)) lane++;
    group.push({ p, lane, lanes: 1 });
    groupEnd = Math.max(groupEnd, e);
  }
  if (group.length) flush();
  return out;
}

export function DayTimeline({ date, height = 620 }: { date: string; height?: number }) {
  const blocks = useStore((s) => s.blocks);
  const logs = useStore((s) => s.blockLogs);
  const complete = useStore((s) => s.completeBlock);
  const open = useUI((s) => s.open);
  const now = useNow(30_000);
  const isToday = date === today();
  const nowMin = nowMinutes(now);
  const scroller = useRef<HTMLDivElement>(null);
  const placed = useMemo(() => layout(blocksOn(blocks, logs, date)), [blocks, logs, date]);

  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = isToday ? Math.max(0, y(nowMin) - 90) : y(6 * 60) - 10;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  const addAt = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const min = START + Math.floor(((e.clientY - rect.top) / HOUR) * 2) * 30; // snap to half hours
    open("block", { blockStart: `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}` });
  };

  const hours = Array.from({ length: TIMELINE_END - TIMELINE_START + 1 }, (_, i) => TIMELINE_START + i);

  return (
    <div ref={scroller} className="scrollbar-none relative overflow-y-auto overscroll-contain rounded-[16px]" style={{ height }} aria-label="Day timeline">
      <div className="relative" style={{ height: y(END) + 16 }}>
        {hours.map((h) => (
          <div key={h} className="pointer-events-none absolute inset-x-0 flex items-start" style={{ top: y(h * 60) }}>
            <span className="num w-12 -translate-y-1/2 pr-2 text-right text-[11px] text-ink-3">{fmtTime(`${String(h).padStart(2, "0")}:00`).replace(":00", "")}</span>
            <span className="h-px flex-1 bg-line" />
          </div>
        ))}

        <div className="absolute inset-y-0 left-12 right-0 cursor-copy" onClick={addAt} role="presentation">
          {placed.map(({ p, lane, lanes }) => {
            const s = toMinutes(p.start);
            const h = Math.max((p.block.duration_minutes / 60) * HOUR, 34);
            const hex = CATEGORY[p.category].hex;
            const done = p.status === "completed";
            const past = isToday && s + p.block.duration_minutes < nowMin && !done;
            return (
              <motion.div layout transition={SPRING} key={p.block.id}
                className={cn("absolute overflow-hidden rounded-[12px] border px-3 text-left", past && "opacity-60")}
                style={{
                  top: y(s) + 1, height: h - 2, left: `calc(${(lane / lanes) * 100}% + 4px)`, width: `calc(${100 / lanes}% - 8px)`,
                  background: `color-mix(in srgb, ${hex} ${done ? 7 : 13}%, var(--color-card))`, borderColor: `color-mix(in srgb, ${hex} 22%, var(--color-line))`,
                }}>
                <div className={cn("flex h-full gap-2", h < 52 ? "items-center" : "items-start pt-2")}>
                  <button onClick={() => open("block", { blockId: p.block.id })} className="min-w-0 flex-1 text-left" aria-label={`Edit ${p.title}`}>
                    <div className="flex min-w-0 items-center gap-2">
                      <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: hex }} />
                      <span className={cn("truncate text-[13px] font-semibold leading-tight", done && "text-ink-3 line-through")}>{p.title}</span>
                      {h < 52 && <span className="num shrink-0 text-[11px] text-ink-2">{fmtTime(p.start)}</span>}
                      {h < 52 && p.adapted && <span className="shrink-0 text-[11px] font-semibold" style={{ color: hex }}>Adapted</span>}
                    </div>
                    {h >= 52 && (
                      <div className="mt-0.5 flex items-center gap-1.5 pl-4 text-[11px] text-ink-2">
                        <span className="num">{fmtTime(p.start)}</span>
                        {p.block.duration_minutes >= 15 && <span className="num">· {p.block.duration_minutes} min</span>}
                        {p.adapted && <span className="rounded-full bg-card px-1.5 font-semibold" style={{ color: hex }}>Adapted</span>}
                      </div>
                    )}
                  </button>
                  {p.block.alarm_enabled && !done && <Bell className="mt-0.5 size-3.5 shrink-0 text-ink-3" aria-label="Alarm on" />}
                  {isToday && <HabitCheck done={done} onToggle={() => complete(p.block.id, date, !done)} label={`${p.title} done`} size="sm" />}
                </div>
              </motion.div>
            );
          })}
        </div>

        {isToday && nowMin >= START && nowMin <= END && (
          <div className="pointer-events-none absolute left-9 right-0 z-10 flex items-center" style={{ top: y(nowMin) }}>
            <span className="size-2.5 -translate-x-1/2 rounded-full bg-accent ring-4 ring-accent/20" />
            <span className="h-[2px] flex-1 bg-accent" />
          </div>
        )}
      </div>
      <button onClick={() => open("block", { blockStart: isToday ? `${String(Math.min(22, Math.floor(nowMin / 60) + 1)).padStart(2, "0")}:00` : "07:00" })}
        className="sticky bottom-3 float-right mr-3 flex h-11 items-center gap-2 rounded-full bg-ink px-4 text-[14px] font-semibold text-on-ink shadow-lg">
        <Plus className="size-4" />Add block
      </button>
    </div>
  );
}
