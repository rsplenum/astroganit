/**
 * Short words for writing long lists of verses as exact rules. Every word is built on the `Kit`; nothing here looks at a chart any other way.
 * A condition answers with the facts of this chart or null. `all`, `any` and `not` join conditions, and the facts add up by themselves.
 * Shared by the three books this hand wrote: Jataka Parijata, Sarvartha Chintamani and Hora Sara.
 */
import { GRAHAS, KENDRA, LORDS, mod, ORDINAL, SEVEN, TRIKONA, type From, type Graha, type Kit, type Reason } from "./kit.ts";
import type { BookId, BookRule, Grave, Kind, Topic } from "./rule.ts";

export type Cond = (k: Kit) => Reason | null;
/** A planet found by its part in this chart: a lord, a dispositor, the strongest of some. */
export type Pick = (k: Kit) => { g: Graha; tail: string };
export type Who = Graha | Pick;
/** A house counted from somewhere, or a sign. */
export interface Place { house?: number; from?: Base; sign?: number }
export type Spot = Who | Place;
export type Base = "As" | number | Who;
export type Group = Graha[] | ((k: Kit) => Graha[]);
type Target = Who | "As";

/** Angles and trines together, the word most used in these books. */
export const KT = [1, 4, 5, 7, 9, 10], BAD = [6, 8, 12], K4 = KENDRA, T3 = TRIKONA;
export const [AR, TA, GE, CN, LE, VI, LI, SC, SG, CP, AQ, PI] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
export const SIGNS_OF: Partial<Record<Graha, number[]>> = { Su: [4], Mo: [3], Ma: [0, 7], Me: [2, 5], Ju: [8, 11], Ve: [1, 6], Sa: [9, 10] };
export const ANY: Group = GRAHAS, ALL7: Group = SEVEN;
export const SOFT: Group = (k) => k.softs, HARD: Group = (k) => k.hards;
/** The hard planets that can look: the old books give the nodes no sight. */
const eyes = (k: Kit, g: Group) => list(k, g).filter((x) => x !== "Ra" && x !== "Ke");

// ---- naming who is meant
/** The lord of the nth house, from the ascendant or from elsewhere. */
export const L = (n: number, from: Base = "As"): Pick => (k) => ({ g: k.lord(n, base(k, from)), tail: `the ${ORDINAL[n]} lord${from === "As" ? "" : ` from ${baseName(k, from)}`}` });
/** The lord of the sign a planet stands in. */
export const host = (w: Target): Pick => (k) => ({ g: LORDS[signAt(k, w)], tail: `who rules ${own(k, w)} sign` });
/** The lord of the navamsa a planet (or the ascendant) stands in. */
export const navHost = (w: Target): Pick => vHost(9, w);
/** The lord of the sign held in the nth division. */
export const vHost = (n: number, w: Target): Pick => (k) => ({ g: LORDS[vsign(k, n, w)], tail: `who rules ${own(k, w)} ${DIV[n] ?? `D${n}`}` });
export const strongestOf = (group: Group): Pick => (k) => ({ g: k.strongest(list(k, group)), tail: "the strongest of them" });
const DIV: Record<number, string> = { 2: "hora", 3: "drekkana", 7: "saptamsa", 9: "navamsa", 10: "dasamsa", 12: "dwadasamsa", 16: "shodasamsa", 30: "trimsamsa", 60: "shashtiamsa" };
/** A house as a place to hold or look at. */
export const H = (house: number, from: Base = "As"): Place => ({ house, from });
export const S = (sign: number): Place => ({ sign });
/** The lords of several houses. */
export const lords = (...n: number[]): Group => (k) => [...new Set(n.map((x) => k.lord(x)))];
export const but = (group: Group, ...out: Who[]): Group => (k) => { const no = out.map((w) => who(k, w).g); return list(k, group).filter((g) => !no.includes(g)); };
export const plus = (...groups: Group[]): Group => (k) => [...new Set(groups.flatMap((g) => list(k, g)))];

