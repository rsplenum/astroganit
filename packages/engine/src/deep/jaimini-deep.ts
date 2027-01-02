/**
 * The whole of Jaimini's workshop: moving, fixed and natural significators, the image (pada) of every house and planet in any division, the soul's sign,
 * argala and what blocks it, the sight of signs, the planets that give position (yogada), orders of strength, and the raja yogas as yes-or-no facts.
 * The reading of two signs or two lords against each other lives in sign-strength.ts; Brahma, Rudra and Maheshwara in sign-periods.ts.
 */
import { mod } from "../angle.ts";
import { aspects, type Chart } from "../chart.ts";
import { rasiSees } from "../jaimini.ts";
import type { DayFacts } from "../shadbala.ts";
import { signOf, GRAHAS, houseFrom, isOdd, LORDS, modality, SEVEN, type Graha } from "../zodiac.ts";
import { vargaSign } from "../vargas.ts";
import { brahma, maheshwara, rudra } from "./sign-periods.ts";
import { compareLords, isHigh, isLow, orderSigns, signLord, signLords, signView, strongerSign, travelled, type NodesHigh, type SignView, type StrengthRule } from "./sign-strength.ts";

export interface JaiminiOptions {
  /** Divisional chart to read: 1 is the birth chart. */ varga?: number;
  /** School that decides the stronger of two signs or two lords (see STRENGTHS). Default here "parashara" (BPHS 46.158-166): the verse on padas sends the reader there, the everyday pages count padas so, and the padas printed for ten nativities in Sanjay Rath's Crux come out with it. "pvr" is how Jagannatha Hora weighs them. */ strength?: StrengthRule;
  /** Where the nodes are exalted. */ nodes?: NodesHigh }
const RULE: StrengthRule = "parashara", by = (o: JaiminiOptions) => o.strength ?? RULE;
const viewOf = (c: Chart, o: JaiminiOptions, n = o.varga ?? 1) => signView(c, n, o.nodes ?? "taurus");
const inSign = (v: SignView, s: number) => GRAHAS.filter((g) => v.sign[g] === s);
const nth = (s: number, n: number) => mod(s + n - 1, 12);
/** Jaimini's commentators take benefics and malefics by nature alone. */
export const SOFT: Graha[] = ["Mo", "Me", "Ju", "Ve"], HARSH: Graha[] = ["Su", "Ma", "Sa", "Ra", "Ke"];

// ---------------------------------------------------------------- moving significators

export type RoleId = "AK" | "AmK" | "BK" | "MK" | "PiK" | "PK" | "GK" | "DK";
export const ROLE_NAMES: Record<RoleId, { name: string; about: string }> = {
  AK: { name: "Atmakaraka", about: "the self, the soul's own planet" }, AmK: { name: "Amatyakaraka", about: "the minister: work and counsel" }, BK: { name: "Bhratrukaraka", about: "brothers, sisters and teachers" }, MK: { name: "Matrukaraka", about: "mother and home" },
  PiK: { name: "Pitrukaraka", about: "father and elders" }, PK: { name: "Putrakaraka", about: "children and creation" }, GK: { name: "Gnatikaraka", about: "kin, rivals and trials" }, DK: { name: "Darakaraka", about: "the partner" },
};
/** seven: Sun to Saturn, no father (K. N. Rao, and this engine elsewhere). eight: Rahu too, counted backward, with a father (Sanjay Rath, P. V. R. Narasimha Rao, Jagannatha Hora; the second opinion of BPHS 32.2).
 * seven-father: Sun to Saturn with the father named and mother and children read from one planet (BPHS 32.16). on-tie: seven, and Rahu is called in only when two planets share a place (the first opinion of BPHS 32.2, Jaimini 1.1.10). */
export type KarakaScheme = "seven" | "eight" | "seven-father" | "on-tie";
const SEATS: Record<KarakaScheme, RoleId[]> = { seven: ["AK", "AmK", "BK", "MK", "PK", "GK", "DK"], "on-tie": ["AK", "AmK", "BK", "MK", "PK", "GK", "DK"], "seven-father": ["AK", "AmK", "BK", "MK", "PiK", "GK", "DK"], eight: ["AK", "AmK", "BK", "MK", "PiK", "PK", "GK", "DK"] };
/** Fixed significator that stands in for an empty seat, by the relative it speaks of (BPHS 32.17, 32.22-24). Nothing stands for the minister. */
const STAND_IN: Partial<Record<RoleId, Graha>> = { BK: "Ma", MK: "Mo", PiK: "Su", PK: "Ju", GK: "Me", DK: "Ve" };
export interface KarakaOptions extends JaiminiOptions { scheme?: KarakaScheme;
  /** How close two planets must be to share a seat. The verse goes down to the second of arc. */ tie?: "second" | "minute" | "degree";
  /** Where the seat falls empty when two share one: at the end, as the rest move up (notes to BPHS 32.13-17, default), or right after the shared one. */ gap?: "last" | "next" }
export interface KarakaSeat { id: RoleId; name: string; about: string; /** Two when they share the seat; none when it is empty and nothing stands in. */ grahas: Graha[]; /** Degrees travelled in the sign; Rahu's from its end. */ deg: number | null; by: "moving" | "fixed" | null }
export interface KarakaTable { scheme: KarakaScheme; tied: Graha[][]; rahu: boolean; seats: KarakaSeat[] }
/** The moving significators in order of degree, with ties and stand-ins. */
export function charaKarakaTable(c: Chart, o: KarakaOptions = {}): KarakaTable {
  const v = viewOf(c, o), scheme = o.scheme ?? "seven", grain = { second: 3600, minute: 60, degree: 1 }[o.tie ?? "second"];
  const groups = (gs: Graha[]) => { const key = (g: Graha) => Math.floor(travelled(v, g) * grain + 1e-7), out = new Map<number, Graha[]>(); for (const g of gs) out.set(key(g), [...(out.get(key(g)) ?? []), g]); return [...out].sort((a, b) => b[0] - a[0]).map(([, x]) => x.sort((a, b) => travelled(v, b) - travelled(v, a))); };
  let list = groups(scheme === "eight" ? [...SEVEN, "Ra"] : SEVEN);
  const rahu = scheme === "eight" || (scheme === "on-tie" && list.length < 7);
  if (rahu && scheme === "on-tie") list = groups([...SEVEN, "Ra"]);
  const seated: (Graha[] | null)[] = o.gap === "next" ? list.flatMap((g) => [g, ...g.slice(1).map(() => null)]) : list;
  return { scheme, tied: list.filter((g) => g.length > 1), rahu, seats: SEATS[scheme].map((id, i) => { const g = seated[i] ?? null, stand = STAND_IN[id]; return { id, ...ROLE_NAMES[id], grahas: g ?? (stand ? [stand] : []), deg: g ? travelled(v, g[0]) : null, by: g ? "moving" : stand ? "fixed" : null }; }) };
}
const seat = (t: KarakaTable, id: RoleId): Graha | null => t.seats.find((s) => s.id === id)?.grahas[0] ?? (id === "PK" ? (t.seats.find((s) => s.id === "MK")?.grahas[0] ?? null) : null);

