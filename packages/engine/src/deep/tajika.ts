/**
 * Tajika: the chart of each year, and of its months, days and shorter parts, with everything the system reads from them.
 * The rules are those of Nilakantha's Tajika Neelakanthi (1587): ST is its Samjna-tantra and VT its Varsha-tantra, by chapter and verse of the
 * Venkateshvara press edition. Where Jagannatha Hora or the later hand-books differ, the other reading is an option with its source beside it.
 * Only the seven planets take part; Rahu and Ketu have no Tajika strength, aspect or yoga.
 */
import { degIn, EXALT, houseFrom, isOdd, LORDS, modality, NAK, nakOf, SEVEN, signOf, type Graha } from "../zodiac.ts";
import { diff, mod, norm360 } from "../angle.ts";
import { ashtottari, vimshottari, YOGINIS, type Period } from "../dashas.ts";
import { benefic, byDay, lordOf, makeChart, signOfHouse, timed, type Chart } from "../chart.ts";
import type { Ephemeris } from "../ephemeris.ts";
import { DAY_MS, msFromJd } from "../time.ts";
import { compress, nest, sunGone, type Nested, type Place, type SunRule } from "./returns.ts";
import { countTo, isHigh, isLow, oddFooted, signLord, signView, strongerSign, type NodesHigh, type StrengthRule } from "./sign-strength.ts";

export type Tara = Exclude<Graha, "Ra" | "Ke">;
export const TARAS = SEVEN as Tara[];
const NAME: Record<Tara, string> = { Su: "Sun", Mo: "Moon", Ma: "Mars", Me: "Mercury", Ju: "Jupiter", Ve: "Venus", Sa: "Saturn" };
const lordAt = (sign: number) => LORDS[sign] as Tara;
const round = (x: number, n = 4) => Math.round(x * 10 ** n) / 10 ** n;
/** Where deg marks a place inside a sign: 12.5 -> 12°30'. */
const dm = (x: number) => { const m = Math.round(Math.abs(x) * 60); return `${Math.floor(m / 60)}°${String(m % 60).padStart(2, "0")}'`; };

/* ---------- the moment and the chart ---------- */
/** The parts of a year, each a twelfth of the one before, by degrees of the Sun: a year, a month, two and a half days, five hours, 25 minutes, 2 minutes (as Jagannatha Hora lists them).
 *  VT month-and-day chapter 1-2 gives the month (one sign) and the day (one degree). */
export const PARTS = [
  { id: "year", name: "Varsha", arc: 360 }, { id: "month", name: "Masa", arc: 30 }, { id: "sixty-hour", name: "Two and a half days", arc: 2.5 },
  { id: "five-hour", name: "Five hours", arc: 2.5 / 12 }, { id: "twenty-five-minute", name: "Twenty-five minutes", arc: 2.5 / 144 }, { id: "two-minute", name: "Two minutes", arc: 2.5 / 1728 },
] as const;
export type PartId = (typeof PARTS)[number]["id"] | "day";
export interface SolarOptions extends Partial<Place> { /** How the year is measured; the true return of the Sun when left out. */ sun?: SunRule }
export interface Muntha { lon: number; sign: number; deg: number; house: number; lord: Tara; lordHouse: number }
export interface SolarChart {
  part: PartId; /** Completed years. */ age: number; /** Twelfths taken inside the year, 0 first: [month, sixty-hour, five-hour ...]; for a day, [the degree of the Sun, 0-359]. */ path: number[];
  /** Degrees the Sun has gone since its return. */ arc: number; start: number; end: number; chart: Chart; muntha: Muntha;
}
/** The progressed ascendant: a sign a year from the ascendant of birth, in the same degree (ST 1.66, VT 2.1); 2°30' a month and 5' a day inside the year. */
export function muntha(natal: Chart, now: Chart, sunArc: number): Muntha {
  const lon = norm360(natal.asc + sunArc / 12), sign = signOf(lon), lord = lordAt(sign);
  return { lon, sign, deg: degIn(lon), house: houseFrom(sign, now.ascSign), lord, lordHouse: now.p[lord].house };
}
async function solarAt(eph: Ephemeris, c: Chart, part: PartId, age: number, path: number[], arc: number, size: number, o: SolarOptions): Promise<SolarChart> {
  const a = await sunGone(eph, c, 360 * age + arc, o.sun), b = await sunGone(eph, c, 360 * age + arc + size, o.sun);
  await eph.cover(a - 1, a + 1);
  const chart = makeChart(eph, msFromJd(a), o.lat ?? c.lat, o.lon ?? c.lon, c.settings);
  return { part, age, path, arc, start: chart.ms, end: msFromJd(b), chart, muntha: muntha(c, chart, 360 * age + arc) };
}
/** Chart of a year (`path` empty), or of a part of it: `[3]` the fourth month, `[3, 0]` its first sixty hours, down to `[3, 0, 11, 2, 7]`, two minutes long. */
export function solarChart(eph: Ephemeris, c: Chart, age: number, path: number[] = [], o: SolarOptions = {}): Promise<SolarChart> {
  const part = PARTS[path.length];
  if (!part || path.some((k) => k < 0 || k > 11)) throw new RangeError("A year divides five times, by twelve each time");
  return solarAt(eph, c, part.id, age, path, path.reduce((t, k, i) => t + k * PARTS[i + 1].arc, 0), part.arc, o);
}
/** Chart of a day of the year: the Sun each degree further on (VT month-and-day 2). `day` runs 0 to 359. */
export const dayChart = (eph: Ephemeris, c: Chart, age: number, day: number, o: SolarOptions = {}): Promise<SolarChart> => solarAt(eph, c, "day", age, [day], day, 1, o);
/** When each of the twelve parts under a chart begins, and the last one ends: thirteen instants. */
export async function partStarts(eph: Ephemeris, c: Chart, age: number, path: number[] = [], o: SolarOptions = {}): Promise<number[]> {
  const size = PARTS[path.length + 1]?.arc ?? 0, arc = path.reduce((t, k, i) => t + k * PARTS[i + 1].arc, 0), out: number[] = [];
  for (let k = 0; k <= 12 && size; k++) out.push(msFromJd(await sunGone(eph, c, 360 * age + arc + k * size, o.sun)));
  return out;
}

/* ---------- lords of places ---------- */
/** Hadda: five unequal parts of each sign with their lords (ST 1.33-38). Upper edge of each part in degrees. Nearly the old Egyptian terms; Gemini and Sagittarius differ.
 *  In Aquarius the editions part: Mercury then Venus here (Venkateshvara press, the old terms), Venus then Mercury in the Bombay print of 1888. */
