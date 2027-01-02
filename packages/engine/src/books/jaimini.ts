/**
 * The Upadesha Sutras of Jaimini, read in Sanskrit from the edition of Pandit Suresh Chandra Mishra (Delhi) and the Varanasi text of 1951.
 * `at` is adhyaya.pada.sutra in that edition's count. House numbers hidden in words (katapayadi: labha is 7, dara 4, roga 8 ...) are worked out here.
 * Three readings hold throughout:
 * - sight is sign sight (1.1.2 and 1.1.3), never the planets' own sight;
 * - places from the karakamsa are judged in the navamsa chart, where the atmakaraka itself stands in the karakamsa. Sutra 1.4.45, which warns
 *   not to count the atmakaraka's own harshness there, makes sense in no other chart;
 * - gentle and hard are the kit's. The Hindi editor's view that every planet in an odd sign is hard is his own and is not used.
 */
import type { BookRule, Grave, Kind } from "./rule.ts";
import { list, rulesOf, type Test, type Told } from "./custom.ts";
import { DUSTHANA, type From, GRAHAS, type Graha, type Kit, LORDS, mod, ORDINAL } from "./kit.ts";

const BOOK: BookRule[] = [];
const put = rulesOf("jaimini", BOOK);
/** One sutra. A letter after the number tells apart several rules from one sutra. */
const J = (at: string, name: string | undefined, topics: string, tone: "good" | "hard" | "mixed", says: string, when: Test, grave?: Grave, kind: Kind = "division") => put(at, name, topics, tone, says, when, grave, kind);

// ---- the navamsa chart counted from the karakamsa
const kk = (k: Kit, h = 1) => mod(k.karakamsa + h - 1, 12);
const inKK = (k: Kit, h = 1, among: Graha[] = GRAHAS) => among.filter((g) => k.nav(g) === kk(k, h));
const seeKK = (k: Kit, h = 1, among: Graha[] = GRAHAS) => among.filter((g) => k.signSees(k.nav(g), kk(k, h)));
const touchKK = (k: Kit, h = 1, among: Graha[] = GRAHAS) => among.filter((g) => k.nav(g) === kk(k, h) || k.signSees(k.nav(g), kk(k, h)));
const nine = (g: Graha[]) => g.map((x) => x + "@9");
/** "Aries is the fourth from it". */
const place = (k: Kit, h: number) => h > 1 && `${k.signName(kk(k, h))} is the ${ORDINAL[h]} from it`;
const there = (k: Kit, h: number, g: Graha[]): string[] => ["KK", ...nine(g), place(k, h)].filter((x): x is string => !!x);
const gaze = (k: Kit, g: Graha[], h = 1) => [...nine(g), `${list(k, g)} ${g.length > 1 ? "look" : "looks"} at ${k.signName(kk(k, h))} by sign sight`];
/** All of these stand in the place. */
const all = (h: number, ...g: Graha[]): Test => (k) => inKK(k, h, g).length === g.length && there(k, h, g);
/** Any of these stands in the place. */
const any = (h: number, ...g: Graha[]): Test => (k) => { const w = inKK(k, h, g); return w.length > 0 && there(k, h, w); };
/** Each of these stands in the place or looks at it. */
const near = (h: number, ...g: Graha[]): Test => (k) => touchKK(k, h, g).length === g.length && [...there(k, h, g), ...inKK(k, h, g).length < g.length ? gaze(k, g.filter((x) => k.nav(x) !== kk(k, h)), h) : []];
/** `who` stands in the place and each of `eyes` looks at it; with `only`, nobody else does. */
const seen = (h: number, who: Graha[], eyes: Graha[], only = false): Test => (k) => inKK(k, h, who).length === who.length && seeKK(k, h, eyes).length === eyes.length && (!only || seeKK(k, h).length === eyes.length) && [...there(k, h, who), ...gaze(k, eyes, h), only && "No other planet looks there"];

// ======================================================================== 1.2 The karakamsa
([["2", "Aries", "health", "hard", "Trouble from rats, cats and creatures like them."], ["3", "Taurus", "wealth home", "good", "Happiness through cattle and four-footed animals."], ["4", "Gemini", "health", "hard", "Itching of the skin and a heavy body."],
  ["5", "Cancer", "health", "hard", "Danger from water, and skin disease of the leprous kind."], ["6", "Leo", "health", "hard", "Danger from dogs and beasts of prey."], ["7", "Virgo", "health", "hard", "Itching, a heavy body, and burns from sparks of fire."],
  ["8", "Libra", "work wealth", "good", "Lives by trade."], ["9", "Scorpio", "health mother", "hard", "Danger from water and snakes, and want of the mother's milk."], ["10", "Sagittarius", "travel health", "hard", "A fall from a vehicle or a height, not at once but by stages."],
  ["11", "Capricorn", "health", "hard", "Trouble from water creatures, birds and spirits, itching, and bad swellings of the glands."], ["12", "Aquarius", "fame home", "good", "Builds tanks, gardens, temples and other works for the public."], ["13", "Pisces", "release character", "good", "Steady in right conduct, and final release."]] as [string, string, string, "good" | "hard", string][])
  .forEach(([n, sign, topics, tone, says], i) => J("1.2." + n, undefined, topics, tone, says, (k) => k.karakamsa === i && ["AK@9", `The karakamsa is ${sign}`], ["5", "7", "9", "10", "11"].includes(n) ? "illness" : undefined));
