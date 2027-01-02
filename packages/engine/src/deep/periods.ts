/**
 * Every period (dasha) system that runs by planets or by the Moon's star, one uniform way to ask each of them, and Kalachakra in full.
 * Chapter numbers are those of the Santhanam edition of Brihat Parashara Hora (BPHS): 43 longevity, 46 the systems, 51 sub-periods, 66-73 points and rays.
 * JP = Jataka Parijata, BJ = Brihat Jataka. Where a system has no old verse that gives its lengths, `source` says so.
 */
import { diff, mod, norm360, sep } from "../angle.ts";
import { ashtakavarga, BAV_TOTALS } from "../ashtakavarga.ts";
import { aspectsSign, byDay, grahaLon, lordOf, timed, waxing, type Chart } from "../chart.ts";
import { YOGINIS } from "../dashas.ts";
import { SYSTEMS } from "../depth.ts";
import { FIRST_JD, LAST_JD, type Ephemeris } from "../ephemeris.ts";
import { drishti, shadbala, type DayFacts } from "../shadbala.ts";
import { DAY_MS, jdFromMs, msFromJd } from "../time.ts";
import { vargaSign } from "../vargas.ts";
import { compound, EXALT, GRAHAS, houseFrom, isOdd, LORDS, modality, MOOLA, NAK, nakOf, natural, SEVEN, SIGNS, VIM_ORDER, VIM_YEARS, type Dignity, type Graha } from "../zodiac.ts";

/** What `lord` names: a planet id, "As", a Yogini, a sign "0"-"11", a star "0"-"26", or a vowel. */
export type LordKind = "graha" | "lagna" | "yogini" | "sign" | "star" | "vowel";
/** One period. `from` and `to` are its edges in the system's own years since birth (negative before it); `at` is its place in the system's ring, which sub-periods are worked out from. */
export interface Span { lord: string; kind: LordKind; start: number; end: number; from: number; to: number; level: number; at: number; graha?: Graha; note?: string }
/** maha, antara, pratyantara, sukshma, prana, deha. */
export const LEVELS = ["Maha", "Antara", "Pratyantara", "Sukshma", "Prana", "Deha"] as const;

/** Length of a year: days, or a clock in the sky. "solar" is the Sun's own return to a sidereal degree, "solar-tropical" to a tropical one, "lunar" 360 tithis. */
export const YEAR_DAYS = { nakshatra: 324, lunarMean: 354.36706624, savana: 360, tropical: 365.24219, gregorian: 365.2425, julian: 365.25, sidereal: 365.256364 } as const;
export type Year = number | keyof typeof YEAR_DAYS | "solar" | "solar-tropical" | "lunar";
/** Where sub-periods begin: with the lord's own, the next, or the previous one, running on or back. */
export type Order = "own" | "own-back" | "next" | "next-back" | "previous" | "previous-back";
export type Scale = "full" | "half" | "third";

export interface PeriodContext {
  /** Needed for the clocks in the sky and for `measure: "time"`. It must cover the dates: see `skyNeeded`. */
  eph?: Ephemeris;
  /** From dayFacts(). Kala dasha cannot be worked out without it; with it, strength is taken by shadbala. */
  day?: DayFacts | null;
  /** Longitudes a seed may name: Gulika, Mandi and so on. */
  points?: Record<string, number>;
  /** Your own ranking of the planets and the ascendant, used instead of ours. */
  strength?: Partial<Record<Graha | "As", number>>;
  /** First letter of the name in Devanagari, for Panchasvara. */
  letter?: string;
}
export interface PeriodOptions {
  year?: Year;
  /** Whose star starts the count: a planet (the Moon by default), "As", a name in ctx.points, or a longitude. */
  seed?: Graha | "As" | string | number;
  /** Count on to this star from the seed's: 1 janma, 4 kshema, 5 utpanna, 8 adhana (Phaladeepika 22.16). */
  star?: number;
  /** Half gives the 60-year Vimshottari, third the tribhagi of 40 years; the cycle then comes round again. */
  scale?: Scale;
  order?: Order;
  /** The share of the star already spent: by arc, as every program does, or by time (bhayat over bhabhoga), as a panchang gives it. */
  measure?: "arc" | "time";
  /** How many years of life to fill; 120 unless the system ends sooner. */
  years?: number;
  /** One of the system's `schools`. */
  school?: string;
  /** Who is stronger: shadbala (needs ctx.day), or company, dignity, kind of sign and degree, as BPHS 46 ranks Rahu and Saturn. */
  strength?: "shadbala" | "company";
  /** Lengths of life: take only the heaviest cut (the books), every cut in turn, or none. */
  cuts?: "highest" | "all" | "none";
  /** Eight movable significators, with Rahu, as the worked example of BPHS 46.178 counts for Karaka dasha (its default), or the seven this engine names elsewhere. */
  karakas?: 7 | 8;
  kalachakra?: Partial<KalachakraRule>;
}
interface Part { lord: string; years: number; kind?: LordKind; graha?: Graha; note?: string; at?: number }
export type Family = "star" | "lunar day" | "planet" | "longevity" | "day" | "sound" | "star quarter";
export interface PlanetSystem {
  id: string; name: string; family: Family;
  /** Years in one round, or null where it depends on the chart. */
  total: number | null; source: string; about: string; schools?: { id: string; about: string }[];
  applies(c: Chart, ctx?: PeriodContext, o?: PeriodOptions): { applies: boolean | null; why: string };
  periods(c: Chart, ctx?: PeriodContext, o?: PeriodOptions): Span[];
  /** The shares a period is split into; subSpans() turns them into dates. */
  split(span: Span, c: Chart, ctx: PeriodContext, o: PeriodOptions): Part[];
}

// ---------------------------------------------------------------- the clock

interface Clock { ms: (years: number) => number; years: (ms: number) => number }
const SKY = { solar: { rate: 360 / 365.256364, turn: 360 }, "solar-tropical": { rate: 360 / 365.24219, turn: 360 }, lunar: { rate: 360 / 29.530588853, turn: 4320 } };
/** The Julian days the ephemeris must cover (`await eph.cover(...)`) before a sky clock is used; null if none is needed. Beyond the ephemeris the mean rate carries on, which is within two days of the truth. */
export function skyNeeded(c: Chart, o: PeriodOptions = {}): [number, number] | null {
  if (!(typeof o.year === "string" && o.year in SKY)) return null;
  return [Math.max(FIRST_JD + 41, c.jdUT - 121 * 366), Math.min(LAST_JD - 41, c.jdUT + 121 * 366)];
}
function clock(c: Chart, ctx: PeriodContext, o: PeriodOptions): Clock {
  const y = o.year ?? c.settings.yearDays;
  if (typeof y === "number" || y in YEAR_DAYS) {
    const len = (typeof y === "number" ? y : YEAR_DAYS[y as keyof typeof YEAR_DAYS]) * DAY_MS;
    return { ms: (t) => c.ms + t * len, years: (ms) => (ms - c.ms) / len };
  }
  const { rate, turn } = SKY[y as keyof typeof SKY], eph = ctx.eph;
  if (!eph) throw new Error(`The "${y}" year follows the sky and needs ctx.eph`);
  const sun = (jd: number) => grahaLon(eph, "Su", jd, c.settings), born = c.jdUT;
  const angle = y === "lunar" ? (jd: number) => norm360(grahaLon(eph, "Mo", jd, c.settings) - sun(jd)) : y === "solar" ? sun : (jd: number) => sun(jd) + (50.2879 / 3600) * ((jd - born) / 365.25);
  const a0 = angle(born), inside = (jd: number) => jd > FIRST_JD + 41 && jd < LAST_JD - 41;
  return {
    ms: (t) => {
      let jd = born + (t * turn) / rate;
      if (!inside(jd)) return msFromJd(jd);
      for (let i = 0; i < 9; i++) { const e = diff(a0 + t * turn, angle(jd)) / rate; jd += e; if (Math.abs(e) < 1e-9) break; }
      return (jd - 2440587.5) * DAY_MS;
    },
    years: (ms) => { const jd = jdFromMs(ms), t = ((jd - born) * rate) / turn; return inside(jd) ? t + diff(angle(jd), a0 + t * turn) / turn : t; },
  };
}
/** Lays periods end to end. The first began `spent` years before birth. */
function lay(c: Chart, ctx: PeriodContext, o: PeriodOptions, spent: number, next: (k: number) => Part | null): Span[] {
  const k = clock(c, ctx, o), life = o.years ?? 120, out: Span[] = [];
  let y = 0 - spent, start = k.ms(y);
  for (let i = 0; i < 2000 && y < life - 1e-9; i++) {
    const p = next(i);
    if (!p) break;
    if (p.years <= 1e-12) continue;
    const to = y + p.years, end = k.ms(to), { years: _, ...rest } = p;
    out.push({ kind: "graha", at: i, ...rest, start, end, from: y, to, level: 1 });
    y = to; start = end;
  }
  return out;
}
/** The periods inside a period, one level down. */
export function subSpans(system: PlanetSystem, span: Span, c: Chart, ctx: PeriodContext = {}, o: PeriodOptions = {}): Span[] {
  if (span.level >= LEVELS.length) return [];
  const parts = system.split(span, c, ctx, o).filter((p) => p.years > 1e-12), sum = parts.reduce((a, p) => a + p.years, 0), k = clock(c, ctx, o), len = span.to - span.from;
  let y = span.from, start = span.start;
  return parts.map((p, i) => {
    const last = i === parts.length - 1, to = last ? span.to : y + (len * p.years) / sum, end = last ? span.end : k.ms(to), { years: _, ...rest } = p;
    const s: Span = { kind: "graha", at: i, ...rest, start, end, from: y, to, level: span.level + 1 };
    y = to; start = end;
    return s;
  });
}
/** The chain running at an instant, from `spans` down to `depth` levels below the top: [maha, antara, ...]. */
export function runningAt(system: PlanetSystem, spans: Span[], ms: number, depth: number, c: Chart, ctx: PeriodContext = {}, o: PeriodOptions = {}): Span[] {
  const out: Span[] = [];
  for (let list = spans; out.length < depth; list = subSpans(system, out[out.length - 1], c, ctx, o)) {
    const hit = list.find((p) => ms >= p.start && ms < p.end);
    if (!hit) break;
    out.push(hit);
  }
  return out;
}
/** The instant a period begins, for casting the chart of its entry: `path` names the lords from the top, such as ["Ve", "Su"]. The first one that has not ended by `after` (birth, if left out) is taken; null if there is none. */
export function periodEntry(system: PlanetSystem, path: string[], c: Chart, ctx: PeriodContext = {}, o: PeriodOptions = {}, after = c.ms): number | null {
  const find = (list: Span[], i: number): number | null => {
    for (const s of list) if (s.lord === path[i] && s.end > after) {
      const hit = i === path.length - 1 ? s.start : find(subSpans(system, s, c, ctx, o), i + 1);
      if (hit !== null) return hit;
    }
    return null;
  };
  return path.length ? find(system.periods(c, ctx, o), 0) : null;
}

