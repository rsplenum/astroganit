/**
 * The Sudarshana wheel, after Parashara chapter 74: one wheel of three rings, the houses counted from the ascendant, from the Moon and from the Sun, so that each house holds three signs.
 *   Verses 7-14   how a house is judged: by who stands in it, when empty by who looks at it, and when neither by its lord.
 *   Verses 18-20  when to use it: if the Sun, the Moon and the ascendant are in three different signs. Otherwise the ascendant alone is read.
 *   Verses 22-28  a year to each house, a month to each of its parts, then two and a half days; the house reached is taken as the ascendant of that time.
 */
import { mod } from "../angle.ts";
import { aspects, benefic, strongDignity, type Chart } from "../chart.ts";
import { EXALT, GRAHAS, houseFrom, LORDS, type Graha } from "../zodiac.ts";
import { divisionChart } from "./divisions.ts";

export type From = "As" | "Mo" | "Su";
export interface RingHouse { sign: number; planets: Graha[]; /** Those that look at the sign. */ seen: Graha[]; /** What decided it: who is there, who looks, or the lord. */ by: "there" | "looks" | "lord"; good: Graha[]; bad: Graha[] }
export interface WheelHouse { house: number; rings: Record<From, RingHouse>; good: number; bad: number; verdict: "good" | "hard" | "even" }
export interface SudarshanaWheel { applies: boolean; why: string; houses: WheelHouse[] }

/** Verses 8, 9, 15 and 16: the Sun is good only in the first house; a hard planet in its sign of exaltation is not hard; and a planet goes with the company it keeps in the six divisions.
 * The verses say "more" of the six without a number: we ask for five. */
function kindly(c: Chart): (g: Graha, house: number) => boolean {
  const six = [1, 2, 3, 9, 12, 30].map((n) => divisionChart(c, n)), count = (g: Graha) => six.reduce((n, d) => n + (benefic(c, LORDS[d.signs[g]]) ? 1 : -1), 0);
  return (g, house) => (g === "Su" && house === 1) || (g !== "Su" && benefic(c, g) ? count(g) > -4 || strongDignity(c.p[g].dignity) : c.p[g].sign === EXALT[g][0] || count(g) >= 4);
}
export function sudarshanaWheel(c: Chart): SudarshanaWheel {
  const start = { As: c.ascSign, Mo: c.p.Mo.sign, Su: c.p.Su.sign }, apart = new Set(Object.values(start)).size === 3, kind = kindly(c);
  const houses = Array.from({ length: 12 }, (_, i): WheelHouse => {
    const house = i + 1, ring = (f: From): RingHouse => {
      const sign = mod(start[f] + i, 12), planets = GRAHAS.filter((g) => c.p[g].sign === sign), seen = GRAHAS.filter((g) => c.p[g].sign !== sign && aspects(g).includes(houseFrom(sign, c.p[g].sign))), by = planets.length ? "there" : seen.length ? "looks" : "lord", who = by === "there" ? planets : by === "looks" ? seen : [LORDS[sign]];
      // Verse 10: the lord of the sign does it good whatever its own nature.
      const ok = (g: Graha) => LORDS[sign] === g || kind(g, house); return { sign, planets, seen, by, good: who.filter(ok), bad: who.filter((g) => !ok(g)) };
    };
    const rings = { As: ring("As"), Mo: ring("Mo"), Su: ring("Su") }, all = Object.values(rings), good = all.reduce((n, r) => n + r.good.length, 0), bad = all.reduce((n, r) => n + r.bad.length, 0);
    return { house, rings, good, bad, verdict: good > bad ? "good" : bad > good ? "hard" : "even" };
  });
  return { applies: apart, why: apart ? "The Sun, the Moon and the ascendant are in three different signs, which is when Parashara would have the wheel read." : "Two of the Sun, the Moon and the ascendant share a sign. Parashara then reads from the ascendant alone.", houses };
}
export interface SudarshanaSpell { /** The house of the wheel whose turn it is. */ house: number; start: number; end: number; /** Planets that speak well or ill when that house is taken as the ascendant, by each of the three counts. */ good: { graha: Graha; from: From; house: number }[]; bad: { graha: Graha; from: From; house: number }[] }
/** Verses 24 and 25. Gentle planets do good in the angles, trines and the eighth and harm in the sixth and twelfth; in the second, third and eleventh they are left uncounted. Hard ones do good in the third, sixth and eleventh. Rahu harms the house he is in. */
function spell(c: Chart, house: number, start: number, end: number): SudarshanaSpell {
  const good: SudarshanaSpell["good"] = [], bad: SudarshanaSpell["bad"] = [];
  for (const [from, s] of [["As", c.ascSign], ["Mo", c.p.Mo.sign], ["Su", c.p.Su.sign]] as [From, number][]) for (const g of GRAHAS) { const h = houseFrom(c.p[g].sign, mod(s + house - 1, 12)), q = { graha: g, from, house: h }; if (g !== "Su" && benefic(c, g)) { if ([1, 4, 7, 10, 5, 9, 8].includes(h)) good.push(q); else if (h === 6 || h === 12) bad.push(q); } else if ([3, 6, 11].includes(h)) good.push(q); else if (h === 1) bad.push(q); }
  return { house, start, end, good, bad };
}
const birthday = (c: Chart, k: number) => { const d = new Date(c.ms); d.setUTCFullYear(d.getUTCFullYear() + k); return d.getTime(); };
/** The year of life that holds an instant, its twelve months, and the years that follow. */
export function sudarshanaYears(c: Chart, ms: number, count = 12): { age: number; year: SudarshanaSpell; months: SudarshanaSpell[] }[] {
  let age = Math.max(0, Math.floor((ms - c.ms) / (365.2425 * 864e5)) - 1); while (birthday(c, age + 1) <= ms) age++;
  return Array.from({ length: count }, (_, i) => { const k = age + i, a = birthday(c, k), b = birthday(c, k + 1), house = (k % 12) + 1; return { age: k, year: spell(c, house, a, b), months: Array.from({ length: 12 }, (_, m) => spell(c, ((house - 1 + m) % 12) + 1, a + ((b - a) * m) / 12, a + ((b - a) * (m + 1)) / 12)) }; });
}
