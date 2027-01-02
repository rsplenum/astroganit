/**
 * The old wheels (chakras), drawn and read from their own book: Narapati Jayacharya (NJS, 1175 CE) with Harivansha's commentary Jayalakshmi.
 * Every wheel here is a drawing with the 28 stars laid on it in a stated order. What it says follows from where the birth star falls and where
 * the moving planets stand. The book was written for kings at war; `grave` marks the places it gives to death, so an ordinary page can leave them out.
 *
 * Each wheel gives two things: the plan (which star stands where, enough to draw it) and the reading (what falls on the birth star today).
 */
import { mod } from "../angle.ts";
import type { Chart } from "../chart.ts";
import { GRAHAS, LORDS, nakOf, signOf, type Graha } from "../zodiac.ts";
import { RING, star28 } from "./transit.ts";

/** A planet as a wheel needs it. A chart's own `p` fits, so a wheel can be read for birth as well as for today. */
export interface Mover { lon: number; speed: number }
export type Movers = Record<Graha, Mover>;
/** NJS Sarvatobhadra 12: these five are harsh; the rest kind. Mercury turns harsh beside a harsh planet, the Moon when thin. */
export const HARSH: Graha[] = ["Su", "Ma", "Sa", "Ra", "Ke"];
export function harshNow(m: Movers): Graha[] {
  const near = HARSH.some((g) => signOf(m[g].lon) === signOf(m.Me.lon)), age = mod(m.Mo.lon - m.Su.lon, 360), thin = age > 300 || age < 60;
  return [...HARSH, ...(near ? ["Me" as Graha] : []), ...(thin ? ["Mo" as Graha] : [])];
}
/** The 28 stars from Krittika, as the book always lays them. */
export const FROM_KRITTIKA = Array.from({ length: 28 }, (_, i) => RING[(RING.indexOf(2) + i) % 28]);
/** Count from one star to another among the 28, the first being 1. */
export const count28 = (from: number, to: number) => mod(RING.indexOf(to) - RING.indexOf(from), 28) + 1;
const nth28 = (from: number, n: number) => RING[mod(RING.indexOf(from) + n - 1, 28)];
const birthStar = (c: Chart) => star28(c.p.Mo.lon);

/* ------------------------------------------------ Sarvatobhadra ------------------------------------------------ */

export type CellKind = "vowel" | "star" | "letter" | "sign" | "tithi";
/** Row 0 is the north edge and column 8 the east edge. `i`: the vowel 0-15, the star 0-27, the sign 0-11, or the tithi group 0-4. */
export interface SbcCell { row: number; col: number; kind: CellKind; i: number; text: string; days?: number[] }
const VOWELS = ["a", "ā", "i", "ī", "u", "ū", "ṛ", "ṝ", "ḷ", "ḹ", "e", "ai", "o", "au", "aṃ", "aḥ"];
const LETTERS = ["a", "va", "ka", "ha", "ḍa", "ma", "ṭa", "pa", "ra", "ta", "na", "ya", "bha", "ja", "kha", "ga", "sa", "da", "ca", "la"];
export const TITHI_GROUPS = ["Nanda", "Bhadra", "Jaya", "Rikta", "Purna"];
/** Cells of ring `k` along one side, walking east, south, west, north, each from its left end as seen from outside. */
const side = (k: number, s: number): [number, number][] => { const a = k + 1, b = 7 - k, n = b - a + 1; return Array.from({ length: n }, (_, j) => (s === 0 ? [a + j, 8 - k] : s === 1 ? [8 - k, b - j] : s === 2 ? [b - j, k] : [k, a + j]) as [number, number]); };
/** The 81 squares. Vowels spiral inward through the corners, north-east first; stars run from Krittika at the top of the east side; signs from Taurus (NJS 2-9). */
export const SBC: SbcCell[] = (() => {
  const out: SbcCell[] = [], corner = (k: number) => [[k, 8 - k], [8 - k, 8 - k], [8 - k, k], [k, k]];
  for (let k = 0; k < 4; k++) corner(k).forEach(([row, col], j) => out.push({ row, col, kind: "vowel", i: k * 4 + j, text: VOWELS[k * 4 + j] }));
  for (let s = 0; s < 4; s++) {
    side(0, s).forEach(([row, col], j) => out.push({ row, col, kind: "star", i: FROM_KRITTIKA[s * 7 + j], text: "" }));
    side(1, s).forEach(([row, col], j) => out.push({ row, col, kind: "letter", i: s * 5 + j, text: LETTERS[s * 5 + j] }));
    side(2, s).forEach(([row, col], j) => out.push({ row, col, kind: "sign", i: (1 + s * 3 + j) % 12, text: "" }));
    side(3, s).forEach(([row, col]) => out.push({ row, col, kind: "tithi", i: s, text: TITHI_GROUPS[s], days: [[2, 0], [3, 1], [4], [5]][s] }));
  }
  out.push({ row: 4, col: 4, kind: "tithi", i: 4, text: TITHI_GROUPS[4], days: [6] });
  return out.sort((a, b) => a.row - b.row || a.col - b.col);
})();
export const sbcAt = (row: number, col: number) => SBC[row * 9 + col];
const starCell = (star: number) => SBC.find((c) => c.kind === "star" && c.i === star)!;

