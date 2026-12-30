import { CircleAlert, TriangleAlert } from "lucide-react";
import type { Locale } from "@/i18n/config";
import { dictionaries } from "@/i18n/dictionary";
import type { UrlFlagCode, UrlReport, UrlVerdict } from "@/lib/api-types";
import { RiskMeter, type Tone } from "@/components/analysis/RiskMeter";

const VERDICT: Record<UrlVerdict, { lit: 0 | 1 | 2 | 3 | 4; tone: Tone }> = {
  dangerous: { lit: 4, tone: "critical" },
  suspicious: { lit: 3, tone: "high" },
  no_indicators: { lit: 1, tone: "low" },
  unverified: { lit: 0, tone: "none" },
};

const PART_FLAGS: Record<"scheme" | "subdomain" | "domain" | "tld", UrlFlagCode[]> = {
  scheme: ["no_https"],
  subdomain: ["brand_in_subdomain", "deep_subdomains"],
  domain: ["lookalike", "many_hyphens", "punycode", "ip_host", "shortener"],
  tld: ["risky_tld"],
};

export function LinkReport({ locale, report }: { locale: Locale; report: UrlReport }) {
  const t = dictionaries[locale].link;
  const v = VERDICT[report.verdict];

  const level = (part: keyof typeof PART_FLAGS): "bad" | "warn" | "none" => {
    const hit = report.flags.filter((f) => PART_FLAGS[part].includes(f.code));
    if (hit.some((f) => f.level === "bad")) return "bad";
    return hit.length ? "warn" : "none";
  };
  const CHIP = {
    bad: "border-sev-critical bg-sev-critical/10 text-sev-critical",
    warn: "border-sev-high bg-sev-high/10 text-sev-high",
    none: "border-line",
  };

  const parts: { key: string; label: string; value: string; cls: string }[] = [
    { key: "scheme", label: t.parts.scheme, value: report.scheme, cls: CHIP[level("scheme")] },
    ...(report.subdomain
      ? [{ key: "subdomain", label: t.parts.subdomain, value: report.subdomain, cls: CHIP[level("subdomain")] }]
      : []),
    {
      key: "domain",
      label: t.parts.domain,
      value: report.domain,
      cls: level("domain") === "none" ? "border-brand text-brand" : CHIP[level("domain")],
    },
    ...(report.tld ? [{ key: "tld", label: t.parts.tld, value: report.tld, cls: CHIP[level("tld")] }] : []),
    ...(report.path ? [{ key: "path", label: t.parts.path, value: report.path, cls: "border-line text-muted" }] : []),
  ];
  const sep = (key: string) => (key === "scheme" ? "://" : key === "subdomain" ? "." : key === "domain" && report.tld ? "." : "");

  const rep = report.reputation;
  const threats = rep.threat_types.map((x) => (t.threats as Record<string, string>)[x] ?? x);

  return (
    <div className="mt-12 space-y-8 border-t border-line pt-10">
      <section>
        <RiskMeter lit={v.lit} tone={v.tone} word={t.verdict[report.verdict]} label={t.heading} />
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">{t.verdictNote[report.verdict]}</p>
      </section>

      {/* the scanned domain, taken apart */}
      <section className="rounded-3xl border border-line bg-surface p-5 sm:p-8">
        <h2 className="font-display text-xl font-extrabold">{t.anatomy}</h2>
        <div dir="ltr" className="mt-6 flex flex-wrap items-start gap-y-5 font-mono text-lg sm:text-3xl">
          {parts.map((p) => (
            <div key={p.key} className="flex items-start">
              <div className="flex flex-col items-center">
                <span className={`rounded-xl border-2 px-3 py-2 ${p.cls}`}>{p.value}</span>
                <span dir={locale === "ar" ? "rtl" : "ltr"} className="mt-2 font-sans text-xs text-muted">{p.label}</span>
              </div>
              {sep(p.key) && <span className="px-1.5 py-2 text-muted">{sep(p.key)}</span>}
            </div>
          ))}
        </div>
        <p className="mt-6 text-xs text-muted">{t.defangedLabel}</p>
        <p dir="ltr" className="break-all font-mono text-sm text-muted">{report.defanged}</p>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-3xl border border-line bg-surface p-5 sm:p-8">
          <h2 className="font-display text-xl font-extrabold">{t.flagsTitle}</h2>
          {report.flags.length === 0 ? (
            <p className="mt-4 text-muted">{t.noFlags}</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {report.flags.map((f) => (
                <li key={f.code} className="flex items-start gap-3">
                  {f.level === "bad" ? (
                    <TriangleAlert className="mt-0.5 size-5 shrink-0 text-sev-critical" />
                  ) : (
                    <CircleAlert className="mt-0.5 size-5 shrink-0 text-sev-high" />
                  )}
                  <span>{t.flags[f.code]}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-3xl border border-line bg-surface p-5 sm:p-8">
          <h2 className="font-display text-xl font-extrabold">{t.reputation}</h2>
          <p className={`mt-4 text-lg font-semibold ${rep.status === "flagged" ? "text-sev-critical" : ""}`}>
            {t.repStatus[rep.status]}
          </p>
          {rep.source && <p className="mt-1 text-sm text-muted">{rep.source}</p>}
          {threats.length > 0 && (
            <ul className="mt-3 list-disc ps-5 text-sev-critical">
              {threats.map((x) => <li key={x}>{x}</li>)}
            </ul>
          )}
          <p className="mt-4 text-xs text-muted">{t.repNote}</p>
        </section>
      </div>

      <section>
        <h2 className="font-display text-xl font-extrabold">{t.nextTitle}</h2>
        <ol className="mt-4 grid gap-3 sm:grid-cols-2">
          {t.next.map((s, i) => (
            <li key={i} className="flex gap-4 rounded-2xl border border-line bg-surface p-4">
              <span className="font-display text-3xl font-black text-brand">{i + 1}</span>
              <span className="leading-relaxed">{s}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
