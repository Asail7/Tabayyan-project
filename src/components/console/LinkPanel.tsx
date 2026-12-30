"use client";

import { useId, useRef, useState } from "react";
import { ScanLine } from "lucide-react";
import type { Locale } from "@/i18n/config";
import { dictionaries } from "@/i18n/dictionary";
import type { CheckUrlResponse, UrlReport } from "@/lib/api-types";
import { LinkReport } from "./LinkReport";

export function LinkPanel({ locale }: { locale: Locale }) {
  const tx = dictionaries[locale];
  const c = tx.console;
  const l = tx.link;
  const fieldId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const [url, setUrl] = useState("");
  const [scanning, setScanning] = useState(false);
  const [report, setReport] = useState<UrlReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  const canSubmit = !scanning && url.trim().length >= 4;

  async function check(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setError(null);
    setScanning(true);
    try {
      const r = await fetch("/api/check-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim() }),
      });
      const res: CheckUrlResponse | null = await r.json().catch(() => null);
      if (!res || !res.ok) {
        setError(l.errors[res ? res.error : "server_error"]);
        return;
      }
      setReport(res.report);
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" }), 60);
    } catch {
      setError(l.errors.network);
    } finally {
      setScanning(false);
    }
  }

  return (
    <div>
      <form
        onSubmit={check}
        aria-busy={scanning}
        className="relative overflow-hidden rounded-[2rem] border border-line bg-bone p-3 text-brand-ink shadow-[8px_8px_0_0_var(--color-brand)] sm:p-4"
      >
        <label htmlFor={fieldId} className="sr-only">{c.urlLabel}</label>
        <div className="flex items-center gap-3">
          <input
            id={fieldId}
            ref={inputRef}
            type="text"
            dir="ltr"
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            value={url}
            readOnly={scanning}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://…"
            className="min-w-0 flex-1 bg-transparent px-3 py-4 font-mono text-xl text-brand-ink outline-none placeholder:text-brand-ink/35 sm:px-5 sm:text-3xl"
          />
          <button
            type="submit"
            disabled={!canSubmit}
            aria-label={c.analyzeLink}
            title={c.analyzeLink}
            className="grid size-16 shrink-0 place-items-center rounded-full bg-brand-ink text-brand transition-transform hover:scale-105 active:scale-95 disabled:opacity-40 disabled:hover:scale-100 sm:size-20"
          >
            <ScanLine className="size-8" />
          </button>
        </div>
        {scanning && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            <div
              className="sweepx h-full w-full"
              style={{ background: "linear-gradient(90deg, transparent 0%, transparent 88%, rgba(215,255,58,.55) 97%, #d7ff3a 100%)" }}
            />
          </div>
        )}
      </form>

      <p className="mt-4 text-sm text-muted">{c.urlHint}</p>
      <div role="status" className="mt-2 min-h-7">
        {scanning ? (
          <p className="flex items-center gap-3 font-display text-xl font-extrabold">
            <span className="size-2.5 animate-pulse rounded-full bg-brand" />
            {c.scanning}
          </p>
        ) : error ? (
          <p role="alert" className="font-semibold text-sev-critical">{error}</p>
        ) : null}
      </div>

      <div className="mt-4">
        <p className="text-sm font-semibold text-muted">{c.examplesTitle}</p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {c.urlExamples.map((ex) => (
            <li key={ex}>
              <button
                type="button"
                dir="ltr"
                onClick={() => { setUrl(ex); inputRef.current?.focus(); }}
                className="rounded-full border border-line px-4 py-1.5 font-mono text-sm text-muted transition-colors hover:border-brand hover:text-ink"
              >
                {ex}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div ref={resultRef} className="scroll-mt-20">
        {report && (
          <>
            <LinkReport locale={locale} report={report} />
            <button
              type="button"
              onClick={() => { setReport(null); setUrl(""); inputRef.current?.focus(); }}
              className="mt-8 rounded-full border border-line px-6 py-2.5 font-semibold hover:border-ink"
            >
              {l.again}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
