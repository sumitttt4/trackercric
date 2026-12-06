"use client";
import { BellRing } from "@/components/ui/icons";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { notificationPermission, requestNotifications, showNotification } from "@/lib/notify";

export function NotifyBanner() {
  const [perm, setPerm] = useState<ReturnType<typeof notificationPermission>>("default");
  useEffect(() => setPerm(notificationPermission()), []);
  if (perm === "granted") return null;
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-[16px] border border-line bg-card-warm px-4 py-3.5">
      <BellRing className="size-5 shrink-0 text-accent" />
      <p className="min-w-[200px] flex-1 text-[14px] leading-snug">
        {perm === "denied"
          ? "Notifications are blocked for this site. Allow them in your browser's site settings so alarms reach you in other tabs."
          : perm === "unsupported"
            ? "This browser can't show notifications. Alarms will still ring while Cadence is open."
            : "Turn on notifications so alarms and reminders reach you even when you're in another tab."}
      </p>
      {perm === "default" && (
        <Button size="sm" onClick={async () => {
          const p = await requestNotifications();
          setPerm(p === "unsupported" ? "unsupported" : p);
          if (p === "granted") void showNotification("Notifications on", "Your alarms and reminders will appear here.", "welcome");
        }}>Turn on</Button>
      )}
    </div>
  );
}
