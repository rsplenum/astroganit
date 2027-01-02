/**
 * The ayurdaya sums of old books, as arithmetic. Witnesses: Santhanam's worked birth of 21 May 1944 in BPHS 43; Brihat Jataka 7.6 and V. S. Sastri's example;
 * S. Mishra's birth of 25 January 1956 (Jaimini 2.1); Patel and Aiyar's Standard Horoscope, ch. XV; the Sun's example in BPHS 71;
 * and PyJHora 5.0.8.5 run as a black box for the unreduced years and for each reduction on twelve births.
 */
import { beforeAll, describe, expect, test } from "vitest";
import fx from "./fixtures/deep-strength.json" with { type: "json" };
import { eph } from "./load.ts";
import * as E from "../src/index.ts";
import * as B from "../src/deep/bindus.ts";
import * as L from "../src/deep/lifespan.ts";
import { chartFromPlaces, TARAS, type Tara } from "../src/deep/strength.ts";

const rows = fx.rows as any[], dm = (d: number, m = 0, s = 0) => d + m / 60 + s / 3600, near = (a: number, b: number, by: number) => Math.abs(a - b) <= by;
const all: { y: number; r: any; c: E.Chart; day: E.DayFacts }[] = [];
let sky: E.Chart;
beforeAll(async () => {
  for (const r of rows) {
    const [y, m, d, h, mi, lat, lon, tz] = r.birth, ms = Date.UTC(y, m - 1, d, h, mi) - tz * 3600e3, jd = E.jdFromMs(ms);
    await eph.cover(jd - 3, jd + 3);
    const c = E.makeChart(eph, ms, lat, lon, { node: "true", sunrise: "centre" });
    all.push({ y, r, c, day: E.dayFacts(eph, c, tz * 3600)! });
  }
  sky = all[0].c;
});
const off = (ours: Record<string, number>, book: Record<string, number>, by: number) => Object.keys(book).flatMap((k) => (near(ours[k], book[k], by) ? [] : [`${k} ${ours[k].toFixed(4)} ${book[k]}`]));
const of = (s: L.LifeSum, f: (x: L.LifeLine) => number) => Object.fromEntries(TARAS.map((g) => [g, f(s.lines[g])])) as Record<Tara, number>;

test("every object is marked, at every depth, and is plain data", () => {
  const { c, day } = all[3], set = B.binduSet(c), got: Record<string, object> = { sum: L.ayurdayaSum(c, "pinda"), old: L.ayurdayaSum(all[0].c, "amsha", { school: "varahamihira" }), sums: L.ayurdayaSums(c, day), rays: L.rashmyayu(c), bindu: L.binduYears(c, set), pairs: L.threePairs(c, 100), lords: L.spanByLords(c, { Su: 1, Mo: 2, Ma: 3, Me: 4, Ju: 5, Ve: 6, Sa: 7 }), marakas: L.marakas(c) };
  // Tables keyed by planet or method are not things in themselves; whatever they hold is walked all the same.
  const tables = new Set(["lines", "planets", "strength", "counts"]), bare: string[] = []; let seen = 0;
  const walk = (x: unknown, path: string, key: string) => { if (Array.isArray(x)) x.forEach((y, i) => walk(y, `${path}[${i}]`, "")); else if (x && typeof x === "object") { seen++; if (!tables.has(key) && (x as any).grave !== "death") bare.push(path); for (const [k, y] of Object.entries(x)) walk(y, `${path}.${k}`, k); } };
  for (const [k, x] of Object.entries(got)) walk(x, k, "");
  expect(bare).toEqual([]);
  expect(seen).toBeGreaterThan(150);
  expect(JSON.parse(JSON.stringify(got))).toEqual(got);
});

