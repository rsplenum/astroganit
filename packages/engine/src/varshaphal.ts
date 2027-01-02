/** The year chart (Tajika): cast for the moment the Sun comes back to its birth place in the zodiac. */
import { mod } from "./angle.ts";
import { grahaLon, makeChart, type Chart } from "./chart.ts";
import type { Ephemeris } from "./ephemeris.ts";
import { whenReaches } from "./sky.ts";
import { DAY_MS, msFromJd } from "./time.ts";
import { LORDS, nakOf, VIM_ORDER, VIM_YEARS, type Graha } from "./zodiac.ts";
import type { Period } from "./dashas.ts";

export interface YearChart { age: number; start: number; end: number; chart: Chart; munthaSign: number; munthaHouse: number; munthaLord: Graha; mudda: Period[] }
/** `age` is completed years: 0 is birth itself. The place defaults to the birthplace. */
export async function yearChart(eph: Ephemeris, c: Chart, age: number, lat = c.lat, lon = c.lon): Promise<YearChart> {
  const near = c.jdUT + age * 365.256363;
  await eph.cover(near - 3, near + 370);
  const sun = (jd: number) => grahaLon(eph, "Su", jd, c.settings);
  const at = age === 0 ? c.jdUT : whenReaches(sun, c.p.Su.lon, near - 2, 0.9856), next = whenReaches(sun, c.p.Su.lon, at + 360, 0.9856);
  const chart = makeChart(eph, msFromJd(at), lat, lon, c.settings), munthaSign = mod(c.ascSign + age, 12);
  // Mudda dasha: Vimshottari squeezed into the year, starting star counted from the birth star plus the age, with as much of it spent as the birth Moon had spent. Some take that part from the Moon of the year's own chart: deep/tajika.ts has the choice.
  const i0 = mod(nakOf(c.p.Mo.lon).index + 1 + age - 2 - 1 + 0, 9), first = (i0 + 2) % 9, year = msFromJd(next) - msFromJd(at);
  let t = chart.ms - nakOf(c.p.Mo.lon).part * ((VIM_YEARS[VIM_ORDER[mod(first, 9)]] / 120) * year);
  // The first lord comes round again at the end: its first turn began before the year did.
  const mudda = [...VIM_ORDER, VIM_ORDER[0]].map((_, k) => {
    const lord = VIM_ORDER[mod(first + k, 9)], start = t;
    t += (VIM_YEARS[lord] / 120) * year;
    return { lord, start, end: Math.min(t, msFromJd(next)), level: 1 };
  });
  return { age, start: chart.ms, end: msFromJd(next), chart, munthaSign, munthaHouse: mod(munthaSign - chart.ascSign, 12) + 1, munthaLord: LORDS[munthaSign], mudda };
}
export { DAY_MS };