// ---------------------------------------------------------------- fixed and natural significators

export interface FixedKaraka { relation: string; graha: Graha; /** The pair it was chosen from, and the step that decided. */ of: Graha[]; by: string | null }
/** Fixed significators of relatives. "parashara" BPHS 32.18-21; "jaimini" Sutras 1.1.19-23, where Jupiter speaks for husband and children and Venus for the wife. */
export function sthiraKarakas(c: Chart, school: "parashara" | "jaimini" = "parashara", o: JaiminiOptions = {}): FixedKaraka[] {
  const v = viewOf(c, o), pick = (relation: string, a: Graha, b: Graha): FixedKaraka => { const w = compareLords(v, a, b, by(o)); return { relation, graha: w.stronger, of: [a, b], by: w.by }; }, one = (relation: string, g: Graha): FixedKaraka => ({ relation, graha: g, of: [g], by: null });
  const shared = [pick("father", "Su", "Ve"), pick("mother", "Mo", "Ma"), one("sister, brother-in-law, younger brother", "Ma"), one("mother's relatives", "Me"), one("father's father", "Ju")];
  return school === "parashara" ? [...shared, one("husband", "Ve"), one("sons", "Sa"), one("wife, her parents, mother's father", "Ke")] : [...shared, one("husband, children", "Ju"), one("wife, her parents, mother's father", "Ve")];
}
export interface NaturalKaraka { graha: Graha; of: string; /** House counted from the planet that is read for it. */ house: number; sign: number }
/** What each planet stands for in every chart, and the house to read from it: BPHS 32.22-24. */
export const naisargikaKarakas = (c: Chart, o: JaiminiOptions = {}): NaturalKaraka[] => { const v = viewOf(c, o); return ([["Su", "father", 9], ["Mo", "mother", 4], ["Ma", "brothers and sisters", 3], ["Me", "mother's brother", 6], ["Ju", "children", 5], ["Ve", "the partner", 7], ["Sa", "length of days", 8]] as [Graha, string, number][]).map(([graha, of, house]) => ({ graha, of, house, sign: nth(v.sign[graha], house) })); };
/** Significator of each house, first to twelfth: BPHS 32.31-34. */
export const HOUSE_KARAKAS: Graha[] = ["Su", "Ju", "Ma", "Mo", "Ju", "Ma", "Ve", "Sa", "Ju", "Me", "Ju", "Sa"];
/** Weakest to strongest by nature: Jaimini 1.1.24, Saturn least. */
export const NATURAL_ORDER: Graha[] = ["Sa", "Ma", "Me", "Ju", "Ve", "Mo", "Su"];

// ---------------------------------------------------------------- padas

export interface PadaOptions extends JaiminiOptions {
  /** "parashara" (BPHS 29.4-5, default): an image that falls on the house itself moves to its 10th, on its 7th to its 4th. "jaimini": only the two cases the sutras name (1.1.29-30), the lord in the 4th and in the 7th; a lord at home leaves the image at home, and a lord in the 10th leaves it in the 7th. "none": plain counting. */
  exceptions?: "parashara" | "jaimini" | "none";
  /** Scorpio and Aquarius by the stronger of their two lords (default), or by Mars and Saturn alone. */ lords?: "stronger" | "planets";
  /** Count the houses from the ascendant (default), a planet (Surya and Chandra padas are from the Sun and the Moon), or a sign. */ from?: "As" | Graha | number }
export interface Pada { house: number; id: string; name: string; of: number; lord: Graha; lordSign: number; /** Signs from house to lord, both ends counted. */ count: number; sign: number; /** Where plain counting put it, if an exception moved it. */ movedFrom: number | null; planets: Graha[] }
const PADA_NAMES = ["Lagna Pada (Arudha Lagna)", "Dhana Pada", "Vikrama Pada", "Matru Pada", "Mantra Pada", "Roga Pada", "Dara Pada", "Mrityu Pada", "Pitru Pada", "Karma Pada", "Labha Pada", "Upapada (Vyaya Pada)"];
/** The image itself: as far past the lord as the lord is past the house. */
export function padaSign(house: number, lordSign: number, rule: PadaOptions["exceptions"] = "parashara"): { sign: number; movedFrom: number | null } {
  const plain = mod(2 * lordSign - house, 12), away = mod(plain - house, 12), lordAt = houseFrom(lordSign, house), moved = rule === "parashara" ? away % 6 === 0 : rule === "jaimini" ? lordAt === 4 || lordAt === 7 : false;
  return moved ? { sign: mod(plain + 9, 12), movedFrom: plain } : { sign: plain, movedFrom: null };
}
/** Padas of the twelve houses in any division. */
export function padaTable(c: Chart, o: PadaOptions = {}): Pada[] {
  const v = viewOf(c, o), base = o.from === undefined || o.from === "As" ? v.asc : typeof o.from === "number" ? o.from : v.sign[o.from];
  return PADA_NAMES.map((name, i) => { const of = (base + i) % 12, lord = o.lords === "planets" ? LORDS[of] : signLord(v, of, by(o)), { sign, movedFrom } = padaSign(of, v.sign[lord], o.exceptions); return { house: i + 1, id: i === 0 ? "AL" : i === 11 ? "UL" : "A" + (i + 1), name, of, lord, lordSign: v.sign[lord], count: houseFrom(v.sign[lord], of), sign, movedFrom, planets: inSign(v, sign) }; });
}
export interface GrahaPada { graha: Graha; /** By the stronger of its signs. */ sign: number; own: number; /** One line for each sign it owns. */ each: { own: number; sign: number; movedFrom: number | null }[] }
/** Padas of the planets: as far past the planet's own sign as that sign is from the planet (BPHS 29.6-7). The exceptions are kept as Jagannatha Hora does; Santhanam's notes say they are for houses only, which is `exceptions: "none"`. */
export function grahaPadas(c: Chart, o: Omit<PadaOptions, "from" | "lords"> = {}): GrahaPada[] {
  const v = viewOf(c, o);
  return GRAHAS.map((graha) => { const signs = graha === "Ra" ? [10] : graha === "Ke" ? [7] : LORDS.flatMap((l, s) => (l === graha ? [s] : [])), each = signs.map((own) => ({ own, ...padaSign(v.sign[graha], own, o.exceptions === "jaimini" ? "parashara" : o.exceptions) })), own = signs.length > 1 ? strongerSign(v, signs[0], signs[1], by(o)) : signs[0]; return { graha, own, sign: each.find((x) => x.own === own)!.sign, each }; });
}
export interface Upapada { sign: number; house: 12 | 2; rule: "twelfth" | "by-kind"; lord: Graha; planets: Graha[]; /** The 2nd from it speaks of how the bond lasts. */ second: { sign: number; lord: Graha; planets: Graha[] } }
/** Upapada: the pada of the 12th (default), or of the 12th when the ascendant is odd and the 2nd when it is even (the other reading of BPHS 30.1 and Jaimini 1.4.1). */
export function upapada(c: Chart, rule: "twelfth" | "by-kind" = "twelfth", o: PadaOptions = {}): Upapada {
  const v = viewOf(c, o), house = rule === "by-kind" && !isOdd(v.asc) ? 2 : 12, sign = padaTable(c, o)[house - 1].sign, next = nth(sign, 2);
  return { sign, house, rule, lord: signLord(v, sign, by(o)), planets: inSign(v, sign), second: { sign: next, lord: signLord(v, next, by(o)), planets: inSign(v, next) } };
}