export type Look = "right" | "front" | "left";
/**
 * The three lines a planet on the rim strikes as it faces the centre. NJS 13 and the commentary's worked stars: from Krittika the line
 * to the right meets Bharani, the line to the left runs a, Taurus, Nanda, Bhadra, Libra, ta, Vishakha, and the line ahead meets Shravana alone.
 */
export function sbcLine(star: number, look: Look): SbcCell[] {
  const { row, col } = starCell(star), [fr, fc] = col === 8 ? [0, -1] : row === 8 ? [-1, 0] : col === 0 ? [0, 1] : [1, 0];
  if (look === "front") return [sbcAt(row + fr * 8, col + fc * 8)];
  // Turning right of (fr, fc) on the page: facing west, the right hand is north.
  const [sr, sc] = look === "right" ? [fc, -fr] : [-fc, fr], out: SbcCell[] = [];
  for (let r = row + fr + sr, c = col + fc + sc; r >= 0 && r < 9 && c >= 0 && c < 9; r += fr + sr, c += fc + sc) out.push(sbcAt(r, c));
  return out;
}
const MEAN: Record<Graha, number> = { Su: 0.9856, Mo: 13.1764, Ma: 0.524, Me: 0.9856, Ju: 0.0831, Ve: 0.9856, Sa: 0.0335, Ra: -0.053, Ke: -0.053 };
/** NJS 15 and 19: a planet moving back looks right, a fast one left, one of middling pace ahead. The Sun and Moon are always fast, the nodes always backward; the verse lets these four look all three ways. */
export const looksOf = (g: Graha, speed: number): Look[] => (["Su", "Mo", "Ra", "Ke"].includes(g) ? ["right", "front", "left"] : speed < 0 ? ["right"] : speed > MEAN[g] ? ["left"] : ["front"]);

/** NJS 22-24: letters that stand for one another, and the letters of four stars that have no square of their own. */
const TWIN: Record<string, string> = { ba: "va", śa: "sa", ṣa: "kha", gha: "ka", ṅa: "ka", cha: "ka", ṇa: "pa", ṭha: "pa", dha: "bha", pha: "bha", ḍha: "bha", tha: "da", jha: "da", ña: "da" };
export interface SbcWants { star: number; sign: number; /** First syllable of the name, in Roman letters with its marks, such as "ku" or "śā". */ letter?: string; vowel?: number; /** 0-29 */ tithi?: number; /** 0 = Sunday */ weekday?: number }
export interface Strike { graha: Graha; harsh: boolean; look: Look | "on"; kind: CellKind; i: number; speed: "backward" | "fast" | "middling" }
export interface SbcReading { strikes: Strike[]; harsh: number; kind: number; /** Which of the five (star, letter, vowel, sign, tithi) a harsh planet strikes. */ struck: CellKind[]; text: string }
/** NJS 27-28 and 50, in plain words, by what is struck. The book's fifth, five harsh planets at once, is death: marked, and not written here. */
export const STRUCK: Record<CellKind, string> = { star: "a wandering, unsettled mind", letter: "loss in work", vowel: "illness", sign: "a great obstacle", tithi: "fear" };
export const STRUCK_KIND: Record<CellKind, string> = { star: "strength", letter: "gain", vowel: "ease", sign: "success", tithi: "spirit" };
export const STRIKER: Record<Graha, string> = { Su: "a hot, troubled mind", Mo: "mixed, by her light", Ma: "money lost", Me: "clear judgement", Ju: "good in everything", Ve: "love and pleasure", Sa: "sickness and pain", Ra: "obstacles", Ke: "obstacles" };

