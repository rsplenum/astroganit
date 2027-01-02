/**
 * The sky as the Surya Siddhanta works it out: whole revolutions in an age of 4,320,000 years, two circles on a circle, and a table of 24 sines.
 * Temple almanacs of Odisha, Bengal and Mithila still follow this family of sums. It is off the real sky by up to some degrees for the planets
 * and some hours for a tithi; `against` shows by how much. Verses by chapter as in Burgess (1860), who worked every step for one midnight.
 */
import { diff, norm360 } from "../angle.ts";
import type { Chart } from "../chart.ts";
import { jdFromMs, msFromJd } from "../time.ts";
import { GRAHAS, nakOf, signOf, type Graha } from "../zodiac.ts";

/** Civil days in an age (1.37) and the midnight at Ujjain with which the Kali age opens, 17/18 February 3102 BCE. */
export const AGE_DAYS = 1_577_917_828, KALI_JD = 588_465.5, UJJAIN = 75.768;
/** Solar years from the making of the world to the Kali age (1.45-47, 24): the slow apsides and nodes are counted from there. */
const BEFORE_KALI = 1_955_880_000, AEON = 4_320_000_000, AGE = 4_320_000;
type Star5 = "Ma" | "Me" | "Ju" | "Ve" | "Sa";
/** Revolutions in an age (1.29-33). For Mercury and Venus the number is that of the conjunction. */
export const REVS = { Su: 4_320_000, Mo: 57_753_336, Ma: 2_296_832, Me: 17_937_060, Ju: 364_220, Ve: 7_022_376, Sa: 146_568, apsis: 488_203, node: -232_238 };
/** The correction called bija, in use from about 1500 (Burgess on 1.34). */
export const BIJA: Partial<Record<keyof typeof REVS, number>> = { Me: -16, Ve: -12, Ju: -8, Sa: 12, apsis: -4, node: -4 };
/** Turns of the apsides and nodes in an aeon (1.41-44). */
const APSIS = { Su: 387, Ma: 204, Me: 368, Ju: 900, Ve: 535, Sa: 39 }, NODE = { Ma: -214, Me: -488, Ju: -174, Ve: -903, Sa: -662 };
/** Circles of the apsis and of the conjunction, in degrees, at the end of even and of odd quadrants (2.34-37). */
const MANDA: Record<"Su" | "Mo" | Star5, [number, number]> = { Su: [14, 13 + 40 / 60], Mo: [32, 31 + 40 / 60], Ma: [75, 72], Me: [30, 28], Ju: [33, 32], Ve: [12, 11], Sa: [49, 48] };
const SIGHRA: Record<Star5, [number, number]> = { Ma: [235, 232], Me: [133, 132], Ju: [70, 72], Ve: [262, 260], Sa: [39, 40] };
/** Greatest latitude in minutes (1.68-70). */
const TILT: Record<"Mo" | Star5, number> = { Mo: 270, Ma: 90, Me: 120, Ju: 60, Ve: 120, Sa: 120 };

/** The 24 sines of the quadrant for a radius of 3438 minutes (2.17-22). */
export const SINES = [0, 225, 449, 671, 890, 1105, 1315, 1520, 1719, 1910, 2093, 2267, 2431, 2585, 2728, 2859, 2978, 3084, 3177, 3256, 3321, 3372, 3409, 3431, 3438];
const R = 3438, STEP = 3.75;
/** Sine of an arc of 0-90 degrees by the table, with a straight line between its entries (2.31-32). */
const tab = (d: number) => { const x = Math.min(23.999999, d / STEP), i = Math.floor(x); return SINES[i] + (SINES[i + 1] - SINES[i]) * (x - i); };
/** Signed sine of any arc. */
export const ssSin = (d: number) => { const x = norm360(d), a = x % 180; return (x < 180 ? 1 : -1) * tab(a > 90 ? 180 - a : a); };
const ssCos = (d: number) => ssSin(d + 90);
/** The arc of a sine, back through the table (2.33). */
export const ssArc = (s: number) => { const a = Math.min(R, Math.abs(s)); let i = 0; while (i < 23 && SINES[i + 1] < a) i++; return Math.sign(s) * (i + (a - SINES[i]) / (SINES[i + 1] - SINES[i])) * STEP; };
const circle = ([even, odd]: [number, number], anomaly: number) => even + ((odd - even) * Math.abs(ssSin(anomaly))) / R;

