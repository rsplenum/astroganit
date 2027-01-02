/** Brihat Samhita: what the sky says for the world. Tables against the verses, and a year of sky against almanacs. */
import { beforeAll, expect, test } from "vitest";
import { readFileSync } from "node:fs";
import { eph } from "./load.ts";
import { SIGNS, NAKSHATRAS } from "../src/index.ts";
import { ills } from "../src/books/marks.ts";
import { COURSES, cropsAt, ECLIPSE_MONTH, ECLIPSE_SIGN, GOODS, goodsAt, hornTilt, JUPITER_YEAR, LANES, SATURN_STAR, STORE, VENUS_STAR, WAR, worldSigns, type Omen } from "../src/books/samhita.ts";
const inBook = (lib: { chapters: { n: number; verses: { n: string }[] }[] }, v: string) => { const [c, n] = v.split(".").map(Number); return lib.chapters.some((x) => x.n === c && x.verses.some((y) => { const [a, b] = y.n.split("-").map((q) => parseInt(q)); return n >= a && n <= (b || a); })); };
const DELHI = { lat: 28.61, lon: 77.21 }, at = (y: number, m: number, d: number, h = 0) => Date.UTC(y, m - 1, d, h), day = (o: Omen) => new Date(o.when).toISOString().slice(0, 10);
let year: Omen[];
beforeAll(async () => { year = await worldSigns(eph, at(2027, 1, 1), at(2028, 1, 1), DELHI); }, 60000);

test("every star and sign has its row, and no star is in two lanes or two courses", () => {
  const all27 = Array.from({ length: 27 }, (_, i) => i), flat = (l: number[][]) => l.flat().sort((a, b) => a - b);
  expect(flat(LANES.map((x) => x[2]))).toEqual(all27); expect(flat(COURSES.map((x) => x[1]))).toEqual(all27);
  expect(VENUS_STAR).toHaveLength(27); expect(SATURN_STAR).toHaveLength(27);
  for (const t of [ECLIPSE_MONTH, ECLIPSE_SIGN, JUPITER_YEAR, GOODS, STORE]) expect(t).toHaveLength(12);
  expect(Object.values(WAR).flatMap((x) => Object.keys(x!))).toHaveLength(20);
});
test("every verse named is in our copy of the book", () => {
  const lib = JSON.parse(readFileSync(new URL("../../../library/samhita.json", import.meta.url), "utf8")) as { chapters: { n: number; verses: { n: string }[] }[] }, rows = [...ECLIPSE_MONTH, ...ECLIPSE_SIGN, ...JUPITER_YEAR, ...VENUS_STAR, ...SATURN_STAR, ...Object.values(WAR).flatMap((x) => Object.values(x!))].map((r) => r![0]);
  expect([...new Set([...rows, ...STORE.map((s) => s[0]), ...year.map((o) => o.at)])].filter((v) => !inBook(lib, v))).toEqual([]);
});
test("what anyone may read holds no war, plague, famine or death", () => {
  const rows = [...ECLIPSE_MONTH, ...ECLIPSE_SIGN, ...JUPITER_YEAR, ...VENUS_STAR, ...SATURN_STAR, ...Object.values(WAR).flatMap((x) => Object.values(x!))].map((r) => r![1]);
  expect([...rows, ...year.map((o) => o.says)].filter((s) => /\b(war|wars|famine|plague|death|die|dies|kill|killed|slain|womb|women|caste|brahmin|shudra)\b/i.test(s))).toEqual([]);
  expect(ills).toBeTypeOf("function");
  expect(year.filter((o) => !o.says && !o.dark && !o.lands)).toEqual([]);
});
test("2027 over Delhi: the eclipses of 6 February and 2 August", () => {
  const e = year.filter((o) => o.kind === "eclipse"), feb = e.filter((o) => day(o) === "2027-02-06"), aug = e.filter((o) => day(o) === "2027-08-02");
  expect(feb.every((o) => o.here === false)).toBe(true); expect(aug.every((o) => o.here)).toBe(true);
  expect(feb.map((o) => o.at)).toEqual(expect.arrayContaining(["5.51", "5.62", "5.72"])); expect(aug.map((o) => o.at)).toEqual(expect.arrayContaining(["5.38", "5.48", "5.78"]));
  // The Moon's three faint eclipses of 2027 only touch the outer shadow, which the book does not count.
  expect(new Set(e.map(day)).size).toBe(2); expect(aug.find((o) => o.at === "5.78")!.also).toBe("Bhadrapada");
});
test("Jupiter's year: first seen in Pushya in August 2026 and in Purva Phalguni in September 2027", () => {
  expect(year.filter((o) => o.kind === "year").map((o) => [o.at, day(o).slice(0, 7)])).toEqual([["8.5", "2026-08"], ["8.7", "2027-09"]]);
});
test("Venus passes every star in turn, and Saturn goes back from Ashwini to Revati", () => {
  expect(year.filter((o) => o.sky.startsWith("Venus enters")).length).toBeGreaterThan(28);
  expect(year.filter((o) => o.kind === "star" && o.sky.startsWith("Saturn")).map((o) => o.sky)).toEqual(["Saturn is in Uttara Bhadrapada", "Saturn enters Revati", "Saturn enters Ashwini", "Saturn goes back into Revati"]);
});
test("the horns: nearly level in spring, upright in autumn, as they stand over India", () => {
  const h = year.filter((o) => o.kind === "horns"); expect(h.length).toBeGreaterThanOrEqual(12);
  expect(h.find((o) => day(o).startsWith("2027-05"))!.sky).toMatch(/level/); expect(h.find((o) => day(o).startsWith("2027-10"))!.sky).toMatch(/northern horn higher, by 9\d/);
  // Lit side down and straight below her: level. The Sun to her right (north) as one faces west: northern tip up.
  expect(Math.abs(hornTilt(eph, h[0].when / 864e5 + 2440587.5, DELHI))).toBeLessThan(1);
});
test("crops and goods by hand", () => {
  // 16 November 2027: Sun in Scorpio, Jupiter in Leo (10th), Venus in Scorpio or Sagittarius, Mercury behind him.
  const c = cropsAt(eph, at(2027, 11, 17)); expect(c.crop).toBe("summer"); expect(SIGNS[c.sign].en).toBe("Scorpio"); expect(c.for.map((x) => x.at)).toContain("39.2"); expect(c.against).toEqual([]);
  const g = goodsAt(eph, at(2027, 1, 2)); expect(g).toHaveLength(12); for (const x of g) expect(x.more.length + x.less.length).toBeGreaterThanOrEqual(4);
});
test("a year names real stars and nothing twice", () => {
  const key = year.map((o) => `${o.when}|${o.at}|${o.sky}`); expect(new Set(key).size).toBe(key.length);
  expect(year.every((o) => o.sky && !/undefined|NaN|  /.test(o.sky + o.says))).toBe(true); expect(NAKSHATRAS).toHaveLength(27);
  expect([...year].sort((a, b) => a.when - b.when).map((o) => o.when)).toEqual(year.map((o) => o.when));
});