// ---------------------------------------------------------------- rings of lords

/** A ring turned so that it starts where the order of sub-periods says. */
function turn(ring: Part[], i: number, order: Order = "own"): Part[] {
  const n = ring.length, step = order.endsWith("back") ? -1 : 1, from = i + (order.startsWith("next") ? 1 : order.startsWith("previous") ? -1 : 0);
  return ring.map((_, k) => { const at = mod(from + step * k, n); return { ...ring[at], at }; });
}
const SCALES: Record<Scale, number> = { full: 1, half: 1 / 2, third: 1 / 3 };
const ring = (c: Chart, ctx: PeriodContext, o: PeriodOptions, parts: Part[], first: number, share: number) => {
  const k = SCALES[o.scale ?? "full"], n = parts.length;
  return lay(c, ctx, o, share * parts[first].years * k, (i) => { const at = (first + i) % n, p = parts[at]; return { ...p, years: p.years * k, at }; });
};
const grahas = (rows: readonly (readonly [Graha, number])[]): Part[] => rows.map(([lord, years]) => ({ lord, years }));
const VIM = grahas(VIM_ORDER.map((g) => [g, VIM_YEARS[g]] as const));
const YOG: Part[] = YOGINIS.map(([lord, graha, years]) => ({ lord, years, kind: "yogini", graha }));
const ASHT = grahas([["Su", 6], ["Mo", 15], ["Ma", 8], ["Me", 17], ["Sa", 10], ["Ju", 19], ["Ra", 12], ["Ve", 21]]);
const SIXTY = grahas([["Ju", 10], ["Su", 10], ["Ma", 10], ["Mo", 6], ["Me", 6], ["Ve", 6], ["Sa", 6], ["Ra", 6]]);
const WEEK: Graha[] = ["Su", "Mo", "Ma", "Me", "Ju", "Ve", "Sa"];

/** Share of a moving angle's present part (star, tithi, yoga...) that is spent: by arc, or by time. */
function spentShare(c: Chart, ctx: PeriodContext, o: PeriodOptions, angle: (at: (g: Graha) => number) => number, width: number): { index: number; part: number } {
  const x = norm360(angle((g) => c.p[g].lon)) / width, index = Math.floor(x + 1e-12), arc = Math.max(0, x - index);
  if (o.measure !== "time") return { index, part: arc };
  const eph = ctx.eph;
  if (!eph) throw new Error('measure: "time" needs ctx.eph');
  const f = (jd: number) => angle((g) => grahaLon(eph, g, jd, c.settings)), rate = diff(f(c.jdUT + 0.02), f(c.jdUT - 0.02)) / 0.04;
  const edge = (target: number, guess: number) => { let t = guess; for (let i = 0; i < 12; i++) { const e = diff(target, f(t)) / rate; t += e; if (Math.abs(e) < 1e-8) break; } return t; };
  const a = edge(index * width, c.jdUT - (arc * width) / rate), b = edge((index + 1) * width, c.jdUT + ((1 - arc) * width) / rate);
  return { index, part: (c.jdUT - a) / (b - a) };
}
/** The seed's longitude, moved on by `star` - 1 stars. With time as the measure it is the longitude that holds the same share of the star. */
function seedLon(c: Chart, ctx: PeriodContext, o: PeriodOptions): number {
  const s = o.seed ?? "Mo", on = ((o.star ?? 1) - 1) * NAK;
  if (typeof s === "number") return norm360(s + on);
  if (s === "As") return norm360(c.asc + on);
  if (s in c.p) {
    if (o.measure !== "time") return norm360(c.p[s as Graha].lon + on);
    const { index, part } = spentShare(c, ctx, o, (at) => at(s as Graha), NAK);
    return norm360((index + part) * NAK + on);
  }
  const x = ctx.points?.[s];
  if (x === undefined) throw new Error(`No longitude is given for the seed "${s}"`);
  return norm360(x + on);
}
/** Twenty-eight stars: Abhijit takes the last quarter of Uttara Ashadha and the first fifteenth of Shravana (BPHS 46.17-20). */
export const EDGE_STARS = [...Array.from({ length: 21 }, (_, i) => i * NAK), 20 * NAK + 10, 21 * NAK + NAK / 15, ...Array.from({ length: 5 }, (_, i) => (22 + i) * NAK)];
function among28(lon: number): { index: number; part: number } {
  const x = norm360(lon), i = EDGE_STARS.findIndex((_, k) => x < (EDGE_STARS[k + 1] ?? 360));
  return { index: i, part: (x - EDGE_STARS[i]) / ((EDGE_STARS[i + 1] ?? 360) - EDGE_STARS[i]) };
}
/** Stars handed out in groups of three and four, each star taking an equal share of its lord's years. */
function grouped(c: Chart, ctx: PeriodContext, o: PeriodOptions, parts: Part[], from: number, counts: [number, number]) {
  const { index, part } = among28(seedLon(c, ctx, o));
  let k = mod(index - from, 28), i = 0;
  while (k >= counts[i % 2]) k -= counts[i++ % 2];
  return ring(c, ctx, o, parts, i, (k + part) / counts[i % 2]);
}
const yes = (why: string) => () => ({ applies: true, why });
const starRing = (parts: Part[], first: (star: number) => number) => ({
  periods: (c: Chart, ctx: PeriodContext = {}, o: PeriodOptions = {}) => { const { index, part } = nakOf(seedLon(c, ctx, o)); return ring(c, ctx, o, parts, mod(first(index), parts.length), part); },
  split: (s: Span, _c: Chart, _x: PeriodContext, o: PeriodOptions) => turn(parts, s.at, o.order),
});
const phaseRing = (parts: Part[], angle: (at: (g: Graha) => number) => number, width: number, first: (i: number) => number) => ({
  periods: (c: Chart, ctx: PeriodContext = {}, o: PeriodOptions = {}) => { const { index, part } = spentShare(c, ctx, o, angle, width); return ring(c, ctx, o, parts, mod(first(index), parts.length), part); },
  split: (s: Span, _c: Chart, _x: PeriodContext, o: PeriodOptions) => turn(parts, s.at, o.order),
});
const elongation = (at: (g: Graha) => number) => at("Mo") - at("Su"), yogaSum = (at: (g: Graha) => number) => at("Mo") + at("Su");
/** Lords of the lunar days: Sun to Saturn with Rahu eighth, round again from the ninth; the full Moon is Saturn's and the new Moon Rahu's. Index 0-29. */
export const tithiLord = (t: number): Graha => (t === 29 ? "Ra" : ([...WEEK, "Ra"] as Graha[])[(t % 15) % 8]);

