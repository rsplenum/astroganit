/**
 * Tajika Neelakanthi of Neelakantha Daivajna (1587): what the year's chart brings. Predictive verses of the Varsha Tantra, chapters 1 to 8, and the results of the sahams from the Sanjna Tantra, chapter 4.
 *
 * `at` names the tantra, the chapter and the verse. The Varsha Tantra follows the numbering of the Lucknow edition with the Hindi version of Pandit Sitaram of Lakhimpur, which counts the verses of chapter 5 (the twelve houses) straight through, 1 to 137.
 * Other editions begin again at each house: their 2nd house opens at 5.10 here, the 3rd at 5.28, 4th 5.37, 5th 5.42, 6th 5.50, 7th 5.66, 8th 5.79, 9th 5.102, 10th 5.114, 11th 5.124, 12th 5.129. Chapters: 1 lord of the year, 2 Muntha, 3 hard yogas,
 * 4 yogas that undo them, 5 houses, 6 periods, 7 sub-periods and planets in houses, 8 month and day. The Sanjna Tantra is numbered as in deep/sahams.ts. Readings were checked against Gangadhara Mishra's edition and an English one.
 *
 * Words of the book, as used here:
 * - Looks are those of Tajika, sign to sign: 3rd, 5th, 9th, 11th friendly; same sign, 4th, 7th, 10th hostile (kshuta); 2nd, 6th, 8th, 12th none. A look is told when it falls within the looking planet's own orb, where the book says its fruit is marked.
 * - Strength is the fivefold one out of 20: over 10 strong, 5 to 10 middling, under 5 weak (1.14). "Ruined" is under 5, fallen or burnt by the Sun. "Struck" is joined with a hard planet or under its hostile look.
 * - "Applying" is itthashala and "parting" ishrafa. An office is one of the five from which the year's lord is chosen. The "place" of a planet is the sign it held at birth (5.49).
 * - Hard and soft are told for the year's chart as elsewhere in the library: a thin Moon and a Mercury in bad company are hard; the nodes are hard where they stand, and have no look. The lord of a sign is not counted hard to its own sign (2.3, 5.1).
 * Putra (a son) is told as a child: nothing here speaks of a child's sex. Nothing is said without a true birth time, for the year's ascendant moves with it.
 */
import { marked, unsaid } from "./marks.ts";
import type { Ephemeris } from "../ephemeris.ts";
import type { Chart } from "../chart.ts";
import { DEEPTAMSHA, haddaLord, drekkanaLord, trirashiLord, aspectKind, ascendantPeriod, dayChart, link, lordFares, monthLord, moonState, panchaVargiya, solarChart, TARAS, type Link, type Lordship, type Measure, type Muntha, type PanchaVargiya, type SolarChart, type Tara, type TajikaYear } from "../deep/tajika.ts";
import { sahams, type Saham } from "../deep/sahams.ts";
import { GRAHAS, Kit, LORDS, ORDINAL, SIGNS, mod, yes as because, type Graha, type Reason } from "./kit.ts";
import type { Grave, Topic } from "./rule.ts";

// ---------------------------------------------------------------- shapes
type Tone = "good" | "hard" | "mixed";
/** One year of a life, as the rules read it. A month or a day inside it has the same shape, with its own chart, lord and Muntha. */
export interface Year {
  /** False when the birth time is not known: then no rule is told. */ applies: boolean;
  /** Completed years at its start. */ age: number;
  /** The birth chart, and the chart of the year. */ born: Kit; k: Kit;
  muntha: Muntha; /** House of the Muntha from the ascendant of birth. */ munthaBorn: number;
  /** Lord of the year, and the planet first chosen, before the Moon hands it on. */ lord: Tara; chosen: Tara;
  /** Planets that hold one of the five offices, this year and at birth. */ offices: Tara[]; bornOffices: Tara[];
  /** Fivefold strength in the year's chart and in the birth chart. */ power: Record<Tara, PanchaVargiya>; before: Record<Tara, PanchaVargiya>;
  links: Record<string, Link>; /** Empty for a month or a day. */ sahams: Record<string, Saham>; bornSahams: Record<string, Saham>;
  /** At the moment asked for: the month, the day, and the lords of the running Patyayini period and sub-period ("As", the ascendant). */ month?: Year; day?: Year; running?: { lord: string; sub?: string };
  /** For a month or a day: the year it belongs to. */ within?: Year;
}
export interface YearRule {
  id: string; /** tantra.chapter.verse */ at: string; kind: "lord" | "muntha" | "house" | "yoga" | "saham" | "period";
  topics: Topic[]; tone: Tone; grave?: Grave; says: string;
  /** Speaks while this planet's period of the year runs ("As", the ascendant's). When the running period is known, others are not told. */ period?: Tara | "As";
  /** Speaks of the running month or day only, and so needs the moment. */ span?: "month" | "day";
  when: (y: Year) => Reason | null;
}
export interface YearSaid { rule: YearRule; reason: Reason }

const pairKey = (a: Graha, b: Graha) => [a, b].sort().join("");
/** The offices a birth chart can show: lord of its ascendant, lord of the three-sign group, lord of the Sun's sign by day and the Moon's by night. */
const officesAtBirth = (k: Kit): Tara[] => [...new Set([k.lord(1), trirashiLord(k.c.ascSign, k.day), k.host(k.day ? "Su" : "Mo")])] as Tara[];
const linksOf = (c: Chart) => Object.fromEntries(TARAS.flatMap((a, i) => TARAS.slice(i + 1).map((b) => [pairKey(a, b), link(c, a, b)])));
const byId = (c: Chart) => Object.fromEntries(sahams(c).map((s) => [s.id, s]));
/** Everything the rules need, from what deep/tajika.ts gives for a year. With `at` (a moment inside the year, in milliseconds as its start and end are) the running month, day and period are added. */
export async function yearOf(eph: Ephemeris, natal: Chart, annual: TajikaYear, at?: number): Promise<Year> {
  const now = annual.year, born = new Kit(natal), age = now.age;
  const read = (s: SolarChart, l: Lordship) => ({ k: new Kit(s.chart), muntha: s.muntha, munthaBorn: mod(s.muntha.sign - natal.ascSign, 12) + 1, lord: l.lord, chosen: l.chosen, offices: l.candidates.map((x) => x.planet), links: linksOf(s.chart) });
  const y: Year = { applies: annual.applies, age, born, ...read(now, annual.lord), bornOffices: officesAtBirth(born), power: annual.pancha, before: panchaVargiya(natal), sahams: annual.applies ? byId(now.chart) : {}, bornSahams: annual.applies ? byId(natal) : {} };
  const m = at === undefined ? -1 : annual.months.findIndex((x) => at >= x.start && at < x.end);
  if (at === undefined || m < 0 || !annual.applies) return y;
  const open = (x: { start: number; end: number }) => at >= x.start && at < x.end, period = annual.periods.find((x) => x.id === "patyayini")?.periods.find(open), sub = period?.sub?.find(open);
  const span = annual.months[m], month = await solarChart(eph, natal, age, [m]);
  let n = Math.min(359, m * 30 + Math.floor(((at - span.start) / (span.end - span.start)) * 30)), day = await dayChart(eph, natal, age, n);
  while (at < day.start && n > 0) day = await dayChart(eph, natal, age, --n);
  while (at >= day.end && n < 359) day = await dayChart(eph, natal, age, ++n);
  const inner = (s: SolarChart, l: Lordship): Year => ({ ...y, ...read(s, l), power: panchaVargiya(s.chart), sahams: {}, bornSahams: {}, within: y });
  return { ...y, month: inner(month, monthLord(natal, now, month)), day: inner(day, monthLord(natal, now, month, {}, day)), ...(period ? { running: { lord: period.lord, ...(sub ? { sub: sub.lord } : {}) } } : {}) };
}

// ---------------------------------------------------------------- words for the conditions
type Test = (y: Year) => Reason | null;
const cap = (s: string) => s[0].toUpperCase() + s.slice(1), end = (s: string) => s.replace(/,$/, "");
const yes = (by: Graha[], ...words: string[]): Reason => because(by, ...words.map(cap));
const nm = (y: Year, x: Graha) => (x === "Su" || x === "Mo" ? "the " : "") + y.k.name(x), nms = (y: Year, l: Graha[]) => { const n = l.map((x) => nm(y, x)); return n.length < 2 ? n.join("") : `${n.slice(0, -1).join(", ")} and ${n[n.length - 1]}`; };
/** A planet named by what it rules, e.g. the year's lord. */
interface Role { of: (y: Year) => Tara; title: string }
type Who = Graha | Role;
/** A sign to look at: a house of the year, a planet's sign, the Muntha, a saham. */
interface Spot { sign: (y: Year) => number; /** Its degree in that sign, when it has one. */ deg?: (y: Year) => number; title: (y: Year) => string; /** The planet itself, when the spot is a planet. */ self?: (y: Year) => Graha; /** True for a house. */ house?: boolean }
type Where = number | Who | Spot;
const role = (title: string, of: Role["of"]): Role => ({ title, of });
const YL = role("the year's lord", (y) => y.lord), AL = role("the lord of the year's ascendant", (y) => y.k.lord(1) as Tara), BL = role("the lord of the birth ascendant", (y) => y.born.lord(1) as Tara), ML = role("the lord of the Muntha", (y) => y.muntha.lord);
const L = (n: number) => role(`the lord of the year's ${n === 1 ? "ascendant" : ORDINAL[n]}`, (y) => y.k.lord(n) as Tara), B = (n: number) => role(`the lord of the birth ${n === 1 ? "ascendant" : ORDINAL[n]}`, (y) => y.born.lord(n) as Tara);
const SL = (id: string) => role(`the lord of the ${id[0].toUpperCase() + id.slice(1)} saham`, (y) => y.sahams[id].lord);
const g = (y: Year, w: Who): Graha => (typeof w === "string" ? w : w.of(y)), t = (y: Year, w: Who) => g(y, w) as Tara;
const named = (y: Year, w: Who) => (typeof w === "string" ? nm(y, w) : `${w.title}, ${nm(y, w.of(y))},`);
const MU: Spot = { sign: (y) => y.muntha.sign, deg: (y) => y.muntha.deg, title: (y) => `the Muntha in ${y.k.signName(y.muntha.sign)}, house ${y.muntha.house},` };
const SAHAM = (id: string): Spot => ({ sign: (y) => y.sahams[id].sign, deg: (y) => y.sahams[id].deg, title: (y) => `the ${y.sahams[id].name} saham in ${y.k.signName(y.sahams[id].sign)}, house ${y.sahams[id].house},` });
/** The sign a planet held at birth. */
const PLACE = (w: Graha): Spot => ({ sign: (y) => y.born.sign(w), title: (y) => `${y.k.signName(y.born.sign(w))}, where ${nm(y, w)} stood at birth,` });
/** The nth house counted from the birth ascendant. */
const BORN = (n: number): Spot => ({ sign: (y) => y.born.at(n), title: (y) => `${y.k.signName(y.born.at(n))}, the ${ORDINAL[n]} of birth,` });
const spot = (w: Where): Spot => typeof w === "number" ? { sign: (y) => y.k.at(w), deg: (y) => mod(y.k.c.asc, 30), house: true, title: (y) => (w === 1 ? "the ascendant" : `the ${ORDINAL[w]} house`) } : typeof w === "string" || "of" in w ? { sign: (y) => y.k.sign(g(y, w)), deg: (y) => y.k.deg(g(y, w)), title: (y) => named(y, w), self: (y) => g(y, w) } : w;

const all = (...list: Test[]): Test => (y) => { const by: Graha[] = [], because: string[] = []; for (const f of list) { const r = f(y); if (!r) return null; by.push(...r.by); because.push(...r.because); } return yes(by, ...new Set(because)); };
const any = (...list: Test[]): Test => (y) => { for (const f of list) { const r = f(y); if (r) return r; } return null; };
/** The condition does not hold; say why in words when it is worth saying. */
const not = (f: Test, why?: string): Test => (y) => (f(y) ? null : yes([], ...(why ? [why] : [])));
const is = (on: (y: Year) => boolean, why: string | ((y: Year) => string), by: Who[] = []): Test => (y) => (on(y) ? yes(by.map((w) => g(y, w)), typeof why === "string" ? why : why(y)) : null);
/** Something true of a planet, told of it by name. */
const about = (w: Who, on: (y: Year, x: Tara) => boolean, tell: (y: Year, x: Tara) => string): Test => (y) => { const x = t(y, w); return on(y, x) ? yes([x], `${named(y, w)} ${tell(y, x)}`) : null; };
const outOf = (v: number) => `${v.toFixed(1)} of 20`;

/** One of these is lord of the year. */
const lordIs = (...list: Graha[]): Test => (y) => (list.includes(y.lord) ? yes([y.lord], `${nm(y, y.lord)} is lord of the year`) : null);
const inH = (w: Who, ...houses: number[]): Test => about(w, (y, x) => houses.includes(y.k.h(x)), (y, x) => `is in ${y.k.signName(y.k.sign(x))}, house ${y.k.h(x)}`);
const strong = (w: Who) => about(w, (y, x) => y.power[x].vishva > 10, (y, x) => `is strong, ${outOf(y.power[x].vishva)}`), middling = (w: Who) => about(w, (y, x) => y.power[x].vishva >= 5 && y.power[x].vishva <= 10, (y, x) => `is middling in strength, ${outOf(y.power[x].vishva)}`);
const weak = (w: Who) => about(w, (y, x) => y.power[x].vishva < 5, (y, x) => `is weak, ${outOf(y.power[x].vishva)}`), plain = (w: Who) => about(w, (y, x) => y.power[x].vishva <= 10, (y, x) => `is not strong, ${outOf(y.power[x].vishva)}`);
const burnt = (w: Who) => about(w, (y, x) => x !== "Su" && y.k.combust(x), () => "is burnt by the Sun"), risen = (w: Who) => about(w, (y, x) => x === "Su" || !y.k.combust(x), () => "is clear of the Sun's rays"), retro = (w: Who) => about(w, (y, x) => y.k.retro(x), () => "is retrograde");
const fallen = (w: Who) => about(w, (y, x) => y.k.fallen(x), (y, x) => `is fallen in ${y.k.signName(y.k.sign(x))}`), exalted = (w: Who) => about(w, (y, x) => y.k.exalted(x), (y, x) => `is exalted in ${y.k.signName(y.k.sign(x))}`), home = (w: Who) => about(w, (y, x) => y.k.exalted(x) || y.k.own(x), (y, x) => `is in its ${y.k.own(x) ? "own" : "exaltation"} sign, ${y.k.signName(y.k.sign(x))}`);
const ruined = (w: Who) => any(weak(w), burnt(w), fallen(w)), office = (w: Who) => about(w, (y, x) => y.offices.includes(x), () => "holds an office of the year"), noOffice = (w: Who) => about(w, (y, x) => !y.offices.includes(x), () => "holds no office of the year"), bothOffices = (w: Who) => about(w, (y, x) => y.offices.includes(x) && y.bornOffices.includes(x), () => "holds an office at birth and this year"), bornOffice = (w: Who) => about(w, (y, x) => y.bornOffices.includes(x), () => "held an office at birth");
const isHard = (w: Who) => about(w, (y, x) => y.k.hard(x), () => "is a hard planet"), isSoft = (w: Who) => about(w, (y, x) => y.k.soft(x), () => "is a soft planet");
const same = (a: Who, b: Who): Test => (y) => (g(y, a) === g(y, b) ? yes([g(y, a)], `${named(y, a)} is also ${typeof b === "string" ? nm(y, b) : b.title}`) : null);
/** In the sign that another planet held at birth. */
const placeOf = (w: Who, other: Graha) => about(w, (y, x) => y.k.sign(x) === y.born.sign(other), (y) => `is in ${y.k.signName(y.born.sign(other))}, where ${nm(y, other)} stood at birth`);
/** The sign a planet held at birth is now the nth house. */
const placeIn = (other: Graha, ...houses: number[]): Test => (y) => { const h = mod(y.born.sign(other) - y.k.c.ascSign, 12) + 1; return houses.includes(h) ? yes([other], `${y.k.signName(y.born.sign(other))}, where ${nm(y, other)} stood at birth, is now ${h === 1 ? "the ascendant" : `the ${ORDINAL[h]} house`}`) : null; };

