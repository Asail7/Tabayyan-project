import Link from "next/link";
import type { Locale } from "@/i18n/config";
import { dictionaries } from "@/i18n/dictionary";
import { Logo } from "./Logo";

export function SiteFooter({ locale }: { locale: Locale }) {
const tx = dictionaries[locale];

return (
<footer className="no-print mt-24 border-t border-line">
<div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-sm text-muted sm:px-6">

    <div className="flex flex-col items-start gap-1">
      <Link href={`/${locale}`} className="flex items-center gap-2.5 text-ink">
        <Logo className="size-6" />
        <span className="font-display text-lg font-extrabold">
          {tx.brand}
        </span>
      </Link>

      <p className="text-[10px] text-muted/70">
  {tx.site.footer.copyright.text}{" "}
<span className="font-bold text-ink">
  {tx.site.footer.copyright.name}
</span>
  .
</p>
    </div>

    <p className="max-w-md">{tx.home.privacyLine}</p>

    <Link
      href={`/${locale}/awareness`}
      className="font-semibold text-ink hover:text-brand"
    >
      {tx.nav.awareness}
    </Link>

  </div>
</footer>

);
}