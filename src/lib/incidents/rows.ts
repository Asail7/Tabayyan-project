import { randomUUID } from "node:crypto";
import type { ConfirmPayload } from "@/lib/ai/schema";

/**
 * Turns the confirmed payload into database rows.
 *  - ai_* columns keep the AI's original classification; the others hold what the user approved.
 *  - local refs ("i1") become real UUIDs so related incidents stay linked.
 *  - the original text is never stored: redacted_source is always null.
 */
export function buildIncidentRows(payload: ConfirmPayload, userId: string) {
  const groupId = randomUUID();
  const ids = new Map<string, string>(
    payload.incidents.map((i) => [i.draft.ref, randomUUID()])
  );

  return payload.incidents.map(({ draft, final }) => ({
    id: ids.get(draft.ref) as string,
    user_id: userId,
    group_id: groupId,
    related_to: draft.related_to
      .map((r) => ids.get(r))
      .filter((x): x is string => Boolean(x)),

    ai_type: draft.type,
    ai_severity: draft.severity,
    ai_priority: draft.priority,

    type: final.type,
    severity: final.severity,
    priority: final.priority,
    status: "open" as const,

    confidence: draft.confidence,
    certainty: draft.certainty,
    engine: payload.engine,
    input_kind: payload.input_kind,
    language: payload.language,

    title: draft.title,
    summary: draft.summary,
    explanation: draft.explanation,
    relation_note: draft.relation_note,

    warning_signs: draft.warning_signs,
    affected_assets: draft.affected_assets,
    immediate_actions: final.immediate_actions,
    recommendations: draft.recommendations,
    url_checks: payload.url_checks,

    redacted_source: null,
  }));
}