// Looks. A planet in the same sign is joined. A look from another sign is told when it falls within the looking planet's own orb of the point (sanjna.2.14: inside the orb a look gives its marked fruit, beyond it a middling one). The nodes only join.
type Eye = (y: Year, x: Graha, s: number, d?: number) => boolean;
const kindOf = (y: Year, x: Graha, s: number, d?: number) => (x === "Ra" || x === "Ke" || (d !== undefined && Math.abs(y.k.deg(x) - d) > DEEPTAMSHA[x]) ? null : aspectKind(y.k.sign(x), s));
const near: Eye = (y, x, s) => y.k.sign(x) === s, sees: Eye = (y, x, s, d) => !near(y, x, s) && !!kindOf(y, x, s, d), friendly: Eye = (y, x, s, d) => !!kindOf(y, x, s, d)?.endsWith("friend"), hostile: Eye = (y, x, s, d) => near(y, x, s) || !!kindOf(y, x, s, d)?.endsWith("enemy"), either: Eye = (y, x, s, d) => near(y, x, s) || sees(y, x, s, d);
/** The hard (or soft) planets that touch a place. The lord of a sign does its own sign no harm, so it is not counted among the hard. */
const list = (y: Year, hard: boolean, where: Where, how: Eye): Graha[] => { const p = spot(where), s = p.sign(y), d = p.deg?.(y), self = p.self ? p.self(y) : hard ? LORDS[s] : undefined; return (hard ? y.k.hards : y.k.softs).filter((x) => x !== self && how(y, x, s, d)); };
const from = (hard: boolean, how: Eye, words: string) => (where: Where): Test => (y) => { const l = list(y, hard, where, how); return l.length ? yes(l, `${spot(where).title(y)} ${words === "is with" && spot(where).house ? "holds" : words} ${nms(y, l)} (${hard ? "hard" : "soft"})`) : null; };
const withHard = from(true, near, "is with"), withSoft = from(false, near, "is with"), hardOn = from(true, either, "is joined or seen by"), softOn = from(false, either, "is joined or seen by"), softLook = from(false, sees, "is seen by"), hardLook = from(true, sees, "is seen by"), hardFoe = from(true, hostile, "is under the hostile look of"), softFriend = from(false, friendly, "is under the friendly look of"), softFoe = from(false, hostile, "is under the hostile look of");
/** A planet joined with x, or looking at it in any way, in friendship, or in enmity. */
const look = (how: Eye, words: string) => (a: Who, where: Where): Test => (y) => { const x = g(y, a), p = spot(where); return x !== p.self?.(y) && how(y, x, p.sign(y), p.deg?.(y)) ? yes([x], `${named(y, a)} ${near(y, x, p.sign(y)) ? (p.house ? "is in" : "is with") : words} ${end(p.title(y))}`) : null; };
const touch = look(either, "looks at"), gaze = look(sees, "looks at"), kind = look(friendly, "looks in friendship at"), foe = look(hostile, "looks in enmity at"), joined = look(near, "is with");
/** Joined with a hard planet or under its hostile look. Between two planets the joining too must fall within the orb. */
const strikes: Eye = (y, x, s, d) => !!kindOf(y, x, s, d)?.endsWith("enemy") || ((x === "Ra" || x === "Ke") && near(y, x, s)), hitPlanet = from(true, strikes, "is struck by"), hitPlace = from(true, hostile, "is struck by");
const struck = (where: Where) => (spot(where).self ? hitPlanet : hitPlace)(where);
const clear = (where: Where) => not(hardOn(where), "No hard planet joins or sees it within its orb"), clean = (where: Where): Test => (y) => (struck(where)(y) ? null : yes([], `${spot(where).title(y)} is not struck by any hard planet`));
const tie = (state: "itthashala" | "ishrafa", words: string) => (a: Who, b: Who): Test => (y) => { const x = t(y, a), z = t(y, b); return x !== z && y.links[pairKey(x, z)].state === state ? yes([x, z], `${named(y, a)} ${words} ${end(named(y, b))}`) : null; };
const apply = tie("itthashala", "applies to"), part = tie("ishrafa", "is parting from");
const some = (hard: boolean, state: "itthashala" | "ishrafa", words: string) => (a: Who): Test => (y) => { const x = t(y, a), l = TARAS.filter((z) => z !== x && y.k.hard(z) === hard && y.links[pairKey(x, z)].state === state); return l.length ? yes([x, ...l], `${named(y, a)} ${words} ${nms(y, l)} (${hard ? "hard" : "soft"})`) : null; };
const applySoft = some(false, "itthashala", "applies to"), applyHard = some(true, "itthashala", "applies to"), partSoft = some(false, "ishrafa", "is parting from"), partHard = some(true, "ishrafa", "is parting from");
const munthaIn = (...houses: number[]): Test => (y) => (houses.includes(y.muntha.house) ? yes([y.muntha.lord], `The Muntha is in ${y.k.signName(y.muntha.sign)}, house ${y.muntha.house}`) : null), munthaFromBirth = (...houses: number[]): Test => (y) => (houses.includes(y.munthaBorn) ? yes([y.muntha.lord], `The Muntha falls in the ${ORDINAL[y.munthaBorn]} house from the birth ascendant`) : null);
const byDayYear: Test = (y) => (y.k.day ? yes(["Su"], "The year begins by day") : null);
/** All of these, counting a planet once when it fills two parts. */
const each = (roles: Who[], f: (w: Who) => Test): Test => (y) => { const seen = new Set<Graha>(); return all(...roles.filter((w) => !seen.has(g(y, w)) && seen.add(g(y, w))).map(f))(y); };
const ANGLE = [1, 4, 7, 10], BAD = [6, 8, 12], BAD5 = [4, 6, 7, 8, 12], TRINE = [5, 9], GOODPLACE = [...ANGLE, ...TRINE, 11];
const TWO_LEGS = [2, 5, 6, 10], FOUR_LEGS = [0, 1, 4, 8], FIRE = [0, 4, 8];
const inKind = (w: Who, signs: number[], word: string) => about(w, (y, x) => signs.includes(y.k.sign(x)), (y, x) => `is in ${y.k.signName(y.k.sign(x))}, a ${word} sign`);

// ---------------------------------------------------------------- the list
const TONES: Record<string, Tone> = { "+": "good", "-": "hard", "~": "mixed" }, RULE_LIST: YearRule[] = [], counts = new Map<string, number>();
const letters = (n: number): string => (n < 26 ? "" : letters(Math.floor(n / 26) - 1)) + String.fromCharCode(97 + (n % 26));
/** "- mind: Grief. || illness- health: Fever." One rule for each piece: its warning where it needs one, its tone, its subjects, and what the verse says. */
const add = (at: string, kindOfRule: YearRule["kind"], text: string, when: Test, more: Pick<YearRule, "period" | "span"> = {}) => {
  for (const x of text.split(" || ")) {
    const m = /^(death|illness|loss|conduct|birth|women)?([-+~]) ([a-z ]+): (.+)$/.exec(x.trim()); if (!m) throw new Error(`tajika ${at}: ${x}`);
    const n = counts.get(at) ?? 0; counts.set(at, n + 1);
    RULE_LIST.push({ id: `tajika.${at}.${letters(n)}`, at, kind: kindOfRule, topics: m[3].split(" ") as Topic[], tone: TONES[m[2]], ...(m[1] ? { grave: m[1] as Grave } : {}), says: m[4], ...more, when });
  }
};
/** What each house stands for where a verse speaks of every house alike. The 6th, 8th and 12th are left out of such verses, since their increase is no gain. */
const MATTER: [house: number, topics: string, words: string][] = [[1, "self health", "The body and its comfort"], [2, "wealth", "Money and goods"], [3, "siblings", "Brothers and sisters"], [4, "home mother", "Home, mother and comfort"], [5, "children learning", "Children and learning"], [7, "marriage", "The partner"], [9, "fortune character", "Duty and fortune"], [10, "work fame", "Work and rank"], [11, "gains", "Gains"]];

// ---------------------------------------------------------------- chapter 1: the lord of the year
const Y = "lord" as const, lords: Tara[] = ["Su", "Mo", "Ma", "Me", "Ju", "Ve", "Sa"];
const wellAtBirth = (w: Who) => about(w, (y, x) => y.before[x].vishva > 10, (y, x) => `was strong at birth, ${outOf(y.before[x].vishva)}`), illAtBirth = (w: Who) => about(w, (y, x) => y.before[x].vishva < 5, (y, x) => `was weak at birth, ${outOf(y.before[x].vishva)}`), evenAtBirth = (w: Who) => about(w, (y, x) => y.before[x].vishva >= 5, (y, x) => `was able at birth, ${outOf(y.before[x].vishva)}`);
add("varsha.1.13", Y, "+ health work fortune: The year gives its best in full: a sound body, authority, strength and great comfort.", all(not(inH(YL, ...BAD)), risen(YL), strong(YL), wellAtBirth(YL), (y) => yes([y.lord], `${nm(y, y.lord)} is lord of the year, in house ${y.k.h(y.lord)}`)));
add("varsha.1.14", Y, "+ fortune: The good that the year holds comes whole.", strong(YL));
add("varsha.1.14", Y, "~ fortune: The good that the year holds comes in a middling measure.", middling(YL));
add("varsha.1.14", Y, "- mind rivals: Pain, grief, foes and fear, and troubles of many kinds.", weak(YL));
const lordYear = (planet: Tara, at: [string, string, string], full: string, mid: string, low: string) => { add(at[0], Y, full, all(lordIs(planet), strong(planet))); add(at[1], Y, mid, all(lordIs(planet), middling(planet))); add(at[2], Y, low, all(lordIs(planet), weak(planet))); };
lordYear("Su", ["varsha.1.15", "varsha.1.16", "varsha.1.17"],
  "+ work wealth children: Authority, comfort, children and money, and a rank such as befits the family. || + family home fame rivals: Happiness through kin and household, a great name, honour of many kinds, and foes undone.",
  "~ fortune work: Authority, comfort, money and honour come, each in a middling measure.",
  "- travel wealth rivals: Travel abroad, money and peace of mind lost, fear of foes, and sloth. || illness- health: Severe illness. || - fame family children: False blame, great sorrow, no comfort even from parents, and fear on account of child and friend.");
add("varsha.1.16", Y, "- family work mind: Little comfort, disputes even with one's own people, a place lost, and fear of the ruler. || illness- health: The body grows thin.", all(lordIs("Su"), middling("Su"), not(applySoft("Su"), "The Sun applies to no soft planet")));
add("varsha.1.18", Y, "+ fortune: An excellent year.", all(is((y) => y.chosen === "Mo" && y.lord !== "Mo", (y) => `the Moon was chosen and hands the year to ${nm(y, y.lord)}`, ["Mo"]), apply("Mo", YL), is((y) => !y.born.day, "The birth was by night")));
lordYear("Mo", ["varsha.1.19", "varsha.1.20", "varsha.1.21"],
  "+ wealth marriage children home: Comforts of many kinds through money, partner, child, friends and home. || + wealth work: Garlands, scent, pearls and fine cloth, a post that befits the family, and the friendship of rulers.",
  "~ fortune wealth home: Comforts through money, family, friends and home come in a middling measure. || - children family travel: Ill will among children and friends, and a move to another place. || illness- health: The body grows thin.",
  "illness- health: Cold, phlegm and the like. || - rivals family travel: Fear of thieves, quarrels with one's own people, and far travel. || - children marriage: The comfort of child and partner wanes.");
add("varsha.1.20", Y, "illness- health: Illness from phlegm.", all(lordIs("Mo"), middling("Mo"), partHard("Mo")));
add("varsha.1.21", Y, "death- longevity: Trouble like death.", all(lordIs("Mo"), weak("Mo"), any(fallen("Mo"), burnt("Mo"))));
lordYear("Ma", ["varsha.1.22", "varsha.1.23", "varsha.1.24"],
  "+ rivals fame work: A great name, victory, foes undone, and command in the field. || + wealth fame family children marriage: Money that befits the family, the respect of people, and comfort through friend, child and partner.",
  "illness- health: Bleeding, and wounds from quarrels and weapons. || - mind: Much anger. || + work fame: Mastery among one's own people, with strength and weight. || ~ fortune: Fame, victory and money come in a middling measure.",
  "- rivals fame mind: Fear of foes, thieves and scandal, and one's own judgement fails. || - work travel: Work is hindered, and one goes abroad. || illness- health: Danger from fire, and of serious illness.");
add("varsha.1.24", Y, "- character wealth: Loss through bad policy.", all(lordIs("Ma"), weak("Ma"), not(touch("Ju", "Ma"), "Jupiter does not look at Mars")));
lordYear("Me", ["varsha.1.25", "varsha.1.26", "varsha.1.27"],
  "+ learning wealth rivals: Victory in debate, in writing, in learning and in dealings, and money gained. || + learning work: Skill in the arts, mathematics and medicine; weight, rank or a minister's place through the ruler's support.",
  "~ learning work wealth: Learning, dealings and gains are middling, with journeys and trade.",
  "- mind health fame: Strength and good sense fail, and one is humbled by one's own words. || conduct- character: Duty lapses, and false witness is given. || - wealth children family: Trouble over a deposit, and losses in other people's dealings, with child, money and friend.");
add("varsha.1.26", Y, "+ children family: The joy of child and friend.", all(lordIs("Me"), middling("Me"), applySoft("Me")));
add("varsha.1.26", Y, "- travel work family: Journeys, trade and friends do not go as they should.", all(lordIs("Me"), middling("Me"), not(applySoft("Me"), "Mercury applies to no soft planet")));
lordYear("Ju", ["varsha.1.28", "varsha.1.29", "varsha.1.30"],
  "+ family character wealth fame children: A happy family, duty, a love of merit, money, a good name and children. || + fame mind wealth rivals: The world trusts one; good sense, courage, treasure gained, honour from the ruler, and foes undone.",
  "~ fortune family wealth: Family comfort, duty and money come in a middling measure. || + work learning: The company of rulers, knowledge, and devotion to study.",
  "- wealth character family marriage: Money, duty and comfort are lost; child, friends, people and partner turn away. || - fame work rivals: Scandal, unease, a hard livelihood, foes and strife. || illness- health: Illness from phlegm.");
add("varsha.1.29", Y, "- wealth marriage: Want, money lost, and pain for the partner.", all(lordIs("Ju"), middling("Ju"), partHard("Ju")));
lordYear("Ve", ["varsha.1.31", "varsha.1.32", "varsha.1.33"],
  "+ health learning wealth mind: Health, pleasures, good learning, gems, sweet food and contentment. || + fortune rivals marriage work: Safety, glory and victory, delight with the partner, laughter, and money and comfort through the ruler's support.",
  "~ health wealth mind: Health, pleasure and gains come in a middling measure. || - work mind: A small but settled livelihood, and pain that is kept hidden.",
  "- mind fame work: A burning mind, ridicule, mishap, and the livelihood lost. || - marriage children family: Hatred among partner, child and friends. || - wealth work: Food is won with hardship, work bears no fruit, and there is no comfort.");
add("varsha.1.32", Y, "- wealth fortune: Mishap, and money lost.", all(lordIs("Ve"), middling("Ve"), any(hardOn("Ve"), about("Ve", (y, x) => TARAS.some((z) => z !== x && y.k.friend(x, z) < 0 && either(y, z, y.k.sign(x), y.k.deg(x))), () => "is joined or seen by a foe"))));
lordYear("Sa", ["varsha.1.34", "varsha.1.35", "varsha.1.36"],
  "+ home wealth: New land, house and fields, stores of goods, and money from a foreign ruler. || + home health work: Comfort from gardens and ponds one has made, a sturdy body, a post that befits the family, and first place among the able.",
  "~ home wealth: Land, house and stores come in a middling measure, with servants, camels and buffaloes. || - wealth: Food is won with hardship.",
  "- work wealth rivals: Work bears no fruit, money goes, mishaps come, and there is fear of foes. || - marriage children family: Ill will of partner, child, friends and people, and poor food.");
add("varsha.1.35", Y, "- fortune: The result turns bad.", all(lordIs("Sa"), middling("Sa"), hardOn("Sa")));
add("varsha.1.36", Y, "~ mind: Even so a little comfort comes.", all(lordIs("Sa"), weak("Sa"), applySoft("Sa")));
add("varsha.1.37", Y, "+ fortune: All that the lord of the year promises is good.", all(wellAtBirth(YL), strong(YL)));
add("varsha.1.37", Y, "- fortune: All that the lord of the year gives is hard.", all(illAtBirth(YL), weak(YL)));
add("varsha.1.37", Y, "~ fortune: What the lord of the year gives is even, neither good nor bad.", any(all(wellAtBirth(YL), weak(YL)), all(illAtBirth(YL), strong(YL))));
const tiedToLord = (state: "itthashala" | "ishrafa", ok: (y: Year, x: Tara) => boolean): Test => (y) => { const l = TARAS.filter((x) => x !== y.lord && ok(y, x) && y.links[pairKey(x, y.lord)].state === state), many = l.length > 1; return l.length ? yes([...l, y.lord], `${nms(y, l)} ${state === "itthashala" ? (many ? "apply to" : "applies to") : `${many ? "are" : "is"} parting from`} the year's lord, ${nm(y, y.lord)}`) : null; };
add("varsha.1.38", Y, "+ fortune: The planet that applies to the year's lord gives good fruit after its own nature.", tiedToLord("itthashala", () => true));
add("varsha.1.38", Y, "+ fortune: A little good comes.", tiedToLord("ishrafa", (y, x) => y.k.soft(x)));
add("varsha.1.38", Y, "- fortune: Only harm comes.", tiedToLord("ishrafa", (y, x) => y.k.hard(x)));
for (const [h, topics, words] of MATTER) {
  add("varsha.1.41", Y, `+ ${topics}: ${words}: what the birth chart promises comes this year.`, all(evenAtBirth(B(h)), any(apply(B(h), AL), apply(B(h), YL))));
  add("varsha.1.40", Y, `- ${topics}: ${words}: what the birth chart promises does not come this year.`, all(evenAtBirth(B(h)), any(part(B(h), AL), part(B(h), YL)), not(any(apply(B(h), AL), apply(B(h), YL)))));
}

