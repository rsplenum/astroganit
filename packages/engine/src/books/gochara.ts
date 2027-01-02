/**
 * Phaladeepika, chapter 26: what the moving planets bring, and the verses of chapters 20, 23 and 24 that set a period or the points from eight places against the moving sky. `at` is chapter.verse of our library edition (library/phala.json).
 *
 * Houses are counted from the sign of the birth Moon (26.1). Which houses are good and what blocks them (26.2-8), the third of a sign in which each planet gives its result (26.25), strength and weakness in passing (26.31-32) and the stars planets kick (26.42-47) are worked out in
 * deep/transit.ts; the seven-line wheel and the Sarvatobhadra (26.48) in deep/wheels.ts. Here stand the results themselves, in full, and the limbs, stars and periods.
 * A tone is that of the verse, not of the list of good houses: 26.17 gives Mercury good results in the 2nd, 4th, 6th, 8th, 10th and 11th only, and so on. Ketu follows Rahu (26.2).
 */
import { mod, sep } from "../angle.ts";
import { BURN } from "../deep/search.ts";
import { aspects } from "../chart.ts";
import { GOCHARA, latta, star28, type Sides } from "../deep/transit.ts";
import { across } from "../deep/wheels.ts";
import { houseFrom, nakOf, signOf } from "../zodiac.ts";
import { binduSet, type BinduSet, type Giver } from "../deep/bindus.ts";
import { EXALT, GRAHAS, LORDS, SEVEN, type Graha, type Kit } from "./kit.ts";
import type { Grave, Topic } from "./rule.ts";

type Tone = "good" | "hard" | "mixed";
/** What a verse says, without the place it speaks of. */
export interface Told { at: string; tone: Tone; grave?: Grave; topics: Topic[]; says: string }
export interface TransitRule { at: string; planet: Graha; house: number; tone: Tone; grave?: Grave; topics: Topic[]; says: string }

const TONES: Record<string, Tone> = { "+": "good", "-": "hard", "~": "mixed" };
/** "- mind: Grief. || illness- health: Fever." One piece for each subject, each with its tone, its subjects and, where it needs one, its warning. */
const tell = (at: string, text: string): Told[] => text.split(" || ").map((x) => {
  const m = /^(death|illness|loss|conduct|birth|women)?([-+~]) ([a-z ]+): (.+)$/.exec(x.trim()); if (!m) throw new Error(`gochara ${at}: ${x}`);
  return { at, tone: TONES[m[2]], ...(m[1] ? { grave: m[1] as Grave } : {}), topics: m[3].split(" ") as Topic[], says: m[4] };
});

