/**
 * Ask the sky: a small typed query language over time, answered with exact intervals.
 *
 *   ask(eph, { all: [{ planet: "Ju", in: { house: 7, from: "Mo" } }, { not: { planet: "Sa", sees: "As" } }, { tithi: [2, 3, 5] }, { dasha: { lord: "Ve", level: 2 } }] }, span, { chart, periods })
 *
 * How nothing is missed: every moving quantity is a curve cut at its own turning points (roots of its speed), so between cuts it only
 * rises or only falls and meets each boundary exactly once. Each meeting is found by root-finding, never by sampling. Conditions become
 * sorted lists of intervals, and all / any / not are interval algebra. Inside `all` the slow conditions run first and the fast ones look
 * only where the slow ones already hold.
 *
 * Cost (one shared 2-3 GHz core): a slow planet's sign or house, 1-3 ms a year; aspects, orbs, retrogression, combustion, the same;
 * the Moon's star or a tithi, about 5 ms a year, 0.5 s for 120 years; weekday, hora, day and night, which need each sunrise, 60-100 ms a year;
 * the rising sign, about half a second a year, so put it beside something slower.
 */
import { cosd, diff, mod, norm360, sind, tand } from "../angle.ts";
import { ashtakavarga } from "../ashtakavarga.ts";
import { aspects, DEFAULTS, type Chart, type Settings } from "../chart.ts";
import { subPeriods, type Period } from "../dashas.ts";
import { FIRST_JD, LAST_JD, type Ephemeris } from "../ephemeris.ts";
import { karanaName, VARAS, YOGAS_27 } from "../panchang.ts";
import { angles, ayanamsa, meanNode, riseSet } from "../sky.ts";
import { jdFromMs, msFromJd, ttFromUt } from "../time.ts";
import { vargaSign } from "../vargas.ts";
import { dignity, EXALT, GRAHAS, houseFrom, LORDS, MOOLA, NAK, signOf, VIM_YEARS, type Dignity, type Graha } from "../zodiac.ts";

// ---------------------------------------------------------------- curves

/** Value and speed (a day) at a UT Julian day. */
type At = (jd: number) => [x: number, v: number];
/** A quantity that moves in time. `h`: days between nodes, short enough that it moves less than half a turn. `steady`: never turns back. `circle`: wraps at 360. */
export interface Curve { at: At; h: number; steady: boolean; circle: boolean; nodes: Map<number, [number, number]>; turns: Map<number, number[]> }
const curve = (at: At, h: number, steady = false, circle = true): Curve => ({ at, h, steady, circle, nodes: new Map(), turns: new Map() });
const node = (c: Curve, i: number) => { let n = c.nodes.get(i); if (!n) c.nodes.set(i, (n = c.at(i * c.h))); return n; };

/** Root of a function with a sign change in [a, b], to some 50 microseconds. */
function bisect(f: (t: number) => number, a: number, b: number): number {
  let fa = f(a), fb = f(b), m = a;
  for (let i = 0; i < 70 && b - a > 1e-9; i++) {
    m = a - (fa * (b - a)) / (fb - fa);
    if (!(m > a && m < b) || i % 3 === 2) m = (a + b) / 2;
    const fm = f(m);
    if (fm === 0) return m;
    if (fm > 0 === fa > 0) { a = m; fa = fm; } else { b = m; fb = fm; }
  }
  return m;
}

/** Instants between node i and i + 1 where the curve turns back. */
function turnsIn(c: Curve, i: number): number[] {
  if (c.steady) return [];
  const known = c.turns.get(i);
  if (known) return known;
  const a = i * c.h, b = a + c.h, va = node(c, i)[1], vb = node(c, i + 1)[1], speed = (t: number) => c.at(t)[1], out: number[] = [];
  if (va > 0 !== vb > 0) out.push(bisect(speed, a, b));
  else {
    // The speed may dip through zero and back between two nodes. Its slopes at the ends say whether that is possible; if so, look at the bottom of the dip.
    const s = va > 0 ? 1 : -1, sa = (s * (vb - node(c, i - 1)[1])) / (2 * c.h), sb = (s * (node(c, i + 2)[1] - va)) / (2 * c.h);
    if (sa < 0 && sb > 0 && (s * va + 2 * sa * c.h <= 0 || s * vb - 2 * sb * c.h <= 0)) {
      let lo = a, hi = b;
      for (let k = 0; k < 40 && hi - lo > 1e-6; k++) { const p = lo + (hi - lo) * 0.382, q = lo + (hi - lo) * 0.618; if (s * speed(p) < s * speed(q)) hi = q; else lo = p; }
      const low = (lo + hi) / 2;
      if (s * speed(low) < 0) out.push(bisect(speed, a, low), bisect(speed, low, b));
    }
  }
  c.turns.set(i, out);
  return out;
}

/** Cells on a circle or a line: `edge(n)` is where cell n begins; n counts on past a full turn. */
export interface Grid { len: number; edge: (n: number) => number; find: (x: number) => number; circle: boolean }
export const even = (width: number): Grid => { const len = Math.round(360 / width), w = 360 / len; return { len, circle: true, edge: (n) => n * w, find: (x) => Math.floor(x / w) }; };
/** Cells between given longitudes (sorted here). Cell k runs from edge k to edge k + 1. */
export function uneven(edges: number[]): Grid {
  const E = [...new Set(edges.map(norm360))].sort((a, b) => a - b), len = E.length;
  return { len, circle: true, edge: (n) => 360 * Math.floor(n / len) + E[mod(n, len)], find: (x) => { const r = Math.floor(x / 360), y = x - 360 * r; let k = -1; while (k + 1 < len && E[k + 1] <= y) k++; return r * len + k; } };
}
/** Steps on a line: cell 0 below the first edge, cell k above edge k. */
const steps = (edges: number[]): Grid => ({ len: edges.length + 1, circle: false, edge: (n) => edges[n - 1], find: (x) => edges.filter((e) => e <= x).length });

