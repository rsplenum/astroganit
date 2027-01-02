/**
 * Ashtakavarga complete: who gives each point (prastara), each planet's row (bhinna), the whole (sarva), the two reductions,
 * the pinda, the eight parts of a sign (kakshya) with transit scores, and the counts the old books build on them.
 *
 * Rules: Brihat Parashara Hora Shastra (BPHS, chapters of the Santhanam edition: 66 tables, 67 trikona, 68 ekadhipatya, 69 pinda,
 * 70 uses, 72 samudaya), Brihat Jataka 9 (Varahamihira), and C. S. Patel and C. A. Subramania Aiyar's "Ashtakavarga", a collection of the
 * older verses ("Aiyar" below, chapter and verse of the book). Where they differ the reading is a named option. With no options the rows,
 * the whole, the reductions and the pindas are those of `ashtakavarga()` in ../ashtakavarga.ts.
 *
 * The timing numbers are returned as a star and a sign, nothing more: the books tie some of them to loss, and this module does not.
 */
import { norm360 } from "../angle.ts";
import { COMBUST, grahaLon, type Chart } from "../chart.ts";
import type { Ephemeris } from "../ephemeris.ts";
import { vargaSign } from "../vargas.ts";
import { GRAHAS, houseFrom, LORDS, SEVEN, signOf, type Graha } from "../zodiac.ts";

/** Givers of points: the seven planets and the ascendant. */
export type Giver = Exclude<Graha, "Ra" | "Ke"> | "As";
/** Takers of points: those eight, and Rahu in the Yavana school. */
export type Taker = Giver | "Ra";
export const GIVERS = [...SEVEN, "As"] as Giver[];
const PLANETS = SEVEN as Exclude<Giver, "As">[];
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const by = <K extends string, T>(keys: readonly K[], f: (k: K) => T) => Object.fromEntries(keys.map((k) => [k, f(k)])) as Record<K, T>;

/* ---------------------------------------------------- tables ---------------------------------------------------- */

/** Houses from each giver (in the order of GIVERS) where the taker gains a point. Brihat Jataka 9.1-7. */
const VARAHAMIHIRA: Record<Exclude<Giver, "As">, string[]> = {
  Su: ["1 2 4 7 8 9 10 11", "3 6 10 11", "1 2 4 7 8 9 10 11", "3 5 6 9 10 11 12", "5 6 9 11", "6 7 12", "1 2 4 7 8 9 10 11", "3 4 6 10 11 12"],
  Mo: ["3 6 7 8 10 11", "1 3 6 7 10 11", "2 3 5 6 9 10 11", "1 3 4 5 7 8 10 11", "1 4 7 8 10 11 12", "3 4 5 7 9 10 11", "3 5 6 11", "3 6 10 11"],
  Ma: ["3 5 6 10 11", "3 6 11", "1 2 4 7 8 10 11", "3 5 6 11", "6 10 11 12", "6 8 11 12", "1 4 7 8 9 10 11", "1 3 6 10 11"],
  Me: ["5 6 9 11 12", "2 4 6 8 10 11", "1 2 4 7 8 9 10 11", "1 3 5 6 9 10 11 12", "6 8 11 12", "1 2 3 4 5 8 9 11", "1 2 4 7 8 9 10 11", "1 2 4 6 8 10 11"],
  Ju: ["1 2 3 4 7 8 9 10 11", "2 5 7 9 11", "1 2 4 7 8 10 11", "1 2 4 5 6 9 10 11", "1 2 3 4 7 8 10 11", "2 5 6 9 10 11", "3 5 6 12", "1 2 4 5 6 7 9 10 11"],
  Ve: ["8 11 12", "1 2 3 4 5 8 9 11 12", "3 5 6 9 11 12", "3 5 6 9 11", "5 8 9 10 11", "1 2 3 4 5 8 9 10 11", "3 4 5 8 9 10 11", "1 2 3 4 5 8 9 11"],
  Sa: ["1 2 4 7 8 10 11", "3 6 11", "3 5 6 10 11 12", "6 8 9 10 11 12", "5 6 11 12", "6 11 12", "3 5 6 11", "1 3 4 6 10 11"],
};
/** The ascendant's own row, 49 points (BPHS 66.65-68; Aiyar II.18-21): the same in every school that has one. */
const LAGNA = ["3 4 6 10 11 12", "3 6 10 11 12", "1 3 6 10 11", "1 2 4 6 8 10 11", "1 2 4 5 6 7 9 10 11", "1 2 3 4 5 8 9", "1 3 4 6 10 11", "3 6 10 11"];
/** Rahu's row, 43 points, of the Yavanas (Aiyar II.22). It is never added to the whole. */
const RAHU = ["1 2 3 5 7 8 10", "1 3 5 7 8 9 10", "2 3 5 12", "2 4 7 8 12", "1 3 4 6 8", "6 7 11 12", "3 5 7 10 11 12", "3 4 5 9 12"];
/**
 * The three schools. "varahamihira": Brihat Jataka 9, followed by nearly all printed tables.
 * "prasnamarga": what Kerala books call Parashara's. The Moon takes 2 and not 12 from Jupiter, Venus 4 and not 5 from Mars.
 * "parashara": the received text of BPHS 66, which besides those two gives the Moon the 9th from herself and takes the 9th from Mars away.
 */
