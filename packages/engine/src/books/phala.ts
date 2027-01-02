/**
 * Phaladeepika of Mantreswara. Rules are numbered as in our library edition, whose chapters follow the printed editions of 1937 and 1950.
 * This book's own conventions, used throughout: natural friendship alone decides a friend's or foe's sign (4.10), the ascendant is as strong as its lord (4.6),
 * a planet lost in the Sun's light is weak even in its exaltation, and one that is bright and retrograde is strong even in its fall (4.4).
 */
import { DUSTHANA, EXALT, GRAHAS, KENDRA, LORDS, ORDINAL, PANAPHARA, SEVEN, SIGNS, TRIKONA, UPACHAYA, mod, yes, type Graha, type Kit, type Reason } from "./kit.ts";
import type { BookId, BookRule, Grave, Kind, Topic } from "./rule.ts";

// ---------------------------------------------------------------- how a page of rules is written down
export type When = (k: Kit) => Reason | null;
export type Extra = { name?: string; lords?: Graha[] };
const TONE = { "+": "good", "-": "hard", "~": "mixed" } as const;
const HOME: Record<Grave, Topic[]> = { death: ["longevity"], illness: ["health"], loss: ["family"], conduct: ["character"], birth: ["family"], women: ["marriage"] };
/**
 * Collects the rules of one book. A line is `put(verse, topics, text, when)`. The text opens with its tone (+ good, - hard, ~ mixed) and may hold several
 * statements parted by "||"; one that an ordinary report leaves out opens with its reason: "+ Rich and well known. || death+ Lives long. || loss-[children] Loses a child."
 * Where a verse gives several rules they are lettered in order.
 */
export function scribe(book: BookId) {
  const out: BookRule[] = [];
  let kind: Kind = "yoga";
  const put = (at: string, topics: string, text: string, when: When, extra: Extra = {}) => {
    for (const part of text.split("||")) {
      const m = /^\s*(death|illness|loss|conduct|birth|women)?([+\-~])(?:\[([a-z ]+)\])?\s+(.+?)\s*$/s.exec(part);
      if (!m) throw new Error(`${book}.${at}: cannot read "${part}"`);
      const grave = m[1] as Grave | undefined, t = m[3] ?? (grave ? "" : topics);
      out.push({ id: "", at, kind, ...(extra.name ? { name: extra.name } : {}), topics: t ? (t.split(" ") as Topic[]) : HOME[grave!], tone: TONE[m[2] as "+"], ...(grave ? { grave } : {}), says: m[4], ...(extra.lords ? { lords: extra.lords } : {}), when });
    }
  };
  const letter = (i: number) => (i < 26 ? "" : String.fromCharCode(96 + Math.floor(i / 26))) + String.fromCharCode(97 + (i % 26));
  const done = (): BookRule[] => {
    const all = new Map<string, number>(), seen = new Map<string, number>();
    for (const r of out) all.set(r.at, (all.get(r.at) ?? 0) + 1);
    return out.map((r) => { const i = seen.get(r.at) ?? 0; seen.set(r.at, i + 1); return { ...r, id: `${book}.${r.at}${all.get(r.at)! > 1 ? letter(i) : ""}` }; });
  };
  return { put, done, /** From here on, rules are of this kind. */ as: (x: Kind) => { kind = x; } };
}
/** Holds when `test` does; the evidence is where the planets stand. */
export const iff = (test: (k: Kit) => boolean, ...by: Graha[]): When => (k) => (test(k) ? yes(by, ...by.map((g) => k.put(g))) : null);
/** A planet in a house. */
export const inHouse = (g: Graha, h: number, and: (k: Kit) => boolean = () => true): When => (k) => (k.h(g) === h && and(k) ? yes([g], k.put(g)) : null);
const list = (k: Kit, g: Graha[]) => g.map((x) => k.put(x));
export const th = (n: number) => `${n}${n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th"}`;

// ---------------------------------------------------------------- this book's own words
const FIVE: Graha[] = ["Ma", "Me", "Ju", "Ve", "Sa"], KINDLY: Graha[] = ["Me", "Ju", "Ve"], FIERCE: Graha[] = ["Su", "Ma", "Sa"], GOOD_HOUSE = [1, 2, 3, 4, 5, 7, 9, 10, 11];
/** In a friend's or a foe's sign by nature alone (4.10). */
const pal = (k: Kit, g: Graha) => !k.own(g) && k.friend(g, k.host(g)) === 1, foe = (k: Kit, g: Graha) => !k.own(g) && k.friend(g, k.host(g)) === -1;
const high = (k: Kit, g: Graha) => k.exalted(g) || k.own(g);
const well = (k: Kit, g: Graha) => high(k, g) || pal(k, g);
/** Near enough to the full Moon for the texts to call her full. */
const full = (k: Kit) => k.gap("Su", "Mo") >= 150;
const moon = (k: Kit) => `the Moon is ${Math.round(k.light * 100)} parts in 100 lit`;
/** The ascendant, the Moon or the Sun, whichever is strongest; the ascendant is as strong as its lord (4.6). */
const reference = (k: Kit, among: ("As" | "Mo" | "Su")[]) => { const g = k.strongest(among.map((x) => (x === "As" ? k.lord(1) : x))); return g === k.lord(1) ? "As" : (g as "Mo" | "Su"); };
const where = (k: Kit, x: "As" | Graha) => (x === "As" ? "the ascendant" : `the ${k.name(x)}`).replace("the the", "the").replace("the Jupiter", "Jupiter");
/** In an angle from the ascendant or from the Moon; says which. */
const angled = (k: Kit, g: Graha) => (k.kendra(g) ? `${k.name(g)} is in an angle (house ${k.h(g)})` : g !== "Mo" && k.kendra(g, "Mo") ? `${k.name(g)} is in an angle from the Moon (house ${k.h(g, "Mo")})` : "");
const DIG: Partial<Record<Graha, number>> = { Su: 10, Ma: 10, Mo: 4, Ve: 4, Me: 1, Ju: 1, Sa: 7 };
const poised = (k: Kit, among = SEVEN) => among.filter((g) => k.h(g) === DIG[g]);

const { put, done, as } = scribe("phala");

// ================================================================ 4. strength
as("yoga");
put("4.4", "self work", "+ A planet that is bright and moving backward is strong, even in its fall or a foe's sign.", (k) => { const g = FIVE.filter((x) => k.retro(x) && !k.combust(x) && (k.fallen(x) || foe(k, x))); return g.length ? yes(g, ...g.map((x) => `${k.put(x)}, retrograde and clear of the Sun`)) : null; });
put("4.4", "self work", "- A planet lost in the Sun's light is weak, even in its exaltation, its own or a friend's sign.", (k) => { const g = SEVEN.filter((x) => k.combust(x) && well(k, x)); return g.length ? yes(g, ...g.map((x) => `${k.put(x)}, within the Sun's glare`)) : null; });
put("4.6", "self fortune", "+ The ascendant is exceedingly strong when its lord stands in the third, sixth, tenth or eleventh.", (k) => (UPACHAYA.includes(k.h(k.lord(1))) ? yes([k.lord(1)], k.putLord(1)) : null));
put("4.6", "self fortune", "+ The ascendant is strong when its lord, Jupiter or Mercury holds or sees it, or Venus joins it, and no other planet does.", (k) => {
  const ok = [k.lord(1), "Ju", "Me"] as Graha[], all = k.touching("As", GRAHAS.filter((g) => g !== "Ra" && g !== "Ke")), on = k.in(1);
  return all.length && all.every((g) => ok.includes(g) || (g === "Ve" && on.includes("Ve"))) && !on.includes("Ra") && !on.includes("Ke") ? yes(all, ...all.map((g) => `${k.name(g)} ${on.includes(g) ? "is in" : "looks at"} the ascendant`)) : null;
});
// 4.12-19. The Moon's sixty acts, twelve states and thirty-six moods: how far she has crossed her star at birth, in sixtieths, twelfths and thirty-sixths.
as("star");
const ACTS = `13 conduct- one fallen from his place|13 + one practising austerity|13 conduct- one who runs after others' partners|13 conduct- a gambler|13 + one riding a great elephant|13 + one seated on a throne|13 + a ruler of men|13 + one who destroys his enemies|13 + a commander|13 + a person of merit
13 death- one without life|13 death- one beheaded|13 illness- one wounded in hands and feet|13 loss- a captive|13 loss- one who is ruined|13 + a king|13 + one reciting the Vedas|13 ~ one asleep|13 + one of good conduct|13 + one who does his duty
14 + one of a good line|14 + one who has found a treasure|14 + one of a learned family|14 + one skilled in explaining|14 + one who kills his foes|14 illness- a sick person|14 - one beaten by enemies|14 - one who has left his own country|14 - a servant|14 - one who has lost his money
14 ~ one who sits in the royal court|14 + a wise counsellor|14 ~ one who holds another's land|14 + one in the company of his wife|14 - one frightened by an elephant|14 - one afraid of battle|14 - one full of fear|14 - one in hiding|14 + one who gives food|14 death- one fallen into the fire
15 - one pained by hunger|15 + one eating his meal|15 - one who wanders|15 ~ one eating meat|15 illness- one wounded by a weapon|15 + one being married|15 + one with a ball in hand|15 ~ one amused by dice|15 + a king|15 - one who sorrows
15 ~ one lying in bed|15 + one served by his enemies|15 + one among friends|15 + one given to yoga|15 + one joined with his wife|15 + one eating sweet food|15 + one drinking milk|15 + one doing good deeds|15 + one at ease in himself|15 + one who sits in happiness`;
const STATES = `16 - Leaves home and place.|16 + Is a friend of an honoured king.|16 - Falls into service under others.|16 death- Is in danger of life.|16 + Holds power over land.|16 + Keeps to the virtues proper to the family.|16 illness- Falls ill.|16 + Sits in assembly.|16 - Lives in fear.|16 - Suffers hunger.|16 + Marries a young partner.|16 + Enjoys a beautiful bed and sweet food.`;
const MOODS = `17 illness- headache|17 + gladness|17 + offering at a sacrifice|17 + living in comfort|17 illness- eye trouble|17 + happiness|17 + play with young women|17 illness- high fever|17 + gold ornaments|17 - shedding tears|17 death- swallowing poison|17 + love-making|17 illness- belly trouble
18 + play, laughter and painting|18 - anger|18 + dancing|18 + a meal rich in ghee|18 ~ sleep|18 + giving|18 illness- toothache|18 - quarrel|18 ~ setting out on a journey|18 illness-[mind] madness|18 ~ swimming|18 - opposition
19 + bathing at will|19 - hunger|19 - fear|19 + gain of learning|19 ~ doing as one likes|19 + good company|19 - fighting|19 + good works|19 conduct- sinful ways|19 conduct- cruel deeds|19 + great joy`;
const crossed = (k: Kit) => (k.lon("Mo") * 27) / 360 % 1;
([[ACTS, "The Moon's act at birth is that of ", 60], [STATES, "", 12], [MOODS, "The Moon's mood at birth is ", 36]] as const).forEach(([text, lead, parts]) => text.split(/[|\n]/).forEach((line, i) => {
  const [, v, mark, what] = /^(\d+) (\S+) (.+)$/.exec(line)!;
  put(`4.${v}`, "self mind", `${mark} ${lead}${what}${lead ? "." : ""}`, (k) => (Math.floor(crossed(k) * parts + 1e-9) === i ? yes(["Mo"], `The Moon has crossed ${Math.round(crossed(k) * 100)} parts in 100 of her star: part ${i + 1} of ${parts}`) : null));
}));

// ================================================================ 5. livelihood
as("yoga");
([["Su", "the father"], ["Mo", "the mother"], ["Ma", "an opponent"], ["Me", "a friend"], ["Ju", "a brother"], ["Ve", "a woman"], ["Sa", "a servant"]] as [Graha, string][]).forEach(([g, who]) =>
  put("5.1", "wealth work", `+ Money comes through ${who}.`, (k) => { const from = reference(k, ["As", "Mo"]); return k.h(g, from) === 10 ? yes([g], `${k.name(g)} is tenth from ${where(k, from)}, the stronger of the ascendant and the Moon`) : null; }));
as("division");
const living = (k: Kit) => { const from = reference(k, ["Su", "As", "Mo"]) as "As" | Graha, lord = k.lord(10, from), sign = k.nav(lord); return { from, lord, sign, by: LORDS[sign] }; };
const livingWhy = (k: Kit) => { const x = living(k); return `Tenth lord from ${where(k, x.from)}, ${k.name(x.lord)}, is in the navamsa of ${k.signName(x.sign)}, ruled by ${k.name(x.by)}`; };
([["Su", 2, "fruit trees, sacred formulas, trickery, gambling and untruth, wool, medicine, metalwork, or the service of a ruler or a person of rank"],
  ["Mo", 3, "buying and selling what water yields, farming, cattle, pilgrimage, the patronage of a woman, or the cloth trade"],
  ["Ma", 4, "metals, fighting, cooking, land, gold, harm done to others, weapons, daring, the company of rough people, spying or theft"],
  ["Me", 5, "poetry, study of scripture, writing and clerical work, clever means, astrology, reciting the Vedas for others, or the priest's office"],
  ["Ju", 6, "the support of priests and temples, a ruler's favour, the study of old histories, scripture and philosophy, religious teaching, or moneylending"],
  ["Ve", 7, "women, cattle, buffaloes, elephants and horses, music and dance, silver, perfume, milk, ornaments, fine cloth, a king's company, or poetry"],
  ["Sa", 8, "roots and fruit, bodily labour, servants, rogues and low people's money, coarse grain, carrying loads, base means, craft in wood, or the work of execution"]] as [Graha, number, string][]).forEach(([g, v, how]) =>
  put(`5.${v}`, "work wealth", `~ Lives by ${how}.`, (k) => (living(k).by === g ? yes([living(k).lord, g], livingWhy(k)) : null)));
put("5.9", "wealth work", "+ Money comes without effort.", (k) => (k.able(living(k).by) ? yes([living(k).by], livingWhy(k), `${k.put(living(k).by)} is strong`) : null));
put("5.9", "wealth work", "- The livelihood yields little.", (k) => (k.unable(living(k).by) ? yes([living(k).by], livingWhy(k), `${k.put(living(k).by)} is weak`) : null));
put("5.9", "wealth work", "+ Earns in the home country.", (k) => { const { sign, by, lord } = living(k); return k.touch(by, sign) || k.sign(by) === sign || sign % 3 === 1 ? yes([lord, by], livingWhy(k), sign % 3 === 1 ? `${k.signName(sign)} is a fixed sign` : `${k.name(by)} holds or sees its own sign ${k.signName(sign)}`) : null; });
put("5.9", "wealth work travel", "~ Earns in a foreign country.", (k) => { const { sign, by, lord } = living(k), others = k.touching(sign).filter((g) => g !== by); return sign % 3 !== 1 && k.sign(by) !== sign && !k.sees(by, sign) && others.length ? yes([lord, ...others], livingWhy(k), `${k.names(others)} hold or see ${k.signName(sign)}, and its lord does not`) : null; });

// ================================================================ 6. yogas
as("yoga");
const GREAT: [Graha, string, string, string][] = [
  ["Ma", "Ruchaka", "6.2", "~ Wins wealth by daring, is brave, strong and proud, defeats enemies, is known for merit, leads an army and is always victorious."],
  ["Me", "Bhadra", "6.2", "+ Sharp of mind, clean, praised by the learned, a ruler of great wealth who speaks well in assemblies. || death+ Lives long."],
  ["Ju", "Hamsa", "6.3", "+ A ruler whom good people praise; hands and feet bear the marks of conch, lotus, fish and goad; handsome, eats fine food, lives rightly."],
  ["Ve", "Malavya", "6.3", "+ Strong of limb, steady, rich, blessed in partner, children and fortune, prospers, eats well, has good vehicles and fame, learned and serene."],
  ["Sa", "Shasha", "6.4", "~ Praised by all, with good servants, strong, head of a village or a ruler, and happy. || conduct- Of bad conduct; takes others' partners and others' money."],
];
const greatFrom = (k: Kit, g: Graha) => (high(k, g) ? (["As", "Mo"] as const).filter((x) => x !== g && k.kendra(g, x)) : []);
for (const [g, name, at, text] of GREAT) put(at, "self fame work", text, (k) => { const from = greatFrom(k, g); return from.length ? yes([g], ...from.map((x) => `${k.name(g)} in ${k.signName(k.sign(g))}, its ${k.exalted(g) ? "exaltation" : "own sign"}, in house ${k.h(g, x)} from ${where(k, x)}`)) : null; }, { name });
["Fortunate.", "The equal of a king.", "A king.", "A king over kings.", "Greater than an emperor."].forEach((text, i) => put("6.4", "work fame", `+ ${text}`, (k) => { const g = FIVE.filter((x) => greatFrom(k, x).length); return g.length === i + 1 ? yes(g, `${i + 1} of the five great-person combinations: ${g.map((x) => GREAT.find((y) => y[0] === x)![1]).join(", ")}`) : null; }));

const beside = (k: Kit, from: Graha) => ({ next: k.in(2, from, FIVE), back: k.in(12, from, FIVE) });
const sideWhy = (k: Kit, from: Graha) => { const { next, back } = beside(k, from); return [...(next.length ? [`${k.names(next)} second from the ${k.name(from)}`] : []), ...(back.length ? [`${k.names(back)} twelfth from the ${k.name(from)}`] : [])]; };
put("6.6", "wealth mind fame", "+ A ruler or a ruler's equal by self-earned wealth, known for mind, means and name.", (k) => { const { next, back } = beside(k, "Mo"); return next.length && !back.length ? yes(next, ...sideWhy(k, "Mo")) : null; }, { name: "Sunapha" });
put("6.6", "self character fame", "+ Powerful, healthy, well-mannered, famous, happy in all pleasures, well dressed and content.", (k) => { const { next, back } = beside(k, "Mo"); return back.length && !next.length ? yes(back, ...sideWhy(k, "Mo")) : null; }, { name: "Anapha" });
put("6.7", "wealth fortune", "+ Enjoys every pleasure that comes, has wealth and vehicles, gives freely and is served by good attendants.", (k) => { const { next, back } = beside(k, "Mo"); return next.length && back.length ? yes([...next, ...back], ...sideWhy(k, "Mo")) : null; }, { name: "Durudhura" });
const alone = (k: Kit) => { const { next, back } = beside(k, "Mo"); return !next.length && !back.length; };
const rescued = (k: Kit) => [...(k.kendra("Mo") ? [`The Moon is in an angle (house ${k.h("Mo")})`] : []), ...(k.with("Mo", SEVEN).length ? [`${k.names(k.with("Mo", SEVEN))} beside her`] : []), ...[4, 7, 10].flatMap((h) => { const g = k.in(h, "Mo", SEVEN); return g.length ? [`${k.names(g)} in an angle from her (house ${h})`] : []; })];
put("6.7", "wealth fortune mind", "- Obscure, unhappy, poor and a servant to others, even if born to a king. || conduct- Mean and given to wrongdoing.", (k) => (alone(k) && !rescued(k).length ? yes(["Mo"], "No planet but the Sun is beside the Moon, and nothing relieves it") : null), { name: "Kemadruma" });
put("6.5", "fortune mind", "+ Some hold that Kemadruma is undone by the Moon in an angle, by company in her sign, or by planets in the angles from her.", (k) => (alone(k) && rescued(k).length ? yes(["Mo"], "No planet but the Sun is beside the Moon", ...rescued(k)) : null), { name: "Kemadruma cancelled" });

const sunside = (k: Kit, side: "next" | "back" | "both", soft: boolean): Reason | null => {
  const { next, back } = beside(k, "Su"), g = [...next, ...back];
  return (side === "next" ? next.length && !back.length : side === "back" ? back.length && !next.length : next.length && back.length) && g.every((x) => k.soft(x) === soft) ? yes(g, ...sideWhy(k, "Su")) : null;
};
put("6.9", "self character", "+ Fortunate, happy, a store of good qualities, steady, a ruler and just.", (k) => sunside(k, "next", true), { name: "Shubha Veshi" });
put("6.9", "self fame", "+ Well known, liked by all, very fortunate, generous and dear to rulers.", (k) => sunside(k, "back", true), { name: "Shubha Vasi" });
put("6.9", "self fame wealth", "+ Handsome, pleasant of speech, a delight to the world, eloquent, famous and rich.", (k) => sunside(k, "both", true), { name: "Shubha Ubhayachari" });
put("6.10", "self character", "- Without charm and fond of low company. || conduct- Wicked; slanders people unjustly.", (k) => sunside(k, "next", false), { name: "Papa Veshi" });
put("6.10", "character", "conduct- Deceitful, speaks ill of others, keeps bad company and misbehaves while quoting scripture.", (k) => sunside(k, "back", false), { name: "Papa Vasi" });
put("6.10", "mind learning fortune", "- Troubled at heart by ill repute, and without learning, wealth or luck.", (k) => sunside(k, "both", false), { name: "Papa Ubhayachari" });
const ring = (k: Kit) => yes([...k.in(12), ...k.in(2)], `${k.names(k.in(12))} in the twelfth and ${k.names(k.in(2))} in the second`);
put("6.11", "self health wealth", "+ Free of fear, illness and enemies, happy and prosperous. || death+ Lives long.", (k) => (k.cradled("As") ? ring(k) : null), { name: "Shubha Kartari" });
put("6.11", "self wealth", "- Poor, unclean and unhappy. || loss- Without partner or children. || illness- Lacks a limb. || death- Lives a short life.", (k) => (k.hemmed("As") ? ring(k) : null), { name: "Papa Kartari" });
const second = (k: Kit, soft: boolean): Reason | null => { const g = k.in(2); return g.length && g.every((x) => k.soft(x) === soft) && (!soft || !k.seenBy(k.at(2)).some((x) => k.hard(x))) ? yes(g, ...list(k, g), ...(soft ? ["No hard planet looks at the second house"] : [])) : null; };
put("6.13", "wealth mind fame", "+ Self-earned wealth, a good mind and a good name, as in Sunapha.", (k) => second(k, true), { name: "Sushubha" });
put("6.13", "wealth mind fame", "- The reverse of Sunapha: no wealth of one's own earning, no name for sense or means.", (k) => second(k, false), { name: "Ashubha" });
const tenth = (k: Kit): Reason | null => { const a = (["As", "Mo"] as const).filter((x) => { const g = k.in(10, x); return g.length && g.every((y) => k.soft(y)); }); return a.length ? yes(a.flatMap((x) => k.in(10, x)), ...a.map((x) => `Only gentle planets (${k.names(k.in(10, x))}) are tenth from ${where(k, x)}`)) : null; };
put("6.12", "character fame wealth", "+ Well conducted, devout, serene, fortunate, honoured by rulers, mild, speaks with a smile and is rich.", tenth, { name: "Amala" });
put("6.20", "fame wealth children", "+ A ruler, rich, with children, fame and plenty, and a sound sense of policy.", tenth, { name: "Amala" });
const lights = (k: Kit) => [k.odd("As"), k.odd("Su"), k.odd("Mo")];
put("6.15", "fortune fame", "+ For a man: a joy to all eyes, generous, famous, a ruler of spotless name. || death+ For a man: lives eighty years.", (k) => (k.day && lights(k).every(Boolean) ? yes(["Su", "Mo"], "Born by day with the ascendant, the Sun and the Moon in odd signs") : null), { name: "Mahabhagya" });
put("6.15", "fortune marriage children", "+ For a woman: wealthy and fortunate, with sons and grandsons and a good character. || death+ For a woman: her marriage lasts long.", (k) => (!k.day && lights(k).every((x) => !x) ? yes(["Su", "Mo"], "Born by night with the ascendant, the Sun and the Moon in even signs") : null), { name: "Mahabhagya" });
put("6.16", "fame mind rivals", "+ Overcomes enemies like a lion, speaks nobly in assemblies, is forceful, sharp of mind, widely famed and wins by natural authority. || death+ Lives long.", (k) => (k.kendra("Mo", "Ju") ? yes(["Ju", "Mo"], `The Moon is in house ${k.h("Mo", "Ju")} from Jupiter`) : null), { name: "Gaja Kesari" });
put("6.17", "fortune mind", "- Loses fortune and regains it again and again; an ordinary, little-known person with deep and unavoidable sorrow.", (k) => (DUSTHANA.includes(k.h("Mo", "Ju")) && !k.kendra("Mo") ? yes(["Mo", "Ju"], `The Moon is in house ${k.h("Mo", "Ju")} from Jupiter and not in an angle from the ascendant`) : null), { name: "Shakata" });
([["Adhama", KENDRA, "-", "little"], ["Sama", PANAPHARA, "~", "middling"], ["Varishtha", [3, 6, 9, 12], "+", "great"]] as [string, number[], string, string][]).forEach(([name, hs, t, how]) =>
  put("6.18", "wealth fame learning", `${t} Wealth, vehicles, fame, comfort, knowledge, judgement, courtesy, skill, learning and generosity are all ${how}.`, (k) => (hs.includes(k.h("Mo", "Su")) ? yes(["Mo", "Su"], `The Moon is in house ${k.h("Mo", "Su")} from the Sun`) : null), { name }));
