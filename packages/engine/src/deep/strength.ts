/**
 * Strength, part by part: the full Shadbala ledger, planetary war, ishta and kashta, graded aspects (sphuta drishti),
 * Bhava bala, the twenty-point Vimsopaka with its honours, planetary rays, and one ranked table of them all.
 * Unit: virupa (shashtiamsa); 60 make a rupa.
 *
 * Rules are from Brihat Parashara Hora Shastra (BPHS, chapter numbers of the Santhanam edition: 6-7 vargas, 26 aspects,
 * 27 bala, 28 ishta-kashta, 73 rays), Sripati's Paddhati as B. V. Raman works it in "Graha and Bhava Balas" (GBB),
 * Keshava, Saravali 36 and Surya Siddhanta 1 and 7. Where books differ the reading is a named option. With no options
 * the totals are exactly those of `shadbala()` in ../shadbala.ts.
 */
import { diff, mod, norm360, sep } from "../angle.ts";
import { benefic, type Chart } from "../chart.ts";
import { dayFacts } from "../depth.ts";
import type { Ephemeris } from "../ephemeris.ts";
import { drishti, type DayFacts } from "../shadbala.ts";
import { ayanamsa, declination, sripatiMiddles, whenReaches } from "../sky.ts";
import { centuries, ttFromUt } from "../time.ts";
import { vargaSign } from "../vargas.ts";
import { compound, degIn, dignity, EXALT, GRAHAS, houseFrom, isOdd, LORDS, MOOLA, nakOf, SEVEN, signOf, type Graha } from "../zodiac.ts";

/** The seven planets that carry Shadbala. */
export type Tara = Exclude<Graha, "Ra" | "Ke">;
export const TARAS = SEVEN as Tara[];
const WEEK: Tara[] = TARAS, HORA_ORDER: Tara[] = ["Su", "Ve", "Me", "Mo", "Sa", "Ju", "Ma"];
const each = <T>(f: (g: Tara) => T) => Object.fromEntries(TARAS.map((g) => [g, f(g)])) as Record<Tara, T>;
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

export type Tie = "great-friend" | "friend" | "neutral" | "enemy" | "great-enemy";
export type Standing = "moolatrikona" | "own" | Tie;
const TIES: Tie[] = ["great-enemy", "enemy", "neutral", "friend", "great-friend"];
const tie = (g: Graha, lord: Graha, c: Chart): Tie => TIES[compound(g, lord, c.signs) + 2];
export const SEVEN_VARGAS = [1, 2, 3, 7, 9, 12, 30] as const;

/* ------------------------------------------------ graded aspects ------------------------------------------------ */

/**
 * Graded aspect (0-60) of planet `g` on a point `d` degrees ahead of it.
 * "sripati" adds 15, 30, 45 to the common scale in the special aspects of Mars, Jupiter, Saturn (Sripati, Raman GBB 115, and what nearly all programs do).
 * "parashara" follows BPHS 26.9-12 to the letter, where those planets have their own slopes; the letter leaves one jump, at 270 degrees for Jupiter.
 * "joined" is the same with that one slope drawn to meet the common scale, so nothing jumps. Jagannatha Hora's printed table does this.
 */
export type DrishtiRule = "sripati" | "parashara" | "joined";
export function sphutaDrishti(g: Graha, d: number, rule: DrishtiRule = "sripati"): number {
  const a = norm360(d);
  if (rule === "sripati") return drishti(g, a);
  const slab = Math.floor(a / 30), x = a - 30 * slab, joined = rule === "joined";
  if (g === "Sa") { if (slab === 1) return 2 * x; if (slab === 2) return 60 - x / 2; if (slab === 8) return 30 + x; if (slab === 9) return 2 * (30 - x); }
  if (g === "Ma") { if (slab === 2) return 15 + 1.5 * x; if (slab === 3 || slab === 7) return 60 - x; if (slab === 6) return 60; }
  if (g === "Ju") { if (slab === 3 || slab === 7) return 45 + x / 2; if (slab === 4) return 60 - 2 * x; if (slab === 8) return 60 - (joined ? 1.5 : 2) * x; }
  return drishti("Su", a); // the common scale
}
const shareOf = (helps: boolean, virupas: number, whole: boolean) => (virupas ? ((helps ? 1 : -1) * virupas) / (whole ? 1 : 4) : 0);
export interface DrishtiTable {
  rule: DrishtiRule;
  /** planets[from][to]: virupas thrown by one planet on another. */
  planets: Record<Graha, Record<Graha, number>>;
  /** houses[from][0..11]: virupas thrown on each house middle. */
  houses: Record<Graha, number[]>;
  /** What falls on each planet and house middle from the seven: helpful, harmful, and the balance. The nodes are shown above but never counted here. */
  onPlanets: Record<Graha, { good: number; bad: number; net: number }>;
  onHouses: { good: number; bad: number; net: number }[];
}
export function drishtiTable(c: Chart, o: Pick<StrengthOptions, "aspects" | "benefics"> = {}): DrishtiTable {
  const rule = o.aspects ?? "sripati", good = goodSet(c, o.benefics), cast = (g: Graha, at: number) => sphutaDrishti(g, norm360(at - c.p[g].lon), rule);
  const met = (at: number, self?: Graha) => {
    const hits = TARAS.filter((g) => g !== self).map((g) => [good.includes(g), cast(g, at)] as const);
    const plus = sum(hits.filter(([b]) => b).map(([, v]) => v)), minus = sum(hits.filter(([b]) => !b).map(([, v]) => v));
    return { good: plus, bad: minus, net: plus - minus };
  };
  const by = <T>(f: (g: Graha) => T) => Object.fromEntries(GRAHAS.map((g) => [g, f(g)])) as Record<Graha, T>;
  return {
    rule, planets: by((g) => by((t) => (t === g ? 0 : cast(g, c.p[t].lon)))), houses: by((g) => c.bhavaMiddles.map((m) => cast(g, m))),
    onPlanets: by((t) => met(c.p[t].lon, t)), onHouses: c.bhavaMiddles.map((m) => met(m)),
  };
}

/* --------------------------------------------------- options ---------------------------------------------------- */