/** When a stretch of curve that only rises or only falls meets a value. A cubic through both ends gives the first guess; Newton on the sky itself finishes it. */
function meet(c: Curve, target: number, t0: number, x0: number, v0: number, t1: number, x1: number, v1: number): number {
  const H = t1 - t0, up = x1 > x0;
  let s = (target - x0) / (x1 - x0);
  for (let k = 0, lo = 0, hi = 1; k < 8; k++) {
    const q = 1 - s, p = x0 * (1 + 2 * s) * q * q + H * v0 * s * q * q + x1 * s * s * (3 - 2 * s) - H * v1 * s * s * q - target;
    const d = 6 * s * q * (x1 - x0) + H * v0 * q * (1 - 3 * s) + H * v1 * s * (3 * s - 2);
    if (p > 0 === up) hi = s; else lo = s;
    const n = s - p / d;
    if (Math.abs(n - s) < 1e-9) { s = n; break; }
    s = n > lo && n < hi ? n : (lo + hi) / 2;
  }
  let a = t0, b = t1, t = t0 + Math.min(1, Math.max(0, s)) * H;
  for (let k = 0; k < 60; k++) {
    const [x, v] = c.at(t), e = (c.circle ? diff(x, norm360(target)) : x - target);
    if (e === 0) return t;
    if (e > 0 === up) b = t; else a = t;
    const n = t - e / v;
    if (Math.abs(n - t) < 1e-9) return Math.min(t1, Math.max(t0, n));
    t = n > a && n < b ? n : (a + b) / 2;
    if (b - a < 1e-9) return t;
  }
  return t;
}

/** Sorted, non-touching intervals as a flat list [start, end, start, end, ...] in UT Julian days. */
export type Iv = number[];
const EPS = 2e-9;
const add = (out: Iv, s: number, e: number) => { if (e - s <= EPS) return; if (out.length && s <= out[out.length - 1] + EPS) { if (e > out[out.length - 1]) out[out.length - 1] = e; } else out.push(s, e); };
export function both(a: Iv, b: Iv): Iv {
  const out: Iv = [];
  for (let i = 0, j = 0; i < a.length && j < b.length; ) { add(out, Math.max(a[i], b[j]), Math.min(a[i + 1], b[j + 1])); if (a[i + 1] < b[j + 1]) i += 2; else j += 2; }
  return out;
}
export function either(...lists: Iv[]): Iv {
  const all: [number, number][] = [], out: Iv = [];
  for (const l of lists) for (let i = 0; i < l.length; i += 2) all.push([l[i], l[i + 1]]);
  for (const [s, e] of all.sort((a, b) => a[0] - b[0])) add(out, s, e);
  return out;
}
/** What is left of `a` outside `b`. */
export function without(a: Iv, b: Iv): Iv {
  const out: Iv = [];
  for (let i = 0, j = 0; i < a.length; i += 2) {
    let s = a[i];
    const e = a[i + 1];
    while (j < b.length && b[j + 1] <= s) j += 2;
    for (let k = j; k < b.length && b[k] < e; k += 2) { add(out, s, b[k]); s = Math.max(s, b[k + 1]); }
    add(out, s, e);
  }
  return out;
}
/** Where at least n of the lists hold together. */
export function atLeast(n: number, lists: Iv[]): Iv {
  const marks: [number, number][] = lists.flatMap((l) => l.map((t, i): [number, number] => [t, i % 2 ? -1 : 1])), out: Iv = [];
  let depth = 0, from = 0;
  for (const [t, d] of marks.sort((a, b) => a[0] - b[0] || b[1] - a[1])) { const was = depth; depth += d; if (was < n && depth >= n) from = t; if (was >= n && depth < n) add(out, from, t); }
  return out;
}

