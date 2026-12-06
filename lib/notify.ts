"use client";
/** Browser notifications, alarm tone and vibration. */

export const notificationsSupported = () => typeof window !== "undefined" && "Notification" in window;
export const notificationPermission = (): NotificationPermission | "unsupported" =>
  notificationsSupported() ? Notification.permission : "unsupported";

export async function requestNotifications() {
  if (!notificationsSupported()) return "unsupported" as const;
  return Notification.requestPermission();
}

export async function registerServiceWorker() {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
  try { await navigator.serviceWorker.register("/sw.js"); } catch { /* notifications fall back to the page */ }
}

export async function showNotification(title: string, body: string, tag: string, url = "/plan", block?: { blockId: string; date: string }) {
  if (notificationPermission() !== "granted") return;
  const options: NotificationOptions & { vibrate?: number[]; renotify?: boolean; actions?: { action: string; title: string }[] } = {
    body, tag, icon: "/icon.svg", badge: "/icon.svg", requireInteraction: true, renotify: true, vibrate: [300, 120, 300],
    data: { url, ...block },
    ...(block ? { actions: [{ action: "done", title: "Mark done" }, { action: "snooze", title: "Snooze 15m" }] } : {}),
  };
  try {
    const reg = "serviceWorker" in navigator ? await navigator.serviceWorker.getRegistration() : undefined;
    if (reg) return void (await reg.showNotification(title, options));
    new Notification(title, options);
  } catch { /* some mobile browsers only allow service worker notifications */ }
}

/** Browsers refuse vibration before the first tap, and log a warning; skip it until then. */
function vibrate(pattern: number | number[]) {
  const nav = navigator as Navigator & { userActivation?: { hasBeenActive: boolean } };
  if ("vibrate" in nav && nav.userActivation?.hasBeenActive !== false) nav.vibrate(pattern);
}

let ctx: AudioContext | null = null;
let timer: ReturnType<typeof setInterval> | null = null;
let stopAt = 0;

function beep(at: number, freq: number) {
  if (!ctx) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = "sine";
  o.frequency.value = freq;
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(0.25, at + 0.02);
  g.gain.exponentialRampToValueAtTime(0.001, at + 0.28);
  o.connect(g).connect(ctx.destination);
  o.start(at);
  o.stop(at + 0.3);
}

/** Two-tone chime every 1.6 s for up to a minute, until stopped. */
export function startRinging(gentle = false) {
  stopRinging();
  try {
    ctx ??= new AudioContext();
    void ctx.resume();
  } catch { return; }
  stopAt = Date.now() + 60_000;
  const ring = () => {
    if (!ctx || Date.now() > stopAt) return stopRinging();
    const t = ctx.currentTime;
    beep(t, 880); beep(t + 0.32, 1175);
    if (!gentle) beep(t + 0.64, 880);
    vibrate([250, 100, 250]);
  };
  ring();
  timer = setInterval(ring, 1600);
}

export function stopRinging() {
  if (timer) clearInterval(timer);
  timer = null;
  if (timer === null && typeof navigator !== "undefined") vibrate(0);
}
