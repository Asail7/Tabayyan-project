"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { Locale } from "@/i18n/config";
import { dictionaries } from "@/i18n/dictionary";
import { useSession } from "@/hooks/useSession";
import { AuthForm } from "./AuthForm";

export function LoginPanel({ locale }: { locale: Locale }) {
  const t = dictionaries[locale].auth;
  const router = useRouter();
  const { user, loading } = useSession();

  useEffect(() => {
    if (!loading && user) router.replace(`/${locale}`);
  }, [loading, user, locale, router]);

  return (
    <section className="mx-auto max-w-md">
      <h1 className="font-display text-[clamp(2.4rem,6vw,3.8rem)] font-black leading-tight">{t.loginTitle}</h1>
      <p className="mt-2 text-muted">{t.loginSubtitle}</p>
      <div className="mt-8 rounded-3xl border border-line bg-surface p-6 sm:p-8">
        <AuthForm locale={locale} onSuccess={() => router.replace(`/${locale}`)} />
      </div>
    </section>
  );
}
