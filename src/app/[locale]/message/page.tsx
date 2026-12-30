import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { PageShell } from "@/components/site/PageShell";
import { PageTitle } from "@/components/pages/PageTitle";
import { Console } from "@/components/console/Console";
import { dictionaries } from "@/i18n/dictionary";

export default async function Page({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const p = dictionaries[locale].site.pages.message;

  return (
    <PageShell locale={locale}>
      <div className="mx-auto max-w-5xl px-4 pt-14 sm:px-6">
        <PageTitle title={p.title} sub={p.sub} points={p.points} />
        <div id="scan" className="mt-14 scroll-mt-16">
          <Console locale={locale} initialMode="message" />
        </div>
      </div>
    </PageShell>
  );
}
