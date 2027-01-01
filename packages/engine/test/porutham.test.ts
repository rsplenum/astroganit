/** The ten poruthams, the signs that rise, and the months each region keeps free of weddings. Expected answers were worked by hand from the printed rules. */
import { readFile } from "node:fs/promises";
import { beforeAll, expect, test } from "vitest";
import { eph } from "./load.ts";
import * as E from "../src/index.ts";

const star = (name: string, pada = 1) => E.starPlace(E.NAKSHATRAS.findIndex((n) => n.en === name), pada), ten = (groom: string, bride: string) => Object.fromEntries(E.poruthams(star(groom), star(bride)).map((x) => [x.id, x.answer]));
test("Rohini for the bride and Pushya for the groom: the fifth star from hers", () => {
  const all = E.poruthams(star("Pushya"), star("Rohini"));
  expect(all.find((x) => x.id === "mahendra")!.count).toBe(5);
  // The fifth is a hard count for health; Manushya with Deva agrees; neither a third, a long way off, nor of one cord; the two do not pierce.
  expect(ten("Pushya", "Rohini")).toMatchObject({ dina: "no", gana: "yes", mahendra: "no", dirgha: "no", rajju: "yes", vedha: "yes" });
});
test("Ashwini and Jyeshtha share the foot cord and pierce each other, whichever is the bride", () => {
  for (const [g, b] of [["Ashwini", "Jyeshtha"], ["Jyeshtha", "Ashwini"]]) expect(ten(g, b).vedha).toBe("no");
  expect(E.rajjuOf(star("Ashwini").nak)).toBe(E.rajjuOf(star("Jyeshtha").nak));
  expect(["no", "some"]).toContain(ten("Ashwini", "Jyeshtha").rajju);
});
test("every pair of stars gives ten answers, in one order, and the cords hold 6, 6, 6, 6 and 3 stars", () => {
  const ids = "dina gana mahendra dirgha yoni rasi lords vasya rajju vedha", bad: string[] = [];
  for (let g = 0; g < 27; g++) for (let b = 0; b < 27; b++) for (const p of [1, 4]) { const l = E.poruthams(E.starPlace(g, p), E.starPlace(b, 1)); if (l.map((x) => x.id).join(" ") !== ids || l.some((x) => !["yes", "some", "no"].includes(x.answer))) bad.push(`${g}-${b}`); }
  expect(bad).toEqual([]);
  expect([0, 1, 2, 3, 4].map((k) => E.NAKSHATRAS.filter((_, n) => E.rajjuOf(n) === k).length)).toEqual([6, 6, 6, 6, 3]);
});
test("the eight tests by star alone are the eight tests by chart", () => {
  const m = E.matchStars(star("Rohini"), star("Pushya"));
  expect(m.kootas.map((k) => k.got)).toEqual([0, 1, 1.5, 2, 0.5, 5, 7, 8]);
  expect(m.total).toBe(25);
});

const at = [13.088, 80.278] as const, zone = "Asia/Kolkata";
beforeAll(async () => { await eph.cover(E.jdFromMs(Date.UTC(2027, 0, 1)), E.jdFromMs(Date.UTC(2028, 0, 31))); await eph.cover(E.jdFromMs(Date.UTC(2019, 3, 1)), E.jdFromMs(Date.UTC(2020, 3, 1))); });
test("twelve signs rise between one sunrise and the next, each found again at its first and last second", () => {
  const from = Date.UTC(2027, 0, 15, 1, 0), l = E.rising(from, from + 86164e3, ...at);
  expect(new Set(l.map((r) => r.sign)).size).toBe(12);
  for (let i = 1; i < l.length; i++) { expect(l[i].start).toBe(l[i - 1].end); expect(l[i].sign).toBe((l[i - 1].sign + 1) % 12); }
  const mid = l[3]; expect(E.rising(mid.start + 2000, mid.end - 2000, ...at)).toHaveLength(1);
});
const wedding = E.PURPOSES.find((p) => p.id === "marriage")!, suns = (custom: E.Custom, y = 2027) => E.goodDays(eph, wedding, { year: y, month: 1, day: 1 }, 365, ...at, zone, undefined, custom).then((l) => new Set(l.filter((d) => d.best.length).map((d) => E.signOf(E.grahaLon(eph, "Su", E.jdFromMs(d.panchang.sunrise))))));
test("each region's own months stay empty", async () => {
  // Cancer, Virgo and Sagittarius are Aadi, Purattasi and Margazhi, or Karkidakam, Kanni and Dhanu.
  for (const c of ["tamil", "kerala"] as const) { const s = await suns(c); for (const x of [3, 5, 8]) expect(s.has(x), `${c} ${x}`).toBe(false); }
  const tamil = await suns("tamil"); expect(tamil.has(11)).toBe(true); expect(tamil.has(4)).toBe(true);
  const east = await suns("east"); for (const x of [4, 5, 6, 8, 11]) expect(east.has(x)).toBe(false); expect(east.has(3)).toBe(true);
});
test("Bengal: the months and the hours of the almanac of 1426", async () => {
  // The Bengali list for 2019-20 has dates from 24 July to 15 August 2019, none from then to 19 November, and every hour of it after dark.
  const l = (await E.goodDays(eph, wedding, { year: 2019, month: 4, day: 15 }, 330, 22.57, 88.36, zone, undefined, "east")).filter((d) => d.best.length), day = (d: any) => Date.UTC(d.date.year, d.date.month - 1, d.date.day);
  expect(l.some((d) => day(d) > Date.UTC(2019, 6, 20) && day(d) < Date.UTC(2019, 7, 16))).toBe(true);
  expect(l.filter((d) => day(d) > Date.UTC(2019, 7, 18) && day(d) < Date.UTC(2019, 10, 17))).toEqual([]);
  expect(l.every((d) => d.best.every((s) => s.start >= d.panchang.sunset && s.end <= d.panchang.nextSunrise))).toBe(true);
});
test("no printed wedding date of a region falls in a month we hold that region to keep free", async () => {
  const lists = JSON.parse(await readFile(new URL("./fixtures/weddings.json", import.meta.url), "utf8")), wrong: string[] = []; let n = 0;
  for (const c of ["north", "deccan", "tamil", "kerala", "east"] as const) for (const date of lists[c].dates as string[]) {
    const [year, month, day] = date.split("-").map(Number); await eph.cover(E.jdFromMs(Date.UTC(year, month - 1, day - 2)), E.jdFromMs(Date.UTC(year, month - 1, day + 3)));
    const [d] = await E.goodDays(eph, wedding, { year, month, day }, 1, ...at, zone, undefined, c); n++;
    if (d.closed.some((s) => s.id !== "jupiter" && s.id !== "venus")) wrong.push(`${c} ${date} ${JSON.stringify(d.closed)}`);
  }
  expect(n).toBeGreaterThan(225); expect(wrong).toEqual([]);
});
