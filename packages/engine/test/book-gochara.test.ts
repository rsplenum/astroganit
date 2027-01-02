/** Phaladeepika 26 and the other verses on passing planets: whole tables, random births under random skies, and by hand against the verses. */
import { readFileSync } from "node:fs";
import { beforeAll, expect, test } from "vitest";
import { eph } from "./load.ts";
import { jdFromMs } from "../src/time.ts";
import { makeChart, type Chart } from "../src/chart.ts";
import { placesAt } from "../src/deep/transit.ts";
import { dignity, GRAHAS, houseFrom, type Graha } from "../src/zodiac.ts";
import { Kit } from "../src/books/kit.ts";
import { TOPICS } from "../src/books/rule.ts";
import { BENDS, BY_POINTS, BY_SUM, consultSky, HARD_STARS, LIMBS, PERIOD_TRANSITS, STRUCK_STARS, THREE_BIRTHS, TRANSITS, WORST_HOUSES, type Sky } from "../src/books/gochara.ts";

const SIGN = ["Ar", "Ta", "Ge", "Cn", "Le", "Vi", "Li", "Sc", "Sg", "Cp", "Aq", "Pi"];
/** "Su Le 5, Mo Cn; Pi": the Sun at 5 Leo, the Moon at 15 Cancer, all others at 15 of the last sign. */
function places(text: string): Record<Graha, number> {
  const [put, rest] = text.split(";").map((x) => x.trim()), lon = Object.fromEntries(GRAHAS.map((g) => [g, SIGN.indexOf(rest) * 30 + 15])) as Record<Graha, number>;
  for (const x of put.split(",")) { const w = x.trim().split(" "), deg = /^\d/.test(w[w.length - 1]) ? +w.pop()! : 15, s = SIGN.indexOf(w.pop()!); for (const g of w) lon[g as Graha] = s * 30 + deg; }
  return lon;
}
function birth(asc: string, text: string): Kit {
  const A = SIGN.indexOf(asc), lon = places(text), signs = Object.fromEntries(GRAHAS.map((g) => [g, Math.floor(lon[g] / 30)])) as Record<Graha, number>;
  const p = Object.fromEntries(GRAHAS.map((g) => [g, { id: g, lon: lon[g], deg: lon[g] % 30, sign: signs[g], house: houseFrom(signs[g], A), retro: false, combust: false, dignity: dignity(g, signs[g], lon[g] % 30, signs) }]));
  return new Kit({ asc: A * 30 + 15, ascSign: A, p, signs, mc: lon.Su, ayan: 24, settings: { lagna: "ascendant" } } as unknown as Chart);
}
const at = (planet: Graha, house: number) => TRANSITS.filter((t) => t.planet === planet && t.house === house).map((t) => t.says).join(" ");
const limb = (planet: Graha, n: number) => LIMBS.filter((t) => t.planet === planet && n >= t.from && n <= t.to).map((t) => `${t.limb}: ${t.says}`).join(" ");
const all = [...TRANSITS, ...WORST_HOUSES, ...LIMBS, ...STRUCK_STARS, HARD_STARS.hard, HARD_STARS.gentle, THREE_BIRTHS.told, ...BENDS, ...BY_POINTS, BY_SUM.over, BY_SUM.under, BY_SUM.works, ...PERIOD_TRANSITS];
const pairs: [Kit, Sky][] = [];
beforeAll(async () => {
  const from = Date.UTC(1900, 0, 1), to = Date.UTC(2040, 0, 1);
  await eph.cover(jdFromMs(from) - 3, jdFromMs(to) + 3); await eph.coverSlow();
  let s = 90210; const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647);
  for (let i = 0; i < 300; i++) { const c = makeChart(eph, from + rnd() * (to - from), 8 + rnd() * 27, 69 + rnd() * 27), ms = from + rnd() * (to - from); pairs.push([new Kit(c), { lon: placesAt(eph, ms, c.settings), retro: (["Ma", "Me", "Ju", "Ve", "Sa"] as Graha[]).filter(() => rnd() < 0.2).concat("Ra", "Ke") }]); }
}, 120_000);