export interface YearMonthLords { year: Tara; month: Tara; rule: string }
export interface StrengthOptions {
  /** Points for the seven charts. "sripati": 45 30 22.5 15 7.5 3.75 1.875, moolatrikona only in the rasi chart (GBB 31). "parashara": 45 30 20 15 10 4 2, and moolatrikona signs count in all seven (BPHS 27.2-4). */
  saptavargaja?: "sripati" | "parashara";
  /** "sripati": male planets first, hermaphrodite second, female third decanate; the Sanskrit of BPHS 27.6 says the same. "parashara": female second, hermaphrodite third, as some printed translations of that verse have it. */
  drekkana?: "sripati" | "parashara";
  /** Count angles by whole signs (BPHS 27.5) or by bhava (Sripati's commentators, Hora Ratna). */
  kendradi?: "sign" | "bhava";
  /** "ahargana": days since creation by Surya Siddhanta 1.45-52. Pass the result of `solarLords` for the rule by the Sun's ingress. */
  lords?: "ahargana" | YearMonthLords;
  /** "declination": the planet's true declination over 23.45. "ecliptic": the same, of its place on the ecliptic, latitude left out. "kranti": Sripati and Keshava's stepped table, greatest 24 degrees (GBB 76-78). "khanda": Parashara's 45, 33, 12 (BPHS 27.15-17). Only the first takes latitude in, so a planet beyond the Sun's furthest declination passes 60 there (67 at most); below nothing it is held at 0. */
  ayana?: "declination" | "ecliptic" | "kranti" | "khanda";
  /** Parashara gives the Sun his ayana and the Moon her paksha a second time as cheshta (27.18); Raman doubles them inside kala instead. Same total. */
  doubled?: "cheshta" | "kala";
  /** "kendra": from the cheshta kendra (27.24-25). "motion": fixed marks for eight kinds of motion (27.21-23). */
  cheshta?: "kendra" | "motion";
  /** "quarter": a fourth of the balance of aspects (Sripati). "whole": Jupiter's and Mercury's aspects count whole, the rest a fourth (BPHS 27.19). */
  drik?: "quarter" | "whole";
  aspects?: DrishtiRule;
  /** Who wins a war: the one further north; the one with fewer degrees (Sripati, GBB 86); or Venus always, else the northern one (Surya Siddhanta 7.20-23). */
  victor?: "north" | "degrees" | "surya";
  /** "gap": the difference of the two strengths passes over (BPHS 27.20). "disc": that difference divided by the difference of the two discs (Sripati, GBB 87). */
  war?: "gap" | "disc";
  /** Which planets count as helpful. Left out: Jupiter, Venus, the Moon from 72 degrees off the Sun, and Mercury free of harmful company. */
  benefics?: Graha[];
  /** Mean places behind the cheshta kendra. "modern": mean elements of today. "raman": the tables at the end of his book, which most Indian programs still carry (see `ramanMeans`). Or your own, sidereal. */
  means?: "modern" | "raman" | Partial<Record<Tara, number>>;
}
const goodSet = (c: Chart, given?: Graha[]) => given ?? GRAHAS.filter((g) => benefic(c, g));

const ORB: Partial<Record<Graha, [number, number]>> = { Mo: [12, 12], Ma: [17, 17], Me: [14, 12], Ju: [11, 11], Ve: [10, 8], Sa: [15, 15] }; // as in ../chart.ts
/**
 * A chart with the places of an old printed example written in by hand. Sidereal degrees; what is left out stays as in `c`.
 * Latitude, speed and declination remain those of the sky, so use a stepped `ayana` rule when the book did. `middles` are the twelve house middles,
 * `retro` the planets the book has moving backward.
 */
export function chartFromPlaces(c: Chart, at: { lon?: Partial<Record<Graha, number>>; asc?: number; mc?: number; ayan?: number; middles?: number[]; retro?: Graha[] }): Chart {
  const lon = (g: Graha) => norm360(at.lon?.[g] ?? c.p[g].lon), signs = Object.fromEntries(GRAHAS.map((g) => [g, signOf(lon(g))])) as Record<Graha, number>;
  const asc = norm360(at.asc ?? c.asc), mc = norm360(at.mc ?? c.mc), ascSign = signOf(asc), bhavaMiddles = at.middles ?? (at.asc === undefined && at.mc === undefined ? c.bhavaMiddles : sripatiMiddles(asc, mc));
  const p = Object.fromEntries(GRAHAS.map((g) => {
    const l = lon(g), sign = signs[g], deg = degIn(l), nk = nakOf(l), navamsa = vargaSign(9, l);
    const bhava = bhavaMiddles.reduce((best, m, i) => (sep(m, l) < sep(bhavaMiddles[best], l) ? i : best), 0) + 1;
    const retro = at.retro && g !== "Ra" && g !== "Ke" ? at.retro.includes(g) : c.p[g].retro, orb = ORB[g];
    return [g, { ...c.p[g], retro, combust: !!orb && sep(l, lon("Su")) < orb[retro ? 1 : 0], lon: l, sign, deg, house: houseFrom(sign, ascSign), nak: nk.index, pada: nk.pada, nakLord: nk.lord, dignity: dignity(g, sign, deg, signs), navamsa, vargottama: navamsa === sign, bhava }];
  })) as Chart["p"];
  return { ...c, asc, ascSign, mc, ayan: at.ayan ?? c.ayan, bhavaMiddles, signs, p, placidus: null };
}

/* ------------------------------------------------ the ledger ---------------------------------------------------- */