put("6.20", "wealth home", "+ Always stays in the comfort of home and has wealth in plenty.", (k) => { const from = (["As", "Mo"] as const).filter((x) => KINDLY.every((g) => k.upachaya(g, x))); return from.length ? yes(KINDLY, `Mercury, Jupiter and Venus are all in growing houses (3, 6, 10, 11) from ${from.map((x) => where(k, x)).join(" and ")}`) : null; }, { name: "Vasumat" });
put("6.20", "fame wealth", "+ Prosperous, honoured by kings, famous, finely dressed, well spoken, the best of people and a lord.", (k) => {
  const m = k.host("Mo"), l = k.lord(1), eye = k.seenBy("As").filter((g) => k.able(g));
  return m !== l && k.joined(m, l) && (k.kendra(m) || k.bond(m, k.host(m)) === 2) && eye.length ? yes([m, l, ...eye], `The Moon-sign lord ${k.name(m)} joins the ascendant lord ${k.name(l)} in house ${k.h(m)}`, `${k.names(eye)}, strong, looks at the ascendant`) : null;
}, { name: "Pushkala" });
/** All seven planets in an unbroken row of five, six or seven houses: the house it starts from and its length. */
const garland = (k: Kit) => { const hs = new Set(SEVEN.map((g) => k.h(g))); if (hs.size < 5) return null; const starts = [...hs].filter((h) => !hs.has(mod(h - 2, 12) + 1)); return starts.length === 1 ? { start: starts[0], size: hs.size } : null; };
const row = (k: Kit, bad: boolean): Reason | null => { const g = garland(k); return g && DUSTHANA.includes(g.start) === bad ? yes([...SEVEN], `The seven planets fill ${g.size} houses in a row, starting from house ${g.start}`) : null; };
put("6.22", "fame children", "+ Holds authority over people, is approved by rulers, enjoys life, gives, does others' work, loves kin, and has good children, a good partner and courage.", (k) => row(k, false), { name: "Shubha Mala" });
put("6.23", "character", "- Takes a wrong road, is unhappy, timid and fond of quarrels, and is disliked by people. || conduct- Kills others, is ungrateful, and disrespects the learned.", (k) => row(k, true), { name: "Ashubha Mala" });
const seated = (k: Kit, g: Graha) => high(k, g) && (k.kendra(g) || k.trikona(g));
put("6.24", "wealth marriage health", "+ Lives in delight with a virtuous wife, free of illness, rich and brilliant, protects dependants, rides fine carriages, pleases the world, is generous and rules.", (k) => { const n = k.lord(9); return seated(k, n) && seated(k, "Ve") ? yes([n, "Ve"], k.putLord(9), k.put("Ve")) : null; }, { name: "Lakshmi" });
put("6.25", "self fame children", "+ Handsome, of a praised family, a friend of rulers, with worthy children, a lotus-like face and victories that others praise.", (k) => (seated(k, "Mo") && k.sees("Ju", "Mo") ? yes(["Mo", "Ju"], k.put("Mo"), `Jupiter looks at her from house ${k.h("Ju")}`) : null), { name: "Gauri" });
put("6.27", "learning mind fame wealth", "+ Wise, master of drama, prose, verse, numbers, poetics and scripture, a fine writer, famed everywhere, very rich, with partner and children, honoured by the best kings.",
  (k) => ((["Ve", "Ju", "Me"] as Graha[]).every((g) => [1, 2, 4, 5, 7, 9, 10].includes(k.h(g))) && well(k, "Ju") && !k.combust("Ju") ? yes(["Ve", "Ju", "Me"], k.put("Ve"), k.put("Ju"), k.put("Me")) : null), { name: "Saraswati" });
const throned = (...pick: (Graha | number)[]): When => (k) => { const g = pick.map((x) => (typeof x === "number" ? k.lord(x) : x)); return g.every((x) => well(k, x) && (k.kendra(x) || k.trikona(x))) ? yes(g, ...pick.map((x) => (typeof x === "number" ? k.putLord(x) : k.put(x)))) : null; };
put("6.29", "release character", "+ A devotee of Shiva, great of soul, strict in vows, helpful to the good, without malice toward other faiths, brilliant and joyful in worship.", throned(1, "Su", "Mo"), { name: "Shrikantha" });
put("6.30", "wealth character marriage", "+ A devotee of Vishnu, prosperous, skilled in pleasant speech, in the company of the good, with a good partner and children, loved by all and very fortunate.", throned("Ve", 9, "Me"), { name: "Shrinatha" });
put("6.31", "release learning wealth", "+ Given to knowledge of the absolute, wise, firm in the Vedic path, with famous pupils, gentle speech, wealth, partner and children, self-controlled and bowed to by rulers. || death+ Lives long.", throned("Ju", 5, "Sa"), { name: "Virinchi" });

const trades = (k: Kit) => { const out: [number, number][] = []; for (let a = 1; a < 12; a++) for (let b = a + 1; b <= 12; b++) if (k.h(k.lord(a)) === b && k.h(k.lord(b)) === a) out.push([a, b]); return out; };
const traded = (ok: (a: number, b: number) => boolean): When => (k) => { const t = trades(k).filter(([a, b]) => ok(a, b)); return t.length ? yes(t.flatMap(([a, b]) => [k.lord(a), k.lord(b)]), ...t.map(([a, b]) => `${k.name(k.lord(a))} and ${k.name(k.lord(b))}, lords of houses ${a} and ${b}, stand in each other's houses`)) : null; };
const bad = (h: number) => DUSTHANA.includes(h);
put("6.33", "rivals work mind", "- Troubled by enemies, harsh of speech, unsteady of mind, and every undertaking is broken off. || conduct- Foolish, slanders others and does wrong.", traded((a, b) => bad(a) || bad(b)), { name: "Dainya" });
put("6.33", "fortune wealth", "~ Strays at one time and is gentle of speech at another; now gains every fortune, now meets poverty and sorrow.", traded((a, b) => (a === 3 || b === 3) && !bad(a) && !bad(b)), { name: "Khala" });
put("6.34", "wealth fortune children", "+ Favoured by fortune, a lord, with fine clothes and gold, much honoured and rewarded by rulers, with vehicles, wealth and children.", traded((a, b) => ![a, b].some((h) => h === 3 || bad(h))), { name: "Maha Parivartana" });

put("6.36", "character fame fortune", "+ Grows steadily, noble, wise, serene, a doer of good, and honoured by people.", (k) => { const a = k.host(k.lord(1)), b = k.host(a); return seated(k, b) ? yes([b], k.putLord(1), `${k.name(a)} rules that sign and stands in ${k.signName(k.sign(a))}; its lord is ${k.put(b)}`) : null; }, { name: "Kahala" });
put("6.36", "wealth fortune work", "+ Lasting wealth and happiness, does work that endures, and rules land.", (k) => { const a = k.host(k.lord(1)); return seated(k, a) ? yes([a], k.putLord(1), `The lord of that sign is ${k.put(a)}`) : null; }, { name: "Parvata" });
put("6.38", "work fame", "+ A ruler who moves with drums, conches, canopy, elephants and horses, is praised by bards and is sought out by great people with gifts.", (k) => { const a = k.lord(9), b = k.lord(10); return a !== b && k.joined(a, b) && !k.dusthana(a) ? yes([a, b], `The ninth and tenth lords, ${k.name(a)} and ${k.name(b)}, are together in house ${k.h(a)}`) : null; }, { name: "Raja" });
put("6.38", "wealth marriage", "+ Full of wealth and pleasures in the company of many beautiful partners.", (k) => {
  const hits = KENDRA.flatMap((a) => [5, 9].flatMap((t) => { const x = k.lord(a), y = k.lord(t); return !(a === 10 && t === 9) && x !== y && k.joined(x, y) && !k.dusthana(x) ? [[a, t, x, y] as const] : []; }));
  return hits.length ? yes(hits.flatMap((h) => [h[2], h[3]]), ...hits.map(([a, t, x, y]) => `${k.name(x)} and ${k.name(y)}, lords of houses ${a} and ${t}, are together in house ${k.h(x)}`)) : null;
}, { name: "Shankha" });
// 6.39 gives these seven only where no earlier pattern stands; it names none of the patterns of shape, so the count alone decides here.
([[7, "40", "Veena", "+ Loves dance and song, and is rich."], [6, "40", "Dama", "+ Generous, a ruler and a helper of others."], [5, "40", "Pasha", "+ Enjoys life, with means, good conduct and kin."], [4, "40", "Kedara", "+ Has wealth, farms and land."],
  [3, "41", "Shula", "- Angry by nature and poor. || conduct- Cruel."], [2, "41", "Yuga", "- Without money. || conduct- Follows no faith."], [1, "41", "Gola", "- Poor, a bad craftsman and idle. || conduct- Does wrong and keeps low company. || death- Lives a short life."]] as [number, string, string, string][]).forEach(([n, v, name, text]) =>
  put(`6.${v}`, "self wealth", text, (k) => (new Set(SEVEN.map((g) => k.sign(g))).size === n ? yes([...SEVEN], `The seven planets occupy ${n} sign${n > 1 ? "s" : ""}`) : null), { name }));
const adhi = (k: Kit): Reason | null => { const from = (["Mo", "As"] as const).filter((x) => KINDLY.every((g) => [6, 7, 8].includes(k.h(g, x)))); return from.length ? yes(KINDLY, `Mercury, Jupiter and Venus are all in the sixth, seventh and eighth from ${from.map((x) => where(k, x)).join(" and ")}`) : null; };
put("6.42", "work fame", "+ A commander, a minister or a ruler, by degrees; famous, prosperous and high-minded. || death+ Lives long.", adhi, { name: "Adhi" });
put("6.43", "work fame wealth rivals", "+ A lord of people with lasting wealth, who supports many kin, defeats enemies and becomes well known. || death+ Lives long.", adhi, { name: "Adhi" });

const blessed = (h: number): When => (k) => { const g = k.lord(h), kind = k.touching(k.at(h)).filter((x) => k.soft(x)); return kind.length && high(k, g) && !k.combust(g) && GOOD_HOUSE.includes(k.h(g)) ? yes([g, ...kind], k.putLord(h), `${k.names(kind)} ${kind.length > 1 ? "hold or see" : "holds or sees"} house ${h}`) : null; };
([[1, 45, "Chamara", "self fame", "+ Grows day by day like the waxing Moon, is of good character, famous, a leader of people and a store of prosperity. || death+ Lives long."],
  [2, 46, "Dhenu", "wealth family learning", "+ Good food and drink, every learning, a large and prosperous family, and riches in gold, gems and grain like a king of kings."],
  [3, 47, "Shaurya", "siblings fame work", "+ Praised by younger brothers and sisters who are famous themselves, cherished, admired for courage, busy in state affairs and very famous."],
  [4, 48, "Jaladhi", "home wealth marriage", "+ Cattle, money, grain, a fine house full of family, an excellent wife, jewels, a high place, lasting happiness, vehicles, and public wells and worship."],
  [5, 49, "Chhatra", "children family wealth", "+ A happy household, fortune, children and wealth, fame, good speech, wisdom; a minister to a ruler, honoured and razor-sharp."],
  [6, 50, "Astra", "rivals character", "~ Forces down strong enemies, is rough and proud, fond of dispute and firm of body. || illness- Carries wounds on the body."],
  [7, 51, "Kama", "marriage children", "+ Keeps away from others' partners, has an excellent partner, children and kin, surpasses the father in merit and reaches great prosperity."],
  [8, 52, "Asura", "character wealth", "- Poor, stubborn and harmed by a chain of troubles of one's own making. || conduct- Spoils others' work, tells tales, is selfish and does base deeds."],
  [9, 53, "Bhagya", "fortune character", "+ Gains lasting fortune and the marks of rank, is bowed to by great people, lives rightly, honours ancestors, gods and the learned, and raises the family."],
  [10, 54, "Khyati", "work fame", "+ A ruler who protects good people by conduct the world approves, with children, friends, wealth and partner, and wide renown."],
  [11, 55, "Suparijata", "gains family", "+ Always amid happy events, a ruler, lord of stored wealth, with a large family, fond of good stories, learned and a doer of good."],
  [12, 56, "Musala", "wealth release", "~ Gains money with hardship, is slighted, and has unsteady wealth spent only on proper things. || conduct- Foolish and fickle. || death+ Goes to heaven at the end of life."]] as [number, number, string, string, string][]).forEach(([h, v, name, topics, text]) => put(`6.${v}`, topics, text, blessed(h), { name }));
// 6.57 adds "or joined or seen by hard planets". Taken alone that would hold for most houses of most charts, so the fallen house lord decides here.
const spoiled = (h: number): When => (k) => (k.dusthana(k.lord(h)) ? yes([k.lord(h)], k.putLord(h)) : null);
([[1, 58, "Avayoga", "self", "- Unknown, in unbearable want, slighted and unsteady in position. || conduct- Keeps bad company and behaves badly. || illness- Of poor body. || death- Lives a short life."],
  [2, 59, "Nihsva", "wealth family", "- Without kind words, sense, learning or means, in bad company, and robbed by enemies. || loss- Has a fruitless household and no children. || illness- Has bad teeth and eyes."],
  [3, 60, "Mriti", "siblings rivals", "- Beaten by enemies, without strength or money, worn out by improper work and agitated. || loss- Has no brothers or sisters. || conduct- Shameless."],
  [4, 61, "Kuhu", "home mother", "- Without vehicles, friends, comfort or ornaments, and without a home, having lost the one held. || loss- Loses mother and kin. || conduct- Attached to a low woman."],
  [5, 62, "Pamara", "children mind", "- Lives in hardship. || loss-[children] Has no children, or loses them. || conduct- Untruthful, without judgement, a cheat, a glutton, godless and in mean company."],
  [6, 63, "Harsha", "fortune rivals fame", "+ Happiness, pleasure, luck and a firm body; defeats enemies, fears wrongdoing, is dear to eminent people, and has wealth, friends, fame and children."],
  [7, 64, "Dushkriti", "marriage travel", "- Wanders far on the road, is troubled by rulers, scorned by kin and grieved. || loss-[marriage] Separated from the wife. || conduct- Desires others' partners. || illness- Has diseases of the private parts."],
  [8, 65, "Sarala", "character wealth fame", "+ Firm of mind, fearless, prosperous, with learning, children and wealth, succeeds in undertakings, defeats enemies, is pure and famous. || death+ Lives long."],
  [9, 66, "Nirbhagya", "fortune father", "- Loses the land and house the father earned, wears worn clothes, and is poor and full of sorrow. || conduct- Abuses good people and elders and is irreligious."],
  [10, 67, "Duryoga", "work fame", "- Work done with great effort bears no fruit, people think little of this person, who always lives away from home. || conduct- Betrays people and cares only for the self."],
  [11, 68, "Daridra", "gains wealth", "- Loaded with debt, among the poorest, and a servant to others. || illness- Has ear disease. || conduct- Harsh, without good brothers, does wrong and speaks coarsely."],
  [12, 69, "Vimala", "wealth character", "+ Spends little and saves much, is good to everyone, happy, independent, in an honoured way of life and known for merit."]] as [number, number, string, string, string][]).forEach(([h, v, name, topics, text]) => put(`6.${v}`, topics, text, spoiled(h), { name }));
const house4 = (k: Kit, up: number[], down: number[]) => { const a = [...new Set(up.map((h) => k.lord(h)))], b = [...new Set(down.map((h) => k.lord(h)))]; return a.every((g) => !b.includes(g)) && a.every((g) => k.able(g) && (k.kendra(g) || k.trikona(g))) && b.every((g) => k.unable(g) && k.dusthana(g)) ? yes([...a, ...b], ...[...a, ...b].map((g) => k.put(g))) : null; };
put("6.70", "fortune work", "- A plain misfortune: the lords of hard houses are strong and well placed while those of the ascendant, home, fortune and work are weak and ill placed.", (k) => house4(k, [6, 8, 12], [1, 4, 9, 10]), { name: "Duryoga" });
put("6.70", "fortune work wealth", "+ Blessed in combinations: a lord of wealth, a ruler, happy and just.", (k) => house4(k, [1, 4, 9, 10], [6, 8, 12]));

// ================================================================ 7. royal combinations
const lofty = (k: Kit) => SEVEN.filter((g) => high(k, g) && k.kendra(g));
put("7.1", "work fame", "+ A famous ruler.", (k) => { const g = lofty(k); return g.length >= 3 ? yes(g, ...list(k, g)) : null; });
put("7.1", "work wealth", "+ Even one born to another family becomes lord of land, with hosts of elephants and horses.", (k) => { const g = lofty(k); return g.length >= 5 ? yes(g, ...list(k, g)) : null; });
put("7.2", "work", "+ Those born to ruling families come to rule and shine, no planet being lost in the Sun's light and no Duryoga present.", (k) => (!SEVEN.some((g) => k.combust(g)) && !k.dusthana(k.lord(10)) && !house4(k, [6, 8, 12], [1, 4, 9, 10]) ? yes([], "No planet is lost in the Sun's light", "The tenth lord is not in the sixth, eighth or twelfth") : null));
put("7.2", "work fame", "+ One of royal birth becomes king; one of another family becomes a king's equal, and sometimes a king.", (k) => { const g = lofty(k); return g.length >= 3 ? yes(g, ...list(k, g)) : null; });
const blazing = (k: Kit) => FIVE.filter((g) => k.retro(g) && !k.combust(g) && !k.dusthana(g));
const blazeWhy = (k: Kit, g: Graha[]) => yes(g, ...g.map((x) => `${k.put(x)}, retrograde and bright`));
put("7.3", "work fame", "+ One bright retrograde planet in a good house makes a person like a king, even if it is in its fall.", (k) => { const g = blazing(k); return g.length === 1 ? blazeWhy(k, g) : null; });
put("7.3", "work fame", "+ Two or three bright retrograde planets in good houses make a ruler.", (k) => { const g = blazing(k); return g.length === 2 || g.length === 3 ? blazeWhy(k, g) : null; });
put("7.3", "work fame", "+ Many bright retrograde planets in good signs and divisions make a crowned king with canopy and fans.", (k) => { const g = blazing(k).filter((x) => !k.fallen(x) && !foe(k, x) && !k.navFallen(x)); return g.length >= 4 ? blazeWhy(k, g) : null; });
put("7.4", "work", "+ One of a ruling family becomes a victorious king.", (k) => { const g = poised(k); return g.length >= 2 ? yes(g, ...g.map((x) => `${k.name(x)} has the strength of direction in house ${k.h(x)}`)) : null; });
put("7.4", "work", "+ Even one of another family becomes a king.", (k) => { const g = poised(k, ["Su", "Mo", "Ma", "Me", "Ju", "Ve"]); return g.length >= 4 ? yes(g, ...g.map((x) => `${k.name(x)} has the strength of direction in house ${k.h(x)}`)) : null; });
put("7.5", "work", "+ Even one of low birth becomes a king.", (k) => { const hit = (["As", "Mo"] as const).filter((x) => k.vargottama(x) && k.seenBy(x, SEVEN.filter((g) => g !== "Mo")).length >= 4); return hit.length ? yes(hit.flatMap((x) => k.seenBy(x, SEVEN.filter((g) => g !== "Mo"))), ...hit.map((x) => `${x === "As" ? "The ascendant" : "The Moon"} keeps its sign in the navamsa and is seen by ${k.names(k.seenBy(x, SEVEN.filter((g) => g !== "Mo")))}`)) : null; });
put("7.6", "work wealth", "+ A king seated at ease in a golden carriage on an elephant, with fans waving.", (k) => { const a = k.lord(1), b = k.lord(9), so = (g: Graha) => (k.kendra(g) || k.h(g) === 9) && k.vargottama(g); return so(a) && so(b) && high(k, b) ? yes([a, b], k.putLord(1), k.putLord(9), "Both keep their signs in the navamsa") : null; });
put("7.7", "work", "+ Even the humblest birth rises to rule.", (k) => { const g = k.seenBy("Mo").filter((x) => high(k, x)); return full(k) && g.length ? yes(["Mo", ...g], moon(k), `She is seen by ${g.map((x) => k.put(x)).join(" and ")}`) : null; });
put("7.7", "work wealth", "+ A king with elephants and horses.", (k) => (full(k) && [4, 7, 10].includes(k.h("Mo")) ? yes(["Mo"], k.put("Mo"), moon(k)) : null));
put("7.8", "work rivals", "+ A king who conquers his enemies.", (k) => (k.h("Ve") === 1 && k.star("Ve") === 0 && k.seenBy("Ve").length >= 3 ? yes(["Ve", ...k.seenBy("Ve")], "Venus rises in Ashwini", `${k.names(k.seenBy("Ve"))} look at her`) : null));
put("7.8", "work wealth", "+ A king.", (k) => { const l = k.lord(1); return l !== "Ve" && k.h(l) === 2 && k.h("Ve") === 2 && !k.fallen(l) && !foe(k, l) && !k.combust(l) ? yes([l, "Ve"], k.putLord(1), "Venus is with it") : null; });
put("7.9", "work", "+ Lord of land.", (k) => { const g = k.seenBy("Ma").filter((x) => k.friend("Ma", x) === 1); return k.h("Ma") === 1 && [0, 4, 8].includes(k.sign("Ma")) && g.length ? yes(["Ma", ...g], k.put("Ma"), `${k.names(g)}, a friend, looks at it`) : null; });
put("7.9", "work fame", "+ A ruler praised by the people.", (k) => (k.h(k.lord(10)) === 9 && k.h(k.lord(9)) === 10 ? yes([k.lord(9), k.lord(10)], k.putLord(10), k.putLord(9)) : null));
put("7.10", "work rivals", "+ Lord of the earth whose burned enemies bow from far away in fear.", (k) => (k.sign("Su") === 8 && k.deg("Su") < 15 && k.sign("Mo") === 8 && k.h("Sa") === 1 && (high(k, "Sa") || k.mighty("Sa")) && k.exalted("Ma") ? yes(["Su", "Mo", "Sa", "Ma"], ...list(k, ["Su", "Mo", "Sa", "Ma"])) : null));
put("7.11", "work wealth", "+ A ruler with many elephants.", (k) => { const g = KINDLY.filter((x) => k.soft(x) && k.kendra(x)); return full(k) && k.nav("Mo") === 4 && g.length >= 2 && g.every((x) => !k.with(x).some((y) => k.hard(y))) ? yes(["Mo", ...g], `${moon(k)}, in the navamsa of Leo`, ...list(k, g)) : null; });
put("7.12", "work rivals", "+ A ruler who conquers enemies.", (k) => { const g = SEVEN.filter((x) => k.navOwn(x) && !k.fallen(x) && !foe(k, x) && !k.combust(x) && k.seenBy(x).some((y) => k.soft(y))); return full(k) && g.length >= 3 ? yes(["Mo", ...g], moon(k), ...g.map((x) => `${k.put(x)}, in its own navamsa and seen by a gentle planet`)) : null; });
put("7.13", "work self", "+ Lord of all people, sovereign over the land, with a fine body.", (k) => { const g = k.seenBy("Mo").filter((x) => k.able(x)); return k.vargottama("Mo") && g.length && !k.in(1).some((x) => k.hard(x)) ? yes(["Mo", ...g], "The Moon keeps her sign in the navamsa", `${k.names(g)}, strong, looks at her`, "No hard planet is in the ascendant") : null; });
put("7.14", "work fame", "+ A great ruler, like a god.", (k) => { const g = (["Ju", "Me", "Ve", "Mo"] as Graha[]).filter((x) => k.h(x) === 9 && !k.combust(x) && k.touching(x).some((y) => k.friend(x, y) === 1)); return g.length ? yes(g, ...g.map((x) => `${k.put(x)}, bright, with or seen by its friend ${k.names(k.touching(x).filter((y) => k.friend(x, y) === 1))}`)) : null; });
put("7.15", "work", "+ A king whose marching army raises so much dust that the lotuses close, thinking the Sun has set.", (k) => ((["Ve", "Ju", "Sa"] as Graha[]).every((g) => k.sign(g) === 11) && k.exalted("Mo") && full(k) && k.sees("Ma", "Su") && k.sign("As") === 0 ? yes(["Ve", "Ju", "Sa", "Mo", "Su", "Ma"], ...list(k, ["Ve", "Ju", "Sa", "Mo", "Su", "Ma"])) : null));
put("7.16", "work", "+ An emperor with the world under one canopy.", (k) => {
  const low = KINDLY.every((g) => (k.fallen(g) || foe(k, g)) && [3, 6, 11].includes(k.h(g))), top = KINDLY.every((g) => k.exalted(g)), bright = KINDLY.every((g) => k.kendra(g) && !k.combust(g));
  return !k.day && k.sign("Mo") === 3 && k.h("Mo") === 10 && (low || top || bright) ? yes(["Mo", ...KINDLY], "Born by night", k.put("Mo"), ...list(k, KINDLY)) : null;
});
put("7.17", "work fame", "+ A splendid ruler of fame never known before, with great hosts of horses.", (k) => (full(k) && k.vargottama("Mo") ? yes(["Mo"], moon(k), `She is in ${k.signName(k.sign("Mo"))} in both the sign chart and the navamsa`) : null));
put("7.18", "work fame", "+ A ruler of matchless fame.", (k) => (k.kendra("Ju") && k.kendra("Mo") && k.sees("Ve", "Ju") && k.sees("Ve", "Mo") && !SEVEN.some((g) => k.fallen(g)) ? yes(["Ju", "Mo", "Ve"], k.put("Ju"), k.put("Mo"), "Venus looks at both", "No planet is in its fall") : null));
put("7.19", "work wealth", "+ A ruler, lord of many elephants.", (k) => (k.h("Mo") === 1 && [3, 11].includes(k.nav("Mo")) && !KENDRA.some((h) => k.in(h).some((g) => k.hard(g) && g !== "Mo")) ? yes(["Mo"], k.put("Mo"), `She is in the watery navamsa of ${k.signName(k.nav("Mo"))}`, "No hard planet is in an angle") : null));
put("7.20", "work", "+ One of royal birth becomes king.", (k) => (k.sees("Ju", "Ve") ? yes(["Ve", "Ju"], `Jupiter in house ${k.h("Ju")} looks at Venus in house ${k.h("Ve")}`) : null));
put("7.20", "work wealth", "+ A king with great elephants.", (k) => (k.h("Ju") === 1 && k.sign("Ju") !== 9 ? yes(["Ju"], k.put("Ju")) : null));
put("7.20", "work", "+ A ruler of land.", (k) => { const g = k.host("Mo"); return k.kendra(g) && k.mighty(g) && !k.combust(g) ? yes([g], `The Moon-sign lord is ${k.put(g)}, in full strength`) : null; });
put("7.20", "work mind", "+ Kings carry out this person's word.", (k) => (k.sees("Ju", "Me") ? yes(["Me", "Ju"], `Jupiter in house ${k.h("Ju")} looks at Mercury in house ${k.h("Me")}`) : null));
const raised = (k: Kit, how: (a: Graha, b: Graha) => boolean) => SEVEN.flatMap((g) => { const f = SEVEN.filter((x) => x !== g && k.friend(g, x) === 1 && how(x, g)); return k.exalted(g) && f.length ? [[g, f] as const] : []; });
put("7.21", "work", "+ One exalted planet seen by a friend makes a king.", (k) => { const r = raised(k, (a, b) => k.sees(a, b)); return r.length ? yes(r.flatMap(([g, f]) => [g, ...f]), ...r.map(([g, f]) => `${k.put(g)}, exalted, seen by its friend ${k.names(f)}`)) : null; });
put("7.21", "wealth", "+ One exalted planet joined by a friend makes a person very rich.", (k) => { const r = raised(k, (a, b) => k.joined(a, b)); return r.length ? yes(r.flatMap(([g, f]) => [g, ...f]), ...r.map(([g, f]) => `${k.put(g)}, exalted, with its friend ${k.names(f)}`)) : null; });
put("7.21", "work wealth", "+ Lord of a region, with horses and elephants.", (k) => (k.navOwn("Su") && k.own("Mo") ? yes(["Su", "Mo"], "The Sun is in its own navamsa", "The Moon is in her own sign") : null));
put("7.22", "work fame", "+ Chief among rulers and a joy to the world.", (k) => { const g = k.seenBy("Mo").filter((x) => k.friend("Mo", x) === 1); return full(k) && k.sign("Mo") === 11 && g.length ? yes(["Mo", ...g], k.put("Mo"), moon(k), `Her friend ${k.names(g)} looks at her`) : null; });
put("7.22", "work character", "+ A lord of the world, very generous and praised by good people.", (k) => (full(k) && k.exalted("Mo") ? yes(["Mo"], k.put("Mo"), moon(k)) : null));
const warm = (k: Kit) => k.bond("Mo", LORDS[k.nav("Mo")]) === 2;
put("7.23", "work wealth", "+ A ruler with great wealth.", (k) => (warm(k) && k.sees("Ve", "Mo") ? yes(["Mo", "Ve"], `The Moon is in the navamsa of her great friend ${k.name(LORDS[k.nav("Mo")])}`, "Venus looks at her") : null));
put("7.23", "work", "+ Rules the whole land.", (k) => (warm(k) && k.sees("Ju", "Mo") ? yes(["Mo", "Ju"], `The Moon is in the navamsa of her great friend ${k.name(LORDS[k.nav("Mo")])}`, "Jupiter looks at her") : null));
put("7.24", "work", "+ A royal combination.", (k) => { const l = k.host("Mo"), g = FIERCE.filter((x) => x !== l); return g.every((x) => [3, 6, 11].includes(k.h(x, l))) ? yes([l, ...g], `${k.names(g)} are in the third, sixth or eleventh from the Moon-sign lord ${k.name(l)}`) : null; });
put("7.24", "work wealth", "+ A royal combination.", iff((k) => k.h("Ma") === 2 && k.h("Me") === 2, "Ma", "Me"));
put("7.24", "work home", "+ A royal combination.", iff((k) => k.h("Su") === 4 && k.h("Ve") === 4, "Su", "Ve"));
put("7.24", "work", "+ A royal combination.", iff((k) => k.h("Ma") === 10 && k.h("Sa") === 11 && k.h("Ju") === 1, "Ma", "Sa", "Ju"));
put("7.25", "work", "+ Lordship over an unbroken empire.", (k) => { const g = [...new Set([11, 9, 2].map((h) => k.lord(h)))].filter((x) => k.kendra(x, "Mo")); return [2, 5, 11].some((h) => k.lord(h) === "Ju") && g.length ? yes(["Ju", ...g], `Jupiter rules house ${[2, 5, 11].filter((h) => k.lord(h) === "Ju").join(" and ")}`, ...g.map((x) => `${k.name(x)}, lord of house ${[2, 9, 11].filter((h) => k.lord(h) === x).join(" and ")}, is in house ${k.h(x, "Mo")} from the Moon`)) : null; }, { name: "Akhanda Samrajya" });
/** A fallen planet, the lord of the sign it fell in and the lord of its sign of exaltation. */
const falls = (k: Kit) => SEVEN.filter((g) => k.fallen(g)).map((g) => ({ g, host: k.host(g), top: LORDS[EXALT[g][0]] }));
const lift = (ok: (k: Kit, host: Graha, top: Graha) => string[]): When => (k) => { const r = falls(k).flatMap((x) => { const why = ok(k, x.host, x.top); return why.length ? [{ ...x, why }] : []; }); return r.length ? yes(r.flatMap((x) => [x.g, x.host, x.top]), ...r.flatMap((x) => [`${k.put(x.g)}, in its fall`, ...x.why])) : null; };
const eitherAngled = (k: Kit, host: Graha, top: Graha) => [...new Set([host, top])].map((g) => angled(k, g)).filter(Boolean);
put("7.26", "work fame", "+ A ruler, a just emperor.", lift(eitherAngled), { name: "Neecha Bhanga Raja" });
put("7.27", "work fame", "+ An emperor to whom all kings bow.", lift((k, host, top) => (k.kendra(host) && k.kendra(top) ? [`The lord of that sign, ${k.name(host)}, and the lord of its exaltation, ${k.name(top)}, are both in angles`] : [])), { name: "Neecha Bhanga Raja" });
put("7.28", "work fame", "+ A ruler of renown.", (k) => { const r = falls(k).filter((x) => x.host !== x.g && k.sees(x.host, x.g)); return r.length ? yes(r.flatMap((x) => [x.g, x.host]), ...r.map((x) => `${k.put(x.g)}, in its fall, is seen by ${k.name(x.host)}, lord of that sign`)) : null; }, { name: "Neecha Bhanga Raja" });
put("7.28", "work fame", "+ A king over kings.", (k) => { const r = falls(k).filter((x) => x.host !== x.g && k.sees(x.host, x.g) && !k.dusthana(x.g)); return r.length ? yes(r.flatMap((x) => [x.g, x.host]), ...r.map((x) => `${k.put(x.g)}, in its fall but in a good house, is seen by ${k.name(x.host)}, lord of that sign`)) : null; }, { name: "Neecha Bhanga Raja" });
put("7.29", "work wealth fame", "+ An emperor of full riches, just, honoured by other kings, brilliant, famous and fortunate.", lift(eitherAngled), { name: "Neecha Bhanga Raja" });
put("7.30", "work fame", "+ An emperor whom kings honour.", lift((k, host, top) => [...new Set([host, top])].filter((g) => k.kendra(g)).map((g) => angled(k, g))), { name: "Neecha Bhanga Raja" });

