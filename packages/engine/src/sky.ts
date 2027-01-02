/** Sky geometry: sidereal time, nutation, ayanamsa, ascendant, houses, rising and setting. */
import tables from "./tables.json" with { type: "json" };
import { RAD, norm360, diff, sind, cosd, tand } from "./angle.ts";
import { centuries, ttFromUt } from "./time.ts";
import type { Ephemeris } from "./ephemeris.ts";

/** Mean obliquity of the ecliptic, IAU 2006, degrees. */
export function meanObliquity(jdTT: number): number {
  const T = centuries(jdTT);
  return (84381.406 + T * (-46.836769 + T * (-0.0001831 + T * (0.0020034 + T * (-5.76e-7 - 4.34e-8 * T))))) / 3600;
}

/** Nutation in longitude and obliquity, degrees (largest IAU 2000B terms). */
export function nutation(jdTT: number): { dpsi: number; deps: number } {
  const T = centuries(jdTT);
  const l = 134.96340251 + 477198.8675605 * T, lp = 357.52910918 + 35999.0502911 * T;
  const F = 93.27209062 + 483202.0174577 * T, D = 297.85019547 + 445267.1114469 * T, O = 125.04455501 - 1934.1362619 * T;
  let p = 0, e = 0;
  for (const [a, b, c, d, o, ps, pst, ec, ect] of tables.nutation) {
    const x = (a * l + b * lp + c * F + d * D + o * O) * RAD;
    p += (ps + pst * T) * Math.sin(x);
    e += (ec + ect * T) * Math.cos(x);
  }
  return { dpsi: p / 3600, deps: e / 3600 };
}

/** Accumulated general precession in longitude since J2000, IAU 2006, degrees. */
export function precession(jdTT: number): number {
  const T = centuries(jdTT);
  return (T * (5028.796195 + T * (1.1054348 + T * (0.00007964 + T * (-0.000023857 - 3.83e-8 * T))))) / 3600;
}

export type Ayanamsa = "lahiri" | "trueChitra" | "truePushya" | "raman" | "kp" | "yukteshwar" | "faganBradley";
const J1900 = 2415020;
const LAHIRI_EPOCH = 2435553.5;
/** [epoch (TT), mean ayanamsa then]. Lahiri: 23°15'00.658" from the true equinox on 21 March 1956
 *  (Indian Astronomical Ephemeris), less that day's nutation. */
const EPOCHS: Partial<Record<Ayanamsa, [number, number]>> = {
  lahiri: [LAHIRI_EPOCH, 23 + 15 / 60 + 0.658 / 3600 - nutation(LAHIRI_EPOCH).dpsi],
  raman: [J1900, 360 - 338.98556],
  kp: [J1900, 360 - 337.636111],
  yukteshwar: [J1900, 360 - 338.917778],
  faganBradley: [2433282.42346, 24.042044444],
};
/** Stars that fix the "true" ayanamsas: J2000 RA, Dec (deg), proper motion (mas/yr, RA with cos dec), sidereal place. */
const STARS: Partial<Record<Ayanamsa, [number, number, number, number, number]>> = {
  trueChitra: [201.298247, -11.161319, -42.35, -30.67, 180],
  truePushya: [131.171247, 18.154309, -17.67, -229.26, 106],
};

function starLongitude([ra, dec, pmRa, pmDec]: number[], jdTT: number): number {
  const y = (jdTT - 2451545) / 365.25, T = y / 100;
  const a = ra + (pmRa / cosd(dec) / 3.6e6) * y, d = dec + (pmDec / 3.6e6) * y, e = meanObliquity(2451545);
  let x = cosd(d) * cosd(a), yy = cosd(d) * sind(a), z = sind(d);
  [yy, z] = [yy * cosd(e) + z * sind(e), -yy * sind(e) + z * cosd(e)];
  // Move from the ecliptic of J2000 to the ecliptic of date.
  const piA = (T * (46.998973 + T * (-0.0334926 - 0.00012559 * T))) / 3600;
  const PiA = 174.873174 + (T * (-867.919986 + 0.152 * T)) / 3600;
  const pA = precession(jdTT);
  const [u, v] = [x * cosd(PiA) + yy * sind(PiA), -x * sind(PiA) + yy * cosd(PiA)];
  const v2 = v * cosd(piA) + z * sind(piA);
  return norm360(Math.atan2(v2, u) / RAD + PiA + pA);
}

