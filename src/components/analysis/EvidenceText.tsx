"use client";

import { useMemo } from "react";
import { segmentText } from "@/lib/highlight";

/** The analyzed (redacted) text with the evidence phrases highlighted. */
export function EvidenceText({ text, quotes }: { text: string; quotes: string[] }) {
  const segments = useMemo(() => segmentText(text, quotes), [text, quotes]);
  return (
    <p dir="auto" className="whitespace-pre-wrap break-words text-lg leading-9">
      {segments.map((s, i) =>
        s.mark ? (
          <mark key={i} className="rounded bg-brand px-1.5 py-0.5 font-semibold text-brand-ink">
            {s.text}
          </mark>
        ) : (
          <span key={i}>{s.text}</span>
        )
      )}
    </p>
  );
}