export const HADDA: [Tara, number][][] = [
  "Ju6 Ve12 Me20 Ma25 Sa30", "Ve8 Me14 Ju22 Sa27 Ma30", "Me6 Ve12 Ju17 Ma24 Sa30", "Ma7 Ve13 Me19 Ju26 Sa30", "Ju6 Ve11 Sa18 Me24 Ma30", "Me7 Ve17 Ju21 Ma28 Sa30",
  "Sa6 Me14 Ju21 Ve28 Ma30", "Ma7 Ve11 Me19 Ju24 Sa30", "Ju12 Ve17 Me21 Ma26 Sa30", "Me7 Ju14 Ve22 Sa26 Ma30", "Me7 Ve13 Ju20 Ma25 Sa30", "Ve12 Ju16 Me19 Ma28 Sa30",
].map((row) => row.split(" ").map((x) => [x.slice(0, 2) as Tara, +x.slice(2)]));
export const haddaLord = (lon: number): Tara => HADDA[signOf(lon)].find(([, to]) => degIn(lon) < to)![0];
/** Lords of the 36 drekkanas in the order of the planets' speeds from Mars, round and round from Aries (ST 1.30). */
const DECANS: Tara[] = ["Ma", "Su", "Ve", "Me", "Mo", "Sa", "Ju"];
export const drekkanaLord = (lon: number): Tara => DECANS[Math.floor(norm360(lon) / 10) % 7];
/** Lords of the three-sign groups (trirashi), by day and by night (ST 1.61). */
const TRIRASHI_DAY: Tara[] = ["Su", "Ve", "Sa", "Ve", "Ju", "Mo", "Me", "Ma", "Sa", "Ma", "Ju", "Mo"], TRIRASHI_NIGHT: Tara[] = ["Ju", "Mo", "Me", "Ma", "Su", "Ve", "Sa", "Ve", "Sa", "Ma", "Ju", "Mo"];
export const trirashiLord = (sign: number, day: boolean): Tara => (day ? TRIRASHI_DAY : TRIRASHI_NIGHT)[sign];
const navamshaSign = (lon: number) => Math.floor(norm360(lon) * 0.3 + 1e-9) % 12;

/* ---------- aspect and friendship ---------- */
export type AspectKind = "open-friend" | "secret-friend" | "secret-enemy" | "open-enemy";
/** Aspect by the signs held: 5th and 9th openly friendly, 3rd and 11th secretly friendly, 4th and 10th secretly hostile, together or 7th openly hostile; the 2nd, 6th, 8th and 12th do not see (ST 2.9-12). */
export function aspectKind(from: number, to: number): AspectKind | null {
  return ([null, "open-enemy", null, "secret-friend", "secret-enemy", "open-friend", null, "open-enemy", null, "open-friend", "secret-enemy", "secret-friend", null] as const)[houseFrom(to, from)];
}
/** Orbs, degrees (ST 2.13). Some give every planet 12. */
export const DEEPTAMSHA: Record<Tara, number> = { Su: 15, Mo: 12, Ma: 8, Me: 7, Ju: 9, Ve: 7, Sa: 9 };
const SIGHT = [60, 0, 40, 15, 45, 0, 60, 0, 45, 15, 10, 0, 60];
/** Measured aspect, 0-60, from the looking planet to the one looked at (ST 2, sphuta-drishti): whole-sign values joined by straight lines. */
export function sight(from: number, to: number): number { const d = norm360(to - from) / 30, k = Math.floor(d); return SIGHT[k] + (SIGHT[k + 1] - SIGHT[k]) * (d - k); }
export type Tie = "own" | "friend" | "neutral" | "enemy";
/** Friendship as Tajika means it: by where the other stands. 3, 5, 9, 11 friend; 1, 4, 7, 10 enemy; 2, 6, 8, 12 neutral (ST 2.13). */
export function tieBetween(c: Chart, g: Tara, lord: Tara): Tie {
  if (g === lord) return "own";
  const k = aspectKind(c.signs[g], c.signs[lord]);
  return k === null ? "neutral" : k.endsWith("friend") ? "friend" : "enemy";
}

/* ---------- strengths ---------- */
export type Measure = "full" | "middling" | "low" | "lost";
export interface PanchaPart { points: number; max: number; lord: Tara | null; tie: Tie | null }
export interface PanchaVargiya {
  kshetra: PanchaPart; uchcha: PanchaPart; hadda: PanchaPart; drekkana: PanchaPart; navamsha: PanchaPart;
  /** Sum of the five, 0-80. */ total: number; /** A quarter of it: the strength out of 20 (vimshopaka). */ vishva: number;
  /** ST 1.40: under 5 weak, 5 to 10 middling, over 10 strong. */ grade: "weak" | "middling" | "strong";
  /** Vamana's four steps, used for the fruit of periods (VT periods, commentary): over 15 full, over 10 middling, over 5 low, else lost. */ measure: Measure;
}
const SHARE: Record<Tie, number> = { own: 1, friend: 0.75, neutral: 0.5, enemy: 0.25 };
const measureOf = (v: number): Measure => (v > 15 ? "full" : v > 10 ? "middling" : v > 5 ? "low" : "lost");
/** The fivefold strength (ST 1.39-40). Own place full, a friend's three quarters, a neutral's half, an enemy's a quarter; exaltation in proportion to the distance from debility. */
export function panchaVargiya(c: Chart): Record<Tara, PanchaVargiya> {
  return Object.fromEntries(TARAS.map((g) => {
    const x = c.p[g].lon, [es, ed] = EXALT[g], part = (max: number, lord: Tara): PanchaPart => { const tie = tieBetween(c, g, lord); return { points: max * SHARE[tie], max, lord, tie }; };
    const v = { kshetra: part(30, lordAt(signOf(x))), uchcha: { points: (180 - Math.abs(diff(x, es * 30 + ed))) / 9, max: 20, lord: null, tie: null }, hadda: part(15, haddaLord(x)), drekkana: part(10, drekkanaLord(x)), navamsha: part(5, lordAt(navamshaSign(x))) };
    const total = Object.values(v).reduce((t, p) => t + p.points, 0), vishva = total / 4;
    return [g, { ...v, total, vishva, grade: vishva < 5 ? "weak" : vishva > 10 ? "strong" : "middling", measure: measureOf(vishva) }];
  })) as Record<Tara, PanchaVargiya>;
}
export interface DwadashaVargiya { parts: { n: number; lord: Tara; sign: number | null; good: boolean; why: string }[]; good: number; bad: number; verdict: "good" | "bad" | "even" }
/** The twelve divisions of Tajika (ST 1.41-46), which are not Parashara's: the 5th by five lords, the 6th to 11th by one even count from Aries. Good: own, exalted, a friend's, or a benefic's;
 *  bad: debilitated, an enemy's or a malefic's. More good than bad divisions make the planet good. */
export function dwadashaVargiya(c: Chart): Record<Tara, DwadashaVargiya> {
  return Object.fromEntries(TARAS.map((g) => {
    const x = c.p[g].lon, s = signOf(x), d = degIn(x), five: Tara[] = ["Ma", "Sa", "Ju", "Me", "Ve"];
    const signs: (number | null)[] = [s, null, (s + 4 * Math.floor(d / 10)) % 12, (s + 3 * Math.floor(d / 7.5)) % 12, null, ...[6, 7, 8, 9, 10, 11].map((n) => Math.floor((norm360(x) * n) / 30 + 1e-9) % 12), (s + Math.floor(d / 2.5)) % 12];
    const parts = signs.map((sign, i) => {
      const n = i + 1, lord: Tara = n === 2 ? (isOdd(s) === d < 15 ? "Su" : "Mo") : n === 5 ? five[isOdd(s) ? Math.floor(d / 6) : 4 - Math.floor(d / 6)] : lordAt(sign!), tie = tieBetween(c, g, lord);
      const [good, why] = tie === "own" ? [true, "own"] : sign === EXALT[g][0] ? [true, "exalted"] : sign === (EXALT[g][0] + 6) % 12 ? [false, "debilitated"] : tie === "friend" ? [true, "friend's"] : tie === "enemy" ? [false, "enemy's"] : benefic(c, lord) ? [true, "a benefic's"] : [false, "a malefic's"];
      return { n, lord, sign, good, why };
    }), good = parts.filter((p) => p.good).length;
    return [g, { parts, good, bad: 12 - good, verdict: good > 6 ? "good" : good < 6 ? "bad" : "even" }];
  })) as Record<Tara, DwadashaVargiya>;
}
export interface HarshaBala { place: number; dignity: number; sex: number; hour: number; total: number }
const GLAD: Record<Tara, number> = { Su: 9, Mo: 3, Ma: 6, Me: 1, Ju: 11, Ve: 5, Sa: 12 };
const MALE: Tara[] = ["Su", "Ma", "Ju"];
/** The four joys, 5 points each (ST 3.76): its own glad house; own or exaltation sign; female planets in houses 1-3 and 7-9, male in the rest; male by day, female by night. Mercury and Saturn count as female here. */
export function harshaBala(c: Chart, day = byDay(c)): Record<Tara, HarshaBala> {
  return Object.fromEntries(TARAS.map((g) => {
    const h = c.p[g].house, s = c.signs[g], male = MALE.includes(g), v = { place: h === GLAD[g] ? 5 : 0, dignity: LORDS[s] === g || EXALT[g][0] === s ? 5 : 0, sex: [1, 2, 3, 7, 8, 9].includes(h) !== male ? 5 : 0, hour: male === day ? 5 : 0 };
    return [g, { ...v, total: v.place + v.dignity + v.sex + v.hour }];
  })) as Record<Tara, HarshaBala>;
}