/** Mean ayanamsa in degrees: take this from a mean-equinox longitude to get the sidereal one. */
export function ayanamsa(kind: Ayanamsa, jdTT: number): number {
  const s = STARS[kind];
  if (s) return norm360(starLongitude(s, jdTT) - s[4]);
  const [t0, a0] = EPOCHS[kind]!;
  return a0 + precession(jdTT) - precession(t0);
}

/** Greenwich apparent sidereal time, degrees. */
export function sidereal(jdUT: number): number {
  const jdTT = ttFromUt(jdUT), T = centuries(jdTT), du = jdUT - 2451545;
  const era = 360 * (0.779057273264 + 0.00273781191135448 * du + (((jdUT % 1) + 1) % 1));
  const gmst = era + (0.014506 + T * (4612.156534 + T * (1.3915817 + T * (-4.4e-7 - 2.9956e-5 * T)))) / 3600;
  const { dpsi } = nutation(jdTT);
  return norm360(gmst + dpsi * cosd(meanObliquity(jdTT)));
}

export interface Angles { asc: number; mc: number; ramc: number; eps: number; dpsi: number }
/** Ascendant and midheaven, tropical, true equinox of date. */
export function angles(jdUT: number, lat: number, lon: number): Angles {
  const jdTT = ttFromUt(jdUT), { dpsi, deps } = nutation(jdTT), eps = meanObliquity(jdTT) + deps;
  const ramc = norm360(sidereal(jdUT) + lon);
  const mc = norm360(Math.atan2(sind(ramc), cosd(ramc) * cosd(eps)) / RAD), asc = ascOf(ramc, eps, lat);
  // The rising degree always follows the midheaven within half a circle. Inside the polar circles the formula can give the one that sets.
  return { asc: norm360(asc - mc) >= 180 ? norm360(asc + 180) : asc, mc, ramc, eps, dpsi };
}
function ascOf(ramc: number, eps: number, lat: number): number {
  return norm360(Math.atan2(cosd(ramc), -(sind(ramc) * cosd(eps) + tand(lat) * sind(eps))) / RAD);
}

/** Placidus cusps 1-12 (tropical). Beyond the polar circles they do not exist, so null is returned. */
export function placidus(a: Angles, lat: number): number[] | null {
  if (Math.abs(lat) >= 90 - a.eps) return null;
  const cusp = (offset: number, frac: number, night: boolean) => {
    let ra = a.ramc + offset, lon = 0;
    for (let i = 0; i < 60; i++) {
      lon = norm360(Math.atan2(sind(ra), cosd(ra) * cosd(a.eps)) / RAD);
      const dec = Math.asin(sind(a.eps) * sind(lon)) / RAD;
      const ad = Math.asin(Math.max(-1, Math.min(1, tand(lat) * tand(dec)))) / RAD;
      const next = night ? a.ramc + 180 - (90 - ad) * frac : a.ramc + (90 + ad) * frac;
      if (Math.abs(diff(next, ra)) < 1e-9) break;
      ra = next;
    }
    return lon;
  };
  const c11 = cusp(30, 1 / 3, false), c12 = cusp(60, 2 / 3, false), c2 = cusp(120, 2 / 3, true), c3 = cusp(150, 1 / 3, true);
  const o = (x: number) => norm360(x + 180);
  return [a.asc, c2, c3, o(a.mc), o(c11), o(c12), o(a.asc), o(c2), o(c3), a.mc, c11, c12];
}

