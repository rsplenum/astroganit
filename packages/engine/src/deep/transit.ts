/**
 * The moving sky against a birth chart: every test the books make of a transit, at an instant and over a range.
 * Books named in the comments: PD = Phaladeepika ch. 26 (Mantreshwara); MC = Muhurta Chintamani, gochara and vivaha chapters;
 * NJS = Narapati Jayacharya. All instants in and out are ms; the exact times come from the curves of `search.ts`.
 */
import { diff, mod, norm360, sep } from "../angle.ts";
import { ashtakavarga } from "../ashtakavarga.ts";
import { aspects, grahaLon, type Chart, type Settings } from "../chart.ts";
import type { Ephemeris } from "../ephemeris.ts";
import { jdFromMs, msFromJd } from "../time.ts";
import { vargaSign } from "../vargas.ts";
import { dignity, GRAHAS, houseFrom, NAK, nakOf, SEVEN, signOf, type Dignity, type Graha } from "../zodiac.ts";
import { BURN, cells, coverSpan, even, meetings, openSky, passes, stations, uneven, where, next, type Cell, type Sky } from "./search.ts";

const DAY = 86_400_000, YEAR = 365.25 * DAY;
export type Sides = Record<Graha, number>;
/** Sidereal places of the nine at an instant. */
export const placesAt = (eph: Ephemeris, ms: number, s: Settings): Sides => Object.fromEntries(GRAHAS.map((g) => [g, grahaLon(eph, g, jdFromMs(ms), s)])) as Sides;

// ---------------------------------------------------------------- houses

export type Point = Graha | "As" | "Mc";
export const pointLon = (c: Chart, p: Point) => (p === "As" ? c.asc : p === "Mc" ? c.mc : c.p[p].lon);
/** House of each moving planet from any birth point in any division: [division][point][planet]. */
export function housesFrom(c: Chart, at: Sides, points: Point[] = ["Mo", "As", "Su"], vargas: number[] = [1]): { varga: number; from: Point; house: Record<Graha, number> }[] {
  return vargas.flatMap((varga) => points.map((from) => ({ varga, from, house: Object.fromEntries(GRAHAS.map((g) => [g, houseFrom(vargaSign(varga, at[g]), vargaSign(varga, pointLon(c, from)))])) as Record<Graha, number> })));
}

// ---------------------------------------------------------------- gochara

type Pairs = [good: number, pierced: number][];
const SUN: Pairs = [[3, 9], [6, 12], [10, 4], [11, 5]], HARD: Pairs = [[3, 12], [6, 9], [11, 5]];
const COMMON = {
  Su: SUN, Mo: [[1, 5], [3, 9], [6, 12], [7, 2], [10, 4], [11, 8]] as Pairs, Ma: HARD, Sa: HARD, Me: [[2, 5], [4, 3], [6, 9], [8, 1], [10, 8], [11, 12]] as Pairs,
  Ju: [[2, 12], [5, 4], [7, 3], [9, 10], [11, 8]] as Pairs, Ve: [[1, 8], [2, 7], [3, 1], [4, 10], [5, 9], [8, 5], [9, 11], [11, 3], [12, 6]] as Pairs,
};
/**
 * Good houses from the birth Moon and the house from which another planet blocks each.
 * PD 26.2-8 and MC 4.1-3 agree on the seven planets word for word (Venus: eleventh pierced from the third, twelfth from the sixth: "भानुरसे शिवाग्नौ").
 * They part on the nodes: PD 26.2 reads them like the Sun, MC 4.1 like Mars and Saturn, without the tenth.
 */
