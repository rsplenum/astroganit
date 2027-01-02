/**
 * Charts cast for a moment the sky repeats or turns: returns of the Sun, Moon and planets; the birth tithi, yoga or star coming round again;
 * the Sun's entry into signs; new and full moons; meetings of two planets; and any period system squeezed into any span of time.
 * Each function returns the instant (ms) and, where a place is given, the chart of that instant. Nothing here interprets.
 */
import { diff, mod, norm360 } from "../angle.ts";
import { grahaLon, makeChart, type Chart, type Settings } from "../chart.ts";
import { subPeriods, type Period } from "../dashas.ts";
import { LAST_JD, type Ephemeris } from "../ephemeris.ts";
import { ayanamsa, nutation, riseSet, root, whenReaches } from "../sky.ts";
import { jdFromMs, msFromJd, ttFromUt } from "../time.ts";
import { NAK, signOf, type Graha } from "../zodiac.ts";

/* ---------- finding the moment ---------- */
type Angle = (jd: number) => number;
/** A tenth of a second, in days. An instant handed back is rounded to the millisecond, so an event asked for at its own first instant is looked for a hair later. */
const HAIR = 1e-6;
export interface Pass { at: number; /** Moving forward through the zodiac, or back. */ forward: boolean }

/** Every time `angle` stands at `target` between two UT Julian days, forward or backward. `step` must be short enough for under 60 degrees of motion. */
function passes(angle: Angle, target: number, from: number, to: number, step: number): { jd: number; forward: boolean }[] {
  const e = (jd: number) => diff(angle(jd), target), out: { jd: number; forward: boolean }[] = [];
  const cross = (a: number, b: number, ea: number, eb: number) => { if (ea === 0 || (ea < 0 !== eb < 0 && eb !== 0)) out.push({ jd: ea === 0 ? a : root(e, a, b), forward: eb > ea }); };
  let a = from, ea = e(a), before = ea, prev = a;
  while (a < to) {
    const b = Math.min(a + step, to), eb = e(b);
    if (Math.abs(ea) < 90 && Math.abs(eb) < 90) {
      // A planet that turns just short of the target between two looks can touch it twice unseen: find the turn and look there.
      if (ea < 0 === eb < 0 && before < 0 === ea < 0 && Math.abs(ea) < 1 && Math.abs(ea) <= Math.abs(before) && Math.abs(ea) <= Math.abs(eb)) {
        let lo = prev, hi = b;
        const toward = ea < 0 ? 1 : -1;
        for (let i = 0; i < 40; i++) { const p = lo + (hi - lo) / 3, q = hi - (hi - lo) / 3; if (e(p) * toward < e(q) * toward) lo = p; else hi = q; }
        const m = (lo + hi) / 2, em = e(m);
        if (em < 0 !== ea < 0) { cross(prev, m, before, em); cross(m, b, em, eb); }
      }
      cross(a, b, ea, eb);
    }
    [prev, before, a, ea] = [a, ea, b, eb];
  }
  return out.sort((x, y) => x.jd - y.jd).filter((x, i, l) => !i || x.jd - l[i - 1].jd > 1e-6);
}
const STEP: Record<Graha, number> = { Su: 4, Mo: 2, Me: 1, Ve: 1, Ma: 2, Ju: 4, Sa: 4, Ra: 1, Ke: 1 };
const asPass = (l: { jd: number; forward: boolean }[]): Pass[] => l.map((x) => ({ at: msFromJd(x.jd), forward: x.forward }));

export interface Place { lat: number; lon: number }
export type SunRule =
  /** The Sun's true place: the return as almanacs and Jagannatha Hora reckon it. */ | "true"
  /** The mean sidereal year, 365.256363 days a year, for all years alike. */ | "mean"
  /** Surya Siddhanta 1.37: 1,577,917,828 days in 4,320,000 years (365.258756 days). */ | "surya"
  /** Tajika Neelakanthi, Samjna-tantra 1.16: 1 day 15 ghati 31 pala 30 vipala over 52 weeks (365.25875 days). */ | "neelakanthi";
