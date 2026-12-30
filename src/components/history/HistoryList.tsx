"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { Locale } from "@/i18n/config";
import { dictionaries } from "@/i18n/dictionary";
import { useSession } from "@/hooks/useSession";
import { getSupabase } from "@/lib/supabase/client";
import {
  INCIDENT_COLUMNS, fmtDate, incCode, type IncidentRecord, type IncidentStatus,
} from "@/lib/incidents/types";
import { SEVERITY_ORDER, SEVERITY_STYLE } from "@/components/analysis/styles";
import { PageTitle } from "@/components/pages/PageTitle";

type Range = "all" | "d7" | "d30" | "d90";
const DAYS: Record<Range, number> = { all: Infinity, d7: 7, d30: 30, d90: 90 };

const field =
  "w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-sm outline-none focus:border-brand focus:ring-4 focus:ring-brand/20";
const chip = (on: boolean) =>
  `rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors ${
    on ? "border-brand bg-brand text-brand-ink" : "border-line text-muted hover:border-ink hover:text-ink"
  }`;

export function HistoryList({ locale }: { locale: Locale }) {
  const tx = dictionaries[locale];
  const t = tx.history;
  const r = tx.result;
  const { user, loading } = useSession();

  const [rows, setRows] = useState<IncidentRecord[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [type, setType] = useState("");
  const [severity, setSeverity] = useState("");
  const [status, setStatus] = useState("");
  const [range, setRange] = useState<Range>("all");
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      const { data, error } = await getSupabase()
        .from("incidents")
        .select(INCIDENT_COLUMNS)
        .order("created_at", { ascending: false })
        .limit(300);
      if (cancelled) return;
      if (error) setError(t.loadError);
      else setRows(data as unknown as IncidentRecord[]);
    })();
    return () => { cancelled = true; };
  }, [user, t.loadError]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const cutoff = Date.now() - DAYS[range] * 86_400_000;
    return (rows ?? []).filter((x) => {
      if (type && x.type !== type) return false;
      if (severity && x.severity !== severity) return false;
      if (status && x.status !== status) return false;
      if (range !== "all" && new Date(x.created_at).getTime() < cutoff) return false;
      if (needle && !(x.title + " " + x.summary).toLowerCase().includes(needle)) return false;
      return true;
    });
  }, [rows, q, type, severity, status, range]);

  async function setRowStatus(id: string, next: IncidentStatus) {
    setError(null);
    const { error } = await getSupabase().from("incidents").update({ status: next }).eq("id", id);
    if (error) return setError(t.updateError);
    setRows((prev) => prev?.map((x) => (x.id === id ? { ...x, status: next } : x)) ?? prev);
  }

  async function remove(id: string) {
    if (pendingDelete !== id) return setPendingDelete(id);
    setError(null);
    const { error } = await getSupabase().from("incidents").delete().eq("id", id);
    if (error) return setError(t.updateError);
    setPendingDelete(null);
    setRows((prev) => prev?.filter((x) => x.id !== id) ?? prev);
  }

  const shell = (children: React.ReactNode) => (
    <div className="mx-auto max-w-6xl px-4 pt-14 sm:px-6">
      <PageTitle title={t.title} />
      {children}
    </div>
  );

  if (loading) return null;
  if (!user) {
    return shell(
      <div className="mt-10">
        <p className="text-lg text-muted">{t.loginRequired}</p>
        <Link href={`/${locale}/login`} className="mt-5 inline-block rounded-full bg-brand px-7 py-3 font-display font-extrabold text-brand-ink hover:bg-brand-hover">
          {tx.nav.login}
        </Link>
      </div>
    );
  }

  const hasFilters = Boolean(q || type || severity || status || range !== "all");

  return shell(
    <>
      <div className="mt-10 space-y-4 rounded-3xl border border-line bg-surface p-5">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.search} aria-label={t.search} className={field} />
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-semibold">
            {t.filterType}
            <select value={type} onChange={(e) => setType(e.target.value)} className={`${field} mt-1 font-normal`}>
              <option value="">{t.all}</option>
              {Object.entries(r.types).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label className="text-sm font-semibold">
            {t.filterStatus}
            <select value={status} onChange={(e) => setStatus(e.target.value)} className={`${field} mt-1 font-normal`}>
              <option value="">{t.all}</option>
              {Object.entries(t.status).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="me-1 text-sm font-semibold">{t.filterSeverity}</span>
          <button type="button" className={chip(severity === "")} onClick={() => setSeverity("")}>{t.all}</button>
          {SEVERITY_ORDER.map((k) => (
            <button key={k} type="button" className={chip(severity === k)} onClick={() => setSeverity(severity === k ? "" : k)}>
              {r.severity[k]}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="me-1 text-sm font-semibold">{t.range}</span>
          {(Object.keys(DAYS) as Range[]).map((k) => (
            <button key={k} type="button" className={chip(range === k)} onClick={() => setRange(k)}>{t.ranges[k]}</button>
          ))}
          {hasFilters && (
            <button
              type="button"
              onClick={() => { setQ(""); setType(""); setSeverity(""); setStatus(""); setRange("all"); }}
              className="ms-auto text-sm font-semibold text-brand hover:underline"
            >
              {t.reset}
            </button>
          )}
        </div>
      </div>

      {error && <p role="alert" className="mt-4 text-sm font-semibold text-sev-critical">{error}</p>}
      {rows === null && !error && <p className="mt-8 text-muted">…</p>}
      {rows !== null && rows.length === 0 && <p className="mt-8 text-lg text-muted">{t.empty}</p>}

      {rows !== null && rows.length > 0 && (
        <>
          <p className="mt-8 text-sm text-muted">{t.count.replace("{n}", String(filtered.length))}</p>
          {filtered.length === 0 && <p className="mt-3 text-muted">{t.emptyFiltered}</p>}
          <ul className="mt-3 border-t border-line">
            {filtered.map((x) => {
              const sev = SEVERITY_STYLE[x.severity];
              const actions = [...x.immediate_actions].sort((a, b) => a.order - b.order);
              return (
                <li key={x.id} className="border-b border-line">
                  <details className="group">
                    <summary className="grid cursor-pointer list-none grid-cols-[auto_minmax(0,1fr)] items-start gap-x-5 gap-y-1 py-6 sm:grid-cols-[7rem_minmax(0,1fr)_auto]">
                      <span className="outline-text font-latin text-4xl font-black leading-none sm:text-5xl" dir="ltr">
                        {String(x.seq_no).padStart(4, "0")}
                      </span>
                      <span className="min-w-0">
                        <span className="block font-display text-xl font-extrabold leading-snug sm:text-2xl">{x.title}</span>
                        <span className="mt-1 block text-muted">{x.summary}</span>
                        <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
                          <span>{r.types[x.type]}</span>
                          <span>{t.status[x.status]}</span>
                          <span className="font-latin">{fmtDate(x.created_at, locale)}</span>
                        </span>
                      </span>
                      <span className={`col-span-2 mt-2 inline-flex w-fit items-center rounded-full px-3.5 py-1 font-display text-sm font-black text-brand-ink sm:col-span-1 sm:mt-0 ${sev.solid}`}>
                        {r.severity[x.severity]}
                      </span>
                    </summary>

                    <div className="space-y-5 pb-8 sm:ps-[7.5rem]">
                      <p className="font-latin text-xs text-muted" dir="ltr">{incCode(x.seq_no)}</p>
                      {(x.user_modified || x.engine === "fallback") && (
                        <p className="text-xs text-muted">
                          {x.engine === "fallback" && `${t.engineFallback}. `}
                          {x.user_modified &&
                            t.aiClass.replace("{v}", `${r.types[x.ai_type]} / ${r.severity[x.ai_severity]} / ${r.priority[x.ai_priority]}`)}
                        </p>
                      )}
                      {x.warning_signs.length > 0 && (
                        <div>
                          <h3 className="mb-1 font-display text-lg font-extrabold">{r.warningSigns}</h3>
                          <ul className="list-disc space-y-1 ps-5">{x.warning_signs.map((w, i) => <li key={i}>{w.sign}</li>)}</ul>
                        </div>
                      )}
                      <div>
                        <h3 className="mb-1 font-display text-lg font-extrabold">{r.actions}</h3>
                        <ol className="list-none space-y-2">
                          {actions.map((a, i) => (
                            <li key={i}>
                              <span className="font-semibold">{i + 1}. {a.action}</span>
                              <span className="block text-sm text-muted">{a.why}</span>
                            </li>
                          ))}
                        </ol>
                      </div>
                      <div>
                        <h3 className="mb-1 font-display text-lg font-extrabold">{r.whyThis}</h3>
                        <p className="leading-relaxed text-muted">{x.explanation}</p>
                      </div>
                      {x.recommendations.length > 0 && (
                        <div>
                          <h3 className="mb-1 font-display text-lg font-extrabold">{r.recommendations}</h3>
                          <ul className="list-disc space-y-1 ps-5 text-muted">{x.recommendations.map((rec, i) => <li key={i}>{rec}</li>)}</ul>
                        </div>
                      )}
                      <div className="flex flex-wrap items-end gap-3 border-t border-line pt-5">
                        <label className="text-sm font-semibold">
                          {t.statusLabel}
                          <select
                            value={x.status}
                            onChange={(e) => setRowStatus(x.id, e.target.value as IncidentStatus)}
                            className={`${field} mt-1 min-w-44 font-normal`}
                          >
                            {Object.entries(t.status).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                          </select>
                        </label>
                        <button
                          type="button"
                          onClick={() => remove(x.id)}
                          className={`rounded-full border px-5 py-2 text-sm font-semibold ${
                            pendingDelete === x.id
                              ? "border-sev-critical bg-sev-critical text-white"
                              : "border-line text-sev-critical hover:border-sev-critical"
                          }`}
                        >
                          {pendingDelete === x.id ? t.deleteConfirm : t.delete}
                        </button>
                      </div>
                    </div>
                  </details>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </>
  );
}
