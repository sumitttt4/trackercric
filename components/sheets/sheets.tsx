"use client";
import { useUI } from "@/lib/ui";
import { BlockSheet } from "./block-sheet";
import { GoalSheet } from "./goal-sheet";
import { CheckinSheet } from "./checkin-sheet";
import { QuickCheckinSheet } from "./quick-checkin-sheet";
import { prefs } from "@/lib/prefs";
import { useStore } from "@/lib/store";
import { NoteSheet } from "./note-sheet";
import { PainSheet } from "./pain-sheet";
import { ProfileSheet } from "./profile-sheet";
import { SessionSheet } from "./session-sheet";

export function Sheets() {
  const sheet = useUI((s) => s.sheet);
  const close = useUI((s) => s.close);
  const simple = useStore((s) => prefs(s.profile).simple);
  return (
    <>
      {simple ? <QuickCheckinSheet open={sheet === "checkin"} onClose={close} /> : <CheckinSheet open={sheet === "checkin"} onClose={close} />}
      <SessionSheet open={sheet === "session"} onClose={close} />
      <PainSheet open={sheet === "pain"} onClose={close} />
      <NoteSheet open={sheet === "note"} onClose={close} />
      <ProfileSheet open={sheet === "profile"} onClose={close} />
      <BlockSheet open={sheet === "block"} onClose={close} />
      <GoalSheet open={sheet === "goal"} onClose={close} />
    </>
  );
}
