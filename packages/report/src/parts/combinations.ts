import { RULES } from "@astroganit/engine";
import common from "../../../engine/src/rarity.json" with { type: "json" };
import type { Part } from "../part.ts";
import { alike, cite, holds, howRare, MATTER, spoken, title, meant, open, verseOf, type Line } from "../said.ts";

const key = (n: string) => n.toLowerCase().replace(/[^a-z]/g, "").replace(/sh|hs/g, "s").replace(/(.)\1/g, "$1").replace(/(yoga|dosha)$/, "");
/** How many births have the yoga at all. The everyday page counts it by its plain definition, so that count is used here too; a yoga it does not know takes the commonest of the rules that hold. */
const PLAIN = new Map(RULES.map((y) => [key(y.name), (common.share as Record<string, number>)[y.id]]));
export const combinations: Part = {
  id: "combinations", title: "Combinations", sa: "योगाः", short: true,
  lead: "Every yoga the old books find in this chart, rarest first, with its verse, the facts that make it, and how many births share it.",
  async data(x) {
    const s = await spoken(x), yogas = s.lines.filter((l) => l.rule.kind === "yoga" && l.rule.name), groups = new Map<string, Line[]>();
    for (const l of yogas) { const k = key(l.rule.name!); groups.set(k, [...(groups.get(k) ?? []), l]); }
    const list = [...groups.values()].map((g) => ({ g, rare: PLAIN.get(key(g[0].rule.name!)) ?? Math.max(...g.map((l) => l.rare ?? 0)) })).sort((a, b) => a.rare - b.rare || b.g.length - a.g.length), out = [];
    for (const { g, rare } of list) {
      // One line for each book: the first of its rules to hold.
      const books = [...new Map(g.map((l) => [l.book, l])).values()], main = books.find((l) => l.book !== "custom") ?? books[0], verse = (await open(x, main.rule)) ? await verseOf(x, main.rule) : null, means = await meant(x, main.rule);
      out.push({ id: main.rule.id.replaceAll(".", "-"), name: main.rule.name, tone: main.rule.tone, rare: rare || null, how: howRare(rare || null), because: [...new Set(main.because)], hold: holds(main.hold, s.rise), verse, means, where: cite(main.rule),
        says: [...new Map(books.map((l) => [l.rule.says, l])).values()].map((l) => ({ text: l.rule.says, where: cite(l.rule), tone: l.rule.tone })), others: books.filter((l) => l !== main).map((l) => title(l.book)) });
    }
    // Those without a name are laid out by the matter they speak of, the fullest matter first.
    const unnamed = s.lines.filter((l) => l.rule.kind === "yoga" && !l.rule.name && (x.pick.grave || l.rule.topics[0] !== "longevity")), matters = Object.keys(MATTER).map((t) => ({ t, l: unnamed.filter((l) => l.rule.topics[0] === t) })).filter((m) => m.l.length).sort((a, b) => b.l.length - a.l.length);
    const quiet = matters.map(({ t, l }) => ({ name: MATTER[t], n: [l.filter((q) => q.rule.tone === "good").length, l.filter((q) => q.rule.tone === "hard").length], said: alike([...l].sort((a, b) => (a.rare ?? 1) - (b.rare ?? 1))).map(({ line, also }) => ({ text: line.rule.says, tone: line.rule.tone, because: line.because, where: [...new Set([line, ...also].map((q) => cite(q.rule)))].join("; "), how: howRare(line.rare), hold: holds(line.hold, s.rise) })) }));
    return { list: out, quiet, held: out.length + unnamed.length, left: s.shut.filter((r) => r.kind !== "period").length, rules: s.rules };
  },
};
