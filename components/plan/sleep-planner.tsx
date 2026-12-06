"use client";
import { Moon } from "@/components/ui/icons";
import { windDown } from "@/lib/schedule";
import { useStore } from "@/lib/store";
import { fmtTime } from "@/lib/time";

const HOURS = [7, 7.5, 8, 8.5, 9, 9.5, 10];

/** Wake time + sleep target → lights-out, with the wind-down block kept 45 minutes before it. */
export function SleepPlanner() {
  const profile = useStore((s) => s.profile);
  const blocks = useStore((s) => s.blocks);
  const updateProfile = useStore((s) => s.updateProfile);
  const addBlock = useStore((s) => s.addBlock);
  const updateBlock = useStore((s) => s.updateBlock);
  const wake = profile.wake_time ?? "06:00";
  const hours = profile.sleep_target_hours ?? 8;
  const { lightsOut, windDown: wind } = windDown(wake, hours);
  const block = blocks.find((b) => b.category === "sleep");
  const wakeBlock = blocks.find((b) => b.category === "wake");

  const apply = (w: string, h: number) => {
    updateProfile({ wake_time: w, sleep_target_hours: h });
    const t = windDown(w, h).windDown;
    if (block) updateBlock(block.id, { start_time: t });
    else addBlock({ title: "Wind-down: screens off", category: "sleep", start_time: t, duration_minutes: 45 });
    if (wakeBlock) updateBlock(wakeBlock.id, { start_time: w });
  };

  return (
    <section className="panel min-w-0 p-5">
      <div className="flex items-center gap-2">
        <Moon className="size-[18px] text-[#5865C9]" strokeWidth={1.8} />
        <h2 className="text-[17px] font-bold">Sleep</h2>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <label className="block">
          <span className="text-[12px] font-medium text-ink-2">Wake at</span>
          <input type="time" value={wake} onChange={(e) => e.target.value && apply(e.target.value, hours)}
            className="num mt-1 h-11 w-full rounded-[12px] border border-line bg-card px-3 text-[15px] font-semibold" />
        </label>
        <label className="block">
          <span className="text-[12px] font-medium text-ink-2">Sleep target</span>
          <select value={hours} onChange={(e) => apply(wake, Number(e.target.value))}
            className="num mt-1 h-11 w-full rounded-[12px] border border-line bg-card px-3 text-[15px] font-semibold">
            {HOURS.map((h) => <option key={h} value={h}>{h} hours</option>)}
          </select>
        </label>
      </div>
      <p className="mt-4 text-[14px] leading-relaxed text-ink-2">
        Lights out at <b className="num text-ink">{fmtTime(lightsOut)}</b>. Wind-down alarm at <b className="num text-ink">{fmtTime(wind)}</b>
        {block ? "." : ", added to your day."}
      </p>
    </section>
  );
}