export const MEAN_YEAR: Record<Exclude<SunRule, "true">, number> = { mean: 365.256363, surya: 1577917828 / 4320000, neelakanthi: 364 + 1 + 15 / 60 + 31 / 3600 + 30 / 216000 };

/** UT Julian day when the Sun has gone `degrees` on from its place at birth (360 a year). By a mean year the days are in plain proportion. */
export async function sunGone(eph: Ephemeris, c: Chart, degrees: number, rule: SunRule = "true"): Promise<number> {
  if (degrees === 0) return c.jdUT;
  const near = c.jdUT + (degrees / 360) * MEAN_YEAR[rule === "true" ? "mean" : rule];
  await eph.cover(near - 6, near + 6);
  return rule === "true" ? whenReaches((jd) => grahaLon(eph, "Su", jd, c.settings), norm360(c.p.Su.lon + degrees), near - 5, 0.9856) : near;
}

export interface Cast { at: number; chart: Chart }
async function cast(eph: Ephemeris, jd: number, place: Place, settings: Partial<Settings>): Promise<Cast> {
  await eph.cover(jd - 1, jd + 1);
  const at = msFromJd(jd);
  return { at, chart: makeChart(eph, at, place.lat, place.lon, settings) };
}
/** The chart of the sunrise that opened the day of an instant (the "sunrise chart" of a year, month or day chart). Null where the Sun does not rise. */
export async function sunriseChart(eph: Ephemeris, at: number, place: Place, settings: Partial<Settings> = {}): Promise<Cast | null> {
  const jd = jdFromMs(at);
  await eph.cover(jd - 2, jd + 2);
  const up = (t: number) => riseSet(eph, "sun", t, place.lat, place.lon, "rise", settings.sunrise ?? "limb");
  let rise = up(jd - 1.25);
  if (rise === null || rise > jd) return null;
  for (let next = up(rise + 0.3); next !== null && next <= jd; next = up(next + 0.3)) rise = next;
  return jd - rise > 1.2 ? null : cast(eph, rise, place, settings);
}

