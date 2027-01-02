import { expect, test } from "vitest";
import { eph } from "./load.ts";
import { brings, CALLED, crossings, RIDES } from "../src/deep/sankranti.ts";
const delhi = { lat: 28.6139, lon: 77.209, zone: "Asia/Kolkata" };
test("the stars are shared out as the verses share them", () => {
  const l = CALLED.flatMap((c) => c[1] as readonly number[]).sort((a, b) => a - b); expect(l).toEqual([...Array(27).keys()]); expect(RIDES.length).toBe(11);
});
test("verse 18: three stars of travel, then comfort, aches, clothes, loss and money", () => {
  // Counted from the star before the crossing's own.
  const from = (k: number) => brings(5, (5 - 1 + k) % 27).says;
  expect([0, 2, 3, 8, 9, 11, 12, 17, 18, 20, 21, 26].map(from)).toEqual(["a journey", "a journey", "comfort", "comfort", "aches", "aches", "new clothes", "new clothes", "money spent", "money spent", "money", "money"]);
});
test("a year has twelve, in order, and each says one thing for each of its limbs", async () => {
  await eph.cover(2461300, 2461900); const l = await crossings(eph, delhi, 2027);
  expect(l.map((x) => x.sign)).toEqual([9, 10, 11, 0, 1, 2, 3, 4, 5, 6, 7, 8]);
  for (const x of l) { expect(x.at).toBeGreaterThan(Date.UTC(2026, 11, 31)); expect([15, 30, 45]).toContain(x.muhurtas); expect((x.at - x.moving) / 864e5).toBeGreaterThan(22); expect((x.at - x.moving) / 864e5).toBeLessThan(27); }
  expect(l.filter((x) => x.year !== undefined).map((x) => x.sign)).toEqual([3]);
  console.log(l.map((x) => [x.sign, new Date(x.at).toISOString(), x.weekday, x.star, x.karana, x.called.day, x.called.star, x.ride.mount, x.posture, x.muhurtas, new Date(x.moving).toISOString().slice(0, 10)].join(" ")).join("\n"));
});