// ---------------------------------------------------------------- the twelve houses from the birth Moon
const over = (planet: Graha, lines: [at: string, text: string][]): TransitRule[] => lines.flatMap(([at, text], i) => tell(at, text).map(({ at: v, ...t }) => ({ at: v, planet, house: i + 1, ...t })));
const NODE: [string, string][] = [
  ["26.24", "illness- health: The body wastes, or illness comes."], ["26.24", "- wealth: Money is lost."], ["26.24", "+ fortune mind: Comfort."], ["26.24", "- mind: Sorrow."], ["26.24", "- wealth: Money is lost."], ["26.24", "+ fortune mind: Comfort."],
  ["26.24", "- mind: Comfort is lost."], ["26.24", "death- longevity: Danger to life."], ["26.24", "- fortune: Loss."], ["26.24", "+ gains: Gain."], ["26.24", "+ fortune: Good fortune."], ["26.24", "- wealth: Spending."],
];
/** What each planet brings as it passes each house from the birth Moon: 26.9 to 26.24. */
export const TRANSITS: TransitRule[] = [
  ...over("Su", [
    ["26.9", "- wealth mind travel: Weariness, loss of means, a quick temper, and a tiring journey. || illness- health: Illness."],
    ["26.9", "- wealth mind: Money slips away; there is no comfort, one is deceived, and one turns stubborn."],
    ["26.9", "+ work wealth rivals: A post is gained, with much money, joy and good health, and foes are beaten."],
    ["26.9", "illness- health: Illness. || - marriage home: Again and again something stands in the way of pleasure."],
    ["26.10", "- mind: The mind is unsettled. || illness- health mind: Illness comes often, with confusion."],
    ["26.10", "+ health rivals mind: Illness ends, foes are worn down, and grief and confusion are wiped away."],
    ["26.10", "- travel fame: A tiring journey, and a humbled state. || illness- health: Trouble of the belly and the bowel."],
    ["26.10", "- rivals mind: Quarrel, fear of the ruler, and heat. || illness- health: Illness and fright."],
    ["26.11", "- mind family: Mishap, a low state and separation; what the mind sets out to do is held back."],
    ["26.11", "+ work: A great and hard work is carried through."],
    ["26.11", "+ work fame wealth health: Position, honour and riches, and illness ends."],
    ["26.11", "- wealth family: Hardship, loss of money, and friends who turn to foes. || illness- health: Fever."],
  ]),
  ...over("Mo", [
    ["26.12", "+ fortune: Good fortune dawns."], ["26.12", "- wealth: Money is lost."], ["26.12", "+ rivals: Victory."], ["26.12", "- mind: Fear."], ["26.12", "- mind: Grief."], ["26.12", "+ health: Freedom from illness."],
    ["26.12", "+ mind fortune: Comforts."], ["26.12", "- fortune: Something unwanted happens."], ["26.12", "illness- health: Illness."], ["26.12", "+ fortune gains: What one wished for is done."], ["26.12", "+ mind gains: Joy."], ["26.12", "- wealth: Spending."],
  ]),
  ...over("Ma", [
    ["26.13", "- mind family: Grief within, and parting from one's own people. || illness- health: Illness of blood, bile and heat."],
    ["26.13", "- mind wealth family: Fear, faults of speech, and loss of money."],
    ["26.13", "+ rivals wealth mind: Victory, gold ornaments and great joy."],
    ["26.13", "- work home family: A fall from one's place, and sorrow through kin. || illness- health: Illness of the belly."],
    ["26.14", "- mind children family: Improper thoughts, pain on account of a child, and quarrels with one's own. || illness- health: Fever."],
    ["26.14", "+ rivals health wealth: Strife with foes ends and illness is calmed; then victory, money, and all work goes one's way."],
    ["26.15", "- marriage: Quarrels with the partner. || illness- health: Illness of the eyes and the belly."],
    ["26.15", "- wealth fame: Money and honour are gone. || illness- health: Fever, and wounds that bleed."],
    ["26.15", "- wealth fame: Humbled by loss of money and the like. || illness- health: Slow of step, with a weak and wasting body."],
    ["26.16", "- work character: Bad ways, or work that is hindered; weariness."],
    ["26.16", "+ wealth health home: Goods, health and fields increase."],
    ["26.16", "- wealth: Goods are lost. || illness- health: Pain from illness of heat and the like."],
  ]),
  ...over("Me", [
    ["26.17", "- wealth: Money is lost."], ["26.17", "+ wealth fortune: Riches."], ["26.17", "- rivals mind: Fear of foes."], ["26.17", "+ wealth: Money comes."], ["26.17", "- marriage children: Quarrels with partner and children."], ["26.17", "+ rivals: Victory."],
    ["26.17", "- rivals: Opposition."], ["26.17", "+ children wealth: Children and money are gained."], ["26.17", "- work: A hindrance."], ["26.17", "+ fortune mind: Every comfort."], ["26.17", "+ health fortune: One thrives."], ["26.17", "- fame mind: Fear of defeat and insult."],
  ]),
  ...over("Ju", [
    ["26.18", "- travel wealth rivals: One leaves one's country, loses money, and meets with enmity."],
    ["26.18", "+ wealth family: Money is gained, the family is happy, and one's word bears fruit."],
    ["26.18", "- work family: Loss of position, parting from a dear one, and work held up. || illness- health: Illness."],
    ["26.18", "- family home mind: Sorrows that come through kin, a low state, and danger from cattle."],
    ["26.19", "+ children work: A child is born, good people gather, and the ruler is kind."],
    ["26.19", "- rivals family: Foes give trouble, and so do one's own kin. || illness- health: Illness."],
    ["26.19", "+ travel marriage children: A journey for a glad purpose, happiness with the partner, and a child."],
    ["26.19", "- travel fortune wealth: Hardship on the road, mishap, loss, and distress over money."],
    ["26.20", "+ fortune: Good fortune of every kind."],
    ["26.20", "- wealth work children: Money, position, children and the like suffer."],
    ["26.20", "+ children work fame: Children, position, honour and the like are gained."],
    ["26.20", "- mind wealth: Sorrow, and fear over property."],
  ]),
  ...over("Ve", [
    ["26.21", "+ fortune mind: Every pleasure of the senses."], ["26.21", "+ wealth: Money is made."], ["26.21", "+ wealth fortune: Riches and rank."], ["26.21", "+ family home mind: Comfort grows, and so do friends."], ["26.21", "+ children: A child is gained."], ["26.21", "- fortune: Mishap."],
    ["26.21", "- marriage: The partner has trouble."], ["26.21", "+ wealth: Riches."], ["26.21", "+ mind: Comfort."], ["26.21", "- rivals: Quarrel."], ["26.21", "+ mind: Freedom from fear."], ["26.21", "+ wealth: Money is gained."],
  ]),
  ...over("Sa", [
    ["26.22", "illness- health: Illness. || death- family: Funeral rites must be done."],
    ["26.22", "loss- wealth children: Loss touches money and children."],
    ["26.22", "+ work wealth: A place, servants and money are gained."],
    ["26.22", "loss- marriage family wealth: Loss touches partner, kin and money."],
    ["26.22", "loss- wealth children mind: Wealth, children and clear thought slip away."],
    ["26.22", "+ fortune mind: Every comfort."],
    ["26.22", "- travel mind: Travel and fear. || illness- marriage: The partner is ill."],
    ["26.22", "loss- children family wealth: Loss touches one's children, cattle, friends and money. || illness- health: Pain from illness."],
    ["26.23", "- wealth fortune mind: Want, good works hindered, and lasting sorrow. || death- father: One who is like a father is lost."],
    ["26.23", "- work fame: One takes up bad work, and honour is broken. || illness- health: Or else illness."],
    ["26.23", "+ wealth fame mind: Comforts, riches of many kinds, and the highest fame."],
    ["26.23", "- work wealth rivals: Weariness from useless work, and money taken by foes. || illness- marriage children: Illness of partner and children."],
  ]),
  ...over("Ra", NODE), ...over("Ke", NODE),
];
/** The worst houses: 26.33 for four planets in the 12th, 8th and 1st, and 26.34 for the one house where each is at its worst. They come on top of the lines above. */
export const WORST_HOUSES: TransitRule[] = [
  ...(["Sa", "Su", "Ma", "Ju"] as Graha[]).flatMap((planet) => [12, 8, 1].flatMap((house) => tell("26.33", "death- longevity: Life itself is in doubt. || - work wealth: A fall from one's place, and money wasted.").map((t) => ({ planet, house, ...t })))),
  ...([["Mo", 8], ["Ma", 7], ["Ra", 9], ["Ve", 6], ["Ju", 3], ["Su", 5], ["Sa", 1], ["Me", 4]] as [Graha, number][]).flatMap(([planet, house]) => tell("26.34", "- fame wealth: Here above all, honour and money are lost. || death- longevity: Here above all there is danger of death.").map((t) => ({ planet, house, ...t }))),
];

