import { adminClient, requestUser } from "@/lib/server/billing";

export const runtime = "nodejs";

/** Deletes the caller's account; every table cascades from auth.users, so all their rows go with it. */
export async function POST(req: Request) {
  const user = await requestUser(req);
  if (!user) return Response.json({ error: "Not signed in" }, { status: 401 });
  const admin = adminClient();
  if (admin) {
    const { error } = await admin.auth.admin.deleteUser(user.id);
    if (error) return Response.json({ error: error.message }, { status: 500 });
    return Response.json({ ok: true, account: "deleted" });
  }
  // Without the service role, remove the profile (which cascades the athlete's data) under RLS.
  const { error } = await user.client.from("profiles").delete().eq("id", user.id);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ ok: true, account: "data deleted" });
}
