/** Fixed stars: against Swiss Ephemeris' star file run as a black box, the Surya Siddhanta's own table worked from its rule, and a second reckoning of when a star is lost in the Sun's light. */
import { beforeAll, describe, expect, test } from "vitest";
import old from "./fixtures/deep-sky.json" with { type: "json" };
import fx from "./fixtures/deep-sky-more.json" with { type: "json" };
import { eph } from "./load.ts";
import { cosd, diff, norm360, RAD, sep, sind, tand } from "../src/angle.ts";
import { ttFromUt } from "../src/time.ts";
import { starMeetings, starPlace, STARS, starSight, YOGATARAS } from "../src/deep/stars.ts";

beforeAll(async () => { await eph.cover(2451540, 2451960); });
const J2000 = 2451545, arc = (a: { lon: number; lat: number }, b: number[]) => Math.hypot(diff(a.lon, b[0]) * cosd(b[1]), a.lat - b[1]) * 3600;

describe("places", () => {
  // Close pairs, whose own circling the two star lists take out of the proper motion differently: 10 milliarcseconds a year, 15 arcseconds by 560 AD.
  const PAIRS = ["algieba", "rigilKentaurus"];
  test("every star in 560, 1800 and 2100 AD as Swiss Ephemeris has it", () => {
    const { dates, at } = fx.stars as unknown as { dates: number[]; at: Record<string, number[][]> }, off: string[] = [];
    expect(Object.keys(at).sort()).toEqual(STARS.map((s) => s.id).sort());
    for (const s of STARS) dates.forEach((d, i) => { const gap = arc(starPlace(s.id, d), at[s.id][i]), room = (PAIRS.includes(s.id) ? [16, 4, 2] : [2.5, 0.5, 0.3])[i]; if (!(gap < room)) off.push(`${s.id} ${i} ${gap.toFixed(2)}`); });
    expect(off).toEqual([]);
  });
  test("eighteen of them from 3100 BC to 3000 AD", () => {
    const NAMES: Record<string, string> = { Spica: "chitra", Aldebaran: "rohini", Regulus: "magha", Antares: "jyeshtha", Sirius: "lubdhaka", Canopus: "agastya", Arcturus: "svati", Vega: "abhijit", Polaris: "dhruva", Revati: "revati", Betelgeuse: "ardra", Pollux: "punarvasu", Altair: "shravana", Fomalhaut: "fomalhaut", ",alUMa": "kratu", ",etUMa": "marichi", ",deCnc": "pushya", ",laSco": "mula" }, off: string[] = [];
    for (const r of old.stars as unknown as Record<string, any>[]) for (const [k, id] of Object.entries(NAMES)) { const gap = arc(starPlace(id, r.jdTT), r[k]), far = Math.abs(r.jdTT - J2000) / 36525; if (!(gap < 0.3 + 0.005 * far ** 2)) off.push(`${id} ${Math.round(far)} ${gap.toFixed(1)}`); }
    expect(off).toEqual([]);
  });
  test("precession carries them fifty arcseconds a year, and latitude hardly moves", () => {
    for (const s of STARS) { const a = starPlace(s, J2000), b = starPlace(s, J2000 + 36525); if (Math.abs(a.lat) < 50 && Math.hypot(s.j2000[2], s.j2000[3]) < 300) { expect(diff(b.lon, a.lon) * 36).toBeGreaterThan(49.3); expect(diff(b.lon, a.lon) * 36).toBeLessThan(51.3); expect(Math.abs(b.lat - a.lat)).toBeLessThan(0.025); } }
  });
  test("by the hour circle, as the siddhantas place them: the foot lies on the ecliptic at the star's right ascension", () => {
    for (const s of STARS) { const p = starPlace(s, J2000, { jdTT: J2000, value: 0 }), eps = 23.4392911, ra = norm360(Math.atan2(sind(p.dhruvaka) * cosd(eps), cosd(p.dhruvaka)) / RAD); expect(sep(ra, p.ra)).toBeLessThan(1e-4); expect(p.dec - p.vikshepa).toBeCloseTo(Math.asin(sind(p.dhruvaka) * sind(eps)) / RAD, 4); expect(p.sidereal).toBeCloseTo(p.lon, 6); }
  });
});