// ---------------------------------------------------------------- the soul's sign

export interface Karakamsha { karaka: Graha; /** Navamsha sign of the Atmakaraka. */ sign: number;
  /** The same sign set down in the birth chart: karakamsha. */ inBirthChart: { house: number; houses: { house: number; sign: number; planets: Graha[]; seenBy: Graha[] }[] };
  /** The same sign as first house of the navamsha: swamsha, the reading most commentators give these sutras. */ inNavamsha: { house: number; houses: { house: number; sign: number; planets: Graha[]; seenBy: Graha[] }[] };
  /** Navamsha ascendant, which some call swamsha instead. */ navamshaLagna: number }
export function karakamshaOf(c: Chart, o: KarakaOptions = {}): Karakamsha {
  const karaka = seat(charaKarakaTable(c, { ...o, varga: 1 }), "AK")!, v = viewOf(c, o, 1), n = viewOf(c, o, 9), sign = n.sign[karaka];
  const round = (w: SignView) => ({ house: houseFrom(sign, w.asc), houses: Array.from({ length: 12 }, (_, i) => { const s = (sign + i) % 12; return { house: i + 1, sign: s, planets: inSign(w, s), seenBy: GRAHAS.filter((g) => rasiSees(w.sign[g], s)) }; }) });
  return { karaka, sign, inBirthChart: round(v), inNavamsha: round(n), navamshaLagna: n.asc };
}

// ---------------------------------------------------------------- argala

export interface ArgalaOptions extends JaiminiOptions {
  /** Where the count turns back. "nodes" (BPHS 31.8, default): from Rahu or Ketu themselves. "ketu": only from Ketu (Jaimini 1.1.9). "ketu-sign": from any sign that holds Ketu and all that stand in it (P. V. R. Narasimha Rao 10.6). "none": never (PyJHora). */
  reverse?: "nodes" | "ketu" | "ketu-sign" | "none";
  /** When does argala stand against an obstruction? "either" (BPHS 31.4-5, default): with more planets or a stronger one. "number": with more planets, and the stronger one only when the numbers are level (P. V. R. Narasimha Rao 10.7). */
  win?: "either" | "number";
  /** Malefics needed in the third for the argala nothing can block. */ malefics?: number }
export interface ArgalaLine { from: 2 | 4 | 11 | 5; against: 12 | 10 | 3 | 9; kind: "primary" | "secondary"; sign: number; planets: Graha[]; againstSign: number; obstructors: Graha[];
  /** "small" for one planet, "medium" for two, "great" for more. */ grade: "small" | "medium" | "great" | null; good: boolean | null;
  /** Null when no planet makes it. */ stands: boolean | null; by: "nothing against it" | "more planets" | "stronger planet" | "fewer and no stronger" | "level" | null;
  /** BPHS 31.10: a planet in the first quarter of its sign is met only by one in the last, and one in the second by one in the third. Does any obstructor stand so? Null without both. */ quarterMet: boolean | null }
