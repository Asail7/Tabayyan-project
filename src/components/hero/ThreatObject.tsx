"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { ScanLine } from "lucide-react";
import type { Locale } from "@/i18n/config";
import { dictionaries } from "@/i18n/dictionary";

/**
 * The hero object: a 3D render of a browser window with a padlock, with a few stickers around it.
 * It tilts slightly toward the pointer (skipped when the user prefers reduced motion).
 * Only <span> elements are used because this sits inside the <h1>. It is decorative (aria-hidden by the parent).
 */
export function ThreatObject({ locale }: { locale: Locale }) {
  const t = dictionaries[locale].site.hero;
  const tilt = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const el = tilt.current;
        if (!el) return;
        const mx = (e.clientX / window.innerWidth - 0.5) * 2;
        const my = (e.clientY / window.innerHeight - 0.5) * 2;
        el.style.setProperty("--rx", `${(-my * 5).toFixed(2)}deg`);
        el.style.setProperty("--ry", `${(mx * 8).toFixed(2)}deg`);
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  const float = (d: string, r: string) => ({ "--d": d, "--r": r }) as React.CSSProperties;

  return (
    <span className="relative mx-auto block aspect-[900/984] w-full">
      {/* soft lime glow and floor shadow */}
      <span
        aria-hidden="true"
        className="absolute -inset-[14%] -z-10 rounded-full bg-[radial-gradient(closest-side,rgba(215,255,58,0.16),transparent)]"
      />
      <span aria-hidden="true" className="absolute inset-x-[14%] -bottom-1 h-7 rounded-full bg-black/70 blur-2xl" />

      <span
        ref={tilt}
        className="absolute inset-0 block transition-transform duration-200 ease-out"
        style={{ transform: "perspective(1100px) rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg))" }}
      >
        <span className="floaty block h-full w-full" style={float("0s", "0deg")}>
          <Image
            src="/hero/hero-3d.webp"
            alt=""
            width={900}
            height={984}
            priority
            sizes="(min-width: 1024px) 22rem, 70vw"
            className="h-full w-full object-contain drop-shadow-[0_26px_34px_rgba(0,0,0,0.6)]"
          />
        </span>
      </span>

      <span
        className="floaty absolute right-[1%] top-[7%] grid size-12 place-items-center rounded-2xl bg-brand text-brand-ink shadow-lg"
        style={float("0.4s", "6deg")}
      >
        <ScanLine className="size-6" />
      </span>
      <span
        className="floaty absolute left-[-4%] top-[30%] rounded-full bg-sev-high px-4 py-1.5 font-display text-sm font-extrabold text-brand-ink shadow-lg"
        style={float("1.2s", "-6deg")}
      >
        {t.stickerPhish}
      </span>
      <span
        className="floaty absolute bottom-[12%] left-[-6%] rounded-md bg-sev-critical px-4 py-1.5 font-display text-base font-black text-white shadow-lg"
        style={float("0.7s", "-9deg")}
      >
        {t.stickerIgnore}
      </span>
      <span
        className="floaty absolute -bottom-[2%] right-[-5%] flex items-center gap-2 rounded-xl bg-bone px-2.5 py-1.5 text-brand-ink shadow-lg"
        style={float("1.8s", "3deg")}
      >
        <span
          className="block h-7 w-14 rounded-[2px]"
          style={{
            background:
              "repeating-linear-gradient(90deg,#0d0d0f 0 2px,transparent 2px 4px,#0d0d0f 4px 5px,transparent 5px 8px,#0d0d0f 8px 11px,transparent 11px 13px)",
          }}
        />
        <span className="font-display text-sm font-extrabold">{t.stickerLink}</span>
      </span>
    </span>
  );
}
