"use client";
import { RotateCcw } from "@/components/ui/icons";
import { CoachChat } from "@/components/coach/coach-chat";
import { useCoach } from "@/components/coach/coach-provider";
import { prefs } from "@/lib/prefs";
import { useStore } from "@/lib/store";

export default function CoachPage() {
  const { messages, reset } = useCoach();
  const allowed = useStore((s) => prefs(s.profile).coachAllowed);
  if (!allowed) return (
    <div className="mx-auto max-w-md pt-10 text-center">
      <h1 className="display text-[34px] leading-tight">Coach is off</h1>
      <p className="mt-3 text-[15px] text-ink-2">A parent or guardian can turn on the AI coach in Profile. Until then, talk to your coach or physio about training and injuries.</p>
    </div>
  );
  return (
    <div className="mx-auto flex h-[calc(100dvh-170px)] max-w-[760px] flex-col md:h-[calc(100dvh-104px)]">
      <header className="flex items-end justify-between gap-4 pb-4">
        <div>
          <h1 className="display text-[44px] leading-none sm:text-[52px]">Coach</h1>
          <p className="mt-2 text-[15px] text-ink-2">Talk or type after training. I&apos;ll log it and spot the patterns.</p>
        </div>
        {messages.length > 0 && (
          <button onClick={reset} className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[13px] text-ink-2 hover:text-ink"><RotateCcw className="size-3.5" />New chat</button>
        )}
      </header>
      <CoachChat />
    </div>
  );
}
