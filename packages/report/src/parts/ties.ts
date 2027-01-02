/** How the planets stand to each other: the Sudarshana wheel, who is whose friend, and how strongly each looks at the rest. */
import { compound, GRAHAS, natural, type Graha } from "@astroganit/engine";
import { starKicks, starSights } from "../../../engine/src/deep/points.ts";
import { drishtiTable } from "../../../engine/src/deep/strength.ts";
import { wheelSvg } from "../../../engine/src/deep/sudarshana-draw.ts";
import { sudarshanaWheel, sudarshanaYears } from "../../../engine/src/deep/sudarshana.ts";
import type { Part } from "../part.ts";

const SEVEN = GRAHAS.slice(0, 7) as Graha[], HOUSES = ["self", "money and family", "effort", "home", "children", "rivals", "partner", "the hidden", "fortune", "work", "gains", "expense"];
export const ties: Part = {
  id: "ties", title: "Three wheels in one, and the planets among themselves", sa: "सुदर्शनचक्रम्",
  lead: "Parashara counts the houses three times, from the ascendant, the Moon and the Sun, on one wheel. A house that stands well in all three is sure of its fruit.",
  data(x) {
    const { c, L } = x, w = sudarshanaWheel(c), y = sudarshanaYears(c, x.pick.now, 12), t = drishtiTable(c), of = (v: "good" | "hard") => w.houses.filter((h) => h.verdict === v).map((h) => `${h.house} (${HOUSES[h.house - 1]})`);
    return {
      wheel: wheelSvg(w, L, y[0].year.house), why: w.why, applies: w.applies, good: of("good"), hard: of("hard"), now: y[0].year.house,
      years: y.map((q) => [String(q.age), `${x.date(q.year.start)}`, String(q.year.house), HOUSES[q.year.house - 1], q.year.good.length, q.year.bad.length]),
      friends: SEVEN.map((a) => ({ g: a, n: L.graha[a], t: L.tag[a], row: SEVEN.map((b) => (a === b ? null : [natural(a, b), compound(a, b, c.signs)])) })),
      looks: { planets: SEVEN.map((a) => [L.graha[a], SEVEN.map((b) => (a === b ? null : Math.round(t.planets[a][b])))]), houses: SEVEN.map((a) => [L.graha[a], t.houses[a].map(Math.round)]), net: SEVEN.map((g) => Math.round(t.onPlanets[g].net)), nets: t.onHouses.map((h) => Math.round(h.net)) }, tags: SEVEN.map((g) => L.graha[g]),
      stars: starSights(c).map((s) => [L.graha[s.graha], L.nak[s.star], s.sees.filter((q) => q.count > 1).map((q) => [L.nak[q.star], q.planets.map((g) => L.graha[g]).join(", ")])]),
      kicks: starKicks(c).map((k) => [L.graha[k.graha], L.nak[k.star], !k.applies ? "only when full" : k.hits.map((g) => L.graha[g]).join(", ")]),
    };
  },
};
