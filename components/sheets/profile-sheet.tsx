"use client";
import { PlanChip } from "@/components/billing/plan-chip";
import Link from "next/link";
import { deleteEverything } from "@/lib/account";
import { PushSetting } from "@/components/plan/notify-banner";
import { ThemeSwitch } from "@/components/theme-toggle";
import { RotateCcw, Trash2 } from "@/components/ui/icons";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Switch, TextField } from "@/components/ui/controls";
import { prefs } from "@/lib/prefs";
import { Sheet } from "@/components/ui/sheet";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/ui";

export function ProfileSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const profile = useStore((s) => s.profile);
  const update = useStore((s) => s.updateProfile);
  const reset = useStore((s) => s.resetDemo);
  const notify = useUI((s) => s.notify);
  const [f, setF] = useState(profile);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => { if (open) setF(profile); }, [open, profile]);
  const pf = prefs(f);

  return (
    <Sheet open={open} onClose={onClose} title="Profile" description="Your name, sport and settings.">
      <TextField label="Name" value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} />
      <TextField label="Sport and role" value={f.primary_sport} onChange={(e) => setF({ ...f, primary_sport: e.target.value })} />
      <TextField label="Body weight (kg)" inputMode="decimal" value={f.body_weight_kg ?? ""} placeholder="Used for your food and hydration targets"
        onChange={(e) => { const v = e.target.value.replace(/[^\d.]/g, ""); setF({ ...f, body_weight_kg: v ? Math.min(250, Number(v)) : null }); }} />
      <TextField label="I am…" value={f.affirmation_text} placeholder="e.g. Focused, strong and ready for the season"
        onChange={(e) => setF({ ...f, affirmation_text: e.target.value })} />

      <div className="mt-2 divide-y divide-line rounded-[16px] border border-line bg-card px-4">
        <SettingRow label="Simple mode" hint="Just check-in, habits and training. Under 5 minutes a day.">
          <Switch checked={pf.simple} onChange={(v) => setF({ ...f, simple_mode: v })} label="Simple mode" />
        </SettingRow>
        <SettingRow label="Morning reminder" hint="Optional nudge to check in">
          <TimeOrOff value={pf.morning} onChange={(v) => setF({ ...f, reminder_morning: v })} label="Morning reminder" fallback="07:00" />
        </SettingRow>
        <SettingRow label="Evening reminder" hint="Tick off habits and training">
          <TimeOrOff value={pf.evening} onChange={(v) => setF({ ...f, reminder_evening: v })} label="Evening reminder" fallback="20:00" />
        </SettingRow>
        {!pf.simple && <p className="py-3 text-[12px] text-ink-2">Full mode adds the day timeline with alarms, training load, body map and goals.</p>}
      </div>

      {pf.minor && (
        <div className="mt-4 rounded-[16px] border border-line bg-card p-4">
          <div className="text-[15px] font-medium">Parent or guardian</div>
          <p className="mt-1 text-[13px] text-ink-2">
            {f.guardian_name ?? "Not set"}{f.guardian_contact ? `, ${f.guardian_contact}` : ""}
            {f.guardian_consent_at ? `. Agreed on ${new Date(f.guardian_consent_at).toLocaleDateString()}.` : ""}
          </p>
          <div className="mt-3 flex items-center justify-between gap-3 border-t border-line pt-3">
            <div>
              <div className="text-[14px] font-medium">AI coach</div>
              <div className="text-[12px] text-ink-2">For a parent or guardian to turn on or off</div>
            </div>
            <Switch checked={Boolean(f.coach_ai_allowed)} onChange={(v) => setF({ ...f, coach_ai_allowed: v })} label="Allow the AI coach" />
          </div>
        </div>
      )}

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

function SettingRow({ label, hint, children }: { label: string; hint: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <div className="text-[15px] font-medium">{label}</div>
        <div className="text-[12px] text-ink-2">{hint}</div>
      </div>
      {children}
    </div>
  );
}

function TimeOrOff({ value, onChange, label, fallback }: { value: string | null; onChange: (v: string | null) => void; label: string; fallback: string }) {
  return (
    <div className="flex shrink-0 items-center gap-2">
      {value !== null && (
        <input type="time" value={value} onChange={(e) => onChange(e.target.value || null)} aria-label={label}
          className="num h-9 rounded-[10px] border border-line bg-canvas px-2 text-[14px] outline-none focus:border-ink" />
      )}
      <Switch checked={value !== null} onChange={(on) => onChange(on ? fallback : null)} label={`${label} on`} />
    </div>
  );
}
