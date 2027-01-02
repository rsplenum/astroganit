/**
 * Numbers of a birth date and a name, as Cheiro's Book of Numbers (1926) works them. He says he learned the scheme from Hebrew and Chaldean sources; no old Sanskrit book on Jyotish has it, and it takes nothing
 * from the sky. It is here because people ask for it, and is kept apart from the chart. Indian practice puts Rahu and Ketu where Cheiro has Uranus and Neptune.
 */
import type { Graha } from "../zodiac.ts";
export const NUMBER_LORD: Record<number, { graha: Graha; cheiro: string }> = { 1: { graha: "Su", cheiro: "Sun" }, 2: { graha: "Mo", cheiro: "Moon" }, 3: { graha: "Ju", cheiro: "Jupiter" }, 4: { graha: "Ra", cheiro: "Uranus" }, 5: { graha: "Me", cheiro: "Mercury" }, 6: { graha: "Ve", cheiro: "Venus" }, 7: { graha: "Ke", cheiro: "Neptune" }, 8: { graha: "Sa", cheiro: "Saturn" }, 9: { graha: "Ma", cheiro: "Mars" } };
const VALUE: Record<string, number> = {}; ["AIJQY", "BKR", "CGLS", "DMT", "EHNX", "UVW", "OZ", "FP"].forEach((s, i) => { for (const c of s) VALUE[c] = i + 1; });
/** Adds digits until one is left. */
export const digit = (n: number): number => { let v = Math.abs(Math.trunc(n)); while (v > 9) v = String(v).split("").reduce((a, d) => a + Number(d), 0); return v; };
export interface NameNumber { letters: { c: string; v: number }[]; total: number; number: number }
/** A name in Roman letters; marks are dropped, and anything that is not a letter is passed over. Null when there is no letter to count. */
export function nameNumber(name: string): NameNumber | null {
  const letters = [...name.normalize("NFD").toUpperCase()].filter((c) => VALUE[c]).map((c) => ({ c, v: VALUE[c] })), total = letters.reduce((a, l) => a + l.v, 0); return letters.length ? { letters, total, number: digit(total) } : null;
}
export interface Numbers { /** From the day of the month: the root number, mulank. */ birth: number; /** From the whole date: the fate number, bhagyank. */ fate: number; name: NameNumber | null; /** How often each digit 1 to 9 stands in the date, for the three-by-three square. */ square: number[] }
export function numbers(year: number, month: number, day: number, name = ""): Numbers {
  const all = `${day}${month}${year}`, square = Array.from({ length: 9 }, (_, i) => [...all].filter((d) => d === String(i + 1)).length); return { birth: digit(day), fate: digit([...all].reduce((a, d) => a + Number(d), 0)), name: nameNumber(name), square };
}
/** The personal year: the day and month of birth added to the running year, which turns on the birthday. */
export const yearNumber = (month: number, day: number, year: number) => digit(digit(day) + digit(month) + digit(year));
