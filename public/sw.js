// Cadence service worker: alarms and reminders as notifications, Web Push while the app is closed,
// and Mark done / Snooze 15m buttons that work from the lock screen.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch { d = { title: "Cadence", body: event.data && event.data.text() }; }
  const block = d.blockId && d.date;
  event.waitUntil(
    self.registration.showNotification(d.title || "Cadence", {
      body: d.body || "",
      tag: d.tag,
      icon: "/icon.svg",
      badge: "/icon.svg",
      renotify: true,
      requireInteraction: true,
      vibrate: [300, 120, 300],
      data: { url: d.url || "/plan", blockId: d.blockId, date: d.date, uid: d.uid, token: d.token },
      actions: block ? [{ action: "done", title: "Mark done" }, { action: "snooze", title: "Snooze 15m" }] : [],
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const url = data.url || "/plan";
  const action = event.action;

  event.waitUntil((async () => {
    const list = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    if ((action === "done" || action === "snooze") && data.blockId) {
      // An open app applies it to its own store (and syncs); otherwise tell the server directly.
      if (list.length) {
        for (const c of list) c.postMessage({ type: "block-action", action, blockId: data.blockId, date: data.date });
        return;
      }
      if (data.token) {
        try {
          await fetch("/api/notifications/action", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ action, blockId: data.blockId, date: data.date, uid: data.uid, token: data.token }),
          });
        } catch { /* offline: the block stays pending and the app shows it next time */ }
      }
      return;
    }
    for (const c of list) if ("focus" in c) return c.focus();
    return self.clients.openWindow(url);
  })());
});
