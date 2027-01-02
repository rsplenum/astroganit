/**
 * Phaladeepika of Mantreswara, the second part: what periods bring (19 to 21), what lifespan reckoning says of them (22), the points from eight places (23, 24), Gulika and the unseen points (25), and those who leave the world (27).
 * Chapters 4 to 18 are in phala.ts, the moving sky of chapter 26 in gochara.ts. Numbered as in our library edition, whose chapters follow the printed editions of 1937 and 1950.
 *
 * The book's own conventions hold here too: natural friendship alone decides a friend's or a foe's sign (4.10), a planet lost in the Sun's light is weak even in its exaltation, a bright one moving backward is strong even in its fall (4.4),
 * and two planets are tied in five ways: in each other's signs, together, looking at each other, or in an angle or a trine from each other (15.30).
 * 21.84 says that what a sub-period gives holds in the finer parts as well, so each of the eighty-one results is also given for that pair at the third level, whoever rules the main period.
 * The points from eight places are counted by the book's own table: its totals (24.34-35) are those of the Kerala books, and its trine reduction clears the third sign when two are empty (24.17).
 */
import { binduSet, timingNumber, type BinduSet, type Giver } from "../deep/bindus.ts";
import { DUSTHANA, EXALT, GRAHAS, KENDRA, LORDS, mod, SEVEN, yes, type Graha, type Kit, type Reason } from "./kit.ts";
import { NAKSHATRAS, VIM_ORDER } from "../zodiac.ts";
import { RULES as EARLIER } from "./phala.ts";
import { page, type Part } from "./sarvartha.ts";

const { w, per, as, done } = page("phala");

// ---------------------------------------------------------------- small words
type Test = (k: Kit) => Reason | null;
const foe = (k: Kit, g: Graha) => !k.own(g) && k.friend(g, k.host(g)) === -1, pal = (k: Kit, g: Graha) => !k.own(g) && k.friend(g, k.host(g)) === 1;
const fiveTies = (k: Kit, a: Graha, b: Graha) => (a === b ? "" : k.joined(a, b) ? "are together" : k.exchange(a, b) ? "stand in each other's signs" : k.sees(a, b) && k.sees(b, a) ? "look at each other" : k.kendra(a, b) ? "are in angles from each other" : [5, 9].includes(k.h(a, b)) ? "are in trine to each other" : "");
const the = (k: Kit, g: Graha) => (g === "Su" || g === "Mo" ? `the ${k.name(g)}` : k.name(g));
const ruling = (k: Kit, g: Graha) => `${k.name(g)}, lord of house ${k.rules(g).join(" and ")}`;
/** Any of these houses is ruled by g. */
const lordOf = (k: Kit, g: Graha, ...h: number[]) => k.rules(g).some((x) => h.includes(x));
/** A plain test, with the facts that bear it out. */
const so = (ok: (k: Kit) => unknown, ...say: ((k: Kit) => string)[]): Test => (k) => (ok(k) ? yes([], ...say.map((f) => f(k))) : null);
/** In what state a planet is, in words. */
const state = (k: Kit, g: Graha) => [k.combust(g) && "lost in the Sun's light", k.exalted(g) && "exalted", k.own(g) && "in its own sign", pal(k, g) && "in a friend's sign", k.fallen(g) && "fallen", foe(k, g) && "in a foe's sign", k.retro(g) && "moving backward"].filter(Boolean).join(", ");
/** The lord of a house as 20.14 wants it for the good results: clear of the Sun, in no fallen or foe's sign unless it moves backward, and in a good house (or in the very house it rules). */
const well = (k: Kit, n: number) => { const g = k.lord(n); return !k.combust(g) && (k.retro(g) || !(k.fallen(g) || foe(k, g))) && (!k.dusthana(g) || k.h(g) === n); };
/** And for the ill ones: lost in the Sun's light, fallen or in a foe's sign, or in the 6th, 8th or 12th. One with marks of both kinds is left unsaid. */
const poor = (k: Kit, n: number) => { const g = k.lord(n); return k.combust(g) || (!k.retro(g) && (k.fallen(g) || foe(k, g) || (k.dusthana(g) && k.h(g) !== n && !k.exalted(g) && !k.own(g)))); };
const lordWhy = (k: Kit, n: number, g: Graha) => `${k.putLord(n)}${state(k, g) ? `, ${state(k, g)}` : ""}`;
/** The period of the lord of house n, when that lord is well or badly off. */
const lordPer = (n: number, good: boolean, v: string, topics: string, text: string) => { for (const g of SEVEN) per(g, v, topics, text, (k) => (k.lord(n) === g && (good ? well(k, n) : poor(k, n)) ? yes([g], lordWhy(k, n, g)) : null)); };
/** One rule for each planet's period. `ok` answers with the fact, or nothing. */
const each = (among: Graha[], v: string, topics: string, text: string, ok: (k: Kit, g: Graha) => string | false | null | undefined) => { for (const g of among) per(g, v, topics, text, (k) => { const s = ok(k, g); return s ? yes([g], s) : null; }); };
/** One rule for each planet's part in each other planet's period. */
const pairs = (v: string, topics: string, text: string, ok: (k: Kit, main: Graha, part: Graha) => string | false | null | undefined, mains: Graha[] = GRAHAS, parts: Graha[] = GRAHAS, can: (a: Graha, b: Graha) => boolean = () => true) => {
  for (const a of mains) for (const b of parts) if (a !== b && can(a, b)) per(`${a} ${b}`, v, topics, text, (k) => { const s = ok(k, a, b); return s ? yes([a, b], s) : null; });
};

// ================================================================ 19. what each planet's period brings
as("period");
per("Su", "19.5", "mind family", "- Quarrels, the ruler's sudden anger, wandering, and bitterness on both sides that is hard to bear. || illness-[family] Illness among kin. || -[wealth family] Harm from fire, and to hidden money, grain, children and partner.", "Su in bad");
per("Su", "19.6", "wealth fame", "~ Money through harshness, journeys, rulers and quarrels; roams forests and hills. || + Great fame, victory, sharpness, constant love of work, and ease.", "Su in good");
per("Mo", "19.7", "mind wealth", "+ A calm mind, success in every aim, and good food. || +[marriage family] Joy of partner and children, ornaments, clothes, gems, cattle and land, and honour paid to the learned.");
const moonDay = (k: Kit) => Math.floor(mod(k.lon("Mo") - k.lon("Su"), 360) / 12) + 1;
([["~ Her period gives its results in middling measure.", 1, 10], ["+ Her period gives its results in full.", 11, 20], ["- Her period gives little, and less as she wanes.", 21, 30]] as const).forEach(([text, a, b]) => per("Mo", "19.8", "self", text, so((k) => moonDay(k) >= a && moonDay(k) <= b, (k) => `born on lunar day ${moonDay(k)} of the thirty`)));
per("Ma", "19.9", "wealth work", "~ Money through fire, rulers and battle, and through medicines. || conduct-[character wealth] Money through falsehood, deceit and cruel acts of many kinds, and low company. || illness-[health] Always troubled by bile, blood and fever. || -[family] Hatred toward children, partner, kin and elders; hardship, and a heart set on the fortune of others.");
per("Me", "19.10", "learning fame", "+ Friends come, the heart is at ease, the learned give praise and teachers favour. || +[family work] Bold speech and help to others; partner, children and friends do well, and standing grows.");
per("Ju", "19.11", "fortune fame children", "+ Good works are done, a child comes, the ruler gives honour, and people of rank give praise. || +[wealth family] Elephants, horses and vehicles; time with partner, children and friends; wishes come true.");
per("Ve", "19.12", "wealth marriage", "+ Things for play and comfort, good vehicles, cattle, gems, ornaments, treasure, and joy with a partner. || +[learning travel fame] Works of knowledge, travel by water, glad events, and much honour from the ruler.");
per("Sa", "19.13", "family health", "illness- Grave illness of partner and children, most of it from wind. || -[work] Farming is ruined, talk turns bad, servants leave, and one lives away from home. || conduct-[character] Falls into loose company. || loss-[family home] Sudden loss of kin, land, comfort and money.");
per("Ra", "19.14", "rivals work", "- Danger from the ruler, thieves, poison, fire and weapons; insult from mean people, and blame for going too far. || loss-[family children] Suffering of children, a confused mind, and loss of kin. || -[work] A fall from place, hurt to the feet, and work that fails.");
per("Ra", "19.15", "fortune wealth", "+ A period of good: riches like a ruler's, wished-for work done, ease at home, steady savings, and a wide name.", "Ra with soft; Ra in good");
per("Ra", "19.16", "fame home", "~ Honour and ease, rule over a country, servants and vehicles; but all of it is lost when the period ends.", "Ra sign Vi Pi Sc");
per("Ke", "19.17", "rivals travel", "- Harassed by foes, thieves and rulers; false blame, a stain on the family, danger from fire, and exile. || illness-[health] Wounds from weapons, and diseases of heat.");
per("Su", "19.18", "wealth", "~ Money through harshness, rulers and battle. || -[family work] Harm from fire and from four-footed animals; loss of servants and money, and parting from elders. || illness-[health family] Burning eyes, illness of belly and teeth, and great suffering of child and partner.");
per("Mo", "19.19", "wealth fortune", "+ Riches through sacred words, gods, the learned and rulers; a partner, money and land. || +[mind] Flowers, clothes, ornaments, perfume and fine tastes. || illness-[health wealth] Quarrels with bad people, loss of money, and illness of wind.");
per("Ma", "19.20", "wealth home", "~ Riches through land, disputes and rulers; cattle and fields are gained. || -[siblings children wealth] Strife with brothers and children, and loss of money. || conduct-[character] Attached to bad company. || illness-[health] Burns, and diseases of blood and bile.");
per("Ra", "19.21", "mind health", "illness- A bad turn of character, or the pain of a very deep disease; trouble of the eyes and head. || loss-[children marriage] Loss of child and partner. || -[rivals work] Danger of poison, harm by foes, quarrels with friends and in farming, and the ruler's hatred.");
per("Ju", "19.22", "wealth fame", "+ Clothes and money, a full household with helpers, and very great honour. || +[children family] Child, money and friends are gained, with praise and respect. || illness-[health] Parting from an elder, illness of the ear, and trouble from phlegm.");
per("Sa", "19.23", "wealth work", "~ Riches that come out of a country's trouble and of blows; servants and elderly women in the house; cattle, buffaloes and bulls. || illness-[health family] Suffering of child and partner; wind, phlegm and piles, and burning in hands and feet.");
per("Me", "19.24", "learning wealth", "+ Steady gain from teachers, money through the learned, fields, cattle and horses. || +[fortune wealth] Worship of the great and of gods, and a heap of savings. || illness-[health] Troubled by wind, heat and phlegm.");
per("Ke", "19.25", "mind wealth", "- Grief and confusion over love, pressure from masters, loss of money, wrongs done, and banishment from home. || illness-[health] Illness of teeth and feet, and the burning of phlegm.");
per("Ve", "19.26", "wealth marriage", "+ A partner, gems, clothes, brightness, treasure, ornaments, horses, beds and seats; money from trade, farming and travel by water. || -[family mind] Parting from an elder, suffering of kin, and an aching mind.");

