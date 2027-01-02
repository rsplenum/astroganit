/**
 * Tripataki, the wheel of three flags, for a year of life. From the Tajika Muktavali, in the verses printed with Tajika Nilakanthi (Banaras editions of 1955 and 1976):
 * three lines up, three across, their ends joined corner to corner. The year's rising sign stands at the top of the middle line and the signs follow.
 * The Moon is moved by the year of life in nines, the rest in fours, each counted from its own birth sign, and the nodes backward. What shares a line with the Moon strikes her.
 * A later Hindi handbook moves Mars and the nodes in sixes and keeps Ketu opposite Rahu; that is the other way offered here.
 */
import { mod } from "../angle.ts";
import type { Chart } from "../chart.ts";
import { GRAHAS, type Graha } from "../zodiac.ts";

export type FlagWay = "muktavali" | "sixes";
/** The three other ends each of the twelve is joined to, the one straight across first. Ends are counted from the top of the middle line, as the signs run. */
export const JOINED: readonly (readonly [number, number, number])[] = [[6, 3, 9], [5, 2, 8], [10, 1, 7], [9, 0, 6], [8, 5, 11], [1, 4, 10], [0, 3, 9], [11, 2, 8], [4, 1, 7], [3, 0, 6], [2, 5, 11], [7, 4, 10]];
const KIND: Graha[] = ["Me", "Ju", "Ve"];
export interface Flags {
  /** Sign at each end, from the top of the middle line. */ ends: number[];
  /** Sign each planet has moved to. */ at: Record<Graha, number>;
  /** Who shares a line with the Moon, and whether it is the straight one. Those in her own sign are `with` her. */
  strikes: { graha: Graha; kind: boolean; straight: boolean }[]; with: Graha[];
  tone: "kind" | "hard" | "mixed" | "none";
}
/** `age` is completed years. `asc` is the sign rising when the year begins. */
export function tripataki(birth: Pick<Chart, "signs">, asc: number, age: number, way: FlagWay = "muktavali"): Flags {
  const go = (of: number) => mod(age, of), at = {} as Record<Graha, number>;
  for (const g of GRAHAS) { const node = g === "Ra" || g === "Ke", by = g === "Mo" ? 9 : way === "sixes" && (node || g === "Ma") ? 6 : 4; at[g] = mod(birth.signs[g] + (node ? -1 : 1) * go(by), 12); }
  const end = (s: number) => mod(s - asc, 12), lines = JOINED[end(at.Mo)], others = GRAHAS.filter((g) => g !== "Mo");
  const strikes = others.filter((g) => lines.includes(end(at[g]))).map((g) => ({ graha: g, kind: KIND.includes(g), straight: lines[0] === end(at[g]) })), good = strikes.some((s) => s.kind), bad = strikes.some((s) => !s.kind);
  return { ends: Array.from({ length: 12 }, (_, i) => mod(asc + i, 12)), at, strikes, with: others.filter((g) => at[g] === at.Mo), tone: good && bad ? "mixed" : good ? "kind" : bad ? "hard" : "none" };
}
