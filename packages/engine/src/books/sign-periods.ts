/**
 * What the period of a sign brings, whichever count by signs is used (Chara, Sthira, Narayana and the rest): Brihat Parashara Hora 50. Houses are counted from the sign whose period runs. `at` is chapter.verse of our library edition.
 * The results that need the sky at the start or end of a period (50.17, 36-39, 43-50) and the ladder of a planet's own condition (50.73-89, which speaks of planets' periods) are not here.
 */
import { GRAHAS, LORDS, mod, ORDINAL, type Graha, type Kit } from "./kit.ts";
import { tell, type Told } from "./tell.ts";

export interface SignSaid extends Told { because: string }
/** Signs ruled by Venus, Mercury, the Moon and Jupiter. */
const SOFT = [1, 2, 3, 5, 6, 8, 11];
/** 50.20: for the movable signs, the sign that hinders them. */
const HINDER: Record<number, number> = { 0: 10, 3: 1, 6: 4, 9: 7 };
type Find = (k: Kit, s: number) => string | null;
interface Rule { at: string; told: Told[]; find: Find; /** Speaks of sub-periods only. */ sub?: true }

const list = (k: Kit, s: number, houses: number[], fits: (g: Graha) => boolean): string | null => {
  const got = houses.flatMap((h) => { const g = k.in(h, s, GRAHAS).filter(fits); return g.length ? [`${k.names(g)} in ${k.signName(s + h - 1)}, ${h === 1 ? "the sign itself" : `the ${ORDINAL[h]} from it`}`] : []; });
  return got.length ? got.join("; ") : null;
};
const soft = (...h: number[]): Find => (k, s) => list(k, s, h, (g) => k.soft(g)), hard = (...h: number[]): Find => (k, s) => list(k, s, h, (g) => k.hard(g)), one = (g: Graha[], ...h: number[]): Find => (k, s) => list(k, s, h, (x) => g.includes(x));
const both = (a: Find, b: Find): Find => (k, s) => { const x = a(k, s), y = b(k, s); return x && y ? (x === y ? x : `${x}; ${y}`) : null; }, no = (a: Find): Find => (k, s) => (a(k, s) ? null : "yes");
const gentle: Find = (k, s) => (SOFT.includes(mod(s, 12)) ? `${k.signName(s)} is a gentle planet's sign` : null), harsh: Find = (k, s) => (SOFT.includes(mod(s, 12)) ? null : `${k.signName(s)} is a hard planet's sign`);
/** Joined, leaving out the bare "yes" of what is absent. */
const all = (...f: Find[]): Find => (k, s) => { const got = f.map((x) => x(k, s)); return got.every(Boolean) ? [...new Set(got.filter((x) => x !== "yes"))].join("; ") : null; };
const R = (at: string, text: string, find: Find, sub?: true): Rule => ({ at: `50.${at}`, told: tell(`50.${at}`, text), find, ...(sub ? { sub } : {}) });
const lordAt = (k: Kit, s: number) => LORDS[mod(s, 12)];

