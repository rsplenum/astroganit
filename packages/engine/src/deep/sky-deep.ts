/**
 * The sky in depth: every ayanamsa in use, every common house system, places as seen from a spot on the ground,
 * distance, brightness and phase, first and last visibility, planetary war, declination, and the Western methods
 * (aspects, midpoints, harmonics, progressions, solar arc, antiscia, lots).
 *
 * Tropical longitudes here are on the mean equinox of date, as in `Ephemeris.at`: take any ayanamsa away and they are sidereal.
 * Distances of planets need `LongEphemeris`; with the everyday files they come back null.
 */
import { RAD, cosd, diff, norm360, sep, sind, tand } from "../angle.ts";
import type { Body, Ephemeris } from "../ephemeris.ts";
import { meanObliquity, nutation, root, sidereal, type Angles } from "../sky.ts";
import { ttFromUt } from "../time.ts";
import { AU, frameOf, longPrecession, longTT, onDate, starVector, type LongEphemeris, type Vec } from "./long-ephemeris.ts";

// ==== Ayanamsas =====================================================================================
type Rule =
  | { by: "epoch"; jdTT: number; value: number }
  /** A star (J2000 RA, Dec, proper motion, parallax, radial speed) held at a sidereal longitude. */
  | { by: "star"; star: number[]; at: number }
  /** The point of the ecliptic on the star's own hour circle (dhruva projection) held at a longitude. */
  | { by: "polar"; star: number[]; at: number }
  /** The node of the galactic equator near 0 Capricorn, from the galactic pole (J2000 RA, Dec), held at a longitude. */
  | { by: "galactic"; pole: [number, number]; at: number };
export interface AyanamsaDef { id: string; name: string; group: "indian" | "star" | "siddhantic" | "galactic" | "babylonian" | "western"; rule: Rule; source: string }

const J1900 = 2415020, J2000 = 2451545, CHRIST = 1721057.5, KALI_3600 = 1903396.8128654, MINUS_100 = 1684532.5;
const SPICA = [201.298247, -11.161319, -42.35, -30.67, 13.06, 1], ZETA_PSC = [18.432864, 7.575354, 145, -55.69, 18.76, 15];
const DELTA_CNC = [131.171247, 18.154309, -17.67, -229.26, 24.98, 17.14], LAMBDA_SCO = [263.402167, -37.103824, -8.53, -30.8, 5.71, -3];
/** Sagittarius A*: Reid and Brunthaler, ApJ 616, 872 (2004). */
const GALACTIC_CENTRE = [266.41683708, -29.00781056, -3.151, -5.547];
const POLE_1958: [number, number] = [192.85948, 27.12825], POLE_2011: [number, number] = [192.90298, 27.10310];
const epoch = (jdTT: number, value: number): Rule => ({ by: "epoch", jdTT, value });
const nutationOn = (jd: number) => nutation(jd).dpsi;