export interface Cell { start: number; end: number; cell: number }
/** Walk a curve through the cells of a grid over [a, b]. `see(t, from, to)` hears each crossing; `care` skips crossings nobody asked about. Returns the cell it starts in. */
function walk(c: Curve, g: Grid, a: number, b: number, care: ((from: number, to: number) => boolean) | null, see: (t: number, to: number, edge: number, up: boolean) => void): number {
  const lab = (n: number) => (g.circle ? mod(n, g.len) : n);
  let now = lab(g.find(node(c, Math.floor(a / c.h))[0]));
  const first = { cell: now };
  for (let i = Math.floor(a / c.h); i * c.h < b; i++) {
    const [xa, va] = node(c, i), [xb, vb] = node(c, i + 1), end = c.circle ? xa + diff(xb, xa) : xb, turns = turnsIn(c, i);
    let t0 = i * c.h, x0 = xa, v0 = va, n = g.find(xa);
    for (let k = 0; k <= turns.length; k++) {
      const last = k === turns.length, t1 = last ? (i + 1) * c.h : turns[k], [xt, vt] = last ? [end, vb] : c.at(t1), x1 = last ? end : c.circle ? x0 + diff(xt, x0) : xt, m = g.find(x1), up = m > n;
      while (n !== m) {
        const next = up ? n + 1 : n - 1;
        if (!care || care(lab(n), lab(next))) {
          // A stretch wholly outside the window only moves the count on.
          const t = t1 <= a ? a : t0 >= b ? b : meet(c, g.edge(up ? n + 1 : n), t0, x0, v0, t1, x1, vt);
          if (t <= a) first.cell = lab(next); else if (t < b) see(t, lab(next), lab(up ? n + 1 : n), up);
        } else if (t1 <= a) first.cell = lab(next);
        n = next;
      }
      t0 = t1; x0 = x1; v0 = vt;
    }
  }
  return first.cell;
}
export interface Pass { at: number; /** Cell entered. */ to: number; /** The cell that begins at the edge crossed. */ edge: number; /** Going forward? */ up: boolean }
/** Every crossing of a grid's edges in a span, in order. */
export function passes(c: Curve, g: Grid, a: number, b: number): Pass[] { const out: Pass[] = []; walk(c, g, a, b, null, (at, to, edge, up) => out.push({ at, to, edge, up })); return out; }
/** Every meeting of a curve with one value (a longitude, or a gap between two planets). */
export const meetings = (c: Curve, x: number, a: number, b: number): Pass[] => passes(c, uneven([x, x + 180]), a, b).filter((p) => p.edge === (norm360(x) < norm360(x + 180) ? 0 : 1));
/** Where a planet's tropical speed passes zero: its stations, `up` when it turns direct. */
export const stations = (sky: Sky, g: Graha, a: number, b: number): Pass[] => (g === "Su" || g === "Mo" || g === "Ra" || g === "Ke" ? [] : passes(sky.speed(g), steps([0]), a, b));
/** Every cell the curve passes through in a span, in order. */
export function cells(c: Curve, g: Grid, a: number, b: number): Cell[] {
  const at: [number, number][] = [], first = walk(c, g, a, b, null, (t, to) => at.push([t, to]));
  const out: Cell[] = [{ start: a, end: b, cell: first }];
  for (const [t, cell] of at) { out[out.length - 1].end = t; out.push({ start: t, end: b, cell }); }
  return out;
}
/** Where the curve stands in the wanted cells, inside the windows. Only edges between a wanted and an unwanted cell are solved. */
export function where(c: Curve, g: Grid, want: (cell: number) => boolean, w: Iv): Iv {
  const ok = Array.from({ length: g.len }, (_, i) => want(i)), out: Iv = [];
  if (ok.every((x) => x)) return w;
  if (!ok.some((x) => x)) return [];
  for (let i = 0; i < w.length; i += 2) {
    const a = w[i], b = w[i + 1];
    let from = a, holds = false;
    const at: [number, boolean][] = [], first = walk(c, g, a, b, (x, y) => ok[x] !== ok[y], (t, to) => at.push([t, ok[to]]));
    holds = ok[first];
    for (const [t, next] of at) { if (holds && !next) add(out, from, t); if (!holds && next) from = t; holds = next; }
    if (holds) add(out, from, b);
  }
  return out;
}

// ---------------------------------------------------------------- the sky as curves

const BODY = { Su: "sun", Mo: "moon", Ma: "mars", Me: "mercury", Ju: "jupiter", Ve: "venus", Sa: "saturn" } as const;
const STEP: Record<Graha, number> = { Su: 4, Mo: 1, Ma: 4, Me: 2, Ju: 8, Ve: 3, Sa: 8, Ra: 16, Ke: 16 };
/** The Sun's light hides a planet within these degrees (Surya Siddhanta 9.6-9 as the engine's charts use them); second value when retrograde. */
export const BURN: Partial<Record<Graha, [number, number]>> = { Mo: [12, 12], Ma: [17, 17], Me: [14, 12], Ju: [11, 11], Ve: [10, 8], Sa: [15, 15] };
/** Days of ephemeris a search may look at beyond its span. */
export const PAD = 20;

