import { expect, test } from "vitest";
import { eph } from "./load.ts";
import { ANANDA, anandaOf, anandas, DAY_RULES, dayNames } from "../src/daynames.ts";
import { PURPOSES } from "../src/muhurta.ts";
import { panchang } from "../src/panchang.ts";

const DELHI = [28.6139, 77.209, "Asia/Kolkata"] as const, day = (ms: number) => new Date(ms + 330 * 60_000).toISOString().slice(0, 16).replace("T", " ");
async function year(y: number, each: (date: string, p: NonNullable<Awaited<ReturnType<typeof panchang>>>) => void) { for (let t = Date.UTC(y, 0, 1); t < Date.UTC(y + 1, 0, 1); t += 864e5) { const d = new Date(t), p = (await panchang(eph, { year: y, month: d.getUTCMonth() + 1, day: d.getUTCDate() }, ...DELHI))!; each(d.toISOString().slice(0, 10), p); } }

test("Ananda's twenty-eight: the book's own example and its table", () => {
  expect(ANANDA[anandaOf(0, 21)].name).toBe("Gada"); // 1.25: Sunday with Shravana is the twenty-third, Gada
  for (const [d, star, name] of [[0, 0, "Ananda"], [1, 4, "Ananda"], [2, 8, "Ananda"], [3, 12, "Ananda"], [4, 16, "Ananda"], [5, 20, "Ananda"], [6, 23, "Ananda"], [0, 1, "Kaladanda"], [3, 13, "Kaladanda"], [5, 27, "Kaladanda"], [1, 27, "Kana"], [0, 16, "Mrityu"], [6, 12, "Mrityu"], [0, 18, "Siddhi"], [3, 2, "Siddhi"], [0, 27, "Musala"]] as const) expect([d, star, ANANDA[anandaOf(d, star)].name]).toEqual([d, star, name]);
  // 1.30 gives four of them again in another way: from seven stars, four in a row are Utpata, Mrityu, Kana and Siddhi.
  const order = Array.from({ length: 28 }, (_, i) => (i < 21 ? i : i === 21 ? 27 : i - 1)); [15, 19, 22, 26, 3, 7, 11].forEach((star, d) => ["Utpata", "Mrityu", "Kana", "Siddhi"].forEach((name, k) => expect(ANANDA[anandaOf(d, order[(order.indexOf(star) + k) % 28])].name).toBe(name)));
  expect(ANANDA.filter((x) => x.spoilt !== 0).length).toBe(13);
});
test("rules agree with each other", () => {
  DAY_RULES.amrita.forEach(([star], d) => expect(DAY_RULES.sarvartha[d]).toContain(star)); // each best pair is also in the wider list
  DAY_RULES.krakacha.forEach((t, d) => expect(t + d + 1).toBe(13));
  DAY_RULES.yamaghanta.forEach((star, d) => expect(DAY_RULES.sarvartha[d]).not.toContain(star));
});
/** Every time of one name in a year over Delhi, as month-day hour:minute. */
async function all(y: number, id: string) { const s = new Map<number, string>(); await year(y, (_, p) => { for (const x of dayNames(eph, p)) if (x.id === id) s.set(x.start, `${day(x.start).slice(5)} > ${day(x.end).slice(5)}`); }); return [...s.values()]; }
const near = (a: string, b: string) => { const ms = (t: string) => Date.parse(`2027-${t.replace(" ", "T")}Z`), [p, q] = a.split(" > ").map(ms), [r, s] = b.split(" > ").map(ms); return Math.max(Math.abs(p - r), Math.abs(q - s)) / 60_000; };
test("Guru Pushya of 2026 as published for Delhi", async () => {
  const got = await all(2026, "guru-pushya"); expect(got.length).toBe(3);
  ["04-23 20:57 > 04-24 05:47", "05-21 05:27 > 05-22 02:49", "06-18 05:23 > 06-18 11:32"].forEach((want, i) => expect(near(got[i], want)).toBeLessThanOrEqual(1));
}, 60_000);
test("Panchaka of 2027 as published, turned from Pacific time to Indian", async () => {
  const got = (await all(2027, "panchaka")).slice(0, 13); // the fourteenth runs into 2028
  ["01-11 04:34 > 01-15 23:51", "02-07 10:36 > 02-12 05:42", "03-06 17:34 > 03-11 11:19", "04-03 01:32 > 04-07 18:25", "04-30 09:53 > 05-05 03:14", "05-27 17:49 > 06-01 12:49", "06-24 00:50 > 06-28 21:48", "07-21 07:04 > 07-26 05:13", "08-17 13:04 > 08-22 11:10", "09-13 19:33 > 09-18 16:47", "10-11 02:55 > 10-15 23:29", "11-07 10:59 > 11-12 07:55", "12-04 19:07 > 12-09 17:27"].forEach((want, i) => expect([want, near(got[i], want) <= 1]).toEqual([want, true]));
}, 60_000);
test("a whole year over Delhi: every time touches its day, and Ananda's twenty-eight fill it", async () => {
  await year(2027, (_, p) => {
    for (const x of dayNames(eph, p)) { expect(x.end).toBeGreaterThan(x.start); expect(x.end).toBeGreaterThan(p.sunrise); expect(x.start).toBeLessThan(p.nextSunrise); }
    const l = anandas(eph, p); expect(Math.abs(l[0].start - p.sunrise)).toBeLessThan(61_000); expect(Math.abs(l.at(-1)!.end - p.nextSunrise)).toBeLessThan(61_000); l.slice(1).forEach((x, i) => expect(Math.abs(x.start - l[i].end)).toBeLessThan(61_000));
  });
}, 60_000);
test("the spoiling tithi: Thursday with Pushya on the ninth is not called good", async () => {
  let n = 0; for (let y = 2020; y < 2034 && !n; y++) await year(y, (_, p) => { for (const x of dayNames(eph, p)) if (x.id === "guru-pushya" && x.kind === "some") { n++; expect(x.note).toContain("tithi 9"); expect(p.weekday).toBe(4); } }); expect(n).toBeGreaterThan(0);
}, 120_000);
test("good days: the 12th tithi is kept from journeys, and learning begins on the seven tithis of Muhurta Chintamani 5.38", () => {
  const of = (id: string) => PURPOSES.find((p) => p.id === id)!.tithis.map((t) => t + 1);
  expect(of("travel")).toEqual([2, 3, 5, 7, 10, 11, 13]); expect(of("study")).toEqual([2, 3, 5, 6, 10, 11, 12]); expect(of("marriage").filter((t) => [4, 9, 14, 15].includes(t))).toEqual([]);
});
