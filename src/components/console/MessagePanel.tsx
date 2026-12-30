"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { ScanLine } from "lucide-react";
import type { Locale } from "@/i18n/config";
import { dictionaries } from "@/i18n/dictionary";
import {
  CHANNELS,
  MAX_INPUT_CHARS,
  MIN_INPUT_CHARS,
  type AnalyzeResponse,
  type AnalyzeSuccess,
  type Channel,
} from "@/lib/api-types";
import { ResultView } from "@/components/analysis/ResultView";

type Phase = "idle" | "scanning" | "result" | "saved";

export function MessagePanel({ locale }: { locale: Locale }) {
  const tx = dictionaries[locale];
  const c = tx.console;
  const h = tx.home;
  const fieldId = useId();
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const [channel, setChannel] = useState<Channel>("sms");
  const [text, setText] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [step, setStep] = useState(0);
  const [data, setData] = useState<AnalyzeSuccess | null>(null);
  const [error, setError] = useState<string | null>(null);

  const trimmed = text.trim();
  const scanning = phase === "scanning";
  const canSubmit = !scanning && trimmed.length >= MIN_INPUT_CHARS;
  const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  useEffect(() => {
    if (!scanning) return;
    setStep(0);
    const id = setInterval(() => setStep((s) => (s + 1) % c.scanSteps.length), 1100);
    return () => clearInterval(id);
  }, [scanning, c.scanSteps.length]);

  async function analyze(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setError(null);
    setPhase("scanning");

    try {
      const r = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: trimmed, locale, channel }),
      });
      const res: AnalyzeResponse | null = await r.json().catch(() => null);

      if (!res || !res.ok) {
        setError(tx.errors[res ? res.error : "server_error"]);
        setPhase(data ? "result" : "idle");
        return;
      }
      setData(res);
      setPhase("result");
      setTimeout(
        () => resultRef.current?.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "start" }),
        60
      );
    } catch {
      setError(tx.errors.network);
      setPhase(data ? "result" : "idle");
    }
  }

  function backToInput() {
    formRef.current?.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "center" });
    setTimeout(() => areaRef.current?.focus(), 250);
  }

  function reset() {
    setText("");
    setData(null);
    setError(null);
    setPhase("idle");
    backToInput();
  }

  return (
    <div>
      <form
        ref={formRef}
        onSubmit={analyze}
        aria-busy={scanning}
        className="relative overflow-hidden rounded-3xl border border-line bg-bone text-brand-ink shadow-[8px_8px_0_0_var(--color-brand)]"
      >
        <div role="radiogroup" aria-label={c.channelLabel} className="flex flex-wrap items-center gap-2 border-b border-brand-ink/15 px-5 py-4">
          <span className="me-1 text-sm font-semibold text-brand-ink/60">{c.channelLabel}</span>
          {CHANNELS.map((k) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={channel === k}
              onClick={() => setChannel(k)}
              className={`rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors ${
                channel === k
                  ? "border-brand-ink bg-brand-ink text-brand"
                  : "border-brand-ink/25 hover:border-brand-ink"
              }`}
            >
              {c.channels[k]}
            </button>
          ))}
        </div>

        <label htmlFor={fieldId} className="sr-only">{h.label}</label>
        <textarea
          id={fieldId}
          ref={areaRef}
          rows={9}
          maxLength={MAX_INPUT_CHARS}
          value={text}
          readOnly={scanning}
          onChange={(e) => setText(e.target.value)}
          placeholder={c.placeholders[channel]}
          className="block w-full resize-y bg-transparent px-5 py-5 text-xl leading-9 text-brand-ink outline-none placeholder:text-brand-ink/40"
        />

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-brand-ink/15 px-5 py-4">
          <span className="font-latin text-sm tabular-nums text-brand-ink/60">
            {h.counter.replace("{n}", String(text.length)).replace("{max}", String(MAX_INPUT_CHARS))}
          </span>
          <button
            type="submit"
            disabled={!canSubmit}
            className="inline-flex items-center gap-2.5 rounded-full bg-brand-ink px-7 py-3 font-display text-lg font-extrabold text-brand transition-transform hover:scale-[1.03] active:scale-95 disabled:opacity-40 disabled:hover:scale-100"
          >
            <ScanLine className="size-5" />
            {scanning ? c.scanning : c.analyzeMessage}
          </button>
        </div>

        {scanning && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            <div
              className="sweep h-full w-full"
              style={{
                background:
                  "linear-gradient(180deg, transparent 0%, transparent 86%, rgba(215,255,58,.45) 96%, #d7ff3a 100%)",
              }}
            />
          </div>
        )}
      </form>

      <div role="status" className="mt-5 min-h-8">
        {scanning ? (
          <p className="flex items-center gap-3 font-display text-xl font-extrabold">
            <span className="size-2.5 animate-pulse rounded-full bg-brand" />
            {c.scanSteps[step]}…
          </p>
        ) : error ? (
          <p role="alert" className="font-semibold text-sev-critical">{error}</p>
        ) : null}
      </div>

      {phase !== "result" && phase !== "saved" && (
        <div className="mt-6">
          <p className="text-sm font-semibold text-muted">{c.examplesTitle}</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {h.examples.map((ex) => (
              <li key={ex}>
                <button
                  type="button"
                  onClick={() => {
                    setText(ex);
                    areaRef.current?.focus();
                  }}
                  className="rounded-full border border-line px-4 py-1.5 text-start text-sm text-muted transition-colors hover:border-brand hover:text-ink"
                >
                  {ex.length > 52 ? `${ex.slice(0, 52)}…` : ex}
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm text-muted">{h.privacyLine}</p>
        </div>
      )}

      <div ref={resultRef} className="scroll-mt-20">
        {phase === "result" && data && (
          <div className="mt-12">
            <ResultView
              key={data.redacted_text + data.result.incidents.length}
              locale={locale}
              data={data}
              onEditText={backToInput}
              onCancel={reset}
              onSaved={() => setPhase("saved")}
            />
          </div>
        )}

        {phase === "saved" && (
          <section role="status" className="mt-12 rounded-3xl border border-brand bg-surface p-7 sm:p-10">
            <h2 className="font-display text-4xl font-black">{tx.result.savedTitle}</h2>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={reset}
                className="rounded-full bg-brand px-7 py-3 font-display font-extrabold text-brand-ink hover:bg-brand-hover"
              >
                {tx.result.newAnalysis}
              </button>
              <Link href={`/${locale}/history`} className="rounded-full border border-line px-6 py-3 font-semibold hover:border-ink">
                {tx.nav.history}
              </Link>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
