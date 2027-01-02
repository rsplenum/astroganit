/**
 * The sky from 5400 BC to 5400 AD, from NASA JPL DE441 (tools/ephemeris/build_long.py makes the files),
 * with the long-term precession of Vondrak, Capitaine and Wallace (2011), the Earth's measured spin back to
 * 720 BC (Morrison, Stephenson, Hohenkerk and Zawilski 2021), and the Julian calendar.
 */
import manifest from "../../data/long/manifest.json" with { type: "json" };
import { RAD, cosd, norm360, sind } from "../angle.ts";
import { Ephemeris, type Body, type Loader, type Sky } from "../ephemeris.ts";
import { meanObliquity, precession } from "../sky.ts";
import { deltaT, J2000, jdFromMs, msFromJd } from "../time.ts";

export type Vec = [number, number, number];
type Mat = [Vec, Vec, Vec];
const ARC = 1 / 3600;
export const AU = 149597870.7;
/** Light: km in a day. */
const C = 299792.458 * 86400;
const GM_SUN = 1.32712440041e11 * 86400 ** 2;
/** The Moon's share of the Earth-Moon pair (DE441: the Earth is 81.30056822 Moons). */
const MOON_SHARE = 1 / 82.3005682214972;
export const LONG_FIRST_JD = manifest.jd0;
export const LONG_LAST_JD = manifest.jd0 + manifest.chunkDays * manifest.chunks;

const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const scale = (a: Vec, k: number): Vec => [a[0] * k, a[1] * k, a[2] * k];
const add = (a: Vec, b: Vec, k = 1): Vec => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const unit = (a: Vec) => scale(a, 1 / Math.sqrt(dot(a, a)));
const turn = (m: Mat, v: Vec): Vec => [dot(m[0], v), dot(m[1], v), dot(m[2], v)];

// ---- Precession good for 200 000 years -------------------------------------------------------------
// Vondrak, Capitaine, Wallace, A&A 534, A22 (2011), with the 2012 corrigendum: the poles of the ecliptic (P, Q) and of the
// equator (X, Y). Rows of the periodic part: period in centuries, then cos and sin terms, arcseconds.
const PQ_POLY = [[5851.607687, -0.1189, -0.00028913, 1.01e-7], [-1600.8863, 1.1689818, -2e-7, -4.37e-7]];
const PQ = [
  [708.15, -5486.751211, -684.66156, 667.66673, -5523.863691], [2309, -17.127623, 2446.28388, -2354.886252, -549.74745],
  [1620, -617.517403, 399.671049, -428.152441, -310.998056], [492.2, 413.44294, -356.652376, 376.202861, 421.535876],
  [1183, 78.614193, -186.387003, 184.778874, -36.776172], [622, -180.732815, -316.80007, 335.321713, -145.278396],
  [882, -87.676083, 198.296701, -185.138669, -34.74445], [547, 46.140315, 101.135679, -120.97283, 22.885731],
];
const XY_POLY = [[5453.282155, 0.4252841, -0.00037173, -1.52e-7], [-73750.93035, -0.7675452, -0.00018725, 2.31e-7]];
const XY = [
  [256.75, -819.940624, 75004.344875, 81491.287984, 1558.515853], [708.15, -8444.676815, 624.033993, 787.163481, 7774.939698],
  [274.2, 2600.009459, 1251.136893, 1251.296102, -2219.534038], [241.45, 2755.17563, -1102.212834, -1257.950837, -2523.969396],
  [2309, -167.659835, -2660.66498, -2966.79973, 247.850422], [492.2, 871.855056, 699.291817, 639.744522, -846.485643],
  [396.1, 44.769698, 153.16722, 131.600209, -1393.124055], [288.9, -512.313065, -950.865637, -445.040117, 368.526116],
  [231.1, -819.415595, 499.754645, 584.522874, 749.045012], [1610, -538.071099, -145.18821, -89.756563, 444.704518],
  [620, -189.793622, 558.116553, 524.42963, 235.934465], [157.87, -402.922932, -23.923029, -13.549067, 374.049623],
  [220.3, 179.516345, -165.405086, -210.157124, -171.33018], [1200, -9.814756, 9.344131, -44.919798, -22.899655],
];
const EPS0 = 84381.406 / 3600;
function pole(poly: number[][], per: number[][], T: number): [number, number] {
  let x = 0, y = 0;
  for (const [p, c1, c2, s1, s2] of per) {
    const a = (2 * Math.PI * T) / p, s = Math.sin(a), c = Math.cos(a);
    x += c * c1 + s * s1; y += c * c2 + s * s2;
  }
  const f = (q: number[]) => q[0] + T * (q[1] + T * (q[2] + T * q[3]));
  return [(x + f(poly[0])) * ARC * RAD, (y + f(poly[1])) * ARC * RAD];
}
/** From the fixed ecliptic of J2000 to that fixed frame's equator. */
const toEquator = (v: Vec): Vec => [v[0], v[1] * cosd(EPS0) - v[2] * sind(EPS0), v[1] * sind(EPS0) + v[2] * cosd(EPS0)];
const toEcliptic = (v: Vec): Vec => [v[0], v[1] * cosd(EPS0) + v[2] * sind(EPS0), -v[1] * sind(EPS0) + v[2] * cosd(EPS0)];

