import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { eph } from "./load.ts";
import { makeChart } from "../src/index.ts";
import { dayFacts } from "../src/depth.ts";
import { modality, natural, SEVEN, type Graha } from "../src/zodiac.ts";
import { arudhaLon, ashtamangala, ask, chatra, EIGHT, heap, MATTERS, navamsaNumberLon, navamsaNumberOf, risingFrom, shatpanchashika, sixSigns, strongestOf, sutras, tajikaAnswer, threadOf, veethi } from "../src/deep/prashna.ts";
import { KP_QUESTIONS } from "../src/deep/kp-deep.ts";
import { chartFromPlaces } from "../src/deep/strength.ts";

await eph.cover(2458484.5 - 5, 2459300.5);
const START = Date.UTC(2019, 0, 1), now = (i: number) => makeChart(eph, START + i * 37_777_000 * 3, 21 + (i % 11), 77 + (i % 7)), many = Array.from({ length: 600 }, (_, i) => now(i));
const shat = JSON.parse(readFileSync(new URL("../../../library/shat.json", import.meta.url), "utf8")) as { chapters: { n: number; verses: { n: string }[] }[] };

describe("the chart of a question", () => {
  test("1 to 108 names each navamsha once, and its middle rises", () => {
    for (let n = 1; n <= 108; n++) { const lon = navamsaNumberLon(n), c = risingFrom(many[0], lon); expect(navamsaNumberOf(lon)).toBe(n); expect(c.ascSign).toBe(Math.floor((n - 1) / 9)); expect(c.p.Su.house).toBe(((c.signs.Su - c.ascSign + 12) % 12) + 1); expect(c.p.Su.lon).toBe(many[0].p.Su.lon); }
    for (const n of [0, 109, 1.5]) expect(() => navamsaNumberLon(n)).toThrow();
  });
  test("every matter has a house, and the ones with a KP question point to one that exists", () => {
    expect(MATTERS.filter((m) => m.house < 1 || m.house > 12 || (m.kp && !KP_QUESTIONS.some((q) => q.id === m.kp))).map((m) => m.id)).toEqual([]);
  });
});