// ---------------------------------------------------------------- the stars laid on the limbs (26.35-40)
/** A run of stars on one limb. Counted from the birth star to the planet's, or for Saturn and the nodes from the planet's star to the birth star; the first star is 1. */
export interface LimbRule extends Told { planet: Graha; from: number; to: number; limb: string; count: "from birth star" | "from planet" }
const limbs = (at: string, planets: Graha[], count: LimbRule["count"], rows: [limb: string, stars: number, text: string][]): LimbRule[] => planets.flatMap((planet) => { let n = 0; return rows.flatMap(([limb, stars, text]) => { const from = n + 1; n += stars; return tell(at, text).map((t) => ({ planet, from, to: n, limb, count, ...t })); }); });
const B = "from birth star" as const;
export const LIMBS: LimbRule[] = [
  ...limbs("26.35", ["Su"], B, [["mouth", 1, "loss- fortune: Ruin."], ["head", 4, "+ wealth: Riches."], ["chest", 4, "+ rivals: Victory."], ["right hand", 4, "+ wealth: Money."], ["feet", 6, "- wealth: Want."], ["left hand", 4, "illness- health: The body is in pain."], ["eyes", 2, "+ gains: Gain."], ["private parts", 2, "death- longevity: Danger of death."]]),
  ...limbs("26.36", ["Mo"], B, [["mouth", 2, "- mind: Great fear."], ["head", 4, "+ fortune: Safety."], ["back", 2, "+ rivals: Victory over foes."], ["eyes", 2, "+ wealth: Money."], ["heart", 5, "+ mind: Ease within."], ["left hand", 3, "- rivals: Opposition."], ["feet", 6, "~ travel: Living in another country."], ["right hand", 3, "+ wealth gains: Money is gained."]]),
  ...limbs("26.37", ["Ma"], B, [["mouth", 2, "death- longevity: Danger of death."], ["feet", 6, "- rivals: Strife."], ["chest", 3, "+ rivals: Victory."], ["left hand", 4, "- wealth: Want."], ["head", 2, "+ gains: Gain."], ["face", 4, "- mind: Great fear."], ["right hand", 4, "+ fortune: Safety."], ["eyes", 2, "~ travel: Going to another country."]]),
  ...limbs("26.38", ["Ju", "Ve", "Me"], B, [["head", 3, "- mind: Grief."], ["mouth", 3, "+ gains: Gain."], ["hands", 6, "- fortune: Something harmful."], ["belly", 5, "+ wealth: A heap of money."], ["private parts", 2, "loss- fortune: Ruin."], ["feet", 8, "+ fame work: A firm and honoured place."]]),
  ...limbs("26.40", ["Sa", "Ra", "Ke"], "from planet", [["mouth", 1, "- mind: Sorrow."], ["right hand", 4, "+ mind: Comfort."], ["right foot", 3, "~ travel: Travel."], ["left foot", 3, "loss- fortune: Ruin."], ["left hand", 4, "+ gains: Gain."], ["belly", 5, "+ mind: One enjoys what is one's own."], ["head", 3, "+ mind: Comfort."], ["eyes", 2, "+ mind: Ease."], ["back", 2, "death- longevity: Danger of death."]]),
];

