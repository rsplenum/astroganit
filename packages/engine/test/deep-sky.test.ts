/** Ayanamsas, houses, risings, parallax and planets' looks: against Swiss Ephemeris run as a black box, and against the same things worked a second way from their definitions. */
import { readFile } from "node:fs/promises";
import { beforeAll, describe, expect, test } from "vitest";
import fx from "./fixtures/deep-sky.json" with { type: "json" };
import more from "./fixtures/deep-sky-more.json" with { type: "json" };
import { eph } from "./load.ts";
import { cosd, diff, norm360, RAD, sep, sind, tand } from "../src/angle.ts";
import type { Body } from "../src/ephemeris.ts";
import { angles, nutation, sidereal, type Angles } from "../src/sky.ts";
import { ttFromUt } from "../src/time.ts";
import { AU, LongEphemeris } from "../src/deep/long-ephemeris.ts";
import { altAz, antiscia, AYANAMSAS, crossing, deepAyanamsa, harmonic, HOUSE_SYSTEMS, houseOf, houses, look, lots, midpoints, newMoonAfter, progress, sunDistance, toEclipticDeg, toEquator, topocentric, westernAspects, type HouseSystem } from "../src/deep/sky-deep.ts";

const long = new LongEphemeris((f) => readFile(new URL("../data/long/" + f, import.meta.url)));
const year = (jd: number) => 2000 + (jd - 2451545) / 365.25, turn = (c: number[]) => c.reduce((t, x, i) => t + norm360(c[(i + 1) % 12] - x), 0);
/** Angles from sidereal time alone, with the plain textbook formulas. */
const from = (ramc: number, eps: number, lat: number): Angles => ({ ramc, eps, dpsi: 0, mc: norm360(Math.atan2(sind(ramc), cosd(ramc) * cosd(eps)) / RAD), asc: norm360(Math.atan2(cosd(ramc), -(sind(ramc) * cosd(eps) + tand(lat) * sind(eps))) / RAD) });
/** Altitude of a degree of the ecliptic, and whether it is climbing. */
const height = (lon: number, a: Angles, lat: number) => { const e = toEquator(lon, 0, a.eps), h = a.ramc - e.ra; return { alt: Math.asin(sind(lat) * sind(e.dec) + cosd(lat) * cosd(e.dec) * cosd(h)) / RAD, up: sind(h) < 0 }; };
beforeAll(async () => { await eph.cover(2451540, 2451960); });

describe("ayanamsas", () => {
  const STARRY = ["trueChitra", "truePushya", "trueRevati", "trueMula", "galacticCentre"];
  test("those fixed by a date, from 7000 years ago to 1000 on", () => {
    const off: string[] = []; let n = 0;
    for (const r of fx.ayanamsas as unknown as Record<string, number>[]) for (const a of AYANAMSAS) if (a.id in r && !STARRY.includes(a.id) && a.rule && !/galactic|star/.test(a.group)) { n++; const gap = Math.abs(diff(deepAyanamsa(a.id, r.jdTT), r[a.id])) * 3600; if (gap > (year(r.jdTT) > -100 && year(r.jdTT) < 3100 ? 1.5 : 7)) off.push(`${a.id} ${Math.round(year(r.jdTT))} ${gap.toFixed(1)}`); }
    expect(off).toEqual([]); expect(n).toBeGreaterThan(200);
  });
  test("those tied to a star: as Swiss Ephemeris has them once the year's aberration, and nutation, are out of its figures", () => {
    for (const [jd, r] of Object.entries(more.ayanamsas as unknown as Record<string, Record<string, number[]>>)) for (const id of STARRY) {
      // First figure with aberration, as Swiss gives it by default: up to 20.5 arcseconds away. Second without.
      expect(Math.abs(diff(deepAyanamsa(id, +jd) + nutation(+jd).dpsi, r[id][1])) * 3600, `${id} ${jd}`).toBeLessThan(0.8);
      expect(Math.abs(diff(r[id][0], r[id][1])) * 3600).toBeLessThan(21);
    }
  });
});