export interface WarLine { a: Tara; b: Tara; apart: number; latitudes: [number, number]; kind: "rays" | "close"; victor: Tara; loser: Tara; rule: string; before: [number, number]; passed: number }
export interface StrengthLine {
  id: Tara;
  sthana: {
    uchcha: { arc: number; value: number };
    saptavargaja: { rows: { n: number; sign: number; lord: Graha; standing: Standing; value: number }[]; value: number };
    ojayugma: { rasi: number; navamsa: number; value: number };
    kendradi: { place: number; kind: "kendra" | "panaphara" | "apoklima"; value: number };
    drekkana: { part: 1 | 2 | 3; value: number };
    total: number;
  };
  dig: { weakAt: number; arc: number; value: number };
  kala: {
    natonnata: { fromMidnight: number; value: number }; paksha: { helpful: boolean; elongation: number; value: number };
    tribhaga: { lord: Tara; value: number }; abda: { lord: Tara; value: number }; masa: { lord: Tara; value: number }; vara: { lord: Tara; value: number }; hora: { lord: Tara; value: number };
    ayana: { kranti: number; value: number }; yuddha: number; total: number;
  };
  cheshta: {
    /** Null for the Sun and Moon, which never turn back. Longitudes sidereal. */
    kendra: { mean: number; true: number; fast: number; value: number; reduced: number } | null;
    motion: { kind: Motion; ratio: number; value: number } | null; value: number;
  };
  naisargika: number;
  drik: { from: { g: Tara; angle: number; virupas: number; helpful: boolean; share: number }[]; pinda: number; value: number };
  total: number; rupas: number; required: number; ratio: number; strong: boolean;
  /** Place among the seven by total over required. */
  rank: number;
  /** The five floors of BPHS 27.34-36. `have` for kala leaves ayana out, which has its own. */
  floors: { part: "sthana" | "dig" | "kala" | "cheshta" | "ayana"; have: number; need: number; met: boolean }[];
  ishta: IshtaKashta;
}
export interface IshtaKashta {
  uchcha: number; cheshta: number;
  /** Sripati, Keshava, Raman: root of the product. */
  sripati: { ishta: number; kashta: number };
  /** BPHS 28.6: mean of the two, and what is left of 60. */
  parashara: { ishta: number; kashta: number };
  /** Rays of BPHS 28.1-5, one to seven (a mean below 4 is more harmful than helpful). */
  rashmi: { uchcha: number; cheshta: number; shubha: number; ashubha: number };
  /** Marks by dignity in the seven charts, halved outside the rasi (BPHS 28.7-9). */
  griha: { rows: { n: number; standing: Standing | "exalted" | "debilitated"; shubha: number; ashubha: number }[]; shubha: number; ashubha: number };
}
export interface StrengthLedger { options: Required<Omit<StrengthOptions, "benefics" | "means" | "lords">> & { lords: string; means: string; benefics: Graha[] }; planets: Record<Tara, StrengthLine>; wars: WarLine[]; order: Tara[] }

/**
 * Least total each planet should have (BPHS 27.32-33), and least parts: sthana, dig, kala, cheshta, ayana (27.34-36). The verse counts sthana, dig, cheshta, time, ayana,
 * so 112, 100 and 67 are for time and 50, 30 and 40 for cheshta. Santhanam's English has those two the other way round, which would ask 112 of a part that ends at 60.
 */
export const REQUIRED_VIRUPAS: Record<Tara, number> = { Su: 390, Mo: 360, Ma: 300, Me: 420, Ju: 390, Ve: 330, Sa: 300 };
const FLOOR_A = [165, 35, 112, 50, 30], FLOOR_B = [133, 50, 100, 30, 40], FLOOR_C = [96, 30, 67, 40, 20];
const FLOORS: Record<Tara, number[]> = { Su: FLOOR_A, Me: FLOOR_A, Ju: FLOOR_A, Mo: FLOOR_B, Ve: FLOOR_B, Ma: FLOOR_C, Sa: FLOOR_C };
const NAISARGIKA: Record<Tara, number> = { Sa: 60 / 7, Ma: 120 / 7, Me: 180 / 7, Ju: 240 / 7, Ve: 300 / 7, Mo: 360 / 7, Su: 60 };
const MALE: Tara[] = ["Su", "Ma", "Ju"], FEMALE: Tara[] = ["Mo", "Ve"];
/** Discs as Sripati gives them (GBB 87). */
const DISC: Partial<Record<Tara, number>> = { Ma: 9.4, Me: 6.6, Ju: 190.4, Ve: 16.6, Sa: 158 };

/**
 * Lords of the year and month from the day count of the Surya Siddhanta (1.45-52): years of 360 days and months of 30 run on from a Sunday.
 * `ahargana` is days gone at the midnight before. Raman counts the running day in as well (one more), which would hand the last day of each month to the next one;
 * but the lord of a month is the lord of its first day, and only the count of days gone gives that.
 */
export function aharganaLords(c: Chart, day: DayFacts): YearMonthLords & { ahargana: number } {
  const ahargana = 714402296627 + Math.floor(day.sunrise + c.lon / 360 - 588465.5);
  return { ahargana, year: WEEK[mod(Math.floor(ahargana / 360) * 3, 7)], month: WEEK[mod(Math.floor(ahargana / 30) * 2, 7)], rule: "ahargana" };
}
/** The other custom: lords of the weekdays (sunrise to sunrise, at the birthplace) on which the Sun entered Aries and entered his present sign. Cover the ephemeris for a year before birth first. */
export function solarLords(eph: Ephemeris, c: Chart, offsetSeconds: number): (YearMonthLords & { yearFrom: number; monthFrom: number }) | null {
  const sun = (jd: number) => { const tt = ttFromUt(jd); return norm360(eph.at("sun", tt).lon - ayanamsa(c.settings.ayanamsa, tt)); };
  const entered = (sign: number) => whenReaches(sun, sign * 30, c.jdUT - norm360(c.p.Su.lon - sign * 30) / 0.9856 - 8, 0.9856); // in winter the Sun runs fast: start well before
  const weekday = (jd: number) => dayFacts(eph, { ...c, jdUT: jd, jdTT: ttFromUt(jd) }, offsetSeconds)?.weekday;
  const yearFrom = entered(0), monthFrom = entered(c.p.Su.sign), y = weekday(yearFrom), m = weekday(monthFrom);
  return y === undefined || m === undefined ? null : { year: WEEK[y], month: WEEK[m], rule: "ingress", yearFrom, monthFrom };
}

/** Kranti by Sripati's six steps of 15 degrees, in minutes of arc; the greatest is 24 degrees. South is minus. */
function steppedKranti(tropical: number): number {
  const steps = [362, 341, 299, 236, 150, 52], l = norm360(tropical), b = l % 180 > 90 ? 180 - (l % 180) : l % 180, k = Math.min(5, Math.floor(b / 15));
  return ((sum(steps.slice(0, k)) + (steps[k] * (b - 15 * k)) / 15) / 60) * (l < 180 ? 1 : -1);
}
function ayanaPart(g: Tara, c: Chart, rule: NonNullable<StrengthOptions["ayana"]>): { kranti: number; value: number } {
  const p = c.p[g], lean = (k: number) => (g === "Me" ? Math.abs(k) : g === "Mo" || g === "Sa" ? -k : k);
  const l = norm360(p.lon + c.ayan), sky = rule === "declination" ? p.declination : rule === "ecliptic" ? declination(l, 0, c.jdTT) : null;
  if (sky !== null) return { kranti: sky, value: Math.max(0, ((23.45 + lean(sky)) / 46.9) * 60) };
  if (rule === "kranti") { const k = steppedKranti(l); return { kranti: k, value: ((24 + lean(k)) / 48) * 60 }; }
  const b = l % 180 > 90 ? 180 - (l % 180) : l % 180, i = Math.min(2, Math.floor(b / 30)), k = ([0, 45, 78][i] + ([45, 33, 12][i] * (b - 30 * i)) / 30) * (l < 180 ? 1 : -1);
  return { kranti: k, value: (90 + lean(k)) / 3 };
}