export interface Argala { target: string; sign: number; reversed: boolean; lines: ArgalaLine[]; /** Three or more malefics in the third: unopposed, and good (viparita argala). */ third: { sign: number; planets: Graha[]; argala: boolean }; standing: Graha[] }
const PAIRS: [2 | 4 | 11 | 5, 12 | 10 | 3 | 9][] = [[2, 12], [4, 10], [11, 3], [5, 9]];
/** Argala on a sign or a planet: the intervention of planets in its 2nd, 4th, 11th and 5th, and what stands in the way. */
export function argalaOn(c: Chart, target: number | Graha, o: ArgalaOptions = {}): Argala {
  const v = viewOf(c, o), planet = typeof target === "string" ? target : null, sign = planet ? v.sign[planet] : (target as number), rule = o.reverse ?? "nodes";
  const reversed = rule === "ketu-sign" ? v.sign.Ke === sign : rule === "nodes" ? planet === "Ra" || planet === "Ke" : rule === "ketu" ? planet === "Ke" : false, at = (n: number) => mod(reversed ? sign - n + 1 : sign + n - 1, 12), quarter = (g: Graha) => Math.min(3, Math.floor(v.deg[g] / 7.5));
  const malefics = inSign(v, at(3)).filter((g) => HARSH.includes(g)), third = { sign: at(3), planets: malefics, argala: malefics.length >= (o.malefics ?? 3) };
  const lines = PAIRS.map(([from, against]): ArgalaLine => {
    const planets = inSign(v, at(from)), obstructors = against === 3 && third.argala ? [] : inSign(v, at(against)), n = planets.length, m = obstructors.length, best = (gs: Graha[]) => gs.reduce((a, b) => compareLords(v, a, b, by(o)).stronger);
    const ahead = n && m ? (() => { const a = best(planets), b = best(obstructors), w = compareLords(v, a, b, by(o)); return w.by === null ? 0 : w.stronger === a ? 1 : -1; })() : 0;
    const [stands, why]: [boolean | null, ArgalaLine["by"]] = !n ? [null, null] : !m ? [true, "nothing against it"] : n > m ? [true, "more planets"] : ahead > 0 && (n === m || o.win !== "number") ? [true, "stronger planet"] : n === m && !ahead ? [false, "level"] : [false, "fewer and no stronger"];
    return { from, against, kind: from === 5 ? "secondary" : "primary", sign: at(from), planets, againstSign: at(against), obstructors, grade: n ? (n === 1 ? "small" : n === 2 ? "medium" : "great") : null, good: n ? planets.every((g) => SOFT.includes(g)) : null, stands, by: why, quarterMet: n && m ? planets.some((g) => obstructors.some((x) => quarter(g) + quarter(x) === 3)) : null };
  });
  return { target: planet ?? String(target), sign, reversed, lines, third, standing: [...lines.filter((l) => l.stands).flatMap((l) => l.planets), ...(third.argala ? malefics : [])] };
}
/** Argala on all twelve houses and all nine planets. */
export function argalaTable(c: Chart, o: ArgalaOptions = {}): { houses: (Argala & { house: number })[]; planets: Argala[] } {
  const v = viewOf(c, o);
  return { houses: Array.from({ length: 12 }, (_, i) => ({ house: i + 1, ...argalaOn(c, (v.asc + i) % 12, o) })), planets: GRAHAS.map((g) => argalaOn(c, g, o)) };
}

// ---------------------------------------------------------------- sight of signs

export interface SignSight { sign: number; kind: "movable" | "fixed" | "dual"; /** The one it faces (sammukha), then the two beside that. */ sees: number[]; facing: number; planets: Graha[]; seenBy: Graha[] }
/** Jaimini 1.1.2-3: movable signs see the fixed but the next, fixed the movable but the last, dual signs one another; and their planets with them. */
export function signSights(c: Chart, o: JaiminiOptions = {}): { signs: SignSight[]; planets: { graha: Graha; sign: number; sees: number[]; houses: number[]; planets: Graha[] }[] } {
  const v = viewOf(c, o), seen = (s: number) => Array.from({ length: 12 }, (_, t) => t).filter((t) => rasiSees(s, t));
  return { signs: Array.from({ length: 12 }, (_, s) => { const facing = mod(s + [7, 5, 6][modality(s)], 12); return { sign: s, kind: (["movable", "fixed", "dual"] as const)[modality(s)], facing, sees: [facing, ...seen(s).filter((t) => t !== facing)], planets: inSign(v, s), seenBy: GRAHAS.filter((g) => rasiSees(v.sign[g], s)) }; }),
    planets: GRAHAS.map((g) => { const sees = seen(v.sign[g]); return { graha: g, sign: v.sign[g], sees, houses: sees.map((s) => houseFrom(s, v.asc)), planets: GRAHAS.filter((x) => sees.includes(v.sign[x])) }; }) };
}

// ---------------------------------------------------------------- Brahma by the second rule

/** Brahma by the other way of Jaimini 2.1.51-54: the lord of the 8th from the Atmakaraka or a planet there, the one furthest through its sign, Rahu counted backward. The first way is `brahma` in sign-periods.ts. */
export function brahmaOfKaraka(c: Chart, o: KarakaOptions = {}): { graha: Graha; sign: number; eighth: number; candidates: Graha[] } {
  const v = viewOf(c, o), ak = seat(charaKarakaTable(c, { ...o, scheme: o.scheme ?? "eight" }), "AK")!, eighth = nth(v.sign[ak], 8), candidates = [...new Set([signLord(v, eighth, by(o)), ...inSign(v, eighth)])], graha = [...candidates].sort((a, b) => travelled(v, b) - travelled(v, a))[0];
  return { graha, sign: v.sign[graha], eighth, candidates };
}

// ---------------------------------------------------------------- yogada

export type Tie = "owns" | "in" | "graha sight" | "sign sight" | "owns its 7th" | "in its 7th";
export interface YogadaOptions extends JaiminiOptions { /** Count the 7th from each point as the point (Sanjay Rath). */ sevenths?: boolean; /** Point that must be tied to hora or ghati lagna: the ascendant (default), or the Arudha Lagna. */ from?: "As" | "AL" }
export interface Yogada { graha: Graha; ties: { base: Tie[]; hora: Tie[]; ghati: Tie[] };
  /** Tied to the base and Hora Lagna: gives money. */ wealth: boolean; /** To the base and Ghati Lagna: gives power. */ power: boolean;
  /** "maha": tied to all three, which gives a kingdom (BPHS 39.12; Sanjay Rath, Crux 2.2). "part": to the base and one of the two. Rath also names a "kevala" planet beside the yogada, but no text we hold says what it is, so none is marked. */ grade: "maha" | "part" | null }
/** Yogada planets: those that own, hold or see both the ascendant and Hora or Ghati Lagna. Points are longitudes in the birth chart; each is carried into the division asked for. */
export function yogadas(c: Chart, points: { hora: number; ghati: number }, o: YogadaOptions = {}): Yogada[] {
  const v = viewOf(c, o), at = (lon: number) => vargaSign(v.varga, lon), base = o.from === "AL" ? padaTable(c, { ...o, from: "As" })[0].sign : v.asc;
  const ties = (g: Graha, s: number): Tie[] => { const t: Tie[] = [], own = (x: number) => signLords(x).includes(g), far = nth(s, 7), house = houseFrom(s, v.sign[g]);
    if (own(s)) t.push("owns"); if (house === 1) t.push("in"); if (aspects(g).includes(house)) t.push("graha sight"); if (rasiSees(v.sign[g], s)) t.push("sign sight");
    if (o.sevenths) { if (own(far)) t.push("owns its 7th"); if (v.sign[g] === far) t.push("in its 7th"); }
    return t; };
  return GRAHAS.map((graha) => { const t = { base: ties(graha, base), hora: ties(graha, at(points.hora)), ghati: ties(graha, at(points.ghati)) }, wealth = !!t.base.length && !!t.hora.length, power = !!t.base.length && !!t.ghati.length; return { graha, ties: t, wealth, power, grade: wealth && power ? "maha" : wealth || power ? "part" : null }; });
}