// ---------------------------------------------------------------- chapter 2: the Muntha
const M = "muntha" as const, soft2 = (...w: Graha[]): Test => any(...w.map((x) => touch(x, MU)));
const munthaOf = (...w: Tara[]): Test => any(is((y) => w.includes(y.muntha.lord), (y) => `${MU.title(y)} is in the sign of ${nm(y, y.muntha.lord)}`, [ML]), ...w.map((x) => touch(x, MU)));
add("varsha.2.3", M, "+ mind fortune: Comfort.", all(any(touch(ML, MU), softOn(MU)), clean(MU)));
add("varsha.2.3", M, "- mind: Fear. || illness- health: Illness.", hardFoe(MU));
add("varsha.2.4", M, "- fortune: The Muntha is not well placed here.", munthaIn(...BAD5));
add("varsha.2.4", M, "+ work: Mastery.", munthaIn(9, 10, 11));
add("varsha.2.4", M, "+ wealth work: Money comes through effort.", munthaIn(1, 2, 3, 5));
([
  ["+ rivals fame mind: Foes dwindle, the mind is content, honour and horses come, glory grows, and the ruler is kind. || + health work wealth: A sturdy body, efforts of many kinds, and money."],
  ["+ wealth fame: Money through effort, a good name, and honour among one's own people. || + health work: Good food, strength and comfort, and support from the ruler."],
  ["+ fortune wealth fame siblings: Money, fame and comfort through courage, and happiness with brothers and sisters. || + character health work: Worship, help given to all, a sturdy body, a good name and the ruler's support."],
  ["illness- health: Pain in the body, and illness that grows. || - rivals family mind fame: Fear of foes, enmity with one's own set, a burning mind, want of effort, scandal and sorrow."],
  ["+ mind children wealth: Good sense, comfort, a child and money. || + fame character work: Glory grows, with pleasures of many kinds, worship, and the ruler's favour."],
  ["illness- health: Thin limbs, and danger of illness. || - rivals mind: Foes rise, with fear of thieves and the ruler. || - work wealth mind: Work and money are lost, bad judgement grows, and regret follows."],
  ["- marriage family rivals: Fear through partner, kin, bad habits and foes. || - work wealth character mind: Zeal is broken, money and duty are lost, and the mind is deluded. || illness- health: Danger of illness."],
  ["- rivals wealth character travel: Fear of foes and thieves, duty and money lost, and a far journey. || illness- health: Bad habits and illness, and strength wanes."],
  ["+ work wealth: Mastery, and money from rulers. || + character marriage children fame fortune: Duties kept with joy, happiness through child and partner, worship, the highest name, and fortune dawns."],
  ["+ work family character: The ruler's favour, help for one's own people, good work carried through, and devotion. || + fame wealth work: The name grows, money of many kinds comes, and a post is gained."],
  ["+ fortune health mind: Pleasure, good fortune, health and a clear mind. || + wealth work children family: Money through the ruler's support, good friends and children, and what one longs for."],
  ["- wealth family: Much spending, and the company of bad people. || illness- health: Illness in the body. || - work character family: Work fails for all one's courage, duty and money are lost, and even good people turn hostile."],
] as [string][]).forEach(([text], i) => add(`varsha.2.${i + 5}`, M, text, munthaIn(i + 1)));
add("varsha.2.17", M, "- fortune: The good of the house in which the Muntha lies is lost, and its harm grows.", hardFoe(MU));
add("varsha.2.18", M, "+ fortune: The good of the house in which the Muntha lies is fed, and its harm is not.", all(any(touch(ML, MU), softOn(MU), applySoft(ML)), clean(MU)));
add("varsha.2.19", M, "loss- fortune: The house of birth in which the Muntha falls is ruined.", all(munthaFromBirth(...BAD5), withHard(MU), not(any(touch(ML, MU), softOn(MU)), "Neither its own lord nor a soft planet looks at it")));
add("varsha.2.20", M, "loss- fortune: The matter of the house in which the Muntha lies is wholly lost.", all(munthaFromBirth(...BAD5), munthaIn(...BAD5), struck(MU)));
add("varsha.2.20", M, "+ fortune: The matter of the house in which the Muntha lies thrives greatly.", all(munthaFromBirth(1, 2, 3, 5, 9, 10, 11), munthaIn(1, 2, 3, 5, 9, 10, 11), softOn(MU), clean(MU)));
add("varsha.2.21", M, "loss- fortune: The house of birth in which the Muntha falls is ruined.", all(munthaIn(...BAD5), withHard(MU)));
add("varsha.2.21", M, "+ fortune: Though ill placed, the Muntha does good.", all(munthaIn(...BAD5), withSoft(MU), not(withHard(MU))));
add("varsha.2.22", M, "+ father wealth: Gain of the father's property.", all(munthaFromBirth(4), withSoft(MU)));
add("varsha.2.22", M, "- mind work: Fear of the ruler, and great hardship.", all(munthaFromBirth(4), withHard(MU)));
for (const [h, topics, words] of MATTER) {
  add("varsha.2.23", M, `+ ${topics}: ${words}: this thrives all year.`, all(munthaFromBirth(h), touch(ML, MU), softOn(MU)));
  add("varsha.2.23", M, `- ${topics}: ${words}: this suffers, for hard planets look at the Muntha.`, all(munthaFromBirth(h), hardOn(MU), not(any(touch(ML, MU), softOn(MU)))));
}
add("varsha.2.23", M, "+ fortune: The strength of the year's lord brings comfort all the same, though the Muntha is harmed.", all(strong(YL), hardOn(MU), not(any(touch(ML, MU), softOn(MU)))));
add("varsha.2.24", M, "+ work fame travel: Authority, the company of rulers, the height of merit, and a move to another place.", munthaOf("Su"));
add("varsha.2.25", M, "+ character fame health mind: Duty and fame grow, with health, contentment and a good mind.", munthaOf("Mo"));
add("varsha.2.25", M, "- mind: Great pain.", all(munthaOf("Mo"), (y) => { const l = list(y, true, MU, sees).filter((x) => x !== "Mo"); return l.length ? yes(l, `Hard planets look at the Muntha: ${nms(y, l)}`) : null; }));
add("varsha.2.26", M, "illness- health: Illness of bile and heat, a blow from a weapon, and blood disturbed.", munthaOf("Ma"));
add("varsha.2.26", M, "illness- health: The harm that Mars does to the Muntha is the greater, through Saturn.", all(any(all(is((y) => y.muntha.lord === "Sa", (y) => `${MU.title(y)} is in Saturn's sign`), touch("Ma", MU)), all(munthaOf("Ma"), touch("Sa", MU)))));
add("varsha.2.27", M, "+ marriage mind gains: Partner, good sense, gains and comfort. || + character fame: Duty, and a name beyond compare.", munthaOf("Me", "Ve"));
add("varsha.2.27", M, "- mind: Hardship.", all(munthaOf("Me", "Ve"), (y) => { const l = list(y, true, MU, either).filter((x) => x !== "Me"); return l.length ? yes(l, `Hard planets join or see the Muntha: ${nms(y, l)}`) : null; }));
add("varsha.2.28", M, "+ children marriage: Happiness through child and partner. || + wealth: Gold, clothes, gems and pleasures.", munthaOf("Ju"));
add("varsha.2.28", M, "+ work: Rule is gained.", all(munthaOf("Ju"), applySoft(ML)));
add("varsha.2.29", M, "illness- health: Illness from wind, and danger from fire. || - fame wealth: Honour falls and money is lost.", munthaOf("Sa"));
add("varsha.2.29", M, "+ fortune: Through Jupiter's look good comes instead.", all(munthaOf("Sa"), gaze("Ju", MU)));
const rahu = (where: "mouth" | "back" | "tail"): Test => (y) => { const s = y.k.sign("Ra"), d = y.k.deg("Ra"), at = y.muntha.sign === s ? (y.muntha.deg < d ? "mouth" : "back") : y.muntha.sign === mod(s + 6, 12) ? "tail" : ""; return at === where ? yes(["Ra"], `The Muntha is in Rahu's ${where}: ${where === "tail" ? "the seventh sign from him" : where === "mouth" ? "the part of his sign he has still to cross" : "the part of his sign he has crossed"}`) : null; };
add("varsha.2.30", M, "+ wealth fame character: Money, fame, comfort, and growth in duty.", rahu("mouth"));
add("varsha.2.30", M, "+ work wealth: A post is gained, with gold, gems and clothes.", all(rahu("mouth"), soft2("Ju", "Ve")));
add("varsha.2.32", M, "- fortune: No good comes of it.", rahu("back"));
add("varsha.2.32", M, "- rivals: Fear of foes, and hardship.", rahu("tail"));
add("varsha.2.32", M, "- wealth mind: Money and comfort are lost.", all(any(rahu("back"), rahu("tail")), hardLook(MU)));
add("varsha.2.32", M, "loss- home wealth: Home and money are ruined.", all(rahu("tail"), is((y) => y.born.h("Ra") === 7, "At birth too the ascendant was in Rahu's tail", ["Ra"])));
add("varsha.2.33", M, "- fortune: Harm comes as the year ends.", all(wellAtBirth(ML), weak(ML)));
add("varsha.2.33", M, "~ fortune: Harm comes first, and good after.", all(illAtBirth(ML), strong(ML)));
add("varsha.2.33", M, "+ fortune: Good from first to last.", all(wellAtBirth(ML), strong(ML)));
add("varsha.2.33", M, "- fortune: Hard from first to last.", all(illAtBirth(ML), weak(ML)));
add("varsha.2.34", M, "- fortune wealth: No good comes, and money is lost. || illness- health: Illness.", any(inH(ML, ...BAD, 4), burnt(ML), retro(ML), withHard(ML), about(ML, (y, x) => y.k.hards.some((z) => z !== x && z !== "Ra" && z !== "Ke" && Math.abs(y.k.deg(x) - y.k.deg(z)) <= DEEPTAMSHA[z] && [4, 7].includes(mod(y.k.sign(x) - y.k.sign(z), 12) + 1)), () => "is in the 4th or 7th from a hard planet")));
add("varsha.2.35", M, "death- longevity: Trouble like death.", all(foe(ML, L(8)), not(joined(ML, L(8)))));
add("varsha.2.35", M, "death- longevity: Danger of death.", joined(ML, L(8)));
const atBirth = (hard: boolean): Test => (y) => { const spots = [[y.muntha.sign, y.muntha.deg], [y.born.sign(y.muntha.lord), y.born.deg(y.muntha.lord)]], l = [...new Set(spots.flatMap(([s, d]) => (hard ? y.born.hards : y.born.softs).filter((x) => x !== y.muntha.lord && (y.born.sign(x) === s || (x !== "Ra" && x !== "Ke" && Math.abs(y.born.deg(x) - d) <= DEEPTAMSHA[x] && aspectKind(y.born.sign(x), s))))))]; return l.length ? yes(l, `In the birth chart the Muntha's sign or its lord is joined or seen by ${nms(y, l)}`) : null; };
add("varsha.2.36", M, "+ fortune: Good comes as the year begins.", all(atBirth(false), not(atBirth(true))));
add("varsha.2.36", M, "- fortune: Harm comes as the year begins.", all(atBirth(true), not(atBirth(false))));
add("varsha.2.36", M, "+ fortune: Good comes as the year ends.", all(any(softOn(MU), softOn(ML)), not(any(hardOn(MU), hardOn(ML)))));
add("varsha.2.36", M, "- fortune: Harm comes as the year ends.", all(any(hardOn(MU), hardOn(ML)), not(any(softOn(MU), softOn(ML)))));

// ---------------------------------------------------------------- chapter 3: hard yogas
const G = "yoga" as const;
add("varsha.3.1", G, "death- longevity health: A wound from a weapon, mishap, and danger of death.", any(all(inH(AL, 8), touch("Ma", AL)), all(inH(L(8), 1), touch("Ma", L(8))), all(burnt("Me"), burnt("Ju"))));
add("varsha.3.2", G, "death- longevity: Danger of death, from excess of the humour these planets rule.", all(inH(AL, 12, 8, 4), inH(L(8), 12, 8, 4), joined(AL, MU), joined(L(8), MU)));
add("varsha.3.3", G, "death- longevity: Danger of death. || illness- health: Skin disease, itching and mishap.", all(ruined(BL), any(burnt(L(8)), all(inH(L(8), 7), touch("Su", L(8))))));
add("varsha.3.4", G, "loss- wealth family: Everything is lost. || death- longevity: Danger of death and great hardship. || illness- health mind: Worry, illness and pain.", all(burnt(ML), burnt(AL), any(touch("Sa", ML), touch("Sa", AL))));
add("varsha.3.5", G, "death- longevity: Mishap or death, even where a soft planet makes a kamboola.", all(partHard(YL), struck(BL)));
const hardAbove: Test = (y) => { const low = y.k.softs.filter((x) => [6, 8].includes(y.k.h(x))) as Tara[], bad = y.k.hards.filter((x) => x !== "Ra" && x !== "Ke") as Tara[], v = (x: Tara) => y.power[x].vishva; return low.length > 1 && low.every((x) => v(x) <= 10) && bad.every((x) => low.every((z) => v(x) > v(z))) ? yes([...bad, ...low], `${nms(y, low)} (soft) lie in the 6th or 8th without strength, and the hard planets are all stronger`) : null; };
add("varsha.3.6", G, "- mind rivals wealth: Worry and fear, strife, loss and mishap. || illness- health: Illness.", hardAbove);
add("varsha.3.7", G, "- mind: Not a moment of comfort.", all(fallen("Ve"), about("Ju", (y) => ["Me", "Ve"].includes(LORDS[y.k.nav("Ju")]), (y) => `is in the navamsa of his foe ${nm(y, LORDS[y.k.nav("Ju")])}`)));
add("varsha.3.7", G, "death- longevity: Danger of death.", all(inH(AL, 8), inH(L(8), 1)));
add("varsha.3.8", G, "loss- wealth: Wealth gathered over a long time is lost, whoever guards it.", all(ruined(L(9)), ruined(L(2)), withHard(1)));
add("varsha.3.9", G, "loss- family: Parting from one's own people. || illness- health mind: Pain in the body, worry and illness. || death- longevity: Danger of death.", all(fallen("Mo"), is((y) => ["Me", "Ju", "Ve"].filter((x) => y.k.combust(x as Graha)).length > 1, (y) => `${nms(y, ["Me", "Ju", "Ve"].filter((x) => y.k.combust(x as Graha)) as Graha[])} are burnt by the Sun`, ["Su"])));
const eighthRising: Test = (y) => { const s = y.k.c.ascSign, a = mod(s - y.born.c.ascSign, 12) === 7, m = mod(s - y.born.sign("Mo"), 12) === 7; return a || m ? yes([], `The year's ascendant, ${y.k.signName(s)}, is the 8th from ${a ? "the birth ascendant" : "the birth Moon"}`) : null; };
add("varsha.3.10", G, "illness- health mind: Hardship, and danger of a great illness.", eighthRising);
add("varsha.3.10", G, "death- longevity: Danger of death.", all(eighthRising, hardOn(1)));
const bornEighth: Test = (y) => { const l = GRAHAS.filter((x) => y.born.h(x) === 8 && y.born.hard(x) && y.k.h(x) === 1); return l.length ? yes(l, `${nms(y, l)}, in the 8th at birth, ${l.length > 1 ? "are" : "is"} in the year's ascendant`) : null; };
add("varsha.3.11", G, "illness- health mind: Illness and worry.", bornEighth);
add("varsha.3.11", G, "death- longevity: Danger of death.", all(bornEighth, ruined("Mo"), ruined(AL)));
add("varsha.3.12", G, "illness- health mind: Illness and worry.", each([BL, AL], (w) => all(withHard(w), inH(w, ...BAD))));
add("varsha.3.12", G, "death- longevity: Danger of death.", each([BL, AL], (w) => all(burnt(w), not(softOn(w), "No soft planet looks at it within its orb"))));
add("varsha.3.13", G, "death- longevity: Danger of death.", all(munthaIn(12, 4, 8, 6), joined(BL, MU), joined(YL, MU), hardFoe(MU)));
add("varsha.3.14", G, "loss- wealth: Money is lost.", all(inH("Mo", 12), joined("Sa", "Mo"), (y) => { const l = y.k.softs.filter((x) => y.k.h(x) === 6); return l.length ? yes(l, `${nms(y, l)} in the 6th`) : null; }));
add("varsha.3.14", G, "- mind: The mind is unhinged by trouble.", all(partHard("Mo"), not(softLook("Mo"), "No soft planet looks at the Moon within its orb")));
add("varsha.3.15", G, "illness- health: Illness of many kinds, from all three humours.", all(burnt("Mo"), inH("Mo", 6, 12, 8, 4), not(gaze("Ju", "Mo"))));
add("varsha.3.15", G, "+ health: Jupiter's look undoes the harm of a burnt Moon.", all(burnt("Mo"), inH("Mo", 6, 12, 8, 4), gaze("Ju", "Mo")));
const HL = role("the lord of the ascendant's hadda", (y) => haddaLord(y.k.c.asc));
add("varsha.3.16", G, "death- longevity: Danger of death in the periods of these two.", all(each([HL, AL], (w) => all(inH(w, 7, 8, 12), withHard(w))), not(any(softLook(HL), softLook(AL)))));
add("varsha.3.16", G, "+ longevity: The harm told for the periods of these two turns to good.", all(each([HL, AL], (w) => all(inH(w, 7, 8, 12), withHard(w))), any(softLook(HL), softLook(AL))));
/** A planet moving forward in the 12th and one moving back in the 2nd close on the sign between them. */
const closing = (where: Who | 1): Test => (y) => { const s = spot(where).sign(y), before = TARAS.filter((x) => y.k.sign(x) === mod(s - 1, 12) && y.k.hard(x) && !y.k.retro(x)), after = TARAS.filter((x) => y.k.sign(x) === mod(s + 1, 12) && y.k.hard(x) && y.k.retro(x)); return before.length && after.length ? yes([...before, ...after], `${spot(where).title(y)} stands between ${nms(y, before)}, moving forward in the 12th from it, and ${nms(y, after)}, moving back in the 2nd`) : null; };
add("varsha.3.17", G, "illness- health: Illness.", closing(1));
add("varsha.3.17", G, "loss- work: Confinement.", any(closing(YL), closing(AL), closing(BL)));
add("varsha.3.18", G, "- work: Work in hand is undone.", ((R: Role) => all(fallen(R), hardOn(R)))(role("the lord of the three-sign group", (y) => trirashiLord(y.k.c.ascSign, y.k.day))));
add("varsha.3.18", G, "illness- health fortune: Illness and mishap.", any(...[ML, YL].map((w) => all(burnt(w), about(w, (y, x) => y.k.inFoeSign(x), () => "is in a foe's sign")))));
const moonIll = all(inH("Mo", ...BAD5), not(softOn("Mo"), "No soft planet joins or sees the Moon within its orb"));
add("varsha.3.19", G, "death- longevity: Misfortune, or danger of death.", all(moonIll, hardOn("Mo")));
add("varsha.3.19", G, "illness- rivals health: Danger from fire or a weapon.", all(moonIll, gaze("Ma", "Mo")));
add("varsha.3.19", G, "- rivals: Fear of foes. || illness- health: Illness from wind.", all(moonIll, any(gaze("Sa", "Mo"), joined("Ra", "Mo"), joined("Ke", "Mo"))));
add("varsha.3.19", G, "- wealth: Want.", all(moonIll, gaze("Su", "Mo")));
add("varsha.3.19", G, "+ fortune: Good comes after all.", all(inH("Mo", ...BAD5), any(gaze("Ju", "Mo"), softFriend("Mo"))));
add("varsha.3.20", G, "illness- mind health: Worry and illness.", all(withHard(MU), touch("Sa", MU)));
add("varsha.3.20", G, "death- longevity: Danger of death.", all(munthaFromBirth(...BAD5), munthaIn(8), hardOn(MU)));