export interface Sky {
  eph: Ephemeris; settings: Settings;
  /** Sidereal place of a planet. */
  lon: (g: Graha) => Curve;
  /** Tropical speed in degrees a day, the speed that decides retrogression. */
  speed: (g: Graha) => Curve;
  /** How far the first is ahead of the second. */
  gap: (a: Graha, b: Graha) => Curve;
  /** Sun and Moon added: the 27 yogas. */
  sum: () => Curve;
  /** The rising degree at a place. */
  rising: (lat: number, lon: number) => Curve;
  /** Sunrise and sunset of local day number d (local noon falls in it), or null where the Sun does not rise. */
  day: (lat: number, lon: number, d: number) => { rise: number; set: number } | null;
}
/** Curves for one sky, remembered as they are worked out. Pass the same one to many questions to save time. */
export function openSky(eph: Ephemeris, settings: Partial<Settings> = {}): Sky {
  const s = { ...DEFAULTS, ...settings }, made = new Map<string, Curve>(), days = new Map<string, { rise: number; set: number } | null>(), rates = new Map<number, number>();
  const keep = (k: string, f: () => Curve) => { let c = made.get(k); if (!c) made.set(k, (c = f())); return c; };
  /** The zero point's own drift, degrees a day: it makes a sidereal station differ from a tropical one by up to an hour. */
  const drift = (jd: number) => { const y = Math.floor(jd / 1000); let r = rates.get(y); if (r === undefined) rates.set(y, (r = (ayanamsa(s.ayanamsa, y * 1000 + 1000) - ayanamsa(s.ayanamsa, y * 1000)) / 1000)); return r; };
  const nodeAt = (jd: number) => { const tt = ttFromUt(jd); return (s.node === "true" ? eph.trueNode(tt) : meanNode(tt)) - ayanamsa(s.ayanamsa, tt); };
  const at = (g: Graha): At => {
    if (g === "Ra" || g === "Ke") { const turn = g === "Ke" ? 180 : 0, d = s.node === "true" ? 0.05 : 5; return (jd) => [norm360(nodeAt(jd) + turn), diff(nodeAt(jd + d), nodeAt(jd - d)) / (2 * d)]; }
    const body = BODY[g];
    return (jd) => { const tt = ttFromUt(jd), p = eph.at(body, tt); return [norm360(p.lon - ayanamsa(s.ayanamsa, tt)), p.speed - drift(jd)]; };
  };
  const shadow = (g: Graha) => g === "Ra" || g === "Ke", step = (g: Graha) => (shadow(g) && s.node === "true" ? 0.25 : STEP[g]), steady = (g: Graha) => g === "Su" || g === "Mo" || (shadow(g) && s.node === "mean");
  const sky: Sky = {
    eph, settings: s,
    lon: (g) => keep(g, () => curve(at(g), step(g), steady(g))),
    speed: (g) => keep("v" + g, () => {
      const v = shadow(g) ? (jd: number) => at(g)(jd)[1] + drift(jd) : (jd: number) => eph.at(BODY[g as keyof typeof BODY], ttFromUt(jd)).speed;
      return curve((jd) => [v(jd), (v(jd + 0.05) - v(jd - 0.05)) * 10], g === "Mo" ? 0.5 : step(g), false, false);
    }),
    gap: (a, b) => keep(a + "-" + b, () => { const A = at(a), B = at(b), fast = (g: Graha) => steady(g) && g === "Mo"; return curve((jd) => { const p = A(jd), q = B(jd); return [norm360(p[0] - q[0]), p[1] - q[1]]; }, Math.min(step(a), step(b)), fast(a) !== fast(b) || (steady(a) && steady(b))); }),
    sum: () => keep("sum", () => { const A = at("Su"), B = at("Mo"); return curve((jd) => { const p = A(jd), q = B(jd); return [norm360(p[0] + q[0]), p[1] + q[1]]; }, 1, true); }),
    rising: (lat, lon) => keep(`as${lat},${lon}`, () => {
      if (Math.abs(lat) > 66) throw new RangeError("The rising sign cannot be followed beyond the polar circles");
      const T = tand(lat);
      // Near the circles half the zodiac can rise within two hours, so the nodes stand closer there.
      return curve((jd) => {
        const a = angles(jd, lat, lon), sr = sind(a.ramc), cr = cosd(a.ramc), ce = cosd(a.eps), x = -(sr * ce + T * sind(a.eps));
        return [norm360(a.asc - a.dpsi - ayanamsa(s.ayanamsa, ttFromUt(jd))), (360.98564736 * (cr * cr * ce - x * sr)) / (x * x + cr * cr)];
      }, Math.abs(lat) < 50 ? 1 / 12 : 1 / 48, true);
    }),
    day: (lat, lon, d) => {
      const k = `${lat},${lon},${d}`, had = days.get(k);
      if (had !== undefined) return had;
      // From the day before when it is known: the scan for the crossing is then two steps long.
      const midnight = d - 0.5 - lon / 360, on = Math.abs(lat) < 50 ? 0.985 : 0.95, y = days.get(`${lat},${lon},${d - 1}`), rise = riseSet(eph, "sun", y ? Math.max(midnight - 0.2, y.rise + on) : midnight, lat, lon, "rise", s.sunrise);
      const set = rise === null ? null : riseSet(eph, "sun", y ? Math.max(rise + 0.01, y.set + on) : rise + 0.01, lat, lon, "set", s.sunrise);
      const out = rise === null || set === null || rise > midnight + 1.2 || set > rise + 1 ? null : { rise, set };
      days.set(k, out);
      return out;
    },
  };
  return sky;
}

// ---------------------------------------------------------------- the language

type Many<T> = T | T[];
/** A point to count or measure from: a planet or the ascendant of the birth chart, the same planet in the moving sky, a sign, or a longitude. */
export type Ref = Graha | "As" | { sky: Graha } | { sign: number } | { lon: number };
/** Every key given must hold. Signs 0-11 and stars 0-26 as elsewhere in the engine; houses 1-12, tara 1-9, pada 1-4. */
export interface Place {
  sign?: Many<number>;
  /** Counted from `from` (the birth ascendant if left out). */
  house?: Many<number>; from?: Ref;
  star?: Many<number>; pada?: Many<number>;
  /** Tara: the star counted in nines from the star of `from` (the birth Moon if left out). */
  tara?: Many<number>;
  navamsa?: Many<number>;
  /** With this, `sign`, `house` and `from` are read in that divisional chart. */
  varga?: number;
  /** From one longitude forward to another. */
  arc?: [number, number];
}
export interface Query {
  all?: Query[]; any?: Query[]; not?: Query; atLeast?: number; of?: Query[];
  planet?: Graha;
  in?: Place;
  /** Full aspect by sign on a point, or on a house of the birth chart. */
  sees?: Many<Ref> | { house: number; from?: Ref };
  /** Same sign as a point; with `orb`, within so many degrees of it. */
  joins?: Ref; orb?: number;
  /** Within `orb` (1 if left out) of an exact angle from a point: [180], [90, 270]. */
  angle?: { to: Ref; at: Many<number>; orb?: number };
  retro?: boolean; combust?: boolean; speed?: { min?: number; max?: number };
  dignity?: Many<Dignity>;
  /** Ashtakavarga points of the birth chart in the sign the planet now holds. `sarva`: the sum of all seven. */
  points?: { min?: number; max?: number }; sarva?: { min?: number; max?: number };
  /** 1-14 in either half of the month; 15 full Moon, 30 new Moon, 16-29 the dark half outright. */
  tithi?: Many<number>; paksha?: "Shukla" | "Krishna";
  /** Names, or 0-26. */
  yoga?: Many<number | string>;
  karana?: Many<string>;
  /** 0 Sunday to 6 Saturday, from sunrise to sunrise. */
  weekday?: Many<number>; light?: "day" | "night"; hora?: Many<Graha>;
  rising?: Place;
  /** The running period: level 1 great period, 2 sub-period, and so on. `system` picks a list from `periods` when several are given. */
  dasha?: { lord: Many<string>; level?: number; under?: string; system?: string };
  /** An outright stretch of time, ms. */
  time?: { from?: number; to?: number };
}
export interface Ctx {
  chart?: Chart;
  /** For weekday, hora, day, night and the rising sign. Birthplace if left out. `offset`: clock minutes from Greenwich, needed only where the clock is far from the Sun. */
  place?: { lat: number; lon: number; offset?: number };
  settings?: Partial<Settings>;
  periods?: Period<any>[] | Record<string, Period<any>[]>;
  /** A sky made once by `openSky` and used for many questions. */
  sky?: Sky;
}
/** `cut`: the span, not the sky, set this end. */
export interface Found { start: number; end: number; cut?: "start" | "end" | "both" }