// ---------------------------------------------------------------- stars counted from the birth star
/** 26.26-27: the Sun's star strikes the star across the seven-line wheel (28 stars, Abhijit among them). Three stars matter: the birth star, the 19th and the 10th from it. */
export const STRUCK_STARS: (Told & { star: number; by: "Sun" | "Sun with a hard planet" | "another hard planet" | "a gentle planet" })[] = [
  ...tell("26.26", "death- longevity: Danger to life.").map((t) => ({ star: 1, by: "Sun" as const, ...t })), ...tell("26.26", "- mind: Fear.").map((t) => ({ star: 19, by: "Sun" as const, ...t })), ...tell("26.26", "- wealth: Money is lost.").map((t) => ({ star: 10, by: "Sun" as const, ...t })),
  ...[1, 19, 10].flatMap((star) => [...tell("26.26", "death- longevity: Danger of death, for the Sun has a hard planet with him.").map((t) => ({ star, by: "Sun with a hard planet" as const, ...t })), ...tell("26.27", "death- longevity: Danger of death.").map((t) => ({ star, by: "another hard planet" as const, ...t })), ...tell("26.27", "~ longevity: No danger to life, for the planet is gentle.").map((t) => ({ star, by: "a gentle planet" as const, ...t }))]),
];
/** 26.28: a planet standing in the 19th, 10th, 3rd, 1st, 23rd, 5th or 7th star from the birth star. */
export const HARD_STARS: { stars: Record<number, string>; hard: Told; gentle: Told } = {
  stars: { 1: "birth star", 3: "star of mishap", 5: "opposing star", 7: "star of the blow", 10: "star of work", 19: "star of conception", 23: "star of undoing" },
  hard: tell("26.28", "death- longevity: A hard planet here brings danger of death.")[0], gentle: tell("26.28", "- work: A gentle planet here spoils the work in hand.")[0],
};
/** 26.29: the birth star, the 10th and the 19th, when one of these falls on them. */
export const THREE_BIRTHS: { stars: number[]; on: string[]; told: Told } = { stars: [1, 10, 19], on: ["the day the Sun enters a sign", "a planet's entry into a sign", "an eclipse", "a war of planets", "a falling meteor", "a strange event in nature"], told: tell("26.29", "death- longevity mind: Sorrow comes, even that of a death.")[0] };
/** What bends a passing result: who looks at the planet, and what the other verses add. */
export const BENDS: (Told & { when: "bad, seen by a gentle planet" | "good, seen by a hard planet" | "seen by its own foe" | "its sign has more points than blanks" | "two or more kicks on the birth star" })[] = [
  { when: "bad, seen by a gentle planet", ...tell("26.30", "+ fortune: The bad result comes to nothing, for a gentle planet looks at it.")[0] }, { when: "good, seen by a hard planet", ...tell("26.30", "- fortune: The good result comes to nothing, for a hard planet looks at it.")[0] },
  { when: "seen by its own foe", ...tell("26.30", "~ fortune: Good or bad, the result comes to nothing, for its own foe looks at it.")[0] }, { when: "its sign has more points than blanks", ...tell("26.41", "+ fortune: Good comes even in the 6th, 8th or 12th, for the sign is rich in points.")[0] },
  { when: "two or more kicks on the birth star", ...tell("26.47", "- fortune: Several planets kick the birth star at once: the harm is doubled or trebled.")[0] },
];

