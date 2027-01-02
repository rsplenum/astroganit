import { expect, test, beforeAll } from "vitest";
import swiss from "./fixtures/swiss.json" with { type: "json" };
import { eph } from "./load.ts";
import { FIRST_JD, LAST_JD, type Body } from "../src/ephemeris.ts";
import { angles, ayanamsa, meanNode, placidus, riseSet, type Ayanamsa } from "../src/sky.ts";
import { ttFromUt } from "../src/time.ts";
import { norm360, sep } from "../src/angle.ts";

const rows = swiss.rows as any[];
beforeAll(() => eph.cover(FIRST_JD + 41, LAST_JD - 41));

/** Largest error in arcseconds over all fixture rows. */
function worstOf(list: any[], f: (r: any) => [number, number]) {
  return Math.max(...list.map((r) => { const [a, b] = f(r); return sep(a, b) * 3600; }));
}
const worst = (f: (r: any) => [number, number]) => worstOf(rows, f);
const report: Record<string, number> = {};

test("the outside reference is the one meant", () => {
  expect(rows.length).toBe(240);
  expect(swiss.by).toContain("Swiss Ephemeris");
});

// Same instant in TT, so the two Delta-T models are not what is being compared.
const tt = (r: any) => r.jdUT + r.dT / 86400;
for (const b of ["sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn", "uranus", "neptune", "pluto"] as Body[]) {
  test(`${b}: sidereal longitude, latitude and speed agree with Swiss Ephemeris`, () => {
    const lon = worst((r) => [eph.at(b, tt(r)).lon - ayanamsa("lahiri", tt(r)), r[b][0]]);
    const lat = worst((r) => [eph.at(b, tt(r)).lat, r[b][1]]);
    const speed = Math.max(...rows.map((r) => Math.abs(eph.at(b, tt(r)).speed - r[b][2]))) * 3600;
    report[b] = +lon.toFixed(3);
    // Outer planets: DE440 itself differs from the older JPL file behind the reference by half an arcsecond.
    expect(lon).toBeLessThan(["uranus", "neptune", "pluto"].includes(b) ? 0.8 : 0.3);
    expect(lat).toBeLessThan(0.3);
    expect(speed).toBeLessThan(1);
  });
}
test("lunar nodes", () => {
  const t = worst((r) => [eph.trueNode(tt(r)) - ayanamsa("lahiri", tt(r)), r.trueNode]);
  const m = worst((r) => [meanNode(tt(r)) - ayanamsa("lahiri", tt(r)), r.meanNode]);
  report.trueNode = +t.toFixed(2); report.meanNode = +m.toFixed(2);
  expect(t).toBeLessThan(20);
  expect(m).toBeLessThan(3);
});
test("ayanamsas", () => {
  for (const k of ["lahiri", "raman", "kp", "yukteshwar", "faganBradley", "trueChitra", "truePushya"] as Ayanamsa[]) {
    report["ay " + k] = +worst((r) => [ayanamsa(k, tt(r)), r.ay[k]]).toFixed(3);
  }
  expect(report["ay lahiri"]).toBeLessThan(0.2);
  for (const k of ["raman", "kp", "yukteshwar", "faganBradley"]) expect(report["ay " + k]).toBeLessThan(1);
  // The reference lets the star wobble with yearly aberration (20.5"); ours holds it still.
  for (const k of ["trueChitra", "truePushya"]) expect(report["ay " + k]).toBeLessThan(25);
});
test("ascendant, midheaven and Placidus cusps", () => {
  // Past 2050 the Earth's rotation is a forecast; the two forecasts part by an arcsecond or two (more far north).
  const now = rows.filter((r) => r.jdUT < 2469807);
  expect(now.length).toBeGreaterThan(150);
  const side = (r: any, x: number) => { const a = angles(r.jdUT, r.lat, r.lon); return norm360(x - a.dpsi - ayanamsa("lahiri", ttFromUt(r.jdUT))); };
  report.asc = +worstOf(now, (r) => [side(r, angles(r.jdUT, r.lat, r.lon).asc), r.asc]).toFixed(2);
  report.mc = +worstOf(now, (r) => [side(r, angles(r.jdUT, r.lat, r.lon).mc), r.mc]).toFixed(2);
  report.cusps = Math.max(...Array.from({ length: 12 }, (_, i) => worstOf(now, (r) => [side(r, placidus(angles(r.jdUT, r.lat, r.lon), r.lat)![i]), r.placidus[i]])));
  expect(report.asc).toBeLessThan(0.5);
  expect(report.mc).toBeLessThan(0.5);
  expect(report.cusps).toBeLessThan(1);
});
test("sunrise, sunset and moonrise", () => {
  const w = (tag: string, body: "sun" | "moon", what: "rise" | "set", rule: "limb" | "centre") =>
    Math.max(...rows.map((r) => Math.abs((riseSet(eph, body, r.jdUT, r.lat, r.lon, what, rule) ?? NaN) - r[tag]) * 86400));
  report["sunrise s"] = +w("rise_limb", "sun", "rise", "limb").toFixed(1);
  report["sunset s"] = +w("set_limb", "sun", "set", "limb").toFixed(1);
  report["sunrise centre s"] = +w("rise_centre", "sun", "rise", "centre").toFixed(1);
  report["moonrise s"] = +w("moonrise", "moon", "rise", "limb").toFixed(1);
  console.log(report);
  expect(report["sunrise s"]).toBeLessThan(30);
  expect(report["sunset s"]).toBeLessThan(30);
  expect(report["sunrise centre s"]).toBeLessThan(10);
  expect(report["moonrise s"]).toBeLessThan(60);
});

test("the degree that rises always follows the midheaven within half a circle, to the poles", () => {
  const off: string[] = []; let n = 0;
  for (let lat = -89; lat <= 89; lat += 2) for (let h = 0; h < 24; h += 0.5) { const a = angles(2451545 + h / 24, lat, 0), up = norm360(a.asc - a.mc); n++; if (!(up >= 0 && up < 180)) off.push(`${lat} ${h}`); }
  expect(n).toBe(4320); expect(off).toEqual([]);
});
