/** Divisional charts against two witnesses: PyJHora 5.0.8.5 run as a black box (every scheme, one point in every part of every sign), and the verses and worked examples of the books.
 * Where the two part ways the verse decides, and the difference is asserted by name so that it cannot pass unseen. */
import { beforeAll, expect, test } from "vitest";
import pj from "./fixtures/deep-divisions.json" with { type: "json" };
import { eph } from "./load.ts";
import * as E from "../src/index.ts";
import * as D from "../src/deep/divisions.ts";

const P = pj as any, rows = P.rows as any[], DIG = "0123456789AB", G = E.GRAHAS;
const charts: E.Chart[] = [];
beforeAll(async () => {
  for (const r of rows) {
    const [y, m, d, h, mi, lat, lon, tz] = r.birth, ms = Date.UTC(y, m - 1, d, h, mi) - tz * 3600e3, jd = E.jdFromMs(ms);
    await eph.cover(jd - 3, jd + 3);
    charts.push(E.makeChart(eph, ms, lat, lon, { node: "true", yearDays: 365.256364, sunrise: "centre" }));
  }
});
/** Their method number for each of our schemes. */
const SAME: Record<number, Record<number, string>> = {
  2: { 1: "cyclic-reversed", 2: "parashara", 3: "raman", 4: "cyclic", 5: "kashinatha", 6: "somanatha" }, 3: { 1: "parashara", 2: "cyclic", 3: "somanatha", 4: "jagannatha", 5: "cyclic-reversed" },
  4: { 1: "parashara", 2: "cyclic", 3: "cyclic-reversed", 4: "somanatha" }, 5: { 1: "parashara", 2: "cyclic", 3: "cyclic-reversed", 4: "somanatha" }, 6: { 1: "parashara", 2: "cyclic", 3: "cyclic-reversed", 4: "somanatha" },
  7: { 1: "parashara", 2: "seventh-back", 3: "self-even-back", 4: "cyclic", 5: "cyclic-reversed", 6: "somanatha" }, 8: { 1: "parashara", 2: "cyclic", 3: "cyclic-reversed", 4: "somanatha" },
  9: { 1: "parashara", 2: "krishna-mishra", 3: "kalachakra", 4: "nadi", 5: "cyclic", 6: "somanatha" }, 10: { 1: "parashara", 2: "ninth-back", 3: "reverse-ninth-back", 4: "cyclic", 5: "cyclic-reversed", 6: "somanatha" },
  11: { 1: "rath", 2: "raman", 3: "cyclic", 4: "cyclic-reversed", 5: "somanatha" }, 12: { 1: "parashara", 2: "self-even-back", 3: "cyclic", 4: "cyclic-reversed", 5: "somanatha" },
  16: { 1: "parashara", 2: "even-reversed", 3: "cyclic", 4: "somanatha" }, 20: { 1: "parashara", 2: "even-reversed", 3: "cyclic", 4: "somanatha" }, 24: { 1: "parashara", 2: "cancer-back", 3: "leo" },
  27: { 1: "parashara", 2: "even-reversed", 3: "somanatha" }, 30: { 1: "parashara", 2: "cyclic", 3: "self", 4: "cyclic-reversed", 5: "somanatha" }, 40: { 1: "parashara", 2: "cyclic", 3: "cyclic-reversed", 4: "somanatha" },
  45: { 1: "parashara", 2: "cyclic", 3: "cyclic-reversed", 4: "somanatha" }, 60: { 1: "parashara", 2: "aries", 3: "somanatha", 4: "self-even-back" }, 81: { 1: "parashara", 2: "cyclic-reversed", 3: "somanatha", 4: "kalachakra" },
  108: { 1: "parashara", 2: "cyclic", 3: "cyclic-reversed", 4: "somanatha" }, 144: { 1: "parashara", 2: "cyclic", 3: "cyclic-reversed", 4: "somanatha" },
  150: { 1: "self", 2: "deva-keralam-unequal", 3: "kind", 4: "cyclic", 5: "deva-keralam", 6: "fixed-scorpio-back", 7: "fixed-leo-back", 8: "self-fixed-back" },
};
const grid = (rowsOf: string[], f: (lon: number) => number, label: string) => rowsOf.flatMap((row, s) => [...row].flatMap((ch, k) => { const lon = s * 30 + ((k + 0.37) * 30) / row.length, mine = f(lon); return DIG[mine] === ch ? [] : [`${label} ${E.SIGNS[s].en} part ${k + 1}: ours ${E.SIGNS[mine].en}, theirs ${E.SIGNS[DIG.indexOf(ch)].en}`]; }));

