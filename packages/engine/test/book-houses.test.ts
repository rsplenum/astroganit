/** Brihat Parashara Hora Shastra 12 to 24: what the houses bring, and the lord of each house in each house. Against the library text, 3,000 births, and by hand. */
import { readFileSync } from "node:fs";
import { beforeAll, expect, test } from "vitest";
import { eph } from "./load.ts";
import { jdFromMs } from "../src/time.ts";
import { makeChart, type Chart } from "../src/chart.ts";
import { dignity, GRAHAS, houseFrom, LORDS, type Graha } from "../src/zodiac.ts";
import { Kit, type More } from "../src/books/kit.ts";
import { RULES } from "../src/books/bphs-houses.ts";

const book = JSON.parse(readFileSync(new URL("../../../library/bphs.json", import.meta.url), "utf8")) as { chapters: { n: number; verses: { n: string }[] }[] };
const verses = new Set(book.chapters.flatMap((c) => c.verses.map((v) => `${c.n}.${v.n}`)));
/** A sky made for the purpose: each planet as [sign, degree]; those not given stand in the sign named last. */
function sky(asc: number, put: Partial<Record<Graha, [number, number?]>>, rest = 0, more: More = {}, at = 15, combust: Graha[] = []): Kit {
  const lon = Object.fromEntries(GRAHAS.map((g) => { const [s, d] = put[g] ?? [rest]; return [g, s * 30 + (d ?? 15)]; })) as Record<Graha, number>;
  const signs = Object.fromEntries(GRAHAS.map((g) => [g, Math.floor(lon[g] / 30)])) as Record<Graha, number>;
  const p = Object.fromEntries(GRAHAS.map((g) => [g, { id: g, lon: lon[g], deg: lon[g] % 30, sign: signs[g], house: houseFrom(signs[g], asc), retro: false, combust: combust.includes(g), dignity: dignity(g, signs[g], lon[g] % 30, signs) }]));
  return new Kit({ asc: asc * 30 + at, ascSign: asc, p, signs } as unknown as Chart, more);
}
/** Rules of a verse that hold, by what they say. */
const said = (k: Kit, at: string) => RULES.filter((r) => r.at === at && r.when(k)).map((r) => r.says);
const why = (k: Kit, at: string) => RULES.find((r) => r.at === at && r.when(k))?.when(k)?.because;

/** Too rare for 3,000 births; each was met among 300,000 made-up skies, but for 16.11, which has its own case below. */
const RARE = "12.9 13.8 13.9 15.8 16.5 16.6 16.7 16.11 16.12 16.25 16.26 16.32a 16.32b 17.7 18.20 20.5 20.8 20.14 20.26 20.29 20.31 21.11 21.12 21.13".split(" ").map((x) => "bphs." + x);
const kits: Kit[] = [], BIRTHS = 3000;
beforeAll(async () => {
  const from = Date.UTC(1900, 0, 1), to = Date.UTC(2040, 0, 1);
  await eph.cover(jdFromMs(from) - 3, jdFromMs(to) + 3); await eph.coverSlow();
  let s = 777; const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647);
  for (let i = 0; i < BIRTHS; i++) kits.push(new Kit(makeChart(eph, from + rnd() * (to - from), 8 + rnd() * 27, 69 + rnd() * 27), i % 2 ? { gulika: Math.floor(rnd() * 12) } : {}));
}, 120_000);