export const SIGN_RULES: Rule[] = [
  R("4", "- mind: The period brings sorrow.", hard(5, 8, 9)),
  R("5", "+ rivals: Victory.", all(hard(3, 6), no(soft(3, 6)))), R("5", "- rivals: Defeat.", all(soft(3, 6), no(hard(3, 6)))),
  R("6", "+ gains: There is sure gain.", one([...GRAHAS], 11)),
  R("7", "+ fortune: The period is good.", all(gentle, soft(1), no(hard(1)))), R("7", "~ fortune: First good, then ill.", all(gentle, hard(1), no(soft(1)))),
  R("8", "~ fortune: First comfort, then ill.", all(harsh, soft(1), no(hard(1)))), R("8", "- mind: Hardship through the whole period.", all(harsh, hard(1), no(soft(1)))),
  R("10", "~ fortune: First hardship, then happiness, without doubt.", all(gentle, soft(1), hard(1))),
  R("10", "+ fortune: The sign alone promises good.", all(gentle, no(one([...GRAHAS], 1)))), R("10", "- fortune: The sign alone promises little good.", all(harsh, no(one([...GRAHAS], 1)))),
  R("11", "+ work rivals: The ruler's favour, and sure success.", all(soft(2, 5), no(hard(2, 5)))), R("11", "- fortune: The period does not go well.", all(hard(2, 5), no(soft(2, 5)))),
  R("12", "+ mind: Comfort.", all(soft(4), no(hard(4)))), R("12", "+ health: Good health.", all(soft(8), no(hard(8)))), R("12", "+ fortune mind: Duty grows, and happiness comes from elders.", all(soft(9), no(hard(9)))),
  R("16", "+ gains rivals: Gain, and victory over foes.", soft(1, 4, 7, 10)),
  R("18", "+ fortune: A gentle planet in the sign or just behind it makes the period good.", soft(1, 12)),
  R("21", "loss- mind: Great sorrow, restraint, misfortune or illness.", (k, s) => { const h = HINDER[mod(s, 12)], g = lordAt(k, s), a = k.inSign(k.sign(g)).filter((x) => x !== g && k.hard(x)), b = h === undefined ? [] : k.inSign(h).filter((x) => k.hard(x)); const why = [a.length ? `${k.names(a)} with ${k.name(g)}, lord of the sign, in ${k.signName(k.sign(g))}` : "", b.length ? `${k.names(b)} in ${k.signName(h)}, the sign that hinders it` : ""].filter(Boolean); return why.length ? why.join("; ") : null; }),
  R("22", "+ mind wealth: Comfort, and money comes.", (k, s) => list(k, s, [1], (g) => k.exalted(g) || k.own(g))),
  R("23", "loss- rivals work: Great fear; restraint on setting out, trouble from the ruler, and fear of foes.", (k, s) => one(["Ra"], 6, 8, 12)(k, s) ?? (HINDER[mod(s, 12)] === k.sign("Ra") ? `Rahu in ${k.signName(k.sign("Ra"))}, the sign that hinders it` : null)),
  R("24", "loss- work: A fall, by the ruler's anger, and great fear.", one(["Su", "Ma", "Ra", "Sa"], 1), true),
  R("25", "death- longevity: Fear of death.", (k, s) => list(k, s, [1, 5, 9], (g) => k.fallen(g)), true),
  R("27", "+ work children wealth fortune: Charge of a village or town, a child, money, well-being, great good luck, and high command.", (k, s) => list(k, s, [1, 5, 9], (g) => k.exalted(g)), true),
  R("28", "+ wealth children fortune: Money, a happy event in the family, and a child.", (k, s) => { const g = lordAt(k, s); return g !== "Ju" && SOFT.includes(k.sign(g)) && k.sees("Ju", g) ? `${k.name(g)}, lord of the sign, is in ${k.signName(k.sign(g))}, a gentle sign, and Jupiter looks at it` : null; }),
  R("34", "+ fortune: Even a hard sign does good between two gentle planets.", all(soft(2), soft(12), harsh)),
  R("41", "loss- wealth: Fortune turns round: money and grain are lost. || illness- health: Fear of illness.", (k, s) => list(k, s, [1, 5, 9], (g) => k.fallen(g)) ?? (k.fallen(lordAt(k, s)) ? `${k.name(lordAt(k, s))}, lord of the sign, is fallen` : null)),
  R("51", "- work: The ruler's anger, for certain.", (k, s) => (k.in(12, s).includes("Mo") && k.in(12, s).includes("Ve") ? `The Moon and Venus in ${k.signName(s + 11)}, the twelfth from it` : null)),
  R("51", "illness- health: Harm by fire, and great pain.", (k, s) => (k.in(12, s).includes("Ma") && k.in(12, s).includes("Ke") ? `Mars and Ketu in ${k.signName(s + 11)}, the twelfth from it` : null)),
  R("52", "+ work wealth: They give a kingdom.", (k, s) => (k.in(2, s).includes("Mo") && k.in(2, s).includes("Ve") ? `The Moon and Venus in ${k.signName(s + 1)}, the second from it` : null)),
  R("58", "- wealth: Money is spent and lost.", one([...GRAHAS], 12)), R("58", "- fortune: One's own good is lost.", hard(1, 5, 9)),
  R("59", "loss- children father mind: Loss or pain through a child, trouble for the father, and great burning of mind.", hard(5, 9)),
  R("60", "- children wealth travel: Trouble through children, money lost, wandering abroad, toil, and fear at every step.", one(["Ra", "Ke"], 1, 5, 9)),
  R("61", "illness- health rivals: Again and again trouble from illness, foes and the ruler.", (k, s) => list(k, s, [6, 8], (g) => k.hard(g) || k.fallen(g))),
  R("62", "loss- home: Land, house or fields are lost.", hard(4)), R("62", "loss- home wealth: Cattle are lost, and the house burns through carelessness.", one(["Ma"], 4)),
  R("63", "illness- health: Pain at the heart.", one(["Sa"], 4)), R("63", "- work: The ruler's anger.", one(["Su"], 4)), R("63", "loss- wealth: All one has is taken. || illness- health: Danger from poison and thieves.", one(["Ra"], 4)),
  R("64", "+ travel release: Journeys to holy places.", one(["Ra"], 10)),
  R("65", "+ learning wealth fortune work fame: Learning, money, duty, good works, a good name and manly success.", soft(9, 10, 11)),
  R("66", "+ children marriage fame: Child and partner are gained, and the ruler does great honour.", (k, s) => list(k, s, [5, 6, 7], (g) => k.exalted(g) || k.soft(g))),
  R("68", "+ fortune: Well-being, riches of every kind, and worship.", (k, s) => one(["Ju", "Ve"], 1)(k, s) ?? (k.sign(lordAt(k, s + 8)) === mod(s, 12) ? `${k.name(lordAt(k, s + 8))}, lord of the ninth from it, stands in it` : null)),
  R("69", "+ home travel wealth: Vehicles, a village, and many more cattle.", (k, s) => list(k, s, [4], (g) => k.exalted(g) || (k.soft(g) && k.own(g)))),
  R("69", "+ gains: Gain, with plenty of grain and things to drink.", one(["Mo"], 4)), R("70", "+ wealth: A hoard is found, or gems are gathered.", (k, s) => (k.in(4, s).includes("Mo") && k.light > 0.9 ? `The Moon, nearly full, in ${k.signName(s + 3)}, the fourth from it` : null)),
  R("70", "+ mind: Music, song and drums go before one.", one(["Ve"], 4)), R("71", "+ travel fame: A litter to ride in, and that of gold.", one(["Ju"], 4)),
];
/** Every verse that holds for the period of a sign (0 = Aries); for a sub-period, the verses on those too. */
export function signPeriod(k: Kit, sign: number, sub = false): SignSaid[] {
  return SIGN_RULES.flatMap((r) => { if (r.sub && !sub) return []; const because = r.find(k, mod(sign, 12)); return because ? r.told.map((t) => ({ ...t, because })) : []; });
}
/*
 * Readings. 50.10 on an empty sign, and 50.22 on a sign without an exalted or own planet ("no comfort, and the period bears no fruit"), pull the same way; the first is told. 50.13-16 on the running sign and its pair (paka and bhoga) repeat these houses from two places; 51.9-12 explains the pair for the trine count only.
 * 50.18 is read as the twelfth, the sign just passed. 50.57 may mean the lord in its own sign or in the second from it, so it is left out. 50.66-67 (six lords in six houses) gives each house its own success and is left to the houses. 50.29-32 lists foes' signs, 50.33-35 compares a planet's periods.
 */