// ================================================================ 8. planets in the twelve houses
as("house");
/** One line for each house: "house verse topics: text". */
export const houses = (into: typeof put, g: Graha, table: string, and?: (k: Kit) => boolean) => table.trim().split("\n").forEach((line) => {
  const m = /^\s*(\d+) ([\d.]+[a-z]?) ([a-z ]+): (.+)$/.exec(line);
  if (!m) throw new Error(`cannot read "${line}"`);
  into(m[2], m[3], m[4], inHouse(g, +m[1], and));
});
const inLagna = (g: Graha, s: number) => iff((k) => k.h(g) === 1 && k.sign(g) === s, g);
houses(put, "Su", `
1 8.1 self character: ~ Thin hair, very slow to work, hot-tempered and fierce, tall, proud, dry-eyed, thin, brave and impatient. || conduct- Merciless.
2 8.2 wealth learning: - Without learning, modesty or money, and halting in speech.
3 8.2 siblings wealth: ~ Strong, brave, prosperous and generous, but at odds with kin.
4 8.2 home work: - Without comfort, kin, land, friends or a house; serves a ruler and spends the father's wealth.
5 8.3 children travel: ~ Of good mind, a wanderer in forests, without comfort or money. || loss-[children] Without children. || death- Lives a short life.
6 8.3 work rivals: + A famous ruler with merit, wealth and victory.
7 8.3 marriage travel: - Opposed by rulers, always on the road and slighted. || loss-[marriage] Without a wife. || illness- Of poor body.
8 8.3 wealth: - Loses money and friends. || illness- Loses eyesight. || death- Lives a short life.
9 8.4 children character: + Has children and kin, and a mind turned to gods and the learned. || loss-[father] Loses the father.
10 8.4 work fame: + A ruler with children, vehicles, praise, intelligence, wealth, strength and fame.
11 8.4 gains work: + Very rich, free of sorrow, a leader of people. || death+ Lives long.
12 8.4 father wealth: - At enmity with the father, and poor. || loss-[children] Without children. || illness- Has weak eyes.`);
put("8.1", "health", "illness- Has swollen, blistered eyes.", inLagna("Su", 3));
put("8.1", "health", "illness- Has dim sight.", inLagna("Su", 0));
put("8.1", "health", "illness- Is night-blind.", inLagna("Su", 4));
put("8.1", "wealth children", "- Struck by poverty. || loss-[children] Loses children.", inLagna("Su", 6));
put("8.5", "self wealth", "+ Firm of body, fearless, very strong and rich. || death+ Lives long.", inHouse("Mo", 1, (k) => k.waxing));
put("8.5", "self wealth", "- Weak of body, fearful, without strength or wealth. || death- Lives a short life.", inHouse("Mo", 1, (k) => !k.waxing));
houses(put, "Mo", `
2 8.5 wealth learning: + Rich, learned and happy in the pleasures of sense, though halting in speech.
3 8.5 siblings character: ~ Has brothers and sisters, desire, strength and courage, but is very miserly.
4 8.6 home fame: + Happy, fond of enjoyment, generous, with friends, vehicles and fame.
5 8.6 children mind: + Good children, intelligence, a gentle gait and a minister's place.
6 8.6 rivals mind: - Dull and humiliated. || illness- Has stomach trouble. || death- Lives a short life.
7 8.6 marriage self: + Pleasing to look at, loved by an excellent partner and very charming.
8 8.7 health: illness- Sickly. || death- Lives a short life.
9 8.7 fortune children: + Fortunate, righteous and blessed with children.
10 8.7 work: + Victorious, succeeds in what is begun, does good and helps good people.
11 8.7 gains children: + High-minded, with wealth, children and servants. || death+ Lives long.
12 8.7 mind: - Disliked, unhappy, humiliated and very idle.`);
houses(put, "Ma", `
1 8.8 self character: - Very rash. || illness- Wounded in body. || death- Lives a short life. || conduct- Very cruel.
2 8.8 wealth learning: - Averse of face, without learning or money, and dependent on bad people.
3 8.8 siblings character: ~ Good qualities, wealth and happiness; brave and unassailable. || loss-[siblings] Without younger brothers and sisters.
4 8.8 home mother: - Without friends, land, comfort, house or vehicles. || loss-[mother] Loses the mother.
5 8.9 children mind: - Without comfort and full of troubles. || loss-[children] Without children. || conduct- A tale-bearer of small mind.
6 8.9 rivals work fame: + Of strong desire, prosperous, famous, victorious and a ruler.
7 8.9 marriage travel: - Acts improperly and wanders on the road. || illness- Troubled by illness. || loss-[marriage] Loses the wife.
8 8.9 wealth fame: - Poor and blamed by people. || illness- Of bad body. || death- Lives a short life.
9 8.10 father fortune: - Hated, though a friend of rulers. || loss-[father] Fatherless. || conduct- Harms people.
10 8.10 work fame: ~ A ruler, fierce and generous, praised by leading people.
11 8.10 gains character: + Wealthy and happy, without sorrow, brave and of good character.
12 8.10 character: illness- Has defective eyes. || loss-[marriage] Without a wife. || conduct- Cruel, a tale-bearer and mean.`);
houses(put, "Me", `
1 8.11 learning mind: + Sweet and clever in speech, and understands all learning. || death+ Lives long.
2 8.11 wealth learning: + Earns money by intelligence, a poet of clean speech who eats fine food.
3 8.11 siblings character: ~ Brave, with good brothers and sisters, but tired and dejected. || death~ Of middling life.
4 8.11 home learning: + Learned, pleasant in speech, and happy in friends, land, grain, money and enjoyment.
5 8.12 children learning: + Learned, happy, commanding, with many children and a knowledge of sacred formulas.
6 8.12 rivals character: ~ Angry in argument, idle and harsh of speech, but breaks the strength of enemies.
7 8.12 marriage learning: + Wise, beautifully dressed, of full dignity, and marries a wealthy partner.
8 8.12 fame work: + Well known, a supporter of the family, a lord and a commander. || death+ Lives long.
9 8.13 fortune learning: + Learning, wealth, good conduct and duty; skilled and very eloquent.
10 8.13 work learning: + Succeeds in what is begun; learned, strong, intelligent, happy, truthful and a doer of good.
11 8.13 gains character: + True to promises, very rich and happy, with servants. || death+ Lives long.
12 8.13 learning: - Wretched, without learning, humiliated and idle. || conduct- Cruel.`);
houses(put, "Ju", `
1 8.14 self children: + Handsome, a doer of good, fearless and with children. || death+ Lives long.
2 8.14 wealth learning: + Eloquent, enjoys good food, fair of face, rich and learned.
3 8.14 siblings character: ~ Slighted and miserly, with a well-known brother or sister. || conduct- Does wrong with a bad mind.
4 8.14 home mother: + Blessed with mother, friends, household, children, marriage, comfort and grain.
5 8.15 children work mind: ~ Troubled through children; an intelligent adviser to rulers.
6 8.15 rivals: ~ Idle and humiliated, but destroys enemies and is skilled in spells and charms.
7 8.15 marriage children: + A good partner and children, great charm, and more generosity than the father.
8 8.15 work wealth: - Wretched, and lives by serving others. || conduct- Does wrong. || death+ Lives long.
9 8.16 fortune work: + A famous minister with wealth and children, eager for good works.
10 8.16 work fame: + Good conduct, a good name, great wealth and the affection of rulers.
11 8.16 gains children: + Rich, fearless, with few children and with vehicles. || death+ Lives long.
12 8.16 character: - Disliked, abusive in speech, idle and a servant. || loss-[children] Without children. || conduct- Does wrong.`);
houses(put, "Ve", `
1 8.17 self: + A beautiful body, pleasing eyes and happiness. || death+ Lives long.
2 8.17 wealth learning: + A poet with many kinds of wealth.
3 8.17 marriage wealth: - Without comfort or riches, miserly and disliked. || loss-[marriage] Without a wife.
4 8.17 home: + Good vehicles, a fine house, ornaments, clothes and perfume.
5 8.18 children wealth: + Unbroken wealth, a ruler's place, a good mind and children.
6 8.18 rivals wealth: ~ Free of enemies but poor, distressed and brought low by young partners.
7 8.18 marriage wealth: + A good partner and wealth. || conduct- Attached to unfaithful partners. || loss-[marriage] Loses a wife.
8 8.18 wealth work: + Rich, and a lord of land. || death+ Lives long.
9 8.19 fortune marriage children: + Partner, friends and children, and good fortune gained from rulers.
10 8.19 work fame: + Great fame, good friends, pleasant work and mastery.
11 8.19 gains: + Rich, with many comforts. || conduct- Fond of other people's partners.
12 8.19 wealth marriage: + Pleasure in love, wealth and brilliance.`);
put("8.20", "self work", "+ The equal of a king, and lord of a region or town.", inHouse("Sa", 1, (k) => high(k, "Sa")));
put("8.20", "self wealth", "- Troubled by sorrow even in childhood, fallen into poverty and grief, unclean and idle.", inHouse("Sa", 1, (k) => !high(k, "Sa")));
houses(put, "Sa", `
2 8.21 wealth travel: ~ Averse of face, poor and unjust at first; later lives in another country with vehicles, pleasures and money.
3 8.21 siblings marriage mind: ~ Of great mind, generous and happy in marriage, but idle and distressed.
4 8.22 home mother: - Unhappy, without house or vehicles. || loss-[mother] Parted from the mother. || illness- Sickly in childhood.
5 8.22 children mind: - Wanders, without knowledge, money or joy. || loss-[children] Without children. || conduct- Deceitful and of bad mind.
6 8.22 rivals wealth: ~ Eats much, is rich, beaten by enemies, bold and proud.
7 8.22 marriage wealth travel: - Poor, a wanderer and distressed. || conduct- Attached to a bad wife.
8 8.23 wealth: - Unclean, poor, hungry and despised by friends. || illness- Has piles. || conduct- Of cruel mind.
9 8.24 fortune wealth: - Without luck, money or religion. || loss-[father children] Without father or children. || conduct- A bad person.
10 8.24 work wealth fame: + A minister or a ruler, rich, given to farming, brave and famous.
11 8.24 gains health: + Lasting wealth and income, brave, free of illness and rich. || death+ Lives long.
12 8.24 wealth rivals: - Poor, and driven out by enemies. || loss-[children] Without children. || illness- Lacks a limb. || conduct- Shameless and foolish.`);
houses(put, "Ra", `
1 8.25 self wealth: + Has money and strength. || illness- Has disease in the upper body. || death- Lives a short life.
2 8.25 wealth: ~ Obscure in speech, tender, hot-tempered, happy, and paid by rulers. || illness- Has mouth disease.
3 8.25 siblings wealth: ~ Proud, firm of mind, rich, and opposed to brothers and sisters. || death+ Lives long.
4 8.25 home: - Foolish, causes sorrow, has friends, and is happy only now and then. || death- Lives a short life.
5 8.26 children character: - Speaks through the nose and is hard of heart. || loss-[children] Without children. || illness- Has belly pain.
6 8.26 rivals wealth: ~ Prosperous, but troubled by enemies and hard planets. || illness- Has disease of the anus. || death+ Lives long.
7 8.26 marriage wealth: - Loses money through women; self-willed and of small mind. || loss-[marriage] Loses the partner. || illness- Without virility.
8 8.26 children character: - Does unclean acts and has few children. || illness- Lacks a limb and has wind disease. || death- Lives a short life.
9 8.27 fortune work: ~ Contrary in speech, head of a group, town or village. || conduct- Without merit.
10 8.27 work fame: ~ Famous and fearless, busy with others' work, with few children and few good deeds.
11 8.27 gains children: + Prosperous, without many children. || illness- Has ear disease. || death+ Lives long.
12 8.27 wealth: - Spends heavily. || conduct- Does wrong in secret. || illness- Troubled by a disease of water.`);
houses(put, "Ke", `
1 8.28 self: - Unhappy and fallen from position. || conduct- Ungrateful, a tale-bearer and in bad company. || illness- Lacks a limb.
2 8.28 wealth learning: - Without learning or money, coarse of speech, of evil look, and always at others' tables.
3 8.29 siblings wealth fame: + Strength, money, fame, and happiness in partner and food. || loss-[siblings] Loses a brother or sister. || death+ Lives long.
4 8.29 home mother travel: - Loses land, fields, vehicles and comfort, leaves the birthplace and lives in another's house. || loss-[mother] Loses the mother.
5 8.30 children mind: loss-[children] Loses children. || illness- Has belly disease and trouble from spirits. || conduct- Of bad mind and wicked nature.
6 8.30 rivals character fame: + Generous, of the best qualities, firm, famous, powerful, crushes enemies and gains what is wished for.
7 8.31 marriage: - Humiliated. || loss-[marriage] Separated from the partner. || illness- Has bowel disease and loses vigour. || conduct- Attached to unfaithful partners.
8 8.31 work rivals: - Parted from loved ones, quarrels, and meets opposition in every undertaking. || illness- Wounded by a weapon. || death- Lives a short life.
9 8.32 fortune father wealth: - Without good fortune, poor, and speaks ill of noble people. || loss-[father] Loses the father. || conduct- Inclined to wrong.
10 8.32 work fame: ~ Meets obstacles to good works; brilliant, brave and very famous. || conduct- Impure, and does blameworthy things.
11 8.33 gains wealth: + Stores up money, has many merits, pleasures, good things and every success.
12 8.33 wealth: - Loses money. || conduct- Does wrong in secret, spends on low things and lives contrary to rule. || illness- Has eye disease.`);
put("8.34", "fortune", "+ This planet gives the whole of what its house promises, as it stands at the same degree as the ascendant.", (k) => { const g = GRAHAS.filter((x) => Math.abs(k.deg(x) - k.deg("As")) < 1); return g.length ? yes(g, ...g.map((x) => `${k.put(x)}, at ${Math.floor(k.deg(x))} degrees; the ascendant is at ${Math.floor(k.deg("As"))}`)) : null; });

// ================================================================ 9. rising signs, which also speak for the Moon's sign (9.13), and what a planet's standing gives
as("sign");
`1 ~ Round eyes, weak knees, fierce, afraid of water, eats little, amorous, always moving, restless, marked with scars. || conduct- Untruthful.
2 + Full thighs and face, a farmer, happy in the middle and end of life, fond of women, generous, patient, hardy, rich in cattle, with a mark on back, face or side.
3 + Dark eyes, curly hair, high nose, fond of play with women, reads others' minds, loves song and dance, and stays at home.
4 ~ Ruled by women, thick-necked, with friends and many houses, rich, short, crooked, quick on foot, intelligent, fond of water, with few children.
5 ~ Tawny eyes, large chin, broad face, proud and bold, angry without cause, roams forests and hills, obeys the mother, firm of mind.
6 + Drooping shoulders and arms, honoured with others' wealth and houses, truthful, pleasant of speech, shy-eyed, amorous, learned, with few children.
7 ~ Lean and restless of body, few children, very devout, a wanderer, with two names, tall, skilled in trade, steady, unsentimental and a fair arbiter.
8 ~ Round thighs and knees, broad eyes and chest, sides with the ruling house, lotus lines on hands and feet. || illness- Sickly in childhood. || loss-[father] Without father or teacher. || conduct- Cruel in deeds.
9 + Long face and neck, large ears and nose, busy at work, stooped, liked by rulers, confident in speech, generous, destroys enemies, won only by kindness, strong.
10 ~ Thin below the waist, of great spirit, keeps to what is said, idle, fortunate, a wanderer, troubled by wind. || conduct- Shameless, makes a show of religion, and takes up with older women who are forbidden.
11 ~ A body like a pot, skilled in striking, bears long roads, has little money and is greedy for others', rises and falls, loves perfume and flowers. || conduct- Does wrong in secret.
12 + Drinks much water, well-proportioned and handsome, loyal to the partner, lives by what water yields, learned, grateful, defeats enemies, fair-eyed and fortunate.`.split("\n").forEach((line, s) => {
  const m = /^(\d+) (.+)$/.exec(line)!;
  put(`9.${m[1]}`, "self character", m[2], (k) => { const x = (["As", "Mo"] as const).filter((y) => k.sign(y) === s); return x.length ? yes(x.includes("Mo") ? ["Mo"] : [], ...x.map((y) => `${y === "As" ? "The ascendant" : "The Moon"} is in ${k.signName(s)}`)) : null; });
});
as("period");
/** What a planet's standing brings, told for the time of its own period (9.15 "in its own time"). */
const standing = (at: string, topics: string, text: string, ok: (k: Kit, g: Graha) => boolean, how: string) => SEVEN.forEach((g) => put(at, topics, text, (k) => (ok(k, g) ? yes([g], `${k.put(g)}, ${how}`) : null), { lords: [g] }));
standing("9.14", "work wealth fame", "+ Lord of treasures, praised by rulers, a store of honoured wealth, generous and outstanding in policy, fame, courage, giving, steadiness and skill.", (k, g) => k.exalted(g), "in its exaltation");
standing("9.15", "home wealth work", "+ Gains a future through a patron, or power itself, a settled home, a new house and fertile land, people's respect, and all that was lost.", (k, g) => k.own(g), "in its own sign");
standing("9.16", "family wealth marriage", "+ Friends bring work to success; new friendships, good children and partner, money, grain and luck, and everyone's goodwill.", pal, "in a friend's sign");
standing("9.17", "rivals wealth home", "- Eats others' food and lives in others' houses, without means, always pressed by enemies; even a dear friend turns hostile. || conduct- Turns to mean ways.", foe, "in a foe's sign");
standing("9.18", "work wealth", "- A fall from one's position, hardship, debt, dependence on low people, a poor country to live in, service, long roads and useless work. || conduct- Bad conduct.", (k, g) => k.fallen(g), "in its fall");
standing("9.19", "fortune family", "- Pointless quarrels, blame and humiliation. || loss- Loses partner, children and money. || death- Death before long.", (k, g) => k.combust(g), "lost in the Sun's light");
standing("9.19", "fortune", "~ No special result: happiness and sorrow go on as before.", (k, g) => !k.own(g) && !k.exalted(g) && !k.fallen(g) && !pal(k, g) && !foe(k, g), "in a neutral sign");
standing("9.20", "work wealth fame", "+ A planet moving backward gives the results of its exaltation, even in a foe's sign or its fall.", (k, g) => k.retro(g), "moving backward");
standing("9.20", "home wealth work", "+ A planet that keeps its sign in the navamsa gives the results of its own sign.", (k, g) => k.vargottama(g), "in the same sign in the navamsa");

