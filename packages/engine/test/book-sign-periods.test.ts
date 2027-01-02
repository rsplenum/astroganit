/** Brihat Parashara Hora 50: how a sign's period is read, by hand and over random births. */
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { eph } from "./load.ts";
import { jdFromMs } from "../src/time.ts";
import { makeChart, type Chart } from "../src/chart.ts";
import { dignity, GRAHAS, houseFrom, type Graha } from "../src/zodiac.ts";
import { Kit } from "../src/books/kit.ts";
import { SIGN_RULES, signPeriod } from "../src/books/sign-periods.ts";

const SIGN = ["Ar", "Ta", "Ge", "Cn", "Le", "Vi", "Li", "Sc", "Sg", "Cp", "Aq", "Pi"];
/** "Su Le, Mo Ve Cn; Pi": the named planets in the middle of their signs, all others in the last. */
function birth(text: string): Kit {
  const [put, rest] = text.split(";").map((x) => x.trim()), lon = Object.fromEntries(GRAHAS.map((g) => [g, SIGN.indexOf(rest) * 30 + 15])) as Record<Graha, number>;
  for (const x of put.split(",")) { const w = x.trim().split(" "), s = SIGN.indexOf(w.pop()!); for (const g of w) lon[g as Graha] = s * 30 + 15; }
  const signs = Object.fromEntries(GRAHAS.map((g) => [g, Math.floor(lon[g] / 30)])) as Record<Graha, number>;
  const p = Object.fromEntries(GRAHAS.map((g) => [g, { id: g, lon: lon[g], deg: 15, sign: signs[g], house: houseFrom(signs[g], 0), retro: false, combust: false, dignity: dignity(g, signs[g], 15, signs) }]));
  return new Kit({ asc: 15, ascSign: 0, p, signs, mc: 0, ayan: 24, settings: { lagna: "ascendant" } } as unknown as Chart);
}
const at = (k: Kit, s: string, sub = false) => signPeriod(k, SIGN.indexOf(s), sub).map((x) => x.at.slice(3) + x.tone[0]);
test("every rule names a verse of the library and speaks plainly", () => {
  const book = JSON.parse(readFileSync(new URL("../../../library/bphs.json", import.meta.url), "utf8")) as { chapters: { n: number | string; verses: { n: string }[] }[] }, have = new Set(book.chapters.flatMap((c) => c.verses.map((v) => `${c.n}.${v.n}`))), all = SIGN_RULES.flatMap((r) => r.told);
  expect(all.filter((t) => !have.has(t.at)).map((t) => t.at)).toEqual([]); expect(all.filter((t) => !/^[A-Z][\x20-\x7e]+\.$/.test(t.says)).map((t) => t.says)).toEqual([]);
  expect(all.filter((t) => !t.grave && /\b(death|illness|fire|poison|pain)\b/i.test(t.says)).map((t) => t.says)).toEqual([]);
});
test("by hand: what stands in and around the sign", () => {
  // Jupiter alone in Taurus: a gentle sign with a gentle planet is good, and Jupiter in the sign brings well-being.
  const a = birth("Ju Ta, Su Ma Sa Ra Ke Aq; Cn"); expect(at(a, "Ta")).toEqual(expect.arrayContaining(["7g", "18g", "68g"])); expect(at(a, "Ta")).not.toContain("7m");
  // From Libra, the hard planets in Aquarius are in the fifth: sorrow (50.4); from Virgo, in the sixth: victory (50.5).
  expect(at(a, "Li")).toEqual(expect.arrayContaining(["4h", "11h", "60h"])); expect(at(a, "Vi")).toContain("5g"); expect(at(a, "Vi")).not.toContain("4h");
  // Aries is hindered by Aquarius (50.20), where the hard planets stand.
  expect(at(a, "Ar")).toEqual(expect.arrayContaining(["21h", "23h", "6g"])); expect(at(a, "Ge")).not.toContain("21h");
  // The Moon with Venus: twelfth from Leo, second from Gemini.
  const b = birth("Mo Ve Cn, Ma Ke Le; Aq"); expect(at(b, "Le")).toContain("51h"); expect(at(b, "Ge")).toContain("52g"); expect(signPeriod(b, 5).find((x) => x.at === "50.51")!.says).toBe("Harm by fire, and great pain.");
  // Mars fallen in Cancer: the sub-period of Pisces, whose fifth it is, is feared; the great period of Pisces does not speak of it that way.
  const c = birth("Ma Cn; Vi"); expect(at(c, "Pi", true)).toContain("25h"); expect(at(c, "Pi")).not.toContain("25h"); expect(at(c, "Pi")).toContain("41h");
});
test("every rule is met in some birth, no sign of any birth is silent, and every reason is whole", async () => {
  const from = Date.UTC(1940, 0, 1), to = Date.UTC(2030, 0, 1); await eph.cover(jdFromMs(from) - 3, jdFromMs(to) + 3); await eph.coverSlow();
  let s = 4711; const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647), seen = new Set<string>(), quiet: string[] = [];
  for (let i = 0; i < 400; i++) { const k = new Kit(makeChart(eph, from + rnd() * (to - from), 8 + rnd() * 27, 69 + rnd() * 27)); for (let q = 0; q < 12; q++) { const all = signPeriod(k, q, true); if (!all.length) quiet.push(`${i}.${q}`); for (const x of all) { seen.add(`${x.at} ${x.says}`); if (!x.because || /undefined|null|\byes\b/.test(x.because)) throw new Error(`${x.at}: ${x.because}`); } } }
  expect(quiet).toEqual([]); expect(SIGN_RULES.flatMap((r) => r.told).map((t) => `${t.at} ${t.says}`).filter((x) => !seen.has(x))).toEqual([]);
}, 60_000);