// ---------------------------------------------------------------- chapter 4: yogas that undo the hard ones, and royal yogas
add("varsha.4.1", G, "+ fortune wealth mind: The year's evils are undone, and comfort and money come.", all(strong(AL), softOn(AL), inH(AL, ...ANGLE, ...TRINE)));
add("varsha.4.2", G, "+ fortune wealth mind: Evils told of the ascendant, the Moon and the Muntha are undone, and money and comfort follow.", all(inH("Ju", ...ANGLE, ...TRINE), softLook("Ju"), not(hardLook("Ju"), "No hard planet looks at Jupiter within its orb")));
add("varsha.4.3", G, "+ home mind fame wealth: Comfort, fame and money.", all(inH(L(4), 4), softOn(4)));
add("varsha.4.3", G, "+ mind wealth: Comfort and money.", any(inH("Ju", 1, 3), inH(BL, 4)));
add("varsha.4.4", G, "+ fortune wealth fame work: Evils are undone; money, fame and comfort come, and in their period the ruler's favour.", all(inH(L(7), 1), inH("Ju", 1), not(hardLook(1), "No hard planet looks at them within its orb"), any(softLook(1), is((y) => TARAS.some((x) => x !== "Ju" && y.k.friend("Ju", x) > 0 && sees(y, x, y.k.c.ascSign, mod(y.k.c.asc, 30))), "Jupiter's friend looks on"))));
add("varsha.4.5", G, "+ work wealth fame: Rule, with elephants, horses, clothes and gems; evils are undone, and the name is beyond compare.", all(each([L(9), L(2)], (w) => all(strong(w), inH(w, 1))), not(hardLook(1), "No hard planet looks at them within its orb")));
const SOFT3 = ["Me", "Ju", "Ve"] as Tara[], HARD3 = ["Su", "Ma", "Sa"] as Tara[], put = (who: Graha[], houses: number[]): Test => (y) => (who.every((x) => houses.includes(y.k.h(x))) ? yes(who, `${who.map((x) => `${nm(y, x)} is in house ${y.k.h(x)}`).join(", ")}`) : null);
add("varsha.4.6", G, "+ wealth fame health: Gems, clothes, gold, fame and comfort; evils are undone, and the body grows sturdy.", all(put(HARD3, [3, 6, 11]), put(SOFT3, [...ANGLE, ...TRINE])));
add("varsha.4.7", G, "+ wealth mind: Comfort, money, gold and clothes.", each([ML, AL, BL], (w) => all(strong(w), inH(w, ...GOODPLACE, 2))));
add("varsha.4.8", G, "+ wealth: Money from foreigners.", any(...(["Sa", "Ve", "Ju"] as Tara[]).map((w) => all(exalted(w), applySoft(w)))));
add("varsha.4.8", G, "+ fame wealth mind: Fame, money and vigour, and comforts that come of a sudden.", all(strong("Ma"), inH("Ma", 2)));
add("varsha.4.9", G, "+ work fame wealth: Rule, fame, comfort and money.", all(apply("Su", "Ju"), apply("Su", "Ve"), apply("Ju", "Ve")));
add("varsha.4.9", G, "+ fortune fame: Good fortune, fame and glad events.", any(...(["Su", "Ma"] as Tara[]).map((w) => about(w, (y, x) => [3, 6, 10, 11].includes(mod(y.k.sign(x) - y.muntha.sign, 12) + 1), (y, x) => `is in the ${ORDINAL[mod(y.k.sign(x) - y.muntha.sign, 12) + 1]} from the Muntha`))));
const ownHadda = (w: Tara) => about(w, (y, x) => haddaLord(y.k.lon(x)) === x, () => "is in its own hadda");
add("varsha.4.10", G, "+ wealth fame mind: Gold, comfort and fame, won by the strength of one's own arms.", all(ownHadda("Ve"), ownHadda("Me"), about("Mo", (y, x) => y.k.own(x) || y.k.exalted(x) || ["Me", "Ve"].includes(haddaLord(y.k.lon(x))), () => "is in its own sign, exalted, or in the hadda of Mercury or Venus"), put(HARD3, [3, 11])));
add("varsha.4.11", G, "+ work fame wealth: Rule, fame, gold, pearls and coral.", all(part("Me", "Ve"), inH("Ju", 3)));
add("varsha.4.12", G, "+ wealth home mind: Elephants, horses, gold, clothes and land, with comfort.", all(lordIs("Ma"), about("Ma", (y, x) => y.k.friend(x, y.k.host(x)) > 0, () => "is in a friend's sign"), any(...lords.filter((x) => x !== "Ma" && x !== "Mo").map((x) => all(apply("Ma", x), home(x), any(apply("Mo", "Ma"), apply("Mo", x)))))));
add("varsha.4.14", G, "loss- work wealth: Royal yogas are broken, and money and comfort are lost.", all(each([YL, ML], (w) => any(hardOn(w), burnt(w), fallen(w))), is((y) => y.k.softs.every((x) => y.power[x as Tara].vishva <= 10), "No soft planet is strong")));