export const list = (k: Kit, g: Group): Graha[] => (typeof g === "function" ? g(k) : g);
export const who = (k: Kit, w: Who): { g: Graha; tail: string } => (typeof w === "function" ? w(k) : { g: w, tail: "" });
export const signAt = (k: Kit, w: Target): number => (w === "As" ? k.sign("As") : k.sign(who(k, w).g));
export const vsign = (k: Kit, n: number, w: Target): number => k.varga(n, w === "As" ? "As" : who(k, w).g);
const base = (k: Kit, b: Base): From => (typeof b === "function" ? who(k, b).g : b);
const baseName = (k: Kit, b: Base): string => (b === "As" ? "the ascendant" : typeof b === "number" ? k.signName(b) : the(k, who(k, b).g));
/** "the Moon", "Mars". */
export const the = (k: Kit, g: Graha) => (g === "Su" || g === "Mo" ? "the " : "") + k.name(g);
const own = (k: Kit, w: Target) => (w === "As" ? "the ascendant's" : `${the(k, who(k, w).g)}'s`);
/** As the subject of a sentence, and as its object. */
export const sub = (k: Kit, w: Target) => { if (w === "As") return "the ascendant"; const { g, tail } = who(k, w); return tail ? `${k.name(g)}, ${tail},` : k.name(g); };
export const obj = (k: Kit, w: Target) => { if (w === "As") return "the ascendant"; const { g, tail } = who(k, w); return tail ? `${the(k, g)}, ${tail}` : the(k, g); };
const isPlace = (s: Spot): s is Place => typeof s === "object";
/** The sign a spot stands for, the planet there if the spot is a planet, and how to say it. */
export function spot(k: Kit, s: Spot): { s: number; g?: Graha; say: string } {
  if (!isPlace(s)) { const { g } = who(k, s); return { s: k.sign(g), g, say: obj(k, s) }; }
  if (s.sign !== undefined) return { s: s.sign, say: k.signName(s.sign) };
  const from = s.from ?? "As", sign = k.at(s.house!, base(k, from));
  return { s: sign, say: from === "As" ? (s.house === 1 ? "the ascendant" : `house ${s.house}`) : `the ${ORDINAL[s.house!]} from ${baseName(k, from)}` };
}
const said = (by: Graha[], ...because: string[]): Reason => ({ by: [...new Set(by)], because });
const words = (k: Kit, g: Graha[]) => k.names(g);
const anded = (x: string[]) => (x.length > 2 ? `${x.slice(0, -1).join(", ")} and ${x[x.length - 1]}` : x.join(" and "));
const verb = (g: Graha[], one: string, many: string) => (g.length === 1 ? one : many);

// ---- joining conditions
export const all = (...c: Cond[]): Cond => (k) => {
  const by: Graha[] = [], why: string[] = [];
  for (const f of c) { const r = f(k); if (!r) return null; by.push(...r.by); why.push(...r.because); }
  return { by: [...new Set(by)], because: [...new Set(why)] };
};
export const any = (...c: Cond[]): Cond => (k) => { for (const f of c) { const r = f(k); if (r) return r; } return null; };
/** At least n of these. */
export const most = (n: number, ...c: Cond[]): Cond => (k) => { const r = c.map((f) => f(k)).filter((x): x is Reason => !!x); return r.length < n ? null : said(r.flatMap((x) => x.by), ...new Set(r.flatMap((x) => x.because))); };
export const not = (c: Cond, say?: string | ((k: Kit) => string)): Cond => (k) => (c(k) ? null : say === undefined ? said([]) : said([], typeof say === "string" ? say : say(k)));
/** A plain test with its own words. */
export const so = (test: (k: Kit) => boolean, say: string | ((k: Kit) => string), by: Who[] = []): Cond => (k) => (test(k) ? said(by.map((w) => who(k, w).g), ...(say ? [typeof say === "string" ? say : say(k)] : [])) : null);