/** Everything the given sky strikes of one person. Left out parts (name, tithi, weekday) are simply not tested. */
export function sarvatobhadra(want: SbcWants, sky: Movers, o: { looks?: "motion" | "all" } = {}): SbcReading {
  const harsh = harshNow(sky), cells = new Set<SbcCell>([starCell(want.star), SBC.find((c) => c.kind === "sign" && c.i === want.sign)!]);
  if (want.letter) { const m = /^(ch|gh|dh|ph|th|jh|kh|bh|ḍh|ṭh|[^aāiīuūṛeo])?/u.exec(want.letter.toLowerCase())![0], k = m ? m + "a" : "a", sq = SBC.find((c) => c.kind === "letter" && c.text === (TWIN[k] ?? k)); if (sq) cells.add(sq); }
  if (want.vowel !== undefined) SBC.filter((c) => c.kind === "vowel" && c.i >> 1 === want.vowel! >> 1).forEach((c) => cells.add(c));
  if (want.tithi !== undefined) cells.add(SBC.find((c) => c.kind === "tithi" && c.i === (want.tithi! % 15) % 5)!);
  const strikes: Strike[] = [];
  for (const g of GRAHAS) {
    const at = star28(sky[g].lon), sp = sky[g].speed, pace = sp < 0 ? "backward" : sp > MEAN[g] || g === "Su" || g === "Mo" ? "fast" : "middling", hit = (c: SbcCell, look: Strike["look"]) => strikes.push({ graha: g, harsh: harsh.includes(g), look, kind: c.kind, i: c.i, speed: pace });
    if (at === want.star) hit(starCell(at), "on");
    for (const look of o.looks === "all" ? (["right", "front", "left"] as Look[]) : looksOf(g, sp)) for (const c of sbcLine(at, look)) if (cells.has(c)) hit(c, look);
    // NJS 26: in the two stars that meet at a corner, the quarter next to the corner strikes that corner's vowels and the full tithis.
    const pada = nakOf(sky[g].lon).pada, k = FROM_KRITTIKA.indexOf(at), edge = k % 7 === 6 && pada === 4 ? (Math.floor(k / 7) + 1) % 4 : k % 7 === 0 && pada === 1 ? k / 7 : -1;
    if (edge >= 0) for (const c of cells) if ((c.kind === "vowel" && c.i % 4 === edge) || (c.kind === "tithi" && c.i === 4)) if (!strikes.some((s) => s.graha === g && s.kind === c.kind && s.i === c.i)) hit(c, "on");
  }
  const bad = strikes.filter((s) => s.harsh), struck = [...new Set(bad.map((s) => s.kind))], n = new Set(bad.map((s) => s.graha)).size, good = new Set(strikes.filter((s) => !s.harsh).map((s) => s.graha)).size;
  const text = !strikes.length ? "Nothing in the sky strikes this person's squares today." : `${n ? `${n} harsh planet${n > 1 ? "s" : ""} strike${n > 1 ? "" : "s"}: ${struck.map((k) => STRUCK[k]).join("; ")}` : "No harsh planet strikes"}. ${good ? `${good} kind planet${good > 1 ? "s" : ""} strike${good > 1 ? "" : "s"} too: ${[...new Set(strikes.filter((s) => !s.harsh).map((s) => STRUCK_KIND[s.kind]))].join(", ")}.` : ""}`.trim();
  return { strikes, harsh: n, kind: good, struck, text };
}
/** NJS 43-45: while the Sun is in the three signs of one side, that side's stars, letters, signs and direction are "set". */
export const setSide = (sunLon: number) => ["east", "south", "west", "north"][Math.floor(mod(signOf(sunLon) - 1, 12) / 3)];