/* ---------- lord of the year, month and day ---------- */
const sees = (house: number) => ![2, 6, 8, 12].includes(house);
export interface OfficeBearer { planet: Tara; offices: string[]; vishva: number; house: number; seesAscendant: boolean; /** Aspect value on the ascendant's sign, 0-60. */ aspect: number }
export interface Lordship { lord: Tara; /** The planet chosen before the Moon's rule was applied. */ chosen: Tara; rule: string; verse: string; candidates: OfficeBearer[] }
export interface LordOptions {
  /** A Moon chosen as lord hands the year to the office-bearer it applies to, or to the lord of its sign (VT 1.8; both commentaries look only among the office-bearers). "keep" leaves it with the Moon, as PyJHora does. */
  moon?: "hand-over" | "keep";
  /** A dead tie goes to the lord of the Muntha (VT 1.7), or as "some say" there to the lord of the Sun's sign by day and the Moon's by night. */
  tie?: "muntha" | "light";
}
function chooseLord(c: Chart, offices: [string, Tara][], munthaLord: Tara, lightLord: Tara, o: LordOptions): Lordship {
  const power = panchaVargiya(c), candidates: OfficeBearer[] = [];
  for (const [office, planet] of offices) {
    const had = candidates.find((x) => x.planet === planet);
    if (had) had.offices.push(office);
    else candidates.push({ planet, offices: [office], vishva: round(power[planet].vishva), house: c.p[planet].house, seesAscendant: sees(c.p[planet].house), aspect: SIGHT[houseFrom(c.ascSign, c.signs[planet]) - 1] });
  }
  const best = (l: OfficeBearer[], by: "vishva" | "aspect") => { const m = Math.max(...l.map((x) => x[by])); return l.filter((x) => m - x[by] < 1 / 60); };
  const looking = candidates.filter((x) => x.seesAscendant), tied = o.tie === "light" ? lightLord : munthaLord, tieName = o.tie === "light" ? "the lord of the day's or night's light" : "the lord of the Muntha";
  let chosen: Tara, rule: string, verse: string;
  const strong = best(looking.length ? looking : candidates, "vishva");
  if (!looking.length) [chosen, rule, verse] = strong.length === 1 ? [strong[0].planet, "None of them sees the ascendant, so the strongest of all", "VT 1.7"] : [tied, `None sees the ascendant and the strongest are level, so ${tieName}`, "VT 1.7"];
  else if (looking.every((x) => x.vishva < 5)) [chosen, rule, verse] = [tied, `Those that see the ascendant are all weak, so ${tieName}`, "VT 1.7"];
  else if (strong.length === 1) [chosen, rule, verse] = [strong[0].planet, "The strongest of those that see the ascendant", "VT 1.6"];
  else { const seen = best(strong, "aspect"); [chosen, rule, verse] = seen.length === 1 ? [seen[0].planet, "Two are level in strength; the one with the greater aspect on the ascendant", "VT 1.6"] : [tied, `Level in strength and in aspect, so ${tieName}`, "VT 1.7"]; }
  let lord = chosen;
  if (chosen === "Mo" && o.moon !== "keep") {
    const to = candidates.filter((x) => x.planet !== "Mo").map((x) => link(c, "Mo", x.planet)).filter((l) => l.state === "itthashala").sort((a, b) => a.gap - b.gap)[0];
    lord = to ? to.slow : lordAt(c.signs.Mo);
    rule += to ? `; the Moon hands the office to ${NAME[lord]}, to which it applies` : lord === "Mo" ? "; the Moon is in its own sign and keeps the office" : `; the Moon applies to no other office-bearer, so the office goes to ${NAME[lord]}, lord of its sign`;
    verse += ", VT 1.8";
  }
  return { lord, chosen, rule, verse, candidates };
}
const lightOf = (c: Chart, day: boolean) => lordAt(c.signs[day ? "Su" : "Mo"]);
/** Lord of the year out of five office-bearers (ST 1.62-65, VT 1.5-8). */
export function yearLord(natal: Chart, year: SolarChart, o: LordOptions = {}, day = byDay(year.chart)): Lordship {
  const c = year.chart, light = lightOf(c, day);
  return chooseLord(c, [["lord of the birth ascendant", lordAt(natal.ascSign)], ["lord of the year's ascendant", lordAt(c.ascSign)], ["lord of the Muntha", year.muntha.lord], ["lord of the three-sign group", trirashiLord(c.ascSign, day)], [day ? "lord of the Sun's sign, by day" : "lord of the Moon's sign, by night", light]], year.muntha.lord, light, o);
}
/** Lord of a month out of six (VT month-and-day 3-4), or of a day out of seven: the month's and the day's own ascendants are added to the year's five. */
export function monthLord(natal: Chart, year: SolarChart, month: SolarChart, o: LordOptions = {}, dayOf?: SolarChart): Lordship {
  const at = dayOf ?? month, c = at.chart, day = byDay(c), light = lightOf(c, day);
  return chooseLord(c, [["lord of the month's ascendant", lordAt(month.chart.ascSign)], ...(dayOf ? [["lord of the day's ascendant", lordAt(c.ascSign)] as [string, Tara]] : []), [`lord of the ${dayOf ? "day" : "month"}'s Muntha`, at.muntha.lord], ["lord of the birth ascendant", lordAt(natal.ascSign)], ["lord of the three-sign group", trirashiLord(c.ascSign, day)], [day ? "lord of the Sun's sign, by day" : "lord of the Moon's sign, by night", light], ["lord of the year's ascendant", lordAt(year.chart.ascSign)]], at.muntha.lord, light, o);
}
/** State of the Moon in a day chart: twelve equal parts of its sign (VT month-and-day: degrees times 2, over 5). */
export const MOON_STATES = ["Pravasa", "Nasha", "Marana", "Jaya", "Hasya", "Rati", "Krida", "Supta", "Bhukta", "Jvara", "Kampa", "Sthira"];
export const moonState = (c: Chart) => MOON_STATES[Math.floor(c.p.Mo.deg / 2.5)];

