/**
 * Fixed-window rate limiter.
 *  - With UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN: shared across serverless instances.
 *  - Without them: in-memory (fine for local dev; on Vercel each instance has its own counter).
 */

type Result = { ok: boolean; retryAfter: number };

const memory = new Map<string, { count: number; resetAt: number }>();

function memoryLimit(key: string, limit: number, windowSec: number): Result {
  const now = Date.now();
  if (memory.size > 5000) {
    for (const [k, v] of memory) if (v.resetAt <= now) memory.delete(k);
  }
  const entry = memory.get(key);
  if (!entry || entry.resetAt <= now) {
    memory.set(key, { count: 1, resetAt: now + windowSec * 1000 });
    return { ok: true, retryAfter: 0 };
  }
  entry.count += 1;
  return {
    ok: entry.count <= limit,
    retryAfter: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
  };
}

async function upstashLimit(
  url: string,
  token: string,
  key: string,
  limit: number,
  windowSec: number
): Promise<Result> {
  const redisKey = `rl:${key}:${Math.floor(Date.now() / (windowSec * 1000))}`;
  const res = await fetch(`${url}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify([
      ["INCR", redisKey],
      ["EXPIRE", redisKey, String(windowSec + 5)],
    ]),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`upstash ${res.status}`);
  const data = (await res.json()) as { result?: number }[];
  const count = Number(data?.[0]?.result ?? 0);
  return { ok: count <= limit, retryAfter: windowSec };
}

export async function checkRateLimit(
  key: string,
  limit = 10,
  windowSec = 60
): Promise<Result> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) {
    try {
      return await upstashLimit(url, token, key, limit, windowSec);
    } catch {
      // never block users because the limiter is down; use the local counter
    }
  }
  return memoryLimit(key, limit, windowSec);
}
