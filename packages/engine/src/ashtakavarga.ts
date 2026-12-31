/** Ashtakavarga: each planet's sign-by-sign support from the seven planets and the ascendant (BPHS). */
import type { Chart } from "./chart.ts";
import { GRAHAS, LORDS, SEVEN, type Graha } from "./zodiac.ts";

type From = "Su" | "Mo" | "Ma" | "Me" | "Ju" | "Ve" | "Sa" | "As";
const ORDER: From[] = ["Su", "Mo", "Ma", "Me", "Ju", "Ve", "Sa", "As"];
/** Houses (from each contributor, in ORDER) where the planet receives a point. */
const T: Record<string, string[]> = {
  Su: ["1 2 4 7 8 9 10 11", "3 6 10 11", "1 2 4 7 8 9 10 11", "3 5 6 9 10 11 12", "5 6 9 11", "6 7 12", "1 2 4 7 8 9 10 11", "3 4 6 10 11 12"],
  Mo: ["3 6 7 8 10 11", "1 3 6 7 10 11", "2 3 5 6 9 10 11", "1 3 4 5 7 8 10 11", "1 4 7 8 10 11 12", "3 4 5 7 9 10 11", "3 5 6 11", "3 6 10 11"],
  Ma: ["3 5 6 10 11", "3 6 11", "1 2 4 7 8 10 11", "3 5 6 11", "6 10 11 12", "6 8 11 12", "1 4 7 8 9 10 11", "1 3 6 10 11"],
  Me: ["5 6 9 11 12", "2 4 6 8 10 11", "1 2 4 7 8 9 10 11", "1 3 5 6 9 10 11 12", "6 8 11 12", "1 2 3 4 5 8 9 11", "1 2 4 7 8 9 10 11", "1 2 4 6 8 10 11"],
  Ju: ["1 2 3 4 7 8 9 10 11", "2 5 7 9 11", "1 2 4 7 8 10 11", "1 2 4 5 6 9 10 11", "1 2 3 4 7 8 10 11", "2 5 6 9 10 11", "3 5 6 12", "1 2 4 5 6 7 9 10 11"],
  Ve: ["8 11 12", "1 2 3 4 5 8 9 11 12", "3 5 6 9 11 12", "3 5 6 9 11", "5 8 9 10 11", "1 2 3 4 5 8 9 10 11", "3 4 5 8 9 10 11", "1 2 3 4 5 8 9 11"],
  Sa: ["1 2 4 7 8 10 11", "3 6 11", "3 5 6 10 11 12", "6 8 9 10 11 12", "5 6 11 12", "6 11 12", "3 5 6 11", "1 3 4 6 10 11"],
};
export const BAV_TOTALS: Record<string, number> = { Su: 48, Mo: 49, Ma: 39, Me: 54, Ju: 56, Ve: 52, Sa: 39 };

export interface Ashtakavarga {
  /** Points 0-8 by planet and sign (index 0 = Aries). */
  bav: Record<string, number[]>;
  /** Total by sign; the twelve add up to 337. */
  sav: number[];
  /** After trine and ownership reductions. */
  reduced: Record<string, number[]>;
  pinda: Record<string, number>;
}
const RASI_WEIGHT = [7, 10, 8, 4, 10, 5, 7, 8, 9, 5, 11, 12];
const GRAHA_WEIGHT: Record<string, number> = { Su: 5, Mo: 5, Ma: 8, Me: 5, Ju: 10, Ve: 7, Sa: 5 };

export function ashtakavarga(c: Chart): Ashtakavarga {
  const at = (f: From) => (f === "As" ? c.ascSign : c.signs[f]);
  const bav: Record<string, number[]> = {}, reduced: Record<string, number[]> = {}, pinda: Record<string, number> = {};
  for (const g of SEVEN) {
    const row = Array(12).fill(0);
    ORDER.forEach((f, i) => { for (const h of T[g][i].split(" ")) row[(at(f) + +h - 1) % 12]++; });
    bav[g] = row;
    reduced[g] = reduce(row, c);
    pinda[g] = reduced[g].reduce((s, v, i) => s + v * RASI_WEIGHT[i], 0) + SEVEN.reduce((s, p) => s + reduced[g][c.signs[p]] * GRAHA_WEIGHT[p], 0);
  }
  return { bav, sav: Array.from({ length: 12 }, (_, i) => SEVEN.reduce((s, g) => s + bav[g][i], 0)), reduced, pinda };
}
function reduce(row: number[], c: Chart): number[] {
  const r = [...row];
  for (let e = 0; e < 4; e++) { // trines: take the least from all three
    const t = [e, e + 4, e + 8], m = Math.min(...t.map((i) => r[i]));
    for (const i of t) r[i] -= m;
  }
  // "Occupied" counts all nine grahas and the ascendant, as Jagannatha Hora does.
  const held = (s: number) => s === c.ascSign || GRAHAS.some((g) => c.signs[g] === s);
  for (const g of ["Ma", "Me", "Ju", "Ve", "Sa"] as Graha[]) { // two signs of one owner
    const [a, b] = LORDS.flatMap((l, s) => (l === g ? [s] : [])), ha = held(a), hb = held(b);
    if (!r[a] || !r[b] || (ha && hb)) continue;
    if (!ha && !hb) { const m = Math.min(r[a], r[b]); if (r[a] === r[b]) r[a] = r[b] = 0; else r[a] = r[b] = m; }
    else { const [full, empty] = ha ? [a, b] : [b, a]; r[empty] = r[full] >= r[empty] ? 0 : r[full]; }
  }
  return r;
}