/* ---------- birth tithi, yoga and star come round ---------- */
export type PraveshaKind = "tithi" | "yoga" | "nakshatra";
export interface PraveshaOptions extends Partial<Place> {
  /** Which one when the birth angle comes twice in the Sun's sign of birth. nearest: to the Sun's own return (default; closest to the birth sky). first: the earlier.
   *  lunar-month (tithi only): in the lunar month of birth, the leap month passed over, as a birthday is kept by the almanac. */
  pick?: "nearest" | "first" | "lunar-month";
}
export interface Pravesha {
  kind: PraveshaKind; age: number; /** The angle that repeats: Moon less Sun, Moon plus Sun, or the Moon's place. */ angle: number;
  start: number; end: number; chart: Chart;
  /** The Sun stands in its sign of birth. False when the angle never came while it was there, and the nearest was taken. */ sameSign: boolean;
  /** Other instants in the same solar month that met the same rule. */ others: number[];
  /** Amanta lunar month, 0 Chaitra to 11 Phalguna, and whether it is a leap month. */ month: { index: number; leap: boolean };
  /** Every return of the angle from this pravesha to the next: the monthly charts. */ months: number[];
}
const TURN: Record<PraveshaKind, { angle: (s: number, m: number) => number; rate: number }> = {
  tithi: { angle: (s, m) => norm360(m - s), rate: 12.1907 }, yoga: { angle: (s, m) => norm360(m + s), rate: 14.162 }, nakshatra: { angle: (_, m) => m, rate: 13.1764 },
};
const turnAngle = (eph: Ephemeris, kind: PraveshaKind, s: Settings): Angle => (jd) => TURN[kind].angle(grahaLon(eph, "Su", jd, s), grahaLon(eph, "Mo", jd, s));
/** Lunar month (amanta) at an instant: named from the sign the Sun enters during it; a month with no entry is a leap month and takes the next one's name. */
export async function lunarMonth(eph: Ephemeris, at: number, settings: Settings): Promise<{ index: number; leap: boolean; start: number; end: number }> {
  const jd = jdFromMs(at) + HAIR;
  await eph.cover(jd - 35, jd + 35);
  const e = turnAngle(eph, "tithi", settings), from = whenReaches(e, 0, jd - norm360(e(jd)) / 11 - 1.5, 12.19), a = from > jd ? whenReaches(e, 0, from - 31, 12.19) : from;
  const b = whenReaches(e, 0, a + 27, 12.19), s0 = signOf(grahaLon(eph, "Su", a, settings)), s1 = signOf(grahaLon(eph, "Su", b, settings));
  return { index: mod(s0 + 1, 12), leap: s0 === s1, start: msFromJd(a), end: msFromJd(b) };
}
async function praveshaAt(eph: Ephemeris, c: Chart, kind: PraveshaKind, age: number, pick: NonNullable<PraveshaOptions["pick"]>): Promise<{ jd: number; same: boolean; others: number[] }> {
  if (age === 0) return { jd: c.jdUT, same: true, others: [] };
  const sunBack = await sunGone(eph, c, 360 * age), angle = turnAngle(eph, kind, c.settings), target = angle(c.jdUT);
  await eph.cover(sunBack - 48, sunBack + 48);
  const all = passes(angle, target, sunBack - 47, sunBack + 47, 1).map((x) => x.jd), near = (l: number[]) => l.reduce((a, b) => (Math.abs(b - sunBack) < Math.abs(a - sunBack) ? b : a));
  const sunSign = (jd: number) => signOf(grahaLon(eph, "Su", jd, c.settings)), here = all.filter((jd) => sunSign(jd) === c.p.Su.sign);
  if (pick === "lunar-month" && kind === "tithi") {
    const born = (await lunarMonth(eph, c.ms, c.settings)).index, hits: number[] = [];
    for (const jd of all) { const m = await lunarMonth(eph, msFromJd(jd), c.settings); if (m.index === born && !m.leap) hits.push(jd); }
    if (hits.length) { const jd = near(hits); return { jd, same: sunSign(jd) === c.p.Su.sign, others: here.filter((x) => x !== jd) }; }
  }
  const jd = here.length ? (pick === "first" ? here[0] : near(here)) : near(all);
  return { jd, same: here.length > 0, others: here.filter((x) => x !== jd) };
}
/** Tithi, yoga or nakshatra pravesha for a year of life (`age` completed years). */
export async function pravesha(eph: Ephemeris, c: Chart, kind: PraveshaKind, age: number, o: PraveshaOptions = {}): Promise<Pravesha> {
  const pick = o.pick ?? "nearest", now = await praveshaAt(eph, c, kind, age, pick), next = await praveshaAt(eph, c, kind, age + 1, pick), angle = turnAngle(eph, kind, c.settings), target = angle(c.jdUT);
  await eph.cover(now.jd - 1, next.jd + 1);
  const months = passes(angle, target, now.jd + 5, next.jd - 5, 1).map((x) => msFromJd(x.jd)), { at, chart } = await cast(eph, now.jd, { lat: o.lat ?? c.lat, lon: o.lon ?? c.lon }, c.settings);
  const { index, leap } = await lunarMonth(eph, at, c.settings);
  return { kind, age, angle: target, start: at, end: msFromJd(next.jd), chart, sameSign: now.same, others: now.others.map(msFromJd), month: { index, leap }, months: [at, ...months] };
}
/** Daily tithi (or yoga, or star) charts inside a month: each time the angle grows by one more division (12 degrees, or 13 1/3) from its value at birth. */
export async function praveshaDays(eph: Ephemeris, c: Chart, kind: PraveshaKind, monthStart: number): Promise<number[]> {
  const size = kind === "tithi" ? 12 : NAK, angle = turnAngle(eph, kind, c.settings), from = jdFromMs(monthStart), target = angle(c.jdUT);
  await eph.cover(from - 1, from + 33);
  return Array.from({ length: Math.round(360 / size) }, (_, k) => (k ? msFromJd(whenReaches(angle, norm360(target + k * size), from + (k * size) / TURN[kind].rate - 1.5, TURN[kind].rate)) : monthStart));
}