/** Sripati (Porphyry) house MIDDLES 1-12: the bhava madhyas used in Parashari chalit. */
export function sripatiMiddles(asc: number, mc: number): number[] {
  const q1 = norm360(asc - mc) / 3, q2 = (180 - norm360(asc - mc)) / 3;
  const m = [asc, asc + q2, asc + 2 * q2, mc + 180, mc + 180 + q1, mc + 180 + 2 * q1];
  return [...m, ...m.map((x) => x + 180)].map(norm360);
}

const equatorial = (lon: number, lat: number, eps: number) => ({
  ra: norm360(Math.atan2(sind(lon) * cosd(eps) - tand(lat) * sind(eps), cosd(lon)) / RAD),
  dec: Math.asin(sind(lat) * cosd(eps) + cosd(lat) * sind(eps) * sind(lon)) / RAD,
});
/** Declination, degrees, from tropical longitude and latitude. */
export const declination = (lon: number, lat: number, jdTT: number) => equatorial(lon, lat, meanObliquity(jdTT)).dec;

export type RiseRule = "limb" | "centre";
/**
 * Next rising or setting after an instant (UT Julian day), or null where the body stays up or down.
 * "limb": top edge touches the horizon, with refraction (what the eye sees; printed panchangs).
 * "centre": centre of the disc on the true horizon (the older siddhantic rule).
 */
export function riseSet(eph: Ephemeris, body: "sun" | "moon", jdUT: number, lat: number, lon: number, what: "rise" | "set", rule: RiseRule = "limb"): number | null {
  const alt = (t: number) => {
    const tt = ttFromUt(t), p = eph.at(body, tt), { dpsi, deps } = nutation(tt);
    const { ra, dec } = equatorial(p.lon + dpsi, p.lat, meanObliquity(tt) + deps);
    const h = sidereal(t) + lon - ra;
    const a = Math.asin(sind(lat) * sind(dec) + cosd(lat) * cosd(dec) * cosd(h)) / RAD;
    let h0 = 0;
    if (rule === "limb") h0 = -0.5667 - (body === "sun" ? 0.2666 : 0.2725 * Math.asin(6378.14 / p.dist) / RAD);
    const parallax = body === "moon" ? Math.asin(6378.14 / p.dist) / RAD : 0.00244;
    return a - parallax - h0;
  };
  const step = 1 / 48, s = what === "rise" ? 1 : -1;
  let t = jdUT, a = alt(t) * s;
  for (let i = 0; i < 60; i++) {
    const t2 = t + step, b = alt(t2) * s;
    if (a < 0 && b >= 0) return root((x) => alt(x) * s, t, t2);
    t = t2; a = b;
  }
  return null;
}

/** Root of f in [a, b] where f changes sign, to about a hundredth of a second. */
export function root(f: (x: number) => number, a: number, b: number): number {
  let fa = f(a), fb = f(b);
  for (let i = 0; i < 80 && b - a > 1e-7; i++) {
    let m = a - (fa * (b - a)) / (fb - fa);
    if (!(m > a && m < b) || i % 3 === 2) m = (a + b) / 2;
    const fm = f(m);
    if (Math.sign(fm) === Math.sign(fa)) { a = m; fa = fm; } else { b = m; fb = fm; }
  }
  return (a + b) / 2;
}

/** First instant after `from` when a growing angle reaches `target` degrees. `rate` is its typical speed a day. */
export function whenReaches(angle: (jd: number) => number, target: number, from: number, rate: number): number {
  let gap = norm360(target - angle(from));
  let t = from + gap / rate;
  for (let i = 0; i < 12; i++) {
    const e = diff(target, angle(t));
    t += e / rate;
    if (Math.abs(e) < 1e-7) break;
  }
  return t;
}

/** Mean lunar node, mean equinox of date. */
export function meanNode(jdTT: number): number {
  const T = centuries(jdTT);
  return norm360(125.0445479 - 1934.1362891 * T + 0.0020754 * T * T + (T * T * T) / 467441 - (T * T * T * T) / 60616000);
}
