"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Chips, Scale, TextField } from "@/components/ui/controls";
import { Sheet } from "@/components/ui/sheet";
import { today } from "@/lib/dates";
import { acwr } from "@/lib/science";
import { useStore } from "@/lib/store";
import { prefs } from "@/lib/prefs";
import { useUI } from "@/lib/ui";

const SIMPLE_TYPES = ["Practice", "Match", "Gym", "Running", "Skills", "Other"];
const TYPES = ["Nets: bowling", "Nets: batting", "Strength", "Turf sprints", "Fielding drills", "Match", "Recovery"];
const RPE_WORDS = ["", "Rest", "Very easy", "Easy", "Moderate", "Somewhat hard", "Hard", "Hard", "Very hard", "Very hard", "Maximal"];
const rpeTone = (v: number) => (v <= 3 ? "var(--color-go)" : v <= 6 ? "var(--color-ink)" : v <= 8 ? "var(--color-watch)" : "var(--color-stop)");

export function SessionSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const log = useStore((s) => s.logSession);
  const sessions = useStore((s) => s.sessions);
  const notify = useUI((s) => s.notify);
  const simple = useStore((s) => prefs(s.profile).simple);
  const [type, setType] = useState<string>(simple ? "Practice" : "Nets: bowling");
  const [custom, setCustom] = useState("");
  const [minutes, setMinutes] = useState("60");
  const [rpe, setRpe] = useState(6);
  const [notes, setNotes] = useState("");

  const dur = Math.max(0, parseInt(minutes) || 0);
  const load = dur * rpe;
  const now = acwr(sessions, today());
  const after = now.chronic > 0 ? (now.acute + load) / ((now.chronic * 4 + load) / 4) : null;

  if (simple) return (
    <Sheet open={open} onClose={onClose} title="Log training" description="What, how long, how hard.">
      <Chips label="What did you do?" value={custom ? null : type} onChange={(t) => { setType(t); setCustom(""); }} options={SIMPLE_TYPES.map((t) => ({ value: t, label: t }))} />
      <TextField label="Or name it" placeholder="e.g. Football, Swim" value={custom} onChange={(e) => setCustom(e.target.value)} />
      <Chips label="How long?" value={minutes} onChange={setMinutes} options={["30", "45", "60", "90", "120"].map((m) => ({ value: m, label: `${m} min` }))} />
      <Scale label={`How hard? ${rpe}/10, ${RPE_WORDS[rpe].toLowerCase()}`} value={rpe} onChange={setRpe} min={1} max={10} low="Very easy" high="Flat out" tone={rpeTone} />
      <Button size="lg" className="mt-5 w-full" disabled={!dur} onClick={() => {
        log({ session_type: custom.trim() || type, duration_minutes: dur, rpe, notes: null });
        notify("Training saved");
        onClose();
      }}>Save training</Button>
    </Sheet>
  );

  return (
    <Sheet open={open} onClose={onClose} title="Log a session" description="Duration × effort gives your session load.">
      <Chips label="Session" value={custom ? null : type} onChange={(t) => { setType(t); setCustom(""); }} options={TYPES.map((t) => ({ value: t, label: t }))} />
      <TextField label="Or name it" placeholder="e.g. Football, Swim" value={custom} onChange={(e) => setCustom(e.target.value)} />
      <TextField label="Duration (minutes)" inputMode="numeric" value={minutes} onChange={(e) => setMinutes(e.target.value.replace(/\D/g, ""))} />
      <Scale label={`Effort (RPE): ${RPE_WORDS[rpe]}`} value={rpe} onChange={setRpe} min={1} max={10} low="Very easy" high="Maximal" tone={rpeTone} />
      <TextField label="Notes" placeholder="Optional" value={notes} onChange={(e) => setNotes(e.target.value)} />

      <div className="mt-3 grid grid-cols-2 divide-x divide-line rounded-[14px] border border-line bg-card-warm">
        <div className="px-4 py-3.5">
          <div className="text-[13px] text-ink-2">Session load</div>
          <div className="num mt-1 text-[28px] leading-none">{load}<span className="ml-1 text-sm text-ink-3">AU</span></div>
        </div>
        <div className="px-4 py-3.5">
          <div className="text-[13px] text-ink-2">Workload ratio after</div>
          <div className="num mt-1 text-[28px] leading-none" style={{ color: after && after > 1.5 ? "var(--color-stop)" : after && after > 1.3 ? "var(--color-watch)" : undefined }}>
            {after ? after.toFixed(2) : "n/a"}
          </div>
        </div>
      </div>

      <Button size="lg" className="mt-5 w-full" disabled={!dur} onClick={() => {
        log({ session_type: custom.trim() || type, duration_minutes: dur, rpe, notes: notes.trim() || null });
        notify(`Session saved: ${load} AU`);
        setNotes("");
        onClose();
      }}>
        Save session
      </Button>
    </Sheet>
  );
}
