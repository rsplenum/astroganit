import { TOPICS, BOOKS } from "../../../engine/src/books/index.ts";
import type { Part } from "../part.ts";
import { placed, spoken, title } from "../said.ts";

const TOPIC: Record<string, string> = { self: "Body and bearing", character: "Character", mind: "Mind", learning: "Learning", wealth: "Money", family: "Family", siblings: "Brothers and sisters", home: "Home and land", mother: "Mother", father: "Father", children: "Children", rivals: "Rivals and debts", health: "Health", marriage: "Marriage", fortune: "Fortune", work: "Work", fame: "Name and honour", gains: "Gains and friends", travel: "Travel", release: "Faith and release" };
export const concord: Part = {
  id: "concord", title: "Where the books agree", sa: "शास्त्रसंवादः", short: true,
  lead: "Each square is one statement that holds in this chart. Green speaks well of the matter, red does not. A row that is one colour across many books is where the tradition speaks with one voice.",
  async data(x) {
    const s = await spoken(x), lines = s.lines.filter((l) => l.rule.kind !== "period" && !l.rule.grave), books = Object.keys(BOOKS).filter((b) => lines.some((l) => l.book === b)).map((b) => ({ id: b, n: lines.filter((l) => l.book === b).length })).sort((a, b) => b.n - a.n);
    const rows = TOPICS.filter((t) => t !== "longevity").map((t) => {
      const mine = lines.filter((l) => (l.rule.topics as string[]).includes(t)), good = mine.filter((l) => l.rule.tone === "good").length, hard = mine.filter((l) => l.rule.tone === "hard").length, rank = placed(t, good - hard);
      const cells = books.map((b) => { const m = mine.filter((l) => l.book === b.id); return [m.filter((l) => l.rule.tone === "good").length, m.filter((l) => l.rule.tone === "mixed").length, m.filter((l) => l.rule.tone === "hard").length]; });
      const lean = cells.map(([g, , h]) => Math.sign(g - h)), up = lean.filter((v) => v > 0).length, down = lean.filter((v) => v < 0).length;
      return { topic: TOPIC[t], good, hard, rank: rank === null ? null : Math.min(99, Math.round(rank * 100)), cells, up, down, n: mine.length };
    }).filter((r) => r.n).sort((a, b) => (b.rank ?? 50) - (a.rank ?? 50));
    const sure = rows.filter((r) => r.up + r.down >= 3), clear = sure.length < 5 ? rows : sure, best = [...clear].sort((a, b) => (b.rank ?? 50) - (a.rank ?? 50)), low = (r: { topic: string }) => r.topic[0].toLowerCase() + r.topic.slice(1);
    const both = (l: { topic: string }[]) => l.map(low).join(l.some((r) => / and /.test(r.topic)) ? ", and " : " and ");
    const say = best.length < 3 ? "" : `${clear === rows ? "The" : "Where three books or more take a side, the"} books speak best of ${both(best.slice(0, 2))}, and least well of ${both(best.slice(-2).reverse())}, each set against other births.`;
    const split = [...clear].filter((r) => r.up && r.down).sort((a, b) => Math.min(b.up, b.down) - Math.min(a.up, a.down))[0];
    return { books: books.map((b) => ({ name: title(b.id), n: b.n })), rows, total: lines.length, say, split: split && Math.min(split.up, split.down) > 1 ? `They disagree most on ${low(split)}: ${split.up} books lean one way and ${split.down} the other. Where that happens the reading goes by the stronger planet, not by the longer list.` : "" };
  },
};
