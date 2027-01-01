/** Nadi methods: links between planets by sign distance (Bhrigu Nandi Nadi), rounds and progressions, the Bhrigu Bindu, the Bhrigu Chakra, the 150 parts of a sign, and
 *  significators by planet, star lord and sub lord.
 *  BNN is R. G. Rao, Bhrigu Nandi Nadi; DK is Deva Keralam (Chandra Kala Nadi), tr. R. Santhanam, book 3; PM is Prasna Marga. Lists that only later writers give say so. */
import { diff, mod, norm360 } from "../angle.ts";
import { aspectsSign, grahaLon, type Chart } from "../chart.ts";
import type { Ephemeris } from "../ephemeris.ts";
import { root } from "../sky.ts";
import { DAY_MS, jdFromMs, msFromJd } from "../time.ts";
import type { Stay } from "../transits.ts";
import { degIn, element, GRAHAS, houseFrom, LORDS, modality, nakOf, natural, signOf, SIGNS, VIM_ORDER, type Graha } from "../zodiac.ts";
import { housesOf, KP_QUESTIONS, type KpFrame } from "./kp-deep.ts";

// ---------------------------------------------------------------- karakas
/** What each planet stands for (BNN intro and charts). A Nadi reading starts from the planet of the matter, never from the ascendant. */
export interface NadiKaraka { id: string; name: string; planet: Graha; woman?: Graha; about: string; source: string }
export const NADI_KARAKAS: readonly NadiKaraka[] = [
  { id: "jiva", name: "Jiva karaka", planet: "Ju", woman: "Ve", about: "the person, and the one who enjoys the fruit", source: "BNN intro and chart 1; Venus for a woman is the later schools' rule" },
  { id: "karma", name: "Karma karaka", planet: "Sa", about: "work done and livelihood", source: "BNN intro and chart 1" },
  { id: "deha", name: "Deha karaka", planet: "Mo", about: "the body", source: "no Nadi text we found names one; the Moon is taken because PM 5.19 draws the body's point from it" },
  { id: "father", name: "Father", planet: "Su", about: "father, and standing with the state", source: "BNN chart 1" }, { id: "mother", name: "Mother", planet: "Mo", about: "mother; also an elder sister", source: "BNN chart 1" },
  { id: "brother", name: "Brothers", planet: "Ma", about: "brothers; land and machines", source: "BNN chart 1" }, { id: "learning", name: "Learning", planet: "Me", about: "education; also trade", source: "BNN intro" },
  { id: "marriage", name: "Marriage", planet: "Ve", woman: "Ma", about: "wife, or husband in a woman's chart; money", source: "BNN intro and charts of women" }, { id: "children", name: "Children", planet: "Ju", about: "birth of children", source: "BNN intro" },
  { id: "pilgrimage", name: "Faith", planet: "Ke", about: "pilgrimage, when Jupiter comes to its sign", source: "BNN intro" },
];