// ================================================================ 10. marriage
as("yoga");
const touchy = (k: Kit, s: number, want: "soft" | "hard") => k.touching(s, want === "soft" ? SEVEN : ["Su", "Mo", "Ma", "Me", "Ju", "Ve", "Sa"]).filter((g) => k.soft(g) === (want === "soft"));
/** Hard planets that hold or see a sign; the nodes count where they stand, for they are given no sight. */
const harm = (k: Kit, s: number) => [...touchy(k, s, "hard"), ...k.inSign(s, ["Ra", "Ke"])];
const help = (k: Kit, s: number) => touchy(k, s, "soft");
const tended = (k: Kit, h: number, x: "As" | "Mo") => [...new Set([...help(k, k.at(h, x)), ...[k.lord(h, x)].filter((g) => k.touch(g, k.at(h, x)) || k.sign(g) === k.at(h, x))])];
([[5, "children", "+ Good is assured for children.", "- No success with children."], [7, "marriage", "+ Good is assured for marriage.", "- No success in marriage."]] as [number, string, string, string][]).forEach(([h, t, good, none]) => {
  put("10.1", t, good, (k) => { const a = tended(k, h, "As"), b = tended(k, h, "Mo"); return a.length && b.length ? yes([...a, ...b], `${k.names(a)} hold or see house ${h}`, `${k.names(b)} hold or see house ${h} from the Moon`) : null; });
  put("10.1", t, none, (k) => (!tended(k, h, "As").length && !tended(k, h, "Mo").length ? yes([k.lord(h)], `No gentle planet and not its own lord holds or sees house ${h}, from the ascendant or from the Moon`) : null));
});
const widowed = "loss-[marriage] The wife dies.";
put("10.1", "marriage", widowed, (k) => { const g = [12, 4, 8].map((h) => k.in(h, "Ve").filter((x) => k.hard(x))); return g.every((x) => x.length) ? yes(["Ve", ...g.flat()], `${k.names(g.flat())} are in the twelfth, fourth and eighth from Venus`) : null; });
put("10.1", "marriage", widowed, (k) => (k.hemmed("Ve") ? yes(["Ve", ...k.in(12, "Ve"), ...k.in(2, "Ve")], `Venus stands between ${k.names(k.in(12, "Ve"))} and ${k.names(k.in(2, "Ve"))}`) : null));
put("10.1", "marriage", widowed, (k) => { const a = k.with("Ve").filter((g) => k.hard(g)), b = k.seenBy("Ve").filter((g) => k.hard(g)); return a.length && b.length ? yes(["Ve", ...a, ...b], `Venus is joined by ${k.names(a)} and seen by ${k.names(b)}`) : null; });
put("10.2", "marriage", "loss-[marriage children] Loses the wife, or has no son.", (k) => (k.h(k.lord(7)) === 5 ? yes([k.lord(7)], k.putLord(7)) : null));
put("10.2", "marriage", "loss-[marriage] The wife is surely lost.", (k) => { const h = [5, 8].filter((x) => k.h(k.lord(x)) === 7); return h.length ? yes(h.map((x) => k.lord(x)), ...h.map((x) => k.putLord(x))) : null; });
put("10.2", "marriage", "loss-[marriage children] Without wife or children.", (k) => (!k.waxing && k.h("Mo") === 5 && [12, 7, 1].every((h) => k.in(h).some((g) => k.hard(g))) ? yes(["Mo", ...k.in(12), ...k.in(7), ...k.in(1)], `A waning ${k.put("Mo")}`, "Hard planets in the twelfth, seventh and first") : null));
put("10.2", "wealth marriage", "- Loses money through women.", iff((k) => k.h("Su") === 7 && k.h("Ra") === 7, "Su", "Ra"));
([["Ve", 7], ["Me", 1], ["Ju", 9]] as [Graha, number][]).forEach(([g, s]) => put("10.3", "marriage", widowed, iff((k) => k.h(g) === 7 && k.sign(g) === s, g)));
put("10.3", "marriage", widowed, (k) => { const g = (["Sa", "Ma"] as Graha[]).filter((x) => k.h(x) === 7 && k.sign(x) === 11); return g.length ? yes(g, ...list(k, g)) : null; });
put("10.3", "marriage", "+ The wife is good and beautiful.", iff((k) => k.h("Sa") === 7 && k.h("Ma") === 7 && k.sign("Sa") === 3, "Sa", "Ma"));
const parted = "loss-[marriage] Parted from the partner.";
put("10.4", "marriage", parted, (k) => { const s = k.at(7), a = k.inSign(s).filter((g) => k.hard(g)), b = k.seenBy(s).filter((g) => k.hard(g)); return a.length && b.length ? yes([...a, ...b], `${k.names(a)} in the seventh, seen by ${k.names(b)}`) : null; });
put("10.4", "marriage", parted, (k) => { const l = k.lord(7), a = k.hemmed(k.at(7)), b = k.hemmed(l); return a || b ? yes([l], a ? "The seventh house stands between hard planets" : `${k.putLord(7)}, stands between hard planets`) : null; });
put("10.4", "marriage", parted, (k) => (k.fallen(k.lord(7)) || foe(k, k.lord(7)) ? yes([k.lord(7)], `${k.putLord(7)}, ${k.fallen(k.lord(7)) ? "its fall" : "a foe's sign"}`) : null));
put("10.4", "marriage", parted, (k) => (k.combust(k.lord(7)) ? yes([k.lord(7)], `${k.putLord(7)}, lost in the Sun's light`) : null));
put("10.4", "marriage", "illness-[marriage] The partner lacks a limb or is frail.", (k) => { const g = k.with("Ve").filter((x) => k.hard(x)); return [7, 5, 9].includes(k.h("Ve")) && g.length ? yes(["Ve", ...g], k.put("Ve"), `with ${k.names(g)}`) : null; });
put("10.4", "marriage", "conduct-[marriage] Attached to other people's partners.", (k) => { const own = ["Ma", "Sa"] as Graha[], eye = own.filter((g) => k.sees(g, "Ve")); return (own.includes(k.host("Ve")) || own.includes(LORDS[k.nav("Ve")])) && eye.length ? yes(["Ve", ...eye], `Venus is in the ${own.includes(k.host("Ve")) ? `sign of ${k.name(k.host("Ve"))}` : `navamsa of ${k.name(LORDS[k.nav("Ve")])}`}`, `${k.names(eye)} looks at her`) : null; });
put("10.5", "marriage", "loss-[marriage children] Without a wife or without children.", iff((k) => k.joined("Ve", "Mo") && k.h("Ma", "Ve") === 7 && k.h("Sa", "Ve") === 7, "Ve", "Mo", "Ma", "Sa"));
put("10.5", "marriage", "~ Marries twice.", (k) => { const a = (["Me", "Sa"] as Graha[]).filter((g) => k.h(g) === 7), b = k.in(11); return a.length && b.length === 2 ? yes([...a, ...b], `${k.names(a)}, counted as neither male nor female, in the seventh`, `Two planets, ${k.names(b)}, in the eleventh`) : null; });
put("10.5", "marriage", "~ Marries twice.", (k) => { const l = k.lord(7), dual = (g: Graha) => k.mode(g) === 2 && k.nav(g) % 3 === 2; return dual(l) && dual("Ve") ? yes([l, "Ve"], `The seventh lord ${k.name(l)}${l === "Ve" ? "" : " and Venus"} in dual signs, in sign and in navamsa`) : null; });
put("10.5", "marriage", "~ As many partners as there are planets beside the seventh lord and Venus.", (k) => { const l = k.lord(7), g = [...new Set([...k.with(l), ...k.with("Ve")])].filter((x) => x !== l && x !== "Ve"); return g.length > 1 ? yes([l, "Ve", ...g], `${g.length} planets (${k.names(g)}) are beside the seventh lord ${k.name(l)}${l === "Ve" ? "" : " or Venus"}`) : null; });
put("10.6", "marriage", "~ As many partners as there are planets in the seventh. || loss-[marriage] Of these, as many die as there are hard planets there, and as many stay as there are gentle ones.", (k) => { const g = k.in(7), b = g.filter((x) => k.hard(x)); return g.length > 1 ? yes(g, `${g.length} planets in the seventh: ${k.names(g)}`, `${b.length} hard, ${g.length - b.length} gentle`) : null; });
put("10.6", "marriage children", "+ The wife is virtuous and blessed with good children.", (k) => { const l = k.lord(7); return k.soft(l) && k.able(l) ? yes([l], `${k.putLord(7)}, gentle and strong`) : null; });
put("10.6", "marriage", "+ Even a hard planet does good for the wife, as it stands in its own sign in the seventh.", (k) => { const g = k.in(7).filter((x) => k.hard(x) && k.own(x)); return g.length ? yes(g, ...g.map((x) => `${k.put(x)}, its own sign`)) : null; });
put("10.6", "marriage", "+ Gentle planets in the seventh bring happiness.", (k) => { const g = k.in(7).filter((x) => k.soft(x) && ![6, 12, 8].some((h) => k.lord(h) === x)); return g.length ? yes(g, ...list(k, g)) : null; });
const both = (k: Kit, hs: number[], bad: boolean) => hs.every((h) => (bad ? harm(k, k.at(h)).length && !help(k, k.at(h)).length : help(k, k.at(h)).length && !harm(k, k.at(h)).length));
const bothWhy = (k: Kit, hs: number[], bad: boolean) => yes(hs.flatMap((h) => (bad ? harm : help)(k, k.at(h))), ...hs.map((h) => `Only ${bad ? "hard" : "gentle"} planets (${k.names((bad ? harm : help)(k, k.at(h)))}) hold or see house ${h}`));
put("10.7", "marriage", "loss-[marriage] The wife is lost, above all when hard planets look on.", (k) => (both(k, [2, 7], true) ? bothWhy(k, [2, 7], true) : null));
put("10.7", "marriage", "loss-[marriage] In a wife's chart, the same harm to the husband.", (k) => (both(k, [7, 8], true) ? bothWhy(k, [7, 8], true) : null));
put("10.7", "marriage fortune", "+ The couple is fortunate.", (k) => (both(k, [2, 7], false) || both(k, [7, 8], false) ? bothWhy(k, both(k, [2, 7], false) ? [2, 7] : [7, 8], false) : null));
put("10.8", "marriage", "~ A woman marries again. || loss-[marriage children] A man is without a wife or without children.", iff((k) => k.h("Mo") === 7 && k.h("Sa") === 7, "Mo", "Sa"));
put("10.8", "marriage", "loss-[marriage] The wife or husband dies.", (k) => { const g = [7, 8, 2].flatMap((h) => k.in(h, "As", SEVEN)).filter((x) => k.hard(x) && (k.fallen(x) || foe(k, x))); return g.length ? yes(g, ...g.map((x) => `${k.put(x)}, ${k.fallen(x) ? "its fall" : "a foe's sign"}`)) : null; });
put("10.9", "marriage children", "+ A marriage, and children from it.", (k) => { const a = k.lord(7), b = k.lord(5); return k.at(7) % 2 === 1 && !k.odd(a) && !k.odd("Ve") && !k.combust(a) && !k.combust(b) && !k.unable(a) && !k.unable(b) ? yes([a, b, "Ve"], `The seventh house is ${k.signName(k.at(7))}, an even sign`, k.putLord(7), k.put("Ve"), `${k.putLord(5)}, clear of the Sun`) : null; });
put("10.10", "marriage children", "+ A happy partner, with children.", (k) => { const g = [...new Set([2, 7, 12].map((h) => k.lord(h)))]; return g.every((x) => (k.kendra(x) || k.trikona(x)) && (x === "Ju" || k.sees("Ju", x))) ? yes([...g, "Ju"], ...list(k, g), "Jupiter looks at them") : null; });
put("10.10", "marriage children", "+ A happy partner, with children.", (k) => { const l = k.lord(7), g = [2, 7, 11].map((h) => k.in(h, l).filter((x) => k.soft(x))); return g.filter((x) => x.length).length >= 2 ? yes([l, ...g.flat()], k.putLord(7), `${k.names(g.flat())} in the second, seventh or eleventh from it`) : null; });
["east", "south", "west", "north"].forEach((way, e) => put("10.12", "marriage", `~ The partner comes from the ${way}.`, (k) => { const g = k.strongest([...new Set<Graha>([...k.in(7, "As", SEVEN), k.lord(7), "Ve"])]); return k.stuff(g) === e ? yes([g], `The strongest of the planets in the seventh, its lord and Venus is ${k.put(g)}`) : null; }));
as("period");
for (const g of GRAHAS) put("10.13", "marriage", "+ Marriage comes in this planet's period.", (k) => { const how = [k.h(g) === 7 ? "is in the seventh" : "", g !== "Ra" && g !== "Ke" && k.sees(g, k.at(7)) ? "looks at the seventh" : "", k.lord(7) === g ? "rules the seventh" : ""].filter(Boolean); return how.length ? yes([g], `${k.name(g)} ${how.join(" and ")}`) : null; }, { lords: [g] });
for (const g of SEVEN) put("10.14", "marriage", "+ Marriage comes in this planet's period, when Jupiter passes a sign trine to the sign or navamsa of the seventh lord.", (k) => { const l = k.lord(7); return k.strongest([...new Set<Graha>([k.host(l), LORDS[k.nav(l)], "Ve", "Mo"])]) === g ? yes([g], `${k.name(g)} is the strongest of Venus, the Moon and the lords of the sign and navamsa that hold the seventh lord ${k.name(l)}`) : null; }, { lords: [g] });
as("yoga");
put("10.15", "marriage", "loss-[marriage] The partner is lost.", (k) => { const l = k.lord(7), b = harm(k, k.at(7)).filter((g) => g !== l); return (k.fallen(l) || foe(k, l) || k.combust(l)) && b.length ? yes([l, ...b], `${k.putLord(7)}, ${k.combust(l) ? "lost in the Sun's light" : k.fallen(l) ? "its fall" : "a foe's sign"}`, `${k.names(b)} hold or see the seventh`) : null; });

// ================================================================ 11. women's charts
as("yoga");
([[1, "self", "she is beautiful", "her looks suffer"], [4, "character", "she keeps good company and is faithful", "her company and her faith suffer"], [7, "marriage", "her husband is good and she is well loved", "her husband and her welfare suffer"], [8, "marriage", "her marriage is long and fortunate", "the fortune of her marriage suffers"], [9, "children", "she is blessed with children", "her children suffer"]] as [number, string, string, string][]).forEach(([h, t, good, ill]) => {
  put("11.1", t, h === 4 ? `women+ For a woman: ${good}.` : `+ For a woman: ${good}.`, (k) => { const g = k.in(h); return g.length && g.every((x) => k.soft(x) || x === k.lord(h)) ? yes(g, ...list(k, g)) : null; });
  put("11.1", t, h === 4 ? `women- For a woman: ${ill}.` : `- For a woman: ${ill}.`, (k) => { const g = k.in(h).filter((x) => k.hard(x) && x !== k.lord(h)); return g.length && !k.in(h).some((x) => k.soft(x)) ? yes(g, ...list(k, g)) : null; });
});
const lamps = (k: Kit, even: boolean) => k.odd("As") !== even && k.odd("Mo") !== even;
put("11.2", "marriage children wealth character", "+ For a woman: good sons, a good husband, ornaments, wealth and an excellent character.", (k) => { const a = k.seenBy("As").filter((g) => k.soft(g)), b = k.seenBy("Mo").filter((g) => k.soft(g)); return lamps(k, true) && a.length && b.length ? yes(["Mo", ...a, ...b], "The ascendant and the Moon are in even signs", `${k.names([...new Set([...a, ...b])])} look at them`) : null; });
put("11.2", "character marriage", "women- For a woman: of a man's nature, crooked of mind, beyond her husband's control, fierce to him and poor.", (k) => { const a = harm(k, k.sign("As")), b = harm(k, k.sign("Mo")).filter((g) => g !== "Mo"); return lamps(k, false) && a.length && b.length ? yes(["Mo", ...a, ...b], "The ascendant and the Moon are in odd signs", `${k.names([...new Set([...a, ...b])])} join or see them`) : null; });
/** Navamsa sign on the western horizon. */
const setting = (k: Kit) => mod(k.nav("As") + 6, 12);
const KINDLORD: Graha[] = ["Mo", "Me", "Ju", "Ve"];
const seventhWhy = (k: Kit) => `The seventh is ${k.signName(k.at(7))}, and its navamsa is ${k.signName(setting(k))}`;
put("11.3", "marriage", "+ For a woman: her husband is brilliant, famous, learned and wealthy.", (k) => (KINDLORD.includes(k.lord(7)) && KINDLORD.includes(LORDS[setting(k)]) ? yes([k.lord(7)], seventhWhy(k)) : null));
put("11.3", "marriage", "- For a woman: her husband is ill-formed, dull, a gambler or without money. || loss-[marriage] For a woman: the couple is separated.", (k) => (!KINDLORD.includes(k.lord(7)) && !KINDLORD.includes(LORDS[setting(k)]) ? yes([k.lord(7)], seventhWhy(k)) : null));
put("11.3", "marriage", "loss-[marriage] For a woman: widowed.", (k) => { const g = k.in(7); return g.length > 1 && g.every((x) => k.hard(x)) ? yes(g, ...list(k, g)) : null; });
put("11.3", "marriage", "~ For a woman: she marries again.", (k) => { const g = k.in(7); return g.some((x) => k.hard(x)) && g.some((x) => k.soft(x)) ? yes(g, ...list(k, g)) : null; });
put("11.3", "marriage", "loss-[marriage] For a woman: her husband dies before her.", (k) => { const g = k.in(8).filter((x) => k.hard(x)); return g.length && !k.in(2).some((x) => k.soft(x)) ? yes(g, ...list(k, g)) : null; });
put("11.3", "longevity marriage", "death- For a woman: she dies before her husband.", (k) => { const g = k.in(8).filter((x) => k.hard(x)), b = k.in(2).filter((x) => k.soft(x)); return g.length && b.length ? yes([...g, ...b], ...list(k, [...g, ...b])) : null; });
put("11.4", "children", "- For a woman: few children.", (k) => (k.h("Mo") === 5 && [7, 5, 1, 4].includes(k.sign("Mo")) ? yes(["Mo"], k.put("Mo")) : null));
put("11.4", "health", "illness- For a woman: disease of the womb.", (k) => (["Sa", "Ma", "Su"].includes(LORDS[setting(k)]) ? yes([LORDS[setting(k)]], seventhWhy(k)) : null));
put("11.4", "character", "women- For a woman: unfaithful.", (k) => { const g = k.in(4).filter((x) => k.hard(x)); return g.length ? yes(g, ...list(k, g)) : null; });
put("11.4", "character", "women- For a woman: of loose life.", (k) => { const own: Graha[] = ["Ma", "Sa"], in2 = (x: Graha | "As") => own.includes(k.host(x)) || own.includes(LORDS[k.nav(x)]); return (["As", "Mo", "Ve"] as const).every(in2) ? yes(["Mo", "Ve"], "The ascendant, the Moon and Venus are all in signs or navamsas of Mars or Saturn") : null; });
put("11.5", "self marriage", "+ For a woman: beautiful hips and a fortunate married life.", (k) => (KINDLORD.includes(k.lord(7)) || KINDLORD.includes(LORDS[setting(k)]) ? yes([k.lord(7)], seventhWhy(k)) : null));
put("11.5", "character", "+ For a woman: virtuous, with many good qualities.", (k) => ([k.sign("Mo"), k.sign("As"), k.at(4)].every((s) => help(k, s).filter((g) => !(g === "Mo" && s === k.sign("Mo"))).length) ? yes(["Mo"], "Gentle planets join or see the Moon, the ascendant and the fourth house") : null));
put("11.5", "children wealth fortune", "+ For a woman: happiness, children, wealth and good qualities.", (k) => { const g = [5, 9].flatMap((h) => k.in(h)); return k.in(5).some((x) => k.soft(x)) && k.in(9).some((x) => k.soft(x)) && !g.some((x) => k.hard(x)) ? yes(g, ...list(k, g)) : null; });
put("11.5", "children", "loss-[children] For a woman: no children, or children who die.", (k) => { const g = [5, 9].flatMap((h) => k.in(h)).filter((x) => k.hard(x) && k.unable(x)); return g.length ? yes(g, ...g.map((x) => `${k.put(x)}, weak`)) : null; });
/** 11.6-8: what the thirtieth part of the Moon or the ascendant, whichever is stronger, says of a woman; by lord of the sign, then by lord of the part. */
as("division");
const PARTS: Graha[] = ["Ma", "Sa", "Ju", "Me", "Ve"];
([["6", ["Ma"], "women- corrupt|women- a servant and unfaithful|women+ of good character and prosperous|conduct- deceitful|women- given to faults"],
  ["6", ["Ve"], "women- given to many faults|women- goes to another husband|+ honoured|+ wise|+ famous"],
  ["6", ["Me"], "conduct- deceitful|women- like a eunuch|women+ virtuous|+ rich in good qualities|women- full of longing"],
  ["7", ["Mo"], "women- does as she pleases|loss-[marriage] destroys her husband|+ of greatly honoured qualities|+ skilled in crafts|+ of good conduct"],
  ["7", ["Ju"], "+ rich in good qualities|women~ of little passion|+ of many good qualities|+ skilled in crafts|women+ very virtuous"],
  ["7", ["Sa"], "- a servant|women- attached to another man|+ with a husband who depends on her|women- unfaithful|loss-[children wealth] without children or money"],
  ["7", ["Su"], "women- a bad wife|women- of low conduct|+ the wife of a ruler|women- of a man's ways|women- attached to another man"]] as [string, Graha[], string][]).forEach(([v, [lord], text]) => text.split("|").forEach((line, i) => {
  const [, mark, what] = /^([^\s[]+(?:\[[^\]]*\])?) (.+)$/.exec(line)!;
  put(`11.${v}`, "character marriage", `${mark} For a woman: ${what}.`, (k) => { const x = reference(k, ["As", "Mo"]) as "As" | "Mo"; return k.host(x) === lord && LORDS[k.varga(30, x)] === PARTS[i] ? yes([PARTS[i]], `${x === "As" ? "The ascendant" : "The Moon"}, the stronger of the two, is in ${k.signName(k.sign(x))}, in the thirtieth part ruled by ${k.name(PARTS[i])}`) : null; });
}));
as("star");
const born = (...stars: number[]): When => (k) => (stars.includes(k.star("Mo")) ? yes(["Mo"], `The Moon is in star ${k.star("Mo") + 1} of 27, quarter ${k.quarter("Mo")}`) : null);
([[17, "her husband's elder brother"], [8, "her husband's mother"], [18, "her husband's father"], [15, "her husband's younger brother"]] as [number, string][]).forEach(([s, who]) => put("11.9", "marriage family", `women- For a woman: her birth star is held to bring the death of ${who}.`, born(s)));
put("11.9", "marriage children", "women- For a woman: without children, widowed, bereft of children, left by her husband or poor.", born(13, 5, 8, 17, 23, 18, 2, 7));
as("yoga");
put("11.10", "marriage children fortune", "+ For a woman: honoured among kin, skilled in good works, beautiful and fortunate, dear to her husband, with good sons and a good nature.", (k) => { const g = [...new Set<Graha>([k.host("Mo"), k.lord(7), k.lord(1), k.lord(9)])]; return g.every((x) => !k.dusthana(x) && !k.combust(x) && (k.soft(x) || k.with(x).some((y) => k.soft(y)))) ? yes(g, ...list(k, g)) : null; });
put("11.10", "marriage", "+ For a woman: her happy married life with children lasts as long as gentle planets enrich the eighth.", (k) => { const g = help(k, k.at(8)); return g.length && !harm(k, k.at(8)).length ? yes(g, `${k.names(g)} hold or see the eighth, and no hard planet does`) : null; });

