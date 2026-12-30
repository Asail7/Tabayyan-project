"use client";

import { useState } from "react";
import { Link2, MessageSquareText } from "lucide-react";
import type { Locale } from "@/i18n/config";
import { dictionaries } from "@/i18n/dictionary";
import { MessagePanel } from "./MessagePanel";
import { LinkPanel } from "./LinkPanel";

export type ConsoleMode = "message" | "link";

/** Two distinct scanning experiences behind one switch. Both stay mounted so nothing is lost when switching. */
export function Console({ locale, initialMode = "message" }: { locale: Locale; initialMode?: ConsoleMode }) {
  const c = dictionaries[locale].console;
  const [mode, setMode] = useState<ConsoleMode>(initialMode);

  const tabs = [
    { id: "message" as const, label: c.tabMessage, sub: c.tabMessageSub, Icon: MessageSquareText },
    { id: "link" as const, label: c.tabLink, sub: c.tabLinkSub, Icon: Link2 },
  ];

  return (
    <div>
      <div role="tablist" className="grid grid-cols-2 overflow-hidden rounded-2xl border border-line">
        {tabs.map(({ id, label, sub, Icon }) => {
          const active = mode === id;
          return (
            <button
              key={id}
              role="tab"
              id={`tab-${id}`}
              aria-selected={active}
              aria-controls={`panel-${id}`}
              onClick={() => setMode(id)}
              className={`flex items-center gap-3 px-4 py-4 text-start transition-colors sm:px-6 ${
                active ? "bg-brand text-brand-ink" : "bg-surface hover:bg-surface2"
              }`}
            >
              <Icon className="size-7 shrink-0" />
              <span>
                <span className="block font-display text-2xl font-black leading-tight">{label}</span>
                <span className={`block text-sm ${active ? "text-brand-ink/70" : "text-muted"}`}>{sub}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-8">
        <div role="tabpanel" id="panel-message" aria-labelledby="tab-message" hidden={mode !== "message"}>
          <MessagePanel locale={locale} />
        </div>
        <div role="tabpanel" id="panel-link" aria-labelledby="tab-link" hidden={mode !== "link"}>
          <LinkPanel locale={locale} />
        </div>
      </div>
    </div>
  );
}