/* ---------- the sixteen yogas ---------- */
/** Order of speed for telling the quick planet of a pair from the slow. */
const QUICK: Tara[] = ["Mo", "Me", "Ve", "Su", "Ma", "Ju", "Sa"];
export interface YogaOptions {
  /** Which orb must hold the gap. own: the quick planet's, whose light it is (ST 2.14 "sva-diptamshaih", default). both: the smaller of the two (P. V. R. Narasimha Rao). mean: half their sum (the older Persian way). */
  orb?: "own" | "both" | "mean";
  /** Who is quick: by the fixed order Moon, Mercury, Venus, Sun, Mars, Jupiter, Saturn (default), or by the day's real motion, as the Venkateshvara commentary prefers. */
  speed?: "order" | "actual";
  /** How far outside the orb an approaching pair is still told as a coming itthashala. The verse (ST 3.5) sets no limit; one degree is the common practice. */
  coming?: number;
}
export type LinkState = "itthashala" | "coming" | "sign-end" | "ishrafa" | "none";
/** How two planets stand to each other: the ground of every yoga. */
export interface Link { quick: Tara; slow: Tara; aspect: AspectKind | null; /** Degrees the quick planet has still to go; negative when it has passed. */ gap: number; orb: number; state: LinkState;
  /** Difference under half a minute of arc (ST 3.4): the yoga is complete. */ complete: boolean; /** Days by the book: degrees left times twelve (ST 3.6). */ days: number | null;
  /** Days by the planets' motion on that day; null when they are not closing. */ daysByMotion: number | null; slowRetro: boolean }
const orbOf = (q: Tara, s: Tara, rule: YogaOptions["orb"]) => (rule === "both" ? Math.min(DEEPTAMSHA[q], DEEPTAMSHA[s]) : rule === "mean" ? (DEEPTAMSHA[q] + DEEPTAMSHA[s]) / 2 : DEEPTAMSHA[q]);
export function link(c: Chart, a: Tara, b: Tara, o: YogaOptions = {}): Link {
  const first = o.speed === "actual" ? Math.abs(c.p[a].speed) >= Math.abs(c.p[b].speed) : QUICK.indexOf(a) < QUICK.indexOf(b), quick = first ? a : b, slow = first ? b : a, q = c.p[quick], s = c.p[slow], aspect = aspectKind(q.sign, s.sign), orb = orbOf(quick, slow, o.orb);
  const gap = s.deg - q.deg, closing = q.speed - s.speed, next = (q.sign + 1) % 12 === s.sign && q.deg >= 29 ? 30 - q.deg + s.deg : null, half = 0.5 / 60;
  const state: LinkState = next !== null && next <= orb ? "sign-end" : !aspect ? "none" : gap >= -half && gap <= orb ? "itthashala" : gap > orb && gap <= orb + (o.coming ?? 1) && closing > 0 ? "coming" : gap < -half && -gap <= orb ? "ishrafa" : "none";
  const left = state === "sign-end" ? next! : gap;
  return { quick, slow, aspect, gap: round(left), orb, state, complete: state === "itthashala" && Math.abs(gap) <= half, days: state === "itthashala" || state === "coming" || state === "sign-end" ? round(Math.max(0, left) * 12, 1) : null, daysByMotion: left > 0 && closing > 0.001 && state !== "none" ? round(left / closing, 1) : null, slowRetro: s.retro };
}
export type Rank = "best" | "middling" | "plain" | "low";
/** Standing of a planet for the Moon yogas (ST 3.22-30): best in its own or exaltation sign; middling in its own hadda, drekkana or navamsha; low when debilitated or in an enemy's sign; else plain. */
export function rankOf(c: Chart, g: Tara): { rank: Rank; why: string } {
  const x = c.p[g].lon, s = c.signs[g];
  if (LORDS[s] === g) return { rank: "best", why: "in its own sign" };
  if (EXALT[g][0] === s) return { rank: "best", why: "exalted" };
  const own = [haddaLord(x) === g && "hadda", drekkanaLord(x) === g && "drekkana", lordAt(navamshaSign(x)) === g && "navamsha"].filter(Boolean);
  if (own.length) return { rank: "middling", why: `in its own ${own.join(" and ")}` };
  if ((EXALT[g][0] + 6) % 12 === s) return { rank: "low", why: "debilitated" };
  return tieBetween(c, g, lordAt(s)) === "enemy" ? { rank: "low", why: "in an enemy's sign" } : { rank: "plain", why: "with no dignity and no fall" };
}
export interface Power { strong: string[]; weak: string[]; /** One of the plain hindrances of Radda (ST 3.46). The verse also names a planet "poor in light", and gives no measure for it, so it is not judged. */ hindered: string | null }
const MALEFIC: Tara[] = ["Su", "Ma", "Sa"];
/** Mean motion, degrees a day; Mercury and Venus keep the Sun's, as in the siddhantas. */
const MEAN: Record<Tara, number> = { Su: 0.9856, Mo: 13.1764, Ma: 0.524, Me: 0.9856, Ju: 0.0831, Ve: 0.9856, Sa: 0.0335 };
/** Kuttha and Durapha: every ground on which a planet is strong (ST 3.51-54) or weak (ST 3.55-60). */
export function kutthaDurapha(c: Chart, o: YogaOptions = {}): Record<Tara, Power> {
  const day = byDay(c), harm = (a: Graha, b: Tara) => aspectKind(c.signs[a], c.signs[b])?.endsWith("enemy") ?? false;
  return Object.fromEntries(TARAS.map((g) => {
    const p = c.p[g], h = p.house, r = rankOf(c, g), male = MALE.includes(g), strong: string[] = [], weak: string[] = [], lead = norm360(p.lon - c.p.Su.lon), yes = (l: string[], on: boolean, t: string) => { if (on) l.push(t); };
    // Debility and an enemy's sign weaken by themselves (ST 3.46 names them plainly): a hadda, drekkana or navamsha of its own does not take that away.
    const fall = r.rank === "best" ? null : (EXALT[g][0] + 6) % 12 === p.sign ? "debilitated" : tieBetween(c, g, lordAt(p.sign)) === "enemy" ? "in an enemy's sign" : null;
    const others = TARAS.filter((x) => x !== g), withBad = others.filter((x) => MALEFIC.includes(x) && c.signs[x] === p.sign), low = (x: Tara) => (EXALT[x][0] + 6) % 12 === c.signs[x] || tieBetween(c, x, lordAt(c.signs[x])) === "enemy";
    yes(strong, h === 1, "in the ascendant"); yes(strong, [4, 7, 10].includes(h), "in an angle"); yes(strong, [2, 5, 11].includes(h), "next to an angle"); yes(strong, sees(h) && h !== 1, "sees the ascendant");
    yes(strong, r.rank === "best" || r.rank === "middling", r.why); yes(strong, p.speed > 0 && p.speed <= MEAN[g] * 1.02, "at its mean pace or slower, and direct"); yes(strong, g !== "Su" && !p.combust, "risen from the Sun's rays");
    yes(strong, others.some((x) => (x === "Ju" || x === "Ve") && c.signs[x] === p.sign), "with a benefic"); yes(strong, !withBad.length && !others.some((x) => MALEFIC.includes(x) && harm(x, g)), "free of malefic company and hostile aspect");
    yes(strong, ["Ve", "Mo", "Ma"].includes(g) && lead < 180 && !p.combust, "seen in the evening"); yes(strong, (g === "Ju" || g === "Sa") && lead > 270 && !p.combust, "rises after midnight"); yes(strong, male === day, male ? "male, by day" : "female, by night");
    yes(strong, modality(p.sign) === 1, "in a fixed sign"); yes(strong, male ? h >= 10 || h <= 3 : h >= 4 && h <= 9, male ? "male, between the 10th and the 3rd" : "female, between the 4th and the 9th"); yes(strong, male === isOdd(p.sign), male ? "male, in an odd sign" : "female, in an even sign");
    yes(weak, [6, 8, 12].includes(h), `in the ${h}th`); yes(weak, fall !== null, fall ?? ""); yes(weak, g !== "Su" && p.combust, "burnt by the Sun"); yes(weak, g !== "Su" && g !== "Mo" && p.retro, "retrograde"); yes(weak, withBad.length > 0, `with ${withBad.map((x) => NAME[x]).join(" and ")}`);
    yes(weak, others.some((x) => MALEFIC.includes(x) && harm(x, g) && c.signs[x] !== p.sign), "under a malefic's hostile aspect"); yes(weak, !sees(h), "does not see the ascendant"); yes(weak, LORDS[(p.sign + 6) % 12] === g, "in the 7th from its own sign"); yes(weak, r.rank === "plain", "without any dignity");
    for (const x of others) { const l = link(c, g, x, o); yes(weak, l.state === "itthashala" && MALEFIC.includes(x) && low(x), `applies to ${NAME[x]}, a malefic in a low place`); yes(weak, l.state === "itthashala" && [6, 8, 12].includes(c.p[x].house), `applies to ${NAME[x]} in the ${c.p[x].house}th`); yes(weak, l.state === "ishrafa" && MALEFIC.includes(x), `parting from ${NAME[x]}`); }
    if (g === "Mo") {
      yes(weak, houseFrom(p.sign, c.signs.Su) === 12, "12th from the Sun"); yes(weak, (p.sign === 7 && p.deg < 15) || (p.sign === 6 && p.deg >= 15), "on the burning path (second half of Libra, first half of Scorpio)");
      yes(weak, !aspectKind(c.signs[lordAt(p.sign)], p.sign), "the lord of its sign does not see it"); yes(weak, !others.some((x) => aspectKind(c.signs[x], p.sign)), "seen by none"); yes(weak, p.deg >= 29, "at the end of a sign");
    }
    const hindered = g !== "Su" && p.combust ? "burnt by the Sun" : g !== "Su" && g !== "Mo" && p.retro ? "retrograde" : fall;
    return [g, { strong, weak, hindered }];
  })) as Record<Tara, Power>;
}
export type YogaId = "ikkabala" | "induvara" | "itthashala" | "ishrafa" | "nakta" | "yamaya" | "manau" | "kamboola" | "gairi-kamboola" | "khallasara" | "radda" | "duhphali-kuttha" | "dutthottha-davira" | "tambira" | "kuttha" | "durapha";
export const YOGA_NAMES: Record<YogaId, string> = {
  ikkabala: "Ikkabala", induvara: "Induvara", itthashala: "Itthashala", ishrafa: "Ishrafa", nakta: "Nakta", yamaya: "Yamaya", manau: "Manau", kamboola: "Kamboola", "gairi-kamboola": "Gairi-kamboola", khallasara: "Khallasara",
  radda: "Radda", "duhphali-kuttha": "Duhphali-kuttha", "dutthottha-davira": "Dutthottha-davira", tambira: "Tambira", kuttha: "Kuttha", durapha: "Durapha",
};
export interface TajikaYoga {
  id: YogaId; name: string; /** itthashala: vartamana, purna, bhavishya or rashyanta; kamboola: the Moon's rank, then the two lords'. */ kind?: string;
  /** Helps the matter, harms it, or neither. */ tone: "helps" | "harms" | "neither"; /** A third planet through which it works. */ through?: Tara; verse: string; evidence: string;
}
export interface PairReading { a: Tara; b: Tara; link: Link; yogas: TajikaYoga[];
  /** yes: comes of itself. strained: comes, by a hostile aspect. through: by a third planet. broken: promised and spoiled. past: already parting. none: no tie. */ verdict: "yes" | "strained" | "through" | "broken" | "past" | "none" }