test("every scheme of every chart, part by part, 23 charts and the nadiamsha", () => {
  const keys = Object.keys(P.grids); expect(keys.length).toBe(Object.values(SAME).reduce((n, x) => n + Object.keys(x).length, 0)); expect(keys.length).toBe(106);
  expect(keys.flatMap((k) => { const [n, m] = k.split("/").map(Number); return grid(P.grids[k], (lon) => D.divisionOf(n, lon, { scheme: SAME[n][m] }).sign, `D${n}/${SAME[n][m]}`); })).toEqual([]);
});
test("hand-built charts: Aries or the sign itself, all ten starting rules, forward and backward", () => {
  const start = ["1", "1/7", "1/9", "1/5", "1/11", "1/3", "1/5/9", "1/9/5", "1/4/7/10", "1/10/7/4"] as D.BuilderStart[], keys = Object.keys(P.custom); expect(keys.length).toBe(60);
  expect(keys.flatMap((k) => { const [n, b, m, e] = k.split("/").map(Number); return grid(P.custom[k], (lon) => D.divisionOf(n, lon, { builder: { base: b ? "sign" : "aries", start: start[m], even: e ? "backward" : "forward" } }).sign, k); })).toEqual([]);
});
test("a division of a division", () => {
  expect(Object.keys(P.mixed).flatMap((k) => { const [a, b] = k.split("/").map(Number); return grid(P.mixed[k], (lon) => D.divisionOf(b, lon, { of: { n: a } }).sign, `D${b} of D${a}`); })).toEqual([]);
});
test("the default of every chart is the sign the rest of the engine uses", () => {
  const bad: string[] = [];
  for (const v of [...E.VARGAS, ...E.MORE_VARGAS]) for (let i = 0; i < 12 * v.n * 3; i++) { const lon = (i * 10) / v.n; if (D.divisionOf(v.n, lon).sign !== E.vargaSign(v.n, lon)) bad.push(`D${v.n} ${lon}`); }
  expect(bad).toEqual([]);
});
test("divisional longitudes of twelve births, by the stretched part", () => {
  const bad = rows.flatMap((r, i) => Object.keys(r.charts).flatMap((n) => r.rasi.flatMap((lon: number, j: number) => {
    const x = D.divisionOf(+n, lon), mine = x.sign * 30 + x.deg, gap = E.sep(mine, r.charts[n][j]);
    // Their trimshamsha stretches each degree to a sign; ours stretches the whole unequal part, so only its sign is compared.
    return (n === "30" ? x.sign !== Math.floor(r.charts[n][j] / 30) : gap > 1e-3) ? [[i, n, j, mine, r.charts[n][j]]] : []; })));
  expect(bad).toEqual([]);
  expect(D.divisionOf(9, 245.3213704).byN).toBeCloseTo((245.3213704 * 9) % 360, 6);
  expect(Math.floor(D.divisionOf(7, 100).byN / 30)).toBe(D.divisionOf(7, 100, { scheme: "cyclic" }).sign);
});
test("150 unequal nadiamshas: the same places as theirs for 1999 longitudes", () => {
  expect(D.NADI_EDGES.length).toBe(151);
  expect(P.nadi.filter(([lon, k]: number[]) => D.divisionOf(150, lon, { scheme: "deva-keralam-unequal" }).part !== k + 1)).toEqual([]);
});
test("names and deities of the parts against their numbering", () => {
  const size: Record<number, number> = { 12: 12, 16: 16, 24: 24, 45: 3 }, bad: string[] = [];
  for (const n of Object.keys(P.rulers).map(Number)) for (let s = 0; s < 12; s++) P.rulers[n][s].forEach((want: number, k: number) => {
    const lon = s * 30 + ((k + 0.37) * 30) / n, cells = n === 30 ? D.divisionOf(30, lon).part : k + 1, len = { 12: 4, 16: 4, 24: 12 }[n] ?? size[n] ?? 999;
    const mine = n === 30 ? (E.isOdd(s) ? cells : 6 - cells) : D.partName(n, s, cells)!.order;
    if ((mine - want) % len) bad.push(`D${n} ${E.isOdd(s) ? "odd" : "even"}`);
  });
  // BPHS 6.31-32 orders the three gods by movable, fixed ("Isha, Achyuta, Surajyeshtha") and dual signs only. PyJHora turns the order round again in even signs. The verse decides.
  expect([...new Set(bad)]).toEqual(["D45 even"]);
  expect([1, 2, 3].map((k) => D.partName(45, 1, k)!.name)).toEqual(["Shiva", "Vishnu", "Brahma"]);
});
test("worked examples of the books", () => {
  // BPHS 6.33-41 in Santhanam's notes: Venus at 13°25' Capricorn falls in the 3rd from Capricorn in the shashtiamsha.
  expect(D.divisionOf(60, 283 + 25 / 60).sign).toBe(11);
  // Khemaraj edition, pūrva-khaṇḍa 3: ascendant 3s 8°4'5" worked through the charts. (Its D45 result, Taurus, is a slip: the 13th part from Aries is Aries.)
  const lagna = 98 + 4 / 60 + 5 / 3600, want: [number, number][] = [[9, 5], [10, 1], [12, 6], [16, 4], [20, 5], [24, 9], [27, 4], [40, 4]];
  expect(want.filter(([n, s]) => D.divisionOf(n, lagna).sign !== s)).toEqual([]);
  expect(D.divisionOf(45, lagna)).toMatchObject({ sign: 0, part: 13 });
  // Kashinatha hora, from P. V. R. Narasimha Rao's paper: a planet in the Sun's half of Taurus goes to Libra.
  expect(D.divisionOf(2, 50, { scheme: "kashinatha" }).sign).toBe(6);
  expect(D.partName(60, 0, 1)).toMatchObject({ name: "Ghora", nature: "harsh" }); expect(D.partName(60, 1, 1)).toMatchObject({ name: "Chandrarekha", nature: "gentle" });
  // Phaladeepika 3.5: these places are harsh in odd signs, and gentle in even ones.
  const harsh = (s: number) => Array.from({ length: 60 }, (_, k) => k + 1).filter((k) => D.partName(60, s, k)!.phaladeepika === "harsh");
  expect(harsh(0)).toEqual([1, 2, 8, 9, 10, 11, 12, 15, 16, 30, 31, 32, 33, 34, 35, 39, 40, 42, 43, 44, 48, 51, 52, 59]); expect(harsh(1).length).toBe(36); expect(harsh(1).some((k) => harsh(0).includes(k))).toBe(false);
  // Deva Keralam 5729-5730: movable signs begin with Vasudha, fixed ones with Parameshvari, dual ones with the 76th.
  expect([0, 1, 2].map((s) => D.partName(150, s, 1)!.order)).toEqual([1, 150, 76]);
  for (const list of [D.NADIAMSHAS, D.NADIAMSHAS_SANTHANAM]) { expect(list.length).toBe(150); expect(list[149]).toBe("Parameshvari"); }
  expect([D.NADIAMSHAS_SANTHANAM[50], D.NADIAMSHAS_SANTHANAM[99], D.NADIAMSHAS_SANTHANAM[105], D.NADIAMSHAS_SANTHANAM[124], D.NADIAMSHAS_SANTHANAM[148]]).toEqual(["Kantha", "Nivritti", "Vishvambhara", "Dhanada", "Nagapankaja"]);
});
test("64th navamsha, and 22nd decanate by four definitions", () => {
  const ids = ["As", ...G], order = ["parashara", "cyclic", "somanatha", "jagannatha"], bad: unknown[] = [], differs = new Set<string>();
  rows.forEach((r, i) => D.criticalParts(charts[i], ids.map((id, j) => ({ id, lon: r.rasi[j] }))).forEach((x, j) => {
    const key = j ? String(j - 1) : "L"; if (x.navamsha64.sign !== r.navamsa64[key]) bad.push([i, key, "64"]);
    x.decanate22.forEach((d, k) => { const theirs = r.decanate22[k + 1][key]; if (d.eighth !== theirs) bad.push([i, key, d.scheme]); if (d.sign !== theirs) differs.add(d.scheme); });
  }));
  expect(bad).toEqual([]);
  // They add seven signs under every definition. The 22nd decanate is the same third of the 8th sign, which comes to seven signs on only under Parashara's.
  expect([...differs].sort()).toEqual(order.slice(1).sort());
  for (let lon = 1; lon < 360; lon += 10) { const k = Math.floor(lon / 10), cyc = D.criticalParts(charts[0], [{ id: "x", lon }])[0].decanate22[1]; expect(cyc.sign).toBe((k + 21) % 12); }
});
test("pushkara parts and degrees", () => {
  const bad = rows.flatMap((r, i) => G.flatMap((g, j) => { const x = D.pushkaraOf(g, r.rasi[j + 1]); return x.navamsha === r.pushkara[0].includes(j) && x.byElement.here === r.pushkara[1].includes(j) ? [] : [[i, g]]; }));
  expect(bad).toEqual([]);
  // Each pushkara navamsha falls in a sign of Venus, Jupiter, Mercury or the Moon, and there are 24.
  const all = Array.from({ length: 108 }, (_, k) => ({ x: D.pushkaraOf("x", ((k + 0.5) * 30) / 9), s: E.vargaSign(9, ((k + 0.5) * 30) / 9) })).filter((a) => a.x.navamsha);
  expect(all.length).toBe(24); expect(all.every((a) => ["Ve", "Ju", "Me", "Mo"].includes(E.LORDS[a.s]))).toBe(true);
});
test("count of good divisions, in the sets of 6, 7, 10 and 16", () => {
  const key = { shad: "shadvarga", sapta: "sapthavarga", dasha: "dhasavarga", shodasha: "shodhasavarga" } as const;
  const bad = rows.flatMap((r, i) => D.divisionalDignities(charts[i]).slice(0, 7).flatMap((x, j) => (Object.keys(key) as (keyof typeof key)[]).flatMap((k) => {
    // Their list of charts is compared, the Parashara hora aside: they use the cyclic hora with even signs reversed. So are Rahu and Ketu, whose own and exalted signs the schools dispute.
    const theirs = (r.good[key[k]][j][1][1] as string).split("/").filter(Boolean).map((s) => +s.slice(1)).filter((n) => n !== 2), mine = x.schemes[k].good.filter((n) => n !== 2);
    return theirs.join() === mine.join() ? [] : [`${i} ${x.id} ${k}: ours ${mine}, theirs ${theirs}`]; })));
  expect(bad).toEqual([]);
});
test("names for good divisions", () => {
  const c = charts[0], x = D.divisionalDignities(c, "phaladeepika"), p = D.divisionalDignities(c, "parashara"), o = D.divisionalDignities(c);
  x.forEach((a, i) => { for (const k of ["shad", "sapta", "dasha", "shodasha"] as const) { expect(a.schemes[k].count).toBeGreaterThanOrEqual(o[i].schemes[k].count); expect(p[i].schemes[k].count).toBeGreaterThanOrEqual(o[i].schemes[k].count); const s = o[i].schemes[k]; expect(s.name === null).toBe(s.count < 2); } });
  // Jataka Parijata 1.44-46, notes: Jupiter at 8s 1°25' is well placed in six of the ten and reaches Paravata.
  const lon = 241 + 25 / 60, signs = [1, 2, 3, 7, 9, 10, 12, 16, 30, 60].map((n) => D.signDignity("Ju", D.divisionOf(n, lon).sign, c.signs, "natural")), good = signs.filter((d) => ["exalted", "moolatrikona", "own"].includes(d)).length;
  expect(good).toBe(6);
});
test("whole chart: houses, dignity, edges, and the time a point stays in its part", () => {
  const c = charts[0], ch = D.divisionChart(c, 9, { eph, points: [{ id: "x", name: "Test", lon: 15 }] });
  expect(ch.points.length).toBe(14); expect(ch.houses.flat().length).toBe(14); expect(ch.points[0].house).toBe(1);
  for (const p of ch.points) { expect(p.lon).toBeGreaterThanOrEqual(p.from - 1e-9); expect(p.lon).toBeLessThan(p.to + 1e-9); }
  for (const g of G) expect(ch.points.find((p) => p.id === g)!.sign).toBe(c.p[g].navamsa);
  const bad: string[] = [];
  for (const [i, c] of charts.entries()) for (const n of [1, 9, 60, 150]) {
    const as = D.divisionChart(c, n, {}).points[0], at = (min: number) => { const a = E.angles(c.jdUT + min / 1440, c.lat, c.lon); return D.divisionOf(n, a.asc - a.dpsi - c.ayan); };
    // A second either side of the time given, the ascendant is in the old part and in the next one.
    const { earlier, later, after, before } = as.leaves!, inOld = (x: D.PartPlace) => Math.abs(x.from - as.from) < 1e-6;
    if (!inOld(at(later! - 1 / 60)) || inOld(at(later! + 1 / 60)) || at(later! + 1 / 60).sign !== after) bad.push(`${i} D${n} later`);
    if (!inOld(at(-earlier! + 1 / 60)) || inOld(at(-earlier! - 1 / 60)) || at(-earlier! - 1 / 60).sign !== before) bad.push(`${i} D${n} earlier`);
  }
  expect(bad).toEqual([]);
  const moon = ch.points.find((p) => p.id === "Mo")!, line = D.divisionChart(c, 9).points.find((p) => p.id === "Mo")!;
  expect(Math.abs(moon.leaves!.later! / line.leaves!.later! - 1)).toBeLessThan(0.02);
  const soon = E.grahaLon(eph, "Mo", c.jdUT + (moon.leaves!.later! + 1) / 1440, c.settings); expect(D.divisionOf(9, soon).from).toBeCloseTo(moon.to % 360, 6);
});
test("36 decanate forms and the lists made from them", () => {
  const of = (k: D.DecanateKind) => D.DECANATES.filter((d) => d.kinds.includes(k)).map((d) => `${E.SIGNS[d.sign].en} ${d.part}`);
  expect(D.DECANATES.length).toBe(36);
  expect(of("ayudha")).toEqual(["Aries 1", "Aries 3", "Gemini 2", "Gemini 3", "Leo 3", "Virgo 2", "Libra 3", "Sagittarius 1", "Sagittarius 3"]);
  expect(of("sarpa")).toEqual(["Cancer 3", "Scorpio 1", "Pisces 3"]); expect(of("pakshi")).toEqual(["Taurus 3", "Leo 1", "Libra 2", "Aquarius 1"]);
  expect(of("chatushpada")).toEqual(["Aries 2", "Taurus 2", "Leo 1", "Scorpio 3"]); expect([of("pasha"), of("nigada"), of("kola")]).toEqual([["Scorpio 2"], ["Capricorn 1"], ["Cancer 1"]]);
  // Lords as printed under each picture in Iyer's Brihat Jataka 27, for the twelve first decanates and two others.
  expect(D.DECANATES.filter((d) => d.part === 1).every((d) => d.lord === E.LORDS[d.sign])).toBe(true); expect([D.DECANATES[2].lord, D.DECANATES[35].lord]).toEqual(["Ju", "Ma"]);
});
test("any number from 1 to 300 can be drawn, and nothing else", () => {
  for (let n = 1; n <= 300; n++) { const x = D.divisionOf(n, 123.456); expect(x.part).toBeGreaterThan(0); expect(x.to - x.from).toBeGreaterThan(0); }
  expect(() => D.divisionOf(301, 1)).toThrow(); expect(() => D.divisionOf(2.5, 1)).toThrow(); expect(() => D.divisionOf(9, 1, { scheme: "nope" })).toThrow(/parashara/);
  expect(JSON.parse(JSON.stringify(D.divisions()))).toEqual(D.divisions());
});