const list = <T>(x: Many<T>): T[] => (Array.isArray(x) ? x : [x]);
const KEYS = ["all", "any", "not", "atLeast", "planet", "tithi", "paksha", "yoga", "karana", "weekday", "light", "hora", "rising", "dasha", "time"] as const;
const OF_PLANET = ["in", "sees", "joins", "angle", "retro", "combust", "speed", "dignity", "points", "sarva"] as const;
const KNOWN = new Set<string>([...KEYS, ...OF_PLANET, "of", "orb"]);
/** Rough price of a condition, so that `all` can ask the cheap ones first. */
function price(q: Query): number {
  const k: number[] = [0];
  if (q.time || q.dasha) k.push(0);
  if (q.planet) k.push(q.planet === "Mo" ? 6 : ["Ju", "Sa", "Ra", "Ke"].includes(q.planet) ? 1 : 2, JSON.stringify(q).includes('"sky":"Mo"') ? 7 : 0);
  if (q.tithi || q.paksha || q.yoga || q.karana) k.push(5);
  if (q.weekday !== undefined) k.push(8);
  if (q.light || q.hora) k.push(9);
  if (q.rising) k.push(10);
  for (const x of [...(q.all ?? []), ...(q.any ?? []), ...(q.of ?? []), ...(q.not ? [q.not] : [])]) k.push(price(x));
  return Math.max(...k);
}

interface Run { sky: Sky; ctx: Ctx; chart: () => Chart; place: () => { lat: number; lon: number; offset: number }; bav: () => ReturnType<typeof ashtakavarga> }
function start(eph: Ephemeris, ctx: Ctx): Run {
  const sky = ctx.sky ?? openSky(eph, ctx.settings ?? ctx.chart?.settings);
  let av: ReturnType<typeof ashtakavarga> | undefined;
  const chart = () => { if (!ctx.chart) throw new Error("This question needs a birth chart"); return ctx.chart; };
  return {
    sky, ctx, chart, bav: () => (av ??= ashtakavarga(chart())),
    place: () => { const p = ctx.place ?? ctx.chart; if (!p) throw new Error("This question needs a place"); return { lat: p.lat, lon: p.lon, offset: ctx.place?.offset ?? p.lon * 4 }; },
  };
}
const birthLon = (r: Run, ref: Ref): number | null => (typeof ref === "string" ? (ref === "As" ? r.chart().asc : r.chart().p[ref].lon) : "lon" in ref ? ref.lon : "sign" in ref ? ref.sign * 30 + 15 : null);
/** Equal parts of the zodiac that decide the sign in a division. The thirtieths are cut unevenly, so they are read degree by degree. */
const partsOf = (n: number) => (n === 30 ? 1 : 30 / n);
const signAt = (n: number) => { const w = partsOf(n); return (cell: number) => vargaSign(n, (cell + 0.5) * w); };

/** Where a pair of signs, one or both moving, satisfies a test. */
function pair(a: Curve, b: Curve, n: number, test: (sa: number, sb: number) => boolean, w: Iv): Iv {
  const g = even(partsOf(n)), s = signAt(n), out: Iv = [];
  for (let i = 0; i < w.length; i += 2) {
    const A = cells(a, g, w[i], w[i + 1]), B = cells(b, g, w[i], w[i + 1]);
    for (let x = 0, y = 0; x < A.length && y < B.length; ) { if (test(s(A[x].cell), s(B[y].cell))) add(out, Math.max(A[x].start, B[y].start), Math.min(A[x].end, B[y].end)); if (A[x].end < B[y].end) x++; else y++; }
  }
  return out;
}
/** Sign of a curve against a point that may itself move. */
function against(r: Run, c: Curve, ref: Ref, n: number, test: (own: number, point: number) => boolean, w: Iv): Iv {
  const fixed = birthLon(r, ref), s = signAt(n);
  if (fixed === null) return pair(c, r.sky.lon((ref as { sky: Graha }).sky), n, test, w);
  const point = typeof ref === "object" && "sign" in ref ? ref.sign : vargaSign(n, fixed);
  return where(c, even(partsOf(n)), (k) => test(s(k), point), w);
}
const arc = (from: number, to: number) => { const g = uneven([from, to]), a = norm360(from); return { g, want: (k: number) => norm360(g.edge(k) - a) < 1e-9 }; };

