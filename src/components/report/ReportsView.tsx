"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Download, Printer } from "lucide-react";
import type { Locale } from "@/i18n/config";
import { dictionaries } from "@/i18n/dictionary";
import { useSession } from "@/hooks/useSession";
import { getSupabase } from "@/lib/supabase/client";
import {
  INCIDENT_COLUMNS, fmtDate, incCode, localDay, type IncidentRecord,
} from "@/lib/incidents/types";
import { SEVERITY_ORDER, SEVERITY_STYLE } from "@/components/analysis/styles";
import { PageTitle } from "@/components/pages/PageTitle";

type Range = "all" | "d7" | "d30" | "d90";
const DAYS: Record<Range, number> = { all: Infinity, d7: 7, d30: 30, d90: 90 };

/** Cells starting with = + - @ would be run as formulas by spreadsheet apps. */
const csvCell = (v: string) => {
  const s = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return `"${s.replace(/"/g, '""')}"`;
};

export function ReportsView({ locale }: { locale: Locale }) {
  const tx = dictionaries[locale];
  const t = tx.reports;
  const r = tx.result;
  const h = tx.history;
  const { user, loading } = useSession();

  const [rows, setRows] = useState<IncidentRecord[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [range, setRange] = useState<Range>("d30");

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      const { data, error } = await getSupabase()
        .from("incidents")
        .select(INCIDENT_COLUMNS)
        .order("created_at", { ascending: false })
        .limit(1000);
      if (cancelled) return;
      if (error) setError(t.loadError);
      else setRows(data as unknown as IncidentRecord[]);
    })();
    return () => { cancelled = true; };
  }, [user, t.loadError]);

  const list = useMemo(() => {
    const cutoff = Date.now() - DAYS[range] * 86_400_000;
    return (rows ?? []).filter((x) => range === "all" || new Date(x.created_at).getTime() >= cutoff);
  }, [rows, range]);

  const bySeverity = SEVERITY_ORDER.map((k) => ({ k, n: list.filter((x) => x.severity === k).length }));
  const topType = useMemo(() => {
    const counts = new Map<string, number>();
    list.forEach((x) => counts.set(x.type, (counts.get(x.type) ?? 0) + 1));
    const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
    return top ? (r.types as Record<string, string>)[top[0]] : null;
  }, [list, r.types]);

  function exportCsv() {
    const head = [t.cols.code, t.cols.date, t.cols.type, t.cols.severity, t.cols.priority, t.cols.status, t.cols.title, t.cols.summary];
    const body = list.map((x) => [
      incCode(x.seq_no), localDay(x.created_at), r.types[x.type], r.severity[x.severity],
      r.priority[x.priority], h.status[x.status], x.title, x.summary,
    ]);
    const csv = [head, ...body].map((row) => row.map(csvCell).join(",")).join("\r\n");
    const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `tabayyan-report-${localDay(new Date().toISOString())}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const wrap = (children: React.ReactNode) => (
    <div className="mx-auto max-w-6xl px-4 pt-14 sm:px-6">
      <PageTitle title={t.title} sub={t.sub} />
      {children}
    </div>
  );

  if (loading) return null;
  if (!user) {
    return wrap(
      <div className="mt-10">
        <p className="text-lg text-muted">{t.loginRequired}</p>
        <Link href={`/${locale}/login`} className="mt-5 inline-block rounded-full bg-brand px-7 py-3 font-display font-extrabold text-brand-ink hover:bg-brand-hover">
          {tx.nav.login}
        </Link>
      </div>
    );
  }

  const chip = (on: boolean) =>
    `rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors ${
      on ? "border-brand bg-brand text-brand-ink" : "border-line text-muted hover:border-ink hover:text-ink"
    }`;

  return wrap(
    <>
      <div className="no-print mt-10 flex flex-wrap items-center gap-2">
        <span className="me-1 text-sm font-semibold">{t.period}</span>
        {(Object.keys(DAYS) as Range[]).map((k) => (
          <button key={k} type="button" className={chip(range === k)} onClick={() => setRange(k)}>{h.ranges[k]}</button>
        ))}
        <div className="ms-auto flex gap-2">
          <button type="button" onClick={exportCsv} disabled={list.length === 0}
            className="inline-flex items-center gap-2 rounded-full border border-line px-5 py-2 text-sm font-semibold hover:border-ink disabled:opacity-40">
            <Download className="size-4" />{t.exportCsv}
          </button>
          <button type="button" onClick={() => window.print()} disabled={list.length === 0}
            className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2 text-sm font-bold text-brand-ink hover:bg-brand-hover disabled:opacity-40">
            <Printer className="size-4" />{t.print}
          </button>
        </div>
      </div>

      {error && <p role="alert" className="mt-6 text-sm font-semibold text-sev-critical">{error}</p>}
      {rows === null && !error && <p className="mt-8 text-muted">…</p>}
      {rows !== null && list.length === 0 && <p className="mt-8 text-lg text-muted">{t.empty}</p>}

      {rows !== null && list.length > 0 && (
        <article className="mt-8">
          <p className="text-sm text-muted">{t.generated.replace("{d}", fmtDate(new Date().toISOString(), locale))}</p>

          <section className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
            <div className="rounded-3xl border border-line bg-surface p-6 sm:p-8">
              <h2 className="text-sm font-semibold text-muted">{t.summary}</h2>
              <p className="mt-2 font-display text-[clamp(2.6rem,7vw,4.5rem)] font-black leading-none">
                {t.total.replace("{n}", String(list.length))}
              </p>
              {topType && <p className="mt-4 text-lg text-muted">{t.topType.replace("{v}", topType)}</p>}
            </div>
            <div className="rounded-3xl border border-line bg-surface p-6 sm:p-8">
              <h2 className="text-sm font-semibold text-muted">{t.bySeverity}</h2>
              <ul className="mt-4 space-y-3">
                {bySeverity.map(({ k, n }) => (
                  <li key={k} className="flex items-center gap-3">
                    <span className="w-20 text-sm">{r.severity[k]}</span>
                    <span className="h-3 flex-1 overflow-hidden rounded-full bg-surface2">
                      <span className={`block h-full rounded-full ${SEVERITY_STYLE[k].solid}`} style={{ width: `${(n / list.length) * 100}%` }} />
                    </span>
                    <span className="w-8 text-end font-latin text-sm tabular-nums">{n}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section className="mt-8">
            <h2 className="font-display text-2xl font-extrabold">{t.list}</h2>
            <div className="mt-3 overflow-x-auto rounded-3xl border border-line">
              <table className="w-full min-w-[40rem] border-collapse text-start">
                <thead>
                  <tr className="border-b border-line bg-surface text-sm text-muted">
                    {[t.cols.code, t.cols.date, t.cols.type, t.cols.severity, t.cols.status, t.cols.title].map((c) => (
                      <th key={c} scope="col" className="px-4 py-3 text-start font-semibold">{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {list.map((x) => (
                    <tr key={x.id} className="border-b border-line last:border-0">
                      <td className="px-4 py-3 font-latin text-sm" dir="ltr">{incCode(x.seq_no)}</td>
                      <td className="px-4 py-3 font-latin text-sm">{localDay(x.created_at)}</td>
                      <td className="px-4 py-3 text-sm">{r.types[x.type]}</td>
                      <td className="px-4 py-3 text-sm">
                        <span className={`font-bold ${SEVERITY_STYLE[x.severity].text}`}>{r.severity[x.severity]}</span>
                      </td>
                      <td className="px-4 py-3 text-sm">{h.status[x.status]}</td>
                      <td className="px-4 py-3 text-sm font-semibold">{x.title}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </article>
      )}
    </>
  );
}