// ---- where
/** In one of these houses. */
export const at = (w: Who, ...houses: number[]): Cond => atFrom("As", w, ...houses);
export const atFrom = (from: Base, w: Who, ...houses: number[]): Cond => (k) => {
  const { g } = who(k, w), b = base(k, from), h = k.h(g, b); if (b === g || !houses.includes(h)) return null; // one planet can rule both houses, and it is not "from itself" anywhere
  return said(typeof from === "string" && from !== "As" ? [g, from as Graha] : [g], `${sub(k, w)} in ${k.signName(k.sign(g))}, ${from === "As" ? `house ${h}` : h === 1 ? `the same sign as ${baseName(k, from)}` : `the ${ORDINAL[h]} from ${baseName(k, from)}`}`);
};
/** In one of these signs. */
export const inSigns = (w: Who, ...signs: number[]): Cond => (k) => { const { g } = who(k, w); return signs.includes(k.sign(g)) ? said([g], `${sub(k, w)} in ${k.signName(k.sign(g))}`) : null; };
/** In a sign ruled by one of these. */
export const inSignsOf = (w: Who, ...of: Graha[]): Cond => (k) => { const { g } = who(k, w); return of.includes(k.host(g)) ? said([g], `${sub(k, w)} in ${k.signName(k.sign(g))}, ruled by ${the(k, k.host(g))}`) : null; };
export const rising = (...signs: number[]): Cond => (k) => (signs.includes(k.sign("As")) ? said([], `${k.signName(k.sign("As"))} rising`) : null);
export const risingOf = (...of: Graha[]): Cond => (k) => (of.includes(LORDS[k.sign("As")]) ? said([], `${k.signName(k.sign("As"))} rising`) : null);
/** Movable 0, fixed 1, dual 2. */
export const risingMode = (...m: number[]): Cond => (k) => (m.includes(k.mode("As")) ? said([], `${k.signName(k.sign("As"))}, a ${["movable", "fixed", "dual"][k.mode("As")]} sign, rising`) : null);
export const inMode = (w: Who, ...m: number[]): Cond => (k) => { const { g } = who(k, w); return m.includes(k.mode(g)) ? said([g], `${sub(k, w)} in ${k.signName(k.sign(g))}, a ${["movable", "fixed", "dual"][k.mode(g)]} sign`) : null; };
/** All in one sign. */
export const joined = (...w: Who[]): Cond => (k) => {
  const g = w.map((x) => who(k, x).g); if (new Set(g).size < 2 || new Set(g.map((x) => k.sign(x))).size > 1) return null;
  return said(g, `${anded([...new Set(w.map((x) => obj(k, x).replace(/^the /, "")))])} together in ${k.signName(k.sign(g[0]))}, house ${k.h(g[0])}`);
};
/** At least n of a group stand in this place, other than the planet named. */
export const held = (s: Spot, group: Group, n = 1): Cond => (k) => {
  const p = spot(k, s), g = k.inSign(p.s, list(k, group)).filter((x) => x !== p.g); if (g.length < n) return null;
  return said(p.g ? [p.g, ...g] : g, p.g ? `${words(k, g)} with ${p.say} in ${k.signName(p.s)}` : `${words(k, g)} in ${p.say}${isPlace(s) && s.sign === undefined ? ` (${k.signName(p.s)})` : ""}`);
};
/** At least n of a group look at it. */
export const seen = (s: Spot, group: Group = SEVEN, n = 1): Cond => (k) => {
  const p = spot(k, s), g = k.seenBy(p.s, eyes(k, group)).filter((x) => x !== p.g); if (g.length < n) return null;
  return said(p.g ? [p.g, ...g] : g, `${words(k, g)} ${verb(g, "looks", "look")} at ${p.say}`);
};
/** At least n of a group stand with it or look at it. */
export const touched = (s: Spot, group: Group = SEVEN, n = 1): Cond => (k) => {
  const p = spot(k, s), all = list(k, group).filter((x) => x !== p.g), a = all.filter((x) => k.sign(x) === p.s), b = k.seenBy(p.s, all.filter((x) => !a.includes(x) && x !== "Ra" && x !== "Ke"));
  if (a.length + b.length < n) return null;
  return said([...(p.g ? [p.g] : []), ...a, ...b], ...(a.length ? [p.g ? `${words(k, a)} with ${p.say}` : `${words(k, a)} in ${p.say}`] : []), ...(b.length ? [`${words(k, b)} ${verb(b, "looks", "look")} at ${p.say}`] : []));
};
const groupName = (g: Group) => (g === SOFT ? "gentle planet" : g === HARD ? "hard planet" : g === ANY || g === ALL7 ? "planet" : "");
const noneOf = (k: Kit, g: Group) => !list(k, g).length ? "no planet of that kind" : groupName(g) ? `no ${groupName(g)}` : list(k, g).length === 1 ? `${k.name(list(k, g)[0])} does not` : `none of ${words(k, list(k, g))}`;
const none = (k: Kit, g: Group, does: string, do_: string) => (!groupName(g) && list(k, g).length === 1 ? `${noneOf(k, g)} ${do_}` : `${noneOf(k, g)} ${does}`);
/** None of the group there. */
export const bare = (s: Spot, group: Group = ANY): Cond => (k) => { const p = spot(k, s), g = k.inSign(p.s, list(k, group)).filter((x) => x !== p.g); return g.length ? null : said([], p.g ? none(k, group, `stands with ${p.say}`, `stand with ${p.say}`) : none(k, group, `in ${p.say}`, `stand in ${p.say}`)); };
/** None of the group looks at it. */
export const unseen = (s: Spot, group: Group = SEVEN): Cond => (k) => { const p = spot(k, s); return k.seenBy(p.s, eyes(k, group)).some((x) => x !== p.g) ? null : said([], none(k, group, `looks at ${p.say}`, `look at ${p.say}`)); };
/** None of the group stands with it or looks at it. */
export const untouched = (s: Spot, group: Group = SEVEN): Cond => (k) => {
  const p = spot(k, s), g = list(k, group).filter((x) => x !== p.g && (k.sign(x) === p.s || (x !== "Ra" && x !== "Ke" && k.sees(x, p.s))));
  return g.length ? null : said([], none(k, group, `joins or looks at ${p.say}`, `join or look at ${p.say}`));
};
/** a looks at b. */
export const sees = (a: Who, b: Spot): Cond => (k) => { const x = who(k, a).g, p = spot(k, b); return x !== p.g && k.sees(x, p.s) ? said(p.g ? [x, p.g] : [x], `${sub(k, a)} looks at ${p.say}`) : null; };
/** a stands with b or looks at it. */
export const meets = (a: Who, b: Spot): Cond => (k) => { const x = who(k, a).g, p = spot(k, b); if (x === p.g) return null; return k.sign(x) === p.s ? said(p.g ? [x, p.g] : [x], p.g ? `${sub(k, a)} with ${p.say} in ${k.signName(p.s)}` : `${sub(k, a)} in ${p.say}`) : k.sees(x, p.s) ? said(p.g ? [x, p.g] : [x], `${sub(k, a)} looks at ${p.say}`) : null; };
/** Two planets look at each other. */
export const facing = (a: Who, b: Who): Cond => all(sees(a, b), sees(b, a));
export const exchanged = (a: Who, b: Who): Cond => (k) => { const x = who(k, a).g, y = who(k, b).g; return k.exchange(x, y) ? said([x, y], `${sub(k, a)} and ${obj(k, b)} in each other's signs`) : null; };
/** Joined, in each other's signs, or looking at each other. */
export const bound = (a: Who, b: Who): Cond => (k) => { const x = who(k, a).g, y = who(k, b).g; return x !== y && k.bound(x, y) ? said([x, y], `${sub(k, a)} bound to ${obj(k, b)}`) : null; };
export const same = (a: Who, b: Who): Cond => (k) => { const x = who(k, a).g; return x === who(k, b).g ? said([x], `${k.name(x)} is both ${who(k, a).tail || k.name(x)} and ${who(k, b).tail || k.name(x)}`) : null; };

