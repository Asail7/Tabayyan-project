"use client";

import { useId, useState } from "react";
import type { Locale } from "@/i18n/config";
import { dictionaries } from "@/i18n/dictionary";
import { getSupabase, supabaseConfigured } from "@/lib/supabase/client";

type ErrKey = keyof (typeof dictionaries)["ar"]["auth"]["errors"];

function mapError(err: unknown): ErrKey {
  const code = (err as { code?: string } | null)?.code ?? "";
  switch (code) {
    case "invalid_credentials":
      return "invalid_credentials";
    case "email_not_confirmed":
      return "email_not_confirmed";
    case "user_already_exists":
    case "email_exists":
      return "already_registered";
    case "weak_password":
      return "weak_password";
    case "email_address_invalid":
      return "invalid_email";
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return "rate_limited";
    default:
      return "generic";
  }
}

export function AuthForm({
  locale,
  onSuccess,
}: {
  locale: Locale;
  onSuccess: () => void;
}) {
  const t = dictionaries[locale].auth;
  const emailId = useId();
  const passId = useId();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (!supabaseConfigured) {
      setError(t.errors.not_configured);
      return;
    }
    setBusy(true);
    try {
      const sb = getSupabase();
      if (mode === "signin") {
        const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        onSuccess();
      } else {
        const { data, error } = await sb.auth.signUp({ email: email.trim(), password });
        if (error) throw error;
        if (data.session) onSuccess();
        else setInfo(t.errors.confirm_email);
      }
    } catch (err) {
      setError(t.errors[mapError(err)]);
    } finally {
      setBusy(false);
    }
  }

  const input =
    "w-full rounded-xl border border-line bg-surface2 px-4 py-3 outline-none focus:border-brand focus:ring-4 focus:ring-brand/20";

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label htmlFor={emailId} className="mb-1 block text-sm font-semibold">
          {t.email}
        </label>
        <input
          id={emailId}
          type="email"
          dir="ltr"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={`font-latin ${input}`}
        />
      </div>
      <div>
        <label htmlFor={passId} className="mb-1 block text-sm font-semibold">
          {t.password}
        </label>
        <input
          id={passId}
          type="password"
          dir="ltr"
          autoComplete={mode === "signin" ? "current-password" : "new-password"}
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={`font-latin ${input}`}
        />
        {mode === "signup" && <p className="mt-1 text-xs text-muted">{t.passwordHint}</p>}
      </div>

      {error && (
        <p role="alert" className="text-sm font-semibold text-sev-critical">
          {error}
        </p>
      )}
      {info && (
        <p role="status" className="text-sm font-semibold text-brand">
          {info}
        </p>
      )}

      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-full bg-brand px-6 py-3 font-display text-base font-extrabold text-brand-ink hover:bg-brand-hover disabled:opacity-40"
      >
        {busy ? t.working : mode === "signin" ? t.signIn : t.signUp}
      </button>
      <button
        type="button"
        onClick={() => {
          setMode(mode === "signin" ? "signup" : "signin");
          setError(null);
          setInfo(null);
        }}
        className="w-full text-sm font-semibold text-brand hover:underline"
      >
        {mode === "signin" ? t.toSignUp : t.toSignIn}
      </button>
    </form>
  );
}
