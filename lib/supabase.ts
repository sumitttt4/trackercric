"use client";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Dataset } from "./seed";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const supabaseEnabled = Boolean(url && key);

let client: SupabaseClient | null = null;
export function supabase(): SupabaseClient | null {
  if (!supabaseEnabled) return null;
  client ??= createClient(url!, key!);
  return client;
}

export type Table = "profiles" | "daily_checkins" | "habits" | "habit_logs" | "training_sessions" | "pain_logs" | "life_notes" | "alarms" | "todos";

// Postgres computes these; inserting them is an error.
const GENERATED: Partial<Record<Table, string[]>> = {
  daily_checkins: ["hooper_total"],
  training_sessions: ["load_au"],
};

function clean(table: Table, row: object) {
  const out: Record<string, unknown> = { ...row };
  for (const k of GENERATED[table] ?? []) delete out[k];
  return out;
}

export async function ensureUser(): Promise<string | null> {
  const sb = supabase();
  if (!sb) return null;
  const { data } = await sb.auth.getSession();
  if (data.session) return data.session.user.id;
  const { data: anon, error } = await sb.auth.signInAnonymously();
  if (error) throw error;
  return anon.user?.id ?? null;
}

export async function remoteUpsert(table: Table, rows: object | object[]) {
  const sb = supabase();
  if (!sb) return;
  const list = (Array.isArray(rows) ? rows : [rows]).map((r) => clean(table, r));
  if (!list.length) return;
  const { error } = await sb.from(table).upsert(list);
  if (error) console.warn(`[cadence] ${table} sync failed:`, error.message);
}

export async function remoteDelete(table: Table, match: Record<string, string>) {
  const sb = supabase();
  if (!sb) return;
  const { error } = await sb.from(table).delete().match(match);
  if (error) console.warn(`[cadence] ${table} delete failed:`, error.message);
}

/** Load the signed-in athlete's history. Returns null when the account has no profile yet. */
export async function remoteLoad(userId: string): Promise<Dataset | null> {
  const sb = supabase();
  if (!sb) return null;
  const { data: profile } = await sb.from("profiles").select("*").eq("id", userId).maybeSingle();
  if (!profile) return null;
  const q = (t: Table) => sb.from(t).select("*").eq("user_id", userId);
  const [c, h, hl, s, p, n, a, td] = await Promise.all([
    q("daily_checkins"), q("habits"), q("habit_logs"), q("training_sessions"), q("pain_logs"), q("life_notes"), q("alarms"), q("todos"),
  ]);
  return {
    profile,
    checkins: c.data ?? [],
    habits: h.data ?? [],
    habitLogs: hl.data ?? [],
    sessions: s.data ?? [],
    pain: p.data ?? [],
    notes: (n.data ?? []).map((x) => ({ ...x, tags: x.tags ?? [] })),
    alarms: (a.data ?? []).map((x) => ({ ...x, time: String(x.time).slice(0, 5), days: x.days ?? [] })),
    todos: (td.data ?? []).map((x) => ({ ...x, due_time: x.due_time ? String(x.due_time).slice(0, 5) : null })),
  };
}

/** First run on a fresh Supabase project: write the demo history so every chart has data. */
export async function remoteSeed(d: Dataset) {
  await remoteUpsert("profiles", d.profile);
  await Promise.all([
    remoteUpsert("daily_checkins", d.checkins),
    remoteUpsert("habits", d.habits),
    remoteUpsert("training_sessions", d.sessions),
    remoteUpsert("pain_logs", d.pain),
    remoteUpsert("life_notes", d.notes),
    remoteUpsert("alarms", d.alarms),
    remoteUpsert("todos", d.todos),
  ]);
  await remoteUpsert("habit_logs", d.habitLogs);
}

/** Bearer header for our own API routes, so they can check the caller's plan. */
export async function authHeaders(): Promise<Record<string, string>> {
  const sb = supabase();
  if (!sb) return {};
  const { data } = await sb.auth.getSession();
  return data.session ? { Authorization: `Bearer ${data.session.access_token}` } : {};
}
