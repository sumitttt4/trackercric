import { CATEGORY, dueBlocksAt } from "@/lib/schedule";
import { adminClient } from "@/lib/server/billing";
import { actionToken, localClock, pushEnabled, webPush } from "@/lib/server/push";
import { fmtTime } from "@/lib/time";
import type { DayBlock, DayBlockLog, HabitLog } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const hm = (t: string | null) => (t ? t.slice(0, 5) : null);

/**
 * Sends Web Push for every block that is due in each athlete's own time zone.
 * Run it every 5 minutes (vercel.json cron). Vercel sends `Authorization: Bearer $CRON_SECRET`.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Unauthorized", { status: 401 });
  if (!pushEnabled()) return Response.json({ skipped: "VAPID keys not set" }, { status: 503 });
  const db = adminClient();
  if (!db) return Response.json({ skipped: "Supabase service role not set" }, { status: 503 });

  const { data: subs, error } = await db.from("push_subscriptions").select("id, user_id, endpoint, p256dh, auth");
  if (error) return Response.json({ error: error.message }, { status: 500 });
  const userIds = [...new Set((subs ?? []).map((s) => s.user_id as string))];
  if (!userIds.length) return Response.json({ sent: 0, users: 0 });

  const now = new Date();
  const [{ data: profiles }, { data: blockRows }] = await Promise.all([
    db.from("profiles").select("id, timezone, simple_mode").in("id", userIds),
    db.from("day_blocks").select("*").in("user_id", userIds).eq("push_enabled", true).eq("alarm_enabled", true),
  ]);
  const clocks = new Map((profiles ?? []).map((p) => [p.id as string, localClock(p.timezone as string | null, now)]));
  const dates = [...new Set([...clocks.values()].map((c) => c.date))];
  const [{ data: logRows }, { data: habitRows }] = await Promise.all([
    db.from("day_block_logs").select("*").in("user_id", userIds).in("date", dates),
    db.from("habit_logs").select("*").in("user_id", userIds).in("date", dates),
  ]);

  // Simple mode turns timeline alarms off: those athletes only get their two daily reminders on the phone.
  const simpleUsers = new Set((profiles ?? []).filter((p) => p.simple_mode !== false).map((p) => p.id as string));
  const blocks = (blockRows ?? []).filter((b) => !simpleUsers.has(b.user_id as string)).map((b) => ({ ...b, start_time: hm(b.start_time)! }) as DayBlock);
  const logs = (logRows ?? []).map((l) => ({ ...l, shifted_start: hm(l.shifted_start) }) as DayBlockLog);
  const habitLogs = (habitRows ?? []) as HabitLog[];

  let sent = 0;
  let removed = 0;
  for (const uid of userIds) {
    const clock = clocks.get(uid);
    if (!clock) continue;
    const mine = (x: { user_id: string }) => x.user_id === uid;
    const { ring, silenced } = dueBlocksAt(blocks.filter(mine), logs.filter(mine), habitLogs.filter(mine), { date: clock.date, mins: clock.mins, nowMs: now.getTime() });
    if (!ring.length && !silenced.length) continue;

    const stamp = now.toISOString();
    // Mark first so an overlapping run can't send twice. Keep today-only overrides already on the log.
    const marks = [...ring, ...silenced].map((p) => ({
      block_id: p.block.id, user_id: uid, date: clock.date,
      status: p.status === "snoozed" ? "pending" : p.status,
      snoozed_until: p.status === "snoozed" ? null : (p.log?.snoozed_until ?? null),
      notified_at: stamp,
      shifted_start: p.log?.shifted_start ?? null,
      override_title: p.log?.override_title ?? null,
      override_category: p.log?.override_category ?? null,
    }));
    await db.from("day_block_logs").upsert(marks, { onConflict: "block_id,date" });

    for (const p of ring) {
      const payload = JSON.stringify({
        title: p.title,
        body: `${CATEGORY[p.category].label}, ${fmtTime(p.start)}`,
        tag: `block-${p.block.id}-${clock.date}`,
        url: "/plan",
        blockId: p.block.id, date: clock.date, uid,
        token: actionToken(uid, p.block.id, clock.date),
      });
      for (const s of (subs ?? []).filter(mine)) {
        try {
          await webPush().sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 30 * 60, urgency: "high" });
          sent++;
        } catch (e) {
          const code = (e as { statusCode?: number }).statusCode;
          if (code === 404 || code === 410) { await db.from("push_subscriptions").delete().eq("id", s.id); removed++; }
        }
      }
    }
  }
  return Response.json({ sent, removed, users: userIds.length });
}