J("1.2.14", undefined, "work", "good", "Devoted to the work of the state.", any(1, "Su"));
J("1.2.15", undefined, "learning wealth", "good", "Enjoys every comfort and lives by learning.", (k) => { const w = inKK(k, 1, k.light > 0.5 ? ["Mo", "Ve"] : ["Ve"]); return w.length > 0 && there(k, 1, w); });
J("1.2.16", undefined, "work", "mixed", "A worker in metals, a bearer of the lance, or one who lives by fire.", any(1, "Ma"));
J("1.2.17", undefined, "work wealth", "good", "A trader, weaver or craftsman, or a person skilled in affairs and law.", any(1, "Me"));
J("1.2.18", undefined, "learning release", "good", "Firm in both ritual and knowledge, and a knower of the Vedas.", any(1, "Ju"));
J("1.2.19", undefined, "work marriage longevity", "good", "An officer of the state, a lover of pleasure, whose senses last a hundred years.", any(1, "Ve"));
J("1.2.20", undefined, "work fame", "good", "Lives by a work for which the person becomes well known.", any(1, "Sa"));
J("1.2.21", undefined, "work character", "mixed", "An archer, a thief, a healer of poison, or a maker of iron machines.", any(1, "Ra"), "conduct");
J("1.2.22", undefined, "work character", "mixed", "Deals in elephants, or lives by theft.", any(1, "Ke"), "conduct");
J("1.2.23", undefined, "longevity", "hard", "Death by a snake.", all(1, "Su", "Ra"), "death");
J("1.2.24", undefined, "longevity health", "good", "The danger of snakes shown by the Sun and Rahu is turned away.", (k) => { const g = seeKK(k, 1, k.softs); return inKK(k, 1, ["Su", "Ra"]).length === 2 && g.length > 0 && [...there(k, 1, ["Su", "Ra"]), ...gaze(k, g)]; });
J("1.2.25", undefined, "work", "good", "A healer of poisons and snake bites.", (k) => { const g = touchKK(k, 1, ["Mo", "Ma", "Me", "Ju", "Ve", "Sa", "Ke"]); return inKK(k, 1, ["Su", "Ra"]).length === 2 && g.length > 0 && g.every((x) => k.soft(x)) && [...there(k, 1, ["Su", "Ra"]), `Only gentle planets touch them: ${list(k, g)}`]; });
J("1.2.26", undefined, "character home", "hard", "Burns down a house, or gives fire to one who does.", seen(1, ["Su", "Ra"], ["Ma"], true), "conduct");
J("1.2.27", undefined, "home", "mixed", "The house is not burned by the person.", seen(1, ["Su", "Ra"], ["Ve"]));
J("1.2.28", undefined, "home", "hard", "Fire reaches the nearest house.", seen(1, ["Su", "Ra"], ["Ju"]), "loss");
const gulikaIn = (k: Kit) => k.more.gulika !== undefined && k.more.gulika === k.karakamsa;
J("1.2.29", undefined, "longevity character", "hard", "Gives poison to others, or dies of poison.", (k) => gulikaIn(k) && ["KK", "Gu"], "death");
J("1.2.30", undefined, "wealth character", "hard", "Loses money to thieves, or becomes a thief.", (k) => gulikaIn(k) && seeKK(k, 1, ["Mo"]).length > 0 && ["KK", "Gu", ...gaze(k, ["Mo"])], "loss");
J("1.2.31", undefined, "health", "hard", "Swelling of the testicles.", (k) => gulikaIn(k) && seeKK(k).join() === "Me" && ["KK", "Gu", ...gaze(k, ["Me"]), "No other planet looks there"], "illness");
J("1.2.32", undefined, "health", "hard", "A cut ear or disease of the ears.", (k) => { const g = seeKK(k, 1, k.hards); return inKK(k, 1, ["Ke"]).length > 0 && g.length > 0 && [...there(k, 1, ["Ke"]), ...gaze(k, g)]; }, "illness");
J("1.2.33", undefined, "release", "good", "Receives initiation.", seen(1, ["Ke"], ["Ve"]));
J("1.2.34", undefined, "health children", "hard", "Without virility.", seen(1, ["Ke"], ["Me", "Sa"]), "illness");
J("1.2.35", undefined, "character family", "hard", "Repeats the same words over and over, or is the child of a servant woman.", seen(1, ["Ke"], ["Me", "Ve"]), "birth");
J("1.2.36", undefined, "release work", "mixed", "An ascetic, or a servant.", seen(1, ["Ke"], ["Sa"]));
J("1.2.37", undefined, "release character", "hard", "Wears the dress of a renouncer without the substance.", seen(1, ["Ke"], ["Sa"], true), "conduct");
J("1.2.38", undefined, "work", "mixed", "In the service of a ruler.", seen(1, ["Ke"], ["Su", "Ve"]));
J("1.2.39", undefined, "work fame", "good", "Lives by a work for which the person becomes well known.", near(10, "Me"));
J("1.2.40", undefined, "character fame", "good", "A trusted judge or arbiter.", (k) => { const g = seeKK(k, 10, k.softs.filter((x) => x !== "Me")); return g.length > 0 && !inKK(k, 10).length && ["KK", ...gaze(k, g, 10), place(k, 10)]; });
J("1.2.41", undefined, "work wealth", "good", "A keeper of cattle.", seen(10, ["Su"], ["Ju"], true));
J("1.2.42", undefined, "home", "good", "Owns a mansion.", near(4, "Mo", "Ve"));
J("1.2.43", undefined, "home", "good", "Owns a mansion.", (k) => { const g = inKK(k, 4).filter((x) => k.navExalted(x)); return g.length > 0 && [...there(k, 4, g), `${list(k, g)} exalted in the navamsa`]; });
J("1.2.44", undefined, "home", "mixed", "A house built of stone.", near(4, "Ra", "Sa"));
J("1.2.45", undefined, "home", "mixed", "A house built of brick.", near(4, "Ma", "Ke"));
J("1.2.46", undefined, "home", "mixed", "A house built of wood.", any(4, "Ju"));
J("1.2.47", undefined, "home", "mixed", "A house of grass or thatch.", any(4, "Su"));
J("1.2.48", undefined, "fortune character", "good", "Constant in right conduct, truthful and devoted to the teacher.", (k) => { const g = inKK(k, 9, k.softs); return g.length > 0 && !touchKK(k, 9, k.hards).length && there(k, 9, g); });
J("1.2.49", undefined, "fortune character", "hard", "Strays from right conduct, truth and the teacher.", (k) => { const g = inKK(k, 9, k.hards); return g.length > 0 && !touchKK(k, 9, k.softs).length && there(k, 9, g); }, "conduct");
J("1.2.50", undefined, "fortune character", "hard", "Betrays the teacher.", near(9, "Sa", "Ra"), "conduct");
J("1.2.51", undefined, "fortune character", "hard", "Puts no faith in the teacher.", near(9, "Ju", "Su"));
/** The ninth sign from the karakamsa belongs to Venus or Mars, and both of them touch it. */
const venusMars = (k: Kit) => touchKK(k, 9, ["Ve", "Ma"]);
J("1.2.52", undefined, "marriage character", "hard", "Goes to the partners of others.", (k) => ["Ve", "Ma"].includes(LORDS[kk(k, 9)]) && venusMars(k).length > 0 && [...there(k, 9, venusMars(k)), `It belongs to ${k.name(LORDS[kk(k, 9)])}`], "conduct");
J("1.2.53", undefined, "marriage character", "hard", "The habit of going to the partners of others lasts until death.", (k) => ["Ve", "Ma"].includes(LORDS[kk(k, 9)]) && venusMars(k).length === 2 && there(k, 9, ["Ve", "Ma"]), "conduct");
J("1.2.54", undefined, "marriage character", "mixed", "A check on the habit of going to the partners of others.", any(9, "Ke"));
J("1.2.55", undefined, "marriage", "mixed", "Ruled by love of women.", any(9, "Ju"));
J("1.2.56", undefined, "wealth marriage", "hard", "Wealth is lost through love affairs.", any(9, "Ra"), "loss");
J("1.2.57", undefined, "marriage", "good", "A beautiful partner.", near(7, "Mo", "Ju"));
J("1.2.58", undefined, "marriage", "mixed", "A partner who was widowed.", any(7, "Ra"), "loss");
J("1.2.59", undefined, "marriage", "mixed", "A partner who is older, sickly, or given to austerity.", any(7, "Sa"));
J("1.2.60", undefined, "marriage", "hard", "A partner with a defect of the limbs.", any(7, "Ma"), "illness");
J("1.2.61", undefined, "marriage family", "good", "A partner guarded by own family.", any(7, "Su"));
J("1.2.62", undefined, "marriage", "good", "A partner skilled in the arts.", any(7, "Me"));
J("1.2.63", undefined, "marriage", "mixed", "First union in an open place.", any(4, "Mo"));
J("1.2.64", undefined, "character siblings", "good", "Brave.", (k) => { const g = inKK(k, 3, k.hards); return g.length > 0 && there(k, 3, g); });
J("1.2.65", undefined, "character siblings", "hard", "Timid.", (k) => { const g = inKK(k, 3, k.softs); return g.length > 0 && there(k, 3, g); });
J("1.2.66", undefined, "work", "mixed", "Lives by farming.", (k) => { const a = inKK(k, 3, k.hards), b = inKK(k, 6, k.hards); return a.length > 0 && b.length > 0 && [...there(k, 3, a), ...there(k, 6, b)]; });
J("1.2.67", undefined, "work", "good", "Lives by farming on a great scale.", any(9, "Ju"));
J("1.2.68", undefined, "release", "good", "Goes to a good world after death.", (k) => { const g = inKK(k, 12, k.softs); return g.length > 0 && there(k, 12, g); });
J("1.2.69", "Moksha", "release", "good", "Final release.", any(12, "Ke"));
J("1.2.70", "Moksha", "release", "good", "Final release, more surely than elsewhere.", (k) => inKK(k, 12, ["Ke"]).length > 0 && [11, 3].includes(kk(k, 12)) && there(k, 12, ["Ke"]));
J("1.2.71", undefined, "release", "hard", "No good world and no release after this life.", (k) => { const g = inKK(k, 12, k.hards.filter((x) => x !== "Ke")); return g.length > 0 && there(k, 12, g); });
// Nilakantha asks for Ketu beside each of these. Rahu can never have Ketu beside it, so the planet alone is taken, as the editor allows and as astrologers read the chosen deity today.
([["72", "Su", "Shiva"], ["73", "Mo", "Gauri"], ["74", "Ve", "Lakshmi"], ["75", "Ma", "Skanda"], ["76a", "Me", "Vishnu"], ["76b", "Sa", "Vishnu"], ["77", "Ju", "Shiva together with the Mother"], ["78", "Ra", "a dark goddess, and Durga"]] as [string, Graha, string][])
  .forEach(([n, g, god]) => J("1.2." + n, undefined, "release character", "good", `Devotion to ${god}.`, any(12, g)));
