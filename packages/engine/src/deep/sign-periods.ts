/**
 * Every period system that runs on signs (rashi dashas). Each is built from the same few parts: where it starts, the order of the signs,
 * how long each lasts, and where its sub-periods start. Schools that differ on a part are named, with the source of each.
 * BPHS numbers are those of the Santhanam edition (chapter 46, periods; 51, sub-periods); "BPHS old" is the 31st chapter of the first part in Sitaram Jha's.
 * Jaimini numbers follow Suresh Chandra Mishra's edition. "Rao" is P. V. R. Narasimha Rao, Vedic Astrology: An Integrated Approach.
 */
import { mod, norm360 } from "../angle.ts";
import type { Chart } from "../chart.ts";
import { rasiSees } from "../jaimini.ts";
import type { DayFacts } from "../shadbala.ts";
import { DAY_MS } from "../time.ts";
import { EXALT, GRAHAS, houseFrom, isOdd, LORDS, modality, nakOf, natural, VIM_YEARS, type Graha } from "../zodiac.ts";
import { varnadas, type VarnadaSchool } from "./points.ts";
import { compareLords, countTo, isHigh, karakaOrder, oddFooted, orderSigns, signLord, signLords, signView, strongerSign, travelled, type CountRule, type NodesHigh, type Scheme, type SignView, type StrengthRule } from "./sign-strength.ts";

/** One period of a sign. The first may start before birth, when the system gives a balance. */
export interface SignSpan {
  sign: number; start: number; end: number; level: number; years: number;
  /** 1 or 2 when the signs go round twice. */ round?: number;
  /** Sudarshana only: the signs reached from the Moon and from the Sun in the same year. */ moon?: number; sun?: number;
  note?: string;
}
export interface SignOptions {
  /** Which reading of the system; the first in its `schools` when left out. */
  school?: string;
  /** Days in a year of the period; the chart's own setting (365.25) when left out. 360 and 365.2422 are also used. */
  yearDays?: number;
  /** Work from this divisional chart instead of the system's own. */
  varga?: number;
  /** Once or twice round the signs; each school's own when left out. In the second round a sign gets 12 less its first. */
  rounds?: 1 | 2;
  /** How the stronger sign and lord are told, and where the nodes are exalted; each school's own when left out. */
  strength?: StrengthRule; nodesHigh?: NodesHigh;
  /** Shula: the house (and so the relation) asked about. */
  house?: number;
  /** Karaka-kendradi: 1 Atmakaraka to 7 (8 with Rahu) Darakaraka. */
  karaka?: number; scheme?: Scheme;
  /** A woman's chart, where a school starts it elsewhere. */
  woman?: boolean;
  /** Sidereal longitude of the Hora ascendant, for Varnada; see `signNeeds`. */
  hora?: number;
  /** Part of the day at birth, for Chakra; see `signNeeds`. */
  when?: "day" | "night" | "twilight";
  /** Another rule for the sub-periods than the school's own. */
  sub?: SubRule;
}
export interface Applies { applies: boolean; reason: string }
export interface SignSchool { id: string; name: string; source: string; /** Its rule for sub-periods, one of `SUB_RULES`. */ sub: SubRule }
export interface SignSystem {
  id: string; name: string; source: string; about: string; schools: SignSchool[];
  /** Options it cannot do without. */ needs?: ("hora" | "when")[];
  /** When the books confine it to some charts. */ applies?: (c: Chart, o?: SignOptions) => Applies;
  /** Top-level periods. Empty when it cannot be worked out (no Brahma, or a need not given). */ periods: (c: Chart, o?: SignOptions) => SignSpan[];
}

/* ---------- parts shared by the systems ---------- */
interface Ctx { c: Chart; v: SignView; o: SignOptions; r: StrengthRule; lord: (s: number) => Graha; at: (g: Graha) => number }
const TWELVE = Array.from({ length: 12 }, (_, i) => i);
const go = (from: number, dir: number, steps: number[] = TWELVE) => steps.map((k) => mod(from + dir * k, 12));
/** Sign opposite by sight (sammukha): the 8th of a movable sign, the 6th of a fixed one, the 7th of a dual one. */
export const sammukha = (s: number) => mod(s + [7, 5, 6][modality(s)], 12);
/** The odd sign that stands in for an even one: the sign it faces, or for Virgo and Pisces, which face an even sign, the odd dual in their 10th. */
export const oddPartner = (s: number) => (isOdd(s) ? s : modality(s) === 2 ? mod(s + 9, 12) : sammukha(s));
const parity = (s: number) => (isOdd(s) ? 1 : -1);
const foot = (s: number) => (oddFooted(s) ? 1 : -1);
const KENDRA = [0, 3, 6, 9];
/** The three gaits (padakrama): a movable sign walks to its neighbour, a fixed one leaps to the sixth, a dual one goes by angles and trines. */
export const DUAL_GAITS = {
  /** Its four angles, then the angles of its 5th, then of its 9th (BPHS 51.9-10). */
  angles: [0, 3, 6, 9, 4, 7, 10, 1, 8, 11, 2, 5],
  /** Trines of the 1st, then of the 10th, 7th and 4th (Rao, Narayana dasha table). */
  trines: [0, 4, 8, 9, 1, 5, 6, 10, 2, 3, 7, 11],
  /** Trines of the 1st, 2nd, 3rd and 4th (Iranganti Rangacharya). */
  next: [0, 4, 8, 1, 5, 9, 2, 6, 10, 3, 7, 11],
};
const gait = (s: number, dual: keyof typeof DUAL_GAITS) => [TWELVE, TWELVE.map((k) => 5 * k), DUAL_GAITS[dual]][modality(s)];
/** Seven years for a movable sign, eight for a fixed one, nine for a dual one (BPHS 46.168-169). */
export const fixedYears = (s: number) => [7, 8, 9][modality(s)];
const honour = (v: SignView, g: Graha) => { const d = mod(v.sign[g] - EXALT[g][0], 12); return d === 0 ? 1 : d === 6 ? -1 : 0; };
/** Years from a sign to its lord. With `dignity` an exalted lord adds one and a debilitated one takes one (BPHS 46.155-166, Jaimini 1.1.25-28); K. N. Rao does without. A lord at home gives twelve and no more. The nodes are taken as exalted in Taurus and Scorpio here whatever the rules of strength say (BPHS 47.34). */
export function lordYears(v: SignView, s: number, r?: StrengthRule, dignity = true, rule: CountRule = "foot"): number {
  const g = signLord(v, s, r), n = countTo(s, v.sign[g], rule);
  return n ? n + (dignity ? honour(v, g) : 0) : 12;
}
/** The count both ends included, twelve when the lord is at home and ten when it is in the 7th. `from` tells whose oddity sets the direction. */
function wideYears(v: SignView, s: number, from: "sign" | "lord" | "to-sign", less = 0): number {
  const l = v.sign[LORDS[s]], on = isOdd(from === "lord" ? l : s), n = mod(from === "sign" ? (on ? l - s : s - l) : on ? s - l : l - s, 12);
  return l === s ? 12 : n === 6 ? 10 : n + 1 - less;
}