// ---- many at once
/** Every one of the group is in these houses. */
export const each = (group: Group, ...houses: number[]): Cond => eachFrom("As", group, ...houses);
export const eachFrom = (from: Base, group: Group, ...houses: number[]): Cond => (k) => {
  const g = list(k, group), b = base(k, from); if (!g.length || !g.every((x) => houses.includes(k.h(x, b)))) return null;
  return said(g, `${words(k, g)} in ${houseWords(k, g, from)}`);
};
/** At least n of the group are in these houses. */
export const some = (n: number, group: Group, ...houses: number[]): Cond => someFrom("As", n, group, ...houses);
export const someFrom = (from: Base, n: number, group: Group, ...houses: number[]): Cond => (k) => {
  const b = base(k, from), g = list(k, group).filter((x) => houses.includes(k.h(x, b))); return g.length < n ? null : said(g, `${words(k, g)} in ${houseWords(k, g, from)}`);
};
const houseWords = (k: Kit, g: Graha[], from: Base) => { const h = [...new Set(g.map((x) => k.h(x, base(k, from))))].sort((a, b) => a - b); return `house${h.length > 1 ? "s" : ""} ${h.length > 1 ? h.slice(0, -1).join(", ") + " and " + h[h.length - 1] : h[0]}${from === "As" ? "" : ` from ${baseName(k, from)}`}`; };
/** None of the group is in these houses. */
export const noneIn = (group: Group, ...houses: number[]): Cond => noneInFrom("As", group, ...houses);
export const noneInFrom = (from: Base, group: Group, ...houses: number[]): Cond => (k) => { const b = base(k, from); return list(k, group).some((x) => houses.includes(k.h(x, b))) ? null : said([], none(k, group, `in house${houses.length > 1 ? "s" : ""} ${houses.join(", ")}${from === "As" ? "" : ` from ${baseName(k, from)}`}`, `stand in house${houses.length > 1 ? "s" : ""} ${houses.join(", ")}`)); };
/** At least n of the group pass a test. */
export const few = (n: number, group: Group, test: (k: Kit, g: Graha) => boolean, say: string): Cond => (k) => { const g = list(k, group).filter((x) => test(k, x)); return g.length < n ? null : said(g, `${words(k, g)} ${say}`); };
/** Every one of the group passes. */
export const every = (group: Group, test: (k: Kit, g: Graha) => boolean, say: string): Cond => (k) => { const g = list(k, group); return g.length && g.every((x) => test(k, x)) ? said(g, `${words(k, g)} ${say}`) : null; };
export const hemmed = (s: Spot): Cond => (k) => { const p = spot(k, s); return k.hemmed(p.s) ? said(p.g ? [p.g] : [], `hard planets on both sides of ${p.say}`) : null; };
export const cradled = (s: Spot): Cond => (k) => { const p = spot(k, s); return k.cradled(p.s) ? said(p.g ? [p.g] : [], `gentle planets on both sides of ${p.say}`) : null; };

