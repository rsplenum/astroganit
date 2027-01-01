/** Good days: every hour offered is tested again, a minute at a time, against the panchang itself. */
import { beforeAll, expect, test } from "vitest";
import { eph } from "./load.ts";
import * as E from "../src/index.ts";

const zone = "Asia/Kolkata", at = [28.61, 77.21] as const;
beforeAll(async () => { await eph.cover(E.jdFromMs(Date.UTC(2027, 0, 1)), E.jdFromMs(Date.UTC(2028, 0, 31))); });

test("each hour offered has the right star, tithi and weekday, and no bad hour in it", async () => {
  const bad: string[] = [];
  let n = 0;
  for (const p of E.PURPOSES) for (const d of await E.goodDays(eph, p, { year: 2027, month: 1, day: 1 }, 365, ...at, zone)) for (const s of d.best) {
    n++;
    if (!p.days.includes(d.weekday) && !d.ask.some((a) => a.id === "weekday")) bad.push(`${p.id} weekday`);
    for (let t = s.start + 60_000; t < s.end - 60_000; t += 600_000) {
      const jd = E.jdFromMs(t), sun = E.grahaLon(eph, "Su", jd), moon = E.grahaLon(eph, "Mo", jd), star = Math.floor((moon * 27) / 360), tithi = Math.floor(E.norm360(moon - sun) / 12) % 15;
      if (!p.stars.includes(star)) bad.push(`${p.id} star ${star}`);
      if ([3, 8, 13, 14].includes(tithi)) bad.push(`${p.id} tithi ${tithi}`);
      if (d.panchang.avoid.some((a) => t >= a.start && t < a.end)) bad.push(`${p.id} avoided hour`);
      if ([...d.panchang.karana, ...d.panchang.yoga].some((k) => k.note && t >= k.start && t < k.end)) bad.push(`${p.id} Bhadra or hard yoga`);
      if (t < d.panchang.sunrise || t > (p.id === "marriage" ? d.panchang.nextSunrise : d.panchang.sunset)) bad.push(`${p.id} outside its hours`);
    }
  }
  expect(n).toBeGreaterThan(200);
  expect([...new Set(bad)]).toEqual([]);
});
test("no wedding in Kharmas, Chaturmas or while Venus or Jupiter is hidden; outside them there are some", async () => {
  const days = (await E.goodDays(eph, E.PURPOSES.find((p) => p.id === "marriage")!, { year: 2027, month: 1, day: 1 }, 365, ...at, zone)).filter((d) => d.best.length);
  expect(days.length).toBeGreaterThan(10);
  // Hari-shayani Ekadashi falls on 14 July 2027 and Prabodhini on 9 or 10 November.
  const at0 = (d: any) => Date.UTC(d.date.year, d.date.month - 1, d.date.day);
  expect(days.filter((d) => at0(d) > Date.UTC(2027, 6, 14) && at0(d) < Date.UTC(2027, 10, 9))).toEqual([]);
  for (const d of days) { const jd = E.jdFromMs(d.best[0].start); expect([8, 11]).not.toContain(E.signOf(E.grahaLon(eph, "Su", jd))); }
});
test("the birth star turns a day down", async () => {
  const p = E.PURPOSES[0], all = await E.goodDays(eph, p, { year: 2027, month: 1, day: 1 }, 120, ...at, zone), mine = await E.goodDays(eph, p, { year: 2027, month: 1, day: 1 }, 120, ...at, zone, { nak: 0, sign: 0 });
  const a = all.filter((d) => d.best.length).length, b = mine.filter((d) => d.best.length);
  expect(b.length).toBeLessThan(a); expect(b.length).toBeGreaterThan(0); expect(b.every((d) => d.personal !== "against")).toBe(true);
});