// ---------------------------------------------------------------- strength, houses, significators

const DIGNITY: Dignity[] = ["debilitated", "great-enemy", "enemy", "neutral", "friend", "great-friend", "own", "moolatrikona", "exalted"];
type Body = Graha | "As";
const EIGHT: Body[] = ["As", ...SEVEN];
/** The ascendant's own strength (bhava bala, BPHS 27): its lord's shadbala, the strength of its kind of sign in the east, and the looks it receives, in rupas. */
function lagnaRupas(c: Chart, sb: ReturnType<typeof shadbala>): number {
  const s = c.ascSign, d = c.asc % 30, human = [2, 5, 6, 10].includes(s) || (s === 8 && d < 15), insect = s === 7, direct = human ? 60 : insect ? 0 : 30;
  let looks = 0;
  for (const g of SEVEN) { const v = drishti(g, norm360(c.asc - c.p[g].lon)), good = g === "Ju" || g === "Me" || g === "Ve" || (g === "Mo" && waxing(c)); looks += g === "Ju" || g === "Me" ? v : ((good ? 1 : -1) * v) / 4; }
  return (sb[LORDS[s]].total + direct + looks) / 60;
}
const held = (c: Chart, s: number) => GRAHAS.filter((g) => c.signs[g] === s).length;
/** Signs compared as BPHS 46.159-166 compares two lords: more planets, the better placed lord, dual over fixed over movable, the further degree. */
const signWeight = (c: Chart, s: number) => held(c, s) * 1e6 + DIGNITY.indexOf(c.p[LORDS[s]].dignity) * 1e4 + modality(s) * 1e2 + c.p[LORDS[s]].deg;
/** A weight for each planet and the ascendant; the heavier goes first. */
function weights(c: Chart, ctx: PeriodContext, o: PeriodOptions, nodes: boolean): (b: Body) => number {
  if (ctx.strength) return (b) => ctx.strength![b] ?? 0;
  const way = o.strength ?? (!nodes && ctx.day ? "shadbala" : "company");
  if (way === "shadbala") {
    if (!ctx.day) throw new Error('strength: "shadbala" needs ctx.day');
    const sb = shadbala(c, ctx.day), as = lagnaRupas(c, sb);
    // A node has no shadbala of its own; it borrows that of the lord of its sign.
    return (b) => (b === "As" ? as : sb[b === "Ra" || b === "Ke" ? LORDS[c.signs[b]] : b].rupas);
  }
  return (b) => (b === "As" ? signWeight(c, c.ascSign) : (held(c, c.signs[b]) - 1) * 1e6 + DIGNITY.indexOf(c.p[b].dignity) * 1e4 + modality(c.signs[b]) * 1e2 + c.p[b].deg);
}
const signAt = (c: Chart, b: Body) => (b === "As" ? c.ascSign : c.signs[b]);
/** Bodies in the kendras, panapharas and apoklimas of a sign, the stronger first within each group. */
function byAngles(c: Chart, from: number, bodies: Body[], w: (b: Body) => number, groups = [0, 1, 2]): Body[] {
  return groups.flatMap((k) => bodies.filter((b) => mod(signAt(c, b) - from, 3) === k).sort((a, b) => w(b) - w(a)));
}
/** The strongest of the ascendant, the Sun and the Moon. */
const leader = (w: (b: Body) => number): Body => (["As", "Su", "Mo"] as Body[]).reduce((a, b) => (w(b) > w(a) ? b : a));
const body = (b: Body, years: number, at?: number): Part => ({ lord: b, years, kind: b === "As" ? "lagna" : "graha", at });
/** Movable significators, highest degree first; Rahu's degree is counted from the end of his sign. */
function movable(c: Chart, n: 7 | 8 = 7): Graha[] {
  const deg = (g: Graha) => (g === "Ra" ? 30 - c.p.Ra.deg : c.p[g].deg);
  return GRAHAS.slice(0, n).sort((a, b) => deg(b) - deg(a));
}
/** +1 for an exalted planet, -1 for a fallen one: Sanjay Rath's amendment to a count of signs. Books place Rahu's exaltation in Taurus or in Gemini, and his school honours both. */
const HIGH = { ...Object.fromEntries(SEVEN.map((g) => [g, [EXALT[g][0]]])), Ra: [1, 2], Ke: [7, 8] } as Record<Graha, number[]>;
const lift = (c: Chart, g: Graha) => (HIGH[g].includes(c.signs[g]) ? 1 : HIGH[g].includes((c.signs[g] + 6) % 12) ? -1 : 0);
const FORWARD = [0, 1, 2, 6, 7, 8];

// ---------------------------------------------------------------- lengths of life given by the planets

export type AyusKind = "pinda" | "nisarga" | "amsha" | "jeeva" | "rekha" | "shodhya";
/** What one giver adds: the first sum, what it is multiplied by, each cut that applies (as a share lost), and the years left. */
export interface AyusShare { giver: Body; base: number; times: number; cuts: { why: string; lost: number }[]; years: number }
const FULL: Partial<Record<AyusKind, number[]>> = { pinda: [19, 25, 15, 12, 15, 21, 20], nisarga: [20, 1, 2, 9, 18, 20, 50], jeeva: Array(7).fill((120 + 5 / 365.25) / 7) };
/** Years for a sign that holds 0-8 points: days for the first five (BPHS 71.1-4). */
const REKHA = [2 / 360, 1.5 / 360, 1 / 360, 0.5 / 360, 7.5 / 360, 2, 4, 6, 8];
/** Houses that give the ascendant a point, from the Sun to Saturn and from itself (BPHS 66); 49 in all. */
const LAGNA_POINTS: [Body, string][] = [["Su", "3 4 6 10 11 12"], ["Mo", "3 6 10 11 12"], ["Ma", "1 3 6 10 11"], ["Me", "1 2 4 6 8 10 11"], ["Ju", "1 2 4 5 6 7 9 10 11"], ["Ve", "1 2 3 4 5 8 9"], ["Sa", "1 3 4 6 10 11"], ["As", "3 6 10 11"]];
const malefic = (g: Graha) => g === "Su" || g === "Ma" || g === "Sa";
/**
 * Longevity by givers. Pinda: a fixed sum at deepest exaltation, half at deepest fall, in proportion between (BPHS 43.4-8, BJ 7.1). Nisarga: the same way from the natural ages (BPHS 43.16-17).
 * Amsha: one year for each navamsa since Aries, twelves cast out (BPHS 43.18-19, Phaladeepika 22.18), tripled if exalted or retrograde, doubled in own sign, navamsa or drekkana or vargottama, only the higher (BJ 7.11).
 * Jeeva: Jivasharman's equal sevenths (Phaladeepika 22.25). Rekha: years by the points in each sign, halved (BPHS 71). Shodhya: the reduced product by 7 and 27, in years of 324 days (Ashtakavarga school, verses 14-23).
 */
