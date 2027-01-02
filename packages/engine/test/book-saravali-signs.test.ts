/** Saravali, chapters 22 to 29: planets in signs and who looks at them. Checked against the library text, against 3,000 births, and by hand. */
import { readFileSync } from "node:fs";
import { beforeAll, expect, test } from "vitest";
import { eph } from "./load.ts";
import { jdFromMs } from "../src/time.ts";
import { makeChart, type Chart } from "../src/chart.ts";
import { dignity, EXALT, GRAHAS, houseFrom, type Graha } from "../src/zodiac.ts";
import { Kit } from "../src/books/kit.ts";
import { NEVER, RULES } from "../src/books/saravali-signs.ts";

const book = JSON.parse(readFileSync(new URL("../../../library/saravali.json", import.meta.url), "utf8")) as { chapters: { n: number; verses: { n: string; sa: string }[] }[] };
const verses = new Set(book.chapters.flatMap((c) => c.verses.map((v) => `${c.n}.${v.n}`)));

/** A sky made for the purpose: longitudes as [sign, degree]. Planets not given stand where nothing looks at the one in question unless said. */
function sky(asc: number, put: Partial<Record<Graha, [number, number?]>>): Kit {
  const lon = Object.fromEntries(GRAHAS.map((g) => { const [s, d] = put[g] ?? [EXALT[g][0], 5]; return [g, s * 30 + (d ?? 15)]; })) as Record<Graha, number>;
  const signs = Object.fromEntries(GRAHAS.map((g) => [g, Math.floor(lon[g] / 30)])) as Record<Graha, number>;
  const p = Object.fromEntries(GRAHAS.map((g) => [g, { id: g, lon: lon[g], deg: lon[g] % 30, sign: signs[g], house: houseFrom(signs[g], asc), retro: false, combust: false, dignity: dignity(g, signs[g], lon[g] % 30, signs) }]));
  return new Kit({ asc: asc * 30 + 15, ascSign: asc, p, signs } as unknown as Chart);
}
const hits = (k: Kit, at: string) => RULES.filter((r) => r.at === at && r.when(k)).map((r) => r.id);

const kits: Kit[] = [];
beforeAll(async () => {
  const from = Date.UTC(1900, 0, 1), to = Date.UTC(2040, 0, 1);
  await eph.cover(jdFromMs(from) - 3, jdFromMs(to) + 3); await eph.coverSlow();
  let s = 22290; const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647);
  for (let i = 0; i < 3000; i++) kits.push(new Kit(makeChart(eph, from + rnd() * (to - from), 8 + rnd() * 27, 69 + rnd() * 27)));
}, 120_000);

test("every rule names a verse of our library, has its own id, and speaks plainly", () => {
  expect(RULES.filter((r) => !verses.has(r.at)).map((r) => r.id)).toEqual([]);
  expect(new Set(RULES.map((r) => r.id)).size).toBe(RULES.length);
  expect(RULES.filter((r) => !/^[\x20-\x7e]+$/.test(r.says) || r.says.length < 8).map((r) => r.id)).toEqual([]);
  expect(RULES.filter((r) => r.says.split(/\s+/).length > 32).map((r) => `${r.id} ${r.says.split(/\s+/).length}`)).toEqual([]);
});
test("no verse of chapters 22 to 29 is passed over", () => {
  const told = new Set(RULES.map((r) => r.at)), out = ["22.1", "23.86", "24.22", "24.23", "24.24"];
  expect([...verses].filter((v) => { const c = +v.split(".")[0]; return c >= 22 && c <= 29 && !told.has(v) && !out.includes(v); })).toEqual([]);
});
test("over 3,000 births each rule holds somewhere and none holds too often", () => {
  const seen = new Map<string, number>();
  for (const k of kits) for (const r of RULES) { const y = r.when(k); if (y) { expect(y.because.length).toBeGreaterThan(0); expect(y.by.length).toBeGreaterThan(0); seen.set(r.id, (seen.get(r.id) ?? 0) + 1); } }
  // Mercury is never more than one sign from the Sun, so neither can look at the other, even in part.
  expect(NEVER.length).toBeGreaterThanOrEqual(14);
  expect(RULES.filter((r) => !seen.has(r.id)).map((r) => r.id).sort()).toEqual([...NEVER].sort());
  expect([...seen].filter(([, n]) => n > 2100)).toEqual([]);
}, 120_000);