J("1.2.79", undefined, "release character", "good", "Devotion to Ganesha and Skanda.", (k) => inKK(k, 12).join() === "Ke" && there(k, 12, ["Ke"]));
const harshSign = (k: Kit, s: number) => k.hards.includes(LORDS[s]);
J("1.2.80", undefined, "release character", "hard", "Worships small and fierce spirits.", (k) => inKK(k, 12, ["Sa"]).length > 0 && harshSign(k, kk(k, 12)) && [...there(k, 12, ["Sa"]), "It is a hard planet's sign"]);
J("1.2.81", undefined, "release character", "hard", "Worships small and fierce spirits.", (k) => inKK(k, 12, ["Ve"]).length > 0 && harshSign(k, kk(k, 12)) && [...there(k, 12, ["Ve"]), "It is a hard planet's sign"]);
J("1.2.82", undefined, "release character", "hard", "Worships small and fierce spirits.", (k) => { const s = mod(k.nav(k.karaka("AmK")) + 5, 12), g = (["Sa", "Ve"] as Graha[]).filter((x) => k.nav(x) === s); return g.length > 0 && harshSign(k, s) && ["AmK@9", ...nine(g), `${k.signName(s)}, a hard planet's sign, is the sixth from it`]; });
/** Hard planets in both the fifth and the ninth from the karakamsa. */
const pair59 = (k: Kit) => { const a = inKK(k, 5, k.hards), b = inKK(k, 9, k.hards); return a.length > 0 && b.length > 0 ? [...a, ...b] : []; };
const from59 = (k: Kit, eyes?: Graha[]) => { const g = pair59(k), e = eyes && [...new Set([...seeKK(k, 5, eyes), ...seeKK(k, 9, eyes)])]; return g.length > 0 && (!e || e.length > 0) && ["KK", ...nine(g), "Hard planets hold both the fifth and the ninth from it", e && `${list(k, e)} ${e.length > 1 ? "look" : "looks"} there by sign sight`]; };
J("1.2.83", undefined, "learning release", "mixed", "Masters mantras and rites.", (k) => from59(k));
J("1.2.84", undefined, "learning character", "hard", "Uses mantras to bind and harm others.", (k) => from59(k, k.hards), "conduct");
J("1.2.85", undefined, "learning character", "good", "Uses mantras to help others.", (k) => from59(k, k.softs));
const moonSeen = (h: number, eye: Graha): Test => (k) => inKK(k, h, ["Mo"]).length > 0 && seeKK(k, h, [eye]).length > 0 && (h > 1 || k.waxing) && [...there(k, h, ["Mo"]), ...gaze(k, [eye], h)];
J("1.2.86", undefined, "learning work", "good", "Skilled in alchemy and mercury medicines.", moonSeen(1, "Ve"));
J("1.2.87", undefined, "work", "good", "A physician.", moonSeen(1, "Me"));
J("1.2.88", undefined, "health", "hard", "Pale or white leprosy.", moonSeen(4, "Ve"), "illness");
J("1.2.89", undefined, "health", "hard", "The great skin disease, leprosy.", moonSeen(4, "Ma"), "illness");
J("1.2.90", undefined, "health", "hard", "Dark leprosy.", moonSeen(4, "Ke"), "illness");
const four5 = (k: Kit, ...g: Graha[]): Told => { const h = [4, 5].find((n) => inKK(k, n, g).length === g.length); return h !== undefined && there(k, h, g); };
J("1.2.91", undefined, "health", "hard", "Wasting of the lungs.", (k) => four5(k, "Ma", "Ra"), "illness");
J("1.2.92", undefined, "health", "hard", "Wasting of the lungs, for certain.", (k) => { const h = [4, 5].find((n) => inKK(k, n, ["Ma", "Ra"]).length === 2); return h !== undefined && seeKK(k, h, ["Mo"]).length > 0 && [...there(k, h, ["Ma", "Ra"]), ...gaze(k, ["Mo"], h)]; }, "illness");
J("1.2.93", undefined, "health", "hard", "Boils and eruptions.", (k) => four5(k, "Ma"), "illness");
J("1.2.94", undefined, "health", "hard", "Chronic bowel disease or a disease of water in the body.", (k) => four5(k, "Ke"), "illness");
J("1.2.95", undefined, "health", "hard", "Small poisons harm the body.", (k) => { const h = [4, 5].find((n) => k.more.gulika === kk(k, n) && inKK(k, n, ["Ra"]).length > 0); return h !== undefined && [...there(k, h, ["Ra"]), "Gu"]; }, "illness");
J("1.2.96", undefined, "work", "good", "An archer.", (k) => four5(k, "Sa"));
J("1.2.97", undefined, "work learning", "good", "A maker of clocks.", (k) => four5(k, "Ke"));
J("1.2.98", undefined, "release", "good", "A wandering sage of the highest order, or a bearer of the staff.", (k) => four5(k, "Me"));
J("1.2.99", undefined, "work", "mixed", "A maker of iron machines.", (k) => four5(k, "Ra"));
J("1.2.100", undefined, "work", "mixed", "A bearer of the sword.", (k) => four5(k, "Su"));
J("1.2.101", undefined, "work", "mixed", "A bearer of the lance.", (k) => four5(k, "Ma"));
/** In the karakamsa or the fifth from it: the two places of learning. */
const one5 = (k: Kit, ...g: Graha[]): Told => { const h = [1, 5].find((n) => inKK(k, n, g).length === g.length); return h !== undefined && there(k, h, g); };
J("1.2.102", undefined, "learning fame", "good", "An author of books.", (k) => one5(k, "Mo", "Ju"));
J("1.2.103", undefined, "learning fame", "good", "An author of somewhat lesser rank.", (k) => one5(k, "Mo", "Ve"));
J("1.2.104", undefined, "learning", "good", "An author of lesser rank still.", (k) => one5(k, "Mo", "Me"));
J("1.2.105", undefined, "learning", "good", "A poet, eloquent, with taste in poetry.", (k) => one5(k, "Ve"));
J("1.2.106", undefined, "learning", "good", "Knows everything and writes, yet is no speaker.", (k) => one5(k, "Ju"));
J("1.2.108", undefined, "learning", "good", "A master of grammar, the Vedas and their limbs.", (k) => one5(k, "Ju"));
J("1.2.109", undefined, "learning mind", "hard", "Struck dull before an assembly.", (k) => one5(k, "Sa"));
J("1.2.110", undefined, "learning", "good", "A scholar of Mimamsa, the reading of sacred law.", (k) => one5(k, "Me"));
J("1.2.111", undefined, "learning", "good", "A logician.", (k) => one5(k, "Ma"));
J("1.2.112", undefined, "learning", "good", "Knows Samkhya and Yoga, literature and singing.", (k) => one5(k, "Mo"));
J("1.2.113", undefined, "learning", "good", "Knows Vedanta and song.", (k) => one5(k, "Su"));
J("1.2.114", undefined, "learning", "good", "A mathematician.", (k) => one5(k, "Ke"));
J("1.2.115", undefined, "learning", "good", "The learning comes by true succession from teachers.", (k) => { const h = [1, 5].find((n) => inKK(k, n, ["Ke"]).length && touchKK(k, n, ["Ju"]).length); return h !== undefined && [...there(k, h, ["Ke", "Ju"]), "Jupiter touches it"]; });
([["Mo", "Ju"], ["Ju"], ["Ve"], ["Me"]] as Graha[][]).forEach((g, i) => J("1.2.116" + "abcd"[i], undefined, "learning", "good", ["An author of books.", "Knows everything and writes, yet is no speaker.", "A poet, eloquent, with taste in poetry.", "A scholar of the reading of sacred law."][i], all(2, ...g)));
J("1.2.118", undefined, "learning health", "hard", "Halting speech.", (k) => { const g = seeKK(k, 2, k.hards); return inKK(k, 2, ["Ke"]).length > 0 && g.length > 0 && [...there(k, 2, ["Ke"]), ...gaze(k, g, 2)]; }, "illness");
/** Kemadruma in Jaimini's sense: second and eighth hold hard planets only, or hard and gentle in equal number. */
const kema = (k: Kit, from: From): Graha[] => {
  const a = k.in(2, from), b = k.in(8, from), w = [...a, ...b], bad = w.filter((g) => k.hard(g)).length;
  return a.length > 0 && b.length > 0 && a.some((g) => k.hard(g)) && b.some((g) => k.hard(g)) && (bad === w.length || (bad * 2 === w.length && a.length === b.length)) ? w : [];
};
const kemaTold = (k: Kit, from: From, label: string, moon = false): Told => { const w = kema(k, from), signs = [k.at(2, from), k.at(8, from)]; return w.length > 0 && (!moon || signs.some((s) => k.signSees(k.sign("Mo"), s))) && [label, ...w, "They fill the second and the eighth from it", moon && "Mo", moon && "The Moon looks there by sign sight"]; };
J("1.2.119a", "Kemadruma", "wealth fortune", "hard", "Poor, even when born to a wealthy family.", (k) => kemaTold(k, "As", "As"), "loss", "yoga");
J("1.2.119b", "Kemadruma", "wealth fortune", "hard", "Poor, even when born to a wealthy family.", (k) => kemaTold(k, k.pada(1), "P1"), "loss", "pada");
J("1.2.119c", "Kemadruma", "wealth fortune", "hard", "Poor, even when born to a wealthy family.", (k) => kemaTold(k, k.sign(k.karaka("AK")), "AK"), "loss", "yoga");
J("1.2.120", "Kemadruma", "wealth fortune", "hard", "Poverty of the heaviest kind.", (k) => kemaTold(k, "As", "As", true) || kemaTold(k, k.pada(1), "P1", true), "loss", "yoga");

// ======================================================================== 1.3 The image of the ascendant (arudha lagna)
const AL = (k: Kit, h = 1) => k.at(h, k.pada(1));
const inAL = (k: Kit, h: number, among: Graha[] = GRAHAS) => k.inSign(AL(k, h), among);
const seeAL = (k: Kit, h: number, among: Graha[] = GRAHAS) => among.filter((g) => k.signSees(k.sign(g), AL(k, h)));
const fromAL = (k: Kit, h: number, g: Graha[], ...more: (string | false)[]): Told => ["P1", ...g, h > 1 && `${k.signName(AL(k, h))} is the ${ORDINAL[h]} from the arudha lagna`, ...more];
const A = (n: string, topics: string, tone: "good" | "hard" | "mixed", says: string, when: Test, grave?: Grave, name?: string) => J("1.3." + n, name, topics, tone, says, when, grave, "pada");
A("2", "wealth gains", "good", "Wealthy.", (k) => { const g = inAL(k, 11), e = seeAL(k, 11); return g.length > 0 && e.length > 0 && fromAL(k, 11, g, `${list(k, e)} ${e.length > 1 ? "look" : "looks"} there by sign sight`); });
A("3", "wealth gains", "good", "Gains come by rightful means.", (k) => { const g = inAL(k, 11); return g.length > 0 && g.every((x) => k.soft(x)) && fromAL(k, 11, g); });
A("4", "wealth gains", "hard", "Gains come by crooked means.", (k) => { const g = inAL(k, 11); return g.length > 0 && g.every((x) => k.hard(x)) && fromAL(k, 11, g); }, "conduct");
A("5", "wealth gains", "good", "Gains are great.", (k) => { const g = inAL(k, 11).filter((x) => k.strong(x)); return g.length > 0 && fromAL(k, 11, g, `${list(k, g)} exalted or in own sign`); });
A("6", "wealth", "hard", "Spending runs beyond measure.", (k) => { const g = inAL(k, 12), e = seeAL(k, 12); return g.length > 0 && e.length > 0 && fromAL(k, 12, g, `${list(k, e)} ${e.length > 1 ? "look" : "looks"} there by sign sight`); }, "loss");
([["7", ["Su", "Ra", "Ve"], "the state: fines, taxes or favour bought"], ["9", ["Me"], "relatives, or lawsuits and quarrels"], ["10", ["Ju"], "taxes and dues"], ["11", ["Ma", "Sa"], "brothers"]] as [string, Graha[], string][])
  .forEach(([n, who, cause]) => A(n, "wealth", "hard", `Money goes out through ${cause}.`, (k) => { const g = inAL(k, 12, who); return g.length > 0 && fromAL(k, 12, g); }, "loss"));
