import type { UrlCheck } from "@/lib/ai/schema";
import type { ExtractedUrl } from "@/lib/privacy/prepare";

/**
 * Link reputation via Google Safe Browsing (v4 Lookup).
 *  - We NEVER fetch or open the link ourselves.
 *  - Only scheme + host + path is sent (query string and fragment are removed).
 *  - Safe Browsing is licensed for NON-COMMERCIAL use; for a commercial product
 *    switch this module to Google Web Risk (same idea, different endpoint).
 *  - "no_match" is NOT proof of safety.
 */

const ENDPOINT = "https://safebrowsing.googleapis.com/v4/threatMatches:find";
const SOURCE = "Google Safe Browsing";
const TIMEOUT_MS = 4000;

type FindResponse = {
  matches?: { threatType?: string; threat?: { url?: string } }[];
};

export async function checkUrls(urls: ExtractedUrl[]): Promise<UrlCheck[]> {
  if (urls.length === 0) return [];

  const notChecked: UrlCheck[] = urls.map((u) => ({
    url_defanged: u.defanged,
    status: "not_checked",
    source: null,
    threat_types: [],
  }));

  const key = process.env.GOOGLE_SAFE_BROWSING_API_KEY;
  if (!key) return notChecked;

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key },
      body: JSON.stringify({
        client: { clientId: "tabayyan", clientVersion: "1.0.0" },
        threatInfo: {
          threatTypes: [
            "MALWARE",
            "SOCIAL_ENGINEERING",
            "UNWANTED_SOFTWARE",
            "POTENTIALLY_HARMFUL_APPLICATION",
          ],
          platformTypes: ["ANY_PLATFORM"],
          threatEntryTypes: ["URL"],
          threatEntries: urls.map((u) => ({ url: u.lookupUrl })),
        },
      }),
      signal: ctrl.signal,
      cache: "no-store",
    });

    if (!res.ok) {
      console.warn(`[safe-browsing] HTTP ${res.status}`);
      return notChecked;
    }

    const data = (await res.json()) as FindResponse;
    const threats = new Map<string, Set<string>>();
    for (const m of data.matches ?? []) {
      const url = m.threat?.url;
      if (!url) continue;
      if (!threats.has(url)) threats.set(url, new Set());
      if (m.threatType) threats.get(url)!.add(m.threatType);
    }

    return urls.map((u) => {
      const hit = threats.get(u.lookupUrl);
      return {
        url_defanged: u.defanged,
        status: hit ? "flagged" : "no_match",
        source: SOURCE,
        threat_types: hit ? [...hit].slice(0, 5) : [],
      } satisfies UrlCheck;
    });
  } catch (e) {
    console.warn("[safe-browsing] request failed:", e instanceof Error ? e.name : "unknown");
    return notChecked;
  } finally {
    clearTimeout(timer);
  }
}