export function ayurdaya(c: Chart, kind: AyusKind, ctx: PeriodContext = {}, o: PeriodOptions = {}): AyusShare[] {
  const w = weights(c, ctx, o, false), av = kind === "rekha" || kind === "shodhya" ? ashtakavarga(c) : null, rekha = (row: number[]) => row.reduce((s, v) => s + REKHA[v], 0) / 2;
  const shares = SEVEN.map((g, i): AyusShare => {
    const p = c.p[g], arc = sep(p.lon, EXALT[g][0] * 30 + EXALT[g][1]), own = (s: number) => LORDS[s] === g;
    let base = 0, times = 1;
    if (kind === "rekha") base = rekha(av!.bav[g]);
    else if (kind === "shodhya") { const n = (av!.pinda[g] * 7) / 27, r = n % 54; base = ((r > 27 ? 54 - r : r) * 324) / 365; }
    else if (kind === "amsha") {
      base = (p.lon / (10 / 3)) % 12;
      times = p.retro || p.sign === EXALT[g][0] ? 3 : own(p.sign) || own(p.navamsa) || own(vargaSign(3, p.lon)) || p.vargottama ? 2 : 1;
    } else base = FULL[kind]![i] * (1 - arc / 360);
    const cuts: AyusShare["cuts"] = [], cut = (why: string, lost: number) => { if (lost > 0) cuts.push({ why, lost }); };
    if (kind !== "rekha") { // the points already carry a planet's standing
      if (p.combust && g !== "Ve" && g !== "Sa") cut("lost in the Sun's light", 1 / 2);
      if ((kind === "amsha" || kind === "shodhya") && p.sign === (EXALT[g][0] + 6) % 12) cut("fallen", 1 / 2);
      if (!own(p.sign) && natural(g, LORDS[p.sign]) < 0 && g !== "Ma" && !p.retro) cut("in an enemy's sign", 1 / 3);
      // Of several planets in one house of the visible half only the strongest loses.
      if (p.bhava >= 7 && !SEVEN.some((x) => x !== g && c.p[x].bhava === p.bhava && w(x) > w(g))) cut("in the visible half", 1 / (13 - p.bhava) / (malefic(g) ? 1 : 2));
      if (p.house === 1 && malefic(g) && kind !== "shodhya") cut("a harsh planet rising", (c.asc / 360) * (SEVEN.some((x) => ["Ju", "Ve", "Me"].includes(x) && aspectsSign(c, x, c.ascSign)) ? 1 / 2 : 1));
      if (kind === "shodhya" && SEVEN.some((x) => x !== g && c.signs[x] === p.sign)) cut("shares its house", 1 / 2);
    }
    const way = o.cuts ?? "highest", kept = way === "none" ? 1 : way === "all" ? cuts.reduce((k, x) => k * (1 - x.lost), 1) : 1 - Math.max(0, ...cuts.map((x) => x.lost));
    return { giver: g, base, times, cuts, years: base * times * kept };
  });
  // The ascendant gives a year a sign, or a year a navamsa where the lord of the rising navamsa is the stronger (BPHS 43.14-15); in Amsha always by navamsas.
  const byNavamsa = (c.asc / (10 / 3)) % 12, nav = kind === "amsha" || (kind !== "shodhya" && w(LORDS[vargaSign(9, c.asc)]) > w(LORDS[c.ascSign]));
  const row = Array(12).fill(0) as number[];
  for (const [b, hs] of LAGNA_POINTS) for (const h of hs.split(" ")) row[(signAt(c, b) + +h - 1) % 12]++;
  const as = kind === "rekha" ? rekha(row) : nav ? byNavamsa : c.asc / 30;
  return [{ giver: "As", base: as, times: 1, cuts: [], years: as }, ...shares];
}
/** Sub-periods by ripening (pachaka): the lord 1, a planet with it 1/2, in its 5th and 9th 1/3, in its 7th 1/7, in its 4th and 8th 1/4; the strongest in each house speaks for it (BPHS 51.13-16, BJ 8.3). `all` counts every planet there instead. */
export function ripening(c: Chart, lord: Body, bodies: Body[], w: (b: Body) => number, all = false): { lord: Body; share: number }[] {
  const at = (...hs: number[]) => hs.flatMap((h) => { const in_ = bodies.filter((b) => b !== lord && houseFrom(signAt(c, b), signAt(c, lord)) === h).sort((a, b) => w(b) - w(a)); return all ? in_ : in_.slice(0, 1); }).sort((a, b) => w(b) - w(a));
  return [{ lord, share: 1 }, ...([[[1], 1 / 2], [[5, 9], 1 / 3], [[7], 1 / 7], [[4, 8], 1 / 4]] as [number[], number][]).flatMap(([hs, share]) => at(...hs).map((b) => ({ lord: b, share })))];
}
const ripened = (s: Span, c: Chart, ctx: PeriodContext, o: PeriodOptions, bodies = EIGHT): Part[] => ripening(c, s.lord as Body, bodies, weights(c, ctx, o, false), o.school === "every-planet").map((x) => body(x.lord, x.share));
/** The order of these dashas: the strongest of ascendant, Sun and Moon, then the planets in its kendras, panapharas and apoklimas; equals by length, then by who rose first after the Sun (BJ 8.1-2, Phaladeepika 22.27). */
function ayusOrder(c: Chart, ctx: PeriodContext, o: PeriodOptions, shares: AyusShare[]): AyusShare[] {
  const w = weights(c, ctx, o, false), first = leader(w), of = (b: Body) => shares.find((x) => x.giver === b)!, risen = (b: Body) => (b === "As" ? 0 : norm360(c.p.Su.lon - c.p[b].lon));
  const weigh = (b: Body) => w(b) + of(b).years * 1e-6 - risen(b) * 1e-10;
  return [first, ...byAngles(c, signAt(c, first), EIGHT.filter((b) => b !== first), weigh)].map(of);
}
const ayusSystem = (kinds: Record<string, AyusKind>, first: string) => ({
  periods: (c: Chart, ctx: PeriodContext = {}, o: PeriodOptions = {}) => {
    const list = ayusOrder(c, ctx, o, ayurdaya(c, kinds[o.school ?? first] ?? kinds[first], ctx, o));
    return lay(c, ctx, { ...o, years: o.years ?? Infinity }, 0, (i) => (list[i] ? body(list[i].giver, list[i].years) : null));
  },
  split: ripened,
});
const ayusApplies = (b: Body, what: string) => (c: Chart, ctx: PeriodContext = {}, o: PeriodOptions = {}) => {
  const f = leader(weights(c, ctx, o, false)), n = { As: "ascendant", Su: "Sun", Mo: "Moon" } as Record<string, string>;
  return { applies: timed(c) ? f === b : null, why: timed(c) ? `${what}; here the ${n[f]} is the strongest of the three` : "needs a birth time" };
};
/** Rays (rashmi) of the seven planets: a full number at deepest exaltation, none at deepest fall, then tripled, doubled or cut by the sign, and none to Mars, Mercury and Jupiter lost in the Sun's light (BPHS 73.1-7). */
const RAYS = [10, 9, 5, 5, 7, 8, 5];
export function rays(c: Chart): Record<string, { base: number; rays: number }> {
  const by: Record<Dignity, number> = { exalted: 3, moolatrikona: 2, own: 3 / 2, "great-friend": 4 / 3, friend: 6 / 5, neutral: 1, enemy: 1 / 2, "great-enemy": 2 / 5, debilitated: 1 };
  return Object.fromEntries(SEVEN.map((g, i) => {
    const p = c.p[g], base = RAYS[i] * (1 - sep(p.lon, EXALT[g][0] * 30 + EXALT[g][1]) / 180), lord = LORDS[p.sign];
    // A fallen planet is still judged by the friendship of its host.
    const d: Dignity = p.dignity === "debilitated" ? (["great-enemy", "enemy", "neutral", "friend", "great-friend"] as const)[compound(g, lord, c.signs) + 2] : p.dignity;
    return [g, { base, rays: p.combust && (g === "Ma" || g === "Me" || g === "Ju") ? 0 : base * by[d] }];
  }));
}

// ---------------------------------------------------------------- Kalachakra