export type PointTable = "varahamihira" | "parashara" | "prasnamarga";
const but = (g: "Mo" | "Ve", from: Giver, houses: string, t = VARAHAMIHIRA) => ({ ...t, [g]: t[g].map((x, i) => (GIVERS[i] === from ? houses : x)) });
const PRASNA = but("Ve", "Ma", "3 4 6 9 11 12", but("Mo", "Ju", "1 2 4 7 8 10 11"));
const TEXT: Record<PointTable, typeof VARAHAMIHIRA> = { varahamihira: VARAHAMIHIRA, prasnamarga: PRASNA, parashara: but("Mo", "Mo", "1 3 6 7 9 10 11", but("Mo", "Ma", "2 3 5 6 10 11", PRASNA)) };
const numbers = (rows: string[]) => Object.fromEntries(GIVERS.map((g, i) => [g, rows[i].split(" ").map(Number)])) as Record<Giver, number[]>;
/** POINT_TABLES[school][taker][giver]: houses counted from the giver. */
export const POINT_TABLES = by(["varahamihira", "parashara", "prasnamarga"] as const, (t) => ({ ...by(PLANETS, (g) => numbers(TEXT[t][g])), As: numbers(LAGNA), Ra: numbers(RAHU) }) as Record<Taker, Record<Giver, number[]>>);

/* --------------------------------------------------- reductions ------------------------------------------------- */

/**
 * Trines. "least": take the least of the three from each, nothing if one is empty, all clear if equal (BPHS 67.3-5, Varahamihira's followers).
 * "phaladeepika": when two are empty the third is cleared too (Mantreshvara). "prasnamarga": when one or two are empty the others are cleared (both quoted in Aiyar's notes to III.1-3).
 * "level": all three come down to the least (the other school in Aiyar III.1-3).
 */
export type TrikonaRule = "least" | "phaladeepika" | "prasnamarga" | "level";
export function trikonaShodhana(row: number[], rule: TrikonaRule = "least"): number[] {
  const r = [...row];
  for (let e = 0; e < 4; e++) {
    const t = [e, e + 4, e + 8], m = Math.min(...t.map((i) => r[i])), empty = t.filter((i) => !r[i]).length;
    const clear = (rule === "phaladeepika" && empty === 2) || (rule === "prasnamarga" && empty > 0);
    for (const i of t) r[i] = clear ? 0 : rule === "level" ? m : r[i] - m;
  }
  return r;
}
/**
 * The two signs of one lord, when both still have points and not both are occupied. Equal and empty: both clear. Occupied with as many or more: the empty one clears.
 * The schools differ in the other two cases:
 *                                   both empty, unequal          occupied sign has fewer
 * "common" (most programs)          both come to the smaller     the empty one comes to the occupied one's
 * "parashara" (BPHS 68.2-5)         both come to the smaller     the empty one keeps the difference
 * "aiyar" (Aiyar III.4-9)           each loses the smaller       the empty one keeps the difference
 * The notes to BPHS 68 state the second reading, yet the Venus worked there (pinda 62 + 10) comes only by the third.
 */