export interface Work { /** Degrees the apsis adds. */ manda: number; /** Degrees the conjunction adds, at each of its two uses. */ sighra?: [number, number]; apsis: number; conjunction?: number; /** Longitude after each of the steps. */ steps: number[] }
export interface SsPlace { mean: number; lon: number; lat: number; speed: number; work: Work | null }
export interface SsOptions { /** Use the correction of about 1500. */ bija?: boolean }

/** Days since the Kali age opened, at Ujjain's midnight. Time is the civil time of the sky, with Ujjain's hour. */
export const kaliDays = (jdUT: number) => jdUT + UJJAIN / 360 - KALI_JD;
const meanOf = (k: keyof typeof REVS, days: number, o: SsOptions, start = 0) => norm360(start + 360 * ((((REVS[k] + (o.bija ? (BIJA[k] ?? 0) : 0)) * days) / AGE_DAYS) % 1));
/** An apsis or node: 360 x turns x years since the making, with the whole turns thrown away first so that nothing is lost in the large number. */
const slow = (turns: number, days: number) => norm360(360 * (((turns * (BEFORE_KALI % AEON)) / AEON) % 1) + (360 * turns * days * AGE) / AGE_DAYS / AEON);
const byApsis = (c: [number, number], anomaly: number) => ssArc((ssSin(anomaly) * circle(c, anomaly)) / 360);
const byConjunction = (c: [number, number], anomaly: number) => { const e = circle(c, anomaly), b = (ssSin(anomaly) * e) / 360, k = R + (ssCos(anomaly) * e) / 360; return ssArc((b * R) / Math.hypot(b, k)); };

/** Mean and true places at a count of days since the Kali age opened. */
export function placesSs(days: number, o: SsOptions = {}): Record<Graha, Omit<SsPlace, "speed">> {
  const su = meanOf("Su", days, o), out = {} as Record<Graha, Omit<SsPlace, "speed">>;
  const light = (g: "Su" | "Mo", mean: number, apsis: number) => { const m = byApsis(MANDA[g], apsis - mean); return { mean, lon: norm360(mean + m), lat: 0, work: { manda: m, apsis, steps: [mean, norm360(mean + m)] } }; };
  out.Su = light("Su", su, slow(APSIS.Su, days)); const mo = meanOf("Mo", days, o), node = meanOf("node", days, o, 180); out.Mo = light("Mo", mo, meanOf("apsis", days, o, 90));
  out.Mo.lat = (ssSin(out.Mo.lon - node) * TILT.Mo) / R / 60;
  for (const g of ["Ma", "Me", "Ju", "Ve", "Sa"] as Star5[]) {
    const inner = g === "Me" || g === "Ve", own = meanOf(g, days, o), mean = inner ? su : own, conjunction = inner ? own : su, apsis = slow(APSIS[g], days);
    // 2.43-44: half of the conjunction, half of the apsis, the whole of the apsis upon the mean place, then the whole of the conjunction.
    const s1 = byConjunction(SIGHRA[g], conjunction - mean), a = mean + s1 / 2, b = a + byApsis(MANDA[g], apsis - a) / 2, manda = byApsis(MANDA[g], apsis - b), c = mean + manda, s2 = byConjunction(SIGHRA[g], conjunction - c), lon = norm360(c + s2);
    // 2.56-58: the node moves with the planet's last equation; for Mercury and Venus it moves against the equation of the apsis, and the arc is taken from the conjunction.
    const nd = slow(NODE[g], days), arc = inner ? conjunction - (nd - manda) : c + s2 - (nd + s2), e = circle(SIGHRA[g], conjunction - c), hyp = Math.hypot((ssSin(conjunction - c) * e) / 360, R + (ssCos(conjunction - c) * e) / 360);
    out[g] = { mean, lon, lat: (ssSin(arc) * TILT[g]) / hyp / 60, work: { manda, sighra: [s1, s2], apsis, conjunction, steps: [a, b, c, lon].map(norm360) } };
  }
  out.Ra = { mean: node, lon: node, lat: 0, work: null }; out.Ke = { mean: norm360(node + 180), lon: norm360(node + 180), lat: 0, work: null };
  return out;
}
/** Every planet at an instant, with its pace in degrees a day. */
export function suryaSiddhanta(ms: number, o: SsOptions = {}): Record<Graha, SsPlace> {
  const d = kaliDays(jdFromMs(ms)), at = placesSs(d, o), a = placesSs(d - 0.25, o), b = placesSs(d + 0.25, o);
  return Object.fromEntries(GRAHAS.map((g) => [g, { ...at[g], speed: diff(b[g].lon, a[g].lon) * 2 }])) as Record<Graha, SsPlace>;
}
/** The swing of the equinoxes (3.9-12): 600 swings in an age, never past 27 degrees, and the first half of each falls back. Nothing was left at 499 CE; 54 seconds a year since. */
export const ssAyanamsa = (ms: number) => { const x = norm360(360 * (((600 * kaliDays(jdFromMs(ms))) / AGE_DAYS) % 1)), a = x % 180; return ((x < 180 ? -1 : 1) * (a > 90 ? 180 - a : a) * 3) / 10; };

