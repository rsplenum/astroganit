/** Divisional charts. Rules follow Brihat Parashara Hora Shastra; each takes a longitude and gives a sign 0-11. */
import { degIn, element, isOdd, modality, signOf } from "./zodiac.ts";

type Rule = (sign: number, deg: number) => number;
const part = (deg: number, n: number) => Math.min(n - 1, Math.floor((deg * n) / 30 + 1e-10));
const from = (start: (s: number) => number, n: number): Rule => (s, d) => (start(s) + part(d, n)) % 12;
const trimshamsa: Rule = (s, d) => {
  const odd: [number, number][] = [[5, 0], [10, 10], [18, 8], [25, 2], [30, 6]];
  const even: [number, number][] = [[5, 1], [12, 5], [20, 11], [25, 9], [30, 7]];
  return (isOdd(s) ? odd : even).find(([to]) => d < to)![1];
};

export interface Varga { n: number; name: string; about: string; rule: Rule }
export const VARGAS: Varga[] = [
  { n: 1, name: "Rasi", about: "the body and the whole life", rule: (s) => s },
  { n: 2, name: "Hora", about: "wealth", rule: (s, d) => (isOdd(s) === d < 15 ? 4 : 3) },
  { n: 3, name: "Drekkana", about: "brothers, sisters and courage", rule: (s, d) => (s + 4 * part(d, 3)) % 12 },
  { n: 4, name: "Chaturthamsa", about: "home, land and fortune", rule: (s, d) => (s + 3 * part(d, 4)) % 12 },
  { n: 7, name: "Saptamsa", about: "children", rule: from((s) => (isOdd(s) ? s : s + 6), 7) },
  { n: 9, name: "Navamsa", about: "marriage, dharma and inner strength", rule: from((s) => [0, 9, 6, 3][element(s)], 9) },
  { n: 10, name: "Dasamsa", about: "work and standing", rule: from((s) => (isOdd(s) ? s : s + 8), 10) },
  { n: 12, name: "Dwadasamsa", about: "parents", rule: from((s) => s, 12) },
  { n: 16, name: "Shodasamsa", about: "vehicles and comforts", rule: from((s) => [0, 4, 8][modality(s)], 16) },
  { n: 20, name: "Vimsamsa", about: "worship and spiritual life", rule: from((s) => [0, 8, 4][modality(s)], 20) },
  { n: 24, name: "Chaturvimsamsa", about: "learning", rule: from((s) => (isOdd(s) ? 4 : 3), 24) },
  { n: 27, name: "Saptavimsamsa", about: "strengths and weaknesses", rule: from((s) => [0, 3, 6, 9][element(s)], 27) },
  { n: 30, name: "Trimsamsa", about: "difficulties", rule: trimshamsa },
  { n: 40, name: "Khavedamsa", about: "the mother's line", rule: from((s) => (isOdd(s) ? 0 : 6), 40) },
  { n: 45, name: "Akshavedamsa", about: "the father's line", rule: from((s) => [0, 4, 8][modality(s)], 45) },
  { n: 60, name: "Shashtiamsa", about: "the finest grain, carried from the past", rule: from((s) => s, 60) },
];
const byN = new Map(VARGAS.map((v) => [v.n, v]));
export function vargaSign(n: number, lon: number): number {
  const v = byN.get(n);
  if (!v) throw new Error("No divisional chart D" + n);
  return v.rule(signOf(lon), degIn(lon));
}
/** How many minutes of birth time move the ascendant one part of this chart, on average. */
export const minutesPerPart = (n: number) => 120 / n;