export type EkadhipatyaRule = "common" | "parashara" | "aiyar";
export function ekadhipatyaShodhana(row: number[], occupied: (sign: number) => boolean, rule: EkadhipatyaRule = "common"): number[] {
  const r = [...row];
  for (const lord of ["Ma", "Me", "Ju", "Ve", "Sa"] as Graha[]) {
    const [a, b] = LORDS.flatMap((l, s) => (l === lord ? [s] : [])), ha = occupied(a), hb = occupied(b);
    if (!r[a] || !r[b] || (ha && hb)) continue;
    if (!ha && !hb) { const m = Math.min(r[a], r[b]), same = r[a] === r[b]; for (const s of [a, b]) r[s] = same ? 0 : rule === "aiyar" ? r[s] - m : m; continue; }
    const [full, empty] = ha ? [a, b] : [b, a];
    r[empty] = r[full] >= r[empty] ? 0 : rule === "common" ? r[full] : r[empty] - r[full];
  }
  return r;
}
/** Multipliers of the signs from Aries and of the planets (BPHS 69.1-4; Aiyar III.9). */
export const RASI_GUNAKARA = [7, 10, 8, 4, 10, 5, 7, 8, 9, 5, 11, 12];
export const GRAHA_GUNAKARA: Record<Exclude<Giver, "As">, number> = { Su: 5, Mo: 5, Ma: 8, Me: 5, Ju: 10, Ve: 7, Sa: 5 };

/* ---------------------------------------------------- the set --------------------------------------------------- */

export interface BinduOptions {
  table?: PointTable;
  /** Divisional chart to work in: 1 is the rasi chart. Signs come from `vargaSign`. */
  varga?: number;
  /** Signs given by hand in place of a division: a bhava chart, or a printed example. */
  places?: { asc: number; signs: Partial<Record<Graha, number>> };
  trikona?: TrikonaRule; ekadhipatya?: EkadhipatyaRule;
  /** What makes a sign occupied: the nine grahas and the ascendant (Jagannatha Hora), or the seven planets that give points (the printed examples). */
  occupants?: "nine" | "seven";
  /** Add Rahu's row. */
  rahu?: boolean;
}
export interface BinduRow {
  id: Taker;
  /** Points by sign, Aries first. */
  points: number[]; total: number;
  /** Prastara: who gave them. */
  givers: Giver[][];
  trikona: number[]; reduced: number[];
  /** What remains after both reductions. */
  left: number;
  pinda: { rasi: number; graha: number; sum: number };
}
export interface BinduSet {
  options: { table: PointTable; varga: number; trikona: TrikonaRule; ekadhipatya: EkadhipatyaRule; occupants: "nine" | "seven"; rahu: boolean };
  ascSign: number; signs: Partial<Record<Graha, number>>;
  rows: Record<Giver, BinduRow>; rahu: BinduRow | null;
  /** The whole by sign: 337 points from the seven rows, 386 with the ascendant's own. */
  sarva: number[]; sarvaWithAscendant: number[];
  /** The seven reduced rows added up. */
  sarvaReduced: number[];
  /** Points each giver puts into the 337. */
  given: Record<Giver, number>;
}
export function binduSet(c: Chart, o: BinduOptions = {}): BinduSet {
  const varga = o.varga ?? 1, options = { table: o.table ?? "varahamihira", varga, trikona: o.trikona ?? "least", ekadhipatya: o.ekadhipatya ?? "common", occupants: o.occupants ?? "nine", rahu: !!o.rahu } as const;
  const signs = o.places?.signs ?? (varga === 1 ? c.signs : by(GRAHAS, (g) => vargaSign(varga, c.p[g].lon))), ascSign = o.places?.asc ?? (varga === 1 ? c.ascSign : vargaSign(varga, c.asc));
  const at = (g: Giver) => (g === "As" ? ascSign : signs[g]!);
  const occupied = (s: number) => (options.occupants === "nine" ? s === ascSign || GRAHAS.some((g) => signs[g] === s) : PLANETS.some((g) => signs[g] === s));
  const row = (id: Taker): BinduRow => {
    const givers = Array.from({ length: 12 }, (_, s) => GIVERS.filter((g) => POINT_TABLES[options.table][id][g].includes(houseFrom(s, at(g))))), points = givers.map((x) => x.length);
    const trikona = trikonaShodhana(points, options.trikona), reduced = ekadhipatyaShodhana(trikona, occupied, options.ekadhipatya);
    const rasi = sum(reduced.map((v, s) => v * RASI_GUNAKARA[s])), graha = sum(PLANETS.map((g) => reduced[signs[g]!] * GRAHA_GUNAKARA[g]));
    return { id, points, total: sum(points), givers, trikona, reduced, left: sum(reduced), pinda: { rasi, graha, sum: rasi + graha } };
  };
  const rows = by(GIVERS, row), whole = (pick: (r: BinduRow) => number[], who: readonly Giver[]) => Array.from({ length: 12 }, (_, s) => sum(who.map((g) => pick(rows[g])[s])));
  return {
    options, ascSign, signs, rows, rahu: o.rahu ? row("Ra") : null, sarva: whole((r) => r.points, PLANETS), sarvaWithAscendant: whole((r) => r.points, GIVERS), sarvaReduced: whole((r) => r.reduced, PLANETS),
    given: by(GIVERS, (g) => sum(PLANETS.map((t) => POINT_TABLES[options.table][t][g].length))),
  };
}

