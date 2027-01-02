/** Brihat Parashara Hora 49, 64 and 65: whole tables, set against the wheel the engine itself turns. */
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { eph } from "./load.ts";
import { makeChart } from "../src/chart.ts";
import { jdFromMs } from "../src/time.ts";
import { kalachakraTable, planetSystem, subSpans } from "../src/deep/periods.ts";
import { KALA_LORDS, KALA_PERIODS, KALA_SUBS, kalaPeriod, kalaSub } from "../src/books/kalachakra.ts";
import { LORDS } from "../src/books/kit.ts";

const all = [...KALA_PERIODS.flat(2), ...Object.values(KALA_LORDS).flat(), ...KALA_SUBS.flatMap((x) => Object.values(x).flat())];
test("twelve parts of nine signs, every sub-period's planet a lord of its part, every line on a verse of the library", () => {
  expect(KALA_PERIODS.map((x) => x.length)).toEqual(Array(12).fill(9));
  for (const p of kalachakraTable()) expect([p.amsha, Object.keys(KALA_SUBS[p.amsha]).sort()]).toEqual([p.amsha, [...new Set(p.signs.map((s) => LORDS[s]))].sort()]);
  const book = JSON.parse(readFileSync(new URL("../../../library/bphs.json", import.meta.url), "utf8")) as { chapters: { n: number | string; verses: { n: string }[] }[] }, have = new Set(book.chapters.flatMap((c) => c.verses.map((v) => `${c.n}.${v.n}`)));
  expect(all.filter((t) => !have.has(t.at)).map((t) => t.at)).toEqual([]);
  expect(all.filter((t) => !/^[A-Z][\x20-\x7e]+\.$/.test(t.says) || !t.topics.length).map((t) => t.says)).toEqual([]);
  expect(all.filter((t) => !t.grave && /\b(death|illness|fever|wound|poison|weapon|fire|thie|snake)/i.test(t.says) && !/illness ends|Weapons are gathered/.test(t.says)).map((t) => `${t.at} ${t.says}`)).toEqual([]);
});
test("the sign named in the verse is the sign that runs: 49 by its own words", () => {
  // The names of the signs as 49.6-35 writes them, in order; the wheel must give the same.
  const NAMES: [RegExp, number][] = [[/^(मेष)/, 0], [/^(वृष|वृषे)/, 1], [/^(मिथुन|युग्म)/, 2], [/^(चान्द्र|शशि|शशांक|कर्क)/, 3], [/^(सूर्यक्ष|सिंह)/, 4], [/^(कन्या)/, 5], [/^(तालिक|तौलिक|तुल)/, 6], [/^(वृश्चिक|अलौ)/, 7], [/^(चाप|धनु)/, 8], [/^(मकर|मृग)/, 9], [/^(कुम्भ)/, 10], [/^(मीन)/, 11]];
  const book = JSON.parse(readFileSync(new URL("../../../library/bphs.json", import.meta.url), "utf8")) as { chapters: { n: number | string; verses: { n: string; sa: string }[] }[] };
  const words = book.chapters.find((c) => String(c.n) === "49")!.verses.slice(5, 35).flatMap((v) => v.sa.replace(/[।॥]/g, " ").split(/\s+/)), parts = words.join(" ").split(/नव(?:भाग|मांश|ांश)\S*/).slice(0, 12), SIGNS = kalachakraTable().filter((p) => p.savya);
  // The closing word of each part names the part itself, just before "ninth"; drop it.
  const read = parts.map((x) => x.trim().split(" ").flatMap((w) => { const hit = NAMES.find(([r]) => r.test(w)); return hit && !/मृगबाध/.test(w) ? [hit[1]] : []; }));
// Words run together hide a name here and there, so what is read must stand in the wheel's order, with seven of the nine or more found.
  const off = read.map((r, i) => { const wheel = [...SIGNS.find((p) => p.amsha === i)!.signs, i]; let at = 0; for (const x of r) { while (at < wheel.length && wheel[at] !== x) at++; at++; } return at <= wheel.length && r.length >= 7 ? "" : `${i}: ${r}`; }).filter(Boolean); expect(read.length).toBe(12); expect(off).toEqual([]);
});
test("for real births every period and sub-period is told, a left-hand star's in the other order", async () => {
  const sys = planetSystem("kalachakra"); let left = 0;
  for (const [y, m] of [[1950, 2], [1976, 8], [1990, 1], [2001, 5], [2012, 11]] as const) for (let d = 1; d < 28; d += 2) {
    const ms = Date.UTC(y, m, d, 7); await eph.cover(jdFromMs(ms) - 2, jdFromMs(ms) + 2); const c = makeChart(eph, ms, 19, 73);
    for (const p of sys.periods(c, { eph }).slice(0, 10)) { const t = kalachakraTable()[Math.floor(p.at / 10)], i = p.at % 10; expect(t.signs[i]).toBe(+p.lord); if (!t.savya) left++; expect(kalaPeriod(p).sign).toBe(KALA_PERIODS[t.amsha][t.savya ? i : 8 - i]); expect(kalaPeriod(p).lord.length).toBeGreaterThan(0); for (const s of subSpans(sys, p, c, { eph })) expect(kalaSub(s).length).toBeGreaterThan(0); }
  }
  expect(left).toBeGreaterThan(50);
  const t = kalachakraTable(), first = t.find((p) => p.savya && p.amsha === 2)!; expect(first.signs.slice(0, 2)).toEqual([1, 0]); expect(KALA_PERIODS[2][1][0].says).toBe("Fever."); expect(KALA_PERIODS[2][6][0].says).toBe("A clash of weapons.");
}, 60_000);
