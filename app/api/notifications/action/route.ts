import { SNOOZE_MIN } from "@/lib/schedule";
import { adminClient } from "@/lib/server/billing";
import { verifyActionToken } from "@/lib/server/push";

export const runtime = "nodejs";

interface Body { action?: "done" | "snooze"; blockId?: string; date?: string; uid?: string; token?: string }

/** "Mark done" / "Snooze 15m" tapped on a push notification while the app is closed. */
export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as Body;
  if (!b.action || !b.blockId || !b.date || !b.uid || !b.token || !/^\d{4}-\d{2}-\d{2}$/.test(b.date)) return Response.json({ error: "Bad request" }, { status: 400 });
  if (!verifyActionToken(b.uid, b.blockId, b.date, b.token)) return Response.json({ error: "Invalid token" }, { status: 403 });
  const db = adminClient();
  if (!db) return Response.json({ error: "Not configured" }, { status: 503 });

  const { data: block } = await db.from("day_blocks").select("id, user_id, linked_habit_id").eq("id", b.blockId).eq("user_id", b.uid).maybeSingle();
  if (!block) return Response.json({ error: "Not found" }, { status: 404 });

  const patch = b.action === "done"
    ? { status: "completed", snoozed_until: null }
    : { status: "snoozed", snoozed_until: new Date(Date.now() + SNOOZE_MIN * 60_000).toISOString() };
  const { error } = await db.from("day_block_logs").upsert({ block_id: b.blockId, user_id: b.uid, date: b.date, ...patch }, { onConflict: "block_id,date" });
  if (error) return Response.json({ error: error.message }, { status: 500 });
  if (b.action === "done" && block.linked_habit_id) {
    await db.from("habit_logs").upsert({ habit_id: block.linked_habit_id, user_id: b.uid, date: b.date, completed: true }, { onConflict: "habit_id,date" });
  }
  return Response.json({ ok: true });
}