/* ---------------------------------------------------- the fort --------------------------------------------------- */

export type FortZone = "outside" | "wall" | "inside" | "pillar";
/** NJS 17-23 walks in at each corner by three stars, sets a pillar, and walks out by three: outside, wall, inside, pillar, wall, outside, outside. Today's programs walk out the way they came in. */
const WALK: Record<"narapati" | "even", FortZone[]> = { narapati: ["outside", "wall", "inside", "pillar", "wall", "outside", "outside"], even: ["outside", "wall", "inside", "pillar", "inside", "wall", "outside"] };
export type FortBook = keyof typeof WALK;
export interface FortStar { star: number; n: number; zone: FortZone; /** Coming toward the pillar, or going away from it. */ way: "in" | "out" | "still"; side: number }
export const fortPlan = (first: number, book: FortBook = "narapati"): FortStar[] => Array.from({ length: 28 }, (_, i) => ({ star: nth28(first, i + 1), n: i + 1, zone: WALK[book][i % 7], way: i % 7 < 3 ? "in" : i % 7 === 3 ? "still" : "out", side: Math.floor(i / 7) }));
export interface FortReading { plan: FortStar[]; /** The lord of the birth sign, whom today's programs call the lord of the fort. */ lord: Graha; planets: { graha: Graha; harsh: boolean; zone: FortZone; /** Where its own motion takes it: a backward planet on a way in is going out. */ going: "in" | "out" | "still" }[]; verdict: "safe" | "holds" | "mixed" | "pressed" | "breached"; text: string }
/** NJS 45-58: harsh planets within and kind ones outside take the fort; the other way round nothing can. The fort begins at its own star, here the birth star. */
export function fort(c: Chart, sky: Movers, o: { book?: FortBook; lord?: Graha } = {}): FortReading {
  const plan = fortPlan(birthStar(c), o.book), harsh = harshNow(sky);
  const planets = GRAHAS.map((graha) => { const p = plan.find((x) => x.star === star28(sky[graha].lon))!, back = sky[graha].speed < 0; return { graha, harsh: harsh.includes(graha), zone: p.zone, going: p.way === "still" ? ("still" as const) : (p.way === "in") !== back ? ("in" as const) : ("out" as const) }; });
  const deep = (z: FortZone) => z === "inside" || z === "pillar", hIn = planets.filter((p) => p.harsh && deep(p.zone)).length, kIn = planets.filter((p) => !p.harsh && deep(p.zone)).length, hOut = planets.filter((p) => p.harsh && p.zone === "outside").length, kOut = planets.filter((p) => !p.harsh && p.zone === "outside").length;
  const verdict = hIn && !kIn && kOut ? "breached" : hIn > kIn ? "pressed" : kIn && !hIn ? (hOut ? "safe" : "holds") : "mixed";
  return { plan, lord: o.lord ?? LORDS[c.p.Mo.sign], planets, verdict, text: { safe: "Kind planets hold the inside and the harsh ones are kept out.", holds: "Kind planets hold the inside.", mixed: "Neither side holds the inside alone.", pressed: "More harsh planets than kind ones stand inside.", breached: "Harsh planets stand inside while the kind ones are outside." }[verdict] };
}

/* ------------------------------------------------- the three fires ------------------------------------------------ */