/** Each zodiac by its own definition: a date and the value then, or a star and where it must stand. All are carried by one modern precession. */
export const AYANAMSAS: AyanamsaDef[] = [
  { id: "lahiri", name: "Lahiri (Chitrapaksha), official", group: "indian", rule: epoch(2435553.5, 23 + 15 / 60 + 0.658 / 3600 - nutationOn(2435553.5)), source: "Indian Astronomical Ephemeris since 1985: 23°15'00.658\" from the true equinox, 21 March 1956, 0h TT" },
  { id: "lahiriIcrc", name: "Lahiri, Calendar Reform Committee", group: "indian", rule: epoch(2435553.5, 23.25 - nutationOn(2435553.5)), source: "Report of the Calendar Reform Committee (1955): 23°15'00\" on 21 March 1956" },
  { id: "lahiri1940", name: "Lahiri, Panchanga Darpan 1940", group: "indian", rule: epoch(J1900, 22 + 26 / 60 + 45.5 / 3600), source: "N. C. Lahiri, Panchanga Darpan (1940): mean ayanamsa 22°26'45.50\" at 1900.0" },
  { id: "lahiri285", name: "Lahiri, zero in 285", group: "indian", rule: epoch(1825235.2458513, 0), source: "N. C. Lahiri, Tables of the Sun (1952) and Indian Ephemeris (1972): zero at the spring equinox of 22 March 285" },
  { id: "trueChitra", name: "True Chitra", group: "star", rule: { by: "star", star: SPICA, at: 180 }, source: "Chitra (Spica) at 180° exactly at every date" },
  { id: "truePushya", name: "True Pushya (Pushya-paksha)", group: "star", rule: { by: "star", star: DELTA_CNC, at: 106 }, source: "P. V. R. Narasimha Rao: Pushya's star (delta Cancri) at 106°, its place in the Surya Siddhanta" },
  { id: "trueRevati", name: "True Revati", group: "star", rule: { by: "star", star: ZETA_PSC, at: 359 + 50 / 60 }, source: "Surya Siddhanta 8: Revati's star (zeta Piscium) at 359°50'" },
  { id: "trueMula", name: "True Mula", group: "star", rule: { by: "star", star: LAMBDA_SCO, at: 240 }, source: "K. Chandra Hari: Mula's star (lambda Scorpii) at 240°" },
  { id: "raman", name: "Raman", group: "indian", rule: epoch(J1900, 360 - 338.98556), source: "B. V. Raman, Hindu Predictive Astrology, as used in software: 21°00'52\" at 1900.0" },
  { id: "kp", name: "Krishnamurti (old, his table)", group: "indian", rule: epoch(J1900, 22 + 21 / 60 + 50 / 3600), source: "K. S. Krishnamurti, Reader I, table of 1840-2001: 22°21'50\" at 1900.0" },
  { id: "kpNew", name: "Krishnamurti (new, zero in 291)", group: "indian", rule: epoch(1827424.7522557, 0), source: "D. Senthilathiban's reading of Reader I: zero at the spring equinox of 21 March 291" },
  { id: "yukteshwar", name: "Yukteshwar", group: "indian", rule: epoch(J1900, 360 - 338.917778), source: "Sri Yukteswar, The Holy Science, as used in software: 21°04'56\" at 1900.0 (his own rate of 54\" a year is not followed)" },
  { id: "ushaShashi", name: "Usha-Shashi", group: "indian", rule: epoch(J1900, 18 + 39 / 60 + 39.46 / 3600), source: "Usha and Shashi, Hindu Astrological Calculations: 18°39'39.46\" at 1900.0" },
  { id: "bhasin", name: "J. N. Bhasin", group: "indian", rule: epoch(J1900, 360 - 338.634444), source: "J. N. Bhasin, as used in software: 21°21'56\" at 1900.0" },
  { id: "suryaSiddhanta", name: "Surya Siddhanta", group: "siddhantic", rule: epoch(KALI_3600, 0), source: "Equinox of 3600 Kali elapsed: noon at Ujjain, 21 March 499" },
  { id: "suryaSiddhantaSun", name: "Surya Siddhanta, its mean Sun", group: "siddhantic", rule: epoch(KALI_3600, -0.21463395), source: "The same moment, zero where the book's mean Sun then stood" },
  { id: "aryabhata", name: "Aryabhata", group: "siddhantic", rule: epoch(1903396.7895321, 0), source: "Aryabhatiya: sunrise reckoning, mean noon at Ujjain, 21 March 499, by its own year" },
  { id: "aryabhataSun", name: "Aryabhata, his mean Sun", group: "siddhantic", rule: epoch(1903396.7895321, -0.23763238), source: "The same moment, zero where Aryabhata's mean Sun then stood" },
  { id: "aryabhata522", name: "Aryabhata 522", group: "siddhantic", rule: epoch(1911797.740782, 0), source: "Govindasvamin's reading: zero in Kali 3623, 522 AD" },
  { id: "ssRevati", name: "Siddhantic Revati", group: "siddhantic", rule: epoch(KALI_3600, -0.79167046), source: "Revati at polar longitude 359°50' in 499 AD" },
  { id: "ssChitra", name: "Siddhantic Chitra", group: "siddhantic", rule: epoch(KALI_3600, 2.11070444), source: "Chitra at polar longitude 180° in 499 AD" },
  { id: "galacticCentre", name: "Galactic centre at 0 Sagittarius", group: "galactic", rule: { by: "star", star: GALACTIC_CENTRE, at: 240 }, source: "D. Koch (Swiss Ephemeris documentation)" },
  { id: "galacticMula", name: "Galactic centre, middle of Mula", group: "galactic", rule: { by: "polar", star: GALACTIC_CENTRE, at: 240 + 20 / 3 }, source: "E. Wilhelm (2004): the centre's hour circle cuts the ecliptic at 6°40' Sagittarius" },
  { id: "galacticBrand", name: "Galactic centre, golden section", group: "galactic", rule: { by: "star", star: GALACTIC_CENTRE, at: 210 + 90 * 0.3819660113 }, source: "R. Gil Brand, Himmlische Matrix (2014)" },
  { id: "galacticCochrane", name: "Galactic centre at 0 Capricorn", group: "galactic", rule: { by: "star", star: GALACTIC_CENTRE, at: 270 }, source: "D. Cochrane (2017)" },
  { id: "galacticEquator", name: "Galactic equator at 0 Sagittarius", group: "galactic", rule: { by: "galactic", pole: POLE_2011, at: 240 }, source: "Node of the galaxy's plane, pole of Liu, Zhu and Zhang, A&A 526, A16 (2011)" },
  { id: "galacticEquator1958", name: "Galactic equator (IAU 1958)", group: "galactic", rule: { by: "galactic", pole: POLE_1958, at: 240 }, source: "The same with the pole agreed by the IAU in 1958" },
  { id: "galacticEquatorMula", name: "Galactic equator, middle of Mula", group: "galactic", rule: { by: "galactic", pole: POLE_2011, at: 240 + 20 / 3 }, source: "E. Wilhelm (2004)" },
  { id: "mardyks", name: "Galactic alignment (Mardyks)", group: "galactic", rule: epoch(2451079.734892, 30), source: "R. Mardyks, The Mountain Astrologer, August 1991" },
  { id: "fiorenza", name: "Galactic equator (Fiorenza)", group: "galactic", rule: epoch(2451544.5, 25), source: "N. A. Fiorenza, The Star Chart (2001): 25° on 1 January 2000" },
  { id: "faganBradley", name: "Fagan-Bradley", group: "western", rule: epoch(2433282.42346, 24 + 2 / 60 + 31.36 / 3600), source: "C. Fagan and D. Bradley: 24°02'31.36\" at 1950.0" },
  { id: "deLuce", name: "De Luce", group: "western", rule: epoch(CHRIST, 0), source: "R. De Luce, Constellational Astrology (1963): zero on 1 January 1 BC" },
  { id: "djwhalKhul", name: "Djwhal Khul", group: "western", rule: epoch(J1900, 360 - 333.0369024), source: "Age of Aquarius from 2117 (Journal of Esoteric Psychology 12, 1998)" },
  { id: "sheoran", name: "Sheoran", group: "star", rule: { by: "star", star: DELTA_CNC, at: 103.49264221625 }, source: "S. Sheoran, The Science of Time (2017): Pushya's star at 103°29'34\"" },
  { id: "hipparchus", name: "Hipparchus", group: "western", rule: epoch(1674484, -(9 + 20 / 60)), source: "R. Mercier, Arch. Int. Hist. Sci. 26-27: -9°20' on 27 June 129 BC" },
  { id: "sassanian", name: "Sassanian", group: "western", rule: epoch(1927135.8747793, 0), source: "R. Mercier: zero on 18 March 564" },
  { id: "valens", name: "Vettius Valens", group: "western", rule: epoch(1775845.5, -2.9422), source: "J. H. Holden, AFA Journal of Research 7/2 (1995), from Valens' Moons" },
  { id: "kugler1", name: "Babylonian (Kugler 1)", group: "babylonian", rule: epoch(MINUS_100, -(5 + 40 / 60)), source: "F. X. Kugler: -5°40' at 101 BC" },
  { id: "kugler2", name: "Babylonian (Kugler 2)", group: "babylonian", rule: epoch(MINUS_100, -(4 + 16 / 60)), source: "F. X. Kugler: -4°16' at 101 BC" },
  { id: "kugler3", name: "Babylonian (Kugler 3)", group: "babylonian", rule: epoch(MINUS_100, -(3 + 25 / 60)), source: "F. X. Kugler: -3°25' at 101 BC" },
  { id: "huber", name: "Babylonian (Huber)", group: "babylonian", rule: epoch(MINUS_100, -(4 + 28 / 60)), source: "P. Huber, Centaurus 5 (1958): -4°28' at 101 BC" },
  { id: "etaPiscium", name: "Babylonian (eta Piscium)", group: "babylonian", rule: epoch(1673941, -5.079167), source: "R. Mercier: -5°04'45\" in 130 BC" },
  { id: "aldebaran", name: "Babylonian (Aldebaran at 15 Taurus)", group: "babylonian", rule: epoch(MINUS_100, -4.44138598), source: "Aldebaran at 15° Taurus and Antares at 15° Scorpio, 101 BC" },
  { id: "britton", name: "Babylonian (Britton)", group: "babylonian", rule: epoch(CHRIST, -3.2), source: "J. P. Britton, Arch. Hist. Exact Sci. 64 (2010): -3.2° at 1 January 1 BC" },
];
/** A zodiac of the user's own: a value (degrees) on a date (TT Julian day). */
export interface CustomAyanamsa { jdTT: number; value: number }

const fromRaDec = (ra: number, dec: number) => starVector([ra, dec, 0, 0], J2000);
/** Ayanamsa in degrees from the mean equinox of date, at any date, true TT. */
export function deepAyanamsa(which: string | CustomAyanamsa, jdTT: number): number {
  const rule: Rule | undefined = typeof which === "string" ? AYANAMSAS.find((a) => a.id === which)?.rule : { by: "epoch", ...which };
  if (!rule) throw new RangeError("No such ayanamsa: " + which);
  if (rule.by === "epoch") return norm360(rule.value + longPrecession(jdTT) - longPrecession(rule.jdTT));
  if (rule.by === "star") return norm360(onDate(starVector(rule.star, jdTT), jdTT).lon - rule.at);
  const f = frameOf(jdTT);
  if (rule.by === "polar") {
    const p = onDate(starVector(rule.star, jdTT), jdTT), q = toEquator(p.lon, p.lat, f.obliquity);
    return norm360(Math.atan2(sind(q.ra), cosd(q.ra) * cosd(f.obliquity)) / RAD - rule.at);
  }
  const g = onDate(fromRaDec(...rule.pole), jdTT);
  // The two planes meet 90 degrees from the pole's longitude; the one near 270 is meant.
  return norm360(g.lon + 90 - rule.at);
}

// ==== Coordinates ===================================================================================
/** Ecliptic to equator, degrees. */
export function toEquator(lon: number, lat: number, eps: number): { ra: number; dec: number } {
  return { ra: norm360(Math.atan2(sind(lon) * cosd(eps) - tand(lat) * sind(eps), cosd(lon)) / RAD), dec: Math.asin(Math.max(-1, Math.min(1, sind(lat) * cosd(eps) + cosd(lat) * sind(eps) * sind(lon)))) / RAD };
}
export const toEclipticDeg = (ra: number, dec: number, eps: number) => { const e = toEquator(ra, dec, -eps); return { lon: e.ra, lat: e.dec }; };

