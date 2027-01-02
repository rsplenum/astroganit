/**
 * Which of two signs, or which of a sign's two lords, is the stronger. Every sign period system leans on this, and the schools differ,
 * so each source of strength is a named step and each school is a list of steps tried in turn until one of them decides.
 */
import { mod, norm360 } from "../angle.ts";
import type { Chart } from "../chart.ts";
import { rasiSees } from "../jaimini.ts";
import { vargaSign } from "../vargas.ts";
import { EXALT, GRAHAS, isOdd, LORDS, modality, natural, SEVEN, type Graha } from "../zodiac.ts";

/** What these rules read: the sign and the degree within it of the ascendant and the nine grahas, in the birth chart or any divisional chart. */
export interface SignView { varga: number; asc: number; ascDeg: number; sign: Record<Graha, number>; deg: Record<Graha, number>; /** Sign of exaltation taken for each graha. */ high: Record<Graha, number> }
/** Where Rahu and Ketu are exalted: Taurus and Scorpio (BPHS 47.34, and this engine), or Gemini and Sagittarius (P. V. R. Narasimha Rao's book and Jagannatha Hora). */
export type NodesHigh = "taurus" | "gemini";
/** A divisional chart keeps the degree a planet has travelled through its part, stretched to a whole sign. */
export function signView(c: Pick<Chart, "asc" | "p">, n = 1, nodes: NodesHigh = "taurus"): SignView {
  const at = (lon: number): [number, number] => [vargaSign(n, lon), norm360(lon * n) % 30], [asc, ascDeg] = at(c.asc), each = GRAHAS.map((g) => [g, at(c.p[g].lon)] as const);
  const high = { ...Object.fromEntries(GRAHAS.map((g) => [g, EXALT[g][0]])), ...(nodes === "gemini" ? { Ra: 2, Ke: 8 } : {}) } as Record<Graha, number>;
  return { varga: n, asc, ascDeg, high, sign: Object.fromEntries(each.map(([g, x]) => [g, x[0]])) as Record<Graha, number>, deg: Object.fromEntries(each.map(([g, x]) => [g, x[1]])) as Record<Graha, number> };
}

/** Odd-footed (direct) and even-footed (reverse) signs: three and three about, from Aries. BPHS 46.156, Jaimini 1.1.25-27. */
export const oddFooted = (s: number) => mod(s, 6) < 3;
/** Scorpio belongs to Mars and Ketu, Aquarius to Saturn and Rahu (BPHS 46.157); the other ten have one lord. */
export const signLords = (s: number): Graha[] => (s === 7 ? ["Ma", "Ke"] : s === 10 ? ["Sa", "Ra"] : [LORDS[s]]);
export const isHigh = (v: SignView, g: Graha) => v.sign[g] === v.high[g];
export const isLow = (v: SignView, g: Graha) => v.sign[g] === (v.high[g] + 6) % 12;
const inSign = (v: SignView, s: number) => GRAHAS.filter((g) => v.sign[g] === s);
const touches = (v: SignView, g: Graha, s: number) => v.sign[g] === s || rasiSees(v.sign[g], s);
/** Rahu and Ketu move backward, so what they have covered of a sign is counted from its far end. */
export const travelled = (v: SignView, g: Graha) => (g === "Ra" || g === "Ke" ? 30 - v.deg[g] : v.deg[g]);

export type Scheme = 7 | 8;
/** Planets in order of degree travelled: the moving significators, Atmakaraka first. Scheme 8 adds Rahu, counted backward. */
export const karakaOrder = (v: SignView, scheme: Scheme = 7): Graha[] => [...SEVEN, ...(scheme === 8 ? (["Ra"] as Graha[]) : [])].sort((a, b) => travelled(v, b) - travelled(v, a));

/** Years from a sign to its lord: direct from an odd-footed sign, reverse from an even-footed one, twelve when the lord is at home. */
export type CountRule = "foot" | "odd" | "direct";
export function countTo(from: number, to: number, rule: CountRule = "foot"): number {
  const forward = rule === "direct" || (rule === "foot" ? oddFooted(from) : isOdd(from));
  return mod(forward ? to - from : from - to, 12);
}

export type SignStepId = "planets" | "friends" | "friends-planet" | "exalted" | "standing" | "natural" | "lord-oddness" | "planet-oddness" | "lord-degree" | "degree" | "years" | "karaka-house" | "atmakaraka" | "neighbours" | "malefics" | "lord-strength";
export type LordStepId = "away" | "company" | "company-lagna" | "friends" | "friends-planet" | "exalted" | "natural" | "years" | "degree" | "planet";
interface Step<I, T> { id: I; name: string; about: string; source: string; score: (v: SignView, x: T, lord: (s: number) => Graha, sign?: number) => number }

