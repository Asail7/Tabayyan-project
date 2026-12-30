import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import type { CheckUrlFailure, CheckUrlSuccess } from "@/lib/api-types";
import { checkRateLimit } from "@/lib/ratelimit";
import { checkUrls } from "@/lib/urls/safebrowsing";
import { decideVerdict, inspectFlags, parseUrl } from "@/lib/urls/inspect";

export const runtime = "nodejs";
export const maxDuration = 15;

const NO_STORE = { "Cache-Control": "no-store" };
const BodySchema = z.object({ url: z.string().max(4000) });

function fail(error: CheckUrlFailure["error"], status: number, headers: Record<string, string> = {}) {
  return NextResponse.json({ ok: false, error } satisfies CheckUrlFailure, {
    status,
    headers: { ...NO_STORE, ...headers },
  });
}

/**
 * Checks ONE link without ever opening it:
 *  1) structural inspection (shape of the link)
 *  2) reputation lookup (Google Safe Browsing) on scheme + host + path only
 */
export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rl = await checkRateLimit(`url:${ip}`, 20, 60);
  if (!rl.ok) return fail("rate_limited", 429, { "Retry-After": String(rl.retryAfter) });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return fail("invalid_url", 400);
  }
  const parsedBody = BodySchema.safeParse(body);
  if (!parsedBody.success) return fail("too_long", 400);

  const p = parseUrl(parsedBody.data.url);
  if (!p) return fail("invalid_url", 400);

  const [reputation] = await checkUrls([{ host: p.host, lookupUrl: p.lookupUrl, defanged: p.defanged }]);
  const flags = inspectFlags(p);

  return NextResponse.json(
    {
      ok: true,
      report: {
        defanged: p.defanged,
        scheme: p.scheme,
        subdomain: p.subdomain,
        domain: p.domain,
        tld: p.tld,
        path: p.path,
        flags,
        reputation,
        verdict: decideVerdict(flags, reputation),
      },
    } satisfies CheckUrlSuccess,
    { headers: NO_STORE }
  );
}