A("8", "wealth", "hard", "Money goes out through the state, for certain.", (k) => { const g = inAL(k, 12, ["Su", "Ra", "Ve"]); return g.length > 0 && seeAL(k, 12, ["Mo"]).length > 0 && fromAL(k, 12, [...g, "Mo"], "The Moon looks there by sign sight"); }, "loss");
([["a", ["Su", "Ra", "Ve"], "the state"], ["b", ["Me"], "relatives, or disputes won"], ["c", ["Ju"], "taxes and dues"], ["d", ["Ma", "Sa"], "brothers"]] as [string, Graha[], string][])
  .forEach(([n, who, cause]) => A("12" + n, "wealth gains", "good", `Money comes in through ${cause}.`, (k) => { const g = inAL(k, 11, who); return g.length > 0 && fromAL(k, 11, g); }));
A("13", "health", "hard", "Disease of the belly.", (k) => { const g = inAL(k, 7, ["Ra", "Ke"]); return g.length > 0 && fromAL(k, 7, g); }, "illness");
A("14", "health self", "mixed", "Signs of old age come early.", (k) => inAL(k, 2, ["Ke"]).length > 0 && fromAL(k, 2, ["Ke"]));
A("15", "wealth fame", "good", "Wealthy and respected.", (k) => { const g = inAL(k, 2, ["Mo", "Ju", "Ve"]); return g.length > 0 && fromAL(k, 2, g); });
A("16", "wealth fame", "good", "Wealthy and respected.", (k) => { const g = inAL(k, 2).filter((x) => k.exalted(x)); return g.length > 0 && fromAL(k, 2, g, `${list(k, g)} exalted`); });
const apart = (k: Kit) => mod(k.pada(7) - k.pada(1), 12) + 1;
const images = (k: Kit) => ["P1", "P7", `The image of house 7 falls in the ${ORDINAL[apart(k)]} from the image of house 1`];
A("18", "wealth marriage", "good", "Wealthy.", (k) => [1, 4, 5, 7, 9, 10].includes(apart(k)) && images(k));
A("19", "wealth marriage", "hard", "Short of money.", (k) => DUSTHANA.includes(apart(k)) && images(k), "loss");
A("20", "marriage", "good", "Friendship between husband and wife.", (k) => [1, 3, 4, 5, 7, 9, 10, 11].includes(apart(k)) && images(k));
A("21", "marriage", "hard", "Enmity between husband and wife.", (k) => DUSTHANA.includes(apart(k)) && images(k));
/** Argala (1.1.5 to 1.1.10): planets in the second, fourth, eleventh or fifth act on a sign unless the twelfth, tenth, third or ninth holds as many. */
const argala = (k: Kit, s: number, only?: Graha[]): Graha[] => [[2, 12], [4, 10], [11, 3], [5, 9]].flatMap(([a, b]) => { const g = k.in(a, s), o = k.in(b, s); return g.length > o.length && (!only || g.every((x) => only.includes(x))) ? g : []; });
A("22", "fortune", "good", "Fortunate.", (k) => { const a = argala(k, AL(k)), b = argala(k, AL(k, 7)); return a.length > 1 && b.length > 1 && ["P1", ...new Set([...a, ...b]), `Unhindered argala on the arudha lagna by ${list(k, a)}, and on its seventh by ${list(k, b)}`]; });
A("23", "wealth", "good", "Great increase of wealth.", (k) => { const a = argala(k, AL(k), k.softs), b = argala(k, AL(k, 7), k.softs); return a.length > 0 && b.length > 0 && ["P1", ...new Set([...a, ...b]), "Unhindered argala by gentle planets on the arudha lagna and on its seventh"]; });
/** In one chart a planet looks at both the rising sign and its seventh by sign sight. */
const ruling = (k: Kit, n: number, g: Graha) => [0, 6].every((d) => k.signSees(k.varga(n, g), mod(k.varga(n, "As") + d, 12)));
J("1.3.25", "Raja", "fame work", "good", "A ruler, or the equal of one.", (k) => { const g = GRAHAS.filter((x) => [1, 9, 3].every((n) => ruling(k, n, x))); return g.length > 0 && ["As", "As@9", "As@3", ...g.flatMap((x) => [x, x + "@9", x + "@3"]), `${list(k, g)} looks at the first and the seventh in all three charts`]; }, undefined, "yoga");
J("1.3.26", "Raja", "fame work", "good", "Near to a ruler in rank.", (k) => { const g = GRAHAS.filter((x) => [1, 9, 3].filter((n) => ruling(k, n, x)).length === 2); return g.length > 0 && ["As", "As@9", "As@3", ...g, `${list(k, g)} looks at the first and the seventh in two of the three charts: birth, navamsa and drekkana`]; }, undefined, "yoga");
/** Looking at each other by sign, or third and eleventh from each other. */
const linked = (k: Kit, a: Graha, b: Graha) => k.signSees(k.sign(a), k.sign(b)) || [3, 11].includes(k.h(a, b));
J("1.3.28", undefined, "home travel", "good", "Owns vehicles.", (k) => linked(k, "Ve", "Mo") && ["Ve", "Mo", k.signSees(k.sign("Ve"), k.sign("Mo")) ? "They look at each other by sign sight" : "They are third and eleventh from each other"], undefined, "pair");
J("1.3.29", undefined, "fame", "good", "Has the canopy and other marks of royal honour.", (k) => linked(k, "Ve", "Ma") && linked(k, "Ma", "Ke") && linked(k, "Ve", "Ke") && ["Ve", "Ma", "Ke", "Each pair of them looks at each other by sign sight or stands third and eleventh"], undefined, "pair");

// Royal places. From the atmakaraka, the first lord and the seventh lord: gentle planets in 2, 4 and 5; hard planets in 3 and 6.
const bases: [string, string, (k: Kit) => Graha][] = [["a", "the atmakaraka", (k) => k.karaka("AK")], ["b", "the first lord", (k) => k.lord(1)], ["c", "the seventh lord", (k) => k.lord(7)]];
const filled = (k: Kit, from: Graha, houses: number[], ok: (g: Graha) => boolean) => { const w = houses.map((h) => k.in(h, from)); return w.every((g) => g.length > 0 && g.every(ok)) ? w.flat() : []; };
for (const [x, label, base] of bases) {
  const raja = x === "a" ? ["30", "31"] : ["32" + (x === "b" ? "a" : "b"), "32" + (x === "b" ? "c" : "d")];
  J("1.3." + raja[0], "Raja", "fame work", "good", "A ruler.", (k) => { const b = base(k), g = filled(k, b, [2, 4, 5], (p) => k.soft(p)); return g.length > 0 && [b, ...g, `Only gentle planets fill the second, fourth and fifth from ${label}`]; }, undefined, "yoga");
  J("1.3." + raja[1], "Raja", "fame work", "good", "A ruler.", (k) => { const b = base(k), g = filled(k, b, [3, 6], (p) => k.hard(p)); return g.length > 0 && [b, ...g, `Only hard planets fill the third and sixth from ${label}`]; }, undefined, "yoga");
  J("1.3.33" + x, "Raja", "fame work", "good", "The equal of a ruler.", (k) => { const b = base(k), w = [2, 4, 5].map((h) => k.in(h, b)), g = w.flat(); return w.every((y) => y.length > 0) && g.some((p) => k.soft(p)) && g.some((p) => k.hard(p)) && [b, ...g, `Gentle and hard planets together fill the second, fourth and fifth from ${label}`]; }, undefined, "yoga");
  J("1.3.34" + x, undefined, "wealth", "hard", "Poor.", (k) => { const b = base(k), g = filled(k, b, [3, 6], (p) => k.soft(p)), h = filled(k, b, [2, 4, 5], (p) => k.hard(p)); return g.length + h.length > 0 && [b, ...g, ...h, `The places are reversed: ${g.length ? "gentle planets fill the third and sixth" : "hard planets fill the second, fourth and fifth"} from ${label}`]; }, "loss", "yoga");
}
for (const [x, label, base] of bases.slice(1)) J("1.3.35" + (x === "b" ? "a" : "b"), undefined, "work", "good", "An officer of the state.", (k) => { const b = base(k), g = k.in(5, b, ["Ju", "Ve", "Mo"]); return g.length > 0 && [b, ...g, `${list(k, g)} fifth from ${label}`]; }, undefined, "yoga");
J("1.3.36", undefined, "work", "good", "Commands an army.", (k) => { const a = k.lord(1), b = k.lord(7), g = [...k.in(3, a, k.hards), ...k.in(6, a, k.hards)], h = [...k.in(3, b, k.hards), ...k.in(6, b, k.hards)]; return g.length > 0 && h.length > 0 && ["1L", "7L", ...g, ...h, "Hard planets hold the third or sixth from both lords"]; }, undefined, "yoga");
// Who looks at the ascendant and at the atmakaraka.
([["37a", [3, 6], "mind learning", "good", "Intelligent."], ["37b", [5], "mind learning", "good", "Intelligent."], ["38", [4], "home mind", "good", "Happy."], ["39", [8], "wealth", "hard", "Poor."], ["40", [12], "wealth", "hard", "A great spender."], ["41", [1], "self fame", "good", "Powerful; the other combinations gain strength."]] as [string, number[], string, "good" | "hard", string][])
  .forEach(([n, houses, topics, tone, says]) => (["As", "AK"] as const).forEach((from, i) => J(`1.3.${n}${n.length > 2 ? i + 1 : "ab"[i]}`, undefined, topics, tone, says, (k) => {
    const x: From = from === "As" ? "As" : k.karaka("AK"), s = typeof x === "number" ? x : k.sign(x), h = houses.find((y) => k.signSees(k.sign(k.lord(y, x)), s));
    return h !== undefined && [from, from === "As" ? `${h}L` : k.lord(h, x), `${k.name(k.lord(h, x))}, lord of the ${ORDINAL[h]} from ${from === "As" ? "the ascendant" : "the atmakaraka"}, looks at it by sign sight`];
  }, n === "39" ? "loss" : undefined, "lord")));