describe("the Surya Siddhanta's figures (Burgess's translation)", () => {
  test("the table of 8.2-9 from its rule in 8.1: each share by ten minutes, on from the asterism's beginning", () => {
    const share = [48, 40, 65, 57, 58, 4, 78, 76, 14, 54, 64, 50, 60, 40, 74, 78, 64, 14, 6, 4], start = (n: number) => (n * 40) / 3, place = share.map((x, n) => start(n) + x / 6);
    // Uttara Ashadha at the middle of Purva Ashadha, Abhijit at its end, Shravana at the end of Uttara Ashadha, Dhanishta where Shravana's third quarter meets its fourth; then four more shares.
    place.push(start(19) + 20 / 3, start(21), start(22 - 1) + 10, 80 / 6 + start(23), 36 / 6 + start(24), 22 / 6 + start(25), 79 / 6 + start(26)); place.push(start(20));
    const lat = [10, 12, 5, -5, -10, -9, 6, 0, -7, 0, 12, 13, -11, -2, 37, -1.5, -3, -4, -9, -5.5, -5, 30, 36, -0.5, 24, 26, 0, 60], of = (n: number) => YOGATARAS.find((s) => s.nak === n)!;
    expect(YOGATARAS.length).toBe(28);
    // Shravana's own text: the end of Uttara Ashadha is 21 asterisms on, 280 degrees.
    for (let n = 0; n < 28; n++) { expect(of(n).book![0], of(n).id).toBeCloseTo(n === 21 ? start(21) : n === 22 ? start(21) + 10 : place[n], 3); expect(of(n).book![1], of(n).id).toBe(lat[n]); }
  });
  test("how far from the Sun each is seen, 9.12-15", () => {
    const by: Record<number, string> = { 13: "svati agastya lubdhaka chitra jyeshtha punarvasu abhijit brahmahridaya", 14: "hasta shravana purvaPhalguni uttaraPhalguni dhanishta rohini magha vishakha ashvini", 15: "krittika anuradha mula ashlesha ardra purvaAshadha uttaraAshadha", 21: "bharani pushya mrigashira" };
    for (const s of STARS) if (s.book) expect(s.sight, s.id).toBe(+(Object.keys(by).find((k) => by[+k].split(" ").includes(s.id)) ?? 17));
  });
});