describe("PyJHora, twelve births", () => {
  test("years before any reduction, by three methods", () => {
    const bad = (m: "pinda" | "nisarga" | "amsha", ours: (x: L.LifeLine, lon: number) => number, by: number) => all.flatMap(({ y, r, c }) => { const s = L.ayurdayaSum(c, m); return TARAS.flatMap((g, i) => (near(ours(s.lines[g], r.lon[i + 1]), r.life[m][i], by) ? [] : [`${y} ${g} ${ours(s.lines[g], r.lon[i + 1])} ${r.life[m][i]}`])); });
    expect(bad("pinda", (x) => x.base, 0.003)).toEqual([]);
    expect(bad("nisarga", (x) => x.base, 0.006)).toEqual([]);
    // Amshayu: BPHS 43.18 counts the navamsas passed from Aries, a year for each 3 20', so the circle is taken 108 times and twelves cast out. PyJHora takes the degrees themselves 108 times.
    expect(bad("amsha", (x) => x.base, 0.006).length).toBe(84);
    expect(bad("amsha", (_, lon) => (lon * 108) % 12, 0.02)).toEqual([]);
  });
  // Each test names the births where we part, and why the verse is followed.
  const bad = (k: L.CutKind, t: string, want: (x: { c: E.Chart; y: number }, g: Tara, theirs: number) => number = (_, __, v) => v, o: L.LifeOptions = {}) =>
    all.flatMap(({ y, r, c }) => { const s = L.ayurdayaSum(c, "pinda", o); return TARAS.flatMap((g, i) => { const ours = 1 - (s.lines[g].cuts.find((z) => z.kind === k)?.share ?? 0), v = want({ c, y }, g, r.life[t][i]); return near(ours, v, 0.001) ? [] : [`${y} ${g} ${ours.toFixed(3)} ${v}`]; }); });
  test("lost in the Sun", () => {
    // PyJHora halves a retrograde Jupiter far from the Sun (1990: 173 degrees away), a Mercury at 15 and a Moon at 13.7; the usual orbs are 11, 12 and 12.
    expect(bad("astangata", "astangata").map((x) => x.slice(0, 7))).toEqual(["1990 Me", "1990 Ju", "1985 Ju", "1955 Ju", "2010 Ju", "1948 Mo"]);
  });
  test("enemy's sign", () => {
    // In both of its versions it spares a planet in its sign of debility (the Sun in Libra, Saturn in Aries); the verses do not. One version spares Mars besides the retrograde, where the commentators choose between the two (1990 and 1955 Jupiter, 1948 Saturn are retrograde).
    const names = (t: string, vakra: "mars" | "retrograde") => bad("shatru", t, undefined, { vakra }).map((x) => x.slice(0, 7));
    expect(names("shatru_santhanam", "retrograde")).toEqual(["1972 Su", "1998 Sa", "2010 Su"]);
    expect(names("shatru", "mars")).toEqual(["1990 Ju", "1972 Su", "1998 Sa", "1955 Ju", "2010 Su", "1948 Sa"]);
    expect(all.flatMap(({ y, c }) => TARAS.filter((g) => c.p[g].dignity === "debilitated").map((g) => `${y} ${g}`))).toEqual(expect.arrayContaining(["1972 Su", "1998 Sa", "2010 Su"]));
  });
  test("visible half", () => {
    // PyJHora halves the loss of the harmful planets and lets the helpful lose in full. BJ 7.3 and BPHS 43.10-11 say the opposite, and the chart of BJ 7.6 needs it (Mars in the 11th 15 to 7 1/2, Saturn in the 8th 20 to 16).
    // It also lets every planet of a house lose, where the verses take the strongest alone. Turned that way the two agree but for Mercury, whom it counts harmful by his company four times, and a young Moon, whom it lets off twice.
    const step: Record<number, number> = { 12: 1, 11: 1 / 2, 10: 1 / 3, 9: 1 / 4, 8: 1 / 5, 7: 1 / 6 }, theirs = all.flatMap(({ y, r, c }) => TARAS.flatMap((g, i) => { const v = 1 - (step[c.p[g].house] ?? 0) * (["Su", "Ma", "Sa"].includes(g) ? 0.5 : 1); return near(v, r.life.chakrapata[i], 0.001) ? [] : [`${y} ${g}`]; }));
    expect(theirs).toEqual(["1985 Mo", "1985 Me", "1964 Me", "1955 Mo", "2010 Me", "1948 Me"]);
    const ours = all.flatMap(({ y, c }) => { const s = L.ayurdayaSum(c, "pinda"); return [7, 8, 9, 10, 11, 12].flatMap((h) => { const here = TARAS.filter((g) => c.p[g].house === h), losing = here.filter((g) => s.lines[g].cuts.some((x) => x.kind === "chakrapata")); return here.length && losing.length !== 1 ? [`${y} ${h}`] : []; }); });
    expect(ours).toEqual([]);
  });
  test("a harmful planet rising, and the ascendant's years", () => {
    // 1990: Jupiter looks on from the seventh, so the loss is halved (BPHS 43.13). PyJHora takes Saturn's in full and halves what is left of the Sun's instead.
    expect(bad("krurodaya", "krurodaya_santhanam").map((x) => x.slice(0, 7))).toEqual(["1990 Su", "1990 Sa"]);
    expect(all.filter(({ r, c }) => !near(L.ayurdayaSum(c, "pinda", { lagna: "rashi" }).lagna.years, r.life.lagna, 0.001)).map((x) => x.y)).toEqual([]);
  });
});

