export type Segment = { text: string; mark: boolean };

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Splits `text` into segments, marking every place where one of the `quotes` appears
 * (case-insensitive, flexible whitespace). Overlapping matches are merged.
 */
export function segmentText(text: string, quotes: string[]): Segment[] {
  const ranges: [number, number][] = [];
  for (const q of quotes) {
    const words = q.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;
    const m = new RegExp(words.map(escapeRe).join("\\s+"), "i").exec(text);
    if (m) ranges.push([m.index, m.index + m[0].length]);
  }
  if (ranges.length === 0) return [{ text, mark: false }];

  ranges.sort((a, b) => a[0] - b[0]);
  const merged: [number, number][] = [];
  for (const r of ranges) {
    const last = merged[merged.length - 1];
    if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
    else merged.push([...r]);
  }

  const out: Segment[] = [];
  let pos = 0;
  for (const [a, b] of merged) {
    if (a > pos) out.push({ text: text.slice(pos, a), mark: false });
    out.push({ text: text.slice(a, b), mark: true });
    pos = b;
  }
  if (pos < text.length) out.push({ text: text.slice(pos), mark: false });
  return out;
}
