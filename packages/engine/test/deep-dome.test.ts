import { describe, expect, it } from "vitest";
import { makeChart, msFromJd, panchang } from "../src/index.ts";
import { dome, wind } from "../src/deep/dome.ts";
import { eph } from "./load.ts";

const PLACES = [[18.52, 73.86], [28.61, 77.21], [-33.87, 151.21], [51.5, -0.12]] as const;
describe("the sky over a place", () => {
  it("puts the ascendant on the eastern horizon and every sign of the road where the chart has it", async () => {
    for (const [lat, lon] of PLACES) for (const ms of [Date.UTC(1990, 3, 14, 0, 55), Date.UTC(2024, 10, 3, 14, 5)]) {
      await eph.cover(ms / 864e5 + 2440587.5 - 5, ms / 864e5 + 2440587.5 + 5); const c = makeChart(eph, ms, lat, lon), d = dome(eph, c.jdUT, lat, lon, c.ayan, { Ra: c.p.Ra.lon, Ke: c.p.Ke.lon });
      expect(d.asc.alt).toBeLessThan(0.6); expect(d.asc.alt).toBeGreaterThan(-0.1); expect(d.asc.az).toBeGreaterThan(30); expect(d.asc.az).toBeLessThan(150);
      // Houses 7 to 12 by degree from the ascendant are above ground, 1 to 6 below.
      for (const p of d.road) { const past = (p.lon - c.asc + 360) % 360; if (past > 5 && past < 175) expect(p.alt).toBeLessThan(1); if (past > 185 && past < 355) expect(p.alt).toBeGreaterThan(-1); }
      expect(Math.sign(d.planets[7].alt - 0.3)).toBe(-Math.sign(d.planets[8].alt - 0.3));
    }
  });
  it("agrees with the almanac on sunrise and sunset, and knows dawn from dusk", async () => {
    await eph.cover(2447990, 2448005); const p = panchang(eph, { year: 1990, month: 4, day: 14 }, 18.52, 73.86, "Asia/Kolkata") as unknown as { sunrise: number; sunset: number }, q = await p, at = (ms: number) => { const c = makeChart(eph, ms, 18.52, 73.86); return dome(eph, c.jdUT, 18.52, 73.86, c.ayan, { Ra: c.p.Ra.lon, Ke: c.p.Ke.lon }); };
    const noon = at((q.sunrise + q.sunset) / 2); expect(noon.light).toBe("day"); expect(Math.abs(msFromJd(noon.planets[0].rose!) - q.sunrise)).toBeLessThan(60e3); expect(Math.abs(msFromJd(noon.planets[0].sets!) - q.sunset)).toBeLessThan(60e3);
    expect(at(q.sunrise - 30 * 6e4).light).toBe("dawn"); expect(at(q.sunset + 30 * 6e4).light).toBe("dusk"); expect(at(q.sunset + 4 * 36e5).light).toBe("night");
    for (const g of noon.planets.slice(0, 7)) { expect(g.rose).toBeLessThanOrEqual(noon.planets[0].sets!); if (g.alt > 1) expect(g.sets! - g.rose!).toBeLessThan(1); }
  });
  it("finds the pole star due north at the height of the latitude", async () => {
    await eph.cover(2447990, 2448005); const c = makeChart(eph, Date.UTC(1990, 3, 14, 18), 28.61, 77.21), s = dome(eph, c.jdUT, 28.61, 77.21, c.ayan, { Ra: 0, Ke: 180 }).stars.find((x) => /Polaris/.test(x.star.western))!;
    expect(wind(s.az)).toBe("north"); expect(Math.abs(s.alt - 28.61)).toBeLessThan(1);
  });
});