export type SsLimb = "tithi" | "nakshatra" | "yoga" | "karana";
const LIMB: Record<SsLimb, (su: number, mo: number) => number> = { tithi: (s, m) => norm360(m - s) / 12, karana: (s, m) => norm360(m - s) / 6, nakshatra: (_, m) => m / (360 / 27), yoga: (s, m) => norm360(s + m) / (360 / 27) };
const SIZE: Record<SsLimb, number> = { tithi: 30, karana: 60, nakshatra: 27, yoga: 27 };
/** One limb of the almanac at an instant, with the instants it began and will end, by these sums. */
export function ssLimb(ms: number, limb: SsLimb, o: SsOptions = {}): { index: number; start: number; end: number } {
  const v = (d: number) => { const p = placesSs(d, o); return LIMB[limb](p.Su.lon, p.Mo.lon); }, d0 = kaliDays(jdFromMs(ms)), n = SIZE[limb], index = Math.floor(v(d0)) % n, far = (d: number, edge: number) => { const x = (((v(d) - edge) % n) + n) % n; return x > n / 2 ? x - n : x; };
  const find = (edge: number, from: number, step: number) => { let a = from, b = from + step; while (far(b, edge) * Math.sign(step) < 0) { a = b; b += step; } for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (far(m, edge) * Math.sign(step) < 0) a = m; else b = m; } return msFromJd((a + b) / 2 - UJJAIN / 360 + KALI_JD); };
  return { index, start: find(index, d0, -0.2), end: find((index + 1) % n, d0, 0.2) };
}
/** When these sums bring the Sun into a sign after an instant. */
export function ssSankranti(afterMs: number, sign: number, o: SsOptions = {}): number {
  const far = (d: number) => diff(placesSs(d, o).Su.lon, sign * 30); let d = kaliDays(jdFromMs(afterMs)); d += norm360(sign * 30 - placesSs(d, o).Su.lon) / 0.9856; for (let i = 0; i < 12; i++) d -= far(d) / 0.9856;
  const ms = msFromJd(d - UJJAIN / 360 + KALI_JD); return ms > afterMs ? ms : ssSankranti(afterMs + 20 * 864e5, sign, o);
}
export interface Against { graha: Graha; ss: number; sky: number; off: number; signSs: number; signSky: number; starSs: number; starSky: number; sameSign: boolean; sameStar: boolean }
/** The book beside the sky, planet by planet. `off` is book less sky, in degrees. */
export function against(c: Chart, o: SsOptions = {}): Against[] {
  const s = suryaSiddhanta(c.ms, o);
  return GRAHAS.map((graha) => { const ss = s[graha].lon, sky = c.p[graha].lon; return { graha, ss, sky, off: diff(ss, sky), signSs: signOf(ss), signSky: signOf(sky), starSs: nakOf(ss).index, starSky: nakOf(sky).index, sameSign: signOf(ss) === signOf(sky), sameStar: nakOf(ss).index === nakOf(sky).index }; });
}
