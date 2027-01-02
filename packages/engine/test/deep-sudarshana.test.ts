import { describe, expect, it } from "vitest";
import { GRAHAS, makeChart } from "../src/index.ts";
import { sudarshanaWheel, sudarshanaYears } from "../src/deep/sudarshana.ts";
import { signSystem } from "../src/deep/sign-periods.ts";
import { eph } from "./load.ts";

const cast = async (ms: number, lat = 18.52, lon = 73.86) => { const jd = ms / 864e5 + 2440587.5; await eph.cover(jd - 40, jd + 40); return makeChart(eph, ms, lat, lon); };
describe("the Sudarshana wheel, Parashara 74", () => {
  it("puts every planet once in each ring, and the three starting points in the first house", async () => {
    for (let i = 0; i < 20; i++) {
      const c = await cast(Date.UTC(1950 + i * 3, i % 12, 3 + i, i, 11)), w = sudarshanaWheel(c);
      for (const f of ["As", "Mo", "Su"] as const) expect(w.houses.flatMap((h) => h.rings[f].planets).sort()).toEqual([...GRAHAS].sort());
      expect([w.houses[0].rings.As.sign, w.houses[0].rings.Mo.sign, w.houses[0].rings.Su.sign]).toEqual([c.ascSign, c.p.Mo.sign, c.p.Su.sign]);
      expect(w.applies).toBe(new Set([c.ascSign, c.p.Mo.sign, c.p.Su.sign]).size === 3);
      for (const h of w.houses) for (const r of Object.values(h.rings)) { expect(r.good.length + r.bad.length).toBeGreaterThan(0); expect(r.by).toBe(r.planets.length ? "there" : r.seen.length ? "looks" : "lord"); }
      // Verse 8: the Sun is good in the first house, and it is always in the first house of its own ring.
      expect(w.houses[0].rings.Su.good).toContain("Su");
    }
  });
  it("gives a year to each house, as the sign-period module does, and a month to each part", async () => {
    const c = await cast(Date.UTC(1990, 3, 14, 0, 55)), y = sudarshanaYears(c, Date.UTC(2027, 0, 2), 14);
    expect(y[0].age).toBe(36); expect(y[0].year.house).toBe(1); expect(y[1].year.house).toBe(2); expect(y[12].year.house).toBe(1); expect(y[3].months[0].house).toBe(4); expect(y[3].months[11].house).toBe(3);
    const own = signSystem("sudarshana").periods(c).find((p) => p.start <= Date.UTC(2027, 0, 2) && p.end > Date.UTC(2027, 0, 2))!; expect(own.sign).toBe((c.ascSign + y[0].year.house - 1) % 12);
    for (const k of y) { expect(k.months[0].start).toBe(k.year.start); expect(k.months[11].end).toBeCloseTo(k.year.end, -1); for (const q of [...k.year.good, ...k.year.bad]) expect(q.house).toBeGreaterThan(0); }
  });
});