// ================================================================ 12. children (printed chapter 12)
/** Fifth house from the ascendant, from the Moon and from Jupiter. */
const fifths = ["As", "Mo", "Ju"] as const, afflicted = (k: Kit, s: number) => harm(k, s).length > 0 && !help(k, s).length;
const none = "loss-[children] No children at all.", fewSign = (k: Kit) => [7, 1, 5, 4].includes(k.at(5));
put("12.1", "children", "+ Children are assured.", (k) => { const g = [...new Set<Graha>(["Ju", k.lord(5), k.lord(5, "Mo")])], eye = k.seenBy(k.at(5)).filter((x) => k.soft(x) || !k.rules(x).some((h) => bad(h))); return g.every((x) => !k.dusthana(x)) && eye.length ? yes([...g, ...eye], ...list(k, g), `${k.names(eye)} look at the fifth house`) : null; });
put("12.1", "children", "+ Children are assured.", (k) => { const a = k.lord(1), b = k.lord(5); return k.bound(a, b) ? yes([a, b], k.putLord(1), k.putLord(5), k.joined(a, b) ? "They are together" : k.exchange(a, b) ? "Each is in the other's sign" : "They look at each other") : null; });
put("12.2", "children", none, (k) => {
  const all = (f: (s: number) => boolean) => fifths.every((x) => f(k.at(5, x))), lords = [...new Set(fifths.map((x) => k.lord(5, x)))];
  const why = all((s) => afflicted(k, s)) ? "Hard planets and no gentle ones hold or see the fifth" : all((s) => k.hemmed(s)) ? "Hard planets stand on both sides of the fifth" : lords.every((g) => k.dusthana(g)) ? "The lords of the sixth, eighth and twelfth houses hold the lords of the fifth" : "";
  return why ? yes(lords, `${why.startsWith("The lords") ? `The lords of the fifth (${k.names(lords)}) are in the sixth, eighth and twelfth, counting` : `${why}, counting`} from the ascendant, the Moon and Jupiter alike`) : null;
});
const inFifth = (ok: (k: Kit, g: Graha) => boolean): When => (k) => { const g = k.in(5).filter((x) => ok(k, x)); return g.length ? yes(g, ...list(k, g)) : null; };
put("12.3", "children", "+ Has children.", inFifth((k, g) => k.hard(g) && k.own(g)));
put("12.3", "children", "+ Has many children.", (k) => { const o = k.in(5).filter((g) => k.hard(g) && k.own(g)), b = o.length ? k.with(o[0]).filter((g) => k.hard(g)) : []; return b.length ? yes([...o, ...b], ...list(k, [...o, ...b])) : null; });
put("12.3", "children", "loss-[children] Loses children.", inFifth((k, g) => k.soft(g) && high(k, g)));
put("12.3", "children", "- Few children, and only after a long time.", (k) => (fewSign(k) ? yes([k.lord(5)], `The fifth house is ${k.signName(k.at(5))}`) : null));
const late = "- A child comes late, after much effort.";
put("12.4", "children", late, (k) => (fewSign(k) && k.h("Su") === 5 && k.h("Sa") === 8 && k.h("Ma") === 1 ? yes(["Su", "Sa", "Ma"], ...list(k, ["Su", "Sa", "Ma"])) : null));
put("12.4", "children", late, (k) => (fewSign(k) && k.h("Sa") === 1 && k.h("Ju") === 8 && k.h("Ma") === 12 ? yes(["Sa", "Ju", "Ma"], ...list(k, ["Sa", "Ju", "Ma"])) : null));
put("12.4", "children", late, (k) => { const g = k.in(5, "Ju").filter((x) => k.hard(x)), many = k.in(1); return k.h("Mo") === 11 && g.length && many.length >= 3 ? yes(["Mo", "Ju", ...g, ...many], k.put("Mo"), `${k.names(g)} fifth from Jupiter`, `${k.names(many)} in the ascendant`) : null; });
([["Su", "~ Children come by a second wife."], ["Ma", "~ Children come by a second wife."], ["Ve", "~ Children come by a second wife."], ["Sa", "+ Many children."], ["Mo", "- Few children."], ["Me", "- Few children."], ["Ju", "~ Many daughters."]] as [Graha, string][]).forEach(([g, text]) =>
  put("12.5", "children", text, (k) => (k.h(g) === 5 && k.sign(g) === 3 && !k.with(g, SEVEN).length ? yes([g], `${k.put(g)}, alone`) : null)));
const ends = "loss-[children] The family line ends.", hardIn = (k: Kit, ...hs: number[]) => hs.map((h) => k.in(h).filter((g) => k.hard(g)));
put("12.6", "children", ends, (k) => { const [a] = hardIn(k, 4); return a.length && k.h("Ve") === 7 && k.h("Mo") === 10 ? yes([...a, "Ve", "Mo"], ...list(k, [...a, "Ve", "Mo"])) : null; });
put("12.6", "children", ends, (k) => { const g = hardIn(k, 12, 8, 5, 1); return g.every((x) => x.length) ? yes(g.flat(), ...list(k, g.flat())) : null; });
put("12.6", "children", ends, (k) => { const [a] = hardIn(k, 4); return a.length && k.h("Ve") === 7 && k.h("Me") === 7 && k.h("Ju") === 5 ? yes([...a, "Ve", "Me", "Ju"], ...list(k, [...a, "Ve", "Me", "Ju"])) : null; });
put("12.6", "children", ends, (k) => { const g = hardIn(k, 8, 12, 1); return k.h("Mo") === 5 && g.every((x) => x.length) ? yes(["Mo", ...g.flat()], ...list(k, ["Mo", ...g.flat()])) : null; });
put("12.7", "children", "loss-[children] Without a son.", (k) => { const [a] = hardIn(k, 1); return a.length && k.h(k.lord(1)) === 5 && k.h(k.lord(5)) === 3 && k.h("Mo") === 4 ? yes([...a, k.lord(1), k.lord(5), "Mo"], ...list(k, a), k.putLord(1), k.putLord(5), k.put("Mo")) : null; });
put("12.7", "children", "- Suffers on a child's account.", (k) => (k.h("Mo") === 5 && (k.odd("Mo") || isOddNav(k, "Mo")) && k.sees("Su", "Mo") ? yes(["Mo", "Su"], `${k.put("Mo")}, in an odd sign or navamsa`, "The Sun looks at her") : null));
put("12.8", "children", "~ Has an adopted child.", (k) => { const s = k.at(5), sat = k.touch("Sa", s), m = k.more.gulika === s; return ["Sa", "Me"].includes(LORDS[s]) && (sat || m) ? yes(sat ? ["Sa"] : [], `The fifth house is ${k.signName(s)}, ruled by ${k.name(LORDS[s])}`, sat ? "Saturn holds or looks at it" : "Mandi stands in it") : null; });
put("12.8", "children", "~ Has an adopted child.", (k) => { const l = k.lord(5), o = [k.lord(1), k.lord(7)].filter((g) => g !== l); return k.unable(l) && o.length === 2 && !o.some((g) => k.bound(l, g)) ? yes([l], `${k.putLord(5)}, weak`, "It has no tie with the lords of the first and seventh") : null; });
put("12.9", "children", "loss-[children] Loses a child.", (k) => { const l = k.lord(5), w = [12, 6, 8].map((h) => k.lord(h)).filter((g) => g !== l && k.joined(g, l)), why = [k.fallen(l) ? "in its fall" : foe(k, l) ? "in a foe's sign" : "", k.combust(l) ? "lost in the Sun's light" : "", w.length ? `joined by ${k.names(w)}, lord of a hard house` : ""].filter(Boolean); return why.length ? yes([l, ...w], `${k.putLord(5)}, ${why.join(", ")}`) : null; });
put("12.9", "children", "loss-[children] Loses a child.", (k) => { const l = k.lord(5); return k.h(l) === 5 && !k.seenBy(k.at(5)).some((g) => k.soft(g)) ? yes([l], k.putLord(5), "No gentle planet looks at it") : null; });
const maleNav = (k: Kit, g: Graha) => k.nav(g) % 2 === 0;
put("12.10", "children", "+ Many sons; how good they are follows the strength of the fifth lord.", (k) => { const g = [...new Set<Graha>([k.lord(5), "Ju", "Ma", "Su"])]; return g.every((x) => maleNav(k, x)) ? yes(g, `${k.names(g)} are all in odd navamsas`) : null; });
const sexed = (k: Kit, male: boolean) => { const l = k.lord(5), s = k.at(5), who: Graha[] = male ? ["Su", "Ma", "Ju"] : ["Mo", "Ve"], g = who.filter((x) => x !== l && (k.touch(x, s) || k.touch(x, l))), other = (male ? ["Mo", "Ve"] : ["Su", "Ma", "Ju"]) as Graha[]; return (s % 2 === 0) === male && (k.odd(l) === male || maleNav(k, l) === male) && g.length && !other.some((x) => k.sign(x) === s) ? yes([l, ...g], `The fifth house is ${k.signName(s)}, ${male ? "an odd" : "an even"} sign`, k.putLord(5), `${k.names(g)} join or see the fifth or its lord`) : null; };
put("12.11", "children", "~ Sons are born.", (k) => sexed(k, true));
put("12.11", "children", "~ Daughters are born.", (k) => sexed(k, false));
const isOddNav = (k: Kit, g: Graha) => k.nav(g) % 2 === 0;
/** The fertile points: the sum of three longitudes, read by the parity of its sign and navamsa. */
const point = (k: Kit, g: Graha[]) => { const x = g.reduce((s, y) => s + k.lon(y), 0) % 360; return { sign: Math.floor(x / 30), nav: Math.floor((x * 108) / 360) % 12 }; };
const fertile = (g: Graha[], odd: boolean, mixed: boolean): When => (k) => { const p = point(k, g), hits = [p.sign, p.nav].filter((s) => (s % 2 === 0) === odd).length; return hits === (mixed ? 1 : 2) ? yes(g, `The sum of ${k.names(g)} falls in ${k.signName(p.sign)}, navamsa ${k.signName(p.nav)}`) : null; };
put("12.14", "children", "+ For a woman: able to bear children.", fertile(["Ju", "Mo", "Ma"], false, false));
put("12.14", "children", "~ For a woman: children come after effort.", fertile(["Ju", "Mo", "Ma"], false, true));
put("12.14", "children", "+ For a man: strong in seed.", fertile(["Su", "Ve", "Ju"], true, false));
put("12.14", "children", "~ For a man: of middling seed; children come after effort.", fertile(["Su", "Ve", "Ju"], true, true));
/** The tithi and karana of children: five times the Moon less five times the Sun (12.15). */
const childTithi = (k: Kit) => { const x = (5 * (k.lon("Mo") - k.lon("Su")) % 360 + 360) % 360, t = Math.floor(x / 12) + 1, half = Math.floor(x / 6); return { t, n: ((t - 1) % 15) + 1, bright: t <= 15, vishti: half > 0 && half < 57 && half % 7 === 0, fixed: half === 0 || half >= 57 }; };
const CHIDRA = [4, 6, 8, 9, 12, 14];
const childWhy = (k: Kit) => { const c = childTithi(k); return `The tithi of children is ${c.n} of the ${c.bright ? "bright" : "dark"} half${c.vishti ? ", in Vishti karana" : c.fixed ? ", in a fixed karana" : ""}`; };
const onTithi = (ok: (c: ReturnType<typeof childTithi>) => boolean): When => (k) => (ok(childTithi(k)) ? yes(["Mo", "Su"], childWhy(k)) : null);
put("12.15", "children", "+ A child comes without effort.", onTithi((c) => c.bright && !CHIDRA.includes(c.n) && !c.vishti && !c.fixed));
put("12.15", "children", "loss-[children] No child comes of itself.", onTithi((c) => !c.bright || CHIDRA.includes(c.n) || c.vishti || c.fixed));
put("12.16", "children release", "~ The remedy is worship of Krishna with the Purusha hymn.", onTithi((c) => c.vishti || c.fixed));
put("12.16", "children release", "~ The remedy is worship of Subrahmanya.", onTithi((c) => c.n === 6));
put("12.16", "children release", "~ The remedy is worship of the king of serpents.", onTithi((c) => c.n === 4));
put("12.17", "children release", "~ The remedy is hearing the Ramayana.", onTithi((c) => c.n === 9));
put("12.17", "children release", "~ The remedy is the Shravana fast.", onTithi((c) => c.n === 8));
put("12.17", "children release", "~ The remedy is worship of Rudra.", onTithi((c) => c.n === 14));
put("12.17", "children release", "~ The remedy is a gift of food.", onTithi((c) => c.n === 12));
put("12.18", "children release", "~ The remedy is worship of the ancestors.", onTithi((c) => c.t === 30 || c.t === 15));
put("12.18", "children release", "~ In the dark half, worship the serpent king in its first third, Skanda in its second and Hari in its last, with great care after the tenth.", onTithi((c) => !c.bright));
/** The planet that stands in the way of children: the fifth lord, or one in the fifth, weak, badly placed or lord of a hard house (12.19). */
const barred = (k: Kit) => { const l = k.lord(5), low = (g: Graha) => foe(k, g) || k.fallen(g) || k.combust(g) || k.dusthana(g); return [...(low(l) ? [l] : []), ...k.in(5).filter((g) => g !== l && (g === "Ra" || g === "Ke" || low(g) || k.rules(g).some((h) => bad(h))))]; };
put("12.19", "children", "loss-[children] Without children; the cause is read from the god, tree and animal of the planet concerned.", (k) => { const g = barred(k); return g.length ? yes(g, ...list(k, g)) : null; });
([["Su", 20, "an offence against Shiva or Garuda and the curse of the ancestors"], ["Mo", 20, "the displeasure of the mother, of a married lady or of the Goddess"], ["Ma", 20, "a fault toward the village god or Karttikeya, or the curse of an enemy or a kinsman"], ["Me", 20, "a child's curse, the killing of cats or eggs, or Vishnu's anger"],
  ["Ju", 21, "an offence against the family priest, or the cutting of a fruit tree"], ["Ve", 21, "the cutting of a flowering tree, or an offence against a good woman or a cow"], ["Sa", 21, "the felling of a pipal tree, the anger of Yama, or departed spirits"], ["Ra", 22, "the curse of a serpent"], ["Ke", 22, "the curse of a priest"]] as [Graha, number, string][]).forEach(([g, v, why]) =>
  put(`12.${v}`, "children", `loss-[children] Childlessness is laid to ${why}.`, (k) => (barred(k).includes(g) ? yes([g], k.put(g)) : null)));
put("12.22", "children", "loss-[children] Childlessness is laid to the curse of a spirit.", (k) => (k.more.gulika === k.at(5) ? yes([], `Mandi is in the fifth house, ${k.signName(k.at(5))}`) : null));
put("12.22", "children", "loss-[children] Childlessness is laid to the killing of a cow or a young woman.", (k) => { const g = k.in(5, "As", ["Ve", "Mo"]); return k.more.gulika === k.at(5) && g.length ? yes(g, ...list(k, g), "Mandi is with it") : null; });
put("12.22", "children", "loss-[children] Childlessness is laid to the killing of a priest.", (k) => { const g = k.in(5, "As", ["Ju", "Ke"]); return k.more.gulika === k.at(5) && g.length ? yes(g, ...list(k, g), "Mandi is with it") : null; });
as("period");
const childGiver = (k: Kit, g: Graha) => [k.lord(1) === g ? "rules the ascendant" : "", k.lord(7) === g ? "rules the seventh" : "", k.lord(5) === g ? "rules the fifth" : "", g === "Ju" ? "is the planet of children" : "", k.h(g) === 5 ? "is in the fifth" : "", g !== "Ra" && g !== "Ke" && k.sees(g, k.at(5)) ? "looks at the fifth" : ""].filter(Boolean);
for (const g of GRAHAS) put("12.25", "children", "+ A child is born in this planet's period or sub-period.", (k) => { const w = childGiver(k, g); return w.length ? yes([g], `${k.name(g)} ${w.join(" and ")}`) : null; }, { lords: [g] });
const VIM: Graha[] = ["Ke", "Ve", "Su", "Mo", "Ma", "Ra", "Ju", "Sa", "Me"];
for (const g of GRAHAS) put("12.27", "children", "+ A child is born in this planet's period, in the sub-period of a planet that holds, sees or rules the fifth.", (k) => { const a = [1, 7, 5].map((h) => k.lord(h)), x = a.reduce((s, y) => s + k.lon(y), 0) % 360; return VIM[Math.floor((x * 27) / 360) % 9] === g ? yes([g, ...a], `The sum of the lords of the first, seventh and fifth (${a.map((y) => k.name(y)).join(", ")}) falls in a star ruled by ${k.name(g)}`) : null; }, { lords: [g] });
for (const g of SEVEN) put("12.28", "children", "+ A child is born in this planet's period or sub-period.", (k) => { const l = k.lord(5), among = [...new Set<Graha>([l, "Ju", k.host(l), LORDS[k.nav(l)], k.host("Ju"), LORDS[k.nav("Ju")]])]; return k.strongest(among) === g ? yes([g], `${k.name(g)} is the strongest of the fifth lord ${k.name(l)}, Jupiter and the lords of the signs and navamsas they hold`) : null; }, { lords: [g] });

// ================================================================ 13. length of life
as("star");
const noGrace = (k: Kit) => !help(k, k.sign("As")).length;
["the father", "the mother", "the child", "the mother's brother"].forEach((who, i) => put("13.8", "longevity family", `death- Birth here is held to bring the death of ${who}.`, (k) => ([7, 19, 13].includes(k.star("Mo")) && k.quarter("Mo") === i + 1 ? born(7, 19, 13)(k) : null)));
([["death- The father's line is destroyed.", 1, 4], ["death- The mother's line is destroyed.", 2, 3], ["death- The family is destroyed.", 3, 2], ["+[wealth fortune] Prosperity.", 4, 1]] as [string, number, number][]).forEach(([text, mula, ashlesha]) =>
  put("13.8", "longevity family", text, (k) => (noGrace(k) && ((k.star("Mo") === 18 && k.quarter("Mo") === mula) || (k.star("Mo") === 8 && k.quarter("Mo") === ashlesha)) ? yes(["Mo"], `The Moon is in ${k.star("Mo") === 18 ? "Mula" : "Ashlesha"}, quarter ${k.quarter("Mo")}`, "No gentle planet holds or sees the ascendant") : null)));
/** The day's death and the day's illness, by star and quarter; they count only for a birth by day. */
const quarterIn = (k: Kit, t: [number, number][]) => k.day && t.some(([s, q]) => k.star("Mo") === s && k.quarter("Mo") === q);
put("13.8", "longevity", "death- Dies at once: born in the death part of the day's star.", (k) => (quarterIn(k, [[22, 1], [12, 1], [15, 2], [5, 2], [25, 3], [8, 3], [1, 4], [18, 4]]) ? born(k.star("Mo"))(k) : null), { name: "Dina Mrityu" });
put("13.8", "longevity", "death- Dies soon: born in the illness part of the day's star.", (k) => (quarterIn(k, [[8, 1], [25, 1], [1, 2], [18, 2], [11, 3], [21, 3], [14, 4], [4, 4]]) ? born(k.star("Mo"))(k) : null), { name: "Dina Roga" });
as("yoga");
const atEdge = (d: number) => d < 1 || d >= 29;
put("13.9", "longevity", "death- Dies at once.", (k) => { const g = harm(k, k.sign("As")); return atEdge(k.deg("As")) && g.length ? yes(g, `The ascendant is at the joint of two signs, ${k.deg("As").toFixed(1)} degrees in ${k.signName(k.sign("As"))}`, `${k.names(g)} join or see it`) : null; });
/** Within a navamsa of the meeting of a water sign and a fire sign. */
const gandanta = (k: Kit, x: "As" | Graha) => (k.stuff(x) === 3 && k.deg(x) >= 30 - 10 / 3) || (k.stuff(x) === 0 && k.deg(x) < 10 / 3);
const knot = (k: Kit) => (["As", "Mo"] as const).filter((x) => gandanta(k, x)).map((x) => `${x === "As" ? "The ascendant" : "The Moon"} is at ${k.deg(x).toFixed(1)} degrees in ${k.signName(k.sign(x))}, where a water sign meets a fire sign`);
put("13.9", "longevity family", "death- Brings the death of father or mother, or of the child. || +[work] If the child lives, it comes to rule.", (k) => (knot(k).length ? yes(["Mo"], ...knot(k)) : null), { name: "Gandanta" });
const MOON_DEATH = [26, 12, 13, 25, 24, 11, 26, 14, 13, 25, 5, 12], OTHER_DEATH = [8, 9, 22, 22, 25, 14, 4, 23, 18, 20, 21, 10];
const fateful = (k: Kit, x: "As" | "Mo", t: number[]) => Math.floor(k.deg(x)) + 1 === t[k.sign(x)];
put("13.9", "longevity", "death- Dies: the Moon is in her fatal degree, in an angle or the eighth.", (k) => (fateful(k, "Mo", MOON_DEATH) && (k.kendra("Mo") || k.h("Mo") === 8) ? yes(["Mo"], `${k.put("Mo")}, in degree ${Math.floor(k.deg("Mo")) + 1}`) : null));
put("13.10", "longevity", "death- The Moon stands in the degree of death.", (k) => (fateful(k, "Mo", MOON_DEATH) ? yes(["Mo"], `${k.put("Mo")}, in degree ${Math.floor(k.deg("Mo")) + 1}`) : null));
put("13.11", "longevity", "death- Born in the degree of death by the other count; life is soon gone.", (k) => { const x = (["As", "Mo"] as const).filter((y) => fateful(k, y, OTHER_DEATH)); return x.length ? yes(x.includes("Mo") ? ["Mo"] : [], ...x.map((y) => `${y === "As" ? "The ascendant" : "The Moon"} is in degree ${Math.floor(k.deg(y)) + 1} of ${k.signName(k.sign(y))}`)) : null; });
/** 13.12: each holds only while no gentle planet is in an angle. */
const bare = (k: Kit) => !KENDRA.some((h) => k.in(h).some((g) => k.soft(g)));
const quick = (why: (k: Kit) => Graha[] | null): When => (k) => { const g = bare(k) ? why(k) : null; return g ? yes(g, ...list(k, g), "No gentle planet is in an angle") : null; };
const hardAll = (k: Kit, hs: number[]) => { const g = hardIn(k, ...hs); return g.every((x) => x.length) ? g.flat() : null; };
const soon = "death- The child dies soon.";
put("13.12", "longevity", soon, quick((k) => { const e = hardIn(k, 8)[0], a = hardIn(k, ...KENDRA).flat(); return e.length && a.length > 1 ? [...e, ...a] : null; }));
put("13.12", "longevity", soon, quick((k) => hardAll(k, [1, 8])));
put("13.12", "longevity", soon, quick((k) => hardAll(k, [1, 7])));
put("13.12", "longevity", soon, quick((k) => (k.hemmed("As") ? [...k.in(12), ...k.in(2)] : k.hemmed("Mo") ? ["Mo", ...k.in(12, "Mo"), ...k.in(2, "Mo")] : null)));
put("13.12", "longevity", soon, quick((k) => (k.dusthana("Mo") && (k.unable("Mo") || k.light < 0.35) ? ["Mo"] : null)));
put("13.12", "longevity", soon, quick((k) => { const g = k.with("Mo").filter((x) => k.hard(x)); return !k.waxing && [1, 7, 9, 5].includes(k.h("Mo")) && g.length ? ["Mo", ...g] : null; }));
put("13.12", "longevity", soon, quick((k) => hardAll(k, [8, 7])));
const frail = (k: Kit, g: Graha) => k.dusthana(g) && k.unable(g);
([["years", "the ascendant lord or the Moon-sign lord", (k) => [[k.lord(1), k.sign("As")], [k.host("Mo"), k.sign("Mo")]]], ["months", "the lord of the third part", (k) => (["As", "Mo"] as const).map((x) => [LORDS[k.varga(3, x)], k.varga(3, x)])], ["days", "the lord of the navamsa", (k) => (["As", "Mo"] as const).map((x) => [LORDS[k.nav(x)], k.nav(x)])]] as [string, string, (k: Kit) => [Graha, number][]][]).forEach(([unit, who, of]) =>
  put("13.13", "longevity", `death- Dies within as many ${unit} as the number of the sign, ${who} being weak and badly placed.`, (k) => { const g = of(k).filter(([x]) => frail(k, x)); return g.length ? yes(g.map(([x]) => x), ...g.map(([x, s]) => `${k.put(x)}, weak; its sign here is ${k.signName(s)}, number ${s + 1}`)) : null; }));
put("13.13", "longevity", "death- Danger in childhood.", (k) => { const g = hardAll(k, [5, 8]); return g ? yes(g, ...list(k, g)) : null; });
/** Three pairs of signs, each giving long, middle or short life by their mode (13.14). */
const SPAN = ["short", "middle", "long"] as const;
const spanOf = (a: number, b: number) => { const x = a % 3, y = b % 3; return x === 0 ? (["long", "middle", "short"] as const)[y] : x === 1 ? (["middle", "short", "long"] as const)[y] : (["short", "long", "middle"] as const)[y]; };
const pairs = (k: Kit) => { const l = k.lord(1), m = k.host("Mo"), e = k.lord(8); return [[k.varga(3, "As"), k.varga(3, "Mo"), "the thirds of the ascendant and the Moon"], [k.nav(l), k.nav(m), "the navamsas of the ascendant lord and the Moon-sign lord"], [k.varga(12, l), k.varga(12, e), "the twelfths of the ascendant lord and the eighth lord"]].map(([a, b, what]) => ({ span: spanOf(a as number, b as number), why: `${what} are ${k.signName(a as number)} and ${k.signName(b as number)}` })); };
const LIFE = { long: "death+ A long life, past seventy.", middle: "death~ A life of middle length, from thirty-two to seventy.", short: "death- A short life, up to thirty-two." };
for (const s of SPAN) put("13.14", "longevity", LIFE[s], (k) => { const p = pairs(k).filter((x) => x.span === s); return p.length >= 2 ? yes([k.lord(1), k.host("Mo"), k.lord(8)], ...p.map((x) => x.why[0].toUpperCase() + x.why.slice(1))) : null; });
([["long", KENDRA, [3, 6, 9, 12]], ["middle", PANAPHARA, PANAPHARA], ["short", [3, 6, 9, 12], KENDRA]] as [keyof typeof LIFE, readonly number[], readonly number[]][]).forEach(([s, kind, hard]) => {
  put("13.15", "longevity", LIFE[s], (k) => { const g = [...new Set<Graha>([k.lord(1), ...KINDLY])]; return g.every((x) => kind.includes(k.h(x))) ? yes(g, ...list(k, g)) : null; });
  put("13.15", "longevity", LIFE[s], (k) => { const g = [...new Set<Graha>([k.lord(8), ...FIERCE])]; return g.every((x) => hard.includes(k.h(x))) ? yes(g, ...list(k, g)) : null; });
});
const warmth = (k: Kit, a: Graha, b: Graha) => Math.sign(k.friend(a, b) + k.friend(b, a));
([["the lords of the Moon's sign and of the eighth from it", (k) => [k.host("Mo"), k.lord(8, "Mo")]], ["the lords of the ascendant and of the eighth", (k) => [k.lord(1), k.lord(8)]], ["the Sun and the ascendant lord", (k) => ["Su", k.lord(1)]]] as [string, (k: Kit) => [Graha, Graha]][]).forEach(([what, of]) =>
  ([[1, "long", "friends"], [0, "middle", "neutral to each other"], [-1, "short", "enemies"]] as [number, keyof typeof LIFE, string][]).forEach(([w, s, how]) => put("13.15", "longevity", LIFE[s], (k) => { const [a, b] = of(k); return a !== b && warmth(k, a, b) === w ? yes([a, b], `${what[0].toUpperCase() + what.slice(1)}, ${k.name(a)} and ${k.name(b)}, are ${how}`) : null; })));