describe("houses", () => {
  test("sixty skies between 64 south and 64 north, every system, as Swiss Ephemeris has them", () => {
    const off: string[] = []; let turned = 0;
    for (const h of fx.houses as any[]) for (const { id } of HOUSE_SYSTEMS) {
      const want: number[] | undefined = h.cusps[id]; if (!want) { if (id !== "whole") off.push("nothing for " + id); continue; }
      const got = houses(from(h.ramc, h.eps, h.lat), h.lat, id).cusps!, same = (w: (i: number) => number) => got.every((x, i) => Math.abs(diff(x, w(i))) < 1e-4);
      // In the tropics the midheaven can stand on the north side: Swiss then numbers the horizontal houses backward from the west. Ours keep the order of the signs, the first at the ascendant.
      if (!same((i) => want[i])) { if (id === "horizontal" && Math.abs(h.lat) < 23.5 && same((i) => want[(18 - i) % 12])) turned++; else off.push(`${id} ${h.lat.toFixed(1)} ${h.ramc.toFixed(0)}`); }
    }
    expect(off).toEqual([]); expect(turned).toBeLessThan(10);
  });
  test("inside the polar circles: the same where there is an answer, the rising degree and not the setting one", () => {
    let none = 0, flipped = 0;
    for (const h of more.polar as any[]) for (const [id, want] of Object.entries<number[]>(h.cusps)) {
      const a = from(h.ramc, h.eps, h.lat), o = houses(a, h.lat, id as HouseSystem);
      if (!o.cusps) { none++; expect(o.why).toBeTruthy(); continue; }
      if (sep(a.asc, h.asc) > 1) flipped++;
      o.cusps.forEach((x, i) => expect(Math.abs(diff(x, want[i])), `${id} ${h.lat} ${h.ramc}`).toBeLessThan(1e-3));
    }
    expect(none).toBeGreaterThan(10); expect(flipped).toBeGreaterThan(3);
  });
  test("everywhere on Earth: once round in order, the first at the degree that rises, opposite houses opposite", () => {
    const QUADRANT = ["placidus", "koch", "regiomontanus", "campanus", "porphyry", "alcabitius", "topocentric", "krusinski"];
    for (let lat = -88.5; lat < 89; lat += 3.7) for (let ramc = 1.3; ramc < 360; ramc += 11.9) for (const { id } of HOUSE_SYSTEMS) {
      const a = from(ramc, 23.44, lat), { cusps: c, why } = houses(a, lat, id, 24), at = `${id} ${lat.toFixed(1)} ${ramc.toFixed(1)}`;
      if (!c) { expect(why, at).toBeTruthy(); expect(Math.abs(lat), at).toBeGreaterThan(id === "topocentric" ? 65 : 66.5); continue; }
      expect(c.length).toBe(12); expect(turn(c), at).toBeCloseTo(360, 6);
      if (id !== "sripati" && id !== "horizontal") for (let i = 0; i < 6; i++) expect(Math.abs(diff(c[i + 6], c[i] + 180)), at).toBeLessThan(1e-6);
      if (QUADRANT.includes(id) || id === "equal") { const r = height(c[0], a, lat); expect(Math.abs(r.alt), at).toBeLessThan(1e-6); expect(r.up, at).toBe(true); }
      if (QUADRANT.includes(id)) expect(sep(c[9], a.mc), at).toBeLessThan(1e-6);
      if (["equal", "vehlow", "whole", "equalMc"].includes(id)) c.forEach((x, i) => expect(norm360(c[(i + 1) % 12] - x)).toBeCloseTo(30, 9));
      if (id === "whole") { const f = norm360(c[0] - 24) / 30; expect(Math.abs(f - Math.round(f))).toBeLessThan(1e-9); expect(houseOf(houses(a, lat, "equal").cusps![0], c)).toBe(1); }
      if (id === "vehlow") expect(norm360(houses(a, lat, "equal").cusps![0] - c[0])).toBeCloseTo(15, 9);
    }
  });
  test("Placidus from what it means: a third, and two thirds, of each degree's own day and night", () => {
    for (const lat of [-61, -34, -5, 13, 28.6, 52, 65.5]) for (let ramc = 4; ramc < 360; ramc += 23) {
      const a = from(ramc, 23.44, lat), c = houses(a, lat, "placidus").cusps!;
      for (const [n, k] of [[11, 1 / 3], [12, 2 / 3], [1, 1]] as const) { const e = toEquator(c[n - 1], 0, 23.44), day = Math.acos(-tand(lat) * tand(e.dec)) / RAD; expect(norm360(e.ra - ramc), `${lat} ${ramc} ${n}`).toBeCloseTo(day * k, 5); }
      for (const [n, k] of [[3, 1 / 3], [2, 2 / 3]] as const) { const e = toEquator(c[n - 1], 0, 23.44), night = 180 - Math.acos(-tand(lat) * tand(e.dec)) / RAD; expect(norm360(ramc + 180 - e.ra), `${lat} ${ramc} ${n}`).toBeCloseTo(night * k, 5); }
    }
  });
  test("no answer at the pole, nor by Placidus and Koch beyond the circles; the house of a degree", () => {
    for (const { id } of HOUSE_SYSTEMS) expect(houses(from(40, 23.44, 90), 90, id).cusps).toBeNull();
    for (const id of ["placidus", "koch"] as const) expect([houses(from(40, 23.44, 67), 67, id).cusps, houses(from(40, 23.44, -67), -67, id).cusps]).toEqual([null, null]);
    const c = houses(from(40, 23.44, 28), 28, "placidus").cusps!; c.forEach((x, i) => { expect(houseOf(x + 1e-6, c)).toBe(i + 1); expect(houseOf(x - 1e-6, c)).toBe(((i + 11) % 12) + 1); });
  });
});

