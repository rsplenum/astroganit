/** The year's readings of the Brihat Samhita drawn as blocks: a row for each matter, a column for each fortnight. */
import type { About, Omen } from "@astroganit/engine/books/samhita.ts";
const ROWS: [About, string][] = [["rain", "Rain"], ["crops", "Crops"], ["prices", "Prices"], ["trade", "Trade"], ["health", "Health"], ["people", "People"]];
export const INK: Record<Omen["tone"], string> = { good: "#2f7d4f", mixed: "#b98a1c", hard: "#b3122e" };
export const fair = (o: Omen) => o.says !== "";
export function omenChart(all: Omen[], from: number, to: number, now?: number): string {
  const W = 1000, L = 88, N = 24, w = (W - L) / N, H = 62, top = 26, px = (ms: number) => L + ((ms - from) / (to - from)) * (W - L), at = (ms: number) => Math.min(N - 1, Math.floor(((ms - from) / (to - from)) * N)), list = all.filter((e) => fair(e) && e.when >= from && e.when < to);
  const grid = ROWS.map(([id, name], r) => `<text x="0" y="${top + r * H + 37}">${name}</text>${Array.from({ length: N }, (_, i) => { const l = list.filter((e) => at(e.when) === i && e.about.includes(id)); let y = top + r * H + H - 6; return (["good", "mixed", "hard"] as const).flatMap((t) => l.filter((e) => e.tone === t).slice(0, 6).map(() => `<rect x="${(L + i * w + 3).toFixed(1)}" y="${(y -= 9)}" width="${(w - 6).toFixed(1)}" height="7" fill="${INK[t]}"/>`)).join(""); }).join("")}<path d="M${L} ${top + r * H + H - 3}H${W}"/>`).join("");
  const months: string[] = []; for (let d = new Date(from); +d < to; d = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1))) { const mid = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 15); if (mid > from + 5 * 864e5 && mid < to - 5 * 864e5) months.push(`<text x="${px(mid).toFixed(1)}" y="15" class="mn">${new Intl.DateTimeFormat("en-IN", { month: "short", timeZone: "UTC" }).format(mid)}</text>`); }
  return `<svg class="omens" viewBox="0 0 ${W} ${top + ROWS.length * H}" role="img" aria-label="Readings on rain, crops, prices, trade, health and people, a fortnight to a column">${months.join("")}${grid}${now && now > from && now < to ? `<path class="now" d="M${px(now).toFixed(1)} ${top - 4}V${top + ROWS.length * H}"/>` : ""}</svg>`;
}