const outlasts = (k: Kit) => { const g: [Graha, number][] = [[k.lord(1), k.sign("As")], [LORDS[k.nav("As")], k.nav("As")], [k.host("Mo"), k.sign("Mo")], [LORDS[k.nav("Mo")], k.nav("Mo")]]; return g.map(([x, s]) => ({ x, e: LORDS[(s + 7) % 12] })).filter((y) => y.x !== y.e).map((y) => ({ ...y, wins: k.strongest([y.x, y.e]) === y.x })); };
put("13.16", "longevity", LIFE.long, (k) => { const o = outlasts(k); return o.length && o.every((y) => y.wins) ? yes(o.map((y) => y.x), ...o.map((y) => `${k.name(y.x)} is stronger than ${k.name(y.e)}, lord of the eighth from its sign`)) : null; });
put("13.16", "longevity", LIFE.short, (k) => { const o = outlasts(k); return o.length && o.every((y) => !y.wins) ? yes(o.map((y) => y.x), ...o.map((y) => `${k.name(y.x)} is weaker than ${k.name(y.e)}, lord of the eighth from its sign`)) : null; });
put("13.17", "longevity", "death- A short life; or, if the chart gives a middle one, old age reached through struggle and strain.", (k) => { const a = k.lord(1), e = k.lord(8), g = hardAll(k, [8, 12]); return a !== e && k.strongest([a, e]) === e && k.kendra(e) && g ? yes([e, ...g], `${k.putLord(8)}, stronger than the ascendant lord ${k.name(a)}`, ...list(k, g)) : null; });
put("13.20", "fortune", "+ A time of great merit: the whole chart is auspicious.", (k) => { const g = [...new Set<Graha>(["Mo", k.host("Mo"), k.lord(1)])]; return g.every((x) => !k.dusthana(x) && !k.unable(x) && k.touching(x).some((y) => k.soft(y))) ? yes(g, ...list(k, g), "Each is with or seen by a gentle planet") : null; });
put("13.21", "fortune work", "+ Many merits and the splendid fortune of a ruler. || death+ Wards off death and gives a long life.", (k) => { const l = k.lord(1); return k.kendra(l) && k.able(l) && !k.seenBy(l).some((g) => k.hard(g)) && k.seenBy(l).some((g) => k.soft(g)) ? yes([l, ...k.seenBy(l)], k.putLord(1), `Seen by ${k.names(k.seenBy(l))} and by no hard planet`) : null; });
put("13.22", "fortune", "+ Jupiter alone puts many hard troubles to rest.", (k) => (k.h("Ju") === 1 && !k.unable("Ju") && k.mighty("Ju") ? yes(["Ju"], `${k.put("Ju")}, strong and clear of the Sun`) : null));
put("13.23", "fortune character", "+ The waxing Moon takes away every fault of the chart and leads to daily good works.", (k) => { const own = [4, 3, 8, 11]; return k.waxing && [1, 4, 5, 7, 9, 10, 11].includes(k.h("Mo")) && (own.includes(k.sign("Mo")) || own.includes(k.nav("Mo"))) ? yes(["Mo"], `A waxing ${k.put("Mo")}, in the navamsa of ${k.signName(k.nav("Mo"))}`) : null; });
put("13.24", "fortune health character", "+ Enjoys every comfort, does works of merit and is free of illness. || death+ Lives a hundred years.", (k) => { const l = k.lord(1); return k.kendra(l) && k.kendra("Ju") && ![1, 4, 7, 10, 5, 9, 8].some((h) => k.in(h).some((g) => k.hard(g) && g !== l)) ? yes([l, "Ju"], k.putLord(1), k.put("Ju"), "No hard planet is in an angle, a trine or the eighth") : null; });

// ================================================================ 14. illness, death, and where one comes from and goes
/** A planet bears on illness when it holds the sixth, eighth or twelfth, or rules the sixth or joins its lord (14.1). */
const sickly = (k: Kit, g: Graha) => [bad(k.h(g)) ? `is in house ${k.h(g)}` : "", k.lord(6) === g ? "rules the sixth" : "", k.lord(6) !== g && k.joined(g, k.lord(6)) ? `is with the sixth lord, ${k.name(k.lord(6))}` : ""].filter(Boolean);
([["Su", 2, "bilious high fever, burning of the body, epilepsy, diseases of heart and belly, eye, skin and bone, and harm from fire, weapons, poison, beasts, thieves and rulers"],
  ["Mo", 3, "oversleep, lethargy, phlegm, diarrhoea, boils, cold fever, weak digestion, loss of taste, jaundice, a restless mind, blood disorder, and harm from horned and water animals"],
  ["Ma", 4, "thirst, bile and blood disorders, harm from fire, poison and weapons, skin disease, eye disease, abdominal swelling, epilepsy, marrow injury, itching and upper-body disease"],
  ["Me", 5, "mental confusion, loss of speech, diseases of eye, throat and nose, fever of all three humours, poison, skin disease, pallor, bad dreams, itch, falls into fire and exhaustion"],
  ["Ju", 6, "abdominal swelling, fever of the bowel, grief, fainting, phlegm, ear trouble, giddiness, and ills from curses or offences against the learned"],
  ["Ve", 7, "pallor, phlegm and wind, eye trouble, urinary and sexual disease, loss of seed, wasting and loss of looks"],
  ["Sa", 8, "wind and phlegm disease, lameness, exhaustion, confusion, belly pain, inner heat, injury to ribs and limbs, heartache, and blows from wood or stone"],
  ["Ra", 9, "palpitation, skin disease, confusion, poison, foot pain, and harm from serpents and spirits"], ["Ke", 9, "harm from quarrels with the learned and the powerful, and from enemies"]] as [Graha, number, string][]).forEach(([g, v, what]) =>
  put(`14.${v}`, "health", `illness- Prone to ${what}.`, (k) => { const w = sickly(k, g); return w.length ? yes([g], `${k.name(g)} ${w.join(" and ")}`) : null; }));
put("14.9", "health", "illness- Prone to bodily pain, poison, fear of spirits and the impurity of a death in the family.", (k) => { const s = k.more.gulika, h = s === undefined ? 0 : mod(s - k.sign("As"), 12) + 1; return bad(h) ? yes([], `Mandi is in house ${h}`) : null; });
const maSa: Graha[] = ["Ma", "Sa"], under = (k: Kit, x: Graha | number) => maSa.filter((g) => g !== x && k.touch(g, x));
put("14.10", "health", "illness- Has eye disease.", (k) => { const ok = (k.h("Mo") === 12 && k.h("Su") === 2) || (k.h("Mo") === 2 && k.h("Su") === 12), a = under(k, "Mo"), b = under(k, "Su"); return ok && a.length && b.length ? yes(["Mo", "Su", ...a, ...b], k.put("Mo"), k.put("Su"), `${k.names([...new Set([...a, ...b])])} join or see them`) : null; });
put("14.10", "health", "illness- Has ear disease.", (k) => { const all = [under(k, k.at(3)), under(k, k.at(11)), under(k, "Ju")]; return all.every((x) => x.length) ? yes(["Ju", ...all.flat()], `${k.names([...new Set(all.flat())])} join or see the third, the eleventh and Jupiter`) : null; });
const ailing = (k: Kit, hs: number[]) => { const g = hs.flatMap((h) => k.in(h)), lords = g.filter((x) => x === k.lord(6) || x === k.lord(8)), hard = g.filter((x) => k.hard(x) && !lords.includes(x)); return lords.length && hard.length ? [...lords, ...hard] : null; };
put("14.10", "health", "illness- Has belly disease.", (k) => { const g = ailing(k, [5]); return g ? yes(g, ...list(k, g)) : null; });
put("14.10", "health", "illness- Has rectal disease.", (k) => { const g = ailing(k, [7]) ?? ailing(k, [8]); return g ? yes(g, ...list(k, g)) : null; });
put("14.10", "health", "illness- Has disease of the private parts.", (k) => { const g = k.with("Ve"), l = g.filter((x) => x === k.lord(6) || x === k.lord(8)), b = g.filter((x) => k.hard(x) && !l.includes(x)); return l.length && b.length ? yes(["Ve", ...l, ...b], `${k.put("Ve")}, with ${k.names([...l, ...b])}`) : null; });
([["Su", "Fear of fever."], ["Ma", "Wounds and ulcers."], ["Ke", "Wounds and ulcers."], ["Ve", "Disease of the private parts."], ["Ju", "Wasting disease."], ["Sa", "Wind disease."]] as [Graha, string][]).forEach(([g, text]) => put("14.11", "health", `illness- ${text}`, (k) => (k.h(g) === 6 || k.h(g) === 8 ? yes([g], k.put(g)) : null)));
put("14.11", "health", "illness- Boils and carbuncles.", (k) => ([6, 8].includes(k.h("Ra")) && k.sees("Ma", "Ra") ? yes(["Ra", "Ma"], k.put("Ra"), "Mars looks at it") : null));
put("14.11", "health", "illness- Abdominal swelling.", iff((k) => [6, 8].includes(k.h("Sa")) && k.joined("Sa", "Mo"), "Sa", "Mo"));
put("14.11", "health", "illness- Water disease and wasting.", (k) => { const g = k.with("Mo").filter((x) => k.hard(x)); return [6, 8].includes(k.h("Mo")) && !k.waxing && k.stuff("Mo") === 3 && g.length ? yes(["Mo", ...g], `A waning ${k.put("Mo")}, with ${k.names(g)}`) : null; });
/** What death is laid to: the strongest planet in the eighth, or looking at it; failing these, the sign of the eighth and the navamsa of its lord. */
const reaper = (k: Kit) => { const on = k.in(8), eye = k.seenBy(k.at(8)); return on.length ? { g: k.strongest(on), how: "the strongest planet in the eighth" } : eye.length ? { g: k.strongest(eye), how: "the strongest planet looking at an empty eighth" } : null; };
([["Su", 14, "fire, high fever, bile or a weapon"], ["Mo", 14, "cholera, a water disease or wasting of the lungs"], ["Ma", 14, "loss of blood, burning, sorcery or a weapon"], ["Me", 14, "pallor and like disease, or giddiness"], ["Ju", 14, "phlegm, without much suffering"], ["Ve", 14, "disease got from women"], ["Sa", 14, "wind, or the three humours together"],
  ["Ra", 15, "skin disease, tainted food, poison or smallpox"], ["Ke", 15, "an unnatural cause, an enemy's hate, or worms and insects"]] as [Graha, number, string][]).forEach(([g, v, what]) => put(`14.${v}`, "longevity", `death- Dies of ${what}.`, (k) => { const r = reaper(k); return r?.g === g ? yes([g], `${k.name(g)} is ${r.how}`) : null; }));
([[17, "bilious fever, heat and disease of the belly"], [17, "the three humours, fire or a weapon"], [17, "cough, asthma or sharp pain"], [17, "madness, wind or loss of appetite"], [18, "a wild beast, fever, boils or an enemy"], [18, "women, disease of the private parts or a fall"], [18, "brain fever and the three humours"], [18, "disease of the spleen, pallor and sprue"], [19, "a tree, water, wood or a weapon"], [19, "belly pain, loss of appetite or confusion"], [19, "cough, fever and wasting"], [19, "drowning or a water disease"]] as [number, string][]).forEach(([v, what], s) =>
  put(`14.${v}`, "longevity", `death- Dies of ${what}.`, (k) => { const l = k.lord(8), a = k.at(8) === s, b = k.nav(l) === s; return !reaper(k) && (a || b) ? yes([l], "No planet holds or sees the eighth", ...(a ? [`The eighth house is ${k.signName(s)}`] : []), ...(b ? [`The eighth lord, ${k.name(l)}, is in the navamsa of ${k.signName(s)}`] : [])) : null; }));
put("14.20", "longevity", "death- Dies by weapon, fire, tiger or snake.", (k) => { const g = k.in(8).filter((x) => k.hard(x)); return FIERCE.includes(k.lord(8)) && g.length ? yes(g, `The eighth is ${k.signName(k.at(8))}, ruled by ${k.name(k.lord(8))}`, ...list(k, g)) : null; });
put("14.20", "longevity", "death- Dies by a ruler's anger, or by weapon, poison or fire.", (k) => { const g = FIERCE.filter((a) => k.kendra(a) && FIERCE.some((b) => b !== a && k.kendra(b) && k.sees(a, b) && k.sees(b, a))); return g.length > 1 ? yes(g, ...list(k, g), "They look at each other") : null; });
const gentleSeat = (k: Kit) => { const l = k.lord(12), on = k.in(12).filter((g) => k.soft(g)); return [KINDLORD.includes(k.host(l)) && KINDLORD.includes(LORDS[k.nav(l)]) ? `${k.putLord(12)}, in a gentle planet's sign and navamsa` : "", k.with(l).some((g) => k.soft(g)) ? `${k.putLord(12)}, with a gentle planet` : "", on.length ? `${k.names(on)} in the twelfth` : ""].filter(Boolean); };
put("14.21", "longevity", "death+ Dies without suffering.", (k) => (gentleSeat(k).length ? yes([k.lord(12)], ...gentleSeat(k)) : null));
put("14.21", "longevity", "death- Dies in suffering.", (k) => (gentleSeat(k).length ? null : yes([k.lord(12)], `${k.putLord(12)}, neither with a gentle planet nor in its sign and navamsa`, "No gentle planet is in the twelfth")));
const lifted = (k: Kit) => { const l = k.lord(12); return k.exalted(l) ? "in its exaltation" : pal(k, l) ? "in a friend's sign" : k.with(l).some((g) => k.soft(g)) ? "with a gentle planet" : KINDLORD.includes(LORDS[k.nav(l)]) ? "in a gentle planet's navamsa" : ""; };
put("14.22", "release", "+ Goes upward after death, to a good world.", (k) => (lifted(k) ? yes([k.lord(12)], `${k.putLord(12)}, ${lifted(k)}`) : null));
put("14.22", "release", "death-[release] Goes downward after death, to a low world.", (k) => (lifted(k) ? null : yes([k.lord(12)], `${k.putLord(12)}, without exaltation, friend or gentle planet`)));
const beyond = (k: Kit) => { const on = k.in(12); return on.length ? { g: k.strongest(on), why: "stands in the twelfth" } : { g: LORDS[mod(k.nav("As") + 11, 12)], why: "rules the navamsa of the twelfth house; the twelfth itself is empty" }; };
([["Su", "+", "Shiva's mountain, Kailasa"], ["Mo", "+", "Shiva's mountain, Kailasa"], ["Ve", "+", "heaven"], ["Ma", "~", "the earth again"], ["Me", "+", "Vishnu's world, Vaikuntha"], ["Sa", "-", "the world of Yama"], ["Ju", "+", "the world of Brahma"], ["Ra", "~", "other islands"], ["Ke", "-", "hell"]] as [Graha, string, string][]).forEach(([g, t, to]) =>
  put("14.23", "release", `${t === "-" ? "death-[release]" : t} After death goes to ${to}.`, (k) => { const b = beyond(k); return b.g === g ? yes([g], `${k.name(g)} ${b.why}`) : null; }));
([[9, "past", "was"], [5, "next", "is"]] as [number, string, string][]).forEach(([h, turn, be]) => {
  put("14.25", "release", `+ The ${turn} birth ${be} in the land of the gods.`, (k) => (k.exalted(k.lord(h)) ? yes([k.lord(h)], `${k.putLord(h)}, its exaltation`) : null));
  put("14.25", "release", `- The ${turn} birth ${be} in another land, beyond India.`, (k) => (!k.exalted(k.lord(h)) && (k.fallen(k.lord(h)) || foe(k, k.lord(h))) ? yes([k.lord(h)], `${k.putLord(h)}, ${k.fallen(k.lord(h)) ? "its fall" : "a foe's sign"}`) : null));
  put("14.25", "release", `~ The ${turn} birth ${be} in India.`, (k) => (!k.exalted(k.lord(h)) && !k.fallen(k.lord(h)) && !foe(k, k.lord(h)) ? yes([k.lord(h)], `${k.putLord(h)}, its own, a friend's or a neutral sign`) : null));
  ([["Ju", "the land between the Himalaya and the Vindhya"], ["Ve", "a land of sacred rivers"], ["Mo", "a land of sacred rivers"], ["Me", "holy places"], ["Sa", "a foreign and despised land"], ["Su", "mountain and forest"], ["Ma", "the land of Magadha"]] as [Graha, string][]).forEach(([g, land]) => put("14.26", "release", `~ The ${turn} birth ${be} in ${land}.`, (k) => (k.lord(h) === g ? yes([g], k.putLord(h)) : null)));
  const dorsal = [1, 3, 8, 0, 9];
  put("14.27", "release", `birth- In the ${turn} birth, a tree, a creeper or the like.`, (k) => { const l = k.lord(h), g = k.with(l).filter((x) => k.hard(x)); return k.mode(l) === 1 && dorsal.includes(k.sign(l)) && g.length ? yes([l, ...g], `${k.putLord(h)}, with ${k.names(g)}, in a fixed sign that rises by its back`) : null; });
  put("14.28", "release", `+ In the ${turn} birth, a human being.`, (k) => { const l = k.lord(h), a = k.lord(1); return high(k, l) || (k.host(l) !== a && k.friend(a, k.host(l)) === 1) ? yes([l], `${k.putLord(h)}, ${high(k, l) ? "in its own sign or exaltation" : "in the sign of a friend of the ascendant lord"}`) : null; });
  put("14.28", "release", `birth- In the ${turn} birth, an animal.`, (k) => { const l = k.lord(h), a = k.lord(1); return !high(k, l) && !k.fallen(l) && k.host(l) !== a && k.friend(a, k.host(l)) === 0 ? yes([l], `${k.putLord(h)}, in a sign neutral to the ascendant lord`) : null; });
  put("14.28", "release", `birth- In the ${turn} birth, a bird.`, (k) => { const l = k.lord(h), a = k.lord(1); return !high(k, l) && k.host(l) !== a && (k.fallen(l) || k.friend(a, k.host(l)) === -1) ? yes([l], `${k.putLord(h)}, ${k.fallen(l) ? "its fall" : "a sign hostile to the ascendant lord"}`) : null; });
});
put("14.29", "release", "~ Past and next births are in one's own place.", (k) => { const a = k.lord(9), b = k.lord(5); return a !== b && k.joined(a, b) ? yes([a, b], k.putLord(9), k.putLord(5)) : null; });

// ================================================================ 15. judging a house
/** What each house is asked about, and the words for it. */
const AFFAIR: Record<number, [string, string]> = { 1: ["self", "body and standing"], 2: ["wealth family", "wealth, speech and family"], 3: ["siblings", "brothers, sisters and courage"], 4: ["home mother", "mother, home and comfort"], 5: ["children mind", "children and judgment"], 6: ["rivals health", "enemies, debts and illness"],
  7: ["marriage", "marriage"], 8: ["longevity", "length of life"], 9: ["fortune father", "fortune, father and good works"], 10: ["work fame", "work and honour"], 11: ["gains", "gains"], 12: ["wealth", "spending and loss"] };
