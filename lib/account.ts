"use client";
/** "Delete my data": erases the athlete's cloud account (when sync is on) and everything on this device. */
import { api } from "./api";
import { isNativeApp } from "./native-alarms";
import { disablePush } from "./push";
import { authHeaders, supabase } from "./supabase";

export async function deleteEverything(): Promise<{ ok: boolean; error?: string }> {
  const sb = supabase();
  if (sb) {
    const { data } = await sb.auth.getUser();
    if (data.user) {
      await disablePush().catch(() => {});
      const res = await fetch(api("/api/account/delete"), { method: "POST", headers: await authHeaders() }).catch(() => null);
      if (!res?.ok) {
        // No server (e.g. the Android app offline): delete the profile directly; the athlete's rows cascade.
        const { error } = await sb.from("profiles").delete().eq("id", data.user.id);
        if (error) return { ok: false, error: "Couldn't reach the server to delete your cloud data. Check your connection and try again." };
      }
      await sb.auth.signOut().catch(() => {});
    }
  }
  if (isNativeApp()) {
    const { LocalNotifications } = await import("@capacitor/local-notifications");
    const pending = await LocalNotifications.getPending();
    if (pending.notifications.length) await LocalNotifications.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) });
  }
  for (const k of Object.keys(localStorage)) if (k.startsWith("cadence") || k.startsWith("sb-")) localStorage.removeItem(k);
  return { ok: true };
}