describe("Santhanam's worked birth, 21 May 1944 (BPHS 43)", () => {
  const lon = { Su: dm(37, 12, 18), Mo: dm(27, 35, 46), Ma: dm(96, 18, 46), Me: dm(14, 54, 13), Ju: dm(116, 7, 13), Ve: dm(27, 17, 50), Sa: dm(63, 9, 41) };
  let s: L.LifeSum;
  beforeAll(() => { s = L.ayurdayaSum(chartFromPlaces(sky, { lon, asc: dm(210, 48, 34), mc: dm(120, 47, 1), retro: [] }), "pinda", { chakrapata: "proportional", lagna: "navamsa", strength: { Su: 3, Mo: 2, Ve: 1 } }); });
  test("years before reduction", () => { expect(off(of(s, (x) => x.base), { Su: 17.5642, Mo: 24.6247, Ma: 8.4036, Me: 6.9968, Ju: 14.12, Ve: 19.2327, Sa: 12.3979 }, 0.0002)).toEqual([]); });
  test("losses in the visible half, in proportion", () => {
    const loss = of(s, (x) => x.cuts.find((z) => z.kind === "chakrapata")?.years ?? 0);
    expect(off(loss, { Su: 2.7939, Sa: 2.2869, Ma: 1.9472, Ju: 1.9314 }, 0.002)).toEqual([]);
    expect([loss.Mo, loss.Ve, loss.Me]).toEqual([0, 0, 0]); // the Sun is the strongest of the three in the seventh, Mercury stands in the sixth
  });
  test("after the greatest reduction, with the ascendant", () => {
    expect(TARAS.map((g) => s.lines[g].taken)).toEqual(["shatru", "astangata", "chakrapata", null, "chakrapata", null, "chakrapata"]);
    expect(off(of(s, (x) => x.years), { Su: 11.7095, Mo: 12.3124, Ma: 6.4564, Me: 6.9968, Ju: 12.1886, Ve: 19.2327, Sa: 10.111 }, 0.002)).toEqual([]);
    expect(s.lagna.years).toBeCloseTo(3.2428, 3);
    expect(s.total).toBeCloseTo(82.2502, 2);
    expect(s.solar).toBeCloseTo(81.06, 1);
  });
});

