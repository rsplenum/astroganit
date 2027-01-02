/** Six kinds of strength with every part shown, houses, and what each planet has to give and to take. */
import { bhavaBala, shadbalaLedger, TARAS, type StrengthLine } from "../../../engine/src/deep/strength.ts";
import type { Part } from "../part.ts";

export const ROWS: [string, string, (q: StrengthLine) => number, boolean?][] = [
  ["Near its exaltation", "uchcha", (q) => q.sthana.uchcha.value], ["Seven charts", "saptavargaja", (q) => q.sthana.saptavargaja.value], ["Odd or even sign", "ojayugma", (q) => q.sthana.ojayugma.value], ["Angle, next, last", "kendradi", (q) => q.sthana.kendradi.value], ["Third of the sign", "drekkana", (q) => q.sthana.drekkana.value], ["Place", "sthana", (q) => q.sthana.total, true],
  ["Direction", "dig", (q) => q.dig.value, true],
  ["Day or night", "natonnata", (q) => q.kala.natonnata.value], ["Half of the month", "paksha", (q) => q.kala.paksha.value], ["Third of the day", "tribhaga", (q) => q.kala.tribhaga.value], ["Lord of the year", "abda", (q) => q.kala.abda.value], ["Lord of the month", "masa", (q) => q.kala.masa.value], ["Lord of the day", "vara", (q) => q.kala.vara.value], ["Lord of the hour", "hora", (q) => q.kala.hora.value], ["North or south", "ayana", (q) => q.kala.ayana.value], ["War", "yuddha", (q) => q.kala.yuddha], ["Time", "kala", (q) => q.kala.total, true],
  ["Motion", "cheshta", (q) => q.cheshta.value, true], ["Nature", "naisargika", (q) => q.naisargika, true], ["Looks received", "drik", (q) => q.drik.value, true],
];
const DO: Record<string, string> = { sthana: "place", dig: "direction", kala: "time", cheshta: "motion", ayana: "course" };
export const strength: Part = {
  id: "strength", title: "How strong each planet and house is", sa: "षड्बलम्",
  lead: "Six kinds of strength, added up. Sixty virupas make one rupa. A planet that has what it needs can do its work; one below the mark does it late or with help.",
  data(x) {
    const { c, L } = x; if (!x.day) return { none: true };
    const led = shadbalaLedger(c, x.day), q = led.planets, top = q[led.order[0]], low = q[led.order[6]], houses = bhavaBala(c, x.day, led), n1 = (v: number) => x.n(v.toFixed(1)), best = [...houses].sort((a, b) => a.rank - b.rank);
    return {
      none: false, say: `${L.graha[top.id]} is the strongest, with ${x.n(top.ratio.toFixed(2))} times what it needs. ${L.graha[low.id]} is last, with ${x.n(low.ratio.toFixed(2))} times. ${TARAS.every((g) => q[g].strong) ? "All seven reach their mark" : `${TARAS.filter((g) => q[g].strong).length} of the seven reach their mark`}.`,
      bars: led.order.map((g) => ({ id: g, name: L.graha[g], ratio: +q[g].ratio.toFixed(3), rupas: x.n(q[g].rupas.toFixed(2)), need: x.n((q[g].required / 60).toFixed(1)), miss: q[g].floors.filter((f) => !f.met).map((f) => DO[f.part]), ishta: +q[g].ishta.sripati.ishta.toFixed(1), kashta: +q[g].ishta.sripati.kashta.toFixed(1) })), most: Math.max(1.5, top.ratio) * 1.02,
      heads: TARAS.map((g) => L.graha[g]), rows: ROWS.map(([name, sa, f, sum]) => ({ name, sa, sum: !!sum, cells: TARAS.map((g) => n1(f(q[g]))), best: TARAS.reduce((a, g, i) => (f(q[g]) > f(q[TARAS[a]]) ? i : a), 0) })),
      foot: [["Whole, in virupas", ...TARAS.map((g) => n1(q[g].total))], ["Needed", ...TARAS.map((g) => x.n(q[g].required))], ["Share of the need", ...TARAS.map((g) => x.n(Math.round(q[g].ratio * 100)) + "%")]],
      wars: led.wars.map((w) => `${L.graha[w.a]} and ${L.graha[w.b]} stand ${x.n(w.apart.toFixed(2))}° apart and are at war; ${L.graha[w.victor]} wins.`),
      houses: houses.map((h) => ({ h: h.house, sign: L.rashi[(c.ascSign + h.house - 1) % 12], lord: L.graha[h.adhipati.lord], rupas: +h.rupas.toFixed(2), rank: h.rank })), houseMost: best[0].rupas * 1.02,
      houseSay: `House ${best[0].house} is the strongest and house ${best[11].house} the weakest.`, rule: "Lords of the year and month by the count of days from the start of the age; motion against each planet's mean place; looks by the rule of Sripati.",
    };
  },
};
