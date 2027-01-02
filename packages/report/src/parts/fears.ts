/** The doshas people are frightened with: what the rule says, whether it holds, what lifts it, and how many births share it. */
import { doshas } from "@astroganit/engine";
import rare from "../fears.json" with { type: "json" };
import type { Part } from "../part.ts";

export const fears: Part = {
  id: "fears", title: "What people are warned of", sa: "दोषविचारः", short: true,
  lead: "Six names are used to frighten families and sell rites. Here is each rule as written, whether it holds in this chart, and how many births out of a hundred carry it.",
  data(x) {
    const share = rare.share as Record<string, { named: number; mild: number; full: number }>, pc = (v: number) => Math.round(v * 100);
    return { births: x.n(rare.births.toLocaleString("en-IN")), rows: doshas(x.c).map((d) => { const s = share[d.id]; return { name: d.name, here: d.strength, word: { none: "Not here", cancelled: "Named, and lifted", mild: "Here, lightly", full: "Here" }[d.strength], because: d.because, relief: d.relief, note: d.note, open: d.open ?? "", pc: s ? pc(s.mild + s.full) : null, all: s ? pc(s.named) : null }; }) };
  },
};
