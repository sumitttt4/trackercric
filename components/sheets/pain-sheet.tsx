"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Chips, Scale, TextField } from "@/components/ui/controls";
import { Sheet } from "@/components/ui/sheet";
import { today } from "@/lib/dates";
import { BODY_PARTS, bodyPartLabel, needsPhysio, openEpisodes } from "@/lib/science";
import { useStore } from "@/lib/store";
import type { PainStatus, PainType, Side } from "@/lib/types";
import { useUI } from "@/lib/ui";

const SIDED = new Set(["shoulder", "biceps", "triceps", "forearm", "elbow", "wrist", "hand", "hip", "glute", "groin", "quad", "hamstring", "knee", "calf", "shin", "achilles", "ankle", "foot", "oblique"]);
const sevTone = (v: number) => (v >= 6 ? "var(--color-stop)" : v >= 4 ? "var(--color-watch)" : "var(--color-go)");

export function PainSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const preset = useUI((s) => s.painPart);
  const notify = useUI((s) => s.notify);
  const log = useStore((s) => s.logPain);
  const painLogs = useStore((s) => s.pain);
  const [base, setBase] = useState("hamstring");
  const [side, setSide] = useState<Side>("left");
  const [type, setType] = useState<PainType>("tightness");
  const [sev, setSev] = useState(3);
  const [trigger, setTrigger] = useState("");
  const [status, setStatus] = useState<PainStatus>("active");

  useEffect(() => {
    if (!open || !preset) return;
    const m = preset.match(/^(left|right)_(.+)$/);
    setBase(m ? m[2] : preset);
    setSide(m ? (m[1] as Side) : "center");
    const last = openEpisodes(painLogs, today()).find((e) => e.body_part === preset)?.latest;
    if (last) { setType(last.pain_type); setSev(last.severity); setStatus(last.status); }
    else { setSev(3); setStatus("active"); }
    setTrigger("");
  }, [open, preset, painLogs]);

  const sided = SIDED.has(base);
  const body_part = sided && side !== "center" ? `${side}_${base}` : base;
  const ongoing = openEpisodes(painLogs, today()).find((e) => e.body_part === body_part);
  const willFlag = sev >= 6 || (ongoing && status === "active" && ongoing.days > 5);

  return (
    <Sheet open={open} onClose={onClose} title={preset ? bodyPartLabel(body_part) : "Log pain"} description={ongoing ? `Ongoing for ${ongoing.days} day${ongoing.days > 1 ? "s" : ""}, peak ${ongoing.peak}/10` : "Track a niggle early so you can spot patterns."}>
      {!preset && (
        <label className="block py-3">
          <span className="text-[15px] font-medium">Region</span>
          <select value={base} onChange={(e) => setBase(e.target.value)} className="mt-2 h-11 w-full rounded-[12px] border border-line bg-card px-3 text-[15px] outline-none focus:border-ink">
            {Object.entries(BODY_PARTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
      )}
      {sided && (
        <Chips label="Side" value={side} onChange={setSide} options={[{ value: "left", label: "Left" }, { value: "right", label: "Right" }]} />
      )}
      <Chips label="Pain type" value={type} onChange={setType} options={[
        { value: "sharp", label: "Sharp" }, { value: "dull", label: "Dull" }, { value: "tightness", label: "Tightness" },
        { value: "stiffness", label: "Stiffness" }, { value: "ache", label: "Ache" },
      ]} />
      <Scale label="Severity" value={sev} onChange={setSev} min={1} max={10} low="Barely there" high="Can't train" tone={sevTone} />
      <TextField label="Trigger" placeholder="e.g. follow-through on the last over" value={trigger} onChange={(e) => setTrigger(e.target.value)} />
      <Chips label="Status" value={status} onChange={setStatus} options={[
        { value: "active", label: "Active" }, { value: "recovering", label: "Recovering" }, { value: "resolved", label: "Resolved" },
      ]} />

      <AnimatePresence>
        {willFlag && (
          <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden rounded-[12px] bg-stop-soft px-4 py-3 text-[13px] leading-relaxed text-stop">
            {sev >= 6 ? "Pain at 6/10 or above should be looked at by a physiotherapist before you train hard on it." : "This has been active for more than five days. It's worth booking a physio assessment."}
          </motion.p>
        )}
      </AnimatePresence>

      <Button size="lg" className="mt-5 w-full" onClick={() => {
        const row = log({ body_part, side: sided ? side : "center", pain_type: type, severity: sev, trigger_context: trigger.trim() || null, status });
        const ep = openEpisodes(useStore.getState().pain, today()).find((e) => e.body_part === row.body_part);
        notify(ep && needsPhysio(ep) ? "Pain saved. Physio check recommended" : "Pain entry saved");
        onClose();
      }}>
        Save pain entry
      </Button>
    </Sheet>
  );
}