/* ---------------------------------------------------- kakshya --------------------------------------------------- */

/** Lords of the eight parts of a sign, 3 45' each. "orbits": Saturn inward to the Moon, then the ascendant (Jataka Parijata). "horaprakasha": Shambhu Hora Prakasha and Manasagari. */
export const KAKSHYA_ORDER = { orbits: ["Sa", "Ju", "Ma", "Su", "Ve", "Me", "Mo", "As"], horaprakasha: ["Su", "Sa", "Ju", "Ve", "Ma", "Me", "Mo", "As"] } as const satisfies Record<string, Giver[]>;
export type KakshyaOrder = keyof typeof KAKSHYA_ORDER;
export interface Kakshya { index: number; lord: Giver; from: number; to: number }
export function kakshyaOf(lon: number, order: KakshyaOrder = "orbits"): Kakshya {
  const l = norm360(lon), index = Math.min(7, Math.floor((l % 30) / 3.75)), start = Math.floor(l / 30) * 30 + index * 3.75;
  return { index: index + 1, lord: KAKSHYA_ORDER[order][index], from: start, to: start + 3.75 };
}
/** For one taker: the eight parts of every sign, and whether the lord of each gave a point there. parts[sign][0..7]. */
export function kakshyaTable(set: BinduSet, taker: Taker, order: KakshyaOrder = "orbits"): { order: KakshyaOrder; lords: readonly Giver[]; parts: boolean[][] } {
  const r = taker === "Ra" ? set.rahu : set.rows[taker], lords = KAKSHYA_ORDER[order];
  return { order, lords, parts: (r?.givers ?? []).map((who) => lords.map((l) => who.includes(l))) };
}
export interface TransitPoint {
  id: Exclude<Giver, "As">; lon: number; sign: number; houseFromAscendant: number; houseFromMoon: number;
  /** Points in the planet's own row where it stands now, and the whole there. */
  points: number; sarva: number;
  kakshya: Kakshya; /** Did the lord of the part give this planet a point in this sign? */ given: boolean;
  /** A point helps little while the planet itself is fallen or lost in the Sun's light (Aiyar V.5). */
  hindered: boolean;
}
/** Where the seven stand at an instant, read against the birth rows. `pointed`: how many stand in a part that carries a point; four or more is counted good (Aiyar V.6-10). `score`: their own points out of 56. */
export function transitPoints(eph: Ephemeris, c: Chart, set: BinduSet, jdUT: number, order: KakshyaOrder = "orbits"): { jdUT: number; planets: TransitPoint[]; pointed: number; favourable: boolean; score: number } {
  const back = (id: Exclude<Giver, "As">) => ((grahaLon(eph, id, jdUT + 0.02, c.settings) - grahaLon(eph, id, jdUT - 0.02, c.settings) + 540) % 360) - 180 < 0;
  const sun = grahaLon(eph, "Su", jdUT, c.settings), moon = set.signs.Mo!;
  const planets = PLANETS.map((id): TransitPoint => {
    const lon = grahaLon(eph, id, jdUT, c.settings), sign = signOf(lon), row = set.rows[id], kakshya = kakshyaOf(lon, order), away = Math.abs(((lon - sun + 540) % 360) - 180);
    return {
      id, lon, sign, houseFromAscendant: houseFrom(sign, set.ascSign), houseFromMoon: houseFrom(sign, moon), points: row.points[sign], sarva: set.sarva[sign], kakshya, given: row.givers[sign].includes(kakshya.lord),
      hindered: sign === FALL[id] || (id !== "Su" && away < COMBUST[id]![back(id) ? 1 : 0]),
    };
  });
  const pointed = planets.filter((p) => p.given).length;
  return { jdUT, planets, pointed, favourable: pointed >= 4, score: sum(planets.map((p) => p.points)) };
}
const FALL: Record<Exclude<Giver, "As">, number> = { Su: 6, Mo: 7, Ma: 3, Me: 11, Ju: 9, Ve: 5, Sa: 0 };