// ---------------------------------------------------------------- orders of strength

export interface StrengthOrder { planets: { graha: Graha; beats: Graha[] }[]; signs: number[] }
/** Planets and signs from strongest to weakest, by the sources of Jaimini 2.3.6-17 unless another school is asked for. A planet's place is the number of others it beats one by one, so the order stays fair where the steps run in a ring. */
export function jaiminiOrder(c: Chart, o: JaiminiOptions = {}): StrengthOrder {
  const v = viewOf(c, o), planets = GRAHAS.map((graha) => ({ graha, beats: GRAHAS.filter((x) => { if (x === graha) return false; const w = compareLords(v, graha, x, (o.strength ?? "jaimini")); return w.by !== null && w.stronger === graha; }) }));
  return { planets: planets.sort((a, b) => b.beats.length - a.beats.length || (b.beats.includes(a.graha) ? 1 : a.beats.includes(b.graha) ? -1 : 0)), signs: orderSigns(v, Array.from({ length: 12 }, (_, s) => s), (o.strength ?? "jaimini")) };
}

// ---------------------------------------------------------------- raja yogas as facts

export type YogaSight = "sign" | "graha" | "either";
export interface RajaOptions extends KarakaOptions { /** Kind of sight for "sees". Default the sight of signs, as the sutras mean it. */ sight?: YogaSight;
  /** Longitudes of the special ascendants. Facts that need one are marked not applicable without it. */ bhava?: number; hora?: number; ghati?: number; day?: DayFacts }