export const GOCHARA: Record<"phaladeepika" | "muhurta-chintamani", Record<Graha, Pairs>> = {
  phaladeepika: { ...COMMON, Ra: SUN, Ke: SUN }, "muhurta-chintamani": { ...COMMON, Ra: HARD, Ke: HARD },
};
/** Father and son do not block each other: the Sun and Saturn, the Moon and Mercury (PD 26.2-4, MC 4.4). */
const KIN: Partial<Record<Graha, Graha>> = { Su: "Sa", Sa: "Su", Mo: "Me", Me: "Mo" };
/** What each house from the birth Moon brings, first to twelfth (PD 26.9-24, in our words). */
export const GOCHARA_TEXT: Record<Graha, string[]> = {
  Su: ["tiredness, loss of money, temper, illness, a wearing journey", "loss of money, unhappiness, being misled", "a new post, money, health, rivals beaten", "illness, and the joys of home disturbed", "mental worry, poor health, awkwardness", "illness lifts, rivals fall away, worry ends", "a tiring journey, stomach trouble, a slight", "fear, illness, quarrel, displeasure from above, heat", "danger, a slight, distance from one's own people, low spirits", "a great undertaking completed", "a new post, honour, money, health", "sorrow, loss of money, quarrel with friends, fever"],
  Mo: ["good fortune begins", "loss of money", "success", "fear", "sorrow", "freedom from illness", "happiness", "an unwelcome event", "illness", "a wish fulfilled", "joy", "expense"],
  Ma: ["low spirits, distance from one's people, illness of blood or heat", "fear, hard words, loss of money", "success, and gold", "loss of place, stomach trouble, sorrow through kin", "fever, wrong desires, worry over a child, family quarrel", "strife ends, rivals withdraw, health, gain", "misunderstanding with the partner, eye or stomach trouble", "fever, injury, loss of money and honour", "a slight through loss of money, weakness", "efforts go wrong, exhaustion", "gain, health, land", "loss of money, illness of heat"],
  Me: ["loss of money", "gain", "fear from rivals", "money comes", "quarrel with partner and children", "success", "misunderstandings", "children, money and the like", "hindrances", "happiness all round", "prosperity", "fear of a slight"],
  Ju: ["leaving one's place, heavy expense, ill will", "money, happiness at home, words that carry weight", "loss of place, parting from friends, work hindered, illness", "sorrow through kin, a slight, danger from cattle", "children, good company, favour from above", "trouble from rivals and cousins, illness", "travel on happy business, joy with the partner, children", "tiring journeys, ill luck, loss of money", "every kind of prosperity", "danger to property, place and children", "children, a new post, honour", "grief and fear over property"],
  Ve: ["all enjoyments", "gain of money", "prosperity", "more happiness and friends", "children", "a mishap", "trouble to the partner", "money", "happiness", "quarrel", "safety", "money comes"],
  Sa: ["illness, funeral rites", "trouble to money and children", "a post, helpers, money", "loss touching partner, kin and money", "money falls, worry over children, a confused mind", "happiness all round", "trouble to the partner, travel, fear", "loss touching children, cattle, friends, money; illness", "loss of money, good work hindered, loss of a father's equal, lasting sorrow", "a wrong deed, loss of honour, illness", "every happiness, money, rare honour", "fruitless work, theft by rivals, illness of partner and children"],
  Ra: ["illness, danger to life", "loss of money", "happiness", "sorrow", "loss of money", "happiness", "loss", "danger to life", "loss", "gain", "happiness", "expense"],
  Ke: ["illness, danger to life", "loss of money", "happiness", "sorrow", "loss of money", "happiness", "loss", "danger to life", "loss", "gain", "happiness", "expense"],
};
/** The one house where each planet is at its worst (PD 26.34), and those where four are grave (PD 26.33). */
const WORST: Partial<Record<Graha, number>> = { Mo: 8, Ma: 7, Ra: 9, Ve: 6, Ju: 3, Su: 5, Sa: 1, Me: 4 };
const GRAVE: Graha[] = ["Sa", "Su", "Ma", "Ju"];
/** Which third of a sign a planet gives its result in (PD 26.25, MC 4.19): 1, 2, 3, or 0 for the whole of it. */
export const RIPENS: Record<Graha, 0 | 1 | 2 | 3> = { Su: 1, Ma: 1, Ju: 2, Ve: 2, Mo: 3, Sa: 3, Me: 0, Ra: 0, Ke: 0 };

export interface Gochara {
  graha: Graha; house: number; verdict: "good" | "blocked" | "bad" | "relieved";
  /** Who blocks a good place (vedha), or who lifts a bad one (vipareeta vedha). */
  by: Graha[];
  text: string;
  /** PD 26.32: fallen, in an enemy's sign or burnt by the Sun, a good place gives nothing and a bad one is worse. PD 26.31: exalted or in its own sign it does no harm. */
  state: "strong" | "weak" | "plain"; stateWhy: Dignity | "combust" | null;
  worst: boolean; grave: boolean;
  /** Is it in the third of the sign where it gives its result? */
  ripe: boolean;
}
export interface GocharaOptions { book?: keyof typeof GOCHARA; /** Sign to count from; the birth Moon if left out. */ from?: number;
  /** MC 4.5: some count the lifting house from the planet itself, not from the birth Moon. */ liftFrom?: "moon" | "planet";
  /** MC 4.4: in the bright half the Moon is good in the second, fifth and ninth too, unless pierced from the sixth, fourth or eighth. On when the book is Muhurta Chintamani. */ brightMoon?: boolean;
  /** Who is going backward: it narrows the burning distance of Mercury and Venus. */ retro?: Partial<Record<Graha, boolean>> }
/** Each planet's house from the birth Moon, judged by the gochara table with both kinds of vedha. */
export function gochara(c: Chart, at: Sides, o: GocharaOptions = {}): Gochara[] {
  const book = o.book ?? "phaladeepika", table = GOCHARA[book], from = o.from ?? c.signs.Mo, signs = Object.fromEntries(GRAHAS.map((g) => [g, signOf(at[g])])) as Record<Graha, number>;
  const inHouse = (g: Graha, h: number, base = from) => GRAHAS.filter((x) => x !== g && x !== KIN[g] && houseFrom(signs[x], base) === h), bright = norm360(at.Mo - at.Su) < 180;
  return GRAHAS.map((g) => {
    const house = houseFrom(signs[g], from), pairs: Pairs = g === "Mo" && bright && (o.brightMoon ?? book === "muhurta-chintamani") ? [...table.Mo, [2, 6], [5, 4], [9, 8]] : table[g];
    const good = pairs.find(([h]) => h === house), lift = good ? [] : pairs.filter(([, v]) => v === house);
    const by = good ? inHouse(g, good[1]) : lift.flatMap(([h]) => (o.liftFrom === "planet" ? inHouse(g, h, signs[g]) : inHouse(g, h)));
    const deg = at[g] % 30, d = dignity(g, signs[g], deg, signs), burn = BURN[g], combust = !!burn && g !== "Su" && sep(at[g], at.Su) < burn[o.retro?.[g] ? 1 : 0];
    const weak = combust ? "combust" : ["debilitated", "enemy", "great-enemy"].includes(d) ? d : null, strong = !combust && ["exalted", "own", "moolatrikona"].includes(d);
    const third = Math.floor(deg / 10) + 1;
    return {
      graha: g, house, verdict: good ? (by.length ? "blocked" : "good") : by.length ? "relieved" : "bad", by, text: GOCHARA_TEXT[g][house - 1],
      state: weak ? "weak" : strong ? "strong" : "plain", stateWhy: weak ?? (strong ? d : null), worst: WORST[g] === house, grave: GRAVE.includes(g) && [1, 8, 12].includes(house), ripe: RIPENS[g] === 0 || RIPENS[g] === third,
    };
  });
}

