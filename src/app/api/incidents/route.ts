import { NextResponse, type NextRequest } from "next/server";
import { ConfirmPayloadSchema } from "@/lib/ai/schema";
import { buildIncidentRows } from "@/lib/incidents/rows";
import { checkRateLimit } from "@/lib/ratelimit";
import { getServerSupabase } from "@/lib/supabase/server";

export const runtime = "nodejs";

const NO_STORE = { "Cache-Control": "no-store" };
const reply = (error: string, status: number) =>
  NextResponse.json({ ok: false, error }, { status, headers: NO_STORE });

/** Saves a CONFIRMED report. Requires a signed-in user; Supabase RLS enforces ownership. */
export async function POST(req: NextRequest) {
  let supabase;
  try {
    supabase = await getServerSupabase();
  } catch {
    return reply("not_configured", 503);
  }

  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user) return reply("unauthorized", 401);

  const rl = await checkRateLimit(`save:${user.id}`, 30, 60);
  if (!rl.ok) return reply("rate_limited", 429);

  if (Number(req.headers.get("content-length") ?? 0) > 200_000) return reply("too_long", 413);
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return reply("invalid_input", 400);
  }

  const parsed = ConfirmPayloadSchema.safeParse(body);
  if (!parsed.success) return reply("invalid_input", 400);

  const refs = parsed.data.incidents.map((i) => i.draft.ref);
  if (new Set(refs).size !== refs.length) return reply("invalid_input", 400);

  const rows = buildIncidentRows(parsed.data, user.id);
  const { error } = await supabase.from("incidents").insert(rows);
  if (error) {
    console.warn("[incidents] insert failed:", error.code, error.message.slice(0, 160));
    return reply("save_failed", 500);
  }

  return NextResponse.json({ ok: true, count: rows.length }, { headers: NO_STORE });
}
