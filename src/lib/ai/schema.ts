import { z } from "zod"; // requires zod >= 4 (z.toJSONSchema)

/* ───────────── Enums (single source of truth) ───────────── */

export const INCIDENT_TYPES = [
  "phishing",
  "account_compromise",
  "malware",
  "data_breach",
  "suspicious_activity",
  "other",
] as const;

export const SEVERITIES = ["critical", "high", "medium", "low"] as const;
export const PRIORITIES = ["urgent", "high", "normal", "low"] as const;
export const CONFIDENCES = ["low", "medium", "high"] as const; // descriptive, NOT a calibrated probability
export const CERTAINTIES = ["confirmed", "likely", "uncertain"] as const;
export const INPUT_KINDS = [
  "suspicious_message", // only a message / link was pasted
  "incident_description", // user describes what happened
  "both", // message + description of what happened
  "unclear", // not enough to tell
] as const;
export const ENGINES = ["ai", "fallback"] as const;
export const STATUSES = ["open", "in_progress", "resolved"] as const;

export type IncidentType = (typeof INCIDENT_TYPES)[number];
export type Severity = (typeof SEVERITIES)[number];
export type Priority = (typeof PRIORITIES)[number];

const text = (max: number) => z.string().trim().min(1).max(max);
const REF = /^i[1-5]$/;

/* ───────────── What Gemini returns ───────────── */

export const WarningSignSchema = z.object({
  sign: text(160),
  // Short VERBATIM quote from the input that supports the sign.
  // null when the sign comes from absence/inference (e.g. "no official sender").
  evidence: z.string().trim().max(200).nullable(),
});

export const ImmediateActionSchema = z.object({
  order: z.number().int().min(1).max(10),
  action: text(240),
  why: text(240),
});

export const IncidentDraftSchema = z.object({
  ref: z.string().regex(REF), // "i1".."i5" — local ref, mapped to UUIDs on save
  type: z.enum(INCIDENT_TYPES),
  severity: z.enum(SEVERITIES),
  priority: z.enum(PRIORITIES),
  confidence: z.enum(CONFIDENCES),
  certainty: z.enum(CERTAINTIES),
  title: text(100),
  summary: text(300),
  explanation: text(700),
  warning_signs: z.array(WarningSignSchema).max(8),
  affected_assets: z.array(text(120)).max(8),
  immediate_actions: z.array(ImmediateActionSchema).min(1).max(8),
  recommendations: z.array(text(240)).max(6),
  related_to: z.array(z.string().regex(REF)).max(4),
  relation_note: z.string().trim().max(240).nullable(),
});

export const AnalysisResultSchema = z
  .object({
    input_kind: z.enum(INPUT_KINDS),
    language: z.enum(["ar", "en"]),
    needs_more_info: z.boolean(),
    clarifying_questions: z.array(text(160)).max(3),
    incidents: z.array(IncidentDraftSchema).max(5), // may be empty if nothing security-related
  })
  .superRefine((val, ctx) => {
    const refs = new Set<string>();
    for (const inc of val.incidents) {
      if (refs.has(inc.ref)) {
        ctx.addIssue({ code: "custom", message: `duplicate ref ${inc.ref}` });
      }
      refs.add(inc.ref);
    }
    for (const inc of val.incidents) {
      for (const r of inc.related_to) {
        if (!refs.has(r) || r === inc.ref) {
          ctx.addIssue({
            code: "custom",
            message: `invalid related_to "${r}" in ${inc.ref}`,
          });
        }
      }
    }
  });

export type IncidentDraft = z.infer<typeof IncidentDraftSchema>;
export type AnalysisResult = z.infer<typeof AnalysisResultSchema>;

/**
 * JSON Schema for Gemini structured output (pass as responseJsonSchema).
 * Generated from Zod so the two never drift apart.
 * Phase 3: verify the installed @google/genai version accepts it as-is.
 */
const rawJsonSchema = z.toJSONSchema(AnalysisResultSchema, {
  target: "draft-7",
}) as Record<string, unknown>;
delete rawJsonSchema.$schema;

/**
 * Gemini rejects schemas with too many length/size constraints ("too many states").
 * So the schema we SEND keeps only structure + enums; the limits (max lengths,
 * array sizes, ref pattern) are stated in the prompt and enforced by Zod afterwards.
 */
const DROP_KEYS = new Set([
  "maxLength", "minLength", "maxItems", "minItems", "pattern",
  "minimum", "maximum", "additionalProperties", "format",
]);
function simplify(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(simplify);
  if (node && typeof node === "object") {
    return Object.fromEntries(
      Object.entries(node as Record<string, unknown>)
        .filter(([k]) => !DROP_KEYS.has(k))
        .map(([k, v]) => [k, simplify(v)])
    );
  }
  return node;
}
export const analysisJsonSchema = simplify(rawJsonSchema) as Record<string, unknown>;

/* ───────────── URL reputation (computed by the server, not the AI) ───────────── */

export const UrlCheckSchema = z.object({
  url_defanged: z.string().max(300), // hxxps://example[.]com/path (query stripped)
  status: z.enum(["flagged", "no_match", "not_checked"]),
  source: z.string().max(80).nullable(), // e.g. "Google Safe Browsing"
  threat_types: z.array(z.string().max(60)).max(5),
});
export type UrlCheck = z.infer<typeof UrlCheckSchema>;

/* ───────────── What the client sends on "Confirm" → /api/incidents ───────────── */

export const ConfirmPayloadSchema = z.object({
  engine: z.enum(ENGINES),
  input_kind: z.enum(INPUT_KINDS),
  language: z.enum(["ar", "en"]),
  url_checks: z.array(UrlCheckSchema).max(10).default([]),
  // Optional: store the REDACTED original text (off by default).
  redacted_source: z.string().max(8000).nullable().default(null),
  incidents: z
    .array(
      z.object({
        draft: IncidentDraftSchema, // untouched AI output → ai_* columns
        final: z.object({
          // what the user approved
          type: z.enum(INCIDENT_TYPES),
          severity: z.enum(SEVERITIES),
          priority: z.enum(PRIORITIES),
          immediate_actions: z.array(ImmediateActionSchema).min(1).max(8),
        }),
      })
    )
    .min(1)
    .max(5),
});
export type ConfirmPayload = z.infer<typeof ConfirmPayloadSchema>;

/* ───────────── Anti-hallucination helper ───────────── */

const norm = (s: string) =>
  s.toLowerCase().replace(/\s+/g, " ").replace(/[“”"'`]/g, "").trim();

/**
 * If a warning sign's "evidence" quote does not actually appear in the
 * (redacted) input, drop the quote rather than show an invented one.
 */
export function verifyEvidence(
  result: AnalysisResult,
  redactedSource: string
): AnalysisResult {
  const haystack = norm(redactedSource);
  return {
    ...result,
    incidents: result.incidents.map((inc) => ({
      ...inc,
      warning_signs: inc.warning_signs.map((w) =>
        w.evidence && !haystack.includes(norm(w.evidence))
          ? { ...w, evidence: null }
          : w
      ),
    })),
  };
}