// ---------------------------------------------------------------- stars

export const TARAS = ["Janma", "Sampat", "Vipat", "Kshema", "Pratyari", "Sadhaka", "Vadha", "Mitra", "Parama Mitra"];
export interface Tara { star: number; count: number; round: number; tara: number; name: string; good: boolean; /** The bad quarter of the star in the second round: 1, 4 or 3. */ badPart: number | null }
/** Tara of a place from the birth star (MC 4.11-13). The third, fifth and seventh are bad: wholly in the first round, in the first, last and third quarter of the star in turn in the second, not at all in the third.
 *  The Piyushadhara gives quarters as the elders' reading, with Guru's verse for it ("in Vipat the first part, in Pratyari the last, in Vadha the third"); the newer one it names takes thirds of twenty ghatis, first, middle and last. */
export function tara(birthStar: number, lon: number): Tara {
  const { index: star, part } = nakOf(lon), count = mod(star - birthStar, 27) + 1, round = Math.ceil(count / 9), n = ((count - 1) % 9) + 1, quarter = Math.min(4, Math.floor(part * 4) + 1);
  const hard = [3, 5, 7].indexOf(n), badPart = hard >= 0 && round === 2 ? [1, 4, 3][hard] : null;
  return { star, count, round, tara: n, name: TARAS[n - 1], good: hard < 0 || round === 3 || (round === 2 && quarter !== badPart), badPart };
}
/** Stars forward (+) or back (-) that each planet kicks, counted from its own as one (PD 26.42-44; MC 6.59 gives the same numbers and the Moon's only when full). */
export const LATTA: Record<Graha, number> = { Su: 12, Mo: -22, Ma: 3, Me: -7, Ju: 6, Ve: -5, Sa: 8, Ra: -9, Ke: -9 };
const KICK: Record<Graha, string> = { Su: "affairs ruined", Mo: "great loss", Ma: "harm and loss", Me: "loss of place", Ju: "loss of kin, fear", Ve: "quarrel", Sa: "ruin of undertakings", Ra: "misery", Ke: "misery" };
export interface Latta { graha: Graha; from: number; kicks: number; direction: "forward" | "backward"; hits: Point[]; text: string }
/** The star each moving planet kicks, and the birth points standing in it. 27 stars unless `abhijit` asks for the 28-star count some programs use; the verses name no Abhijit. Stars are 0-26, and 27 for Abhijit. */
export function latta(c: Chart, at: Sides, o: { abhijit?: boolean } = {}): Latta[] {
  const star = (x: number) => (o.abhijit ? star28(x) : nakOf(x).index), n = o.abhijit ? 28 : 27;
  return GRAHAS.map((g) => {
    const k = LATTA[g], from = star(at[g]), to = mod((o.abhijit ? RING.indexOf(from) : from) + Math.sign(k) * (Math.abs(k) - 1), n), kicks = o.abhijit ? RING[to] : to;
    return { graha: g, from, kicks, direction: k > 0 ? "forward" : "backward", hits: (["Mo", "As", ...GRAHAS.filter((x) => x !== "Mo")] as Point[]).filter((p) => star(pointLon(c, p)) === kicks), text: KICK[g] };
  });
}
/** The 28 stars in order, Abhijit (27) between Uttara Ashadha (20) and Shravana (21). */
export const RING = [...Array.from({ length: 21 }, (_, i) => i), 27, 21, 22, 23, 24, 25, 26];
/** Star among the 28. Abhijit takes the last quarter of Uttara Ashadha and the first fifteenth of Shravana (NJS on the Sarvatobhadra). */
export const star28 = (lon: number) => { const { index, part } = nakOf(lon); return (index === 20 && part >= 0.75) || (index === 21 && part < 1 / 15) ? 27 : index; };