describe("lost in the Sun's light and found again", () => {
  /** The Sun's right ascension and declination to a hundredth of a degree, from the plain low-precision formula of the almanacs. */
  const sun = (jd: number) => { const n = jd - J2000, g = 357.528 + 0.9856003 * n, l = 280.46 + 0.9856474 * n + 1.915 * sind(g) + 0.02 * sind(2 * g), e = 23.439; return { ra: norm360(Math.atan2(cosd(e) * sind(l), cosd(l)) / RAD), dec: Math.asin(sind(e) * sind(l)) / RAD }; };
  const half = (lat: number, dec: number) => { const c = -tand(lat) * tand(dec); return c >= 1 ? 0 : c <= -1 ? 180 : Math.acos(c) / RAD; };
  /** Is the star up by itself on the night after this day: at dusk with `sight` degrees of time still to go, or up so long before dawn? Worked on the clock of one night, star risings unwound to lie after the last one before sunset. */
  function seen(id: string, jd: number, lat: number): { dusk: boolean; dawn: boolean } {
    const s = STARS.find((x) => x.id === id)!, p = starPlace(s, jd), h = half(lat, p.dec), d = sun(jd), H = half(lat, d.dec), night = 360 - 2 * H;
    const rise = norm360(p.ra - h - (d.ra + H)) - 360, stay = 2 * h; // degrees of time after sunset at which it last rose, and how long it stays up
    return { dusk: rise + stay >= s.sight, dawn: rise + 360 <= night - s.sight };
  }
  const PLACES = [[28.61, 77.21], [-33.87, 151.21], [51.5, 0]] as const;
  test("never lost only where the nights of the whole year show it, at three latitudes", () => {
    const off: string[] = [];
    for (const [lat, lon] of PLACES) for (const s of STARS.filter((_, i) => i % 5 === 0 || ["rigilKentaurus", "hadar", "abhijit", "brahmahridaya"].includes(_.id))) {
      const r = starSight(eph, s.id, J2000, { lat, lon }), h = half(lat, starPlace(s, J2000).dec);
      if (h === 0 || h === 180) { if (r.always !== (h ? "never lost" : "never rises")) off.push(`${s.id} ${lat} ${r.always}`); continue; }
      if (2 * h < s.sight) continue; // up for so short a time that the verses' rule, which looks at its setting alone, has nothing sensible to say
      const nights = Array.from({ length: 365 }, (_, i) => seen(s.id, J2000 + i, lat)), dark = nights.filter((n) => !n.dusk && !n.dawn).length;
      if ((r.always === "never lost") !== (dark === 0) && dark > 1) off.push(`${s.id} ${lat} ${r.always} though dark ${dark} nights`);
      if (r.always === null) {
        // The last evening and the first morning fall where the second reckoning changes, to within two days.
        const turn = (jd: number, k: "dusk" | "dawn", to: boolean) => [-3, -2, -1, 0, 1, 2, 3].some((i) => seen(s.id, jd + i, lat)[k] !== to) && [-3, -2, -1, 0, 1, 2, 3].some((i) => seen(s.id, jd + i, lat)[k] === to);
        if (!turn(r.lost!, "dusk", false)) off.push(`${s.id} ${lat} lost ${r.lost}`); if (!turn(r.found!, "dawn", true)) off.push(`${s.id} ${lat} found ${r.found}`);
      }
    }
    expect(off).toEqual([]);
  });
  test("Rigil Kentaurus and Hadar, low in the south from Delhi, are lost for half the year", () => {
    for (const id of ["rigilKentaurus", "hadar"]) { const r = starSight(eph, id, J2000, { lat: 28.61, lon: 77.21 }); expect(r.always).toBeNull(); expect(norm360(((r.found! - r.lost!) / 365.2422) * 360)).toBeGreaterThan(120); }
  });
  test("Vega and Capella are never lost from North India, as 9.18 has it; Canopus is, and never rises at London", () => {
    const at = (id: string, lat: number) => starSight(eph, id, J2000, { lat, lon: 77 }).always;
    expect([at("abhijit", 28.6), at("brahmahridaya", 28.6), at("agastya", 28.6), at("agastya", 51.5)]).toEqual(["never lost", "never lost", null, "never rises"]);
  });
});

test("planets beside stars: the same pairs as a plain search finds", () => {
  const jd = 2451700.5, tt = ttFromUt(jd), got = starMeetings(eph, jd, 2, { As: 149.9 }), at: Record<string, { lon: number; lat: number }> = { As: { lon: 149.9, lat: 0 } };
  for (const b of ["sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn", "uranus", "neptune", "pluto"] as const) at[b] = eph.at(b, tt);
  const want = Object.entries(at).flatMap(([b, x]) => STARS.flatMap((s) => { const p = starPlace(s, tt); return sep(x.lon, p.lon) <= 2 ? [`${b} ${s.id}`] : []; }));
  expect(got.map((m) => `${m.body} ${m.star}`).sort()).toEqual(want.sort()); expect(want.length).toBeGreaterThan(10);
  for (const [i, m] of got.entries()) { const p = starPlace(m.star, tt), x = at[m.body]; expect(m.ahead).toBeCloseTo(diff(x.lon, p.lon), 3); if (i) expect(Math.abs(m.ahead)).toBeGreaterThanOrEqual(Math.abs(got[i - 1].ahead)); expect(m.gap).toBeGreaterThanOrEqual(Math.abs(x.lat - p.lat) - 1e-6); }
});
