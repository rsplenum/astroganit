/**
 * Witnesses: NASA's Five Millennium Canons of Solar and Lunar Eclipses (Espenak and Meeus), every eclipse of 1950-2050 and three far stretches;
 * Swiss Ephemeris for what single places see. NASA prints whole seconds, four decimals of gamma and magnitude, whole degrees of height.
 */
import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { sep } from "../src/angle.ts";
import { aroundBirth, eclipses, eclipsesOn, localEclipse, type LunarEclipse, type SolarEclipse } from "../src/deep/eclipses.ts";
import { LongEphemeris, calendarFromJd, jdFromCalendar } from "../src/deep/long-ephemeris.ts";
import { topocentric } from "../src/deep/sky-deep.ts";
import { ttFromUt } from "../src/time.ts";
import { eph as everyday } from "./load.ts";

const fx = JSON.parse(readFileSync(new URL("./fixtures/deep-eclipses.json", import.meta.url), "utf8"));
const long = new LongEphemeris((f: string) => readFile(new URL("../data/long/" + f, import.meta.url)));
const LETTER: Record<string, string> = { total: "T", annular: "A", hybrid: "H", partial: "P", penumbral: "N" };
type Row = (number | string | null)[];
const spans: [number, number][] = [[1950, 2051], [0, 30], [1000, 1030], [2900, 2930]];

async function compare(kind: "solar" | "lunar", y0: number, y1: number, eph: any) {
  const a = jdFromCalendar(y0, 1, 1), b = jdFromCalendar(y1, 1, 1), off: string[] = [];
  await eph.cover(a - 45, b + 45);
  const mine = eclipses(eph, a, b, kind), rows: Row[] = fx[kind].filter((r: Row) => (r[0] as number) >= a && (r[0] as number) < b);
  if (mine.length !== rows.length) off.push(`${kind} ${y0}: ${mine.length} found, NASA has ${rows.length}`);
  for (const r of rows) {
    const e = mine.find((x) => Math.abs(x.jdTT - (r[0] as number)) < 1), at = `${kind} ${calendarFromJd(r[0] as number).year} ${r[0]}`;
    if (!e) { off.push(at + " missing"); continue; }
    const say = (what: string, got: number, want: number, room: number) => { if (!(Math.abs(got - want) <= room)) off.push(`${at} ${what} ${got} not ${want}`); };
    if (e.lunation !== r[2] || e.saros !== r[3] || LETTER[e.type] !== (r[4] as string)[0]) off.push(`${at} ${e.type} saros ${e.saros} lunation ${e.lunation}, NASA ${r.slice(2, 5)}`);
    say("gamma", e.gamma, r[5] as number, 0.0003);
    // Far back NASA took another Delta T and another tidal drag of the Moon; the hour is compared only where both use measured time.
    if (y0 === 1950) say("seconds", (e.jdTT - (r[0] as number)) * 86400, 0, kind === "solar" ? 1.3 : 14);
    if (e.kind === "solar") {
      say("magnitude", e.magnitude, r[6] as number, 0.0004);
      say("height", e.place.altitude, r[9] as number, 1);
      if (y0 === 1950 && e.central && e.place.altitude > 5) { say("latitude", e.place.lat, r[7] as number, 0.06); if (sep(e.place.lon, r[8] as number) > 0.12) off.push(at + " longitude " + e.place.lon); }
      if (y0 === 1950 && r[11] !== null && e.central) { say("duration", e.place.duration!, r[11] as number, 3); say("width", e.place.width!, r[10] as number, Math.max(1, 0.022 * (r[10] as number))); }
    } else {
      say("penumbral", e.penumbral, r[6] as number, 0.0006); say("umbral", e.magnitude, r[7] as number, 0.0006);
      say("minutes of penumbra", (e.p4 - e.p1) * 1440, r[8] as number, 1.2);
      if (r[9] !== null) say("minutes of umbra", (e.u4! - e.u1!) * 1440, r[9] as number, 0.3);
      if (r[10] !== null) say("minutes total", (e.u3! - e.u2!) * 1440, r[10] as number, 0.3);
    }
  }
  return off;
}