const eachGood = (f: (h: number, topics: string, of: string) => void) => GOOD_HOUSE.forEach((h) => f(h, AFFAIR[h][0], AFFAIR[h][1]));
/** The five ties of this book (15.30): in each other's signs, together, seeing each other, or standing in an angle or a trine from each other. Says which. */
const tie = (k: Kit, a: Graha, b: Graha) => (a === b ? "" : k.joined(a, b) ? "are together" : k.exchange(a, b) ? "stand in each other's signs" : k.sees(a, b) && k.sees(b, a) ? "look at each other" : k.kendra(a, b) ? "are in angles from each other" : [5, 9].includes(k.h(a, b)) ? "are in trine to each other" : "");
const tied = (k: Kit, a: Graha, b: Graha) => `${k.name(a)} and ${k.name(b)} ${tie(k, a, b)}`;
/** Lord of the twenty-second third counted from the ascendant, the Moon or a house: the third that stands in the eighth sign (the khara drekkana). */
const grim = (k: Kit, from: "As" | "Mo" = "As", h = 1) => LORDS[(k.varga(3, from) + h - 1 + 7) % 12];
const weakest = (k: Kit, g: Graha[]) => { let rest = [...new Set(g)]; while (rest.length > 1) { const top = k.strongest(rest); rest = rest.filter((x) => x !== top); } return rest[0]; };
as("house");
eachGood((h, topics, of) => {
  const lord = (k: Kit) => k.lord(h), foes = (k: Kit) => harm(k, k.at(h)).filter((g) => g !== lord(k));
  put("15.1", topics, `+ The house of ${of} gives its results in full.`, (k) => { const g = [...new Set([...help(k, k.at(h)), ...(k.touch(lord(k), k.at(h)) || k.h(lord(k)) === h ? [lord(k)] : [])])].filter((x) => !k.fallen(x) && !k.combust(x) && !foe(k, x)); return g.length && !foes(k).length ? yes(g, `${k.names(g)} ${g.length > 1 ? "hold or see" : "holds or sees"} house ${h}, and no hard planet does`) : null; });
  const ring = (k: Kit) => [2, 4, 5, 7, 9, 10].flatMap((n) => k.in(n, k.at(h)));
  put("15.2", topics, `+ The house of ${of} thrives.`, (k) => { const g = ring(k), good = g.filter((x) => k.soft(x) || x === lord(k)); return good.length > 1 && good.length === g.length && !foes(k).length ? yes(good, `Counted from house ${h}, only ${k.names(good)} ${good.length > 1 ? "hold" : "holds"} its angles, trines and second`) : null; });
  put("15.2", topics, `- The house of ${of} is ruined.`, (k) => { const g = ring(k), ill = g.filter((x) => k.hard(x) && x !== lord(k)); return ill.length > 1 && ill.length === g.length ? yes(ill, `Counted from house ${h}, only ${k.names(ill)} hold its angles, trines and second`) : null; });
  put("15.3", topics, `- The house of ${of} is destroyed.`, (k) => { const l = lord(k), why = k.h(l) === 8 ? "in the eighth" : k.combust(l) ? "lost in the Sun's light" : k.fallen(l) ? "in its fall" : foe(k, l) ? "in a foe's sign" : ""; return why && !k.touching(l).some((g) => k.soft(g)) ? yes([l], `${k.putLord(h)}, ${why}`, "No gentle planet is with it or looks at it") : null; });
  put("15.4", topics, `- The house of ${of} is destroyed.`, (k) => { const g = [6, 8, 12].map((n) => k.in(n, k.at(h)).filter((x) => k.hard(x))); return g.every((x) => x.length) ? yes(g.flat(), `${k.names(g.flat())} hold the sixth, eighth and twelfth from house ${h}`) : null; });
  const sunk = (k: Kit) => { const l = lord(k), on = k.in(h).filter((g) => k.rules(g).some((n) => bad(n)) && g !== l); return [...(k.dusthana(l) ? [k.putLord(h)] : []), ...on.map((g) => `${k.name(g)}, lord of a hard house, is in house ${h}`)]; };
  const eye = (k: Kit) => k.seenBy(k.at(h)).filter((g) => k.soft(g));
  put("15.5", topics, `- The house of ${of} is destroyed.`, (k) => (sunk(k).length && !eye(k).length ? yes([lord(k)], ...sunk(k), "No gentle planet looks at the house") : null));
  put("15.5", topics, `+ The house of ${of} brings happiness in spite of its harm.`, (k) => (sunk(k).length && eye(k).length ? yes([lord(k), ...eye(k)], ...sunk(k), `${k.names(eye(k))} ${eye(k).length > 1 ? "look" : "looks"} at the house`) : null));
});
/** The planets that stand for each house (15.17). */
const SIGNIFIES: Record<number, Graha[]> = { 1: ["Su"], 2: ["Ju"], 3: ["Ma"], 4: ["Mo", "Me"], 5: ["Ju"], 6: ["Sa", "Ma"], 7: ["Ve"], 8: ["Sa"], 9: ["Su", "Ju"], 10: ["Ju", "Su", "Me", "Sa"], 11: ["Ju"], 12: ["Sa"] };
eachGood((h, topics, of) => {
  const s = SIGNIFIES[h];
  put("15.6", topics, `- The house of ${of} is surely lost.`, (k) => { const g = [...new Set<Graha>([k.lord(h), ...s])], at = k.at(h), cut = [...k.in(4, at), ...k.in(8, at), ...k.in(12, at), ...k.in(5, at), ...k.in(9, at)].filter((x) => k.hard(x)); const signs = [k.hemmed(at) ? "Hard planets stand on both sides of the house" : "", harm(k, at).length && !help(k, at).length ? `Only hard planets (${k.names(harm(k, at))}) hold or see it` : "", cut.length > 2 ? `${k.names(cut)} hold its fourth, eighth, twelfth, fifth or ninth` : ""].filter(Boolean); return g.every((x) => !k.able(x)) && g.some((x) => k.unable(x)) && signs.length > 1 ? yes(g, `${k.names(g)}, its lord and the planet that stands for it, are without strength`, ...signs) : null; });
  put("15.25", topics, `+ The house of ${of} brings happiness.`, (k) => { const g = [...new Set<Graha>([k.lord(h), ...s])]; return g.every((x) => k.able(x) && !k.dusthana(x)) && !harm(k, k.at(h)).filter((x) => x !== k.lord(h)).length ? yes(g, ...list(k, g), "The house, its lord and the planet that stands for it are strong") : null; });
});
([["Su", 9], ["Mo", 4], ["Ma", 3], ["Ju", 5], ["Ve", 7], ["Sa", 8]] as [Graha, number][]).forEach(([g, h]) => put("15.26", AFFAIR[h][0], `- Some say the house of ${AFFAIR[h][1]} suffers when the planet that stands for it is in it.`, inHouse(g, h)));
as("period");
// 15.7, 12: whose period breaks a house and whose builds it.
eachGood((h, topics, of) => SEVEN.forEach((g) => {
  put("15.7", topics, `- This planet's period is hard on the house of ${of}.`, (k) => { const at = k.at(h), role = [k.lord(8, at) === g ? "rules the eighth from it" : "", grim(k, "As", h) === g ? "rules the twenty-second third from it" : "", [6, 7, 8].includes(k.h(g, at)) ? `is in the ${ORDINAL[k.h(g, at)]} from it` : ""].filter(Boolean); return role.length > 1 && k.unable(g) && k.lord(h) !== g ? yes([g], `${k.name(g)}, weak, ${role.join(" and ")}`) : null; }, { lords: [g] });
  put("15.7", topics, `+ This planet's period brings the house of ${of} to success.`, (k) => { const at = k.at(h), n = k.h(g, at), ok = k.hard(g) ? [3, 6, 11].includes(n) : [1, 4, 5, 7, 9, 10].includes(n); return k.able(g) && (ok || k.friend(g, k.lord(h)) === 1) && !bad(k.h(g)) ? yes([g], `${k.name(g)}, strong, ${ok ? `is in the ${ORDINAL[n]} from it` : `is a friend of its lord, ${k.name(k.lord(h))}`}`) : null; }, { lords: [g] });
  put("15.12", topics, `- This planet's period is hard on the house of ${of}.`, (k) => { const l = k.lord(h); return g !== l && k.bond(g, l) === -2 ? yes([g, l], `${k.name(g)} is a bitter enemy of its lord, ${k.name(l)}`) : null; }, { lords: [g] });
}));
GRAHAS.forEach((g) => put("15.8", "fortune", "- This planet's period brings ruin to the houses it touches.", (k) => {
  const role = [k.lord(3) === g ? "rules the third" : "", k.lord(3, "Mo") === g ? "rules the third from the Moon" : "", k.h(g) === 8 ? "is in the eighth" : "", g !== "Ra" && g !== "Ke" && k.sees(g, k.at(8)) ? "looks at the eighth" : "", g === "Sa" ? "is Saturn" : "", grim(k) === g ? "rules the twenty-second third" : "", k.more.gulika !== undefined && LORDS[k.more.gulika] === g ? "rules the sign of Mandi" : "", g === "Ra" ? "is Rahu" : ""].filter(Boolean);
  const low = g === "Ra" ? k.dusthana(g) : k.unable(g) && k.dusthana(g), by = k.touching(g).filter((x) => k.hard(x));
  return role.length && low && by.length ? yes([g, ...by], `${k.put(g)}, weak and badly placed: it ${role.join(" and ")}`, `${k.names(by)} ${by.length > 1 ? "join or see" : "joins or sees"} it`) : null;
}, { lords: [g] }));
as("lord");
eachGood((h, topics, of) => {
  put("15.9", topics, `+ The house of ${of} prospers.`, (k) => { const a = k.lord(1); return k.h(a) === h ? yes([a], k.putLord(1)) : null; });
  if (h > 1) put("15.27", topics, `+ Happiness comes through the house of ${of}.`, (k) => { const a = k.lord(1), l = k.lord(h); return a !== l && k.joined(a, l) && k.able(l) ? yes([a, l], `${k.putLord(h)}, strong, is with the ascendant lord ${k.name(a)}`) : null; });
  if (h > 1) put("15.27", topics, `- Trouble comes through the house of ${of}.`, (k) => { const a = k.lord(1), l = k.lord(h); return a !== l && k.joined(a, l) && k.unable(l) ? yes([a, l], `${k.putLord(h)}, weak, is with the ascendant lord ${k.name(a)}`) : null; });
});
[6, 8, 12].forEach((h) => {
  put("15.9", AFFAIR[h][0], `- ${h === 6 ? "Enemies, debts and illness" : h === 8 ? "Hindrance and disgrace" : "Loss and expense"} weigh very heavily.`, (k) => { const a = k.lord(1); return k.h(a) === h && !k.able(a) ? yes([a], `${k.putLord(1)}, without strength`) : null; });
  put("15.9", AFFAIR[h][0], `~ ${h === 6 ? "Enemies, debts and illness" : h === 8 ? "Hindrance and disgrace" : "Loss and expense"} come, but lightly.`, (k) => { const a = k.lord(1); return k.h(a) === h && k.able(a) ? yes([a], `${k.putLord(1)}, strong`) : null; });
  put("15.19", AFFAIR[h][0], `+ ${h === 6 ? "Enemies, debts and illness" : h === 8 ? "Hindrance and disgrace" : "Loss and expense"} melt away.`, (k) => { const g = k.in(h); return g.length && g.every((x) => k.soft(x)) ? yes(g, ...list(k, g)) : null; });
  put("15.19", AFFAIR[h][0], `- ${h === 6 ? "Enemies, debts and illness" : h === 8 ? "Hindrance and disgrace" : "Loss and expense"} grow.`, (k) => { const g = k.in(h); return g.length && g.every((x) => k.hard(x)) ? yes(g, ...list(k, g)) : null; });
});
as("yoga");
put("15.10", "self fortune", "+ The ascendant lord helps the house it stands in even when it is harsh by nature or also rules a hard house.", (k) => { const a = k.lord(1); return FIERCE.includes(a) || k.rules(a).some((h) => bad(h)) ? (k.dusthana(a) ? null : yes([a], k.putLord(1))) : null; });
put("15.10", "children", "+ A son is born soon.", (k) => { const g = k.seenBy("Ma").filter((x) => k.soft(x)); return k.lord(1) === "Ma" && k.h("Ma") === 5 && g.length ? yes(["Ma", ...g], k.putLord(1), `${k.names(g)} ${g.length > 1 ? "look" : "looks"} at it`) : null; });
put("15.13", "fortune", "~ A planet at the joint of two houses gives no result, however strong it is.", (k) => { const g = SEVEN.filter((x) => (high(k, x) || pal(k, x)) && Math.abs(mod(k.deg(x) - k.deg("As"), 30) - 15) < 1); return g.length ? yes(g, ...g.map((x) => `${k.put(x)}, at ${k.deg(x).toFixed(1)} degrees, within a degree of the joint of two houses`)) : null; });
as("house");
eachGood((h, topics, of) => {
  put("15.18", topics, `+ Gentle planets make the house of ${of} grow.`, (k) => { const g = k.in(h); return g.length && g.every((x) => k.soft(x)) ? yes(g, ...list(k, g)) : null; });
  put("15.18", topics, `- Hard planets make the house of ${of} waste.`, (k) => { const g = k.in(h); return g.length && g.every((x) => k.hard(x)) ? yes(g, ...list(k, g)) : null; });
});
as("lord");
put("15.28", "fortune", "+ The ascendant lord, well dignified and with a strong house lord, brings that house to full enjoyment.", (k) => { const a = k.lord(1), g = k.with(a, SEVEN).filter((x) => k.able(x)); return well(k, a) && g.length ? yes([a, ...g], `${k.putLord(1)}, well dignified`, ...g.map((x) => `${k.name(x)}, lord of house ${k.rules(x).join(" and ")}, is strong and with it`)) : null; });
put("15.28", "fortune", "- The ascendant lord, badly placed and with a weak house lord, spoils that house.", (k) => { const a = k.lord(1), g = k.with(a, SEVEN).filter((x) => k.unable(x)); return !well(k, a) && g.length ? yes([a, ...g], `${k.putLord(1)}, without dignity`, ...g.map((x) => `${k.name(x)}, lord of house ${k.rules(x).join(" and ")}, is weak and with it`)) : null; });
put("15.29", "fortune", "+ A planet in its own good house gives that house's results; the hard house it also rules does no harm.", (k) => { const g = FIVE.filter((x) => k.own(x) && !k.dusthana(x) && k.rules(x).some((h) => bad(h))); return g.length ? yes(g, ...g.map((x) => `${k.put(x)}, its own sign, also rules house ${k.rules(x).filter((h) => bad(h)).join(" and ")}`)) : null; });

// ================================================================ 16. the houses one by one
as("yoga");
([["Su", "brave and fierce, broad of arm and square of body, strong-boned, with little hair, dark red skin and honey-coloured eyes"], ["Mo", "soft-spoken and gentle, full in body, fair and lovely to see, with fine dark hair"], ["Ma", "slim at the waist, with curly shining hair and piercing eyes, ruddy, fierce and generous"], ["Me", "grass-dark, sweet-spoken and fond of jokes, with long reddish eyes, visible veins and even limbs"],
  ["Ju", "large of body, with a raised chest, golden colour, tawny hair and eyes, a deep voice and the finest mind"], ["Ve", "lovely, with dark curly hair, wide eyes and strong limbs, fond of colourful dress"], ["Sa", "tall and thin, dark, with sunken eyes, visible veins, large nails and teeth, slow, harsh and quick to anger"]] as [Graha, string][]).forEach(([g, look]) =>
  put("16.1", "self", `~ The body is ${look}.`, (k) => (LORDS[k.nav("As")] === g ? yes([g], `The rising navamsa is ${k.signName(k.nav("As"))}, ruled by ${k.name(g)}`) : null)));
([["Su", "dark red"], ["Mo", "fair"], ["Ma", "red"], ["Me", "dark as grass"], ["Ju", "golden"], ["Ve", "bright, dark and light mixed"], ["Sa", "dark"]] as [Graha, string][]).forEach(([g, hue]) =>
  put("16.1", "self", `~ The complexion is ${hue}.`, (k) => (LORDS[k.nav("Mo")] === g ? yes([g, "Mo"], `The Moon is in the navamsa of ${k.signName(k.nav("Mo"))}, ruled by ${k.name(g)}`) : null)));
put("16.2", "wealth fame fortune self", "+ Wealthy, honoured by rulers, handsome, fearless and blessed in family. || death+ Long-lived.", (k) => { const l = k.lord(1), on = k.in(1).filter((g) => k.soft(g)); return (k.kendra(l) || k.trikona(l)) && !k.combust(l) && high(k, l) && !k.kendra(k.lord(8)) && on.length ? yes([l, ...on], k.putLord(1), `The eighth lord, ${k.name(k.lord(8))}, is outside the angles`, `${k.names(on)} in the ascendant`) : null; });
put("16.3", "home family", "+ Lives in a good place among good people.", (k) => { const l = k.lord(1), g = k.with(l).filter((x) => k.soft(x)); return g.length ? yes([l, ...g], `${k.putLord(1)}, with ${k.names(g)}`) : null; });
put("16.3", "home work", "+ Lives under a powerful ruler's protection.", (k) => { const l = k.lord(1), g = k.with(l, SEVEN).filter((x) => k.strong(x) && !k.combust(x)); return g.length ? yes([l, ...g], `${k.putLord(1)}, with ${k.names(g)}, strong`) : null; });
put("16.3", "work fame", "+ Becomes a ruler.", (k) => (k.exalted(k.lord(1)) ? yes([k.lord(1)], `${k.putLord(1)}, its exaltation`) : null));
put("16.3", "home", "~ Stays in the place of birth.", (k) => (k.own(k.lord(1)) ? yes([k.lord(1)], `${k.putLord(1)}, its own sign`) : null));
(["~ Given to travel.", "~ Lives in one place.", "~ Partly settled, partly travelling."]).forEach((text, m) => put("16.3", "travel home", text, (k) => (k.mode(k.lord(1)) === m ? yes([k.lord(1)], `${k.putLord(1)}, ${["a movable", "a fixed", "a dual"][m]} sign`) : null)));
put("16.4", "fame", "+ Famous.", (k) => (FIVE.includes(k.lord(1)) && !k.combust(k.lord(1)) && k.able(k.lord(1)) ? yes([k.lord(1)], `${k.putLord(1)}, bright and clear of the Sun`) : null));
put("16.4", "self fortune", "+ Happy, with rising fortune.", (k) => (!k.dusthana(k.lord(1)) && !k.unable(k.lord(1)) ? yes([k.lord(1)], k.putLord(1)) : null));
put("16.4", "self home", "- Unhappy, and lives in a wretched place.", (k) => { const l = k.lord(1); return k.dusthana(l) && (k.fallen(l) || foe(k, l)) ? yes([l], `${k.putLord(1)}, ${k.fallen(l) ? "its fall" : "a foe's sign"}`) : null; });
put("16.4", "health self", "+ Healthy, energetic and steadily growing.", (k) => (k.able(k.lord(1)) && help(k, k.sign("As")).length && !harm(k, k.sign("As")).filter((g) => g !== k.lord(1)).length ? yes([k.lord(1)], k.putLord(1), `${k.names(help(k, k.sign("As")))} ${help(k, k.sign("As")).length > 1 ? "hold or see" : "holds or sees"} the ascendant, and no hard planet does`) : null));
put("16.4", "self", "illness-[health self] Afflicted by illness and repeated misfortune.", (k) => (k.unable(k.lord(1)) && harm(k, k.sign("As")).length ? yes([k.lord(1)], `${k.putLord(1)}, weak`, `${k.names(harm(k, k.sign("As")))} ${harm(k, k.sign("As")).length > 1 ? "hold or see" : "holds or sees"} the ascendant`) : null));
put("16.5", "family wealth self", "+ Maintains a family, with the best of qualities, riches, a pleasing face and far sight.", (k) => { const l = k.lord(2), g = k.in(2).filter((x) => k.soft(x)); return k.h(l) === 1 && g.length ? yes([l, ...g], k.putLord(2), ...list(k, g)) : null; });
const speaks = (g: Graha, topics: string, at: string, text: string) => put(at, topics, text, (k) => (k.lord(2) !== g && tie(k, k.lord(2), g) ? yes([k.lord(2), g], `The second lord, ${k.name(k.lord(2))}, and ${k.name(g)} ${tie(k, k.lord(2), g)}`) : null));
speaks("Su", "learning wealth", "16.5", "+ Uses learning and wealth for the good of others.");
speaks("Sa", "learning", "16.5", "- Slight learning.");
speaks("Ju", "learning", "16.6", "+ Skilled in scripture and law.");
speaks("Me", "learning wealth", "16.6", "+ Given to the study of wealth and policy.");
speaks("Ve", "learning", "16.6", "+ Skilled in witty and loving speech.");
speaks("Mo", "learning", "16.6", "+ Knows something of the arts.");
speaks("Ma", "character learning", "16.6", "conduct- Skilled in cruel arts and a tale-bearer.");
put("16.6", "learning", "- A halting speaker.", (k) => (k.joined("Ra", k.lord(2)) || k.h("Ra") === 2 ? yes(["Ra"], k.put("Ra"), k.putLord(2)) : null));
put("16.6", "learning character", "- Confused in speech and untruthful.", (k) => (k.joined("Ke", k.lord(2)) || k.h("Ke") === 2 ? yes(["Ke"], k.put("Ke"), k.putLord(2)) : null));
put("16.6", "wealth learning", "- Dull and without money.", (k) => { const g = k.in(2); return g.length && g.every((x) => k.hard(x) && x !== k.lord(2)) ? yes(g, ...list(k, g)) : null; });
put("16.7", "character siblings", "+ Steady and brave, helped by brothers and sisters, given to daring.", (k) => { const a = k.lord(1), b = k.lord(3), t = tie(k, a, b); return t && k.able(a) && k.able(b) ? yes([a, b], `${k.putLord(1)} and ${k.putLord(3)}, both strong, ${t}`) : null; });
const sib = (k: Kit) => [...new Set<Graha>([k.lord(3), "Ma"])];
put("16.8", "siblings", "+ Brothers and sisters thrive.", (k) => { const g = sib(k); return k.able(k.lord(3)) && k.touching(k.lord(3)).some((x) => k.soft(x)) && g.every((x) => !k.dusthana(x)) ? yes(g, ...list(k, g), `${k.names(k.touching(k.lord(3)).filter((x) => k.soft(x)))} join or see the third lord`) : null; });
put("16.8", "siblings", "loss-[siblings] Brothers and sisters are lost.", (k) => { const g = sib(k); return g.every((x) => k.dusthana(x) && !k.able(x)) ? yes(g, ...list(k, g)) : null; });
put("16.9", "siblings", "~ The brothers and sisters are as many as the navamsas passed in the third house.", (k) => { const g = sib(k), e = (["Ju", "Su", "Ma"] as Graha[]).filter((x) => k.touch(x, k.at(3)) || g.some((y) => k.touch(x, y))); return g.every((x) => k.odd(x)) && k.at(3) % 2 === 0 && e.length ? yes([...g, ...e], ...list(k, g), `The third house is ${k.signName(k.at(3))}, an odd sign`, `The navamsa there is number ${Math.floor(k.deg("As") / (10 / 3)) + 1}`) : null; });
const mum = (k: Kit) => [...new Set<Graha>([k.lord(4), "Mo"])];
put("16.10", "mother", "loss-[mother] The mother dies.", (k) => { const g = mum(k); return g.every((x) => k.dusthana(x) && !k.touching(x).some((y) => k.soft(y)) && (k.hemmed(x) || k.touching(x).some((y) => k.hard(y)) || k.with(x).some((y) => k.hard(y)))) ? yes(g, ...list(k, g), "No gentle planet is with them or sees them") : null; });
put("16.10", "mother", "+ The mother is happy.", (k) => { const g = mum(k), on = k.in(4).filter((x) => k.soft(x)); return g.every((x) => k.able(x) && k.touching(x).some((y) => k.soft(y))) && on.length ? yes([...g, ...on], ...list(k, [...g, ...on])) : null; });
put("16.10", "mother", "+ The mother is happy.", (k) => { const g = k.in(4, "Mo"); return g.length && g.every((x) => k.soft(x)) ? yes(["Mo", ...g], `${k.names(g)} in the fourth from the Moon`) : null; });
put("16.11", "mother", "death~[mother longevity] Performs the mother's last rites.", (k) => { const a = k.lord(1), b = k.lord(4); return a !== b && (k.h(a) === 4 || k.h(b) === 1 || tie(k, a, b) === "are together" || tie(k, a, b) === "look at each other") ? yes([a, b], k.putLord(1), k.putLord(4)) : null; });
put("16.11", "mother", "- Is of no help to the mother.", (k) => { const a = k.lord(1), b = k.lord(4); return a !== b && ([6, 8].includes(k.h(a, b)) || (k.friend(a, k.host(a)) === -1 && k.host(a) === b) || (k.friend(b, k.host(b)) === -1 && k.host(b) === a) || k.sign(a) === (EXALT[b][0] + 6) % 12 || k.sign(b) === (EXALT[a][0] + 6) % 12) ? yes([a, b], k.putLord(1), k.putLord(4), [6, 8].includes(k.h(a, b)) ? "They are sixth and eighth from each other" : "One stands in the other's fall or foe's sign") : null; });
put("16.13", "home wealth", "+ Has carriages, lordship, gold and gems, fine dress, furniture, cattle, horses and elephants.", (k) => { const g = [...new Set<Graha>([k.lord(4), "Ve"])]; return g.length > 1 && g.every((x) => [1, 4].includes(k.h(x))) ? yes(g, ...list(k, g)) : null; });
put("16.14", "home", "- The house of birth burns.", (k) => { const l = k.lord(4), w = (["Su", "Ma"] as Graha[]).filter((x) => x === l || k.joined(x, l)); return (k.dusthana(l) && w.length === 2) || (k.h("Su") === 4 && k.h("Ma") === 4) ? yes(["Su", "Ma", l], ...list(k, ["Su", "Ma"]), k.putLord(4)) : null; });
put("16.14", "home", "- The house of birth is old and broken.", (k) => { const g = k.in(4).filter((x) => x === "Ra" || x === "Sa"); return g.length ? yes(g, ...list(k, g)) : null; });
put("16.14", "home wealth", "- Cattle, land and vehicles are taken away.", (k) => { const l = k.lord(4), g = k.with(l).filter((x) => k.friend(l, x) === -1); return g.length ? yes([l, ...g], `${k.putLord(4)}, with its enemy ${k.names(g)}`) : null; });
put("16.15", "mind character", "+ Intelligent and without guile.", (k) => { const s = k.at(5), g = k.in(5).filter((x) => k.soft(x)), n = LORDS[mod(k.nav("As") + 4, 12)]; return KINDLORD.includes(LORDS[s]) && KINDLORD.includes(n) && g.length ? yes([LORDS[s], ...g], `The fifth is ${k.signName(s)}, and its navamsa belongs to ${k.name(n)}`, ...list(k, g)) : null; });
put("16.15", "mind character", "+ Intelligent and without guile.", (k) => (high(k, k.lord(5)) && !k.combust(k.lord(5)) ? yes([k.lord(5)], `${k.putLord(5)}, ${k.exalted(k.lord(5)) ? "its exaltation" : "its own sign"}`) : null));
const foeWhy = (k: Kit) => { const a = k.lord(1), s = k.lord(6), hard = k.in(6).filter((x) => k.hard(x)); return [k.h(a) === 6 ? k.putLord(1) : "", a !== s && k.able(s) && (k.joined(a, s) || k.sees(s, a)) ? `The ascendant lord ${k.name(a)} is with or seen by the strong sixth lord ${k.name(s)}` : "", k.kendra(s) && k.touching(s).some((x) => k.hard(x)) ? `${k.putLord(6)}, with or seen by a hard planet` : "", hard.length > 1 ? `${k.names(hard)} in the sixth` : ""].filter(Boolean); };
put("16.16", "rivals", "- Strong enemies who cannot be shaken off.", (k) => { const w = foeWhy(k); return w.length ? yes([k.lord(1), k.lord(6)], ...w) : null; });
put("16.17", "health fortune", "+ Healthy, fortunate and firm of body.", (k) => { const a = k.lord(1), s = k.lord(6), f = k.lord(4); return a !== s && k.strongest([a, s]) === a && KINDLORD.includes(LORDS[k.nav(a)]) && k.touching(a).some((x) => k.soft(x)) && k.able(f) && (k.kendra(f) || k.trikona(f)) ? yes([a, f], `${k.putLord(1)}, stronger than the sixth lord and in a gentle navamsa`, k.putLord(4)) : null; });
put("16.18", "rivals", "+ Enemies are destroyed.", (k) => { const s = k.lord(6), a = k.lord(1); return a !== s && k.dusthana(s) && (k.fallen(s) || foe(k, s) || k.combust(s)) && k.strongest([a, s]) === a ? yes([s, a], `${k.putLord(6)}, weak`, `The ascendant lord, ${k.name(a)}, is stronger`) : null; });
as("lord");
const KIN: Record<number, [string, string]> = { 1: ["self", "one's own self"], 2: ["family wealth", "the family"], 3: ["siblings", "brothers and sisters"], 4: ["mother home", "the mother and her kin"], 5: ["children", "the children"], 7: ["marriage", "the partner"], 8: ["longevity", "servants and hidden people"], 9: ["father", "the father"], 10: ["work", "those one works for"], 11: ["gains siblings", "elder brothers and friends"], 12: ["travel", "strangers"] };
Object.entries(KIN).forEach(([n, [topics, who]]) => put("16.19", `${topics} rivals`.replace("rivals rivals", "rivals"), `- Turns hostile: ${who}.`, (k) => { const h = +n, s = k.lord(6), l = k.lord(h); const w = [l !== s && k.joined(l, s) ? `${k.putLord(h)}, is with the sixth lord ${k.name(s)}` : "", k.h(s) === h ? k.putLord(6) : "", l !== s && k.h(l) === 6 ? k.putLord(h) : ""].filter(Boolean); return w.length ? yes([s, l], ...w) : null; }));
as("yoga");
put("16.20", "marriage children", "+ A virtuous partner, happiness in marriage, and children.", (k) => { const l = k.lord(7), g = help(k, k.at(7)); return k.able(l) && !k.dusthana(l) && g.length && !harm(k, k.at(7)).filter((x) => x !== l).length ? yes([l, ...g], `${k.putLord(7)}, strong`, `${k.names(g)} ${g.length > 1 ? "hold or see" : "holds or sees"} the seventh`) : null; });
put("16.21", "self longevity", "+ Free of worry, trouble and sorrow. || death+ Long-lived.", (k) => { const a = k.lord(1), e = k.lord(8); return a !== e && !k.kendra(e) && k.strongest([a, e]) === a ? yes([a, e], `${k.putLord(8)}, outside the angles and weaker than the ascendant lord ${k.name(a)}`) : null; });
const dad = (k: Kit) => [...new Set<Graha>([k.lord(9), k.day ? "Su" : "Sa"])];
put("16.22", "father", "loss-[father] The father dies.", (k) => { const g = k.in(9).filter((x) => x === "Su" || x === "Ma"), l = k.lord(9); return g.length && (k.dusthana(l) || k.hemmed(l)) ? yes([...g, l], ...list(k, g), `${k.putLord(9)}, ${k.dusthana(l) ? "badly placed" : "between hard planets"}`) : null; });
put("16.23", "father", "+ The father is happy and long-lived.", (k) => { const g = dad(k), f = g[1] ?? g[0]; return k.able(k.lord(9)) && !k.dusthana(f) && k.seenBy(f).some((x) => k.soft(x)) ? yes(g, ...list(k, g), `${k.names(k.seenBy(f).filter((x) => k.soft(x)))} ${k.seenBy(f).filter((x) => k.soft(x)).length > 1 ? "look" : "looks"} at ${k.name(f)}, who stands for the father in a birth by ${k.day ? "day" : "night"}`) : null; });
const cast = (k: Kit) => k.joined("Su", "Mo") && k.joined("Sa", "Ma") && [5, 9].includes(k.h("Sa", "Su"));
put("16.24", "mother father", "loss-[mother father] Abandoned by father and mother.", (k) => (cast(k) && !k.sees("Ju", "Su") ? yes(["Su", "Mo", "Ma", "Sa"], ...list(k, ["Su", "Mo", "Ma", "Sa"])) : null));
put("16.24", "mother father", "+ Happy and long-lived though born under a mark of abandonment.", (k) => (cast(k) && k.sees("Ju", "Su") ? yes(["Su", "Mo", "Ma", "Sa", "Ju"], ...list(k, ["Su", "Mo", "Ma", "Sa"]), "Jupiter looks at the Sun and Moon") : null));
put("16.25", "father home", "birth~[father home] Brought up by another father.", (k) => ((k.lord(9) === "Sa" && k.mode("Sa") === 0 && !k.seenBy("Sa").some((x) => k.soft(x))) || (k.lord(9) === "Su" && k.dusthana("Su")) ? yes([k.lord(9)], `${k.putLord(9)}, ${k.lord(9) === "Sa" ? "a movable sign, and no gentle planet looks at it" : "badly placed"}`) : null));
put("16.26", "father family", "birth~[father family] An adopted child.", (k) => { const s = k.at(9), l = k.lord(9), t = k.lord(12); const a = s % 3 === 0 && k.touch("Sa", s), b = l !== "Sa" && k.mode(l) === 0 && k.touch("Sa", l); return (a || b) && k.able(t) ? yes(["Sa", l, t], a ? `The ninth is ${k.signName(s)}, a movable sign, and Saturn holds or sees it` : `${k.putLord(9)}, a movable sign, and Saturn joins or sees it`, `${k.putLord(12)}, strong`) : null; });
put("16.27", "work fame", "+ Honoured, widely famed, given to good works, with a ruler's fortune. || death+ Long-lived.", (k) => { const l = k.lord(10), g = k.in(10).filter((x) => k.soft(x)); return g.length && high(k, l) && !k.combust(l) && (k.kendra(l) || k.trikona(l)) ? yes([l, ...g], ...list(k, g), `${k.putLord(10)}, strong`) : null; });
put("16.27", "work fame", "+ Honoured, widely famed, given to good works, with a ruler's fortune. || death+ Long-lived.", (k) => (k.h(k.lord(1)) === 10 ? yes([k.lord(1)], k.putLord(1)) : null));
put("16.28", "work fame", "+ Powerful and loved by the people.", (k) => { const g = k.in(10, "As", ["Su", "Ma"]); return g.length ? yes(g, ...list(k, g)) : null; });
put("16.28", "work fame", "+ Does very great deeds of valour.", (k) => { const g = k.in(10, "As", ["Su", "Ma"]), l = k.lord(10); return g.length && !k.dusthana(l) && !k.unable(l) ? yes([...g, l], ...list(k, g), k.putLord(10)) : null; });
put("16.28", "work character", "+ Does good work that good people praise.", (k) => { const g = k.in(10); return g.length && g.every((x) => k.soft(x)) ? yes(g, ...list(k, g)) : null; });
put("16.28", "work character", "- Does wrongful deeds.", (k) => { const g = k.in(10, "As", ["Ra", "Sa", "Ke"]); return g.length ? yes(g, ...list(k, g)) : null; });
as("lord");
const SOURCE: Record<number, [string, string]> = { 1: ["self", "one's own effort"], 2: ["family", "family and speech"], 3: ["siblings", "brothers, sisters and courage"], 4: ["home mother", "land, vehicles and the mother"], 5: ["children mind", "children and counsel"], 6: ["rivals", "enemies and disputes"], 7: ["marriage", "marriage and trade"], 8: ["longevity", "legacies and hidden things"], 9: ["father fortune", "father, teachers and good fortune"], 10: ["work", "work and rulers"], 11: ["gains", "friends and elder brothers"], 12: ["travel", "far places and spending"] };
Object.entries(SOURCE).forEach(([n, [topics, by]]) => {
  const h = +n, mark = bad(h) ? "~" : "+";
  put("16.29", `gains ${topics}`.replace("gains gains", "gains"), `${mark} Gains come through ${by}.`, (k) => { const e = k.lord(11), l = k.lord(h); const w = [l !== e && k.joined(l, e) ? `${k.putLord(h)}, is with the eleventh lord ${k.name(e)}` : "", k.h(e) === h ? k.putLord(11) : "", h !== 11 && k.h(l) === 11 ? k.putLord(h) : ""].filter(Boolean); return w.length ? yes([e, l], ...w) : null; });
  if (h !== 12) put("16.30", topics, bad(h) ? `+ What is lost is ${h === 6 ? "enemies, debts and illness" : "hindrance and disgrace"}.` : `- Loss comes to ${by.replace("one's own effort", "oneself")}.`, (k) => { const e = k.lord(12), l = k.lord(h); const w = [k.h(l) === 12 ? k.putLord(h) : "", k.h(e) === h ? k.putLord(12) : ""].filter(Boolean); return w.length ? yes([e, l], ...w) : null; });
});

