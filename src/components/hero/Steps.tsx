import type { Locale } from "@/i18n/config";
import { dictionaries } from "@/i18n/dictionary";

const OFFSET = ["lg:mt-0", "lg:mt-16", "lg:mt-32"];

/** A real sequence (paste, inspect, act), so numbering carries meaning. */
export function Steps({ locale }: { locale: Locale }) {
  const t = dictionaries[locale].site.steps;
  return (
    <section id="how" className="mx-auto max-w-7xl scroll-mt-20 px-4 pt-24 sm:px-6">
      <h2 className="font-display text-[clamp(2.4rem,6vw,4.5rem)] font-black leading-none">{t.title}</h2>
      <ol className="mt-12 grid gap-10 lg:grid-cols-3">
        {t.items.map((s, i) => (
          <li key={s.t} className={`border-t border-line pt-6 ${OFFSET[i]}`}>
            <span className="outline-text block font-display text-[7rem] font-black leading-[0.9] lg:text-[9rem]" aria-hidden="true">
              {i + 1}
            </span>
            <h3 className="mt-4 font-display text-2xl font-extrabold">{s.t}</h3>
            <p className="mt-2 max-w-xs leading-relaxed text-muted">{s.d}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