describe("Brihat Jataka 7", () => {
  test("7.6: the chart that makes 120 years and 5 days", () => {
    // The last navamsa of Pisces rising, Mercury at 25 minutes of Taurus, the others deeply exalted.
    const c = chartFromPlaces(sky, { lon: { Su: 10, Mo: 33, Ma: 298, Me: dm(30, 25), Ju: 95, Ve: 357, Sa: 200, Ra: 150, Ke: 330 }, asc: 359.99999, mc: 270, retro: [] });
    const s = L.ayurdayaSum(c, "pinda", { school: "varahamihira" });
    expect(off(of(s, (x) => x.years), { Su: 19, Mo: 25, Ma: 7.5, Me: 7 + 6 / 12 + 5 / 360, Ju: 15, Ve: 21, Sa: 16 }, 0.0002)).toEqual([]);
    expect(s.lagna.years).toBeCloseTo(9, 4);
    expect(s.total).toBeCloseTo(120 + 5 / 360, 3);
  });
  test("7.9: Jivasarman's seventh part", () => { expect(L.FULL_YEARS.jivasarman.Su).toBeCloseTo(17 + 1 / 12 + (22 + dm(8, 34) / 60) / 360, 4); });
  test("Sastri's example, by both counts", () => {
    const c = chartFromPlaces(sky, { lon: { Su: dm(17, 43), Mo: dm(284, 30), Ma: dm(357, 53), Me: dm(354, 14), Ju: dm(241, 25), Ve: dm(14, 2), Sa: dm(27, 50) }, asc: dm(14, 32), mc: 280, retro: [] });
    const p = L.ayurdayaSum(c, "pinda", { school: "varahamihira" }), a = L.ayurdayaSum(c, "amsha", { school: "varahamihira", lagnaStrong: true });
    // He prints 19.97 for Venus; 21 x 342 58'/360 is 20.007.
    expect(off(of(p, (x) => x.base), { Su: 18.59, Ma: 12.5, Me: 6.31, Ve: 20.007, Sa: 10.44 }, 0.006)).toEqual([]);
    // And 8.38 for Saturn by Satya: 1670 minutes over 200 is 8.35.
    expect(off(of(a, (x) => x.base), { Su: 5.315, Mo: 1.35, Ma: 11.365, Me: 10.27, Ju: 0.425, Ve: 4.21, Sa: 8.35 }, 0.006)).toEqual([]);
    expect([p.lagna.years, a.lagna.years]).toEqual([expect.closeTo(4.36, 2), expect.closeTo(4.842, 2)]);
    // Saturn and the Sun rise, seen by Jupiter: the whole loses half of 4.36/108.
    expect(p.whole!.share).toBeCloseTo(4.36 / 108 / 2, 5);
    expect(a.whole).toBe(null);
  });
  test("7.11, 7.13: only the greatest multiplier and the greatest reduction", () => {
    const c = chartFromPlaces(sky, { lon: { Su: 190, Mo: 100, Ma: 274, Me: 166, Ju: 300, Ve: 203, Sa: 290 }, asc: 15, mc: 285, retro: ["Me"] }), satya = L.ayurdayaSum(c, "amsha", { school: "varahamihira" }).lines, para = L.ayurdayaSum(c, "amsha").lines;
    expect([satya.Ma.raised / satya.Ma.base, satya.Me.raised / satya.Me.base, satya.Ve.raised / satya.Ve.base]).toEqual([3, 3, 2]); // exalted; exalted, own and retrograde; own sign
    expect(para.Ve.raised / para.Ve.base).toBe(3);
  });
});

test("years by rays: the Sun at Taurus 2 55 30 gives 9.363 (Jataka Parijata 5)", () => {
  expect(L.rashmyayu(chartFromPlaces(sky, { lon: { Su: dm(32, 55, 30) } })).lines.Su.base).toBeCloseTo(9.363, 3);
});

