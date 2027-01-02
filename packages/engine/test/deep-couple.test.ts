import { expect, test } from "vitest";
import { sep } from "../src/angle.ts";
import { makeChart } from "../src/chart.ts";
import * as C from "../src/deep/couple.ts";
import { matchStars, starPlace } from "../src/match.ts";
import { jdFromMs } from "../src/time.ts";
import { GRAHAS, houseFrom, NAKSHATRAS } from "../src/zodiac.ts";
import { eph } from "./load.ts";

const A = Date.UTC(1990, 3, 14, 0, 55), B = Date.UTC(1993, 10, 2, 9, 10); await eph.cover(jdFromMs(A) - 30, jdFromMs(B) + 30);
const a = makeChart(eph, A, 18.52, 73.86), b = makeChart(eph, B, 13.08, 80.27), star = (n: string) => NAKSHATRAS.findIndex((x) => x.en === n), at = (n: string, pada = 1) => starPlace(star(n), pada);
const row = (s: C.Southern, id: string) => s.rows.find((r) => r.id === id)!;

test("Kalaprakashika's happy and unhappy pairs are seven apart, as its footnote says", () => {
  // The footnote: Uttara Phalguni is the 7th from Ardra, Anuradha from Purva Phalguni, Pushya from Chitra by the other way, Hasta from Punarvasu.
  for (const [x, y] of [["Ardra", "Uttara Phalguni"], ["Purva Phalguni", "Anuradha"], ["Punarvasu", "Hasta"]]) { const s = C.southern(at(y), at(x)); expect(row(s, "dina").why).toContain("7th from"); expect(row(s, "dina").answer).toBe("no"); expect(row(s, "dina").eased).toContain("happy pair"); }
  for (const [x, y] of [["Krittika", "Ashlesha"], ["Ashlesha", "Swati"], ["Chitra", "Purva Ashadha"], ["Anuradha", "Dhanishta"], ["Dhanishta", "Bharani"], ["Shatabhisha", "Krittika"]]) expect(C.southern(at(y), at(x)).pair, `${x} ${y}`).toEqual({ good: false, text: expect.stringContaining("unhappy pair") });
});
test("the second nine refuses one quarter only, the third nine none", () => {
  // From Ashwini: the 12th is Uttara Phalguni (third of the second nine, first quarter refused), the 14th Chitra (fourth), the 16th Vishakha (third), the 21st Uttara Ashadha.
  const from = at("Ashwini"), no = (n: string, q: number) => row(C.southern(at(n, q), from), "dina");
  for (const [n, bad] of [["Uttara Phalguni", 1], ["Chitra", 4], ["Vishakha", 3]] as [string, number][]) for (let q = 1; q <= 4; q++) expect(!!no(n, q).eased, `${n} ${q}`).toBe(q !== bad);
  for (let q = 1; q <= 4; q++) expect(no("Uttara Ashadha", q).eased).toContain("third nine");
  expect(no("Krittika", 2).eased).toBeUndefined(); // the 3rd star of the first nine stays refused
});
test("a cord in common may be set aside when the lords of the Moon signs are one, and not otherwise", () => {
  const one = C.southern(at("Magha"), at("Ashwini")), two = C.southern(at("Mula"), at("Jyeshtha")); // both pairs at the foot
  expect(row(one, "rajju").answer).not.toBe("yes"); expect(row(one, "rajju").why).toBe("both stars are tied at the foot"); expect(row(one, "rajju").eased).toContain("friends"); // Sun and Mars
  expect(row(two, "rajju").why).toBe("both stars are tied at the foot");
  const three = C.southern(at("Uttara Ashadha", 1), at("Uttara Phalguni", 2)); expect(row(three, "rajju").answer).toBe("no"); expect(row(three, "rajju").eased).toBeUndefined(); // Jupiter counts Mercury an enemy, and the signs are four apart
});
test("sex and clan of the stars, as the book lists them", () => {
  const names = (v: number) => NAKSHATRAS.flatMap((n, i) => (C.STAR_SEX[i] === v ? [n.en] : []));
  expect(names(0)).toEqual(["Mrigashira", "Mula", "Shatabhisha"]); expect(names(1)).toEqual(["Ashwini", "Krittika", "Rohini", "Punarvasu", "Pushya", "Hasta", "Anuradha", "Purva Bhadrapada", "Uttara Bhadrapada", "Revati"]); expect(names(-1)).toHaveLength(14);
  const each = Array.from({ length: 7 }, (_, k) => NAKSHATRAS.filter((_, i) => C.clanOf(i) === k).length); expect(each).toEqual([4, 4, 4, 4, 4, 3, 4]); // Abhijit is the missing one, in the sixth
});
test("every pair of quarters gets ten answers, and the exceptions only ever help", () => {
  let helped = 0, pass = 0; for (let x = 0; x < 108; x++) for (let y = 0; y < 108; y++) { const s = C.southern(starPlace(Math.floor(x / 4), (x % 4) + 1), starPlace(Math.floor(y / 4), (y % 4) + 1)); expect(s.rows).toHaveLength(10); expect(s.eased).toBeGreaterThanOrEqual(s.plain); if (s.eased > s.plain) helped++; if (s.passes) pass++; }
  expect(helped / 11664).toBeGreaterThan(0.3); expect(pass / 11664).toBeGreaterThan(0.3); expect(pass / 11664).toBeLessThan(0.8);
});
test("pointers name signs, and say how often a stranger would meet them", () => {
  const p = C.pointers(a, b); expect(p.length).toBeGreaterThanOrEqual(3);
  for (const x of p) { expect(x.chance).toBeCloseTo(x.signs.length / 12); expect(x.hit).toBe(x.signs.includes(b.p.Mo.sign)); expect(new Set(x.signs).size).toBe(x.signs.length); }
  const narrow = p.find((x) => x.at === "jparijata.14.32")!, wide = p.find((x) => x.at === "phala.10.11")!; expect(narrow.signs.every((s) => wide.signs.includes(s))).toBe(true); expect(narrow.signs.length).toBeLessThanOrEqual(4);
});
test("hard planets are counted only in the six houses, and each place once", () => {
  for (const c of [a, b]) { const l = C.loads(c); expect(l.count).toBe(l.from.As + l.from.Mo + l.from.Ve); for (const x of l.at) { expect([1, 2, 4, 7, 8, 12]).toContain(x.house); expect(x.house).toBe(houseFrom(c.signs[x.graha], x.from === "As" ? c.ascSign : c.p[x.from].sign)); } }
  const open = C.loads(makeChart(eph, A, 18.52, 73.86, { lagna: "moon" })); expect(open.open).toBe(true); expect(open.from.As).toBe(0);
});
test("one chart laid on the other is the same seen from both sides", () => {
  const x = C.closeness(a, b), y = C.closeness(b, a), key = (c: C.Close, turn = false) => (turn ? `${c.to}${c.of}${c.kind}` : `${c.of}${c.to}${c.kind}`);
  expect(x.map((c) => key(c)).sort()).toEqual(y.map((c) => key(c, true)).sort());
  for (const l of C.overlay(a, b)) { expect(l.house).toBe(houseFrom(a.signs[l.graha], b.ascSign)); expect(l.fromMoon).toBe(houseFrom(a.signs[l.graha], b.p.Mo.sign)); }
  expect(C.closeness(a, a, 0.01).filter((c) => c.of === c.to && c.kind === "with")).toHaveLength(10);
});
test("the Moon's own row of the thirty-six points is the usual score", () => {
  const all = C.everyPoint(a, b); expect(all).toHaveLength(10); expect(all.find((x) => x.of === "Mo")!.total).toBe(matchStars(a.p.Mo, b.p.Mo).total); for (const x of all) { expect(x.total).toBeGreaterThanOrEqual(0); expect(x.total).toBeLessThanOrEqual(36); }
});
test("changes of the great period near each other, found both ways round", () => {
  const t = C.turns(a, b), u = C.turns(b, a); expect(t.map((x) => x.days).sort()).toEqual(u.map((x) => x.days).sort()); for (const x of t) expect(x.days).toBeLessThanOrEqual(12 * 30.4375 + 1e-6);
  expect(C.turns(a, a).filter((x) => x.days === 0).length).toBeGreaterThan(4);
});
test("both lives agree only where each does", () => {
  const from = Date.UTC(2020, 0, 1), to = Date.UTC(2040, 0, 1), t = C.together(a, b, "marriage", from, to)!; expect(t.joint.length).toBeGreaterThan(0);
  for (const j of t.joint) { expect(j.share).toBeCloseTo(Math.min(j.a, j.b)); expect(j.start).toBeGreaterThanOrEqual(from); expect(j.end).toBeLessThanOrEqual(to + 1); expect(j.rare).toBeLessThanOrEqual(0.25); }
  const s = C.together(b, a, "marriage", from, to)!; expect(s.joint.map((j) => [j.start, j.end])).toEqual(t.joint.map((j) => [j.start, j.end]));
});
test("the composite lies midway and the Davison chart at the middle time", () => {
  const m = C.middle(a, b), n = C.middle(b, a); for (const g of GRAHAS) { expect(sep(m.p[g], a.p[g].lon)).toBeCloseTo(sep(m.p[g], b.p[g].lon), 6); expect(sep(m.p[g], a.p[g].lon)).toBeLessThanOrEqual(90 + 1e-9); expect(sep(m.p[g], n.p[g])).toBeLessThan(1e-6); }
  const d = C.between(eph, a, b); expect(d.ms).toBe((A + B) / 2); expect(d.lat).toBeCloseTo(15.84, 1); expect(d.lon).toBeCloseTo(77.15, 1);
});