// ---------------------------------------------------------------- points and passing planets (23 and 24)
/** 23.11: what a planet brings while it passes a sign where its own row holds so many points, from none to eight. */
export const BY_POINTS: Told[] = ["death- longevity: No point at all: danger of death.", "loss- fortune: One point: ruin.", "- wealth: Two points: spending.", "- mind: Three points: fear.", "- mind: Four points: alarm.", "+ wealth: Five points: money, and what one aims at.", "+ marriage: Six points: joy with a partner.", "+ wealth fortune: Seven points: riches.", "+ work fame: Eight points: power and rule."].map((x) => tell("23.11", x)[0]);
/** 23.20 and 24.39-40: a planet passing a sign by the sum of all rows. */
export const BY_SUM: { over: Told; under: Told; works: Told } = { over: tell("23.20", "+ fortune: The sign has more than 28 points in all: passing planets do good.")[0], under: tell("23.20", "- fortune: The sign has fewer than 28 points in all: passing planets bring trouble.")[0], works: tell("24.40", "+ fortune work: Begin good works while planets pass the richest signs, the 6th, 8th and 12th left out.")[0] };

// ---------------------------------------------------------------- a period against the moving sky (20.34-38, 59-62)
/** The moving sky: sidereal places, and who is going backward. */
export interface Sky { lon: Sides; retro?: Graha[] }
const at = (s: Sky, g: Graha) => signOf(s.lon[g]), lost = (s: Sky, g: Graha) => { const b = BURN[g]; return !!b && g !== "Su" && sep(s.lon[g], s.lon.Su) < b[s.retro?.includes(g) ? 1 : 0]; };
/** How a sign suits a planet, by natural friendship: the book's own rule (4.10). */
const suits = (k: Kit, g: Graha, sign: number): "top" | "own" | "friend" | "even" | "foe" | "fall" => (EXALT[g][0] === sign ? "top" : EXALT[g][0] === (sign + 6) % 12 ? "fall" : LORDS[sign] === g ? "own" : (["foe", "even", "friend"] as const)[k.friend(g, LORDS[sign]) + 1]);
const HOUSE = ["body and standing", "money and family", "brothers, sisters and courage", "home, mother and comfort", "children and judgement", "foes and debts", "marriage", "length of life", "fortune, father and good works", "work and honour", "gains", "spending"];
const nth = (n: number) => `${n}${n > 10 && n < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
/** One verse on a running period, tested against the chart, the lord of the period and the sky. */
export interface PeriodTransit extends Told { when: (k: Kit, lord: Graha, s: Sky) => string | null }
const during = (v: string, text: string, when: PeriodTransit["when"]): PeriodTransit[] => tell(v, text).map((t) => ({ ...t, when }));
const MOON_GOOD = [3, 5, 6, 7, 9, 10, 11];
const moonSuits = (k: Kit, l: Graha, s: Sky) => { const m = suits(k, l, at(s, "Mo")), h = houseFrom(at(s, "Mo"), k.sign(l)); return m === "top" ? `the Moon passes the sign where ${k.name(l)} is exalted` : m === "friend" ? `the Moon passes a sign whose lord is a friend of ${k.name(l)}` : MOON_GOOD.includes(h) ? `the Moon passes the ${nth(h)} from ${k.name(l)}` : null; };
const moonHouse = (k: Kit, s: Sky) => { const h = houseFrom(at(s, "Mo"), k.sign("As")); return `house ${h} of the birth chart: ${HOUSE[h - 1]}`; };
const inFavour = (k: Kit, l: Graha, s: Sky, who: Graha) => { const m = suits(k, l, at(s, who)); return m === "top" || m === "own" ? `${k.name(who)} passes ${k.signName(at(s, who))}, ${k.name(l)}'s ${m === "top" ? "sign of exaltation" : "own sign"}` : null; };
/** `lord` is the planet whose period, or part of one, is running. */
export const PERIOD_TRANSITS: PeriodTransit[] = [
  ...during("20.34", "+ fortune: The lord of the period passes a sign that suits it: the house it passes grows.", (k, l, s) => (["top", "friend", "own"].includes(suits(k, l, at(s, l))) && !lost(s, l) && k.able(l) ? `${k.name(l)}, strong at birth, passes ${k.signName(at(s, l))}, house ${houseFrom(at(s, l), k.sign("As"))}: ${HOUSE[houseFrom(at(s, l), k.sign("As")) - 1]}` : null)),
  ...during("20.35", "loss- fortune: The lord of the period, weak at birth, is weak again: the house it passes is ruined.", (k, l, s) => (k.unable(l) && (lost(s, l) || ["fall", "foe"].includes(suits(k, l, at(s, l)))) ? `${k.name(l)}, weak at birth, passes ${k.signName(at(s, l))}, house ${houseFrom(at(s, l), k.sign("As"))}: ${HOUSE[houseFrom(at(s, l), k.sign("As")) - 1]}` : null)),
  ...during("20.36", "+ fortune: These days are good: the Moon passes a place that suits the lord of the period.", (k, l, s) => moonSuits(k, l, s)),
  ...during("20.36", "- fortune: These days are hard: the Moon passes no place that suits the lord of the period.", (k, l, s) => (moonSuits(k, l, s) ? null : `the Moon passes the ${nth(houseFrom(at(s, "Mo"), k.sign(l)))} from ${k.name(l)}`)),
  ...during("20.37", "- mind: The lord of the period passes its fall or a foe's sign, or is lost in the Sun's light: distress.", (k, l, s) => (lost(s, l) ? `${k.name(l)} is lost in the Sun's light` : ["fall", "foe"].includes(suits(k, l, at(s, l))) && !s.retro?.includes(l) ? `${k.name(l)} passes ${k.signName(at(s, l))}` : null)),
  ...during("20.37", "+ mind: The lord of the period passes its own sign or its exaltation, or moves backward: comfort.", (k, l, s) => (lost(s, l) ? null : ["top", "own"].includes(suits(k, l, at(s, l))) ? `${k.name(l)} passes ${k.signName(at(s, l))}` : s.retro?.includes(l) && l !== "Ra" && l !== "Ke" ? `${k.name(l)} is moving backward` : null)),
  ...during("20.38", "+ fortune: If this period promises good, it ripens now, while the Sun passes the lord's own sign or its exaltation.", (k, l, s) => (l === "Su" ? null : inFavour(k, l, s, "Su"))),
  ...during("20.38", "+ fortune: If this period promises good, it ripens now, while Jupiter passes the lord's own sign or its exaltation.", (k, l, s) => (l === "Ju" ? null : inFavour(k, l, s, "Ju"))),
  ...during("20.38", "- fortune: If this period promises ill, it ripens now, while the Sun passes the lord's fall or a foe's sign.", (k, l, s) => (l !== "Su" && ["fall", "foe"].includes(suits(k, l, at(s, "Su"))) ? `the Sun passes ${k.signName(at(s, "Su"))}, ${suits(k, l, at(s, "Su")) === "fall" ? `where ${k.name(l)} falls` : `whose lord is a foe of ${k.name(l)}`}` : null)),
  ...during("20.59", "+ fortune: The period does good while its lord passes the ascendant, or the 3rd, 6th, 10th or 11th from it.", (k, l, s) => { const h = houseFrom(at(s, l), k.sign("As")); return [1, 3, 6, 10, 11].includes(h) ? `${k.name(l)} passes house ${h}` : null; }),
  ...during("20.59", "+ fortune: The period does good while a friend of its lord, or a gentle planet, passes the ascendant.", (k, l, s) => { const g = GRAHAS.filter((x) => x !== l && at(s, x) === k.sign("As") && (k.soft(x) || k.friend(l, x) === 1)); return g.length ? `${k.names(g)} in ${k.signName(k.sign("As"))}, the ascendant` : null; }),
  ...during("20.62", "+ fortune: The Moon, well placed from the lord of the period, helps the house she passes.", (k, l, s) => { const m = moonSuits(k, l, s); return m && `${m}, ${moonHouse(k, s)}`; }),
  ...during("20.62", "- fortune: The Moon, ill placed from the lord of the period, harms the house she passes.", (k, l, s) => (moonSuits(k, l, s) ? null : moonHouse(k, s))),
];

