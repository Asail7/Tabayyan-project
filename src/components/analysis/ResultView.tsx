"use client";

import { useMemo, useState } from "react";
import type { Locale } from "@/i18n/config";
import { dictionaries } from "@/i18n/dictionary";
import type { AnalyzeSuccess } from "@/lib/api-types";
import type { ConfirmPayload, Severity } from "@/lib/ai/schema";
import { AuthForm } from "@/components/auth/AuthForm";
import { getSupabase, supabaseConfigured } from "@/lib/supabase/client";
import { IncidentCard, type Edit } from "./IncidentCard";
import { EvidenceText } from "./EvidenceText";
import { RiskMeter } from "./RiskMeter";
import { SEVERITY_LEVEL, SEVERITY_ORDER } from "./styles";

type Props = {
  locale: Locale;
  data: AnalyzeSuccess;
  onEditText: () => void;
  onCancel: () => void;
  onSaved: () => void;
};

export function ResultView({ locale, data, onEditText, onCancel, onSaved }: Props) {
  const tx = dictionaries[locale];
  const t = tx.result;
  const { result } = data;
  const incidents = result.incidents;

  const sortedActions = useMemo(
    () =>
      Object.fromEntries(
        incidents.map((i) => [i.ref, [...i.immediate_actions].sort((a, b) => a.order - b.order)])
      ),
    [incidents]
  );

  const [edits, setEdits] = useState<Record<string, Edit>>(() =>
    Object.fromEntries(
      incidents.map((i) => [i.ref, { type: i.type, severity: i.severity, priority: i.priority, skipped: [] }])
    )
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needLogin, setNeedLogin] = useState(false);

  const keptCount = (ref: string) => (sortedActions[ref]?.length ?? 0) - (edits[ref]?.skipped.length ?? 0);
  const hasEmpty = incidents.some((i) => keptCount(i.ref) < 1);

  const topSeverity: Severity | null = SEVERITY_ORDER.find((s) =>
    incidents.some((i) => edits[i.ref]?.severity === s)
  ) ?? null;

  const quotes = useMemo(
    () => incidents.flatMap((i) => i.warning_signs.map((w) => w.evidence).filter((e): e is string => Boolean(e))),
    [incidents]
  );

  async function save() {
    setError(null);
    setSaving(true);

    const payload: ConfirmPayload = {
      engine: data.engine,
      input_kind: result.input_kind,
      language: result.language,
      url_checks: data.url_checks,
      redacted_source: null,
      incidents: incidents.map((inc) => {
        const e = edits[inc.ref];
        return {
          draft: inc,
          final: {
            type: e.type,
            severity: e.severity,
            priority: e.priority,
            immediate_actions: sortedActions[inc.ref]
              .filter((_, idx) => !e.skipped.includes(idx))
              .map((a, n) => ({ ...a, order: n + 1 })),
          },
        };
      }),
    };

    try {
      const res = await fetch("/api/incidents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) onSaved();
      else if (res.status === 401) setNeedLogin(true);
      else if (res.status === 503) setError(tx.errors.not_configured);
      else setError(tx.errors.save_failed);
    } catch {
      setError(tx.errors.network);
    } finally {
      setSaving(false);
    }
  }

  /** Analysis needs no account; saving does. */
  async function confirm() {
    setError(null);
    if (!supabaseConfigured) {
      setError(tx.errors.not_configured);
      return;
    }
    const { data: auth } = await getSupabase().auth.getSession();
    if (!auth.session) {
      setNeedLogin(true);
      return;
    }
    await save();
  }

  const redactionText = Object.entries(data.redactions)
    .map(([k, n]) => {
      const kinds = t.redactionKinds as Record<string, string>;
      return `${kinds[k] ?? k} ×${n}`;
    })
    .join("، ");

  const counts = SEVERITY_ORDER.map((k) => ({
    k,
    n: incidents.filter((i) => edits[i.ref]?.severity === k).length,
  })).filter((x) => x.n > 0);

  const DOT: Record<Severity, string> = {
    critical: "bg-sev-critical", high: "bg-sev-high", medium: "bg-sev-medium", low: "bg-sev-low",
  };

  return (
    <div className="space-y-8">
      {/* overall classification */}
      <section className="border-t border-line pt-10">
        {topSeverity ? (
          <>
            <RiskMeter
              lit={SEVERITY_LEVEL[topSeverity]}
              tone={topSeverity}
              word={t.severity[topSeverity]}
              label={tx.evidence.risk}
            />
            <div className="mt-6 flex flex-wrap items-center gap-2">
              <span className="font-display text-xl font-extrabold">
                {t.incidentsCount.replace("{n}", String(incidents.length))}
              </span>
              {counts.map(({ k, n }) => (
                <span key={k} className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-0.5 text-sm font-medium">
                  <span className={`size-2.5 rounded-full ${DOT[k]}`} />
                  {n} {t.severity[k]}
                </span>
              ))}
            </div>
          </>
        ) : (
          <p className="text-lg text-muted">{t.noIncidents}</p>
        )}
      </section>

      {data.engine === "fallback" && (
        <div role="note" className="rounded-2xl border-2 border-sev-medium bg-sev-medium/10 p-5">
          <p className="font-display text-lg font-extrabold">{t.engineFallbackTitle}</p>
          <p className="mt-1 text-sm">{t.engineFallbackBody}</p>
        </div>
      )}

      {/* what we analyzed, with evidence highlighted */}
      {data.redacted_text && (
        <section className="rounded-2xl border border-line bg-surface p-5 sm:p-7">
          <h2 className="font-display text-xl font-extrabold">{tx.evidence.title}</h2>
          <p className="mt-1 text-sm text-muted">{tx.evidence.hint}</p>
          <div className="mt-4 rounded-xl bg-surface2 p-4">
            <EvidenceText text={data.redacted_text} quotes={quotes} />
          </div>
          {quotes.length === 0 && <p className="mt-3 text-sm text-muted">{tx.evidence.none}</p>}
          {redactionText && (
            <p className="mt-4 text-sm text-muted">
              {t.redacted} {redactionText}
            </p>
          )}
        </section>
      )}

      {data.url_checks.length > 0 && (
        <section className="rounded-2xl border border-line bg-surface p-5 sm:p-7">
          <h2 className="font-display text-xl font-extrabold">{t.urlsTitle}</h2>
          <ul className="mt-3 space-y-3">
            {data.url_checks.map((u, i) => (
              <li key={i} className="text-sm">
                <span dir="ltr" className="block break-all font-mono text-base">{u.url_defanged}</span>
                <span className={u.status === "flagged" ? "font-semibold text-sev-critical" : "text-muted"}>
                  {t.urlStatus[u.status]}
                  {u.source ? ` · ${t.urlSource.replace("{v}", u.source)}` : ""}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted">{t.urlsNote}</p>
        </section>
      )}

      {result.needs_more_info && result.clarifying_questions.length > 0 && (
        <section className="rounded-2xl border border-line bg-surface p-5 sm:p-7">
          <h2 className="font-display text-xl font-extrabold">{t.moreInfoTitle}</h2>
          <ul className="mt-3 list-disc space-y-1 ps-5">
            {result.clarifying_questions.map((q, i) => <li key={i}>{q}</li>)}
          </ul>
          <button
            type="button"
            onClick={onEditText}
            className="mt-4 rounded-full border border-brand px-5 py-2 text-sm font-bold text-brand hover:bg-brand hover:text-brand-ink"
          >
            {t.editText}
          </button>
        </section>
      )}

      {incidents.length > 0 && (
        <div className="space-y-5">
          {incidents.map((inc) => (
            <IncidentCard
              key={inc.ref}
              locale={locale}
              incident={inc}
              allIncidents={incidents}
              actions={sortedActions[inc.ref]}
              edit={edits[inc.ref]}
              onEdit={(next) => setEdits((prev) => ({ ...prev, [inc.ref]: next }))}
            />
          ))}
        </div>
      )}

      {needLogin && (
        <section className="rounded-2xl border-2 border-brand bg-surface p-5 sm:p-7">
          <h2 className="font-display text-xl font-extrabold">{tx.auth.saveNeedsLogin}</h2>
          <div className="mt-4 max-w-sm">
            <AuthForm
              locale={locale}
              onSuccess={() => {
                setNeedLogin(false);
                void save();
              }}
            />
          </div>
        </section>
      )}

      <div className="sticky bottom-0 z-20 -mx-4 border-t border-line bg-paper/90 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
        {error && <p role="alert" className="mb-2 text-sm font-semibold text-sev-critical">{error}</p>}
        {hasEmpty && <p className="mb-2 text-sm text-muted">{t.needAction}</p>}
        <div className="flex flex-wrap gap-2">
          {incidents.length > 0 && (
            <button
              type="button"
              onClick={confirm}
              disabled={saving || hasEmpty}
              className="rounded-full bg-brand px-7 py-2.5 font-display text-base font-extrabold text-brand-ink hover:bg-brand-hover disabled:opacity-40"
            >
              {saving ? t.confirming : t.confirm}
            </button>
          )}
          <button
            type="button"
            onClick={onEditText}
            className="rounded-full border border-line px-5 py-2.5 font-semibold hover:border-ink"
          >
            {t.editText}
          </button>
          <button type="button" onClick={onCancel} className="rounded-full px-5 py-2.5 font-semibold text-muted hover:text-ink">
            {t.cancel}
          </button>
        </div>
      </div>
    </div>
  );
}
