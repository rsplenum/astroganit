/** How the report was made, what would differ with other settings, how far the birth time can be trusted, and the books used. */
import { cut } from "../../../words/cut.ts";
import { divisionChart } from "../../../engine/src/deep/divisions.ts";
import { kpPoint } from "../../../engine/src/deep/kp-deep.ts";
import { BOOKS, bookOf, everyRule } from "../../../engine/src/books/index.ts";
import { nakOf, running, vimshottari, type Settings } from "@astroganit/engine";
import { AYAN } from "./glance.ts";
import type { Part } from "../part.ts";
import { title } from "../said.ts";

const OWN = [1, 9, 10, 12, 24, 30, 60];
export const method: Part = {
  id: "method", title: "How this was made", sa: "गणितम्",
  lead: "Every figure here comes from a fixed calculation. The same birth gives the same report, on any day and any machine.",
  async data(x) {
    const { c, L } = x, now = Math.max(x.pick.now, c.ms), line = (s: Partial<Settings>) => { const k = x.cast(c.ms, s), m = k.p.Mo, run = running(vimshottari(k), now, 2); return [x.deg(k.ayan, false), `${L.rashi[k.ascSign]} ${x.deg(k.asc % 30, false)}`, `${L.nak[m.nak]}, ${x.n(m.pada)}`, L.rashi[k.p.Mo.navamsa], run.map((r) => L.graha[r.lord]).join(", "), run[1] ? x.date(run[1].end) : ""]; };
    const moves = [-10, -5, -2, -1, 0, 1, 2, 5, 10].map((m) => { const k = x.cast(c.ms + m * 60_000), run = running(vimshottari(k), now, 2); return { m, cells: [m === 0 ? "as given" : `${m > 0 ? "+" : "−"}${x.n(Math.abs(m))} min`, x.deg(k.asc % 30, false), ...OWN.map((n) => cut(L.rashi[divisionChart(k, n).ascSign])), L.tag[kpPoint(k.asc).subs[0]], run[1] ? x.date(run[1].end) : ""] }; });
    const rules = await everyRule(), count = new Map<string, number>(); for (const r of rules) count.set(bookOf(r), (count.get(bookOf(r)) ?? 0) + 1);
    const perMin = (c.p.Mo.speed / 1440 / (360 / 27)) * { Su: 6, Mo: 10, Ma: 7, Ra: 18, Ju: 16, Sa: 19, Me: 17, Ke: 7, Ve: 20 }[c.p.Mo.nakLord] * 365.25, n = nakOf(c.asc);
    return {
      facts: [["Planets", "From NASA's JPL DE440 tables, worked to the apparent place; checked against Swiss Ephemeris to 0.2 of an arcsecond for the Sun, Moon and planets"], ["Zodiac", `Sidereal, ${AYAN[x.s.ayanamsa] ?? x.s.ayanamsa} ayanamsa`], ["Rahu and Ketu", x.s.node === "mean" ? "Mean node" : "True node"], ["Houses", "By whole signs; middles by Sripati and cusps by Placidus are shown where they matter"], ["Year of the periods", `${x.n(x.s.yearDays)} days`], ["Sunrise", x.s.sunrise === "limb" ? "Upper edge of the Sun on a flat horizon, air bending its light" : "Centre of the Sun on a flat horizon"], ["Time zone", `${x.who.zone}, ${x.offset >= 0 ? "ahead of" : "behind"} Greenwich by ${x.n((Math.abs(x.offset) / 3600).toFixed(2))} hours at birth`], ["Note", x.note === "ok" ? "" : x.note]].filter((r) => r[1]),
      ayan: (Object.keys(AYAN) as (keyof typeof AYAN)[]).map((a) => ({ on: a === x.s.ayanamsa, cells: [AYAN[a], ...line({ ayanamsa: a as Settings["ayanamsa"] })] })), years: [365.25, 365.2422, 360].map((d) => [x.n(d), ...line({ yearDays: d }).slice(4)]), node: ["mean", "true"].map((k) => { const q = x.cast(c.ms, { node: k as "mean" | "true" }); return `${k}: ${L.graha.Ra} at ${L.rashi[q.p.Ra.sign]} ${x.deg(q.p.Ra.deg, false)}`; }).join("; "),
      moves, heads: OWN.map((n) => `D${n}`), perMin: x.n(perMin.toFixed(1)), star: n.index,
      books: [...count].sort((a, b) => b[1] - a[1]).map(([b, k]) => [title(b), (BOOKS as unknown as Record<string, readonly [string, string]>)[b]?.[1] ?? "", x.n(k)]), rules: x.n(rules.length),
    };
  },
};