// ---------------------------------------------------------------- chapter 5: the twelve houses
const H = "house" as const, GIVER: Record<number, Graha> = { 1: "Su", 2: "Ju", 3: "Ma", 4: "Mo", 5: "Ju", 7: "Ve", 9: "Ju", 10: "Su", 11: "Ju" };
for (const [h, topics, words] of MATTER) {
  add("varsha.5.1", H, `+ ${topics}: ${words}: this grows.`, all(any(touch(L(h), h), softOn(h)), not(hardOn(h))));
  add("varsha.5.1", H, `- ${topics}: ${words}: this is spoiled.`, all(hardOn(h), not(any(touch(L(h), h), softOn(h)))));
  add("varsha.5.1", H, `~ ${topics}: ${words}: the result is mixed.`, all(hardOn(h), any(touch(L(h), h), softOn(h))));
  if (h !== 2) add("varsha.5.9", H, `- ${topics}: ${words}: this is lost in the year.`, all(ruined(GIVER[h]), ruined(B(h))));
}
// The ascendant
add("varsha.5.2", H, "+ health wealth mind: Comfort, health, money and pleasure.", strong(AL));
add("varsha.5.2", H, "~ mind: A little comfort.", middling(AL));
add("varsha.5.2", H, "- fortune mind: Mishap and hardship.", weak(AL));
const idle = (x: Tara) => all(office(x), ruined(x));
add("varsha.5.3", H, "illness- health: Trouble of skin and eyes. || - mind fame family: No zest and little work, slights from mean people, and trouble even from parents.", idle("Su"));
add("varsha.5.3", H, "illness- health: Eye trouble and illness. || - work wealth family mind: Work undone, want, defeat, quarrels at home and worry.", idle("Mo"));
add("varsha.5.4", H, "- mind: Unsteady and fearful.", idle("Ma"));
add("varsha.5.4", H, "- mind rivals: A confused mind, and defeat.", idle("Me"));
add("varsha.5.4", H, "- character work: Duty is lost, and the livelihood is hard.", idle("Ju"));
add("varsha.5.5", H, "- mind marriage: Pleasure and comfort are lost, and there is quarrel with the partner.", idle("Ve"));
add("varsha.5.5", H, "- work mind: Grief through servants. || illness- health: Illness from wind.", idle("Sa"));
add("varsha.5.6", H, "- rivals wealth health: Disputes, being cheated, and poor food.", all(withHard(1), not(softOn(1), "No soft planet joins or sees it within its orb")));
add("varsha.5.7", H, "+ fortune fame wealth: The whole year brings comfort, fame and money.", each([BL, AL, L(8), ML], (w) => all(strong(w), not(inH(w, ...BAD)))));
add("varsha.5.7", H, "- mind: Grief and fear.", each([BL, AL, L(8), ML], (w) => inH(w, ...BAD)));
add("varsha.5.7", H, "- fortune: The year is hard.", each([BL, AL, L(8), ML], (w) => all(weak(w), not(softLook(w)))));
// The second
add("varsha.5.8", H, "loss- wealth: Money is lost. || - fame wealth: Blame over a deposit.", all(ruined("Ju"), ruined(B(2))));
add("varsha.5.10", H, "+ wealth: Money is gained all through the year.", all(same("Ju", B(2)), inH("Ju", 2), apply("Ju", AL)));
add("varsha.5.10", H, "- wealth: Money and grain are lost.", all(same("Ju", B(2)), inH("Ju", 2), partHard("Ju")));
const sawAtBirth = (w: Graha, h: number): Test => (y) => (!y.born.in(h).includes(w) && aspectKind(y.born.sign(w), y.born.at(h)) ? yes([w], `${nm(y, w)} looked at the ${ORDINAL[h]} house at birth`) : null);
add("varsha.5.11", H, "+ wealth: Much money comes, and without effort.", all(sawAtBirth("Ju", 2), lordIs("Ju"), strong("Ju")));
for (const [h, topics, words] of MATTER) {
  if (h !== 2) add("varsha.5.12", H, `+ ${topics}: ${words}: this brings happiness.`, all(same("Ju", B(h)), inH("Ju", h), apply("Ju", AL)));
  if (h !== 2) add("varsha.5.13", H, `+ ${topics}: ${words}: this brings happiness.`, all(sawAtBirth("Ju", h), lordIs("Ju")));
}
add("varsha.5.14", H, "~ gains: A small gain.", all(same("Me", B(6)), inH("Me", 6)));
add("varsha.5.14", H, "- wealth work: A fine is paid.", all(struck("Ju"), inH("Ju", 2, 8)));
add("varsha.5.15", H, "+ work wealth mind: Rule and comfort.", all(inH("Ju", 2), is((y) => y.born.h("Ju") === 2, "Jupiter was in the 2nd at birth too", ["Ju"]), softOn("Ju")));
add("varsha.5.15", H, "+ work wealth: The more so, since Jupiter looks at the Muntha.", all(inH("Ju", 2), softOn("Ju"), gaze("Ju", MU)));
add("varsha.5.16", H, "+ wealth: Plenty of money and grain.", all(lordIs("Ve"), inH("Ve", 2), softOn("Ve")));
add("varsha.5.16", H, "- wealth: The comfort that money brings is lost.", part(L(2), AL));
add("varsha.5.17", H, "+ wealth learning work: Money through writing, learning and effort.", all(lordIs("Me"), strong("Me"), inH("Me", 2), softOn("Me")));
add("varsha.5.17", H, "+ wealth: Money is gained.", (y) => { const l = y.k.softs.filter((x) => y.born.h(x) === 1 && y.k.h(x) === 2); return l.length ? yes(l, `${nms(y, l)}, in the ascendant at birth, ${l.length > 1 ? "are" : "is"} in the 2nd`) : null; });
add("varsha.5.18", H, "+ wealth work: Much money, and rule within one's own family.", any(...[SAHAM("artha"), 2].map((w) => all(touch("Me", w), touch("Ju", w), touch("Ve", w)))));
const richLords = each([L(2), SL("artha")], strong);
add("varsha.5.19", H, "+ wealth: Money comes with ease.", all(richLords, any(softFriend(L(2)), softFriend(SL("artha")))));
add("varsha.5.19", H, "+ wealth work: Money comes through great effort.", all(richLords, any(softFoe(L(2)), softFoe(SL("artha")))));
add("varsha.5.20", H, "+ wealth: Money is gained with ease.", all(apply(L(2), AL), kind(L(2), AL)));
add("varsha.5.20", H, "- wealth character mind: Money is lost, with bad policy and great fear.", part(L(2), AL));
add("varsha.5.21", H, "+ health wealth work: Health, mastery and money.", all(placeIn("Ju", 1), any(softOn(1), touch(AL, 1))));
add("varsha.5.22", H, "+ wealth mind: Money and comfort.", all(is((y) => y.born.h("Su") === 1, "The Sun was in the ascendant at birth", ["Su"]), inH("Su", 2)));
add("varsha.5.22", H, "- work wealth: Work is undone, gains are small, and money is spent.", inH("Sa", 2));
add("varsha.5.23", H, "+ siblings: Happiness with brothers and sisters.", all(inH("Sa", 2), joined("Ju", "Sa")));
add("varsha.5.23", H, "+ fortune: Prosperity.", all(inH("Sa", 2), softLook("Sa")));
add("varsha.5.23", H, "- siblings fortune: This good is turned about, for a hard planet joins or sees Saturn.", all(inH("Sa", 2), any(joined("Ju", "Sa"), softLook("Sa")), hardOn("Sa")));
([["+ wealth work", "Money through one's own self and powers"], ["+ wealth", "Gold, silver and the like are gained"], ["+ siblings wealth", "Gain through brothers and sisters"], ["+ home mother father wealth", "Gain through parents, and through land"], ["+ children wealth", "Gain through friends and children"], ["- rivals wealth", "Foes, loss and fear"], ["+ marriage wealth", "Gain through the partner"], ["death- longevity wealth", "Danger of death for the sake of money"], ["+ travel wealth", "Gain on the road"], ["+ work wealth", "Gain from the ruler"], ["+ work wealth", "Gain through the ruler's family"], ["- wealth", "Money is spent"]] as [string, string][]).forEach(([head, words], i) => add(`varsha.5.${24 + Math.floor(i / 3)}`, H, `${head}: ${words}.`, all(same("Ju", B(2)), lordIs("Ju"), inH("Ju", i + 1))));
// The third
const SV = (f: (w: Tara) => Test) => any(all(lordIs("Su"), f("Su")), all(lordIs("Ve"), f("Ve")));
add("varsha.5.28", H, "+ siblings: Brothers and sisters make one another happy.", SV((w) => all(strong(w), clean(w))));
add("varsha.5.28", H, "- siblings: Brothers and sisters are at odds.", SV((w) => all(weak(w), struck(w))));
add("varsha.5.29", H, "- siblings: Strife among brothers and sisters.", any(all(same(YL, L(3)), burnt(YL)), all(lordIs("Ve"), burnt("Ve"))));
add("varsha.5.29", H, "- siblings: Enmity with brothers and sisters.", all(inH("Ju", 3), weak("Ju")));
add("varsha.5.29", H, "- siblings family: Strife with one's own people. || illness- health: Illness.", part(YL, L(3)));
add("varsha.5.30", H, "+ siblings: Happiness from brothers and sisters.", any(apply(AL, L(3)), apply(YL, L(3)), inH("Ju", 3)));
add("varsha.5.30", H, "- siblings: Quarrel with brothers and sisters.", all(put(["Ma", "Mo"], [3]), not(touch("Ju", 3), "Jupiter neither joins nor sees them")));
add("varsha.5.31", H, "+ siblings: Brothers and sisters are happy in one another.", all(inH(L(3), 3), office(L(3)), any(apply(L(3), YL), apply(L(3), AL))));
add("varsha.5.32", H, "- siblings: Quarrel with brothers and sisters.", partHard(L(3)));
add("varsha.5.32", H, "illness- siblings: Brothers and sisters fall ill.", any(all(inH("Sa", 3), is((y) => LORDS[y.k.at(3)] === "Ma", "The 3rd is a sign of Mars")), all(inH("Ma", 3), is((y) => LORDS[y.k.at(3)] === "Me", "The 3rd is a sign of Mercury"))));
add("varsha.5.33", H, "+ siblings: Brothers and sisters are very happy in one another.", any(...([["Ma", "Sa"], ["Me", "Ma"]] as [Tara, Tara][]).map(([x, l]) => all(inH(x, 3), is((y) => LORDS[y.k.at(3)] === l, (y) => `the 3rd is a sign of ${nm(y, l)}`), softOn(x)))));
add("varsha.5.34", H, "+ siblings family: Happiness from brothers, sisters and kin.", all(is((y) => [["Me", "Ve"], ["Ve", "Me"]].some(([a, b]) => y.born.lord(1) === a && y.lord === b), "Mercury and Venus are the lord of the birth ascendant and the year's lord"), each(["Me", "Ve"], (w) => all(strong(w), inH(w, 3))), inH("Ju", 3)));
add("varsha.5.34", H, "+ siblings: Brothers and sisters increase.", all(office("Ve"), strong("Ve"), about("Ve", (y) => y.k.sign("Ve") === 3, () => "is in Cancer, the Moon's sign")));
const brothers: Test = any(all(hardOn(3), not(any(touch(SL("bhratri"), 3), touch(L(3), 3)), "Neither its own lord nor the lord of the Bhratri saham joins or sees it")), all(hardOn(SAHAM("bhratri")), not(any(touch(SL("bhratri"), SAHAM("bhratri")), touch(L(3), SAHAM("bhratri"))), "Neither its own lord nor the lord of the third joins or sees it")));
add("varsha.5.35", H, "- siblings: Brothers and sisters have sorrow.", brothers);
add("varsha.5.35", H, "loss- siblings: Loss of brothers and sisters.", each([L(3), SL("bhratri")], burnt));
const seventhFrom = (a: Who, b: Who) => about(a, (y, x) => mod(y.k.sign(x) - y.k.sign(g(y, b)), 12) === 6, (y) => `is in the 7th from ${end(named(y, b))}`);
add("varsha.5.36", H, "- siblings: A dispute with brothers and sisters.", any(seventhFrom(YL, L(3)), seventhFrom(AL, L(3))));
add("varsha.5.36", H, "+ siblings: Brothers and sisters are content.", all(inH(L(3), 3), softLook(L(3))));
// The fourth
add("varsha.5.37", H, "- father: Pain for the father.", all(inH("Su", 4), hardOn("Su")));
add("varsha.5.37", H, "- mother: Pain for the mother.", all(inH("Mo", 4), hardOn("Mo")));
add("varsha.5.37", H, "- father: The father is slighted, and there is enmity with him.", placeOf("Sa", "Su"));
add("varsha.5.38", H, "- mother: The mother is slighted, and there is enmity with her.", placeOf("Sa", "Mo"));
add("varsha.5.38", H, "+ mother father home: Affection and comfort with the parents.", any(inH(L(4), 4), all(strong(L(4)), apply(L(4), AL))));
add("varsha.5.39", H, "- mother father: Harm to the parents.", all(illAtBirth(L(4)), weak(L(4))));
const sahamFrom = (id: string, h: number): Test => (y) => (mod(y.sahams[id].sign - y.muntha.sign, 12) + 1 === h ? yes([y.sahams[id].lord], `${SAHAM(id).title(y)} is the ${ORDINAL[h]} from the Muntha`) : null);
for (const [id, topic, who] of [["pitri", "father", "father"], ["matri", "mother", "mother"]] as const) {
  add("varsha.5.39", H, `death- ${topic}: Danger to the ${who}'s life.`, any(all(struck(SAHAM(id)), sahamFrom(id, 4)), all(burnt(SL(id)), burnt(L(4)))));
  add("varsha.5.41", H, `+ ${topic}: Comfort for the ${who}.`, apply(SL(id), AL));
  add("varsha.5.41", H, `- ${topic}: Great fear for the ${who}.`, apply(SL(id), L(8)));
  add("varsha.5.41", H, `- ${topic}: Harm to the ${who}.`, partHard(SL(id)));
}
add("varsha.5.40", H, "- mother father: Hardship for the parents.", any(...(["Sa", "Ma"] as Tara[]).map((x) => all(about(x, (y) => y.k.sign(x) === y.born.at(4) || y.k.sign(x) === y.born.sign(y.born.lord(4)), (y) => `is in ${y.k.signName(y.k.sign(x))}, ${y.k.sign(x) === y.born.at(4) ? "the 4th house of birth" : "where the lord of the birth 4th stood"}`), not(softLook(x), "No soft planet looks on within its orb")))));
// The fifth
const KIDS = ["Ju", "Su", "Ma", "Me", "Ve"] as Tara[];
add("varsha.5.42", H, "+ children: Happiness through children.", all(lordIs(...KIDS), inH(YL, 5, 11), clean(YL)));
add("varsha.5.42", H, "- children: Grief through children.", all(lordIs(...KIDS), inH(YL, 5, 11), struck(YL)));
const sahamIn = (id: string, ...houses: number[]): Test => (y) => (houses.includes(y.sahams[id].house) ? yes([y.sahams[id].lord], `The ${y.sahams[id].name} saham is in ${y.k.signName(y.sahams[id].sign)}, house ${y.sahams[id].house}`) : null), sahamStrong = (id: string): Test => (y) => (y.sahams[id].strength.verdict === "strong" ? yes([y.sahams[id].lord], `The ${y.sahams[id].name} saham is strong`) : null), sahamWeak = (id: string): Test => (y) => (y.sahams[id].strength.verdict === "weak" ? yes([y.sahams[id].lord], `The ${y.sahams[id].name} saham is weak`) : null);
add("varsha.5.43", H, "+ children: A child is gained.", all(sahamIn("putra", 5), sahamStrong("putra")));
add("varsha.5.43", H, "+ children: Great happiness through a child.", all(inH(YL, 5), softLook(YL)));
const merMars = all(joined("Me", "Ma"), inH("Me", 5, 11), is((y) => ["Mo", "Me", "Ju", "Ve"].includes(y.k.host("Me")), "They are in the sign of a soft planet"), softLook("Me"));
add("varsha.5.43", H, "+ children: Happiness through a child.", all(merMars, not(each(["Me", "Ma"], weak))));
add("varsha.5.43", H, "illness- children: The child is ill.", all(merMars, each(["Me", "Ma"], weak)));
add("varsha.5.44", H, "+ children: Happiness through children.", all(placeIn("Ju", 5), strong("Ju")));
add("varsha.5.44", H, "+ children: A child is gained.", all(lordIs("Ma", "Me"), inH(YL, 5)));
add("varsha.5.45", H, "+ children: A child is gained.", any(placeIn("Ju", 1), placeIn("Me", 1), placeIn("Ve", 1)));
add("varsha.5.45", H, "- children: Hardship for a child.", any(placeIn("Sa", 1, 5), placeIn("Ma", 1, 5)));
add("varsha.5.46", H, "+ children: A child is gained.", any(all(sahamIn("punya", 5), softOn(SAHAM("punya"))), each([L(1), L(5)], (w) => all(strong(w), inH(w, 5)))));
add("varsha.5.47", H, "+ children: A child is gained.", any(...(["Mo", "Ju", "Ve"] as Tara[]).map((w) => all(exalted(w), inH(w, 5)))));
add("varsha.5.47", H, "loss- children: Danger of losing a child already born.", all(inH("Ma", 5), retro("Ma")));
add("varsha.5.48", H, "+ children: A child is gained.", all(same("Ve", B(5)), inH("Ve", 5), apply("Ve", AL)));
add("varsha.5.48", H, "- children: Hardship for a child.", all(placeIn("Sa", 5), any(...HARD3.map((w) => all(office(w), gaze(w, 5))))));
// The sixth: illness
const BIRTH6 = B(6), HUMAN = [2, 5, 6, 10];
add("varsha.5.50", H, "illness- health: Illness.", all(lordIs("Sa"), retro("Sa"), struck("Sa")));
add("varsha.5.50", H, "illness- health: Illness of all three humours: colic, swellings of the belly, eye trouble and irregular fever.", all(lordIs("Sa"), retro("Sa"), struck("Sa"), inH("Sa", 6)));
const kamboola = (w: Who): Test => (y) => { const x = t(y, w); return TARAS.some((z) => z !== x && z !== "Mo" && y.links[pairKey(x, z)].state === "itthashala" && (y.links[pairKey("Mo", x)]?.state === "itthashala" || y.links[pairKey("Mo", z)].state === "itthashala")) ? yes([x, "Mo"], `${named(y, w)} has a tie that the Moon joins`) : null; };
add("varsha.5.50", H, "illness- health: Illness from wind.", all(lordIs("Ju"), struck("Ju"), inH("Ju", 6), not(kamboola("Ju"), "The Moon joins no tie of his")));
add("varsha.5.51", H, "illness- health: Jaundice.", all(lordIs("Ju"), struck("Ju"), inH("Ju", 6)));
add("varsha.5.51", H, "illness- health: Illness of the blood.", all(lordIs("Ma"), struck("Ma"), inH("Ma", 6)));
add("varsha.5.51", H, "illness- health: Illness of bile.", all(lordIs("Su"), struck("Su"), inH("Su", 6)));
add("varsha.5.51", H, "illness- health: Pain in the eyes.", all(lordIs("Su"), struck("Su"), inH("Su", 12)));
add("varsha.5.51", H, "illness- health: Illness of phlegm.", any(all(inH("Ve", 6), struck("Ve"), inKind("Ve", HUMAN, "human"), any(touch(L(6), "Ve"), same("Ve", L(6)))), inH("Mo", 6)));
add("varsha.5.52", H, "illness- health: Illness from wind.", all(lordIs("Me"), inH("Me", 6), withHard("Me")));
add("varsha.5.52", H, "illness- health: Illness.", all(isHard(BL), foe(YL, BL)));
add("varsha.5.52", H, "death- longevity: Danger of death.", all(isHard(BL), foe(YL, BL), withHard(BL)));
add("varsha.5.53", H, "illness- health: Dryness, and trouble from cold and heat.", placeIn("Sa", 1));
add("varsha.5.53", H, "illness- health: A lingering illness.", all(placeIn("Sa", 1), gaze("Sa", 1)));
add("varsha.5.53", H, "death- longevity: Danger of death.", all(placeIn("Sa", 1), withHard(1)));
add("varsha.5.54", H, "illness- health: Blood, bile and heat disturbed, and illness of many kinds.", all(placeIn("Ma", 1), foe("Ma", 1)));
add("varsha.5.54", H, "illness~ health: The illness is slight, for a soft planet looks on.", all(placeIn("Ma", 1), foe("Ma", 1), softLook(1)));
add("varsha.5.55", H, "illness- health: Illness of the humour that these planets rule.", all(any(apply(AL, L(6)), same(AL, L(6))), any(apply(YL, L(6)), same(YL, L(6))), not(all(same(AL, L(6)), same(YL, L(6))))));
add("varsha.5.55", H, "illness- health: Danger of illness.", all(hardOn(SAHAM("roga")), not(softOn(SAHAM("roga")), "No soft planet joins or looks at it within its orb")));
add("varsha.5.56", H, "illness- health mind: Sloth and fainting.", all(inH("Ju", 8), withHard("Ju"), inH("Ma", 1)));
add("varsha.5.56", H, "illness- health: Loss of a limb.", all(inH("Ju", 8), withHard("Ju"), put(["Mo", "Ma"], [1])));
add("varsha.5.56", H, "illness- health: Illness.", (y) => { const l = y.k.hards.filter((x) => ANGLE.includes(y.born.h(x)) && y.k.h(x) === 1); return l.length ? yes(l, `${nms(y, l)}, in an angle at birth, ${l.length > 1 ? "are" : "is"} in the year's ascendant`) : null; });
add("varsha.5.56", H, "illness- health: Illness of phlegm.", (y) => { const l = list(y, true, "Ve", sees).filter((x) => HUMAN.includes(y.k.sign(x))); return l.length ? yes(["Ve", ...l], `Venus is seen by ${nms(y, l)} (hard), in human signs`) : null; });
const feverish = any(...(["Su", "Ma"] as Tara[]).map((w) => about(w, (y) => haddaLord(y.k.c.asc) === w || drekkanaLord(y.k.c.asc) === w || y.k.lord(1) === w, () => "rules the ascendant, its hadda or its decanate")));
add("varsha.5.57", H, "illness- health: Fever.", all(byDayYear, feverish));
add("varsha.5.57", H, "+ health: The fever ends in comfort.", all(byDayYear, feverish, softLook(1)));
const wanted: Test = (y) => (!y.born.day && y.born.waxing ? yes(["Mo"], "The birth was by night in the bright half") : null);
add("varsha.5.58", H, "illness+ health: Illness passes.", all(wanted, apply("Mo", "Ma")));
add("varsha.5.58", H, "illness- health: Illness grows.", all(wanted, apply("Mo", "Sa")));
const contrary: Test = (y) => (y.born.day && !y.born.waxing ? yes(["Mo"], "The birth was by day in the dark half") : null);
add("varsha.5.58", H, "illness- health: Illness grows.", all(contrary, apply("Mo", "Ma")));
add("varsha.5.58", H, "illness+ health: Illness passes.", all(contrary, apply("Mo", "Sa")));
add("varsha.5.60", H, "illness- health: Colic.", all(munthaIn(4, 7), foe("Sa", MU)));
add("varsha.5.60", H, "illness- health: Pain after food.", all(munthaIn(4, 7), any(foe("Su", MU), foe("Ma", MU))));
const burntMars = all(any(placeOf("Ma", "Ju"), placeOf("Ma", "Ve")), burnt("Ma"));
add("varsha.5.61", H, "illness- health: Boils or pox, chills and heat, and swollen glands.", burntMars);
add("varsha.5.61", H, "illness- health: Skin disease or fistula.", all(burntMars, joined("Me", "Ma"), joined("Mo", "Ma")));
add("varsha.5.62", H, "illness- health: Fever, and loss of strength.", each([BL, ML], (w) => all(inH(w, 6), ruined(w), hardOn(w))));
/** Hard planets in the signs on both sides. */
const hemmed = (where: Where): Test => (y) => { const s = spot(where).sign(y), self = spot(where).self?.(y), a = y.k.hards.filter((x) => x !== self && y.k.sign(x) === mod(s - 1, 12)), b = y.k.hards.filter((x) => x !== self && y.k.sign(x) === mod(s + 1, 12)); return a.length && b.length ? yes([...a, ...b], `${spot(where).title(y)} is between ${nms(y, [...a, ...b])}`) : null; };
add("varsha.5.63", H, "illness- health: Illness.", any(all(hemmed(MU), hemmed(1)), all(hemmed(ML), hemmed(AL))));
add("varsha.5.65", H, "illness- health: Illness.", all(same("Ma", BIRTH6), inH("Ma", 6)));
add("varsha.5.65", H, "illness- health: The illness is severe.", all(same("Ma", BIRTH6), inH("Ma", 6), applyHard("Ma")));
add("varsha.5.65", H, "illness~ health: The illness is slight.", all(same("Ma", BIRTH6), inH("Ma", 6), softOn("Ma"), not(applyHard("Ma"))));
// The seventh
const VIV = SAHAM("vivaha");
add("varsha.5.66", H, "+ marriage: Happiness through the partner.", all(lordIs("Ve"), strong("Ve"), inH("Ve", 7)));
add("varsha.5.66", H, "+ marriage: Very great happiness through the partner.", all(lordIs("Ve"), strong("Ve"), inH("Ve", 7), gaze("Ju", "Ve")));
add("varsha.5.66", H, "+ marriage: Great love between the two partners.", all(lordIs("Ve"), strong("Ve"), inH("Ve", 7), office("Ma"), gaze("Ma", "Ve")));
add("varsha.5.67", H, "+ marriage children: A new marriage, and a child soon.", all(lordIs("Ve"), strong("Ve"), inH("Ve", 7), gaze("Ju", "Ve"), (y) => (TARAS.some((x) => x !== "Ju" && x !== "Ve" && either(y, x, y.k.sign("Ve"))) ? null : yes(["Ju"], "Jupiter alone looks at Venus"))));
add("varsha.5.68", H, "+ marriage: Happiness through the partner.", all(strong(BL), inH(BL, 7)));
add("varsha.5.68", H, "+ marriage: A partner is found.", all(placeIn("Ve", 7), lordIs("Ve")));
add("varsha.5.69", H, "+ marriage: A partner is found.", apply(AL, L(7)));
add("varsha.5.69", H, "- marriage: Trouble for the partner.", any(ruined(L(7)), ruined(SL("vivaha"))));
add("varsha.5.70", H, "+ marriage: Joy with the partner.", all(strong("Ma"), placeOf("Ma", "Ve")));
add("varsha.5.71", H, "+ marriage: A happy union with the partner.", all(lordIs("Ve"), touch("Ve", B(7))));
const H7 = role("the lord of the hadda of the 7th", (y) => haddaLord(y.k.c.asc + 180));
add("varsha.5.71", H, "+ marriage: Happiness through the partner.", any(...(["Ju", H7, SL("vivaha")] as Who[]).map((w) => all(placeOf(w, "Ve"), inH(w, ...ANGLE, ...TRINE)))));
add("varsha.5.72", H, "- marriage: Constant unease over the partner.", (y) => { const l = y.offices.filter((x) => x !== "Su" && y.born.sign(x) === y.k.sign("Su")); return l.length ? yes(["Su"], `The Sun is in ${y.k.signName(y.k.sign("Su"))}, where ${nms(y, l)}, holding an office of the year, stood at birth`) : null; });
add("varsha.5.72", H, "+ marriage: Marriage comes.", all((y) => { const l = y.offices.filter((x) => y.born.sign(x) === y.muntha.sign); return l.length ? yes(l, `The Muntha is in ${y.k.signName(y.muntha.sign)}, where ${nms(y, l)}, holding an office of the year, stood at birth`) : null; }, gaze("Ju", MU)));
add("varsha.5.73", H, "- marriage children: Trouble from partner and children.", any(all(munthaIn(7), joined("Su", MU), joined("Ma", MU)), struck(VIV)));
add("varsha.5.73", H, "- marriage children: This trouble from partner and children is the greater for a hard planet's look.", all(any(all(munthaIn(7), joined("Su", MU), joined("Ma", MU)), struck(VIV)), hardLook(VIV)));
add("varsha.5.74", H, "+ marriage: A partner is found.", all(same("Ve", B(7)), strong("Ve"), inH("Ve", 7), apply("Ve", AL)));
add("varsha.5.75", H, "+ marriage: A partner is found.", any(all(lordIs("Ma"), gaze("Ve", "Ma")), all(lordIs("Ve"), gaze("Ma", "Ve")), all(gaze("Ma", VIV), gaze("Ve", VIV))));
add("varsha.5.76", H, "+ marriage: Marriage comes.", any(all(touch(SL("vivaha"), VIV), touch("Ve", VIV)), (y) => { const s = y.bornSahams.vivaha; return sees(y, "Ma", s.sign, s.deg) && sees(y, "Ve", s.sign, s.deg) ? yes(["Ma", "Ve"], `Mars and Venus both look at ${y.k.signName(s.sign)}, where the marriage saham stood at birth`) : null; }));
add("varsha.5.77", H, "+ marriage: Happiness through the partner.", any(same(B(7), SL("vivaha")), each([B(7), ML, YL], (w) => inH(w, 10, 7))));
const moonOff = all(about("Mo", (y) => mod(y.k.sign("Mo") - y.muntha.sign, 12) === 6, () => "is in the 7th from the Muntha"), home("Mo"));
add("varsha.5.78", H, "~ travel: A journey abroad.", moonOff);
add("varsha.5.78", H, "- travel: Hardship on the journey.", all(moonOff, hardLook("Mo")));
// The eighth
const hurtMars = all(lordIs("Ma"), weak("Ma"), struck("Ma"));
add("varsha.5.79", H, "illness- rivals health: A wound from iron.", hurtMars);
add("varsha.5.79", H, "illness- rivals health: Danger from fire.", all(hurtMars, inKind("Ma", FIRE, "fiery")));
add("varsha.5.79", H, "death- longevity rivals: Danger of death at the hands of cruel men.", all(hurtMars, inKind("Ma", TWO_LEGS, "two-footed")));
add("varsha.5.80", H, "- rivals work: Fear from the ruler, ministers, foes and thieves.", all(hurtMars, inH("Ma", 10)));
add("varsha.5.80", H, "- family mother father: Fear on account of mother, father, uncles and teachers.", all(hurtMars, inH("Ma", 4)));
add("varsha.5.81", H, "death- longevity: Danger of death.", each([AL, ML, YL], (w) => any(same(w, L(8)), apply(w, L(8)))));
add("varsha.5.81", H, "- work rivals: Fear of the ruler.", all(byDayYear, joined("Su", "Ma")));
add("varsha.5.82", H, "- work: Fear of the ruler. || illness- health: Illness.", all((y) => (link(y.born.c, "Su", "Ve").state === "ishrafa" ? yes(["Su", "Ve"], "The Sun and Venus were parting at birth") : null), office("Su"), inH("Su", ...ANGLE)));
const merInMars = all(office("Me"), placeOf("Me", "Ma"));
add("varsha.5.82", H, "illness- health: Illness.", merInMars);
add("varsha.5.82", H, "illness- health: Illness of the blood.", all(merInMars, foe("Ma", "Me")));
add("varsha.5.82", H, "death- longevity travel: Confinement, and danger of death abroad.", all(merInMars, burnt("Me")));
add("varsha.5.83", H, "- work mind: A hidden fear of the ruler. || illness- health: Illness.", all(office("Mo"), placeOf("Mo", "Ma")));
add("varsha.5.83", H, "illness- rivals health: A blow from iron.", all(office("Sa"), inH("Sa", 10)));
add("varsha.5.84", H, "illness- rivals health: Danger from fire and from a blow. || - rivals work: Danger from the ruler.", inH("Ma", 8));
add("varsha.5.84", H, "illness- travel health: A fall from a four-footed beast. || illness- health: Illness of the blood.", inH("Ma", 10));
add("varsha.5.85", H, "- wealth: Money is lost.", all(lordIs("Ju"), inH("Ju", 2, 8), hardLook("Ju")));
add("varsha.5.85", H, "- fame rivals: Harsh words, slander, quarrel and blame.", inH("Sa", 7));
const merToMars = all(any(fallen("Me"), inH("Me", ...BAD)), foe("Me", "Ma"), apply("Me", "Ma"));
add("varsha.5.86", H, "death- longevity: Danger of death.", merToMars);
add("varsha.5.86", H, "- wealth: Loss.", about("Me", (y) => haddaLord(y.k.lon("Me")) === "Ma", () => "is in the hadda of Mars"));
add("varsha.5.86", H, "+ fortune: The harm turns to good through a soft planet's look.", all(merToMars, softLook("Me")));
add("varsha.5.87", H, "- marriage rivals: Dispute with the partner.", all(any(ruined(AL), burnt(AL)), withHard(AL)));
add("varsha.5.87", H, "- rivals: A great quarrel.", all(is((y) => y.born.h("Ju") === 8, "Jupiter was in the 8th at birth", ["Ju"]), noOffice("Ju")));
const argued = all(is((y) => y.born.h("Ju") === 8, "Jupiter was in the 8th at birth", ["Ju"]), noOffice("Ju"), gaze("Ve", "Ju"));
add("varsha.5.88", H, "+ rivals: Victory in the quarrel, through one's answers.", argued);
add("varsha.5.88", H, "- rivals mind: Trouble out of a dispute.", all(inH("Ma", 12), inH("Su", 2)));
add("varsha.5.89", H, "- rivals family: Quarrel with foes and with one's own clan, and fear.", all(not(same(YL, "Ma")), any(joined("Ma", YL), all(foe("Ma", YL), any(apply("Ma", YL), part("Ma", YL))))));
add("varsha.5.89", H, "illness- health: Illness. || - rivals: Quarrel.", all(burnt(BL), inH(BL, 8)));
add("varsha.5.90", H, "- rivals: Open disputes.", any(all(bothOffices("Ju"), placeOf("Ju", "Ma"), struck("Ju")), all(bothOffices("Mo"), placeOf("Mo", "Sa"), struck("Mo"))));
add("varsha.5.91", H, "- travel rivals mind: Travel abroad, disputes and dejection.", all(bothOffices("Mo"), placeOf("Mo", "Me"), struck("Mo")));
add("varsha.5.92", H, "illness- rivals health: Danger from a sword.", all(lordIs("Ma"), inKind("Ma", FIRE, "fiery"), inH("Ma", 8)));
add("varsha.5.92", H, "death- longevity: Danger of death.", all(each([AL, L(8)], (w) => inH(w, 8)), hardOn(8)));
add("varsha.5.93", H, "- fortune: The year is not good.", all(placeIn("Ma", 1), lordIs("Me"), weak("Me")));
add("varsha.5.94", H, "illness- travel health: Danger from vehicles.", any(...[8, 10].map((h) => put(["Su", "Sa", "Ma"], [h]))));
add("varsha.5.94", H, "illness- travel health: A fall from a vehicle.", put(["Su", "Ma"], [8]));
const ridden = all(not(same(YL, "Ma")), inH(YL, 8), inH("Ma", 8)), moonMars = all(joined("Mo", "Ma"), inH("Mo", ...BAD));
add("varsha.5.95", H, "death- longevity: Danger of death.", any(ridden, moonMars, all(risen(SL("mrityu")), ruined(SL("jivita")))));
add("varsha.5.96", H, "death- longevity: Danger of death.", any(all(about(SL("punya"), (y, x) => mod(y.k.sign(x) - y.sahams.punya.sign, 12) === 7, () => "is in the 8th from its saham"), hardOn(SL("punya"))), all(joined(B(8), SAHAM("punya")), hardOn(SAHAM("punya")))));
add("varsha.5.97", H, "death- longevity: Danger of death.", all(any(is((y) => y.sahams.punya.sign === y.born.at(8), (y) => `${SAHAM("punya").title(y)} is the 8th sign of birth`), sahamIn("punya", 8)), joined(SL("punya"), SAHAM("punya"))));
add("varsha.5.98", H, "death- longevity: Danger of death.", any(all(withHard(SAHAM("punya")), inH(L(8), ...BAD)), ...[ML, YL].map((w) => all(withHard(w), inH(w, ...BAD)))));
const slain = all(withHard(BL), inH(BL, 8)), bound = joined("Sa", MU);
add("varsha.5.99", H, "death- longevity: Danger of death.", any(slain, bound));
add("varsha.5.99", H, "death- longevity: Danger of death by one's own hand.", any(all(slain, foe("Ma", BL)), all(bound, foe("Ma", MU))));
add("varsha.5.100", H, "death- longevity: Danger of death.", all(inH("Sa", 8), apply("Sa", L(8))));
add("varsha.5.100", H, "+ longevity: The hard yogas of the 8th lose their force.", any(all(inH("Sa", 8), apply("Sa", L(8)), applySoft("Sa")), all(slain, applySoft(BL)), all(bound, applySoft("Sa")), all(ridden, applySoft(YL)), all(moonMars, applySoft("Mo")), ...[ML, YL].map((w) => all(withHard(w), inH(w, ...BAD), applySoft(w)))));
add("varsha.5.101", H, "death- longevity: Danger of death at that very time.", all(same("Sa", B(8)), inH("Sa", 8), apply("Sa", AL), foe("Sa", AL)));
// The ninth: roads and duty
add("varsha.5.102", H, "+ travel work: A good journey, and passing work becomes lasting.", all(lordIs("Ma"), inH("Ma", 3, 9), strong("Ma"), clear("Ma")));
add("varsha.5.103", H, "+ travel: A pleasant journey.", all(lordIs("Su"), inH("Su", 3, 9), kamboola("Su")));
add("varsha.5.103", H, "~ travel: A journey made at another's bidding.", all(noOffice("Su"), inH("Su", 3, 9)));
add("varsha.5.104", H, "+ travel: Comfort on the road.", all(lordIs("Ve"), inH("Ve", 3, 9), not(any(retro("Ve"), burnt("Ve")))));
add("varsha.5.104", H, "- travel: A bad journey.", all(lordIs("Ve"), inH("Ve", 3, 9), any(retro("Ve"), burnt("Ve"))));
add("varsha.5.104", H, "+ travel character: A pilgrimage, or a journey to the gods.", all(lordIs("Me"), inH("Me", 3, 9), clean("Me")));
add("varsha.5.105", H, "- travel: A bad journey.", all(lordIs("Me"), inH("Me", 3, 9), struck("Me")));
add("varsha.5.105", H, "+ travel character: A good journey for a holy purpose.", all(lordIs("Ju"), inH("Ju", 3, 9), clean("Ju")));
add("varsha.5.105", H, "~ travel: A journey that was not planned.", apply(AL, L(9)));
const handsOver = (a: Who, b: Who): Test => (y) => { const x = t(y, a), z = t(y, b), l = y.links[pairKey(x, z)]; return x !== z && l.state === "itthashala" && l.quick === x ? yes([x, z], `${named(y, a)} gives light to ${end(named(y, b))}`) : null; };
add("varsha.5.106", H, "+ travel: A planned journey.", any(handsOver(AL, L(9)), handsOver(YL, L(9)), handsOver(ML, AL)));
add("varsha.5.107", H, "+ travel wealth: A good journey, with servants and money.", all(inH("Ma", 9), placeOf("Ma", "Ju")));
add("varsha.5.107", H, "+ travel: Good vehicles and comfort on the road.", all(placeOf("Ma", "Me"), gaze(AL, "Ma")));
add("varsha.5.108", H, "+ travel: A good journey.", all(home("Ma"), strong("Ma"), inH("Ma", 9), gaze("Ma", 1)));
add("varsha.5.109", H, "- travel rivals: A journey that follows from quarrel with foes.", all(bornOffice("Me"), placeOf("Me", "Sa"), inH("Me", 9), withHard("Me")));
add("varsha.5.109", H, "~ travel: A long journey.", any(...(["Ju", "Mo"] as Tara[]).map((w) => all(placeOf(w, "Sa"), inH(w, 9)))));
add("varsha.5.109", H, "- travel: A bad journey.", all(noOffice("Sa"), inH("Sa", 9)));
add("varsha.5.110", H, "+ travel work gains: A far journey, the company of rulers, and gain.", all(noOffice("Ju"), inH("Ju", 9)));
add("varsha.5.110", H, "- travel family: A journey far from one's own people.", all(lordIs("Ma"), weak("Ma"), inH("Ma", 9)));
add("varsha.5.111", H, "~ travel: A journey abroad.", all(munthaIn(7), strong("Mo"), inH("Mo", 9)));
const marches = (w: Who) => all(strong(w), clear(w), office(w), inH(w, ...ANGLE));
add("varsha.5.112", H, "+ travel work: One goes out to a post, to war or to a command.", any(marches(YL), marches("Me")));
add("varsha.5.113", H, "+ travel rivals fame: One marches on the foe, with victory, fame and comfort.", all(joined("Ma", "Ju"), risen("Ma"), risen("Ju"), office("Ma")));
add("varsha.5.113", H, "+ travel: A good journey.", all((y) => (mod(y.k.sign("Ma") - y.k.sign("Ju"), 12) === 8 ? yes(["Ma", "Ju"], "Mars is in the 9th from Jupiter") : null)));
// The tenth
add("varsha.5.114", H, "+ work wealth fame: Rule, money, comfort and fame.", all(strong(YL), inH(YL, 10)));
add("varsha.5.114", H, "+ home work: A new place, and comfort from a house.", all(strong(YL), inH(YL, 1, 4, 7)));
add("varsha.5.115", H, "+ work: A lost post is regained.", all(strong("Su"), inH("Su", 4)));
add("varsha.5.115", H, "+ work gains: Friendship with ministers.", all(strong("Su"), inH("Su", 11)));
add("varsha.5.116", H, "+ work: Rule and comfort.", all(is((y) => y.muntha.sign === y.born.sign("Su"), (y) => `${MU.title(y)} is where the Sun stood at birth`, ["Su"]), munthaIn(1, 10)));
add("varsha.5.116", H, "death- longevity work: Confinement by the ruler, or danger of death.", all(fallen("Su"), withHard("Su")));
add("varsha.5.117", H, "+ work: A post, and the ruler's support.", all(strong("Su"), inKind("Su", [4], "royal"), inH("Su", 10)));
add("varsha.5.117", H, "+ work: A change to another post.", all(strong("Mo"), placeOf("Mo", "Ma")));
add("varsha.5.118", H, "+ work: Rule.", all(any(apply(L(10), AL), same(L(10), AL)), any(apply(L(10), YL), same(L(10), YL)), any(apply(AL, YL), same(AL, YL)), not(all(same(AL, YL), same(L(10), YL)))));
add("varsha.5.118", H, "+ work fame: One becomes a great ruler.", all(joined(YL, SAHAM("raja")), apply(YL, "Su")));
const coldMars = placeOf("Ma", "Sa");
add("varsha.5.119", H, "- work: Fear of the ruler on account of bad work.", all(coldMars, gaze("Ma", MU)));
add("varsha.5.119", H, "- wealth work: Money is lost.", all(coldMars, inH("Ma", 10)));
add("varsha.5.120", H, "conduct- character: Wrongdoing heaps up.", all(coldMars, inH("Ma", 3, 9), any(burnt("Ma"), weak("Ma"))));
add("varsha.5.120", H, "+ character fortune: Duty grows.", all(lordIs("Sa"), inH("Sa", 3, 9), not(any(burnt("Sa"), ruined("Sa")))));
add("varsha.5.121", H, "conduct- character: Wrongdoing, and scorn of duty.", any(all(lordIs("Sa"), inH("Sa", 3, 9), ruined("Sa")), all(lordIs("Su"), inH("Su", 3, 9), ruined("Su"))));
add("varsha.5.121", H, "+ wealth character: Money comes by right means.", all(lordIs("Ju"), inH("Ju", 3, 9)));
add("varsha.5.122", H, "+ character: Good deeds and merit.", all(munthaIn(3, 9), not(withHard(MU))));
add("varsha.5.122", H, "conduct- character: Wrong done through bad company.", all(munthaIn(3, 9), withHard(MU)));
add("varsha.5.123", H, "+ work: Rule won by one's own strength.", all(same("Su", B(10)), inH("Su", 10), apply("Su", AL)));
add("varsha.5.123", H, "loss- character work: Duty and rule are lost.", each([L(9), L(10)], burnt));
// The eleventh
add("varsha.5.124", H, "+ gains wealth: Gain by trade.", all(lordIs("Me"), inH("Me", 2), softOn("Me")));
add("varsha.5.124", H, "+ gains learning: Gain by reading and writing.", all(lordIs("Me"), joined("Me", MU), inH("Me", 1)));
add("varsha.5.125", H, "- work gains: Low work.", all(lordIs("Me"), inH("Me", ...BAD), withHard("Me")));
add("varsha.5.125", H, "- learning gains: Writing brings no gain.", all(lordIs("Me"), any(burnt("Me"), hardLook("Me"))));
add("varsha.5.126", H, "- wealth work: Loss, and fear of the ruler.", all(lordIs("Ju"), inH("Ju", 1), struck("Ju")));
add("varsha.5.126", H, "+ gains work: Money by business.", all(office("Ju"), inH("Ju", 7)));
add("varsha.5.127", H, "+ gains fame family: Gain, and honour among one's own people.", apply(AL, L(11)));
add("varsha.5.127", H, "+ gains wealth: Money is gained.", (y) => { const l = TARAS.filter((x) => y.k.h(x) === 11); return l.length && l.every((x) => y.power[x].vishva > 10) ? yes(l, `${nms(y, l)}, strong, in the 11th`) : null; });
add("varsha.5.127", H, "- gains wealth: No gain.", (y) => { const l = TARAS.filter((x) => y.k.h(x) === 11); return l.length && l.every((x) => y.power[x].vishva < 5) ? yes(l, `${nms(y, l)}, weak, in the 11th`) : null; });
add("varsha.5.128", H, "+ gains wealth: A buried treasure is found.", all(strong("Me"), joined("Me", MU), inH("Me", 1), withSoft(SAHAM("artha")), not(hardLook(SAHAM("artha")))));
// The twelfth
add("varsha.5.129", H, "- wealth: Loss, after the nature of the signs they hold.", each([AL, YL], (w) => all(weak(w), inH(w, ...BAD))));
const sixthFoe = (signs: number[], word: string) => all(weak(YL), inH(YL, 6), hardFoe(YL), inKind(YL, signs, word));
add("varsha.5.130", H, "- work: Servants are lost.", sixthFoe(TWO_LEGS, "two-footed"));
add("varsha.5.130", H, "- wealth: Horses, cattle and the like are lost.", sixthFoe(FOUR_LEGS, "four-footed"));
add("varsha.5.130", H, "- wealth mind: Cattle are lost, and there is no peace.", any(put(["Ma", "Sa"], [10]), all(inH("Ma", 12), struck("Ma"))));
add("varsha.5.131", H, "- work rivals: Quarrel with servants.", all(lordIs("Su"), struck("Su"), inKind("Su", FOUR_LEGS, "four-footed"), inH("Su", ...BAD)));
add("varsha.5.131", H, "+ home: New land and dwelling, trees planted, and water works.", all(lordIs("Sa"), strong("Sa"), inH("Sa", 6, 12)));
const high = (w: Tara) => all(lordIs(w), home(w), inH(w, 10));
add("varsha.5.132", H, "+ health wealth: Health, and money gathered.", any(high("Sa"), high("Ju")));
add("varsha.5.132", H, "+ wealth work: Money from the ruler.", high("Su"));
add("varsha.5.132", H, "+ wealth work: Money by the strength of one's own arms.", high("Ma"));
add("varsha.5.132", H, "+ wealth learning: Money by medicine, astrology, poetry or craft.", high("Me"));
add("varsha.5.133", H, "- mind wealth: Despair and want.", all(lordIs("Sa"), weak("Sa"), inH("Sa", 10)));
add("varsha.5.134", H, "- work: All work fails.", all(lordIs("Su"), placeOf("Su", "Mo"), any(retro("Sa"), burnt("Sa"), all(struck("Sa"), (y) => { const l = y.born.hards.filter((x) => x !== "Sa" && (y.born.sign(x) === y.born.sign("Sa") || (x !== "Ra" && x !== "Ke" && !!aspectKind(y.born.sign(x), y.born.sign("Sa"))?.endsWith("enemy")))); return l.length ? yes(["Sa"], `Saturn was struck at birth by ${nms(y, l)}`) : null; }))));
add("varsha.5.134", H, "- work: Work fails.", each([L(10), SL("karma")], (w) => any(same(w, "Sa"), touch("Sa", w))));
add("varsha.5.135", H, "- fortune: Nothing good comes.", each([YL, L(10)], (x) => all(weak(x), inH(x, ...BAD))));
add("varsha.5.135", H, "- fortune: Nothing good comes.", each([YL, L(8)], (x) => all(weak(x), inH(x, ...BAD))));
for (const [h, topics, words] of MATTER) {
  const again = (hard: boolean): Test => (y) => { const l = y.born.in(h).filter((x) => y.k.h(x) === h && y.born.hard(x) === hard); return l.length ? yes(l, `${nms(y, l)} ${l.length > 1 ? "stand" : "stands"} in the ${ORDINAL[h]} house at birth and again this year`) : null; };
  add("varsha.5.136", H, `+ ${topics}: ${words}: the good seen at birth comes again this year.`, again(false));
  add("varsha.5.136", H, `- ${topics}: ${words}: the harm seen at birth comes again this year.`, again(true));
}
add("varsha.5.137", H, "~ fortune: Good comes first, and harm later.", all(wellAtBirth(AL), weak(AL)));
add("varsha.5.137", H, "~ fortune: Harm comes first, and good later.", all(illAtBirth(AL), strong(AL)));