export interface Frame {
  /** Rows: equinox, 90 degrees on, and pole of the mean ecliptic of date, in the fixed ecliptic of J2000. */
  ecliptic: Mat;
  /** Mean obliquity, degrees. */
  obliquity: number;
  /** General precession in longitude since J2000, degrees, counted along the moving ecliptic. */
  precession: number;
}
const frames = new Map<number, Frame>();
/** The mean ecliptic and equinox of a date, any date from 200 000 BC. */
export function frameOf(jdTT: number): Frame {
  const known = frames.get(jdTT);
  if (known) return known;
  const T = (jdTT - J2000) / 36525;
  const [p, q] = pole(PQ_POLY, PQ, T), [x, y] = pole(XY_POLY, XY, T);
  const w = Math.sqrt(Math.max(0, 1 - p * p - q * q)), s = sind(EPS0), c = cosd(EPS0);
  // Both poles on the mean equator of J2000, then into its ecliptic.
  const k = toEcliptic([p, -q * c - w * s, -q * s + w * c]), n = toEcliptic([x, y, Math.sqrt(Math.max(0, 1 - x * x - y * y))]);
  const e = unit(cross(n, k)), f = cross(k, e);
  // Carry the old equinox to the new plane by the shortest turn and read its longitude: what the equinox has slipped.
  const from = add([1, 0, 0], add(k, [0, 0, 1]), -k[0] / (1 + k[2]));
  let slip = Math.atan2(dot(f, from), dot(e, from)) / RAD;
  slip += 360 * Math.round(((5028.796 * T) / 3600 - slip) / 360);
  const frame: Frame = { ecliptic: [e, f, k], obliquity: Math.acos(Math.min(1, dot(k, n))) / RAD, precession: slip };
  if (frames.size > 64) frames.clear();
  frames.set(jdTT, frame);
  return frame;
}
export const longPrecession = (jdTT: number) => frameOf(jdTT).precession;
export const longObliquity = (jdTT: number) => frameOf(jdTT).obliquity;

/** Direction (fixed ecliptic of J2000) of a star from its J2000 place: RA, Dec in degrees, proper motion in mas a year (RA with cos dec), parallax mas and radial speed km/s where known. */
export function starVector([ra, dec, pmRa, pmDec, px = 0, rv = 0]: number[], jdTT: number): Vec {
  const y = (jdTT - J2000) / 365.25, r: Vec = [cosd(dec) * cosd(ra), cosd(dec) * sind(ra), sind(dec)];
  const east: Vec = [-sind(ra), cosd(ra), 0], north: Vec = [-sind(dec) * cosd(ra), -sind(dec) * sind(ra), cosd(dec)];
  const mas = RAD / 3.6e6, along = rv * px * 1e-3 * (1 / 4.740470446) * (RAD / 3600);
  let v = add(add(r, east, pmRa * mas * y), north, pmDec * mas * y);
  v = add(v, r, along * y);
  return toEcliptic(unit(v));
}
/** Mean longitude and latitude of date of a fixed direction. */
export function onDate(v: Vec, jdTT: number): { lon: number; lat: number; dist: number } {
  const u = turn(frameOf(jdTT).ecliptic, v), r = Math.sqrt(dot(u, u));
  return { lon: norm360(Math.atan2(u[1], u[0]) / RAD), lat: Math.asin(u[2] / r) / RAD, dist: r };
}