export interface RajaFact { id: string; name: string; source: string; /** What kind of rise the verse speaks of. */ gives: "rule" | "office" | "command" | "wealth" | "honour" | "comfort"; applies: boolean; reason?: string; met: boolean; /** The places the answer was read from. Planets by id, signs 0 to 11, houses 1 to 12. */ evidence: Record<string, unknown> }
/** The raja yogas of BPHS 39-40 and Jaimini 1.3 that rest on significators, padas and special ascendants, each as met or not met, with what was looked at. */
export function rajaFacts(c: Chart, o: RajaOptions = {}): RajaFact[] {
  const v = viewOf(c, o, 1), n9 = viewOf(c, o, 9), n3 = viewOf(c, o, 3), K = charaKarakaTable(c, { ...o, varga: 1 }), AK = seat(K, "AK")!, AmK = seat(K, "AmK")!, PK = seat(K, "PK")!, padas = padaTable(c, { ...o, varga: 1 }), AL = padas[0].sign, A7 = padas[6].sign, A9 = padas[8].sign, KL = n9.sign[AK], asc = v.asc, out: RajaFact[] = [];
  const sight = o.sight ?? "sign", sees = (g: Graha, s: number, w = v) => (sight !== "graha" && rasiSees(w.sign[g], s)) || (sight !== "sign" && aspects(g).includes(houseFrom(s, w.sign[g]))), holds = (g: Graha, s: number, w = v) => w.sign[g] === s, meets = (g: Graha, s: number, w = v) => holds(g, s, w) || sees(g, s, w);
  const bound = (a: Graha, b: Graha) => (a === b ? "one planet" : v.sign[a] === v.sign[b] ? "together" : sees(a, v.sign[b]) && sees(b, v.sign[a]) ? "facing" : signLords(v.sign[a]).includes(b) && signLords(v.sign[b]).includes(a) ? "exchange" : null);
  const lord = (h: number) => LORDS[nth(asc, h)], house = (g: Graha) => houseFrom(v.sign[g], asc), high = (g: Graha, w = v) => isHigh(w, g), own = (g: Graha, w = v) => signLords(w.sign[g]).includes(g), proud = (g: Graha) => high(g) || own(g), soft = (s: number) => inSign(v, s).filter((g) => SOFT.includes(g)), harsh = (s: number) => inSign(v, s).filter((g) => HARSH.includes(g));
  const helped = (g: Graha) => SOFT.filter((x) => x !== g && meets(x, v.sign[g])), ANGLE = [1, 4, 7, 10], TRINE = [1, 5, 9], goodPlace = (h: number) => ANGLE.includes(h) || TRINE.includes(h);
  const F = (id: string, name: string, source: string, gives: RajaFact["gives"], met: boolean, evidence: Record<string, unknown>) => out.push({ id, name, source, gives, applies: true, met, evidence });
  const need = (id: string, name: string, source: string, gives: RajaFact["gives"], given: (number | undefined)[], make: (signs: number[]) => [boolean, Record<string, unknown>]) => { if (given.some((x) => x === undefined)) out.push({ id, name, source, gives, applies: false, reason: "needs special ascendants counted from sunrise", met: false, evidence: {} }); else { const [met, evidence] = make(given.map((x) => signOf(x!))); F(id, name, source, gives, met, evidence); } };

  const l1 = lord(1), l5 = lord(5), l9 = lord(9), l10 = lord(10), pair = bound(AK, PK), lords15 = bound(l1, l5);
  F("ak-pk", "Atmakaraka bound to Putrakaraka", "BPHS 39.3-5", "rule", AK !== PK && pair !== null, { AK, PK, bond: pair }); F("l1-l5", "Lagna lord bound to the fifth lord", "BPHS 39.3-5", "rule", l1 !== l5 && lords15 !== null, { lords: [l1, l5], bond: lords15 });
  const PiK = seat(K, "PiK"), elder = PiK && AK !== PiK ? bound(AK, PiK) : null, n2 = inSign(v, nth(asc, 2)), n4 = inSign(v, nth(asc, 4));
  if (PiK) F("ak-pik", "Atmakaraka bound to Pitrukaraka, the fifth in order of degree", "Sanjay Rath, Crux, ch. 10, on Jaimini", "rule", elder !== null, { AK, PiK, bond: elder });
  F("equal-2-4", "As many planets in the 2nd as in the 4th", "Sanjay Rath, Crux, ch. 10, on Jaimini", "rule", n2.length > 0 && n2.length === n4.length, { second: n2, fourth: n4 });
  F("l1-l5-exchange", "Lagna lord and fifth lord in each other's signs", "BPHS 39.6", "rule", l1 !== l5 && LORDS[v.sign[l1]] === l5 && LORDS[v.sign[l5]] === l1, { lords: [l1, l5], signs: [v.sign[l1], v.sign[l5]] });
  const placed = (g: Graha) => house(g) === 1 || house(g) === 5 || proud(g) || own(g, n9);
  F("ak-pk-placed", "Atmakaraka and Putrakaraka both well placed and helped by a benefic", "BPHS 39.6-7", "rule", placed(AK) && placed(PK) && !!helped(AK).length && !!helped(PK).length, { AK, PK, houses: [house(AK), house(PK)], placed: [placed(AK), placed(PK)], helped: [helped(AK), helped(PK)] });
  F("l9-ak", "Ninth lord and Atmakaraka in the 1st, 5th or 7th with or seen by a benefic", "BPHS 39.8", "rule", [l9, AK].every((g) => [1, 5, 7].includes(house(g)) && !!helped(g).length), { lord: l9, AK, houses: [house(l9), house(AK)], helped: [helped(l9), helped(AK)] });
  for (const [id, g, name] of [["l1", l1, "lagna lord"], ["ak", AK, "Atmakaraka"]] as const) {
    const s = v.sign[g], g245 = [2, 4, 5].map((h) => soft(nth(s, h))), m36 = [3, 6].map((h) => harsh(nth(s, h)));
    F("benefics-245-" + id, `Benefics in the 2nd, 4th and 5th from the ${name}`, "BPHS 39.9; Jaimini 1.3.30-32", "rule", g245.every((x) => x.length), { from: g, houses: [2, 4, 5], planets: g245 }); F("malefics-36-" + id, `Malefics in the 3rd and 6th from the ${name}`, "BPHS 39.10; Jaimini 1.3.31-32", "rule", m36.every((x) => x.length), { from: g, houses: [3, 6], planets: m36 });
  }
  const vp = Object.entries({ karakamsha: KL, "5th from karakamsha": nth(KL, 5), lagna: asc, AL }).filter(([, s]) => holds("Ve", s)).map(([k]) => k), vw = (["Ju", "Mo"] as Graha[]).filter((g) => meets(g, v.sign.Ve));
  F("venus-royal", "Venus in the karakamsha, its 5th, the ascendant or the Arudha Lagna, with or seen by Jupiter or the Moon", "BPHS 39.11", "honour", !!vp.length && !!vw.length, { places: vp, with: vw });
  need("one-sees-three", "One planet sees the ascendant, Hora Lagna and Ghati Lagna", "BPHS 39.12; Jaimini 1.3.24", "rule", [o.hora, o.ghati], ([h, g]) => { const all = GRAHAS.filter((x) => [asc, h, g].every((s) => sees(x, s))); return [!!all.length, { signs: [asc, h, g], planets: all }]; });
  need("one-sees-two", "One planet sees two of the three: a lesser yoga", "Jaimini 1.3.26", "rule", [o.hora, o.ghati], ([h, g]) => { const two = GRAHAS.filter((x) => [asc, h, g].filter((s) => sees(x, s)).length === 2); return [!!two.length, { signs: [asc, h, g], planets: two }]; });
  const three = [v, n3, n9], seer = (w: SignView[]) => GRAHAS.filter((g) => w.every((x) => sees(g, x.asc, x) || sees(g, nth(x.asc, 7), x)));
  F("sees-rashi-drekkana-navamsha", "One planet sees the 1st or 7th of birth chart, drekkana and navamsha alike", "Jaimini 1.3.25", "rule", !!seer(three).length, { lagnas: three.map((x) => x.asc), planets: seer(three), two: [[v, n3], [v, n9], [n3, n9]].map(seer) });
  const top = (s: number, w = v) => inSign(w, s).filter((g) => high(g, w)), home = (s: number) => inSign(v, s).filter(proud);
  need("high-three-lagnas", "An exalted or own-sign planet in each of ascendant, Hora and Ghati Lagna", "BPHS 39.15", "rule", [o.hora, o.ghati], ([h, g]) => { const p = [asc, h, g].map(home); return [p.every((x) => x.length), { signs: [asc, h, g], planets: p }]; });
  F("high-three-charts", "An exalted planet rising in birth chart, drekkana and navamsha", "BPHS 39.15", "rule", three.every((x) => top(x.asc, x).length), { lagnas: three.map((x) => x.asc), planets: three.map((x) => top(x.asc, x)) });
  const second = nth(asc, 2), proudSeer = (s: number) => GRAHAS.filter((g) => proud(g) && sees(g, s));
  F("moon-al-jupiter-2", "The Moon and a benefic on the Arudha Lagna, Jupiter in the 2nd, both seen by an exalted or own-sign planet", "BPHS 39.16", "rule", holds("Mo", AL) && soft(AL).length > 1 && holds("Ju", second) && !!proudSeer(AL).length && !!proudSeer(second).length, { AL, onAL: inSign(v, AL), second: inSign(v, second), seenBy: [proudSeer(AL), proudSeer(second)] });
  const akSoft = [v, n9].map((w) => SOFT.includes(LORDS[w.sign[AK]])), angles = ANGLE.map((h) => soft(nth(KL, h)));
  F("ak-benefic-sign", "Atmakaraka in a benefic's sign or navamsha", "BPHS 39.22", "wealth", akSoft.some(Boolean), { AK, signs: [v.sign[AK], KL], benefic: akSoft }); F("benefics-karakamsha-angles", "Benefics in the angles of the karakamsha", "BPHS 39.22", "rule", angles.every((x) => x.length), { karakamsha: KL, houses: ANGLE, planets: angles, any: angles.some((x) => x.length) });
  const apart = houseFrom(A7, AL);
  F("al-a7-friendly", "Arudha Lagna and Dara Pada in mutual angles, trines or 3rd and 11th", "BPHS 39.23; Jaimini 1.3.18-20", "wealth", [1, 4, 7, 10, 5, 9, 3, 11].includes(apart), { AL, A7, house: apart }); F("al-a7-hostile", "Arudha Lagna and Dara Pada in 2nd and 12th or 6th and 8th: holds a raja yoga back", "notes to BPHS 39.23; Jaimini 1.3.19, 1.3.21", "wealth", [2, 12, 6, 8].includes(apart), { AL, A7, house: apart });
  need("exalted-see-lagnas", "Exalted planets see two or all of Bhava, Hora and Ghati Lagna", "BPHS 39.24", "rule", [o.bhava, o.hora, o.ghati], (s) => { const p = s.map((x) => GRAHAS.filter((g) => high(g) && sees(g, x))); return [p.filter((x) => x.length).length >= 2, { signs: s, planets: p }]; });
  const points = [o.bhava, o.hora, o.ghati];
  need("one-sees-their-parts", "One planet sees the three special ascendants with their drekkanas or navamshas", "BPHS 39.25", "rule", points, (s) => { const part = (k: number) => points.map((x) => vargaSign(k, x!)), all = (list: number[], w: SignView) => GRAHAS.filter((g) => list.every((x) => sees(g, x, w))), base = all(s, v), d3 = all(part(3), n3), d9 = all(part(9), n9), hit = base.filter((g) => d3.includes(g) || d9.includes(g)); return [!!hit.length, { birth: base, drekkana: d3, navamsha: d9, planets: hit }]; });
  const al = argalaOn(c, AL, { ...o, varga: 1 }), bad = al.standing.filter((g) => HARSH.includes(g)), onAL = inSign(v, AL), crown = onAL.filter((g) => high(g) || g === "Ju" || g === "Ve");
  F("al-crowned", "An exalted planet, Jupiter or Venus on the Arudha Lagna, with no malefic argala on it", "BPHS 39.26; Jaimini 1.3.24-27, commentary", "rule", !!crown.length && !bad.length, { AL, planets: crown, maleficArgala: bad, moonExalted: crown.includes("Mo") });
  F("al-benefic-moon-jupiter", "Arudha Lagna in a benefic's sign with the Moon, and Jupiter in the 2nd from it", "BPHS 39.27", "rule", SOFT.includes(LORDS[AL]) && holds("Mo", AL) && holds("Ju", nth(AL, 2)), { AL, lord: LORDS[AL], onAL, second: inSign(v, nth(AL, 2)) });
  const four = [4, 10, 2, 11].map(lord).filter((g, i, a) => a.indexOf(g) === i && sees(g, asc));
  F("venus-11-al", "A lord of the 2nd, 4th, 10th or 11th sees the ascendant, Venus sees the 11th from the Arudha Lagna, and a benefic is on it", "BPHS 39.29", "rule", !!four.length && sees("Ve", nth(AL, 11)) && !!soft(AL).length, { lords: four, venusSees: sees("Ve", nth(AL, 11)), onAL: soft(AL) });
  const fallen = GRAHAS.filter((g) => isLow(v, g) && sees(g, asc));
  F("fallen-sees-lagna", "A debilitated planet in the 3rd, 6th, 8th or 11th, or lord of the 6th, 8th or 12th, sees the ascendant", "BPHS 39.28, 39.30-31", "rule", fallen.some((g) => [3, 6, 8, 11].includes(house(g)) || [6, 8, 12].some((h) => lord(h) === g)), { planets: fallen, houses: fallen.map(house) });
  const mv = houseFrom(v.sign.Ve, v.sign.Mo);
  F("moon-venus", "The Moon and Venus in 3rd and 11th from each other, or seeing each other", "BPHS 39.41; Jaimini 1.3.28", "comfort", mv === 3 || mv === 11 || (sees("Mo", v.sign.Ve) && sees("Ve", v.sign.Mo)), { house: mv, facing: sees("Mo", v.sign.Ve) && sees("Ve", v.sign.Mo) });
  const trio: Graha[] = ["Ve", "Ma", "Ke"], facing = trio.every((a) => trio.every((b) => a === b || sees(a, v.sign[b]))), thirds = trio.every((a) => trio.every((b) => a === b || [3, 11].includes(houseFrom(v.sign[b], v.sign[a]))) ) || trio.some((a) => { const r = trio.filter((x) => x !== a).map((b) => houseFrom(v.sign[b], v.sign[a])); return r.every((h) => h === 3) || r.every((h) => h === 11); });
  F("venus-mars-ketu", "Venus, Mars and Ketu seeing one another, or in thirds: royal insignia", "Jaimini 1.3.29", "honour", facing || thirds, { signs: trio.map((g) => v.sign[g]), facing, thirds });
  if (o.day) {
    const d = o.day, noon = (d.sunrise + d.sunset) / 2, midnight = (d.sunset + d.nextSunrise) / 2, past = (x: number) => (c.jdUT - x) * 60, gh = [past(noon), past(midnight)];
    F("noon-midnight", "Born within two and a half ghatis after noon or midnight", "BPHS 39.40; Jaimini 1.3.27, commentary", "rule", gh.some((x) => x >= 0 && x <= 2.5), { ghatisAfterNoon: gh[0], ghatisAfterMidnight: gh[1], within: 2.5 });
  } else out.push({ id: "noon-midnight", name: "Born within two and a half ghatis after noon or midnight", source: "BPHS 39.40; Jaimini 1.3.27, commentary", gives: "rule", applies: false, reason: "needs sunrise and sunset", met: false, evidence: {} });

  const host = (g: Graha) => LORDS[v.sign[g]], amkHost = host(AmK);
  F("l10-amk", "Tenth lord with or seen by the Amatyakaraka or its host", "BPHS 40.1", "office", [AmK, amkHost].some((g) => g === l10 || meets(g, v.sign[l10])), { tenthLord: l10, AmK, host: amkHost, ties: [AmK, amkHost].map((g) => g === l10 || meets(g, v.sign[l10])) });
  F("amk-ak-host", "Amatyakaraka with the host of the Atmakaraka", "BPHS 40.3", "office", AmK === host(AK) || v.sign[AmK] === v.sign[host(AK)], { AmK, host: host(AK), signs: [v.sign[AmK], v.sign[host(AK)]] });
  const amkSoft = soft(v.sign[AmK]).filter((g) => g !== AmK);
  F("amk-strong", "Amatyakaraka exalted, at home, or with a benefic", "BPHS 40.4", "office", proud(AmK) || !!amkSoft.length, { AmK, exalted: high(AmK), own: own(AmK), with: amkSoft }); F("amk-trine", "Amatyakaraka in the 1st, 5th or 9th", "BPHS 40.5", "office", TRINE.includes(house(AmK)), { AmK, house: house(AmK) });
  F("ak-amk-angle-trine", "Amatyakaraka in an angle or trine from the Atmakaraka", "BPHS 40.6", "honour", goodPlace(houseFrom(v.sign[AmK], v.sign[AK])), { AK, AmK, house: houseFrom(v.sign[AmK], v.sign[AK]) });
  const bands = Object.entries({ Atmakaraka: v.sign[AK], AL, lagna: asc }).map(([from, s]) => ({ from, planets: [3, 6].map((h) => harsh(nth(s, h))) }));
  F("malefics-36", "Malefics in the 3rd and 6th from Atmakaraka, Arudha Lagna or ascendant", "BPHS 40.7; Jaimini 1.3.36", "command", bands.some((b) => b.planets.every((x) => x.length)), { from: bands });
  F("ak-l9", "Atmakaraka in an angle, trine, exaltation or own sign, seen by the ninth lord", "BPHS 40.8", "office", (goodPlace(house(AK)) || proud(AK)) && l9 !== AK && meets(l9, v.sign[AK]), { AK, house: house(AK), proud: proud(AK), ninthLord: l9, seen: l9 !== AK && meets(l9, v.sign[AK]) });
  F("moon-lord-ak", "Lord of the Moon's sign is Atmakaraka, rising with a benefic", "BPHS 40.9", "office", host("Mo") === AK && house(AK) === 1 && soft(asc).some((g) => g !== AK), { moonLord: host("Mo"), AK, house: house(AK), with: soft(asc).filter((g) => g !== AK) });
  F("ak-5-7-9-10", "Atmakaraka in the 5th, 7th, 9th or 10th with a benefic", "BPHS 40.10", "wealth", [5, 7, 9, 10].includes(house(AK)) && soft(v.sign[AK]).some((g) => g !== AK), { AK, house: house(AK), with: soft(v.sign[AK]).filter((g) => g !== AK) });
  F("a9-lagna", "Pada of the 9th on the ascendant, or Atmakaraka in the 9th", "BPHS 40.11", "honour", A9 === asc || house(AK) === 9, { A9, lagna: asc, atmakarakaHouse: house(AK) });
  const l11 = lord(11), e = nth(asc, 11), spoil = HARSH.filter((g) => g !== l11 && sees(g, e));
  F("l11-home", "Eleventh lord at home and unseen by malefics, and the Atmakaraka with a benefic", "BPHS 40.12", "wealth", v.sign[l11] === e && !spoil.length && soft(v.sign[AK]).some((g) => g !== AK), { lord: l11, sign: v.sign[l11], malefics: spoil, with: soft(v.sign[AK]).filter((g) => g !== AK) });
  F("l1-l10-exchange", "Lagna lord and tenth lord in each other's signs", "BPHS 40.13", "office", l1 !== l10 && LORDS[v.sign[l1]] === l10 && LORDS[v.sign[l10]] === l1, { lords: [l1, l10], signs: [v.sign[l1], v.sign[l10]] });
  F("venus-moon-4-ak", "Venus and the Moon in the 4th from the Atmakaraka", "BPHS 40.14", "honour", (["Ve", "Mo"] as Graha[]).every((g) => holds(g, nth(v.sign[AK], 4))), { sign: nth(v.sign[AK], 4), planets: inSign(v, nth(v.sign[AK], 4)) });
  const with5 = [l1, AK].filter((g) => g !== l5 && v.sign[g] === v.sign[l5] && goodPlace(house(g)));
  F("with-l5", "Lagna lord or Atmakaraka with the fifth lord in an angle or trine", "BPHS 40.15", "office", !!with5.length, { planets: with5, fifthLord: l5, house: house(l5) });
  return out;
}

