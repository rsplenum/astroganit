/**
 * Eclipses of the Sun and Moon: when, how deep, what family, and what is seen from a place.
 *
 * Found from the apparent places of the two lights by Bessel's method, with the sizes NASA's canon uses (Espenak and Meeus, TP-2006-214141 and
 * TP-2009-214172): the Moon's radius 0.272508 of the Earth's for the penumbra and 0.272281 for the umbra, and Danjon's rule for the Earth's shadow.
 * Any ephemeris serves; the long files hold the Moon's distance closer, which matters only for a shadow under a kilometre wide (3 October 1986).
 */
import { RAD, cosd, diff, norm360, sep, sind } from "../angle.ts";
import type { Ephemeris } from "../ephemeris.ts";
import { meanObliquity, nutation, root, sidereal } from "../sky.ts";
import { ttFromUt } from "../time.ts";
import { longTT, type Vec } from "./long-ephemeris.ts";
import { crossing, newMoonAfter, sunDistance, toEquator, topocentric, type Spot } from "./sky-deep.ts";

type Sky = Pick<Ephemeris, "at">;
const RE = 6378.137, FLAT = 1 / 298.257223563, SUN = 696000 / RE, K_PENUMBRA = 0.272508, K_UMBRA = 0.272281, SYNODIC = 29.530588;

export interface SolarEclipse {
  kind: "solar"; type: "total" | "annular" | "hybrid" | "partial";
  /** The axis of the shadow meets the Earth. False with "total" or "annular": only the shadow's edge does, near a pole. */ central: boolean;
  /** Greatest eclipse, Julian day in TT and in UT. */ jdTT: number; jdUT: number;
  /** Least distance of the shadow's axis from the Earth's centre, in Earth radii; north positive. */ gamma: number;
  /** Share of the Sun's width covered at the best place; for a central eclipse the Moon's width over the Sun's. */ magnitude: number;
  saros: number; lunation: number; /** The Sun's place, tropical, mean equinox */ lon: number; node: "Ra" | "Ke";
  /** Where it is greatest. */ place: { lat: number; lon: number; altitude: number; /** km */ width: number | null; /** seconds */ duration: number | null };
  /** The whole Earth's first and last touch of the penumbra, and of the umbra's axis; UT. */ begins: number; ends: number; centralBegins: number | null; centralEnds: number | null;
}
export interface LunarEclipse {
  kind: "lunar"; type: "total" | "partial" | "penumbral"; jdTT: number; jdUT: number; gamma: number;
  /** Share of the Moon's width inside the umbra, and inside the penumbra. */ magnitude: number; penumbral: number;
  saros: number; lunation: number; /** The Moon's place, tropical, mean equinox */ lon: number; node: "Ra" | "Ke";
  /** UT of each touch: penumbra, umbra, total phase, and back. */ p1: number; u1: number | null; u2: number | null; u3: number | null; u4: number | null; p4: number;
}
export type Eclipse = SolarEclipse | LunarEclipse;

const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Both lights from the Earth's centre, in Earth radii, on the true equator of date. */
function lights(eph: Sky, tt: number): { sun: Vec; moon: Vec } {
  const s = eph.at("sun", tt), m = eph.at("moon", tt), { dpsi, deps } = nutation(tt), eps = meanObliquity(tt) + deps;
  const v = (lon: number, lat: number, d: number): Vec => { const e = toEquator(lon + dpsi, lat, eps); return [d * cosd(e.dec) * cosd(e.ra), d * cosd(e.dec) * sind(e.ra), d * sind(e.dec)]; };
  return { sun: v(s.lon, s.lat, (s.dist || sunDistance(eph, tt)) / RE), moon: v(m.lon, m.lat, m.dist / RE) };
}

// ---- Families --------------------------------------------------------------------------------------
/** Lunations are counted from the new Moon of 6 January 2000 (Meeus); NASA's canon counts the same. */
const lunationOf = (jd: number, full: boolean) => Math.round((jd - 2451550.09766 - (full ? SYNODIC / 2 : 0)) / SYNODIC);
/** Each lunation later steps the saros number by 38 in the round of 223; the living families then drift up by one every inex of 358 lunations. */
function saros(lunation: number, full: boolean): number {
  const s = (full ? 124 : 112) + 38 * lunation, middle = (full ? 129 : 136.5) + lunation / 358;
  return s + 223 * Math.round((middle - s) / 223);
}