// ---- Delta T ---------------------------------------------------------------------------------------
/** Cubics for TT - UT, seconds: from year, to year, then falling powers of (year - from) / (to - from).
 *  Table S15 (2020 version) of Morrison et al., Proc. R. Soc. A 477, 20200776 (2021). From 1850 on the engine's own table serves. */
const S15 = [
  [-720, -100, 409.16, 776.247, -9999.586, 20371.848], [-100, 400, -503.433, 1303.151, -5822.27, 11557.668],
  [400, 1000, 1085.087, -298.291, -5671.519, 6535.116], [1000, 1150, -25.346, 184.811, -753.21, 1650.393],
  [1150, 1300, -24.641, 108.771, -459.628, 1056.647], [1300, 1500, -29.414, 61.953, -421.345, 681.149],
  [1500, 1600, 16.197, -6.572, -192.841, 292.343], [1600, 1650, 3.018, 10.505, -78.697, 109.127],
  [1650, 1720, -2.127, 38.333, -68.089, 43.952], [1720, 1800, -37.939, 41.731, 2.507, 12.068],
  [1800, 1810, 1.918, -1.126, -3.481, 18.367], [1810, 1820, -3.812, 4.629, 0.021, 15.678],
  [1820, 1830, 3.25, -6.806, -2.157, 16.516], [1830, 1840, -0.096, 2.944, -6.018, 10.804], [1840, 1850, -0.539, 2.658, -0.416, 7.634],
];
const yearOf = (jd: number) => 2000 + (jd - 2451544.5) / 365.25;
/** The long trend of Stephenson, Morrison and Hohenkerk (2016). */
const trend = (y: number) => -320 + 32.5 * ((y - 1825) / 100) ** 2;
const trendSlope = (y: number) => (65 * (y - 1825)) / 1e4;
function join(y: number, a: number, b: number, fa: number, da: number, fb: number, db: number): number {
  const h = b - a, t = (y - a) / h, u = 1 - t;
  return u * u * (1 + 2 * t) * fa + t * t * (3 - 2 * t) * fb + h * t * u * (u * da - t * db);
}
/**
 * TT - UT in seconds for any year. 720 BC to 1850 from eclipses and occultations people wrote down; before that the long trend,
 * which may be wrong by minutes at 1000 BC and by hours at 5000 BC. After 2150 the trend again.
 * The Moon of DE441 is dragged a little harder (-25.936"/cy2) than the one the table was made with (-25.82), and the last term allows for it.
 */
export function longDeltaT(jdUT: number): number {
  const y = yearOf(jdUT);
  if (y > 2150) {
    const end = 2451544.5 + 150 * 365.25, v = deltaT(end), d = v - deltaT(end - 365.25);
    return y > 2500 ? trend(y) : join(y, 2150, 2500, v, d, trend(2500), trendSlope(2500));
  }
  if (y >= 1850) return deltaT(jdUT);
  const tidal = 1.0564e-5 * ((y - 1955) ** 2 - (1850 - 1955) ** 2);
  const s = S15.find((r) => y >= r[0] && y < r[1]);
  if (s) {
    const t = (y - s[0]) / (s[1] - s[0]), v = s[5] + t * (s[4] + t * (s[3] + t * s[2]));
    // The engine's table and S15 differ by under two seconds in 1850; close the gap over thirty years.
    const gap = y > 1820 ? (deltaT(2396758.5) - 9.338) * ((y - 1820) / 30) : 0;
    return v + tidal + gap;
  }
  return tidal + (y < -820 ? trend(y) : join(y, -820, -720, trend(-820), trendSlope(-820), 20371.848, -9999.586 / 620));
}
export const longTT = (jdUT: number) => jdUT + longDeltaT(jdUT) / 86400;

// ---- Calendars -------------------------------------------------------------------------------------
export type Calendar = "auto" | "julian" | "gregorian";
/** 15 October 1582, the first Gregorian day. Britain and its colonies, India among them, changed on 14 September 1752: pass "julian" for English records before that. */
export const GREGORIAN_START = 2299160.5;
export interface CalendarDay { year: number; month: number; day: number; hour: number; minute: number; second: number; calendar: "julian" | "gregorian" }
/**
 * Julian day of a written date. Years are counted as astronomers do: 0 is 1 BC, -1 is 2 BC.
 * "auto" reads dates to 4 October 1582 as Julian and from 15 October 1582 as Gregorian; the ten days between never were, and throw.
 */
