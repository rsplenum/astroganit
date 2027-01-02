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
  expect(feb.map((o) => o.at)).toEqual(expect.arrayContaining(["5.51", "5.62", "5.71"])); expect(aug.map((o) => o.at)).toEqual(expect.arrayContaining(["5.38", "5.77"]));
  // Delhi sees a sixth of the Sun covered in August, so what is said of a total eclipse is not said here.
  expect(aug.some((o) => o.at === "5.48")).toBe(false);
  // The Moon's three faint eclipses of 2027 only touch the outer shadow, which the book does not count.
  expect(new Set(e.map(day)).size).toBe(2); expect(aug.find((o) => o.at === "5.77")!.also).toBe("Shravana"); expect(feb.find((o) => o.at === "5.71")!.also).toBe("Magha");
});
test("Jupiter's year: first seen in Pushya in August 2026 and in Purva Phalguni in September 2027", () => {
  expect(year.filter((o) => o.kind === "year" && o.at !== "8.16").map((o) => [o.at, day(o).slice(0, 7)])).toEqual([["8.5", "2026-08"], ["8.7", "2027-09"]]);
});
test("Venus passes every star in turn, and Saturn goes back from Ashwini to Revati", () => {
  expect(year.filter((o) => o.sky.startsWith("Venus enters")).length).toBeGreaterThan(28);
  expect(year.filter((o) => o.kind === "star" && o.sky.startsWith("Saturn")).map((o) => o.sky)).toEqual(["Saturn is in Uttara Bhadrapada", "Saturn enters Revati", "Saturn enters Ashwini", "Saturn goes back into Revati"]);
});
test("the horns: nearly level in spring, leaning far over in autumn, as they stand over India; upright over London", async () => {
  const h = year.filter((o) => o.kind === "horns"), lean = (l: Omen[], m: string) => +(/(\d+)°/.exec(l.find((o) => day(o).startsWith(m))!.sky)?.[1] ?? 0); expect(h.length).toBeGreaterThanOrEqual(12);
  expect(lean(h, "2027-05")).toBeLessThan(5); expect(lean(h, "2027-10")).toBeGreaterThan(60); expect(Math.abs(hornTilt(eph, h[0].when / 864e5 + 2440587.5, DELHI))).toBeLessThan(1);
  const london = (await worldSigns(eph, at(2027, 9, 25), at(2027, 10, 15), { lat: 51.5, lon: -0.12 })).filter((o) => o.kind === "horns"); expect(london.map((o) => o.at)).toEqual(["4.11"]); expect(london[0].sky).toMatch(/upright/);
  // A window of one day round a sighting finds it.
  const one = h[3].when; expect((await worldSigns(eph, one - 432e5, one + 432e5, DELHI)).some((o) => o.kind === "horns" && Math.abs(o.when - one) < 6e4)).toBe(true);
});
test("Jupiter in Vishakha while Saturn is in Krittika, spring of 2030 (10.19)", async () => {
  const l = (await worldSigns(eph, at(2030, 1, 1), at(2030, 12, 31), DELHI)).filter((o) => o.at === "10.19"); expect(l[0].sky).toMatch(/Vishakha while Saturn is in Krittika/); expect(day(l[0]).slice(0, 7)).toBe("2030-03");
  const two = (await worldSigns(eph, at(2020, 1, 1), at(2020, 12, 31), DELHI)).filter((o) => o.at === "10.19"); expect(two.map((o) => day(o).slice(0, 7))).toEqual(["2020-03", "2020-10"]); // he goes back out of the star in between
});
test("the Moon over Venus, 26 March 2031 and 26 April 2033, seen from Delhi", async () => {
  for (const [y, m] of [[2031, 3], [2033, 4]]) { const l = (await worldSigns(eph, at(y, m, 20), at(y, m, 30), DELHI)).filter((o) => o.kind === "cover" && o.planets.includes("Ve")); expect(l.map((o) => [o.at, day(o).slice(8), o.here])).toEqual([["4.22", "26", true]]); }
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