/** Stars counted from the birth star that carry a name of their own. */
export const SPECIAL_STARS: Record<"narapati" | "brihat-samhita", { abhijit: boolean; stars: [count: number, name: string, text: string][] }> = {
  // NJS, Sarvatobhadra, on the verses "जन्मभं कर्म आधानं": the first six are everyone's, the rest a king's (a 28th, of the anointing, is the star of that day itself).
  narapati: { abhijit: false, stars: [[1, "Janma", "danger to the body"], [10, "Karma", "toil and sorrow in work"], [16, "Sanghatika", "loss"], [18, "Samudayika", "misfortune"], [19, "Adhana", "journey, living away"], [23, "Vainashika", "quarrel among kin"], [26, "Jati", "harm to the family"], [27, "Desha", "leaving one's country"]] },
  // Brihat Samhita, chapter on the stars of a man: six for everyone.
  "brihat-samhita": { abhijit: false, stars: [[1, "Janma", "the body"], [10, "Karma", "work"], [16, "Sanghatika", "one's people"], [18, "Samudaya", "gathered wealth"], [23, "Vainashika", "ruin"], [25, "Manasa", "the mind"]] },
};
export interface StarHit { graha: Graha; star: number; name: string; count: number; text: string; harm: boolean }
/** Moving planets standing in the named stars. PD 26.28: malefics there bring danger, benefics only failed business. */
export function specialHits(c: Chart, at: Sides, book: keyof typeof SPECIAL_STARS = "narapati"): StarHit[] {
  const b = c.p.Mo.nak;
  return SPECIAL_STARS[book].stars.flatMap(([count, name, text]) => { const star = (b + count - 1) % 27; return GRAHAS.filter((g) => nakOf(at[g]).index === star).map((graha) => ({ graha, star, name, count, text, harm: ["Su", "Ma", "Sa", "Ra", "Ke"].includes(graha) })); });
}

// ---------------------------------------------------------------- ashtakavarga and kakshya

/** Lords of the eight parts of a sign, 3°45' each, in order of their heavens. */
export const KAKSHYA = ["Sa", "Ju", "Ma", "Su", "Ve", "Me", "Mo", "As"] as const;
type Giver = (typeof KAKSHYA)[number];
let given: Record<string, Record<Giver, boolean[]>> | undefined;
/**
 * Houses from each giver in which a planet gains a point. The engine keeps that table inside `ashtakavarga`, so it is read back out of it:
 * the giver is walked through all twelve signs while the others stand still. The sum over the walk is 12 x (the others' points) + (the giver's own number of houses),
 * and that number is under 12, so the remainder tells the two apart.
 */
function givers() {
  if (given) return given;
  given = Object.fromEntries(SEVEN.map((g) => [g, {} as Record<Giver, boolean[]>]));
  for (const f of KAKSHYA) {
    const runs = Array.from({ length: 12 }, (_, s) => ashtakavarga({ ascSign: f === "As" ? s : 0, signs: Object.fromEntries(GRAHAS.map((g) => [g, g === f ? s : 0])) } as unknown as Chart).bav);
    for (const g of SEVEN) given[g][f] = Array.from({ length: 12 }, (_, h) => { const sum = runs.reduce((a, r) => a + r[g][h], 0); return runs[0][g][h] - (sum - (sum % 12)) / 12 === 1; });
  }
  return given;
}
/** Does `giver` put a point for `g` in this sign of the birth chart? */
export const gives = (c: Chart, g: Graha, giver: Giver, sign: number) => givers()[g][giver][mod(sign - (giver === "As" ? c.ascSign : c.signs[giver]), 12)];
export interface Kakshya { part: number; lord: Giver; /** Did that lord give the planet a point in this sign? Then these degrees are good. */ point: boolean; from: number; to: number }
export function kakshya(c: Chart, g: Graha, lon: number): Kakshya | null {
  if (g === "Ra" || g === "Ke") return null;
  const sign = signOf(lon), part = Math.min(7, Math.floor((norm360(lon) % 30) / 3.75)), lord = KAKSHYA[part];
  return { part: part + 1, lord, point: gives(c, g, lord, sign), from: sign * 30 + part * 3.75, to: sign * 30 + (part + 1) * 3.75 };
}

// ---------------------------------------------------------------- degree contacts, murti, paya

export interface Contact { graha: Graha; point: Point; angle: number; off: number; applying: boolean }
/** Moving planets within `orb` degrees of an angle to a birth point. `off` is how far past (+) or short (-) of exact. */
export function contacts(c: Chart, at: Sides, speed: Record<Graha, number>, o: { orb?: number; angles?: number[]; points?: Point[] } = {}): Contact[] {
  const { orb = 1, angles = [0, 180], points = [...GRAHAS, "As", "Mc"] as Point[] } = o;
  return GRAHAS.flatMap((g) => points.flatMap((point) => [...new Set(angles.flatMap((a) => [norm360(a), norm360(-a)]))].flatMap((a) => { const off = diff(at[g], pointLon(c, point) + a); return Math.abs(off) <= orb ? [{ graha: g, point, angle: a > 180 ? 360 - a : a, off, applying: off * speed[g] < 0 }] : []; })));
}

