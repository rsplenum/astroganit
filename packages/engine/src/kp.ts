/** Krishnamurti Paddhati: star lord, sub lord and house significators on Placidus cusps. */
import { norm360 } from "./angle.ts";
import type { Chart } from "./chart.ts";
import { GRAHAS, LORDS, NAK, nakOf, signOf, VIM_ORDER, VIM_YEARS, type Graha } from "./zodiac.ts";

export interface KpLords { sign: Graha; star: Graha; sub: Graha; subsub: Graha }
export function kpLords(lon: number): KpLords {
  const x = norm360(lon), star = nakOf(x).lord;
  const split = (from: Graha, into: number, span: number): [Graha, number, number] => {
    const i0 = VIM_ORDER.indexOf(from);
    let a = 0;
    for (let k = 0; k < 9; k++) {
      const g = VIM_ORDER[(i0 + k) % 9], w = (span * VIM_YEARS[g]) / 120;
      if (into < a + w || k === 8) return [g, into - a, w];
      a += w;
    }
    throw new Error("unreachable");
  };
  const [sub, into, width] = split(star, x % NAK, NAK), [subsub] = split(sub, into, width);
  return { sign: LORDS[signOf(x)], star, sub, subsub };
}
/** Placidus house of a longitude; null where Placidus does not exist. */
export function kpHouse(c: Chart, lon: number): number | null {
  if (!c.placidus) return null;
  for (let i = 0; i < 12; i++) if (norm360(lon - c.placidus[i]) < norm360(c.placidus[(i + 1) % 12] - c.placidus[i])) return i + 1;
  return null;
}
/** Four grades of significators for each house, strongest first. */
export function significators(c: Chart): { house: number; grades: Graha[][] }[] | null {
  if (!c.placidus) return null;
  const at = Object.fromEntries(GRAHAS.map((g) => [g, kpHouse(c, c.p[g].lon)])) as Record<Graha, number>;
  return c.placidus.map((cusp, i) => {
    const house = i + 1, inside = GRAHAS.filter((g) => at[g] === house), owner = LORDS[signOf(cusp)];
    return { house, grades: [
      GRAHAS.filter((g) => inside.includes(c.p[g].nakLord)), inside,
      GRAHAS.filter((g) => c.p[g].nakLord === owner), [owner],
    ] };
  });
}