test("every rule names a verse of our library, has its own id, and speaks plainly", () => {
  expect(RULES.filter((r) => !verses.has(r.at) || !r.id.startsWith(`bphs.${r.at}`)).map((r) => r.id)).toEqual([]);
  expect(new Set(RULES.map((r) => r.id)).size).toBe(RULES.length);
  expect(RULES.filter((r) => !/^[A-Z][\x20-\x7e]+\.$/.test(r.says) || / {2}|undefined|null/.test(r.says) || r.says.split(/\s+/).length > 32).map((r) => r.id)).toEqual([]);
  expect(RULES.filter((r) => !r.grave && /\b(dea(d|th)|dies?|ill(ness)?|unwell|adopted|thief|theft|short life|lives long|may not live)\b/i.test(r.says) && !/free of|thrown off/.test(r.says)).map((r) => r.id + " " + r.says)).toEqual([]);
});
test("chapter 24 is whole: each of the 144 verses speaks exactly when its lord is in its house", () => {
  const told = new Set(RULES.map((r) => r.at)); for (let v = 1; v <= 144; v++) expect(told.has(`24.${v}`), `24.${v}`).toBe(true);
  for (const k of kits.slice(0, 300)) {
    const heard = new Set(RULES.filter((r) => /^24\.\d+$/.test(r.at) && +r.at.slice(3) <= 144 && r.when(k)).map((r) => +r.at.slice(3)));
    for (let h = 1; h <= 12; h++) { const v = (h - 1) * 12 + houseFrom(k.c.signs[LORDS[(k.c.ascSign + h - 1) % 12]], k.c.ascSign); for (const x of heard) if (Math.floor((x - 1) / 12) === h - 1) expect(x).toBe(v); }
    expect(heard.size).toBeGreaterThanOrEqual(8); // four verses speak only with company: 12, 15, 18 and 94
  }
});
test("over 3,000 births nothing fails, facts are always given, and every rule is met or known to be rare", () => {
  const seen = new Map<string, number>();
  for (const k of kits) for (const r of RULES) { const y = r.when(k); if (y) { if (!y.because.length || !y.by.length || y.because.some((b) => !b || /undefined|NaN|null/.test(b))) throw new Error(`${r.id}: ${y.because}`); seen.set(r.id, (seen.get(r.id) ?? 0) + 1); } }
  expect(RULES.filter((r) => !seen.has(r.id) && !RARE.includes(r.id)).map((r) => r.id)).toEqual([]);
  expect([...seen].filter(([, n]) => n > BIRTHS * 0.72).map(([id, n]) => `${id} ${n}`)).toEqual([]);
}, 60_000);