/** Mean longitudes, tropical, of date. For Mercury and Venus the mean is the Sun's and their own is the sheeghrocha; for the rest the other way about. */
export function meanPlaces(jdTT: number): Record<Exclude<Tara, "Mo">, number> {
  const T = centuries(jdTT), m = (a: number, b: number) => norm360(a + b * T);
  return { Su: m(280.46646, 36000.76983), Me: m(252.250906, 149474.0722491), Ve: m(181.979801, 58519.2130302), Ma: m(355.433, 19141.6964471), Ju: m(34.351519, 3036.3027748), Sa: m(50.077444, 1223.5110686) };
}
/**
 * Raman's tables (GBB 87-103, from Kedarnath Dutt): sidereal means for midnight at 76 E on 1 January 1900, daily motions, and yearly corrections.
 * They keep the old Siddhantic places: Mercury's sheeghrocha stands about 12 degrees beyond where astronomy puts it, so his cheshta shifts by up to 4 virupas.
 */
export function ramanMeans(jdUT: number): Record<Exclude<Tara, "Mo">, number> {
  const days = jdUT + 76 / 360 - 2415020.5, t = days / 365.25, m = (at: number, daily: number, fix: number) => norm360(at + daily * days + fix);
  return { Su: m(257.4568, 0.98560265, 0), Ma: m(270.22, 0.524019, 0), Ju: m(220.04, 0.083096, -3.33 - 0.0067 * t), Sa: m(236.74, 0.033439, 5 + 0.001 * t), Me: m(164, 4.092318, 6.67 - 0.00133 * t), Ve: m(328.51, 1.602147, -5 - 0.001 * t) };
}
export type Motion = "vakra" | "anuvakra" | "vikala" | "mandatara" | "manda" | "sama" | "chara" | "atichara";
const MOTION: Record<Motion, number> = { vakra: 60, anuvakra: 30, vikala: 15, manda: 15, mandatara: 7.5, sama: 30, chara: 45, atichara: 30 };
const DAILY: Partial<Record<Tara, number>> = { Ma: 0.524, Me: 0.9856, Ju: 0.0831, Ve: 0.9856, Sa: 0.0335 };
/** Kind of motion and its worth (BPHS 27.21-23: backing 60, backing out of a sign 30, still 15, mean 30, slow 15, slower 7.5, quick 45, hastening out 30). The verse names the kinds; the bounds against mean motion (a tenth, a half, nine tenths, eleven tenths) are ours.
 * Anuvakra and atichara are backing or hastening out of the sign within a day. */
function motionOf(c: Chart, g: Tara): { kind: Motion; ratio: number; value: number } | null {
  const mean = DAILY[g];
  if (!mean) return null;
  const { speed, deg } = c.p[g], ratio = speed / mean;
  const kind: Motion = Math.abs(ratio) < 0.1 ? "vikala" : ratio < 0 ? (deg + speed < 0 ? "anuvakra" : "vakra") : ratio < 0.5 ? "mandatara" : ratio < 0.9 ? "manda" : ratio <= 1.1 ? "sama" : deg + speed >= 30 ? "atichara" : "chara";
  return { kind, ratio, value: MOTION[kind] };
}