describe("risings, settings and the view from the ground", () => {
  test("Sun, Moon and planets, 1852 to 2040, from 78 south to 70 north, as Swiss Ephemeris has them", async () => {
    const off: string[] = []; let none = 0;
    for (const [b, jd, lat, lon, rise, set] of more.rise as [Body, number, number, number, number | null, number | null][]) {
      await eph.cover(jd - 2, jd + 3);
      for (const [what, want] of [["rise", rise], ["set", set]] as const) {
        const got = crossing(eph, b, jd, { lat, lon }, what);
        if (got === null || want === null) { none++; if (got !== want) off.push(`${b} ${lat} ${what} ${got} ${want}`); continue; }
        // The Sun's and planets' own parallax (under 9 arcseconds) is left out, and a body that grazes the horizon near the poles turns that into seconds.
        if (Math.abs(got - want) * 86400 > (Math.abs(lat) > 62 ? 15 : 2)) off.push(`${b} ${lat} ${what} ${((got - want) * 86400).toFixed(1)}s`);
      }
    }
    expect(off).toEqual([]); expect(none).toBeGreaterThan(1);
  });
  test("at the moment found the altitude, worked from scratch, is the one asked for, and it is going the right way", async () => {
    await long.cover(2451540, 2451600);
    for (const b of ["sun", "moon", "venus", "saturn"] as const) for (const lat of [-52, -20, 0, 28.6, 49]) for (const alt of [-12, -0.5667, 0, 20, 35]) for (const what of ["rise", "set"] as const) {
      const s = { lat, lon: 40 }, t = crossing(eph, b, 2451560.3, s, what, alt); if (t === null) continue;
      const high = (x: number) => { const p = eph.at(b, ttFromUt(x)), n = nutation(ttFromUt(x)), e = toEquator(p.lon + n.dpsi, p.lat, angles(x, 0, 0).eps), geo = altAz(sidereal(x) + s.lon - e.ra, e.dec, lat).alt; return b === "moon" ? topocentric(long, b, x, s).alt : geo; };
      // The Moon from the ground also feels the Earth's flattening, which moves it by up to 11 arcseconds.
      expect(Math.abs(high(t) - alt), `${b} ${lat} ${alt} ${what}`).toBeLessThan(b === "moon" ? 0.004 : 3e-5);
      expect(high(t + 0.002) > high(t)).toBe(what === "rise"); expect(t).toBeGreaterThanOrEqual(2451560.3);
    }
  });
  test("no sunrise in the polar summer or winter", async () => {
    await eph.cover(2451700, 2451725); const jun = 2451716.5;
    expect([crossing(eph, "sun", jun, { lat: 78, lon: 15 }, "rise"), crossing(eph, "sun", jun, { lat: 78, lon: 15 }, "set"), crossing(eph, "sun", jun, { lat: -78, lon: 15 }, "rise")]).toEqual([null, null, null]);
    expect(crossing(eph, "sun", jun, { lat: 60, lon: 15 }, "rise")).not.toBeNull();
  });
  test("sixty views of Sun, Moon and Venus with parallax, as Swiss Ephemeris has them", async () => {
    const ROOM: Record<string, number> = { sun: 0.15, moon: 1.5, venus: 0.6 }, off: string[] = [];
    for (const r of fx.topo as any[]) { await long.cover(r.jdUT - 1, r.jdUT + 1); for (const b of ["sun", "moon", "venus"] as const) { const o = topocentric(long, b, r.jdUT, r), x = r[b], gaps = [diff(o.lon, x[0]), o.lat - x[1], diff(o.ra, x[3]) * cosd(o.dec), o.dec - x[4], diff(o.az, x[5]) * cosd(o.alt), o.alt - x[6]].map((g) => Math.abs(g) * 3600); if (Math.max(...gaps) > ROOM[b] || Math.abs(o.dist / AU / x[2] - 1) > 3e-5) off.push(`${b} ${r.jdUT} ${gaps.map((g) => g.toFixed(2)).join(" ")} ${o.dist / AU / x[2] - 1}`); } }
    expect(off).toEqual([]);
  }, 30000);
  test("how the planets look at eighty moments", async () => {
    // Widths here are by the equator; Swiss takes the mean radius, which is less for the flattened ones. Its figures are kept to a hundred-thousandth of a degree.
    const off: string[] = [], FLAT: Record<string, number> = { mars: 3396.2 / 3389.5, jupiter: 71492 / 69911, saturn: 60268 / 58232, uranus: 25559 / 25362, neptune: 24764 / 24622 };
    for (const r of fx.look as any[]) { await long.cover(r.jdUT - 1, r.jdUT + 1); for (const b of Object.keys(r).filter((k) => k !== "jdUT")) { const o = look(long, b as Body, r.jdUT), x = r[b] as number[];
      if (b !== "sun") { if (Math.abs(o.phaseAngle - x[0]) > 0.015 || Math.abs(o.lit - x[1]) > 1e-3 || Math.abs(o.elongation - x[2]) > 0.01) off.push(`${b} ${r.jdUT} phase`); if (!(b === "moon" && x[0] > 150) && Math.abs(o.magnitude! - x[4]) > 0.1) off.push(`${b} ${r.jdUT} magnitude ${o.magnitude} ${x[4]}`); }
      if (Math.abs(o.diameter / 3600 / (FLAT[b] ?? 1) - x[3]) > 1.1e-5 + x[3] * 0.0005) off.push(`${b} ${r.jdUT} size`); } }
    expect(off).toEqual([]);
  }, 30000);
  test("the short series for the Sun's distance against the long files, 1800 to 2200", async () => {
    for (let jd = 2378500; jd < 2524000; jd += 7919) { await long.cover(jd - 1, jd + 1); const d = long.at("sun", jd).dist; expect(Math.abs(sunDistance({ at: () => ({ dist: 0 }) } as any, jd) / d - 1)).toBeLessThan(1e-5); }
  });
});