// ---- condition
const STATES = {
  exalted: [(k, g) => k.exalted(g), (k, g) => `exalted in ${k.signName(k.sign(g))}`],
  fallen: [(k, g) => k.fallen(g), (k, g) => `fallen in ${k.signName(k.sign(g))}`],
  own: [(k, g) => k.own(g), (k, g) => `in its own sign, ${k.signName(k.sign(g))}`],
  root: [(k, g) => k.root(g), (k, g) => `in its moolatrikona in ${k.signName(k.sign(g))}`],
  strong: [(k, g) => k.strong(g), (k, g) => `${k.exalted(g) ? "exalted" : "in its own sign"} in ${k.signName(k.sign(g))}`],
  able: [(k, g) => k.able(g), (k, g) => `well placed in ${k.signName(k.sign(g))}`],
  unable: [(k, g) => k.unable(g), (k, g) => `weak in ${k.signName(k.sign(g))}${k.combust(g) ? ", lost in the Sun's light" : ""}`],
  combust: [(k, g) => k.combust(g), () => "lost in the Sun's light"],
  clear: [(k, g) => !k.combust(g), () => "clear of the Sun's light"],
  retro: [(k, g) => k.retro(g), () => "moving backward"],
  friendly: [(k, g) => k.befriended(g), (k, g) => `in a friend's sign, ${k.signName(k.sign(g))}`],
  foe: [(k, g) => k.inFoeSign(g), (k, g) => `in a foe's sign, ${k.signName(k.sign(g))}`],
  soft: [(k, g) => k.soft(g), () => "gentle in this chart"],
  hard: [(k, g) => k.hard(g), () => "hard in this chart"],
  vargottama: [(k, g) => k.vargottama(g), (k, g) => `in ${k.signName(k.sign(g))} in both the birth chart and the navamsa`],
  navExalted: [(k, g) => k.navExalted(g), () => "exalted in the navamsa"],
  navFallen: [(k, g) => k.navFallen(g), () => "fallen in the navamsa"],
  navOwn: [(k, g) => k.navOwn(g), () => "in its own navamsa"],
  navFriend: [(k, g) => LORDS[k.nav(g)] !== g && k.friend(g, LORDS[k.nav(g)]) > 0, (k, g) => `in a friend's navamsa, ${k.signName(k.nav(g))}`],
  navFoe: [(k, g) => LORDS[k.nav(g)] !== g && k.friend(g, LORDS[k.nav(g)]) < 0, (k, g) => `in a foe's navamsa, ${k.signName(k.nav(g))}`],
  navSoft: [(k, g) => k.soft(LORDS[k.nav(g)]), (k, g) => `in the navamsa of a gentle planet, ${k.signName(k.nav(g))}`],
  navHard: [(k, g) => k.hard(LORDS[k.nav(g)]), (k, g) => `in the navamsa of a hard planet, ${k.signName(k.nav(g))}`],
  softSign: [(k, g) => k.soft(k.host(g)), (k, g) => `in ${k.signName(k.sign(g))}, a gentle planet's sign`],
  hardSign: [(k, g) => k.hard(k.host(g)), (k, g) => `in ${k.signName(k.sign(g))}, a hard planet's sign`],
  cruel60: [(k, g) => cruel60(k, g), () => "in a cruel shashtiamsa"],
  kind60: [(k, g) => !cruel60(k, g), () => "in a kind shashtiamsa"],
  odd: [(k, g) => k.odd(g), (k, g) => `in ${k.signName(k.sign(g))}, an odd sign`],
  even: [(k, g) => !k.odd(g), (k, g) => `in ${k.signName(k.sign(g))}, an even sign`],
} satisfies Record<string, [(k: Kit, g: Graha) => boolean, (k: Kit, g: Graha) => string]>;
export type State = keyof typeof STATES;
/** In any one of these conditions. */
export const is = (w: Who, ...states: State[]): Cond => (k) => { const { g } = who(k, w); for (const s of states) if (STATES[s][0](k, g)) return said([g], `${sub(k, w)} ${STATES[s][1](k, g)}`); return null; };
/** In none of these conditions. */
export const isnt = (w: Who, ...states: State[]): Cond => (k) => { const { g } = who(k, w); return states.some((s) => STATES[s][0](k, g)) ? null : said([g]); };
/** Dignity as a count of the ten divisions (1.44 to 1.47): how many of them find the planet exalted, in its moolatrikona, its own sign, or the same sign as at birth.
 *  2 Parijata, 3 Uttama, 4 Gopura, 5 Simhasana, 6 Paravata, 7 and 8 Devaloka, 9 Airavata. */