// ---------------------------------------------------------------- links
/** A planet's seats: where it stands, the sign behind when retrograde, and its own sign when it has exchanged with that sign's lord. */
export type SeatVia = "place" | "look-back" | "exchange";
export interface Seat { sign: number; via: SeatVia; with?: Graha }
/** The minimum a Nadi reading needs. The nodes always move backward but the books do not give them a second seat. */
export interface NadiChart { signs: Record<Graha, number>; retro: Graha[] }
export const nadiChart = (c: Chart): NadiChart => ({ signs: { ...c.signs }, retro: GRAHAS.filter((g) => c.p[g].retro && g !== "Ra" && g !== "Ke") });
export function seats(n: NadiChart, g: Graha): Seat[] {
  const out: Seat[] = [{ sign: n.signs[g], via: "place" }], lord = LORDS[n.signs[g]];
  if (n.retro.includes(g)) out.push({ sign: mod(n.signs[g] - 1, 12), via: "look-back" });
  if (lord !== g && g !== "Ra" && g !== "Ke" && LORDS[n.signs[lord]] === g) out.push({ sign: n.signs[lord], via: "exchange", with: lord });
  return out;
}
/** `with` the same sign, `trine` 5th or 9th (one direction, so as good as together), `next` the 2nd: what comes to it, `before` the 12th: what lies behind it, `facing` the 7th, `across` 3rd or 11th, the trine of the facing sign. */
export type NadiTie = "with" | "trine" | "next" | "before" | "facing" | "across";
const TIE: Partial<Record<number, NadiTie>> = { 0: "with", 4: "trine", 8: "trine", 1: "next", 11: "before", 6: "facing", 2: "across", 10: "across" };
export const TIE_RANK: readonly NadiTie[] = ["with", "trine", "facing", "next", "before", "across"];
export interface NadiLink { planet: Graha; tie: NadiTie; via: SeatVia; /** 1 friend, 0 neutral, -1 enemy by nature, as the planet being read feels it. */ feeling: -1 | 0 | 1 }
/** Every planet tied to one planet, strongest tie first. Placement counts before look-back and exchange; the nodes are not read as facing or across (later writers' rule), only together, in trine and on either side. */
export function nadiLinks(n: NadiChart, g: Graha): NadiLink[] {
  const mine = seats(n, g), node = (x: Graha) => x === "Ra" || x === "Ke";
  return GRAHAS.filter((x) => x !== g).flatMap((x) => {
    const seen = new Map<NadiTie, SeatVia>();
    for (const [a, b] of [...mine.map((s) => [s, seats(n, x)[0]]), ...seats(n, x).slice(1).map((s) => [mine[0], s])]) {
      const tie = TIE[mod(b.sign - a.sign, 12)], via = a.via !== "place" ? a.via : b.via;
      if (tie && !seen.has(tie) && !((node(g) || node(x)) && (tie === "facing" || tie === "across") && !(node(g) && node(x)))) seen.set(tie, via);
    }
    return [...seen].map(([tie, via]) => ({ planet: x, tie, via, feeling: natural(g, x) }));
  }).sort((a, b) => TIE_RANK.indexOf(a.tie) - TIE_RANK.indexOf(b.tie) || GRAHAS.indexOf(a.planet) - GRAHAS.indexOf(b.planet));
}
/** Planets by the four directions, one for each trine: fire east, earth south, air west, water north. */
export const DIRECTIONS = ["East", "South", "West", "North"] as const;
export const directionGroups = (n: NadiChart): { direction: string; signs: number[]; planets: { planet: Graha; via: SeatVia }[] }[] =>
  DIRECTIONS.map((direction, e) => ({ direction, signs: [e, e + 4, e + 8], planets: GRAHAS.flatMap((g) => seats(n, g).filter((s) => element(s.sign) === e).slice(0, 1).map((s) => ({ planet: g, via: s.via }))) }));
export interface NadiReading { karaka: NadiKaraka; planet: Graha; sign: number; /** Lord of its sign; its state colours the whole matter. */ lord: Graha; seats: Seat[]; links: NadiLink[]; helps: Graha[]; hinders: Graha[] }
/** Each matter read from its own planet. */
export function nadiReading(n: NadiChart, woman = false): NadiReading[] {
  return NADI_KARAKAS.map((karaka) => {
    const planet = (woman && karaka.woman) || karaka.planet, links = nadiLinks(n, planet), near = links.filter((l) => l.tie !== "across"), pick = (f: number) => [...new Set(near.filter((l) => l.feeling === f).map((l) => l.planet))];
    return { karaka, planet, sign: n.signs[planet], lord: LORDS[n.signs[planet]], seats: seats(n, planet), links, helps: pick(1), hinders: pick(-1) };
  });
}