// ==== Houses ========================================================================================
export type HouseSystem = "placidus" | "koch" | "regiomontanus" | "campanus" | "porphyry" | "sripati" | "equal" | "equalMc" | "vehlow" | "whole" | "alcabitius" | "topocentric" | "morinus" | "meridian" | "horizontal" | "carter" | "krusinski";
export const HOUSE_SYSTEMS: { id: HouseSystem; name: string; how: string }[] = [
  { id: "placidus", name: "Placidus", how: "each degree's own day and night split into thirds" },
  { id: "koch", name: "Koch (birthplace)", how: "the midheaven degree's time above the horizon split into thirds" },
  { id: "regiomontanus", name: "Regiomontanus", how: "the equator cut every 30°, joined to the north and south points of the horizon" },
  { id: "campanus", name: "Campanus", how: "the circle from east to west through the zenith cut every 30°" },
  { id: "porphyry", name: "Porphyry", how: "the ecliptic between angles split into thirds; cusps begin houses" },
  { id: "sripati", name: "Sripati", how: "the Porphyry points are house middles; houses begin half-way between" },
  { id: "equal", name: "Equal from the ascendant", how: "30° each, from the ascendant" },
  { id: "equalMc", name: "Equal from the midheaven", how: "30° each, the tenth beginning at the midheaven" },
  { id: "vehlow", name: "Equal, ascendant in the middle (Vehlow)", how: "30° each, the ascendant at the middle of the first" },
  { id: "whole", name: "Whole sign", how: "the rising sign is the first house; needs the zodiac's ayanamsa" },
  { id: "alcabitius", name: "Alcabitius", how: "the ascendant's own day and night split into thirds" },
  { id: "topocentric", name: "Topocentric (Polich-Page)", how: "like Placidus, by poles one and two thirds of the latitude's tangent" },
  { id: "morinus", name: "Morinus", how: "the equator cut every 30° and dropped square on the ecliptic" },
  { id: "meridian", name: "Axial rotation (meridian)", how: "the equator cut every 30° from the meridian, by hour circles" },
  { id: "horizontal", name: "Horizontal (azimuth)", how: "the horizon cut every 30°, in the order of the signs from the ascendant" },
  { id: "carter", name: "Carter's poli-equatorial", how: "the equator cut every 30° from the ascendant's hour circle" },
  { id: "krusinski", name: "Krusinski", how: "the circle through ascendant and zenith cut every 30°, by hour circles" },
];
export interface Houses { system: HouseSystem; cusps: number[] | null; why?: string }
/** Where the ecliptic rises for a sidereal time `t` (degrees) and a pole of height `pole`. */
const rising = (t: number, eps: number, pole: number) => norm360(Math.atan2(cosd(t), -(sind(t) * cosd(eps) + tand(pole) * sind(eps))) / RAD);
const atRa = (ra: number, eps: number) => norm360(Math.atan2(sind(ra), cosd(ra) * cosd(eps)) / RAD);

/**
 * House cusps 1-12 in the zodiac of `a` (tropical, true equinox, from `angles`), or null with the reason where the system has no answer.
 * Whole signs are counted in the sidereal zodiac when `ayan` (ayanamsa plus nutation) is given.
 */
export function houses(a: Angles, lat: number, system: HouseSystem, ayan = 0): Houses {
  const { mc, ramc, eps } = a, polar = Math.abs(lat) >= 90 - eps, sunk = norm360(a.asc - mc) >= 180;
  // The degree that rises is always within half a circle after the midheaven. Inside the polar circles the usual formula can give the one that sets instead.
  const asc = sunk ? norm360(a.asc + 180) : a.asc, out = (cusps: number[]): Houses => ({ system, cusps: cusps.map(norm360) });
  const from = (start: number) => out(Array.from({ length: 12 }, (_, i) => start + 30 * i));
  if (Math.abs(lat) >= 89.9) return { system, cusps: null, why: "At the pole the sky turns level and no degree rises" };
  switch (system) {
    case "equal": return from(asc);
    case "vehlow": return from(asc - 15);
    case "whole": return from(Math.floor(norm360(asc - ayan) / 30) * 30 + ayan);
    case "equalMc": return from(mc + 90);
    case "morinus": return out(Array.from({ length: 12 }, (_, i) => Math.atan2(sind(ramc + 90 + 30 * i) * cosd(eps), cosd(ramc + 90 + 30 * i)) / RAD));
    case "meridian": return out(Array.from({ length: 12 }, (_, i) => atRa(ramc + 90 + 30 * i, eps)));
    case "carter": { const ra = toEquator(asc, 0, eps).ra; return out(Array.from({ length: 12 }, (_, i) => atRa(ra + 30 * i, eps))); }
  }
  const quadrant = norm360(asc - mc), decMc = Math.asin(sind(eps) * sind(mc)) / RAD;
  if (polar && (system === "placidus" || system === "koch")) return { system, cusps: null, why: "Inside the polar circle some degrees never rise or never set, so their day cannot be split" };
  // Where the midheaven stands below the horizon the quadrants run backwards and "house" loses its meaning.
  if (sunk || Math.abs(lat - decMc) > 90) return { system, cusps: null, why: "Here the midheaven is below the horizon at this hour, so the quadrants run backwards" };
  const opposite = (c11: number, c12: number, c2: number, c3: number, one = asc, ten = mc) => out([one, c2, c3, ten + 180, c11 + 180, c12 + 180, one + 180, c2 + 180, c3 + 180, ten, c11, c12]);
  const porphyry = [asc, asc + (180 - quadrant) / 3, asc + (2 * (180 - quadrant)) / 3, mc + 180, mc + 180 + quadrant / 3, mc + 180 + (2 * quadrant) / 3];
  const rise = (h: number, pole: number) => rising(ramc + h - 90, eps, pole);
  switch (system) {
    case "porphyry": return out([...porphyry, ...porphyry.map((x) => x + 180)]);
    case "sripati": { const m = [...porphyry, ...porphyry.map((x) => x + 180)].map(norm360); return out(m.map((x, i) => x - norm360(x - m[(i + 11) % 12]) / 2)); }
    case "regiomontanus": { const c = [30, 60, 120, 150].map((h) => rise(h, Math.atan(tand(lat) * sind(h)) / RAD)); return opposite(c[0], c[1], c[2], c[3]); }
    case "campanus": {
      const c = [30, 60, 120, 150].map((h) => rise(Math.atan2(sind(h) * cosd(lat), cosd(h)) / RAD, Math.asin(sind(lat) * sind(h)) / RAD));
      return opposite(c[0], c[1], c[2], c[3]);
    }
    case "topocentric": { const p = (k: number) => Math.atan((tand(lat) * k) / 3) / RAD; const h = opposite(rise(30, p(1)), rise(60, p(2)), rise(120, p(2)), rise(150, p(1))), c = h.cusps!, turn = c.reduce((t, x, i) => t + norm360(c[(i + 1) % 12] - x), 0);
      return turn < 361 ? h : { system, cusps: null, why: "So far from the equator these cusps change places at this hour, so the houses would overlap" }; }
    case "koch": { const ad = Math.asin(tand(lat) * tand(decMc)) / RAD / 3; return opposite(rise(30 - 2 * ad, lat), rise(60 - ad, lat), rise(120 + ad, lat), rise(150 + 2 * ad, lat)); }
    case "alcabitius": {
      const dec = Math.asin(sind(eps) * sind(asc)) / RAD, day = 90 + Math.asin(Math.max(-1, Math.min(1, tand(lat) * tand(dec)))) / RAD, night = 180 - day;
      return opposite(atRa(ramc + day / 3, eps), atRa(ramc + (2 * day) / 3, eps), atRa(ramc + day + night / 3, eps), atRa(ramc + day + (2 * night) / 3, eps));
    }
    case "placidus": {
      const third = (h: number, k: number, below: boolean) => {
        let ra = ramc + h, lon = 0;
        for (let i = 0; i < 80; i++) {
          lon = atRa(ra, eps);
          const ad = Math.asin(Math.max(-1, Math.min(1, tand(lat) * tand(Math.asin(sind(eps) * sind(lon)) / RAD)))) / RAD, next = below ? ramc + 180 - (90 - ad) * k : ramc + (90 + ad) * k;
          if (Math.abs(diff(next, ra)) < 1e-10) break;
          ra = next;
        }
        return lon;
      };
      return opposite(third(30, 1 / 3, false), third(60, 2 / 3, false), third(120, 2 / 3, true), third(150, 1 / 3, true));
    }
    case "horizontal": case "krusinski": {
      // Points on a great circle, carried to the ecliptic by circles through the zenith (horizontal) or the celestial pole (Krusinski).
      const local = (ra: number, dec: number): Vec => { const h = ramc - ra; return [-cosd(dec) * sind(h), cosd(lat) * sind(dec) - sind(lat) * cosd(dec) * cosd(h), sind(lat) * sind(dec) + cosd(lat) * cosd(dec) * cosd(h)]; };
      const back = (v: Vec) => { const dec = Math.asin(Math.max(-1, Math.min(1, v[1] * cosd(lat) + v[2] * sind(lat)))) / RAD; return { ra: ramc - Math.atan2(-v[0], v[2] * cosd(lat) - v[1] * sind(lat)) / RAD, dec }; };
      if (system === "krusinski") {
        const e = toEquator(asc, 0, eps), A = local(e.ra, e.dec), n = Math.hypot(A[0], A[1]), a0: Vec = [A[0] / n, A[1] / n, 0];
        return out(Array.from({ length: 12 }, (_, i) => atRa(back([a0[0] * cosd(30 * i), a0[1] * cosd(30 * i), -sind(30 * i)]).ra, eps)));
      }
      // The vertical circle of azimuth z cuts the ecliptic where the pole of that circle is square to it.
      const pole = back([0, 0, 1]), zenith = vec(pole.ra, pole.dec), axis: Vec = [0, -sind(eps), cosd(eps)];
      // The tenth house holds the meridian on the side where the midheaven stands; in the tropics that can be either.
      const way = decMc < lat ? -30 : 30, c = Array.from({ length: 12 }, (_, i) => {
        const az = 90 + way * i, h = back([sind(az), cosd(az), 0]), p = cross(zenith, vec(h.ra, h.dec)), x = cross(p, axis);
        const on = dot(x, vec(h.ra, h.dec)) >= 0 ? x : ([-x[0], -x[1], -x[2]] as Vec);
        return norm360(Math.atan2(on[1] * cosd(eps) + on[2] * sind(eps), on[0]) / RAD);
      });
      return out(c);
    }
  }
}
const vec = (ra: number, dec: number): Vec => [cosd(dec) * cosd(ra), cosd(dec) * sind(ra), sind(dec)];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** The house (1-12) of a longitude among cusps. */
export function houseOf(lon: number, cusps: number[]): number {
  for (let i = 0; i < 12; i++) if (norm360(lon - cusps[i]) < norm360(cusps[(i + 1) % 12] - cusps[i])) return i + 1;
  return 12;
}