function within(r: Run, c: Curve, p: Place, w: Iv): Iv {
  const n = p.varga ?? 1;
  for (const k of Object.keys(p)) if (!["sign", "house", "from", "star", "pada", "tara", "navamsa", "varga", "arc"].includes(k)) throw new Error(`Unknown place condition "${k}"`);
  if (p.arc && Math.abs(diff(p.arc[0], p.arc[1])) > 1e-9) { const { g, want } = arc(...p.arc); w = where(c, g, want, w); }
  if (p.sign !== undefined) { const S = list(p.sign), s = signAt(n); w = where(c, even(partsOf(n)), (k) => S.includes(s(k)), w); }
  if (p.house !== undefined) { const H = list(p.house); w = against(r, c, p.from ?? "As", n, (a, b) => H.includes(houseFrom(a, b)), w); }
  if (p.star !== undefined) { const S = list(p.star); w = where(c, even(NAK), (k) => S.includes(k), w); }
  if (p.tara !== undefined) { const T = list(p.tara), x = birthLon(r, p.from ?? "Mo"); if (x === null) throw new Error("Tara is counted from a fixed star"); const s0 = Math.floor(norm360(x) / NAK + 1e-12); w = where(c, even(NAK), (k) => T.includes((mod(k - s0, 27) % 9) + 1), w); }
  if (p.navamsa !== undefined) { const S = list(p.navamsa); w = where(c, even(NAK / 4), (k) => S.includes(k % 12), w); }
  if (p.pada !== undefined) { const S = list(p.pada); w = where(c, even(NAK / 4), (k) => S.includes((k % 4) + 1), w); }
  return w;
}

/** Near a point, or near given angles from it. */
function near(r: Run, g: Graha, ref: Ref, at: number[], orb: number, w: Iv): Iv {
  if (!(orb > 0 && orb < 180)) throw new Error("An orb must lie between 0 and 180 degrees");
  const fixed = birthLon(r, ref), c = fixed === null ? r.sky.gap(g, (ref as { sky: Graha }).sky) : r.sky.lon(g);
  return either(...at.map((a) => { const x = (fixed ?? 0) + a, { g: grid, want } = arc(x - orb, x + orb); return where(c, grid, want, w); }));
}
function retro(r: Run, g: Graha, yes: boolean, w: Iv): Iv {
  if (g === "Su" || g === "Mo") return yes ? [] : w;
  // The engine calls both nodes retrograde always, whichever node is in use.
  if (g === "Ra" || g === "Ke") return yes ? w : [];
  return where(r.sky.speed(g), steps([0]), (k) => (k === 0) === yes, w);
}
function combust(r: Run, g: Graha, yes: boolean, w: Iv): Iv {
  const o = BURN[g];
  if (!o) return yes ? [] : w;
  const inside = (orb: number, v: Iv) => near(r, g, { sky: "Su" }, [0], orb, v);
  const hit = o[0] === o[1] ? inside(o[0], w) : either(inside(o[0], retro(r, g, false, w)), inside(o[1], retro(r, g, true, w)));
  return yes ? hit : without(w, hit);
}
function dignified(r: Run, g: Graha, wanted: Dignity[], w: Iv): Iv {
  const m = MOOLA[g], cuts = m ? [m[0] * 30 + m[1], m[0] * 30 + m[2], m[0] * 30 + 20] : [], grid = uneven([...Array.from({ length: 12 }, (_, i) => i * 30), ...cuts, EXALT[g][0] * 30 + (g === "Mo" ? 3 : 0)]);
  const c = r.sky.lon(g), middle = (k: number) => norm360((grid.edge(k) + grid.edge(k + 1)) / 2), no = Object.fromEntries(GRAHAS.map((x) => [x, 0])) as Record<Graha, number>;
  const name = (k: number, lordSign: number) => { const x = middle(k), s = signOf(x); return dignity(g, s, x % 30, { ...no, [g]: s, [LORDS[s]]: LORDS[s] === g ? s : lordSign }); };
  // Exalted, own and fallen depend on the place alone; friendship also on where the sign's lord stands now.
  const fixed = (k: number) => ["exalted", "moolatrikona", "own", "debilitated"].includes(name(k, 0));
  const parts: Iv[] = [where(c, grid, (k) => fixed(k) && wanted.includes(name(k, 0)), w)];
  if (wanted.some((d) => d.endsWith("friend") || d.endsWith("enemy") || d === "neutral"))
    for (const lord of new Set(LORDS)) {
      if (lord === g) continue;
      const own = where(c, grid, (k) => !fixed(k) && LORDS[signOf(middle(k))] === lord, w);
      if (own.length) parts.push(pair(c, r.sky.lon(lord), 1, (a, b) => wanted.includes(dignity(g, a, 29.9, { ...no, [g]: a, [lord]: b })), own));
    }
  return either(...parts);
}

/** Days, or parts of days, that pass a test. */
function daily(r: Run, w: Iv, of: (rise: number, set: number, next: number, weekday: number) => Iv, only?: number[]): Iv {
  const { lat, lon, offset } = r.place(), out: Iv = [];
  let last = -Infinity;
  for (let i = 0; i < w.length; i += 2)
    for (let d = Math.max(last + 1, Math.floor(w[i] + lon / 360 + 0.5) - 1); d - 0.5 - lon / 360 < w[i + 1]; d++) {
      last = d;
      // Each sunrise costs a search, so days that cannot fall on a wanted weekday are passed over unless the clock is hours off the Sun.
      const early = mod(Math.floor(d + 1 - lon / 360 + offset / 1440), 7), late = mod(Math.floor(d + 1.5 - lon / 360 + offset / 1440), 7);
      if (only && !only.includes(early) && !only.includes(late)) continue;
      const t = r.sky.day(lat, lon, d), n = r.sky.day(lat, lon, d + 1);
      // Where the Sun does not rise there is no Jyotish day to speak of.
      if (!t || !n) continue;
      const v = of(t.rise, t.set, n.rise, mod(Math.floor(t.rise + offset / 1440 + 1.5), 7));
      for (let k = 0; k < v.length; k += 2) add(out, v[k], v[k + 1]);
    }
  return both(w, out);
}
const CHALDEAN: Graha[] = ["Su", "Ve", "Me", "Mo", "Sa", "Ju", "Ma"];

