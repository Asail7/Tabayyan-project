import type { Severity } from "@/lib/ai/schema";

/** Static class names so Tailwind can see them. */
export const SEVERITY_STYLE: Record<
  Severity,
  { band: string; text: string; tint: string; solid: string }
> = {
  critical: { band: "border-s-sev-critical", text: "text-sev-critical", tint: "bg-sev-critical/10", solid: "bg-sev-critical" },
  high: { band: "border-s-sev-high", text: "text-sev-high", tint: "bg-sev-high/10", solid: "bg-sev-high" },
  medium: { band: "border-s-sev-medium", text: "text-sev-medium", tint: "bg-sev-medium/10", solid: "bg-sev-medium" },
  low: { band: "border-s-sev-low", text: "text-sev-low", tint: "bg-sev-low/10", solid: "bg-sev-low" },
};

export const SEVERITY_LEVEL: Record<Severity, 1 | 2 | 3 | 4> = { critical: 4, high: 3, medium: 2, low: 1 };
export const SEVERITY_ORDER: Severity[] = ["critical", "high", "medium", "low"];