/** A fallen planet gains nothing from being with a friend. */
const standing = (v: SignView, g: Graha) => { const l = LORDS[v.sign[g]]; return isLow(v, g) ? 0 : isHigh(v, g) ? 3 : signLords(v.sign[g]).includes(g) ? 2 : l !== g && natural(g, l) > 0 ? 1 : 0; };
const MALEFIC: Graha[] = ["Su", "Ma", "Sa", "Ra", "Ke"];
const best = (xs: number[]) => (xs.length ? Math.max(...xs) : 0);
export const SIGN_STEPS: { [I in SignStepId]: Step<I, number> } = {
  planets: { id: "planets", name: "More planets", about: "The sign that holds more planets.", source: "BPHS 46.161-163; Jaimini 2.3.7", score: (v, s) => inSign(v, s).length },
  friends: { id: "friends", name: "Jupiter, Mercury and its lord", about: "The sign joined or seen by more of Jupiter, Mercury and its own lord.", source: "Jaimini 2.3.14; P. V. R. Narasimha Rao 15.5",
    score: (v, s) => [["Ju"], ["Me"], signLords(s)].filter((set) => (set as Graha[]).some((g) => touches(v, g, s))).length },
  "friends-planet": { id: "friends-planet", name: "Jupiter, Mercury and its planet lord", about: "As above, but Ketu and Rahu do not count as lords of Scorpio and Aquarius.", source: "as PyJHora compares signs", score: (v, s) => (["Ju", "Me", LORDS[s]] as Graha[]).filter((g) => touches(v, g, s)).length },
  exalted: { id: "exalted", name: "An exalted planet", about: "The sign that holds an exalted planet.", source: "Jaimini 2.3.8; P. V. R. Narasimha Rao 15.5", score: (v, s) => (inSign(v, s).some((g) => isHigh(v, g)) ? 1 : 0) },
  standing: { id: "standing", name: "Planets in good places", about: "The sign whose planets are exalted, at home or with a friend, in that order.", source: "Jaimini 2.3.8", score: (v, s) => best(inSign(v, s).map((g) => standing(v, g))) },
  natural: { id: "natural", name: "Kind of sign", about: "Dual signs are stronger than fixed, and fixed than movable.", source: "BPHS 46.163; Jaimini 2.3.9", score: (_, s) => modality(s) },
  "lord-oddness": { id: "lord-oddness", name: "Lord in the other kind", about: "An odd sign whose lord is in an even one, or an even sign whose lord is in an odd one.", source: "P. V. R. Narasimha Rao 15.5", score: (v, s, lord) => (isOdd(s) !== isOdd(v.sign[lord(s)]) ? 1 : 0) },
  "planet-oddness": { id: "planet-oddness", name: "Planet lord in the other kind", about: "As above, but always by Mars for Scorpio and Saturn for Aquarius.", source: "as PyJHora compares signs", score: (v, s) => (isOdd(s) !== isOdd(v.sign[LORDS[s]]) ? 1 : 0) },
  "lord-degree": { id: "lord-degree", name: "Lord further along", about: "The sign whose lord has covered more of the sign it is in.", source: "P. V. R. Narasimha Rao 15.5", score: (v, s, lord) => travelled(v, lord(s)) },
  degree: { id: "degree", name: "Planet further along", about: "The sign holding the planet that has covered most of it.", source: "Jaimini 2.3.11", score: (v, s) => best(inSign(v, s).map((g) => travelled(v, g))) },
  years: { id: "years", name: "More years", about: "The sign that gives the longer period. The verse says it of the two lords of one sign; no school here uses it between signs.", source: "after BPHS 46.164", score: (v, s, lord) => countTo(s, v.sign[lord(s)]) || 12 },
  "karaka-house": { id: "karaka-house", name: "Lord's place from the Atmakaraka", about: "Its lord in an angle from the Atmakaraka, then in the next house, then in the last.", source: "Jaimini 2.3.15-16", score: (v, s, lord) => 3 - (mod(v.sign[lord(s)] - v.sign[karakaOrder(v)[0]], 12) % 3) },
  atmakaraka: { id: "atmakaraka", name: "The Atmakaraka", about: "The sign that holds the Atmakaraka.", source: "Jaimini 2.3.6, when its karaka is read as the Atmakaraka and not as any planet", score: (v, s) => (v.sign[karakaOrder(v)[0]] === s ? 1 : 0) },
  neighbours: { id: "neighbours", name: "Planets next door", about: "An odd sign with planets in the signs on both sides.", source: "Jaimini 2.3.12", score: (v, s) => (isOdd(s) && inSign(v, (s + 1) % 12).length && inSign(v, (s + 11) % 12).length ? 1 : 0) },
  malefics: { id: "malefics", name: "Joined or seen by malefics", about: "The sign touched by more of Sun, Mars, Saturn, Rahu and Ketu. It is the fourth and last source.", source: "Jaimini 2.3.17, 2.3.28", score: (v, s) => MALEFIC.filter((g) => touches(v, g, s)).length },
  "lord-strength": { id: "lord-strength", name: "Lord better placed", about: "The sign whose lord is exalted, at home or with a friend, in that order.", source: "Jaimini 2.3.10", score: (v, s, lord) => standing(v, lord(s)) },
};
export const LORD_STEPS: { [I in LordStepId]: Step<I, Graha> } = {
  away: { id: "away", name: "Not at home", about: "When one lord is in the sign itself and the other is not, count to the one that is away.", source: "BPHS 46.158-160", score: (v, g, _, sign) => (v.sign[g] === sign ? 0 : 1) },
  company: { id: "company", name: "More company", about: "The lord joined by more planets.", source: "BPHS 46.161-162", score: (v, g) => inSign(v, v.sign[g]).length - 1 },
  "company-lagna": { id: "company-lagna", name: "More company, ascendant counted", about: "The lord joined by more planets, the ascendant counting as one.", source: "as PyJHora compares lords; no book we have read counts the ascendant", score: (v, g) => inSign(v, v.sign[g]).length - 1 + (v.asc === v.sign[g] ? 1 : 0) },
  friends: { id: "friends", name: "Jupiter, Mercury and its dispositor", about: "The lord joined or seen by more of Jupiter, Mercury and the lord of the sign it is in. A lord at home gains nothing from itself.", source: "P. V. R. Narasimha Rao 15.5", score: (v, g) => [["Ju"], ["Me"], signLords(v.sign[g])].filter((set) => (set as Graha[]).some((x) => x !== g && touches(v, x, v.sign[g]))).length },
  "friends-planet": { id: "friends-planet", name: "Jupiter, Mercury and its planet dispositor", about: "As above, but Ketu and Rahu do not count as lords of Scorpio and Aquarius.", source: "as PyJHora compares lords", score: (v, g) => (["Ju", "Me", LORDS[v.sign[g]]] as Graha[]).filter((x) => x !== g && touches(v, x, v.sign[g])).length },
  exalted: { id: "exalted", name: "Exalted", about: "The lord that is exalted.", source: "BPHS 46.165", score: (v, g) => (isHigh(v, g) ? 1 : 0) },
  natural: { id: "natural", name: "Kind of sign", about: "The lord in a dual sign, then in a fixed one, then in a movable one.", source: "BPHS 46.163", score: (v, g) => modality(v.sign[g]) },
  years: { id: "years", name: "More years", about: "The lord that gives the longer period.", source: "BPHS 46.164", score: (v, g, _, sign) => (sign === undefined ? 0 : countTo(sign, v.sign[g]) || 12) },
  degree: { id: "degree", name: "Further along", about: "The lord that has covered more of its sign.", source: "P. V. R. Narasimha Rao 15.5", score: (v, g) => travelled(v, g) },
  planet: { id: "planet", name: "The planet, not the node", about: "Mars for Scorpio and Saturn for Aquarius, always.", source: "astrologers who give the nodes no sign", score: (_, g) => (g === "Ra" || g === "Ke" ? 0 : 1) },
};