export function shadbalaLedger(c: Chart, day: DayFacts, options: StrengthOptions = {}): StrengthLedger {
  const good = goodSet(c, options.benefics), lords = options.lords ?? "ahargana", lordsUsed = lords === "ahargana" ? aharganaLords(c, day) : lords;
  const o = {
    saptavargaja: options.saptavargaja ?? "sripati", drekkana: options.drekkana ?? "sripati", kendradi: options.kendradi ?? "sign", lords: lordsUsed.rule, ayana: options.ayana ?? "declination",
    doubled: options.doubled ?? "cheshta", cheshta: options.cheshta ?? "kendra", drik: options.drik ?? "quarter", aspects: options.aspects ?? "sripati", victor: options.victor ?? "north", war: options.war ?? "gap", means: typeof options.means === "object" ? "given" : options.means ?? "modern", benefics: good,
  } as const;
  const jd = c.jdUT, isDay = jd >= day.sunrise && jd < day.sunset, from = isDay ? day.sunrise : day.sunset, length = (isDay ? day.sunset : day.nextSunrise) - from, gone = (jd - from) / length;
  // Distance from apparent midnight as a share of the half day.
  const noon = (day.sunrise + day.sunset) / 2, fromMidnight = 1 - Math.min(1, Math.abs(mod(jd - noon + 0.5, 1) - 0.5) * 2);
  const third = (isDay ? (["Me", "Su", "Sa"] as const) : (["Mo", "Ve", "Ma"] as const))[Math.max(0, Math.min(2, Math.floor(gone * 3)))];
  const dayLord = WEEK[day.weekday], horaLord = HORA_ORDER[mod(HORA_ORDER.indexOf(dayLord) + (isDay ? 0 : 12) + Math.floor(gone * 12), 7)];
  const elongation = sep(c.p.Mo.lon, c.p.Su.lon), means = meanPlaces(c.jdTT), given = options.means === "raman" ? ramanMeans(jd) : typeof options.means === "object" ? options.means : {}, mean = (g: Exclude<Tara, "Mo">) => given[g] ?? norm360(means[g] - c.ayan);
  const weakAt: Record<Tara, number> = { Su: c.mc + 180, Ma: c.mc + 180, Mo: c.mc, Ve: c.mc, Me: c.asc + 180, Ju: c.asc + 180, Sa: c.asc };
  const marks = o.saptavargaja === "sripati" ? [1.875, 3.75, 7.5, 15, 22.5] : [2, 4, 10, 15, 20];

  const planets = each((g): StrengthLine => {
    const p = c.p[g], mt = MOOLA[g]!, female = FEMALE.includes(g), won = (lord: Tara, points: number) => ({ lord, value: lord === g ? points : 0 });
    const arc = sep(p.lon, EXALT[g][0] * 30 + EXALT[g][1] + 180), uchcha = arc / 3;
    const rows = SEVEN_VARGAS.map((n) => {
      const sign = vargaSign(n, p.lon), lord = LORDS[sign], root = sign === mt[0] && (n === 1 ? p.deg >= mt[1] && p.deg < mt[2] : o.saptavargaja === "parashara");
      const standing: Standing = root ? "moolatrikona" : lord === g ? "own" : tie(g, lord, c);
      return { n, sign, lord, standing, value: root ? 45 : lord === g ? 30 : marks[compound(g, lord, c.signs) + 2] };
    });
    const ojaRasi = isOdd(p.sign) !== female ? 15 : 0, ojaNav = isOdd(p.navamsa) !== female ? 15 : 0;
    const place = o.kendradi === "sign" ? p.house : p.bhava, angle = (place - 1) % 3, part = (Math.floor(p.deg / 10) + 1) as 1 | 2 | 3;
    const best = MALE.includes(g) ? 1 : female === (o.drekkana === "parashara") ? 2 : 3;
    const sthana = { uchcha: { arc, value: uchcha }, saptavargaja: { rows, value: sum(rows.map((r) => r.value)) }, ojayugma: { rasi: ojaRasi, navamsa: ojaNav, value: ojaRasi + ojaNav },
      kendradi: { place, kind: (["kendra", "panaphara", "apoklima"] as const)[angle], value: [60, 30, 15][angle] }, drekkana: { part, value: part === best ? 15 : 0 }, total: 0 };
    sthana.total = uchcha + sthana.saptavargaja.value + sthana.ojayugma.value + sthana.kendradi.value + sthana.drekkana.value;

    const weak = norm360(weakAt[g]), digArc = sep(p.lon, weak), helpful = good.includes(g), ayana = ayanaPart(g, c, o.ayana), twice = o.doubled === "kala";
    const pakshaOnce = helpful || g === "Mo" ? elongation / 3 : 60 - elongation / 3, cheshtaOfLight = g === "Su" ? ayana.value : g === "Mo" ? pakshaOnce : null;
    const kala = {
      natonnata: { fromMidnight, value: g === "Me" ? 60 : 60 * (["Su", "Ju", "Ve"].includes(g) ? fromMidnight : 1 - fromMidnight) }, paksha: { helpful, elongation, value: pakshaOnce * (twice && g === "Mo" ? 2 : 1) },
      tribhaga: { lord: third, value: g === "Ju" || g === third ? 60 : 0 }, abda: won(lordsUsed.year, 15), masa: won(lordsUsed.month, 30), vara: won(dayLord, 45), hora: won(horaLord, 60),
      ayana: { ...ayana, value: ayana.value * (twice && g === "Su" ? 2 : 1) }, yuddha: 0, total: 0,
    };
    kala.total = kala.natonnata.value + kala.paksha.value + kala.tribhaga.value + kala.abda.value + kala.masa.value + kala.vara.value + kala.hora.value + kala.ayana.value;

    let kendra: StrengthLine["cheshta"]["kendra"] = null;
    if (g !== "Su" && g !== "Mo") {
      const inner = g === "Me" || g === "Ve", m = mean(inner ? "Su" : g), fast = mean(inner ? g : "Su"), value = norm360(fast - (m + diff(p.lon, m) / 2));
      kendra = { mean: m, true: p.lon, fast, value, reduced: value > 180 ? 360 - value : value };
    }
    const motion = motionOf(c, g), cheshta = { kendra, motion, value: kendra ? (o.cheshta === "motion" ? motion!.value : kendra.reduced / 3) : twice ? 0 : cheshtaOfLight! };
    const casts = TARAS.filter((x) => x !== g).map((x) => {
      const angle = norm360(p.lon - c.p[x].lon), virupas = sphutaDrishti(x, angle, o.aspects), helps = good.includes(x), whole = o.drik === "whole" && (x === "Ju" || x === "Me");
      return { g: x, angle, virupas, helpful: helps, share: shareOf(helps, virupas, whole) };
    });
    const drik = { from: casts, pinda: sum(casts.map((x) => (x.helpful ? x.virupas : -x.virupas))), value: sum(casts.map((x) => x.share)) };
    const total = sthana.total + digArc / 3 + kala.total + cheshta.value + NAISARGIKA[g] + drik.value;
    return { id: g, sthana, dig: { weakAt: weak, arc: digArc, value: digArc / 3 }, kala, cheshta, naisargika: NAISARGIKA[g], drik, total, rupas: 0, required: REQUIRED_VIRUPAS[g], ratio: 0, strong: false, rank: 0, floors: [], ishta: ishtaOf(c, g, uchcha, kendra?.reduced) };
  });

  const wars = warsOf(c, o.victor).map((w): WarLine => {
    const held = (g: Tara) => { const x = planets[g]; return x.sthana.total + x.dig.value + x.kala.total - (o.war === "disc" ? x.kala.ayana.value : 0); };
    const before: [number, number] = [held(w.a), held(w.b)], gap = Math.abs(before[0] - before[1]), loser = planets[w.loser];
    // The verse sets no limit, but a planet cannot pay out more time strength than it has.
    const passed = o.war === "disc" ? gap / Math.abs(DISC[w.a]! - DISC[w.b]!) : Math.min(gap, Math.max(0, loser.kala.total), Math.max(0, loser.total));
    for (const [g, d] of [[w.victor, passed], [w.loser, -passed]] as const) { const x = planets[g]; x.kala.yuddha += d; x.kala.total += d; x.total += d; }
    return { ...w, before, passed };
  });
  for (const g of TARAS) {
    // Ayana has a mark of its own, so time strength is measured here without it (notes to 27.34-36). `again` undoes `doubled: "kala"`, so the marks do not hang on where the second count is booked.
    const x = planets[g], again = o.doubled === "cheshta" ? 0 : g === "Su" ? x.kala.ayana.value / 2 : g === "Mo" ? x.kala.paksha.value / 2 : 0;
    const have = [x.sthana.total, x.dig.value, x.kala.total - x.kala.ayana.value - (g === "Mo" ? again : 0), x.cheshta.value + again, x.kala.ayana.value - (g === "Su" ? again : 0)];
    x.rupas = x.total / 60; x.ratio = x.total / x.required; x.strong = x.ratio >= 1;
    x.floors = (["sthana", "dig", "kala", "cheshta", "ayana"] as const).map((part, i) => ({ part, have: have[i], need: FLOORS[g][i], met: have[i] >= FLOORS[g][i] }));
  }
  const order = [...TARAS].sort((a, b) => planets[b].ratio - planets[a].ratio);
  order.forEach((g, i) => { planets[g].rank = i + 1; });
  return { options: { ...o, benefics: [...good] }, planets, wars, order };
}

/* --------------------------------------------------- war -------------------------------------------------------- */