// ---------------------------------------------------------------- chapter 6: what each period of the year brings
const P = "period" as const, STEPS: Measure[] = ["lost", "low", "middling", "full"];
/** The lord's measure, one step better where it stands in the houses that lift it. A lost one stays lost and gives half its good. */
const fares = (w: Tara, ...want: Measure[]): Test => (y) => {
  const { measure, lifted } = lordFares(y.k.c, w), i = STEPS.indexOf(measure), m = lifted && i > 0 ? STEPS[Math.min(3, i + 1)] : measure;
  return want.includes(m) ? yes([w], `${nm(y, w)} is ${measure === "full" ? "full in strength" : measure === "lost" ? "almost without strength" : `${measure} in strength`}, ${outOf(y.power[w].vishva)}${m === measure ? "" : `, and its house, ${y.k.h(w)}, makes it a step better`}`) : null;
};
const periodOf = (w: Tara, first: number, texts: [string, string, string, string], note: string) => {
  const more = { period: w };
  (["full", "middling", "low", "lost"] as Measure[]).forEach((m, i) => add(`varsha.6.${first + i}`, P, texts[i], fares(w, m), more));
  add(`varsha.6.${first + 4}`, P, "~ fortune: Half the good is still given.", all(fares(w, "lost"), is((y) => lordFares(y.k.c, w).lifted, (y) => `${nm(y, w)} is in house ${y.k.h(w)}, ${note}`)), more);
};
const As = { period: "As" as const };
add("varsha.6.1", P, "+ wealth work health: Gold, pearls, goods and honour from one's master, with a sound body.", strong(AL), As);
add("varsha.6.2", P, "~ wealth work mind: Money comes by luck, by serving people without honour, and the mind is not at rest.", middling(AL), As);
add("varsha.6.3", P, "- travel mind wealth fame: Going abroad, hardship, a dull mind, money wasted and honour lost.", weak(AL), As);
add("varsha.6.4", P, "illness- health wealth: Little comfort, spending, pain and a wasting body. || death- longevity rivals: Strife, and fear of death.", all(middling(AL), is((y) => ["Su", "Ma", "Sa"].includes(LORDS[y.k.c.ascSign]), (y) => `The year's ascendant, ${y.k.signName(y.k.c.ascSign)}, is the sign of a hard planet`)), As);
periodOf("Su", 5, [
  "+ work wealth fame: Elephants, horses, gold and gems, and high honour from the ruler. || + character fame: Worship of gods and teachers, and a good name.",
  "~ work fortune: Comfort such as one's place allows, with a village post, trade and steadiness.",
  "- family mind rivals: Disputes with one's own people, a confused mind, loss of vigour, and foes press. || illness- health: Illness of bile.",
  "- work rivals wealth: Fear of the ruler and of foes, and money lost. || - marriage children family: Disputes with partner, child and friend. || illness- health: Illness."], "one of the 3rd, 6th, 10th and 11th");
