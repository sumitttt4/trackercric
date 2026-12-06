"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { uid } from "./dates";
import { entitlement, newTrial, type Billing, type Entitlement } from "./plan";
import { authHeaders, ensureUser, supabase, supabaseEnabled } from "./supabase";
import { api } from "@/lib/api";

interface BillingState {
  billing: Billing | null;
  deviceId: string;
  /** Starts the no-card trial on first launch, or loads the account's plan from Supabase. */
  load: () => Promise<void>;
  checkout: () => Promise<{ error?: string }>;
  verify: (subscriptionId: string) => Promise<{ error?: string }>;
}

export const useBilling = create<BillingState>()(
  persist(
    (set, get) => ({
      billing: null,
      deviceId: uid(),

      async load() {
        if (supabaseEnabled) {
          try {
            const userId = await ensureUser();
            const { data } = await supabase()!.from("billing").select("*").eq("user_id", userId).maybeSingle();
            if (data) { set({ billing: data as Billing }); return; }
          } catch (e) {
            console.warn("[cadence] billing load failed", e);
          }
        }
        if (!get().billing) set({ billing: newTrial() });
      },

      async checkout() {
        const r = await fetch(api("/api/billing/checkout"), {
          method: "POST",
          headers: { "content-type": "application/json", ...(await authHeaders()) },
          body: JSON.stringify({ deviceId: get().deviceId }),
        }).catch(() => null);
        const j = await r?.json().catch(() => null);
        if (!r?.ok || !j?.url) return { error: j?.error ?? "Couldn't reach checkout. Check your connection." };
        window.location.href = j.url;
        return {};
      },

      async verify(subscriptionId) {
        const r = await fetch(api("/api/billing/verify"), {
          method: "POST",
          headers: { "content-type": "application/json", ...(await authHeaders()) },
          body: JSON.stringify({ subscriptionId, deviceId: get().deviceId }),
        }).catch(() => null);
        const j = await r?.json().catch(() => null);
        if (!r?.ok) return { error: j?.error ?? "Couldn't confirm the payment yet." };
        set({ billing: { ...(get().billing ?? newTrial()), status: j.status, current_period_end: j.current_period_end, dodo_subscription_id: j.dodo_subscription_id } });
        return {};
      },
    }),
    { name: "cadence-billing", partialize: ({ billing, deviceId }) => ({ billing, deviceId }) },
  ),
);

export function usePlan(): Entitlement {
  const b = useBilling((s) => s.billing);
  return entitlement(b);
}