export const TEN = [1, 2, 3, 7, 9, 10, 12, 16, 30, 60];
export const gradeOf = (k: Kit, g: Graha): number => TEN.reduce((n, d) => {
  const s = k.varga(d, g); if (d === 2) return n + +(s === (g === "Su" ? 4 : g === "Mo" ? 3 : -1));
  return n + +(LORDS[s] === g || (d === 1 ? k.strong(g) : s === EXALTED[g]) || (d === 9 && s === k.sign(g)));
}, 0);
const EXALTED: Record<Graha, number> = { Su: 0, Mo: 1, Ma: 9, Me: 5, Ju: 3, Ve: 11, Sa: 6, Ra: 1, Ke: 7 };
export const GRADE = { Parijata: 2, Uttama: 3, Gopura: 4, Simhasana: 5, Paravata: 6, Devaloka: 7, Airavata: 9 } as const;
/** At least this rank among the ten divisions. */
export const rank = (w: Who, name: keyof typeof GRADE): Cond => (k) => { const { g } = who(k, w), n = gradeOf(k, g); return n >= GRADE[name] ? said([g], `${sub(k, w)} exalted or at home in ${n} of its ten divisions`) : null; };
/** The sixtieth parts whose names are cruel: Ghora, Rakshasa, Bhrashta, Kulaghna, Garala, Agni, Maya, Preta, Kala, Sarpa; Gulika to Kantaka; Vishadagdha to the second Kala; Damshtrakarala, Kalagni, Dandayudha, Krura. Even signs count backward. */
const CRUEL60 = new Set([1, 2, 7, 8, 9, 10, 11, 12, 15, 16, 30, 31, 32, 33, 34, 35, 36, 40, 41, 42, 43, 44, 48, 51, 52, 55]);
export const cruel60 = (k: Kit, x: Graha | "As") => { const n = Math.min(60, Math.floor(k.deg(x) * 2) + 1); return CRUEL60.has(k.odd(x) ? n : 61 - n); };

// ---- divisions
export const inVarga = (n: number, w: Target, ...signs: number[]): Cond => (k) => { const s = vsign(k, n, w); return signs.includes(s) ? said(w === "As" ? [] : [who(k, w).g], `${sub(k, w)} in ${k.signName(s)} ${DIV[n] ?? `D${n}`}`) : null; };
/** In a division ruled by one of these. */
export const inVargaOf = (n: number, w: Target, ...of: Graha[]): Cond => (k) => { const s = vsign(k, n, w); return of.includes(LORDS[s]) ? said(w === "As" ? [] : [who(k, w).g], `${sub(k, w)} in ${k.signName(s)} ${DIV[n] ?? `D${n}`}, ruled by ${the(k, LORDS[s])}`) : null; };
export const inNav = (w: Target, ...signs: number[]): Cond => inVarga(9, w, ...signs);
export const inNavOf = (w: Target, ...of: Graha[]): Cond => inVargaOf(9, w, ...of);
/** In a division ruled by one of a group worked out for this chart. */
export const inVargaBy = (n: number, w: Target, group: Group): Cond => (k) => inVargaOf(n, w, ...list(k, group))(k);
/** In the navamsa ruled by the lord of a house, or by the one named. */
export const navLordIs = (w: Target, by: Who): Cond => (k) => { const s = k.nav(w === "As" ? "As" : who(k, w).g), g = who(k, by).g; return LORDS[s] === g ? said(w === "As" ? [g] : [who(k, w).g, g], `${sub(k, w)} in ${k.signName(s)} navamsa, ruled by ${obj(k, by)}`) : null; };
/** House in the navamsa chart. */
export const navHouse = (w: Who, ...houses: number[]): Cond => (k) => { const { g } = who(k, w), h = k.vh(9, g); return houses.includes(h) ? said([g], `${sub(k, w)} in house ${h} of the navamsa`) : null; };
export const inThird = (w: Target, ...n: number[]): Cond => (k) => { const t = k.third(w === "As" ? "As" : who(k, w).g); return n.includes(t) ? said(w === "As" ? [] : [who(k, w).g], `${sub(k, w)} in the ${ORDINAL[t]} third of its sign`) : null; };
/** Thirds of signs with a named shape (Jataka Parijata 5.55): serpent Cancer 2, Scorpio 1, Pisces 3; noose Scorpio 2; fetter Capricorn 1; bird Leo 1. */
export const SHAPED: Record<string, string> = { "3.2": "serpent", "7.1": "serpent", "11.3": "serpent", "7.2": "noose", "9.1": "fetter", "4.1": "bird" };
export const shaped = (w: Target, ...kinds: string[]): Cond => (k) => { const x = w === "As" ? "As" : who(k, w).g, s = SHAPED[`${k.sign(x)}.${k.third(x)}`]; return s && kinds.includes(s) ? said(x === "As" ? [] : [x], `${sub(k, w)} in the ${s} drekkana of ${k.signName(k.sign(x))}`) : null; };
export const inStar = (w: Target, ...stars: number[]): Cond => (k) => (stars.includes(k.star(w === "As" ? "As" : who(k, w).g)) ? said(w === "As" ? [] : [who(k, w).g], `${sub(k, w)} in the named star`) : null);