/** Graha yuddha: two of Mars, Mercury, Jupiter, Venus, Saturn within one degree of longitude. */
export function warsOf(c: Chart, rule: "north" | "degrees" | "surya" = "north"): Omit<WarLine, "before" | "passed">[] {
  const five: Tara[] = ["Ma", "Me", "Ju", "Ve", "Sa"], out: Omit<WarLine, "before" | "passed">[] = [];
  five.forEach((a, i) => five.slice(i + 1).forEach((b) => {
    const apart = sep(c.p[a].lon, c.p[b].lon), la = c.p[a].lat, lb = c.p[b].lat;
    if (apart >= 1) return;
    const aWins = rule === "degrees" ? diff(c.p[a].lon, c.p[b].lon) < 0 : rule === "surya" && (a === "Ve" || b === "Ve") ? a === "Ve" : la >= lb;
    // Surya Siddhanta 7.19-20: under a degree apart on the sky it is a fight; further, only a meeting of rays.
    out.push({ a, b, apart, latitudes: [la, lb], kind: Math.hypot(apart, la - lb) < 1 ? "close" : "rays", victor: aWins ? a : b, loser: aWins ? b : a, rule });
  }));
  return out;
}

/* ------------------------------------------- ishta and kashta ---------------------------------------------------- */

const GRIHA = { exalted: 60, moolatrikona: 45, own: 30, "great-friend": 22, friend: 15, neutral: 8, enemy: 4, "great-enemy": 2, debilitated: 0 } as const;
function ishtaOf(c: Chart, g: Tara, uchcha: number, reduced: number | undefined): IshtaKashta {
  // The lights have a kendra of their own here (BPHS 28.3-4): the tropical Sun plus 90, and the Moon less the Sun.
  const arc = reduced ?? (g === "Su" ? sep(c.p.Su.lon + c.ayan + 90, 0) : sep(c.p.Mo.lon, c.p.Su.lon)), cheshta = arc / 3, u = uchcha / 10 + 1, k = cheshta / 10 + 1, mid = (uchcha + cheshta) / 2, mt = MOOLA[g]!;
  const rows = SEVEN_VARGAS.map((n) => {
    const s = vargaSign(n, c.p[g].lon), deg = c.p[g].deg, up = EXALT[g][0], full = n === 1 ? 60 : 30;
    const root = s === mt[0] && (n > 1 ? s !== up : deg >= mt[1] && deg < mt[2]);
    const standing: IshtaKashta["griha"]["rows"][number]["standing"] = root ? "moolatrikona" : s === up && !(n === 1 && g === "Me" && deg >= 20) ? "exalted" : s === (up + 6) % 12 ? "debilitated" : LORDS[s] === g ? "own" : tie(g, LORDS[s], c);
    const shubha = (GRIHA[standing] * full) / 60;
    return { n, standing, shubha, ashubha: full - shubha };
  });
  return {
    uchcha, cheshta, sripati: { ishta: Math.sqrt(uchcha * cheshta), kashta: Math.sqrt((60 - uchcha) * (60 - cheshta)) }, parashara: { ishta: mid, kashta: 60 - mid },
    rashmi: { uchcha: u, cheshta: k, shubha: (u + k) / 2, ashubha: 8 - (u + k) / 2 }, griha: { rows, shubha: sum(rows.map((r) => r.shubha)), ashubha: sum(rows.map((r) => r.ashubha)) },
  };
}

/* ------------------------------------------------- bhava bala --------------------------------------------------- */

export interface BhavaOptions {
  /** "steps": ten a house, counted from the weakest (Raman GBB 131, and the tables most astrologers see). "arc": a third of the exact arc between the middles (BPHS 27.26-28, Sripati). */
  dig?: "arc" | "steps";
  /** Scorpio is a crawling sign, strong in the seventh. Cancer: with the watery signs (Sripati, Raman) or the crawling (BPHS 27.27 as Santhanam reads it). */
  cancer?: "watery" | "crawling";
  /** "whole": Jupiter's and Mercury's aspects whole, the others a fourth (BPHS 27.29, GBB 132). "quarter": all a fourth. Mercury in bad company is taken away like any harmful planet; the verse itself only ever adds his aspect. */
  drishti?: "whole" | "quarter";
  aspects?: DrishtiRule; benefics?: Graha[];
  /** Twilight, in ghatis on each side of sunrise and sunset, for 27.31. The verse gives no length; one each side makes the usual muhurta. */
  sandhya?: number;
}
export type BhavaNature = "human" | "quadruped" | "watery" | "crawling";
export interface BhavaLine {
  house: number; middle: number; sign: number;
  adhipati: { lord: Tara; value: number }; dig: { nature: BhavaNature; strongIn: number; arc: number; value: number };
  drishti: { from: { g: Tara; virupas: number; share: number }[]; value: number };
  /** The three parts all books agree on. */
  total: number; rupas: number; rank: number;
  /** BPHS 27.30-31: +60 for Jupiter or Mercury within, -60 for the Sun, Mars or Saturn; +15 for a sign that rises head first by day, both ways at twilight (Pisces alone), back first by night. */
  occupants: { g: Tara; value: number }[]; rising: { kind: "head" | "back" | "both"; time: "day" | "night" | "twilight"; value: number };
  /** Total with those two added. */
  full: number;
}
const RISES = ["back", "back", "head", "back", "head", "head", "head", "head", "back", "back", "head", "both"] as const;
const natureOf = (lon: number, cancer: "watery" | "crawling"): BhavaNature => {
  const s = signOf(lon), late = norm360(lon) % 30 >= 15;
  return s === 3 ? cancer : s === 7 ? "crawling" : s === 11 ? "watery" : s === 8 ? (late ? "quadruped" : "human") : s === 9 ? (late ? "watery" : "quadruped") : [0, 1, 4].includes(s) ? "quadruped" : "human";
};
/** Houses in which each nature is weakest and strongest. */
const WEAK_HOUSE: Record<BhavaNature, number> = { human: 7, quadruped: 4, watery: 10, crawling: 1 };
export function bhavaBala(c: Chart, day: DayFacts, ledger: StrengthLedger, options: BhavaOptions = {}): BhavaLine[] {
  const good = goodSet(c, options.benefics), dig = options.dig ?? "steps", cancer = options.cancer ?? "watery", whole = (options.drishti ?? "whole") === "whole", ghati = (options.sandhya ?? 1) / 60, jd = c.jdUT;
  const near = [day.previousSunset, day.sunrise, day.sunset, day.nextSunrise].some((t) => Math.abs(jd - t) <= ghati), time = near ? "twilight" : jd >= day.sunrise && jd < day.sunset ? "day" : "night";
  const rows = c.bhavaMiddles.map((middle, i): BhavaLine => {
    const house = i + 1, sign = signOf(middle), lord = LORDS[sign] as Tara, nature = natureOf(middle, cancer), weak = WEAK_HOUSE[nature];
    const steps = Math.min(mod(house - weak, 12), mod(weak - house, 12)), arc = dig === "arc" ? sep(middle, c.bhavaMiddles[weak - 1]) : steps * 30;
    const from = TARAS.map((g) => { const virupas = sphutaDrishti(g, norm360(middle - c.p[g].lon), options.aspects); return { g, virupas, share: shareOf(good.includes(g), virupas, whole && (g === "Ju" || g === "Me")) }; });
    const occupants = TARAS.filter((g) => c.p[g].bhava === house && !["Mo", "Ve"].includes(g)).map((g) => ({ g, value: g === "Ju" || g === "Me" ? 60 : -60 }));
    const kind = RISES[sign], fits = kind === ({ day: "head", twilight: "both", night: "back" } as const)[time], adhipati = { lord, value: ledger.planets[lord].total }, value = sum(from.map((x) => x.share));
    const total = adhipati.value + arc / 3 + value, rising = { kind, time, value: fits ? 15 : 0 } as const;
    return { house, middle, sign, adhipati, dig: { nature, strongIn: ((weak + 5) % 12) + 1, arc, value: arc / 3 }, drishti: { from, value }, total, rupas: total / 60, rank: 0, occupants, rising, full: total + sum(occupants.map((x) => x.value)) + rising.value };
  });
  [...rows].sort((a, b) => b.total - a.total).forEach((r, i) => { r.rank = i + 1; });
  return rows;
}