describe("eclipses against NASA's canon", () => {
  for (const [a, b] of spans) for (const kind of ["solar", "lunar"] as const) it(`${kind} ${a}-${b}, long files`, async () => expect(await compare(kind, a, b, long)).toEqual([]), 30000);
  it("lunar 1950-2050, everyday files", async () => expect(await compare("lunar", 1950, 2051, everyday)).toEqual([]), 30000);
  // The everyday files hold the Moon's distance to some 8 km, which decides the one shadow of the century under half a kilometre wide (3 October 1986, 0.2 seconds long): a ring by them, hybrid by NASA and the long files.
  it("solar 1950-2050, everyday files: all but one knife-edge", async () => expect(await compare("solar", 1950, 2051, everyday)).toEqual(["solar 1986 2446707.296007 annular saros 124 lunation -164, NASA -164,124,H"]), 30000);
});

describe("one place", () => {
  it("touches, size and height as Swiss Ephemeris has them at 60 places", async () => {
    const off: string[] = [];
    for (const r of fx.local) {
      const t = r.t[0], spot = { lat: r.lat, lon: r.lon };
      await long.cover(t - 40, t + 40);
      const e = eclipses(long, t - 2, t + 2, r.kind)[0], at = `${r.kind} ${t} ${r.lat.toFixed(1)} ${r.lon.toFixed(1)}`;
      if (!e) { off.push(at + " missing"); continue; }
      const l = localEclipse(long, e, spot), say = (what: string, got: number | null, want: number, room: number) => { if (got === null || Math.abs(got - want) > room) off.push(`${at} ${what} ${got} not ${want}`); };
      // The two programs foresee a slightly different Delta T: that share of a difference in clock time is taken off. Where Swiss gives no time the light must be down.
      const shift = (ttFromUt(t) - t) * 86400 - r.dT, body = r.kind === "solar" ? "sun" : "moon";
      const sec = (what: string, got: number | null, want: number, room: number) => { if (want) say(what + " seconds", got === null ? null : (got - want) * 86400 + shift, 0, room); else if (got !== null && topocentric(long, body, got, spot).alt > 0.3) off.push(`${at} ${what}: the light is up, Swiss has none`); };
      if (e.kind === "solar") {
        // Swiss takes one size of Moon (0.2725076) throughout; NASA, and we, a smaller one (0.272281) for totality: 1.0766 against 1.0776.
        // A slight eclipse grazes the edge, which stretches the same small difference in the discs' sizes into more seconds.
        const whole = l.best === l.maximum && l.altitude > 0, room = 2 / Math.sqrt(r.mag);
        sec("begin", l.begins, r.t[1], room); sec("end", l.ends, r.t[4], room);
        if (r.total !== (l.totalBegins !== null)) off.push(at + " totality"); else if (r.total) { sec("total begins", l.totalBegins, r.t[2], 4); sec("total ends", l.totalEnds, r.t[3], 4); }
        if (whole) { sec("best", l.best, r.t[0], 3); say("magnitude", l.magnitude, r.mag, r.total ? 0.001 : 0.0005); say("obscuration", l.obscuration, r.obs, 0.0005); say("altitude", l.altitude, r.alt, 0.02); if (sep(l.azimuth, r.az) > 0.02 / Math.cos(l.altitude / 57.3)) off.push(at + " azimuth"); }
        // Cut off by the horizon: ours ends with the last edge of the Sun, Swiss's while the disc still stands on it.
        else say("Sun's height at Swiss's moment", topocentric(long, "sun", r.t[0] + shift / 86400, spot).alt, -0.42, 0.42);
        if (!l.visible) off.push(at + " seen there, not here");
      } else {
        const up = topocentric(long, "moon", e.jdUT, spot).alt;
        if (up > 0.5) sec("maximum", e.jdUT, r.t[0], 15);
        sec("u1", e.u1, r.t[1], 15); sec("u4", e.u4, r.t[2], 15); sec("u2", e.u2, r.t[3], 15); sec("u3", e.u3, r.t[4], 15); sec("p1", e.p1, r.t[5], 60); sec("p4", e.p4, r.t[6], 60);
      }
    }
    expect(off).toEqual([]);
  }, 60000);

  it("Delhi, printed almanacs: 25 Oct 2022 16:29 to sunset, 28-29 Oct 2023 1:05 to 2:22, 3 Mar 2026 from moonrise to 18:47", async () => {
    const delhi = { lat: 28.6139, lon: 77.209 }, ist = (jd: number | null) => { if (jd === null) return null; const c = calendarFromJd(jd + 5.5 / 24); return `${c.day} ${c.hour}:${String(c.minute).padStart(2, "0")}`; };
    const get = async (y: number, m: number, d: number, k: "solar" | "lunar") => { const a = jdFromCalendar(y, m, d) - 1; await long.cover(a - 40, a + 40); return localEclipse(long, eclipses(long, a, a + 3, k)[0], delhi); };
    const sun = await get(2022, 10, 25, "solar"), moon = await get(2023, 10, 28, "lunar"), rising = await get(2026, 3, 3, "lunar");
    expect([ist(sun.seenFrom), ist(sun.seenTo), ist(sun.sutak!.begins)]).toEqual(["25 16:29", "25 17:42", "25 3:16"]);
    expect([ist(moon.seenFrom), ist(moon.seenTo), ist(moon.sutak!.begins)]).toEqual(["29 1:05", "29 2:22", "28 14:52"]);
    expect([ist(rising.seenFrom), ist(rising.seenTo), ist(rising.sutak!.begins)]).toEqual(["3 18:22", "3 18:47", "3 9:38"]);
  });
});

