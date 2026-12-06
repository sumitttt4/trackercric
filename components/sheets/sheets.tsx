"use client";
import { useUI } from "@/lib/ui";
import { AlarmSheet } from "./alarm-sheet";
import { CheckinSheet } from "./checkin-sheet";
import { NoteSheet } from "./note-sheet";
import { PainSheet } from "./pain-sheet";
import { ProfileSheet } from "./profile-sheet";
import { SessionSheet } from "./session-sheet";

export function Sheets() {
  const sheet = useUI((s) => s.sheet);
  const close = useUI((s) => s.close);
  return (
    <>
      <CheckinSheet open={sheet === "checkin"} onClose={close} />
      <SessionSheet open={sheet === "session"} onClose={close} />
      <PainSheet open={sheet === "pain"} onClose={close} />
      <NoteSheet open={sheet === "note"} onClose={close} />
      <ProfileSheet open={sheet === "profile"} onClose={close} />
      <AlarmSheet open={sheet === "alarm"} onClose={close} />
    </>
  );
}