export interface Part { id: string; name: string; text: string; good: boolean | null; grave?: true }
const PART = (id: string, name: string, text: string, good: boolean | null, grave?: true): Part => ({ id, name, text, good, ...(grave ? { grave } : {}) });
const SUN_PARTS = { foot: PART("foot", "foot of the staff", "worry, harm, being held back", false), corner: PART("corner", "corner lines", "success and gain", true), belly: PART("belly", "side lines", "success and gain", true), horn: PART("horn", "horns", "illness and a break", false), trident: PART("trident", "tridents", "the hardest place of the wheel", false, true) };
const MOON_PARTS = { trident: PART("trident", "tridents", "the hardest place of the wheel", false, true), rim: PART("rim", "outside the circle", "middling", null), heart: PART("heart", "inside the Moon", "gain, safety, success and good sense", true) };
export interface WheelPlace { star: number; n: number; part: Part }
/** Surya Kalanala. The Sun's star stands at the foot of the middle staff; the rest follow in order (NJS, and the commentary's count: 3rd to 9th on either side gain). */
export const sunFire = (sunStar: number): WheelPlace[] => Array.from({ length: 28 }, (_, i) => { const n = i + 1, d = Math.min(i, 28 - i); return { star: nth28(sunStar, n), n, part: d <= 1 ? SUN_PARTS.foot : d <= 3 || (d >= 7 && d <= 8) ? SUN_PARTS.corner : d <= 6 ? SUN_PARTS.belly : d === 9 ? SUN_PARTS.horn : SUN_PARTS.trident }; });
/** Chandra Kalanala. The day's star stands in the middle of the eastern trident; then trident, outside, inside, inside, outside, trident, and the next trident's middle (NJS 2-6). */
export const moonFire = (dayStar: number): WheelPlace[] => Array.from({ length: 28 }, (_, i) => ({ star: nth28(dayStar, i + 1), n: i + 1, part: [MOON_PARTS.trident, MOON_PARTS.trident, MOON_PARTS.rim, MOON_PARTS.heart, MOON_PARTS.heart, MOON_PARTS.rim, MOON_PARTS.trident][i % 7] }));
const GHORA: Record<Graha, [string, boolean, true?]> = { Su: ["sorrow and heat", false], Mo: ["safety and gain", true], Ma: ["the hardest third", false, true], Me: ["understanding is born", true], Ju: ["gain", true], Ve: ["good", true], Sa: ["great fear", false], Ra: ["a blow or a fall", false], Ke: ["the hardest third", false, true] };
/** Ghora Kalanala: three stars to each planet from the Moon's star, Sun to Ketu. 27 stars: nine threes leave no room for Abhijit. */
export const fierceFire = (dayStar: number): (WheelPlace & { graha: Graha })[] => Array.from({ length: 27 }, (_, i) => { const graha = GRAHAS[Math.floor(i / 3)], [text, good, grave] = GHORA[graha]; return { star: (dayStar + i) % 27, n: i + 1, graha, part: PART(graha, graha, text, good, grave) }; });
export interface Fires { sun: WheelPlace; moon: WheelPlace; fierce: WheelPlace & { graha: Graha } }
/** Where the birth star falls in each of the three on a given day. */
export function fires(c: Chart, sky: Pick<Movers, "Su" | "Mo">): Fires {
  const b = birthStar(c), b27 = c.p.Mo.nak;
  return { sun: sunFire(star28(sky.Su.lon)).find((x) => x.star === b)!, moon: moonFire(star28(sky.Mo.lon)).find((x) => x.star === b)!, fierce: fierceFire(nakOf(sky.Mo.lon).index).find((x) => x.star === b27)! };
}

/* ------------------------------------------- seven lines and five lines ------------------------------------------- */