describe("eclipses round a birth", () => {
  it("finds the last before and the first after, and those on given points", async () => {
    const birth = jdFromCalendar(1999, 8, 1); await long.cover(birth - 420, birth + 420);
    const r = aroundBirth(long, birth), day = (e: SolarEclipse | LunarEclipse) => { const c = calendarFromJd(e.jdUT); return `${c.year}-${c.month}-${c.day} ${e.type}`; };
    expect([day(r.solarBefore), day(r.lunarBefore), day(r.solarAfter), day(r.lunarAfter)]).toEqual(["1999-2-16 annular", "1999-7-28 partial", "1999-8-11 total", "2000-1-21 total"]);
    const near = eclipsesOn([r.solarBefore, r.lunarBefore, r.solarAfter, r.lunarAfter], { point: r.solarAfter.lon + 2, far: r.solarAfter.lon + 90, across: r.solarAfter.lon + 181 });
    expect(near.filter((x) => x.eclipse === r.solarAfter).map((x) => [x.point, x.how, Math.round(x.orb)])).toEqual([["point", "on", 2], ["across", "opposite", 1]]);
  });
  it("an eclipsed light is where it should be: the Sun up when seen", async () => {
    const t = jdFromCalendar(2027, 8, 1); await long.cover(t - 40, t + 40);
    const e = eclipses(long, t, t + 4, "solar")[0] as SolarEclipse, l = localEclipse(long, e, { lat: e.place.lat, lon: e.place.lon });
    // At the place of greatest eclipse itself: total, as high and as long as the canon says (Luxor, 6m 23s).
    expect(l.totalBegins).not.toBeNull();
    expect(Math.abs((l.totalEnds! - l.totalBegins!) * 86400 - 383)).toBeLessThan(4);
    expect(Math.abs(topocentric(long, "sun", l.maximum, { lat: e.place.lat, lon: e.place.lon }).alt - e.place.altitude)).toBeLessThan(0.05);
  });
});