// ---- Solar -----------------------------------------------------------------------------------------
interface Bessel { x: number; y: number; z: number; k: Vec; i: Vec; j: Vec; l1: number; l2: number; tan1: number; tan2: number }
function bessel(eph: Sky, tt: number): Bessel {
  const { sun, moon } = lights(eph, tt), g: Vec = [sun[0] - moon[0], sun[1] - moon[1], sun[2] - moon[2]], G = Math.sqrt(dot(g, g)), k: Vec = [g[0] / G, g[1] / G, g[2] / G], h = Math.hypot(k[0], k[1]);
  const i: Vec = [-k[1] / h, k[0] / h, 0], j: Vec = [-k[2] * i[1], k[2] * i[0], k[0] * i[1] - k[1] * i[0]], z = dot(moon, k);
  const f1 = Math.asin((SUN + K_PENUMBRA) / G), f2 = Math.asin((SUN - K_UMBRA) / G);
  return { x: dot(moon, i), y: dot(moon, j), z, k, i, j, l1: z * Math.tan(f1) + K_PENUMBRA / Math.cos(f1), l2: z * Math.tan(f2) - K_UMBRA / Math.cos(f2), tan1: Math.tan(f1), tan2: Math.tan(f2) };
}
/** Time of least |value| near t, by a parabola through three instants, twice. */
function least(f: (t: number) => number, t: number, h = 0.02): number {
  for (let n = 0; n < 4; n++) { const a = f(t - h), b = f(t), c = f(t + h); const d = (h * (a - c)) / (2 * (a - 2 * b + c)); t += Math.max(-4 * h, Math.min(4 * h, d)); h /= 4; }
  return t;
}
/** Where the axis meets the ground, as a vector on the equator of date; or the nearest ground when it misses. */
function ground(b: Bessel): { p: Vec; hit: boolean } {
  const q = 1 / (1 - FLAT), m: Vec = [b.x * b.i[0] + b.y * b.j[0], b.x * b.i[1] + b.y * b.j[1], (b.x * b.i[2] + b.y * b.j[2]) * q], k: Vec = [b.k[0], b.k[1], b.k[2] * q];
  const A = dot(k, k), B = dot(m, k), C = dot(m, m) - 1, D = B * B - A * C;
  const s = D >= 0 ? (-B + Math.sqrt(D)) / A : -B / A, p: Vec = [m[0] + s * k[0], m[1] + s * k[1], m[2] + s * k[2]], r = D >= 0 ? 1 : Math.sqrt(dot(p, p));
  return { p: [p[0] / r, p[1] / r, p[2] / r / q], hit: D >= 0 };
}
function solarAt(eph: Sky, conjunctionUt: number): SolarEclipse | null {
  const t0 = ttFromUt(conjunctionUt), moon = eph.at("moon", t0);
  if (Math.abs(moon.lat) > 1.7) return null;
  const miss = (t: number) => { const b = bessel(eph, t); return b.x * b.x + b.y * b.y; }, jdTT = least(miss, t0), b = bessel(eph, jdTT), far = Math.hypot(b.x, b.y);
  const dT = ttFromUt(conjunctionUt) - conjunctionUt, ut = (tt: number) => tt - dT;
  // The Earth's outline seen along the axis is a little flat north to south.
  const edge = (c: Bessel) => Math.sqrt(1 - FLAT * (2 - FLAT) * (1 - c.k[2] ** 2)), out = (c: Bessel) => Math.hypot(c.x, c.y / edge(c)), { p, hit } = ground(b);
  const zeta = dot(p, b.k), xi = dot(p, b.i), eta = dot(p, b.j), m = Math.hypot(xi - b.x, eta - b.y), L1 = b.l1 - zeta * b.tan1, L2 = b.l2 - zeta * b.tan2;
  if (!hit && m >= L1) return null;
  // The vertical stands on the flattened globe, not on its centre.
  const up: Vec = [p[0], p[1], p[2] / (1 - FLAT) ** 2];
  const umbra = hit || m < Math.abs(L2), lst = sidereal(ut(jdTT)), lat = Math.atan2(p[2], Math.hypot(p[0], p[1]) * (1 - FLAT) ** 2) / RAD, lon = norm360(Math.atan2(p[1], p[0]) / RAD - lst + 180) - 180;
  const cross = (f: (t: number) => number, side: number) => { const a = jdTT, z = jdTT + side * 0.2; return f(a) * f(z) < 0 ? ut(side > 0 ? root(f, a, z) : root(f, z, a)) : null; };
  const touch = (t: number) => { const c = bessel(eph, t); return out(c) - 1 - c.l1; }, axis = (t: number) => out(bessel(eph, t)) - 1;
  const centralBegins = hit ? cross(axis, -1) : null, centralEnds = hit ? cross(axis, 1) : null;
  let type: SolarEclipse["type"] = "partial", width: number | null = null, duration: number | null = null;
  if (umbra) {
    type = L2 < 0 ? "total" : "annular";
    if (hit) {
      // The ground is nearest the Moon at the middle of the path and a whole Earth radius farther at its ends: a narrow shadow may be a ring at one and total at the other.
      if (Math.abs(L2) < 0.006) {
        const from = centralBegins! + dT, to = centralEnds! + dT, way = Array.from({ length: 25 }, (_, n) => { const c = bessel(eph, from + ((to - from) * n) / 24), g = ground(c); return c.l2 - (g.hit ? dot(g.p, c.k) : 0) * c.tan2; });
        if (way.some((x) => x > 0 !== L2 > 0)) type = "hybrid";
      }
      // Speed of the shadow over the turning ground.
      const h = 1 / 1440, c = bessel(eph, jdTT + h), a = bessel(eph, jdTT - h), w = (2 * Math.PI * 1.00273790935) * h, spin = (v: Vec, e: Vec) => (-v[1] * e[0] + v[0] * e[1]) * w;
      const dx = (c.x - a.x) / 2 - spin(p, b.i), dy = (c.y - a.y) / 2 - spin(p, b.j), v = Math.hypot(dx, dy);
      duration = ((2 * Math.abs(L2)) / v) * 60;
      // The strip is the shadow cut slantwise by the ground (Espenak's formula).
      width = (2 * Math.abs(L2) * RE) / Math.sqrt(zeta ** 2 + ((xi * dx + eta * dy) / v) ** 2);
    }
  }
  const s = eph.at("sun", jdTT);
  return {
    kind: "solar", type, central: hit, jdTT: longTT(ut(jdTT)), jdUT: ut(jdTT), gamma: Math.sign(b.y) * far, magnitude: hit ? (L1 - L2) / (L1 + L2) : (L1 - m) / (L1 + L2), saros: saros(lunationOf(jdTT, false), false), lunation: lunationOf(jdTT, false), lon: s.lon, node: moon.latSpeed > 0 ? "Ra" : "Ke",
    place: { lat, lon, altitude: hit ? Math.asin(Math.min(1, dot(up, b.k) / Math.sqrt(dot(up, up)))) / RAD : 0, width, duration },
    begins: cross(touch, -1) ?? ut(jdTT), ends: cross(touch, 1) ?? ut(jdTT), centralBegins, centralEnds,
  };
}

