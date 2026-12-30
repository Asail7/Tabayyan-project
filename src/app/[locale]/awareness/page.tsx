import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { PageShell } from "@/components/site/PageShell";
import { AwarenessView } from "@/components/pages/AwarenessView";

export default async function Page({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  return (
    <PageShell locale={locale}>
      <AwarenessView locale={locale} />
    </PageShell>
  );
}
