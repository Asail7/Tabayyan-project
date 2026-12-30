import type { AnalysisResult, UrlCheck } from "./ai/schema";

export const MAX_INPUT_CHARS = 8000;
export const MIN_INPUT_CHARS = 8;

/** Where the text came from (a hint for the analyst, chosen by the user). */
export const CHANNELS = ["sms", "email", "chat", "incident"] as const;
export type Channel = (typeof CHANNELS)[number];

/** Contract for POST /api/analyze */
export type AnalyzeSuccess = {
  ok: true;
  engine: "ai" | "fallback";
  result: AnalysisResult;
  url_checks: UrlCheck[];
  /** What was hidden before analysis, e.g. { phone: 1, card: 1 } */
  redactions: Record<string, number>;
  /** The text that was actually analyzed: sensitive data hidden, links defanged. */
  redacted_text: string;
};

export type AnalyzeFailure = {
  ok: false;
  error: "rate_limited" | "too_long" | "invalid_input" | "server_error";
};

export type AnalyzeResponse = AnalyzeSuccess | AnalyzeFailure;

/* ───────────── link analysis: POST /api/check-url ───────────── */

export type UrlFlagCode =
  | "shortener"
  | "risky_tld"
  | "ip_host"
  | "punycode"
  | "lookalike"
  | "userinfo"
  | "no_https"
  | "deep_subdomains"
  | "brand_in_subdomain"
  | "many_hyphens";

export type UrlFlag = { code: UrlFlagCode; level: "bad" | "warn" };

/** "no_indicators" and "unverified" never mean "safe". */
export type UrlVerdict = "dangerous" | "suspicious" | "no_indicators" | "unverified";

export type UrlReport = {
  defanged: string;
  scheme: string;
  subdomain: string;
  domain: string;
  tld: string;
  path: string;
  flags: UrlFlag[];
  reputation: UrlCheck;
  verdict: UrlVerdict;
};

export type CheckUrlSuccess = { ok: true; report: UrlReport };
export type CheckUrlFailure = {
  ok: false;
  error: "invalid_url" | "rate_limited" | "too_long" | "server_error";
};
export type CheckUrlResponse = CheckUrlSuccess | CheckUrlFailure;
