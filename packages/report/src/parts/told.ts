/** What the old books say of the periods: the great one running, its part, and the parts that come after. */
import { subPeriods, vimshottari, type Graha } from "@astroganit/engine";
import type { Part } from "../part.ts";
import { cite, spoken, type Line } from "../said.ts";

const YEAR = 365.25 * 864e5, cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
/** Four lines at most in each list, the ones that hold for fewest births first, and no sentence twice. */
export const pickLines = (l: Line[], tone: string, most: number) => { const seen = new Set<string>(); return l.filter((q) => q.rule.tone === tone && !seen.has(q.rule.says) && seen.add(q.rule.says)).sort((a, b) => (a.rare ?? 1) - (b.rare ?? 1)).slice(0, most); };
export const told: Part = {
  id: "told", title: "What the books say of your periods", sa: "दशाफलम्", short: true,
  lead: "The old books tell what each planet gives when its period runs, by where it stands in the chart. These are the lines whose condition this chart meets.",
  async data(x) {
    const s = await spoken(x), now = x.pick.now, { L } = x, all = s.lines.filter((l) => l.rule.kind === "period" && l.rule.lords), of = (chain: Graha[]) => all.filter((l) => l.rule.lords!.length === chain.length && l.rule.lords!.every((g, i) => g === chain[i]));
    const shut = (chain: Graha[]) => s.shut.filter((r) => r.kind === "period" && r.lords?.length === chain.length && r.lords.every((g, i) => g === chain[i])).length;
    const row = (q: Line) => ({ text: cap(q.rule.says), tone: q.rule.tone, where: cite(q.rule), because: q.because.length ? [cap(q.because.join("; "))] : [], hold: "" }), maha = vimshottari(x.c), i = maha.findIndex((p) => p.start <= now && now < p.end); if (i < 0) return { out: true };
    const big = maha[i], own = of([big.lord]), tally = (l: Line[]) => [l.filter((q) => q.rule.tone === "good").length, l.filter((q) => q.rule.tone === "hard").length];
    const parts = maha.slice(i, i + 2).flatMap((m) => subPeriods(m).map((p) => ({ m, p }))).filter(({ p }) => p.end > now && p.start < now + 16 * YEAR).slice(0, 9);
    const list = parts.map(({ m, p }, k) => { const l = of([m.lord, p.lord]), most = k ? 2 : 4; return { m: m.lord, p: p.lord, name: `${L.graha[m.lord]} and ${L.graha[p.lord]}`, from: x.my(p.start), to: x.my(p.end), here: k === 0, n: tally(l), shut: shut([m.lord, p.lord]), good: pickLines(l, "good", most).map(row), hard: pickLines(l, "hard", most).map(row), mixed: pickLines(l, "mixed", 1).map(row) }; });
    const thirds = subPeriods(parts[0].p).filter((q) => q.end > now).slice(0, 5).map((q) => { const l = of([parts[0].m.lord, parts[0].p.lord, q.lord])[0]; return [L.graha[q.lord], `${x.date(Math.max(q.start, now))} to ${x.date(q.end)}`, l ? l.rule.says : "", l?.rule.tone ?? ""]; });
    return { big: { name: L.graha[big.lord], g: big.lord, from: x.my(big.start), to: x.my(big.end), n: tally(own), shut: shut([big.lord]), good: pickLines(own, "good", 4).map(row), hard: pickLines(own, "hard", 4).map(row) }, list, thirds: thirds.filter((t) => t[2]), left: s.left, grave: !!x.pick.grave };
  },
};