([[2, 12], [5, 9], [6, 12], [3, 11], [4, 10]] as [number, number][]).forEach(([a, b], i) => J("1.3.42" + "abcde"[i], "Bandhana", "rivals", "hard", "Bound or imprisoned.", (k) => { const g = k.in(a), h = k.in(b); return g.length > 0 && g.length === h.length && [...g, ...h].every((x) => k.hard(x)) && ["As", ...g, ...h, `Houses ${a} and ${b} hold hard planets in equal number`]; }, "loss", "yoga"));
A("43", "health", "hard", "Loss of the eyes.", (k) => k.pada(5) === k.sign("Ra") && k.signSees(k.sign("Su"), k.sign("Ra")) && ["P5", "Ra", "Su", "The Sun looks at Rahu by sign sight"], "illness");
J("1.3.44", undefined, "fame", "good", "Music is played before the person, and royal emblems are carried.", (k) => { const b = k.karaka("AK"); return k.in(4, b, ["Ve", "Mo"]).length === 2 && [b, "Ve", "Mo", "Both stand fourth from the atmakaraka"]; }, undefined, "yoga");

// ======================================================================== 1.4 The image of the twelfth (upapada): partner, children, brothers
const UL = (k: Kit, h = 1) => k.at(h, k.pada(12));
/** In the upapada or the second from it, the two places the sutras call "there". */
const spot = (k: Kit, among: Graha[] = GRAHAS) => among.filter((g) => k.sign(g) === UL(k) || k.sign(g) === UL(k, 2));
/** There, or looking at the second from the upapada. */
const spotNear = (k: Kit, among: Graha[] = GRAHAS) => among.filter((g) => spot(k, [g]).length > 0 || k.signSees(k.sign(g), UL(k, 2)));
const U = (n: string, topics: string, tone: "good" | "hard" | "mixed", says: string, when: Test, grave?: Grave, name?: string) => J("1.4." + n, name, topics, tone, says, when, grave, "pada");
const up = (k: Kit, g: Graha[], ...more: (string | false)[]): Told => ["P12", ...g, `${k.signName(UL(k, 2))} is the second from the upapada`, ...more];
U("2", "marriage release", "hard", "Renounces the world, or the partner dies.", (k) => { const g = spot(k, k.hards.filter((x) => x !== "Su")); return g.length > 0 && !spotNear(k, k.softs).length && up(k, g, "No gentle planet touches it"); }, "death");
U("4", "marriage", "good", "The harm shown to the partner is held back.", (k) => { const g = spot(k, k.hards.filter((x) => x !== "Su")), s = spotNear(k, k.softs); return g.length > 0 && s.length > 0 && up(k, [...g, ...s], `${list(k, s)} ${s.length > 1 ? "guard" : "guards"} it`); });
U("5", "marriage", "hard", "The partner is lost.", (k) => { const g = spot(k).filter((x) => k.fallen(x)); return g.length > 0 && up(k, g, `${list(k, g)} fallen`); }, "death");
U("6", "marriage", "mixed", "Many partners.", (k) => { const g = spot(k).filter((x) => k.exalted(x)); return g.length > 0 && up(k, g, `${list(k, g)} exalted`); });
U("7", "marriage", "mixed", "Many partners.", (k) => [UL(k), UL(k, 2)].includes(2) && up(k, [], "One of the two is Gemini"));
U("8", "marriage longevity", "hard", "Loses the partner late in life.", (k) => { const l = LORDS[UL(k)]; return k.own(l) && ["P12", l, `${k.name(l)}, its lord, is in own sign`]; }, "death");
U("9", "marriage family", "good", "Marries into a high family.", (k) => { const l = LORDS[UL(k)]; return k.exalted(l) && ["P12", l, `${k.name(l)}, its lord, is exalted`]; });
U("10", "marriage family", "hard", "Marries into a lower family.", (k) => { const l = LORDS[UL(k)]; return k.fallen(l) && ["P12", l, `${k.name(l)}, its lord, is fallen`]; });
U("11", "marriage", "good", "A beautiful partner.", (k) => { const g = spot(k, k.softs); return g.length > 0 && up(k, g); });
const pairUp = (...g: Graha[]): Test => (k) => spotNear(k, g).length === g.length && !spotNear(k, k.softs.filter((x) => !g.includes(x))).length && up(k, g, "Each stands there or looks at it by sign sight; no gentle planet gives relief");
U("12", "marriage", "hard", "Leaves the partner because of scandal, or the partner is lost.", pairUp("Sa", "Ra"), "loss");
U("13", "marriage health", "hard", "The partner suffers from bleeding.", pairUp("Ve", "Ke"), "illness");
U("14", "marriage health", "hard", "The partner suffers from a wasting discharge of the bones.", pairUp("Me", "Ke"), "illness");
U("15", "marriage health", "hard", "The partner suffers from fever in the bones.", pairUp("Su", "Sa", "Ra"), "illness");
U("16", "marriage health", "mixed", "The partner is heavy in body.", pairUp("Me", "Ke"));
const pairOf = (signs: number[], ...g: Graha[]): Test => (k) => [UL(k), UL(k, 2)].some((s) => signs.includes(s) && g.every((x) => k.sign(x) === s || k.signSees(k.sign(x), s))) && !spotNear(k, k.softs.filter((x) => !g.includes(x))).length && up(k, g, "Each stands there or looks at it by sign sight");
U("17", "marriage health", "hard", "The partner suffers from disease of the nose.", pairOf([2, 5], "Sa", "Ma"), "illness");
U("18", "marriage health", "hard", "The partner suffers from disease of the nose.", pairOf([0, 7], "Sa", "Ma"), "illness");
U("19", "marriage health", "hard", "The partner suffers from disease of the ears and of the nerves.", pairOf([0, 2, 5, 7], "Ju", "Sa"), "illness");
U("20", "marriage health", "hard", "The partner suffers from disease of the teeth.", pairOf([0, 2, 5, 7], "Ju", "Ra"), "illness");
U("21", "marriage health", "hard", "The partner is lame or suffers from wind.", pairOf([5, 6], "Sa", "Ra"), "illness");
// The seventh from the upapada and its lord: children are read from there and from the ninth of it.
const at7 = (k: Kit, among: Graha[]) => among.filter((g) => k.sign(g) === UL(k, 7));
U("24", "children", "hard", "Without children.", (k) => { const g: Graha[] = ["Me", "Sa", "Ve"], w = g.filter((x) => k.sign(x) === UL(k, 7) || k.signSees(k.sign(x), UL(k, 7))); return w.length === 3 && at7(k, g).length > 0 && ["P12", ...g, `All three touch ${k.signName(UL(k, 7))}, the seventh from it`]; }, "birth");
const kids = (k: Kit): [number, string][] => [[mod(UL(k, 7) + 8, 12), "the ninth from the seventh of the upapada"], [mod(k.sign(LORDS[UL(k, 7)]) + 8, 12), "the ninth from the lord of the seventh of the upapada"]];
const kid = (...g: Graha[]): Test => (k) => { const s = kids(k).find(([x]) => g.every((y) => k.sign(y) === x)); return !!s && ["P12", ...g, `${k.signName(s[0])} is ${s[1]}`]; };
U("25", "children", "good", "Many children.", (k) => { const s = kids(k).find(([x]) => (["Su", "Ju", "Ra"] as Graha[]).every((y) => k.sign(y) === x || k.signSees(k.sign(y), x))); return !!s && ["P12", "Su", "Ju", "Ra", `All three touch ${k.signName(s[0])}, ${s[1]}`]; });
U("26", "children", "mixed", "One child.", kid("Mo"));
U("28", "children", "mixed", "An adopted child.", kid("Ma", "Sa"));
U("29", "children", "good", "Many children.", (k) => kids(k).every(([s]) => s % 2 === 0) && ["P12", ...kids(k).map(([s, w]) => `${k.signName(s)}, an odd sign, is ${w}`)]);
U("30", "children", "mixed", "Few children.", (k) => kids(k).every(([s]) => s % 2 === 1) && ["P12", ...kids(k).map(([s, w]) => `${k.signName(s)}, an even sign, is ${w}`)]);
// Brothers: the third (younger) and the eleventh (elder) from the upapada and from its lord.
const kin = (k: Kit, h: number): [number, string][] => [[UL(k, h), `the ${ORDINAL[h]} from the upapada`], [k.at(h, LORDS[UL(k)]), `the ${ORDINAL[h]} from the upapada's lord`]];
const kinIn = (...g: Graha[]): Test => (k) => { const s = [...kin(k, 3), ...kin(k, 11)].find(([x]) => g.every((y) => k.sign(y) === x)); return !!s && ["P12", ...g, `${k.signName(s[0])} is ${s[1]}`]; };
U("32", "siblings", "hard", "Loss of brothers.", (k) => { const w = [...kin(k, 3), ...kin(k, 11)], s = w.find(([x]) => k.sign("Sa") === x), r = w.find(([x]) => k.sign("Ra") === x); return !!s && !!r && ["P12", "Sa", "Ra", `Saturn is ${s[1]}, Rahu ${r[1]}`]; }, "death");
U("33", "siblings mother", "hard", "The mother loses the child before or after this one in the womb.", kinIn("Ve"), "birth");
U("35", "siblings", "good", "Many brothers.", (k) => { const s = [...kin(k, 3), ...kin(k, 11)].map(([x]) => x), g = (["Ma", "Ju", "Mo", "Me"] as Graha[]).filter((x) => s.includes(k.sign(x))); return g.length > 2 && ["P12", ...g, `${list(k, g)} stand third or eleventh from the upapada or its lord`]; });
const kinSeen = (h: number, ...g: Graha[]): Test => (k) => { const s = kin(k, h).find(([x]) => g.every((y) => k.signSees(k.sign(y), x))); return !!s && ["P12", ...g, `${list(k, g)} ${g.length > 1 ? "look" : "looks"} at ${k.signName(s[0])}, ${s[1]}`]; };
U("36a", "siblings", "hard", "Loss of a younger brother.", kinSeen(3, "Sa", "Ma"), "death");
U("36b", "siblings", "hard", "Loss of an elder brother.", kinSeen(11, "Sa", "Ma"), "death");
U("37", "siblings", "hard", "All the brothers die and only this person is left.", (k) => { const a = UL(k, 3), b = UL(k, 11), only = (s: number) => GRAHAS.filter((g) => k.sign(g) === s || k.signSees(k.sign(g), s)).join() === "Sa"; return (only(a) || only(b)) && [a, b].every((s) => k.signSees(k.sign("Sa"), s) || k.sign("Sa") === s) && ["P12", "Sa", "Saturn alone touches a house of brothers from it, and looks at both"]; }, "death");
U("38", "siblings", "good", "Many sisters.", kinIn("Ke"));
/** The second from the lord of the seventh of the upapada. */
const teeth = (k: Kit, g: Graha): Told => { const l = LORDS[UL(k, 7)]; return l !== g && k.h(g, l) === 2 && ["P12", l, g, `${k.name(g)} is second from ${k.name(l)}, lord of the seventh from it`]; };
U("39", "self health", "mixed", "Large, projecting teeth.", (k) => teeth(k, "Ra"));
U("40", "learning health", "hard", "Halting speech.", (k) => teeth(k, "Ke"), "illness");
U("41", "self", "hard", "Of ill-favoured looks.", (k) => teeth(k, "Sa"));
([["Mars or the Sun", ["Su", "Ma"], "reddish"], ["the Moon or Venus", ["Mo", "Ve"], "fair"], ["Mercury", ["Me"], "dark like grass"], ["Jupiter", ["Ju"], "golden"], ["Saturn", ["Sa"], "dark"]] as [string, Graha[], string][])
  .forEach(([who, g, tint], i) => J("1.4.42" + "abcde"[i], undefined, "self", "mixed", `Complexion ${tint}.`, (k) => g.includes(LORDS[k.karakamsa]) && ["AK@9", `The karakamsa belongs to ${who === "Mars or the Sun" || who === "the Moon or Venus" ? k.name(LORDS[k.karakamsa]) : who}`]));
