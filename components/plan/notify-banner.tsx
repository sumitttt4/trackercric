"use client";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/controls";
import { BellRing } from "@/components/ui/icons";
import { notificationPermission, requestNotifications, showNotification } from "@/lib/notify";
import { disablePush, enablePush, pushState, type PushState } from "@/lib/push";
import { useUI } from "@/lib/ui";

/** Asks for notifications, then for background (push) alerts where the server supports them. */
export function NotifyBanner() {
  const [perm, setPerm] = useState<ReturnType<typeof notificationPermission>>("default");
  const [push, setPush] = useState<PushState>("unavailable");
  const [busy, setBusy] = useState(false);
  const [hidden, setHidden] = useState(false);
  const notify = useUI((s) => s.notify);
  useEffect(() => {
    setPerm(notificationPermission());
    void pushState().then(setPush);
    setHidden(localStorage.getItem("cadence-push-dismissed") === "1");
  }, []);

  if (perm === "granted" && (push !== "off" || hidden)) return null;

  const background = perm === "granted" && push === "off";
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-[16px] border border-line bg-card-warm px-4 py-3.5">
      <BellRing className="size-5 shrink-0 text-accent" />
      <p className="min-w-[200px] flex-1 text-[14px] leading-snug">
        {background
          ? "Get your alarms even when Cadence is closed. Turn on background alerts for this phone."
          : perm === "denied"
            ? "Notifications are blocked for Cadence. Allow them in your settings so alarms reach you."
            : perm === "unsupported"
              ? "This device can't show notifications. Alarms still ring while Cadence is open."
              : "Turn on notifications so alarms and reminders reach you outside the app."}
      </p>
      {background ? (
        <div className="flex items-center gap-2">
          <button onClick={() => { localStorage.setItem("cadence-push-dismissed", "1"); setHidden(true); }} className="h-9 px-3 text-[13px] text-ink-2 hover:text-ink">Not now</button>
          <Button size="sm" disabled={busy} onClick={async () => {
            setBusy(true);
            const r = await enablePush();
            setBusy(false);
            if (r.ok) { setPush("on"); notify("Background alerts on"); } else notify(r.error ?? "Couldn't turn on background alerts");
          }}>Turn on</Button>
        </div>
      ) : perm === "default" && (
        <Button size="sm" onClick={async () => {
          const p = await requestNotifications();
          setPerm(p === "unsupported" ? "unsupported" : p);
          if (p === "granted") void showNotification("Notifications on", "Your alarms and reminders will appear here.", "welcome");
        }}>Turn on</Button>
      )}
    </div>
  );
}

/** Settings row: background alerts on or off for this device. */
export function PushSetting() {
  const [state, setState] = useState<PushState>("unavailable");
  const [busy, setBusy] = useState(false);
  const notify = useUI((s) => s.notify);
  useEffect(() => { void pushState().then(setState); }, []);

  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div className="min-w-0">
        <div className="text-[15px] font-medium">Background alerts</div>
        <div className="text-[12px] text-ink-2">
          {state === "unavailable" ? "Alarms ring while Cadence is open. Background alerts need the server set up for push."
            : state === "blocked" ? "Notifications are blocked in your settings."
              : "Alarms arrive even when Cadence is closed."}
        </div>
      </div>
      {(state === "on" || state === "off") && (
        <Switch label="Background alerts" checked={state === "on"} onChange={async (v) => {
          if (busy) return;
          setBusy(true);
          if (v) { const r = await enablePush(); if (r.ok) setState("on"); else notify(r.error ?? "Couldn't turn on background alerts"); }
          else { await disablePush(); setState("off"); }
          setBusy(false);
        }} />
      )}
    </div>
  );
}
