"use client";
import { ImagePlus, RotateCcw, Trash2 } from "lucide-react";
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

  useEffect(() => { if (open) setF(profile); }, [open, profile]);

  return (
    <Sheet open={open} onClose={onClose} title="Identity anchor" description="The photo and statement that open every day.">
      <div className="py-3">
        <div className="text-[15px] font-medium">Photo</div>
        <div className="mt-2.5 flex items-center gap-3">
          <div className="size-20 overflow-hidden rounded-[14px] border border-line bg-card-warm">
            {f.affirmation_image_url ? <img src={f.affirmation_image_url} alt="" className="size-full object-cover" /> : null}
          </div>
          <input ref={file} type="file" accept="image/*" className="hidden" onChange={async (e) => {
            const fl = e.target.files?.[0];
            if (fl) setF({ ...f, affirmation_image_url: await toDataUrl(fl) });
          }} />
          <Button variant="outline" size="sm" onClick={() => file.current?.click()}><ImagePlus className="size-4" />Upload photo</Button>
          {f.affirmation_image_url && (
            <Button variant="ghost" size="sm" onClick={() => setF({ ...f, affirmation_image_url: null })}><Trash2 className="size-4" />Remove</Button>
          )}
        </div>
      </div>
      <TextArea label="I am…" value={f.affirmation_text} onChange={(e) => setF({ ...f, affirmation_text: e.target.value })} />
      <TextField label="Name" value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} />
      <TextField label="Sport and role" value={f.primary_sport} onChange={(e) => setF({ ...f, primary_sport: e.target.value })} />
      <Button size="lg" className="mt-5 w-full" onClick={() => { update(f); notify("Profile saved"); onClose(); }}>Save profile</Button>
      <button onClick={() => { if (confirm("Replace all entries with the 45-day demo history?")) { reset(); notify("Demo data restored"); onClose(); } }}
        className="mx-auto mt-4 flex items-center gap-2 py-2 text-sm text-ink-2 hover:text-ink">
        <RotateCcw className="size-3.5" /> Restore demo data
      </button>
    </Sheet>
  );
}