J("1.4.43a", undefined, "release character", "good", "Worships a gentle form of God, with steady love.", (k) => { const g = k.karaka("BK"); return k.soft(g) && k.strong(g) && [g, `${k.name(g)}, the bhratrukaraka, shows the chosen deity and is exalted or in own sign`]; }, undefined, "star");
J("1.4.43b", undefined, "release character", "mixed", "Worships a fierce form of God.", (k) => { const g = k.karaka("BK"); return k.hard(g) && !k.fallen(g) && !k.inFoeSign(g) && [g, `${k.name(g)}, the bhratrukaraka, shows the chosen deity and is a hard planet`]; }, undefined, "star");
J("1.4.43c", undefined, "release character", "hard", "Unsteady in worship.", (k) => { const g = k.karaka("BK"); return (k.fallen(g) || k.inFoeSign(g)) && [g, `${k.name(g)}, the bhratrukaraka, shows the chosen deity and is fallen or in a foe's sign`]; }, undefined, "star");
/** Hard planets other than the atmakaraka in the karakamsa, and no gentle planet touching it. */
const stain = (k: Kit) => { const a = k.karaka("AK"), g = inKK(k, 1, k.hards.filter((x) => x !== a)); return touchKK(k, 1, k.softs.filter((x) => x !== a)).length ? [] : g; };
J("1.4.44", undefined, "family mother", "hard", "Born of a father other than the mother's husband.", (k) => { const g = stain(k); return g.length > 0 && [...there(k, 1, g), "No gentle planet touches it"]; }, "birth");
J("1.4.46", undefined, "family fame", "hard", "The birth from another father is known to all.", (k) => { const g = stain(k); return ["Sa", "Ra"].every((x) => g.includes(x as Graha)) && there(k, 1, g); }, "birth");
J("1.4.47", undefined, "family", "hard", "The birth from another father stays hidden.", (k) => { const g = stain(k); return g.length > 0 && !g.includes("Sa") && !g.includes("Ra") && there(k, 1, g); }, "birth");
J("1.4.48", undefined, "family fame", "mixed", "Talk of a birth from another father, and no truth in it.", (k) => { const g = stain(k); return g.length > 0 && k.softs.includes(LORDS[k.karakamsa]) && [...there(k, 1, g), "It is a gentle planet's sign"]; }, "birth");
J("1.4.49", undefined, "family fame", "good", "The chief of the family.", (k) => { const g = inKK(k).filter((x) => x !== k.karaka("AK")); return g.length === 2 && there(k, 1, [k.karaka("AK"), ...g]); });

// ======================================================================== 2.1 Length of life
/** Two things read by movable 0, fixed 1, dual 2. 0 long, 1 middle, 2 short. */
const SPAN = [[0, 1, 2], [1, 2, 0], [2, 0, 1]];
const spans = (k: Kit) => [SPAN[k.mode(k.lord(1))][k.mode(k.lord(8))], SPAN[k.mode("Sa")][k.mode("Mo")]];
([["2", "long", "good", "A long life, by both measures that do not need the hora lagna."], ["3", "middle", "mixed", "A middle length of life, by both measures that do not need the hora lagna."], ["4", "short", "hard", "A short life, by both measures that do not need the hora lagna."]] as [string, string, "good" | "mixed" | "hard", string][])
  .forEach(([n, w, tone, says], i) => J("2.1." + n, undefined, "longevity", tone, says, (k) => spans(k).every((x) => x === i) && ["1L", "8L", "Sa", "Mo", `The signs of the first and eighth lords, and those of Saturn and the Moon, both give the ${w} span`], i === 2 ? "death" : undefined, "house"));
([["a", "long", "good"], ["b", "middle", "mixed"], ["c", "short", "hard"]] as [string, string, "good" | "mixed" | "hard"][])
  .forEach(([x, w, tone], i) => J("2.1.9" + x, undefined, "longevity", tone, `The measures of life disagree, and the one that decides gives a ${w} life.`, (k) => [1, 7].includes(k.h("Mo")) && spans(k)[0] !== spans(k)[1] && spans(k)[1] === i && ["Mo", "Sa", "With the Moon in the first or seventh, Saturn and the Moon decide"], i === 2 ? "death" : undefined, "house"));
J("2.1.10", undefined, "longevity", "hard", "The span of life drops by one grade.", (k) => (k.lord(1) === "Sa" || k.lord(8) === "Sa") && !k.exalted("Sa") && !k.own("Sa") && !touchSign(k, "Sa", k.softs).length && ["Sa", `Saturn is lord of house ${k.lord(1) === "Sa" ? 1 : 8} and no gentle planet touches it`], "death", "lord");
J("2.1.14", undefined, "longevity", "good", "The span of life rises by one grade.", (k) => [1, 7].includes(k.h("Ju")) && !touchSign(k, "Ju", k.hards).length && ["Ju", "No hard planet touches it"], undefined, "house");
function touchSign(k: Kit, x: Graha, among: Graha[]) { return among.filter((g) => g !== x && (k.sign(g) === k.sign(x) || k.signSees(k.sign(g), k.sign(x)))); }