describe("by ashtakavarga", () => {
  test("Patel and Aiyar's Standard Horoscope, ch. XV", () => {
    const places = { asc: 2, signs: { Su: 5, Me: 5, Ma: 4, Mo: 6, Ju: 6, Ve: 6, Sa: 9, Ra: 0, Ke: 6 } as Partial<Record<E.Graha, number>> };
    const c = chartFromPlaces(sky, { lon: { Su: dm(149, 40), Mo: dm(193, 34), Ma: dm(127, 1), Me: dm(155, 36), Ju: dm(165, 35), Ve: dm(195, 37), Sa: dm(286, 11), Ra: dm(6, 20), Ke: dm(186, 20) }, asc: dm(64, 37), retro: [] });
    const y = L.binduYears(c, B.binduSet(c, { places, table: "prasnamarga", ekadhipatya: "aiyar", occupants: "seven" })), col = (f: (x: L.BinduYears) => number) => Object.fromEntries(TARAS.map((g) => [g, f(y.planets[g])]));
    expect(off(col((x) => x.byPinda), { Su: 5.6855, Mo: 2.074, Ma: 2.9332, Me: 5.4447, Ju: 4.5177, Ve: 3.232, Sa: 6.5372 }, 0.002)).toEqual([]);
    expect(off(col((x) => x.byPoints), { Su: 4.1806, Mo: 1.9858, Ma: 3.4508, Me: 4.8042, Ju: 5.6472, Ve: 3.2757, Sa: 1.2818 }, 0.002)).toEqual([]);
    expect(y.totals.byPoints).toBeCloseTo(24.6261, 2);
    expect(y.lagna.byPinda).toBeCloseTo(3.03, 2);
    // The third count, whole: his table of solar years, in years, months, days and ghatis. He works Saturn's loss in proportion (one part in 4.614), not by the fifth of his verse 19.
    const z = L.binduYears(c, B.binduSet(c, { places, table: "prasnamarga", ekadhipatya: "aiyar", occupants: "seven" }), { chakrapata: "proportional" }), t = (yy: number, m: number, d: number, g = 0) => yy + m / 12 + (d + g / 60) / 360, cyc = (f: (x: L.CycleYears) => number) => Object.fromEntries(TARAS.map((g) => [g, f(z.planets[g].byCycle)]));
    expect(off(cyc((x) => x.raw), { Su: t(52, 10, 20), Mo: t(24, 4, 13, 20), Ma: t(39, 8, 0), Me: t(44, 0, 26, 40), Ju: t(24, 10, 20), Ve: t(38, 4, 13, 20), Sa: t(39, 8, 0) }, 0.0002)).toEqual([]);
    expect(off(cyc((x) => x.years), { Su: t(0, 5, 27, 32), Mo: t(10, 9, 23, 55), Ma: t(12, 8, 20, 23), Me: t(4, 4, 25, 59), Ju: t(11, 0, 16, 46), Ve: t(6, 11, 7, 19), Sa: t(9, 11, 17, 40) }, 0.0005)).toEqual([]);
    expect(z.lagna.byCycle.signs).toBeCloseTo(t(2, 1, 25, 24), 3);
    expect(z.totals.byCycle).toBeCloseTo(t(79, 5, 24, 15), 3);
  });
  test("the Sun's example of BPHS 71: 14y 0m 18d 30gh, halved", () => {
    const places = { asc: 10, signs: { Su: 9, Mo: 2, Ma: 1, Me: 10, Ju: 10, Ve: 10, Sa: 7 } as Partial<Record<E.Graha, number>> };
    expect(L.binduYears(sky, B.binduSet(sky, { places })).planets.Su.byTable * 2).toBeCloseTo(14 + 18.5 / 360, 9);
  });
});