// ================================================================ 20. the periods of the lords of houses
lordPer(1, true, "20.2", "self fame", "+ Power in the world, comfort, a strong body and a bright look. || +[fortune] Rises step after step, like the young Moon.");
lordPer(2, true, "20.3", "wealth family", "+ The family prospers, a good child comes, and food is good. || +[wealth learning] Earns by speech, and is praised in assemblies for speaking well.");
lordPer(3, true, "20.4", "siblings fame", "+ Brothers and sisters are kind, good news comes, and courage shows. || +[work fame] Commands an army, and has pride, people's support and a name for good qualities.");
lordPer(4, true, "20.5", "home", "+ Helps kin, succeeds in farming, and has a partner's company. || +[home wealth] A vehicle, land, a new house, money, and a respected place.");
lordPer(5, true, "20.6", "children work", "+ A child comes, kin rejoice, and rulers give a minister's post or much honour. || +[character] Eats well and feeds others, and does good deeds that good people praise.");
lordPer(6, true, "20.7", "rivals", "+ Destroys foes by daring. || +[health wealth] Free of illness, generous, beyond reach of attack, and very prosperous.");
lordPer(7, true, "20.8", "marriage", "+ Clothes, ornaments and a fine bed; great vigour, and joy with a partner. || +[marriage travel] Weddings and feasts in the house, and journeys for pleasure.");
lordPer(8, true, "20.9", "wealth", "+ Debts are cleared, one rises, and quarrels end. || +[wealth] Buffaloes, cattle, goats and servants come.");
lordPer(9, true, "20.10", "fortune family", "+ Lasting fortune and wealth, shared with partner, children, grandchildren and kin. || +[character fame] Good works, the ruler's honour, and devotion to gods and the learned.");
lordPer(10, true, "20.11", "work", "+ Whatever is begun succeeds, and one lives in comfort. || +[fame work] Fame, a firm standing, good news, and growing respect.");
lordPer(11, true, "20.12", "gains", "+ Wealth without a break, and the meeting of dear ones. || +[family work] Helpers and servants, a happy family life, and a great rise.");
lordPer(12, true, "20.13", "wealth character", "~ Spends a great deal on good people. || +[character fame] Does good deeds that wash away old wrongs, and is honoured by the ruler.");
lordPer(1, false, "20.15", "self work", "loss- Confinement, hiding, fear, loss of position, and misfortune. || illness-[health mind] Illness and worry. || death-[family] Attends a funeral.");
lordPer(2, false, "20.15", "wealth family", "- Dull in company, untrue to word and family, a bad letter, faults of speech, money spent, and fear of the ruler. || illness-[health] Pain in the eyes.");
lordPer(3, false, "20.16", "siblings", "death-[siblings] Death of a brother or sister. || -[rivals mind] Bad advice in work, harm from secret enemies, defeat, and pride broken.");
lordPer(4, false, "20.16", "home mother", "illness-[mother family] Suffering of the mother, and harm to dear friends. || -[home] Trouble over land and house, loss of cattle and horses, and danger from water.");
lordPer(5, false, "20.17", "children mind", "death-[children] Death of a child. || illness-[health] Illness of the belly. || -[mind work] A wandering mind, deceit, travel, the ruler's anger, and strength used up.");
lordPer(6, false, "20.17", "rivals work", "- Fear of thieves, misfortune, and being held down; servitude, insult and a bad name. || illness-[health] Many illnesses, and wounds. || conduct-[character] Does wrong.");
lordPer(7, false, "20.18", "marriage", "- Trouble of a child's husband or wife, parting from the partner, harm that comes through love, and wandering. || conduct-[character] Drawn to unfaithful company. || illness-[health] Illness of the private parts.");
lordPer(8, false, "20.18", "longevity", "death- Illness, and death. || -[mind wealth] Grief, confusion, pride and envy; fainting, poverty, aimless wandering, a bad name, and contempt.");
lordPer(9, false, "20.19", "fortune father", "- The anger of a god once worshipped; bad luck, trouble to partner and child, wrong acts, and want. || death-[father family] Death of an elder, or of the father.");
lordPer(10, false, "20.19", "work", "- Whatever is done bears no fruit, and honour is broken. || -[work travel] Bad ways, living away, bad luck, and distress.");
lordPer(11, false, "20.20", "gains", "- Bad news, a brother's trouble, low spirits, and being cheated. || illness-[children health] A child's illness, and illness of the ear.");
lordPer(12, false, "20.20", "wealth", "loss- Confinement, and insult. || illness-[health] Many illnesses. || -[wealth] All wealth wanes like the Moon in the dark half.");
// 20.22 to 20.33
each(GRAHAS, "20.22", "fortune", "+ It holds the same sign in the navamsa: its period does good.", (k, g) => k.vargottama(g) && !k.combust(g) && !k.fallen(g) && `${k.put(g)}, and in ${k.signName(k.nav(g))} in the navamsa`);
each(SEVEN, "20.22", "fortune", "~ It holds the same sign in the navamsa but is fallen or lost in the Sun's light: its period is mixed.", (k, g) => k.vargottama(g) && (k.combust(g) || k.fallen(g)) && `${k.put(g)}, ${state(k, g)}`);
const inBad = (k: Kit, g: Graha) => (k.dusthana(g) ? `${k.put(g)}` : lordOf(k, g, 6, 8, 12) ? ruling(k, g) : "");
pairs("20.22", "fortune", "- Both are lords of, or stand in, the 6th, 8th or 12th: this part does harm.", (k, a, b) => inBad(k, a) && inBad(k, b) && `${inBad(k, a)}; ${inBad(k, b)}`);
/** Lord of the nth star from the birth star. */
const starLord = (k: Kit, n: number) => VIM_ORDER[(k.star("Mo") + n - 1) % 9];
for (const a of ["Su", "Ma", "Sa", "Ra", "Ke"] as Graha[]) for (const b of GRAHAS) per(`${a} ${b}`, "20.23", "rivals", "- Harm from thieves and foes, and great suffering.", (k) => {
  const n = [3, 5, 7].find((x) => starLord(k, x) === b), why = n ? `${k.name(b)} rules the ${["", "", "", "third", "", "fifth", "", "seventh"][n]} star from the birth star` : k.lord(1, "Mo") === b ? `${k.name(b)} rules the Moon's sign` : k.lord(8, "Mo") === b ? `${k.name(b)} rules the eighth sign from the Moon` : "";
  return why ? yes([a, b], why) : null;
});
for (const [g, n, nth] of [["Sa", 4, "fourth"], ["Ju", 6, "sixth"], ["Ma", 5, "fifth"], ["Ra", 5, "fifth"]] as [Graha, number, string][]) per(g, "20.24", "fortune health", `- A hard period, being the ${nth} in the order of this life.`, so((k) => starLord(k, n) === g, (k) => `the first period of this life is that of ${the(k, starLord(k, 1))}`));
each(GRAHAS, "20.24", "fortune", "- It stands at the very end of a sign: its period is hard.", (k, g) => k.deg(g) >= 29 && `${k.put(g)}, at ${k.deg(g).toFixed(1)} degrees`);
each(SEVEN, "20.24", "fortune", "- It rules the 6th, 8th or 12th: its period is hard.", (k, g) => lordOf(k, g, 6, 8, 12) && ruling(k, g));
per("Ma", "20.25", "work fame", "+ A realm is won: foes are beaten, and rule comes with vehicles and a great army. || +[character] Gives food to many.", (k) => {
  // 1.8: from the sign the Sun has just left, signs look up, down, level and aslant by turns.
  const up = [12, 4, 8].includes(k.h("Ma", "Su")); return [10, 11].includes(k.h("Ma")) && (up || k.exalted("Ma")) ? yes(["Ma"], `${k.put("Ma")}, ${k.exalted("Ma") ? "exalted" : "in a sign that looks upward, counted from the sign the Sun has left"}`) : null;
});
per("Ve", "20.26", "wealth fame", "+ Many gems, a sharp mind, great riches, victory and praise.", so((k) => (k.exalted("Ve") || k.own("Ve")) && [10, 11, 12].includes(k.h("Ve")) && !k.combust("Ve") && !k.hards.some((x) => k.joined(x, "Ve")), (k) => `${k.put("Ve")}, ${state(k, "Ve")}, with no hard planet`));
each(["Mo", "Me", "Ju", "Ve"], "20.27", "fortune", "- Though gentle, it is fallen, in a foe's sign, or in the 6th or 12th: its period gives bad results.", (k, g) => k.soft(g) && (k.fallen(g) || foe(k, g) || [6, 12].includes(k.h(g))) && `${k.put(g)}${state(k, g) ? `, ${state(k, g)}` : ""}`);
each(GRAHAS.filter((g) => g !== "Ju" && g !== "Ve"), "20.27", "fortune", "- A hard planet fallen, in a foe's sign, or in the 6th or 12th: its period gives pain without fail.", (k, g) => k.hard(g) && (k.fallen(g) || foe(k, g) || [6, 12].includes(k.h(g))) && `${k.put(g)}${state(k, g) ? `, ${state(k, g)}` : ""}`);
pairs("20.28", "rivals work", "- Danger from foes and loss of place; even a friend turns into a foe.", (k, a, b) => (k.friend(a, b) === -1 ? `${k.name(b)} is a foe of ${the(k, a)}` : k.h(b) === 6 ? k.put(b) : k.friend(k.lord(1), b) === -1 ? `${k.name(b)} is a foe of ${the(k, k.lord(1))}, lord of the ascendant` : ""));
/** What each house is asked about. */
const ABOUT: [topics: string, of: string][] = [["self", "body and standing"], ["wealth family", "money, speech and family"], ["siblings", "brothers, sisters and courage"], ["home mother", "home, mother and comfort"], ["children mind", "children and judgement"], ["rivals", "foes and debts"], ["marriage", "marriage"], ["longevity", "length of life"], ["fortune father", "fortune, father and good works"], ["work", "work and honour"], ["gains", "gains"], ["wealth", "spending"]];
const nth = (n: number) => `${n}${["th", "st", "nd", "rd"][n] ?? "th"}`;
const fromMain = (k: Kit, a: Graha, b: Graha) => `${k.name(b)} is in the ${nth(k.h(b, a))} from ${the(k, a)}, the house of ${ABOUT[k.h(b, a) - 1][1]}`;
/** Mercury and Venus never go far from the Sun, and the nodes stand opposite each other. */
const near = (a: Graha, b: Graha) => [a, b].every((x) => ["Su", "Me", "Ve"].includes(x)), nodes = (a: Graha, b: Graha) => [a, b].every((x) => x === "Ra" || x === "Ke");
pairs("20.29", "fortune", "- It stands in the 6th, 8th or 12th from the lord of the period, and brings sorrow in the matters of that house.", (k, a, b) => DUSTHANA.includes(k.h(b, a)) && fromMain(k, a, b), GRAHAS, GRAHAS, (a, b) => !nodes(a, b));
pairs("20.29", "fortune", "+ It stands well from the lord of the period, and brings comfort in the matters of that house.", (k, a, b) => !DUSTHANA.includes(k.h(b, a)) && fromMain(k, a, b));
// 20.30: how much of its good a planet gives, by the sign it holds. Ill goes the other way.
const MEASURE: [text: string, ok: (k: Kit, g: Graha) => boolean, why: string][] = [
  ["+ Gives the whole of its good in its period, and none of its ill.", (k, g) => !k.combust(g) && k.exalted(g) && !k.root(g), "exalted"], ["+ Gives three parts in four of its good in its period, and little of its ill.", (k, g) => !k.combust(g) && k.root(g), "in its root sign"],
  ["~ Gives half of its good in its period, and half of its ill.", (k, g) => !k.combust(g) && k.own(g) && !k.root(g) && !k.exalted(g), "in its own sign"], ["~ Gives a quarter of its good in its period, and more of its ill.", (k, g) => !k.combust(g) && pal(k, g) && !k.exalted(g) && !k.fallen(g), "in a friend's sign"],
  ["- Gives very little of its good in its period, and most of its ill.", (k, g) => !k.combust(g) && foe(k, g) && !k.fallen(g) && !k.exalted(g), "in a foe's sign"], ["- Gives none of its good in its period, and the whole of its ill.", (k, g) => k.combust(g) || k.fallen(g), ""],
];
for (const [text, ok, why] of MEASURE) each(SEVEN.filter((g) => !(why === "in a foe's sign" && g === "Mo")), "20.30", "fortune", text, (k, g) => ok(k, g) && `${k.put(g)}, ${why || state(k, g)}`);
/** Lord of the 22nd third from the ascendant, which falls in the eighth sign. */
const grim = (k: Kit) => LORDS[mod(k.varga(3, "As") + 7, 12)];
/** Saturn, Rahu, the lords of the 8th and of the 22nd third, and the lords of the navamsas these hold, each with its reason. Mandi's own navamsa needs his degree and is left out. */
const killers = (k: Kit) => { const m = new Map<Graha, string>(), add = (g: Graha, why: string) => { if (!m.has(g)) m.set(g, why); }, four: [Graha, string][] = [["Sa", "Saturn himself"], ["Ra", "Rahu himself"], [k.lord(8), "lord of the 8th"], [grim(k), "lord of the 22nd third"]]; for (const [g, why] of four) add(g, why); for (const [g] of four) add(LORDS[k.nav(g)], `lord of the navamsa of ${k.name(g)}`); return m; };
each(GRAHAS.filter((g) => g !== "Ke"), "20.31", "longevity", "death- Its period brings death, when Saturn passes a bad house.", (k, g) => { const why = killers(k).get(g); return why && (k.unable(g) || foe(k, g)) && `${k.put(g)}, ${why}, and weak`; });
each(SEVEN, "20.32", "longevity", "death- Its period brings death, when Jupiter passes the sign or navamsa held by the lord of the 8th, or a trine to either.", (k, g) => {
  const l = k.lord(8), one = [k.host(l), LORDS[k.nav(l)]], two = [grim(k), LORDS[k.varga(3, "As")]];
  return k.strongest(one) === g ? `${k.name(g)} is the stronger of the lords of the sign and navamsa held by ${k.name(l)}, lord of the 8th` : k.strongest(two) === g ? `${k.name(g)} is the stronger of the lords of the rising third and the 22nd third` : "";
});
as("yoga");
w("20.33", "self fortune", "+ The middle of life brings comfort.", "Ju in angle; L1@Mo in angle; L1 in angle");
as("period");
/** How a sign rises (1.8): head first, both ways, or back first. */
const RISE = [2, 2, 0, 2, 0, 0, 0, 0, 2, 2, 0, 1];
["first", "middle", "last"].forEach((part, i) => each(GRAHAS, "20.33", "fortune", `~ It gives its results in the ${part} part of its period.`, (k, g) => RISE[k.sign(g)] === i && `${k.put(g)}, a sign that rises ${["head first", "both ways at once", "back first"][i]}`));
// 20.39 on. Rahu and his company; the lords that kill; lords of angles and trines.
for (const g of SEVEN) per("Ra", "20.39", "fortune", `~ Rahu gives what ${g === "Su" ? "the Sun" : g === "Mo" ? "the Moon" : ({ Ma: "Mars", Me: "Mercury", Ju: "Jupiter", Ve: "Venus", Sa: "Saturn" } as Record<string, string>)[g]}, who is with him, would give, good or ill.`, `Ra with ${g}`);
each(SEVEN, "20.39", "fortune", "- It is with Rahu: even if it does good, it brings trouble and grief, above all at the end of its period.", (k, g) => k.joined(g, "Ra") && `${k.put(g)}, with Rahu`);
each(SEVEN, "20.40", "longevity", "death- Its period brings death: strong, it rules or stands in the 2nd or 7th.", (k, g) => k.able(g) && (lordOf(k, g, 2, 7) || [2, 7].includes(k.h(g))) && `${k.put(g)}${lordOf(k, g, 2, 7) ? `, lord of house ${k.rules(g).join(" and ")}` : ""}, ${state(k, g) || "strong"}`);
each(SEVEN, "20.40", "longevity", "death- Its period brings death: it rules the 8th or 12th and is very weak.", (k, g) => lordOf(k, g, 8, 12) && (k.combust(g) || k.fallen(g)) && `${ruling(k, g)}, ${state(k, g)}`);
const KIND4: Graha[] = ["Mo", "Me", "Ju", "Ve"], HARD3: Graha[] = ["Su", "Ma", "Sa"];
each(KIND4, "20.41", "fortune", "- A gentle planet that rules an angle: its period does not do the good one would expect.", (k, g) => lordOf(k, g, 4, 7, 10) && ruling(k, g));
each(HARD3, "20.41", "fortune", "+ A hard planet that rules an angle: its period does good.", (k, g) => lordOf(k, g, 4, 7, 10) && ruling(k, g));
each(SEVEN, "20.41", "fortune", "+ It rules a trine: its period does good.", (k, g) => lordOf(k, g, 1, 5, 9) && ruling(k, g));
each(SEVEN, "20.41", "fortune", "- It rules the 3rd, 6th or 11th: its period does harm, even if the planet is gentle.", (k, g) => lordOf(k, g, 3, 6, 11) && ruling(k, g));
each(["Ma", "Ve"], "20.41", "fortune", "+ It rules the 8th, but the ascendant too: its period does good.", (k, g) => lordOf(k, g, 8) && lordOf(k, g, 1) && ruling(k, g));
each(["Su", "Mo"], "20.41", "fortune", "+ The Sun and the Moon do good in their period even as lord of the 8th.", (k, g) => lordOf(k, g, 8) && ruling(k, g));
each(SEVEN, "20.42", "fortune work", "+ A lord of a trine in an angle: its period brings a rise.", (k, g) => lordOf(k, g, 5, 9) && k.kendra(g) && `${k.put(g)}, lord of house ${k.rules(g).join(" and ")}`);
each(SEVEN, "20.42", "fortune work", "+ A lord of an angle in a trine: its period brings a rise.", (k, g) => lordOf(k, g, 1, 4, 7, 10) && [5, 9].includes(k.h(g)) && `${k.put(g)}, lord of house ${k.rules(g).join(" and ")}`);
/** Is there a rising sign for which the houses these two rule can answer? It keeps out pairs that no chart can show. */
const could = (f: (a: number[], b: number[]) => boolean) => (a: Graha, b: Graha) => { const of = (g: Graha, asc: number) => LORDS.flatMap((l, s) => (l === g ? [mod(s - asc, 12) + 1] : [])); return LORDS.some((_, asc) => f(of(a, asc), of(b, asc))); };
const any = (h: number[], ...of: number[]) => h.some((x) => of.includes(x)), makes = (h: number[]) => any(h, 4, 7, 10) && any(h, 5, 9), crossed = (a: number[], b: number[]) => (any(a, 5, 9) && any(b, ...KENDRA)) || (any(b, 5, 9) && any(a, ...KENDRA));
const angleIn = (k: Kit, a: Graha, b: Graha) => lordOf(k, a, 5, 9) && k.kendra(a) && lordOf(k, b, 1, 4, 7, 10) && [5, 9].includes(k.h(b));
pairs("20.42", "fortune work", "+ A lord of a trine in an angle and a lord of an angle in a trine: each helps the other in this part.", (k, a, b) => (angleIn(k, a, b) || angleIn(k, b, a)) && `${ruling(k, a)}, in house ${k.h(a)}; ${ruling(k, b)}, in house ${k.h(b)}`, SEVEN, SEVEN, could(crossed));
for (const g of GRAHAS) per(`${g} ${g}`, "20.43", "fortune", "~ In its own part of its own period a planet does not yet give the good or ill of its houses.");
pairs("20.44", "fortune", "~ The two are tied, so this part brings out what the lord of the period has to give.", (k, a, b) => fiveTies(k, a, b) && `${k.name(a)} and ${k.name(b)} ${fiveTies(k, a, b)}`);
/** Lords of an angle and of a trine in one: the makers of a rise. */
const maker = (k: Kit, g: Graha) => lordOf(k, g, 4, 7, 10) && lordOf(k, g, 5, 9);
const ANGLES = (k: Kit) => SEVEN.filter((g) => lordOf(k, g, ...KENDRA)), TRINES = (k: Kit) => SEVEN.filter((g) => lordOf(k, g, 5, 9));
const partner = (k: Kit, g: Graha, among: Graha[]) => among.filter((x) => fiveTies(k, g, x));
each(SEVEN, "20.45", "fortune work", "+ Tied to a lord of a trine, a lord of an angle grows strong and brings a rise, even with flaws of its own.", (k, g) => { const p = ANGLES(k).includes(g) ? partner(k, g, TRINES(k)) : []; return p.length > 0 && `${ruling(k, g)}, tied to ${ruling(k, p[0])}: they ${fiveTies(k, g, p[0])}`; });
each(SEVEN, "20.46", "fortune work", "+ A lord of a trine tied to a strong lord of an angle brings a rise.", (k, g) => { const p = TRINES(k).includes(g) ? partner(k, g, ANGLES(k).filter((x) => k.able(x))) : []; return p.length > 0 && `${ruling(k, g)}, tied to ${ruling(k, p[0])}, strong: they ${fiveTies(k, g, p[0])}`; });
const MAKERS: Graha[] = ["Ma", "Ve", "Sa"];
each(MAKERS, "20.47", "fortune work", "+ It rules an angle and a trine together, and brings a rise.", (k, g) => maker(k, g) && ruling(k, g));
each(MAKERS, "20.47", "fortune work", "+ It rules an angle and a trine, and the other lord of a trine is tied to it: the rise is greater still.", (k, g) => { const p = maker(k, g) ? partner(k, g, TRINES(k).filter((x) => x !== g)) : []; return p.length > 0 && `${ruling(k, g)}, tied to ${ruling(k, p[0])}`; });
pairs("20.48", "fortune work", "+ Though it rules a bad house, its tie to the maker of a rise lets it give the good of that rise in its part.", (k, a, b) => maker(k, a) && lordOf(k, b, 3, 6, 8, 11, 12) && fiveTies(k, a, b) && `${ruling(k, a)}; ${ruling(k, b)}: they ${fiveTies(k, a, b)}`, MAKERS, SEVEN, could((a, b) => makes(a) && any(b, 3, 6, 8, 11, 12)));
pairs("20.49", "fortune", "+ One rules a trine and the other an angle, and they are tied: this part does good.", (k, a, b) => ((lordOf(k, a, 5, 9) && lordOf(k, b, ...KENDRA)) || (lordOf(k, b, 5, 9) && lordOf(k, a, ...KENDRA))) && fiveTies(k, a, b) && `${ruling(k, a)}; ${ruling(k, b)}: they ${fiveTies(k, a, b)}`, SEVEN, SEVEN, could(crossed));
each(["Ju", "Ve"], "20.50", "fortune", "- The flaw of ruling an angle weighs heavily on this planet.", (k, g) => lordOf(k, g, 4, 7, 10) && ruling(k, g));
each(["Ju", "Ve"], "20.50", "longevity", "death- It rules an angle and stands in the 2nd or 7th: its period brings death.", (k, g) => lordOf(k, g, 4, 7, 10) && [2, 7].includes(k.h(g)) && `${ruling(k, g)}, in house ${k.h(g)}`);
per("Me", "20.51", "fortune", "- The flaw of ruling an angle touches him too, less than it does Jupiter and Venus.", "Me same L4/L7/L10");
per("Mo", "20.51", "fortune", "- The flaw of ruling an angle touches her too, the least of the gentle planets.", "Mo same L4/L7/L10");
each(["Ra", "Ke"], "20.52", "fortune work", "+ In an angle and tied to a lord of a trine, or in a trine and tied to a lord of an angle: this node brings a rise.", (k, g) => {
  const a = k.kendra(g) ? partner(k, g, TRINES(k)) : [], b = [5, 9].includes(k.h(g)) ? partner(k, g, ANGLES(k)) : [], p = [...a, ...b]; return p.length > 0 && `${k.put(g)}, tied to ${ruling(k, p[0])}: they ${fiveTies(k, g, p[0])}`;
});
for (const b of ["Ra", "Ke"] as Graha[]) for (const a of GRAHAS) per(`${a} ${b}`, "20.53", "fortune work", "+ In a gentle planet's sign and with no company or look from any, this node brings a rise in its part of a period.", so((k) => k.soft(k.host(b)) && !k.touching(b).length, (k) => `${k.put(b)}, the sign of ${the(k, k.host(b))}, alone and unseen`));
pairs("20.54", "fortune work", "+ The rise that the lord of the period promises begins in this part.", (k, a, b) => maker(k, a) && lordOf(k, b, 2, 7) && `${ruling(k, a)}, makes the rise; ${ruling(k, b)}`, MAKERS, SEVEN, could((a, b) => makes(a) && any(b, 2, 7)));
pairs("20.54", "fortune work", "+ This part spreads, step by step, the rise already begun.", (k, a, b) => maker(k, a) && lordOf(k, b, 3, 6, 11) && !lordOf(k, b, 2, 7) && `${ruling(k, a)}, makes the rise; ${ruling(k, b)}`, MAKERS, SEVEN, could((a, b) => makes(a) && any(b, 3, 6, 11) && !any(b, 2, 7)));
const eighthLink = (k: Kit, g: Graha) => (k.h(g) === 8 ? k.put(g) : lordOf(k, g, 8) ? ruling(k, g) : g !== "Ra" && g !== "Ke" && k.sees(g, k.at(8)) ? `${k.name(g)} looks at the 8th house` : grim(k) === g ? `${k.name(g)} rules the third of a sign that falls in the 8th` : k.more.gulika !== undefined && LORDS[k.more.gulika] === g ? `${k.name(g)} rules the sign that Gulika holds` : "");
each(GRAHAS, "20.55", "health mind", "- Linked with the 8th house: its period brings suffering.", eighthLink);
each(SEVEN, "20.55", "longevity", "death- Linked with the 8th house and weak: it kills in its period and its part.", (k, g) => eighthLink(k, g) && (k.unable(g) || foe(k, g)) && `${eighthLink(k, g)}; it is weak`);
// 20.56: on the way down from exaltation or up from the fall, and what the navamsa changes.
const climbing = (k: Kit, g: Graha) => mod(k.lon(g) - (EXALT[g][0] * 30 + EXALT[g][1]), 360) >= 180;
const navPal = (k: Kit, g: Graha) => k.navExalted(g) || k.navOwn(g) || k.friend(g, LORDS[k.nav(g)]) === 1, navFoe = (k: Kit, g: Graha) => k.navFallen(g) || (!k.navOwn(g) && k.friend(g, LORDS[k.nav(g)]) === -1);
each(SEVEN, "20.56", "fortune", "- Going down from its exaltation: its period is a falling one.", (k, g) => !climbing(k, g) && !navPal(k, g) && !navFoe(k, g) && `${k.put(g)}, past its highest point`);
each(SEVEN, "20.56", "fortune", "~ Going down from its exaltation, but in the navamsa of a friend or of its exaltation: its period is middling.", (k, g) => !climbing(k, g) && navPal(k, g) && `${k.put(g)}, in the navamsa of ${k.signName(k.nav(g))}`);
each(SEVEN, "20.56", "fortune", "+ Coming up from its fall: its period is a rising one.", (k, g) => climbing(k, g) && !navFoe(k, g) && `${k.put(g)}, past its lowest point`);
each(SEVEN, "20.56", "fortune", "- In the navamsa of its fall or of a foe: its period is among the worst.", (k, g) => navFoe(k, g) && `${k.put(g)}, in the navamsa of ${k.signName(k.nav(g))}`);
each(SEVEN, "20.57", "fortune", "~ Fallen, in a foe's sign or lost in the Sun's light, but in a good navamsa: its period is mixed, and its second half gives the good.", (k, g) => (k.fallen(g) || foe(k, g) || k.combust(g)) && navPal(k, g) && `${k.put(g)}, ${state(k, g)}, in the navamsa of ${k.signName(k.nav(g))}`);
for (const [h, topics, whom] of [[3, "siblings", "a brother or sister"], [4, "mother", "the mother"], [5, "children", "a child"], [7, "marriage", "the partner"], [9, "father", "the father"]] as [number, string, string][])
  each(SEVEN, "20.58", topics, `death- Its period brings the death of ${whom}.`, (k, g) => (k.h(g) === h - 1 || lordOf(k, g, h - 1)) && (k.unable(g) || foe(k, g)) && `${k.put(g)}${lordOf(k, g, h - 1) ? `, lord of the ${nth(h - 1)}` : ""}, twelfth from house ${h}, and weak`);

