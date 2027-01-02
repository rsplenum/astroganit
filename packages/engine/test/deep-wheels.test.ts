/** The wheels against the verses and worked stars of Narapati Jayacharya, the pairs of Muhurta Chintamani 6.56-57, and PyJHora run as a black box where it has the same wheel. */
import { beforeAll, expect, test } from "vitest";
import seen from "./fixtures/deep-wheels.json" with { type: "json" };
import { eph } from "./load.ts";
import { makeChart, type Chart } from "../src/chart.ts";
import { jdFromMs } from "../src/time.ts";
import { GRAHAS, NAK, NAKSHATRAS, type Graha } from "../src/zodiac.ts";
import * as W from "../src/deep/wheels.ts";

const ABHIJIT = 27, star = (s: string) => (s === "Abhijit" ? ABHIJIT : NAKSHATRAS.findIndex((n) => JSON.stringify(n).toLowerCase().includes(s.toLowerCase())));
const tell = (c: W.SbcCell) => (c.kind === "star" ? "*" + c.i : c.kind === "sign" ? "#" + c.i : c.text);
let c: Chart;
beforeAll(async () => { const ms = Date.UTC(1990, 0, 1, 1, 0); await eph.cover(jdFromMs(ms)); c = makeChart(eph, ms, 28.6139, 77.209); });
const sky = (over: Partial<Record<Graha, [number, number]>>): W.Movers => Object.fromEntries(GRAHAS.map((g) => [g, { lon: over[g]?.[0] ?? 0, speed: over[g]?.[1] ?? 1 }])) as W.Movers;
const mid = (s: number) => (s === ABHIJIT ? 20.9 : s + 0.5) * NAK;