/* ---------- the finders that the systems start from ---------- */
export interface Found { graha: Graha; sign: number; why: string }
export type BrahmaSchool = "parashara" | "odd-sign" | "distance" | "strongest";
/** Is this planet in the half of the sky behind a sign, its 7th house round to itself? The ascendant's degree marks the edge. */
const behind = (v: SignView, g: Graha, from: number) => mod(from * 30 + v.ascDeg - (v.sign[g] * 30 + v.deg[g]), 360) < 180;
/**
 * Brahma, from whom Sthira and Brahma dasha start: among the lords of the 6th, 8th and 12th from the stronger of lagna and 7th, the one in an odd sign and in the half behind;
 * of several the one with most degrees; in place of Saturn, Rahu or Ketu, the lord of the 6th from it (BPHS 46.170-173, Jaimini 2.1.49-54). `null` when none of the three qualifies.
 * Schools: `parashara` as above, falling back to an odd sign alone; `odd-sign` leaves out the half behind; `distance` takes only lords in the 1st, 3rd or 5th; `strongest` asks only for strength.
 */
export function brahma(v: SignView, r: StrengthRule = "pvr", school: BrahmaSchool = "parashara"): (Found & { from: number; candidates: Graha[] }) | null {
  const from = strongerSign(v, v.asc, (v.asc + 6) % 12, r), candidates = [...new Set([6, 8, 12].map((h) => signLord(v, mod(from + h - 1, 12), r)))], most = (gs: Graha[]) => [...gs].sort((a, b) => travelled(v, b) - travelled(v, a))[0];
  const odd = candidates.filter((g) => isOdd(v.sign[g])), back = odd.filter((g) => behind(v, g, from));
  const pool = school === "strongest" ? candidates : school === "distance" ? candidates.filter((g) => [1, 3, 5].includes(houseFrom(v.sign[g], from))) : school === "parashara" && back.length ? back : odd;
  if (!pool.length) return null;
  let g = school === "strongest" || school === "distance" ? pool.reduce((a, b) => compareLords(v, a, b, r).stronger) : most(pool);
  let why = school === "strongest" ? "strongest of the three lords" : school === "distance" ? "strongest of those in the 1st, 3rd or 5th" : (pool === back ? "odd sign, in the half behind" : "odd sign") + (pool.length > 1 ? ", most degrees" : "");
  // The sixth from one of these three can belong to another of them, so step on, but never round in a ring.
  for (let i = 0; i < 3 && ["Sa", "Ra", "Ke"].includes(g); i++) { why += `; for ${g}, the lord of the 6th from it`; g = signLord(v, mod(v.sign[g] + 5, 12), r); }
  return { graha: g, sign: v.sign[g], why, from, candidates };
}
/** Rudra: the stronger of the lords of the 8th from lagna and from the 7th (Jaimini 2.1.34-35). The other counts as a second Rudra when a malefic joins or sees it (2.1.36). `trines` are its death-dealing signs (trishula). */
export function rudra(v: SignView, r: StrengthRule = "pvr", eighth: (s: number) => number = (s) => (s + 7) % 12): { first: Found; second: Found; secondCounts: boolean; trines: number[] } {
  const a = signLord(v, eighth(v.asc), r), b = signLord(v, eighth((v.asc + 6) % 12), r), w = compareLords(v, a, b, r), s = v.sign[w.stronger], o = v.sign[w.weaker];
  const hit = (["Su", "Ma", "Sa", "Ra", "Ke"] as Graha[]).some((g) => g !== w.weaker && (v.sign[g] === o || rasiSees(v.sign[g], o)));
  return { first: { graha: w.stronger, sign: s, why: `stronger of the 8th lords from lagna and 7th${w.by ? ` (${w.by})` : ""}` }, second: { graha: w.weaker, sign: o, why: "the other 8th lord" }, secondCounts: a !== b && hit, trines: [s, (s + 4) % 12, (s + 8) % 12] };
}
/** Maheshwara: the lord of the 8th from the Atmakaraka; if that lord is exalted or at home, the stronger of the 8th and 12th lords; with Rahu or Ketu on the Atmakaraka or in its 8th, the 6th lord, and Mercury for Rahu, Jupiter for Ketu (Jaimini 2.1.46-48). */
export function maheshwara(v: SignView, r: StrengthRule = "pvr", scheme: Scheme = 8): Found {
  const ak = karakaOrder(v, scheme)[0], s = v.sign[ak], lord = (h: number) => signLord(v, mod(s + h - 1, 12), r);
  let g = lord(8), why = "lord of the 8th from the Atmakaraka";
  if ((["Ra", "Ke"] as Graha[]).some((n) => n !== ak && (v.sign[n] === s || v.sign[n] === (s + 7) % 12))) { g = lord(6); why = "a node on the Atmakaraka or in its 8th, so the lord of the 6th"; }
  else if (isHigh(v, g) || signLords(v.sign[g]).includes(g)) { g = compareLords(v, g, lord(12), r).stronger; why = "the 8th lord is exalted or at home, so the stronger of the 8th and 12th lords"; }
  if (g === "Ra" || g === "Ke") { why += `; ${g === "Ra" ? "Mercury for Rahu" : "Jupiter for Ketu"}`; g = g === "Ra" ? "Me" : "Ju"; }
  return { graha: g, sign: v.sign[g], why };
}
/** Varnada sign of a house (1 to 12) from the signs of the ascendant and the Hora ascendant; the schools, which part over how the two counts are joined, are those of `VARNADA_SCHOOLS`. */
export const varnada = (asc: number, hora: number, house = 1, school: VarnadaSchool = "raman"): number => Math.floor(varnadas(asc * 30 + 1, hora * 30 + 1, school)[house - 1] / 30);
/** Shri lagna: the ascendant carried on by as much of the zodiac as the Moon has covered of its nakshatra. */
export const shriLagna = (c: Pick<Chart, "asc" | "p">) => norm360(c.asc + nakOf(c.p.Mo.lon).part * 360);
/** The birth facts that Varnada and Chakra want: the Hora ascendant and the part of the day. Twilight is three ghatis before sunrise and three after sunset; BPHS 46.44-49 (Kala dasha) and PyJHora take five on each side of both, yet the book's own example of Chakra calls a birth three ghatis and a half after sunrise a day birth. */
export function signNeeds(c: Chart, d: DayFacts, sunAtRise: number): Required<Pick<SignOptions, "hora" | "when">> {
  const t = c.jdUT, sandhya = 3 / 60, dusk = (t >= d.sunset && t < d.sunset + sandhya) || t >= d.nextSunrise - sandhya;
  return { hora: norm360(sunAtRise + (t - d.sunrise) * 24 * 30), when: t < d.sunset ? "day" : dusk ? "twilight" : "night" };
}