describe("the three pairs", () => {
  test("Mishra's birth, 25 January 1956, 17:24, Delhi", () => {
    // All nine places as he prints them.
    const lon = { Su: dm(281, 15), Mo: dm(71, 30), Ma: dm(224, 42), Me: dm(285, 54), Ju: dm(126, 0, 25), Ve: dm(316, 25), Sa: dm(217, 45), Ra: dm(233, 20), Ke: dm(53, 20) };
    const c = chartFromPlaces(sky, { lon, asc: dm(95, 50, 48), retro: ["Me", "Ju"] }), t = L.threePairs(c, dm(224, 5), { saturn: "both" });
    expect(t.pairs.map((p) => p.span)).toEqual(["long", "long", "medium"]);
    expect([t.span, t.agreeing, t.decidedBy, t.limit, t.unit]).toEqual(["long", 2, "majority", 108, 36]);
    expect((1 - t.passed) * 30).toBeCloseTo(dm(20, 22, 30), 6);
    // Saturn decides, in Mars's sign with Mars and Rahu: Mishra lowers long to medium and gets 60y 5m 15d 36gh with the unit of 36, having rounded the mean to 20 23.
    expect(t.after).toBe("medium");
    expect(t.yearsAfter).toBeCloseTo(60 + 5 / 12 + 15.6 / 360 - (36 * dm(0, 0, 30)) / 30, 6);
    // BPHS 43.47 spares a Saturn touched by harmful planets only, so by Parashara the same birth stays long.
    const para = L.threePairs(c, dm(224, 5));
    expect([para.after, para.changes.filter((x) => x.applied)]).toEqual(["long", []]);
    expect(para.yearsAfter).toBeCloseTo(36 * (2 + dm(20, 22, 30) / 30), 6);
  });
  test("Saturn lowers and Jupiter raises the class", () => {
    const at = (lon: Partial<Record<E.Graha, number>>, asc: number, hora: number, o = {}) => { const t = L.threePairs(chartFromPlaces(sky, { lon, asc, retro: [] }), hora, o); return [t.span, t.after, t.changes.filter((x) => x.applied).map((x) => x.by)]; };
    // Ascendant Aries: Mars in Cancer rules the 1st and 8th, Saturn in Cancer with Venus, Moon in Aries; every pair movable. Saturn in an enemy's sign with a helpful planet lowers; in his exalted Libra he does not.
    const base = { Ma: 95, Mo: 5, Su: 40, Me: 45, Ju: 160, Ve: 100, Sa: 110, Ra: 70, Ke: 250 };
    expect(at(base, 5, 5)).toEqual(["long", "medium", [-1]]);
    expect(at({ ...base, Sa: 200 }, 5, 5)).toEqual(["long", "long", []]);
    // Exalted and seen by Jupiter from Gemini: spared by the exaltation alone, not when both are asked. The dark Moon and Mars alone would satisfy both.
    const seen = { ...base, Sa: 200, Ju: 65, Ra: 130, Ke: 310 };
    expect(at(seen, 5, 5)).toEqual(["long", "long", []]);
    expect(at(seen, 5, 5, { saturn: "both" })).toEqual(["long", "medium", [-1]]);
    expect(at({ ...base, Sa: 200 }, 5, 5, { saturn: "both" })).toEqual(["long", "long", []]);
    // Jupiter rises with the bright Moon; Saturn, in Capricorn, Mars, the Sun and the nodes do not see Aries. A Saturn in Libra does, and the raise is lost.
    const high = { Ma: 95, Mo: 5, Su: 220, Me: 215, Ju: 8, Ve: 335, Sa: 275, Ra: 40, Ke: 220 };
    expect(at(high, 5, 5)).toEqual(["long", "very long", [1]]);
    expect(at({ ...high, Sa: 200 }, 5, 5)[1]).toBe("long");
  });
  test("Santhanam's birth: short by two pairs", () => {
    const lon = { Su: dm(37, 12, 18), Mo: dm(27, 35, 46), Ma: dm(96, 18, 46), Me: dm(14, 54, 13), Ju: dm(116, 7, 13), Ve: dm(27, 17, 50), Sa: dm(63, 9, 41) }, c = chartFromPlaces(sky, { lon, asc: dm(210, 48, 34) });
    const t = L.threePairs(c, dm(50, 32, 12), { short: "parashara" });
    expect(t.pairs.map((p) => p.span)).toEqual(["long", "short", "short"]);
    expect([t.limit, t.agreeing]).toEqual([36, 2]);
    // The two short pairs are Saturn 3 9 41, Moon 27 35 46, ascendant 0 48 34 and Hora lagna 20 32 12: mean 13 1 33. He adds Mars and Mercury, lords of the long pair, in place of the last two and gets 12 59 37.
    expect(t.passed * 30).toBeCloseTo(dm(13, 1, 33), 3);
    expect([L.threePairs(c, dm(50, 32, 12)).limit]).toEqual([36]);
  });
  test("the table of kinds, whichever way round", () => {
    const want: Record<string, string> = { "0,0": "long", "1,2": "long", "0,1": "medium", "2,2": "medium", "0,2": "short", "1,1": "short" };
    const got = Object.fromEntries([0, 1, 2].flatMap((a) => [0, 1, 2].map((b) => [[a, b].join(), L.threePairs(chartFromPlaces(sky, { lon: { Sa: a * 30 + 5, Mo: b * 30 + 5 } }), 0).pairs[1].span])));
    expect(Object.entries(got).filter(([k, v]) => v !== (want[k] ?? want[k.split(",").reverse().join()]))).toEqual([]);
  });
  test("all three pairs differing: the ascendant's pair decides, or the Moon's when she is in the first or seventh (BPHS 43.37-40)", () => {
    const seen = new Set<string>(), bad: string[] = [];
    for (let asc = 0; asc < 12; asc++) for (let mo = 0; mo < 12; mo++) for (let hora = 0; hora < 12; hora++) {
      const c = chartFromPlaces(sky, { lon: { Mo: mo * 30 + 10 }, asc: asc * 30 + 10 }), t = L.threePairs(c, hora * 30 + 10), n = new Set(t.pairs.map((p) => p.span)).size;
      const want = n < 3 ? "majority" : [1, 7].includes(c.p.Mo.house) ? "saturn-moon" : "lagna-hora"; seen.add(t.decidedBy);
      if (t.decidedBy !== want || t.agreeing !== (n === 3 ? 1 : n === 1 ? 3 : 2) || !(t.years >= t.limit - t.unit - 1e-9 && t.years <= t.limit + 1e-9)) bad.push(`${asc} ${mo} ${hora}`);
    }
    expect(bad).toEqual([]);
    expect(seen.size).toBe(3);
  });
});