// ---------------------------------------------------------------- rounds and progressions
export type Mover = "Ju" | "Sa" | "Ra" | "Ke";
const WAY: Record<Mover, 1 | -1> = { Ju: 1, Sa: 1, Ra: -1, Ke: -1 };
/** Years in a sign. `year` is the progression: every mover takes one sign a year. `round` is how BNN times its charts: Jupiter a year to a sign, but Saturn two and a half and the nodes a year and a half, their real mean pace. */
export type Pace = "year" | "round";
const SPAN: Record<Mover, number> = { Ju: 1, Sa: 29.457 / 12, Ra: 18.613 / 12, Ke: 18.613 / 12 };
/** Sign a mover has reached in a running year of life (1 for the first), counted in whole signs from its birth sign. */
export const progressed = (n: NadiChart, g: Mover, year: number): number => mod(n.signs[g] + WAY[g] * (year - 1), 12);
export interface Contact { mover: Mover; sign: number; /** Age in years when the stay begins and ends. */ from: number; to: number; round: number; /** Natal planets in the sign, retrograde ones looking back on it from the next, and those in its trines and facing it. */ meets: Graha[]; back: Graha[]; trine: Graha[]; faces: Graha[] }
const met = (n: NadiChart, mover: Mover, sign: number) => { const at = (d: number[]) => GRAHAS.filter((g) => seats(n, g).some((s) => s.via !== "exchange" && d.includes(mod(s.sign - sign, 12)))); return { mover, sign, meets: GRAHAS.filter((g) => n.signs[g] === sign), back: n.retro.filter((g) => mod(n.signs[g] - 1, 12) === sign), trine: at([4, 8]), faces: at([6]) }; };
/** The order in which a mover comes to the planets of the chart. */
export function contacts(n: NadiChart, g: Mover, years = 84, pace: Pace = "round"): Contact[] {
  const span = pace === "year" ? 1 : SPAN[g], out: Contact[] = [];
  for (let k = 0; k * span < years; k++) out.push({ ...met(n, g, mod(n.signs[g] + WAY[g] * k, 12)), from: k * span, to: (k + 1) * span, round: Math.floor(k / 12) + 1 });
  return out;
}
/** The same for the real sky: give it the stays from `stays()` in transits.ts. */
export const stayContacts = (n: NadiChart, g: "Ju" | "Sa", list: Stay[]) => list.map((s) => ({ ...met(n, g, s.sign), start: s.start, end: s.end }));

// ---------------------------------------------------------------- Bhrigu Bindu
export interface BhriguBindu { lon: number; sign: number; deg: number; nak: number; house: number; lord: Graha; starLord: Graha }
/** Middle of the arc from Rahu forward to the Moon; `short` takes the shorter arc instead, which can give the opposite point. */
export function bhriguBindu(c: Chart, arc: "forward" | "short" = "forward"): BhriguBindu {
  const gap = norm360(c.p.Mo.lon - c.p.Ra.lon), lon = norm360(c.p.Ra.lon + (arc === "short" && gap > 180 ? gap - 360 : gap) / 2), sign = signOf(lon), nak = nakOf(lon).index;
  return { lon, sign, deg: degIn(lon), nak, house: houseFrom(sign, c.ascSign), lord: LORDS[sign], starLord: VIM_ORDER[nak % 9] };
}
export interface PointPass { planet: Graha; ms: number; /** On the point, or opposite it. */ kind: "on" | "facing"; retro: boolean }
/** When moving planets cross a point or its opposite. Needs the daily tables for the whole stretch (`eph.cover`). */
export function passes(eph: Ephemeris, c: Chart, lon: number, planets: Graha[], fromMs: number, toMs: number): PointPass[] {
  const out: PointPass[] = [], a = jdFromMs(fromMs), b = jdFromMs(toMs);
  for (const g of planets) {
    const off = (jd: number) => diff(grahaLon(eph, g, jd, c.settings), lon), step = g === "Mo" ? 0.5 : g === "Su" || g === "Me" || g === "Ve" || g === "Ma" ? 1 : 3;
    for (let t = a, x = off(a); t < b; ) {
      const t2 = Math.min(b, t + step), y = off(t2), fold = Math.abs(x) > 90;
      // Opposite the point the difference jumps between 180 and -180, so it is measured from there.
      const turn = (v: number) => (v > 0 ? v - 180 : v + 180), p = fold ? turn(x) : x, q = fold ? turn(y) : y;
      if (p <= 0 !== q <= 0) out.push({ planet: g, ms: msFromJd(root((z) => (fold ? turn(off(z)) : off(z)), t, t2)), kind: fold ? "facing" : "on", retro: q < p });
      t = t2; x = y;
    }
  }
  return out.sort((p, q) => p.ms - q.ms);
}