// ================================================================ 21. each planet's part in each period
const ORDER = VIM_ORDER;
/** The nine parts of one main period in their order, and the same pair one level down inside any main period (21.84). */
const sub = (main: Graha, first: number, lines: string[]) => lines.forEach((text, i) => {
  const part = ORDER[(ORDER.indexOf(main) + i) % 9], v = `21.${first + i}`, m = /^(.*?)\[([^\]]+)\] (.*)$/s.exec(text)!, put = (chain: string) => per(chain, v, m[2], `${m[1]} ${m[3]}`, (k) => yes([main, part], ...[...new Set([main, part])].map((x) => k.put(x))));
  put(`${main} ${part}`); for (const over of ORDER) put(`${over} ${main} ${part}`);
});
sub("Su", 3, [
  "+[fame wealth] Fame through the ruler, and money. || ~[travel] Life among hills and wild country. || illness-[health] Fever, and illness of heat. || loss-[father] Fear of parting from the father.",
  "+[rivals wealth] Foes perish, troubles ease, money comes, farming and house building go on, and friends meet. || illness-[health] Wasting illness, harm from fire, and illness that comes of water.",
  "-[work rivals] Loss of post, trouble from foes, strife with one's own family, fear of the ruler, and loss of money. || illness-[health] Illness, and wounds.",
  "-[rivals wealth] Foes rise, money is taken, misfortunes begin, with danger of poison and a mind clouded by desire. || illness-[health] Worse trouble of the head and eyes.",
  "+[rivals wealth] Foes perish, and money of many kinds comes day by day. || +[fortune family] Worship of gods, and honour paid to the learned, teachers and kin. || illness-[health] Trouble of the ears, and wasting of the lungs.",
  "-[wealth children] Loss of money, parting from a child, heavy spending, household goods suddenly lost, and dirt. || illness-[health marriage] Illness of the partner, and trouble from phlegm.",
  "illness-[health] Itch, boils and other skin disease, jaundice, pain in belly and hips, and illness of all three humours. || -[home] Loss of land.",
  "-[family rivals] Loss of friends, strife with kin and family, fear of a foe, money taken, and a fall from post. || illness-[health] Illness of an elder, and strong pain in feet and head.",
  "illness-[health] Pain in the head, the belly and the bowel. || -[work wealth] Farming, house, money and grain are lost. || -[marriage children] Great unhappiness of child and partner.",
]);
sub("Mo", 12, [
  "+[family marriage] Partner and children, clean new clothes, and the company of the best of the learned. || +[mother marriage] The mother's wish is met, and there is comfort with a partner.",
  "illness-[health] Illness from bile, fire and blood. || -[rivals wealth] Hardship, sorrow, harm from foes and thieves, and loss of money and honour.",
  "-[rivals family] Sharp blame, more foes, kin in trouble, danger from storm and lightning, and pain. || illness-[health] Fever from food and drink.",
  "+[fortune mind] Love of giving and duty, and the coming of comfort. || +[fame wealth] Clothes, ornaments, meeting with friends, and high honour from the ruler.",
  "illness-[health family] Harm by many illnesses; illness of friend, child and partner; a great trouble comes. || death-[longevity] Or else loss of life.",
  "+[wealth home] Money, elephants, horses and herds at all times; ornaments, comfort and riches. || +[mind] The mind wakes.",
  "-[mind wealth] Peace of mind and wealth are lost, with danger from water and harm to servants. || loss-[family] Loss of kin.",
  "+[wealth travel] Boats, riches, ornaments and a partner; buying, selling and farming. || +[children family] Joined with child and friend, cattle and grain.",
  "+[fame rivals] The ruler's honour, great courage, and the fall of the foe's side. || illness~[health] Illness eases, though bile and wind trouble.",
]);
sub("Ma", 21, [
  "illness-[health] Bile, heat and wounds. || ~[siblings home] Parting from brothers; money and power gained from disputes over land. || -[rivals family] Conflict with cousins, foes, ruler and thieves, and danger from fire.",
  "-[rivals] Danger from weapons, fire, thieves, foes and rulers; the pain of poison. || illness-[health] Illness of belly, eyes and head. || death-[family longevity] Loss of elders and kin; loss of life, or very great misfortune.",
  "+[fortune] Worship of the learned and the gods, holy places, and guests honoured at all times. || +[children family] Children and friends grow in number. || illness-[health] Strong pain in the ear, or illness of phlegm.",
  "loss-[family] Blow upon blow to child, partner and elders. || -[wealth rivals] Troubles without number, grief within, money lost and carried off by foes, and fear. || illness-[health] Heat and wind.",
  "-[rivals wealth] Fear of foes, great trouble from thieves, and loss of money. || -[home] Cattle, elephants and horses come to harm; a tie with an enemy, and pressure from the ruler.",
  "-[rivals travel] Sudden danger from lightning; harm from fire and weapons; leaving home, or loss of money. || death-[longevity marriage] Loss of life, or of the partner.",
  "-[rivals travel] Humbled in battle, living away from home, robbed by thieves, and left by servants. || illness-[health] Trouble in the left eye.",
  "+[fame work] The ruler's honour, and weight won in battle. || +[wealth family] Servants, money, grain and a splendid household; a life of display, and riches got by daring.",
  "+[wealth children] Money of many kinds and children; free of foes; clothes, beds, ornaments and gems. || illness-[health family] Suffering of elders, swelling in the belly, and bile.",
]);
sub("Ra", 30, [
  "illness-[health] Illness from poison and water. || -[rivals mind] A snake is seen, a dear one lost, words are harsh, and wicked people give pain. || conduct-[character] A tie with another's partner.",
  "+[mind fortune] Comfort arrives, gods and the learned are honoured, and health is good. || +[marriage learning] A partner's company, and talk on the meaning of holy books.",
  "illness-[health] Wind and bile, and wounds in the body. || -[family work] Strife with child, partner and brothers; loss of servants, and a fall from post.",
  "+[children wealth] Children and money come, and friends meet. || ~[mind work] A mind much at fault, yet deft in work, in ornament and in skill.",
  "illness-[health] Fever, headache and a shaking body. || -[rivals family] Danger from fire, weapons and foes; pain to friends and elders; poison, wounds, and quarrels with friends.",
  "+[marriage wealth] A partner, a fine bed, horses, elephants and land. || illness-[health family] Phlegm and wind, and quarrels with one's own people.",
  "illness-[health family] Trouble of the eyes, and the suffering of partner and child. || -[rivals] Foes, blows by poison, fire and weapons, sudden misfortune, and great fear of the ruler.",
  "loss-[marriage] Loss of the partner. || -[mind wealth] Quarrels and an aching mind; loss in farming, money, cattle and children; a friend's misfortune, and danger from water.",
  "-[rivals work] Danger from ruler, fire, thieves and weapons, and confusion in one's post. || death-[longevity] The body perishes, or a grave illness comes. || illness-[health] Pain of heart and eyes.",
]);
sub("Ju", 39, [
  "+[fortune fame] Good fortune, brightness, great honour, and growing merit. || +[children learning] A good child, the ruler's respect, time with teachers and good people, and wishes met.",
  "conduct-[character] Falls in with courtesans and with drink. || ~[family wealth] Rise and comfort, but trouble for family and cattle, spending and much fear. || illness-[health children] Illness of the eyes, and a child's suffering.",
  "conduct-[character health] Some say: great harm through loose living, gambling and drink, and illness of all three humours. || +[fortune children] Others say nothing but good: worship, children, money and comfort.",
  "-[rivals family] A wound by a weapon, strife with servants, a troubled mind, and trouble to child and partner. || death-[longevity family] Loss of life, and parting from elders and friends.",
  "+[wealth family] Goods of many kinds, cattle, grain, partner, child, food and drink, beds, clothes and ornaments. || +[fortune] Worship of gods and the learned, with deep devotion.",
  "+[rivals fame] Victory over foes, the ruler's honour, and fame. || ~[wealth work] A fierce temper; bearers and horses, and full prosperity in guild, village, town and land.",
  "~[marriage] More than one partner. || +[wealth rivals] Foes perish; money, farm goods and the highest fame are won. || +[fortune] Given wholly to worship of gods and the learned.",
  "+[wealth family] Kin are made happy, foes yield money, land is good, and influence is widely known. || illness-[health] A slight hurt to an elder, or damage to the eyes.",
  "illness-[mind health] Distress of kin, great pain of mind, and illness of an elder or of the belly. || -[rivals wealth] Fear of thieves, pressure from rulers, trouble from foes, and one's own money lost.",
]);
sub("Sa", 48, [
  "+[wealth work] Farming, servants and buffaloes increase. || ~[wealth mind] Money through working people, an old woman's company, and sloth. || illness-[health] Illness of wind. || conduct-[character] Wrongdoing.",
  "+[fortune marriage] Good fortune, comfort, a partner, the ruler's favour, victory, and friends. || illness-[health siblings] Illness of all three humours; brothers and children unwell.",
  "illness-[health] Trouble from wind and fire. || -[rivals family] Trouble from foes, constant strife with child and partner, bad sights, and danger from snakes.",
  "+[family marriage] Happy with friend, partner and child. || +[wealth fame] Savings from farming and travel by water, and a good name.",
  "death-[longevity] Death, or constant fear of foes. || illness-[health] Illness of elders, and pain in belly and eyes. || -[wealth] Money and grain are lost.",
  "death-[marriage longevity] Loss of the partner, or one's own death. || illness-[health family] A friend's misfortune, fear of illness, and great danger from water and wind.",
  "-[work rivals] Loss of one's post, strife with one's own people, and more foes. || illness-[health] Fever, hurt by fire, weapon or poison, illness within, and danger to the eyes.",
  "death-[longevity] Loss of life, or danger from urinary disease and a great swelling in the belly. || -[travel] Goes by the wrong road. || illness-[health] Constant fever and wounds.",
  "+[fortune home] Love of worship and of the learned, and happy days at home with child and partner. || +[wealth] Great increase of money and grain.",
]);
sub("Me", 57, [
  "+[learning character] Love of duty, the company of the wise, and a clear mind. || +[wealth fame] Money from the learned, great fame through knowledge, and lasting comfort.",
  "-[mind rivals] Sorrow, grief and quarrels; a troubled heart, a trembling body, and company with foes. || -[home] Loss of land and vehicle.",
  "+[fortune character] Worship of gods, the learned and teachers, and love of giving and duty. || +[wealth family] Clothes, ornaments, and meeting with friends.",
  "+[home wealth] A house with gold, coral, horses and elephants, and plenty of food and drink. || +[fame] Respect from the ruler.",
  "illness-[health] Trouble of head and eyes, skin disease, ringworm, and much pain in the throat. || death-[longevity] Life is in doubt.",
  "-[rivals home] Fear of fire and of thieves, great unhappiness, and loss of place. || illness-[health] Pain in the eyes, and illness of wind.",
  "-[work wealth] Loss of honour or a fall from one's place; money lost; danger from fire, poison and water. || illness-[health] Pain in head, eyes and belly.",
  "+[rivals health] Free of illness, foes and fear. || +[fortune fame] Success in sacred study, the ruler's honour, and the rise of duty and discipline.",
  "-[wealth work] Money and merit are badly lost, and all work comes to nothing. || illness-[health] Illness from phlegm and wind.",
]);
sub("Ke", 66, [
  "-[rivals wealth] Quarrels with foes, strife with friends, bad words heard, going to others' houses, and loss of money. || illness-[health] Fever, and burning limbs.",
  "-[family marriage] A quarrel with a learned person, strife with partner and one's own people, a slight, and trouble from others. || +[children] A child is born.",
  "death-[family] Death of an elder. || illness-[health] Fever, phlegm and wind. || ~[family travel] Strife with one's own people, gain from a journey abroad, and a quarrel the ruler makes.",
  "~[wealth] Much money comes easily, and goes as easily. || -[children] Parting from a child, and a hard and painful birth. || +[family] Helpers, a partner and children are gained.",
  "-[family] Quarrels within the family, and the ruin of one's own kin. || -[rivals] Danger from snakes, thieves and fire, and harm from foes.",
  "-[rivals] Quarrels begun by foes; danger from ruler, fire, thieves and snakes. || -[mind] The talk of wicked people, and dealings that do harm.",
  "+[children fortune] A fine child is born, and the chief of the gods is worshipped. || +[wealth home] Land and money, gain from gifts, a store of wealth, and the ruler's respect.",
  "-[work rivals] Harm to servants, trouble from others, strife with foes, and loss of money and post. || illness-[health] A limb is broken.",
  "+[children wealth] A fine child is born, a master gives praise, and land and money come. || -[rivals home] Trouble from a chief foe, and harm to cattle and crops.",
]);
sub("Ve", 75, [
  "+[wealth] Clothes, ornaments, vehicles and sandalwood. || +[marriage fame] The comforts of love, a bright look, and money from the ruler.",
  "illness-[health] Illness of eyes, belly and cheeks. || -[family rivals] Fear of the ruler; elders, family and kin in trouble.",
  "illness-[health] Hurt to nails, head and teeth; wind and bile; illness of the bowel, swelling of the belly, and wasting. || -[wealth] Loss of money.",
  "illness-[health] Illness of blood and bile. || +[wealth home] Gold, copper and land are gained. || conduct-[character work] Wrongs a young partner, and gives up effort.",
  "+[wealth children] Treasure, a child, welcome words, honour to one's own people, and a foe bound. || -[rivals] Harm from fire, thieves and poison.",
  "+[fortune family] Duties of many kinds and worship; time with child and partner. || +[work] The many comforts of power.",
  "+[fame marriage] Honour from town, army and ruler, and a fine partner. || +[wealth] Riches of many kinds, with household goods and helpers.",
  "+[children wealth] Joy of children, a store of riches, great power and fame. || illness~[health rivals] Foes fall, but wind, bile and phlegm trouble.",
  "-[children rivals] Shut out from the joy of children; great danger from fire, and ruin. || illness-[health] Pain in the limbs. || conduct-[character] Company with courtesans.",
]);