test("the stars are found by name", () => { for (const [s, i] of [["Krittika", 2], ["Bharani", 1], ["Vishakha", 15], ["Shravana", 21], ["Abhijit", 27]] as const) expect(star(s)).toBe(i); });
test("Sarvatobhadra: 81 squares, each star, sign and vowel once", () => {
  expect(W.SBC.length).toBe(81); W.SBC.forEach((x, i) => expect([x.row, x.col]).toEqual([Math.floor(i / 9), i % 9]));
  for (const [k, n] of [["star", 28], ["sign", 12], ["vowel", 16], ["letter", 20], ["tithi", 5]] as const) { const v = W.SBC.filter((x) => x.kind === k); expect(v.length).toBe(n); expect(new Set(v.map((x) => x.i)).size).toBe(n); }
});
test("Sarvatobhadra: the commentary's three worked stars", () => {
  const line = (s: string, l: W.Look) => W.sbcLine(star(s), l).map(tell);
  expect(line("Krittika", "right")).toEqual(["*1"]); expect(line("Krittika", "left")).toEqual(["a", "#1", "Nanda", "Bhadra", "#6", "ta", "*15"]); expect(line("Krittika", "front")).toEqual(["*21"]);
  expect(line("Rohini", "right")).toEqual(["u", "*0"]); expect(line("Rohini", "left")).toEqual(["va", "#2", "au", "#5", "ra", "*14"]); expect(line("Rohini", "front")).toEqual(["*27"]);
  expect(line("Mrigashira", "right")).toEqual(["a", "la", "*26"]); expect(line("Mrigashira", "left")).toEqual(["ka", "#3", "#4", "pa", "*13"]); expect(line("Mrigashira", "front")).toEqual(["*20"]);
});
test("Sarvatobhadra: a line struck one way is struck back, from every star", () => {
  for (let s = 0; s < 28; s++) for (const l of ["right", "left", "front"] as W.Look[]) { const far = W.sbcLine(s, l).at(-1)!; expect(far.kind).toBe("star"); expect((["right", "left", "front"] as W.Look[]).some((m) => W.sbcLine(far.i, m).at(-1)!.i === s)).toBe(true); }
});
test("Sarvatobhadra: backward looks right, fast looks left, middling ahead", () => {
  expect(W.looksOf("Ma", -0.2)).toEqual(["right"]); expect(W.looksOf("Ma", 0.7)).toEqual(["left"]); expect(W.looksOf("Ma", 0.3)).toEqual(["front"]); expect(W.looksOf("Ra", -0.05).length).toBe(3);
  const far = { Su: [200, 1], Mo: [20, 13], Me: [205, 1], Ju: [200, 0.1], Ve: [210, 1], Sa: [200, 0.1], Ra: [200, -0.05], Ke: [200, -0.05] } as Partial<Record<Graha, [number, number]>>;
  const back = W.sarvatobhadra({ star: 1, sign: 0 }, sky({ ...far, Ma: [mid(2), -0.2] })); expect(back.strikes.filter((x) => x.graha === "Ma")).toMatchObject([{ look: "right", kind: "star", i: 1, harsh: true }]);
  expect(W.sarvatobhadra({ star: 1, sign: 0 }, sky({ ...far, Ma: [mid(2), 0.7] })).strikes.filter((x) => x.graha === "Ma")).toEqual([]);
});
test("Sarvatobhadra: a name's letter is struck through its twin, and the corner quarters strike the corner's vowels", () => {
  const s = sky({ Ju: [mid(3), 0.2], Su: [0, 1], Mo: [200, 13], Ma: [200, 0.7], Me: [200, 1.2], Ve: [200, 1.2], Sa: [200, 0.1], Ra: [200, -0.05], Ke: [20, -0.05] });
  expect(W.sarvatobhadra({ star: 9, sign: 9, letter: "ba" }, s).strikes.filter((x) => x.graha === "Ju" && x.kind === "letter").length).toBe(1);
  const e = sky({ Sa: [2.1 * NAK, 0.01] }); expect(W.sarvatobhadra({ star: 9, sign: 9, vowel: 0, tithi: 4 }, e).strikes.filter((x) => x.graha === "Sa").map((x) => x.kind).sort()).toEqual(["tithi", "vowel"]);
});
test("the fort: the verses' own lists of stars, from Krittika", () => {
  const plan = W.fortPlan(2), names = (z: W.FortZone) => plan.filter((x) => x.zone === z).map((x) => x.star).sort((a, b) => a - b), list = (s: string) => s.split(" ").map(star).sort((a, b) => a - b);
  expect(names("outside")).toEqual(list("Krittika Pushya Ashlesha Magha Swati Vishakha Anuradha Abhijit Shravana Dhanishta Ashwini Bharani"));
  expect(names("pillar")).toEqual([5, 12, 19, 25]); expect(names("wall")).toEqual([3, 6, 10, 13, 17, 20, 23, 26]); expect(names("inside")).toEqual([4, 11, 18, 24]);
});
test("the fort, as today's programs walk it", () => { const plan = W.fortPlan(8, "even"); ["outside", "wall", "inside", "pillar"].forEach((z, i) => expect(plan.filter((x) => x.zone === z).map((x) => x.n)).toEqual((seen as any).kota[i])); });
test("the fort falls or holds as the verses say", () => {
  const b = W.fortPlan(c.p.Mo.nak), at = (z: W.FortZone, k = 0) => mid(b.filter((x) => x.zone === z)[k].star), put = (h: W.FortZone, k: W.FortZone) => sky({ Su: [at(h), 1], Ma: [at(h), 1], Sa: [at(h), 1], Ra: [at(h), -1], Ke: [at(h), -1], Mo: [(at(h) + 180) % 360, 13], Ju: [at(k), 1], Ve: [at(k), 1], Me: [at(k), 1] });
  expect(W.fort(c, put("pillar", "outside")).verdict).toMatch(/breached|pressed/); expect(W.fort(c, put("outside", "pillar")).verdict).toMatch(/safe|holds/);
});
test("Surya Kalanala: 3 at the foot, 8 on the corners, 6 at the sides, 2 horns, 9 on tridents; the 3rd to 9th each way gain", () => {
  const w = W.sunFire(0), n = (id: string) => w.filter((x) => x.part.id === id).map((x) => x.n);
  expect([n("foot").length, n("corner").length, n("belly").length, n("horn").length, n("trident").length]).toEqual([3, 8, 6, 2, 9]); expect(w.filter((x) => x.part.good).map((x) => x.n)).toEqual([3, 4, 5, 6, 7, 8, 9, 21, 22, 23, 24, 25, 26, 27]);
});
test("Chandra Kalanala: tridents hold the 1st, 8th, 15th and 22nd and their neighbours", () => { const w = W.moonFire(5), n = (id: string) => w.filter((x) => x.part.id === id).map((x) => x.n); expect(n("trident")).toEqual([1, 2, 7, 8, 9, 14, 15, 16, 21, 22, 23, 28]); expect([n("rim").length, n("heart").length]).toEqual([8, 8]); });
test("seven lines: all fourteen pairs of Muhurta Chintamani 6.57", () => {
  for (const [a, b] of [[17, 7], [23, 14], [19, 5], [26, 11], [22, 15], [20, 4], [0, 10], [8, 16], [12, 25], [3, 27], [18, 6], [13, 24], [1, 9], [2, 21]]) { expect(W.across(a)).toBe(b); expect(W.across(b)).toBe(a); }
});
test("five lines: the eight pairs of Muhurta Chintamani 6.56, and the corners of Narapati", () => {
  for (const [a, b] of [[3, 27], [1, 16], [20, 4], [21, 9], [12, 25], [14, 23], [18, 6], [11, 26], [15, 2], [22, 8]]) { expect(W.across(a, 5)).toBe(b); expect(W.across(b, 5)).toBe(a); }
  for (let s = 0; s < 28; s++) expect(W.across(W.across(s, 5), 5)).toBe(s);
});
test("seven channels: the verses' four stars each", () => { const want = [[2, 15, 16, 1], [3, 14, 17, 0], [4, 13, 18, 26], [5, 12, 19, 25], [6, 11, 20, 24], [7, 10, 27, 23], [8, 9, 21, 22]]; want.forEach((l, i) => l.forEach((s) => expect(W.channelOf(s)).toBe(i))); });
test("Saturn's figure: 27 stars on nine limbs", () => { const seenL: Record<string, number> = {}; for (let s = 0; s < 27; s++) { const p = W.saturnFigure(c, mid(s)); seenL[p.part.name] = (seenL[p.part.name] ?? 0) + 1; } expect(seenL).toEqual({ mouth: 1, "right hand": 4, "right foot": 3, "left foot": 3, heart: 5, "left hand": 4, head: 3, eyes: 2, "private parts": 2 }); });
test("the tortoise: three stars to a part", () => { expect(W.landOf(2)).toBe("middle"); expect(W.landOf(5)).toBe("east"); expect(W.landOf(1)).toBe("north-east"); });
test("Sanghatta: the five lines of the verse, each star with two, and nine triangles in all", () => {
  for (const [a, b] of [[0, 26], [0, 17], [9, 26], [9, 8], [8, 18]]) { expect(W.clashes(a)).toContain(b); expect(W.clashes(b)).toContain(a); }
  for (let k = 0; k < 27; k++) { const [p, q] = W.clashes(k); expect(new Set([0, 1, 2].filter((s) => s !== Math.floor(k / 9)))).toEqual(new Set([Math.floor(p / 9), Math.floor(q / 9)])); expect(W.clashes(p)).toContain(k); }
  // Each line leaves one side and lands on the next: the 27 lines close into four six-sided rounds and one triangle, which is nine triangles laid over one another.
  const seen = new Set<number>(), sizes: number[] = []; for (let k = 0; k < 27; k++) { if (seen.has(k)) continue; const ring = [k]; seen.add(k); for (let i = 0; i < ring.length; i++) for (const j of W.clashes(ring[i])) if (!seen.has(j)) { seen.add(j); ring.push(j); } sizes.push(ring.length); } expect(sizes.sort()).toEqual([3, 6, 6, 6, 6]); expect(sizes.reduce((s, n) => s + n / 3, 0)).toBe(9);
});
test("Sanghatta: a harsh planet on a line is a quarrel, a kind one is not", () => {
  const at = (star: number) => ({ lon: star * (360 / 27) + 5, speed: 1 }), sky = { Su: at(3), Mo: at(5), Ma: at(4), Me: at(11), Ju: at(26), Ve: at(12), Sa: at(6), Ra: at(1), Ke: at(14) } as W.Movers;
  expect(W.clash(0, sky)).toMatchObject({ verdict: "peace", struckBy: [{ graha: "Ju", star: 26 }] }); expect(W.clash(0, { ...sky, Sa: at(17) }).verdict).toBe("quarrel");
});