/* ------------------------------------------------- vimsopaka ---------------------------------------------------- */

/** Full marks of each chart in the four sets (BPHS 7.17-24), each set making 20. */
export const VIMSOPAKA_SETS = {
  shadvarga: { 1: 6, 2: 2, 3: 4, 9: 5, 12: 2, 30: 1 }, saptavarga: { 1: 5, 2: 2, 3: 3, 7: 2.5, 9: 4.5, 12: 2, 30: 1 },
  dashavarga: { 1: 3, 2: 1.5, 3: 1.5, 7: 1.5, 9: 1.5, 10: 1.5, 12: 1.5, 16: 1.5, 30: 1.5, 60: 5 },
  shodashavarga: { 1: 3.5, 2: 1, 3: 1, 4: 0.5, 7: 0.5, 9: 3, 10: 0.5, 12: 0.5, 16: 2, 20: 0.5, 24: 0.5, 27: 0.5, 30: 1, 40: 0.5, 45: 0.5, 60: 4 },
} as const satisfies Record<string, Record<number, number>>;
export type VimsopakaSet = keyof typeof VIMSOPAKA_SETS;
/** Honours by the number of good charts, from two upward (BPHS 6.42-51). 6.53 takes them away from a planet that is combust, beaten in war or weak; the count here is the plain one, so look at those beside it. */
export const VARGA_HONOURS: Record<VimsopakaSet, string[]> = {
  shadvarga: ["Kimshuka", "Vyanjana", "Chamara", "Chhatra", "Kundala"], saptavarga: ["Kimshuka", "Vyanjana", "Chamara", "Chhatra", "Kundala", "Mukuta"],
  dashavarga: ["Parijata", "Uttama", "Gopura", "Simhasana", "Paravata", "Devaloka", "Brahmaloka", "Shakravahana", "Shridhama"],
  shodashavarga: ["Bhedaka", "Kusuma", "Nagapushpa", "Kanduka", "Kerala", "Kalpavriksha", "Chandanavana", "Purnachandra", "Uchchaihshravas", "Dhanvantari", "Suryakanta", "Vidruma", "Shakrasimhasana", "Goloka", "Shrivallabha"],
};
export interface VimsopakaLine {
  rows: { n: number; full: number; sign: number; lord: Graha; standing: Standing; points: number; good: "exalted" | "moolatrikona" | "own" | "pada-angle" | null }[];
  /** First way: marks out of 20, by friendship with the lord of each chart's sign (7.21-27). */
  points: number; grade: string; yields: "little" | "some" | "middling" | "full";
  /** Second way: how many charts are good, and the honour that number carries. */
  good: number; honour: string | null;
}
const GRADES = ["Atihina", "Hina", "Atisvalpa", "Svalpa", "Madhya", "Atimadhya", "Purna", "Atipurna"];
/** The seven-chart marks of BPHS 7.19 (5, 2, 3, 2.5, 4.5, 2, 1) read with the saptamsa last, after the six, as Santhanam's table has them: this gives the dwadasamsa more than the navamsa. */
const SEVEN_TRAILING = { 1: 5, 2: 2, 3: 3, 9: 2.5, 12: 4.5, 30: 2, 7: 1 };
/**
 * `padaSign`: sign of the Arudha lagna. When given, signs of the lords of its four angles count as good too, as BPHS 6.52 says; most leave that out.
 * `seven`: "size" gives the seven-chart marks in the order of the divisions (the usual table), "trailing" with the saptamsa last.
 */
export function vimsopakaTable(c: Chart, padaSign?: number, seven: "size" | "trailing" = "size"): Record<Graha, Record<VimsopakaSet, VimsopakaLine>> {
  const angles = padaSign === undefined ? [] : [0, 3, 6, 9].map((k) => LORDS[(padaSign + k) % 12]);
  const line = (g: Graha, set: VimsopakaSet): VimsopakaLine => {
    const rows = Object.entries(set === "saptavarga" && seven === "trailing" ? SEVEN_TRAILING : VIMSOPAKA_SETS[set]).map(([k, full]) => {
      const n = +k, sign = vargaSign(n, c.p[g].lon), lord = LORDS[sign], own = lord === g || (g === "Ra" && sign === 10) || (g === "Ke" && sign === 7), mt = MOOLA[g];
      const standing: Standing = own ? "own" : tie(g, lord, c), good: VimsopakaLine["rows"][number]["good"] = sign === EXALT[g][0] ? "exalted" : mt?.[0] === sign ? "moolatrikona" : own ? "own" : angles.includes(lord) ? "pada-angle" : null;
      return { n, full, sign, lord, standing, points: (full * (own ? 20 : [5, 7, 10, 15, 18][compound(g, lord, c.signs) + 2])) / 20, good };
    });
    const points = sum(rows.map((r) => r.points)), good = rows.filter((r) => r.good).length;
    return { rows, points, grade: GRADES[Math.min(7, Math.floor(points / 2.5))], yields: points < 5 ? "little" : points < 10 ? "some" : points < 15 ? "middling" : "full", good, honour: good < 2 ? null : VARGA_HONOURS[set][good - 2] };
  };
  return Object.fromEntries(GRAHAS.map((g) => [g, Object.fromEntries((Object.keys(VIMSOPAKA_SETS) as VimsopakaSet[]).map((s) => [s, line(g, s)]))])) as Record<Graha, Record<VimsopakaSet, VimsopakaLine>>;
}