// ================================================================ 22. what the lifespan chapter says of the 120-year periods
for (const [n, life, nth_] of [[3, "short", "third"], [7, "long", "seventh"], [5, "of middle length", "fifth"]] as [number, string, string][])
  each(GRAHAS, "22.16", "longevity", `death- For one whose life is ${life}, death comes as this period closes.`, (k, g) => starLord(k, n) === g && `${k.name(g)} rules the ${nth_} star from the birth star`);

// ================================================================ 23. a planet's sign against the house it holds
as("house");
ABOUT.forEach(([topics, of], i) => {
  const h = i + 1, here = (k: Kit, ok: (g: Graha) => boolean): Reason | null => { const g = k.in(h, "As", SEVEN).filter(ok); return g.length ? yes(g, ...g.map((x) => `${k.put(x)}, ${state(k, x)}${lordOf(k, x, 6, 8, 12) ? `, lord of house ${k.rules(x).join(" and ")}` : ""}`)) : null; };
  w("23.23", topics, `+ Full growth in the matters of this house (${of}), for a hard planet stands here in its own sign.`, (k) => here(k, (g) => k.hard(g) && k.own(g)));
  w("23.23", topics, `- Sure loss in the matters of this house (${of}), for a hard planet stands here fallen or in a foe's sign.`, (k) => here(k, (g) => k.hard(g) && (k.fallen(g) || foe(k, g))));
  // No gentle planet can be exalted in the 2nd and rule the 6th, 8th or 12th.
  if (h !== 2) w("23.24", topics, `- Harm to the matters of this house (${of}): the gentle planet here is exalted, but rules a bad house.`, (k) => here(k, (g) => k.soft(g) && k.exalted(g) && lordOf(k, g, 6, 8, 12)));
  w("23.24", topics, `+ Good for the matters of this house (${of}): the hard planet here is exalted and rules good houses only.`, (k) => here(k, (g) => k.hard(g) && k.exalted(g) && !lordOf(k, g, 6, 8, 12)));
});