// ---- Lunar -----------------------------------------------------------------------------------------
function shadow(eph: Sky, tt: number): { gap: number; gamma: number; moon: number; umbra: number; penumbra: number } {
  const { sun, moon } = lights(eph, tt), S = Math.sqrt(dot(sun, sun)), M = Math.sqrt(dot(moon, moon)), anti: Vec = [-sun[0] / S, -sun[1] / S, -sun[2] / S];
  const c = dot(moon, anti) / M, cr = Math.sqrt(Math.max(0, 1 - c * c)), gap = Math.atan2(cr, c) / RAD;
  // Danjon: the air makes the Earth's radius at 45 degrees cast a shadow one 85th larger.
  const pm = (1.01 * Math.asin(1 / M)) / RAD, ps = Math.asin(1 / S) / RAD, ss = Math.asin(SUN / S) / RAD;
  const north = moon[2] - dot(moon, anti) * anti[2];
  return { gap, gamma: Math.sign(north) * cr * M, moon: Math.asin(K_PENUMBRA / M) / RAD, umbra: pm + ps - ss, penumbra: pm + ps + ss };
}
function lunarAt(eph: Sky, oppositionUt: number): LunarEclipse | null {
  const t0 = ttFromUt(oppositionUt), moon = eph.at("moon", t0), dT = t0 - oppositionUt, ut = (tt: number) => tt - dT;
  if (Math.abs(moon.lat) > 1.8) return null;
  const jdTT = least((t) => shadow(eph, t).gamma ** 2, t0), s = shadow(eph, jdTT), depth = (r: number) => (r + s.moon - s.gap) / (2 * s.moon), penumbral = depth(s.penumbra), magnitude = depth(s.umbra);
  if (penumbral <= 0) return null;
  const touch = (reach: (x: ReturnType<typeof shadow>) => number, side: number) => { const f = (t: number) => { const x = shadow(eph, t); return x.gap - reach(x); }; return f(jdTT) < 0 ? ut(side < 0 ? root(f, jdTT - 0.2, jdTT) : root(f, jdTT, jdTT + 0.2)) : null; };
  const P = (x: ReturnType<typeof shadow>) => x.penumbra + x.moon, U = (x: ReturnType<typeof shadow>) => x.umbra + x.moon, T = (x: ReturnType<typeof shadow>) => x.umbra - x.moon, n = lunationOf(jdTT, true);
  return {
    kind: "lunar", type: magnitude >= 1 ? "total" : magnitude > 0 ? "partial" : "penumbral", jdTT: longTT(ut(jdTT)), jdUT: ut(jdTT), gamma: s.gamma, magnitude, penumbral, saros: saros(n, true), lunation: n, lon: eph.at("moon", jdTT).lon, node: moon.latSpeed > 0 ? "Ra" : "Ke",
    p1: touch(P, -1)!, u1: touch(U, -1), u2: touch(T, -1), u3: touch(T, 1), u4: touch(U, 1), p4: touch(P, 1)!,
  };
}