/** Where sub-periods start and which way they run. */
export type SubRule = "itself" | "itself-by-kind" | "stronger" | "stronger-gait" | "stronger-direct" | "lord" | "lord-rath" | "lord-direct" | "next" | "gait-next" | "angles" | "stronger-angles" | "trines" | "karaka" | "leap" | "parts" | "navamsha" | "navamsha-lord" | "navamsha-sastri" | "mandooka" | "years" | "counted" | "pachaka" | "atmakaraka";
const LEAP = [0, 1, 2].flatMap((g) => KENDRA.map((k) => g + k));
export const SUB_RULES: Record<SubRule, string> = {
  itself: "from the sign itself, onward", "itself-by-kind": "from the sign itself, onward for an odd sign and backward for an even one",
  stronger: "from the stronger of the sign and its 7th, onward when odd and backward when even", "stronger-direct": "from the stronger of the sign and its 7th, always onward",
  "stronger-gait": "from the stronger of the sign and its 7th, by that sign's gait: next door, every sixth, or by angles (BPHS 51.6-12)",
  lord: "from the sign held by the lord of the stronger of the sign and its 7th; Saturn with that sign sends them onward, Ketu turns them round (P. V. R. Narasimha Rao 18.3)",
  "lord-rath": "as Rao's, with Saturn and Ketu read in the sign the sub-periods start from (Sanjay Rath)", "lord-direct": "from the sign held by the sign's lord, always onward",
  next: "from the sign next door, so that its own comes last (K. N. Rao)", "gait-next": "from the sign itself, by its gait, a dual sign's trines in turn (Iranganti Rangacharya)",
  angles: "its angles, then the four signs after them, then the last four", "stronger-angles": "as above, from the stronger of the sign and its 7th", trines: "its trines, then those of the next three signs (P. S. Sastri)",
  karaka: "onward from a start fixed by the kind of sign, as Jagannatha Hora does", leap: "its angles, then the next four and the last four, all the way the whole run goes",
  parts: "the signs of its nine navamshas and on, from its first when the ascendant is odd, and backward from its last when even (BPHS old 31.99-105)",
  navamsha: "onward from a start fixed by the kind of sign (Sanjay Rath)", "navamsha-lord": "onward from the sign its lord holds, or the sign facing that when it is even (Iranganti Rangacharya)", "navamsha-sastri": "from the sign its lord holds when odd, and backward from that sign's mirror when even (P. S. Sastri)",
  mandooka: "from a start fixed by the kind of sign, one sign after another (Sanjay Rath)", years: "one year each, as many as the sign has years, from the sign its lord holds (MindSutra)",
  counted: "from the sign itself onward, one part for the first, two for the next, up to twelve", pachaka: "from the sign itself onward: six parts in 31, then three parts to each of three signs, then two to each of eight (BPHS 46.205-206)", atmakaraka: "onward from the sign of the Atmakaraka",
};
type Share = { sign: number; w: number }[];
const even = (signs: number[]): Share => signs.map((sign) => ({ sign, w: 1 }));
/** Jagannatha Hora pairs Capricorn with Aquarius, where the sight rule gives Leo; the rest are the odd partners. */
const horaPartner = (s: number) => (s === 9 ? 10 : oddPartner(s));
const SUB: Record<SubRule, (x: Ctx, s: number, p: Plan) => Share> = {
  itself: (_, s) => even(go(s, 1)),
  "itself-by-kind": (_, s) => even(go(s, parity(s))),
  stronger: (x, s) => { const a = seven(x, s); return even(go(a, withNodes(x, a, parity(a)))); },
  "stronger-gait": (x, s) => { const a = seven(x, s); return even(go(a, parity(a), gait(a, "angles"))); },
  "stronger-direct": (x, s) => even(go(seven(x, s), 1)),
  lord: (x, s) => { const a = seven(x, s), l = x.at(x.lord(a)); return even(go(l, withNodes(x, a, parity(l)))); },
  "lord-rath": (x, s) => { const l = x.at(x.lord(seven(x, s))); return even(go(l, withNodes(x, l, parity(l)))); },
  "lord-direct": (x, s) => even(go(x.at(x.lord(s)), 1)),
  next: (_, s) => { const d = foot(s + 8); return even(go(s + d, d)); },
  "gait-next": (_, s) => even(go(s, parity(s), gait(s, "next"))),
  angles: (x, s) => even(go(s, withNodes(x, s, parity(s)), LEAP)),
  "stronger-angles": (x, s) => { const a = seven(x, s); return even(go(a, withNodes(x, a, parity(a)), LEAP)); },
  trines: (_, s) => even(go(s, parity(s), DUAL_GAITS.next)),
  karaka: (_, s) => even(go([s + 3, s + 6, 8][modality(s)], modality(s) === 2 ? parity(s) : 1)),
  leap: (_, s, p) => even(go(s, p.dir ?? 1, LEAP)),
  parts: (x, s) => { const a = [0, 9, 6, 3][s % 4]; return even(isOdd(x.v.asc) ? go(a, 1) : go(a + 8, -1)); },
  navamsha: (_, s) => even(go([isOdd(s) ? 6 : 10, isOdd(s) ? 4 : 0, 8][modality(s)], 1)),
  "navamsha-lord": (x, s) => { const l = x.at(LORDS[s]); return even(go(isOdd(l) ? l : horaPartner(l), 1)); },
  "navamsha-sastri": (x, s) => { const l = x.at(LORDS[s]); return even(isOdd(l) ? go(l, 1) : go(12 - l, -1)); },
  mandooka: (_, s) => { const k = modality(s), back = k === 1 || isOdd(s) || k === 2, a = k === 1 ? 3 : k === 0 ? (isOdd(s) ? 3 : 8) : isOdd(s) ? 1 : 8; return even(go(a, back ? -1 : 1)); },
  years: (_, s, p) => { const l = p.seat!(s); return even(go(l, parity(l), TWELVE.slice(0, p.years(s, 0)))); },
  counted: (_, s) => go(s, 1).map((sign, i) => ({ sign, w: i + 1 })),
  pachaka: (_, s) => go(s, 1).map((sign, i) => ({ sign, w: i === 0 ? 6 : i < 4 ? 3 : 2 })),
  atmakaraka: (x) => even(go(x.at(karakaOrder(x.v, x.o.scheme ?? 8)[0]), 1)),
};

/* ---------- the systems ---------- */
interface Plan {
  /** The run of the signs, in order; a sign may come twice. */ signs: number[]; years: (s: number, i: number) => number;
  /** Part of the first period already spent at birth. */ spent?: number;
  /** Direction of the whole run, and where a sign's lord sits, for the sub-rules that ask. */ dir?: number; seat?: (s: number) => number;
  note?: (s: number) => string | undefined;
}
interface School extends SignSchool { rounds?: 1 | 2; strength?: StrengthRule; nodes?: NodesHigh; varga?: number; plan?: (x: Ctx) => Plan | null }
interface Def { id: string; name: string; about: string; schools: School[]; needs?: ("hora" | "when")[]; applies?: (x: Ctx) => Applies; plan: (x: Ctx) => Plan | null }

const seven = (x: Ctx, a = x.v.asc) => strongerSign(x.v, a, (a + 6) % 12, x.r);
const strongest = (x: Ctx, signs: number[]) => orderSigns(x.v, signs, x.r)[0];
const own = (x: Ctx) => (s: number) => lordYears(x.v, s, x.r);
const flat = (n: number) => () => n;
/** Saturn in the sign a run starts from sends it onward whatever the sign; Ketu there turns it round (Rao 18.2; Rath, Narayana Dasa). */
const withNodes = (x: Ctx, s: number, base: number) => (x.at("Sa") === s ? 1 : base) * (x.at("Ke") === s ? -1 : 1);
/** Padakrama from a sign by its own gait, the way the foot of its 9th points. Ketu in it turns the run round; without Ketu, Saturn makes it plain and onward. */
const padakrama = (x: Ctx, a: number): Plan => ({ signs: x.at("Sa") === a && x.at("Ke") !== a ? go(a, 1) : go(a, foot(a + 8) * (x.at("Ke") === a ? -1 : 1), gait(a, "trines")), years: own(x) });
const kendradi = (x: Ctx, a: number, years = own(x), dir = withNodes(x, a, parity(a))): Plan => ({ signs: go(a, dir, LEAP), years, dir });
/** Angles, then the signs after them, then the signs before them, each four strongest first. */
const ranked = (x: Ctx, a: number, order = [0, 1, 2]) => order.flatMap((g) => orderSigns(x.v, KENDRA.map((k) => (a + g + k) % 12), x.r));
/** As the verses on Kendradi have it: the start itself, its other angles strongest first, then the signs after the angles when the start is odd, or the signs before them when it is even, and last the rest. */
const fromAngles = (x: Ctx, a: number) => [a, ...ranked(x, a, isOdd(a) ? [0, 1, 2] : [0, 2, 1]).filter((s) => s !== a)];
const S = (id: string, name: string, source: string, sub: SubRule, rest: Partial<School> = {}): School => ({ id, name, source, sub, ...rest });
const RAO = { nodes: "gemini" } satisfies Partial<School>, BPHS = { strength: "parashara" } satisfies Partial<School>, JAI = { strength: "commentators" } satisfies Partial<School>;