// ================================================================ 24. what the points from eight places show
as("yoga");
const sets = new WeakMap<object, BinduSet>();
const points = (k: Kit) => { let s = sets.get(k.c); if (!s) sets.set(k.c, (s = binduSet(k.c, { table: "prasnamarga", trikona: "phaladeepika" }))); return s; };
const starNames = (n: number[]) => n.map((x) => NAKSHATRAS[x].en).join(", "), signNames = (k: Kit, n: number[]) => n.map((x) => k.signName(x)).join(", ");
/** The number the text makes: what is left of a planet's row, times the points in a house counted from somewhere. */
const number = (k: Kit, taker: Giver, from: Giver, house: number) => { const s = points(k), t = timingNumber(s, taker, from, house); return { ...t, say: `${k.name(taker as Graha)}'s reckoned total is ${s.rows[taker].pinda.sum}, and it has ${t.points} points in the ${nth(house)} from ${from === "As" ? "the ascendant" : the(k, from)}` }; };
/** Points by houses, in a planet's own row or in the whole. */
const span = (row: number[], from: number, to: number) => { let n = 0; for (let s = from; ; s = (s + 1) % 12) { n += row[s]; if (s === to) return n; } };
const age = (n: number) => Math.floor((n * 7) / 27);
w("24.2", "father", "- Trouble touches the father when Saturn passes the star this number gives.", (k) => { const t = number(k, "Su", "Su", 9); return yes(["Su", "Sa"], t.say, `the star is ${starNames([t.star])}`); });
w("24.3", "father longevity", "death- When Saturn passes a star in trine to that one, the father or one who stands in his place dies.", (k) => { const t = number(k, "Su", "Su", 9); return yes(["Su", "Sa"], t.say, `the stars are ${starNames(t.stars.slice(1))}`); });
as("period");
each(SEVEN, "24.4", "father", "death- Its period brings the death of the father or of one in his place.", (k, g) => (LORDS[k.nav(k.lord(4))] === g ? `${k.putLord(4)}, in the navamsa of ${k.signName(k.nav(k.lord(4)))}, which ${k.name(g)} rules` : k.lord(4) === g ? k.putLord(4) : ""));
as("yoga");
w("24.6", "father longevity", "death- The father's death falls while the Sun passes the sign this number gives, or a trine to it.", (k) => { const t = number(k, "Su", "Su", 8); return yes(["Su"], t.say, `the signs are ${signNames(k, t.signs)}`); });
w("24.7", "mother longevity", "death- The mother is lost when Saturn passes the star this number gives, or a trine to it.", (k) => { const t = number(k, "Mo", "Mo", 4); return yes(["Mo", "Sa"], t.say, `the stars are ${starNames(t.stars)}`); });
w("24.8", "mother longevity", "death- The mother is lost in a month when the Sun passes a trine to the navamsas held by the lords of the 4th and 8th from the Moon.", (k) => { const a = k.lord(4, "Mo"), b = k.lord(8, "Mo"); return yes([a, b], `${k.name(a)} is in the navamsa of ${k.signName(k.nav(a))}, ${k.name(b)} in that of ${k.signName(k.nav(b))}`); });
w("24.8", "father longevity", "death- The father is lost in a month when the Sun passes a trine to the navamsas held by the lords of the 4th and 8th from the ascendant.", (k) => { const a = k.lord(4), b = k.lord(8); return yes([a, b], `${k.name(a)} is in the navamsa of ${k.signName(k.nav(a))}, ${k.name(b)} in that of ${k.signName(k.nav(b))}`); });
w("24.9", "siblings", "~ There are as many brothers and sisters as the points Mars has in the 3rd from himself.", (k) => yes(["Ma"], `Mars has ${points(k).rows.Ma.points[k.at(3, "Ma")]} points in ${k.signName(k.at(3, "Ma"))}`));
w("24.9", "family mother", "~ There are as many kin, or brothers of the mother, as the points Mercury has in the 4th from himself.", (k) => yes(["Me"], `Mercury has ${points(k).rows.Me.points[k.at(4, "Me")]} points in ${k.signName(k.at(4, "Me"))}`));
w("24.10", "children", "~ There are as many children as the planets that give Jupiter a point in the 5th from himself, leaving out the fallen and those in a foe's sign.", (k) => { const all = points(k).rows.Ju.givers[k.at(5, "Ju")], left = all.filter((g) => g === "As" || !(k.fallen(g) || foe(k, g))); return yes(["Ju"], `of ${all.length} who give a point in ${k.signName(k.at(5, "Ju"))}, ${left.length} count`); });
w("24.11", "children", "~ There are as many children as the points left in Jupiter's reduced row, without those in cruel signs.", (k) => { const r = points(k).rows.Ju.reduced, n = r.reduce((s, v, i) => (i % 2 ? s + v : s), 0); return yes(["Ju"], `Jupiter's reduced row keeps ${n} in the even, gentle signs`); });
w("24.12", "marriage children", "+ The family grows through a partner born under the sign where Venus has most points.", (k) => { const r = points(k).rows.Ve.points, m = Math.max(...r); return yes(["Ve"], `Venus has most, ${m}, in ${signNames(k, r.flatMap((v, i) => (v === m ? [i] : [])))}`); });
w("24.12", "marriage children", "- Little money and few children through a partner born under the sign where Venus has fewest points.", (k) => { const r = points(k).rows.Ve.points, m = Math.min(...r); return yes(["Ve"], `Venus has fewest, ${m}, in ${signNames(k, r.flatMap((v, i) => (v === m ? [i] : [])))}`); });
w("24.13", "longevity", "death- Death comes when Saturn or Jupiter passes the star this number gives.", (k) => { const t = number(k, "Sa", "As", 8); return yes(["Sa", "Ju"], t.say, `the star is ${starNames([t.star])}`); });
w("24.14", "health", "- Misfortune comes in the years given by Saturn's points from the ascendant to Saturn, and from Saturn to the ascendant.", (k) => { const r = points(k).rows.Sa.points; return yes(["Sa"], `the years are ${span(r, k.sign("As"), k.sign("Sa"))} and ${span(r, k.sign("Sa"), k.sign("As"))}`); });
w("24.14", "longevity", "death- Ruin comes in the year given by both counts of Saturn's points together.", (k) => { const r = points(k).rows.Sa.points; return yes(["Sa"], `the year is ${span(r, k.sign("As"), k.sign("Sa")) + span(r, k.sign("Sa"), k.sign("As"))}`); });
w("24.15", "longevity", "death~ The years of life are Saturn's reckoned total times his points in the 8th from the ascendant, over twenty-seven.", (k) => { const t = number(k, "Sa", "As", 8); return t.points ? yes(["Sa"], t.say, `that makes ${Math.floor(t.product / 27)} years`) : null; });
ABOUT.forEach(([topics, of], i) => {
  const at = (k: Kit) => points(k).sarva[k.at(i + 1)], why = (k: Kit) => `house ${i + 1}, ${k.signName(k.at(i + 1))}, has ${at(k)} of the 337 points`;
  w("24.37", topics, `+ This house does good: ${of}.`, so((k) => at(k) > 30, why)); w("24.37", topics, `~ This house is middling: ${of}.`, so((k) => at(k) >= 25 && at(k) <= 30, why)); w("24.37", topics, `- This house gives trouble: ${of}.`, so((k) => at(k) < 25, why));
});
w("24.38", "wealth gains", "+ Enjoys life and is rich.", (k) => { const p = points(k).sarva, h = (n: number) => p[k.at(n)]; return h(11) > h(10) && h(12) < h(11) && h(1) > h(12) ? yes([k.lord(11), k.lord(1)], `points: 10th ${h(10)}, 11th ${h(11)}, 12th ${h(12)}, ascendant ${h(1)}`) : null; });
for (const g of ["Sa", "Ma", "Ra"] as Graha[]) w("24.42", "health", "illness- Sorrow or illness comes in the years this count gives.", (k) => { const p = points(k).sarva, a = span(p, k.sign("As"), k.sign(g)), b = span(p, k.sign(g), k.sign("As")); return yes([g], `points from the ascendant to ${k.name(g)}: ${a}, year ${age(a)}; from ${k.name(g)} to the ascendant: ${b}, year ${age(b)}`); });
w("24.43", "children wealth", "+ Children, money and comfort come in the year this count gives.", (k) => { const g = k.softs, n = g.reduce((s, x) => s + points(k).sarva[k.sign(x)], 0); return g.length ? yes(g, `the signs held by ${k.names(g)} have ${n} points, which gives year ${age(n)}`) : null; });