// ==== Places from the ground ========================================================================
export interface Spot { lat: number; lon: number; /** metres above the sea */ height?: number }
const EARTH = 6378.1366;
/** The Earth's distance from the Sun in km. From the files where they hold it, otherwise from a short series good to 7 parts in a million (1800-2200). */
export function sunDistance(eph: Pick<Ephemeris, "at">, jdTT: number): number {
  const d = eph.at("sun", jdTT).dist;
  if (d) return d;
  const T = (jdTT - J2000) / 36525;
  return AU * SUN_TERMS.reduce((s, [c, d1, rate, at, p]) => { const a = (at + rate * T) * RAD; return s + (c * Math.cos(a) + d1 * Math.sin(a)) * T ** p; }, SUN_BASE[0] + SUN_BASE[1] * T);
}
/** Fitted by us to DE441, 1800-2200: cos and sin parts in au, then the angle's degrees a century, its value at J2000, and the power of T. */
const SUN_BASE: number[] = [1.00013986, -6.9e-07];
const SUN_TERMS: number[][] = [[-0.01670655, -6.2e-07, 35999.0503, 357.5291, 0], [4.193e-05, 1.9e-07, 35999.0503, 357.5291, 1], [-0.00013955, 1e-08, 71998.1006, 355.0582, 0], [-1.73e-06, 3e-08, 107997.1509, 352.5873, 0], [3.083e-05, 2e-08, 445267.1115, 297.8502, 0], [1.627e-05, -3.3e-07, 32964.6263, 66.07, 0], [1.576e-05, 2e-08, -45036.8859, 196.9734, 0], [-9.23e-06, 6e-08, 65929.2527, 132.14, 0], [-5.39e-06, 3e-08, -22518.4429, 278.4867, 0], [4.74e-06, 6e-08, 33718.1395, 210.0664, 0], [4e-08, -3.44e-06, -31555.9564, 215.9266, 0], [1.97e-06, 2.67e-06, 29929.8802, 31.6736, 0], [-3.04e-06, 3e-08, -31931.7561, 162.8868, 0], [2.46e-06, 4e-08, -67555.3288, 115.4602, 0], [1e-07, -2.14e-06, -9037.5134, 297.4399, 0], [-1.78e-06, 3.5e-07, 62894.5065, 97.7436, 0], [9.6e-07, 5.7e-07, 31436.9066, 319.6663, 0], [9.8e-07, -1e-08, 34777.2587, 50.5122, 0]];

const bodyDistance = (eph: Pick<Ephemeris, "at">, body: Body, jdTT: number) => (body === "sun" ? sunDistance(eph, jdTT) : eph.at(body, jdTT).dist);
/** The observer from the Earth's centre, km, on the true equator and equinox of date (WGS84 shape), and the speed the Earth's spin gives, km/s. */
function observer(s: Spot, lst: number): { p: Vec; v: Vec } {
  const f = 1 / 298.257223563, C = 1 / Math.sqrt(cosd(s.lat) ** 2 + (1 - f) ** 2 * sind(s.lat) ** 2), h = (s.height ?? 0) / 1000;
  const r = (EARTH * C + h) * cosd(s.lat), z = (EARTH * C * (1 - f) ** 2 + h) * sind(s.lat), w = 7.292115e-5;
  return { p: [r * cosd(lst), r * sind(lst), z], v: [-r * sind(lst) * w, r * cosd(lst) * w, 0] };
}
export interface Seen { lon: number; lat: number; dist: number; ra: number; dec: number; alt: number; az: number; /** altitude lifted by the air (1010 mbar, 10 C) */ seenAlt: number; parallax: number }
/** Apparent place from a spot on the ground: longitude on the mean equinox of date, right ascension and declination of date, altitude, azimuth from north by east. Null distance means the files do not hold it. */
export function topocentric(eph: Pick<Ephemeris, "at">, body: Body, jdUT: number, s: Spot): Seen {
  const tt = ttFromUt(jdUT), p = eph.at(body, tt), dist = bodyDistance(eph, body, tt), { dpsi, deps } = nutation(tt), eps = meanObliquity(tt) + deps;
  if (!dist) throw new RangeError("The everyday files hold no distance for " + body + "; use LongEphemeris");
  const e = toEquator(p.lon + dpsi, p.lat, eps), g = vec(e.ra, e.dec), lst = sidereal(jdUT) + s.lon, o = observer(s, lst);
  let v: Vec = [g[0] * dist - o.p[0], g[1] * dist - o.p[1], g[2] * dist - o.p[2]];
  const r = Math.sqrt(dot(v, v)), c = 299792.458;
  v = [v[0] / r + o.v[0] / c, v[1] / r + o.v[1] / c, v[2] / r];
  const n = Math.sqrt(dot(v, v)), ra = norm360(Math.atan2(v[1], v[0]) / RAD), dec = Math.asin(v[2] / n) / RAD, k = toEclipticDeg(ra, dec, eps), h = altAz(lst - ra, dec, s.lat);
  return { lon: norm360(k.lon - dpsi), lat: k.lat, dist: r, ra, dec, ...h, seenAlt: refracted(h.alt), parallax: Math.acos(Math.min(1, dot([v[0] / n, v[1] / n, v[2] / n], g))) / RAD };
}
export function altAz(hourAngle: number, dec: number, lat: number): { alt: number; az: number } {
  return {
    alt: Math.asin(Math.max(-1, Math.min(1, sind(lat) * sind(dec) + cosd(lat) * cosd(dec) * cosd(hourAngle)))) / RAD,
    az: norm360(Math.atan2(-cosd(dec) * sind(hourAngle), cosd(lat) * sind(dec) - sind(lat) * cosd(dec) * cosd(hourAngle)) / RAD),
  };
}
/** What the air adds near the horizon (Saemundsson's formula). */
export const refracted = (alt: number) => (alt < -1 ? alt : alt + 1.02 / tand(alt + 10.3 / (alt + 5.11)) / 60);

