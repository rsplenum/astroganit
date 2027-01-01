/** Lal Kitab: the chart with houses fixed, planets that sleep, debts, the year charts to come. */
import { companions, houseTies, kindActs, lalChart, lalPlanets, lalYear, masnui, rins, roundPlanet, runningYear, sleepingHouses, tewaKinds } from "../../../engine/src/deep/lalkitab.ts";
import { GRAHAS, type Graha } from "@astroganit/engine";
import type { Part } from "../part.ts";

export const lalkitab: Part = {
  id: "lalkitab", title: "By Lal Kitab", sa: "लाल किताब",
  lead: "The red book of the Punjab takes the houses as they are and forgets the signs: the first house is always Aries. Its planets sleep, wake and owe debts.",
  data(x) {
    const { c, L } = x, l = lalChart(c), g = (q: readonly Graha[]) => q.map((a) => L.graha[a]).join(", "), at = (k: { at: Record<Graha, number> }) => ({ asc: 0, signs: Object.fromEntries(GRAHAS.map((q) => [q, k.at[q] - 1])) }), run = runningYear(c.ms, x.pick.now), years = [0, 1, 2, 3].map((i) => run + i).filter((n) => n >= 1 && n <= 120);
    const debts = rins(l), kinds = tewaKinds(l).filter((t) => t.holds), sleep = sleepingHouses(l), round = roundPlanet(Math.max(1, run)), ties = houseTies(l);
    return {
      chart: at(l), rows: lalPlanets(l).map((p) => ({ n: L.graha[p.planet], h: x.n(p.house), s: [p.exalted ? "exalted" : "", p.debilitated ? "fallen" : "", p.own ? "own house" : "", p.pakka ? "in its fixed house" : ""].filter(Boolean).join(", "), asleep: p.asleep, e: [p.enemiesWith.length ? `with its enemy ${g(p.enemiesWith)}` : "", p.enemiesSeeing.length ? `seen by its enemy ${g(p.enemiesSeeing)}` : ""].filter(Boolean).join("; ") })),
      kinds: kinds.map((k) => `${k.name}: ${k.why}`), sleep: sleep.map((s) => `${x.n(s.house)} (woken by ${L.graha[s.wake]})`).join(", "), pairs: [...masnui(l).map((m) => `${L.graha[m.pair[0]]} and ${L.graha[m.pair[1]]} together in house ${x.n(m.house)} act as ${(m.as || L.graha[m.acts]).replace("debilitated", "fallen")}.`), ...companions(l).map((m) => `${L.graha[m.pair[0]]} and ${L.graha[m.pair[1]]} sit in each other's houses${m.enemies ? ", though enemies" : ""}.`)],
      debts: debts.filter((d) => d.holds).map((d) => [d.name, L.graha[d.of], d.by.map((b) => `${L.graha[b.planet]} in ${x.n(b.house)}`).join(", ")]), owed: debts.length, acts: kindActs(l).map((a) => `${L.graha[a.planet]} in house ${x.n(a.house)}: ${a.act}`),
      ties: ties.slice(0, 12).map((t) => `${L.graha[t.from]} to ${L.graha[t.to]}, ${t.tie}`), round: `Age ${x.n(round.from)} to ${x.n(round.to)} is the time of ${L.graha[round.planet]}.`,
      years: years.map((n) => { const y = lalYear(l, n)!; return { n: x.n(n), chart: at(y), moved: GRAHAS.map((q) => [L.tag[q], x.n(y.at[q])]) }; }),
      table: Array.from({ length: 24 }, (_, i) => run - 4 + i).filter((n) => n >= 1 && n <= 120).map((n) => ({ n: x.n(n), on: n === run, at: GRAHAS.map((q) => lalYear(l, n)!.at[q]) })), heads: GRAHAS.map((q) => L.tag[q]), same: GRAHAS.map((q) => l.at[q]),
    };
  },
};