export type Metal = "gold" | "silver" | "copper" | "iron";
const METALS: [Metal, number[]][] = [["gold", [1, 6, 11]], ["silver", [2, 5, 9]], ["copper", [3, 7, 10]], ["iron", [4, 8, 12]]];
const metalOf = (house: number) => METALS.find(([, h]) => h.includes(house))![0];
/** Murti nirnaya: the metal of a planet's stay in a sign, from the house (from the birth Moon) that the moving Moon holds as the planet enters. Almanac rule, printed yearly in the Martanda Panchanga for Saturn; gold best, iron worst. */
export const murti = (moonSign: number, movingMoonSign: number): { metal: Metal; moonHouse: number } => { const moonHouse = houseFrom(movingMoonSign, moonSign); return { metal: metalOf(moonHouse), moonHouse }; };
/** Paya, the "foot" of a birth: by the Moon's house from the ascendant (Sugam Jyotish Praveshika, which ranks silver first, then copper, gold, iron), and by the birth star as village almanacs count it (custom; no verse found). */
export function paya(c: Chart): { byHouse: Metal; byStar: Metal; rank: number } {
  const byHouse = metalOf(c.p.Mo.house), n = c.p.Mo.nak, byStar: Metal = n === 26 || n <= 1 ? "gold" : n <= 4 ? "iron" : n <= 14 ? "silver" : "copper";
  return { byHouse, byStar, rank: ["silver", "copper", "gold", "iron"].indexOf(byHouse) + 1 };
}

// ---------------------------------------------------------------- the whole reading at an instant

export interface TransitRow extends Gochara {
  lon: number; sign: number; star: number; pada: number; navamsa: number; speed: number; retro: boolean; combust: boolean;
  from: { moon: number; asc: number; sun: number };
  /** The stay in this sign: when it began and ends, and its metal. */
  entered: number; leaves: number; murti: Metal;
  points: number | null; sarva: number; kakshya: Kakshya | null; tara: Tara; latta: Latta;
}
export interface TransitReading { ms: number; rows: TransitRow[]; stars: StarHit[]; contacts: Contact[]; double: { house: number; sign: number; jupiter: Touch; saturn: Touch }[] }
export type Touch = "sits" | "looks";
const touch = (g: Graha, sign: number, target: number): Touch | null => (sign === target ? "sits" : aspects(g).includes(houseFrom(target, sign)) ? "looks" : null);

/** Everything about the sky at one instant against a birth chart. */
export async function transitAt(eph: Ephemeris, c: Chart, ms: number, o: GocharaOptions & { orb?: number; sky?: Sky } = {}): Promise<TransitReading> {
  const sky = o.sky ?? openSky(eph, c.settings), jd = jdFromMs(ms);
  await coverSpan(eph, ms, ms);
  const at = placesAt(eph, ms, c.settings), av = ashtakavarga(c), kicks = latta(c, at), speed = Object.fromEntries(GRAHAS.map((g) => [g, sky.speed(g).at(jd)[0]])) as Record<Graha, number>;
  const table = gochara(c, at, { ...o, retro: Object.fromEntries(GRAHAS.map((g) => [g, speed[g] < 0])) });
  const rows: TransitRow[] = [];
  for (const [i, t] of table.entries()) {
    const g = t.graha, lon = at[g], sign = signOf(lon), nk = nakOf(lon), retro = g === "Ra" || g === "Ke" || speed[g] < 0, stay = (await next(eph, { planet: g, in: { sign } }, ms, { sky }, 10))!;
    await coverSpan(eph, stay.start, stay.start);
    const orb = BURN[g];
    rows.push({
      ...t, lon, sign, star: nk.index, pada: nk.pada, navamsa: vargaSign(9, lon), speed: speed[g], retro, combust: !!orb && sep(lon, at.Su) < orb[retro ? 1 : 0],
      from: { moon: houseFrom(sign, c.signs.Mo), asc: houseFrom(sign, c.ascSign), sun: houseFrom(sign, c.signs.Su) },
      entered: stay.start, leaves: stay.end, murti: murti(c.signs.Mo, signOf(grahaLon(eph, "Mo", jdFromMs(stay.start), c.settings))).metal,
      points: g === "Ra" || g === "Ke" ? null : av.bav[g][sign], sarva: av.sav[sign], kakshya: kakshya(c, g, lon), tara: tara(c.p.Mo.nak, lon), latta: kicks[i],
    });
  }
  const double = Array.from({ length: 12 }, (_, h) => h + 1).flatMap((house) => { const sign = mod(c.ascSign + house - 1, 12), jupiter = touch("Ju", signOf(at.Ju), sign), saturn = touch("Sa", signOf(at.Sa), sign); return jupiter && saturn ? [{ house, sign, jupiter, saturn }] : []; });
  return { ms, rows, stars: specialHits(c, at), contacts: contacts(c, at, speed, { orb: o.orb }), double };
}

// ---------------------------------------------------------------- over a range

export interface Stay { graha: Graha; sign: number; start: number; end: number; /** Came in going backward. */ backward: boolean; house: number; houseFromAsc: number; murti: Metal | null }
const ms = msFromJd;
/** Every stay of a planet in a sign, with the metal of each entry. The first and last are cut by the range, and the first has no metal. */
export async function stays(eph: Ephemeris, c: Chart, g: Graha, from: number, to: number, sky = openSky(eph, c.settings)): Promise<Stay[]> {
  const [a, b] = await coverSpan(eph, from, to);
  if (b <= a) return [];
  const all = cells(sky.lon(g), even(30), a, b);
  return all.map((x, i) => ({ graha: g, sign: x.cell, start: ms(x.start), end: ms(x.end), backward: i > 0 && mod(all[i - 1].cell - x.cell, 12) === 1, house: houseFrom(x.cell, c.signs.Mo), houseFromAsc: houseFrom(x.cell, c.ascSign), murti: i ? murti(c.signs.Mo, signOf(sky.lon("Mo").at(x.start)[0])).metal : null }));
}