// ================================================================ 17. when death comes
/** Each rule names the signs of this chart whose crossing by a slow planet, the Sun or the Moon is the time of death. They hold for every birth and are kept as timing. Reckonings from Yamakantaka, and those that need Mandi's degree, are left out. */
as("period");
const signAt = (x: number) => Math.floor((((x % 360) + 360) % 360) / 30), navAt = (x: number) => Math.floor(((((x % 360) + 360) % 360) * 108) / 360) % 12;
type Spot = { by: Graha[]; signs: number[]; why: string } | null;
const passing = (at: string, topics: string, text: string, spot: (k: Kit) => Spot, trines = true) => put(at, topics, text, (k) => { const s = spot(k); if (!s) return null; const u = [...new Set(s.signs)], tri = [...new Set(u.flatMap((x) => [(x + 4) % 12, (x + 8) % 12]))].filter((x) => !u.includes(x)); return yes(s.by, `${s.why}: ${u.map((x) => k.signName(x)).join(" and ")}${trines ? `; in trine, ${tri.map((x) => k.signName(x)).join(", ")}` : ""}`); });
const both2 = (k: Kit, g: Graha) => [k.sign(g), k.nav(g)];
eachGood((h, topics, of) => put("17.1", topics, `loss-[${topics}] The house of ${of} is destroyed when Saturn crosses the sign or navamsa of the lord of the eighth or twelfth from it, or a trine.`, (k) => { const a = k.lord(8, k.at(h)), b = k.lord(12, k.at(h)); return yes(["Sa", a, b], `${k.name(a)} and ${k.name(b)} are in ${[...new Set([...both2(k, a), ...both2(k, b)])].map((s) => k.signName(s)).join(", ")}`); }));
const death = (at: string, mover: string, what: string, spot: (k: Kit) => Spot, trines = true) => passing(at, "longevity", `death- Dies when ${mover} crosses ${what}${trines ? ", or a trine to it" : ""}.`, spot, trines);
const of1 = (g: (k: Kit) => Graha, who: string) => (k: Kit): Spot => ({ by: [g(k)], signs: both2(k, g(k)), why: `${who}, ${k.name(g(k))}, holds by sign and navamsa` });
death("17.2", "Saturn", "the sign or navamsa of the eighth lord", of1((k) => k.lord(8), "The eighth lord"));
death("17.2", "Saturn", "the sign of Gulika", (k) => (k.more.gulika === undefined ? null : { by: [], signs: [k.more.gulika], why: "Gulika is in" }));
death("17.2", "Saturn", "its own sign or navamsa of birth", (k) => ({ by: ["Sa"], signs: both2(k, "Sa"), why: "Saturn held by sign and navamsa" }));
death("17.2", "Saturn", "the sign or navamsa of the lord of the twenty-second third", of1((k) => grim(k), "The lord of the twenty-second third"));
death("17.3", "Jupiter", "the sign or navamsa of the lord of the rising third", of1((k) => LORDS[k.varga(3, "As")], "The lord of the rising third"));
death("17.3", "Jupiter", "the sign or navamsa of the eighth lord", of1((k) => k.lord(8), "The eighth lord"));
death("17.3", "Jupiter", "the sign or navamsa of the lord of the twenty-second third", of1((k) => grim(k), "The lord of the twenty-second third"));
death("17.4", "the Sun", "its own twelfth part, or the navamsa of the eighth lord or of the ascendant lord", (k) => ({ by: ["Su", k.lord(8), k.lord(1)], signs: [k.varga(12, "Su"), k.nav(k.lord(8)), k.nav(k.lord(1))], why: "The Sun's twelfth part and the navamsas of the two lords are" }));
death("17.5", "the Moon", "the sign or navamsa of the eighth lord or of the Sun", (k) => ({ by: ["Mo", "Su", k.lord(8)], signs: [...both2(k, k.lord(8)), ...both2(k, "Su")], why: `${k.name(k.lord(8))} and the Sun hold by sign and navamsa` }));
death("17.6", "Jupiter", "the point found by taking Saturn from the Moon", (k) => { const x = k.lon("Mo") - k.lon("Sa"); return { by: ["Mo", "Sa", "Ju"], signs: [signAt(x), navAt(x)], why: "That point is in" }; });
passing("17.6", "siblings", "death-[siblings] A brother or sister dies when Jupiter crosses the point found by taking Rahu from Mars.", (k) => { const x = k.lon("Ma") - k.lon("Ra"); return { by: ["Ma", "Ra", "Ju"], signs: [signAt(x), navAt(x)], why: "That point is in" }; }, false);
passing("17.7", "mother", "death-[mother] The mother dies when Jupiter crosses the point found by taking the Sun from the Moon, or a trine to it.", (k) => { const x = k.lon("Mo") - k.lon("Su"); return { by: ["Mo", "Su", "Ju"], signs: [signAt(x), navAt(x)], why: "That point is in" }; });
death("17.15", "Saturn", "the sum of the lords of the sixth, twelfth and eighth", (k) => { const g = [6, 12, 8].map((h) => k.lord(h)), x = g.reduce((s, y) => s + k.lon(y), 0); return { by: ["Sa", ...g], signs: [signAt(x)], why: `The sum of ${g.map((y) => k.name(y)).join(", ")} falls in` }; });
death("17.16", "Jupiter", "the sign of the lord of the rising third", (k) => { const g = LORDS[k.varga(3, "As")]; return { by: ["Ju", g], signs: [k.sign(g)], why: `That lord, ${k.name(g)}, is in` }; });
death("17.16", "Saturn", "a sign ruled by the lord of the eighth house's third", (k) => { const g = grim(k); return { by: ["Sa", g], signs: LORDS.flatMap((l, s) => (l === g ? [s] : [])), why: `That lord, ${k.name(g)}, rules` }; });
death("17.17", "Saturn", "the navamsa of the weaker of the eighth lord and the lord of the twenty-second third, from ascendant or Moon", (k) => { const a = weakest(k, [k.lord(8), grim(k)]), b = weakest(k, [k.lord(8, "Mo"), grim(k, "Mo")]); return { by: ["Sa", a, b], signs: [k.nav(a), k.nav(b)], why: `The weaker ones, ${k.names([...new Set([a, b])])}, are in the navamsas` }; });
death("17.18", "Saturn", "the sign as far from the eighth lord as the ascendant lord's navamsa is from Aries", (k) => ({ by: ["Sa", k.lord(8), k.lord(1)], signs: [(k.sign(k.lord(8)) + k.nav(k.lord(1))) % 12], why: `The eighth lord is in ${k.signName(k.sign(k.lord(8)))} and that navamsa is ${k.signName(k.nav(k.lord(1)))}, which gives` }), false);
death("17.19", "the Moon", "the sign held by the lord of the twenty-second third from the Moon", (k) => { const g = grim(k, "Mo"); return { by: ["Mo", g], signs: [k.sign(g)], why: `That lord, ${k.name(g)}, is in` }; });
death("17.19", "the Moon", "the first, eighth or twelfth house", (k) => ({ by: ["Mo"], signs: [k.at(1), k.at(8), k.at(12)], why: "These houses are" }), false);
put("17.20", "longevity", "death- Dies when the Sun crosses the eighth lord's sign and the Moon the Sun's birth sign, or the Moon the eighth lord's star.", (k) => { const l = k.lord(8); return yes(["Su", "Mo", l], `The eighth lord ${k.name(l)} is in ${k.signName(k.sign(l))}, star ${k.star(l) + 1} of 27`, `The Sun is in ${k.signName(k.sign("Su"))}`); });
put("17.21", "longevity", "death- Dies when Saturn crosses a sign in trine to Gulika if born by night, or opposite Gulika if born by day.", (k) => { const g = k.more.gulika; return g === undefined ? null : yes(["Sa"], `Born by ${k.day ? "day" : "night"} with Gulika in ${k.signName(g)}: ${k.day ? k.signName(g + 6) : `${k.signName(g + 4)} and ${k.signName(g + 8)}`}`); });
death("17.22", "Jupiter", "the sum of Jupiter and Rahu", (k) => ({ by: ["Ju", "Ra"], signs: [signAt(k.lon("Ju") + k.lon("Ra"))], why: "That sum falls in" }));
death("17.23", "Saturn", "the sign held by the lord of the eighth house's third, or the navamsa sign of that lord", (k) => ({ by: ["Sa", grim(k)], signs: both2(k, grim(k)), why: `That lord, ${k.name(grim(k))}, holds` }), false);
death("17.24", "Saturn", "its own place of birth, that of the lord of the Moon's sign, or that of the eighth lord", (k) => { const g: Graha[] = ["Sa", k.host("Mo"), k.lord(8)]; return { by: g, signs: g.flatMap((x) => both2(k, x)), why: `${k.names([...new Set(g)])} hold by sign and navamsa` }; });
death("17.25", "Saturn", "the Moon's birth sign or navamsa, when born by night", (k) => (k.day ? null : { by: ["Sa", "Mo"], signs: both2(k, "Mo"), why: "The Moon holds" }), false);
put("17.25", "longevity", "death- Dies when Saturn crosses the Sun's birth sign, or the fifth, seventh or ninth from it, when born by day.", (k) => (k.day ? yes(["Sa", "Su"], `The Sun is in ${k.signName(k.sign("Su"))}: ${[0, 4, 6, 8].map((n) => k.signName(k.sign("Su") + n)).join(", ")}`) : null));
death("17.26", "Saturn", "the sign as far beyond Gulika as Gulika is from the eighth lord", (k) => { const g = k.more.gulika; return g === undefined ? null : { by: ["Sa", k.lord(8)], signs: [mod(2 * g - k.sign(k.lord(8)), 12)], why: `The eighth lord is in ${k.signName(k.sign(k.lord(8)))} and Gulika in ${k.signName(g)}, which gives` }; }, false);
death("17.27", "the Sun", "the sixth, seventh or twelfth from Venus", (k) => ({ by: ["Su", "Ve"], signs: [6, 7, 12].map((n) => k.at(n, "Ve")), why: "These are" }), false);
death("17.28", "Saturn, Jupiter, the Sun and the Moon all", "signs held by the lords of the eighth, twelfth and sixth, the lord of the twenty-second third, or Mandi", (k) => { const g = [...new Set([k.lord(8), k.lord(12), k.lord(6), grim(k)])]; return { by: g, signs: [...g.map((x) => k.sign(x)), ...(k.more.gulika === undefined ? [] : [k.more.gulika])], why: "These signs are" }; });

// ================================================================ 18. two planets together, and who looks at the Moon
as("pair");
const pairUp = (at: string, a: Graha, b: Graha, topics: string, text: string) => put(at, topics, text, iff((k) => k.joined(a, b), a, b));
pairUp("18.1", "Su", "Mo", "work", "+ Works with machines and stone.");
pairUp("18.1", "Su", "Ma", "character", "conduct- Given to wrongdoing.");
pairUp("18.1", "Su", "Me", "mind fame self", "+ Skilled, intelligent, famous and happy.");
pairUp("18.1", "Su", "Ju", "character work", "~ Hard-natured and busy with other people's affairs.");
pairUp("18.1", "Su", "Ve", "wealth work", "+ Earns on the stage or by weapons.");
pairUp("18.1", "Su", "Sa", "work", "+ Skilled with metals or with pots of every kind.");
pairUp("18.2", "Mo", "Ma", "work", "~ Deals in tools, drink and pots. || conduct- Trades in women. || -[mother] Ill-disposed to the mother.");
pairUp("18.2", "Mo", "Me", "learning fame fortune", "+ Courteous of speech, sharp at meanings, fortunate and famous.");
pairUp("18.2", "Mo", "Ju", "family wealth mind", "+ Overcomes rivals, leads the family and is rich. || -[mind] Unsteady of mind.");
pairUp("18.2", "Mo", "Ve", "work", "+ Skilled in making and trading cloth.");
pairUp("18.2", "Mo", "Sa", "mother", "birth~ Born to a woman who married again.");
pairUp("18.3", "Ma", "Me", "work", "~ Trades in roots, oils and herbs, with some deceit. || + A fighter with bare hands.");
pairUp("18.3", "Ma", "Ju", "work wealth", "+ Governs a town, or becomes a ruler or a wealthy learned person.");
pairUp("18.3", "Ma", "Ve", "work self", "~ A cattle-keeper or wrestler, and skilful. || conduct- Pursues others' partners and gambles.");
pairUp("18.3", "Ma", "Sa", "self", "- Worn by sorrow and held in contempt. || conduct- Untrue to the given word.");
pairUp("18.4", "Me", "Ju", "work learning", "+ A performer, fond of song and versed in dance.");
pairUp("18.4", "Me", "Ve", "learning wealth work", "+ Eloquent, and a leader with land and followers.");
pairUp("18.4", "Me", "Sa", "character", "conduct- Skilled in deceit and loose in pleasure.");
pairUp("18.4", "Ju", "Ve", "learning wealth marriage character", "+ Of good learning, wealth, a partner and many good qualities.");
pairUp("18.4", "Ju", "Sa", "work", "~ A barber, a potter or a cook.");
pairUp("18.5", "Ve", "Sa", "wealth work", "+ Wealth grows through a young woman; skilled at writing, books and painting. || illness-[health] Short-sighted.");
as("look");
/** The Moon in each sign as Mars, Mercury, Jupiter, Venus, Saturn and the Sun look at her (18.6-11); the same holds for her twelfth part (18.16). */
const EYES: Graha[] = ["Ma", "Me", "Ju", "Ve", "Sa", "Su"];
([[6, 0, "work +A ruler.|learning +Learned.|work +A ruler.|work +Like a ruler.|character conduct- A thief.|wealth -Poor."], [6, 1, "wealth -Poor.|character conduct- A thief.|fame +Honoured by the people.|work +A ruler.|wealth +Rich.|work -A servant."],
  [7, 2, "work +Deals in iron and tools.|work +A ruler.|learning +Learned.|character +Fearless.|work ~A weaver.|wealth -Without money."], [7, 3, "work character +A warrior.|mind +Wise.|learning +A scholar.|work +A ruler.|work ~Lives by iron.|health illness- Has eye disease."],
  [8, 4, "work +A ruler.|learning +Versed in the stars.|wealth +Rich.|work +A ruler.|work ~A barber.|work +A great ruler."], [8, 5, "mind +Skilful.|work +A ruler.|work +Commands an army.|mind +An expert.|work +A ruler of land.|work +A ruler."],
  [9, 6, "character conduct- Dishonest.|work +A ruler.|work +A goldsmith.|work +A trader.|character conduct- A tale-bearer.|character conduct- Wicked."], [9, 7, "work +A ruler.|children ~Parent of twins.|work +A ruler.|work ~Lives by cloth.|health illness- Impaired in a limb.|wealth -Without money."],
  [10, 8, "character conduct- A cheat.|family +Protects kin.|work +A ruler.|work fame +Many people depend on this person.|character conduct- Deceitful.|character -A boaster."], [10, 9, "work +A ruler.|work +A lord of people.|work +A ruler.|learning +Learned.|wealth +Rich.|wealth -Poor."],
  [11, 10, "character conduct- Pursues others' partners.|work +A ruler.|work +A lord of people.|character conduct- Keeps company with courtesans.|self +Excellent among people.|fame +Honoured by people."], [11, 11, "character conduct- Does wrong.|mind +Sharp of mind.|work +A ruler.|learning +Learned.|character -Sees only faults.|character conduct- Does great wrong."]] as [number, number, string][]).forEach(([v, s, row]) => row.split("|").forEach((cell, i) => {
  const g = EYES[i], [, topics, grave, tone, says] = /^([a-z ]+?) (conduct|illness)?([+\-~]) ?(.+)$/.exec(cell)!, mark = grave ? `${grave}${tone}[${topics}]` : tone;
  put(`18.${v}`, topics, `${mark} ${says}`, (k) => (k.sign("Mo") === s && k.sees(g, "Mo") ? yes(["Mo", g], k.put("Mo"), `${k.name(g)} looks at her from ${k.signName(k.sign(g))}`) : null));
  put("18.16", topics, `${mark} ${says}`, (k) => (k.varga(12, "Mo") === s && k.sign("Mo") !== s && k.sees(g, "Mo") ? yes(["Mo", g], `The Moon is in the twelfth part of ${k.signName(s)}`, `${k.name(g)} looks at her from ${k.signName(k.sign(g))}`) : null));
}));
/** The Moon in each lord's navamsa as the Sun, Mars, Mercury, Jupiter, Venus and Saturn look at her (18.12-15); the Sun likewise, with the Moon looking in the Sun's stead. */
([[12, "Ma", "work ~A watchman or guard.|character conduct- Fond of killing.|work +Skilled in battle.|work +A ruler.|wealth +Wealthy.|character -Quarrelsome."], [12, "Ve", "mind -Foolish.|character conduct- Pursues others' partners.|learning +A fine poet.|learning +Writes good books.|self +Devoted to comfort.|character conduct- Goes to others' partners."],
  [13, "Me", "work +A stage performer.|character conduct- A thief.|learning +Foremost of poets.|work +A minister.|learning +Knows song.|work +Skilled in crafts."], [13, "Mo", "self ~Slight of body.|character -Greedy for money.|release +Practises austerity.|fame +Foremost among people.|character women- Serves a woman.|work +Devoted to duty."],
  [14, "Su", "character -Quick to anger.|work +Dear to a ruler.|wealth +Finds hidden treasure.|work +A lord.|children loss- Without children.|character conduct- Does very cruel deeds."], [14, "Ju", "fame +Known for strength.|work +Teaches the art of war.|character +Witty.|work +A minister.|character ~Without desire.|character +Of an elder's conduct."],
  [15, "Sa", "children -Few children.|self -Unhappy though rich.|character -Proud.|work +Devoted to duty.|character women- Attached to bad women.|character -Irritable."]] as [number, Graha, string][]).forEach(([v, lord, row]) => row.split("|").forEach((cell, i) => {
  const eye = (["Su", "Ma", "Me", "Ju", "Ve", "Sa"] as Graha[])[i], [, topics, grave, tone, says] = /^([a-z ]+?) (conduct|illness|loss|women)?([+\-~]) ?(.+)$/.exec(cell)!, mark = grave ? `${grave}${tone}[${topics}]` : tone;
  put(`18.${v}`, topics, `${mark} ${says}`, (k) => (LORDS[k.nav("Mo")] === lord && k.sees(eye, "Mo") ? yes(["Mo", eye], `The Moon is in the navamsa of ${k.signName(k.nav("Mo"))}, ruled by ${k.name(lord)}`, `${k.name(eye)} looks at her`) : null));
  const by = eye === "Su" ? "Mo" : eye;
  if (by !== "Me" && by !== "Ve") put("18.15", topics, `${mark} ${says}`, (k) => (LORDS[k.nav("Su")] === lord && k.sees(by, "Su") ? yes(["Su", by], `The Sun is in the navamsa of ${k.signName(k.nav("Su"))}, ruled by ${k.name(lord)}`, `${k.name(by)} looks at it`) : null));
}));
put("18.17", "self", "~ The lord of the Moon's navamsa is strong, so what her navamsa gives under each look comes before what her sign gives.", (k) => { const l = LORDS[k.nav("Mo")], e = k.seenBy("Mo"); return e.length && k.able(l) ? yes(["Mo", l, ...e], `The Moon is in the navamsa of ${k.signName(k.nav("Mo"))}; its lord ${k.name(l)} is strong`, `${k.names(e)} ${e.length > 1 ? "look" : "looks"} at her`) : null; });
export const RULES: BookRule[] = done();