/** The star at the other end of the line. Seven lines each way for everything; five lines each way with two across each corner for weddings (NJS; Muhurta Chintamani 6.55-57; Narada 92). */
export function across(star: number, lines: 7 | 5 = 7): number {
  const k = FROM_KRITTIKA.indexOf(star), corner: Record<number, number> = { 0: 13, 13: 0, 27: 14, 14: 27, 21: 6, 6: 21, 7: 20, 20: 7 };
  return FROM_KRITTIKA[lines === 5 && k in corner ? corner[k] : mod((Math.floor(k / 7) % 2 ? 34 : 20) - k, 28)];
}
/** Muhurta Chintamani's gloss: the 1st quarter strikes the 4th, the 2nd the 3rd. */
export const acrossPada = (pada: number) => 5 - pada;
export interface LineHit { star: number; struckBy: { graha: Graha; harsh: boolean; pada: number; whole: boolean }[]; /** Left, held or about to be entered by a harsh planet: also avoided (NJS). */ shadow: { graha: Graha; why: "left" | "held" | "next" }[] }
/** The quarter a planet holds, in Abhijit by Abhijit's own quarters. */
export const pada28 = (lon: number) => (star28(lon) === 27 ? Math.min(4, 1 + Math.floor((lon - 276 - 40 / 60) / ((4 + 13 / 60 + 20 / 3600) / 4))) : nakOf(lon).pada);
/** Who strikes a star along the lines. A harsh planet spoils the whole star, a kind one only the quarter it faces. */
export function lineHits(star: number, sky: Movers, lines: 7 | 5 = 7): LineHit {
  const harsh = harshNow(sky), far = across(star, lines), at = (g: Graha) => star28(sky[g].lon);
  return { star, struckBy: GRAHAS.filter((g) => at(g) === far).map((graha) => ({ graha, harsh: harsh.includes(graha), pada: acrossPada(pada28(sky[graha].lon)), whole: harsh.includes(graha) })),
    shadow: harsh.filter((g) => g !== "Mo" && g !== "Me").flatMap((graha) => { const s = at(graha), dir = sky[graha].speed < 0 ? -1 : 1, why = s === star ? ("held" as const) : nth28(s, 1 + dir) === star ? ("next" as const) : nth28(s, 1 - dir) === star ? ("left" as const) : null; return why ? [{ graha, why }] : []; }) };
}

/* ----------------------------------------------- the clash (Sanghatta) ------------------------------------------- */

/**
 * Sanghatta, the wheel of nine triangles (NJS, the Sanghatta chapter, 1-15): the 27 stars from Ashvini, nine to a side of a triangle, each joined to its mirror on the other two sides.
 * The verse lists five of the lines (Ashvini with Revati and Jyeshtha, Magha with Revati and Ashlesha, Ashlesha with Mula); those five fix the rest.
 */
export const clashes = (star: number): [number, number] => { const side = Math.floor(star / 9); return ([[17, 26], [17, 35], [26, 35]] as const)[side].map((sum) => sum - star) as [number, number]; };
export interface Clash { star: number; joined: [number, number]; struckBy: { graha: Graha; star: number; harsh: boolean }[]; verdict: "quarrel" | "peace"; /** What the Moon's own lines say of the day. */ day: string[] }
/** Harsh planets on a star's two lines mean a quarrel; kind ones or none mean there is none (verses 6 and 9). */
export function clash(star: number, sky: Movers): Clash {
  const at = (g: Graha) => nakOf(sky[g].lon).index, harsh = harshNow(sky), joined = clashes(star), struckBy = GRAHAS.filter((g) => joined.includes(at(g))).map((graha) => ({ graha, star: at(graha), harsh: harsh.includes(graha) }));
  const moon = at("Mo"), lines = clashes(moon), meets = (g: Graha) => lines.includes(at(g)), day: string[] = [];
  if ((["Sa", "Ma", "Su", "Ra", "Ke"] as const).some(meets)) day.push("The Moon is joined to a harsh planet: a day when quarrels flare (7)."); if (at("Me") === at("Ve") && (moon === at("Me") || meets("Me"))) day.push("The Moon is joined to Mercury and Venus in one star: rain and lightning (13).");
  if ((["Su", "Sa", "Ra"] as const).every((g) => at(g) === moon || meets(g))) day.push("The Moon, the Sun, Saturn and Rahu hold one line: an overcast day (14)."); return { star, joined, struckBy, verdict: struckBy.some((k) => k.harsh) ? "quarrel" : "peace", day };
}

/* ------------------------------------------------- seven channels ------------------------------------------------- */

