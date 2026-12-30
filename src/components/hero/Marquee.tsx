import type { Locale } from "@/i18n/config";
import { dictionaries } from "@/i18n/dictionary";
import { Asterisk } from "@/components/site/Logo";

export function Marquee({ locale }: { locale: Locale }) {
  const t = dictionaries[locale].site;
  const items = [...t.marquee, ...t.marquee];
  return (
    <div className="mt-10 border-y border-line" role="region" aria-label={t.marqueeLabel}>
      <div className="marquee overflow-hidden py-5" dir="ltr">
        <div className="marquee-track flex w-max items-center whitespace-nowrap">
          {items.map((p, i) => (
            <span key={i} className="flex items-center" aria-hidden={i >= t.marquee.length}>
              <span dir={locale === "ar" ? "rtl" : "ltr"} className="px-8 font-display text-2xl font-extrabold text-muted sm:text-3xl">
                {p}
              </span>
              <Asterisk className="size-5 text-brand" color="var(--color-brand)" />
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