// ---------------------------------------------------------------- Bhrigu Chakra
/** Lords of the twelve-year turns as modern teachers give them. */
export const CHAKRA_LORDS: readonly Graha[] = ["Mo", "Me", "Ve", "Su", "Ma", "Ju", "Sa", "Ra", "Ke"];
export interface ChakraYear {
  year: number; from: number; to: number; house: number; sign: number; lord: Graha; lordHouse: number; planets: Graha[]; seenBy: Graha[];
  turn: number; turnLord: Graha | null; /** The same count made from the sign of the turn's lord. */ second: { sign: number; planets: Graha[] } | null;
  /** A planet in the active sign speaks when the year has run as far as its degree: 30 degrees to the year. */ triggers: { planet: Graha; ms: number }[];
}
/** Bhrigu Chakra Paddhati: the first year of life belongs to house 1, the second to house 2, and round again every twelve (as taught by Saptarishis Astrology and later writers; no old verse is known). Years run from birthday to birthday. */
export function chakraYear(c: Chart, year: number): ChakraYear {
  const birthday = (k: number) => { const d = new Date(c.ms); d.setUTCFullYear(d.getUTCFullYear() + k); return d.getTime(); };
  const house = mod(year - 1, 12) + 1, sign = mod(c.ascSign + house - 1, 12), from = birthday(year - 1), to = birthday(year), turn = Math.floor((year - 1) / 12) + 1, turnLord = CHAKRA_LORDS[turn - 1] ?? null, inSign = (s: number) => GRAHAS.filter((g) => c.signs[g] === s), lord = LORDS[sign];
  const other = turnLord && mod(c.signs[turnLord] + house - 1, 12);
  return { year, from, to, house, sign, lord, lordHouse: c.p[lord].house, planets: inSign(sign), seenBy: GRAHAS.filter((g) => aspectsSign(c, g, sign)), turn, turnLord, second: other === null ? null : { sign: other, planets: inSign(other) },
    triggers: inSign(sign).map((planet) => ({ planet, ms: from + (c.p[planet].deg / 30) * (to - from) })).sort((a, b) => a.ms - b.ms) };
}
/** Running year of life at an instant, by birthdays. */
export function chakraAt(c: Chart, ms: number): ChakraYear | null {
  if (ms < c.ms) return null;
  let year = Math.max(1, Math.floor((ms - c.ms) / (365.2425 * DAY_MS)));
  while (chakraYear(c, year).to <= ms) year++;
  return chakraYear(c, year);
}