/** Sapta Nadi: the stars threaded to and fro like a snake, four to a channel; read for wind, heat and rain. */
export const CHANNELS: { id: string; name: string; lord: Graha; text: string; side: "south" | "middle" | "north" }[] = [
  { id: "chanda", name: "Chanda", lord: "Sa", text: "great wind", side: "south" }, { id: "vayu", name: "Vayu", lord: "Su", text: "wind", side: "south" }, { id: "dahana", name: "Dahana", lord: "Ma", text: "burning heat", side: "south" }, { id: "saumya", name: "Saumya", lord: "Ju", text: "neither", side: "middle" },
  { id: "nira", name: "Nira", lord: "Ve", text: "clouds", side: "north" }, { id: "jala", name: "Jala", lord: "Me", text: "rain", side: "north" }, { id: "amrita", name: "Amrita", lord: "Mo", text: "heavy rain", side: "north" }];
export const channelOf = (star: number) => { const k = FROM_KRITTIKA.indexOf(star), r = k % 14; return r < 7 ? r : 13 - r; };
export interface RainReading { byChannel: { channel: number; planets: Graha[] }[]; /** The Moon in one channel with both kind and harsh planets is the book's plainest sign of rain. */ moonWith: Graha[]; rain: "heavy" | "rain" | "clouds" | "dry" }
export function rain(sky: Movers): RainReading {
  const ch = (g: Graha) => channelOf(star28(sky[g].lon)), m = ch("Mo"), moonWith = GRAHAS.filter((g) => g !== "Mo" && ch(g) === m), harsh = harshNow(sky), both = moonWith.some((g) => harsh.includes(g)) && moonWith.some((g) => !harsh.includes(g));
  return { byChannel: CHANNELS.map((_, channel) => ({ channel, planets: GRAHAS.filter((g) => ch(g) === channel) })), moonWith, rain: m >= 5 && (both || moonWith.length > 1) ? "heavy" : m >= 5 || (m === 4 && both) ? "rain" : m === 4 ? "clouds" : "dry" };
}

/* -------------------------------------------------- Saturn's figure ------------------------------------------------ */

const LIMBS: [string, number, string, boolean, true?][] = [["mouth", 1, "loss", false], ["right hand", 4, "victory", true], ["right foot", 3, "wandering", false], ["left foot", 3, "wandering", false], ["heart", 5, "wealth", true], ["left hand", 4, "fear", false], ["head", 3, "rule", true], ["eyes", 2, "ease", true], ["private parts", 2, "the hardest place", false, true]];
export interface SaturnPlace { n: number; part: Part; /** NJS 4-5: a good limb quiets a bad transit, a bad limb spoils a good one. */ turns: "quiets" | "spoils" | null }
/** Shani Chakra: a man drawn from Saturn's star, 27 stars laid on his limbs; the birth star's limb tells how Saturn treats the person. */
export function saturnFigure(c: Chart, saturnLon: number): SaturnPlace {
  const n = mod(c.p.Mo.nak - nakOf(saturnLon).index, 27) + 1, house = mod(signOf(saturnLon) - c.p.Mo.sign, 12) + 1; let k = 0, left = n;
  while (left > LIMBS[k][1]) left -= LIMBS[k++][1];
  const [name, , text, good, grave] = LIMBS[k];
  return { n, part: PART(name, name, text, good, grave), turns: good && [2, 4, 8, 12].includes(house) && ["heart", "head", "eyes", "right hand"].includes(name) ? "quiets" : !good && [3, 6, 11].includes(house) && ["mouth", "private parts", "left hand"].includes(name) ? "spoils" : null };
}

/* ------------------------------------------------------- the tortoise ---------------------------------------------- */

/** Kurma: the land as a tortoise facing east, three stars to each part from Krittika (Brihat Samhita 14; NJS). A harsh planet in a part's stars troubles that part. */
export const TORTOISE = ["middle", "east", "south-east", "south", "south-west", "west", "north-west", "north", "north-east"] as const;
export const landOf = (star27: number) => TORTOISE[Math.floor(mod(star27 - 2, 27) / 3)];
export const landsTroubled = (sky: Movers) => TORTOISE.map((part) => ({ part, by: HARSH.filter((g) => landOf(nakOf(sky[g].lon).index) === part) })).filter((x) => x.by.length);