const AS_HOUSES = (c: Chart, a: Tara, b: Tara) => { const h = houseFrom(c.signs[b], c.signs[a]), k = houseFrom(c.signs[a], c.signs[b]); return h === 1 ? "in one sign" : `${Math.min(h, k)}/${Math.max(h, k)} from each other`; };
const at = (c: Chart, g: Tara) => `${NAME[g]} at ${dm(c.p[g].deg)}`;
/** All the yogas two planets form with each other, with the third planet where there is one. */
export function readPair(c: Chart, a: Tara, b: Tara, o: YogaOptions = {}, power = kutthaDurapha(c, o)): PairReading {
  const l = link(c, a, b, o), { quick: q, slow: s } = l, yogas: TajikaYoga[] = [], third = TARAS.filter((g) => g !== a && g !== b), L = (x: Tara, y: Tara) => link(c, x, y, o), rank = (g: Tara) => rankOf(c, g).rank;
  const add = (id: YogaId, tone: TajikaYoga["tone"], verse: string, evidence: string, more: Partial<TajikaYoga> = {}) => yogas.push({ id, name: YOGA_NAMES[id], tone, verse, evidence, ...more });
  const applying = l.state === "itthashala", friendly = l.aspect?.endsWith("friend") ?? false, moon = a !== "Mo" && b !== "Mo", pair = `${at(c, q)} and ${at(c, s)}`;
  if (applying || l.state === "coming" || l.state === "sign-end") {
    const kind = l.complete ? "purna" : applying ? "vartamana" : l.state === "coming" ? "bhavishya" : "rashyanta";
    add("itthashala", friendly || l.state === "sign-end" ? "helps" : "neither", "ST 3.4-6", `${pair}, ${AS_HOUSES(c, a, b)}; ${dm(l.gap)} to completion, orb ${l.orb}°${l.slowRetro ? `; ${NAME[s]} is retrograde and comes to meet it` : ""}`, { kind });
  }
  if (l.state === "ishrafa") add("ishrafa", MALEFIC.includes(q) || MALEFIC.includes(s) ? "harms" : "neither", "ST 3.10", `${pair}, ${AS_HOUSES(c, a, b)}; ${NAME[q]} is ${dm(l.gap)} past${-l.gap < 1 ? ", not yet a full degree" : ""}`);
  if (!l.aspect && l.state !== "sign-end") {
    const [back, front] = c.p[a].deg <= c.p[b].deg ? [a, b] : [b, a];
    for (const t of third) {
      const ta = aspectKind(c.signs[t], c.signs[a]), tb = aspectKind(c.signs[t], c.signs[b]), d = c.p[t].deg, near = (g: Tara, orb: number) => Math.abs(d - c.p[g].deg) <= orb;
      if (!ta || !tb) continue;
      const quicker = L(t, a).quick === t && L(t, b).quick === t, slower = L(t, a).slow === t && L(t, b).slow === t;
      if (quicker && d <= c.p[front].deg && near(a, orbOf(t, a, o.orb)) && near(b, orbOf(t, b, o.orb))) add("nakta", "helps", "ST 3.11-13", `${NAME[a]} and ${NAME[b]} do not see each other; ${at(c, t)}, quicker than both, sees both and carries the light of ${at(c, back)} to ${at(c, front)}`, { through: t, kind: d >= c.p[back].deg ? "carrying" : "about to carry" });
      // The verses give no number for the third planet: each pair is held to the orb already in use for it, which is the quicker one's of the two, so that whoever applies to the slow planet is within its reach.
      if (slower && near(a, orbOf(a, t, o.orb)) && near(b, orbOf(b, t, o.orb))) add("yamaya", "helps", "ST 3.14-16", `${NAME[a]} and ${NAME[b]} do not see each other; ${at(c, t)}, slower than both, sees both and gathers their light`, { through: t });
    }
  }
  if (applying) for (const t of ["Ma", "Sa"] as Tara[]) {
    if (t === a || t === b) continue;
    const k = aspectKind(c.signs[t], c.signs[q]), d = Math.abs(c.p[t].deg - c.p[q].deg);
    if (k?.endsWith("enemy") && d <= orbOf(q, t, o.orb)) { add("manau", "harms", "ST 3.17-18", `${at(c, t)} ${AS_HOUSES(c, t, q)}, ${dm(d)} ${c.p[t].deg > c.p[q].deg ? "ahead of" : "behind"} ${NAME[q]}, takes its light before it reaches ${NAME[s]}`, { through: t }); continue; }
    if (c.signs[t] === c.signs[s] && Math.abs(c.p[t].deg - c.p[s].deg) <= orbOf(s, t, o.orb)) add("manau", "harms", "ST 3.20-21", `${at(c, t)} stands in one sign with ${at(c, s)}, within its orb`, { through: t });
  }
  if (moon && applying) {
    const to = [a, b].filter((g) => L("Mo", g).state === "itthashala"), m = rank("Mo"), unseen = !TARAS.some((g) => g !== "Mo" && aspectKind(c.signs[g], c.signs.Mo));
    if (to.length) {
      const ra = rank(a), rb = rank(b), order: Rank[] = ["best", "middling", "plain", "low"], worse = order[Math.max(order.indexOf(ra), order.indexOf(rb))];
      // The lowest of the sixteen, a low Moon with a low lord, destroys the matter in place of bringing it.
      add("kamboola", m === "low" && worse === "low" ? "harms" : "helps", "ST 3.22-38", `${at(c, "Mo")}, ${rankOf(c, "Mo").why}, applies to ${to.map((g) => NAME[g]).join(" and ")}; ${NAME[a]} is ${rankOf(c, a).why}, ${NAME[b]} ${rankOf(c, b).why}`, { through: "Mo", kind: `${m}-${worse}` });
    } else if (m === "plain" && unseen) {
      const edge = c.p.Mo.deg >= 29 ? third.filter((g) => g !== "Mo" && c.signs[g] === (c.signs.Mo + 1) % 12 && rank(g) === "best" && 30 - c.p.Mo.deg + c.p[g].deg <= orbOf("Mo", g, o.orb))[0] : undefined;
      if (edge) add("gairi-kamboola", "helps", "ST 3.40-44", `The Moon, at the end of its sign and tied to none, enters the next sign to apply to ${at(c, edge)}, ${rankOf(c, edge).why}`, { through: edge });
      else if (!to.length) add("khallasara", "harms", "ST 3.45", "The Moon has no dignity, is seen by none and applies to neither: it does not help the pair");
    }
  }
  if (applying) {
    const bad = [a, b].filter((g) => power[g].hindered);
    if (bad.length) {
      // The turn of the story is told from the quick planet, the one that joins (ST 3.47), whichever of the two is the weak one.
      const angle = (h: number) => [1, 4, 7, 10].includes(h), far = (h: number) => [3, 6, 9, 12].includes(h), from = c.p[q].house, to = c.p[s].house;
      add("radda", "harms", "ST 3.46-47", `${bad.map((g) => `${NAME[g]} is ${power[g].hindered}`).join("; ")} and cannot hold the light${angle(from) && far(to) ? "; from an angle to a falling house: it begins well and then fails" : far(from) && angle(to) ? "; from a falling house to an angle: it fails at first and comes in the end" : ""}`);
    }
    if (["best", "middling"].includes(rank(s)) && rank(q) === "plain" && !power[q].hindered) add("duhphali-kuttha", "helps", "ST 3.48", `The slower, ${NAME[s]}, is ${rankOf(c, s).why}; the quicker, ${NAME[q]}, has no dignity but no hindrance either`);
  }
  const fit = (g: Tara) => !power[g].hindered && ["best", "middling"].includes(rank(g)), grounds = (k: "strong" | "weak") => [a, b].map((g) => `${NAME[g]}: ${power[g][k].slice(0, 3).join(", ")}`).join("; ");
  if (applying && fit(a) && fit(b)) add("kuttha", "helps", "ST 3.51-54", grounds("strong"));
  if (applying && power[a].hindered && power[b].hindered) add("durapha", "harms", "ST 3.55-60", grounds("weak"));
  if (power[a].hindered && power[b].hindered) for (const t of third) {
    const r = rankOf(c, t), g = [a, b].find((x) => L(x, t).state === "itthashala");
    if (g && r.rank === "best") add("dutthottha-davira", "helps", "ST 3.49", `Both are weak (${NAME[a]} ${power[a].hindered}, ${NAME[b]} ${power[b].hindered}), but ${NAME[g]} is tied to ${NAME[t]}, ${r.why}: it comes with another's help`, { through: t });
  }
  if (!applying) for (const g of [a, b]) if (c.p[g].deg >= 29) for (const t of TARAS) {
    const r = rankOf(c, t);
    if (t !== a && t !== b && c.signs[t] === (c.signs[g] + 1) % 12 && r.rank === "best" && 30 - c.p[g].deg + c.p[t].deg <= orbOf(g, t, o.orb)) add("tambira", "helps", "ST 3.50", `${NAME[g]}, at the end of its sign, passes its light to ${at(c, t)} in the next, ${r.why}`, { through: t });
  }
  const has = (id: YogaId) => yogas.some((y) => y.id === id), broken = has("manau") || has("radda"), through = yogas.some((y) => ["nakta", "yamaya", "dutthottha-davira", "tambira", "gairi-kamboola"].includes(y.id));
  const verdict = applying || l.state === "sign-end" ? (broken && !has("dutthottha-davira") ? "broken" : friendly || l.state === "sign-end" ? "yes" : "strained") : through ? "through" : l.state === "ishrafa" ? "past" : l.state === "coming" ? "strained" : "none";
  return { a, b, link: l, yogas, verdict };
}
export interface HouseReading { house: number; lord: Tara; /** The ascendant's lord rules this house too, or this is the ascendant itself. */ same: boolean; reading: PairReading | null }
export interface TajikaYogas { /** Ikkabala or Induvara, when the whole sky makes one. */ whole: TajikaYoga | null; pairs: PairReading[]; /** The ascendant's lord with the lord of each other house: does the year bring that house's matter? */ houses: HouseReading[]; power: Record<Tara, Power> }
export function tajikaYogas(c: Chart, o: YogaOptions = {}): TajikaYogas {
  const falling = TARAS.filter((g) => [3, 6, 9, 12].includes(c.p[g].house)), power = kutthaDurapha(c, o), lag = lordOf(c, 1) as Tara;
  const whole: TajikaYoga | null = !falling.length ? { id: "ikkabala", name: "Ikkabala", tone: "helps", verse: "ST 3.3", evidence: "Every planet is in an angle or next to one" } : falling.length === 7 ? { id: "induvara", name: "Induvara", tone: "harms", verse: "ST 3.3", evidence: "Every planet is in a falling house (3, 6, 9, 12)" } : null;
  return {
    whole, pairs: TARAS.flatMap((a, i) => TARAS.slice(i + 1).map((b) => readPair(c, a, b, o, power))), power,
    houses: Array.from({ length: 11 }, (_, i) => { const house = i + 2, lord = lordAt(signOfHouse(c, house)), same = lord === lag; return { house, lord, same, reading: same ? null : readPair(c, lag, lord, o, power) }; }),
  };
}

