"use client";

import { useId } from "react";
import type { Locale } from "@/i18n/config";
import { dictionaries } from "@/i18n/dictionary";
import type { IncidentDraft, IncidentType, Priority, Severity } from "@/lib/ai/schema";
import { SEVERITY_STYLE } from "./styles";

export type Edit = {
  type: IncidentType;
  severity: Severity;
  priority: Priority;
  /** indexes (in the sorted actions list) the user unticked */
  skipped: number[];
};

type Action = IncidentDraft["immediate_actions"][number];

type Props = {
  locale: Locale;
  incident: IncidentDraft;
  allIncidents: IncidentDraft[];
  actions: Action[]; // already sorted by `order`
  edit: Edit;
  onEdit: (next: Edit) => void;
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-7">
      <h4 className="mb-3 font-display text-lg font-extrabold">{title}</h4>
      {children}
    </section>
  );
}

function Select<T extends string>(props: {
  label: string;
  value: T;
  options: Record<T, string>;
  suggested: T;
  suggestedText: string;
  onChange: (v: T) => void;
}) {
  const id = useId();
  const { label, value, options, suggested, suggestedText, onChange } = props;
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">{label}</label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="w-full rounded-lg border border-line bg-surface2 px-3 py-2"
      >
        {(Object.keys(options) as T[]).map((k) => (
          <option key={k} value={k}>{options[k]}</option>
        ))}
      </select>
      {value !== suggested && (
        <p className="mt-1 text-xs text-muted">{suggestedText.replace("{v}", options[suggested])}</p>
      )}
    </div>
  );
}

export function IncidentCard({ locale, incident, allIncidents, actions, edit, onEdit }: Props) {
  const t = dictionaries[locale].result;
  const sev = SEVERITY_STYLE[edit.severity];
  const changed =
    edit.type !== incident.type || edit.severity !== incident.severity || edit.priority !== incident.priority;

  const related = incident.related_to
    .map((ref) => allIncidents.find((i) => i.ref === ref))
    .filter((i): i is IncidentDraft => Boolean(i));

  const toggleAction = (idx: number) =>
    onEdit({
      ...edit,
      skipped: edit.skipped.includes(idx) ? edit.skipped.filter((i) => i !== idx) : [...edit.skipped, idx],
    });

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface sm:flex-row">
      {/* the severity is a physical tab on the card */}
      <div className={`flex items-center justify-center px-4 py-2 text-brand-ink sm:w-14 sm:px-0 sm:py-0 ${sev.solid}`}>
        <span className="font-display text-lg font-black sm:[writing-mode:vertical-rl]">
          <span className="sr-only">{t.severityLabel}: </span>
          {t.severity[edit.severity]}
        </span>
      </div>

      <div className="min-w-0 flex-1 p-5 sm:p-7">
        <header>
          <p className="font-display text-3xl font-black leading-tight sm:text-4xl">{t.types[edit.type]}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
            <span>{t.priorityLabel}: {t.priority[edit.priority]}</span>
            <span>{t.certaintyLabel}: {t.certainty[incident.certainty]}</span>
            <span>{t.confidenceLabel}: {t.confidence[incident.confidence]}</span>
            {changed && (
              <span className="rounded-full bg-brand px-2.5 py-0.5 text-xs font-bold text-brand-ink">{t.editedTag}</span>
            )}
          </div>
          <h3 className="mt-5 text-xl font-bold leading-snug">{incident.title}</h3>
          <p className="mt-1 leading-relaxed text-muted">{incident.summary}</p>
          {related.length > 0 && (
            <p className={`mt-4 rounded-lg px-3 py-2 text-sm ${sev.tint}`}>
              {t.relatedTo}: {related.map((r) => `«${r.title}»`).join("، ")}
              {incident.relation_note ? ` — ${incident.relation_note}` : ""}
            </p>
          )}
        </header>

        <Section title={t.warningSigns}>
          {incident.warning_signs.length === 0 ? (
            <p className="text-sm text-muted">{t.noSigns}</p>
          ) : (
            <ul className="space-y-3">
              {incident.warning_signs.map((w, i) => (
                <li key={i} className="rounded-xl border border-line bg-surface2 p-3.5">
                  <p className="font-semibold">{w.sign}</p>
                  {w.evidence && (
                    <p className="mt-2 border-s-4 border-brand ps-3 text-sm leading-relaxed text-muted">
                      <q>{w.evidence}</q>
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title={t.actions}>
          <p className="mb-3 text-sm text-muted">{t.actionsHint}</p>
          <ol className="list-none space-y-2">
            {actions.map((a, idx) => {
              const skipped = edit.skipped.includes(idx);
              return (
                <li key={idx}>
                  <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line p-3.5 transition-colors has-[:checked]:border-brand has-[:checked]:bg-brand/5">
                    <input
                      type="checkbox"
                      checked={!skipped}
                      onChange={() => toggleAction(idx)}
                      className="mt-1 size-5 shrink-0 accent-brand"
                    />
                    <span className={skipped ? "opacity-50" : ""}>
                      <span className="block font-semibold">{idx + 1}. {a.action}</span>
                      <span className="mt-0.5 block text-sm text-muted">{a.why}</span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ol>
        </Section>

        <details className="mt-6 rounded-xl border border-line p-3.5">
          <summary className="cursor-pointer font-bold">{t.whyThis}</summary>
          <p className="mt-3 leading-relaxed">{incident.explanation}</p>
          {incident.affected_assets.length > 0 && (
            <>
              <h5 className="mt-4 font-semibold">{t.affected}</h5>
              <ul className="mt-1 list-disc ps-5 text-muted">
                {incident.affected_assets.map((a, i) => <li key={i}>{a}</li>)}
              </ul>
            </>
          )}
        </details>

        {incident.recommendations.length > 0 && (
          <Section title={t.recommendations}>
            <ul className="list-disc space-y-1 ps-5 text-muted">
              {incident.recommendations.map((r, i) => <li key={i}>{r}</li>)}
            </ul>
          </Section>
        )}

        <details className="mt-6 rounded-xl border border-line p-3.5">
          <summary className="cursor-pointer font-bold">{t.editClass}</summary>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <Select label={t.fieldType} value={edit.type} options={t.types} suggested={incident.type}
              suggestedText={t.aiSuggested} onChange={(type) => onEdit({ ...edit, type })} />
            <Select label={t.fieldSeverity} value={edit.severity} options={t.severity} suggested={incident.severity}
              suggestedText={t.aiSuggested} onChange={(severity) => onEdit({ ...edit, severity })} />
            <Select label={t.fieldPriority} value={edit.priority} options={t.priority} suggested={incident.priority}
              suggestedText={t.aiSuggested} onChange={(priority) => onEdit({ ...edit, priority })} />
          </div>
        </details>
      </div>
    </article>
  );
}
