import { expect, it } from "vitest";
import { eph } from "./load.ts";
import { norm360, sep } from "../src/angle.ts";
import { makeChart } from "../src/chart.ts";
import { FIGURES, figures, fullMoonNear } from "../src/deep/starman.ts";
import { jdFromMs, ttFromUt } from "../src/time.ts";
import { GRAHAS } from "../src/zodiac.ts";

it("every figure carries all 27 stars, each limb once", () => {
  for (const g of GRAHAS) { expect(FIGURES[g].reduce((s, l) => s + l.stars, 0), g).toBe(27); expect(new Set(FIGURES[g].map((l) => l.limb)).size, g).toBe(FIGURES[g].length); }
});
it("the count begins at the planet's star and the birth star is found", async () => {
  const ms = Date.UTC(1990, 3, 14, 0, 55), jd = jdFromMs(ms); await eph.cover(jd - 40, jd + 40);
  const c = makeChart(eph, ms, 18.52, 73.855), f = figures(c, 13); expect(f.length).toBe(9);
  for (const q of f) { const before = FIGURES[q.graha].slice(0, q.at).reduce((s, l) => s + l.stars, 0); expect((q.from + before + q.within) % 27).toBe(c.p.Mo.nak); expect(before + q.within + 1).toBe(q.n); expect(q.within).toBeLessThan(q.laid.stars); }
  // All stars in turn, for one planet: each limb is met exactly as often as it holds stars.
  const met = Array.from({ length: 27 }, (_, k) => figures({ ...c, p: { ...c.p, Mo: { ...c.p.Mo, nak: (c.p.Ve.nak + k) % 27 } } }, 0).find((q) => q.graha === "Ve")!.laid.limb); for (const l of FIGURES.Ve) expect(met.filter((m) => m === l.limb).length).toBe(l.stars);
});
it("the nearest full moon is full, and no further than half a month off", async () => {
  for (let k = 0; k < 40; k++) { const jd = 2447995.5 + k * 3.7; await eph.cover(jd - 40, jd + 40); const t = fullMoonNear(eph, jd), tt = ttFromUt(t); expect(sep(norm360(eph.at("moon", tt).lon - eph.at("sun", tt).lon), 180)).toBeLessThan(1e-4); expect(Math.abs(t - jd)).toBeLessThan(15.5); }
});