// ==== How the planets look ==========================================================================
export interface Look {
  body: Body; lon: number; lat: number; speed: number; ra: number; dec: number;
  /** au from the Earth and from the Sun; heliocentric place where the body is at this moment */
  distance: number; fromSun: number; helioLon: number; helioLat: number;
  /** degrees from the Sun, and on which side: "west" rises before it */
  elongation: number; side: "east" | "west"; phaseAngle: number;
  /** lit share of the disc, 0-1; apparent width in arcseconds; brightness in magnitudes */
  lit: number; diameter: number; magnitude: number;
}
const RADIUS: Record<Body, number> = { sun: 695700, moon: 1737.4, mercury: 2439.7, venus: 6051.8, mars: 3396.2, jupiter: 71492, saturn: 60268, uranus: 25559, neptune: 24764, pluto: 1188.3 };
/** Visual magnitude. Planets: Mallama and Hilton, Astronomy and Computing 25, 10 (2018). Moon: Allen, Astrophysical Quantities, good until it is a thin crescent (phase angle 150). */
function magnitude(body: Body, r: number, d: number, a: number, tilt: number, year: number): number {
  const far = 5 * Math.log10(r * d), p = (...c: number[]) => c.reduceRight((s, x) => s * a + x, 0);
  switch (body) {
    case "sun": return -26.74 + 5 * Math.log10(d);
    case "moon": return far + 0.21 + 0.026 * a + 4e-9 * a ** 4;
    case "mercury": return far + p(-0.613, 6.328e-2, -1.6336e-3, 3.3644e-5, -3.4265e-7, 1.6893e-9, -3.0334e-12);
    case "venus": return far + (a < 163.7 ? p(-4.384, -1.044e-3, 3.687e-4, -2.814e-6, 8.938e-9) : p(236.05828, -2.81914, 8.39034e-3));
    case "mars": return far + (a <= 50 ? p(-1.601, 2.267e-2, -1.302e-4) : p(-0.367, -0.02573, 3.445e-4));
    case "jupiter": return far + (a <= 12 ? p(-9.395, -3.7e-4, 6.16e-4) : -9.428 - 2.5 * Math.log10(1 - 1.507 * (a / 180) - 0.363 * (a / 180) ** 2 - 0.062 * (a / 180) ** 3 + 2.809 * (a / 180) ** 4 - 1.876 * (a / 180) ** 5));
    case "saturn": return far - 8.914 - 1.825 * tilt + 0.026 * a - 0.378 * tilt * Math.exp(-2.25 * a);
    case "uranus": return far - 8.4e-4 * tilt + p(-7.11, 6.587e-3, 1.045e-4);
    case "neptune": return far - (year < 1980 ? 6.89 : year > 2000 ? 7 : 6.89 + 0.0055 * (year - 1980));
    case "pluto": return far - 1.01 + 0.041 * a;
  }
}
/** Distance, brightness, phase and place from the Sun. Needs the long files, which hold true distances. */
export function look(eph: LongEphemeris, body: Body, jdUT: number): Look {
  const tt = longTT(jdUT), p = eph.place(body, tt), { dpsi, deps } = nutation(tt), eq = toEquator(p.lon + dpsi, p.lat, frameOf(tt).obliquity + deps);
  const g = eph.fromEarth(body, tt, "astrometric").p, d = Math.sqrt(dot(g, g)), e = eph.fromSun("earth", tt).p, h: Vec = [g[0] + e[0], g[1] + e[1], g[2] + e[2]], r = Math.sqrt(dot(h, h)), R = Math.sqrt(dot(e, e));
  const sun = eph.place("sun", tt), helio = eph.heliocentric(body, tt), phaseAngle = body === "sun" ? 0 : Math.acos(Math.max(-1, Math.min(1, dot(g, h) / (d * r)))) / RAD;
  const elongation = body === "sun" ? 0 : Math.acos(Math.max(-1, Math.min(1, sind(p.lat) * sind(sun.lat) + cosd(p.lat) * cosd(sun.lat) * cosd(p.lon - sun.lon)))) / RAD;
  // How far we and the Sun stand from the planet's equator (IAU poles): it opens Saturn's rings (sine) and brightens Uranus (degrees).
  let tilt = 0;
  if (body === "saturn" || body === "uranus") {
    const n = starVector(body === "saturn" ? [40.589, 83.537, 0, 0] : [257.311, -15.175, 0, 0], J2000), b = -dot(n, g) / d, b2 = -dot(n, h) / r;
    tilt = body === "uranus" ? (Math.asin(Math.abs(b)) + Math.asin(Math.abs(b2))) / 2 / RAD : b * b2 > 0 ? Math.sqrt(b * b2) : 0;
  }
  return {
    body, lon: p.lon, lat: p.lat, speed: p.speed, ra: eq.ra, dec: eq.dec, distance: d / AU, fromSun: body === "sun" ? 0 : r / AU, helioLon: body === "sun" ? 0 : helio.lon, helioLat: body === "sun" ? 0 : helio.lat,
    elongation, side: diff(p.lon, sun.lon) >= 0 ? "east" : "west", phaseAngle, lit: body === "sun" ? 1 : (1 + cosd(phaseAngle)) / 2, diameter: (2 * Math.asin(RADIUS[body] / d)) / RAD * 3600,
    magnitude: magnitude(body, body === "sun" ? 1 : r / AU, d / AU, phaseAngle, tilt, 2000 + (tt - J2000) / 365.25),
  };
}