describe("Prasna Marga", () => {
  test("the umbrella: Raman's example, Arudha Taurus, Leo rising, the Sun in Aries, gives Leo", () => { expect(veethi(0)).toBe(1); expect(chatra(1, 4, 0)).toBe(4); });
  test("the lane of the Sun by the verse", () => { expect([...Array(12).keys()].map(veethi)).toEqual([1, 0, 0, 0, 0, 1, 1, 2, 2, 2, 2, 1]); });
  test("the three threads over all pairs of signs, as the notes to 6.5-8 list them", () => {
    const want: Record<string, string> = { "0,0": "jiva", "1,1": "mrityu", "2,2": "roga", "1,2": "jiva", "0,2": "mrityu", "0,1": "roga" };
    for (let a = 0; a < 12; a++) for (let z = 0; z < 12; z++) expect(threadOf(a, z)).toBe(want[[modality(a), modality(z)].sort().join()]);
  });
  test("the thread of the lords follows the nine lines of the notes to 6.10", () => {
    const line: Record<string, string> = { "1,1": "jiva", "0,1": "jiva", "-1,1": "roga", "0,0": "roga", "-1,0": "mrityu", "-1,-1": "mrityu" }, lords: Graha[] = ["Ma", "Ve", "Me", "Mo", "Su", "Me", "Ve", "Ma", "Ju", "Sa", "Sa", "Ju"], met = new Set<string>();
    for (let a = 0; a < 12; a++) for (let r = 0; r < 12; r++) {
      const s = sutras(risingFrom(many[3], r * 30 + 4), a), x = lords[a], y = lords[r], k = [natural(x, y), natural(y, x)].sort((p, q) => p - q).join(); met.add(k);
      expect(s.find((q) => q.id === "adhipati")!.state, `${x} ${y}`).toBe(x === y ? "jiva" : line[k]);
    }
    expect(met.size).toBeGreaterThan(4);
  });
  test("the star thread: first, second and third from the star rising", () => {
    const c = risingFrom(many[5], 1); // Ashvini rises
    expect([0, 1, 2, 3, 26].map((star) => sutras(c, 0, star).find((s) => s.id === "nakshatra")!.state)).toEqual(["jiva", "roga", "mrityu", "jiva", "mrityu"]); expect(sutras(c, 0).find((s) => s.id === "nakshatra")!.state).toBeNull();
  });
  test("the great thread: a sign and the tenth from it by night and day", () => {
    const c = many[7], m = (a: number) => sutras(c, a).find((s) => s.id === "maha")!.state; // Gemini with Pisces: one each. Taurus with Aquarius: one each. Aries with Capricorn: both the Moon's. Scorpio with Leo: both the Sun's.
    expect([2, 1, 0, 7].map(m)).toEqual(["roga", "roga", "jiva", "mrityu"]);
  });
  test("247, the number in the notes: dog in the middle, elephant last, and the six remainders", () => {
    const x = ashtamangala(2, 4, 7); expect(x.number).toBe(247); expect(x.digits.map((d) => [d.planet, d.creature, d.good])).toEqual([["Ma", "cat", false], ["Me", "dog", false], ["Mo", "elephant", true]]);
    expect([x.tithi, x.star, x.weekday, x.sign, x.planet, x.element]).toEqual([7, 3, 1, 6, "Me", "water"]); // 7th day, Rohini, Monday, Libra, the fourth planet, the second element
  });
  test("heaps lose their eights, and an even heap of eights is eight", () => { expect([1, 8, 9, 16, 23].map(heap)).toEqual([1, 8, 1, 8, 7]); expect(ashtamangala(20, 30, 58).number).toBe(462); });
  test("the prey before its hunter is marked, in the four pairs of the verse and no other", () => {
    const hit: string[] = []; for (let p = 1; p <= 8; p++) for (let q = 1; q <= 8; q++) if (ashtamangala(1, p, q).grave) hit.push(`${EIGHT[p - 1].creature}>${EIGHT[q - 1].creature}`);
    expect(hit).toEqual(["serpent>Garuda", "mouse>cat", "elephant>lion", "hare>dog"]);
  });
  test("the sign touched takes the degrees of the ascendant", () => { expect(arudhaLon(3, 127.25)).toBeCloseTo(97.25, 9); });
  test("six signs, and only those that are known", () => { const c = many[11]; expect(sixSigns(c, 2).map((x) => x.id)).toEqual(["arudha", "udaya", "navamsha", "chatra"]); expect(sixSigns(c, 2, { touched: 4, birth: 0 })).toHaveLength(6); });
});