export function jdFromCalendar(year: number, month: number, day: number, hours = 0, calendar: Calendar = "auto"): number {
  const y = month > 2 ? year : year - 1, m = month > 2 ? month : month + 12;
  const base = Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day - 1524.5;
  const julian = base, gregorian = base + 2 - Math.floor(y / 100) + Math.floor(Math.floor(y / 100) / 4);
  const pick = calendar === "julian" ? julian : calendar === "gregorian" || gregorian >= GREGORIAN_START ? gregorian : julian;
  if (calendar === "auto" && pick === julian && julian >= GREGORIAN_START) throw new RangeError("5 to 14 October 1582 were left out of the calendar");
  return pick + hours / 24;
}
export function calendarFromJd(jd: number, calendar: Calendar = "auto"): CalendarDay {
  const whole = Math.round(jd * 86400 - 43200), Z = Math.floor(whole / 86400) + 1, s = whole - (Z - 1) * 86400;
  const use = calendar === "auto" ? (Z - 0.5 >= GREGORIAN_START ? "gregorian" : "julian") : calendar;
  const a = Math.floor((Z - 1867216.25) / 36524.25), A = use === "julian" ? Z : Z + 1 + a - Math.floor(a / 4);
  const B = A + 1524, c = Math.floor((B - 122.1) / 365.25), D = Math.floor(365.25 * c), E = Math.floor((B - D) / 30.6001);
  const month = E < 14 ? E - 1 : E - 13;
  return { year: month > 2 ? c - 4716 : c - 4715, month, day: B - D - Math.floor(30.6001 * E), hour: Math.floor(s / 3600), minute: Math.floor((s % 3600) / 60), second: s % 60, calendar: use };
}
/** The instant (ms since 1970) of a written date and local clock time, for makeChart. `lon` gives local mean time; or pass `offsetHours`. */
export function msFromCalendar(year: number, month: number, day: number, hours: number, at: { lon: number } | { offsetHours: number }, calendar: Calendar = "auto"): number {
  return msFromJd(jdFromCalendar(year, month, day, hours - ("lon" in at ? at.lon / 15 : at.offsetHours), calendar));
}

// ---- The files -------------------------------------------------------------------------------------
type Part = { n: number; c: Float64Array };
type Chunk = Record<string, { days: number; parts: Part[] }>;
function decode(bytes: Uint8Array): Chunk {
  const out: Chunk = {};
  let head = 0, at = 8 * manifest.bodies.reduce((a, b) => a + b.n[0] + b.n[1] + b.n[2], 0);
  for (const b of manifest.bodies) {
    const rows = manifest.chunkDays / b.days, parts: Part[] = [];
    b.n.forEach((n, i) => {
      const c = new Float64Array(rows * n), step = i < 2 ? b.q * ARC * RAD : b.qKm;
      for (let r = 0; r < rows; r++) for (let j = 0; j < n; j++) {
        let z = 0;
        while (bytes[at >> 3] & (128 >> (at & 7))) { z++; at++; }
        at++;
        for (let left = bytes[head + j]; left > 0;) {
          const room = 8 - (at & 7), take = Math.min(left, room);
          z = z * 2 ** take + ((bytes[at >> 3] >> (room - take)) & ((1 << take) - 1));
          at += take; left -= take;
        }
        c[r * n + j] = (z % 2 ? -(z + 1) / 2 : z / 2) * step;
      }
      head += n;
      parts.push({ n, c });
    });
    out[b.name] = { days: b.days, parts };
  }
  if (Math.ceil(at / 8) !== bytes.length) throw new Error("Ephemeris file is damaged");
  return out;
}

/** Place and daily motion in the fixed ecliptic of J2000, km. */
interface State { p: Vec; v: Vec }

/**
 * Same use as `Ephemeris`, for any date from 5400 BC to 5400 AD, one file of about 160 KB for each 90 years.
 * Every `dist` is filled, for the planets too.
 *
 * `at` speaks the everyday engine's language: it takes the TT that time.ts works out, and counts longitude from the equinox as
 * sky.ts places it. Those formulas drift far from our time, so `at` puts both right inside; take sky.ts's ayanamsa from its
 * answer and the sidereal longitude is true at any date. makeChart, and what reads only the chart it makes, therefore
 * work unchanged. What searches the sky over time (search.ts, transit.ts, returns.ts) reads the files of 1850 to 2149 and says so by finding nothing outside them.
 * `place` is the plain one: true TT in, longitude from the true long-term mean equinox out.
 */