/** House a divisional chart speaks for: D9 the 9th, D10 the 10th, D16 the 4th, D24 the 12th. */
export const vargaHouse = (n: number) => mod(n - 1, 12) + 1;
function narayanaSeed(x: Ctx): number {
  if (x.v.varga === 1) return seven(x);
  const d1 = signView(x.c, 1, x.v.high.Ra === 2 ? "gemini" : "taurus");
  return seven(x, x.at(signLord(d1, mod(d1.asc + vargaHouse(x.v.varga) - 1, 12), x.r)));
}
/** Arudha of the lagna: as far from its lord as the lord is from it; when that is the lagna or its 7th, the 10th from there (BPHS 29.4-5). */
function arudhaLagna(v: SignView, r: StrengthRule): number { const l = v.sign[signLord(v, v.asc, r)], a = mod(2 * l - v.asc, 12), d = houseFrom(a, v.asc); return d === 1 || d === 7 ? mod(a + 9, 12) : a; }
/** Order by the gait of the start, direction by the lagna's kind; a woman's chart starts from the 4th. */
function rangacharya(x: Ctx, years: (s: number) => number): Plan {
  const dir = parity(x.v.asc), a = x.o.woman ? mod(x.v.asc + 3 * dir, 12) : x.v.asc;
  return { signs: go(a, parity(a), gait(a, "next")), dir, years, seat: (s) => x.v.sign[LORDS[s]] };
}
/** From the 9th, 10th and 11th, each followed by the three signs it sees. */
const sighted = (x: Ctx, way: (s: number) => number) => [8, 9, 10].flatMap((h) => { const s = (x.v.asc + h) % 12, d = way(s); return [s, ...TWELVE.map((k) => mod(s + d * k, 12)).filter((t) => rasiSees(s, t))]; });
const paryaya = (x: Ctx) => { const s = (x.v.asc + vargaHouse(x.v.varga) - 1) % 12; return { s, kind: (["ubhaya", "sthira", "chara"] as const)[modality(s)] }; };
function paryayaPlan(x: Ctx, kind: "chara" | "ubhaya" | "sthira", s: number, part = 1): Plan {
  const a = strongest(x, { chara: [0, 4, 8], ubhaya: KENDRA, sthira: [0, 6] }[kind].map((k) => (s + k) % 12)), dir = withNodes(x, a, foot(a)), steps = { chara: DUAL_GAITS.next, ubhaya: LEAP, sthira: PAIRS }[kind];
  return { signs: go(a, dir, steps), years: (t) => lordYears(x.v, t, x.r) * part, dir, note: () => `${kind} paryaya` };
}
/** The sign of the Moon's place in its nakshatra when that is stretched over the twelve signs from the ascendant (BPHS 46.188-190, Jaimini 2.4.27). */
const taraLagna = (x: Ctx) => norm360(x.c.asc + nakOf(x.c.p.Mo.lon).part * 360);
const taraPlan = (x: Ctx, years: (s: number) => number, balance: boolean, p = taraLagna(x)): Plan => { const a = Math.floor(p / 30); return { signs: go(a, parity(a)), years, spent: balance ? (p % 30) / 30 : 0 }; };
const trine = (x: Ctx) => strongest(x, [0, 4, 8].map((k) => (x.v.asc + k) % 12));
/** Trikona's own gait: a movable start goes sign by sign, a fixed one takes each sign with its 7th, a dual one goes by trines. */
const trikona = (x: Ctx, years: (s: number) => number, way = foot, a = trine(x)): Plan => ({ signs: go(a, way(a), [TWELVE, PAIRS, DUAL_GAITS.next][modality(a)]), years });
const PAIRS = [0, 6, 1, 7, 2, 8, 3, 9, 4, 10, 5, 11];
const sthira = (x: Ctx, school: BrahmaSchool, way: (s: number) => number = () => 1): Plan | null => { const b = brahma(x.v, x.r, school); return b && { signs: go(b.sign, way(b.sign)), years: fixedYears }; };
const sudasa = (x: Ctx, signs: (a: number) => number[]): Plan => { const p = shriLagna(x.c); return { signs: signs(Math.floor(p / 30)), years: own(x), spent: (p % 30) / 30 }; };
/** Moola trikona signs as Moola dasha counts to them, the nodes by the signs they share. */
const ROOT: Record<Graha, number> = { Su: 4, Mo: 1, Ma: 0, Me: 5, Ju: 8, Ve: 6, Sa: 10, Ra: 10, Ke: 7 };
/** Years of a planet in Moola dasha: its Vimshottari years less the count to its moola trikona sign, one more when exalted and one less when debilitated. */
export function moolaYears(v: SignView, g: Graha): number { return Math.abs(VIM_YEARS[g] - (mod(ROOT[g] - v.sign[g], 12) || 12) + honour(v, g)); }