describe("Shatpanchashika", () => {
  const all = many.map((c) => ({ c, s: strongestOf(c, dayFacts(eph, c, 19800)) })), notes = all.map(({ c, s }) => shatpanchashika(c, s)), verses = new Set(shat.chapters.flatMap((c) => c.verses.map((v) => `${c.n}.${v.n}`)));
  test("the book is whole: 56 verses in 7 chapters", () => { expect(shat.chapters.map((c) => c.verses.length)).toEqual([7, 17, 5, 5, 5, 5, 12]); });
  test("every rule names a verse that is in the library, and most of its rules are met within 600 questions", () => {
    expect([...new Set(notes.flat().map((n) => n.at))].filter((v) => !verses.has(v))).toEqual([]); expect(new Set(notes.flat().map((n) => n.at)).size).toBeGreaterThanOrEqual(27);
  });
  test("Iyer's example: Virgo rises and the first planet met is in Sagittarius, so 48 days; 4 if it is retrograde", () => {
    const lon = { Su: 250, Mo: 310, Ma: 280, Me: 262, Ju: 300, Ve: 285, Sa: 100, Ra: 20, Ke: 200 }, put = (retro: Graha[]) => { const c = chartFromPlaces(many[0], { asc: 160, lon: { ...lon, Ju: 245, Su: 275 , Me: 276, Sa: 320 }, retro }); return shatpanchashika(c, "Ju").find((n) => n.at === "5.5")!; };
    expect(put([]).says).toContain("48 days"); expect(put(["Ju"]).says).toContain("4 days");
  });
  test("the time of 2.14-15: house of the strongest, once, twice or thrice by its navamsha", () => {
    for (const [i, { c, s }] of all.entries()) { const n = notes[i].find((x) => x.at === "2.14")!, d = Number(/(\d+) month/.exec(n.says)![1]), m = Math.floor(c.p[s].lon / (10 / 3)) % 3; expect(d).toBe(c.p[s].house * (m + 1)); }
  });
  test("exactly one answer on where in the house, which way, and whose hand", () => { for (const n of notes) for (const v of ["6.1", "6.2", "6.4", "1.7"]) expect(n.filter((x) => x.at === v)).toHaveLength(1); });
  test("no house holds a benefic and is called empty: 4.1 is checked against the sky", () => {
    for (const [i, { c }] of all.entries()) { const g = notes[i].find((x) => x.at === "4.1"); if (g?.tone === "good") for (const p of ["Su", "Ma", "Sa"] as Graha[]) expect([1, 4, 7, 10, 8]).not.toContain(c.p[p].house); }
  });
  test("what we do not answer is not answered: the sex of a child, caste, and death", () => {
    const said = notes.flat().map((n) => n.says).join(" "); expect(said).not.toMatch(/\b(boy|girl|male|female|son|daughter|caste|chandala|prostitute|dies|dead)\b/i); expect(notes.flat().filter((n) => /death/.test(n.says) && !n.grave)).toEqual([]);
  });
});

describe("the Tajika way", () => {
  test("the lords are the lords, and one planet over both is said so", () => {
    for (const c of many.slice(0, 120)) for (let h = 1; h <= 12; h++) { const t = tajikaAnswer(c, h); expect(SEVEN).toContain(t.matter); expect(t.pair === null).toBe(t.same || h === 1); if (t.when) expect(t.verdict).not.toBe("no"); }
  });
  test("two lords closing by a trine is a yes; the same pair parting is not", () => {
    const at = (Ma: number, Ju: number) => chartFromPlaces(many[0], { asc: 10, lon: { Su: 200, Mo: 75, Ma, Me: 210, Ju, Ve: 225, Sa: 195, Ra: 40, Ke: 220 }, retro: [] }); // Aries rises: Mars for the asker, Jupiter for the 9th
    expect(tajikaAnswer(at(3, 124), 9).verdict).toBe("yes"); expect(tajikaAnswer(at(6, 124), 9).pair!.verdict).toBe("past");
  });
  test("verdicts spread: no answer is given to nearly everyone", () => {
    const n: Record<string, number> = {}; for (const c of many) for (const m of MATTERS) { const v = tajikaAnswer(c, m.house).verdict; n[v] = (n[v] ?? 0) + 1; }
    const total = many.length * MATTERS.length; expect(Object.keys(n).sort()).toEqual(["no", "spoiled", "through another", "with effort", "yes"]); for (const k of Object.keys(n)) expect(n[k] / total, `${k} ${JSON.stringify(n)}`).toBeLessThan(0.6);
  });
});

test("the schools side by side: no verdict on health, and Prasna Marga only when a sign is touched", () => {
  const c = many[40], m = (id: string) => MATTERS.find((x) => x.id === id)!; expect(ask(c, m("health")).schools).toEqual([]); expect(ask(c, m("marriage")).schools.map((s) => s.school)).toEqual(["Shatpanchashika", "Tajika"]); expect(ask(c, m("marriage"), { arudha: 4, star: 3, number: 57 }).schools).toHaveLength(3);
  const t: Record<string, number> = {}; for (const x of many) for (const s of ask(x, m("work"), { arudha: (x.ms / 777) % 12 | 0, star: 5 }).schools) t[`${s.school} ${s.answer}`] = (t[`${s.school} ${s.answer}`] ?? 0) + 1;
  console.log(JSON.stringify(t)); for (const k of Object.keys(t)) expect(t[k] / many.length, k).toBeLessThan(0.75);
});
