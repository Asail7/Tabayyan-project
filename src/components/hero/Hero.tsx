import Link from "next/link";
import { ArrowDown, Globe, ShieldCheck } from "lucide-react";
import type { Locale } from "@/i18n/config";
import { dictionaries } from "@/i18n/dictionary";
import { ThreatObject } from "./ThreatObject";

const delay = (d: string) => ({ "--d": d }) as React.CSSProperties;

/**
 * Centered, symmetrical composition: the headline is one sentence split around the object
 * ("Not every message [object] deserves your trust"). On small screens the sentence stays together
 * and the object sits below it. Font size follows the column width (cqw).
 */
export function Hero({ locale }: { locale: Locale }) {
  const t = dictionaries[locale].site.hero;
  const ar = locale === "ar";

  return (
    <section className="px-3 pt-3 sm:px-5 sm:pt-5">
      <div
        className="relative isolate overflow-hidden rounded-[1.75rem] border border-line bg-surface"
        style={{ "--outline-fill": "var(--color-surface)" } as React.CSSProperties}
      >
        <div className="@container mx-auto flex max-w-6xl flex-col items-center px-5 pb-12 pt-12 text-center sm:px-10 sm:pt-16">
          <p
            className="rise inline-flex items-center gap-2 rounded-full border border-line bg-surface2 px-4 py-1.5 text-sm"
            style={delay("0s")}
          >
            <ShieldCheck className="size-4 text-brand" />
            <span className="font-bold">{t.noteTitle}</span>
            <span className="hidden text-muted sm:inline">· {t.noteBody}</span>
          </p>

          <h1
            className={`mt-9 grid w-full items-center gap-x-8 gap-y-1 font-display font-black lg:grid-cols-[minmax(0,1fr)_minmax(15rem,22rem)_minmax(0,1fr)] lg:gap-y-0 ${
              ar
                ? "text-[clamp(2.6rem,8cqw,6.25rem)] leading-[1.25]"
                : "text-[clamp(2.4rem,6.2cqw,5rem)] leading-[1.08] tracking-tight"
            }`}
          >
            <span className="rise order-1 block text-balance lg:order-none lg:col-start-1 lg:row-start-1" style={delay("0.08s")}>
              {t.l1}
            </span>
            <span className="drop order-3 mx-auto mt-8 block w-full max-w-[17rem] lg:order-none lg:col-start-2 lg:row-start-1 lg:mt-0 lg:max-w-none" aria-hidden="true">
              <ThreatObject locale={locale} />
            </span>
            <span className="rise order-2 block text-balance lg:order-none lg:col-start-3 lg:row-start-1" style={delay("0.2s")}>
              <span className="outline-text">{t.l2}</span> {t.l3}
            </span>
          </h1>

          <p className="rise mt-10 max-w-xl text-lg leading-8 text-muted" style={delay("0.4s")}>{t.sub}</p>

          <div className="rise mt-8 flex flex-wrap items-center justify-center gap-5" style={delay("0.5s")}>
            <Link
              href="#scan"
              className="inline-flex items-center gap-2 rounded-full bg-brand px-8 py-3.5 font-display text-lg font-extrabold text-brand-ink transition-transform hover:scale-[1.03] hover:bg-brand-hover active:scale-95"
            >
              {t.cta}
              <ArrowDown className="size-5" />
            </Link>
            <Link href="#how" className="text-sm font-semibold underline underline-offset-4 hover:text-brand">
              {t.cta2}
            </Link>
          </div>
        </div>

        <div className="border-t border-line">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 py-5 sm:px-10 lg:flex-row">
            <ul className="flex flex-wrap items-center justify-center gap-2">
              {t.tags.map((tag, i) => (
                <li
                  key={tag}
                  className={`rounded-full border px-3 py-1 text-xs ${
                    i === 0 ? "border-brand bg-brand font-bold text-brand-ink" : "border-line text-muted"
                  }`}
                >
                  {tag}
                </li>
              ))}
            </ul>
            <p className="flex max-w-xl items-start gap-2 text-center text-sm text-muted lg:text-start">
              <Globe className="mt-0.5 size-4 shrink-0 text-ink" />
              <span>
                <b className="text-ink">{t.sideNoteTitle}.</b> {t.sideNoteBody}
              </span>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