const DEFS: Def[] = [
  { id: "chara", name: "Chara", about: "Each sign rules for as many years as it is signs away from its lord; the most used of Jaimini's systems.",
    plan: (x) => ({ signs: go(x.v.asc, foot(x.v.asc + 8)), years: own(x) }),
    schools: [
      S("rao", "K. N. Rao", "Predicting through Jaimini's Chara Dasha; Jaimini 1.1.25-29, 2.3.29", "next", { strength: { lords: ["away", "company", "exalted", "natural", "degree"] }, plan: (x) => ({ signs: go(x.v.asc, foot(x.v.asc + 8)), years: (s) => lordYears(x.v, s, x.r, false) }) }),
      S("parashara", "Parashara", "BPHS 46.155-167, 51.5-12", "stronger-gait", BPHS),
      S("pvr", "P. V. R. Narasimha Rao", "Jagannatha Hora; BPHS 46.155-167 with his rules of strength, two rounds, and nothing added for exaltation", "stronger-gait", { ...RAO, rounds: 2, plan: (x) => ({ signs: go(x.v.asc, foot(x.v.asc + 8)), years: (s) => lordYears(x.v, s, x.r, false) }) }),
      S("iranganti", "Iranganti Rangacharya", "Jaimini Sutramritam, as his students set it out", "gait-next", { plan: (x) => rangacharya(x, (s) => (x.o.woman ? wideYears(x.v, s, "to-sign", 1) : wideYears(x.v, s, "lord"))) }),
      S("raghava", "Raghava Bhatta and Nrisimha Suri", "their commentaries, as Iranganti's students report them; that both ends are counted is our reading", "gait-next", { plan: (x) => rangacharya(x, (s) => wideYears(x.v, s, "to-sign")) }),
      S("mindsutra", "MindSutra", "the MindSutra article on Chara dasha", "years", { plan: (x) => rangacharya(x, (s) => wideYears(x.v, s, "lord", 1)) }),
    ] },
  { id: "narayana", name: "Narayana (Padakrama)", about: "The chief all-round sign system: the whole life from the birth chart, and one matter from its own divisional chart.",
    plan: (x) => padakrama(x, narayanaSeed(x)),
    schools: [S("rao", "P. V. R. Narasimha Rao", "Rao ch. 18; BPHS 51.7-12", "lord", { ...RAO, rounds: 2 }), S("rath", "Sanjay Rath", "Narayana Dasa; Jaimini 2.4.31-32", "lord-rath", { ...RAO, rounds: 2 })] },
  { id: "lagnamshaka", name: "Lagnamshaka", about: "Narayana's run begun from the sign of the navamsha lagna; read for inborn gifts and dharma.",
    plan: (x) => padakrama(x, seven(x, signView(x.c, 9).asc)), schools: [S("rao", "P. V. R. Narasimha Rao", "Jagannatha Hora; Sanjay Rath, Narayana Dasa", "lord", { ...RAO, rounds: 2 })] },
  { id: "padanathamsha", name: "Padanathamsha", about: "Starts from the navamsha sign of the lord of the arudha lagna; read for standing and livelihood.",
    plan: (x) => { const d1 = signView(x.c, 1, "gemini"), d9 = signView(x.c, 9, "gemini"); return padakrama(x, seven(x, d9.sign[signLord(d1, arudhaLagna(d1, x.r), x.r)])); },
    schools: [
      S("rath", "Sanjay Rath", "Narayana Dasa, chapter on Padanathamsha: the navamsha chart is used throughout", "lord", { ...RAO, rounds: 2, varga: 9 }),
      S("rasi", "From the birth chart", "Jagannatha Hora: starts from the navamsha, counts in the birth chart", "lord", { ...RAO, rounds: 2 }),
      S("iranganti", "Iranganti Rangacharya", "his paper on Padanadhamsa dasha", "gait-next", { varga: 9, plan: (x) => { const d1 = signView(x.c), a = x.at(signLord(d1, arudhaLagna(d1, x.r), x.r)); return { signs: go(a, parity(a), gait(a, "next")), years: (s) => wideYears(x.v, s, "sign") }; } }),
    ] },
  { id: "sudasa", name: "Sudasa", about: "Starts from the Shri lagna with a balance, and goes by angles; read for money and fortune.",
    plan: (x) => sudasa(x, (a) => go(a, parity(a), LEAP)),
    schools: [
      S("rao", "P. V. R. Narasimha Rao", "Rao ch. 20", "itself-by-kind", RAO),
      S("nodes", "Rao, with Saturn and Ketu", "Rao's later notes: Saturn in the Shri lagna sends the run onward, Ketu turns it round", "stronger", { ...RAO, plan: (x) => sudasa(x, (a) => go(a, withNodes(x, a, parity(a)), LEAP)) }),
      S("hora", "Jagannatha Hora", "Jagannatha Hora 8: each four signs from the strongest of them", "lord", { ...RAO, plan: (x) => sudasa(x, (a) => { const d = modality(a) === 2 ? 1 : parity(a); return [0, 1, 2].flatMap((g) => go(strongest(x, KENDRA.map((k) => mod(a + d * g + k, 12))), d, KENDRA)); }) }),
    ] },
  { id: "drig", name: "Drig", about: "Starts from the 9th and follows the signs that each sign sees; read for religion and the inner life. From a dual lagna the 9th and 11th see each other, so those two come twice and the 8th and 12th not at all; the verses leave it so.",
    plan: (x) => ({ signs: sighted(x, (s) => [-1, 1, parity(s)][modality(s)]), years: fixedYears }),
    schools: [
      S("parashara", "Parashara", "BPHS 46.185-187", "stronger-gait", BPHS), S("jaimini", "Jaimini", "Jaimini 2.4.21-23", "stronger-gait", { ...JAI, plan: (x) => ({ signs: sighted(x, (s) => [-1, 1, parity(s)][modality(s)]), years: flat(9) }) }),
      S("rao", "P. V. R. Narasimha Rao", "Rao ch. 21", "lord", { ...RAO, plan: (x) => ({ signs: sighted(x, foot), years: own(x) }) }),
    ] },
  { id: "trikona", name: "Trikona", about: "Starts from the strongest of the lagna and its trines; read for the gifts a person is born with and for longevity.",
    plan: (x) => trikona(x, own(x)),
    schools: [
      S("parashara", "Parashara", "BPHS 46.183-184: the trines of the first sign, then those of the next three", "stronger-gait", { ...BPHS, plan: (x) => ({ signs: go(trine(x), parity(trine(x)), DUAL_GAITS.next), years: own(x) }) }),
      S("rao", "P. V. R. Narasimha Rao", "Jagannatha Hora; Nilakantha on Jaimini 2.4.24: the signs one after another", "stronger-gait", { ...RAO, plan: (x) => ({ signs: go(trine(x), parity(trine(x))), years: own(x) }) }),
      S("raman", "B. V. Raman and Achyutananda Jha", "their editions of Jaimini 2.4.24, as listed by PyJHora", "trines", RAO),
      S("raghava", "Raghava Bhatta and Nrisimha Suri", "their commentaries, as listed by PyJHora: both ends counted, one lord to a sign", "trines", { ...RAO, plan: (x) => trikona(x, (s) => { const l = LORDS[s], n = mod(isOdd(s) ? x.at(l) - s : s - x.at(l), 12); return n ? n + 1 + honour(x.v, l) : 12; }, parity) }),
      S("old-verses", "The old verses", "BPHS old 31.62-65, Nilakantha: a man born in an even sign starts from the odd sign facing it, a woman born in an odd one from the even", "trines", { ...RAO, plan: (x) => { const s = trine(x); return trikona(x, own(x), foot, x.o.woman ? (isOdd(s) ? sammukha(s) : s) : oddPartner(s)); } }),
      S("jaimini", "Jaimini", "Jaimini 2.4.24, as worked by Suresh Chandra Mishra: each set of trines strongest first", "stronger-gait", { ...JAI, plan: (x) => { const a = trine(x); return { signs: [0, 1, 2, 3].flatMap((g) => orderSigns(x.v, [0, 4, 8].map((k) => (a + g + k) % 12), x.r)), years: own(x) }; } }),
    ] },
  { id: "lagna-kendradi", name: "Lagna Kendradi", about: "The angles first, then the signs after them, then the rest, from the stronger of lagna and 7th; read for how life unfolds.",
    plan: (x) => kendradi(x, seven(x)),
    schools: [
      S("rao", "P. V. R. Narasimha Rao", "Rao ch. 19; BPHS 46.175-177", "lord", RAO),
      S("parashara", "Parashara", "BPHS 46.175-177: each set of four strongest first", "stronger-gait", { ...BPHS, plan: (x) => ({ signs: fromAngles(x, seven(x)), years: own(x) }) }),
      S("jaimini", "Jaimini", "Jaimini 2.4.7-10: by the gait of the start, nine years each", "stronger-gait", { ...JAI, plan: (x) => { const a = seven(x); return { signs: go(a, parity(a), gait(a, "angles")), years: flat(9) }; } }),
    ] },
  { id: "karaka-kendradi", name: "Karaka Kendradi", about: "The same from the sign of the Atmakaraka, or of any other moving significator: what the soul, or that relation, goes through.",
    plan: (x) => ({ signs: ranked(x, x.at(karakaOrder(x.v, x.o.scheme ?? 8)[(x.o.karaka ?? 1) - 1] ?? "Su")), years: own(x) }),
    schools: [
      S("rao", "P. V. R. Narasimha Rao", "Jagannatha Hora; BPHS 46.175-177", "karaka", RAO),
      S("jaimini", "Jaimini", "Jaimini 2.4.11-12: nine years each", "stronger-gait", { ...JAI, plan: (x) => ({ signs: fromAngles(x, x.at(karakaOrder(x.v, x.o.scheme ?? 7)[(x.o.karaka ?? 1) - 1] ?? "Su")), years: flat(9) }) }),
    ] },
  { id: "moola", name: "Moola, by sign", about: "Moola dasha seen from the signs: each sign that holds planets rules for the years of the planets in it, the angles first. It shows what past actions bring.",
    plan: (x) => { const held = (s: number) => GRAHAS.filter((g) => x.at(g) === s), a = strongest(x, [x.v.asc, x.at("Su"), x.at("Mo")]); return { signs: ranked(x, a).filter((s) => held(s).length), years: (s) => held(s).reduce((t, g) => t + moolaYears(x.v, g), 0), note: (s) => held(s).join(" ") }; },
    schools: [S("rao", "P. V. R. Narasimha Rao", "Rao ch. 17 for the planets and their years; the grouping by sign follows from it", "itself-by-kind", RAO)] },
  { id: "shula", name: "Shula", about: "Nine years a sign from the stronger of a house and its 7th; the time of trouble and death for the person or relation of that house.",
    plan: (x) => ({ signs: go(seven(x, (x.v.asc + (x.o.house ?? 1) - 1) % 12), 1), years: flat(9) }),
    schools: [
      S("rao", "P. V. R. Narasimha Rao and Sanjay Rath", "Rao ch. 22; Jaimini 2.3.18-25", "stronger-direct", RAO), S("jaimini", "Jaimini", "Jaimini 2.3.18-25, with his rules of strength", "stronger-gait", { ...JAI }),
      S("parashara", "Parashara", "BPHS old 31.230-234: from the lagna when odd and the 7th when even, seven, eight and nine years", "stronger-gait", { ...BPHS, plan: (x) => { const s = (x.v.asc + (x.o.house ?? 1) - 1) % 12, a = isOdd(s) ? s : (s + 6) % 12; return { signs: go(a, parity(a)), years: fixedYears }; } }),
    ] },
  { id: "niryana-shula", name: "Niryana Shula", about: "Seven, eight and nine years from the stronger of the 2nd and 8th; read for the person's own danger and end.",
    plan: (x) => { const a = seven(x, (x.v.asc + 1) % 12); return { signs: go(a, parity(a)), years: fixedYears }; },
    schools: [S("rao", "P. V. R. Narasimha Rao", "Rao ch. 23; BPHS 46.181-182", "lord", { ...RAO, rounds: 2 }), S("parashara", "Parashara", "BPHS 46.181-182", "stronger-gait", BPHS)] },
  { id: "sthira", name: "Sthira", about: "Fixed years from the sign of Brahma; read for longevity, one's own and the parents'.",
    plan: (x) => sthira(x, "odd-sign"),
    schools: [
      S("rao", "P. V. R. Narasimha Rao", "Jagannatha Hora; BPHS 46.168-173", "lord", RAO),
      S("parashara", "Parashara", "BPHS 46.168-173, with the half behind the lagna", "stronger-gait", { ...BPHS, plan: (x) => sthira(x, "parashara") }),
      S("santhanam", "R. Santhanam", "BPHS 46.168-169 as he runs it: backward from an even sign", "lord", { ...RAO, plan: (x) => sthira(x, "odd-sign", parity) }),
      S("iranganti", "Iranganti Rangacharya", "his paper on Sthira dasha: a lord in the 1st, 3rd or 5th only", "lord", { ...RAO, plan: (x) => sthira(x, "distance") }),
      S("jaimini", "Jaimini", "Jaimini 2.1.49-54, 2.3.3-4, as worked by Suresh Chandra Mishra", "stronger-gait", { ...JAI, plan: (x) => sthira(x, "parashara", parity) }),
    ] },
  { id: "brahma", name: "Brahma", about: "Starts from Brahma's sign, each sign lasting as far as the lord of its 6th; read for illness, enemies and the end.",
    plan: (x) => { const b = brahma(x.v, x.r, "odd-sign"); if (!b) return null; const a = isOdd(b.sign) ? b.sign : (b.sign + 6) % 12;
      return { signs: go(a, parity(b.sign)), years: (s) => { const g = x.lord(mod(s + 5, 12)), t = x.at(g); return t === s ? 0 : Math.max(0, countTo(s, t, "odd") + honour(x.v, g)); } }; },
    schools: [S("jaimini", "Jaimini", "Jaimini 2.3.26-27; BPHS old 31.132-150", "lord-direct", RAO)] },
  { id: "yogardha", name: "Yogardha", about: "The mean of the Chara and Sthira years, from the stronger of lagna and 7th; read for longevity.",
    plan: (x) => { const a = seven(x); return { signs: go(a, parity(a)), years: (s) => (lordYears(x.v, s, x.r) + fixedYears(s)) / 2 }; },
    schools: [S("rao", "P. V. R. Narasimha Rao", "BPHS 46.174, Jaimini 2.4.19; as Jagannatha Hora runs it", "lord", RAO), S("parashara", "Parashara", "BPHS 46.174, 51.5-12", "stronger-gait", BPHS)] },
  { id: "navamsha", name: "Navamsha", about: "Nine years a sign, one for each of its nine parts; the plainest of the longevity systems.",
    plan: (x) => ({ signs: go(horaPartner(x.v.asc), 1), years: flat(9) }),
    schools: [
      S("rath", "Sanjay Rath and P. V. R. Narasimha Rao", "Jaimini 2.3.1-2, as Jagannatha Hora runs it: always onward, an even lagna from its odd partner", "navamsha"),
      S("prakashika", "Sutrartha Prakashika", "Jaimini 2.3.1-2 in the Sutrartha Prakashika: an even lagna backward from its 7th", "itself-by-kind", { plan: (x) => ({ signs: isOdd(x.v.asc) ? go(x.v.asc, 1) : go(x.v.asc + 6, -1), years: flat(9) }) }),
      S("mishra", "Suresh Chandra Mishra", "his edition of Jaimini 2.3.1-2: an even lagna backward from itself", "itself-by-kind", { plan: (x) => ({ signs: go(x.v.asc, parity(x.v.asc)), years: flat(9) }) }),
      S("iranganti", "Iranganti Rangacharya", "his paper on Navamsa dasha", "navamsha-lord"), S("sastri", "P. S. Sastri", "his edition of Jaimini 2.3.1-2, as listed by PyJHora", "navamsha-sastri", { plan: (x) => ({ signs: isOdd(x.v.asc) ? go(x.v.asc, 1) : go(12 - x.v.asc, -1), years: flat(9) }) }),
      S("parashara", "Parashara", "BPHS old 31.88-105: from the lagna when odd, from the Moon's sign when even", "parts", { plan: (x) => { const a = isOdd(x.v.asc) ? x.v.asc : x.at("Mo"); return { signs: go(a, parity(a)), years: flat(9) }; } }),
    ] },
  { id: "mandooka", name: "Mandooka (Trikuta)", about: "The frog's leap: it jumps from angle to angle; read for sudden rises, falls and death.",
    plan: (x) => { const a = seven(x); return { signs: go(a, parity(a), LEAP), years: fixedYears, dir: parity(a) }; },
    schools: [
      S("parashara", "Parashara", "BPHS 46.179-180", "stronger-gait", BPHS), S("jaimini", "Jaimini", "Jaimini 2.4.15: nine years each", "stronger-gait", { ...JAI, plan: (x) => { const a = seven(x); return { signs: go(a, parity(a), LEAP), years: flat(9), dir: parity(a) }; } }),
      S("rao", "K. N. Rao", "his paper on Mandook dasha: from the lagna when odd and the 7th when even, years counted to the lord both ends included", "leap", { ...RAO, plan: (x) => { const a = isOdd(x.v.asc) ? x.v.asc : (x.v.asc + 6) % 12, dir = parity(x.v.asc); return { signs: go(a, dir, LEAP), dir, years: (s) => wideYears(x.v, s, "sign") }; } }),
      S("rath", "Sanjay Rath", "his edition of Jaimini 2.4.15, for the Rudramsha (D11): two runs of six, from the 11th", "mandooka", { ...RAO, varga: 11, plan: (x) => { const a = mod(x.v.asc + 10, 12), dir = withNodes(x, a, parity(a)); return { signs: strides(a, dir), years: fixedYears, dir }; } }),
    ] },
  { id: "paryaya", name: "Paryaya", about: "The circling period: chara, ubhaya or sthira by the kind of the house a divisional chart speaks for; read in D6 for illness and in other charts for their own matter.",
    plan: (x) => { const { s, kind } = paryaya(x); return paryayaPlan(x, kind, s); },
    schools: [
      S("division", "By division", "Sanjay Rath and Jagannatha Hora; Jaimini 2.4 with the Phalaratnamala", "lord", { ...RAO, rounds: 2, varga: 6 }),
      S("tribhagi", "By division, in thirds", "the tribhagi variation of Jagannatha Hora", "lord", { ...RAO, rounds: 2, varga: 6, plan: (x) => { const { s, kind } = paryaya(x); return paryayaPlan(x, kind, s, 1 / 3); } }),
      S("chara", "Chara paryaya", "Raghava Bhatta, Jataka Sara Sangraha: the strongest of lagna and its trines", "itself-by-kind", { plan: (x) => { const a = trine(x); return { signs: go(a, parity(a), [TWELVE, TWELVE.map((k) => 5 * k), LEAP][modality(a)]), years: (s) => wideYears(x.v, s, "sign") }; } }),
      S("ubhaya", "Ubhaya paryaya", "as Jagannatha Hora runs it, from the strongest angle of the lagna", "lord", { ...RAO, plan: (x) => paryayaPlan(x, "ubhaya", x.v.asc) }),
      S("sthira", "Sthira paryaya", "Jataka Sara Sangraha, Sutrartha Prakashika: each sign followed by its 7th, from the stronger of lagna and 7th", "lord", { ...RAO, plan: (x) => paryayaPlan(x, "sthira", x.v.asc) }),
    ] },
  { id: "varnada", name: "Varnada", about: "Each sign lasts as far as the Varnada lagna; read for length of life and for the work one is born to.", needs: ["hora"],
    plan: (x) => { const a = strongerSign(x.v, x.v.asc, Math.floor(norm360(x.o.hora!) / 30), x.r), w = varnada(x.v.asc, Math.floor(norm360(x.o.hora!) / 30)); return { signs: go(a, parity(a)), years: (s) => mod(s - w, 12) }; },
    schools: [
      S("hora", "Jagannatha Hora", "BPHS 5.10-15, as PyJHora counts: Varnada by Raman's reading, and every sign onward from it", "itself-by-kind", RAO),
      S("parashara", "Parashara", "BPHS 5.10-15 as the Santhanam edition works it: each house to its own Varnada, the way the lagna's kind points", "itself-by-kind", { ...BPHS, plan: (x) => varnadaHouses(x, false) }),
      S("jaimini", "Jaimini", "the old verses on Jaimini 1.1.32-33, as worked by Suresh Chandra Mishra: from the weaker of the two lagnas, counted from the stronger", "itself-by-kind", { ...JAI, plan: (x) => varnadaHouses(x, true) }),
    ] },
  { id: "chakra", name: "Chakra", about: "Ten years a sign, from a start told by the part of the day; seldom used now.", needs: ["when"],
    plan: (x) => ({ signs: go(x.o.when === "day" ? x.at(x.lord(x.v.asc)) : x.o.when === "night" ? x.v.asc : x.v.asc + 1, 1), years: flat(10) }),
    schools: [S("parashara", "Parashara", "BPHS 46.50-51: by day from the lagna lord's sign, by night from the lagna, in twilight from the 2nd. Its example takes Saturn, not Rahu, for Aquarius, so a sign has one lord here", "lord-direct", { strength: { lords: ["planet"] } })] },
  { id: "sandhya", name: "Sandhya", about: "Ten years a sign from the lagna onward, the twelve making the full 120.",
    plan: (x) => ({ signs: go(x.v.asc, 1), years: flat(10) }), schools: [S("parashara", "Parashara", "BPHS 46.204", "itself")] },
  { id: "panchaka", name: "Pachaka (Panchaka)", about: "Sandhya's ten years shared unequally: the sign itself takes six parts in 31, the next three take three each and the last eight two each.",
    plan: (x) => ({ signs: go(x.v.asc, 1), years: flat(10) }), schools: [S("parashara", "Parashara", "BPHS 46.205-206", "pachaka")] },
  { id: "rashiyanka", name: "Rashiyanka", about: "Starts from the lagna lord's navamsha sign; used when the lagna lord is strong.",
    applies: (x) => { const g = x.lord(x.v.asc), l = x.at(g), home = signLords(l).includes(g), high = isHigh(x.v, g), ok = high || home || natural(g, LORDS[l]) > 0; return { applies: ok, reason: ok ? `the lagna lord is ${high ? "exalted" : home ? "at home" : "with a friend"}` : "the lagna lord is not exalted, at home or with a friend" }; },
    plan: (x) => ({ signs: go(signView(x.c, 9).sign[x.lord(x.v.asc)], 1), years: (s) => wideYears(x.v, s, "sign") }),
    schools: [S("venkateshwar", "Venkateshwar edition", "BPHS old 31.47-48, with the years as Jagannatha Hora counts them", "itself", RAO), S("pathak", "Ganesh Datt Pathak's edition", "the same verses in his edition: from the lagna's own navamsha when the lagna is the stronger", "itself", { ...RAO, plan: (x) => { const d9 = signView(x.c, 9); return { signs: go(strongerSign(x.v, x.v.asc, x.at(x.lord(x.v.asc)), x.r) === x.v.asc ? d9.asc : d9.sign[x.lord(x.v.asc)], 1), years: (s) => wideYears(x.v, s, "sign") }; } })] },
  { id: "rashyamshaka", name: "Rashyamshaka", about: "Each house in turn rules from the sign of its own lord's navamsha, for the years of that navamsha; used when the lagna or its lord is strong.",
    plan: (x) => { const d9 = signView(x.c, 9), seat = TWELVE.map((h) => d9.sign[x.lord((x.v.asc + h) % 12)]), first = houseFrom(seat[0], x.v.asc) - 1; return { signs: go(x.v.asc + first, 1), years: (s) => d9.sign[x.lord(s)] + 1, note: (s) => `house ${houseFrom(s, x.v.asc)}` }; },
    schools: [S("parashara", "Parashara", "BPHS old 31.47-48; years by the navamsha rule of 31.90", "itself", BPHS)] },
  { id: "tara-lagna", name: "Tara lagna (Rashi)", about: "Starts where the Moon's place in its nakshatra falls when that is stretched over the twelve signs from the lagna.",
    plan: (x) => taraPlan(x, fixedYears, true),
    schools: [
      S("parashara", "Parashara", "BPHS 46.188-190: with a balance at birth", "stronger-gait", BPHS), S("jaimini", "Jaimini", "Jaimini 2.4.27: nine years each", "stronger-gait", { ...JAI, plan: (x) => taraPlan(x, flat(9), false) }),
      S("hora", "Jagannatha Hora", "as Jagannatha Hora runs it: nine years each, the lagna's degree left out", "itself", { ...RAO, plan: (x) => taraPlan(x, flat(9), false, x.v.asc * 30 + nakOf(x.c.p.Mo.lon).part * 360) }),
    ] },
  { id: "chaturvidha-uttara", name: "Chaturvidha Uttara", about: "One year for the first sign, two for the next and so on to twelve, 78 in all, from any of four starts.",
    plan: (x) => counted(x, x.v.asc), schools: [
      S("lagna", "Lagna uttara", "BPHS old 31.111-131, from the lagna", "counted"), S("kendra", "Kendra uttara", "the same, from the strongest angle", "counted", { ...RAO, plan: (x) => counted(x, strongest(x, KENDRA.map((k) => (x.v.asc + k) % 12))) }),
      S("trikona", "Trikona uttara", "the same, from the strongest trine", "counted", { ...RAO, plan: (x) => counted(x, trine(x)) }), S("dasha", "Dasha uttara", "the same, from the strongest sign of all", "counted", { ...RAO, plan: (x) => counted(x, strongest(x, TWELVE)) }),
    ] },
  { id: "sudarshana", name: "Sudarshana Chakra", about: "One year a house, counted at once from the lagna, the Moon and the Sun, round and round; the year, month and day are read from all three.",
    plan: (x) => ({ signs: Array.from({ length: 120 }, (_, i) => (x.v.asc + i) % 12), years: flat(1) }), schools: [S("parashara", "Parashara", "BPHS 74.1-20; Rao ch. 31", "itself")] },
];
/** Two runs of six, two signs at a stride, the second from the sign before the first. */
function strides(a: number, dir: number): number[] { return [0, 1, 2, 3, 4, 5].flatMap((k) => mod(a + dir * 2 * k, 12)).concat([0, 1, 2, 3, 4, 5].map((k) => mod(a - 1 + dir * 2 * k, 12))); }
function counted(x: Ctx, a: number): Plan { return { signs: go(a, 1), years: (s) => houseFrom(s, a) }; }
/** Houses counted each to its own Varnada. The verse starts from the stronger lagna and its notes always add the two counts; the older one starts from the weaker, counts from the stronger, and adds by degrees. */
function varnadaHouses(x: Ctx, old: boolean): Plan {
  const a = x.v.asc, h = Math.floor(norm360(x.o.hora!) / 30), lead = strongerSign(x.v, a, h, x.r), from = old ? (lead === a ? h : a) : lead, dir = parity(a), to = varnadas(a * 30 + x.v.ascDeg, norm360(x.o.hora!), old ? "ojha" : "santhanam");
  return { signs: go(from, dir), dir, years: (s) => { const k = houseFrom(s, from) - 1, p = mod(a + k, 12), at = old ? strongerSign(x.v, p, mod(h + k, 12), x.r) : p; return mod(dir * (Math.floor(to[k] / 30) - at), 12) || 12; } };
}