/** Jupiter and Saturn both on a house, by sitting there or looking at it, which ripens what the house promises. Each stretch for each house from the ascendant (or from `from`). */
export async function doubleTransit(eph: Ephemeris, c: Chart, from: number, to: number, o: { from?: Point; sky?: Sky } = {}): Promise<{ house: number; sign: number; start: number; end: number; jupiter: Touch; saturn: Touch }[]> {
  const [a, b] = await coverSpan(eph, from, to);
  if (b <= a) return [];
  const sky = o.sky ?? openSky(eph, c.settings), base = signOf(pointLon(c, o.from ?? "As")), J = cells(sky.lon("Ju"), even(30), a, b), S = cells(sky.lon("Sa"), even(30), a, b), out = [];
  for (let house = 1; house <= 12; house++) {
    const sign = mod(base + house - 1, 12);
    for (let i = 0, k = 0; i < J.length && k < S.length; ) {
      const jupiter = touch("Ju", J[i].cell, sign), saturn = touch("Sa", S[k].cell, sign), start = Math.max(J[i].start, S[k].start), end = Math.min(J[i].end, S[k].end);
      if (jupiter && saturn) out.push({ house, sign, start: ms(start), end: ms(end), jupiter, saturn });
      if (J[i].end < S[k].end) i++; else k++;
    }
  }
  return out.sort((x, y) => x.start - y.start || x.house - y.house);
}

export type SaturnKind = "sade-sati" | "ardhashtama" | "ashtama" | "kantaka";
export type SaturnPart = "rising" | "peak" | "setting" | "fourth" | "seventh" | "eighth" | "tenth";
export interface SaturnPass { part: SaturnPart; sign: number; start: number; end: number; backward: boolean; murti: Metal | null; points: number }
/** One whole affliction from first entry to last exit, with each stretch inside it. Saturn may step back out and in again; `away` are those gaps. */
export interface SaturnRound { kind: SaturnKind; round: number; start: number; end: number; passes: SaturnPass[]; away: { start: number; end: number }[] }
const PARTS: Record<number, [SaturnKind, SaturnPart]> = { 12: ["sade-sati", "rising"], 1: ["sade-sati", "peak"], 2: ["sade-sati", "setting"], 4: ["ardhashtama", "fourth"], 7: ["kantaka", "seventh"], 8: ["ashtama", "eighth"], 10: ["kantaka", "tenth"] };
/**
 * Saturn's hard stretches across a life: seven and a half years over the twelfth, first and second from the Moon; the fourth (ardhashtama) and the eighth (ashtama),
 * the two dhaiyas; and the seventh and tenth, which with the fourth make the thorn (kantaka). `from` may count them from the ascendant instead.
 * With `degrees`, sade sati runs instead from 45° short of the Moon's own degree to 45° past it, thirty to a part, as some astrologers hold.
 */
export async function saturnLife(eph: Ephemeris, c: Chart, o: { from?: number; to?: number; point?: Point; degrees?: boolean; sky?: Sky } = {}): Promise<SaturnRound[]> {
  const from = o.from ?? c.ms, to = o.to ?? c.ms + 100 * YEAR, sky = o.sky ?? openSky(eph, c.settings), at = pointLon(c, o.point ?? "Mo"), base = signOf(at), row = ashtakavarga(c).bav.Sa;
  const [a, b] = await coverSpan(eph, from, to);
  if (b <= a) return [];
  const cut = o.degrees ? norm360(at - 15) : base * 30, grid = o.degrees ? uneven(Array.from({ length: 12 }, (_, i) => cut + 30 * i)) : even(30), all = cells(sky.lon("Sa"), grid, a, b), houseOf = (x: Cell) => Math.round(norm360(norm360(grid.edge(x.cell)) - cut) / 30) % 12 + 1, out: SaturnRound[] = [];
  const open = new Map<string, SaturnRound>();
  all.forEach((x, i) => {
    const h = houseOf(x), p = PARTS[h];
    if (!p) return;
    const [kind, part] = p, key = kind === "sade-sati" ? kind : part, start = ms(x.start), end = ms(x.end), sign = signOf(sky.lon("Sa").at((x.start + x.end) / 2)[0]);
    const pass: SaturnPass = { part, sign, start, end, backward: i > 0 && mod(all[i - 1].cell - x.cell, 12) === 1, murti: i ? murti(base, signOf(sky.lon("Mo").at(x.start)[0])).metal : null, points: row[sign] };
    let r = open.get(key);
    // Saturn is back within a year or so of stepping out; otherwise it is the next round, some 27 years on.
    if (!r || start - r.end > 3 * YEAR) { r = { kind, round: out.filter((y) => y.kind === kind && (kind === "sade-sati" || y.passes[0].part === part)).length + 1, start, end, passes: [], away: [] }; open.set(key, r); out.push(r); }
    else if (start - r.end > 1000) r.away.push({ start: r.end, end: start });
    r.passes.push(pass); r.end = end;
  });
  return out.sort((a, b) => a.start - b.start);
}