export interface Strength { id: string; name: string; about: string; source: string; signs: SignStepId[]; lords: LordStepId[] }
/** The schools, each as the order in which its steps are tried. `pvr` is the fullest and the one Jagannatha Hora follows, so it is the default. */
export const STRENGTHS = {
  pvr: { id: "pvr", name: "P. V. R. Narasimha Rao", about: "Planets, then Jupiter, Mercury and the lord, then exaltation, kind of sign, the lord's kind and the lord's degree.", source: "Vedic Astrology: An Integrated Approach 15.5",
    signs: ["planets", "friends", "exalted", "lord-oddness", "natural", "lord-degree"], lords: ["away", "company", "friends", "exalted", "natural", "degree"] },
  program: { id: "program", name: "PyJHora's reading of Rao", about: "As Rao, with the ascendant counted as company for a lord and only Mars and Saturn read for some steps of Scorpio and Aquarius.", source: "PyJHora 5.0.8.5, found by comparing 2,574 pairs",
    signs: ["planets", "friends-planet", "exalted", "planet-oddness", "natural", "lord-degree"], lords: ["away", "company-lagna", "friends-planet", "exalted", "natural", "degree"] },
  parashara: { id: "parashara", name: "Parashara", about: "Planets, then kind of sign, then the lord further along; between two lords of one sign, the longer period before that.", source: "BPHS 46.158-166; for the last step between signs, the Santhanam edition's example under 46.181-182, where Pisces beats Virgo by its lord",
    signs: ["planets", "natural", "lord-degree"], lords: ["away", "exalted", "company", "natural", "years", "degree"] },
  jaimini: { id: "jaimini", name: "Jaimini", about: "The four sources of the sutras in order: what the sign holds, who touches it, its lord's place from the Atmakaraka, and malefics.", source: "Jaimini Sutras 2.3.6-17, 2.3.28",
    signs: ["atmakaraka", "planets", "standing", "natural", "lord-strength", "degree", "neighbours", "friends", "karaka-house", "malefics", "lord-degree"], lords: ["away", "company", "exalted", "natural", "years", "degree"] },
  commentators: { id: "commentators", name: "Jaimini's commentators", about: "As Jaimini, but the first sutra is read as any planet in the sign, so the Atmakaraka's sign has no start over the rest.", source: "Sutrartha Prakashika and Suresh Chandra Mishra on Jaimini 2.3.6-17",
    signs: ["planets", "standing", "natural", "lord-strength", "degree", "neighbours", "friends", "karaka-house", "malefics", "lord-degree"], lords: ["away", "company", "exalted", "natural", "years", "degree"] },
} satisfies Record<string, Strength>;
export type StrengthId = keyof typeof STRENGTHS;
/** A school by name, or your own order of steps. */
export type StrengthRule = StrengthId | Partial<Pick<Strength, "signs" | "lords">>;
const rule = (r: StrengthRule = "pvr"): Pick<Strength, "signs" | "lords"> => (typeof r === "string" ? STRENGTHS[r] : { ...STRENGTHS.pvr, ...r });