test("by hand: lords in houses", () => {
  // Aries rising, Mars in Capricorn: the 1st lord in the 10th. The same sky from Taurus puts Venus, its lord, elsewhere.
  expect(said(sky(0, { Ma: [9] }, 2), "24.10")).toEqual(["Happy through the father, honoured by those who rule, well known, and rich by own effort."]); expect(why(sky(0, { Ma: [9] }, 2), "24.10")).toEqual(["the first lord, Mars, in Capricorn, house 10"]); expect(said(sky(1, { Ma: [9] }, 2), "24.10")).toEqual([]);
  // The 1st lord in the 7th: Mars is hard and threatens the marriage; Jupiter, for Sagittarius, is gentle and does not.
  expect(said(sky(0, { Ma: [6] }, 2), "24.7")).toEqual(["The husband or wife may not live long."]); expect(said(sky(8, { Ju: [2] }, 4), "24.7")).toEqual(["Becomes a wanderer, or poor, or free of worldly wishes, or else a ruler."]);
  // The 2nd lord in the 6th gives money from rivals with Jupiter, takes it with Saturn, and is silent alone. Aries: Venus in Virgo.
  expect(said(sky(0, { Ve: [5], Ju: [5] }, 2), "24.18")).toEqual(["Money comes from rivals."]); expect(said(sky(0, { Ve: [5], Sa: [5] }, 2), "24.18").length).toBe(2); expect(said(sky(0, { Ve: [5] }, 2), "24.18")).toEqual([]);
  // The 1st lord in the 12th hurts only when no gentle planet joins or looks. Aries: Mars in Pisces, Jupiter facing from Virgo or not.
  expect(said(sky(0, { Ma: [11], Ju: [0], Ve: [0], Mo: [0] }, 0), "24.12").length).toBe(1); expect(said(sky(0, { Ma: [11], Ju: [5] }, 0), "24.12")).toEqual([]);
  // One planet, two houses. Aries: Mercury in the 6th is at home as 6th lord and hinders as 3rd lord, and both speak.
  expect([said(sky(0, { Me: [5] }, 2), "24.30").length, said(sky(0, { Me: [5] }, 2), "24.66").length]).toEqual([2, 1]);
});
test("by hand: the houses", () => {
  // 13.3: Scorpio rising, Jupiter rules the 2nd and stands in it. For Sagittarius, Saturn rules the 2nd and the verse is silent.
  expect(said(sky(7, { Ju: [8] }, 2), "13.3")).toEqual(["Wealthy."]); expect(said(sky(8, { Ju: [9] }, 2), "13.3")).toEqual([]);
  // 15.14: Aries, 11th lord Saturn in the 4th and 4th lord the Moon in the 11th.
  expect(said(sky(0, { Sa: [3], Mo: [10] }, 2), "15.14").length).toBe(1); expect(said(sky(0, { Sa: [3], Mo: [9] }, 2), "15.14")).toEqual([]);
  // 16.11: Cancer rising, six planets in Scorpio, its lord Mars in Gemini, the Moon (1st lord) exalted in Taurus. With Saturn elsewhere only five are left.
  const six = { Su: [7], Me: [7], Ju: [7], Ve: [7], Sa: [7], Ra: [1], Ke: [7], Ma: [2], Mo: [1, 2] } as Partial<Record<Graha, [number, number?]>>;
  expect(said(sky(3, six), "16.11").length).toBe(1); expect(said(sky(3, { ...six, Sa: [8] }), "16.11")).toEqual([]);
  // 18.42: Mars, Rahu and Saturn in the 6th, 7th and 8th.
  expect(said(sky(0, { Ma: [5], Ra: [6], Ke: [0], Sa: [7] }, 2), "18.42").length).toBe(1); expect(said(sky(0, { Ma: [5], Ra: [6], Ke: [0], Sa: [8] }, 2), "18.42")).toEqual([]);
  // 20.29: Leo, the Sun in the 9th and Mars in the 1st, Jupiter in the 7th.
  expect(said(sky(4, { Su: [0], Ma: [4], Ju: [10] }, 2), "20.29").length).toBe(1);
  // 21.13: Aries, 10th lord and 11th lord are both Saturn, which cannot be in two places.
  expect(said(sky(0, { Sa: [10], Ve: [9] }, 2), "21.13")).toEqual([]);
  // 22.9: Aries, Venus in the 11th and Saturn in the 2nd.
  expect(said(sky(0, { Ve: [10], Sa: [1] }, 2), "22.9").length).toBe(1);
  // 23.4 speaks only of the Moon as 12th lord: Leo rising, the Moon at 2 degrees of Aries, in the ninth part of Aries, the 9th.
  expect(said(sky(4, { Mo: [0, 2] }, 2), "23.4").length).toBe(1); expect(said(sky(3, { Mo: [0, 2] }, 2), "23.4")).toEqual([]);
  // 12.15: the first third rises, so house 5 is the right cheek; Saturn scars it and, with Mercury beside it, surely.
  const k = sky(0, { Sa: [4], Me: [4] }, 9, {}, 5); expect(said(k, "12.15")).toContain("A wound or scar on the cheek."); expect(why(k, "12.15")!.join()).toMatch(/first third of Aries/);
  expect(RULES.find((r) => r.says === "A wound or scar on the cheek.")!.when(k)!.because.join()).toMatch(/Saturn in Leo, house 5, the right side with Mercury, which makes it certain/);
  // 24.146: Cancer rising, Jupiter in the 7th. As 6th lord it takes from marriage (verse 67), as 9th lord it gives to it (verse 103).
  expect(why(sky(3, { Ju: [9] }, 2), "24.146")).toEqual(["Jupiter in Capricorn, house 7: as lord of house 6 and of house 9 it speaks both ways of marriage"]); expect(said(sky(3, { Ju: [9], Sa: [8] }, 2), "24.148").length).toBeGreaterThan(0);
});
