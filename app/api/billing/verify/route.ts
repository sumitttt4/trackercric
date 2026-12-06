import { accountsEnabled, billingPatch, dodoClient, paymentsEnabled, recordSubscription, requestUser, type SubscriptionLike } from "@/lib/server/billing";

/**
 * Called when checkout redirects back with ?subscription_id=…
 * Reads the subscription from Dodo (never trusts the query string) and returns its state.
 */
export async function POST(req: Request) {
  if (!paymentsEnabled()) return Response.json({ error: "Payments aren't set up." }, { status: 503 });
  const { subscriptionId, deviceId } = (await req.json().catch(() => ({}))) as { subscriptionId?: string; deviceId?: string };
  if (!subscriptionId || !/^[\w-]{4,80}$/.test(subscriptionId)) return Response.json({ error: "Missing subscription." }, { status: 400 });

  let sub: SubscriptionLike;
  try {
    sub = (await dodoClient().subscriptions.retrieve(subscriptionId)) as unknown as SubscriptionLike;
  } catch {
    return Response.json({ error: "Subscription not found." }, { status: 404 });
  }

  if (accountsEnabled) {
    const user = await requestUser(req);
    if (!user || sub.metadata?.user_id !== user.id) return Response.json({ error: "This subscription belongs to another account." }, { status: 403 });
    await recordSubscription(sub).catch(() => false); // the webhook does this too; this covers webhook delay
  } else if (!deviceId || sub.metadata?.device_id !== deviceId) {
    return Response.json({ error: "This subscription belongs to another device." }, { status: 403 });
  }

  const p = billingPatch(sub);
  return Response.json({ status: p.status, current_period_end: p.current_period_end, dodo_subscription_id: p.dodo_subscription_id });
}
