import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import DodoPayments from "dodopayments";
import { entitlement, type Billing, type BillingStatus } from "@/lib/plan";

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SB_ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const accountsEnabled = Boolean(SB_URL && SB_ANON);

export const paymentsEnabled = () => Boolean(process.env.DODO_PAYMENTS_API_KEY && process.env.DODO_PRODUCT_ID);

let dodo: DodoPayments | null = null;
export function dodoClient() {
  dodo ??= new DodoPayments({
    environment: process.env.DODO_PAYMENTS_ENVIRONMENT === "live_mode" ? "live_mode" : "test_mode",
  });
  return dodo;
}

/** Service-role client: bypasses RLS, so only the webhook and verify routes use it. */
export function adminClient(): SupabaseClient | null {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!SB_URL || !key) return null;
  return createClient(SB_URL, key, { auth: { persistSession: false } });
}

/** Resolves the caller from the Supabase access token the client sends. */
export async function requestUser(req: Request): Promise<{ id: string; client: SupabaseClient } | null> {
  if (!accountsEnabled) return null;
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const client = createClient(SB_URL!, SB_ANON!, {
    auth: { persistSession: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user) return null;
  return { id: data.user.id, client };
}

export type Access = { ok: true } | { ok: false; status: 401 | 402; error: string };

/**
 * Server-side Pro check for paid features (the AI routes).
 * Without Supabase there are no accounts to check, so the local demo stays open and the client gate applies.
 */
export async function requirePro(req: Request): Promise<Access> {
  if (!accountsEnabled) return { ok: true };
  const user = await requestUser(req);
  if (!user) return { ok: false, status: 401, error: "Sign-in expired. Reload Cadence and try again." };
  const { data } = await user.client.from("billing").select("*").eq("user_id", user.id).maybeSingle();
  if (!entitlement((data as Billing | null) ?? null).pro) {
    return { ok: false, status: 402, error: "Your trial has ended. Upgrade to Pro to keep using Coach AI." };
  }
  return { ok: true };
}

const STATUSES: BillingStatus[] = ["active", "on_hold", "past_due", "paused", "cancelled", "expired", "failed", "pending"];

export interface SubscriptionLike {
  subscription_id: string;
  status: string;
  next_billing_date: string;
  metadata: Record<string, string>;
  customer: { customer_id: string };
}

export function billingPatch(sub: SubscriptionLike) {
  const status = (STATUSES as string[]).includes(sub.status) ? (sub.status as BillingStatus) : "pending";
  return {
    status,
    current_period_end: sub.next_billing_date,
    dodo_subscription_id: sub.subscription_id,
    dodo_customer_id: sub.customer.customer_id,
    updated_at: new Date().toISOString(),
  };
}

/** Writes a subscription's state onto the user it was bought for. */
export async function recordSubscription(sub: SubscriptionLike) {
  const userId = sub.metadata?.user_id;
  const admin = adminClient();
  if (!userId || !admin) return false;
  const { error } = await admin.from("billing").upsert({ user_id: userId, ...billingPatch(sub) }, { onConflict: "user_id" });
  if (error) throw error;
  return true;
}