// ---- Lists -----------------------------------------------------------------------------------------
/** Every eclipse whose greatest moment falls between two instants (UT Julian days), in order. The ephemeris must cover the span and a month each side. */
export function eclipses(eph: Sky, fromJd: number, toJd: number, kind: "solar" | "lunar" | "both" = "both"): Eclipse[] {
  const out: Eclipse[] = [], seek = (angle: number, at: (eph: Sky, t: number) => Eclipse | null) => {
    for (let t = newMoonAfter(eph, fromJd - 2, angle); t < toJd + 1; t = newMoonAfter(eph, t + 25, angle)) { const e = at(eph, t); if (e && e.jdUT >= fromJd && e.jdUT < toJd) out.push(e); }
  };
  if (kind !== "lunar") seek(0, solarAt);
  if (kind !== "solar") seek(180, lunarAt);
  return out.sort((a, b) => a.jdUT - b.jdUT);
}
/** The eclipses a birth is read against: the last of the Sun and of the Moon before it, and the first of each after. Needs the sky covered for 400 days both ways. */
export function aroundBirth(eph: Sky, birthJd: number): { solarBefore: SolarEclipse; lunarBefore: LunarEclipse; solarAfter: SolarEclipse; lunarAfter: LunarEclipse } {
  const last = <T extends Eclipse>(k: "solar" | "lunar") => eclipses(eph, birthJd - 370, birthJd, k).at(-1) as T, next = <T extends Eclipse>(k: "solar" | "lunar") => eclipses(eph, birthJd, birthJd + 370, k)[0] as T;
  return { solarBefore: last("solar"), lunarBefore: last("lunar"), solarAfter: next("solar"), lunarAfter: next("lunar") };
}
/** Of a list, those that fall on given points (tropical, mean equinox): within `orb` degrees, or opposite. */
export function eclipsesOn(list: Eclipse[], points: Record<string, number>, orb = 3): { eclipse: Eclipse; point: string; how: "on" | "opposite"; orb: number }[] {
  return list.flatMap((eclipse) => Object.entries(points).map(([point, lon]) => {
    const on = sep(eclipse.lon, lon), how: "on" | "opposite" = on < 90 ? "on" : "opposite";
    return { eclipse, point, how, orb: Math.min(on, 180 - on) };
  }).filter((x) => x.orb <= orb));
}

