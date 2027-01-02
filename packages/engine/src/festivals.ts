/**
 * Hindu festivals and observances for any town, worked out from the sky by the classical rule of each.
 * A festival belongs to a tithi; its day is the one on which that tithi holds the hour of the rite. The rules come from
 * Kashinatha's Dharma Sindhu and Kamalakara's Nirnaya Sindhu; where no text rules, RULES says whose custom is followed.
 * Where two readings are honest, `date` is the day most of India keeps, by the reading the Government's Rashtriya Panchang
 * follows year after year, and `also` has the other.
 * Everything returned is data: names and sentences are written elsewhere, in each language.
 */
import { diff, mod, norm360 } from "./angle.ts";
import type { Ephemeris } from "./ephemeris.ts";
import { ayanamsa, meanObliquity, riseSet, sidereal, whenReaches } from "./sky.ts";
import { civilAt, DAY_MS, jdFromMs, msFromJd, resolveCivil, ttFromUt } from "./time.ts";
import { NAK } from "./zodiac.ts";

export interface Ymd { year: number; month: number; day: number }
export interface Place { lat: number; lon: number; zone: string }
/** Parts of the day in which a tithi may have to be present. */
export type Part = "sunrise" | "purvahna" | "madhyahna" | "aparahna" | "sunset" | "pradosh" | "first-watch" | "nishita" | "arunodaya" | "moonrise" | "moonrise-before-dawn";
/** Which of two days is taken: "more" the one with the larger share, "full" the second only if it alone is fully covered. */
type Choice = "first" | "second" | "more" | "full";
export interface Rule { en: string; basis: string; part?: Part; both?: Choice; partial?: Choice; neither?: Choice }

const DS = "Dharma Sindhu", NS = "Nirnaya Sindhu", RP = "Rashtriya Panchang", CUSTOM = "custom";
/** Every rule by a short id, with one line of explanation. The engine reads part, both, partial and neither from here. */
export const RULES = {
  udaya: { en: "The day whose sunrise falls in the tithi; the first day if it holds two sunrises or none.", basis: DS, part: "sunrise", both: "first", neither: "first" },
  "udaya-later": { en: "The day whose sunrise falls in the tithi; the second day if it holds two sunrises, the first if none.", basis: DS, part: "sunrise", both: "second", neither: "first" },
  "udaya-three": { en: "The day whose sunrise falls in the tithi, if the tithi lasts three muhurtas more; otherwise the day before.", basis: DS, part: "sunrise" },
  navaratra: { en: "Pratipada at sunrise and for at least one muhurta after; failing that, the day joined to Amavasya.", basis: DS, part: "sunrise" },
  purvahna: { en: "The tithi in the first half of the day; of two days, the one with more of it.", basis: DS, part: "purvahna", both: "first", partial: "more", neither: "second" },
  "purvahna-first": { en: "The tithi in the first half of the day, the first of two days even if it has little of it.", basis: DS, part: "purvahna", both: "first", neither: "first" },
  "akshaya-tritiya": { en: "Tritiya in the first half of the day; if on both days, the second only when Tritiya lasts more than three muhurtas there.", basis: DS, part: "purvahna", neither: "second" },
  madhyahna: { en: "The tithi at midday; the second day if on both or neither.", basis: DS, part: "madhyahna", both: "second", neither: "second" },
  "madhyahna-first": { en: "The tithi at midday; the first day if on both or neither.", basis: DS, part: "madhyahna", both: "first", neither: "first" },
  "ganesh-chaturthi": { en: "Chaturthi at midday; the second day only if it alone is fully covered, otherwise the first.", basis: DS, part: "madhyahna", both: "first", partial: "full", neither: "first" },
  "vamana-dvadashi": { en: "Dvadashi at midday, the first of two days; the Ekadashi day if Shravana joins that and never the Dvadashi.", basis: DS, part: "madhyahna", both: "first", neither: "first" },
  aparahna: { en: "The tithi in the afternoon (fourth fifth of daylight); of two days, the one with more of it.", basis: DS, part: "aparahna", both: "second", partial: "more", neither: "second" },
  "aparahna-later": { en: "The tithi in the afternoon (fourth fifth of daylight); the second day if on both, the first if on neither.", basis: DS, part: "aparahna", both: "second", neither: "first" },
  "yama-dvitiya": { en: "Dvitiya in the afternoon; the first day only if the second has none of it.", basis: DS, part: "aparahna", both: "second", neither: "second" },
  "vijaya-dashami": { en: "Dashami in the afternoon for at least a ghati (24 minutes); the first day if on both or neither, unless Shravana is there on only one of those afternoons.", basis: DS, part: "aparahna", both: "first", neither: "first" },
  "sunset-later": { en: "The tithi at sunset; the second day if on both or neither.", basis: DS, part: "sunset", both: "second", neither: "second" },
  "sunset-first": { en: "The tithi at sunset, joined to the tithi before it.", basis: CUSTOM, part: "sunset", both: "first", neither: "first" },
  "first-watch": { en: "The tithi in the first quarter of the night; the second day if on both or neither.", basis: DS, part: "first-watch", both: "second", neither: "second" },
  pradosh: { en: "The tithi in the three muhurtas after sunset; of two days the larger share, and the second if equal or none.", basis: DS, part: "pradosh", both: "second", partial: "more", neither: "second" },
  "pradosh-later": { en: "The tithi in the three muhurtas after sunset; the second day if on both or neither.", basis: DS, part: "pradosh", both: "second", neither: "second" },
  "pradosh-first": { en: "The tithi in the three muhurtas after sunset; the first day if on both, the second if on neither.", basis: DS, part: "pradosh", both: "first", neither: "second" },
  nishita: { en: "The tithi at midnight (eighth muhurta of the night); of two nights the larger share, and the second if equal or none.", basis: DS, part: "nishita", both: "second", partial: "more", neither: "second" },
  kojagara: { en: "Purnima at midnight; the first night only if the second has none of it.", basis: DS, part: "nishita", both: "second", neither: "second" },
  arunodaya: { en: "The tithi in the 96 minutes before sunrise; the first day if on both.", basis: DS, part: "arunodaya", both: "first", neither: "first" },
  moonrise: { en: "Chaturthi at moonrise; the first day if on both, the second if on neither.", basis: DS, part: "moonrise", both: "first", neither: "second" },
  "ganesh-next": { en: "The day after Ganesh Chaturthi.", basis: CUSTOM },
  "gauri-tritiya": { en: "Tritiya joined to Chaturthi: the second day if even a little of Tritiya remains at its sunrise, otherwise the first.", basis: DS, part: "sunrise" },
  "nag-panchami": { en: "Panchami at sunrise for three muhurtas; if shorter, the day before, unless Chaturthi spoils three muhurtas of that one.", basis: DS, part: "sunrise" },
  "vat-savitri": { en: "The day on which the tithi begins, unless Chaturdashi holds more than eighteen ghatis of it; then the next.", basis: DS, part: "sunset" },
  "ekadashi-smarta": { en: "Ekadashi at sunrise; if it holds two sunrises the second, unless Dvadashi is then lost; if Dvadashi is lost or Ekadashi never meets sunrise, the day it begins.", basis: DS, part: "sunrise" },
  "ekadashi-vaishnava": { en: "Ekadashi free of Dashami in the 96 minutes before sunrise; otherwise, or when Ekadashi or Dvadashi is long, the next day.", basis: DS, part: "arunodaya" },
  "ekadashi-eve": { en: "On the day of the Ekadashi fast.", basis: DS },
  "parana-day": { en: "In the evening of the day the Ekadashi fast is broken.", basis: DS },
  "raksha-bandhan": { en: "Purnima lasting more than three muhurtas after sunrise: that day, free of Bhadra; otherwise the day before, once Bhadra ends.", basis: DS, part: "aparahna" },
  janmashtami: { en: "Ashtami at midnight; if on both nights or neither, the second, unless Rohini is there on the first alone.", basis: DS, part: "nishita" },
  "janmashtami-vaishnava": { en: "Ashtami at sunrise, never the day touched by Saptami.", basis: RP, part: "sunrise", both: "first", neither: "second" },
  "maha-ashtami": { en: "Ashtami at sunrise for even one ghati, joined to Navami; the day before if it is shorter or Navami is lost.", basis: DS, part: "sunrise" },
  "navami-midday": { en: "Navami at sunrise and still there at midday; if it ends before midday, the day before.", basis: NS, part: "sunrise" },
  "dussehra-eve": { en: "The day before Vijaya Dashami.", basis: RP },
  "maha-navami": { en: "Navami joined to Ashtami if it holds the last three muhurtas before sunset, otherwise the next day.", basis: DS, part: "sunset" },
  "naraka-chaturdashi": { en: "Chaturdashi at the moonrise before dawn, the first of two days; if it begins between that moonrise and sunrise, that dawn.", basis: DS, part: "moonrise-before-dawn" },
  "lakshmi-puja": { en: "Amavasya after sunset; if on both evenings, the second, provided it lasts a ghati (24 minutes) into the night.", basis: DS, part: "pradosh" },
  "lakshmi-puja-long": { en: "Amavasya lasts more than three quarters of the second day and Pratipada grows longer: the second evening, even if Amavasya ends before it.", basis: DS, part: "pradosh" },
  "larger-share": { en: "Of two days the one with the larger share of the hour of the rite.", basis: RP },
  "bali-pratipada": { en: "Pratipada lasting nine muhurtas after sunrise: that day; otherwise the day it begins.", basis: DS, part: "sunrise" },
  "pratipada-evening": { en: "Pratipada at sunset, joined to Amavasya.", basis: RP, part: "sunset", both: "first", neither: "first" },
  chhath: { en: "The day Shashthi begins, if within three muhurtas of sunrise, so that the evening offering falls in it; otherwise the next day.", basis: CUSTOM, part: "sunrise" },
  "holika-dahan": { en: "Purnima after sunset and free of Bhadra; the second evening if on both; if Bhadra covers the evening, after it ends, or at its tail when it outlasts midnight.", basis: DS, part: "pradosh" },
  "holika-pratipada": { en: "Bhadra covers the first evening and Purnima lasts three and a half watches of the second day with Pratipada growing: the second evening.", basis: DS, part: "pradosh" },
  "holika-bhadra-night": { en: "Bhadra fills the whole of the first night, up to dawn: the second evening, even if Purnima has ended.", basis: NS, part: "pradosh" },
  holi: { en: "The morning after Holika is burnt.", basis: CUSTOM },
  "friday-before-purnima": { en: "The last Friday of the bright half, Purnima included.", basis: CUSTOM },
  "regular-month": { en: "The same tithi in the regular month that follows the extra one.", basis: RP },
  "rath-return": { en: "The ninth day counted from Rath Yatra.", basis: CUSTOM },
  "punya-kala": { en: "The day holding the holy hours of the Sun's entry: an entry before midnight belongs to the day before, after midnight to the next.", basis: DS },
  "makara-punya": { en: "The day of the Sun's entry into Makara; the next day if it enters at night, except in the three ghatis of dusk after sunset, which keep to the day just gone.", basis: DS },
  "transit-day": { en: "The day, sunrise to sunrise, on which the Sun enters the sign.", basis: RP },
  "transit-date": { en: "The day, midnight to midnight, on which the Sun enters the sign.", basis: RP },
  "tamil-month": { en: "The month begins on the day the Sun enters the sign, if before sunset; otherwise the next day.", basis: RP },
  "kerala-month": { en: "The month begins on the day the Sun enters the sign, if before three fifths of daylight are gone; otherwise the next day.", basis: RP },
  vishu: { en: "The first sunrise after the Sun enters Mesha, when the Vishu sight is seen.", basis: CUSTOM },
  "bengal-month": { en: "The month begins the day after the Sun enters the sign, the day being counted from midnight.", basis: RP },
  "odia-month": { en: "The month begins on the day, sunrise to sunrise, on which the Sun enters the sign.", basis: RP },
  "punjab-month": { en: "The month begins on the day, sunrise to sunrise, on which the Sun enters the sign.", basis: RP },
  "month-eve": { en: "Counted from the first day of the solar month.", basis: CUSTOM },
  onam: { en: "Shravana at sunrise in the solar month of Simha; the later one if there are two.", basis: RP, part: "sunrise", both: "first", neither: "first" },
  "star-purnima": { en: "The star at midday in its solar month; if on both days, the one Purnima shares, or else the larger share.", basis: CUSTOM, part: "madhyahna", both: "first", partial: "more", neither: "first" },
  "star-evening": { en: "The star in the three muhurtas after sunset, in its solar month; the later one if there are two.", basis: RP, part: "pradosh", both: "second", partial: "more", neither: "second" },
  "star-dawn": { en: "The star in the 96 minutes before sunrise, in its solar month.", basis: RP, part: "arunodaya", both: "first", partial: "more", neither: "first" },
  "star-first-quarter": { en: "The day on which the star's first quarter falls in daylight, in the bright half of Ashwina; otherwise the next.", basis: DS },
} as const satisfies Record<string, Rule>;
export type RuleId = keyof typeof RULES;

