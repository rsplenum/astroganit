/** Jaimini tools: moving significators, arudha images, sign aspects. */
import { mod, norm360 } from "./angle.ts";
import type { Chart } from "./chart.ts";
import { jaiminiLord } from "./dashas.ts";
import { GRAHAS, modality, SEVEN, houseFrom, type Graha } from "./zodiac.ts";

export const KARAKAS = [
  ["Atmakaraka", "the soul's own planet"], ["Amatyakaraka", "work and counsel"], ["Bhratrukaraka", "brothers, sisters, teachers"],
  ["Matrukaraka", "mother and home"], ["Putrakaraka", "children and creation"], ["Gnatikaraka", "rivals and trials"], ["Darakaraka", "the partner"],
] as const;
/** Seven-karaka scheme (Sun to Saturn), highest degree first. */
export function charaKarakas(c: Chart) {
  const ranked = [...SEVEN].sort((a, b) => c.p[b].deg - c.p[a].deg);
  return KARAKAS.map(([name, about], i) => ({ name, about, graha: ranked[i], deg: c.p[ranked[i]].deg }));
}
/** Sign aspects: movable signs see the fixed ones except the next; fixed see the movable except the one before; dual see dual. */
export function rasiSees(a: number, b: number): boolean {
  if (a === b) return false;
  const m = modality(a), n = modality(b);
  if (m === 2) return n === 2;
  if (m === 0) return n === 1 && b !== (a + 1) % 12;
  return n === 0 && b !== mod(a - 1, 12);
}
/** Arudha pada of a house: as far beyond the lord as the lord is from the house, never the house itself or its 7th. */
export function arudha(c: Chart, house: number): number {
  const h = mod(c.ascSign + house - 1, 12), l = c.signs[jaiminiLord(c, h, "parashara")];
  const a = mod(2 * l - h, 12), d = houseFrom(a, h);
  return d === 1 || d === 7 ? mod(a + 9, 12) : a;
}
export const arudhas = (c: Chart) => Array.from({ length: 12 }, (_, i) => arudha(c, i + 1));
/** Karakamsa: navamsa sign of the Atmakaraka. */
export const karakamsa = (c: Chart) => c.p[charaKarakas(c)[0].graha].navamsa;

/** Special ascendants worked from sunrise (`hours` since sunrise, `sunAtRise` sidereal longitude of the Sun then). */
export function specialLagnas(c: Chart, hours: number, sunAtRise: number) {
  return {
    bhava: norm360(sunAtRise + hours * 15), hora: norm360(sunAtRise + hours * 30), ghati: norm360(sunAtRise + hours * 75),
  };
}
export const grahasIn = (c: Chart, sign: number): Graha[] => GRAHAS.filter((g) => c.signs[g] === sign);