// ---- the birth itself
export const byDay: Cond = (k) => (k.day ? said([], "born by day") : null);
export const byNight: Cond = (k) => (k.day ? null : said([], "born at night"));
export const brightHalf: Cond = (k) => (k.waxing ? said([], "the Moon is growing") : null);
export const darkHalf: Cond = (k) => (k.waxing ? null : said([], "the Moon is shrinking"));
/** Full or close to it: at least 150 degrees from the Sun. */
export const fullMoon: Cond = (k) => (k.gap("Su", "Mo") >= 150 ? said(["Mo"], "the Moon is full or nearly so") : null);
/** Less than 72 degrees from the Sun, where the books call it thin. */
export const thinMoon: Cond = (k) => (k.hard("Mo") ? said(["Mo"], "the Moon is thin, close to the Sun") : null);
/** Gulika (Mandi) in these houses. Null when the day's reckoning was not given. */
export const gulikaIn = (...houses: number[]): Cond => (k) => { const s = k.more.gulika; if (s === undefined) return null; const h = mod(s - k.sign("As"), 12) + 1; return houses.includes(h) ? said([], `Gulika in ${k.signName(s)}, house ${h}`) : null; };
/** Gulika in the same sign as this. */
export const withGulika = (s: Spot): Cond => (k) => { const p = spot(k, s); return k.more.gulika === p.s ? said(p.g ? [p.g] : [], p.g ? `Gulika with ${p.say} in ${k.signName(p.s)}` : `Gulika in ${p.say} (${k.signName(p.s)})`) : null; };
/** At the very edge of a sign, in its first or last degree: the joint of two houses (sandhi), where a planet is without power. */
export const onEdge = (w: Who): Cond => (k) => { const { g } = who(k, w), d = k.deg(g); return d < 1 || d >= 29 ? said([g], `${sub(k, w)} at the very edge of ${k.signName(k.sign(g))}`) : null; };
/** a is stronger than b. */
export const beats = (a: Who, b: Who): Cond => (k) => { const x = who(k, a).g, y = who(k, b).g; return x !== y && k.strongest([y, x]) === x && k.strongest([x, y]) === x ? said([x, y], `${sub(k, a)} stronger than ${obj(k, b)}`) : null; };
/** Joints between a water sign and the fire sign after it: the last and first quarter of a star there. */
export const gandanta = (w: Target): Cond => (k) => { const x = w === "As" ? "As" : who(k, w).g, s = k.sign(x), d = k.deg(x); return (s % 4 === 3 && d >= 26 + 2 / 3) || (s % 4 === 0 && d < 10 / 3) ? said(x === "As" ? [] : [x], `${sub(k, w)} at the joint between ${s % 4 === 3 ? `${k.signName(s)} and ${k.signName(s + 1)}` : `${k.signName(s + 11)} and ${k.signName(s)}`}`) : null; };
/** Sun within 12 degrees of the horizon or the meridian: dawn, noon or dusk. */
export const twilight = (noon = true): Cond => (k) => { const d = Math.abs(((k.lon("Su") - k.lon("As") + 540) % 360) - 180), m = Math.abs(((k.lon("Su") - k.c.mc + 540) % 360) - 180); return d <= 12 || d >= 168 ? said(["Su"], "born at dawn or dusk") : noon && m <= 12 ? said(["Su"], "born at noon") : null; };
/** Lost a planetary war: a hard star-planet within one degree and further north. */
export const beaten = (w: Who): Cond => (k) => { const { g } = who(k, w), by = (["Ma", "Me", "Sa"] as Graha[]).filter((x) => x !== g && k.hard(x) && !["Su", "Mo", "Ra", "Ke"].includes(g) && k.gap(x, g) < 1 && k.c.p[x].lat > k.c.p[g].lat); return by.length ? said([g, ...by], `${sub(k, w)} overcome by ${words(k, by)}, less than a degree away`) : null; };