describe("the smaller reckonings", () => {
  test("equator and ecliptic, there and back", () => { for (let l = 3; l < 360; l += 17) for (const b of [-60, -5, 0, 5, 60]) { const e = toEquator(l, b, 23.44), k = toEclipticDeg(e.ra, e.dec, 23.44); expect(sep(k.lon, l)).toBeLessThan(1e-9); expect(k.lat).toBeCloseTo(b, 9); } });
  test("the new moon of 6 January 2000, 18:14 UT, and the one after", async () => {
    await eph.cover(2451540, 2451620); const a = newMoonAfter(eph, 2451544.5), b = newMoonAfter(eph, a + 1);
    expect(Math.abs(a - (2451549.5 + (18 + 14 / 60) / 24)) * 1440).toBeLessThan(1); expect(b - a).toBeGreaterThan(29.2); expect(b - a).toBeLessThan(29.9);
    for (const t of [a, b]) expect(sep(eph.at("moon", ttFromUt(t)).lon, eph.at("sun", ttFromUt(t)).lon)).toBeLessThan(1e-3);
  });
  test("lots: Fortune from Sun to Moon by day and the other way by night, Spirit its mirror", () => {
    const p = { asc: 100, sun: 200, moon: 250, mercury: 190, venus: 230, mars: 10, jupiter: 80, saturn: 300, node: 40 }, of = (day: boolean, id: string) => lots(p, day).find((l) => l.id === id)!.lon;
    expect([of(true, "fortune"), of(false, "fortune"), of(true, "spirit"), of(false, "spirit")]).toEqual([150, 50, 50, 150]);
  });
  test("mirrors, harmonics, midpoints and aspects", () => {
    expect(antiscia({ a: 10 }).a).toEqual({ antiscion: 170, contra: 350 }); expect(harmonic({ a: 100 }, 5).a).toBe(140);
    const m = midpoints({ a: 350, b: 30, c: 100.5 }).find((x) => x.a === "a" && x.b === "b")!; expect(m.lon).toBeCloseTo(10, 9); expect(m.on).toEqual([expect.objectContaining({ point: "c", angle: 90 })]);
    const [x] = westernAspects({ sun: 10, mars: 128 }, { speeds: { sun: 1, mars: 0.5 } }); expect(x).toMatchObject({ aspect: "trine", applying: false }); expect(Math.abs(x.orb)).toBeCloseTo(2, 9);
  });
  test("a day for a year: thirty years on, the Sun thirty days on and every point carried by the same arc", () => {
    const birth = 2451560.3, a = angles(birth, 28.6, 77.2), g = progress(eph, birth, birth + 30 * 365.24219, a, 28.6);
    expect(g.jdUT - birth).toBeCloseTo(30, 9); expect(g.arc).toBeCloseTo(norm360(eph.at("sun", ttFromUt(birth + 30)).lon - eph.at("sun", ttFromUt(birth)).lon), 6);
    for (const k of ["moon", "mars"]) expect(norm360(g.directed[k] - eph.at(k as Body, ttFromUt(birth)).lon)).toBeCloseTo(g.arc, 6);
    expect(norm360(g.mc - (a.mc - a.dpsi))).toBeCloseTo(g.arc, 6);
    // Beyond the polar circle too the ascendant is the degree that climbs.
    for (let h = 0; h < 24; h += 1.5) { const n = angles(birth + h / 24, 74, 20), x = progress(eph, birth + h / 24, birth + 9000, n, 74), mc = norm360(x.mc + n.dpsi), sky = { ...n, ramc: toEquator(mc, 0, n.eps).ra }; expect(height(norm360(x.asc + n.dpsi), sky, 74).up, String(h)).toBe(true); }
  });
});