/* --------------------------------------------------- rays ------------------------------------------------------- */

export interface RayLine { max: number; raw: number; factors: { why: string; by: number }[]; rays: number; facing: "toward" | "away" }
/** Planets that lose their rays beside the Sun; Venus and Saturn keep theirs (BPHS 73.6-7). */
export const DIMMED: readonly Graha[] = ["Ma", "Me", "Ju"];
/** Rays at deepest exaltation (BPHS 73.1-2, Saravali 36.2); nothing at debility. */
export const FULL_RAYS: Record<Tara, number> = { Su: 10, Mo: 9, Ma: 5, Me: 5, Ju: 7, Ve: 8, Sa: 5 };
/**
 * Rashmi. "parashara": one factor by dignity, and none at all to Mars, Mercury and Jupiter lost in the Sun's light (BPHS 73.3-7). "saravali": by the lord of the dwadasamsa, own sign, retreat and combustion (Saravali 36.7-9).
 * Saravali 36.9 also doubles a planet just turning back and takes an eighth from one just turning forward; it sets no limit to "just", so those two are left out.
 * `full` "seven" gives every planet seven rays, the larger school by Saravali 36.3-4. Keshava's other rays, from uchcha and cheshta, are in the ledger under `ishta.rashmi`.
 */
export function planetRays(c: Chart, rule: "parashara" | "saravali" = "parashara", full: "ten" | "seven" = "ten"): { rule: string; planets: Record<Tara, RayLine>; total: number } {
  const planets = each((g): RayLine => {
    const p = c.p[g], [up, deep] = EXALT[g], low = up * 30 + deep + 180, max = full === "seven" ? 7 : FULL_RAYS[g], raw = (sep(p.lon, low) / 180) * max, factors: RayLine["factors"] = [], lord = LORDS[p.sign], mt = MOOLA[g]!;
    if (rule === "parashara") {
      const root = p.sign === mt[0] && p.deg >= mt[1] && p.deg < mt[2], link = compound(g, lord, c.signs);
      const [why, by] = p.sign === up && !root && !(g === "Me" && p.deg >= 20) ? ["exalted", 3] as const : root ? ["moolatrikona", 2] as const : lord === g ? ["own", 1.5] as const : ([["great-enemy", 2 / 5], ["enemy", 1 / 2], ["neutral", 1], ["friend", 6 / 5], ["great-friend", 4 / 3]] as const)[link + 2];
      factors.push({ why, by }); if (p.combust && DIMMED.includes(g)) factors.push({ why: "lost in the Sun's light", by: 0 });
    } else {
      const twelfth = LORDS[vargaSign(12, p.lon)], link = compound(g, twelfth, c.signs);
      if (twelfth === g || lord === g || p.sign === up || (p.retro && g !== "Su" && g !== "Mo")) factors.push({ why: twelfth === g ? "own dwadasamsa" : lord === g ? "own sign" : p.sign === up ? "exalted" : "retrograde", by: 3 });
      else if (link > 0) factors.push({ why: "friend's dwadasamsa", by: 2 });
      else if (link < 0 || p.sign === (up + 6) % 12) factors.push({ why: link < 0 ? "enemy's dwadasamsa" : "debilitated", by: 15 / 16 });
      if (p.combust && g !== "Ve" && g !== "Sa") factors.push({ why: "combust", by: 0 });
    }
    return { max, raw, factors, rays: factors.reduce((v, f) => v * f.by, raw), facing: diff(p.lon, low) >= 0 ? "toward" : "away" };
  });
  return { rule, planets, total: sum(TARAS.map((g) => planets[g].rays)) };
}

/* ------------------------------------------------- one table ---------------------------------------------------- */

export interface StrengthSummary {
  planets: { rank: number; g: Tara; rupas: number; ratio: number; strong: boolean; floorsMet: number; ishta: number; kashta: number; vimsopaka: number; honour: string | null; rays: number; best: string; worst: string }[];
  houses: { rank: number; house: number; rupas: number; lord: Tara; lordRank: number }[];
}
/** Everything above in one ranked table. `best` and `worst` name the part of Shadbala furthest above and below the mean of the seven planets. */
export function strengthSummary(c: Chart, day: DayFacts, options: StrengthOptions = {}): StrengthSummary {
  const led = shadbalaLedger(c, day, options), vim = vimsopakaTable(c), rays = planetRays(c), houses = bhavaBala(c, day, led, options.aspects ? { aspects: options.aspects, benefics: options.benefics } : { benefics: options.benefics });
  const parts = (x: StrengthLine): [string, number][] => [["sthana", x.sthana.total], ["dig", x.dig.value], ["kala", x.kala.total], ["cheshta", x.cheshta.value], ["naisargika", x.naisargika], ["drik", x.drik.value]];
  const means = [0, 1, 2, 3, 4, 5].map((i) => sum(TARAS.map((g) => parts(led.planets[g])[i][1])) / 7);
  return {
    planets: led.order.map((g) => {
      const x = led.planets[g], off = parts(x).map(([n, v], i) => [n, v - means[i]] as const).sort((a, b) => b[1] - a[1]), v = vim[g].shodashavarga;
      return { rank: x.rank, g, rupas: x.rupas, ratio: x.ratio, strong: x.strong, floorsMet: x.floors.filter((f) => f.met).length, ishta: x.ishta.sripati.ishta, kashta: x.ishta.sripati.kashta, vimsopaka: v.points, honour: v.honour, rays: rays.planets[g].rays, best: off[0][0], worst: off[5][0] };
    }),
    houses: [...houses].sort((a, b) => a.rank - b.rank).map((h) => ({ rank: h.rank, house: h.house, rupas: h.rupas, lord: h.adhipati.lord, lordRank: led.planets[h.adhipati.lord].rank })),
  };
}