test("every planet has every house, the limbs hold all 27 stars, and every line names a verse of the library and speaks plainly", () => {
  for (const g of GRAHAS) { for (let h = 1; h <= 12; h++) expect(at(g, h), `${g} ${h}`).not.toBe(""); const runs = [...new Map(LIMBS.filter((t) => t.planet === g).map((t) => [t.from, t.to]))]; expect(runs[0][0]).toBe(1); expect(runs.at(-1)![1]).toBe(27); runs.forEach(([a], i) => i && expect(a).toBe(runs[i - 1][1] + 1)); }
  const book = JSON.parse(readFileSync(new URL("../../../library/phala.json", import.meta.url), "utf8")) as { chapters: { n: number; verses: { n: string }[] }[] }, have = new Set(book.chapters.flatMap((c) => c.verses.map((v) => `${c.n}.${v.n}`)));
  expect(all.filter((t) => !have.has(t.at)).map((t) => t.at)).toEqual([]);
  expect(all.filter((t) => !/^[A-Z][\x20-\x7e]+\.$/.test(t.says) || / {2}|undefined|\bnative\b/.test(t.says) || t.says.split(/\s+/).length > 30 || !t.topics.length || t.topics.some((x) => !(TOPICS as readonly string[]).includes(x))).map((t) => `${t.at} ${t.says}`)).toEqual([]);
  expect(all.filter((t) => !t.grave && /\b(death|illness|fever|funeral|ruined?)\b/i.test(t.says.replace(/illness (ends|is calmed)|freedom from illness/gi, ""))).map((t) => `${t.at} ${t.says}`)).toEqual([]);
  const key = (t: { at: string; planet?: Graha; house?: number; from?: number; says: string }) => [t.at, t.planet, t.house, t.from, t.says].join("|"); for (const list of [TRANSITS, WORST_HOUSES, LIMBS]) expect(new Set(list.map(key)).size).toBe(list.length);
});
test("under 300 random skies nothing fails, and every line is met", () => {
  const seen = new Set<string>(); let told = 0;
  for (const [k, s] of pairs) for (const x of consultSky(k, s, GRAHAS)) { if (!x.because || /undefined|NaN|null/.test(x.because)) throw new Error(`${x.at}: ${x.because}`); seen.add(`${x.at} ${x.says}`); told++; }
  for (const [k, s] of pairs.slice(0, 100)) expect(consultSky(new Kit(makeChart(eph, k.c.ms, k.c.lat, k.c.lon, { lagna: "moon" })), s, ["Ve", "Ra"]).length).toBeGreaterThan(20);
  // Left to the caller: events in the sky, and the time for good works.
  const never = [...new Set(all.map((t) => `${t.at} ${t.says}`))].filter((x) => !seen.has(x)); expect(never.map((x) => x.split(" ")[0]).sort()).toEqual(["24.40", "26.29"]); expect(told).toBeGreaterThan(15_000);
}, 60_000);
test("the houses, by hand against the verses", () => {
  const HAND: [Graha, number, RegExp][] = [
    ["Su", 3, /post is gained.*foes are beaten/], ["Su", 10, /carried through/], ["Su", 12, /Fever/], ["Mo", 6, /Freedom from illness/], ["Mo", 12, /Spending/], ["Ma", 4, /fall from one's place.*belly/], ["Ma", 11, /fields increase/], ["Me", 5, /Quarrels with partner and children/], ["Me", 8, /Children and money/],
    ["Ju", 2, /word bears fruit/], ["Ju", 3, /Loss of position/], ["Ju", 4, /cattle/], ["Ju", 7, /glad purpose/], ["Ve", 6, /Mishap/], ["Ve", 12, /Money is gained/], ["Sa", 3, /servants and money/], ["Sa", 6, /Every comfort/], ["Sa", 9, /like a father/], ["Sa", 12, /useless work/], ["Ra", 8, /Danger to life/], ["Ke", 10, /Gain/],
  ];
  for (const [g, h, re] of HAND) expect(at(g, h), `${g} ${h}`).toMatch(re);
  expect(TRANSITS.find((t) => t.planet === "Sa" && t.house === 9 && t.grave)!.grave).toBe("death"); expect(TRANSITS.filter((t) => t.planet === "Ju" && t.house === 9).map((t) => t.tone)).toEqual(["good"]);
});
test("the limbs, by hand", () => {
  // 26.35: the Sun in the 6th to 9th star is on the chest; 26.38: Jupiter in the 13th to 17th on the belly; 26.40: nine stars for face, hand and feet, then the left hand.
  expect(limb("Su", 6)).toBe("chest: Victory."); expect(limb("Su", 27)).toMatch(/private parts: Danger of death/); expect(limb("Mo", 24)).toMatch(/feet: Living in another country/); expect(limb("Ma", 15)).toMatch(/left hand: Want/); expect(limb("Ju", 13)).toMatch(/belly/); expect(limb("Me", 20)).toMatch(/feet/); expect(limb("Sa", 12)).toBe("left hand: Gain."); expect(limb("Sa", 27)).toMatch(/back/);
});
test("one whole sky, worked by hand", () => {
  // Born with the Moon at 5 Aries (Ashwini), Cancer rising, all else in Leo. Now Saturn stands at 15 Pisces (Uttara Bhadrapada), the Sun at 5 Leo (Magha), the rest at 15 Gemini (Ardra).
  const k = birth("Cn", "Mo Ar 5; Le"), s: Sky = { lon: places("Sa Pi, Su Le 5; Ge") }, out = consultSky(k, s, ["Sa"]), of = (v: string, g: Graha) => out.filter((x) => x.at === v && x.planet === g).map((x) => `${x.says} ${x.because}`).join(" ");
  expect(of("26.23", "Sa")).toMatch(/useless work.*12th from the birth Moon/); expect(of("26.33", "Sa")).toMatch(/Life itself/); expect(of("26.34", "Su")).toMatch(/Here above all/); expect(of("26.33", "Su")).toBe("");
  // The Sun is in the 10th star from the birth star: the right hand, and the star of work. From Saturn's star Ashwini is the 3rd: the right hand.
  expect(of("26.35", "Su")).toMatch(/Money.*10th star.*right hand/); expect(of("26.28", "Su")).toMatch(/star of work/); expect(of("26.40", "Sa")).toMatch(/Comfort.*3rd from Saturn.*right hand/);
  // Across the wheel from Ashwini is Purva Phalguni; nobody is there, and nothing strikes the birth star. With Mars there it is struck.
  expect(out.some((x) => x.at === "26.26" && /birth star across/.test(x.because))).toBe(false); expect(consultSky(k, { lon: places("Ma Le; Ge") }).some((x) => x.at === "26.27" && x.planet === "Ma" && /strikes the birth star/.test(x.because))).toBe(true);
  // Saturn at birth in Leo, a foe's sign, passes the 9th house from Cancer. The Moon now in Gemini is 11th from Leo: good days, in the 12th house of the birth chart.
  expect(of("20.36", "Sa")).toMatch(/These days are good/); expect(of("20.62", "Sa")).toMatch(/helps the house.*house 12/); expect(of("20.59", "Sa")).toBe(""); expect(consultSky(k, { lon: places("Ma Ar; Cp") }, ["Ma"]).filter((x) => x.at === "20.37").map((x) => x.tone)).toEqual(["good"]);
});