// ==== Rising, setting and first sight ===============================================================
const altitude = (eph: Pick<Ephemeris, "at">, body: Body, t: number, s: Spot) => {
  const tt = ttFromUt(t), p = eph.at(body, tt), { dpsi, deps } = nutation(tt), e = toEquator(p.lon + dpsi, p.lat, meanObliquity(tt) + deps);
  const a = altAz(sidereal(t) + s.lon - e.ra, e.dec, s.lat).alt;
  // Seen from the Earth's face the Moon stands lower than from its middle: by its whole parallax on the horizon, by nothing overhead.
  return body === "moon" ? Math.atan2(sind(a) - EARTH / p.dist, cosd(a)) / RAD : a;
};
/** Next rising or setting of any body's centre after an instant, at a chosen altitude (0: the true horizon; -0.5667 with the air). Null where it does not happen within a day. */
export function crossing(eph: Pick<Ephemeris, "at">, body: Body, jdUT: number, s: Spot, what: "rise" | "set", alt = 0): number | null {
  const k = what === "rise" ? 1 : -1, f = (t: number) => (altitude(eph, body, t, s) - alt) * k, step = 1 / 24;
  let a = f(jdUT);
  for (let i = 0; i < 27; i++) {
    const t = jdUT + i * step, b = f(t + step);
    if (a < 0 && b >= 0) return root(f, t, t + step);
    a = b;
  }
  return null;
}

export type FirstSight = "kalamsha" | "ptolemy";
type Star5 = "mercury" | "venus" | "mars" | "jupiter" | "saturn";
/** How far from the Sun, in degrees of time (4 minutes each) between the two risings or settings, a planet must be to be seen. Surya Siddhanta 9.6-9.9; second value when retrograde. */
export const KALAMSHA: Record<Star5 | "moon", [number, number]> = { jupiter: [11, 11], saturn: [15, 15], mars: [17, 17], venus: [10, 8], mercury: [14, 12], moon: [12, 12] };
/** How far below the horizon the Sun must be while the planet stands on it. Ptolemy, Almagest 13.7. */
export const ARCUS_VISIONIS: Record<Star5, number> = { saturn: 11, jupiter: 10, mars: 11.5, venus: 5, mercury: 10 };
export interface Visibility { body: Star5; what: "first in the east" | "last in the east" | "first in the west" | "last in the west"; jdUT: number }
/**
 * Udaya and asta: the mornings and evenings on which a planet is first and last seen, between two instants.
 * "kalamsha" is the rule of the siddhantas and of printed panchangs; "ptolemy" the Greek one. Both take a clear sky and a level horizon; the real day can slip by several.
 */
export function visibility(eph: Pick<Ephemeris, "at">, body: Star5, fromJd: number, toJd: number, s: Spot, rule: FirstSight = "kalamsha"): Visibility[] {
  const out: Visibility[] = [], was: Record<string, boolean | null> = { east: null, west: null };
  let last: Record<string, number> = { east: 0, west: 0 };
  // Local noon to noon: each step looks at one evening or one morning.
  const noon = Math.ceil(fromJd + s.lon / 360) - s.lon / 360;
  for (let d = noon; d < toJd; d++) for (const side of ["west", "east"] as const) {
    const what = side === "west" ? "set" : "rise", sun = crossing(eph, "sun", side === "west" ? d : d + 0.3, s, what);
    const tt = ttFromUt(d), planet = eph.at(body, tt), gap = diff(planet.lon, eph.at("sun", tt).lon);
    if (sun === null || Math.abs(gap) > 55) { was[side] = null; continue; }
    const near = crossing(eph, body, sun - 0.5, s, what);
    if (near === null) { was[side] = null; continue; }
    const lead = (side === "west" ? near - sun : sun - near) * 360.98565;
    const seen = rule === "kalamsha" ? lead >= KALAMSHA[body][planet.speed < 0 ? 1 : 0] : lead > 0 && altitude(eph, "sun", near, s) <= -ARCUS_VISIONIS[body];
    if (was[side] === false && seen) out.push({ body, what: side === "west" ? "first in the west" : "first in the east", jdUT: near });
    if (was[side] === true && !seen) out.push({ body, what: side === "west" ? "last in the west" : "last in the east", jdUT: last[side] });
    was[side] = seen; last = { ...last, [side]: near };
  }
  return out.sort((a, b) => a.jdUT - b.jdUT);
}

export interface Crescent { newMoon: number; evenings: { jdUT: number; sunset: number; lagMinutes: number; arcv: number; width: number; q: number; grade: "A" | "B" | "C" | "D" | "E" | "F"; timeDegrees: number }[]; firstSeen: number | null; firstBySiddhanta: number | null }
/**
 * The new crescent: on each of the four evenings after a new Moon, Yallop's test (HM Nautical Almanac Office Technical Note 69, 1997) at the best
 * moment, and the siddhantas' 12 degrees of time. Grades: A easy to see, B with good air, C optical help to find it, D only with optical help, E and F not seen.
 */
export function crescent(eph: Pick<Ephemeris, "at">, afterJd: number, s: Spot): Crescent {
  const newMoon = newMoonAfter(eph, afterJd), evenings: Crescent["evenings"] = [];
  const noon = Math.floor(newMoon + s.lon / 360 + 0.0) - s.lon / 360;
  for (let d = noon; evenings.length < 4 && d < noon + 6; d++) {
    const sunset = crossing(eph, "sun", d, s, "set", -0.8333), moonset = sunset === null ? null : crossing(eph, "moon", d, s, "set", -0.5667);
    if (sunset === null || moonset === null || sunset < newMoon) continue;
    const lag = moonset - sunset, best = sunset + (4 / 9) * Math.max(0, lag), tt = ttFromUt(best), m = eph.at("moon", tt), u = eph.at("sun", tt);
    // Yallop works from the Earth's centre: no parallax in the two altitudes.
    const geo = (b: Body, x: { lon: number; lat: number }) => { const { dpsi, deps } = nutation(tt), e = toEquator(x.lon + dpsi, x.lat, meanObliquity(tt) + deps); return altAz(sidereal(best) + s.lon - e.ra, e.dec, s.lat).alt; };
    const arcv = geo("moon", m) - geo("sun", u), arcl = Math.acos(cosd(m.lat - u.lat) * cosd(m.lon - u.lon)) / RAD, hp = Math.asin(EARTH / m.dist) / RAD;
    const width = 0.27245 * hp * 60 * (1 + sind(geo("moon", m)) * sind(hp)) * (1 - cosd(arcl)), q = (arcv - (11.8371 - 6.3226 * width + 0.7319 * width ** 2 - 0.1018 * width ** 3)) / 10;
    const grade = lag <= 0 ? "F" : q > 0.216 ? "A" : q > -0.014 ? "B" : q > -0.16 ? "C" : q > -0.232 ? "D" : q > -0.293 ? "E" : "F";
    const a = crossing(eph, "sun", d, s, "set")!, b = crossing(eph, "moon", d, s, "set");
    evenings.push({ jdUT: best, sunset, lagMinutes: lag * 1440, arcv, width, q, grade, timeDegrees: b === null ? 0 : (b - a) * 360.98565 });
  }
  return { newMoon, evenings, firstSeen: evenings.find((e) => e.grade === "A" || e.grade === "B")?.jdUT ?? null, firstBySiddhanta: evenings.find((e) => e.timeDegrees >= 12)?.jdUT ?? null };
}
/** The next moment after an instant when the Moon overtakes the Sun (`angle` 0), or stands `angle` degrees ahead of it (180: full). UT. */
export function newMoonAfter(eph: Pick<Ephemeris, "at">, jdUT: number, angle = 0): number {
  const gap = (t: number) => { const tt = ttFromUt(t); return eph.at("moon", tt).lon - eph.at("sun", tt).lon; };
  let t = jdUT + norm360(angle - gap(jdUT)) / 12.19;
  for (let i = 0; i < 12; i++) { const tt = ttFromUt(t), e = diff(angle, gap(t)) / (eph.at("moon", tt).speed - eph.at("sun", tt).speed); t += e; if (Math.abs(e) < 1e-7) break; }
  return t < jdUT - 1e-6 ? newMoonAfter(eph, jdUT + 2, angle) : t;
}