// ================================================================ 25. Gulika, and the points made from the Sun
as("house");
const gulika = (h: number, v: string, topics: string, text: string) => w(v, topics, text, `Gk in ${h}`);
gulika(1, "25.8", "character mind", "conduct- A thief, cruel, without modesty, and lustful. || - Without sacred learning, dull, angry and not brave; eats much, and has little comfort and few children. || illness-[health] Spare of body, with a fault in the eyes. || death-[longevity] Not long in years.");
gulika(2, "25.9", "wealth family", "- Speaks unkindly, quarrels, has neither money nor grain, lives abroad, and is no good in fine argument.");
gulika(3, "25.10", "siblings mind", "~ Aloof, proud and excitable, full of temper and of fuss over earning, yet free of grief and fear. || loss-[siblings] Without brothers or sisters.");
gulika(4, "25.11", "home family", "- Without kin, vehicle or money.");
gulika(5, "25.11", "mind children", "- Restless and of poor judgement. || death-[longevity] Short of life.");
gulika(6, "25.11", "rivals", "+ Destroys many foes, plays with the lore of spirits, is brave, and has a very fine child.");
gulika(7, "25.12", "marriage character", "- Quarrelsome, at odds with the world, ungrateful, knows little, and is slow to anger. || ~[marriage] More than one partner.");
gulika(8, "25.13", "self health", "illness- Faults of eye and face, and a short body.");
gulika(9, "25.13", "father children", "loss- Without elders and without children.");
gulika(10, "25.13", "work character", "- Leaves off the works that bring good, and gives nothing away.");
gulika(11, "25.13", "gains", "+ Comfort, children, a good mind, brightness and beauty.");
gulika(12, "25.14", "wealth", "- Without pleasures, poor, and a heavy spender.");
as("pair");
w("25.15", "father", "death- Takes the father's life early.", "Su mandi"); w("25.15", "mother", "- Brings suffering to the mother.", "Mo mandi"); w("25.15", "siblings", "loss-[siblings] Parted from brothers and sisters.", "Ma mandi"); w("25.15", "mind", "illness-[mind] Madness.", "Me mandi");
w("25.16", "character", "conduct- Scorns the true faith.", "Ju mandi"); w("25.16", "character marriage", "conduct- Keeps mean company in love.", "Ve mandi"); w("25.16", "health", "illness- Troubled by a wasting skin disease. || death-[longevity] Short of life.", "Sa mandi");
w("25.17", "health", "illness- Illness from poison.", "Ra mandi"); w("25.17", "health", "- Hurt by fire.", "Ke mandi");
w("25.30", "work fame", "+ Leads chariots, elephants and horses, is very handsome, honoured and widely famous, and rules over land.", (k) => {
  if (k.more.gulika === undefined) return null; const g = LORDS[k.more.gulika]; return !k.combust(g) && (k.kendra(g) || k.trikona(g)) && (k.own(g) || k.exalted(g) || pal(k, g)) ? yes([g], `Gulika is in ${k.signName(k.more.gulika)}; its lord ${k.put(g)}, ${state(k, g)}`) : null;
});
/** The five unseen points, made from the Sun's place alone (25.5): smoke, the fall, the halo, the rainbow and the comet. */
const SHADOW = ["Dhuma", "Vyatipata", "Parivesha", "Indrachapa", "Upaketu"] as const;
const shadows = (k: Kit): number[] => { const d = k.lon("Su") + 400 / 3, v = -d, p = v + 180, i = -p, u = i + 50 / 3; return [d, v, p, i, u].map((x) => Math.floor(mod(x, 360) / 30)); };
as("yoga");
ABOUT.forEach(([topics, of], i) => w("25.22", topics, `- This house is ruined: ${of}.`, (k) => { const s = shadows(k), a = s.indexOf(k.at(i + 1)), l = k.lord(i + 1), b = s.indexOf(k.sign(l)); return a >= 0 && b >= 0 ? yes([l], `${SHADOW[a]} is in house ${i + 1}`, `${SHADOW[b]} is with its lord, ${k.name(l)}`) : null; }));
as("period");
([["25.23", "health mind", "- Constant heat, danger from fire, and an aching mind."], ["25.23", "longevity", "- Danger from wild animals. || death- Or death by a four-footed animal."], ["25.24", "health", "illness- Fears water, and has illness from it. || loss-[travel] Confinement."], ["25.24", "health", "- Struck by a stone, wounded by weapons, or falls."], ["25.25", "work", "- Falls and blows, work ruined, and danger from lightning."]] as [string, string, string][])
  .forEach(([v, topics, text], i) => each(SEVEN, v, topics, text, (k, g) => { const s = shadows(k)[i]; return LORDS[s] === g && `${SHADOW[i]} is in ${k.signName(s)}, house ${mod(s - k.sign("As"), 12) + 1}, which ${k.name(g)} rules`; }));
