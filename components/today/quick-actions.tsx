"use client";
import { motion } from "framer-motion";
import { Activity, HeartPulse, Sunrise } from "@/components/ui/icons";
import { SPRING, cn } from "@/lib/cn";
import { today } from "@/lib/dates";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/ui";

export function QuickActions() {
  const open = useUI((s) => s.open);
  const checkedIn = useStore((s) => s.checkins.some((c) => c.date === today()));
  const sessions = useStore((s) => s.sessions);
  const sessionsToday = sessions.filter((x) => x.date === today());
  const load = sessionsToday.reduce((s, x) => s + x.load_au, 0);

  return (
    <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
      <Tile primary={!checkedIn} onClick={() => open("checkin")} icon={Sunrise}
        title={checkedIn ? "Checked in" : "Morning check-in"} meta={checkedIn ? "Tap to edit" : "30 seconds"} />
      <Tile onClick={() => open("session")} icon={Activity}
        title="Log session" meta={sessionsToday.length ? `${load} AU today` : "15 seconds"} />
      <Tile onClick={() => open("note")} icon={HeartPulse} title="Pain or note" meta="Anything that matters" />
    </div>
  );
}

function Tile({ icon: Icon, title, meta, onClick, primary }: { icon: typeof Activity; title: string; meta: string; onClick: () => void; primary?: boolean }) {
  return (
    <motion.button onClick={onClick} whileTap={{ scale: 0.97 }} transition={SPRING}
      className={cn("flex min-h-[112px] flex-col justify-between rounded-[16px] border p-3.5 text-left transition-colors sm:p-4",
        primary ? "border-accent bg-accent text-white" : "border-line bg-card hover:border-line-strong")}>
      <Icon className={cn("size-5", primary ? "text-white" : "text-ink")} strokeWidth={1.8} />
      <span>
        <span className="block text-[14px] font-semibold leading-tight sm:text-[15px]">{title}</span>
        <span className={cn("mt-1 block text-[12px]", primary ? "text-white/80" : "text-ink-2")}>{meta}</span>
      </span>
    </motion.button>
  );
}