/* ---------- periods of the year ---------- */
export interface YearPeriod extends Nested { /** Fruit of the period by its lord's fivefold strength; null for lords that have none. */ measure: Measure | null; sub?: YearPeriod[] }
export interface YearPeriodSystem { id: string; name: string; source: string; about: string; periods: YearPeriod[] }
export interface YearPeriodOptions {
  levels?: 1 | 2 | 3;
  /** Which Moon starts the star systems. progressed: the birth star moved one star for each completed year, its spent part kept (default; the rule "birth star plus years gone less two", and P. V. R. Narasimha Rao).
   *  year: the Moon of the year chart itself. birth: the birth star unmoved. Jagannatha Hora offers all three. */
  moon?: "progressed" | "year" | "birth";
  /** Begin the year with the first period whole, with no part already spent, as the old almanac tables print it. */
  whole?: boolean;
  /** Sub-periods of Mudda. share: in proportion to the nine lords' own shares (default). table: the sixtieths printed with Tajika Neelakanthi's period chapter (4, 8, 5, 7, 10, 6, 9, 5, 6 from the Sun in the order of the lords). */
  mudda?: "share" | "table";
  /** Varsha Narayana: how the stronger sign and lord are told, and where the nodes are exalted (Taurus and Scorpio when left out). */
  strength?: StrengthRule; nodesHigh?: NodesHigh; /** Start at this sign, in place of the stronger of the Muntha and its 7th. */ narayanaFrom?: number;
}
const YEAR_120 = (c: Chart, years: number) => years * c.settings.yearDays * DAY_MS;
/** The star that starts the star systems, its spent part, and how many stars it is moved on. */
const startStar = (natal: Chart, year: SolarChart, o: YearPeriodOptions) => { const { index, part } = nakOf((o.moon === "year" ? year.chart : natal).p.Mo.lon); return { index, part: o.whole ? 0 : part, on: !o.moon || o.moon === "progressed" ? year.age : 0 }; };
const moonOfStar = (natal: Chart, year: SolarChart, o: YearPeriodOptions) => { const x = startStar(natal, year, o); return norm360((x.index + x.on + Math.max(x.part, 1e-9)) * NAK); };
const withMeasure = (periods: readonly Nested[], of: (lord: string) => Measure | null): YearPeriod[] => periods.map(({ sub, ...p }) => ({ ...p, measure: of(p.lord), ...(sub ? { sub: withMeasure(sub, of) } : {}) }));
/** Shares of a period for its children, as lord and weight, in order. */
const splitBy = (kids: (lord: string) => [string, number][]) => (p: Period<string>): Period<string>[] => {
  const list = kids(p.lord), sum = list.reduce((t, [, w]) => t + w, 0);
  let t = p.start, done = 0;
  return list.map(([lord, w]) => { const start = t; done += w; t = p.start + ((p.end - p.start) * done) / sum; return { lord, start, end: t, level: p.level + 1 }; });
};
const turnTo = <T,>(l: readonly T[], i: number) => [...l.slice(i), ...l.slice(0, i)];
const TAJIKA_ORDER: Graha[] = ["Su", "Mo", "Ma", "Ra", "Ju", "Sa", "Me", "Ke", "Ve"], SIXTIETHS: Partial<Record<Graha, number>> = { Su: 4, Mo: 8, Ma: 5, Ra: 7, Ju: 10, Sa: 6, Me: 9, Ke: 5, Ve: 6 };
const ASHTOTTARI_YEARS: [Graha, number][] = [["Su", 6], ["Mo", 15], ["Ma", 8], ["Me", 17], ["Sa", 10], ["Ju", 19], ["Ra", 12], ["Ve", 21]];
/** Mudda: Vimshottari squeezed into the year. First lord by "birth star plus years gone, less two, over nine" (printed in the period chapter of VT): 1 Sun, 2 Moon ... 9 Venus. */
export function mudda(natal: Chart, year: SolarChart, o: YearPeriodOptions = {}): YearPeriodSystem {
  const c = natal, split = o.mudda === "table" ? splitBy((g) => turnTo(TAJIKA_ORDER, TAJIKA_ORDER.indexOf(g as Graha)).map((x) => [x, SIXTIETHS[x]!])) : undefined;
  return system(year, "mudda", "Mudda", "Tajika Neelakanthi VT, periods; P. V. R. Narasimha Rao, Varsha Vimshottari", "the 120 years of Vimshottari in one year", nest(vimshottari(c, moonOfStar(natal, year, o)), o.levels ?? 3, split), { start: c.ms, end: c.ms + YEAR_120(c, 120) });
}
/** Yogini in the year: 10 days for each of the 36 years. Not in Tajika Neelakanthi; it follows the birth rule (star plus three, over eight) with the years gone added, as later hand-books print it. */
export function muddaYogini(natal: Chart, year: SolarChart, o: YearPeriodOptions = {}): YearPeriodSystem {
  const names = YOGINIS.map(([n, , y]) => [n as string, y as number] as [string, number]), { index, part, on } = startStar(natal, year, o), i0 = (index + 1 + on + 3 - 1) % 8;
  let t = -part * names[i0][1];
  const list = [...turnTo(names, i0), names[i0]].map(([lord, y]) => { const start = t; t += y; return { lord, start, end: t, level: 1 }; });
  return system(year, "mudda-yogini", "Mudda Yogini", "later hand-books, by the birth rule with the years gone added", "the 36 years of the Yoginis in one year", nest(list, o.levels ?? 3, splitBy((n) => turnTo(names, names.findIndex((x) => x[0] === n)))), { start: 0, end: 36 }, (n) => (YOGINIS.find((y) => y[0] === n)?.[1] as Graha) ?? null);
}
/** Ashtottari in the year: 108 years to one. */
export function varshaAshtottari(natal: Chart, year: SolarChart, o: YearPeriodOptions = {}): YearPeriodSystem {
  const c = natal, all = ashtottari({ ...c, p: { ...c.p, Mo: { ...c.p.Mo, lon: moonOfStar(natal, year, o) } } }).periods;
  return system(year, "varsha-ashtottari", "Varsha Ashtottari", "Ashtottari squeezed as Mudda squeezes Vimshottari (Jagannatha Hora)", "the 108 years of Ashtottari in one year", nest([...all, { ...all[0], start: all[7].end, end: all[7].end + (all[0].end - all[0].start) }], o.levels ?? 3, splitBy((g) => turnTo(ASHTOTTARI_YEARS, ASHTOTTARI_YEARS.findIndex((x) => x[0] === g)))), { start: c.ms, end: c.ms + YEAR_120(c, 108) });
}
function system(year: SolarChart, id: string, name: string, source: string, about: string, tree: Nested[], whole: { start: number; end: number }, planet: (lord: string) => Graha | null = (l) => l as Graha): YearPeriodSystem {
  const power = panchaVargiya(year.chart);
  return { id, name, source, about, periods: withMeasure(compress(tree, year.start, year.end, whole), (l) => { const g = planet(l); return g && g in power ? power[g as Tara].measure : null; }) };
}
export interface PatyayiniLine { lord: string; /** Degrees in the sign (krishamsha), and the step up from the one before (patyamsha). */ deg: number; step: number }
/** Patyayini: the ascendant and the seven planets in the order of their degrees in the sign, each ruling in proportion to its step above the last (ST 4, periods, 1-5). On equal degrees the stronger goes first, then the slower;
 *  the ascendant is weighed by its lord. Sub-periods in the same proportion, from the period's own lord. */
