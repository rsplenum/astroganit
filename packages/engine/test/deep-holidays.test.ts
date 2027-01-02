import { expect, test } from "vitest";
import { easter, holidays } from "../src/deep/holidays.ts";
import { eph } from "./load.ts";

test("Easter Sunday", () => {
  for (const [y, m, d] of [[1818, 3, 22], [1943, 4, 25], [2000, 4, 23], [2008, 3, 23], [2024, 3, 31], [2025, 4, 20], [2026, 4, 5], [2027, 3, 28], [2038, 4, 25]]) expect(easter(y)).toEqual({ year: y, month: m, day: d });
});
// As India kept them, by the sight of the Moon. None may be off by more than the one day a cloud can make.
const KEPT: [string, string[]][] = [
  ["eid-al-fitr", ["2018-06-16", "2019-06-05", "2020-05-25", "2021-05-14", "2022-05-03", "2023-04-22", "2024-04-11", "2025-03-31"]],
  ["eid-al-adha", ["2018-08-22", "2019-08-12", "2020-08-01", "2021-07-21", "2022-07-10", "2023-06-29", "2024-06-17", "2025-06-07"]],
  ["ashura", ["2018-09-21", "2019-09-10", "2020-08-30", "2021-08-20", "2022-08-09", "2023-07-29", "2024-07-17", "2025-07-06"]],
  ["mawlid", ["2018-11-21", "2019-11-10", "2020-10-30", "2021-10-19", "2022-10-09", "2023-09-28", "2024-09-16", "2025-09-05"]],
];
test("the Islamic days as India kept them, 2018 to 2025", async () => {
  const off: string[] = []; let same = 0;
  for (const [id, days] of KEPT) for (const want of days) {
    const h = (await holidays(eph, Number(want.slice(0, 4)), { lat: 28.6, lon: 77.2 }, true)).find((x) => x.id === id)!, got = Date.UTC(h.date.year, h.date.month - 1, h.date.day), by = Math.round((got - Date.parse(want)) / 864e5);
    if (by) off.push(`${id} ${want} ${by}`); else same++;
  }
  expect(off.filter((x) => !/ (1|-1)$/.test(x))).toEqual([]);
  expect(same).toBeGreaterThan(30);
});
test("the nation's days are kept in India alone", async () => {
  const here = await holidays(eph, 2027, { lat: 28.6, lon: 77.2 }, true), there = await holidays(eph, 2027, { lat: 27.7, lon: 85.3 }, false);
  expect(here.filter((h) => h.nation).map((h) => h.id)).toEqual(["republic-day", "ambedkar-jayanti", "independence-day", "gandhi-jayanti"]);
  expect(there.some((h) => h.nation)).toBe(false);
  expect(here.length).toBe(12);
});