// ==== Planetary war, declination ====================================================================
export interface War {
  a: Star5; b: Star5; /** degrees apart in longitude and in the sky */ gapLon: number; gap: number;
  /** Surya Siddhanta 7.18-20, by the distance in the sky: "bheda" the discs (as the book sizes them) cover each other, "apasavya" within a degree, a war proper, "samagama" more than a degree, a meeting only. */
  kind: "bheda" | "apasavya" | "samagama";
  /** which passes north, and by how much latitude */ north: Star5; latitudeGap: number;
  /** the brighter of the two; null when the files hold no distances */ brighter: Star5 | null; magnitudes: [number, number] | null;
  /** Surya Siddhanta 7.20-23: the bright and large one wins, usually from the north but from the south too if strong; Venus nearly always. */ bySuryaSiddhanta: Star5;
  /** Brihat Samhita 17 and common practice: the one to the north wins. */ byNorth: Star5;
}
const FIVE: Star5[] = ["mars", "mercury", "jupiter", "venus", "saturn"];
/** Widths of the planets' discs in minutes of arc, Surya Siddhanta 7.13-14: far larger than through a telescope, near what the eye takes them for. */
const DISC: Record<Star5, number> = { mars: 2, saturn: 2.5, mercury: 3, jupiter: 3.5, venus: 4 };
const USUAL: Record<Star5, number> = { venus: -4.1, jupiter: -2.2, mars: 0.7, mercury: 0.2, saturn: 0.5 };
/** Graha-yuddha: two of the five star-planets within one degree of longitude; `kind` says how near they truly are. The Sun and Moon never fight. */
export function wars(eph: Ephemeris, jdUT: number, orb = 1): War[] {
  const tt = ttFromUt(jdUT), at = Object.fromEntries(FIVE.map((b) => [b, eph.at(b, tt)])) as Record<Star5, ReturnType<Ephemeris["at"]>>, out: War[] = [];
  const long = at.mars.dist ? (eph as LongEphemeris) : null;
  FIVE.forEach((a, i) => FIVE.slice(i + 1).forEach((b) => {
    const A = at[a], B = at[b], gapLon = sep(A.lon, B.lon);
    if (gapLon > orb) return;
    const mags: [number, number] | null = long && [look(long, a, jdUT).magnitude, look(long, b, jdUT).magnitude], north = A.lat > B.lat ? a : b, m = mags ?? [USUAL[a], USUAL[b]], bright = m[0] < m[1] ? a : b;
    const gap = Math.acos(Math.min(1, sind(A.lat) * sind(B.lat) + cosd(A.lat) * cosd(B.lat) * cosd(A.lon - B.lon))) / RAD;
    out.push({
      a, b, gapLon, gap, kind: gap * 60 < (DISC[a] + DISC[b]) / 2 ? "bheda" : gap < 1 ? "apasavya" : "samagama", north, latitudeGap: Math.abs(A.lat - B.lat),
      brighter: mags && bright, magnitudes: mags, bySuryaSiddhanta: a === "venus" || b === "venus" ? "venus" : bright, byNorth: north,
    });
  }));
  return out;
}
/** Every war between two instants: when the pair came within a degree, was closest, and parted. */
export function warsBetween(eph: Ephemeris, fromJd: number, toJd: number, orb = 1): (War & { begins: number; closest: number; ends: number })[] {
  const out: (War & { begins: number; closest: number; ends: number })[] = [];
  FIVE.forEach((a, i) => FIVE.slice(i + 1).forEach((b) => {
    const gap = (t: number) => { const tt = ttFromUt(t); return diff(eph.at(a, tt).lon, eph.at(b, tt).lon); }, f = (t: number) => Math.abs(gap(t)) - orb;
    let begins: number | null = f(fromJd) < 0 ? fromJd : null;
    for (let t = fromJd; t < toJd; t += 0.5) {
      const u = Math.min(toJd, t + 0.5), x = f(t), y = f(u);
      if (x >= 0 && y < 0) begins = root(f, t, u);
      if (begins !== null && ((x < 0 && y >= 0) || (u === toJd && y < 0))) {
        const ends = y >= 0 ? root(f, t, u) : toJd;
        let best = begins;
        const n = Math.max(20, Math.ceil((ends - begins) * 4)), h = (ends - begins) / n;
        for (let k = 1; k <= n; k++) if (Math.abs(gap(begins + k * h)) < Math.abs(gap(best))) best = begins + k * h;
        for (const q of [best - h, best]) if (q >= begins && q + h <= ends && gap(q) * gap(q + h) < 0) best = root(gap, q, q + h);
        const w = wars(eph, best, orb + 0.01).find((z) => z.a === a && z.b === b);
        if (w) out.push({ ...w, begins, closest: best, ends });
        begins = null;
      }
    }
  }));
  return out.sort((p, q) => p.begins - q.begins);
}

export interface Declinations {
  /** The Sun's greatest declination then. */ limit: number;
  bodies: { body: Body; dec: number; /** past the Sun's limit */ outOfBounds: boolean }[];
  /** Same declination, same side; or same distance on opposite sides. */ pairs: { a: Body; b: Body; kind: "parallel" | "contraparallel"; orb: number }[];
}
const TEN: Body[] = ["sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn", "uranus", "neptune", "pluto"];
export function declinations(eph: Pick<Ephemeris, "at">, jdUT: number, orb = 1): Declinations {
  const tt = ttFromUt(jdUT), { dpsi, deps } = nutation(tt), limit = meanObliquity(tt) + deps;
  const bodies = TEN.map((body) => { const p = eph.at(body, tt), { dec } = toEquator(p.lon + dpsi, p.lat, limit); return { body, dec, outOfBounds: Math.abs(dec) > limit }; });
  const pairs = bodies.flatMap((a, i) => bodies.slice(i + 1).flatMap((b) => {
    const same = a.dec * b.dec >= 0, o = Math.abs(Math.abs(a.dec) - Math.abs(b.dec));
    return o <= orb ? [{ a: a.body, b: b.body, kind: same ? ("parallel" as const) : ("contraparallel" as const), orb: o }] : [];
  }));
  return { limit, bodies, pairs };
}

