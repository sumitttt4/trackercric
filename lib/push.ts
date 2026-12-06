"use client";
/** Web Push subscription for alarms that arrive while Cadence is closed. Needs VAPID keys and Supabase. */
import { authHeaders, ensureUser, supabaseEnabled } from "./supabase";
import { api } from "@/lib/api";

const KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

export type PushState = "unavailable" | "off" | "on" | "blocked";

export const pushSupported = () =>
  typeof window !== "undefined" && Boolean(KEY) && supabaseEnabled && "serviceWorker" in navigator && "PushManager" in window;

function keyBytes(base64: string) {
  const pad = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

export async function pushState(): Promise<PushState> {
  if (!pushSupported()) return "unavailable";
  if (Notification.permission === "denied") return "blocked";
  const reg = await navigator.serviceWorker.getRegistration();
  return (await reg?.pushManager.getSubscription()) ? "on" : "off";
}

export async function enablePush(): Promise<{ ok: boolean; error?: string }> {
  if (!pushSupported()) return { ok: false, error: "Background alerts aren't available here." };
  const perm = await Notification.requestPermission();
  if (perm !== "granted") return { ok: false, error: "Allow notifications to get background alerts." };
  await navigator.serviceWorker.register("/sw.js");
  const reg = await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription())
    ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(KEY!) }));
  await ensureUser();
  const res = await fetch(api("/api/notifications/subscribe"), {
    method: "POST",
    headers: { "content-type": "application/json", ...(await authHeaders()) },
    body: JSON.stringify(sub.toJSON()),
  });
  if (!res.ok) return { ok: false, error: ((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Couldn't save this device." };
  return { ok: true };
}

export async function disablePush() {
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = await reg?.pushManager.getSubscription();
  if (!sub) return;
  await fetch(api("/api/notifications/subscribe"), {
    method: "DELETE",
    headers: { "content-type": "application/json", ...(await authHeaders()) },
    body: JSON.stringify({ endpoint: sub.endpoint }),
  }).catch(() => {});
  await sub.unsubscribe();
}