export interface Verdict<T> { stronger: T; weaker: T; /** The step that decided, or null when every step was level. */ by: string | null; tried: { id: string; name: string; scores: [number, number] }[] }
function weigh<T>(steps: Step<string, T>[], v: SignView, a: T, b: T, r?: StrengthRule, sign?: number): Verdict<T> {
  const tried: Verdict<T>["tried"] = [], lord = (s: number) => signLord(v, s, r);
  for (const s of steps) {
    const scores: [number, number] = [s.score(v, a, lord, sign), s.score(v, b, lord, sign)];
    tried.push({ id: s.id, name: s.name, scores });
    if (Math.abs(scores[0] - scores[1]) > 1e-9) return scores[0] > scores[1] ? { stronger: a, weaker: b, by: s.id, tried } : { stronger: b, weaker: a, by: s.id, tried };
  }
  return { stronger: a, weaker: b, by: null, tried };
}
/** The stronger of two signs, with every step tried. A dead heat goes to the first named. */
export const compareSigns = (v: SignView, a: number, b: number, r?: StrengthRule): Verdict<number> => weigh(rule(r).signs.map((i) => SIGN_STEPS[i] as Step<string, number>), v, a, b, r);
/** The stronger of two lords. Give the sign they share when the question is which of them rules it. */
export const compareLords = (v: SignView, a: Graha, b: Graha, r?: StrengthRule, sign?: number): Verdict<Graha> =>
  weigh(rule(r).lords.filter((i) => sign !== undefined || (i !== "away" && i !== "years")).map((i) => LORD_STEPS[i] as Step<string, Graha>), v, a, b, r, sign);
export const strongerSign = (v: SignView, a: number, b: number, r?: StrengthRule) => compareSigns(v, a, b, r).stronger;
/** The lord that rules a sign here: for Scorpio and Aquarius, the stronger of the two. */
export function signLord(v: SignView, sign: number, r?: StrengthRule): Graha {
  const [a, b] = signLords(sign);
  return b ? compareLords(v, a, b, r, sign).stronger : a;
}
/** Signs from strongest to weakest. Level ones keep the order they were given in. */
export const orderSigns = (v: SignView, signs: number[], r?: StrengthRule): number[] => [...signs].sort((a, b) => { const w = compareSigns(v, a, b, r); return w.by === null ? 0 : w.stronger === a ? -1 : 1; });
