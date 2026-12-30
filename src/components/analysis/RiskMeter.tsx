export type Tone = "critical" | "high" | "medium" | "low" | "none";

const BG: Record<Tone, string> = {
  critical: "bg-sev-critical", high: "bg-sev-high", medium: "bg-sev-medium", low: "bg-sev-low", none: "bg-muted",
};
const TX: Record<Tone, string> = {
  critical: "text-sev-critical", high: "text-sev-high", medium: "text-sev-medium", low: "text-sev-low", none: "text-muted",
};
const HEIGHT = ["h-5", "h-9", "h-14", "h-20"];

/** Four rising bars: the more bars are lit, the higher the risk. Never a fake percentage. */
export function RiskMeter({
  lit, tone, word, label,
}: { lit: 0 | 1 | 2 | 3 | 4; tone: Tone; word: string; label: string }) {
  return (
    <div>
      <p className="text-sm text-muted">{label}</p>
      <div className="mt-3 flex items-end gap-5">
        <div className="flex items-end gap-1.5" role="img" aria-label={`${label}: ${word}`}>
          {HEIGHT.map((h, i) => (
            <span
              key={i}
              className={`w-7 rounded-md sm:w-9 ${h} ${i < lit ? BG[tone] : "border border-line bg-surface2"}`}
            />
          ))}
        </div>
        <span className={`font-display text-[clamp(3rem,9vw,6rem)] font-black leading-[0.9] ${TX[tone]}`}>
          {word}
        </span>
      </div>
    </div>
  );
}