periodOf("Mo", 10, [
  "+ wealth marriage home: White clothes, garlands, gems, pearls, and comfort through the partner. || + work fame health: Rule, land, fame, beauty and strength.",
  "~ work family home: Trade, friends, clothes, home and duty, and gain from farming and grain.",
  "illness- health: Phlegm, and looks that fade. || - family character wealth: Friends turn hostile, duty and money are lost, and there is little comfort.",
  "- fame wealth character: Scandal, and money and duty lost. || illness- health: Illness from cold. || - marriage children family: Partner, child and friend turn hostile, and food is tasteless."], "outside the 6th, 8th and 12th");
periodOf("Ma", 15, [
  "+ work rivals wealth: Command, victory in war, coral, gold, red clothes and daring.",
  "~ work wealth health: Money and a ruler's post such as one's place allows, with vigour and strength.",
  "illness- health: Bile and heat, and bleeding from the mouth. || - rivals family: Fear of foes, and enmity with one's own people. || loss- work: Confinement.",
  "- rivals wealth: Fierce disputes, a fight, thieves, and money taken by others. || illness- health: Bleeding, fever and mishap."], "one of the 3rd, 6th and 11th");
periodOf("Me", 20, [
  "+ fame learning work: Fame by mathematics and craft, good service, an envoy's work, and learning.",
  "~ wealth learning family: Money from teachers, friends, writing, poetry and craft. || ~ children family: Middling comfort from child, friends and kin.",
  "- fame mind wealth: Honour lost, blame from one's own people, needless anger, slips and spending. || illness- health: Illness.",
  "death- longevity mind: One's own folly brings danger of being killed or confined. || - travel wealth: Far travel, and buried money is not found. || illness- health: Illness of wind and phlegm."], "outside the 6th, 8th and 12th");
periodOf("Ju", 25, [
  "+ work family fame wealth: Honour from ruler, friends and teachers, with fame, money, comfort and rule. || + children rivals health: A child is gained, and foes and illness go.",
  "~ character work fame wealth: Duty, the friendship of ministers, honour, money, zeal and success in work.",
  "illness- health: Illness, with trouble of the ear. || - wealth rivals character mind: Want, fear of foes, duty and money lost, and a turning away from the world.",
  "- mind marriage children rivals: Grief, and trouble from partner, child, one's own people and foes. || illness- health: Phlegm, and pain in the body. || - wealth: Money is lost."], "outside the 6th, 8th and 12th");
periodOf("Ve", 30, [
  "+ wealth marriage children: Garlands, scent, gold, clothes, horses, and happiness through partner and child. || + fame health work mind: Fame, health, song, contentment and a post.",
  "~ work wealth family: Trade, farming, sweet food and drink, clothes, friends, and money for partner and children.",
  "- mind learning fame wealth: A confused mind; learning, fame and money lost, and bad food. || illness- health: Illness. || - marriage: Enmity from the partner's side.",
  "- travel family mind: Going abroad, quarrels with one's own people, a confused mind and great trouble. || - children wealth marriage: Mishap to child, money and partner. || illness- health: Illness."], "outside the 6th, 8th and 12th");
periodOf("Sa", 35, [
  "+ home wealth: A new house, clothes, land, a garden and water works. || + wealth work: Money from a ruler, through foreigners.",
  "~ wealth work: Money from donkeys, camels, grain and birds, the guard of a fort, and tasteless food.",
  "- rivals wealth family: Fear of foes and thieves, want, and blame from one's own people. || illness- health: Illness of cold and wind.",
  "- fortune marriage children family: Many troubles, and quarrels with partner, child, friend and one's own people. || death- longevity: Illness like death."], "one of the 3rd, 6th and 11th");
const decan = (want: string): Test => (y) => (ascendantPeriod(y.k.c) === want ? yes([], `The ascendant is ${Math.floor(y.k.c.asc % 30)} degrees into ${y.k.signName(y.k.c.ascSign)}, in its ${ORDINAL[Math.floor((y.k.c.asc % 30) / 10) + 1]} decanate`) : null);
add("varsha.6.40", P, "+ fortune: The ascendant's period is good.", decan("good"), As);
add("varsha.6.40", P, "~ fortune: The ascendant's period is even.", decan("middling"), As);
add("varsha.6.40", P, "- fortune: The ascendant's period is not good.", decan("poor"), As);
add("varsha.6.41", P, "+ fortune: The ascendant's period turns to good.", all(any(touch(AL, 1), softOn(1)), not(hardOn(1))), As);
add("varsha.6.41", P, "- fortune: The ascendant's period turns to harm.", all(hardOn(1), not(any(touch(AL, 1), softOn(1)))), As);

// ---------------------------------------------------------------- chapter 7: sub-periods, and planets in the houses of the year
const GOOD_SUBS: Record<Tara, Tara[]> = { Su: ["Mo", "Ma", "Ju"], Mo: ["Me", "Ju", "Ve"], Ma: ["Su", "Mo"], Me: ["Sa", "Ju", "Ve"], Ju: ["Su", "Mo", "Ma"], Ve: ["Me", "Ju", "Sa"], Sa: ["Ju", "Me", "Ve"] };
/** The running sub-period, when the moment is known. */
const subRuns = (lord: Tara, good: boolean): Test => (y) => { const r = y.running, s = r?.sub as Tara | undefined; return r?.lord === lord && s && s in GOOD_SUBS && s !== lord && GOOD_SUBS[lord].includes(s) === good ? yes([lord, s], `The sub-period of ${nm(y, s)} runs in the period of ${nm(y, lord)}`) : null; };
for (const w of TARAS) {
  add(w === "Su" || w === "Mo" || w === "Ma" || w === "Me" ? "varsha.7.3" : "varsha.7.4", P, "+ fortune: This sub-period is good.", subRuns(w, true), { period: w });
  add(w === "Su" || w === "Mo" || w === "Ma" || w === "Me" ? "varsha.7.3" : "varsha.7.4", P, "- fortune: This sub-period is not good.", subRuns(w, false), { period: w });
}
add("varsha.7.2", P, "+ fortune: The sub-period does better than its lord's strength alone would give.", (y) => { const s = y.running?.sub as Tara | undefined; return s && s in GOOD_SUBS ? all(softOn(s), is(() => true, `The sub-period of ${nm(y, s)} is running`))(y) : null; });
const here = (w: Graha): Test => (y) => yes([w], `${nm(y, w)} is in house ${y.k.h(w)}, ${y.k.signName(y.k.sign(w))}`), none: Test = () => yes([]);
/** The first of these planets to stand in the house and pass the test. */
const each1 = (at: string, houses: number, text: string, when: (w: Graha) => Test | null, among: Graha[]) => add(at, H, text, (y) => { for (const w of among) { if (y.k.h(w) !== houses) continue; const r = all(here(w), when(w) ?? none)(y); if (r) return r; } return null; });
const SOFTS = ["Ju", "Ve", "Me"] as Graha[], HARDS = ["Su", "Ma", "Sa"] as Graha[], ten: [number, Graha[], string][] = [
  [1, HARDS, "illness- health: Fever. || - wealth: Money is lost."], [1, SOFTS, "+ wealth: Money and grain."],
  [2, SOFTS.concat("Mo"), "+ wealth work: Money, rule and comfort."], [2, ["Su", "Ma"], "- wealth: Money is lost."], [2, ["Sa"], "- work wealth: Money is lost, with fear of the ruler, and work is spoiled."],
  [3, HARDS, "+ wealth character work: Money, duty and rule."], [3, SOFTS, "+ wealth children fame: Money, children, honour, fame and pleasure."], [3, ["Mo"], "+ mind siblings: The greatest joy."],
  [4, SOFTS, "+ home mind: Comforts of many kinds."], [4, HARDS, "- home wealth mind: Comfort and money lost, hardship and great fear. || illness- health: Illness."],
  [5, ["Me", "Ju", "Mo"], "+ children wealth: Children, money and comfort."], [5, ["Ve"], "+ children wealth mind: Children and money, and the greatest joy."], [5, HARDS, "- children wealth mind: Children, money and good sense suffer, with thieves, fear and quarrel."],
  [6, ["Su", "Sa"], "+ wealth rivals: Money and comfort."], [6, ["Ma"], "+ rivals wealth: Great joy, and foes beaten."], [6, SOFTS, "- rivals wealth: Fear, money lost, and quarrel."],
  [7, HARDS, "- marriage rivals work: Trouble for the partner, quarrels, and fear from servants."], [7, SOFTS.concat("Mo"), "+ marriage wealth fame: Money, comfort, fame, honour from the ruler, and happiness with kin."],
  [8, HARDS, "death- longevity: Trouble like death."], [8, SOFTS, "- wealth fame: Money and honour are lost. || illness- health: Illness of the humour that the planet rules."],
  [9, ["Ma", "Sa"], "- siblings wealth: Fear for brothers and sisters, and cattle hurt."], [9, ["Su"], "+ fortune: Great joy."], [9, SOFTS.concat("Mo"), "+ wealth character: Money and duty grow."],
  [10, ["Sa"], "- wealth work: Cattle and money are lost."], [10, ["Su", "Ma"], "+ wealth work: Money and comfort, through effort and valour."], [10, SOFTS.concat("Mo"), "+ wealth children work: Money, children, and the company of the ruler."],
  [12, HARDS, "illness- health: Trouble of the eyes. || - rivals wealth: Disputes, and loss through ruler or thief."], [12, SOFTS.concat("Mo"), "+ wealth character: Money is spent well."], [12, ["Sa"], "+ mind: Joy grows."],
];
for (const [h, among, text] of ten) each1(`varsha.7.${h + 4}`, h, text, (w) => (w === "Mo" ? not(withHard(w)) : null), among);
const brightMoon = all(is((y) => y.k.waxing, "The Moon is growing", ["Mo"]), withSoft("Mo"), not(withHard("Mo")));
each1("varsha.7.5", 1, "illness- health: Fever. || - wealth: Money is lost.", () => withHard("Mo"), ["Mo"]);
each1("varsha.7.5", 1, "+ mind: Comfort.", () => brightMoon, ["Mo"]);
each1("varsha.7.7", 3, "+ home: New land is gained.", (w) => strong(w), HARDS);
each1("varsha.7.8", 4, "- mind: Hardship. || illness- health: Illness.", () => withHard("Mo"), ["Mo"]);
each1("varsha.7.8", 4, "+ home mind: Comfort.", () => brightMoon, ["Mo"]);
each1("varsha.7.10", 6, "illness- health: Illness.", () => withHard("Mo"), ["Mo"]);
each1("varsha.7.11", 7, "illness- health: Illness.", () => withHard("Mo"), ["Mo"]);
each1("varsha.7.12", 8, "death- longevity: Danger of death.", () => withHard("Mo"), ["Mo"]);
each1("varsha.7.12", 8, "+ fortune: The harm turns to good.", (w) => applySoft(w as Tara), HARDS.concat(SOFTS, "Mo"));
each1("varsha.7.15", 11, "+ gains wealth fame family: Money, comfort, fame, good friends and strength.", (w) => not(weak(w)), [...TARAS]);
each1("varsha.7.15", 11, "- children wealth mind: Children, money and good sense suffer.", (w) => weak(w), HARDS);
each1("varsha.7.15", 11, "~ gains: The gains are small.", (w) => weak(w), SOFTS.concat("Mo"));

// ---------------------------------------------------------------- chapter 8: the month and the day
/** Read a test in the chart of the running month or day. */
const inMonth = (f: Test): Test => (y) => { const r = y.month ? f(y.month) : null; return r && yes(r.by, "Read in the chart of the running month", ...r.because); };
const inDay = (f: Test): Test => (y) => { const r = y.day ? f(y.day) : null; return r && yes(r.by, "Read in the chart of the running day", ...r.because); };
const month = (at: string, text: string, f: Test) => add(at, P, text, inMonth(f), { span: "month" }), day = (at: string, text: string, f: Test) => add(at, P, text, inDay(f), { span: "day" });
const navOf = (lon: number) => Math.floor((mod(lon, 360) * 3) / 10 + 1e-9) % 12, top = (y: Year) => y.within ?? y;
const A1 = role("the lord of its ascendant", (y) => y.k.lord(1) as Tara), T1 = role("the lord of the month", (y) => y.lord), D1 = role("the lord of the day", (y) => y.lord), TY = role("the lord of the year", (y) => top(y).lord), YA = role("the lord of the year's ascendant", (y) => top(y).k.lord(1) as Tara), TM = role("the lord of the year's Muntha", (y) => top(y).muntha.lord);
/** Lord of the navamsa in which the middle of a house falls (the ascendant's degree, house by house), and of the navamsa that the house's lord holds. */
const navLord = (h: number) => role(`the lord of the navamsa of ${h === 1 ? "the ascendant" : `the ${ORDINAL[h]}`}`, (y) => LORDS[navOf(y.k.c.asc + (h - 1) * 30)] as Tara), lordNav = (h: number) => role(`the lord of the navamsa held by the lord of ${h === 1 ? "the ascendant" : `the ${ORDINAL[h]}`}`, (y) => LORDS[y.k.nav(y.k.lord(h))] as Tara);
const agree = (h: number) => all(any(same(lordNav(h), navLord(h)), joined(lordNav(h), navLord(h)), kind(lordNav(h), navLord(h))), any(same("Mo", navLord(h)), joined("Mo", navLord(h)), kind("Mo", navLord(h))), any(same("Mo", lordNav(h)), joined("Mo", lordNav(h)), kind("Mo", lordNav(h))));
const apart = (h: number) => all(foe(lordNav(h), navLord(h)), not(joined(lordNav(h), navLord(h))), foe("Mo", navLord(h)), foe("Mo", lordNav(h)));
month("varsha.8.7", "+ mind health: Comfort and health.", agree(1));
month("varsha.8.8", "- mind: Grief. || illness- health: Illness.", apart(1));
const down = (w: Who) => any(fallen(w), burnt(w));
month("varsha.8.8", "~ mind: Trouble first, and comfort after.", any(...[[navLord(1), lordNav(1)], [lordNav(1), navLord(1)]].map(([a, b]) => all(down(a), not(down(b))))));
month("varsha.8.8", "death- longevity: Trouble like death.", all(down(navLord(1)), down(lordNav(1))));
for (const [h, topics, words] of MATTER) if (h !== 1) {
  month("varsha.8.9", `+ ${topics}: ${words}: comfort comes from this.`, agree(h));
  month("varsha.8.9", `- ${topics}: ${words}: grief comes from this.`, apart(h));
  month("varsha.8.10", `+ ${topics}: ${words}: this does well.`, all(each([A1, T1, TY, navLord(1)], (w) => any(same(w, navLord(h)), joined(w, navLord(h)), kind(w, navLord(h)))), any(same("Mo", navLord(h)), touch("Mo", navLord(h)))));
}
month("varsha.8.11", "+ fortune: Harm is held off.", each([navLord(6), navLord(8), navLord(12)], weak));
month("varsha.8.11", "illness- health fortune: Illness, loss and trouble find room.", each([navLord(6), navLord(8), navLord(12)], strong));
month("varsha.8.12", "- rivals mind: Foes and grief. || illness- health: Illness.", each([A1, T1, TY, TM], (w) => all(inH(w, ...BAD), struck(w))));
month("varsha.8.13", "+ health rivals work fame: Health, foes undone, rule, honour and fame.", each([A1, T1, TY], (w) => all(strong(w), inH(w, ...GOODPLACE))));
day("varsha.8.18", "+ mind wealth fame: Pleasure, honour, money and fame.", any(...[1, 2].map((way): Test => (y) => { const from = way === 1 ? y.k.c.ascSign : y.k.sign("Mo"), at = (x: Graha) => mod(y.k.sign(x) - from, 12) + 1; return SOFT3.every((x) => GOODPLACE.includes(at(x))) && HARD3.every((x) => [3, 6, 11].includes(at(x))) ? yes([...SOFT3, ...HARD3], `From the ${way === 1 ? "ascendant" : "Moon"}, Mercury, Jupiter and Venus are in angles, trines or the 11th, and the Sun, Mars and Saturn in the 3rd, 6th or 11th`) : null; })));
const four: Who[] = [D1, role("the lord of the month", (y) => top(y).month?.lord ?? y.lord), TY, TM];
day("varsha.8.19", "illness- health: Illness. || - fame: Honour and fame are lost.", each(four, (w) => all(inH(w, ...BAD), withHard(w))));
day("varsha.8.19", "+ mind: Comfort.", each(four, (w) => inH(w, ...GOODPLACE)));
const navSpot = (h: number): Spot => ({ sign: (y) => navOf(y.k.c.asc + (h - 1) * 30), title: (y) => `${y.k.signName(navOf(y.k.c.asc + (h - 1) * 30))}, the navamsa of ${h === 1 ? "the ascendant" : `the ${ORDINAL[h]}`},` });
const softNav = (h: number) => all(softOn(navSpot(h)), not(hardOn(navSpot(h)))), hardNav = (h: number) => all(hardOn(navSpot(h)), not(softOn(navSpot(h))));
day("varsha.8.20", "+ health work: Health, comfort, rule and a strong body.", all(softNav(1), any(kind("Mo", navSpot(1)), joined("Mo", navSpot(1)))));
day("varsha.8.20", "- mind: Grief and unease.", hardNav(1));
for (const [h, topics, words] of MATTER) if (h !== 1 && h !== 7) {
  day("varsha.8.21", `+ ${topics}: ${words}: the day is good for this.`, softNav(h));
  day("varsha.8.21", `- ${topics}: ${words}: the day is hard for this.`, hardNav(h));
}
day("varsha.8.22", "illness- health: Illness.", softNav(6));
day("varsha.8.22", "+ health rivals: Good comes.", hardNav(6));
day("varsha.8.22", "+ wealth: Money is spent well.", softNav(12));
day("varsha.8.22", "- wealth: Money is spent badly.", hardNav(12));
day("varsha.8.23", "+ marriage: Happiness through the partner.", softNav(7));
day("varsha.8.23", "- marriage home: Quarrel at home.", hardNav(7));
day("varsha.8.23", "death- marriage: Danger to the partner's life.", hemmed(navSpot(7)));
day("varsha.8.25", "death- longevity rivals: Danger of death in battle.", softNav(8));
day("varsha.8.25", "+ longevity: Comfort.", hardNav(8));
day("varsha.8.26", "- wealth: Money is lost.", hemmed(1));
day("varsha.8.26", "illness- health: Illness, for hard planets close the ascendant in.", hemmed(1));
const SOFT_IN = (h: number): Test => (y) => { const l = y.k.softs.filter((x) => y.k.h(x) === h); return l.length ? yes(l, `${nms(y, l)} in the ${ORDINAL[h]} house`) : null; }, HARD_IN = (h: number): Test => (y) => { const l = y.k.hards.filter((x) => y.k.h(x) === h); return l.length ? yes(l, `${nms(y, l)} in the ${ORDINAL[h]} house`) : null; };
day("varsha.8.26", "+ wealth: Money is spent well.", SOFT_IN(12));
day("varsha.8.26", "+ fortune: Good comes.", all(SOFT_IN(2), SOFT_IN(12), not(any(HARD_IN(2), HARD_IN(12)))));
const lowMoon = all(is((y) => !y.k.waxing, "The Moon is waning", ["Mo"]), inH("Mo", 1, 8), hardOn("Mo"));
day("varsha.8.27", "death- longevity health rivals: Danger of death, or else illness, capture by foes and fear of weapons.", lowMoon);
day("varsha.8.28", "illness- rivals health: Fear of weapons or of a foe.", all(inH("Mo", 6, 8), joined("Ma", "Mo")));
day("varsha.8.28", "illness- travel health: A fall from a mount, and great pain in the body.", HARD_IN(4));
day("varsha.8.29", "+ rivals gains: One wins at dice.", SOFT_IN(7));
day("varsha.8.29", "+ wealth mind: Comfort through money.", SOFT_IN(2));
day("varsha.8.29", "+ character fortune wealth fame: Duty, fortune, money, honour from the ruler and fame.", SOFT_IN(9));
(["~ travel: A journey, or a stay away from home.", "- wealth: Money is lost.", "death- longevity: Fear of death.", "+ rivals: Victory.", "+ mind: Pleasure and laughter.", "+ marriage: Love.", "+ mind: Comfort.", "- mind rivals: Sleep, and quarrel.", "illness- health: Pain in the body.", "- mind: Fear.", "illness- health wealth: Fever, and loss.", "+ mind: Comfort."]).forEach((text, i) => day(i < 5 ? "varsha.8.32" : "varsha.8.33", text, about("Mo", (y) => Math.min(11, Math.floor(y.k.deg("Mo") / 2.5)) === i, (y) => `is in the state called ${moonState(y.k.c)}, the ${ORDINAL[i + 1]} twelfth of ${y.k.signName(y.k.sign("Mo"))}`)));

