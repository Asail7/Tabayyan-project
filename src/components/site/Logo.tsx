/** Scan-frame + check mark, lime tile. */
export function Logo({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <rect width="32" height="32" rx="9" fill="var(--color-brand)" />
      <path
        d="M7 12V9a2 2 0 0 1 2-2h3M20 7h3a2 2 0 0 1 2 2v3M25 20v3a2 2 0 0 1-2 2h-3M12 25H9a2 2 0 0 1-2-2v-3"
        fill="none" stroke="#0d0d0f" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"
      />
      <path d="M12 16.5l3 3 5.5-6" fill="none" stroke="#0d0d0f" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Six-armed asterisk used as a typographic ornament. */
export function Asterisk({ className = "size-6", color = "currentColor" }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7" stroke={color} strokeWidth="4.2" strokeLinecap="round" fill="none" />
    </svg>
  );
}
