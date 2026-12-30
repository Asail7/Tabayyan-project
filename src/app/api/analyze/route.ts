import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { verifyEvidence, type AnalysisResult } from "@/lib/ai/schema";
import { analyzeWithGemini } from "@/lib/ai/gemini";
import { runFallback } from "@/lib/fallback/rules";
import { prepareInput } from "@/lib/privacy/prepare";
import { checkRateLimit } from "@/lib/ratelimit";
import { checkUrls } from "@/lib/urls/safebrowsing";
import {
  CHANNELS,
  MAX_INPUT_CHARS,
  MIN_INPUT_CHARS,
  type AnalyzeFailure,
  type AnalyzeSuccess,
} from "@/lib/api-types";

export const runtime = "nodejs";
export const maxDuration = 60; // seconds (hosting plans may cap this lower)

const BodySchema = z.object({
  text: z.string().max(40_000),
  locale: z.enum(["ar", "en"]).optional(),
  channel: z.enum(CHANNELS).optional(),
});

const NO_STORE = { "Cache-Control": "no-store" };

function fail(error: AnalyzeFailure["error"], status: number, headers: Record<string, string> = {}) {
  return NextResponse.json({ ok: false, error } satisfies AnalyzeFailure, {
    status,
    headers: { ...NO_STORE, ...headers },
  });
}

export async function POST(req: NextRequest) {
  // 1. rate limit (per IP)
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rl = await checkRateLimit(`analyze:${ip}`, 10, 60);
  if (!rl.ok) return fail("rate_limited", 429, { "Retry-After": String(rl.retryAfter) });

  // 2. size + shape
  if (Number(req.headers.get("content-length") ?? 0) > 100_000) return fail("too_long", 413);
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return fail("invalid_input", 400);
  }
  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) return fail("invalid_input", 400);

  const raw = parsed.data.text.trim();
  if (raw.length < MIN_INPUT_CHARS) return fail("invalid_input", 400);
  if (raw.length > MAX_INPUT_CHARS) return fail("too_long", 400);

  // 3. redact + extract links (the original text is not used after this point)
  const prepared = prepareInput(raw);

  // 4. link reputation (links are never opened)
  const urlChecks = await checkUrls(prepared.urls);

  // 5. AI first, rules if the AI is unavailable
  let engine: AnalyzeSuccess["engine"] = "ai";
  let result: AnalysisResult;
  try {
    result = await analyzeWithGemini(prepared.text, urlChecks, parsed.data.channel);
  } catch (e) {
    // log the reason only, never the user's text
    console.warn("[analyze] AI unavailable →", e instanceof Error ? e.message : "unknown");
    engine = "fallback";
    result = runFallback(prepared.text, prepared.urls, urlChecks);
  }

  // 6. drop any quote that is not really in the (redacted) input
  result = verifyEvidence(result, prepared.text);

  return NextResponse.json(
    {
      ok: true,
      engine,
      result,
      url_checks: urlChecks,
      redactions: prepared.redactions,
      redacted_text: prepared.text,
    } satisfies AnalyzeSuccess,
    { headers: NO_STORE }
  );
}