describe("marakas by lordship (BPHS 44)", () => {
  test("lords and places", () => {
    // Ascendant Capricorn: 2nd Aquarius, Saturn; 7th Cancer, the Moon; 8th Leo, the Sun; 6th Gemini, Mercury. Mars in the 7th, Rahu in the 12th.
    const c = chartFromPlaces(sky, { lon: { Su: 65, Mo: 190, Ma: 100, Me: 50, Ju: 220, Ve: 20, Sa: 155, Ra: 250, Ke: 70 }, asc: 280, retro: [] }), m = L.marakas(c), by = Object.fromEntries(m.order.map((x) => [x.id, x]));
    expect(m.houses.map((h) => [h.house, h.sign, h.lord])).toEqual([[2, 10, "Sa"], [7, 3, "Mo"]]);
    expect(m.order.filter((x) => x.grade === 1).map((x) => x.id).sort()).toEqual(["Ma", "Mo", "Sa"]);
    expect([by.Su.grade, by.Me.grade, by.Ra.grade, by.Ra.reasons.map((r) => r.why)]).toEqual([2, 2, 2, ["in house 12", "ascendant Capricorn or Scorpio"]]);
    expect(by.Me.reasons.map((r) => r.why)).toEqual(["helpful planet tied to the lord of the 12th", "lord of the 6th"]); // Mercury in Taurus faces Jupiter in Scorpio
    // Moon at Libra 10: Swati, the 15th star; the third from it is Anuradha (Saturn), the fifth Mula (Ketu), the seventh Uttarashadha (the Sun).
    expect(m.stars.map((s) => [s.from, s.star, s.lord])).toEqual([[3, 16, "Sa"], [5, 18, "Ke"], [7, 20, "Su"]]);
    // 22nd drekkana from Capricorn's second: Leo's second, Sagittarius.
    expect(m.drekkana22).toEqual({ grave: "death", sign: 8, lord: "Ju" });
  });
  test("always the two lords first, in every chart", () => {
    const bad = all.flatMap(({ y, c }) => { const m = L.marakas(c), one = m.order.filter((x) => x.grade === 1).map((x) => x.id); return [E.lordOf(c, 2), E.lordOf(c, 7)].every((g) => one.includes(g)) && new Set(m.order.map((x) => x.id)).size === m.order.length ? [] : [y]; });
    expect(bad).toEqual([]);
  });
});
test("the choice of a count follows the strongest of the ascendant, the Sun and the Moon: by its lord in BPHS 43.31, by itself with Varahamihira", () => {
  const bad = all.flatMap(({ y, c, day }) => ([["parashara", (a: ReturnType<typeof L.ayurdayaSums>) => a.strength[E.LORDS[c.ascSign] as Tara]], ["varahamihira", (a: ReturnType<typeof L.ayurdayaSums>) => a.strength.lagna]] as const).flatMap(([school, first]) => { const a = L.ayurdayaSums(c, day, { school }), one = first(a), { Su, Mo } = a.strength, top = Math.max(one, Su, Mo); return a.chosen === (top === one ? "amsha" : top === Su ? "pinda" : "nisarga") ? [] : [`${y} ${school}`]; }));
  expect(bad).toEqual([]);
});
test("years by navamsas: vargottama doubles in BPHS 43.21 too, and a planet in its fall gives half with Varahamihira (BJ 7.11, LJ 9.4)", () => {
  const c = chartFromPlaces(sky, { lon: { Su: 100, Mo: 215, Ma: 274, Me: 272, Ju: 300, Ve: 203, Sa: 290 }, asc: 15, mc: 285 });
  expect([c.p.Me.vargottama, L.ayurdayaSum(c, "amsha").lines.Me.raised / L.ayurdayaSum(c, "amsha").lines.Me.base]).toEqual([true, 2]);
  const low = (o: L.LifeOptions) => L.ayurdayaSum(c, "amsha", o).lines.Mo.cuts.some((x) => x.kind === "neecha");
  expect([low({ school: "varahamihira" }), low({}), low({ fall: "half" })]).toEqual([true, false, true]);
});
