import Link from "next/link";
import { AlarmClock, Ban, Eye, KeyRound, MessageSquareOff, SearchCheck } from "lucide-react";
import type { Locale } from "@/i18n/config";
import { dictionaries } from "@/i18n/dictionary";
import { PageTitle } from "./PageTitle";

const ICONS = [AlarmClock, KeyRound, SearchCheck, Eye, Ban, MessageSquareOff];

export function AwarenessView({ locale }: { locale: Locale }) {
  const t = dictionaries[locale].awareness;
  return (
    <div className="mx-auto max-w-6xl px-4 pt-14 sm:px-6">
      <PageTitle title={t.title} sub={t.sub} />

      <ul className="mt-14 grid gap-x-10 gap-y-2 md:grid-cols-2">
        {t.principles.map((p, i) => {
          const Icon = ICONS[i] ?? Eye;
          return (
            <li key={p.t} className={`flex gap-5 border-t border-line py-8 ${i % 2 ? "md:translate-y-12" : ""}`}>
              <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-brand text-brand-ink">
                <Icon className="size-7" />
              </span>
              <div>
                <h2 className="font-display text-2xl font-extrabold leading-snug">{p.t}</h2>
                <p className="mt-2 max-w-md leading-relaxed text-muted">{p.d}</p>
              </div>
            </li>
          );
        })}
      </ul>

      <section className="mt-28 rounded-[1.75rem] bg-bone p-8 text-brand-ink sm:p-12">
        <h2 className="font-display text-[clamp(2rem,5vw,3.5rem)] font-black leading-tight">{t.trappedTitle}</h2>
        <ol className="mt-8 grid gap-4 md:grid-cols-2">
          {t.trapped.map((s, i) => (
            <li key={i} className="flex gap-4 rounded-2xl border border-brand-ink/15 p-5">
              <span className="font-display text-4xl font-black leading-none">{i + 1}</span>
              <span className="leading-relaxed">{s}</span>
            </li>
          ))}
        </ol>
        <Link
          href={`/${locale}#scan`}
          className="mt-8 inline-flex rounded-full bg-brand-ink px-7 py-3.5 font-display text-lg font-extrabold text-brand transition-transform hover:scale-[1.03]"
        >
          {t.cta}
        </Link>
      </section>
    </div>
  );
}
