/**
 * Prepares user text BEFORE it goes anywhere (AI, URL checks, logs):
 *  1. removes control / bidi-override characters
 *  2. redacts emails, IBANs, cards (Luhn), phones, national IDs,
 *     verification codes and passwords
 *  3. extracts links, strips query/fragment, and defangs them (hxxps://a[.]b)
 *
 * The original text is never stored or returned.
 */

export type RedactionCounts = Record<string, number>;

export type ExtractedUrl = {
  host: string;
  /** What we send to the reputation service: scheme + host + path, no query/fragment. */
  lookupUrl: string;
  /** Safe to display and to put in the AI prompt: hxxps://example[.]com/path */
  defanged: string;
};

export type Prepared = {
  text: string;
  redactions: RedactionCounts;
  urls: ExtractedUrl[];
};

const MAX_URLS = 5;

/* ───────────── helpers ───────────── */

const DIGIT_MAP = "٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹";
const normalizeDigits = (s: string) =>
  s.replace(/[٠-٩۰-۹]/g, (d) => String(DIGIT_MAP.indexOf(d) % 10));

function luhn(digits: string): boolean {
  let sum = 0;
  let alt = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = digits.charCodeAt(i) - 48;
    if (alt) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alt = !alt;
  }
  return sum % 10 === 0;
}

function redact(
  text: string,
  re: RegExp,
  kind: string,
  label: string,
  counts: RedactionCounts,
  accept?: (match: string) => boolean
): string {
  return text.replace(re, (match) => {
    if (accept && !accept(match)) return match;
    counts[kind] = (counts[kind] ?? 0) + 1;
    return `[${label}_${counts[kind]}]`;
  });
}

/* ───────────── patterns ───────────── */

const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi;
const IBAN_RE = /\bSA\d{2}[\s-]?(?:[A-Z0-9]{4}[\s-]?){4}[A-Z0-9]{4}\b/gi; // Saudi IBAN, 24 chars
const CARD_RE = /(?<!\d)(?:\d[ -]?){12,18}\d(?!\d)/g;
const PHONE_SA_RE = /(?<!\d)(?:(?:\+|00)966[\s-]?|0)?5\d{8}(?!\d)/g;
const PHONE_SA_SPACED_RE = /(?<!\d)0?5\d[\s-]\d{3}[\s-]\d{4}(?!\d)/g;
const PHONE_INTL_RE = /(?<!\d)(?:\+|00)\d{1,3}[\s-]?\d{6,12}(?!\d)/g;
const ID_RE = /(?<!\d)[12]\d{9}(?!\d)/g; // Saudi national / iqama number

const OTP_RE =
  /((?:رمز(?:\s+التحقق)?|كود(?:\s+التحقق)?|\botp\b|verification\s+code|\bcode\b)[^\d\n]{0,25}?)(\d{4,8})(?!\d)/gi;
const PASSWORD_RE =
  /((?:كلمة\s+(?:المرور|السر)|الباسورد|\bpassword\b|\bpasscode\b|\bpin\b)\s*(?:هي|هو|is|:|=)\s*)(\S{3,})/gi;

const URL_SCHEME_RE = /\b(?:https?:\/\/|www\.)[^\s<>"'«»]+/gi;
const URL_BARE_RE =
  /\b(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:com|net|org|info|xyz|top|click|link|online|site|me|app|ly|gl|cc|tk|ml|ga|cf|gq|icu|vip|shop|live|co|sa|ae|help|support|page|cfd|sbs)\b(?:\/[^\s<>"'«»]*)?/gi;

const SENTINEL_OPEN = "⟦";
const SENTINEL_CLOSE = "⟧";

/* ───────────── URL handling ───────────── */

function toExtracted(raw: string): ExtractedUrl | null {
  const trimmed = raw.replace(/[.,;:!?)\]}،؛]+$/u, "");
  try {
    const u = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
    if (!u.hostname.includes(".")) return null;
    const path = u.pathname === "/" ? "" : u.pathname.slice(0, 100);
    const lookupUrl = `${u.protocol}//${u.hostname}${path}`;
    const defanged = lookupUrl.replace(/^http/i, "hxxp").replace(/\./g, "[.]");
    return { host: u.hostname, lookupUrl, defanged };
  } catch {
    return null;
  }
}

function extractUrls(text: string): { text: string; urls: ExtractedUrl[]; defangedByIndex: string[] } {
  const urls: ExtractedUrl[] = [];
  const defangedByIndex: string[] = [];
  const seen = new Map<string, number>();

  const swap = (match: string) => {
    const ex = toExtracted(match);
    if (!ex) return match;
    let idx = seen.get(ex.lookupUrl);
    if (idx === undefined) {
      idx = defangedByIndex.length;
      seen.set(ex.lookupUrl, idx);
      defangedByIndex.push(ex.defanged);
      if (urls.length < MAX_URLS) urls.push(ex); // only the first few are looked up
    }
    return `${SENTINEL_OPEN}U${idx}${SENTINEL_CLOSE}`;
  };

  let out = text.replace(URL_SCHEME_RE, swap);
  out = out.replace(URL_BARE_RE, swap);
  return { text: out, urls, defangedByIndex };
}

/* ───────────── main ───────────── */

export function prepareInput(raw: string): Prepared {
  const counts: RedactionCounts = {};

  // 1. clean control characters, bidi overrides and our own sentinels
  let text = raw
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u202A-\u202E⟦⟧]/g, "")
    .replace(/\r\n?/g, "\n");

  // 2. same digits everywhere
  text = normalizeDigits(text);

  // 3. emails first (so their domains are not mistaken for links)
  text = redact(text, EMAIL_RE, "email", "EMAIL", counts);

  // 4. links → sentinels, so numbers inside links are not redacted by mistake
  const ex = extractUrls(text);
  text = ex.text;

  // 5. sensitive numbers
  text = redact(text, IBAN_RE, "iban", "IBAN", counts);
  text = redact(text, CARD_RE, "card", "CARD", counts, (m) => {
    const d = m.replace(/\D/g, "");
    return d.length >= 13 && d.length <= 19 && luhn(d);
  });
  text = redact(text, PHONE_SA_RE, "phone", "PHONE", counts);
  text = redact(text, PHONE_SA_SPACED_RE, "phone", "PHONE", counts);
  text = redact(text, PHONE_INTL_RE, "phone", "PHONE", counts);
  text = redact(text, ID_RE, "id", "ID", counts);

  // 6. verification codes and passwords
  text = text.replace(OTP_RE, (_m, lead: string) => {
    counts.secret = (counts.secret ?? 0) + 1;
    return `${lead}[CODE]`;
  });
  text = text.replace(PASSWORD_RE, (_m, lead: string) => {
    counts.secret = (counts.secret ?? 0) + 1;
    return `${lead}[SECRET]`;
  });

  // 7. put defanged links back
  text = text.replace(
    new RegExp(`${SENTINEL_OPEN}U(\\d+)${SENTINEL_CLOSE}`, "g"),
    (_m, i: string) => ex.defangedByIndex[Number(i)] ?? "[LINK]"
  );

  text = text.replace(/\n{4,}/g, "\n\n\n").trim();
  return { text, redactions: counts, urls: ex.urls };
}
