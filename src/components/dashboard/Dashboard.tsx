"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import type { Locale } from "@/i18n/config";
import { dictionaries } from "@/i18n/dictionary";
import { useSession } from "@/hooks/useSession";
import { getSupabase } from "@/lib/supabase/client";
import { SEVERITY_STYLE } from "@/components/analysis/styles";
import { PageTitle } from "@/components/pages/PageTitle";
import {
  INCIDENT_COLUMNS, fmtDate, type IncidentRecord,
} from "@/lib/incidents/types";

type Stats = {
  total: number;
  critical_or_urgent: number;
  by_type: Record<string, number>;
  by_severity: Record<string, number>;
  daily: { day: string; count: number }[];
};

const DAYS = 30;
const SEV_COLOR: Record<string, string> = {
  critical: "#ff4438", high: "#ff7a1a", medium: "#ffb020", low: "#3ddc84",
};
const BRAND = "#d7ff3a";
const GRID = "#2b2b30";
const TICK = { fill: "#8f8f98", fontSize: 12 };
const TIP = {
  contentStyle: { background: "#1f1f23", border: "1px solid #2b2b30", borderRadius: 12, color: "#f2f0ea" },
  cursor: { fill: "rgba(255,255,255,0.05)" },
  labelStyle: { color: "#f2f0ea" },
  itemStyle: { color: "#f2f0ea" },
};

export function Dashboard({ locale }: { locale: Locale }) {
  const tx = dictionaries[locale];
  const t = tx.dashboard;
  const r = tx.result;
  const { user, loading } = useSession();

  const [stats, setStats] = useState<Stats | null>(null);
  const [latest, setLatest] = useState<IncidentRecord[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      const sb = getSupabase();
      const [s, l] = await Promise.all([
        sb.rpc("dashboard_stats", { p_days: DAYS }),
        sb.from("incidents").select(INCIDENT_COLUMNS).order("created_at", { ascending: false }).limit(5),
      ]);
      if (cancelled) return;
      if (s.error || l.error) return setError(t.loadError);
      setStats(s.data as Stats);
      setLatest(l.data as unknown as IncidentRecord[]);
    })();
    return () => { cancelled = true; };
  }, [user, t.loadError]);

  const typeData = useMemo(
    () => Object.entries(r.types).map(([k, label]) => ({ label, count: stats?.by_type[k] ?? 0 })),
    [stats, r.types]
  );
  const sevData = useMemo(
    () => Object.entries(r.severity).map(([k, label]) => ({ key: k, label, count: stats?.by_severity[k] ?? 0 })),
    [stats, r.severity]
  );
  const dailyData = useMemo(() => {
    const byDay = new Map((stats?.daily ?? []).map((d) => [d.day, d.count]));
    return Array.from({ length: DAYS }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (DAYS - 1 - i));
      const key = d.toLocaleDateString("en-CA");
      return { day: key.slice(5), count: byDay.get(key) ?? 0 };
    });
  }, [stats]);

  const wrap = (children: React.ReactNode) => (
    <div className="mx-auto max-w-6xl px-4 pt-14 sm:px-6">
      <PageTitle title={t.title} />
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

  const box = "rounded-3xl border border-line bg-surface p-5 sm:p-7";

  return wrap(
    <>
      {error && <p role="alert" className="mt-6 text-sm font-semibold text-sev-critical">{error}</p>}
      {!stats && !error && <p className="mt-8 text-muted">…</p>}
      {stats && stats.total === 0 && <p className="mt-8 text-lg text-muted">{t.empty}</p>}

      {stats && stats.total > 0 && (
        <div className="mt-10 grid gap-4 lg:grid-cols-12">
          <div className={`${box} lg:col-span-7`}>
            <p className="text-muted">{t.total}</p>
            <p className="font-latin text-[clamp(5rem,16vw,11rem)] font-black leading-none text-brand">{stats.total}</p>
          </div>
          <div className="rounded-3xl bg-sev-critical p-5 text-brand-ink sm:p-7 lg:col-span-5">
            <p className="font-semibold">{t.criticalUrgent}</p>
            <p className="font-latin text-[clamp(5rem,13vw,9rem)] font-black leading-none">{stats.critical_or_urgent}</p>
          </div>

          <div className={`${box} lg:col-span-5`}>
            <h2 className="font-display text-xl font-extrabold">{t.bySeverity}</h2>
            <div dir="ltr" className="mt-4 h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sevData}>
                  <CartesianGrid vertical={false} stroke={GRID} />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} tick={TICK} />
                  <YAxis allowDecimals={false} width={28} tickLine={false} axisLine={false} tick={TICK} />
                  <Tooltip {...TIP} />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                    {sevData.map((d) => <Cell key={d.key} fill={SEV_COLOR[d.key]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className={`${box} lg:col-span-7`}>
            <h2 className="font-display text-xl font-extrabold">{t.byType}</h2>
            <div dir="ltr" className="mt-4 h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={typeData}>
                  <CartesianGrid vertical={false} stroke={GRID} />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} interval={0} tick={{ ...TICK, fontSize: 11 }} />
                  <YAxis allowDecimals={false} width={28} tickLine={false} axisLine={false} tick={TICK} />
                  <Tooltip {...TIP} />
                  <Bar dataKey="count" fill={BRAND} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className={`${box} lg:col-span-12`}>
            <h2 className="font-display text-xl font-extrabold">{t.overTime}</h2>
            <div dir="ltr" className="mt-4 h-56">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={dailyData}>
                  <CartesianGrid vertical={false} stroke={GRID} />
                  <XAxis dataKey="day" tickLine={false} axisLine={false} interval={4} tick={TICK} />
                  <YAxis allowDecimals={false} width={28} tickLine={false} axisLine={false} tick={TICK} />
                  <Tooltip {...TIP} />
                  <Line type="monotone" dataKey="count" stroke={BRAND} strokeWidth={3} dot={false} activeDot={{ r: 5 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-12">
            <div className="mb-2 flex items-baseline justify-between">
              <h2 className="font-display text-2xl font-extrabold">{t.latest}</h2>
              <Link href={`/${locale}/history`} className="text-sm font-semibold text-brand hover:underline">{t.viewAll}</Link>
            </div>
            <ul className="border-t border-line">
              {latest.map((x) => (
                <li key={x.id} className="flex flex-wrap items-baseline gap-x-5 gap-y-1 border-b border-line py-4">
                  <span className="outline-text font-latin text-3xl font-black" dir="ltr">{String(x.seq_no).padStart(4, "0")}</span>
                  <span className="min-w-0 flex-1 font-display text-lg font-extrabold">{x.title}</span>
                  <span className={`rounded-full px-3 py-0.5 font-display text-sm font-black text-brand-ink ${SEVERITY_STYLE[x.severity].solid}`}>{r.severity[x.severity]}</span>
                  <span className="font-latin text-xs text-muted">{fmtDate(x.created_at, locale)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}
