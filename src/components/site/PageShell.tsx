import type { Locale } from "@/i18n/config";
import { Header } from "@/components/Header";
import { SiteFooter } from "./SiteFooter";

/** Navigation + content + footer. Pages decide their own composition inside. */
export function PageShell({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return (
    <>
      <Header locale={locale} />
      <main>{children}</main>
      <SiteFooter locale={locale} />
    </>
  );
}