/** Years of the signs, Aries to Pisces: those of their lords (BPHS 46.84, Phaladeepika 22.4). */
export const KALA_YEARS = [7, 16, 9, 21, 5, 9, 16, 7, 10, 4, 4, 10];
/** The order the nine signs of each quarter are read from, laid out as one wheel of 24 steps: once round forwards, then back in the crooked order of verses 60-69. Quarter k takes nine steps from 9k; the wheel closes every eight quarters. */
const WHEEL = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 7, 6, 5, 3, 4, 2, 1, 0, 11, 10, 9, 8];
const LEAPS: Record<number, string> = { 11: "simhavalokana, the lion's look back", 14: "manduki, the frog's leap", 15: "markati, the monkey's step back", 16: "manduki, the frog's leap", 23: "simhavalokana, the lion's look back" };
export interface KalachakraRule {
  /** "nine": the nine signs of the birth quarter run as the great periods (BPHS 46.90-93). "amsha": each great period is one quarter's own sign, and its nine signs are the sub-periods (Phaladeepika 22.10, JP 17, second view). */
  read: "nine" | "amsha";
  /** The part of life spent in this round: out of the whole paramayus (BPHS), or only out of the first sign's years. */
  start: "paramayus" | "first";
  /** What follows when the nine are done: the next quarter of the zodiac, the same again, the next quarter of the same star, or straight on round the wheel in the same direction. */
  after: "next" | "same" | "star" | "wheel";
  /** Sub-periods: the same nine from the period's own sign, or the n-th period running the n-th quarter onward round the wheel. */
  sub: "own" | "progress";
}
/** Named readings, checked against PyJHora's five. */
export const KALA_SCHOOLS: Record<string, KalachakraRule & { about: string }> = {
  parashara: { read: "nine", start: "paramayus", after: "next", sub: "own", about: "Parashara: the quarter's nine signs, with the share of the paramayus already spent taken off, then the next quarter" },
  repeat: { read: "nine", start: "paramayus", after: "same", sub: "own", about: "as Parashara, but the birth quarter's nine come round again, as the worked table of one BPHS edition has it" },
  raghava: { read: "amsha", start: "paramayus", after: "next", sub: "own", about: "Raghava Bhatta and the South: one sign for each quarter, its nine signs as sub-periods" },
  raman: { read: "nine", start: "first", after: "next", sub: "own", about: "B. V. Raman: always begins with the quarter's first sign, in proportion" },
  rath: { read: "nine", start: "first", after: "wheel", sub: "progress", about: "P. V. R. Narasimha Rao and Sanjay Rath: begins with the first sign; sub-periods move on a quarter with each period" },
  singh: { read: "nine", start: "paramayus", after: "same", sub: "progress", about: "S. M. Singh: the nine come round again; sub-periods move on a quarter with each period" },
};
export interface KalachakraPada { star: number; pada: number; savya: boolean; /** The sign the quarter belongs to (amsha). */ amsha: number; signs: number[]; years: number[]; paramayus: number; deha: number; jiva: number; gatis: (string | null)[] }
const stepAt = (savya: boolean, k: number, i: number) => (9 * k + (savya ? i : 8 - i)) % 24;
const nine = (savya: boolean, k: number) => Array.from({ length: 9 }, (_, i) => WHEEL[stepAt(savya, k, i)]);
/** The name of the leap between two steps, if they are neighbours on the wheel. */
const leap = (savya: boolean, a: number, b: number): string | null => { const [p, q] = savya ? [a, b] : [b, a]; return (p + 1) % 24 === q ? (LEAPS[p] ?? null) : null; };
/** One quarter of a star, 0-107. Savya and apasavya stars alternate in threes from Ashwini; savya quarters take the signs from Aries on, apasavya ones from Scorpio back (BPHS 46.57-81, Phaladeepika 22.1-9). */
export function kalachakraPada(quarter: number): KalachakraPada {
  const savya = isSavya(quarter), amsha = amshaOf(quarter), signs = nine(savya, amsha), years = signs.map((s) => KALA_YEARS[s]);
  return {
    star: Math.floor(quarter / 4), pada: (quarter % 4) + 1, savya, amsha, signs, years, paramayus: years.reduce((a, b) => a + b, 0), deha: signs[savya ? 0 : 8], jiva: signs[savya ? 8 : 0],
    gatis: signs.map((_, i) => (i ? leap(savya, stepAt(savya, amsha, i - 1), stepAt(savya, amsha, i)) : null)),
  };
}
/** All 108 quarters. */
export const kalachakraTable = (): KalachakraPada[] => Array.from({ length: 108 }, (_, q) => kalachakraPada(q));
const kalaRule = (o: PeriodOptions): KalachakraRule => ({ ...(KALA_SCHOOLS[o.school ?? "parashara"] ?? KALA_SCHOOLS.parashara), ...o.kalachakra });
const isSavya = (q: number) => Math.floor(q / 12) % 2 === 0, amshaOf = (q: number) => (isSavya(q) ? q % 12 : mod(7 - (q % 12), 12));
function kalaNext(q: number, after: KalachakraRule["after"]): number {
  if (after === "same") return q;
  if (after === "next") return (q + 1) % 108;
  if (after === "star") return q - (q % 4) + ((q + 1) % 4);
  // The wheel closes every eight quarters, so the one that follows the eighth is written as the first.
  const k = amshaOf(q) % 8;
  return q - (q % 12) + (isSavya(q) ? (k + 1) % 8 : 7 - ((k + 7) % 8));
}
// `at` packs the quarter and the step in it (9 = the quarter as a whole).
const kalaPart = (q: number, i: number, before?: number): Part => {
  const savya = isSavya(q), k = amshaOf(q), s = i === 9 ? k : WHEEL[stepAt(savya, k, i)], note = before === undefined || i === 9 ? null : leap(savya, before, stepAt(savya, k, i));
  return { lord: String(s), years: KALA_YEARS[s], kind: "sign", graha: LORDS[s], at: q * 10 + i, ...(note ? { note } : {}) };
};
const kalachakra = {
  periods(c: Chart, ctx: PeriodContext = {}, o: PeriodOptions = {}) {
    const r = kalaRule(o), x = seedLon(c, ctx, o) / (10 / 3), share = Math.max(0, x - Math.floor(x + 1e-12)), p = kalachakraPada(Math.floor(x + 1e-12) % 108);
    let q = Math.floor(x + 1e-12) % 108, i = 0, spent: number, before: number | undefined;
    if (r.read === "amsha") return lay(c, ctx, o, share * KALA_YEARS[p.amsha], (n) => { if (n) q = kalaNext(q, r.after); return kalaPart(q, 9); });
    if (r.start === "first") spent = share * p.years[0];
    else { spent = share * p.paramayus; while (spent >= p.years[i]) spent -= p.years[i++]; }
    return lay(c, ctx, o, spent, (n) => {
      if (n && ++i === 9) { i = 0; const was = isSavya(q); q = kalaNext(q, r.after); if (was !== isSavya(q)) before = undefined; }
      const part = kalaPart(q, i, before);
      before = stepAt(isSavya(q), amshaOf(q), i);
      return part;
    });
  },
  split(s: Span, _c: Chart, _x: PeriodContext, o: PeriodOptions): Part[] {
    const r = kalaRule(o);
    let q = Math.floor(s.at / 10), i = s.at % 10;
    if (i === 9) i = 0;
    else if (r.sub === "progress") { for (let n = i; n > 0; n--) q = kalaNext(q, "wheel"); i = 0; }
    return Array.from({ length: 9 }, (_, n) => { const j = (i + n) % 9; return kalaPart(q, j, n && j ? stepAt(isSavya(q), amshaOf(q), j - 1) : undefined); });
  },
};

// ---------------------------------------------------------------- the other planet systems

