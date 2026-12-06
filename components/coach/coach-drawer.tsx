"use client";
import { Maximize2 } from "@/components/ui/icons";
import Link from "next/link";
import { Sheet } from "@/components/ui/sheet";
import { useUI } from "@/lib/ui";
import { CoachChat } from "./coach-chat";

export function CoachDrawer() {
  const open = useUI((s) => s.coachOpen);
  const setOpen = useUI((s) => s.setCoach);
  return (
    <Sheet open={open} onClose={() => setOpen(false)} title="Coach" description="Knows your check-ins, load, habits and pain log." wide>
      <div className="flex h-[min(70dvh,720px)] flex-col md:h-[calc(100dvh-150px)]">
        <CoachChat compact />
        <Link href="/coach" onClick={() => setOpen(false)} className="mt-2 hidden items-center justify-center gap-1.5 py-1 text-xs text-ink-2 hover:text-ink md:flex">
          <Maximize2 className="size-3" /> Open full screen
        </Link>
      </div>
    </Sheet>
  );
}