/* ---------- returns of any planet ---------- */
export interface PlanetReturn { planet: Graha; /** 1 for the first time round after birth. */ cycle: number; /** Three when the planet turns back over its birth place. */ passes: Pass[]; /** The first pass, the one usually read. */ start: number; end: number }
const PERIOD: Record<Graha, number> = { Su: 365.2564, Mo: 27.3217, Me: 365.2564, Ve: 365.2564, Ma: 686.98, Ju: 4332.6, Sa: 10759.2, Ra: 6793.5, Ke: 6793.5 };
/** Returns of a planet to its birth place between two instants, its retrograde re-crossings grouped with the first. */
export async function planetReturns(eph: Ephemeris, c: Chart, planet: Graha, from: number, to: number): Promise<PlanetReturn[]> {
  const a = Math.max(jdFromMs(from), c.jdUT + 1), b = jdFromMs(to), span = PERIOD[planet], lon: Angle = (jd) => grahaLon(eph, planet, jd, c.settings), gap = planet === "Mo" ? 5 : Math.min(320, span * 0.45);
  // Look more than a whole round either side: the return running at `from` may have begun that long ago, and the end of the last one must be known.
  const lo = Math.max(c.jdUT + 1, a - span * 1.35 - gap), hi = Math.min(b + span * 1.35 + 60, LAST_JD - 43); if (!(hi > lo)) return []; // the tables end in 2149: a return whose end lies past them is not given
  await eph.cover(lo - 2, hi + 2);
  const groups: { jd: number; forward: boolean }[][] = [];
  for (const x of passes(lon, c.p[planet].lon, lo, hi, STEP[planet])) { const g = groups[groups.length - 1]; if (g && x.jd - g[0].jd < gap) g.push(x); else groups.push([x]); }
  // The planet has not yet left its birth place: a re-crossing within the same pass is not a return.
  const own = groups.filter((g) => g[0].jd - c.jdUT > Math.min(span * 0.5, 320) || planet === "Mo");
  return own.map((g, i) => ({ planet, cycle: Math.max(1, Math.round((g[0].jd - c.jdUT) / span)), passes: asPass(g), start: msFromJd(g[0].jd), end: own[i + 1] ? msFromJd(own[i + 1][0].jd) : NaN })).filter((r) => !Number.isNaN(r.end) && r.start < to && r.end > from);
}
/** The Moon's return that is running at an instant, with its chart. */
export async function lunarReturn(eph: Ephemeris, c: Chart, at: number, place: Place = c): Promise<Cast & { end: number }> {
  const jd = jdFromMs(at), lon: Angle = (t) => grahaLon(eph, "Mo", t, c.settings);
  await eph.cover(jd - 32, jd + 32);
  const all = passes(lon, c.p.Mo.lon, jd - 30, jd + 30, 1).map((x) => x.jd), i = all.findLastIndex((x) => x <= jd + HAIR);
  return { ...(await cast(eph, all[i], place, c.settings)), end: msFromJd(all[i + 1]) };
}

/* ---------- progression ---------- */
export interface Progression { division: number; age: number; /** Degrees the Sun has gone: one part of the division for each year. */ arc: number; at: number; end: number; chart: Chart }
/** A chart for a year of life, cast for the moment after birth when the Sun had moved one part of a division for each completed year:
 *  1 degree a year by D-30 (about a day for a year), 3 by D-10, and so on. Jagannatha Hora offers the same. */
export async function progression(eph: Ephemeris, c: Chart, age: number, division = 30, place: Place = c): Promise<Progression> {
  const arc = (30 / division) * age, next = await sunGone(eph, c, (30 / division) * (age + 1)), { at, chart } = await cast(eph, await sunGone(eph, c, arc), place, c.settings);
  return { division, age, arc, at, end: msFromJd(next), chart };
}