/** Planets from the 4th house on, the more advanced first within a sign; each is paired with the next house from the ascendant and runs as many years as it has signs to go to it, one more if exalted, one less if fallen. */
function buddhi(c: Chart): { lord: Graha; years: number }[] {
  const list = Array.from({ length: 12 }, (_, h) => GRAHAS.filter((g) => c.signs[g] === (c.ascSign + 3 + h) % 12).sort((a, b) => c.p[b].deg - c.p[a].deg)).flat();
  return list.map((g, i) => ({ lord: g, years: (mod(c.ascSign + i - c.signs[g], 12) || 12) + lift(c, g) }));
}
/** Years of Mula dasha: Vimshottari years less the signs from the planet to its moolatrikona, one more if exalted and one less if fallen; what is left over is paid in the second round. A count that comes to nothing keeps one year, as PyJHora has it; no verse speaks of it. */
const MULA_SIGN: Record<Graha, number> = { ...(Object.fromEntries(Object.entries(MOOLA).map(([g, v]) => [g, v![0]])) as Record<Graha, number>), Ra: 10, Ke: 7 };
const mulaYears = (c: Chart, g: Graha) => Math.abs(VIM_YEARS[g] - (mod(MULA_SIGN[g] - c.signs[g], 12) || 12) + lift(c, g)) || 1;
/** Two rounds: the first lengths, then what each has left of `whole`. */
const twoRounds = (list: { lord: Graha; years: number }[], whole: (g: Graha) => number): Part[] => [...list.map((x, i) => ({ ...x, at: i })), ...list.map((x, i) => ({ lord: x.lord, years: Math.max(0, whole(x.lord) - x.years), at: i }))];
/** Signs from a planet to its own sign, the longer count where it owns two (BPHS 46.175-177). */
function toOwnSign(c: Chart, g: Graha, step: 1 | -1, rath: boolean): number {
  const own = g === "Ra" ? [10] : g === "Ke" ? [7] : LORDS.flatMap((l, s) => (l === g ? [s] : []));
  const n = Math.max(...own.map((s) => mod(step * (s - c.signs[g]), 12) || 12));
  return rath ? n + lift(c, g) || 12 : n;
}
function kendradi(c: Chart, ctx: PeriodContext, o: PeriodOptions): Part[] {
  const w = weights(c, ctx, o, true), rath = o.school === "rath", seventh = (c.ascSign + 6) % 12, ak = o.school === "lagna" ? null : movable(c, rath ? 8 : (o.karakas ?? 7))[0];
  const s = ak ? c.signs[ak] : signWeight(c, seventh) > signWeight(c, c.ascSign) ? seventh : c.ascSign, odd = isOdd(s);
  const list = byAngles(c, s, GRAHAS.filter((g) => g !== ak && !(rath && g === "Ke")), w, odd || rath ? [0, 1, 2] : [0, 2, 1]) as Graha[];
  return [...(ak ? [ak] : []), ...list].map((g, i) => body(g, toOwnSign(c, g, (rath ? FORWARD.includes(c.signs[g]) : odd) ? 1 : -1, rath), i));
}
/** Nine equal parts: the lord's own, then the planets in its kendras, panapharas and apoklimas, the stronger first (BPHS 51.3-4). */
const equalNinths = (s: Span, c: Chart, ctx: PeriodContext, o: PeriodOptions): Part[] => [s.lord as Graha, ...byAngles(c, c.signs[s.lord as Graha], GRAHAS.filter((g) => g !== s.lord), weights(c, ctx, o, true))].map((g, i) => body(g, 1, i));

const TARAS = ["Janma", "Sampat", "Vipat", "Kshema", "Pratyari", "Sadhaka", "Vadha", "Maitra", "Ati-maitra"];
const TARA_RING: Record<string, Graha[]> = { parashara: ["Su", "Mo", "Ma", "Ra", "Ju", "Sa", "Me", "Ke", "Ve"], rath: ["Ve", "Mo", "Ke", "Sa", "Ju", "Me", "Ra", "Ma", "Su"] };
const taraRing = (o: PeriodOptions): Part[] => (TARA_RING[o.school ?? "parashara"] ?? TARA_RING.parashara).map((g, i) => ({ lord: g, years: VIM_YEARS[g], note: TARAS[i] }));
const inKendra = (c: Chart) => GRAHAS.filter((g) => c.p[g].house % 3 === 1);

const VOWELS = ["a", "i", "u", "e", "o"];
/** The five columns of letters under the vowels (BPHS 46.191-193); the three nasals no name begins with stand for g, j and d. */
const COLUMN: Record<string, number> = { ...Object.fromEntries([..."कखगघचछजझटठडढतथदधनपफबभमयरलवशषसह"].map((x, i) => [x, i % 5])), ङ: 2, ञ: 1, ण: 0, अ: 0, आ: 0, इ: 1, ई: 1, उ: 2, ऊ: 2, ए: 3, ऐ: 3, ओ: 4, औ: 4 };
/** First letters of the 108 quarters, four to a star, as every panchang prints them. */
const LETTERS = "चचचल लललल अइउए ओववव ववकक कघङछ ककहह हहहड डडडड मममम मटटट टटपप पषणठ पपरर रररत तततत नननन नययय ययभभ भधफढ भभजज खखखख गगगग गससस ससदद दथझञ ददचच".split(" ");
/** The vowel that begins Panchasvara: that of the name's first letter, or of the letter the Moon's quarter gives. */
export function birthVowel(c: Chart, letter?: string): number {
  const v = COLUMN[(letter ?? "").trim()[0]];
  return v ?? COLUMN[LETTERS[c.p.Mo.nak][c.p.Mo.pada - 1]];
}
const vowelRing = (o: PeriodOptions): Part[] => VOWELS.map((v, i) => ({ lord: v, kind: "vowel", years: o.school === "shastri" ? [15, 20, 25, 30, 10][i] : 12 }));

/** Which part of the day a birth falls in, and how much of it is gone: the twilights are five ghatis each side of sunrise and sunset. */
function kalaPartOfDay(c: Chart, d: DayFacts, arc: boolean): { part: string; share: number } {
  if (arc) { // by how far the Sun stands from the ascendant: 30 degrees each side of it and of the descendant
    const x = norm360(c.asc - c.p.Su.lon + 30);
    return x < 60 ? { part: "dawn", share: x / 60 } : x < 180 ? { part: "day", share: (x - 60) / 120 } : x < 240 ? { part: "dusk", share: (x - 180) / 60 } : { part: "night", share: (x - 240) / 120 };
  }
  const g = 5 / 60, t = c.jdUT, next = d.nextSunrise;
  if (t >= next - g) return { part: "dawn", share: (t - next + g) / (2 * g) };
  if (t < d.sunrise + g) return { part: "dawn", share: (t - d.sunrise + g) / (2 * g) };
  // Day and night are twenty ghatis only at the equinox; the verse gives a fixed rate, two fifteenths of a year a ghati.
  if (t < d.sunset - g) return { part: "day", share: ((t - d.sunrise - g) * 60) / 20 };
  if (t < d.sunset + g) return { part: "dusk", share: (t - d.sunset + g) / (2 * g) };
  return { part: "night", share: ((t - d.sunset - g) * 60) / 20 };
}
const NINES: Part[] = GRAHAS.map((g, i) => ({ lord: g, years: i + 1 }));

const isDay = (c: Chart, ctx: PeriodContext) => (ctx.day ? c.jdUT >= ctx.day.sunrise && c.jdUT < ctx.day.sunset : byDay(c));
const needsTime = (f: (c: Chart, ctx: PeriodContext) => { applies: boolean | null; why: string }) => (c: Chart, ctx: PeriodContext = {}) => (timed(c) ? f(c, ctx) : { applies: null, why: "needs a birth time" });
const conditional: PlanetSystem[] = SYSTEMS.map((s) => {
  const parts = grahas(s.lords), verse: Record<string, string> = { shodashottari: "24-26", dwadashottari: "27-28", panchottari: "29-31", shatabdika: "32-34", chaturashiti: "35-36", dwisaptati: "37-39", shattrimsha: "42-43" };
  return {
    id: s.id, name: s.name, family: "star", total: s.total, source: `BPHS 46.${verse[s.id]}`, about: `A ${s.total}-year round of ${parts.length} planets from the Moon's star, for one kind of birth only.`,
    applies: needsTime((c, ctx) => ({ applies: s.applies(c, isDay(c, ctx)), why: `Parashara's condition: ${s.when}` })),
    ...starRing(parts, (n) => mod(s.back ? s.first - n : n - s.first, 27)),
  };
});