export function patyayini(year: SolarChart, o: YearPeriodOptions = {}): YearPeriodSystem & { steps: PatyayiniLine[] } {
  const c = year.chart, power = panchaVargiya(c), ruler = (l: string) => (l === "As" ? lordAt(c.ascSign) : (l as Tara));
  const rows = [{ lord: "As", deg: degIn(c.asc) }, ...TARAS.map((g) => ({ lord: g as string, deg: c.p[g].deg }))].sort((a, b) => (Math.abs(a.deg - b.deg) > 1 / 7200 ? a.deg - b.deg : power[ruler(b.lord)].vishva - power[ruler(a.lord)].vishva || QUICK.indexOf(ruler(b.lord)) - QUICK.indexOf(ruler(a.lord))));
  const steps = rows.map((r, i) => ({ ...r, step: i ? Math.max(0, r.deg - rows[i - 1].deg) : r.deg })), weights = steps.filter((x) => x.step > 1e-9).map((x) => [x.lord, x.step] as [string, number]);
  const split = splitBy((l) => turnTo(weights, Math.max(0, weights.findIndex((x) => x[0] === l)))), top = split({ lord: weights[0][0], start: year.start, end: year.end, level: 0 });
  return { id: "patyayini", name: "Patyayini", source: "Tajika Neelakanthi ST 4, periods", about: "by the planets' degrees in the year chart", steps, periods: withMeasure(nest(top, o.levels ?? 3, split), (l) => power[ruler(l)].measure) };
}
/** Annual Narayana (Varsha Narayana) of P. V. R. Narasimha Rao: the Narayana dasha of the year chart with the Muntha standing for the ascendant, each of its years shrunk to 1/120 of the year (about three days), so a full two rounds may not fit and the list stops with the year.
 *  Starts at the stronger of the Muntha's sign and its 7th. Movable signs go to the neighbour, fixed to the sixth, dual by trines; onward when the 9th from the start is odd-footed, backward when not; Saturn in the start sends them onward one by one, Ketu turns them round.
 *  A sign lasts as many years as it is counted to its lord (12 at home, one more when the lord is exalted, one less when debilitated), and 12 less that in the second round. Sub-periods: twelve equal ones from the sign holding the lord of the stronger of the sign and its 7th. */
