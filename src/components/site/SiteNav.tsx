"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LogOut, Menu, X } from "lucide-react";
import type { Locale } from "@/i18n/config";
import { dictionaries } from "@/i18n/dictionary";
import { useSession } from "@/hooks/useSession";
import { getSupabase } from "@/lib/supabase/client";
import { LocaleSwitch } from "@/components/LocaleSwitch";
import { Logo } from "./Logo";

const ITEMS = ["message", "link", "history", "dashboard", "reports", "awareness"] as const;

export function SiteNav({ locale }: { locale: Locale }) {
  const tx = dictionaries[locale];
  const t = tx.nav;
  const pathname = usePathname();
  const { user, loading } = useSession();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  const signOut = async () => {
    await getSupabase().auth.signOut();
    window.location.assign(`/${locale}`);
  };

  return (
    <header className="no-print sticky top-0 z-40 border-b border-line bg-paper/85 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-4 sm:px-6">
        <Link href={`/${locale}`} className="flex items-center gap-2.5" aria-label={t.home}>
          <Logo />
          <span className="font-display text-xl font-extrabold">{tx.brand}</span>
        </Link>

        <nav aria-label="main" className="mx-auto hidden items-center gap-1 lg:flex">
          {ITEMS.map((k) => {
            const href = `/${locale}/${k}`;
            const active = pathname.startsWith(href);
            return (
              <Link
                key={k}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
                  active
                    ? "border-line bg-surface2 text-ink"
                    : "border-transparent text-muted hover:text-ink"
                }`}
              >
                {t[k]}
              </Link>
            );
          })}
        </nav>

        <div className="ms-auto flex items-center gap-2 lg:ms-0">
          <LocaleSwitch locale={locale} label={tx.langSwitch} />
          {!loading &&
            (user ? (
              <button
                type="button"
                onClick={signOut}
                aria-label={t.signOut}
                title={t.signOut}
                className="hidden size-8 place-items-center rounded-full border border-line text-muted transition-colors hover:border-ink hover:text-ink sm:grid"
              >
                <LogOut className="size-4" />
              </button>
            ) : (
              <Link
                href={`/${locale}/login`}
                className="hidden rounded-full px-3 py-1.5 text-sm font-medium text-muted hover:text-ink sm:block"
              >
                {t.login}
              </Link>
            ))}
          <Link
            href={`/${locale}#scan`}
            className="rounded-full bg-brand px-4 py-1.5 text-sm font-bold text-brand-ink transition-colors hover:bg-brand-hover"
          >
            {t.start}
          </Link>
          <button
            type="button"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? t.close : t.menu}
            onClick={() => setOpen(!open)}
            className="grid size-9 place-items-center rounded-full border border-line lg:hidden"
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div
          id="mobile-menu"
          className="fixed inset-x-0 bottom-0 top-14 z-30 overflow-y-auto bg-paper px-6 pb-10 pt-4 lg:hidden"
        >
          <ul>
            {ITEMS.map((k) => (
              <li key={k} className="border-b border-line">
                <Link
                  href={`/${locale}/${k}`}
                  className="flex items-center justify-between py-4 font-display text-3xl font-black"
                >
                  {t[k]}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex items-center gap-3">
            {!loading &&
              (user ? (
                <button type="button" onClick={signOut} className="rounded-full border border-line px-4 py-2 font-semibold">
                  {t.signOut}
                </button>
              ) : (
                <Link href={`/${locale}/login`} className="rounded-full border border-line px-4 py-2 font-semibold">
                  {t.login}
                </Link>
              ))}
          </div>
        </div>
      )}
    </header>
  );
}