export class LongEphemeris extends Ephemeris {
  private files = new Map<number, Promise<Chunk>>();
  private ready = new Map<number, Chunk>();
  private fetchFile: Loader;
  private upTo = -Infinity;
  constructor(load: Loader) { super(load); this.fetchFile = load; }

  override async cover(from: number, to = from): Promise<this> {
    if (!(from >= LONG_FIRST_JD + 2 && to <= LONG_LAST_JD - 2)) throw new RangeError("Dates from 5400 BC to 5400 AD are supported");
    const i0 = Math.floor((from - 1.5 - LONG_FIRST_JD) / manifest.chunkDays), i1 = Math.floor((to + 1.5 - LONG_FIRST_JD) / manifest.chunkDays), wait: Promise<unknown>[] = [];
    for (let i = i0; i <= i1; i++) {
      let f = this.files.get(i);
      if (!f) {
        f = this.fetchFile(String(i).padStart(3, "0") + ".bin").then((b) => decode(new Uint8Array(b)));
        f.catch(() => this.files.delete(i));
        this.files.set(i, f);
      }
      wait.push(f.then((c) => this.ready.set(i, c)));
    }
    await Promise.all(wait);
    this.upTo = Math.max(this.upTo, to);
    return this;
  }
  /** Ready for a lifetime of Jupiter and Saturn: the 130 years after the last date covered. */
  override async coverSlow(): Promise<this> {
    if (this.upTo === -Infinity) throw new Error("Call cover() first");
    return this.cover(this.upTo, Math.min(LONG_LAST_JD - 2, this.upTo + 130 * 365.25));
  }