// ---------------------------------------------------------------- Sanjna Tantra 4: what the sahams give
const Z = "saham" as const;
/** Its own lord or a soft planet with it or looking at it; a hard planet, or the lord of the 8th, likewise. */
const kindly = (id: string) => any(touch(SL(id), SAHAM(id)), softOn(SAHAM(id))), harsh = (id: string) => any(hardOn(SAHAM(id)), touch(L(8), SAHAM(id)));
const fine = (id: string) => all(kindly(id), not(harsh(id))), foul = (id: string) => all(harsh(id), not(kindly(id))), mingled = (id: string) => all(kindly(id), harsh(id));
const SUBJECTS: [id: string, topics: string, words: string][] = [["vidya", "learning", "Learning"], ["mitra", "family", "Friends"], ["bhratri", "siblings", "Brothers and sisters"], ["pitri", "father", "The father"], ["matri", "mother", "The mother"], ["raja", "work", "Rule and rank"], ["karma", "work", "Work"], ["bandhu", "family", "Kin"], ["paradesha", "travel", "Travel abroad"], ["vanik", "work wealth", "Trade"], ["shraddha", "character", "Faith"], ["priti", "family mind", "Affection"], ["bala", "health", "Strength"], ["shaurya", "self", "Courage"]];
for (const [id, topics, words] of SUBJECTS) {
  add("sanjna.4.28", Z, `+ ${topics}: ${words}: this grows in the year.`, all(kindly(id), strong(SL(id)), not(harsh(id))));
  add("sanjna.4.28", Z, `~ ${topics}: ${words}: nothing much comes of this in the year.`, all(not(kindly(id)), weak(SL(id)), not(harsh(id)), is((y) => !!y.sahams[id], (y) => `${SAHAM(id).title(y)} is touched neither by its lord nor by a soft planet`)));
  add("sanjna.4.29", Z, `- ${topics}: ${words}: this is spoiled, even where it was promised.`, foul(id));
}
const PU = SAHAM("punya");
add("sanjna.4.31", Z, "+ character wealth: Duty is kept and money comes.", all(strong(SL("punya")), fine("punya")));
add("sanjna.4.31", Z, "- character wealth: Duty and money suffer.", all(weak(SL("punya")), foul("punya")));
add("sanjna.4.32", Z, "- character fortune fame: Duty, fortune and fame are lost.", sahamIn("punya", ...BAD));
add("sanjna.4.32", Z, "+ fortune character: Comfort, duty and the like come at the year's end.", all(sahamIn("punya", ...BAD), any(gaze(SL("punya"), PU), softLook(PU))));
add("sanjna.4.33", Z, "~ fortune: The first half of the year is hard, and the second good.", all(withHard(PU), softLook(PU)));
add("sanjna.4.33", Z, "~ fortune: The first half of the year is good, and the second hard.", all(withSoft(PU), hardLook(PU)));
add("sanjna.4.34", Z, "+ fortune: The year is good.", all(sahamStrong("punya"), fine("punya")));
add("sanjna.4.35", Z, "- character wealth mind: Duty, money and comfort are lost.", all(is((y) => BAD.includes(y.bornSahams.punya.house), (y) => `the Punya saham of birth is in house ${y.bornSahams.punya.house}`), any(hardOn(PU), burnt(SL("punya")))));
add("sanjna.4.37", Z, "+ work rivals: Work succeeds, with victory.", any(fine("karyasiddhi"), all(applySoft(SL("karyasiddhi")), not(harsh("karyasiddhi")))));
add("sanjna.4.37", Z, "~ work rivals: Victory comes with hardship.", mingled("karyasiddhi"));
add("sanjna.4.38", Z, "death- longevity rivals: Danger of death in a quarrel.", all(mingled("kali"), applyHard(SL("kali"))));
add("sanjna.4.38", Z, "+ rivals: Victory in a quarrel.", fine("kali"));
add("sanjna.4.38", Z, "- rivals mind: Strife and pain.", mingled("kali"));
add("sanjna.4.39", Z, "+ marriage: Marriage comes.", any(fine("vivaha"), all(applySoft(SL("vivaha")), not(harsh("vivaha")))));
add("sanjna.4.39", Z, "~ marriage: Marriage comes with hardship.", mingled("vivaha"));
add("sanjna.4.39", Z, "- marriage: No marriage this year.", all(hardOn(VIV), touch(L(8), VIV)));
add("sanjna.4.40", Z, "- fame: The good name is lost, and ill fame comes.", all(inH(SL("yashas"), 8), hardOn(SL("yashas"))));
add("sanjna.4.40", Z, "- fame family: The family's good name is lost.", all(inH(SL("yashas"), 8), burnt(SL("yashas"))));
add("sanjna.4.41", Z, "+ fame character rivals: Fame, duty, victory, and vehicles and weapons gained.", all(sahamStrong("yashas"), any(softOn(SAHAM("yashas")), applySoft(SL("yashas")))));
add("sanjna.4.41", Z, "- fame wealth: Fame and money are lost.", partHard(SL("yashas")));
add("sanjna.4.42", Z, "+ gains wealth: The money, clothes and vehicles one longed for.", all(not(sahamIn("asha", ...BAD)), not(inH(SL("asha"), ...BAD)), fine("asha")));
add("sanjna.4.42", Z, "- mind gains: Hopes end in great grief.", foul("asha"));
const sickLord = all(any(hardOn(SL("roga")), isHard(SL("roga"))), not(softOn(SL("roga")), "No soft planet joins or looks at it within its orb"));
add("sanjna.4.43", Z, "illness- health: Illness.", sickLord);
add("sanjna.4.43", Z, "death- longevity: Danger of death.", apply(SL("roga"), L(8)));
add("sanjna.4.43", Z, "illness- health: Very hard illness.", all(sickLord, ruined(SL("roga"))));
add("sanjna.4.44", Z, "+ health: No illness.", all(fine("roga"), strong(SL("roga")), not(inH(SL("roga"), ...BAD))));
add("sanjna.4.44", Z, "illness~ health: Some illness.", mingled("roga"));
add("sanjna.4.45", Z, "+ wealth mind: Money and comfort.", fine("artha"));
add("sanjna.4.45", Z, "- wealth: Money is lost.", foul("artha"));
add("sanjna.4.45", Z, "~ wealth: Loss first, and gain later.", all(hardOn(SAHAM("artha")), applySoft(SL("artha"))));
add("sanjna.4.45", Z, "~ wealth: Gain first, and loss later.", all(softOn(SAHAM("artha")), applyHard(SL("artha"))));
add("sanjna.4.46", Z, "- rivals wealth: Fear of a foe, and thieves take money.", hardFoe(SAHAM("artha")));
add("sanjna.4.46", Z, "+ wealth fame family: Money, honour, fame and comfort through friends.", softFriend(SAHAM("artha")));
add("sanjna.4.47", Z, "+ children: A child, and comfort from children.", fine("putra"));
add("sanjna.4.47", Z, "~ children: Grief over a child first, and comfort later.", all(hardOn(SAHAM("putra")), applySoft(SL("putra"))));
add("sanjna.4.48", Z, "loss- children: Loss of a child.", all(weak(SL("putra")), any(hardOn(SAHAM("putra")), partHard(SL("putra")))));
add("sanjna.4.48", Z, "+ children: A child is gained.", all(same(SL("putra"), B(5)), softFriend(SAHAM("putra"))));
add("sanjna.4.49", Z, "+ father wealth fame: Money from the father, clothes, honour and comfort.", fine("pitri"));
add("sanjna.4.49", Z, "death- father: Danger to the father's life.", all(weak(SL("pitri")), inH(SL("pitri"), 8), partHard(SL("pitri"))));
add("sanjna.4.49", Z, "death- father travel: Danger to the father's life, away from home.", all(weak(SL("pitri")), inH(SL("pitri"), 8), partHard(SL("pitri")), inKind(SL("pitri"), [0, 3, 6, 9], "movable")));
add("sanjna.4.50", Z, "illness~ father: The father is ill first, and well later.", all(hardOn(SAHAM("pitri")), applySoft(SL("pitri"))));
add("sanjna.4.50", Z, "+ father work fame: Honour from the ruler, and fame.", all(strong(SL("pitri")), kindly("pitri")));
add("sanjna.4.51", Z, "+ work: No confinement.", fine("bandhana"));
add("sanjna.4.51", Z, "loss- work: Danger of confinement.", foul("bandhana"));
add("sanjna.4.51", Z, "loss- work: Confinement is certain.", all(foul("bandhana"), applyHard(SL("bandhana"))));
add("sanjna.4.52", Z, "+ work fame wealth: Honour from the ruler, fame and clothes.", fine("gaurava"));
add("sanjna.4.52", Z, "- work fame: A post is lost.", foul("gaurava"));
add("sanjna.4.53", Z, "- wealth fame: Money and honour are lost first.", all(mingled("gaurava"), applyHard(SL("gaurava"))));
add("sanjna.4.53", Z, "+ mind travel: Comfort and vehicles come at the end.", all(mingled("gaurava"), applySoft(SL("gaurava"))));
add("sanjna.4.54", Z, "+ work wealth home: Gold, horses, elephants and land.", each([L(10), SL("karma")], (w) => all(applySoft(w), not(hardOn(w)))));
add("sanjna.4.54", Z, "- work: Work goes badly.", each([L(10), SL("karma")], (w) => all(hardOn(w), not(softOn(w)))));
add("sanjna.4.55", Z, "- work: Work in hand fails.", each([L(10), SL("karma")], (w) => any(burnt(w), retro(w))));
add("sanjna.4.55", Z, "- work: Work fails altogether.", all(each([L(10), SL("karma")], (w) => any(burnt(w), retro(w))), any(...[L(10), SL("karma")].map((w) => touch("Sa", w)))));
add("sanjna.4.55", Z, "loss- work: Rule and work are lost.", each([SL("raja"), SL("karma")], partHard));
for (const [id, topics, good, bad] of [["shatru", "rivals", "Foes are weak this year.", "Foes are strong this year."], ["daridra", "wealth", "Want stays away.", "Want comes."], ["mrityu", "longevity", "Danger to life passes.", "Danger to life."]] as const) {
  const warn = id === "mrityu" ? "death" : "";
  add("sanjna.4.62", Z, `${warn}+ ${topics}: ${good}`, all(weak(SL(id)), foul(id)));
  add("sanjna.4.62", Z, `${warn}- ${topics}: ${bad}`, all(strong(SL(id)), fine(id)));
}

// ---------------------------------------------------------------- the list, and how to ask it
export const YEAR_RULES: readonly YearRule[] = RULE_LIST.map(marked);
/** The rules that hold for a year, each with its reason. A rule tied to a period is told for every year, and only for the running period when the moment is known. Empty when the birth time is not known. */
export function consultYear(y: Year, kinds?: readonly YearRule["kind"][]): YearSaid[] {
  if (!y.applies) return [];
  const out: YearSaid[] = [];
  for (const rule of YEAR_RULES) { if (unsaid(rule)) continue;
    if ((kinds && !kinds.includes(rule.kind)) || (rule.period && y.running && y.running.lord !== rule.period)) continue;
    const reason = rule.when(y);
    if (reason) out.push({ rule, reason });
  }
  return out;
}

/*
 * Left out, with the reason.
 * Method, arithmetic, definitions, examples: Varsha 1.1-12, 1.42-44, 2.1-2, 2.31, 4.13, 5.49 (the sign a planet held at birth is its place, and serves if strong; used through the 5th and 6th houses), 5.64, 7.1, 8.1-6, 8.14-17, 8.30-31; Sanjna 4.1-27, 4.30, 4.36 (the sahams of illness, foes, strife and death are read the other way round), 4.56-61 (names and measures, in deep/tajika.ts and deep/sahams.ts).
 * Acts of love, or words that demean women: Varsha 5.55 second half, 5.63 second half (where the editions also disagree), 5.67 second half, 5.70 first half, 6.36 one phrase, 8.24. A daughter told as a misfortune: 6.12 one phrase.
 * Not read with confidence: Varsha 1.39 (a planet's hadda at birth and in the year), 5.59 (Mercury and Ketu with the Sun, or with Mars; lasting illness). Two closing verses of the 8th house stand only in some editions and are not told.
 * Says nothing by itself: Varsha 8.25, "mixed when mixed". The closing chapter on hunts, meals and dreams is not taken in.
 *
 * Told, but the reading is open.
 * 2.16: one edition has money won through courage in the 12th, two have work that fails for all one's courage; the two are followed. 2.34: many ills are named and any one of them is enough, so it holds in most years.
 * 2.30-32: Rahu's mouth is taken as the degrees he has still to cross, his back as those he has crossed, his tail as the 7th sign from him. 5.14: the first half is read from one edition. 5.56: the loss of a limb is read as two editions have it, with Jupiter in the 8th as well.
 * 2.33: said of any planet strong or weak at birth and in the year; held here to the Muntha's lord, whose chapter it is. 5.90-91 and 5.109: the planet must hold an office at birth, and in 5.90-91 this year as well.
 * 5.95: two editions tell of two yogas, the year's lord with Mars in the 8th and the Moon (with Mars, as one has it) in the 6th, 8th or 12th; a third makes one of them. The two are followed. 5.108: Mars "in his own place" is taken as his own sign, in the 9th.
 * 5.97 and 5.135: part of the verse is worn and read from a second edition. 5.130: Mars in the 10th with Saturn; one edition prints the Moon. 5.131: Saturn; one edition has the Moon.
 * 6.9 and its fellows: a lord with almost no strength in a good house is told as giving half its good, not as a whole step better. 8.7-10: the navamsa of a house is that of the ascendant's own degree carried to the house.
 * 1.14: the lord of the year is picked for its strength, so the whole result holds in most years and the weak one in a few out of a thousand.
 */
