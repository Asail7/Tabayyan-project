import type {
  IncidentType,
  Priority,
  Severity,
  UrlCheck,
} from "@/lib/ai/schema";

export type IncidentStatus = "open" | "in_progress" | "resolved";

/** A saved incident as returned by Supabase. */
export type IncidentRecord = {
  id: string;
  seq_no: number;
  created_at: string;
  type: IncidentType;
  severity: Severity;
  priority: Priority;
  status: IncidentStatus;
  ai_type: IncidentType;
  ai_severity: Severity;
  ai_priority: Priority;
  user_modified: boolean;
  confidence: "low" | "medium" | "high";
  certainty: "confirmed" | "likely" | "uncertain";
  engine: "ai" | "fallback";
  title: string;
  summary: string;
  explanation: string;
  relation_note: string | null;
  warning_signs: { sign: string; evidence: string | null }[];
  affected_assets: string[];
  immediate_actions: { order: number; action: string; why: string }[];
  recommendations: string[];
  url_checks: UrlCheck[];
};

export const INCIDENT_COLUMNS =
  "id,seq_no,created_at,type,severity,priority,status,ai_type,ai_severity,ai_priority,user_modified,confidence,certainty,engine,title,summary,explanation,relation_note,warning_signs,affected_assets,immediate_actions,recommendations,url_checks";

export const incCode = (n: number) => `INC-${String(n).padStart(4, "0")}`;

export function fmtDate(iso: string, locale: "ar" | "en"): string {
  return new Intl.DateTimeFormat(
    locale === "ar" ? "ar-SA-u-ca-gregory-nu-latn" : "en-GB",
    { year: "numeric", month: "short", day: "numeric" }
  ).format(new Date(iso));
}

/** yyyy-mm-dd in the user's local time zone */
export const localDay = (iso: string) => new Date(iso).toLocaleDateString("en-CA");