export const PLANET_SYSTEMS: PlanetSystem[] = [
  {
    id: "vimshottari", name: "Vimshottari", family: "star", total: 120, source: "BPHS 46.12-16", about: "The 120-year round of nine planets, read from the star the Moon stood in at birth.",
    applies: yes("for every birth; Parashara calls it the best for this age"), ...starRing(VIM, (n) => n),
  },
  {
    id: "ashtottari", name: "Ashtottari", family: "star", total: 108, source: "BPHS 46.17-23; for the second count, the Sitaram edition 31.23", about: "The 108-year round of eight planets, without Ketu, over 28 stars.",
    schools: [{ id: "ardra", about: "counted from Ardra, as Parashara gives it" }, { id: "krittika", about: "counted from Krittika" }],
    applies: needsTime((c, ctx) => {
      const d = houseFrom(c.signs.Ra, c.signs[lordOf(c, 1)]), rahu = [1, 4, 5, 7, 9, 10].includes(d) && c.p.Ra.house !== 1, day = isDay(c, ctx), light = day !== waxing(c);
      const text = rahu ? "Rahu stands in an angle or trine from the ascendant's lord and not in the ascendant" : light ? `born by ${day ? "day in the dark" : "night in the bright"} half of the month` : "";
      return { applies: rahu || light, why: text || "Rahu is not in an angle or trine from the ascendant's lord, and the birth is neither by day in the dark half nor by night in the bright" };
    }),
    periods: (c, ctx = {}, o = {}) => grouped(c, ctx, o, ASHT, o.school === "krittika" ? 2 : 5, [4, 3]), split: (s, _c, _x, o) => turn(ASHT, s.at, o.order),
  },
  { id: "yogini", name: "Yogini", family: "star", total: 36, source: "BPHS 46.195-200", about: "Eight Yoginis in a 36-year round, from the Moon's star.", applies: yes("for every birth"), ...starRing(YOG, (n) => n + 3) },
  ...conditional,
  {
    id: "shashtihayani", name: "Shashtihayani", family: "star", total: 60, source: "BPHS 46.40-41", about: "A sixty-year round of eight planets over 28 stars, three and four to each.",
    applies: needsTime((c) => ({ applies: c.p.Su.house === 1, why: `meant for births with the Sun in the ascendant${c.signs.Mo === c.ascSign ? "; one edition reads instead: the Moon in the ascendant, which holds here" : ""}` })),
    periods: (c, ctx = {}, o = {}) => grouped(c, ctx, o, SIXTY, 0, [3, 4]), split: (s, _c, _x, o) => turn(SIXTY, s.at, o.order),
  },
  {
    id: "tithi-ashtottari", name: "Tithi Ashtottari", family: "lunar day", total: 108, source: "taught with Jagannatha Hora; no old verse found", about: "Ashtottari read from the lunar day of birth instead of the star.",
    applies: yes("for every birth"), ...phaseRing(ASHT, elongation, 12, (t) => ASHT.findIndex((p) => p.lord === tithiLord(t))),
  },
  {
    id: "tithi-yogini", name: "Tithi Yogini", family: "lunar day", total: 36, source: "taught with Jagannatha Hora; no old verse found", about: "Yogini read from the lunar day of birth.",
    applies: yes("for every birth"), ...phaseRing(YOG, elongation, 12, (t) => YOG.findIndex((p) => p.graha === tithiLord(t))),
  },
  {
    id: "yoga-vimshottari", name: "Yoga Vimshottari", family: "lunar day", total: 120, source: "taught with Jagannatha Hora; no old verse found", about: "Vimshottari read from the yoga of the Sun and Moon at birth.",
    applies: yes("for every birth"), ...phaseRing(VIM, yogaSum, NAK, (i) => i + VIM_ORDER.indexOf("Sa")), // Vishkambha, the first yoga, belongs to Pushya
  },
  {
    id: "karana-chaturashiti", name: "Karana Chaturashiti-sama", family: "lunar day", total: 84, source: "taught with Jagannatha Hora; no old verse found", about: "Seven planets of twelve years each, read from the half lunar day of birth.",
    applies: yes("for every birth"), ...phaseRing(WEEK.map((g) => ({ lord: g, years: 12 })), elongation, 6, (k) => (k === 0 ? 3 : k - 1)), // Kimstughna comes after Shakuni, Chatushpada and Naga, so Mercury's
  },
  {
    id: "rashi-bhukta", name: "Rashi-bhukta Vimshottari", family: "star", total: 120, source: "taught with Jagannatha Hora; no old verse found", about: "Vimshottari whose sub-periods are the twelve signs, from the one the period's lord stands in.",
    applies: yes("for every birth"), periods: starRing(VIM, (n) => n).periods,
    split: (s, c) => Array.from({ length: 12 }, (_, i) => { const x = ((s.kind === "sign" ? +s.lord : c.signs[s.lord as Graha]) + i) % 12; return { lord: String(x), kind: "sign", graha: LORDS[x], years: 1, at: x }; }),
  },
  {
    id: "buddhi-gati", name: "Buddhi-gati", family: "planet", total: 108, source: "found in Jagannatha Hora; the rule is worked out from PyJHora's results, and no old verse was found", about: "The turns of the mind: planets from the 4th house on, for study and understanding.",
    applies: needsTime(() => ({ applies: true, why: "read for learning and understanding, at any birth" })),
    periods: (c, ctx = {}, o = {}) => { const r = twoRounds(buddhi(c), () => 12); return timed(c) ? lay(c, ctx, o, 0, (i) => r[i] ?? null) : []; },
    split: (s, c, _x, o) => turn(buddhi(c).map((p) => ({ lord: p.lord, years: 1 })), s.at, o.order),
  },
  {
    id: "saptarshi", name: "Saptarshi nakshatra", family: "star", total: 100, source: "taught with Jagannatha Hora; no old verse found", about: "Ten years to a star, going back from the star that was rising, as the Seven Sages move.",
    applies: needsTime(() => ({ applies: true, why: "for every birth" })),
    periods: (c, ctx = {}, o = {}) => { const n = nakOf(c.asc).index; return timed(c) ? lay(c, ctx, o, 0, (i) => (i < 10 ? { lord: String(mod(n - i, 27)), kind: "star", graha: VIM_ORDER[mod(n - i, 27) % 9], years: 10, at: mod(n - i, 27) } : null)) : []; },
    split: (s) => Array.from({ length: 10 }, (_, i) => { const n = mod(+s.lord - i, 27); return { lord: String(n), kind: "star", graha: VIM_ORDER[n % 9], years: 1, at: n }; }),
  },
  {
    id: "kala", name: "Kala", family: "day", total: null, source: "BPHS 46.44-49", about: "Lengths grow from one to nine, by the hour of birth: dawn, day, dusk or night.",
    schools: [{ id: "ghati", about: "by ghatis from sunrise or sunset, as Parashara works it" }, { id: "arc", about: "by the Sun's distance from the ascendant, as PyJHora works it" }],
    applies: (c, ctx = {}) => (timed(c) && ctx.day ? { applies: true, why: `born at ${kalaPartOfDay(c, ctx.day, false).part}; for every birth` } : { applies: null, why: "needs a birth time and the day's sunrise" }),
    periods: (c, ctx = {}, o = {}) => {
      if (!timed(c) || !ctx.day) return [];
      const k = kalaPartOfDay(c, ctx.day, o.school === "arc"), unit = (k.share * 120) / 45;
      return lay(c, ctx, o, 0, (i) => (i < 9 ? { ...NINES[i], years: NINES[i].years * unit } : null));
    },
    split: (s, _c, _x, o) => turn(NINES, s.at, o.order),
  },
  {
    id: "panchasvara", name: "Panchasvara", family: "sound", total: 60, source: "BPHS 46.191-194; the unequal lengths after Tara Chand Shastri", about: "The five vowels in turn, from the one behind the first letter of the name.",
    schools: [{ id: "letter", about: "from the name's first letter, or the letter of the Moon's quarter; twelve years each" }, { id: "star", about: "from the Moon's star counted in fives; twelve years each" }, { id: "shastri", about: "from the star; 15, 20, 25, 30 and 10 years" }],
    applies: yes("for every birth; give the name's first letter if it is not the one the star gives"),
    periods: (c, ctx = {}, o = {}) => ring(c, ctx, o, vowelRing(o), o.school === "star" || o.school === "shastri" ? c.p.Mo.nak % 5 : birthVowel(c, ctx.letter), nakOf(seedLon(c, ctx, { ...o, seed: "Mo", star: 1 })).part),
    split: (s, _c, _x, o) => turn(vowelRing(o), s.at, o.order),
  },
  {
    id: "naisargika", name: "Naisargika", family: "planet", total: 120, source: "BPHS 43.16-17, Phaladeepika 22.17", about: "The ages of life every birth shares: Moon, Mars, Mercury, Venus, Jupiter, Sun, Saturn.",
    schools: [{ id: "varahamihira", about: "ends with Saturn at 120" }, { id: "yavana", about: "the ascendant's years follow Saturn's, as the Yavanas hold" }],
    applies: yes("for every birth"),
    periods: (c, ctx = {}, o = {}) => lay(c, ctx, { ...o, years: o.years ?? 132 }, 0, (i) => (i < 7 ? ([["Mo", 1], ["Ma", 2], ["Me", 9], ["Ve", 20], ["Ju", 18], ["Su", 20], ["Sa", 50]] as [Graha, number][]).map(([lord, years]) => ({ lord, years }))[i] : i === 7 && o.school === "yavana" ? body("As", 12) : null)),
    split: ripened,
  },
  {
    id: "tara", name: "Tara", family: "planet", total: 120, source: "BPHS 46.207-209", about: "Vimshottari's lengths, begun from the strongest planet in an angle, each named as one of the nine taras.",
    schools: [{ id: "parashara", about: "lords in the order of Vimshottari" }, { id: "rath", about: "Sanjay Rath's order, from Venus to the Sun" }],
    applies: needsTime((c) => ({ applies: inKendra(c).length > 0, why: inKendra(c).length ? "meant for births with a planet in an angle" : "no planet stands in an angle" })),
    periods: (c, ctx = {}, o = {}) => {
      const w = weights(c, ctx, o, true), r = taraRing(o), k = inKendra(c);
      return timed(c) && k.length ? ring(c, ctx, o, r, r.findIndex((p) => p.lord === k.sort((a, b) => w(b) - w(a))[0]), nakOf(seedLon(c, ctx, o)).part) : [];
    },
    split: (s, _c, _x, o) => turn(taraRing(o), s.at, o.order),
  },
  {
    id: "mula", name: "Mula (Lagna-kendradi)", family: "planet", total: 120, source: "taught by Sanjay Rath and P. V. R. Narasimha Rao; the order is BPHS 46.201-203, the lengths have no old verse we found", about: "Planets in the angles of the strongest of ascendant, Sun and Moon first; shows the root of events in past deeds.",
    applies: needsTime(() => ({ applies: true, why: "for every birth" })),
    periods: (c, ctx = {}, o = {}) => { const r = mula(c, ctx, o); return timed(c) ? lay(c, ctx, { ...o, years: o.years ?? Infinity }, 0, (i) => r[i] ?? null) : []; },
    split: (s, c, ctx, o) => turn(mula(c, ctx, o).slice(0, 9), s.at, o.order),
  },
  {
    id: "karaka", name: "Karaka", family: "planet", total: null, source: "BPHS 46.178", about: "The movable significators in turn, from the soul's planet; each runs as many years as it has signs behind it to the ascendant.",
    applies: needsTime(() => ({ applies: true, why: "for every birth" })),
    periods: (c, ctx = {}, o = {}) => { const r = karaka(c, o); return timed(c) ? lay(c, ctx, { ...o, years: o.years ?? Infinity }, 0, (i) => r[i] ?? null) : []; },
    split: (s, c, _x, o) => turn(karaka(c, o).map((p) => ({ ...p, years: 1 })), s.at, o.order),
  },
  {
    id: "kendradi", name: "Kendradi (planets)", family: "planet", total: null, source: "BPHS 46.175-177, sub-periods 51.3-4", about: "From the soul's planet through those in its angles, then the rest; years run to each planet's own sign.",
    schools: [{ id: "parashara", about: "from the soul planet (Atmakaraka); one direction for all, by its sign" }, { id: "lagna", about: "from the stronger of the ascendant and the 7th (Lagna-kendradi)" }, { id: "rath", about: "Sanjay Rath: each planet counts by its own sign's direction; Rahu among the significators, Ketu left out" }],
    applies: (c, _x, o = {}) => (o.school === "lagna" && !timed(c) ? { applies: null, why: "needs a birth time" } : { applies: true, why: "for every birth" }),
    periods: (c, ctx = {}, o = {}) => { const r = kendradi(c, ctx, o); return o.school === "lagna" && !timed(c) ? [] : lay(c, ctx, { ...o, years: o.years ?? Infinity }, 0, (i) => r[i] ?? null); }, split: equalNinths,
  },
  {
    id: "pinda", name: "Pinda ayus", family: "longevity", total: null, source: "BPHS 43.2-15, 46.201-203, 51.13-16; BJ 7-8", about: "Each planet rules the years of life it gives by its distance from exaltation.",
    schools: [{ id: "parashara", about: "sums of 19, 25, 15, 12, 15, 21 and 20 years" }, { id: "jeeva", about: "Jivasharman: a seventh of 120 years and 5 days for each" }, { id: "every-planet", about: "sub-periods count every planet in a house, not only the strongest" }],
    applies: ayusApplies("Su", "taken when the Sun is stronger than the ascendant and the Moon"), ...ayusSystem({ parashara: "pinda", jeeva: "jeeva", "every-planet": "pinda" }, "parashara"),
  },
  {
    id: "nisarga", name: "Nisarga ayus", family: "longevity", total: null, source: "BPHS 43.16-17, 46.201-203", about: "The same way of working, from the planets' natural ages.", applies: ayusApplies("Mo", "taken when the Moon is the strongest of the three"), ...ayusSystem({ parashara: "nisarga" }, "parashara"),
  },
  {
    id: "amsha", name: "Amsha ayus", family: "longevity", total: null, source: "BPHS 43.18-22, BJ 7.10-13, Phaladeepika 22.18-24", about: "Each planet rules the years given by the navamsas it has passed.", applies: ayusApplies("As", "taken when the ascendant is the strongest of the three"), ...ayusSystem({ parashara: "amsha" }, "parashara"),
  },
  {
    id: "ashtakavarga", name: "Ashtakavarga", family: "longevity", total: null, source: "BPHS 71.1-4 and 46.203; Ashtakavarga school ch. 15.14-42", about: "Each planet rules the years its own table of points gives.",
    schools: [{ id: "rekha", about: "by the points in each sign (Parashara)" }, { id: "shodhya", about: "by the product left after the reductions, times 7 over 27" }, { id: "share", about: "120 years shared by each planet's points, as PyJHora does; the same lengths for everyone" }],
    applies: needsTime(() => ({ applies: true, why: "for every birth" })),
    periods: (c, ctx = {}, o = {}) => {
      if (!timed(c)) return [];
      if (o.school !== "share") return ayusSystem({ rekha: "rekha", shodhya: "shodhya" }, "rekha").periods(c, ctx, o);
      return lay(c, ctx, o, 0, (i) => SHARES[i] ?? null);
    },
    split: (s, c, ctx, o) => (o.school === "share" ? turn(SHARES, s.at, o.order) : ripened(s, c, ctx, o)),
  },
  {
    id: "rashmi", name: "Rashmi", family: "planet", total: null, source: "rays by BPHS 73.1-7; no verse gives a dasha by them, so one ray is taken as one year, as PyJHora does", about: "Planets in order of the light they hold, a year for each ray, round and round.",
    applies: yes("for every birth, as an experiment"),
    periods: (c, ctx = {}, o = {}) => { const r = rayRing(c); return ring(c, ctx, o, r, 0, 0); }, split: (s, c, _x, o) => turn(rayRing(c), s.at, o.order),
  },
  {
    id: "kalachakra", name: "Kalachakra", family: "star quarter", total: null, source: "BPHS 46.52-154 and 51.5-12, Phaladeepika 22.1-14, JP 17", about: "Signs in the order of the wheel of time, from the quarter of the star the Moon stood in.",
    schools: Object.entries(KALA_SCHOOLS).map(([id, s]) => ({ id, about: s.about })), applies: yes("for every birth; Parashara calls it the most honoured"), ...kalachakra,
  },
];
function mula(c: Chart, ctx: PeriodContext, o: PeriodOptions): Part[] {
  const w = weights(c, ctx, o, true), from = signAt(c, leader(w));
  return twoRounds((byAngles(c, from, GRAHAS, w) as Graha[]).map((g) => ({ lord: g, years: mulaYears(c, g) })), (g) => VIM_YEARS[g]);
}
/** A planet in the ascendant gets twelve years, as the worked example of BPHS 46.178 has it. */
const karaka = (c: Chart, o: PeriodOptions): Part[] => movable(c, o.karakas ?? 8).map((g, i) => ({ lord: g, years: mod(c.signs[g] - c.ascSign, 12) || 12, at: i, note: (o.karakas === 7 ? ["Atma", "Amatya", "Bhratri", "Matri", "Putra", "Gnati", "Dara"] : ["Atma", "Amatya", "Bhratri", "Matri", "Pitri", "Putra", "Gnati", "Dara"])[i] }));
const SHARES: Part[] = [...SEVEN].sort((a, b) => BAV_TOTALS[b] - BAV_TOTALS[a]).map((g, i) => ({ lord: g, years: (BAV_TOTALS[g] * 120) / 337, at: i }));
const rayRing = (c: Chart): Part[] => { const r = rays(c); return [...SEVEN].sort((a, b) => r[b].rays - r[a].rays).map((g, i) => ({ lord: g, years: r[g].rays, at: i })); };

export const planetSystem = (id: string): PlanetSystem => { const s = PLANET_SYSTEMS.find((x) => x.id === id); if (!s) throw new Error(`No period system "${id}"`); return s; };
/** A lord's plain name, for a table. */
export const lordName = (s: Pick<Span, "lord" | "kind">): string => (s.kind === "sign" ? SIGNS[+s.lord].en : s.lord);