// ==== Western methods ===============================================================================
/** Named points and their longitudes, in any one zodiac. */
export type Points = Record<string, number>;
export const ASPECTS: { id: string; angle: number; orb: number; major: boolean }[] = [
  { id: "conjunction", angle: 0, orb: 8, major: true }, { id: "opposition", angle: 180, orb: 8, major: true }, { id: "trine", angle: 120, orb: 7, major: true }, { id: "square", angle: 90, orb: 7, major: true }, { id: "sextile", angle: 60, orb: 5, major: true },
  { id: "quincunx", angle: 150, orb: 2, major: false }, { id: "semisextile", angle: 30, orb: 2, major: false }, { id: "semisquare", angle: 45, orb: 2, major: false }, { id: "sesquiquadrate", angle: 135, orb: 2, major: false },
  { id: "quintile", angle: 72, orb: 1.5, major: false }, { id: "biquintile", angle: 144, orb: 1.5, major: false }, { id: "septile", angle: 360 / 7, orb: 1, major: false }, { id: "novile", angle: 40, orb: 1, major: false }, { id: "decile", angle: 36, orb: 1, major: false },
];
export interface Aspect { a: string; b: string; aspect: string; angle: number; orb: number; /** closing in, parting, or null without speeds */ applying: boolean | null }
/** Aspects among points (or from `points` to `others`), nearest fit first. `widen` scales every orb; speeds (degrees a day) tell applying from separating. */
export function westernAspects(points: Points, opts: { others?: Points; speeds?: Points; otherSpeeds?: Points; widen?: number; majorOnly?: boolean } = {}): Aspect[] {
  const list = ASPECTS.filter((x) => x.major || !opts.majorOnly), k = opts.widen ?? 1, out: Aspect[] = [], A = Object.keys(points), B = opts.others ? Object.keys(opts.others) : A, to = opts.others ?? points;
  A.forEach((a, i) => B.forEach((b, j) => {
    if (!opts.others && j <= i) return;
    const d = diff(points[a], to[b]), gap = Math.abs(d), hit = list.map((x) => ({ x, orb: Math.abs(gap - x.angle) })).filter((h) => h.orb <= h.x.orb * k).sort((p, q) => p.orb / p.x.orb - q.orb / q.x.orb)[0];
    if (!hit) return;
    const va = opts.speeds?.[a], vb = opts.others ? (opts.otherSpeeds?.[b] ?? (opts.speeds ? 0 : undefined)) : opts.speeds?.[b];
    const applying = va === undefined || vb === undefined || va === vb ? null : Math.sign(d) * (va - vb) * (gap - hit.x.angle) < 0;
    out.push({ a, b, aspect: hit.x.id, angle: hit.x.angle, orb: hit.orb, applying });
  }));
  return out.sort((p, q) => p.orb - q.orb);
}
export interface Midpoint { a: string; b: string; lon: number; on: { point: string; orb: number; angle: number }[] }
/** Halfway points of every pair, and which points fall on them by 0, 45, 90, 135 or 180 degrees (Ebertin's 45-degree dial; pass 90 or 360 for a wider one). */
export function midpoints(points: Points, orb = 1.5, dial = 45): Midpoint[] {
  const names = Object.keys(points);
  return names.flatMap((a, i) => names.slice(i + 1).map((b) => {
    const lon = norm360(points[b] + diff(points[a], points[b]) / 2);
    const on = names.filter((p) => p !== a && p !== b).flatMap((p) => { const gap = sep(points[p], lon), angle = Math.round(gap / dial) * dial, o = Math.abs(gap - angle); return o <= orb ? [{ point: p, orb: o, angle }] : []; }).sort((x, y) => x.orb - y.orb);
    return { a, b, lon, on };
  }));
}
/** The nth harmonic chart: every longitude times n. */
export const harmonic = (points: Points, n: number): Points => Object.fromEntries(Object.entries(points).map(([k, v]) => [k, norm360(v * n)]));
/** Mirror points: antiscion across the solstices, contra-antiscion across the equinoxes. Tropical longitudes only. */
export const antiscia = (points: Points): Record<string, { antiscion: number; contra: number }> => Object.fromEntries(Object.entries(points).map(([k, v]) => [k, { antiscion: norm360(180 - v), contra: norm360(-v) }]));

const tropical = (eph: Pick<Ephemeris, "at">, jdUT: number): { lon: Points; speed: Points } => {
  const tt = ttFromUt(jdUT), lon: Points = {}, speed: Points = {};
  for (const b of TEN) { const p = eph.at(b, tt); lon[b] = p.lon; speed[b] = p.speed; }
  return { lon, speed };
};
export interface Progressed { jdUT: number; years: number; arc: number; lon: Points; asc: number; mc: number; directed: Points }
/**
 * Secondary progressions (a day after birth for each year of life) and solar arc directions (every point moved by the progressed Sun's advance).
 * The midheaven moves by the Sun's arc in longitude ("solarArc", the usual choice) or by 0°59'08.33" of right ascension a year ("naibod"); the ascendant follows from it at the birthplace.
 */
export function progress(eph: Pick<Ephemeris, "at">, birthJd: number, nowJd: number, natal: Angles, lat: number, angleBy: "solarArc" | "naibod" = "solarArc"): Progressed {
  const years = (nowJd - birthJd) / 365.24219, jdUT = birthJd + years, was = tropical(eph, birthJd), now = tropical(eph, jdUT), arc = norm360(now.lon.sun - was.lon.sun + (years < 0 ? 180 : 0)) - (years < 0 ? 180 : 0), { eps, dpsi } = natal;
  const mcTrue = angleBy === "solarArc" ? norm360(natal.mc + arc) : atRa(natal.ramc + (years * 3548.33) / 3600, eps), ramc = norm360(toEquator(mcTrue, 0, eps).ra);
  const up = rising(ramc, eps, lat); // inside the polar circles this can be the setting degree, as in `houses`
  const points: Points = { ...was.lon, asc: norm360(natal.asc - dpsi), mc: norm360(natal.mc - dpsi) };
  return { jdUT, years, arc, lon: now.lon, asc: norm360(up + (norm360(up - mcTrue) >= 180 ? 180 : 0) - dpsi), mc: norm360(mcTrue - dpsi), directed: Object.fromEntries(Object.entries(points).map(([k, v]) => [k, norm360(v + arc)])) };
}

/** Lots: ascendant + a - b by day; a and b change places by night where `turns`. Hermetic seven from Paulus Alexandrinus 23; the rest from al-Qabisi 5 and Dorotheus 1-2. */
const LOTS: { id: string; name: string; a: string; b: string; turns: boolean }[] = [
  { id: "fortune", name: "Fortune (Moon)", a: "moon", b: "sun", turns: true }, { id: "spirit", name: "Spirit (Sun)", a: "sun", b: "moon", turns: true },
  { id: "eros", name: "Eros (Venus)", a: "venus", b: "spirit", turns: true }, { id: "necessity", name: "Necessity (Mercury)", a: "fortune", b: "mercury", turns: true },
  { id: "courage", name: "Courage (Mars)", a: "fortune", b: "mars", turns: true }, { id: "victory", name: "Victory (Jupiter)", a: "jupiter", b: "spirit", turns: true }, { id: "nemesis", name: "Nemesis (Saturn)", a: "fortune", b: "saturn", turns: true },
  { id: "father", name: "Father", a: "saturn", b: "sun", turns: true }, { id: "mother", name: "Mother", a: "moon", b: "venus", turns: true }, { id: "siblings", name: "Brothers and sisters", a: "jupiter", b: "saturn", turns: false },
  { id: "children", name: "Children", a: "saturn", b: "jupiter", turns: true }, { id: "marriageMan", name: "Marriage, for a man", a: "venus", b: "saturn", turns: true }, { id: "marriageWoman", name: "Marriage, for a woman", a: "saturn", b: "venus", turns: true },
  { id: "illness", name: "Illness", a: "mars", b: "saturn", turns: true }, { id: "travel", name: "Travel", a: "ninth", b: "ninthLord", turns: false }, { id: "death", name: "Death", a: "eighth", b: "moon", turns: false }, { id: "marriage7", name: "Seventh", a: "seventh", b: "venus", turns: false },
];
const RULERS = ["mars", "venus", "mercury", "moon", "sun", "mercury", "venus", "mars", "jupiter", "saturn", "saturn", "jupiter"];
export interface Lot { id: string; name: string; lon: number; formula: string }
/** The Arabic (Hellenistic) lots. `points` must hold the seven planets, and `asc`. `cusps` (from `houses`) serve the lots that use a house; without them whole signs are used. */
export function lots(points: Points, day: boolean, cusps?: number[] | null): Lot[] {
  const sign = Math.floor(norm360(points.asc) / 30) * 30, cusp = (h: number) => cusps?.[h - 1] ?? norm360(sign + 30 * (h - 1)), have: Points = { ...points, seventh: cusp(7), eighth: cusp(8), ninth: cusp(9) };
  have.ninthLord = points[RULERS[Math.floor(norm360(have.ninth) / 30)]];
  return LOTS.map(({ id, name, a, b, turns }) => {
    const [x, y] = turns && !day ? [b, a] : [a, b], lon = norm360(points.asc + have[x] - have[y]);
    have[id] = lon;
    return { id, name, lon, formula: `asc + ${x} - ${y}` };
  });
}