test("by hand", () => {
  // Sun in Aries, Jupiter in Libra facing it: the verses on Aries and on Jupiter's sight, and nothing of Saturn's.
  let k = sky(0, { Su: [0], Ju: [6], Sa: [1], Mo: [2], Ma: [4], Ve: [11], Me: [0] });
  expect(hits(k, "22.2")).toEqual(["saravali.22.2"]); expect(hits(k, "22.3").length).toBe(2); expect(hits(k, "22.7")).toEqual(["saravali.22.7"]); expect(hits(k, "22.9")).toEqual([]);
  expect(RULES.find((r) => r.id === "saravali.22.7")!.when(k)!.because).toEqual(["Sun in Aries, house 1", "seen by Jupiter in Libra, house 7"]);
  // "A house of Mars" is Scorpio as well as Aries: Saturn in Virgo looks at the third from itself.
  k = sky(0, { Su: [7], Sa: [5], Ju: [0], Mo: [8], Ma: [8], Ve: [7], Me: [7] });
  expect(hits(k, "22.9")).toEqual(["saravali.22.9"]); expect(hits(k, "22.46").length).toBe(2); expect(hits(k, "22.2")).toEqual([]);
  // Venus two signs behind the Sun has a quarter sight on it, and the evidence says so; one sign behind it has none.
  k = sky(0, { Su: [4, 1], Ve: [2, 28] }); expect(hits(k, "22.40").length).toBe(2); expect(RULES.find((r) => r.at === "22.40")!.when(k)!.because[1]).toMatch(/a quarter sight/);
  k = sky(0, { Su: [4, 1], Ve: [3, 28] }); expect(hits(k, "22.40")).toEqual([]);
  // The Moon gets full sights only: Venus in the third from it does not count, Venus facing it does.
  k = sky(0, { Mo: [0], Ve: [10] }); expect(hits(k, "23.6")).toEqual([]);
  k = sky(0, { Mo: [0], Ve: [6] }); expect(hits(k, "23.6")).toEqual(["saravali.23.6"]);
  // The halves of Taurus.
  k = sky(0, { Mo: [1, 14.9] }); expect(hits(k, "23.15")).toEqual(["saravali.23.15a"]);
  k = sky(0, { Mo: [1, 15] }); expect(hits(k, "23.15")).toEqual(["saravali.23.15b"]);
  // Moon at 1 degree of Aries has the navamsha of Aries; Mars in Libra faces it. At 4 degrees it has the navamsha of Taurus.
  k = sky(0, { Mo: [0, 1], Ma: [6], Sa: [1] }); expect(hits(k, "24.1")).toEqual(["saravali.24.1a"]); expect(hits(k, "24.5")).toEqual([]);
  k = sky(0, { Mo: [0, 4], Ma: [6] }); expect(hits(k, "24.1")).toEqual([]); expect(hits(k, "24.5").length).toBe(2);
  // Mars exalted, Mercury in Virgo, Jupiter in Cancer seen by Mars from the fourth behind it, Venus in Pisces, Saturn in Libra.
  k = sky(3, { Ma: [0], Me: [5], Ju: [3], Ve: [11], Sa: [6], Su: [5], Mo: [8] });
  expect(hits(k, "25.1")).toEqual(["saravali.25.1"]); expect(hits(k, "26.12")).toEqual(["saravali.26.12"]); expect(hits(k, "27.8")).toEqual(["saravali.27.8"]);
  expect(hits(k, "27.45")).toEqual(["saravali.27.45"]); expect(hits(k, "28.23")).toEqual(["saravali.28.23"]); expect(hits(k, "29.13")).toEqual(["saravali.29.13"]);
  // Jupiter's ninth sight from Cancer falls on Venus in Pisces; Saturn's tenth from Libra on Jupiter in Cancer.
  expect(hits(k, "28.59")).toEqual(["saravali.28.59"]); expect(hits(k, "27.48")).toEqual(["saravali.27.48"]);
});
