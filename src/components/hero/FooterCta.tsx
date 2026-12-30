import Link from "next/link";
import { ArrowUp } from "lucide-react";
import type { Locale } from "@/i18n/config";
import { dictionaries } from "@/i18n/dictionary";
import { Asterisk } from "@/components/site/Logo";

export function FooterCta({ locale }: { locale: Locale }) {
  const t = dictionaries[locale].site.footer;
  const ar = locale === "ar";
  return (
    <section className="mx-auto mt-28 max-w-7xl px-3 sm:px-5">
      <div className="rounded-[1.75rem] bg-bone px-7 pb-10 pt-12 text-brand-ink sm:px-14 sm:pb-14 sm:pt-16">
        <p
          className={`font-display font-black ${
            ar ? "text-[clamp(2.9rem,10vw,8.5rem)] leading-[1.25]" : "text-[clamp(2.7rem,9vw,7.5rem)] leading-[1.06] tracking-tight"
          }`}
        >
          <span className="flex flex-wrap items-center gap-x-5">
            {t.l1}
            <Asterisk className="size-[0.7em] shrink-0" color="#ff7a1a" />
          </span>
          <span className="block">{t.l2}</span>
        </p>
        <div className="mt-12 flex flex-wrap items-center justify-between gap-6 border-t border-brand-ink/15 pt-8">
          <p className="max-w-sm leading-8 text-brand-ink/70">{t.note}</p>
          <Link
            href="#scan"
            className="inline-flex items-center gap-2 rounded-full bg-brand-ink px-7 py-3.5 font-display text-lg font-extrabold text-brand transition-transform hover:scale-[1.03] active:scale-95"
          >
            {t.cta}
            <ArrowUp className="size-5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