// ---- From one place --------------------------------------------------------------------------------
export interface Sutak {
  /** From the start of the fourth (Sun) or third (Moon) prahara before the one in which the eclipse begins here. */ begins: number; ends: number;
  /** For children, the old and the sick: one prahara. */ tenderBegins: number;
  /** The plain reckoning some use: 12 hours before the Sun's, 9 before the Moon's. */ byHours: number;
}
export interface LocalEclipse {
  visible: boolean; why: string | null;
  /** The touches as they would be seen here with nothing in the way, UT. Sun: `totalBegins` is the start of totality or of the ring. */
  begins: number; totalBegins: number | null; maximum: number; totalEnds: number | null; ends: number;
  /** What can be seen: between rising and setting. */ seenFrom: number | null; seenTo: number | null; /** the deepest moment that can be seen */ best: number | null;
  /** At `best` (or the maximum when nothing is seen): share of width and of face covered, height above the horizon and bearing. */ magnitude: number; obscuration: number; altitude: number; azimuth: number;
  sutak: Sutak | null;
}
/** Share of a disc of radius a hidden by one of radius b, their centres d apart. */
function hidden(a: number, b: number, d: number): number {
  if (d >= a + b) return 0;
  if (d <= Math.abs(a - b)) return b >= a ? 1 : (b / a) ** 2;
  const p = Math.acos((d * d + a * a - b * b) / (2 * d * a)), q = Math.acos((d * d + b * b - a * a) / (2 * d * b));
  return (a * a * (p - Math.sin(2 * p) / 2) + b * b * (q - Math.sin(2 * q) / 2)) / (Math.PI * a * a);
}
/** The starts of the last nine praharas up to an instant: a quarter each of day and night, from sunrise and sunset. Null in polar day or night. */
function praharas(eph: Sky, jd: number, s: Spot): number[] | null {
  const marks: { t: number; rise: boolean }[] = [];
  let t = jd - 2.2;
  for (let i = 0; i < 9 && t < jd + 1.2; i++) {
    const r = crossing(eph, "sun", t, s, "rise", -0.8333), d = crossing(eph, "sun", t, s, "set", -0.8333);
    if (r === null || d === null) return null;
    marks.push({ t: Math.min(r, d), rise: r < d }); t = Math.min(r, d) + 0.005;
  }
  const starts = marks.slice(0, -1).flatMap((m, i) => [0, 1, 2, 3].map((k) => m.t + ((marks[i + 1].t - m.t) * k) / 4));
  return starts.filter((x) => x <= jd + 1e-6);
}
/** "Let no one eat for four yamas before the Sun is seized, nor for three before the Moon; children, the old and the sick excepted": the rule as the Nirnaya-sindhu and Dharma-sindhu give it and printed panchangs reckon it. */
function sutakFor(eph: Sky, from: number, to: number, s: Spot, sun: boolean): Sutak {
  // A Moon that rises eclipsed comes up within minutes of sunset; almanacs then count from the night's first prahara.
  const dusk = !sun && topocentric(eph, "sun", from, s).alt > -0.8333 ? crossing(eph, "sun", from, s, "set", -0.8333) : null, night = dusk !== null && dusk - from < 0.25 ? dusk + 1e-5 : from; // near sunrise she is setting, and the count is from then
  const p = praharas(eph, night, s), n = sun ? 4 : 3, byHours = from - (sun ? 12 : 9) / 24;
  return { begins: p?.at(-1 - n) ?? byHours, ends: to, tenderBegins: p?.at(-2) ?? from - 3 / 24, byHours };
}

