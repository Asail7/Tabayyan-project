"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LOCALES, type Locale } from "@/i18n/config";

export function LocaleSwitch({ locale, label }: { locale: Locale; label: string }) {
  const pathname = usePathname();
  const other = LOCALES.find((l) => l !== locale) ?? locale;
  const href = pathname.replace(/^\/(ar|en)(?=\/|$)/, `/${other}`);

  return (
    <Link
      href={href}
      lang={other}
      hrefLang={other}
      className="rounded-full border border-line px-3 py-1 text-sm font-semibold text-muted transition-colors hover:border-ink hover:text-ink"
    >
      {label}
    </Link>
  );
}