as("house");
(["death-[longevity] Short of life.", "-[self] An ugly face.", "+[siblings] Brave.", "-[home] Unhappy.", "loss-[children] Loses children.", "-[rivals] Harassed by opponents.", "-[marriage] Desire withers.", "death-[longevity] Comes to a death on a wrong road.", "-[character] Against duty and what goes with it.", "~[work travel] Given to roaming.", "+[gains] Gains.", "-[character] Full of faults."])
  .forEach((text, i) => w("25.26", "self", text, (k) => (shadows(k)[4] === k.at(i + 1) ? yes(["Su"], `Upaketu, counted from the Sun, is in ${k.signName(k.at(i + 1))}, house ${i + 1}`) : null)));

// ================================================================ 27. those who leave the world
as("yoga");
/** Four or more planets in one sign: the group, or nothing. */
const crowd = (k: Kit): Graha[] | null => { for (const g of SEVEN) { const all = k.inSign(k.sign(g)); if (all.length >= 4) return all; } return null; };
const only = (k: Kit, g: Graha) => { const s = k.seenBy(g); return s.length === 1 && s[0] === "Sa"; };
/** Each way of 27.2 to 27.4, with the planet that names the order. */
const calls = (k: Kit): { v: number; by: Graha; why: string[] }[] => {
  const out: { v: number; by: Graha; why: string[] }[] = [], c = crowd(k), l = k.host("Mo");
  if (c) { const g = k.strongest(c.filter((x) => x !== "Ra" && x !== "Ke")); out.push({ v: 2, by: g, why: [`${k.names(c)} together in ${k.signName(k.sign(c[0]))}`, `${k.name(g)} is the strongest of them`] }); }
  if (LORDS[k.varga(3, "Mo")] === "Sa" && k.sees("Ma", "Mo") && k.sees("Sa", "Mo")) out.push({ v: 3, by: "Sa", why: ["the Moon is in a third ruled by Saturn", "Mars and Saturn look at her"] });
  if (LORDS[k.nav("Mo")] === "Ma" && k.sees("Sa", "Mo")) out.push({ v: 3, by: "Ma", why: ["the Moon is in a navamsa of Mars", "Saturn looks at her"] });
  if (l !== "Sa" && only(k, l)) out.push({ v: 4, by: l, why: [`${k.name(l)}, lord of the Moon's sign, is seen by Saturn and by no other`] });
  return out;
};
const call = (v: number, n = 0) => (k: Kit): Reason | null => { const x = calls(k).filter((y) => y.v === v && (!n || (n === 1 ? y.by === "Sa" : y.by === "Ma")))[0]; return x ? yes([x.by], ...x.why) : null; };
w("27.1", "release", "+ Reaches release.", (k) => { const l = k.lord(10), g = k.with(l); return g.length >= 4 && (k.kendra(l) || k.trikona(l)) ? yes([l, ...g], `${k.putLord(10)}, with ${k.names(g)}`) : null; });
w("27.1", "release", "+ Reaches release.", (k) => (k.deg("As") >= 80 / 3 && k.soft(LORDS[k.nav("As")]) && (k.kendra("Ju") || k.trikona("Ju")) ? yes(["Ju"], `the end of ${k.signName(k.sign("As"))} rises, in the navamsa of ${k.signName(k.nav("As"))}`, k.put("Ju")) : null));
w("27.2", "release", "~ Leaves the world, in the order named by the strongest of the planets together.", call(2));
w("27.2", "release", "~ Leaves the world; some say the order is that of the tenth lord, who is among them.", (k) => { const c = crowd(k), l = k.lord(10); return c?.includes(l) ? yes(c, `${k.names(c)} together in ${k.signName(k.sign(l))}`, `${k.name(l)} rules the tenth`) : null; });
w("27.3", "release", "~ Lives as an ascetic.", call(3, 1)); w("27.3", "release", "~ Lives as an ascetic, in the order that Mars names.", call(3, 2));
w("27.4", "release", "~ Surely takes vows, in the order named by the lord of the Moon's sign.", call(4));
for (const [g, text] of [["Su", "+ Leads among yogis, or is a consecrated ascetic."], ["Mo", "+ Walks from one holy place to another."], ["Ma", "~ A Buddhist monk, and versed in dark spells."], ["Me", "~ Joins a creed not his own."], ["Ju", "+ Knows the Vedanta, or is an eminent ascetic."], ["Ve", "conduct~[release work] Lives by the outward signs of faith, outside its rules, or as a dancer."], ["Sa", "conduct-[release] Falls from vows, or turns against the faith."]] as [Graha, string][])
  w("27.5", "release", text, (k) => { const x = calls(k).find((y) => y.by === g); return x ? yes([g], ...x.why, `the order is that of ${the(k, g)}`) : null; });