// ---------------------------------------------------------------- the 150 parts of a sign
/** DK 5729-5730, from the Sanskrit on page 276. */
export const NADI_NAMES: readonly string[] = (
  "Vasudha Vaishnavi Brahmi Kalakuta Shankari Sudhakarasama Saumya Sura Maya Manohara Madhvi Manjusvana Ghora Kumbhini Kutila Prabha Para Payasvini Mala Jagati Jharjhari Dhruva Musala Mudgala Pasha Champaka Damini Mahi Kalusha Kamala " +
  "Kanta Kaala Karikara Kshama Durdhara Durbhaga Vishva Vishirna Vihvala Anila Bhima Sukhaprada Snigdha Sodara Surasundari Amritaprashini Kaala Kamadrikkaravirini Gahvara Kundini Kanta Vishakhya Vishanashini Nirmada Shitala Nimna Prita Priyavivardhani Managhna Durbhaga " +
  "Chitra Vichitra Chirajivini Bhupa Gadahara Nala Galavi Nirmala Nadi Sudha Amritamshuga Kali Kalika Kalushankura Trailokyamohanakari Mahamaya Sushitala Sukhada Suprabha Shobha Shobhana Shivada Shiva Bala Jvala Gada Gadha Sutana Sumanohara Somavalli " +
  "Somalata Mangala Mudrika Sudha Mela Apavarga Pashyata Navanita Nishachari Nivritti Nirgata Sara Samaga Samada Sama Vishvambhara Kumari Kokila Kunjarakriti Indra Svaha Svadha Vahni Pita Yaksha Achalaprabha Sarini Madhura Maitri Harini " +
  "Haarini Maruta Dhananjaya Dhanakari Dhanada Kachchapa Ambuja Ishani Shulini Raudri Shivashivakari Kala Kunda Mukunda Parata Kadali Smara Basita Kodala Kokilamsha Kamini Kalashodbhava Viraprasu Sangara Shatayajna Shatavari Sragvi Patalini Nagapankaja Parameshvari"
).split(" ");
/** `even` cuts a sign into 150 parts of 12 minutes, as Santhanam's notes to DK work them. `uneven` takes every edge of the sixteen divisional charts together, which also makes 150 parts (Jagannatha Hora's second way). */
export type NadiCut = "even" | "uneven";
export const NADI_EDGES: readonly number[] = (() => {
  const all = [5, 10, 12, 18, 20, 25]; for (const d of [1, 2, 3, 4, 7, 9, 10, 12, 16, 20, 24, 27, 40, 45, 60]) for (let k = 0; k <= d; k++) all.push((30 * k) / d);
  return all.sort((a, b) => a - b).filter((x, i, l) => !i || x - l[i - 1] > 1e-9);
})();
export interface NadiAmsha { sign: number; /** 1-150 from the start of the sign. */ part: number; /** 1-150 in the list of names, which fixed signs run backwards and dual signs begin at the 76th. */ number: number; name: string; half: 1 | 2; from: number; to: number; /** Handle for looking up a reading, such as "4.37a": sign 1-12, number in the list, first or second half. */ key: string }
export function nadiAmsha(lon: number, cut: NadiCut = "even"): NadiAmsha {
  const sign = signOf(lon), deg = degIn(lon), even = (k: number) => k / 5, edge = cut === "even" ? even : (k: number) => NADI_EDGES[k]; let part = 150;
  while (part > 1 && deg < edge(part - 1) - 1e-9) part--;
  const number = [part, 151 - part, mod(part + 74, 150) + 1][modality(sign)], from = edge(part - 1), to = edge(part), half = deg < (from + to) / 2 - 1e-9 ? 1 : 2;
  return { sign, part, number, name: NADI_NAMES[number - 1], half, from, to, key: `${sign + 1}.${number}${half === 1 ? "a" : "b"}` };
}
/** Where a named part lies in a sign: the lookup the other way. */
export function nadiSpan(sign: number, number: number, cut: NadiCut = "even"): { from: number; to: number } {
  const part = [number, 151 - number, mod(number - 76, 150) + 1][modality(sign)];
  return cut === "even" ? { from: (part - 1) / 5, to: part / 5 } : { from: NADI_EDGES[part - 1], to: NADI_EDGES[part] };
}
export const nadiLabel = (a: NadiAmsha) => `${SIGNS[a.sign].en} ${a.name}, ${a.half === 1 ? "first" : "second"} half`;

// ---------------------------------------------------------------- planet, star lord and sub lord
export interface NadiScript { planet: Graha; star: Graha; sub: Graha; /** Houses each of the three stands for, by where it sits and what it rules. */ own: number[]; byStar: number[]; bySub: number[]; /** Matters whose every house is found among the three, and whose opposing houses the sub lord does not give. Health and danger are never listed. */ promises: string[] }
/** The stellar Nadi script: a planet gives the houses of its star lord, in the manner of its sub lord (the Krishnamurti rule read planet by planet, as Nadi writers after him do). */
export const nadiScript = (f: KpFrame): NadiScript[] => GRAHAS.map((planet) => {
  const p = f.planets[planet], direct = (g: Graha) => [...new Set([f.planets[g].house, ...f.planets[g].rules])].sort((a, b) => a - b), own = direct(planet), byStar = direct(p.starLord), bySub = direct(p.subs[0]), all = new Set([...own, ...byStar, ...bySub]);
  return { planet, star: p.starLord, sub: p.subs[0], own, byStar, bySub, promises: KP_QUESTIONS.filter((q) => !q.grave && q.want.every((h) => all.has(h)) && !bySub.some((h) => q.against.includes(h))).map((q) => q.id) };
});
/** Houses with the nodes' agency and star level taken in, for comparison with `nadiScript`. */
export const fullHouses = (f: KpFrame): Record<Graha, number[]> => Object.fromEntries(GRAHAS.map((g) => [g, housesOf(f, g)])) as Record<Graha, number[]>;