export function varshaNarayana(year: SolarChart, o: YearPeriodOptions = {}): YearPeriodSystem {
  const c = year.chart, v = signView(c, 1, o.nodesHigh), r = o.strength, facing = (s: number) => (s + 6) % 12, pick = (s: number) => strongerSign(v, s, facing(s), r), turn = (at: number, way: number, steps?: number[]) => Array.from({ length: 12 }, (_, i) => mod(at + way * (steps?.[i] ?? i), 12));
  const way = (at: number, by: number) => (v.sign.Sa === at ? 1 : (oddFooted(by) ? 1 : -1) * (v.sign.Ke === at ? -1 : 1)), seed = o.narayanaFrom ?? pick(year.muntha.sign), TRINES = [0, 4, 8, 9, 1, 5, 6, 10, 2, 3, 7, 11];
  const order = turn(seed, way(seed, (seed + 8) % 12), v.sign.Sa === seed ? undefined : [undefined, Array.from({ length: 12 }, (_, i) => 5 * i), TRINES][modality(seed)]);
  const years = (s: number) => { const g = signLord(v, s, r); return Math.min(12, (countTo(s, v.sign[g]) || 12) + (isHigh(v, g) ? 1 : isLow(v, g) ? -1 : 0)); };
  let t = 0;
  const top = [...order.map((s) => [s, years(s)]), ...order.map((s) => [s, Math.max(0, 12 - years(s))])].filter(([, n]) => n > 0).map(([s, n]) => { const start = t; t += n; return { lord: String(s), start, end: t, level: 1 }; });
  const split = splitBy((l) => { const a = pick(+l), at = v.sign[signLord(v, a, r)]; return turn(at, v.sign.Sa === a ? 1 : (isOdd(at) ? 1 : -1) * (v.sign.Ke === a ? -1 : 1)).map((s) => [String(s), 1]); });
  return system(year, "varsha-narayana", "Varsha Narayana", "P. V. R. Narasimha Rao, Vedic Astrology: An Integrated Approach 30.4", "signs in turn from the Muntha, three days to a year; `lord` is the sign, 0 Aries to 11 Pisces", nest(top, o.levels ?? 3, split), { start: 0, end: 120 }, (l) => LORDS[+l]);
}
/** How a period fares by its lord (VT periods 9-45): a lord in a good house for it rises one step (a lost one gives half good, a low one middling, a middling one good).
 *  Sun 3, 6, 10, 11; Mars and Saturn 3, 6, 11; the others anywhere but 6, 8, 12. */
export function lordFares(c: Chart, g: Tara): { measure: Measure; lifted: boolean } {
  const h = c.p[g].house, good = g === "Su" ? [3, 6, 10, 11] : g === "Ma" || g === "Sa" ? [3, 6, 11] : null;
  return { measure: panchaVargiya(c)[g].measure, lifted: good ? good.includes(h) : ![6, 8, 12].includes(h) };
}
/** Period of the ascendant by its decanate (VT periods 44-45): movable signs good, middling, poor; dual signs the other way round; fixed signs bad, good, middling. */
export const ascendantPeriod = (c: Chart): "good" | "middling" | "poor" => (["good middling poor", "poor good middling", "poor middling good"][modality(c.ascSign)].split(" ") as ("good" | "middling" | "poor")[])[Math.floor(degIn(c.asc) / 10)];

/* ---------- three-banner wheel ---------- */
/** Signs for the three-banner (tri-pataki) wheel of the year: birth places moved on by the running year's remainder, the Moon by nines, the others by fours, the nodes backward. The wheel opens with the year's ascendant. */
export function triPatakiSigns(natal: Chart, age: number): Record<Graha, number> {
  const run = age + 1, nine = run % 9 || 9, four = run % 4 || 4;
  return Object.fromEntries((Object.keys(natal.signs) as Graha[]).map((g) => [g, mod(natal.signs[g] + (g === "Ra" || g === "Ke" ? -1 : 1) * ((g === "Mo" ? nine : four) - 1), 12)])) as Record<Graha, number>;
}

/* ---------- a whole year ---------- */
export interface TajikaYear {
  applies: boolean; /** Why not, when it does not. */ reason?: string;
  year: SolarChart; day: boolean; pancha: Record<Tara, PanchaVargiya>; dwadasha: Record<Tara, DwadashaVargiya>; harsha: Record<Tara, HarshaBala>;
  lord: Lordship; yogas: TajikaYogas; periods: YearPeriodSystem[]; months: { start: number; end: number }[]; triPataki: Record<Graha, number>; moonState: string;
}
export type TajikaOptions = SolarOptions & YogaOptions & YearPeriodOptions & { lord?: LordOptions };
/** Everything for one year of life (`age` completed years). Without a true birth time the year's ascendant cannot be known, and `applies` is false. Sahams are in sahams.ts. */
export async function tajikaYear(eph: Ephemeris, natal: Chart, age: number, o: TajikaOptions = {}): Promise<TajikaYear> {
  const year = await solarChart(eph, natal, age, [], o), c = year.chart, starts = await partStarts(eph, natal, age, [], o);
  return {
    ...(timed(natal) ? { applies: true } : { applies: false, reason: "The birth time is not known, and the year chart's ascendant moves with it" }),
    year, day: byDay(c), pancha: panchaVargiya(c), dwadasha: dwadashaVargiya(c), harsha: harshaBala(c), lord: yearLord(natal, year, o.lord), yogas: tajikaYogas(c, o),
    periods: [mudda(natal, year, o), muddaYogini(natal, year, o), patyayini(year, o), varshaNarayana(year, o), varshaAshtottari(natal, year, o)], months: starts.slice(0, 12).map((start, i) => ({ start, end: starts[i + 1] })), triPataki: triPatakiSigns(natal, age), moonState: moonState(c),
  };
}