// ---------------------------------------------------------------- all of it at one moment
export interface SkySaid extends Told { planet: Graha; because: string }
const sets = new WeakMap<object, BinduSet>();
/** Points by the book's own table, as in phala-periods.ts. */
const points = (k: Kit) => { let s = sets.get(k.c); if (!s) sets.set(k.c, (s = binduSet(k.c, { table: "prasnamarga", trikona: "phaladeepika" }))); return s; };
/** The count from one star to another, the first being 1. */
const countTo = (from: number, to: number) => mod(to - from, 27) + 1;
/** Every verse of this file that holds for a birth chart under a given sky. `lords` are the planets whose periods are running. */
export function consultSky(k: Kit, s: Sky, lords: Graha[] = []): SkySaid[] {
  const out: SkySaid[] = [], put = (t: Told, planet: Graha, because: string) => out.push({ at: t.at, tone: t.tone, ...(t.grave ? { grave: t.grave } : {}), topics: t.topics, says: t.says, planet, because });
  const birth = k.star("Mo"), star = (g: Graha) => nakOf(s.lon[g]).index, hard = (g: Graha) => ["Su", "Ma", "Sa", "Ra", "Ke"].includes(g), set = points(k);
  for (const g of GRAHAS) {
    const house = houseFrom(at(s, g), k.sign("Mo")), n = countTo(birth, star(g)), back = countTo(star(g), birth);
    for (const t of [...TRANSITS, ...WORST_HOUSES]) if (t.planet === g && t.house === house) put(t, g, `${k.name(g)} passes ${k.signName(at(s, g))}, the ${nth(house)} from the birth Moon`);
    for (const t of LIMBS) { const c = t.count === "from planet" ? back : n; if (t.planet === g && c >= t.from && c <= t.to) put(t, g, `${t.count === "from planet" ? `the birth star is the ${nth(c)} from ${k.name(g)}'s star` : `${k.name(g)} is in the ${nth(c)} star from the birth star`}: the ${t.limb}`); }
    if (HARD_STARS.stars[n]) put(hard(g) ? HARD_STARS.hard : HARD_STARS.gentle, g, `${k.name(g)} is in the ${nth(n)} star from the birth star, the ${HARD_STARS.stars[n]}`);
    const far = across(star28(s.lon[g])), friends = GRAHAS.filter((x) => x !== g && hard(x) && star(x) === star(g));
    for (const t of STRUCK_STARS) if (mod(birth + t.star - 1, 27) === far && t.by === (g === "Su" ? (friends.length ? "Sun with a hard planet" : "Sun") : hard(g) ? "another hard planet" : "a gentle planet")) put(t, g, `${k.name(g)} strikes the ${t.star === 1 ? "birth star" : `${nth(t.star)} star from the birth star`} across the seven-line wheel`);
    if (SEVEN.includes(g)) { const p = set.rows[g as Giver].points[at(s, g)]; put(BY_POINTS[p], g, `${k.name(g)} passes ${k.signName(at(s, g))}, where it has ${p} point${p === 1 ? "" : "s"}`); if (p > 4 && [6, 8, 12].includes(house)) put(BENDS[3], g, `${k.name(g)} is in the ${nth(house)} from the birth Moon, with ${p} points there`); }
    // 26.30: looks of the moving planets on one another.
    const good = GOCHARA.phaladeepika[g].some(([h]) => h === house), by = GRAHAS.filter((x) => x !== g && aspects(x).includes(houseFrom(at(s, g), at(s, x)))), kind = by.filter((x) => !hard(x)), harsh = by.filter(hard), foes = by.filter((x) => k.friend(g, x) === -1);
    const where = `${k.name(g)} is in the ${nth(house)} from the birth Moon, a ${good ? "good" : "bad"} house for it`, look = (x: Graha[]) => `${k.names(x)} look${x.length > 1 ? "" : "s"} at it`;
    if (!good && kind.length) put(BENDS[0], g, `${where}; ${look(kind)}`); if (good && harsh.length) put(BENDS[1], g, `${where}; ${look(harsh)}`); if (foes.length) put(BENDS[2], g, `${where}; ${look(foes)}`);
    const sum = set.sarva[at(s, g)]; if (sum !== 28) put(sum > 28 ? BY_SUM.over : BY_SUM.under, g, `${k.name(g)} passes ${k.signName(at(s, g))}, which has ${sum} points in all`);
  }
  const kicks = latta(k.c, s.lon).filter((x) => x.kicks === birth).map((x) => x.graha); if (kicks.length > 1) put(BENDS[4], kicks[0], `${k.names(kicks)} kick the birth star`);
  for (const l of lords) for (const t of PERIOD_TRANSITS) { const why = t.when(k, l, s); if (why) put(t, l, why); }
  return out;
}
/*
 * Left out: 26.1-8, 25, 31-32, 42-46 and 48, which deep/transit.ts and deep/wheels.ts hold already; 26.49-50, on worship. 23.13 and 20.60 only say that a passing planet gives the results of the house it holds.
 * Doubtful readings. 26.9, second house: the library has "names of five"; the printed editions read "deceit". 26.10, fifth house: "money" is unsettled in the library, "the mind" in the printed editions, followed here. 26.12: the word for the fourth house is lost in the library; "fear" is from the printed editions.
 * 26.39-40: the Sanskrit counts "from the star that Saturn holds", as the Narapati Jayacharya does; the printed English counts from the birth star. The Sanskrit is followed. "Right" and "left" for the hands as in the printed editions.
 * 20.59 may speak of the chart cast for the start of a period, as the like verse of the Brihat Jataka does; the printed editions read it of passing planets, and so does this file. 23.14-15 (signs rich in points, counted from the planet that stands for the matter) give no separate result.
 */
