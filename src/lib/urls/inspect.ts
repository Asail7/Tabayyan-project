import type { UrlFlag, UrlFlagCode, UrlVerdict } from "@/lib/api-types";
import type { UrlCheck } from "@/lib/ai/schema";

/**
 * Structural inspection of ONE link. Pure string analysis: the link is never fetched.
 * Findings describe the SHAPE of the link, they never prove it is malicious or safe.
 */

const SHORTENERS = new Set([
  "bit.ly", "tinyurl.com", "t.co", "cutt.ly", "rb.gy", "is.gd", "goo.gl",
  "ow.ly", "shorturl.at", "tiny.cc", "s.id", "rebrand.ly",
]);
const RISKY_TLDS = /\.(?:xyz|top|click|icu|vip|tk|ml|ga|cf|gq|cc|cfd|sbs|link)$/i;
const BRANDS =
  /(?:absher|nafath|tawakkalna|stc|mobily|zain|rajhi|snb|alahli|riyad|bank|sadad|mada|aramex|smsa|najm|tamara|tabby|paypal|apple|google|amazon|whatsapp|gov)/i;
const SECOND_LEVEL = new Set(["co", "com", "org", "net", "gov", "edu", "ac"]);

export type ParsedUrl = {
  scheme: string;
  host: string;
  subdomain: string;
  domain: string;
  tld: string;
  path: string;
  userinfo: boolean;
  /** scheme + host + path, WITHOUT query string or fragment (what we send to the reputation service) */
  lookupUrl: string;
  defanged: string;
};

function splitHost(host: string) {
  const labels = host.split(".");
  let tld = labels.pop() ?? "";
  let domain = labels.pop() ?? "";
  if (labels.length && SECOND_LEVEL.has(domain) && tld.length === 2) {
    tld = `${domain}.${tld}`;
    domain = labels.pop() ?? "";
  }
  return { subdomain: labels.join("."), domain, tld };
}

/** Returns null for anything that is not a plain http(s) link. */
export function parseUrl(raw: string): ParsedUrl | null {
  const input = raw.trim();
  if (!input || input.length > 2048 || /\s/.test(input)) return null;
  if (/^[a-z][a-z0-9+.-]*:/i.test(input) && !/^https?:\/\//i.test(input)) return null; // javascript:, data:, ftp: …
  try {
    const u = new URL(/^https?:\/\//i.test(input) ? input : `https://${input}`);
    const host = u.hostname.toLowerCase();
    if (!host.includes(".")) return null;
    const path = u.pathname === "/" ? "" : u.pathname.slice(0, 120);
    const isIp = /^\d{1,3}(?:\.\d{1,3}){3}$/.test(host);
    const parts = isIp ? { subdomain: "", domain: host, tld: "" } : splitHost(host);
    const lookupUrl = `${u.protocol}//${host}${path}`;
    return {
      scheme: u.protocol.replace(":", ""),
      host,
      ...parts,
      path,
      userinfo: Boolean(u.username || u.password),
      lookupUrl,
      defanged: lookupUrl.replace(/^http/i, "hxxp").replace(/\./g, "[.]"),
    };
  } catch {
    return null;
  }
}

export function inspectFlags(p: ParsedUrl): UrlFlag[] {
  const flags: UrlFlag[] = [];
  const add = (code: UrlFlagCode, level: UrlFlag["level"]) => flags.push({ code, level });
  const isIp = /^\d{1,3}(?:\.\d{1,3}){3}$/.test(p.host);

  if (SHORTENERS.has(p.host)) add("shortener", "warn");
  if (RISKY_TLDS.test(p.host)) add("risky_tld", "warn");
  if (isIp) add("ip_host", "bad");
  if (p.host.includes("xn--")) add("punycode", "bad");
  if (p.userinfo) add("userinfo", "bad");
  if (!isIp && BRANDS.test(p.domain) && /[-\d]/.test(p.domain)) add("lookalike", "bad");
  if (p.subdomain && BRANDS.test(p.subdomain) && !BRANDS.test(p.domain)) add("brand_in_subdomain", "bad");
  if (p.subdomain.split(".").filter(Boolean).length >= 3) add("deep_subdomains", "warn");
  if ((p.domain.match(/-/g) ?? []).length >= 3) add("many_hyphens", "warn");
  if (p.scheme !== "https") add("no_https", "warn");
  return flags;
}

export function decideVerdict(flags: UrlFlag[], reputation: UrlCheck): UrlVerdict {
  const bad = flags.filter((f) => f.level === "bad").length;
  if (reputation.status === "flagged" || bad >= 2) return "dangerous";
  if (bad === 1 || flags.length > 0) return "suspicious";
  return reputation.status === "no_match" ? "no_indicators" : "unverified";
}
