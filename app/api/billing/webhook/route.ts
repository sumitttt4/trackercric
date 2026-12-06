import { dodoClient, recordSubscription, type SubscriptionLike } from "@/lib/server/billing";

/** Dodo Payments webhook. Point it at /api/billing/webhook and subscribe to subscription events. */
export async function POST(req: Request) {
  if (!process.env.DODO_PAYMENTS_WEBHOOK_KEY) return new Response("Webhook key not set", { status: 503 });
  const body = await req.text();
  const headers: Record<string, string> = {};
  req.headers.forEach((v, k) => { headers[k] = v; });

  let event: { type: string; data: unknown };
  try {
    event = dodoClient().webhooks.unwrap(body, { headers }) as { type: string; data: unknown };
  } catch {
    return new Response("Invalid signature", { status: 401 });
  }

  if (event.type.startsWith("subscription.")) {
    try {
      await recordSubscription(event.data as SubscriptionLike);
    } catch (e) {
      console.error("[billing] webhook write failed", e);
      return new Response("Write failed", { status: 500 }); // Dodo retries
    }
  }
  return new Response("ok");
}
