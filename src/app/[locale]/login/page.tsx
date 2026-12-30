import { notFound } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { PageShell } from "@/components/site/PageShell";
import { LoginPanel } from "@/components/auth/LoginPanel";

export default async function Page({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  return (
    <PageShell locale={locale}>
      <div className="px-4 pt-16 sm:px-6">
        <LoginPanel locale={locale} />
      </div>
    </PageShell>
  );
}
