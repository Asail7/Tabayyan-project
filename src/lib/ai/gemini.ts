import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import type { UrlCheck } from "./schema";
import { AnalysisResultSchema, analysisJsonSchema, type AnalysisResult } from "./schema";
import { SYSTEM_INSTRUCTION, buildUserContent } from "./prompt";

export class AiUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AiUnavailableError";
  }
}

// Total time we allow for the AI (ms). Default 28s. For slow models while testing locally,
// set GEMINI_TIMEOUT_MS=60000 in .env.local.
const TOTAL_BUDGET_MS = Number(process.env.GEMINI_TIMEOUT_MS) || 28_000;
const MAX_ATTEMPTS = 3; // retries cover invalid JSON and temporary 5xx errors

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function statusOf(e: unknown): number | undefined {
  const s = (e as { status?: unknown } | null)?.status;
  if (typeof s === "number") return s;
  const m = e instanceof Error ? e.message.match(/"code"\s*:\s*(\d{3})/) : null;
  return m ? Number(m[1]) : undefined;
}

/* The schema we send to Gemini has no length limits (see schema.ts), so trim
   over-long values here instead of rejecting the whole answer. */
const MAX_LEN: Record<string, number> = {
  title: 100, summary: 300, explanation: 700, sign: 160, evidence: 200,
  action: 240, why: 240, relation_note: 240,
  clarifying_questions: 160, affected_assets: 120, recommendations: 240,
};
const MAX_ITEMS: Record<string, number> = {
  incidents: 5, warning_signs: 8, affected_assets: 8, immediate_actions: 8,
  recommendations: 6, related_to: 4, clarifying_questions: 3,
};

function clamp(node: unknown, key = ""): unknown {
  if (typeof node === "string") {
    const max = MAX_LEN[key];
    return max ? node.slice(0, max) : node;
  }
  if (Array.isArray(node)) {
    const max = MAX_ITEMS[key];
    return (max ? node.slice(0, max) : node).map((n) => clamp(n, key));
  }
  if (node && typeof node === "object") {
    return Object.fromEntries(
      Object.entries(node as Record<string, unknown>).map(([k, v]) => [k, clamp(v, k)])
    );
  }
  return node;
}

/**
 * Calls Gemini with structured output, then validates with Zod.
 * Throws AiUnavailableError for ANY failure so the caller can fall back to rules.
 *
 * GEMINI_MODEL: model ids change often and differ per account. If the server log says
 * "not found" (404), list the models your key can use and set GEMINI_MODEL (see .env.example).
 */
export async function analyzeWithGemini(
  redactedText: string,
  urlChecks: UrlCheck[],
  channel?: "sms" | "email" | "chat" | "incident"
): Promise<AnalysisResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new AiUnavailableError("GEMINI_API_KEY is not set");

  const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash";
  const ai = new GoogleGenAI({ apiKey, httpOptions: { apiVersion: "v1beta" } });
  const contents = buildUserContent({ redactedText, urlChecks, channel });

  // Gemini 3.x thinks by default (slow for this task). "LOW" keeps answers fast.
  // Set GEMINI_THINKING_LEVEL to MINIMAL | LOW | MEDIUM | HIGH, or OFF to omit it
  // (OFF is needed for older models that do not support thinking levels).
  const level = (process.env.GEMINI_THINKING_LEVEL?.trim() || "LOW").toUpperCase();
  const thinkingConfig =
    level === "OFF" ? undefined : { thinkingLevel: level as ThinkingLevel };

  const deadline = Date.now() + TOTAL_BUDGET_MS;
  let lastIssue = "unknown";

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const remaining = deadline - Date.now();
    if (remaining < 3000) break;

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), remaining - 500);
    try {
      const res = await ai.models.generateContent({
        model,
        contents,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: "application/json",
          responseJsonSchema: analysisJsonSchema,
          // no temperature: Gemini 3 is tuned for its default
          ...(thinkingConfig ? { thinkingConfig } : {}),
          abortSignal: ctrl.signal,
        },
      });

      const text = res.text;
      if (!text) throw new AiUnavailableError("empty response");

      const parsed = AnalysisResultSchema.safeParse(clamp(JSON.parse(text)));
      if (parsed.success) return parsed.data;

      lastIssue = parsed.error.issues
        .slice(0, 3)
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; ");
    } catch (e) {
      if (e instanceof SyntaxError) {
        lastIssue = "response was not valid JSON";
      } else if (e instanceof AiUnavailableError) {
        throw e;
      } else {
        const status = statusOf(e);
        if (status === 500 || status === 503) {
          // temporary overload ("high demand"): wait a little and try again
          lastIssue = `HTTP ${status} (temporary)`;
          await sleep(1500 * attempt);
        } else {
          // bad key / unknown model / quota (429) / timeout: retrying will not help
          throw new AiUnavailableError(
            (e instanceof Error ? `${e.name}: ${e.message}` : "request failed").slice(0, 300)
          );
        }
      }
    } finally {
      clearTimeout(timer);
    }
  }
  throw new AiUnavailableError(`gave up after retries (${lastIssue})`);
}
