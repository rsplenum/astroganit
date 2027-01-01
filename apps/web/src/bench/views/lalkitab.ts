import { companions, houseTies, kindActs, lalChart, lalPlanets, lalYear, masnui, rins, roundPlanet, sleepingHouses, tewaKinds } from "@astroganit/engine/deep/lalkitab.ts";
import { GRAHAS, type Graha } from "@astroganit/engine";
import { kundli } from "../../lib/draw.ts";
import { esc, table, type View } from "../view.ts";
import { words } from "./chart.ts";
export const VIEW: View = {
  id: "lalkitab", name: "Lal Kitab", about: "", group: "Other schools", size: "l", moves: true,
  options: [{ id: "as", name: "Show", of: [["year", "The year at the needle"], ["birth", "The birth chart"], ["all", "Every year to 120"]] }],
  draw(x, o) {
    if (x.who.birth.unknown) return `<p class="soft">This needs the time of birth.</p>`;
    const l = x.once("lal", () => lalChart(x.c)), L = x.L, n = (g: Graha) => esc(L.graha[g]), run = Math.min(120, Math.max(1, Math.floor((x.now - x.c.ms) / (365.2425 * 864e5)) + 1)), pic = (k: { at: Record<Graha, number> }, t: string) => kundli({ asc: 0, signs: Object.fromEntries(GRAHAS.map((g) => [g, k.at[g] - 1])) as Record<Graha, number> }, x.style, t, { names: words(x) });
    if (o.as === "all") return table(["Year", ...GRAHAS.map((g) => esc(L.short[g]))], Array.from({ length: 120 }, (_, i) => { const y = lalYear(l, i + 1)!; return { mark: i + 1 === run, cells: [i + 1, ...GRAHAS.map((g) => (y.at[g] === l.at[g] ? `<b class="home">${y.at[g]}</b>` : y.at[g]))] }; }), "tight") + `<p class="soft cap">Marked numbers: the planet is back in its birth house, and that year it does what it promised.</p>`;
    if (o.as === "birth") {
      const debt = rins(l).filter((d) => d.holds), kind = tewaKinds(l).filter((t) => t.holds), sleep = sleepingHouses(l), ties = houseTies(l);
      return `<div class="two wide"><div>${pic(l, "Lal Kitab chart")}</div><div>${table(["", "House", "State"], lalPlanets(l).map((p) => ({ cells: [n(p.planet), p.house, [p.exalted && "exalted", p.debilitated && "fallen", p.own && "own house", p.pakka && "in its fixed house", p.asleep && "asleep", p.enemiesWith.length && `with its enemy ${p.enemiesWith.map(n).join(", ")}`, p.enemiesSeeing.length && `seen by its enemy ${p.enemiesSeeing.map(n).join(", ")}`].filter(Boolean).join("; ")] })))}</div></div>
        <div class="side wide"><div><h3>Debts</h3>${debt.length ? table(["", "Of", "Shown by"], debt.map((d) => ({ cells: [esc(d.name), n(d.of), d.by.map((b) => `${n(b.planet)} in ${b.house}`).join(", ")] }))) : "<p>None of the nine.</p>"}</div><div><h3>What the book asks</h3><ul class="plain-list">${kindActs(l).map((a) => `<li>${n(a.planet)} in ${a.house}: ${esc(a.act)}</li>`).join("")}</ul></div><div><h3>Houses and pairs</h3><ul class="plain-list">${[...kind.map((k) => `${esc(k.name)}: ${esc(k.why)}`), ...sleep.map((q) => `House ${q.house} sleeps until ${n(q.wake)} wakes it`), ...masnui(l).map((m) => `${n(m.pair[0])} with ${n(m.pair[1])} in ${m.house} act as ${esc(m.as || L.graha[m.acts])}`), ...companions(l).map((m) => `${n(m.pair[0])} and ${n(m.pair[1])} sit in each other's houses`), ...ties.slice(0, 10).map((t) => `${n(t.from)} to ${n(t.to)}: ${esc(t.tie)}`)].map((t) => `<li>${t}</li>`).join("")}</ul></div></div>`;
    }
    const y = lalYear(l, run)!, r = roundPlanet(run);
    return `<div class="two wide"><div>${pic(y, `Year ${run}`)}</div><div><p><b>Year ${run} of life.</b> Age ${r.from} to ${r.to} is the time of ${n(r.planet)}.</p>${table(["", "At birth", "This year"], GRAHAS.map((g) => ({ mark: y.at[g] === l.at[g], cells: [n(g), l.at[g], y.at[g]] })))}</div></div>`;
  },
};
