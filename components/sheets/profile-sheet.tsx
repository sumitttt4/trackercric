"use client";
import { PlanChip } from "@/components/billing/plan-chip";
import Link from "next/link";
import { deleteEverything } from "@/lib/account";
import { PushSetting } from "@/components/plan/notify-banner";
import { ThemeSwitch } from "@/components/theme-toggle";
import { ImagePlus, RotateCcw, Trash2 } from "@/components/ui/icons";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { TextArea, TextField } from "@/components/ui/controls";
import { Sheet } from "@/components/ui/sheet";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/ui";

/** Downscale the photo so it fits comfortably in local storage. */
async function toDataUrl(file: File, max = 900): Promise<string> {
  const img = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * scale);
  c.height = Math.round(img.height * scale);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.82);
}

export function ProfileSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const profile = useStore((s) => s.profile);
  const update = useStore((s) => s.updateProfile);
  const reset = useStore((s) => s.resetDemo);
  const notify = useUI((s) => s.notify);
  const file = useRef<HTMLInputElement>(null);
  const [f, setF] = useState(profile);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => { if (open) setF(profile); }, [open, profile]);

  return (
    <Sheet open={open} onClose={onClose} title="Profile" description="Your name, sport and settings.">
      <TextField label="Name" value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} />
      <TextField label="Sport and role" value={f.primary_sport} onChange={(e) => setF({ ...f, primary_sport: e.target.value })} />
      <TextField label="Body weight (kg)" inputMode="decimal" value={f.body_weight_kg ?? ""} placeholder="Used for your food and hydration targets"
        onChange={(e) => { const v = e.target.value.replace(/[^\d.]/g, ""); setF({ ...f, body_weight_kg: v ? Math.min(250, Number(v)) : null }); }} />
      <div className="flex items-center justify-between py-3">
        <span className="text-[15px] font-medium">Appearance</span>
        <ThemeSwitch />
      </div>
      <PushSetting />
      <PlanChip className="mt-2" />
      <Button size="lg" className="mt-5 w-full" onClick={() => { update(f); notify("Profile saved"); onClose(); }}>Save profile</Button>
      <button onClick={() => { if (confirm("Replace all entries with the 45-day demo history?")) { reset(); notify("Demo data restored"); onClose(); } }}
        className="mx-auto mt-4 flex items-center gap-2 py-2 text-sm text-ink-2 hover:text-ink">
        <RotateCcw className="size-3.5" /> Restore demo data
      </button>
      <div className="mt-6 border-t border-line pt-5">
        <button disabled={deleting} onClick={async () => {
          if (!confirm("Delete all your Cadence data from this device and the cloud? This can't be undone.")) return;
          setDeleting(true);
          const r = await deleteEverything();
          setDeleting(false);
          if (!r.ok) return notify(r.error ?? "Couldn't delete your data");
          window.location.replace("/today/");
        }} className="w-full rounded-[12px] border border-stop/30 py-3 text-[14px] font-semibold text-stop hover:bg-stop-soft disabled:opacity-60">
          {deleting ? "Deleting…" : "Delete my data"}
        </button>
        <nav className="mt-4 flex justify-center gap-5 text-[13px] text-ink-2">
          <Link href="/privacy/" className="hover:text-ink">Privacy</Link>
          <Link href="/terms/" className="hover:text-ink">Terms</Link>
          <Link href="/refunds/" className="hover:text-ink">Refunds</Link>
        </nav>
      </div>
    </Sheet>
  );
}
