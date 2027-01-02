import { describe, expect, it } from "vitest";
import { makeChart } from "../src/index.ts";
import { illPlaced, riteBirths, WORSHIP } from "../src/deep/remedies.ts";
import { eph } from "./load.ts";

const at = async (ms: number, lat = 28.61, lon = 77.21) => { const jd = ms / 864e5 + 2440587.5; await eph.cover(jd - 40, jd + 40); const c = makeChart(eph, ms, lat, lon); return { c, here: riteBirths(eph, c).filter((r) => r.here).map((r) => r.id) }; };
describe("what the books prescribe", () => {
  it("has nine planets, and the mantra counts add up as the verse does", () => {
    // 84.19: seven, eleven, ten, nine, nineteen, sixteen, twenty-three, eighteen, seventeen thousand.
    expect(Object.values(WORSHIP).map((w) => w.thousands)).toEqual([7, 11, 10, 9, 19, 16, 23, 18, 17]); for (const w of Object.values(WORSHIP)) expect(Object.values(w).every(Boolean)).toBe(true);
  });
  it("finds the births the verses name", async () => {
    // The Sun eclipsed at Delhi on the morning of 24 October 1995 was a new moon too.
    expect((await at(Date.UTC(1995, 9, 24, 3, 0))).here).toEqual(expect.arrayContaining(["darsha", "grahana"]));
    // The same minute on the far side of the earth saw nothing of it.
    expect((await at(Date.UTC(1995, 9, 24, 3, 0), 40.7, -74)).here).not.toContain("grahana");
    // The Sun enters sidereal Capricorn on the night of 14 January 2027.
    expect((await at(Date.UTC(2027, 0, 14, 16, 0))).here).toContain("sankranti"); expect((await at(Date.UTC(2027, 0, 20, 16, 0))).here).not.toContain("sankranti");
  });
  it("marks few births at random, and never two knots of Mula at odds", async () => {
    let any = 0; for (let i = 0; i < 60; i++) { const { c, here } = await at(Date.UTC(1960 + i, (i * 5) % 12, 1 + ((i * 7) % 28), (i * 11) % 24, 17)); any += here.length; if (here.includes("abhukta-mula")) expect([17, 18]).toContain(c.p.Mo.nak); if (here.includes("darsha")) expect(here).not.toContain("chaturdashi"); expect(typeof illPlaced(c, "Ma")).toBe("boolean"); }
    expect(any).toBeGreaterThan(5); expect(any).toBeLessThan(45);
  });
});