/* ---------- from plans to periods ---------- */
function setting(d: Def, c: Chart, o: SignOptions): { x: Ctx; school: School } | null {
  const school = d.schools.find((s) => s.id === o.school) ?? d.schools[0];
  if (d.needs?.some((n) => o[n] === undefined)) return null;
  const v = signView(c, o.varga ?? school.varga ?? 1, o.nodesHigh ?? school.nodes), r = o.strength ?? school.strength ?? "pvr";
  return { school, x: { c, v, o, r, lord: (s) => signLord(v, s, r), at: (g) => v.sign[g] } };
}
const yearOf = (c: Chart, o: SignOptions) => (o.yearDays ?? c.settings.yearDays) * DAY_MS;
function spans(d: Def, c: Chart, o: SignOptions): SignSpan[] {
  const k = setting(d, c, o), plan = k && (k.school.plan ?? d.plan)(k.x);
  if (!plan) return [];
  const year = yearOf(c, o), twice = (o.rounds ?? k.school.rounds ?? 1) === 2, first = plan.signs.map((s, i) => ({ sign: s, years: plan.years(s, i), round: 1 }));
  const all = twice ? [...first, ...first.map((p) => ({ ...p, years: Math.max(0, (k.school.id === "tribhagi" ? 4 : 12) - p.years), round: 2 }))] : first, wheel = d.id === "sudarshana";
  let t = -(plan.spent ?? 0) * first[0].years;
  return all.map(({ sign, years, round }) => {
    const from = t, note = plan.note?.(sign) ?? (years === 0 ? "no years of its own, so it is passed over" : undefined); t += years;
    return { sign, start: c.ms + from * year, end: c.ms + t * year, level: 1, years, ...(twice ? { round } : {}), ...(wheel ? { moon: mod(sign - k.x.v.asc + k.x.at("Mo"), 12), sun: mod(sign - k.x.v.asc + k.x.at("Su"), 12) } : {}), ...(note ? { note } : {}) };
  });
}
export const SIGN_SYSTEMS: SignSystem[] = DEFS.map((d) => ({
  id: d.id, name: d.name, source: d.schools[0].source, about: d.about, schools: d.schools.map(({ id, name, source, sub }) => ({ id, name, source, sub })), ...(d.needs ? { needs: d.needs } : {}),
  ...(d.applies ? { applies: (c: Chart, o: SignOptions = {}) => d.applies!(setting(d, c, o)!.x) } : {}), periods: (c: Chart, o: SignOptions = {}) => spans(d, c, o),
}));
const defOf = (system: string | { id: string }): Def => { const id = typeof system === "string" ? system : system.id, d = DEFS.find((e) => e.id === id); if (!d) throw new Error(`no sign system called ${id}`); return d; };
export const signSystem = (id: string): SignSystem => SIGN_SYSTEMS[DEFS.indexOf(defOf(id))];