function dasha(r: Run, q: NonNullable<Query["dasha"]>, w: Iv): Iv {
  const given = r.ctx.periods, top = Array.isArray(given) ? given : given?.[q.system ?? Object.keys(given)[0]], lords = list(q.lord), level = q.level ?? 1, out: Iv = [];
  if (!top?.length) throw new Error("This question needs the running periods");
  const down = (p: Period<any>[], under: boolean) => {
    for (const x of p) {
      const s = jdFromMs(x.start), e = jdFromMs(x.end);
      if (e <= w[0] || s >= w[w.length - 1]) continue;
      if (x.level === level) { if ((!q.under || under || p.some((y) => y.level < level && y.lord === q.under && y.start <= x.start && y.end >= x.end)) && lords.includes(x.lord)) add(out, s, e); }
      // Lists may come already cut finer; otherwise only Vimshottari's rule for sub-periods is known here.
      else if (x.level < level && !p.some((y) => y.level > x.level)) { if (!(x.lord in VIM_YEARS)) throw new Error("Give this system's periods already cut to level " + level); down(subPeriods(x), under || x.lord === q.under); }
    }
  };
  if (w.length) down(top, false);
  return both(w, out);
}

function solve(r: Run, q: Query, w: Iv): Iv {
  for (const k of Object.keys(q)) if (!KNOWN.has(k)) throw new Error(`Unknown condition "${k}"`);
  if (!q.planet) { const stray = OF_PLANET.find((k) => q[k] !== undefined); if (stray) throw new Error(`"${stray}" needs a planet`); }
  if (q.atLeast !== undefined && !q.of) throw new Error('"atLeast" needs "of"');
  if (q.time) w = both(w, [q.time.from === undefined ? -Infinity : jdFromMs(q.time.from), q.time.to === undefined ? Infinity : jdFromMs(q.time.to)]);
  if (q.dasha) w = dasha(r, q.dasha, w);
  const sky = r.sky;
  if (q.planet) {
    const g = q.planet, c = sky.lon(g);
    if (q.in) w = within(r, c, q.in, w);
    if (q.points) { const row = g === "Ra" || g === "Ke" ? null : r.bav().bav[g], { min = 0, max = 99 } = q.points; if (!row) throw new Error("The nodes have no ashtakavarga of their own"); w = where(c, even(30), (s) => row[s] >= min && row[s] <= max, w); }
    if (q.sarva) { const row = r.bav().sav, { min = 0, max = 999 } = q.sarva; w = where(c, even(30), (s) => row[s] >= min && row[s] <= max, w); }
    if (q.joins) w = q.orb === undefined ? against(r, c, q.joins, 1, (a, b) => a === b, w) : near(r, g, q.joins, [0], q.orb, w);
    if (q.angle) w = near(r, g, q.angle.to, list(q.angle.at), q.angle.orb ?? 1, w);
    if (q.sees) {
      const t = q.sees, look = (ref: Ref, h: number, v: Iv) => against(r, c, ref, 1, (a, b) => aspects(g).includes(houseFrom(mod(b + h - 1, 12), a)), v);
      if (typeof t === "object" && !Array.isArray(t) && "house" in t) w = look(t.from ?? "As", t.house, w); else for (const x of list(t as Many<Ref>)) w = look(x, 1, w);
    }
    if (q.retro !== undefined) w = retro(r, g, q.retro, w);
    if (q.speed) { const { min = -Infinity, max = Infinity } = q.speed; if (min > -Infinity) w = where(sky.speed(g), steps([min]), (k) => k === 1, w); if (max < Infinity) w = where(sky.speed(g), steps([max]), (k) => k === 0, w); }
    if (q.combust !== undefined) w = combust(r, g, q.combust, w);
    if (q.dignity) w = dignified(r, g, list(q.dignity), w);
  }
  const moonSun = () => sky.gap("Mo", "Su");
  if (q.paksha) w = where(moonSun(), even(180), (k) => (k === 0) === (q.paksha === "Shukla"), w);
  if (q.tithi !== undefined) { const T = list(q.tithi); if (T.some((t) => !(t >= 1 && t <= 30))) throw new Error("Tithis run from 1 to 30"); w = where(moonSun(), even(12), (k) => T.includes(k + 1) || (k >= 15 && k < 29 && T.includes(k - 14)), w); }
  if (q.karana !== undefined) { const K = list(q.karana); w = where(moonSun(), even(6), (k) => K.includes(karanaName(k)), w); }
  if (q.yoga !== undefined) { const Y = list(q.yoga).map((y) => (typeof y === "number" ? y : YOGAS_27.indexOf(y))); if (Y.includes(-1)) throw new Error("No yoga of that name"); w = where(sky.sum(), even(NAK), (k) => Y.includes(k), w); }
  for (const x of [...(q.all ?? [])].sort((a, b) => price(a) - price(b))) if (w.length) w = solve(r, x, w); else break;
  if (q.any) { const v = w; w = either(...q.any.map((x) => solve(r, x, v))); }
  if (q.of) { const v = w; w = atLeast(q.atLeast ?? q.of.length, q.of.map((x) => solve(r, x, v))); }
  if (q.not) w = without(w, solve(r, q.not, w));
  if (!w.length) return w;
  if (q.weekday !== undefined) { const D = list(q.weekday); w = daily(r, w, (a, _, n, d) => (D.includes(d) ? [a, n] : []), D); }
  if (q.light) w = daily(r, w, (a, s, n) => (q.light === "day" ? [a, s] : [s, n]));
  if (q.hora !== undefined) { const L = list(q.hora); w = daily(r, w, (a, s, n, d) => { const h0 = CHALDEAN.indexOf(VARAS[d][2] as Graha); return Array.from({ length: 24 }, (_, k) => k).flatMap((k) => { const day = k < 12, j = k % 12, t = day ? a : s, l = ((day ? s : n) - t) / 12; return L.includes(CHALDEAN[(h0 + k) % 7]) ? [t + j * l, t + (j + 1) * l] : []; }); }); }
  if (q.rising) { const p = r.place(); w = within(r, sky.rising(p.lat, p.lon), q.rising, w); }
  return w;
}