export interface Return { graha: Graha; /** Counted within the range asked for. */ count: number; /** One pass, or three when it turns back over the place. */ passes: { ms: number; backward: boolean }[] }
/** When a planet comes back to its own birth degree: Jupiter's about every 12 years, Saturn's 29½, the nodes' 18.6. `half` finds the opposite point instead. */
export async function returns(eph: Ephemeris, c: Chart, g: Graha, o: { from?: number; to?: number; half?: boolean; sky?: Sky } = {}): Promise<Return[]> {
  const from = o.from ?? c.ms, to = o.to ?? c.ms + 100 * YEAR, sky = o.sky ?? openSky(eph, c.settings), out: Return[] = [];
  /** Passes closer together than this belong to one return. */
  const one = YEAR * (g === "Mo" ? 0.01 : g === "Ma" || g === "Me" || g === "Ve" || g === "Su" ? 0.4 : 1.5);
  const [a, b] = await coverSpan(eph, from, to);
  if (b > a) for (const p of meetings(sky.lon(g), c.p[g].lon + (o.half ? 180 : 0), a, b)) {
    const t = ms(p.at), last = out[out.length - 1];
    // Birth itself is not a return, nor is a planet turning back over its place in the months around birth.
    if (!o.half && Math.abs(t - c.ms) < one) continue;
    if (last && t - last.passes[0].ms < one) last.passes.push({ ms: t, backward: !p.up });
    else out.push({ graha: g, count: out.length + 1, passes: [{ ms: t, backward: !p.up }] });
  }
  return out;
}

export interface Eclipse { ms: number; kind: "solar" | "lunar" }
const ECLIPSE_TEXT = ["injury", "loss", "prosperity", "pain", "worry over children", "happiness", "trouble to the partner", "danger to life", "loss of honour", "happiness", "gain", "ruin"];
export interface EclipseHit { ms: number; kind: Eclipse["kind"]; lon: number; sign: number; star: number; house: number; houseFromAsc: number; birthStar: boolean; near: { point: Point; off: number; opposite: boolean }[]; good: boolean; text: string }
/** Eclipses (passed in) against a birth chart: the house from the Moon by MC 4.6, whether it falls in the birth star, and birth points within `orb` degrees of the darkened light or the point facing it. */
export async function eclipseHits(eph: Ephemeris, c: Chart, list: Eclipse[], o: { orb?: number; onlyNear?: boolean } = {}): Promise<EclipseHit[]> {
  const orb = o.orb ?? 3, out: EclipseHit[] = [];
  for (const e of list) {
    await coverSpan(eph, e.ms, e.ms);
    const lon = grahaLon(eph, e.kind === "solar" ? "Su" : "Mo", jdFromMs(e.ms), c.settings), sign = signOf(lon), star = nakOf(lon).index, house = houseFrom(sign, c.signs.Mo), birthStar = star === c.p.Mo.nak;
    const near = ([...GRAHAS, "As", "Mc"] as Point[]).flatMap((point) => { const x = pointLon(c, point), here = diff(lon, x), there = diff(lon, x + 180); return Math.abs(here) <= orb ? [{ point, off: here, opposite: false }] : Math.abs(there) <= orb ? [{ point, off: there, opposite: true }] : []; });
    if (o.onlyNear && !near.length && !birthStar) continue;
    out.push({ ms: e.ms, kind: e.kind, lon, sign, star, house, houseFromAsc: houseFrom(sign, c.ascSign), birthStar, near, good: [3, 6, 10, 11].includes(house) && !birthStar, text: birthStar ? "in the birth star: danger to life, so the books ask for prayer and gifts" : ECLIPSE_TEXT[house - 1] });
  }
  return out;
}