/* ---------- charts for the world ---------- */
export type Zodiac = "sidereal" | "tropical";
export type SkyEventId = "aries-ingress" | "capricorn-ingress" | "solar-month" | "new-moon" | "full-moon" | "lunar-new-year" | "kartika-new-year";
export interface SkyEvent { id: SkyEventId; name: string; /** Sign entered, or the Sun's sign at a new or full moon. */ sign: number; start: number; /** When the next of its kind begins: the span a period system is squeezed into. */ end: number; leap?: boolean }
/** The Sun in either zodiac. The tropical one is counted from the true equinox of date, nutation and all, as almanacs give the equinoxes. */
const sunAngle = (eph: Ephemeris, s: Settings, z: Zodiac): Angle => (jd) => { const x = grahaLon(eph, "Su", jd, s); if (z === "sidereal") return x; const tt = ttFromUt(jd); return norm360(x + ayanamsa(s.ayanamsa, tt) + nutation(tt).dpsi); };
/** The Sun's entry into a sign that is running at an instant. Sidereal entries are the sankrantis India reads the year from; tropical ones are the equinoxes and solstices. */
export async function solarIngress(eph: Ephemeris, at: number, settings: Settings, which: "aries" | "capricorn" | "month" = "aries", zodiac: Zodiac = "sidereal"): Promise<SkyEvent> {
  const jd = jdFromMs(at), sun = sunAngle(eph, settings, zodiac);
  await eph.cover(jd - 378, jd + 370);
  const now = sun(jd + HAIR), target = which === "aries" ? 0 : which === "capricorn" ? 270 : Math.floor(now / 30) * 30, next = which === "month" ? norm360(target + 30) : target, back = norm360(now - target);
  let start = whenReaches(sun, target, jd - back * 1.0147 - 6, 0.9856);
  if (start > jd + HAIR) start = whenReaches(sun, target, start - 369, 0.9856);
  const end = whenReaches(sun, next, start + (which === "month" ? 27 : 360), 0.9856);
  return { id: which === "month" ? "solar-month" : `${which}-ingress`, name: which === "month" ? "Solar month" : zodiac === "tropical" ? (which === "aries" ? "March equinox" : "December solstice") : which === "aries" ? "Mesha sankranti" : "Makara sankranti", sign: target / 30, start: msFromJd(start), end: msFromJd(end) };
}
/** The new or full moon last before an instant. */
export async function moonPhase(eph: Ephemeris, at: number, settings: Settings, which: "new" | "full" = "new"): Promise<SkyEvent> {
  const jd = jdFromMs(at), e = turnAngle(eph, "tithi", settings), t = which === "new" ? 0 : 180;
  await eph.cover(jd - 36, jd + 36);
  const all = passes(e, t, jd - 33, jd + 33, 1).map((x) => x.jd), i = all.findLastIndex((x) => x <= jd + HAIR);
  return { id: `${which}-moon`, name: which === "new" ? "New moon" : "Full moon", sign: signOf(grahaLon(eph, "Su", all[i], settings)), start: msFromJd(all[i]), end: msFromJd(all[i + 1]) };
}
/** The lunar new year running at an instant: the new moon that opens bright Chaitra (Kartika for the year of Gujarat and of traders' books).
 *  When Chaitra is doubled, the year opens with the first, leap one, as most almanacs keep it; `leap` says so. */