/** The part of a span the planet files reach, in UT Julian days. */
const reach = (from: number, to: number): [number, number] => [Math.max(jdFromMs(from), FIRST_JD + 62), Math.min(jdFromMs(to), LAST_JD - 62)];
/** Load what a search over this span reads, and give back the part of it (UT Julian days) the files reach. Empty (end before start) outside 1850-2149. */
export async function coverSpan(eph: Ephemeris, from: number, to: number): Promise<[number, number]> { const [a, b] = reach(from, to); if (b >= a) await eph.cover(a - PAD, b + PAD); return [a, b]; }
const report = (w: Iv, a: number, b: number): Found[] => Array.from({ length: w.length / 2 }, (_, i) => {
  const s = w[2 * i] <= a + EPS, e = w[2 * i + 1] >= b - EPS;
  return { start: msFromJd(w[2 * i]), end: msFromJd(w[2 * i + 1]), ...(s || e ? { cut: s && e ? ("both" as const) : s ? ("start" as const) : ("end" as const) } : {}) };
});
/** As `ask`, for a span already covered (`coverSpan`). */
export function askNow(eph: Ephemeris, q: Query, span: { from: number; to: number }, ctx: Ctx = {}): Found[] {
  const [a, b] = reach(span.from, span.to);
  return b > a ? report(solve(start(eph, ctx), q, [a, b]), a, b) : [];
}
/** Every stretch of a span (ms) in which the question is answered yes. Dates outside 1850-2149 are left out. */
export async function ask(eph: Ephemeris, q: Query, span: { from: number; to: number }, ctx: Ctx = {}): Promise<Found[]> {
  await coverSpan(eph, span.from, span.to);
  return askNow(eph, q, span, ctx);
}
/** Does it hold at this instant? */
export async function holds(eph: Ephemeris, q: Query, ms: number, ctx: Ctx = {}): Promise<boolean> {
  await coverSpan(eph, ms, ms + 1);
  return askNow(eph, q, { from: ms, to: ms + 1 }, ctx).some((x) => x.start <= ms);
}

const YEAR = 365.25 * 86_400_000;
/** The stretch under way or the next to come, whole (its true beginning and end), or null within `years`. Looks a month ahead, then further and further. */
export async function next(eph: Ephemeris, q: Query, from: number, ctx: Ctx = {}, years = 120): Promise<Found | null> { return seek(eph, q, from, ctx, years, 1); }
/** The last stretch that had ended by this instant, or null within `years`. */
export async function previous(eph: Ephemeris, q: Query, from: number, ctx: Ctx = {}, years = 120): Promise<Found | null> { return seek(eph, q, from, ctx, years, -1); }
async function seek(eph: Ephemeris, q: Query, from: number, ctx: Ctx, years: number, way: 1 | -1): Promise<Found | null> {
  const c: Ctx = { ...ctx, sky: ctx.sky ?? openSky(eph, ctx.settings ?? ctx.chart?.settings) }, limit = years * YEAR;
  for (let near = 0, far = YEAR / 12; near < limit; near = far, far = Math.min(limit, far * 3)) {
    // Windows overlap by a second so that nothing falls between two of them. Looking back, a stretch cut at the window's end is either still running or was met before.
    const seam = near ? 1000 : 0, span = way > 0 ? { from: from + near - seam, to: from + far } : { from: from - far, to: from - near + seam };
    const all = await ask(eph, q, span, c), hit = way > 0 ? all[0] : all.filter((x) => x.cut !== "end" && x.cut !== "both").pop();
    if (hit) return whole(eph, q, hit, c, limit);
    if (far >= limit) break;
  }
  return null;
}
/** Follow a stretch cut by the search window out to its real ends. */
async function whole(eph: Ephemeris, q: Query, x: Found, ctx: Ctx, limit: number): Promise<Found> {
  let { start, end, cut } = x;
  for (let k = YEAR / 12; cut && k <= limit * 3; k *= 3) {
    const a = cut === "end" ? start : start - k, b = cut === "start" ? end : end + k, mid = (start + end) / 2;
    const y = (await ask(eph, q, { from: a, to: b }, ctx)).find((z) => z.start <= mid && z.end >= mid);
    if (!y) break;
    const s = (cut === "start" || cut === "both") && (y.cut === "start" || y.cut === "both"), e = (cut === "end" || cut === "both") && (y.cut === "end" || y.cut === "both");
    if (cut !== "end") start = y.start;
    if (cut !== "start") end = y.end;
    cut = s && e ? "both" : s ? "start" : e ? "end" : undefined;
  }
  return { start, end, ...(cut ? { cut } : {}) };
}