const sad = (k: Kit) => !k.waxing && k.light < 0.5 && k.sees(k.lord(1), "Mo") && k.lord(1) !== "Mo";
w("27.6", "release mind", "- An ascetic in pain and worn by grief, without money or people, whose food and drink come hard.", (k) => (sad(k) ? yes(["Mo", k.lord(1)], `the Moon is waning, ${Math.round(k.light * 100)} parts in 100 lit`, `${k.name(k.lord(1))}, lord of the ascendant, looks at her`) : null));
/** The royal combinations of chapter 7. */
const ROYAL = EARLIER.filter((r) => r.at.startsWith("7."));
w("27.7", "release work", "+ The pain of it is pulled up by the roots: a ruler under vows, of good conduct, at whose feet kings bow.", (k) => { if (!sad(k) && !calls(k).length) return null; for (const r of ROYAL) { const x = r.when(k); if (x) return yes([...x.by, "Mo"], ...(calls(k)[0]?.why ?? ["the waning Moon is seen by the lord of the ascendant"]), `a royal combination too (${r.at}): ${x.because[0]}`); } return null; });
const quartet = (k: Kit): { g: Graha[]; why: string[] } | null => {
  const l = k.lord(10), with4 = [l, ...k.with(l)]; if (with4.length >= 4 && (k.kendra(l) || k.trikona(l))) return { g: with4, why: [`${k.names(with4)} together in house ${k.h(l)}`, `${k.name(l)} rules the tenth`] };
  for (const g of SEVEN) { const s = k.inSign(k.sign(g), SEVEN).filter((x) => k.able(x)); if (s.length >= 3 && !k.dusthana(g)) return { g: s, why: [`${k.names(s)}, all strong, together in house ${k.h(g)}`] }; } return null;
};
w("27.8", "release", "+ Life as a renouncer succeeds.", (k) => { const q = quartet(k); return q ? yes(q.g, ...q.why) : null; });
w("27.8", "release fame", "+ The order is a great one that good people respect.", (k) => { const q = quartet(k); return q && q.g.filter((x) => k.soft(x)).length * 2 > q.g.length && !k.dusthana(q.g[0]) ? yes(q.g, ...q.why, "most of them are gentle") : null; });
w("27.8", "release", "- The order is one that people blame.", (k) => { const q = quartet(k); return q && q.g.filter((x) => k.soft(x)).length * 2 <= q.g.length ? yes(q.g, ...q.why, "no more than half of them are gentle") : null; });

export const RULES = done();
/*
 * Left out.
 * Arithmetic, definitions and praise: 19.1-4, 20.1, 20.14 (it sets the conditions used above), 20.21, 20.63, 21.1-2, 22.1-11, 13-15, 17-32, 23.1-10, 12-13, 16-19, 24.16-36, 44, 25.1-7, 18-21, 27-29.
 * They need the moving sky, and stand in gochara.ts: 20.34-38, 59-62, 23.11, 14-15, 20, 24.39-40. 23.21 (points in the good houses from the Moon: what is added to what is not clear) and 23.22 (choosing a month) are left out.
 * 22.12 needs the Kalachakra periods. 25.14b and 25.17c: a check on the birth time, and the "forbidden" ghatis, which the Kit does not carry.
 * 21.25, 21.48, 21.67: words on caste and on the sex of a child are left out of the result.
 * Doubtful readings: 19.5 names no condition; it is read against 19.6 ("well placed"). 20.25 "facing upward" as 1.8 defines it. 20.31 Mandi's own navamsa needs his degree. 20.49 what follows when the two are not tied: the readings contradict each other, so only the tied case is given.
 * 20.53 is read as in our library ("not tied to any"), as in the Laghu Parashari; the 1937 edition translates "tied to any". 20.57 "in a good sign" though fallen can only mean the navamsa. 21.41 gives two opinions, both kept. 24.11 "cruel signs" as the odd ones (1.9). 27.6 "without strength" as the waning Moon less than half lit.
 */