/** Exactly these houses hold the seven planets, and none of these is empty. */
export const fills = (...houses: number[]): Cond => (k) => { const h = new Set(SEVEN.map((g) => k.h(g))); return h.size === houses.length && houses.every((x) => h.has(x)) ? said(SEVEN, `the seven planets fill houses ${houses.join(", ")} and no others`) : null; };
/** The seven planets stand in exactly n signs. */
export const signsHeld = (n: number): Cond => (k) => { const s = new Set(SEVEN.map((g) => k.sign(g))); return s.size === n ? said(SEVEN, `the seven planets stand in ${n} sign${n > 1 ? "s" : ""}`) : null; };
/** The kindly ninths of each sign (pushkara): seventh and ninth of fire signs, third and fifth of earth, sixth and eighth of air, first and third of water. */
export const pushkara = (w: Who): Cond => (k) => { const { g } = who(k, w), n = Math.floor(k.deg(g) * 0.3) + 1; return [[7, 9], [3, 5], [6, 8], [1, 3]][k.stuff(g)].includes(n) ? said([g], `${sub(k, w)} in a pushkara navamsa`) : null; };
/** Planets in exactly this many houses in a row starting from one house, one in each. */
export const chain = (start: number): Cond => fills(...Array.from({ length: 7 }, (_, i) => wrap(start + i)).sort((a, b) => a - b));

// ---- writing rules down
type Tone = BookRule["tone"];
/** How the verse speaks, and why it is kept back if it is. A reason alone means the tone is hard. */
export type Mark = Tone | Grave | `${Tone} ${Grave}`;
type Topics = Topic | `${Topic} ${Topic}` | `${Topic} ${Topic} ${Topic}`;
/** Verse, mark, topics, what follows, the condition, and the name when the text gives one. */
export type Row = [at: string, mark: Mark, topics: Topics, says: string, when: Cond, name?: string];
export interface Draft { at: string; kind: Kind; mark: Mark; topics: string; says: string; when: Cond; name?: string; lords?: Graha[] }
export const rows = (kind: Kind, list: Row[]): Draft[] => list.map(([at, mark, topics, says, when, name]) => ({ at, kind, mark, topics, says, when, name }));
/** One statement for each item of a table, all from one verse or each from its own. */
export const table = <T>(kind: Kind, items: T[], make: (x: T, i: number) => Row): Draft[] => rows(kind, items.map(make));
/** What a planet's period brings. */
export type PeriodRow = [at: string, lords: Graha[], mark: Mark, topics: Topics, says: string, when?: Cond];
export const periods = (list: PeriodRow[]): Draft[] => list.map(([at, lords, mark, topics, says, when]) => ({ at, kind: "period", mark, topics, says, when: when ?? (() => said(lords.slice(0, 1))), lords }));
const GRAVES = ["death", "illness", "loss", "conduct", "birth", "women"];
const letters = (i: number): string => (i < 26 ? "" : letters(Math.floor(i / 26) - 1)) + String.fromCharCode(97 + (i % 26));
/** Give each rule its number: book, verse, and a letter where one verse holds several. A letter that would read as another verse of the library ("4.57b") is passed over. */
export function bind(book: BookId, drafts: Draft[]): BookRule[] {
  const many = new Map<string, number>(), used = new Map<string, number>(), verses = new Set(drafts.map((d) => d.at));
  for (const d of drafts) many.set(d.at, (many.get(d.at) ?? 0) + 1);
  return drafts.map((d) => {
    let id = d.at;
    if (many.get(d.at)! > 1) { let i = used.get(d.at) ?? 0; const gap = /[a-z]$/.test(d.at) ? "." : ""; while (verses.has(d.at + gap + letters(i))) i++; id = d.at + gap + letters(i); used.set(d.at, i + 1); }
    const [a, b] = d.mark.split(" "), grave = (b ?? (GRAVES.includes(a) ? a : undefined)) as Grave | undefined, tone = (GRAVES.includes(a) ? "hard" : a) as Tone;
    return { id: `${book}.${id}`, at: d.at, kind: d.kind, ...(d.name ? { name: d.name } : {}), topics: d.topics.split(" ") as Topic[], tone, ...(grave ? { grave } : {}), says: d.says, ...(d.lords ? { lords: d.lords } : {}), when: d.when };
  });
}
/** Houses counted the other way round a circle. */
export const wrap = (n: number) => mod(n - 1, 12) + 1;
