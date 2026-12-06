import { accountsEnabled, dodoClient, paymentsEnabled, requestUser } from "@/lib/server/billing";

/** Starts a Dodo Payments checkout for the Pro subscription and returns the hosted checkout URL. */
export async function POST(req: Request) {
  if (!paymentsEnabled()) {
    return Response.json({ error: "Payments aren't set up yet. Add DODO_PAYMENTS_API_KEY and DODO_PRODUCT_ID." }, { status: 503 });
  }
  const { deviceId } = (await req.json().catch(() => ({}))) as { deviceId?: string };
  const metadata: Record<string, string> = {};
  if (accountsEnabled) {
    const user = await requestUser(req);
    if (!user) return Response.json({ error: "Sign-in expired. Reload Cadence and try again." }, { status: 401 });
    metadata.user_id = user.id;
  } else if (deviceId && /^[\w-]{8,64}$/.test(deviceId)) {
    metadata.device_id = deviceId;
  }

  const origin = process.env.NEXT_PUBLIC_APP_URL || new URL(req.url).origin;
  try {
    const session = await dodoClient().checkoutSessions.create({
      product_cart: [{ product_id: process.env.DODO_PRODUCT_ID!, quantity: 1 }],
      // The 7-day trial runs inside Cadence without a card, so the paid plan starts billing straight away.
      subscription_data: { trial_period_days: 0 },
      metadata,
      return_url: `${origin}/pricing?checkout=done`,
    });
    if (!session.checkout_url) throw new Error("No checkout URL returned");
    return Response.json({ url: session.checkout_url });
  } catch (e) {
    console.error("[billing] checkout failed", e);
    return Response.json({ error: "Couldn't open checkout. Try again in a minute." }, { status: 502 });
  }
}