// ======================================================================== 2.2 The manner of death: the third from the ascendant or the atmakaraka
const thirds = (k: Kit): [number, string, string][] => [[k.at(3), "the ascendant", "As"], [k.at(3, k.karaka("AK")), "the atmakaraka", "AK"]];
const D = (n: string, tone: "good" | "hard" | "mixed", says: string, test: (k: Kit, s: number) => Graha[] | false) => J("2.2." + n, undefined, "longevity", tone, says, (k) => { for (const [s, w, t] of thirds(k)) { const g = test(k, s); if (g && g.length) return [t, ...g, `${k.signName(s)} is the third from ${w}`]; } return false; }, "death", "house");
const inS = (k: Kit, s: number, g: Graha[]) => g.every((x) => k.sign(x) === s) && g;
D("12", "hard", "A hard and unnatural death.", (k, s) => { const g = k.inSign(s), e = GRAHAS.filter((x) => k.signSees(k.sign(x), s)); return g.length > 0 && [...g, ...e].every((x) => k.hard(x)) && [...g, ...e]; });
D("13", "good", "A gentle and natural death.", (k, s) => { const g = k.inSign(s), e = GRAHAS.filter((x) => k.signSees(k.sign(x), s)); return g.length > 0 && [...g, ...e].every((x) => k.soft(x)) && [...g, ...e]; });
D("14", "mixed", "A death neither easy nor hard.", (k, s) => { const g = k.inSign(s); return g.some((x) => k.hard(x)) && g.some((x) => k.soft(x)) && g; });
([["15", ["Su"], "Death through a ruler or the state."], ["16", ["Mo"], "Death by wasting of the lungs."], ["17", ["Ma"], "Death by wounds, weapons or fire."], ["18", ["Sa"], "Death by a disease of wind."], ["20", ["Ke"], "Death by cholera or a disease of water."], ["22", ["Ju"], "Death by swelling, loss of appetite or vomiting."], ["23", ["Ve"], "Death by a urinary or seminal disease."]] as [string, Graha[], string][])
  .forEach(([n, g, says]) => D(n, "hard", says, (k, s) => inS(k, s, g)));
D("19", "hard", "Death by poison, snakes, water or bonds.", (k, s) => k.more.gulika === s && inS(k, s, ["Sa"]));
D("21", "hard", "Sudden death from something eaten, such as betel nut or a mouthful of food.", (k, s) => k.more.gulika === s && inS(k, s, ["Mo"]));
D("25", "hard", "The manner of death shown by the third house is certain.", (k, s) => k.inSign(s).filter((g) => g !== "Mo").length > 0 && k.signSees(k.sign("Mo"), s) && [...k.inSign(s), "Mo"]);
/** Planets in the third from either, when every one of them passes. */
const both3 = (ok: (k: Kit, all: Graha[]) => boolean): Test => (k) => { const g = [...new Set(thirds(k).flatMap(([s]) => k.inSign(s)))]; return g.length > 0 && ok(k, g) && ["As", "AK", ...g, `${list(k, g)} ${g.length > 1 ? "hold" : "holds"} the thirds from the ascendant and the atmakaraka`]; };
J("2.2.26", undefined, "longevity", "good", "Dies in a good place.", both3((k, g) => g.every((x) => k.soft(x))), "death", "house");
J("2.2.27", undefined, "longevity", "hard", "Dies in an unclean place.", both3((k, g) => g.every((x) => k.hard(x))), "death", "house");
J("2.2.28", undefined, "longevity", "good", "Dies fully conscious.", both3((_, g) => g.includes("Ju") || g.includes("Ve")), "death", "house");
J("2.2.29", undefined, "longevity", "hard", "Dies without consciousness.", both3((_, g) => !g.includes("Ju") && !g.includes("Ve")), "death", "house");
/** Saturn with a node in one house; the first six houses speak of the mother, the last six of the father. */
const rites = (k: Kit, lo: number, hi: number): Told => { const n = (["Ra", "Ke"] as Graha[]).find((x) => k.joined("Sa", x)), h = k.h("Sa"); return !!n && h >= lo && h <= hi && !touchSign(k, "Sa", k.softs).length && ["Sa", n, "They are joined and no gentle planet touches them"]; };
J("2.2.31a", undefined, "mother longevity", "hard", "Is not there to perform the mother's last rites.", (k) => rites(k, 1, 6), "death", "pair");
J("2.2.31b", undefined, "father longevity", "hard", "Is not there to perform the father's last rites.", (k) => rites(k, 7, 12), "death", "pair");

// ======================================================================== 3.1 Royal combinations
const bind = (k: Kit, a: Graha, b: Graha) => a !== b && (k.bound(a, b) || k.signSees(k.sign(a), k.sign(b)));
const R3 = (n: string, topics: string, says: string, when: Test, name = "Raja") => J("3.1." + n, name, topics, "good", says, when, undefined, "yoga");
R3("1", "fame work", "A ruler.", (k) => bind(k, k.lord(1), k.lord(5)) && ["1L", "5L", "The two lords are joined, exchanged or looking at each other"]);
R3("2", "fame work", "A great king.", (k) => { const a = k.lord(1), b = k.lord(5), g = [a, b].filter((x) => k.exalted(x) || k.navExalted(x)), e = k.softs.filter((x) => k.signSees(k.sign(x), k.at(5))); return bind(k, a, b) && g.length > 0 && e.length > 0 && ["1L", "5L", ...e, `${list(k, g)} exalted in the birth chart or the navamsa`, `${list(k, e)} ${e.length > 1 ? "look" : "looks"} at the fifth by sign sight`]; }, "Maharaja");
R3("3", "fame work", "Rises in the later part of life.", (k) => bind(k, k.lord(1), k.lord(7)) && ["1L", "7L", "The two lords are joined, exchanged or looking at each other"]);
R3("4", "fame travel", "Rises away from the birthplace.", (k) => k.joined(k.lord(1), k.lord(7)) && k.lord(1) !== k.lord(7) && "1L&7L");
R3("5", "home travel", "Owns vehicles.", (k) => k.in(2, "As", ["Ve", "Mo"]).length === 2 && "Ve Mo");
R3("6", "home wealth", "Owns elephants and horses.", (k) => k.in(2, "As", ["Sa", "Ke"]).length === 2 && "Sa Ke");
R3("7", "fame work", "A ruler.", (k) => { const a = k.karaka("AK"); return (["Ve", "Ma", "Ke"] as Graha[]).every((g) => [1, 2, 4].includes(k.h(g, a))) && [a, "Ve", "Ma", "Ke", "All three are with the atmakaraka, or second or fourth from it"]; });
R3("9", "fame work", "Rises in the later part of life.", (k) => { const a = k.in(1), b = k.in(7); return a.length > 0 && a.length === b.length && [...a, ...b, "The first and seventh hold planets in equal number"]; });
R3("10", "fame work", "Rises early in life.", (k) => { const a = k.in(2), b = k.in(4); return a.length > 0 && a.length === b.length && [...a, ...b, "The second and fourth hold planets in equal number"]; });
R3("11", "fame work", "Rises early, to twice the height.", (k) => { const a = k.in(2), b = k.in(4); return a.length > 0 && a.length === b.length && [...a, ...b].some((g) => k.exalted(g)) && [...a, ...b, `${list(k, [...a, ...b].filter((g) => k.exalted(g)))} exalted`]; });
R3("12", "fame work", "Lord of a province.", (k) => { const g = k.softs.filter((x) => x !== "Ju" && (k.sign(x) === k.sign("Ju") || k.signSees(k.sign(x), k.sign("Ju")))); return [1, 7, 11].includes(k.h("Ju")) && g.length > 0 && ["Ju", ...g, `${list(k, g)} ${g.length > 1 ? "touch" : "touches"} it by sign`]; });
R3("13", "fame work", "An heir apparent.", (k) => k.in(4, "As", ["Me", "Ju"]).length === 2 && "Me Ju");
R3("14", "wealth fame", "Wealthy and respected.", (k) => { const a = k.in(1), b = k.in(7), g = [...a, ...b].filter((x) => k.exalted(x) || k.fallen(x)); return a.length > 0 && b.length > 0 && g.length > 0 && [...a, ...b, `${list(k, g)} exalted or fallen in the first or seventh`]; });
R3("15", "fame work", "A ruler.", (k) => { const a = k.karaka("AK"), h = k.host(a), t = (x: Graha, s: number) => k.sign(x) === s || k.signSees(k.sign(x), s), g = (["Ve", "Mo"] as Graha[]); return g.every((x) => t(x, k.sign(a)) && t(x, k.sign(h))) && [a, h, "Ve", "Mo", `Both touch the sign of the atmakaraka and its lord ${k.name(h)}`]; });
R3("17", "fame fortune", "A ruler, or very fortunate.", (k) => k.h("Mo") === 4 && k.h("Ju") === 11 && "Mo Ju");
R3("18", "fame work", "A ruler.", (k) => { const g = k.in(9, "As", k.softs); return k.h("Mo") === 11 && k.h("Ju") === 10 && g.length > 0 && ["Mo", "Ju", ...g]; });
R3("19", "fame work", "A ruler.", (k) => { const a = k.in(1, "As", k.softs), b = k.in(7, "As", k.softs); return a.length > 0 && b.length > 0 && [...a, ...b]; });
R3("21", "fame release", "The head of a religious house.", (k) => { const g = k.softs.filter((x) => x !== "Ju" && x !== "Mo"), t = (s: number) => g.filter((x) => k.sign(x) === s || k.signSees(k.sign(x), s)); return [k.sign("As"), k.at(7), k.sign("Mo"), k.sign("Ju")].every((s) => t(s).length > 0) && ["As", "Mo", "Ju", ...g, "Gentle planets touch the first, the seventh, the Moon and Jupiter by sign"]; }, "Mahanta");
R3("22", "fame release", "The head of a religious house.", (k) => { const g = k.softs.filter((x) => x !== "Mo" && (k.sign(x) === k.sign("Mo") || k.signSees(k.sign(x), k.sign("Mo")))); return k.h("Mo") === 7 && g.length > 0 && ["Mo", ...g, `${list(k, g)} ${g.length > 1 ? "touch" : "touches"} it by sign`]; }, "Mahanta");
J("3.1.25", undefined, "work", "mixed", "In the service of a ruler.", (k) => { const g = k.softs; return g.every((x) => !k.kendra(x) && !k.trikona(x)) && [...g, "No gentle planet holds an angle or a trine"]; }, undefined, "house");
R3("27", "fame family", "A ruler, or one born in a ruling family.", (k) => { const a = k.lord(1), b = k.karaka("AK"); return a !== b && k.navExalted(a) && k.navExalted(b) && !touchSign(k, a, k.hards).length && ["1L@9", "AK@9", "Both are exalted in the navamsa and no hard planet touches the first lord"]; });