// ---------------------------------------------------------------- everything together

export interface JaiminiDeep { karakas: KarakaTable; fixed: FixedKaraka[]; natural: NaturalKaraka[]; padas: Pada[]; suryaPadas: Pada[]; chandraPadas: Pada[]; grahaPadas: GrahaPada[]; upapada: Upapada; karakamsha: Karakamsha; argala: ReturnType<typeof argalaTable>; sights: ReturnType<typeof signSights>; order: StrengthOrder;
  brahma: ReturnType<typeof brahma>; /** By the 8th from the Atmakaraka. */ brahmaByKaraka: ReturnType<typeof brahmaOfKaraka>; rudra: ReturnType<typeof rudra>; maheshwara: ReturnType<typeof maheshwara>; yogadas: Yogada[] | null; rajaYogas: RajaFact[] }
/** One chart through all of it. Hora, Ghati and Bhava Lagna open the yogada list and the facts that need them. Without a scheme the karakas are the seven this engine uses everywhere, and Brahma and Maheshwara the eight their sutras speak of. */
export function jaiminiDeep(c: Chart, o: RajaOptions & PadaOptions & ArgalaOptions = {}): JaiminiDeep {
  const v = viewOf(c, o), { from: _, ...rest } = o;
  return { karakas: charaKarakaTable(c, o), fixed: sthiraKarakas(c, "parashara", o), natural: naisargikaKarakas(c, o), padas: padaTable(c, rest), suryaPadas: padaTable(c, { ...rest, from: "Su" }), chandraPadas: padaTable(c, { ...rest, from: "Mo" }), grahaPadas: grahaPadas(c, rest), upapada: upapada(c, "twelfth", rest), karakamsha: karakamshaOf(c, o), argala: argalaTable(c, o), sights: signSights(c, o), order: jaiminiOrder(c, o),
    brahma: brahma(v, o.strength), brahmaByKaraka: brahmaOfKaraka(c, o), rudra: rudra(v, o.strength), maheshwara: maheshwara(v, o.strength, o.scheme && o.scheme !== "eight" ? 7 : 8), yogadas: o.hora === undefined || o.ghati === undefined ? null : yogadas(c, { hora: o.hora, ghati: o.ghati }, { varga: o.varga, strength: o.strength, nodes: o.nodes }), rajaYogas: rajaFacts(c, o) };
}