/** The sub-periods of any period, by the school's own rule (or `options.sub`); the same rule holds at every level down to the sixth. */
export function signSubSpans(system: string | { id: string }, c: Chart, span: SignSpan, options: SignOptions = {}): SignSpan[] {
  const d = defOf(system), k = setting(d, c, options);
  if (!k || span.level >= 6) return [];
  const plan = (k.school.plan ?? d.plan)(k.x); if (!plan) return [];
  const parts = SUB[options.sub ?? k.school.sub](k.x, span.sign, plan), total = parts.reduce((t, p) => t + p.w, 0) || 1, long = span.end - span.start;
  let sum = 0;
  return parts.map(({ sign, w }, i) => {
    const start = i ? span.start + (long * sum) / total : span.start; sum += w;
    return { sign, start, end: i === parts.length - 1 ? span.end : span.start + (long * sum) / total, level: span.level + 1, years: (span.years * w) / total,
      ...(span.moon === undefined ? {} : { moon: mod(sign - span.sign + span.moon, 12), sun: mod(sign - span.sign + span.sun!, 12) }) };
  });
}
/** The periods running at an instant, from the longest to `depth` levels down (six at most). Empty outside the system's run. */
export function runningSignsAt(system: string | { id: string }, c: Chart, ms: number, depth = 3, options: SignOptions = {}): SignSpan[] {
  const out: SignSpan[] = []; let level = spans(defOf(system), c, options);
  while (out.length < Math.min(6, depth)) {
    const now = level.find((s) => s.start <= ms && ms < s.end); if (!now) break;
    out.push(now); level = signSubSpans(system, c, now, options);
  }
  return out;
}