export type EventKind = "sign" | "star" | "navamsa" | "kakshya" | "station" | "combust" | "meet" | "oppose" | "contact";
export interface SkyEvent {
  ms: number; kind: EventKind; graha: Graha; retro: boolean;
  /** sign: sign entered. star: star entered. navamsa: navamsa sign entered. kakshya: part 1-8 of the sign. */
  to?: number; pada?: number; lon?: number; turn?: "retrograde" | "direct"; begins?: boolean; with?: Graha; point?: Point; angle?: number;
}
export interface RangeOptions { planets?: Graha[]; kinds?: EventKind[]; /** Birth points and angles for "contact". */ points?: Point[]; angles?: number[]; sky?: Sky }
/** Everything that happens in the sky between two instants, in order, each to the second. Left to itself it leaves the Moon out of all but the meetings asked for by name, since she alone makes some 2000 events a year. Without a chart there are no contacts. */
export async function events(eph: Ephemeris, chart: Chart | Partial<Settings>, from: number, to: number, o: RangeOptions = {}): Promise<SkyEvent[]> {
  const c = "p" in chart ? (chart as Chart) : null, sky = o.sky ?? openSky(eph, c ? c.settings : (chart as Partial<Settings>)), kinds = o.kinds ?? ["sign", "star", "station", "combust", "meet", "oppose", "contact"], planets = o.planets ?? GRAHAS.filter((g) => g !== "Mo"), out: SkyEvent[] = [];
  const [a, b] = await coverSpan(eph, from, to);
  if (b <= a) return [];
  const has = (k: EventKind) => kinds.includes(k), node = (g: Graha) => g === "Ra" || g === "Ke";
  const put = (jd: number, kind: EventKind, graha: Graha, retro: boolean, more: Partial<SkyEvent>) => out.push({ ms: ms(jd), kind, graha, retro: retro || node(graha), ...more });
  for (const g of planets) {
    const line = sky.lon(g);
    if (has("sign")) for (const p of passes(line, even(30), a, b)) put(p.at, "sign", g, !p.up, { to: p.to });
    if (has("star")) for (const p of passes(line, even(NAK), a, b)) put(p.at, "star", g, !p.up, { to: p.to });
    if (has("navamsa")) for (const p of passes(line, even(NAK / 4), a, b)) put(p.at, "navamsa", g, !p.up, { to: p.to % 12, pada: (p.to % 4) + 1 });
    if (has("kakshya") && !node(g)) for (const p of passes(line, even(3.75), a, b)) put(p.at, "kakshya", g, !p.up, { to: (p.to % 8) + 1 });
    if (has("station")) for (const p of stations(sky, g, a, b)) put(p.at, "station", g, !p.up, { turn: p.up ? "direct" : "retrograde", lon: line.at(p.at)[0] });
    if (has("combust") && BURN[g]) for (const x of combustions(sky, g, a, b)) { if (x[0] > a) put(x[0], "combust", g, line.at(x[0])[1] < 0, { begins: true }); if (x[1] < b) put(x[1], "combust", g, line.at(x[1])[1] < 0, { begins: false }); }
    if (c && has("contact")) for (const point of o.points ?? (["As", ...GRAHAS] as Point[])) for (const angle of o.angles ?? [0, 180]) for (const x of new Set([norm360(angle), norm360(-angle)])) for (const p of meetings(line, pointLon(c, point) + x, a, b)) put(p.at, "contact", g, !p.up, { point, angle });
  }
  for (const [i, g] of planets.entries()) for (const w of planets.slice(i + 1)) {
    if (node(g) && node(w)) continue;
    const gap = sky.gap(g, w);
    for (const [kind, x] of [["meet", 0], ["oppose", 180]] as const) if (has(kind)) for (const p of meetings(gap, x, a, b)) { const [lon, v] = sky.lon(g).at(p.at); put(p.at, kind, g, v < 0, { with: w, lon }); }
  }
  return out.sort((x, y) => x.ms - y.ms);
}
/** Stretches burnt by the Sun, as [start, end] pairs of UT Julian days. */
function combustions(sky: Sky, g: Graha, a: number, b: number): [number, number][] {
  const [o, back] = BURN[g]!, line = sky.gap(g, "Su"), near = (orb: number) => { const grid = uneven([-orb, orb]), k = grid.find(0); return where(line, grid, (x) => x === mod(k, grid.len), [a, b]); }, wide = near(o);
  if (o === back) return pairsOf(wide);
  const turns = [a, ...stations(sky, g, a, b).map((p) => p.at), b], narrow = near(back), out: number[] = [];
  for (let i = 0; i + 1 < turns.length; i++) {
    const retro = sky.speed(g).at((turns[i] + turns[i + 1]) / 2)[0] < 0;
    for (const [s, e] of pairsOf(retro ? narrow : wide)) { const x = Math.max(s, turns[i]), y = Math.min(e, turns[i + 1]); if (y - x > 1e-8) { if (out.length && Math.abs(out[out.length - 1] - x) < 1e-8) out[out.length - 1] = y; else out.push(x, y); } }
  }
  return pairsOf(out);
}
const pairsOf = (v: number[]) => Array.from({ length: v.length / 2 }, (_, i): [number, number] => [v[2 * i], v[2 * i + 1]]);

export interface RetroSpan { graha: Graha; start: number; end: number; from: number; to: number; /** The range cut it. */ cut: boolean; /** Degrees it runs back over. */ arc: number;
  /** When it first passed the degree it will turn direct at, and when it is clear of the degree it turned back from. */ shadow: [number | null, number | null] }
/** Every backward run of the five planets that touches the range. */
export async function retrogrades(eph: Ephemeris, settings: Partial<Settings>, from: number, to: number, planets: Graha[] = ["Ma", "Me", "Ju", "Ve", "Sa"], sky = openSky(eph, settings)): Promise<RetroSpan[]> {
  const [first, last] = await coverSpan(eph, from - YEAR, to + YEAR), a = jdFromMs(from), b = jdFromMs(to), lo = (t: number) => Math.max(first, t), hi = (t: number) => Math.min(last, t), out: RetroSpan[] = [];
  for (const g of planets) {
    const s = stations(sky, g, lo(a - 200), hi(b + 200)), line = sky.lon(g);
    for (let i = 0; i + 1 < s.length; i++) {
      if (s[i].up || s[i + 1].at < a || s[i].at > b) continue;
      const x = line.at(s[i].at)[0], y = line.at(s[i + 1].at)[0], before = meetings(line, y, lo(s[i].at - 150), s[i].at).filter((p) => p.up).pop(), after = meetings(line, x, s[i + 1].at, hi(s[i + 1].at + 150)).find((p) => p.up);
      out.push({ graha: g, start: ms(s[i].at), end: ms(s[i + 1].at), from: x, to: y, cut: s[i].at < a || s[i + 1].at > b, arc: norm360(x - y), shadow: [before ? ms(before.at) : null, after ? ms(after.at) : null] });
    }
  }
  return out.sort((p, q) => p.start - q.start);
}
