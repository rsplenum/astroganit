import { expect, test } from "vitest";
import { panchang } from "../src/index.ts";
import { eph } from "./load.ts";

const at = (ms: number) => new Date(ms + 19800e3).toISOString().slice(8, 16).replace("T", " ");
const near = (ms: number, want: string) => expect(Math.abs(ms - Date.parse(`2027-01-${want.replace(" ", "T")}:00+05:30`)), `${at(ms)} against ${want}`).toBeLessThan(90e3);

// Drik Panchang's own page for New Delhi, 1 January 2027, read on that day.
test("the hours the South keeps agree with a published almanac", async () => {
  const p = (await panchang(eph, { year: 2027, month: 1, day: 1 }, 28.6355, 77.2244, "Asia/Kolkata"))!;
  expect(p.durmuhurta).toHaveLength(2); near(p.durmuhurta[0].start, "01 09:18"); near(p.durmuhurta[0].end, "01 10:00"); near(p.durmuhurta[1].start, "01 12:45"); near(p.durmuhurta[1].end, "01 13:27");
  near(p.amrita[0].start, "01 10:45"); near(p.amrita[0].end, "01 12:26");
  expect(p.varjyam).toHaveLength(1); near(p.varjyam[0].start, "01 23:31"); near(p.varjyam[0].end, "02 01:14");
  expect(p.gowri.map((x) => x.name).join(" ")).toBe("Sugam Soram Uthi Visham Amirdha Rogam Laabam Dhanam Rogam Laabam Dhanam Sugam Soram Uthi Visham Amirdha");
  near(p.gowri[3].start, "01 11:07"); near(p.gowri[8].end, "01 19:18");
});

// The weekly table printed on epanchang.com, Sunday first.
const TABLE = `Uthi Amirdha Rogam Laabam Dhanam Sugam Soram Visham / Dhanam Sugam Soram Visham Uthi Amirdha Rogam Laabam
Amirdha Visham Rogam Laabam Dhanam Sugam Soram Uthi / Sugam Soram Uthi Amirdha Visham Rogam Laabam Dhanam
Rogam Laabam Dhanam Sugam Soram Uthi Visham Amirdha / Soram Uthi Visham Amirdha Rogam Laabam Dhanam Sugam
Laabam Dhanam Sugam Soram Visham Uthi Amirdha Rogam / Uthi Amirdha Rogam Laabam Dhanam Sugam Soram Visham
Dhanam Sugam Soram Uthi Amirdha Visham Rogam Laabam / Amirdha Visham Rogam Laabam Dhanam Sugam Soram Uthi
Sugam Soram Uthi Visham Amirdha Rogam Laabam Dhanam / Rogam Laabam Dhanam Sugam Soram Uthi Visham Amirdha
Soram Uthi Visham Amirdha Rogam Laabam Dhanam Sugam / Laabam Dhanam Sugam Soram Uthi Visham Amirdha Rogam`.split("\n").map((x) => x.replace(" / ", " "));
test("Gowri follows the printed table on every weekday", async () => {
  for (let d = 3; d < 10; d++) { const p = (await panchang(eph, { year: 2027, month: 1, day: d }, 13.0878, 80.2785, "Asia/Kolkata"))!; expect(p.gowri.map((x) => x.name).join(" "), `weekday ${p.weekday}`).toBe(TABLE[p.weekday]); }
});
