import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { PageShell } from "@/components/site/PageShell";
import { Dashboard } from "@/components/dashboard/Dashboard";

export default async function Page({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  return (
    <PageShell locale={locale}>
      <Dashboard locale={locale} />
    </PageShell>
  );
}