export type FestivalKind = "festival" | "vrat" | "sankranti" | "newyear" | "jayanti";
export interface Interval { start: number; end: number }
export interface Festival {
  id: string; date: Ymd; kind: FestivalKind;
  /** State codes (ISO 3166-2:IN without "IN-"), or a community: "sindhi", "jain". Empty = all India. */
  regions: string[];
  /** The tithi it rests on: 0-14 bright half, 15-29 dark half; `month` is the amanta month, 0 = Chaitra; `extra` = adhika. */
  tithi: ({ index: number; month: number; extra: boolean } & Interval) | null;
  star: ({ index: number } & Interval) | null;
  /** The hour of the rite. For an Ekadashi the breaking of the fast next morning; for Chhath from the first offering, at sunset, to the second, at sunrise. */
  muhurta: Interval | null;
  why: {
    rule: RuleId; part: Part | null;
    /** On how many days the tithi held that part of the day, which day was taken, and its share of that part on each. */
    held: "one" | "both" | "neither" | null; took: "only" | "first" | "second" | null; share: [number, number] | null;
    bhadra?: Interval; moonrise?: number | null; sankranti?: { sign: number; at: number };
    /** The Sun does not rise or set there that day; hours are counted from its noon. */
    polar?: true;
  };
  /** Other dates in honest use, each with the rule that gives it. */
  also: { date: Ymd; rule: RuleId }[];
}

interface Span { i: number; s: number; e: number }
interface Month { m: number; extra: boolean; /** Second name, when a month is lost (kshaya). */ lost: number | null; s: number; e: number; /** Its tithis, 0-29, each worked out when first asked for. */ t: (i: number) => Span }
interface Day { n: number; noon: number; rise: number; set: number; polar: boolean }
interface Pick { n: number; held: Festival["why"]["held"]; took: Festival["why"]["took"]; share: [number, number] | null }

const GHATI = 1 / 60, SYNODIC = 12.1908;
const dayNo = (d: Ymd) => Date.UTC(d.year, d.month - 1, d.day) / DAY_MS;
const ymd = (n: number): Ymd => { const d = new Date(n * DAY_MS); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() }; };
const weekday = (n: number) => mod(n + 4, 7);
const iv = (a: number, b: number): Interval => ({ start: msFromJd(a), end: msFromJd(b) });