// ======================================================================== 3.3 Death read from the eighth of the karakamsa and of its lord
const E8 = (n: string, says: string, when: (k: Kit, s: number) => Told, tone: "good" | "hard" = "hard", grave: Grave = "death", topics = "longevity") => J("3.3." + n, undefined, topics, tone, says, (k) => {
  const t = when(k, kk(k, 8)); if (t) return ["KK", place(k, 8), ...(Array.isArray(t) ? t : [t as string])]; return false;
}, grave);
E8("38", "A natural death.", (k, s) => (s === 0 || s === 11) && [`${k.signName(s)} is a sign of natural death`], "good");
([["39", 1, "Death or injury by blows of a stick."], ["40", 2, "Death by eating poison."], ["41", 3, "Danger of fevers."], ["42", 4, "Killed by an enemy."], ["44", 6, "Leprosy."], ["46", 8, "Injury by the sword."], ["47", 9, "A wretched death."]] as [string, number, string][])
  .forEach(([n, sign, says]) => E8(n, says, (k, s) => s === sign && [`${k.signName(s)} shows it`], "hard", ["41", "44", "46"].includes(n) ? "illness" : "death", ["41", "44"].includes(n) ? "health longevity" : "longevity"));
E8("43", "Danger from enemies.", (k, s) => k.nav("Sa") === s && ["Sa@9"], "hard", "loss", "rivals longevity");
([["48", "Su", "Danger from enemies, weapons and fire."], ["49", "Mo", "Danger of falling into a well or pit."], ["50", "Ma", "Wounds and boils."], ["51", "Me", "A fall from a tree or a hill."], ["52", "Ju", "Death by own disordered mind, an enemy or fire."], ["53", "Ve", "Death by a seminal or urinary disease."], ["54", "Sa", "Death by eating poison."], ["55a", "Ra", "Death by poison, snakes, a falling clod or bonds."], ["55b", "Ke", "Death by poison, snakes, a falling clod or bonds."]] as [string, Graha, string][])
  .forEach(([n, g, says]) => E8(n, says, (k, s) => k.nav(g) === s && [g + "@9"]));
E8("57", "Death by blows at the hands of low people.", (k, s) => k.nav("Sa") === s && k.nav("Ra") === s && ["Sa@9", "Ra@9"]);
E8("58", "Death by sorcery.", (k, s) => k.nav("Ju") === s && k.nav("Ra") === s && ["Ju@9", "Ra@9"]);

// ======================================================================== 4.3 Women's births
const W = (n: string, topics: string, tone: "good" | "hard" | "mixed", says: string, when: Test, kind: Kind = "house") => J("4.3." + n, undefined, topics, tone, says, when, "women", kind);
W("47", "marriage longevity", "hard", "In a woman's chart: widowed.", (k) => { const a = k.in(7, "As", k.hards), b = k.in(8, "As", k.hards); return a.length > 0 && b.length > 0 && !k.in(7, "As", k.softs).length && [...a, ...b]; });
W("48", "marriage longevity", "hard", "In a woman's chart: widowed.", (k) => k.in(8, "As", ["Ma", "Ke"]).length === 2 && "Ma Ke");
W("49", "marriage character", "hard", "In a woman's chart: brings about the husband's death.", (k) => ["Ma", "Ke"].every((g) => [7, 8].some((h) => k.sign(g as Graha) === k.at(h) || k.signSees(k.sign(g as Graha), k.at(h)))) && k.in(7, "As", ["Ma", "Ke"]).length > 0 && ["Ma", "Ke", "Both touch the seventh or the eighth by sign"]);
W("50", "marriage character", "hard", "In a woman's chart: brings about the husband's death.", (k) => k.nav("Ma") === k.nav("Ke") && "Ma@9 Ke@9", "division");
W("61", "character", "hard", "In a woman's chart: given to wrong acts.", (k) => { const g = k.in(1, "As", k.hards); return g.length > 0 && !k.in(1, "As", k.softs).length && !k.softs.some((x) => k.signSees(k.sign(x), k.sign("As"))) && ["As", ...g, "No gentle planet touches the ascendant by sign"]; });
W("62", "character", "good", "In a woman's chart: virtuous and gifted.", (k) => { const g = k.in(1, "As", k.softs); return g.length > 0 && !k.in(1, "As", k.hards).length && ["As", ...g]; });
// The rising navamsa belongs to the planet, or the planet holds a trine in the navamsa chart. Only the joined case is taken, so that the word means something.
([["75", "Su", "hard", "marriage longevity", "widowed young"], ["77", "Mo", "good", "marriage character", "desirable and fond of love"], ["79", "Ma", "hard", "character self", "ill-favoured and angry"], ["80", "Me", "hard", "children", "without children"], ["81", "Ju", "good", "marriage character", "devoted to her husband"],
  ["83", "Ve", "good", "marriage fortune", "blessed with every good fortune"], ["85", "Sa", "hard", "character marriage", "passionate, with a man's ways"]] as [string, Graha, "good" | "hard", string, string][])
  .forEach(([n, g, tone, topics, says]) => W(n, topics, tone, `In a woman's chart: ${says}.`, (k) => LORDS[k.nav("As")] === g && [1, 5, 9].includes(k.vh(9, g)) && ["As@9", g + "@9", `The rising navamsa belongs to ${k.name(g)}, which holds a trine there`], "division"));
W("87", "character", "mixed", "In a woman's chart: able in every kind of work.", (k) => [1, 5, 9].includes(k.vh(9, "Ra")) && ["As@9", "Ra@9", "Rahu holds a trine in the navamsa"], "division");
W("89", "character", "hard", "In a woman's chart: keeps low company.", (k) => k.vh(9, "Ke") === 1 && "As@9 Ke@9", "division");

export const RULES: BookRule[] = BOOK;
/*
 * Left out, and why.
 * 1.1: definitions only. 1.2.1, 1.2.117, 1.2.121, 1.3.1, 1.3.17, 1.3.27, 1.4.1, 1.4.3, 1.4.22, 1.4.23, 1.4.31, 1.4.45: they widen or limit other sutras and are built into them
 *   (1.4.23 and 1.4.31 would repeat the whole pada from five further places).
 * 1.2.107 "no speaker" belongs to 106. 1.4.27 (mixed signs, a child late) has no clear test.
 * 1.4.34 asks Venus to look at the first and the eighth; by sign sight no sign can look at both. 2.1.5: a measure, not a result.
 * 1.3.24: needs the hora and ghati ascendants, which the kit does not carry. 2.1.6 to 2.1.8: the same.
 * 2.1.11 to 2.1.13 and 2.1.15 to 2.1.60: how to time death by the sign periods (Rudra, Brahma, Maheshvara); they are not birth-chart statements and belong with the dashas.
 * 2.2.1 to 2.2.11: timing of the parents' death by the shula dasha. 2.3, 2.4: dashas and strength.
 * 3.1.8, 16, 20, 23, 24, 26, 28 to 30: limits on others, or a text too damaged to fix one meaning. 3.2: exceptions to the life span, readable only with the dashas.
 * 3.3.1 to 3.3.36 and 3.3.59 onward: the editor himself offers two or three meanings for each. 3.3.61 to 66 divide the atmakaraka's sign in six for the head; as it is always far along its sign, most births fall in the last sixth and nothing is said. 3.4: conception and the womb. 4.1, 4.2, 4.4: corrupt.
 */