/* ------------------------------------------------ the classical uses -------------------------------------------- */

export type Direction = "East" | "South" | "West" | "North" | "South-east" | "South-west" | "North-west" | "North-east";
const FOUR: Direction[] = ["East", "South", "West", "North"];
/** Fixed wheel of Prasna Marga for land and houses, Aries first. */
const WHEEL: Direction[] = ["East", "East", "South-east", "South", "South", "South-west", "West", "West", "North-west", "North", "North", "North-east"];
export interface TimingNumber {
  taker: Giver; /** House counted from `from`, and its sign. */ from: Giver; house: number; in: number;
  points: number; product: number;
  /** 0-26 and 0-11; the other two of each trine carry the same weight. */
  star: number; stars: number[]; sign: number; signs: number[];
}
/**
 * Star and sign from a row: points in the n-th sign from a planet, times the pinda, over 27 and over 12; the remainder counts from Ashvini and from Aries, 0 being the last.
 * With no points there the pinda stands alone (Aiyar VI.14-19).
 */
export function timingNumber(set: BinduSet, taker: Giver, from: Giver, house: number): TimingNumber {
  const at = (from === "As" ? set.ascSign : set.signs[from]!), sign = (at + house - 1) % 12, r = set.rows[taker], points = r.points[sign], product = r.pinda.sum * (points || 1), star = (product + 26) % 27, rasi = (product + 11) % 12;
  return { taker, from, house, in: sign, points, product, star, stars: [0, 9, 18].map((k) => (star + k) % 27), sign: rasi, signs: [0, 4, 8].map((k) => (rasi + k) % 12) };
}
export interface PartsOfLife { scheme: string; first: number; middle: number; last: number; best: "first" | "middle" | "last" }
export interface BinduUses {
  /** Houses by the whole. BPHS 72.3-5: above 30 good, 25 to 30 middling, below 25 poor. */
  houses: { house: number; sign: number; points: number; grade: "good" | "middling" | "poor"; rank: number }[];
  /** Comparisons the books make between houses. `holds` says whether the favourable side is met. */
  compare: { id: string; values: number[]; holds: boolean; source: string }[];
  /** Sums over sets of houses (Aiyar XIV.15-18, 36). */
  groups: { id: string; houses: number[]; points: number; mark: number | null; holds: boolean | null }[];
  directions: {
    /** The whole by the directions of the houses (Aiyar XIV.19) and of the trines (Brihat Jataka 1.11), and the strongest sign on Prasna Marga's wheel. */
    byHouse: { direction: Direction; points: number }[]; byTrine: { direction: Direction; points: number }[]; best: { byHouse: Direction; byTrine: Direction; byWheel: Direction };
    /** The same for each planet's own row. */
    planets: Record<Exclude<Giver, "As">, { byTrine: Direction[]; byWheel: Direction[]; points: number }>;
  };
  parts: PartsOfLife[];
  /** Signs each planet passes well (5 or more in its own row), evenly (4) and poorly (3 or fewer). */
  transitSigns: Record<Exclude<Giver, "As">, { good: number[]; even: number[]; poor: number[]; best: number; worst: number }>;
  /** One number for each planet by BPHS 70: the 9th from the Sun, 4th from the Moon, 3rd from Mars, 4th from Mercury, 5th from Jupiter, 7th from Venus, 8th from Saturn. */
  timing: TimingNumber[];
  /** Points of Saturn's row counted from the ascendant to Saturn, from Saturn to the ascendant, both ends in, and together (BPHS 70). */
  saturnCounts: { toSaturn: number; fromSaturn: number; together: number };
  /** Numbers of points in the signs of these, which Aiyar XIV.21, 31-32 reads as years of age. */
  ages: Partial<Record<"As" | Graha, number>>;
  /** Thirds of the day by the Sun's row in fours from his sign (Aiyar VI.6): the best third is the time to choose. */
  dayThirds: { points: [number, number, number]; best: "first" | "second" | "third" };
}
export function binduUses(set: BinduSet): BinduUses {
  const { ascSign, signs, sarva, rows } = set, h = (n: number) => sarva[(ascSign + n - 1) % 12], over = (houses: number[]) => sum(houses.map(h));
  const order = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].sort((a, b) => h(b) - h(a) || a - b);
  const trine = (row: number[]) => FOUR.map((direction, i) => ({ direction, points: row[i] + row[i + 4] + row[i + 8] })), top = (x: { direction: Direction; points: number }[]) => x.reduce((a, b) => (b.points > a.points ? b : a)).direction;
  const byHouse = ([["East", [1, 12, 11]], ["South", [10, 9, 8]], ["West", [7, 6, 5]], ["North", [4, 3, 2]]] as [Direction, number[]][]).map(([direction, hs]) => ({ direction, points: over(hs) }));
  const highest = (row: number[]) => { const m = Math.max(...row); return row.flatMap((v, i) => (v === m ? [i] : [])); };
  const runs = (start: number, skip: number[] = []) => [0, 4, 8].map((k) => sum([0, 1, 2, 3].map((j) => (start + k + j) % 12).filter((s) => !skip.includes(s)).map((s) => sarva[s])));
  const parts = (scheme: string, [first, middle, last]: number[]): PartsOfLife => ({ scheme, first, middle, last, best: first >= middle && first >= last ? "first" : middle >= last ? "middle" : "last" });
  const group = (id: string, houses: number[], mark: number | null = null, above = true) => { const points = over(houses); return { id, houses, points, mark, holds: mark === null ? null : above ? points > mark : points < mark }; };
  const compare = (id: string, houses: number[], source: string, holds = houses.every((_, i) => i === 0 || h(houses[i - 1]) > h(houses[i]))) => ({ id, values: houses.map(h), holds, source });
  const span = (from: number, to: number) => { let n = 0; for (let s = from; ; s = (s + 1) % 12) { n += rows.Sa.points[s]; if (s === to) return n; } };
  const sunRow = [0, 4, 8].map((k) => sum([0, 1, 2, 3].map((j) => rows.Su.points[(signs.Su! + k + j) % 12]))) as [number, number, number], third = sunRow.indexOf(Math.max(...sunRow));
  const toSaturn = span(ascSign, signs.Sa!), fromSaturn = span(signs.Sa!, ascSign);
  return {
    houses: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((house) => ({ house, sign: (ascSign + house - 1) % 12, points: h(house), grade: h(house) > 30 ? "good" : h(house) >= 25 ? "middling" : "poor", rank: order.indexOf(house) + 1 })),
    compare: [
      compare("11 over 10", [11, 10], "BPHS 72; Aiyar XIV.14"), compare("11 over 12", [11, 12], "BPHS 72; Aiyar XIV.14"), compare("11 over 10 over 12", [11, 10, 12], "Aiyar XIV.28"), compare("1 over 12", [1, 12], "Aiyar XIV.28"), compare("1 is the highest", [1], "BPHS 72", order[0] === 1),
    ],
    groups: [
      group("vitta", [1, 2, 4, 9, 10, 11], 164), group("trika", [6, 8, 12], 76, false), group("inner", [1, 4, 5, 7, 9, 10]), group("outer", [2, 3, 6, 8, 11, 12]),
      group("bandhu", [1, 5, 9]), group("sevaka", [2, 6, 10]), group("poshaka", [3, 7, 11]), group("ghataka", [4, 8, 12]), group("kendra", [1, 4, 7, 10]), group("panaphara", [2, 5, 8, 11]), group("apoklima", [3, 6, 9, 12]),
    ],
    directions: {
      byHouse, byTrine: trine(sarva), best: { byHouse: top(byHouse), byTrine: top(trine(sarva)), byWheel: WHEEL[highest(sarva)[0]] },
      planets: by(PLANETS, (g) => { const t = trine(rows[g].points), m = Math.max(...t.map((x) => x.points)); return { byTrine: t.filter((x) => x.points === m).map((x) => x.direction), byWheel: [...new Set(highest(rows[g].points).map((s) => WHEEL[s]))], points: m }; }),
    },
    parts: [
      // Aiyar XIV.33-36: most count by signs from Pisces; then from Aries; by houses from the first (BPHS 72) or the twelfth.
      parts("signs from Pisces", runs(11)), parts("signs from Aries", runs(0)), parts("houses 1-4, 5-8, 9-12", runs(ascSign)), parts("houses 12-3, 4-7, 8-11", runs((ascSign + 11) % 12)),
      parts("signs from Pisces, without the 8th and 12th houses", runs(11, [(ascSign + 7) % 12, (ascSign + 11) % 12])), parts("angles, next, last", [over([1, 4, 7, 10]), over([2, 5, 8, 11]), over([3, 6, 9, 12])]),
    ],
    transitSigns: by(PLANETS, (g) => { const r = rows[g].points, pick = (f: (v: number) => boolean) => r.flatMap((v, s) => (f(v) ? [s] : [])); return { good: pick((v) => v >= 5), even: pick((v) => v === 4), poor: pick((v) => v <= 3), best: r.indexOf(Math.max(...r)), worst: r.indexOf(Math.min(...r)) }; }),
    timing: ([["Su", 9], ["Mo", 4], ["Ma", 3], ["Me", 4], ["Ju", 5], ["Ve", 7], ["Sa", 8]] as [Giver, number][]).map(([g, n]) => timingNumber(set, g, g, n)),
    saturnCounts: { toSaturn, fromSaturn, together: toSaturn + fromSaturn },
    ages: Object.fromEntries([["As", sarva[ascSign]], ...(["Ra", "Ma", "Sa", "Ju", "Ve", "Me"] as Graha[]).flatMap((g) => (signs[g] === undefined ? [] : [[g, sarva[signs[g]!]]]))]),
    dayThirds: { points: sunRow, best: (["first", "second", "third"] as const)[third] },
  };
}