/** What one place sees of an eclipse. Heights are to sea level's horizon; the Sun and Moon count as up from the moment their edge shows. */
export function localEclipse(eph: Sky, e: Eclipse, s: Spot): LocalEclipse {
  if (e.kind === "lunar") {
    const from = e.u1 ?? e.p1, to = e.u4 ?? e.p4, up = (t: number) => topocentric(eph, "moon", t, s).alt > -0.83, w = upWindow(from, to, up), best = w && Math.max(w[0], Math.min(w[1], e.jdUT)), at = best ?? e.jdUT;
    const k = shadow(eph, ttFromUt(at)), r = e.u1 === null ? k.penumbra : k.umbra, h = topocentric(eph, "moon", at, s);
    return {
      visible: !!w && e.u1 !== null, why: !w ? "The Moon is below the horizon here throughout" : e.u1 === null ? "Only the faint outer shadow touches the Moon: the eye sees almost nothing, and no sutak is kept" : null,
      begins: from, totalBegins: e.u2, maximum: e.jdUT, totalEnds: e.u3, ends: to, seenFrom: w?.[0] ?? null, seenTo: w?.[1] ?? null, best,
      magnitude: Math.max(0, (r + k.moon - k.gap) / (2 * k.moon)), obscuration: hidden(k.moon, r, k.gap), altitude: h.alt, azimuth: h.az, sutak: w && e.u1 !== null ? sutakFor(eph, w[0], w[1], s, false) : null,
    };
  }
  const look = (t: number, k = K_PENUMBRA) => {
    const a = topocentric(eph, "sun", t, s), m = topocentric(eph, "moon", t, s), gap = Math.hypot(diff(a.lon, m.lon) * cosd((a.lat + m.lat) / 2), a.lat - m.lat);
    return { gap, sun: Math.asin((SUN * RE) / a.dist) / RAD, moon: Math.asin((k * RE) / m.dist) / RAD, alt: a.alt, az: a.az };
  };
  let peak = e.jdUT, width = 0.16;
  for (let n = 0; n < 5; n++) { const ts = Array.from({ length: 21 }, (_, i) => peak + (i - 10) * (width / 10)); peak = ts.reduce((x, t) => (look(t).gap < look(x).gap ? t : x), peak); width /= 8; }
  peak = least((t) => look(t).gap ** 2, peak, 0.002);
  const at = look(peak), none = at.gap >= at.sun + at.moon;
  if (none) return { visible: false, why: "The Moon's shadow passes this place by", begins: peak, totalBegins: null, maximum: peak, totalEnds: null, ends: peak, seenFrom: null, seenTo: null, best: null, magnitude: 0, obscuration: 0, altitude: at.alt, azimuth: at.az, sutak: null };
  const outer = (t: number) => { const x = look(t); return x.gap - x.sun - x.moon; }, inner = (t: number) => { const x = look(t, K_UMBRA); return x.gap - Math.abs(x.sun - x.moon); }, full = inner(peak) < 0;
  const begins = root(outer, peak - 0.11, peak), ends = root(outer, peak, peak + 0.11), totalBegins = full ? root(inner, peak - 0.02, peak) : null, totalEnds = full ? root(inner, peak, peak + 0.02) : null;
  const w = upWindow(begins, ends, (t) => look(t).alt > -0.8333), best = w && Math.max(w[0], Math.min(w[1], peak)), x = look(best ?? peak), y = look(best ?? peak, K_UMBRA);
  return {
    visible: !!w, why: w ? null : "The Sun is below the horizon here throughout", begins, totalBegins, maximum: peak, totalEnds, ends, seenFrom: w?.[0] ?? null, seenTo: w?.[1] ?? null, best,
    magnitude: full && best === peak ? y.moon / y.sun : (x.sun + x.moon - x.gap) / (2 * x.sun), obscuration: hidden(x.sun, x.moon, x.gap), altitude: x.alt, azimuth: x.az, sutak: w && sutakFor(eph, w[0], w[1], s, true),
  };
}
/** The part of a span in which something is up: first and last such moment, or null. */
function upWindow(from: number, to: number, up: (t: number) => boolean): [number, number] | null {
  const n = 48, ts = Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n), on = ts.map(up), a = on.indexOf(true), b = on.lastIndexOf(true);
  if (a < 0) return null;
  const edge = (off: number, lit: number) => { for (let i = 0; i < 24; i++) { const m = (off + lit) / 2; if (up(m)) lit = m; else off = m; } return lit; };
  return [a ? edge(ts[a - 1], ts[a]) : from, b < n ? edge(ts[b + 1], ts[b]) : to];
}
