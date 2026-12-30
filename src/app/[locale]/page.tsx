import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { PageShell } from "@/components/site/PageShell";
import { Hero } from "@/components/hero/Hero";
import { Marquee } from "@/components/hero/Marquee";
import { Steps } from "@/components/hero/Steps";
import { FooterCta } from "@/components/hero/FooterCta";
import { Console } from "@/components/console/Console";
import { dictionaries } from "@/i18n/dictionary";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = dictionaries[locale];

  return (
    <PageShell locale={locale}>
      <Hero locale={locale} />
      <Marquee locale={locale} />
      <section id="scan" className="mx-auto max-w-5xl scroll-mt-16 px-4 pt-24 sm:px-6">
        <h2 className="mb-8 font-display text-[clamp(2.6rem,7vw,5rem)] font-black leading-none">{t.nav.start}</h2>
        <Console locale={locale} />
      </section>
      <Steps locale={locale} />
      <FooterCta locale={locale} />
    </PageShell>
  );
}
