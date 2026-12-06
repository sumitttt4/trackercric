import { adminClient, requestUser } from "@/lib/server/billing";
import { pushEnabled } from "@/lib/server/push";

export const runtime = "nodejs";

interface Body { endpoint?: string; keys?: { p256dh?: string; auth?: string } }

/** Saves this device's push subscription against the signed-in athlete. */
export async function POST(req: Request) {
  if (!pushEnabled()) return Response.json({ error: "Background alerts aren't set up on this server yet." }, { status: 503 });
  const user = await requestUser(req);
  if (!user) return Response.json({ error: "Sign-in expired. Reload Cadence and try again." }, { status: 401 });
  const b = (await req.json().catch(() => ({}))) as Body;
  if (!b.endpoint?.startsWith("https://") || !b.keys?.p256dh || !b.keys?.auth) return Response.json({ error: "Invalid subscription" }, { status: 400 });

  // An endpoint belongs to one browser; if it was saved under another anonymous account, move it here.
  const db = adminClient() ?? user.client;
  const { error } = await db.from("push_subscriptions").upsert(
    { user_id: user.id, endpoint: b.endpoint, p256dh: b.keys.p256dh, auth: b.keys.auth },
    { onConflict: "endpoint" },
  );
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ ok: true });
}

export async function DELETE(req: Request) {
  const user = await requestUser(req);
  if (!user) return Response.json({ error: "Not signed in" }, { status: 401 });
  const { endpoint } = (await req.json().catch(() => ({}))) as Body;
  if (endpoint) await user.client.from("push_subscriptions").delete().match({ endpoint, user_id: user.id });
  return Response.json({ ok: true });
}