export async function lunarNewYear(eph: Ephemeris, at: number, settings: Settings, from: "chaitra" | "kartika" = "chaitra"): Promise<SkyEvent> {
  const want = from === "chaitra" ? 0 : 7, jd = jdFromMs(at), e = turnAngle(eph, "tithi", settings);
  await eph.cover(jd - 440, jd + 440);
  const sun = (t: number) => signOf(grahaLon(eph, "Su", t, settings)), moons = passes(e, 0, jd - 436, jd + 436, 1).map((x) => x.jd);
  const opens = moons.slice(0, -1).flatMap((t, i) => (mod(sun(t) + 1, 12) === want && !(i && mod(sun(moons[i - 1]) + 1, 12) === want) ? [{ t, leap: sun(t) === sun(moons[i + 1]) }] : []));
  const i = opens.findLastIndex((x) => x.t <= jd + HAIR);
  return { id: from === "chaitra" ? "lunar-new-year" : "kartika-new-year", name: from === "chaitra" ? "Chaitra new year" : "Kartika new year", sign: sun(opens[i].t), start: msFromJd(opens[i].t), end: msFromJd(opens[i + 1].t), leap: opens[i].leap };
}
/** Every meeting (0) or facing (180), or any other angle, of two planets between two instants. */
export async function meetings(eph: Ephemeris, a: Graha, b: Graha, from: number, to: number, settings: Settings, angle = 0): Promise<Pass[]> {
  const [x, y] = [jdFromMs(from), jdFromMs(to)];
  await eph.cover(x - 1, y + 1);
  return asPass(passes((jd) => norm360(grahaLon(eph, a, jd, settings) - grahaLon(eph, b, jd, settings)), angle, x, y, Math.min(STEP[a], STEP[b])));
}
/** Every entry of a planet into a part of the zodiac (30 a sign, 13 1/3 a star, 30/N a division) between two instants. `into` is the part's number from Aries, 0 first. */
export async function entries(eph: Ephemeris, planet: Graha, size: number, from: number, to: number, settings: Settings): Promise<(Pass & { into: number })[]> {
  const a = jdFromMs(from), b = jdFromMs(to), n = Math.round(360 / size), lon: Angle = (jd) => grahaLon(eph, planet, jd, settings), part = (jd: number) => mod(Math.floor(lon(jd) / size + 1e-9), n), out: (Pass & { into: number })[] = [];
  await eph.cover(a - 1, b + 1);
  const step = Math.min(STEP[planet], planet === "Mo" ? size / 20 : size / 4);
  for (let t = a; t < b; t += step) {
    const u = Math.min(t + step, b), seen = new Set([part(t), part(u)]);
    for (const k of seen) for (const edge of [k, (k + 1) % n]) for (const x of passes(lon, edge * size, t, u, step / 2)) { const at = msFromJd(x.jd); if (!out.some((y) => Math.abs(y.at - at) < 1000)) out.push({ at, forward: x.forward, into: x.forward ? edge : mod(edge - 1, n) }); }
  }
  return out.sort((x, y) => x.at - y.at);
}

/* ---------- squeezing a period system into any span ---------- */
export interface Span { start: number; end: number }
export interface Tree<P extends Span> { period: P; sub?: Tree<P>[] }
/** The great periods as they stood at an event, its balance and then the rest, fitted into the time the event rules. */
export function shared(periods: readonly Period[], event: number, start: number, end: number): Period[] {
  return compress(periods, start, end, { start: event, end: event + periods[9].start - periods[0].start });
}
/** Fit periods into a new span, in proportion: "swearing-in" mode. A term of office, a year, a month or the time between two meetings of planets then carries the whole system.
 *  `whole` is the stretch of the old system that becomes the new span; left out, it runs from the first period's start to the last one's end. Periods outside it are dropped, and those that
 *  cross its edge are cut there. Give birth to birth + 120 years (`{ start: c.ms, end: c.ms + 120 years }`) to keep the balance of the first period. */
export function compress<P extends Span>(periods: readonly P[], start: number, end: number, whole?: Span): P[] {
  if (!periods.length) return [];
  const a = whole?.start ?? periods[0].start, b = whole?.end ?? periods[periods.length - 1].end, k = (end - start) / (b - a), at = (t: number) => (t >= b ? end : t <= a ? start : start + (t - a) * k);
  return periods.filter((p) => p.end > a && p.start < b).map((p) => {
    const q = { ...p, start: at(p.start), end: at(p.end) }, kids = (p as { sub?: unknown }).sub;
    return Array.isArray(kids) ? { ...q, sub: compress(kids as P[], start, end, { start: a, end: b }) } : q;
  });
}
/** A period with its sub-periods under it. */
export interface Nested extends Period<string> { sub?: Nested[] }
/** Open periods out to `levels`, with `split` giving the children of one. */
export function nest(periods: readonly Period<string>[], levels: number, split: (p: Period<string>) => Period<string>[] = (p) => subPeriods(p as Period)): Nested[] {
  return periods.map((p) => (levels > 1 ? { ...p, sub: nest(split(p), levels - 1, split) } : { ...p }));
}
