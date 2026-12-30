import type { Locale } from "@/i18n/config";
import { SiteNav } from "./site/SiteNav";

export function Header({ locale }: { locale: Locale }) {
  return <SiteNav locale={locale} />;
}