/** The sky of one town over a stretch of days: every tithi, month, star and solar entry once, and each day's hours on demand. */
class Almanac {
  months: Month[] = [];
  entries: { sign: number; t: number }[] = [];
  #stars: Span[] | null = null;
  #days = new Map<number, Day>(); #moon = new Map<number, number | null>();
  eph: Ephemeris; at: Place; from: number; to: number;
  constructor(eph: Ephemeris, at: Place, from: number, to: number) {
    this.eph = eph; this.at = at; this.from = from; this.to = to;
    for (let t = from - 32; t < to + 32;) {
      const sign = (Math.floor(this.sun(t) / 30) + 1) % 12, at = whenReaches(this.sun, sign * 30, t, 0.9856);
      this.entries.push({ sign, t: at }); t = at + 1;
    }
    for (let s = whenReaches(this.elong, 0, from, SYNODIC); s < to;) {
      // No tithi runs faster than fifteen degrees a day, so each search starts short of its mark.
      const edge = new Map<number, number>(), at = (i: number) => { let x = edge.get(i); if (x === undefined) edge.set(i, (x = i ? whenReaches(this.elong, (i * 12) % 360, s0 + i * 0.8, SYNODIC) : s0)); return x; };
      const s0 = s, e = at(30), x = Math.floor(this.sun(s) / 30), moved = mod(Math.floor(this.sun(e) / 30) - x, 12);
      // Named by the sign the Sun enters within it. None entered: extra, under the next month's name. Two: the second name is lost.
      this.months.push({ m: (x + 1) % 12, extra: moved === 0, lost: moved === 2 ? (x + 2) % 12 : null, s, e, t: (i) => ({ i, s: at(i), e: at(i + 1) }) });
      s = e;
    }
  }
  elong = (t: number) => { const tt = ttFromUt(t); return norm360(this.eph.at("moon", tt).lon - this.eph.at("sun", tt).lon); };
  sun = (t: number) => { const tt = ttFromUt(t); return norm360(this.eph.at("sun", tt).lon - ayanamsa("lahiri", tt)); };
  #star = (t: number) => { const tt = ttFromUt(t); return norm360(this.eph.at("moon", tt).lon - ayanamsa("lahiri", tt)); };
  #walk(f: (t: number) => number, width: number, rate: number, count: number): Span[] {
    const out: Span[] = [];
    let i = Math.floor(f(this.from) / width) % count, s = whenReaches(f, i * width, this.from - width / rate - 0.6, rate);
    while (s < this.to) { const e = whenReaches(f, norm360((i + 1) * width), s + 0.02, rate); out.push({ i, s, e }); s = e; i = (i + 1) % count; }
    return out;
  }
  get stars() { return (this.#stars ??= this.#walk(this.#star, NAK, 13.1764, 27)); }

  /** A civil date's sunrise and sunset, either side of the Sun's own noon, so that late northern sunsets stay with their day. */
  day(n: number): Day {
    const had = this.#days.get(n);
    if (had) return had;
    const { lat, lon, zone } = this.at, clock = jdFromMs(resolveCivil({ ...ymd(n), hour: 12, minute: 0 }, zone).ms), tt = ttFromUt(clock);
    const l = (this.eph.at("sun", tt).lon * Math.PI) / 180, eps = (meanObliquity(tt) * Math.PI) / 180, dec = Math.asin(Math.sin(eps) * Math.sin(l)), phi = (lat * Math.PI) / 180;
    const noon = clock - diff(sidereal(clock) + lon, (Math.atan2(Math.sin(l) * Math.cos(eps), Math.cos(l)) * 180) / Math.PI) / 360.9856;
    // A close first guess saves most of the search; the plain search is kept for the far north and south.
    const c = (-0.01454 - Math.sin(phi) * Math.sin(dec)) / (Math.cos(phi) * Math.cos(dec)), half = Math.abs(c) < 1 ? Math.acos(c) / (2 * Math.PI) : 0.5;
    const near = (what: "rise" | "set", guess: number, lo: number, hi: number) => {
      const quick = Math.abs(c) < 0.97 ? riseSet(this.eph, "sun", guess - 0.015, lat, lon, what) : null;
      if (quick !== null && Math.abs(quick - guess) < 0.015) return quick;
      const r = riseSet(this.eph, "sun", lo, lat, lon, what);
      return r !== null && r < hi ? r : null;
    };
    const rise = near("rise", noon - half, noon - 0.5, noon), set = near("set", noon + half, noon, noon + 0.5), polar = rise === null || set === null;
    const d: Day = { n, noon, rise: polar ? noon - 0.25 : rise!, set: polar ? noon + 0.25 : set!, polar };
    this.#days.set(n, d);
    return d;
  }
  /** The Hindu day, sunrise to sunrise, that holds an instant. */
  dayOf(t: number): number {
    let n = dayNo(civilAt(msFromJd(t), this.at.zone));
    while (t < this.day(n).rise) n--;
    while (t >= this.day(n + 1).rise) n++;
    return n;
  }
  night(n: number) { return this.day(n + 1).rise - this.day(n).set; }
  muhurta(n: number) { const d = this.day(n); return (d.set - d.rise) / 15; }
  moonrise(n: number): number | null {
    let r = this.#moon.get(n);
    if (r === undefined) { r = riseSet(this.eph, "moon", this.day(n).rise, this.at.lat, this.at.lon, "rise"); if (r !== null && r >= this.day(n + 1).rise) r = null; this.#moon.set(n, r); }
    return r;
  }
  /** A part of day n. Instants come back as an empty stretch. */
  part(p: Part, n: number): [number, number] {
    const d = this.day(n), D = d.set - d.rise, N = p === "pradosh" || p === "nishita" || p === "first-watch" ? this.night(n) : 0;
    switch (p) {
      case "sunrise": return [d.rise, d.rise];
      case "sunset": return [d.set, d.set];
      case "purvahna": return [d.rise, d.rise + D / 2];
      case "madhyahna": return [d.rise + 0.4 * D, d.rise + 0.6 * D];
      case "aparahna": return [d.rise + 0.6 * D, d.rise + 0.8 * D];
      case "pradosh": return [d.set, d.set + N / 5];
      case "first-watch": return [d.set, d.set + N / 4];
      case "nishita": return [d.set + (7 * N) / 15, d.set + (8 * N) / 15];
      case "arunodaya": return [d.rise - 4 * GHATI, d.rise];
      // Where the Moon does not rise that night, the end of evening stands in for it.
      case "moonrise": { const r = this.moonrise(n) ?? d.set + this.night(n) / 5; return [r, r]; }
      case "moonrise-before-dawn": { const r = this.moonrise(n - 1), t = r !== null && r > d.rise - 0.15 ? r : d.rise - 4 * GHATI; return [t, t]; }
    }
  }
  share(x: { s: number; e: number }, p: Part, n: number): number {
    const [a, b] = this.part(p, n);
    return a === b ? +(x.s <= a && a < x.e) : Math.max(0, Math.min(x.e, b) - Math.max(x.s, a)) / (b - a);
  }
  /** The general rule: which day's given part falls in the span, and what to do when both do or neither. */
  pick(x: { s: number; e: number }, rule: RuleId, want?: Partial<Rule>): Pick {
    const r: Rule = { ...RULES[rule], ...want }, p = r.part!, days: [number, number][] = [];
    let before = this.dayOf(x.s) - 1;
    for (let n = before, last = this.dayOf(x.e) + 1; n <= last; n++) { const c = this.share(x, p, n); if (c > 1e-6) days.push([n, c]); else if (this.part(p, n)[1] <= x.s) before = n; }
    if (days.length === 1) return { n: days[0][0], held: "one", took: "only", share: null };
    if (!days.length) { const second = r.neither === "second"; return { n: before + +second, held: "neither", took: second ? "second" : "first", share: [0, 0] }; }
    const [[a, ca], [b, cb]] = days, full = (c: number) => c > 0.999;
    let how = full(ca) && full(cb) ? r.both! : (r.partial ?? r.both!);
    if (how === "more") how = Math.abs(ca - cb) < 1e-3 ? r.both! : ca > cb ? "first" : "second";
    if (how === "full") how = full(cb) && !full(ca) ? "second" : "first";
    return { n: how === "first" ? a : b, held: "both", took: how === "first" ? "first" : "second", share: [ca, cb] };
  }
  /** Days whose sunrise falls in the span, and the day on which it begins. */
  rises(x: Span) { const start = this.dayOf(x.s), at: number[] = []; for (let n = start + 1; this.day(n).rise < x.e; n++) at.push(n); return { start, at }; }
  /** Bhadra of a Purnima: its first half. */
  bhadra(x: Span): [number, number] { return [x.s, whenReaches(this.elong, 174, x.s + 0.02, SYNODIC)]; }
}

const meet = (a: number, b: number, c: number, d: number): [number, number] | null => { const s = Math.max(a, c), e = Math.min(b, d); return e - s > 1e-4 ? [s, e] : null; };
const only = (n: number): Pick => ({ n, held: "one", took: "only", share: null });

const SOUTH = ["AP", "KA", "TG"], BENGAL = ["AS", "TR", "WB"], HINDI = ["BR", "CG", "CH", "DL", "HP", "HR", "JH", "MP", "PB", "RJ", "UK", "UP"];
type Row = [id: string, month: number, tithi: number, rule: RuleId, kind?: FestivalKind, regions?: string[]];
/** Festivals the general rule settles by itself. Months are amanta (0 = Chaitra), tithis 0-29. */
const PLAIN: Row[] = [
  ["ugadi", 0, 0, "udaya", "newyear", SOUTH], ["gudi-padwa", 0, 0, "udaya", "newyear", ["GA", "MH"]], ["cheti-chand", 0, 0, "udaya", "newyear", ["sindhi"]],
  ["ram-navami", 0, 8, "madhyahna", "jayanti"], ["mahavir-jayanti", 0, 12, "udaya", "jayanti", ["jain"]], ["hanuman-jayanti", 0, 14, "udaya", "jayanti", [...HINDI, "GJ", "MH"]],
  ["parashurama-jayanti", 1, 2, "first-watch", "jayanti"], ["shankaracharya-jayanti", 1, 4, "udaya", "jayanti"], ["ganga-saptami", 1, 6, "madhyahna-first"], ["sita-navami", 1, 8, "madhyahna", "jayanti"],
  ["narasimha-jayanti", 1, 13, "sunset-later", "jayanti"], ["buddha-purnima", 1, 14, "udaya", "jayanti"], ["shani-jayanti", 1, 29, "udaya", "jayanti"],
  ["jamai-shashthi", 2, 5, "udaya", "festival", ["WB"]], ["snana-yatra", 2, 14, "udaya", "festival", ["OD"]], ["kabir-jayanti", 2, 14, "udaya", "jayanti"],
  ["rath-yatra", 3, 1, "udaya"],
  ["ganesh-chaturthi", 5, 3, "ganesh-chaturthi"], ["rishi-panchami", 5, 4, "madhyahna", "vrat"], ["radha-ashtami", 5, 7, "madhyahna", "jayanti"],
  ["pitru-paksha", 5, 15, "aparahna-later", "vrat"], ["mahalaya", 5, 29, "aparahna", "vrat"],
  ["durga-puja-shashthi", 6, 5, "udaya-later", "festival", [...BENGAL, "OD"]], ["durga-puja-saptami", 6, 6, "udaya-later", "festival", [...BENGAL, "OD"]], ["durga-puja-navami", 6, 8, "udaya", "festival", [...BENGAL, "OD"]],
  ["bijoya-dashami", 6, 9, "udaya", "festival", [...BENGAL, "OD"]], ["vidyarambham", 6, 9, "udaya", "festival", ["KL"]],
  ["sharad-purnima", 6, 14, "kojagara"], ["kojagari-lakshmi-puja", 6, 14, "kojagara", "festival", [...BENGAL, "OD"]], ["valmiki-jayanti", 6, 14, "udaya", "jayanti"],
  ["karwa-chauth", 6, 18, "moonrise", "vrat", [...HINDI, "GJ", "JK"]], ["ahoi-ashtami", 6, 22, "pradosh-first", "vrat", HINDI], ["govatsa-dwadashi", 6, 26, "pradosh-first", "vrat", ["GJ", "MH"]],
  ["dhanteras", 6, 27, "pradosh"], ["kali-puja", 6, 29, "nishita", "festival", [...BENGAL, "JH", "OD"]],
  ["gujarati-new-year", 7, 0, "udaya", "newyear", ["GJ"]], ["bhai-dooj", 7, 1, "yama-dvitiya"], ["skanda-sashti", 7, 5, "sunset-first", "vrat", ["KL", "PY", "TN"]],
  ["akshaya-navami", 7, 8, "udaya", "vrat"], ["jagaddhatri-puja", 7, 8, "udaya", "festival", ["OD", "WB"]], ["kartik-purnima", 7, 14, "udaya"], ["guru-nanak-jayanti", 7, 14, "udaya", "jayanti"], ["dev-deepawali", 7, 14, "pradosh-later", "festival", ["UP"]],
  ["vivah-panchami", 8, 4, "udaya"], ["champa-shashthi", 8, 5, "udaya-three", "vrat", ["KA", "MH"]], ["datta-jayanti", 8, 14, "pradosh-later", "jayanti", ["AP", "GJ", "KA", "MH", "TG"]],
  ["sakat-chauth", 9, 18, "moonrise", "vrat", HINDI], ["mauni-amavasya", 9, 29, "udaya", "vrat"],
  ["maghi-ganesh-jayanti", 10, 3, "ganesh-chaturthi", "jayanti", ["GA", "MH"]], ["vasant-panchami", 10, 4, "purvahna"], ["saraswati-puja", 10, 4, "purvahna", "festival", [...BENGAL, "BR", "JH", "OD"]], ["ratha-saptami", 10, 6, "arunodaya"],
  ["magha-purnima", 10, 14, "udaya"], ["ravidas-jayanti", 10, 14, "udaya", "jayanti"], ["maha-shivaratri", 10, 28, "nishita", "vrat"],
  ["dol-purnima", 11, 14, "udaya", "festival", [...BENGAL, "OD"]], ["rang-panchami", 11, 19, "udaya", "festival", ["MH", "MP", "RJ"]], ["sheetala-ashtami", 11, 22, "udaya", "vrat", [...HINDI, "GJ"]],
];
/** Kept in every lunar month, extra months too. */
const MONTHLY: [id: string, tithis: number[], rule: RuleId][] = [
  ["vinayaka-chaturthi", [3], "ganesh-chaturthi"], ["sankashti-chaturthi", [18], "moonrise"], ["pradosh-vrat", [12, 27], "pradosh"],
  ["masik-shivaratri", [28], "nishita"], ["purnima", [14], "udaya-later"], ["amavasya", [29], "udaya-later"],
];
/** Ekadashis by amanta month: bright half, dark half. The last pair belongs to an extra month. */
export const EKADASHIS = [
  ["kamada", "varuthini"], ["mohini", "apara"], ["nirjala", "yogini"], ["devshayani", "kamika"], ["shravana-putrada", "aja"], ["parsva", "indira"],
  ["papankusha", "rama"], ["dev-uthani", "utpanna"], ["mokshada", "saphala"], ["pausha-putrada", "shattila"], ["jaya", "vijaya"], ["amalaki", "papmochani"], ["padmini", "parama"],
].map((x) => x.map((y) => y + "-ekadashi"));
/** Festivals with a rule of their own in month() below, by amanta month: lets a call for one festival pass over the rest. */
const SPECIAL: Record<number, string[]> = {
  0: ["chaitra-navratri", "gangaur"], 1: ["akshaya-tritiya", "vat-savitri"], 2: ["vat-purnima"], 3: ["bahuda-yatra", "guru-purnima"],
  4: ["hariyali-teej", "kajari-teej", "nag-panchami", "varalakshmi-vratam", "raksha-bandhan", "janmashtami"], 5: ["nuakhai", "hartalika-teej", "vamana-jayanti", "anant-chaturdashi"],
  6: ["sharad-navratri", "durga-ashtami", "maha-navami", "ayudha-puja", "dussehra", "saraswati-avahan", "saraswati-visarjan", "naraka-chaturdashi", "deepavali-south", "diwali"],
  7: ["govardhan-puja", "bali-pratipada", "chhath", "tulsi-vivah"], 8: ["gita-jayanti"], 11: ["holika-dahan", "holi"],
};
const LUNAR = new Set([...PLAIN.map((x) => x[0]), ...MONTHLY.map((x) => x[0]), ...EKADASHIS.flat(), ...Object.values(SPECIAL).flat(), "ganga-dussehra", "vaikuntha-ekadashi"]);
export const SIGN_IDS = ["mesha", "vrishabha", "mithuna", "karka", "simha", "kanya", "tula", "vrishchika", "dhanu", "makara", "kumbha", "meena"];

export type SolarSystem = "tamil" | "malayalam" | "bengali" | "odia" | "assamese" | "punjabi";
const MONTH_RULE: Record<SolarSystem, RuleId> = { tamil: "tamil-month", malayalam: "kerala-month", bengali: "bengal-month", assamese: "bengal-month", odia: "odia-month", punjabi: "punjab-month" };

/** The first day of a solar month by a region's own reckoning. */
function monthStart(a: Almanac, x: { sign: number; t: number }, system: SolarSystem): number {
  const n = a.dayOf(x.t), d = a.day(n);
  if (system === "odia" || system === "punjabi") return n;
  if (system === "tamil") return x.t < d.set ? n : n + 1;
  if (system === "malayalam") return x.t < d.rise + 0.6 * (d.set - d.rise) ? n : n + 1;
  // Bengal and Assam count the day from midnight. Within a ghati of it the tithi of that sunrise decides, save for Karka (early) and Makara (late).
  const mid = d.set + a.night(n) / 2;
  if (Math.abs(x.t - mid) > GHATI) return x.t < mid ? n + 1 : n + 2;
  if (x.sign === 3) return n + 1;
  if (x.sign === 9) return n + 2;
  return Math.floor(a.elong(d.rise) / 12) === Math.floor(a.elong(x.t) / 12) ? n + 1 : n + 2;
}

/** Holy hours of a solar entry (Dharma Sindhu): ghatis before and after by sign, kept to daylight. */
function punya(a: Almanac, x: { sign: number; t: number }): { n: number; window: [number, number] } {
  const before = [15, 16, 0, 30, 16, 0, 15, 16, 0, 0, 16, 0][x.sign], after = [15, 0, 16, 0, 0, 16, 15, 0, 16, 40, 0, 16][x.sign], n = a.dayOf(x.t), d = a.day(n), next = a.day(n + 1), mid = (q: Day) => (q.rise + q.set) / 2;
  if (x.t >= d.set) {
    // At night: Makara takes the next day, Karka the one before, unless the entry touches the twilight on the other side.
    const late = x.sign === 9 ? x.t > d.set + 3 * GHATI : x.sign === 3 ? x.t > next.rise - 3 * GHATI : x.t > d.set + a.night(n) / 2;
    return late ? { n: n + 1, window: [next.rise, mid(next)] } : { n, window: [mid(d), d.set] };
  }
  // With under two ghatis of daylight on its own side, the other side serves.
  const left = d.set - x.t < 2 * GHATI && !before ? [after, 0] : x.t - d.rise < 2 * GHATI && !after ? [0, before] : [before, after];
  return { n, window: [Math.max(d.rise, x.t - left[0] * GHATI), Math.min(d.set, x.t + left[1] * GHATI)] };
}

/** The holy hours of an entry worked out by another ayanamsa than the almanacs', by the same rule. */
export function holyHours(eph: Ephemeris, place: Place, sign: number, jd: number): Interval { const w = punya(new Almanac(eph, place, jd - 3, jd + 3), { sign, t: jd }).window; return { start: msFromJd(w[0]), end: msFromJd(w[1]) }; }

/** When the fast of day n is broken: after Dvadashi's first quarter (Harivasara), in the first fifth of the next day, before Dvadashi ends; if it is over by sunrise, in Trayodashi. In an arctic day too short for that, any time before Dvadashi ends. */
function parana(a: Almanac, D: Span, n: number): [number, number] {
  const d = a.day(n + 1), early = d.rise + (d.set - d.rise) / 5, from = Math.max(d.rise, D.s + (D.e - D.s) / 4);
  return D.e <= d.rise + 1e-4 ? [d.rise, early] : from < early ? [from, Math.min(early, D.e)] : [from, from < d.set ? Math.min(d.set, D.e) : D.e];
}
/** An Ekadashi: the householder's day, the Vaishnava's, and the hour to break the fast. */
function ekadashi(a: Almanac, E: Span, D: Span) {
  const { start, at } = a.rises(E), rise = (n: number) => a.day(n).rise, holds = (n: number) => D.s <= rise(n) && rise(n) < D.e, f = at[0];
  let smarta: number, vaishnava: number;
  if (!at.length) { smarta = holds(start + 1) && holds(start + 2) ? start + 1 : start; vaishnava = start + 1; }
  else if (at.length > 1) { smarta = D.e > rise(f + 2) ? f + 1 : f; vaishnava = f + 1; }
  else { smarta = D.e < rise(f + 1) ? start : f; vaishnava = E.s > rise(f) - 4 * GHATI || holds(f + 2) ? f + 1 : f; }
  const pick: Pick = at.length === 1 && smarta === f ? only(f) : { n: smarta, held: at.length === 1 ? "one" : at.length ? "both" : "neither", took: smarta === (at.length > 1 ? f : start) ? "first" : "second", share: null };
  return { pick, vaishnava };
}

/** Holika: Purnima after sunset, clear of Bhadra where that can be had. `text` is Dharma Sindhu's evening where it differs. */
function holika(a: Almanac, P: Span, next: Span): { pick: Pick; rule: RuleId; window: [number, number]; B: [number, number]; text: number } {
  const p = a.pick(P, "pradosh-later", { neither: "first" }), B = a.bhadra(P), n = p.n, eve = a.part("pradosh", n), night = a.part("nishita", n), q = B[0] + 0.75 * (B[1] - B[0]);
  const tail = [q - (B[1] - B[0]) / 10, q], mouth = [q, q + (B[1] - B[0]) / 6], dusk = a.day(n).set, dawn = a.day(n + 1).rise, clear = p.held === "neither" ? null : meet(Math.max(eve[0], B[1]), eve[1], P.s, P.e);
  if (clear) return { pick: p, rule: "holika-dahan", window: clear, B, text: n };
  const d = a.day(n + 1), lasts = P.e >= d.rise + (7 / 8) * (d.set - d.rise), grows = next.e - next.s > 1, second = { pick: { ...p, n: n + 1, took: "second" as const }, window: a.part("pradosh", n + 1), B };
  if (p.held !== "neither" && lasts && grows) return { ...second, rule: "holika-pratipada", text: n + 1 };
  if (B[1] > a.part("arunodaya", n + 1)[0]) return { ...second, rule: "holika-bhadra-night", text: n };
  if (B[1] < night[0]) return { pick: p, rule: "holika-dahan", window: [B[1], Math.min(night[1], P.e)], B, text: n };
  const at = meet(tail[0], tail[1], Math.max(dusk, P.s), dawn) ?? meet(Math.max(eve[0], P.s), Math.min(mouth[0], dawn), ...B) ?? [Math.max(eve[1], mouth[1]), dawn];
  return { pick: p, rule: "holika-dahan", window: at, B, text: n };
}

/** Festivals and observances between two civil dates, both included, in order of date. With `id`, that one alone, for less work. */
export async function festivals(eph: Ephemeris, place: Place, from: Ymd, to: Ymd, id?: string): Promise<Festival[]> {
  const lo = dayNo(from), hi = dayNo(to), j = (n: number) => n + 2440587.5, out: Festival[] = [];
  await eph.cover(j(lo) - 100, j(hi) + 100);
  const a = new Almanac(eph, place, j(lo) - 64, j(hi) + 64);

  const skip = (x: string) => id !== undefined && id !== x;
  type More = { star?: Span | null; muhurta?: [number, number] | null; also?: [number, RuleId][]; why?: Partial<Festival["why"]> };
  const add = (id: string, kind: FestivalKind, regions: string[], rule: RuleId, p: Pick, t: Span | null, M: Month | null, more: More = {}) => {
    if (p.n < lo || p.n > hi || skip(id)) return;
    const r: Rule = RULES[rule], part = r.part ?? null;
    let w = more.muhurta;
    // Unless a rule gives its own, the hour of the rite is that part of the day, as far as the tithi covers it.
    if (w === undefined && part && (t ?? more.star)) { const [x, y] = a.part(part, p.n), q = (t ?? more.star)!; w = x === y ? null : (meet(x, y, q.s, q.e) ?? [x, y]); }
    out.push({
      id, date: ymd(p.n), kind, regions, tithi: t && M && { index: t.i, month: M.m, extra: M.extra, ...iv(t.s, t.e) }, star: more.star ? { index: more.star.i, ...iv(more.star.s, more.star.e) } : null,
      muhurta: w ? iv(...w) : null, why: { rule, part, held: p.held, took: p.took, share: p.share && [+p.share[0].toFixed(3), +p.share[1].toFixed(3)], ...(a.day(p.n).polar ? { polar: true as const } : {}), ...more.why },
      also: (more.also ?? []).filter(([n], k, all) => n !== p.n && all.findIndex(([q]) => q === n) === k).map(([n, rule]) => ({ date: ymd(n), rule })),
    });
  };
  const starAt = (i: number, s: number, e: number) => a.stars.filter((x) => x.i === i && x.e > s && x.s < e);

  a.months.forEach((M, k) => {
    const after = a.months[k + 1], span = (i: number): Span => (i < 30 ? M.t(i) : after.t(i - 30));
    if (!after || M.s > j(hi) + 3 || M.e < j(lo) - 3) return;
    for (const [id, ts, rule] of MONTHLY) if (!skip(id)) for (const t of ts) {
      const x = span(t), p = a.pick(x, rule), rise = rule === "moonrise" ? a.moonrise(p.n) : undefined;
      add(id, "vrat", [], rule, p, x, M, rise === undefined ? {} : { muhurta: rise === null ? null : [rise, a.day(p.n + 1).rise], why: { moonrise: rise && msFromJd(rise) } });
    }
    // A month that swallows the next one carries the Ekadashis of both.
    for (const m of M.extra ? [12] : M.lost === null ? [M.m] : [M.m, M.lost]) for (const half of [0, 1]) if (!skip(EKADASHIS[m][half])) {
      const E = span(10 + 15 * half), x = ekadashi(a, E, span(11 + 15 * half));
      add(EKADASHIS[m][half], "vrat", [], "ekadashi-smarta", x.pick, E, M, { muhurta: parana(a, span(11 + 15 * half), x.pick.n), also: [[x.vaishnava, "ekadashi-vaishnava"]] });
    }
    // Ganga Dussehra alone is kept in the extra month when Jyeshtha has one.
    if (M.m === 2 && a.months[k - 1]?.m !== 2 && !skip("ganga-dussehra")) {
      const x = span(9);
      add("ganga-dussehra", "festival", [], "purvahna", a.pick(x, "purvahna"), x, M, { also: M.extra && after.m === 2 ? [[a.pick(after.t(9), "purvahna").n, "regular-month"]] : [] });
    }
    if (M.extra) return;
    for (const m of M.lost === null ? [M.m] : [M.m, M.lost]) month(M, m, span);
  });

  function month(M: Month, m: number, span: (i: number) => Span) {
    const put = (id: string, kind: FestivalKind, regions: string[], rule: RuleId, p: Pick, i: number, more?: More) => add(id, kind, regions, rule, p, span(i), M, more);
    const held = (ok: boolean, f: number | undefined, start: number): Pick => (ok ? only(f!) : { n: start, held: f === undefined ? "neither" : "one", took: "first", share: null });
    const after = (i: number) => { const x = span(i), { start, at } = a.rises(x), f = at[0]; return { x, start, at, f, lasts: at.length ? (x.e - a.day(f).rise) / a.muhurta(f) : 0 }; };
    const gauri = (i: number): Pick => { const { start, at } = after(i); return at.length > 1 ? { n: at[1], held: "both", took: "second", share: null } : held(at.length > 0, at[0], start); };
    for (const [id, at, i, rule, kind = "festival", regions = []] of PLAIN) if (at === m && !skip(id)) {
      const x = span(i), { f, lasts, start } = after(i), p = rule === "udaya-three" ? held(lasts >= 3, f, start) : a.pick(x, rule);
      let more: More = {};
      if (rule === "moonrise") { const r = a.moonrise(p.n), eve = a.part("pradosh", p.n); more = { muhurta: meet(...eve, x.s, x.e) ?? eve, why: { moonrise: r && msFromJd(r) } }; }
      if (id === "dhanteras") more = { also: [[a.pick(x, "pradosh-later").n, "pradosh-later"]] };
      if (id === "vasant-panchami" || id === "saraswati-puja") more = { also: [[a.pick(x, "purvahna-first").n, "purvahna-first"]] };
      add(id, kind, regions, rule, p, x, M, more);
    }

    if (id !== undefined && !SPECIAL[m]?.includes(id)) return;
    if (m === 0) { const { start, f, lasts } = after(0); put("chaitra-navratri", "festival", [], "navaratra", held(lasts >= 1, f, start), 0); put("gangaur", "vrat", ["GJ", "HR", "MP", "RJ"], "gauri-tritiya", gauri(2), 2); }
    if (m === 1) {
      const x = span(2), both = a.pick(x, "akshaya-tritiya", { both: "second" }), share = a.pick(x, "akshaya-tritiya", { both: "second", partial: "more" });
      const short = both.held === "both" && (x.e - a.day(both.n).rise) / a.muhurta(both.n) <= 3;
      put("akshaya-tritiya", "festival", [], "akshaya-tritiya", short ? { ...both, n: both.n - 1, took: "first" } : both, 2, { also: [[share.n, "larger-share"], [a.pick(x, "udaya-later").n, "udaya-later"]] });
    }
    if (m === 1 || m === 2) {
      // The north and Odisha keep Savitri on the new Moon, the west and south on the full Moon.
      const i = m === 1 ? 29 : 14, x = span(i), start = a.dayOf(x.s), early = x.s <= a.day(start).rise + 18 * GHATI;
      put(m === 1 ? "vat-savitri" : "vat-purnima", "vrat", m === 1 ? [...HINDI, "OD"] : ["GA", "GJ", "KA", "MH"], "vat-savitri", { n: early ? start : start + 1, held: "one", took: early ? "first" : "second", share: null }, i, { muhurta: null, also: m === 1 ? [[a.pick(x, "udaya").n, "udaya"]] : [] });
    }
    if (m === 3) {
      const { start, f, lasts } = after(14);
      put("bahuda-yatra", "festival", ["OD"], "rath-return", only(a.pick(span(1), "udaya").n + 8), 1);
      put("guru-purnima", "festival", [], "udaya-three", held(lasts >= 3, f, start), 14);
    }
    if (m === 4) {
      put("hariyali-teej", "vrat", HINDI, "gauri-tritiya", gauri(2), 2);
      put("kajari-teej", "vrat", ["BR", "MP", "RJ", "UP"], "gauri-tritiya", gauri(17), 17);
      const { x, start, f, lasts } = after(4), spoilt = (x.s - a.day(start).rise) / a.muhurta(start), full = a.pick(span(14), "udaya").n;
      put("nag-panchami", "festival", [], "nag-panchami", held(lasts >= 3 || (lasts >= 2 && spoilt >= 3), f, start), 4);
      put("varalakshmi-vratam", "vrat", [...SOUTH, "TN"], "friday-before-purnima", only(full - mod(weekday(full) - 5, 7)), 14);
      rakhi(M, after(14)); janmashtami(M, span(22));
    }
    if (m === 5) {
      put("nuakhai", "festival", ["OD"], "ganesh-next", only(a.pick(span(3), "ganesh-chaturthi").n + 1), 4);
      put("hartalika-teej", "vrat", [...HINDI, "KA", "MH"], "gauri-tritiya", gauri(2), 2);
      const v = a.pick(span(11), "vamana-dvadashi"), joins = (i: number) => starAt(21, span(i).s, span(i).e).length > 0, { start, f, lasts } = after(13);
      put("vamana-jayanti", "jayanti", [], "vamana-dvadashi", !joins(11) && joins(10) ? { n: v.n - 1, held: "one", took: "first", share: null } : v, 11);
      put("anant-chaturdashi", "vrat", [], "udaya-three", held(lasts >= 3, f, start), 13);
    }
    if (m === 6) { durga(M, after, held); deepavali(M, span); }
    if (m === 7) {
      const { start, f, lasts } = after(0), bali = held(lasts >= 9, f, start), cows = a.pick(span(0), "pratipada-evening"), e = ekadashi(a, span(10), span(11)).pick.n + 1;
      put("govardhan-puja", "festival", [], "pratipada-evening", cows, 0, { muhurta: null, also: [[bali.n, "bali-pratipada"]] });
      put("bali-pratipada", "festival", ["GA", "KA", "MH"], "bali-pratipada", bali, 0, { muhurta: null, also: [[cows.n, "pratipada-evening"]] });
      const x = span(5), s = a.dayOf(x.s), six = x.s <= a.day(s).rise + 3 * a.muhurta(s) ? s : s + 1;
      put("chhath", "vrat", ["BR", "DL", "JH", "UP"], "chhath", only(six), 5, { muhurta: [a.day(six).set, a.day(six + 1).rise], also: [[a.pick(x, "udaya-later").n, "udaya-later"]] });
      put("tulsi-vivah", "festival", [], "parana-day", only(e), 11, { muhurta: a.part("pradosh", e), also: [[a.pick(span(11), "pradosh-later").n, "pradosh-later"]] });
    }
    if (m === 8) put("gita-jayanti", "jayanti", [], "ekadashi-eve", only(ekadashi(a, span(10), span(11)).pick.n), 10);
    if (m === 11) {
      const h = holika(a, span(14), span(15));
      put("holika-dahan", "festival", [], h.rule, h.pick, 14, { muhurta: h.window, why: { bhadra: iv(...h.B) }, also: [[h.text, "holika-dahan"]] });
      put("holi", "festival", [], "holi", only(h.pick.n + 1), 15, { also: [[h.text + 1, "holika-dahan"]] });
    }
  }
  type After = (i: number) => { x: Span; start: number; at: number[]; f: number | undefined; lasts: number };

  function rakhi(M: Month, { x, start, f, lasts }: ReturnType<After>) {
    const ok = lasts > 3, n = ok ? f! : start, B = a.bhadra(x), eve = a.part("pradosh", n), free = (s: number, e: number) => meet(Math.max(s, B[1]), e, x.s, x.e);
    const w = free(...a.part("aparahna", n)) ?? free(...eve) ?? free(a.day(n).rise, eve[1]) ?? [B[1], Math.min(x.e, a.day(n + 1).rise)];
    add("raksha-bandhan", "festival", [], "raksha-bandhan", ok ? only(n) : { n, held: f === undefined ? "neither" : "one", took: "first", share: null }, x, M, { muhurta: w, why: { bhadra: iv(...B) } });
  }
  function janmashtami(M: Month, x: Span) {
    let p = a.pick(x, "janmashtami", { both: "second", neither: "second" });
    const star = (n: number) => starAt(3, ...a.part("nishita", n)).length > 0;
    if (p.took === "second" && star(p.n - 1) && !star(p.n)) p = { ...p, n: p.n - 1, took: "first" };
    add("janmashtami", "jayanti", [], "janmashtami", p, x, M, { star: starAt(3, x.s - 0.5, x.e + 0.5)[0], muhurta: a.part("nishita", p.n), also: [[a.pick(x, "janmashtami-vaishnava").n, "janmashtami-vaishnava"]] });
  }
  function durga(M: Month, after: After, held: (ok: boolean, f: number | undefined, start: number) => Pick) {
    const one = after(0), eight = after(7), nine = after(8), ten = M.t(9), s = nine.start;
    add("sharad-navratri", "festival", [], "navaratra", held(one.lasts >= 1, one.f, one.start), one.x, M);
    const joined = eight.at.length > 0 && eight.x.e - a.day(eight.f!).rise >= GHATI && (eight.at.length > 1 || nine.at.length > 0);
    add("durga-ashtami", "festival", [], "maha-ashtami", held(joined, eight.f, eight.start), eight.x, M);
    const noon = nine.f !== undefined && nine.x.e >= (a.day(nine.f).rise + a.day(nine.f).set) / 2, p = held(noon, nine.f, s), dusk = nine.x.s <= a.day(s).set - 3 * a.muhurta(s) ? s : s + 1;
    add("maha-navami", "festival", [], "navami-midday", p, nine.x, M, { also: [[dusk, "maha-navami"]] });
    let v = a.pick(ten, "vijaya-dashami");
    const n = v.n, late = (q: number) => starAt(21, ...a.part("aparahna", q)).length > 0, sliver = v.held === "both" && v.share![0] * 3 * a.muhurta(n) < GHATI;
    if (sliver || (late(n + 1) && !late(n) && (v.held !== "one" || ten.e - a.day(n + 1).rise >= 3 * a.muhurta(n + 1)))) v = { ...v, n: n + 1, took: "second" };
    // Its hour is Vijaya, the eleventh muhurta of the day.
    const d = a.day(v.n), u = a.muhurta(v.n);
    add("dussehra", "festival", [], "vijaya-dashami", v, ten, M, { star: starAt(21, ten.s - 0.5, ten.e + 0.5)[0], muhurta: [d.rise + 10 * u, d.rise + 11 * u] });
    add("ayudha-puja", "festival", [...SOUTH, "TN"], "dussehra-eve", only(v.n - 1), nine.x, M, { also: [[p.n, "navami-midday"]] });
    // Saraswati is called under Mula and sent off under Shravana, each by the star's first quarter.
    for (const [id, i] of [["saraswati-avahan", 18], ["saraswati-visarjan", 21]] as const) {
      const x = starAt(i, M.s, M.t(14).e)[0];
      if (!x) continue;
      const n = a.dayOf(x.s), day = x.s < a.day(n).set;
      add(id, "festival", ["GJ", "KA", "MH"], "star-first-quarter", day ? only(n) : { n: n + 1, held: "one", took: "second", share: null }, null, null, { star: x });
    }
  }
  function deepavali(M: Month, span: (i: number) => Span) {
    const c = span(28), x = span(29), dawn = (n: number) => a.part("moonrise-before-dawn", n)[0];
    let p = a.pick(c, "naraka-chaturdashi", { both: "first", neither: "second" });
    if (p.held === "neither") { const n = a.dayOf(c.s) + 1; if (c.s > dawn(n) && c.s < a.day(n).rise) p = { ...p, n, took: "first" }; }
    const bath: [number, number] = [Math.min(dawn(p.n), a.day(p.n).rise - GHATI), a.day(p.n).rise];
    add("naraka-chaturdashi", "festival", [], "naraka-chaturdashi", p, c, M, { muhurta: bath });
    add("deepavali-south", "festival", ["KL", "PY", "TN"], "naraka-chaturdashi", p, c, M, { muhurta: bath });
    const two = a.pick(x, "lakshmi-puja", { both: "second", neither: "second" }), thin = two.held === "both" && x.e - a.day(two.n).set <= GHATI;
    const text = thin ? two.n - 1 : two.n, last = a.dayOf(x.e), d = a.day(last), next = span(30), long = x.e > d.rise + 0.75 * (d.set - d.rise) && next.e - next.s > 1;
    add("diwali", "festival", [], "pradosh", a.pick(x, "pradosh"), x, M, { also: [[text, "lakshmi-puja"], ...(long ? [[last, "lakshmi-puja-long"] as [number, RuleId]] : [])] });
  }

  if (id === undefined || !LUNAR.has(id)) a.entries.forEach((x, k) => {
    const next = a.entries[k + 1], n = a.dayOf(x.t);
    if (!next || n < lo - 40 || n > hi + 5) return;
    const why = { sankranti: { sign: x.sign, at: msFromJd(x.t) } }, h = punya(a, x), own = (id: string, kind: FestivalKind, regions: string[], rule: RuleId, day: number, more: More = {}) => add(id, kind, regions, rule, only(day), null, null, { why, ...more });
    own("sankranti-" + SIGN_IDS[x.sign], "sankranti", [], x.sign === 9 ? "makara-punya" : "punya-kala", h.n, { muhurta: h.window });
    const tamil = monthStart(a, x, "tamil"), ends = monthStart(a, next, "tamil"), kerala = monthStart(a, x, "malayalam"), bengal = monthStart(a, x, "bengali"), civil = dayNo(civilAt(msFromJd(x.t), place.zone));
    if (x.sign === 0) {
      own("puthandu", "newyear", ["PY", "TN"], "tamil-month", tamil); own("vishu", "newyear", ["KL"], "vishu", n + 1); own("pana-sankranti", "newyear", ["OD"], "transit-date", civil, { also: [[n, "transit-day"]] });
      own("vaisakhi", "newyear", ["CH", "DL", "HP", "HR", "PB"], "punjab-month", n); own("pohela-boishakh", "newyear", ["TR", "WB"], "bengal-month", bengal); own("rongali-bihu", "newyear", ["AS"], "bengal-month", bengal);
    }
    if (x.sign === 2) own("raja-sankranti", "festival", ["OD"], "transit-date", civil, { also: [[n, "transit-day"]] });
    if (x.sign === 4) own("chingam-one", "newyear", ["KL"], "kerala-month", kerala);
    if (x.sign === 5) own("vishwakarma-puja", "festival", [...BENGAL, "BR", "JH", "OD"], "transit-date", bengal - 1);
    if (x.sign === 9) {
      own("makar-sankranti", "festival", [], "makara-punya", h.n, { muhurta: h.window, also: [[n, "transit-day"]] });
      own("lohri", "festival", ["CH", "DL", "HP", "HR", "JK", "PB"], "month-eve", n - 1);
      own("poush-sankranti", "festival", ["TR", "WB"], "transit-date", bengal - 1); own("magh-bihu", "festival", ["AS"], "transit-date", bengal - 1);
      own("bhogi", "festival", [...SOUTH, "PY", "TN"], "month-eve", tamil - 1); own("pongal", "festival", ["PY", "TN"], "tamil-month", tamil); own("mattu-pongal", "festival", ["PY", "TN"], "month-eve", tamil + 1);
    }
    // Festivals of a star within a solar month; of two, the later.
    const star = (id: string, region: string[], i: number, rule: RuleId) => {
      if (skip(id)) return;
      const hit = starAt(i, x.t - 2, next.t + 2).map((s) => ({ s, p: a.pick(s, rule) })).filter(({ p }) => p.n >= tamil && p.n < ends).at(-1);
      if (!hit) return;
      let { s, p } = hit;
      if (rule === "star-purnima" && p.held === "both") {
        // The full Moon settles it between two days that both have the star at midday.
        const f = p.took === "first" ? p.n : p.n - 1, full = a.months.map((M) => M.t(14)).find((P) => Math.abs(P.s - s.s) < 4), c = [f, f + 1].map((q) => (full ? a.share(full, "madhyahna", q) : 0));
        if (c[0] !== c[1]) p = { ...p, n: c[0] > c[1] ? f : f + 1, took: c[0] > c[1] ? "first" : "second" };
      }
      add(id, "festival", region, rule, p, null, null, { why, star: s });
    };
    if (x.sign === 1) star("vaikasi-visakam", ["TN"], 15, "star-purnima");
    if (x.sign === 4) star("onam", ["KL"], 21, "onam");
    if (x.sign === 7) star("karthigai-deepam", ["PY", "TN"], 2, "star-evening");
    if (x.sign === 8) star("arudra-darshan", ["TN"], 5, "star-dawn");
    if (x.sign === 9) star("thaipusam", ["TN"], 7, "star-purnima");
    if (x.sign === 11) star("panguni-uthiram", ["TN"], 11, "star-purnima");
  });

  // Vaikuntha Ekadashi is whichever bright Ekadashi falls while the Sun is in Dhanu. The temple doors open at its sunrise, as at Tirumala.
  if (!skip("vaikuntha-ekadashi")) for (const M of a.months) if (Math.floor(a.sun(M.t(10).e) / 30) === 8) {
    const e = ekadashi(a, M.t(10), M.t(11)), p = a.pick(M.t(10), "udaya");
    add("vaikuntha-ekadashi", "vrat", ["AP", "KA", "KL", "TG", "TN"], "udaya", p, M.t(10), M, { muhurta: parana(a, M.t(11), p.n), also: [[e.pick.n, "ekadashi-smarta"], [e.vaishnava, "ekadashi-vaishnava"]] });
  }
  return out.sort((p, q) => dayNo(p.date) - dayNo(q.date) || (p.id < q.id ? -1 : 1));
}

export interface SolarDate {
  /** 0 = the month of the Sun in Mesha (Chittirai, Medam, Boishakh, Baisakha, Bohag, Vaisakh) to 11 = Meena. */
  month: number; day: number; year: number; era: "thiruvalluvar" | "kollam" | "bangabda" | "odia-san" | "bhaskarabda" | "bikrami";
  /** Civil date of the month's first day, and the rule that fixed it. */
  start: Ymd; rule: RuleId;
  /** Tamil only: the year's place in the cycle of sixty, 0 = Prabhava. */
  cycle?: number;
}
/** A civil date in a region's solar calendar. */
export async function solarDate(eph: Ephemeris, date: Ymd, place: Place, system: SolarSystem): Promise<SolarDate> {
  const n = dayNo(date), j = n + 2440587.5;
  await eph.cover(j - 500, j + 100);
  const a = new Almanac(eph, place, j - 400, j + 40), starts = a.entries.map((x) => ({ sign: x.sign, n: monthStart(a, x, system) })).filter((x) => x.n <= n), now = starts.at(-1)!;
  const since = (sign: number) => ymd(starts.filter((x) => x.sign === sign).at(-1)!.n).year, out = { month: now.sign, day: n - now.n + 1, start: ymd(now.n), rule: MONTH_RULE[system] };
  switch (system) {
    // The Tamil Nadu state year turns at Thai; the named year of the sixty at Chittirai (1987 = Prabhava).
    case "tamil": return { ...out, year: since(9) + 31, era: "thiruvalluvar", cycle: mod(since(0) - 1987, 60) };
    case "malayalam": return { ...out, year: since(4) - 824, era: "kollam" };
    case "bengali": return { ...out, year: since(0) - 593, era: "bangabda" };
    case "assamese": return { ...out, year: since(0) - 593, era: "bhaskarabda" };
    case "punjabi": return { ...out, year: since(0) + 57, era: "bikrami" };
    // Odisha's San turns at Sunia, the bright twelfth of Bhadrapada, not with the solar year.
    case "odia": { const turns = a.months.filter((M) => M.m === 5 && !M.extra).map((M) => a.pick(M.t(11), "udaya").n).filter((x) => x <= n); return { ...out, year: ymd(turns.at(-1)!).year - 592, era: "odia-san" }; }
  }
}

/** The lunar years a date falls in: Shaka and Vikram turn at Chaitra's new Moon, Gujarat's Vikram the day after Diwali. `cycle` is the southern name of the year, 0 = Prabhava. */
export async function lunarYears(eph: Ephemeris, date: Ymd, place: Place): Promise<{ shaka: number; vikram: number; vikramGujarat: number; cycle: number }> {
  const n = dayNo(date), j = n + 2440587.5;
  await eph.cover(j - 500, j + 100);
  const a = new Almanac(eph, place, j - 430, j + 40);
  // An extra Chaitra already opens the year.
  const last = (m: number) => ymd(a.months.filter((M, k) => (M.m === m || M.lost === m) && a.months[k - 1]?.m !== m).map((M) => a.pick(M.t(0), "udaya").n).filter((x) => x <= n).at(-1)!).year;
  const shaka = last(0) - 78;
  return { shaka, vikram: shaka + 135, vikramGujarat: last(7) + 57, cycle: mod(shaka + 11, 60) };
}