  private state(name: string, jd: number): State {
    const i = Math.floor((jd - LONG_FIRST_JD) / manifest.chunkDays), chunk = this.ready.get(i);
    if (!chunk) throw new Error("Ephemeris not loaded for JD " + jd);
    const { days, parts } = chunk[name], t = jd - LONG_FIRST_JD - i * manifest.chunkDays, row = Math.min(manifest.chunkDays / days - 1, Math.floor(t / days));
    const x = (2 * (t - row * days)) / days - 1, val = [0, 0, 0], der = [0, 0, 0];
    for (let k = 0; k < 3; k++) {
      const { n, c } = parts[k], o = row * n;
      let v = c[o] + c[o + 1] * x, d = c[o + 1], t0 = 1, t1 = x, d0 = 0, d1 = 1;
      for (let j = 2; j < n; j++) {
        const t2 = 2 * x * t1 - t0, d2 = 2 * t1 + 2 * x * d1 - d0;
        v += c[o + j] * t2; d += c[o + j] * d2;
        t0 = t1; t1 = t2; d0 = d1; d1 = d2;
      }
      val[k] = v; der[k] = (d * 2) / days;
    }
    const [l, b, r] = val, [dl, db, dr] = der, cl = Math.cos(l), sl = Math.sin(l), cb = Math.cos(b), sb = Math.sin(b);
    return {
      p: [r * cb * cl, r * cb * sl, r * sb],
      v: [dr * cb * cl - r * sb * db * cl - r * cb * sl * dl, dr * cb * sl - r * sb * db * sl + r * cb * cl * dl, dr * sb + r * cb * db],
    };
  }
  /** The Earth seen from the Sun (or any planet; "moon" is the Moon from the Sun), fixed ecliptic of J2000. */
  fromSun(body: Body | "earth", jdTT: number): State {
    if (body === "sun") return { p: [0, 0, 0], v: [0, 0, 0] };
    if (body !== "earth" && body !== "moon") return this.state(body, jdTT);
    const e = this.state("earth", jdTT), m = this.state("moon", jdTT), k = body === "earth" ? -MOON_SHARE : 1 - MOON_SHARE;
    return { p: add(e.p, m.p, k), v: add(e.v, m.v, k) };
  }
  /** Heliocentric longitude and latitude on the mean ecliptic and equinox of date, and distance in km; where the body truly is, not as seen. */
  heliocentric(body: Body | "earth", jdTT: number): { lon: number; lat: number; dist: number } {
    return onDate(this.fromSun(body, jdTT).p, jdTT);
  }
  /** Vector from the Earth's centre, fixed ecliptic of J2000, km. "geometric": where the body is now. "astrometric": where it was when its light left.
   *  "apparent": that, shifted by the Earth's own motion. Bending of light by the Sun is left out, as in the everyday files. */
  fromEarth(body: Body, jdTT: number, how: "apparent" | "astrometric" | "geometric" = "apparent"): State {
    const e = this.fromSun("earth", jdTT);
    let g: State;
    if (body === "moon") {
      const m = this.state("moon", jdTT), lag = how === "geometric" ? 0 : Math.sqrt(dot(m.p, m.p)) / C;
      // The Moon as it was when the light left, against the Earth as it is now.
      g = { p: add(add(m.p, m.v, -lag), e.v, -lag), v: m.v };
    } else {
      const now = (lag: number) => { const s = this.fromSun(body, jdTT - lag); return { p: add(s.p, e.p, -1), v: add(s.v, e.v, -1), own: s.v }; };
      let s = now(0), lag = 0;
      if (how !== "geometric") for (let i = 0; i < 3; i++) { lag = Math.sqrt(dot(s.p, s.p)) / C; s = now(lag); }
      const closing = how === "geometric" ? 0 : dot(s.p, s.v) / (Math.sqrt(dot(s.p, s.p)) * C);
      g = { p: s.p, v: add(s.v, s.own, -closing) };
    }
    if (how !== "apparent") return g;
    // Aberration to second order; its own rate follows the Earth's pull towards the Sun.
    const r = Math.sqrt(dot(g.p, g.p)), R3 = dot(e.p, e.p) ** 1.5, b = scale(e.v, 1 / C), n = scale(g.p, 1 / r), nb = dot(n, b), root = Math.sqrt(1 - dot(b, b));
    const u = scale(add(add(scale(n, root), b), b, nb / (1 + root)), 1 / (1 + nb));
    return { p: scale(u, r), v: add(add(g.v, scale(e.p, (-GM_SUN / R3 / C) * r)), b, dot(n, g.v)) };
  }
  /** Geocentric place on the mean ecliptic and equinox of date, for a true TT. Degrees, degrees a day, km. */
  place(body: Body, jdTT: number, how: "apparent" | "astrometric" | "geometric" = "apparent"): Sky {
    const s = this.fromEarth(body, jdTT, how), f = frameOf(jdTT), p = turn(f.ecliptic, s.p), v = turn(f.ecliptic, s.v);
    const xy = p[0] * p[0] + p[1] * p[1], r2 = xy + p[2] * p[2], rho = Math.sqrt(xy);
    return {
      lon: norm360(Math.atan2(p[1], p[0]) / RAD), lat: Math.atan2(p[2], rho) / RAD, dist: Math.sqrt(r2),
      speed: (p[0] * v[1] - p[1] * v[0]) / xy / RAD + SLIP, latSpeed: (v[2] * rho - (p[2] * (p[0] * v[0] + p[1] * v[1])) / rho) / r2 / RAD,
    };
  }
  /** What must be added to time.ts's TT to get the true one: nothing from 1850 to 2150. */
  private late(jdTT: number): number {
    const ut = jdTT - deltaT(jdTT) / 86400;
    return (longDeltaT(ut) - deltaT(ut)) / 86400;
  }
  override at(body: Body, jdTT: number): Sky {
    const tt = jdTT + this.late(jdTT), s = this.place(body, tt);
    return { ...s, lon: norm360(s.lon - longPrecession(tt) + precession(jdTT)) };
  }
  override slowLon(body: "jupiter" | "saturn", jdTT: number): number { return this.at(body, jdTT).lon; }
}
/** The equinox moves back 50.3" a year, so every longitude grows by that. */
const SLIP = 5028.8 / 3600 / 36525;

/** How far sky.ts's short-range formulas stand from the long-term ones at a date, degrees: shown so that nobody need trust them blindly. */
export const shortRangeDrift = (jdTT: number) => ({ precession: precession(jdTT) - longPrecession(jdTT), obliquity: meanObliquity(jdTT) - longObliquity(jdTT) });
export { jdFromMs, msFromJd };
