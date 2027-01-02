import { describe, expect, it } from "vitest";
import { GRAHAS, makeChart } from "../src/index.ts";
import { earthLines, earthSvg, signLines } from "../src/deep/earth.ts";
import { roads, roadsSvg } from "../src/deep/paths.ts";
import { eph } from "./load.ts";

const near = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180), ms = Date.UTC(1990, 3, 14, 0, 55), L = { rashi: Array(12).fill("Sign"), tag: Object.fromEntries(GRAHAS.map((g) => [g, g])) as never, when: () => "x" };
describe("the birth minute over the earth", () => {
  it("has each sign's first degree rising along its line, and the nodes rising, setting and overhead along theirs", async () => {
    await eph.cover(ms / 864e5 + 2440587.5 - 5, ms / 864e5 + 2440587.5 + 5); const c = makeChart(eph, ms, 18.52, 73.86), lines = earthLines(eph, c);
    for (const { sign, line } of signLines(c)) { expect(line.length).toBe(133); for (const [lon, lat] of [line[20], line[66], line[100]]) expect(near(makeChart(eph, ms, lat, lon).asc, sign * 30)).toBeLessThan(0.01); }
    for (const g of ["Ra", "Ke"] as const) {
      const l = lines.find((q) => q.graha === g)!; for (const [lon, lat] of [l.rises[30], l.rises[90]]) expect(near(makeChart(eph, ms, lat, lon).asc, c.p[g].lon)).toBeLessThan(0.01);
      for (const [lon, lat] of [l.sets[30], l.sets[90]]) expect(near(makeChart(eph, ms, lat, lon).asc + 180, c.p[g].lon)).toBeLessThan(0.01); expect(near(makeChart(eph, ms, 10, l.mc).mc, c.p[g].lon)).toBeLessThan(0.01);
    }
    // The Sun keeps to its road, so its rising line passes where the ascendant is its own place.
    const su = lines[0]; for (const [lon, lat] of [su.rises[40], su.rises[80]]) expect(near(makeChart(eph, ms, lat, lon).asc, c.p.Su.lon)).toBeLessThan(0.02);
    const d = earthSvg(lines, c, L); expect(d.svg).not.toContain("NaN"); expect(d.words.filter((w) => w.k === "sign").length).toBeGreaterThan(12);
  });
  it("draws the roads of a year and of twelve years, every mark on its road", async () => {
    const c = makeChart(eph, ms, 18.52, 73.86), from = Date.UTC(2027, 0, 2), one = await roads(eph, c, from, from + 366 * 864e5), twelve = await roads(eph, c, from, from + 12 * 365.25 * 864e5);
    expect(one.roads.map((r) => r.graha)).not.toContain("Mo"); expect(twelve.roads.map((r) => r.graha).sort()).toEqual(["Ju", "Ke", "Ra", "Sa"]);
    const hits = one.marks.filter((m) => m.kind === "contact" && m.point !== "As"); expect(hits.length).toBeGreaterThan(20);
    for (const m of hits) { const p = one.roads.find((r) => r.graha === m.graha)!.points, i = p.findIndex((q) => q[0] > m.ms), a = p[i - 1], b = p[i], at = a[1] + (((b[1] - a[1] + 540) % 360) - 180) * ((m.ms - a[0]) / (b[0] - a[0])); expect(near(at, c.p[m.point as "Su"].lon)).toBeLessThan(0.1); }
    for (const r of [one, twelve]) expect(roadsSvg(r, c, L).svg).not.toMatch(/NaN|undefined/);
  });
});
