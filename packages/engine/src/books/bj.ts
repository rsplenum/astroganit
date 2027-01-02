/**
 * Brihat Jataka of Varahamihira: the main periods (chapter 8) and chapters 10 to 24.
 * Gentle planets are Jupiter, Venus, a Moon well clear of the Sun, and a Mercury without hard company; the seven only, for this book gives the nodes no share but in an eclipse.
 * Where a verse speaks of gentle or hard planets in the plural, two are asked for, unless it says all.
 * "Strong" is exalted, at home or in a friend's sign and clear of the Sun's light. A verse of chapter 24 that fits a husband as well as a wife is given for both.
 * 23.1 is given as good only when the ascendant and the Moon agree, for either one alone holds in nine births of ten.
 * Chapter 11 names kings; here they "rise to rule". Verse 12 says the yogas of 1 to 11 raise anyone, those of 13 to 18 only one of a ruling family, others becoming their equals in wealth.
 */
import { GRAHA_NAMES } from "../zodiac.ts";
import { pen, say, SIGN, type Fact, type Found } from "./facts.ts";
import { KENDRA, LORDS, mod, PANAPHARA, APOKLIMA, SEVEN, type Graha, type Kit } from "./kit.ts";
import type { BookRule } from "./rule.ts";

const { w, named, period, as, done } = pen("bj");
const EN = (g: Graha) => (g === "Su" || g === "Mo" ? "the " : "") + GRAHA_NAMES[g].en;
const FIVE: Graha[] = ["Ma", "Me", "Ju", "Ve", "Sa"], GENTLE: Graha[] = ["Me", "Ju", "Ve"], HARD: Graha[] = ["Su", "Ma", "Sa"];
const soft7 = (k: Kit) => SEVEN.filter((g) => k.soft(g)), hard7 = (k: Kit) => SEVEN.filter((g) => k.hard(g));
/** "Mars in Aries, house 1; Saturn in ..." */
const places = (k: Kit, g: Graha[]) => g.map((x) => k.put(x)).join("; ");
/** At least `n` of some planets answer a question. */
const some = (n: number, among: (k: Kit) => Graha[], ask: (k: Kit, g: Graha) => boolean) => (k: Kit): Found => { const g = among(k).filter((x) => ask(k, x)); return say(g.length >= n, places(k, g), ...g); };
/** Every one of them does, and there are at least two. */
const every = (among: (k: Kit) => Graha[], ask: (k: Kit, g: Graha) => boolean) => (k: Kit): Found => { const g = among(k); return say(g.length > 1 && g.every((x) => ask(k, x)), places(k, g), ...g); };
/** All of the seven but these stand in these houses. */
const rest = (not: string, ...h: number[]) => (k: Kit): Found => { const g = SEVEN.filter((x) => !not.includes(x)); return say(g.every((x) => h.includes(k.h(x))), places(k, g), ...g); };

// ---------------------------------------------------------------- 8: what a planet's main period brings, good when it is strong, otherwise when it is weak (8.19)
const PERIODS: [Graha, string, string, string, string, string][] = [
  ["Su", "12", "work wealth fame", "+ Money from rulers, gold, hides, journeys and contests; firmness, steady effort, a good name and rising influence.", "family rivals", "- Trouble through family, money, rivals, fire or those who rule, and quarrels with helpers. || illness- Pains of the heart and belly."],
  ["Mo", "13", "wealth mind fame", "+ Gains through prayer and learned people, milk, sweets, clothes, flowers and food; a clear mind, and growth in name and wealth.", "wealth family", "- Sleepiness and sloth, a loss of money and name, and ill feeling with the strong and with own people."],
  ["Ma", "14", "wealth siblings home", "+ Money from winning over rivals, from rulers, brothers, land, wool and herds.", "family character", "- Quarrels with children, friends, spouse, brothers and teachers, and harsh ways. || illness- Thirst, fevers, bile, trouble of the blood and broken bones. || conduct- Drawn to others' partners and to wrong."],
  ["Me", "15", "work wealth fame learning", "+ Money as a go-between and from friends and teachers; praise from the learned, gold, land, wit, skill, a growing mind and good works.", "mind", "- Harsh words, hard work, limits on freedom and low spirits. || illness- Ailments of all three humours."],
  ["Ju", "16", "fame wealth learning children", "+ Honour, good qualities, a growing mind, influence and wise counsel; money from rulers, study and prayer; gold, clothes, children, and friendship with good rulers.", "mind rivals", "- Tiring thought over fine points, and ill feeling with the lawless. || illness- Trouble of the ear."],
  ["Ve", "17", "marriage wealth gains", "+ Song, joy, scents, good food, clothes, love, jewels and dear friends; skill in buying and selling, farming, and unexpected money.", "rivals mind", "- Ill feeling with groups, rulers and the lawless, and sorrow through those one loves."],
  ["Sa", "18", "work gains", "+ Gains of working animals and coarse grain, help from older women, and honour from charge over a guild, village or town.", "mind family", "- Envy, anger, dullness, sloth and tiring work, and scolding by helpers, children and spouse. || illness- Ailments of phlegm and wind, or a hurt limb."],
];
for (const [g, v, t, good, u, bad] of PERIODS) { period(g, `8.${v}`, t, good, `${g} able`); period(g, `8.${v}`, u, bad, `${g} weak`); }

// ---------------------------------------------------------------- 10: work and where money comes from
const SOURCE: Record<string, string> = { Su: "the father", Mo: "the mother", Ma: "rivals", Me: "friends", Ju: "a brother", Ve: "women", Sa: "people in service" };
for (const g of SEVEN) w("10.1", "wealth work", `+ Money comes through ${SOURCE[g]}.`, g === "Mo" ? "Mo in 10" : `${g} in 10 | ${g} in 10 from Mo`);
const TRADE: [Graha, string, string][] = [
  ["Su", "2", "perfumed grasses, gold, wool or medicines"], ["Mo", "2", "farming, things born of water, or the favour of women"], ["Ma", "2", "metals, fire, weapons or daring"], ["Me", "2", "writing, accounts, poetry or crafts"],
  ["Ju", "3", "learned and religious people, mines or sacred duty"], ["Ve", "3", "gems, silver, cattle and buffaloes"], ["Sa", "3", "hard labour, carrying loads and plain crafts"],
];
for (const [g, v, what] of TRADE) w(`10.${v}`, "work wealth", `+ A living from ${what}.`, (k) => {
  const hits = (["As", "Mo", "Su"] as const).filter((x) => LORDS[k.nav(k.lord(10, x))] === g);
  return say(hits.length, hits.map((x) => `the tenth lord from ${x === "As" ? "the ascendant" : EN(x)}, ${k.name(k.lord(10, x))}, holds a ninth part of ${k.name(g)}`).join("; "), g, ...hits.map((x) => k.lord(10, x)));
});
w("10.4", "wealth work", "+ Money comes from own strength and effort.", "Su exalted");
w("10.4", "wealth gains", "+ Money comes in many ways.", some(2, soft7, (k, g) => k.able(g) && [11, 1, 2].includes(k.h(g))));

// ---------------------------------------------------------------- 11: yogas of rank
const KING = "+ Rises to rule.", HEIR = "+ Rises to rule if born of a ruling family; otherwise equals one in wealth.";
const R = (v: string, text: string, ...c: Parameters<typeof w>[3][]) => w(`11.${v}`, "work fame", text, ...c);
const high4 = (k: Kit) => (["Ma", "Sa", "Su", "Ju"] as Graha[]).filter((g) => k.exalted(g));
R("1", "~ Rises to rule, but with a hard mind; Jivasharman does not accept this yoga.", some(3, () => HARD, (k, g) => k.exalted(g)));
R("2", KING, (k) => { const g = high4(k); return say(g.length >= 3 && g.some((x) => k.h(x) === 1), `exalted: ${places(k, g)}`, ...g); });
R("2", KING, (k) => { const g = high4(k); return say((g.length === 1 || g.length === 2) && g.some((x) => k.h(x) === 1), `exalted: ${places(k, g)}`, ...g); }, "Mo sign Cn");
const watch = (x: "As" | "Mo") => (k: Kit): Found => { const g = k.seenBy(x, SEVEN.filter((y) => y !== "Mo")); return say(g.length >= 4, `${k.names(g)} look at ${x === "As" ? "the ascendant" : "the Moon"}`, ...g); };
R("3", KING, "As vargottama", watch("As"));
R("3", KING, "Mo vargottama", watch("Mo"));
R("4", KING, "Sa sign Aq; Su sign Ar; Mo sign Ta; Sa/Su/Mo in 1; Me sign Ge; Ju sign Le; Ma sign Sc");
R("4", KING, "Sa Mo exalted; Sa/Mo in 1; Su Me sign Vi; Ve sign Li; Ma sign Ar; Ju sign Cn");
R("5", KING, "Ma exalted; Su Mo sign Sg; Sa in 1; As sign Cp");
R("5", KING, "Ma exalted; Ma Mo in 1; Su sign Sg");
R("5", KING, "Sa Mo in 7; Ju sign Sg; Su exalted; Su in 1");
R("6", KING, "As sign Ta; Mo in 1; Su in 4; Ju in 7; Sa in 10");
R("6", "+ Rises to rule, widely known for great qualities.", "As sign Cp; Sa in 1; Mo in 3; Ma in 6; Me in 9; Ju in 12");
R("7", KING, "Ju Mo sign Sg; Ma sign Cp", (k) => { const g = (["Ve", "Me"] as Graha[]).find((x) => k.exalted(x) && k.h(x) === 1); return g ? say(true, `${k.put(g)}, exalted and rising`, g) : null; });
R("7", "+ Rises to rule, with fine qualities.", "Ma Sa in 5; Ju Mo Ve in 4; Me in 1; As sign Vi");
R("8", KING, "As sign Pi; Mo in 1; Sa sign Aq; Ma sign Cp; Su sign Le");
R("8", KING, "As sign Ar; Ma in 1; Ju sign Cn");
R("8", "+ Rises to rule, with fine qualities.", "As sign Cn; Ju in 1; Ma sign Ar");
R("9", "+ Rises to rule by valour.", "As sign Cn; Ju in 1; Mo Ve Me in 11; Su sign Ar");
R("10", "+ Rises to rule, with a wide name.", "As sign Cp; Sa in 1; Ma sign Ar; Mo sign Cn; Su sign Le; Me sign Ge; Ve sign Li");
R("11", KING, "As sign Vi; Me in 1; Ve in 10; Ju Mo in 7; Sa Ma in 5");
const tall = (k: Kit) => SEVEN.filter((g) => (k.exalted(g) || k.root(g)) && !k.combust(g));
const talls = (lo: number, hi: number) => (k: Kit): Found => { const g = tall(k); return say(g.length >= lo && g.length <= hi, `exalted or in the root sign, and strong: ${places(k, g)}`, ...g); };
R("13", HEIR, talls(3, 4));
R("13", "+ Rises to rule, whatever the family.", talls(5, 7));
w("11.13", "wealth", "+ Wealthy, though not a ruler.", talls(1, 2));
R("14", HEIR, "As sign Ar; Su Mo in 1; Ma exalted; Sa sign Aq; Ju sign Sg");
R("15", HEIR, "Ve own; Ve in 4; Mo in 9", rest("VeMo", 3, 1, 11));
R("16", "+ Righteous, and rises to rule if born of a ruling family.", "Me in 1; Me able", (k) => { const g = k.in(9, "As", soft7(k)).filter((x) => k.able(x)); return say(g.length, `${k.names(g)}, gentle and strong, in house 9`, ...g); }, rest("Me", 9, 2, 3, 6, 10, 11));
R("17", HEIR, "As sign Ta; Mo in 1; Ju in 2; Sa in 6", rest("MoJuSa", 11));
R("17", HEIR, "Ju in 4; Mo Su in 10; Sa in 1", rest("JuMoSuSa", 11));
R("18", HEIR, "Mo in 10; Sa in 11; Ju in 1; Me Ma in 2; Ve Su in 4");
R("18", HEIR, "Ma Sa in 1; Mo in 4; Ju in 7; Ve in 9; Su in 10; Me in 11");
const CROWNS = done().filter((r) => r.at.startsWith("11.") && /ises to rule/.test(r.says));
/** Some yoga of rank holds, and which verse gives it. */
const crowned = (k: Kit): Found => { const r = CROWNS.find((x) => x.when(k)); return r ? say(true, `a yoga of rank holds (verse ${r.at})`, ...r.when(k)!.by) : null; };
for (const g of SEVEN) period(g, "11.19", "work fame", "+ The rank its yogas promise comes in this period.", crowned, (k) => say([1, 10].includes(k.h(g)), k.put(g), g) || say(k.strongest(SEVEN) === g, `${k.name(g)} is the strongest of the seven`, g));
for (const g of SEVEN) period(g, "11.19", "work", "- Rank is shaken in this period.", crowned, `${g} foe | ${g} fallen`);
w("11.20", "self wealth", "+ Born to enjoy comfort and plenty.", "As host Ju/Ve/Me; Sa in 7; Su in 10");
w("11.20", "work wealth", "conduct~ Leads rough or lawless people, and has money.", some(2, soft7, (k, g) => k.able(g) && k.kendra(g)), every(() => HARD, (k, g) => HARD.includes(k.host(g))));

// ---------------------------------------------------------------- 12: the shapes the seven make
const stands = (k: Kit) => [...new Set(SEVEN.map((g) => k.h(g)))].sort((a, b) => a - b), run = (from: number, n: number, step = 1) => Array.from({ length: n }, (_, i) => mod(from - 1 + i * step, 12) + 1).sort((a, b) => a - b);
const fills = (k: Kit, ...sets: number[][]) => sets.some((s) => String(stands(k)) === String(s));
const at4 = (k: Kit, g: Graha[], h: number[]) => g.length > 0 && g.every((x) => h.includes(k.h(x))) && h.every((x) => g.some((y) => k.h(y) === x));
type Shape = [string, string, string, string, (k: Kit) => boolean];
const ANGLES = (k: Kit) => fills(k, KENDRA), vajra = (k: Kit) => at4(k, soft7(k), [1, 7]) && at4(k, hard7(k), [4, 10]), yava = (k: Kit) => at4(k, hard7(k), [1, 7]) && at4(k, soft7(k), [4, 10]);
const FIGURES: Shape[] = [
  ["Gada", "13", "wealth work", "+ Performs great rites, always eager to earn, and earns.", (k) => fills(k, [1, 4], [4, 7], [7, 10], [1, 10])],
  ["Shakata", "13", "work marriage", "- Lives by carts and carrying. || illness- Often unwell. || women-[marriage] The husband or wife is of bad temper.", (k) => fills(k, [1, 7])],
  ["Vihaga", "13", "travel work", "~ Carries messages, is always on the move and given to quarrels.", (k) => fills(k, [4, 10])],
  ["Shringataka", "13", "fortune", "+ Happy for a long time.", (k) => fills(k, TRINES(1))],
  ["Hala", "13", "work", "+ Works the land.", (k) => fills(k, TRINES(2), TRINES(3), TRINES(4))],
  ["Vajra", "14", "fortune character", "+ Well liked and very brave; happiest at the beginning and end of life.", vajra],
  ["Yava", "14", "fortune character", "+ Full of valour; happiest in the middle of life.", yava],
  ["Kamala", "14", "fame fortune", "+ A wide name, and comforts and qualities beyond count.", (k) => ANGLES(k) && !vajra(k) && !yava(k)],
  ["Vapi", "14", "wealth", "+ Small comforts that last long; saves money and seldom gives.", (k) => fills(k, PANAPHARA, APOKLIMA)],
  ["Yupa", "15", "character", "+ Generous, master of self, and performs fine rites.", (k) => fills(k, run(1, 4))],
  ["Ishu", "15", "work", "~ Makes weapons, or keeps guard over others. || conduct- Cruel.", (k) => fills(k, run(4, 4))],
  ["Shakti", "15", "wealth", "- Idle, and short of comfort and money.", (k) => fills(k, run(7, 4))],
  ["Danda", "15", "family work", "- Parted from dear ones, and lives by serving others.", (k) => fills(k, run(10, 4))],
  ["Nau", "16", "fame wealth", "~ Well known and tight with money; comfort comes and goes.", (k) => fills(k, run(1, 7))],
  ["Kuta", "16", "work", "~ Keeps watch over a prison. || conduct- Does not keep to the truth.", (k) => fills(k, run(4, 7))],
  ["Chatra", "16", "family fortune", "+ Makes own people happy, and is happy in old age.", (k) => fills(k, run(7, 7))],
  ["Chapa", "16", "character fortune", "+ Brave; happy at the beginning and end of life.", (k) => fills(k, run(10, 7))],
  ["Ardha Chandra", "17", "self fame", "+ Well liked, of lovely form, and first among others.", (k) => [2, 3, 5, 6, 8, 9, 11, 12].some((s) => fills(k, run(s, 7)))],
  ["Samudra", "17", "wealth fame", "+ Lives like a king, with much to enjoy.", (k) => fills(k, run(2, 6, 2))],
  ["Chakra", "17", "fame work", "+ Rulers themselves bow down.", (k) => fills(k, run(1, 6, 2))],
];
function TRINES(h: number) { return run(h, 3, 4); }
const shown = (k: Kit) => say(true, `the seven planets stand in houses ${stands(k).join(", ")}`, ...SEVEN);
const garland = (good: boolean) => (k: Kit): Found => { const [a, b] = good ? [GENTLE, HARD] : [HARD, GENTLE]; return say(a.every((g) => k.kendra(g)) && new Set(a.map((g) => k.h(g))).size === 3 && b.every((g) => !k.kendra(g)), `${places(k, a)}; ${k.names(b)} stand outside the angles`, ...a); };
const figure = (k: Kit) => FIGURES.some((f) => f[4](k)) || !!garland(true)(k) || !!garland(false)(k);
const MODES = ["movable", "fixed", "dual"], mode = (m: number) => (k: Kit): Found => say(SEVEN.every((g) => k.mode(g) === m) && !k.joined(...SEVEN) && !figure(k), `all seven planets stand in ${MODES[m]} signs: ${[...new Set(SEVEN.map((g) => k.signName(k.sign(g))))].join(", ")}`, ...SEVEN);
named("Rajju", "12.11", "travel character", "~ Loves roads and lands far away, and is given to envy.", mode(0));
named("Musala", "12.11", "wealth fame work", "+ Respected, rich and busy with many things.", mode(1));
named("Nala", "12.11", "wealth work", "+ Firm, rich and skilled. || illness- A fault in a limb.", mode(2));
named("Srak", "12.11", "fortune wealth", "+ Has much to enjoy.", garland(true));
named("Sarpa", "12.11", "fortune", "- Has much to bear.", garland(false));
for (const [name, v, t, text, f] of FIGURES) named(name, `12.${v}`, t, text, (k) => f(k) && shown(k));
// A count speaks only when no other figure does. All in one sign is the exception: there the sign figure gives way, as verse 12 has it give way to whatever it meets.
const COUNT: [string, string, string, string][] = [["Gola", "19", "wealth learning", "- Short of money and learning, slow at work and always moving about."], ["Yuga", "19", "wealth", "- Short of money. || conduct- Goes against religion."], ["Shula", "18", "wealth character", "~ Brave and fond of money, but short of it. || illness- Marked by wounds."],
  ["Kedara", "18", "work", "+ Works the land and is useful to many."], ["Pasha", "18", "wealth family", "~ Eager to earn, with many helpers and relatives. || conduct- Not always by fair means."], ["Damini", "18", "character work", "+ Gives freely, busy helping others, and keeps herds."], ["Vina", "17", "learning", "+ Skilled, and loves song and dance."]];
COUNT.forEach(([name, v, t, text], i) => named(name, `12.${v}`, t, text, (k) => { const s = [...new Set(SEVEN.map((g) => k.sign(g)))]; return say(s.length === i + 1 && !figure(k) && (!i || ![0, 1, 2].some((m) => SEVEN.every((g) => k.mode(g) === m))), `the seven planets stand in ${s.length} sign${i ? "s" : ""}, and make no other figure this book names`, ...SEVEN); }));

// ---------------------------------------------------------------- 13: yogas of the Moon
([["angle", "- Courtesy, money, learning, wit and skill come in small measure."], ["next", "~ Courtesy, money, learning, wit and skill come in middling measure."], ["last", "+ Courtesy, money, learning, wit and skill come in full measure."]]).forEach(([h, text]) => w("13.1", "mind learning wealth", text, `Mo in ${h} from Su`));
const home9 = (k: Kit): Found => { const l = LORDS[k.nav("Mo")]; return say(l === "Mo" || k.bond("Mo", l) === 2, `the Moon is in ${k.signName(k.nav("Mo"))} in the ninth-part chart, ${l === "Mo" ? "its own sign" : "the sign of a great friend"}`, "Mo"); };
w("13.1", "wealth", "+ Wealthy and happy.", (k) => say(k.day, "born by day", "Mo"), home9, "Mo seen Ju");
w("13.1", "wealth", "+ Wealthy and happy.", (k) => say(!k.day, "born by night", "Mo"), home9, "Mo seen Ve");
named("Adhi", "13.2", "work fame wealth", "+ A commander, an adviser or a ruler, with comfort and plenty and no rival left standing. || death+ Lives long and free of disease.", "Me Ju Ve in 6 7 8 from Mo");
const side = (k: Kit, h: number) => k.in(h, "Mo", FIVE), by = (k: Kit, h: number) => `${k.names(side(k, h))} in house ${h} from the Moon`;
named("Sunapha", "13.5", "wealth fame mind", "+ Wealthy by own effort, a ruler or the equal of one, wise and well known.", (k) => say(side(k, 2).length && !side(k, 12).length, by(k, 2), "Mo", ...side(k, 2)));
named("Anapha", "13.5", "self fame character", "+ A leader, sound of body, good-natured, well known, well dressed and content.", (k) => say(side(k, 12).length && !side(k, 2).length, by(k, 12), "Mo", ...side(k, 12)));
named("Durudhara", "13.6", "wealth character", "+ Enjoys what comes, with money and vehicles, generous and well served.", (k) => say(side(k, 2).length && side(k, 12).length, `${by(k, 2)}; ${by(k, 12)}`, "Mo", ...side(k, 2), ...side(k, 12)));
named("Kemadruma", "13.6", "wealth mind", "- Money and comfort come hard, and work is for others, even for one born high. || conduct- Falls into low ways.", (k) => say(!side(k, 2).length && !side(k, 12).length && !k.kendra("Mo") && !k.with("Mo", SEVEN).length, "no planet stands beside the Moon or with it, and it is not in an angle", "Mo"));
const MAKER: [Graha, string, string, string][] = [["Ma", "7", "character wealth", "+ Full of drive, courage, daring and wealth."], ["Me", "7", "learning", "+ Skilled, well spoken and at home in the arts."], ["Ju", "7", "wealth fortune fame", "+ Has wealth, duty and happiness, and honour from those who rule."], ["Ve", "7", "wealth", "+ Very rich, loving, with much to enjoy."], ["Sa", "8", "work wealth", "+ Enjoys what others have made, does many things and leads a group."]];
for (const [g, v, t, text] of MAKER) w(`13.${v}`, t, text, `${g} in 2 12 from Mo`);
w("13.8", "mind", "- The Moon above the horizon by day gives little good.", (k) => say(k.day, "born by day", "Mo"), "Mo in 7 8 9 10 11 12");
w("13.8", "mind", "- The Moon below the horizon by night gives little good.", (k) => say(!k.day, "born by night", "Mo"), "Mo in 1 2 3 4 5 6");
w("13.8", "mind", "+ The Moon below the horizon by day gives good.", (k) => say(k.day, "born by day", "Mo"), "Mo in 1 2 3 4 5 6");
w("13.8", "mind", "+ The Moon above the horizon by night gives good.", (k) => say(!k.day, "born by night", "Mo"), "Mo in 7 8 9 10 11 12");
const rise = (k: Kit, from: "As" | "Mo") => GENTLE.filter((g) => k.upachaya(g, from)), best = (k: Kit): ["As" | "Mo", Graha[]] => (rise(k, "As").length >= rise(k, "Mo").length ? ["As", rise(k, "As")] : ["Mo", rise(k, "Mo")]);
const climb = (k: Kit, from: "As" | "Mo", g: Graha[]): Found => say(true, `${g.length ? k.names(g) : "no gentle planet"} in the 3rd, 6th, 10th or 11th from ${from === "As" ? "the ascendant" : "the Moon"}`, ...(g.length ? g : GENTLE));
w("13.9", "wealth", "+ Very rich, and this outweighs other signs.", (k) => rise(k, "As").length === 3 && climb(k, "As", GENTLE));
w("13.9", "wealth", "+ Rich, and this outweighs other signs.", (k) => rise(k, "Mo").length === 3 && climb(k, "Mo", GENTLE));
w("13.9", "wealth", "~ Of middling wealth.", (k) => best(k)[1].length === 2 && climb(k, ...best(k)));
w("13.9", "wealth", "- Of small means.", (k) => best(k)[1].length < 2 && climb(k, ...best(k)));

// ---------------------------------------------------------------- 14: two planets together
as("pair");
const PAIR: [string, string, string, string][] = [
  ["Su Mo", "1", "work", "+ Makes machines or works in stone."], ["Su Ma", "1", "character", "conduct- Drawn to wrongdoing."], ["Su Me", "1", "mind fame learning", "+ Skilled, wise, well known and happy."], ["Su Ju", "1", "character work", "~ Hard of manner, and busy with the work of others."],
  ["Su Ve", "1", "work wealth", "+ Earns by the stage or by arms."], ["Su Sa", "1", "work", "+ Skilled in metals or in making vessels."],
  ["Mo Ma", "2", "work mother", "- Deals in tools, drink and pots, and is hard on the mother."], ["Mo Me", "2", "fame learning fortune", "+ Gentle of speech, skilled with meaning, fortunate and well known."], ["Mo Ju", "2", "wealth family character", "+ Brave, the first in the family and master of wealth, though of changing mind."], ["Mo Ve", "2", "work", "+ Skilled in making and dealing in cloth."], ["Mo Sa", "2", "mother", "birth~[mother] The mother may have married a second time."],
  ["Ma Me", "3", "work", "~ Trades in roots, oils and made goods, and fights with the fists."], ["Ma Ju", "3", "work wealth", "+ Head of a town, a ruler, or a learned person of means."], ["Ma Ve", "3", "work", "~ Keeps cattle, wrestles and is skilled. || conduct- Given to gambling and to others' partners."], ["Ma Sa", "3", "mind", "- Weighed down by sorrow. || conduct- Breaks promises and is ill spoken of."],
  ["Me Ju", "4", "learning", "+ Loves song, knows dance and takes to the stage."], ["Me Ve", "4", "work fame", "+ Well spoken, and leads lands and groups."], ["Me Sa", "4", "character", "- Clever at tricks, and oversteps rules."], ["Ju Ve", "4", "learning wealth marriage", "+ True learning, wealth, a good marriage and many good qualities."], ["Ju Sa", "4", "work", "~ Works as a barber, a potter or a cook."],
  ["Ve Sa", "5", "wealth learning", "+ Wealth grows with the help of women; skilled in writing, books and painting. || illness- Weak sight."],
];
for (const [pair, v, t, text] of PAIR) { const [a, b] = pair.split(" ") as Graha[]; w(`14.${v}`, t, text, (k) => say(k.joined(a, b), `${k.name(a)} and ${k.name(b)} together in ${k.signName(k.sign(a))}`, a, b)); }
as(null);

// ---------------------------------------------------------------- 15: those who leave the world
const ORDER: [Graha, string][] = [["Ma", "an order of monks in red robes"], ["Me", "the old Ajivika order"], ["Ju", "the staff and bowl of a begging monk"], ["Mo", "an order of elders"], ["Ve", "the life of a wandering teacher"], ["Sa", "an order that gives up even clothing"], ["Su", "a forest life on roots and fruit"]];
const crowd = (k: Kit) => { const s = SEVEN.map((g) => k.inSign(k.sign(g), SEVEN)).find((x) => x.length >= 4); return s && { all: s, top: k.strongest(s) }; };
for (const [g, what] of ORDER) w("15.1", "release", `~ Leaves home life for ${what}.`, (k) => { const c = crowd(k); return c && say(c.top === g && k.able(g), `${k.names(c.all)} together in ${k.signName(k.sign(g))}, ${k.name(g)} the strongest`, ...c.all); });
w("15.2", "release", "~ Honours the life of a renouncer without entering it.", (k) => { const c = crowd(k); return c && say(k.combust(c.top) && (k.strong(c.top) || k.befriended(c.top)), `${k.names(c.all)} together in ${k.signName(k.sign(c.top))}, ${k.name(c.top)} the strongest but lost in the Sun's light`, ...c.all); });
w("15.3", "release", "~ Takes vows and leaves home life.", (k) => { const l = k.lord(1, "Mo"); return say(l !== "Sa" && k.sees(l, "Sa") && !k.seenBy(l).some((x) => x !== "Sa"), `${k.name(l)}, lord of the Moon's sign, looks at Saturn and no other planet looks at it`, l, "Sa"); });
w("15.3", "release", "~ Takes vows and leaves home life.", (k) => { const l = k.lord(1, "Mo"); return say(l !== "Sa" && k.sees("Sa", l) && k.unable(l), `Saturn looks at ${k.name(l)}, the weak lord of the Moon's sign`, l, "Sa"); });
w("15.3", "release", "~ Takes vows and leaves home life.", "Mo seen Sa; Mo navhost Ma/Sa", (k) => say(LORDS[k.varga(3, "Mo")] === "Sa", "the Moon is in a third of a sign ruled by Saturn", "Mo", "Sa"));
w("15.4", "release fame", "+ Becomes a holy teacher who shows others the way.", "Ju Mo As seen Sa; Ju in 9", crowned);
w("15.4", "release work", "+ Rules, and yet takes vows.", "Sa in 9", (k) => say(!k.seenBy("Sa").length, "no planet looks at Saturn", "Sa"), crowned);

// ---------------------------------------------------------------- 16: the birth star
as("star");
const STARS: [string, string, string][] = [
  ["1", "self mind", "+ Fond of ornaments, good-looking, well liked, skilled and clever."], ["1", "character health", "+ Firm of purpose, truthful, healthy, capable and happy."],
  ["2", "fame character", "+ Bright, well known and a hearty eater. || conduct- Drawn to others' partners."], ["2", "character self", "+ Truthful, clean, sweet of speech, steady and good-looking."],
  ["3", "mind wealth", "+ Quick, clever, a little timid, full of energy, wealthy and fond of comfort."], ["3", "character", "- Proud of manner. || conduct- Crafty, ungrateful and harsh."],
  ["4", "character", "+ Self-controlled, happy, good-natured, content with little, and a little slow of wit. || illness- Prone to illness and thirst."],
  ["5", "mind learning wealth", "+ Calm of mind, well liked, learned, wealthy and devoted to duty."], ["5", "character", "- Eats anything, and hides the real aim. || conduct- Crafty and ungrateful."],
  ["6", "wealth work character", "+ Wealthy and well served, devoted to gods and elders, and a great worker."], ["6", "character work", "+ Sweet of speech, generous and bright, fond of moving about, and serves those who rule."],
  ["7", "learning wealth", "+ Well liked, earns by learning, and enjoys comfort and happiness."], ["7", "character work", "~ Full of energy and bold. || conduct- Drinks, is hard of heart and drawn to theft."],
  ["8", "self", "+ Wears bright clothes and flowers, with lovely eyes and form."], ["8", "work character", "+ Self-controlled, good at trade, kind, sweet of speech and righteous."],
  ["9", "character", "~ Bright and good with words, but envious, greedy and quick to quarrel."], ["9", "wealth travel", "+ Rich, lives in another land, loves food and moves about."],
  ["10", "character", "~ Content and righteous, with few friends and a hot temper."], ["10", "wealth character", "+ Proud, wealthy, happy, harmless, steady and fond of comfort."],
  ["11", "marriage character", "+ Proud, a firm friend, with a partner who brings joy."], ["11", "character fortune", "+ Modest, righteous, grateful and well liked, with many friends."],
  ["12", "learning wealth fame marriage", "+ Prosperous, learned, wealthy and well known, with a generous partner."], ["12", "wealth character", "+ Generous, rich, brave and fond of music, though eager for money."],
  ["13", "rivals character", "~ Plain of speech, daring and hard to win over; overcomes rivals. || conduct- Given to bad habits."], ["13", "wealth mind marriage", "~ Skilled with money but slow to give, uneasy of mind, and led by the partner."],
  ["14", "children rivals character", "+ A good speaker, happy, blessed with children, righteous, and wins over rivals."], ["14", "self wealth character", "+ Sound of limb, well liked, brave, clean and wealthy."],
];
const STAR = "Ashwini Bharani Krittika Rohini Mrigashira Ardra Punarvasu Pushya Ashlesha Magha|Purva Phalguni|Uttara Phalguni|Hasta Chitra Swati Vishakha Anuradha Jyeshtha Mula|Purva Ashadha|Uttara Ashadha|Shravana Dhanishta Shatabhisha|Purva Bhadrapada|Uttara Bhadrapada|Revati".split("|").flatMap((x) => (/^(Purva|Uttara) /.test(x) ? [x] : x.split(" ")));
STARS.forEach(([v, t, text], i) => w(`16.${v}`, t, text, (k) => say(k.star("Mo") === i, `the Moon is in ${STAR[i]}`, "Mo")));
as(null);

// ---------------------------------------------------------------- 17: the Moon in the signs; 18.20 gives the same for the rising sign
const MOON: [string, string][] = [
  ["character wealth", "~ Restless, brave and proud, soon pleased, fond of roads and of company; money does not stay. || ~[self] Round coppery eyes, weak knees, a mark on the head, and a fear of water; eats lightly."],
  ["character family fortune", "+ Generous, patient, steady in friendship and able to bear hardship; happiest in the middle and end of life. || ~[self] Good-looking, with a broad face and thighs, an easy walk, a strong digestion and a mark on the back, face or side."],
  ["mind learning", "+ Sharp of mind, sweet of speech, knows books, humour and gestures, carries messages, loves song and dance. || ~[self] Coppery eyes, curly hair, a raised nose, fine limbs and a good appetite."],
  ["family home mind", "~ Loves friends, is won by kindness, knows the stars, has many houses; money waxes and wanes like the Moon. || ~[self] Short, thick of neck, high of hip and quick of step; loves water and gardens."],
  ["character mother", "~ Brave, steady, generous and proud, devoted to the mother, and long angry over small things. || ~[self] A large jaw, a broad face and tawny eyes; loves hills and forests; few children. || illness- Trouble of hunger, thirst, belly, teeth and mind."],
  ["character learning travel", "+ Truthful, righteous, clever, skilled in arts and books, sweet of speech; lives in other lands and enjoys others' houses and money. || ~[self] A shy, slow and lovely look and walk, with drooping shoulders."],
  ["character work family", "+ Honours the holy and the good, is wise, clean, wealthy and skilled in trade; helps relatives, though they turn away. || ~[self] Tall, thin and restless, with a raised nose. || illness- Often unwell, or a fault in a limb."],
  ["character father", "~ Honoured by those who rule; parted early from father or teachers. || ~[self] Broad eyes and chest, round shanks and thighs, a tawny look, lucky marks on hand or foot. || illness- Unwell in childhood. || conduct- Harsh deeds and hidden wrongs."],
  ["character work learning", "+ Generous, a poet, strong, a good speaker, busy and skilled; inherits from the father; won by kindness and never by force. || ~[self] A long face and neck, thick teeth, ears and lips, and fleshy arms."],
  ["family character", "~ Loves spouse and children, listens to advice, is fortunate, strong of spirit and a poet, but idle, greedy and showy in religion. || ~[self] Good eyes, a slender waist, and feels the cold. || conduct- Loves without shame or choice."],
  ["travel character", "~ Loves flowers, scents and friends, and bears long roads well; fortune falls and rises. || ~[self] A long neck and tall body, rough hair, visible veins and large feet. || conduct- Drawn to others' partners and money."],
  ["wealth marriage learning", "+ Learned, loves spouse and fine clothes, wins over rivals, and gains from water, treasure and others' wealth. || ~[self] An even, shining body, a high nose, a large head and lovely eyes."],
];
MOON.forEach(([t, text], i) => w(`17.${i + 1}`, t, text, `Mo sign ${SIGN[i]}`));
w("17.13", "mind fortune", "+ The Moon is strong, and so are its sign and that sign's lord: what the Moon's sign promises comes in full.", "Mo able", (k) => { const l = k.host("Mo"); return say(k.able(l), `${k.put(l)}, lord of the Moon's sign, is strong`, l); }, (k) => { const s = k.sign("Mo"), g = ([...new Set([LORDS[s], "Me", "Ju"])] as Graha[]).filter((x) => k.touch(x, s)); return say(g.length, `${k.names(g)} join or look at the Moon's sign`, ...g); });
MOON.forEach(([t, text], i) => w("18.20", t, text, `As sign ${SIGN[i]}`, (k) => say(true, "the rising sign is read as the Moon's", k.lord(1))));

// ---------------------------------------------------------------- 18: the other planets in the signs
const IN = (v: string, g: Graha, signs: string, t: string, text: string, ...more: string[]) => w(`18.${v}`, t, text, `${g} sign ${signs}`, ...more);
IN("1", "Su", "Ar", "fame wealth travel", "~ Well known and clever, a wanderer with little money who bears arms.", "not Su deep");
IN("1", "Su", "Ta", "work", "+ Earns from cloth and scents, and is skilled in song and instruments. || women-[marriage] Out of favour with women.");
IN("2", "Su", "Ge", "learning wealth", "+ Learned, knows the stars, and is wealthy.");
IN("2", "Su", "Cn", "work", "- Sharp of manner and short of money; does the work of others and tires on the road.");
IN("2", "Su", "Le", "character", "~ Strong, loves forests, hills and cattle, and has little schooling.");
IN("2", "Su", "Vi", "learning work", "+ Skilled in writing, painting, poetry and accounts, and learned; soft of form.");
IN("3", "Su", "Li", "work", "- Trades in drink, works in gold or on the road, and takes what work there is.");
IN("3", "Su", "Sc", "character work", "~ Daring and a master of weapons; money comes by dangerous goods. || conduct- Cruel.");
IN("3", "Su", "Sg", "wealth work fame", "+ Honoured by the good, wealthy, sharp, a healer or a craftsman.");
IN("3", "Su", "Cp", "wealth", "- Little schooling, little money and poor trade; eager for more, and leans on others' fortune.");
IN("4", "Su", "Aq", "wealth children", "- Short of money and fortune. || loss-[children] Little happiness through children.");
IN("4", "Su", "Pi", "wealth work", "+ Money comes from trade in things of the water; honoured by women.");
IN("5", "Ma", "Ar Sc", "work wealth fame", "+ Honoured by those who rule, a commander or a merchant, always moving, and wealthy. || illness- Marked by wounds. || conduct- Drawn to theft and pleasure.");
IN("5", "Ma", "Ta Li", "character marriage", "- Well dressed but timid and rough of speech, uneven with friends and led by the partner. || conduct- Given to tricks and to others' partners.");
IN("6", "Ma", "Ge Vi", "character children", "~ Skilled in music and in battle, fearless and grateful, with children, but tight with money, short of patience and of friends.");
IN("6", "Ma", "Cn", "wealth work", "+ Wealthy and wise; money comes by boats and water. || illness- A fault in a limb. || conduct- Unkind.");
IN("7", "Ma", "Le", "wealth family", "- Short of money, bears hardship, wanders in forests; a small family.");
IN("7", "Ma", "Sg Pi", "work fame rivals", "+ An adviser to those who rule, well known and fearless, with many rivals and few children.");
IN("7", "Ma", "Aq", "wealth", "- Burdened, short of money, sharp of temper and always moving. || conduct- Does not keep to the truth.");
IN("7", "Ma", "Cp", "wealth children work", "+ Much wealth and many children; a ruler or the equal of one.");
IN("8", "Me", "Ar Sc", "wealth", "- Short of money and in debt. || conduct- Given to gambling, drink, tricks and untruth.");
IN("8", "Me", "Ta Li", "learning children wealth", "+ A teacher, with a large family, eager to earn, generous and devoted to teachers.");
IN("9", "Me", "Ge", "learning character", "+ Skilled in books and arts, sweet of speech and fond of comfort, though given to boasting.");
IN("9", "Me", "Cn", "wealth family", "~ Money comes from water; at odds with own people.");
IN("10", "Me", "Le", "wealth", "- Short of money, comfort and learning, always moving, and undone by self. || women-[marriage] Out of favour with women, though fond of them.");
IN("10", "Me", "Vi", "character learning", "+ Generous, happy, patient, fearless, knows the right way to do things, with many good qualities.");
IN("11", "Me", "Cp Aq", "work wealth", "- Does the work of others; a mind for crafts, but in debt and short of money.");
IN("11", "Me", "Sg", "fame learning", "+ Honoured by those who rule, learned, and trusted for every word.");
IN("11", "Me", "Pi", "work", "+ Wins over the people served, and works at simple crafts.");
IN("12", "Ju", "Ar Sc", "work wealth marriage fame", "+ A commander, rich in wealth and children, generous, patient, bright and well known, well served, with a good partner.");
IN("12", "Ju", "Ta Li", "wealth health", "+ Sound of body, happy, generous and well liked, with wealth, friends and children.");
IN("12", "Ju", "Ge Vi", "family work", "+ Happy, with many belongings, children and friends, and an adviser's place.");
IN("13", "Ju", "Cn Aq", "wealth children marriage mind", "+ Has jewels, children, wealth, a good marriage, power, wisdom and happiness.");
IN("13", "Ju", "Le", "work wealth children mind", "+ Leads forces, and has jewels, children, wealth, a good marriage, wisdom and happiness.");
IN("13", "Ju", "Sg Pi", "work wealth", "+ Rules a region, advises those who rule or commands, or is wealthy.");
IN("13", "Ju", "Cp", "wealth", "- Takes low work, with little money and little comfort.");
IN("14", "Ve", "Ar Sc", "marriage wealth", "conduct-[marriage] Drawn to others' partners, and loses money and the family's good name by it.");
IN("14", "Ve", "Ta Li", "wealth fame family", "+ Wealthy by own strength and wit, honoured by those who rule, first among relatives, well known and fearless.");
IN("15", "Ve", "Ge", "work wealth learning", "+ Works for those who rule, is wealthy and knows the arts.");
IN("15", "Ve", "Vi", "work", "- Takes work far below own worth.");
IN("15", "Ve", "Cp Aq", "marriage", "~ Well liked, and led by the partner. || conduct-[marriage] Attached to a partner of poor character.");
IN("16", "Ve", "Cn", "marriage mind", "~ Eager, timid, proud and sorrowful by turns. || conduct~[marriage] Marries more than once.");
IN("16", "Ve", "Le", "marriage wealth children", "+ Money comes through women; a fine partner and few children.");
IN("16", "Ve", "Sg", "fame wealth", "+ Honoured for good qualities, and wealthy.");
IN("16", "Ve", "Pi", "learning wealth fame", "+ Learned, rich, honoured by those who rule and very well liked.");
IN("17", "Sa", "Ar", "mind", "- Slow to learn, always moving and short of friends. || conduct- Deceitful.");
IN("17", "Sa", "Sc", "character", "- Restless and hard of heart. || loss-[fortune] May be held or struck by others.");
IN("17", "Sa", "Ge Vi", "work", "~ Heads a guard or leads others, but makes slips in writing, with little comfort, money or joy of children. || conduct- Without shame.");
IN("18", "Sa", "Ta", "wealth marriage", "- Of modest means. || conduct-[marriage] Many partners, not wisely chosen.");
IN("18", "Sa", "Li", "fame wealth work", "+ Well known, honoured by group, town, army and village, and wealthy.");
IN("18", "Sa", "Cn", "wealth", "- Short of money and schooling. || illness- Poor teeth. || loss-[mother children] Little happiness from the mother or through children.");
IN("18", "Sa", "Le", "work", "- Hard work with little comfort or joy of children. || conduct- Ignoble ways.");
IN("19", "Sa", "Sg Pi", "work family wealth", "+ Trusted in the houses of those who rule, heads a town, army or village, with good spouse, children and wealth, and a good end.");
IN("19", "Sa", "Cp Aq", "wealth work", "~ Heads a town, army or village, with steady wealth to enjoy, and careless of dress. || illness- Weak sight. || conduct- Takes up with others' partners and money.");

// ---------------------------------------------------------------- 19: who looks at the Moon, by its sign (1 to 3) and by its ninth part (5 to 8)
as("look");
const EYES: Graha[] = ["Ma", "Me", "Ju", "Ve", "Sa", "Su"];
/** For each sign, what the Moon gives when seen by Mars, Mercury, Jupiter, Venus, Saturn and the Sun. */
const SEEN = `1|Ar|work + A ruler.|learning + Learned.|fame + Like a ruler.|character + Of fine qualities.|character conduct- Drawn to theft.|wealth - Short of money.
1|Ta|wealth - Short of money.|character conduct- Drawn to theft.|fame + Honoured by people.|work + A ruler.|wealth + Wealthy.|work - Lives by serving others.
1|Ge|work ~ Works or trades in iron.|work + A ruler.|learning + Learned.|character + Fearless.|work ~ Works as a weaver.|wealth - Short of money.
1|Cn|work + A fighter.|learning + A poet.|learning + Learned.|work + A ruler.|work ~ Lives by iron or weapons.|health illness- Trouble of the eyes.
2|Le|work + A ruler.|learning + Knows the stars.|wealth + Rich.|work + A ruler.|work ~ Works as a barber.|work + A ruler.
2|Vi|work ~ Lives with the help of women.|work + A ruler.|work + A commander.|work + Skilled.|work ~ Lives with the help of women.|work ~ Lives with the help of women.
2|Li|character conduct- Harms or deceives others.|work + A ruler.|work + Works in gold.|work + A merchant.|character conduct- Harms or deceives others.|character conduct- Harms or deceives others.
2|Sc|work + A ruler.|children ~ A parent of twins.|character + Modest.|work ~ Works with cloth and dyes.|health illness- A fault in a limb.|wealth - Short of money.
3|Sg|character conduct- Proud and crafty.|family + Relatives lean on this person.|work + A ruler.|family + People find shelter here.|character conduct- Proud and crafty.|character conduct- Proud and crafty.
3|Cp|work + A ruler.|work + A ruler over rulers.|work + A ruler.|learning + Learned.|wealth + Wealthy.|wealth - Short of money.
3|Aq|marriage conduct- Drawn to others' partners.|work + A ruler.|work + The equal of a ruler.|marriage conduct- Drawn to others' partners.|marriage conduct- Drawn to others' partners.|marriage conduct- Drawn to others' partners.
3|Pi|character conduct- Drawn to wrong.|mind + Full of good humour.|work + A ruler.|learning + Learned.|character conduct- Drawn to wrong.|character conduct- Drawn to wrong.`;
for (const line of SEEN.split("\n")) { const [v, sign, ...six] = line.split("|"); six.forEach((x, i) => { const [t, ...text] = x.split(" "); w(`19.${v}`, t, text[0].length > 1 ? `${text[0]}[${t}] ${text.slice(1).join(" ")}` : text.join(" "), `Mo sign ${sign}; Mo seen ${EYES[i]}`); }); }
w("19.4", "mind fortune", "+ The Moon gives good.", (k) => { const g = k.seenBy("Mo").filter((x) => k.hora(x) === k.hora("Mo")); return say(g.length, `${k.names(g)}, in the same lord's half of a sign as the Moon, look at it`, "Mo", ...g); });
w("19.4", "mind fortune", "+ The Moon gives good.", (k) => { const l = LORDS[k.varga(3, "Mo")], g = k.seenBy("Mo").filter((x) => x === l || k.befriended(x)); return say(g.length, `${k.names(g)}, ${g.includes(l) ? "lord of the Moon's third of a sign" : "in a friend's sign"}, looks at the Moon`, "Mo", ...g); });
/** By the lord of the Moon's ninth part, when seen by the Sun, Mars, Mercury, Jupiter, Venus and Saturn. */
const SHARES = `5|Ma|work ~ Guards a place.|character conduct- Fond of killing.|work + Skilled in wrestling.|work + A ruler.|wealth + Rich.|character - Quarrelsome.
5|Ve|mind - Slow to learn.|marriage conduct- Drawn to others' partners.|learning + A good poet.|learning + Makes fine verse.|character + Devoted to comfort.|marriage conduct- Drawn to others' partners.
6|Me|work + Works on the stage.|character conduct- Drawn to theft.|learning + A leader among poets.|work + An adviser to those who rule.|learning + Knows song.|work + Skilled in crafts.
6|Mo|self - Slight of body.|character - Greedy for money.|release ~ Lives as an ascetic.|fame + First among others.|work ~ Supported by a partner.|work + Devoted to the work in hand.
7|Su|character - Quick to anger.|work + In favour with those who rule.|wealth + Master of stored wealth.|work + A master of others.|children loss- Children may not come.|character conduct- Cruel in deed.
7|Ju|fame + Widely known for strength.|work + Teaches the art of war.|mind + Full of good humour.|work + An adviser to those who rule.|character ~ Free of desire.|character + Has the ways of an elder.
8|Sa|children - Few children.|mind - Sorrowful even with money.|character - Held by pride.|work + Devoted to own work.|marriage conduct- Attached to a partner of poor character.|character - Tight with money.`;
const LOOK: Graha[] = ["Su", "Ma", "Me", "Ju", "Ve", "Sa"];
for (const line of SHARES.split("\n")) {
  const [v, lord, ...six] = line.split("|");
  six.forEach((x, i) => {
    const [t, ...text] = x.split(" "), full = text[0].length > 1 ? `${text[0]}[${t}] ${text.slice(1).join(" ")}` : text.join(" ");
    w(`19.${v}`, t, full, `Mo navhost ${lord}; Mo seen ${LOOK[i]}`);
    // 19.8: the same for the Sun's ninth part, with the Moon in the Sun's place. Mercury and Venus are never far enough from the Sun to look at it.
    if (LOOK[i] !== "Me" && LOOK[i] !== "Ve") w("19.8", t, full, `Su navhost ${lord}; Su seen ${i ? LOOK[i] : "Mo"}`);
  });
}
as(null);

// ---------------------------------------------------------------- 20: the planets in the houses
/** The Sun's lines serve for Saturn in houses 2 to 12, Mars in all but 1, 2 and 9, and Mercury from the 9th on (verses 6 and 9). */
const SUN: [number, string, string, string][] = [
  [2, "1", "wealth", "~ Much wealth, and losses of it to those who rule. || illness- Trouble of the mouth."], [3, "2", "mind character", "+ Clever and brave."], [4, "2", "home mind", "- Little comfort at home and a troubled mind."], [5, "2", "wealth", "- Short of money. || loss-[children] Children may not come."],
  [6, "2", "rivals", "~ Strong, yet rivals get the better."], [7, "3", "marriage", "women-[marriage] Put down by women."], [8, "3", "children", "- Few children. || illness- Weak sight."], [9, "3", "children wealth fortune", "+ Has children, wealth and happiness."],
  [10, "3", "work", "+ Happy and brave."], [11, "3", "gains wealth", "+ Great wealth."], [12, "3", "release", "conduct- Falls away from the right path."],
];
w("20.1", "character", "~ Brave, slow to act and hard of heart. || illness- Weak eyes.", "Su in 1; not Su sign Ar Le Li Cn");
w("20.1", "wealth", "+ Wealthy. || illness- A film over the eyes.", "Su in 1; Su sign Ar");
w("20.1", "health", "illness- Sees poorly at night.", "Su in 1; Su sign Le");
w("20.1", "wealth", "- Short of money. || illness- The sight may fail.", "Su in 1; Su sign Li");
w("20.1", "health", "illness- A spot on the eye.", "Su in 1; Su sign Cn");
for (const [h, v, t, text] of SUN) w(`20.${v}`, t, text, `Su in ${h}`);
w("20.4", "self mind", "- The mind is unsettled and work is for others. || illness- Trouble of speech, sight, hearing or mind.", "Mo in 1; not Mo sign Cn Ar Ta");
w("20.4", "wealth", "+ Rich.", "Mo in 1; Mo sign Cn");
w("20.4", "family wealth", "+ The head of a large family.", "Mo in 2");
w("20.4", "character", "conduct- Hard toward others.", "Mo in 3");
w("20.4", "home family", "+ Happy at home.", "Mo in 4");
w("20.4", "children", "+ Blessed with children.", "Mo in 5");
w("20.4", "rivals", "- Many rivals; soft of body, sharp of temper and idle. || illness- A weak digestion and little desire.", "Mo in 6");
w("20.4", "children", "+ Blessed with many children.", "Mo in 1; Mo sign Ar");
w("20.4", "wealth", "+ Wealthy.", "Mo in 1; Mo sign Ta");
w("20.5", "marriage character", "- Envious, and strong in desire.", "Mo in 7");
w("20.5", "mind", "~ Full of thoughts. || illness- Often unwell.", "Mo in 8");
w("20.5", "fortune children family wealth", "+ Well liked, with children, friends, relatives and wealth.", "Mo in 9");
w("20.5", "work wealth mind", "+ Carries work through to the end; righteous, wealthy, wise and brave.", "Mo in 10");
w("20.5", "gains fame", "+ Well known, and gains of every kind.", "Mo in 11");
w("20.5", "character", "- Small of mind. || illness- A fault in a limb.", "Mo in 12");
w("20.6", "health", "illness- Marked by wounds.", "Ma in 1");
w("20.6", "wealth", "- Eats poor food.", "Ma in 2");
w("20.6", "fortune", "conduct- Drawn to wrong.", "Ma in 9");
for (const [h, , t, text] of SUN) { if (h !== 2 && h !== 9) w("20.6", t, text, `Ma in ${h}`); w("20.9", t, text, `Sa in ${h}`); if (h > 8) w("20.6", t, text, `Me in ${h}`); }
([["learning", "Learned."], ["wealth", "Wealthy."], ["character", "Drawn to wrong."], ["learning", "A scholar."], ["work", "An adviser to those who rule."], ["rivals", "Free of rivals."], ["character", "Knows what is right."], ["fame", "Known for good qualities."]] as const).forEach(([t, x], i) => w("20.6", t, `${i === 2 ? "conduct-" : "+"} ${x}`, `Me in ${i + 1}`));
const JUP = ["learning + Learned.", "family + Sweet of speech.", "siblings - Tight with money.", "home + Happy.", "mind + Wise.", "rivals + Free of rivals.", "marriage + Goes further than the father.", "work - Takes low work.", "fortune + Given to prayer and self-control.", "work + Wealthy.", "gains + Always gaining.", "character conduct- Unkind."];
const jup = (h: number, ve = false) => { const [t, ...x] = JUP[h - 1].split(" "); return [t, ve && h === 12 ? "+ Wealthy." : x[0].length > 1 ? `${x[0]} ${x.slice(1).join(" ")}` : x.join(" ")] as const; };
for (let h = 1; h <= 12; h++) { w("20.7", ...jup(h), `Ju in ${h}`); if (![1, 5, 7].includes(h)) w("20.8", ...jup(h, true), `Ve in ${h}`); }
w("20.8", "marriage self", "+ Happy, and skilled in love.", "Ve in 1");
w("20.8", "marriage", "~ Fond of a quarrel. || conduct~[marriage] Strong in desire.", "Ve in 7");
w("20.8", "children", "+ Happy.", "Ve in 5");
w("20.9", "self wealth", "- Short of money, idle, careless of dress and slow of speech. || illness- Often unwell, in childhood above all. || conduct- Ruled by desire.", "Sa in 1; not Sa sign Sg Pi Cp Aq Li");
w("20.9", "work fame learning", "+ Lives like a ruler, heads a village or town, learned and good-looking.", "Sa in 1; Sa sign Sg Pi Cp Aq Li");

// ---------------------------------------------------------------- 21: how many planets are at home, with friends, or badly placed; hours, thirds and ninths
const count = (n: number, ask: (k: Kit, g: Graha) => boolean, label: string) => (k: Kit): Found => { const g = SEVEN.filter((x) => ask(k, x)); return say(g.length === n, `${n} of the seven ${label}: ${places(k, g)}`, ...g); };
["+ Keeps up the standing of the family.", "+ First in the family.", "+ Honoured by relatives.", "+ Rich.", "+ Happy.", "+ Lives in plenty.", "+ Rises to rule."].forEach((x, i) => w("21.1", i < 3 ? "family fame" : i < 6 ? "wealth" : "work", x, count(i + 1, (k, g) => k.own(g), "at home")));
["~ Lives on the wealth of others.", "~ Is supported by friends.", "~ Is supported by own people.", "~ Is supported by relatives.", "+ Leads a group.", "+ Commands.", "+ Rises to rule."].forEach((x, i) => w("21.1", i < 4 ? "wealth family" : "work", x, count(i + 1, (k, g) => !k.own(g) && k.friend(g, k.host(g)) === 1, "in friends' signs")));
const TOP = (k: Kit) => SEVEN.filter((g) => k.exalted(g)), pal = (k: Kit, g: Graha, among: Graha[]) => among.filter((x) => k.friend(g, x) === 1);
w("21.2", "work", "+ Rises to rule.", (k) => { const g = TOP(k).find((x) => pal(k, x, k.seenBy(x)).length); return g ? say(true, `${k.put(g)}, is exalted and seen by its friend ${k.names(pal(k, g, k.seenBy(g)))}`, g) : null; });
w("21.2", "wealth", "+ Very wealthy.", (k) => { const g = TOP(k).find((x) => pal(k, x, k.with(x, SEVEN)).length); return g ? say(true, `${k.put(g)}, is exalted and with its friend ${k.names(pal(k, g, k.with(g, SEVEN)))}`, g) : null; });
["wealth - Money is short.", "wealth - Comfort is short.", "mind - Slow to understand.", "health illness- Often unwell.", "fortune loss- Troubled, and may lose freedom for a time.", "fortune loss- Troubled, and may lose freedom for a time.", "character conduct- Falls into grave wrong."].forEach((x, i) => { const [t, ...text] = x.split(" "); w("21.2", t, `${text[0].length > 1 ? `${text[0]}[${t}]` : text[0]} ${text.slice(1).join(" ")}`, count(i + 1, (k, g) => k.fallen(g) || (!k.own(g) && k.friend(g, k.host(g)) === -1), "in a foe's sign or in their fall")); });
w("21.4", "fame work wealth", "+ Well known, strong, wealthy, bright and given to great efforts.", every(hard7, (k, g) => k.odd(g) && k.hora(g) === "Su"));
w("21.4", "character mind fortune", "+ Gentle, lovely, happy, well liked, wise and sweet of speech.", every(soft7, (k, g) => !k.odd(g) && k.hora(g) === "Mo"));
w("21.6", "self character", "+ Of lovely form and good qualities.", (k) => { const l = LORDS[k.varga(3, "Mo")]; return say(l === "Mo" || k.friend("Mo", l) === 1, `the Moon is in a third of a sign ruled by ${l === "Mo" ? "itself" : `its friend ${k.name(l)}`}`, "Mo"); });
const NINTH = ["character conduct- Drawn to theft.", "wealth + Enjoys plenty.", "learning + Learned.", "wealth + Rich.", "work + Rises to rule.", "health illness- Wants in vigour.", "character + Brave.", "work - Carries loads for others.", "work - Lives by serving others.", "character conduct- Drawn to wrong.", "character conduct- Cruel.", "character + Fearless."];
const LEAD = ["character conduct- Leads thieves.", "wealth + First among those who enjoy plenty.", "learning + First among the learned.", "wealth + First among the rich.", "work + First among rulers.", "health illness- Wants in vigour.", "character + First among the brave.", "work ~ Heads those who labour.", "work ~ Heads those who serve.", "character conduct- Leads wrongdoers.", "character conduct- Leads the cruel.", "character + First among the fearless."];
as("division");
for (const [list, top] of [[NINTH, false], [LEAD, true]] as const) list.forEach((x, i) => { const [t, ...text] = x.split(" "); w("21.7", t, `${text[0].length > 1 ? `${text[0]}[${t}]` : text[0]} ${text.slice(1).join(" ")}`, (k) => say(k.nav("As") === i && k.vargottama("As") === top, `the rising ninth part is ${k.signName(i)}${top ? ", the same as the rising sign" : ""}`, LORDS[i])); });
/** Parts of thirty: a planet in its own, and the Sun or Moon in another's. */
const thirty = (g: Graha, lord: Graha) => (k: Kit) => say(LORDS[k.varga(30, g)] === lord, `${k.put(g)}, in the thirtieth part ruled by ${lord === g ? "itself" : k.name(lord)}`, g);
w("21.8", "character marriage", "+ Married, strong, full of spirit, bright and daring, with ornaments.", thirty("Ma", "Ma"));
w("21.8", "character", "- Uneven of temper, sorrowful and careless of dress, though with belongings. || illness- Often unwell. || loss-[marriage] The husband or wife may be lost. || conduct-[marriage] Drawn to others' partners.", thirty("Sa", "Sa"));
w("21.9", "wealth fame mind health", "+ Wealth, a good name, happiness and wisdom; bright, honoured, healthy, hard-working and fond of comfort.", thirty("Ju", "Ju"));
w("21.9", "learning mind fame", "+ Clever in arts, poetry, debate, crafts and books, subtle, daring and much respected.", thirty("Me", "Me"));
w("21.10", "children health wealth self", "+ Many children, comfort, health, fortune, wealth and good looks, with a graceful body and keen senses.", thirty("Ve", "Ve"));
for (const [l, t, su, mo] of [["Ma", "character", "+ Brave.", "- Slow to act."], ["Sa", "character", "- Uneven of temper.", "conduct- Harms others."], ["Ju", "character wealth", "+ Of good qualities.", "+ Rich."], ["Me", "learning fortune", "+ Happy.", "+ Learned."], ["Ve", "self fame", "+ Of lovely form.", "+ Well liked."]] as const) { w("21.10", t, su, thirty("Su", l)); w("21.10", t, mo, thirty("Mo", l)); }
as(null);

// ---------------------------------------------------------------- 22: planets that help each other
w("22.1", "fortune", "+ Strong planets in the angles help one another, the one in the tenth most of all.", some(2, () => SEVEN, (k, g) => k.kendra(g) && (k.strong(g) || k.root(g))));
w("22.4", "fortune", "+ A fortunate birth: the ascendant keeps its sign in the ninth-part chart.", "As vargottama", (k) => say(true, `${k.name(k.lord(1))} rules it`, k.lord(1)));
w("22.4", "fortune", "+ A fortunate birth: a gentle planet follows the Sun.", (k) => { const g = k.in(2, "Su", soft7(k)); return say(g.length, `${k.names(g)} in house 2 from the Sun`, ...g); });
w("22.4", "fortune", "+ A fortunate birth: no angle is empty.", (k) => { const g = SEVEN.filter((x) => k.kendra(x)); return say(new Set(g.map((x) => k.h(x))).size === 4, places(k, g), ...g); });
w("22.5", "fortune", "+ The middle years are the happiest.", "Ju in angle; L1 in angle", (k) => { const l = k.lord(1, "Mo"); return say(k.kendra(l), `${k.put(l)}, rules the Moon's sign`, l); });

// ---------------------------------------------------------------- 23: hard yogas
const fed = (k: Kit, h: number, from: "As" | "Mo"): Fact | null => { const s = k.at(h, from), g = [...new Set([...soft7(k), LORDS[s]])].filter((x) => k.touch(x, s)); return g.length ? { text: `${k.names(g)} on house ${h} from ${from === "As" ? "the ascendant" : "the Moon"}`, by: g } : null; };
for (const [h, t, good, bad] of [[5, "children", "+ Happiness through children is shown.", "loss-[children] Happiness through children is missing."], [7, "marriage", "+ Happiness in marriage is shown.", "loss-[marriage] Happiness in marriage is missing."]] as const) {
  w("23.1", t, good, (k) => fed(k, h, "As") ?? fed(k, h, "Mo"));
  w("23.1", t, bad, (k) => say(!fed(k, h, "As") && !fed(k, h, "Mo"), `neither its lord nor a gentle planet is on house ${h}, from the ascendant or from the Moon`, k.lord(h)));
}
w("23.1", "marriage", "loss-[marriage] The husband or wife may be lost.", "As sign Vi; Su in 1; Sa sign Pi");
w("23.1", "children", "loss-[children] A child may be lost.", "As sign Vi; Su in 1; Ma in 5");
w("23.2", "marriage", "loss-[marriage] The husband or wife may be lost by an accident.", (k) => { const g = HARD.filter((x) => [4, 8].includes(k.h(x, "Ve"))); return say(new Set(g.map((x) => k.h(x, "Ve"))).size === 2, `${k.names(g)} in the 4th and 8th from Venus`, "Ve", ...g); }, "Ve untouch soft");
w("23.2", "marriage", "loss-[marriage] The husband or wife may be lost by an accident.", (k) => { const a = k.in(2, "Ve", HARD), b = k.in(12, "Ve", HARD); return say(a.length && b.length, `Venus stands between ${k.names(a)} and ${k.names(b)}`, "Ve", ...a, ...b); }, "Ve untouch soft");
w("23.3", "health marriage", "illness-[health marriage] Both husband and wife may have the sight of one eye only.", (k) => say((k.h("Mo") === 12 && k.h("Su") === 6) || (k.h("Mo") === 6 && k.h("Su") === 12), places(k, ["Mo", "Su"]), "Mo", "Su"));
w("23.3", "marriage", "illness-[marriage] The husband or wife has a fault in a limb.", "Ve Su in 7 | Ve Su in 5 | Ve Su in 9");
w("23.4", "children", "loss-[children] The marriage may be without children.", "Sa in 1; Ve in 7; Ve sign Cn Sc Pi; H5 lone soft", (k) => say(k.deg("Ve") >= 80 / 3, "Venus is in the last ninth part of its sign", "Ve"));
w("23.4", "marriage children", "loss-[marriage children] Without spouse or children.", (k) => { const g = HARD.filter((x) => [12, 7, 1].includes(k.h(x))); return say(g.length === 3 && new Set(g.map((x) => k.h(x))).size === 3, places(k, g), ...g); }, "Mo in 5", (k) => say(!k.waxing, "the Moon is waning", "Mo"));
w("23.5", "marriage", "conduct-[marriage] Drawn to others' partners.", "Ve in 7; Ve navhost Ma/Sa; Ve seen Ma/Sa");
w("23.6", "family", "loss-[family] The family line may end here.", "Mo in 10; Ve in 7", some(1, () => HARD, (k, g) => k.h(g) === 4));
w("23.6", "work", "+ A craftsman.", (k) => { const s = k.varga(3, "Me"); return say(k.kendra("Sa") && k.sees("Sa", s), `Mercury is in the third of ${k.signName(s)}, and Saturn looks at that sign from an angle`, "Me", "Sa"); });
w("23.6", "work", "conduct- Takes to low ways.", "Su Mo in 7; Su seen Sa");
w("23.7", "health", "illness- A disease of the lower body.", "Ve Ma in 7", (k) => { const g = k.seenBy(k.at(7), HARD); return say(g.length, `${k.names(g)} look at house 7`, ...g); });
w("23.7", "health", "illness- A disease of the private parts.", "Mo nav Cn Sc", (k) => { const g = k.with("Mo", HARD); return say(g.length, `the Moon is with ${k.names(g)}`, "Mo", ...g); });
w("23.7", "health", "illness- White patches of the skin.", "Mo in 1; Su in 7; Ma/Sa in 12; Ma/Sa in 2");
w("23.7", "health", "illness- A fault in a limb.", "Mo in 10; Ma in 7; Sa in 2 from Su");
w("23.8", "health", "illness- Short breath, wasting, or swellings of the belly.", "Su sign Cp", (k) => { const a = k.in(2, "Mo", ["Ma", "Sa"]), b = k.in(12, "Mo", ["Ma", "Sa"]); return say(a.length && b.length, `the Moon stands between ${k.names(a)} and ${k.names(b)}`, "Mo", ...a, ...b); });
w("23.8", "health", "illness- A wasting of the body.", (k) => say((k.sign("Su") === 3 && k.sign("Mo") === 4) || (k.nav("Su") === 3 && k.nav("Mo") === 4), `Sun and Moon are in each other's sign${k.sign("Su") === 3 && k.sign("Mo") === 4 ? "" : " in the ninth-part chart"}`, "Su", "Mo"));
w("23.8", "self", "illness- Thin of body.", "Su Mo sign Cn | Su Mo sign Le");
w("23.9", "health", "illness- A disease of the skin.", (k) => say((k.sign("Mo") === 8 && Math.floor(k.deg("Mo") / (10 / 3)) === 4) || [11, 3, 9, 0].includes(k.nav("Mo")), `the Moon is in ${k.signName(k.sign("Mo"))}, in the ninth part of ${k.signName(k.nav("Mo"))}`, "Mo"), "Mo with Ma Sa | Mo seen Ma Sa");
w("23.10", "health", "illness- The sight may fail.", "Su Mo Ma Sa in 8 6 2 12", (k) => say(new Set(["Su", "Mo", "Ma", "Sa"].map((g) => k.h(g as Graha))).size === 4, "each holds a house of its own", "Su", "Mo", "Ma", "Sa"));
w("23.11", "health", "illness- Trouble of the ears.", every(() => HARD, (k, g) => [9, 11, 3, 5].includes(k.h(g)) && !k.seenBy(g, soft7(k)).length));
w("23.11", "health", "illness- Uneven teeth.", some(2, () => HARD, (k, g) => k.h(g) === 7 && !k.seenBy(g, soft7(k)).length));
const trines = (k: Kit): Found => { const a = k.in(5, "As", HARD), b = k.in(9, "As", HARD); return say(a.length && b.length, `${places(k, [...a, ...b])}`, ...a, ...b); };
w("23.12", "mind", "illness- The mind may seem possessed.", "Mo in 1; Mo with Ra/Ke", trines);
w("23.12", "health", "illness- The sight may fail.", "Su in 1; Su with Ra/Ke", trines);
w("23.13", "mind", "illness- Troubled by wind, which unsettles body and mind.", "Ju in 1; Sa in 7");
w("23.13", "mind", "illness- The mind may be unbalanced.", "Ju in 1; Ma in 7");
w("23.13", "mind", "illness- The mind may be unbalanced.", "Sa in 1; Ma in 9 5 7");
w("23.13", "mind", "illness- The mind may be unbalanced.", "Mo Sa in 12", (k) => say(!k.waxing, "the Moon is waning", "Mo"));
const eyed = (x: "As" | Graha) => (k: Kit): Found => { const g = k.seenBy(x, HARD); return say(g.length, `${k.names(g)} ${g.length > 1 ? "look" : "looks"} at ${x === "As" ? "the ascendant" : k.name(x)}`, ...g); };
w("23.15", "health", "illness- Poor teeth.", "As sign Ta Ar Sg", eyed("As"));
w("23.15", "self", "- Loses the hair early.", "As host Su/Ma/Sa | As sign Sg Ta", eyed("As"));
w("23.15", "health", "illness- Weak sight.", "Su in 9 5", eyed("Su"));
w("23.15", "health", "illness- Many ailments.", "Sa in 9 5", eyed("Sa"));
w("23.15", "health", "illness- A fault in a limb.", "Ma in 9 5", eyed("Ma"));
w("23.16", "fortune", "loss-[fortune] May lose freedom for a time.", (k) => { const g = hard7(k), at = [12, 5, 2, 9].map((h) => k.in(h, "As", g)); return say(at.every((x) => x.length), places(k, at.flat()), ...at.flat()); });
w("23.17", "work", "- Works for wages under others.", (k) => { const g = k.in(10, "As", HARD); return say(g.length && !k.seenBy(k.at(10), soft7(k)).length, `${places(k, g)}; no gentle planet looks at it`, ...g); });

// ---------------------------------------------------------------- 24: the chapter on women; what fits either partner is given for both
w("24.2", "character", "+ For a woman: womanly in nature and ways.", "As Mo even");
w("24.2", "character", "+ For a woman: of fine character, and wears fine ornaments.", "As Mo even; As seen soft; Mo seen soft");
w("24.2", "character", "~ For a woman: bold in build and manner, with the ways of a man.", "As Mo odd");
w("24.2", "character", "women- For a woman: hard of nature and short of good qualities.", "As Mo odd; As touch Su/Ma/Sa; Mo touch Su/Ma/Sa");
/** Parts of thirty for the ascendant and the Moon: sign lord, part lord, and the good results only. */
const PART: [string, Graha, Graha, string, string][] = [
  ["3", "Ma", "Ju", "character", "Good and true."], ["4", "Ve", "Ju", "character", "Of good qualities."], ["4", "Ve", "Me", "learning", "Knows the arts."], ["4", "Ve", "Ve", "fame", "Well known for good qualities."], ["4", "Me", "Ju", "character", "Faithful."], ["4", "Me", "Me", "character", "Rich in good qualities."],
  ["5", "Mo", "Ju", "character", "Has many good qualities."], ["5", "Mo", "Me", "work", "Skilled in crafts."], ["5", "Su", "Ju", "marriage", "Married to one who rules."], ["5", "Ju", "Ma", "character", "Has many good qualities."], ["5", "Ju", "Ju", "character", "Has very great qualities."], ["5", "Ju", "Me", "learning", "Has special knowledge."], ["5", "Ju", "Ve", "character", "Faithful."], ["5", "Sa", "Ju", "marriage", "Devoted to the husband."],
];
for (const [v, sign, part, t, text] of PART) w(`24.${v}`, t, `+ For a woman: ${text[0].toLowerCase()}${text.slice(1)}`, (k) => { const x = (["As", "Mo"] as const).filter((y) => LORDS[k.sign(y)] === sign && LORDS[k.varga(30, y)] === part); return say(x.length, x.map((y) => `${y === "As" ? "the ascendant" : "the Moon"} is in ${k.signName(k.sign(y))}, in the thirtieth part ruled by ${k.name(part)}`).join("; "), part, ...(x.includes("Mo") ? ["Mo" as Graha] : [])); });
const SEVENTH = (k: Kit) => `house 7 is ${k.signName(k.at(7))}`;
w("24.8", "marriage", "women-[marriage] The husband or wife lacks courage.", (k) => { const s = k.at(7), l = LORDS[s]; return say(!k.inSign(s, SEVEN).length && !k.seenBy(s, soft7(k)).length && !k.touch(l, s) && k.unable(l), `${SEVENTH(k)}, empty, seen by no gentle planet, and its lord ${k.name(l)} is weak`, l); });
w("24.8", "marriage travel", "~ The husband or wife is often away from home.", "H7 movable", (k) => say(true, `${k.name(k.lord(7))} rules it`, k.lord(7)));
w("24.8", "marriage", "loss-[marriage] The husband or wife may leave.", "Su in 7");
w("24.8", "marriage", "loss-[marriage] The husband or wife may be lost early.", "Ma in 7");
w("24.8", "marriage", "loss-[marriage] Marriage comes very late or not at all.", "Sa in 7", eyed("Sa"));
const sevens = (k: Kit) => [k.in(7, "As", hard7(k)), k.in(7, "As", soft7(k))] as const;
w("24.9", "marriage", "loss-[marriage] The husband or wife may be lost.", (k) => { const [a, b] = sevens(k); return say(a.length > 1 && !b.length, places(k, a), ...a); });
w("24.9", "marriage", "loss~[marriage] Marries a second time.", (k) => { const [a, b] = sevens(k); return say(a.length && b.length, places(k, [...a, ...b]), ...a, ...b); });
w("24.9", "marriage", "loss-[marriage] The husband or wife may leave.", (k) => { const [a] = sevens(k), g = a.filter((x) => k.unable(x)), s = k.seenBy(k.at(7), soft7(k)); return say(g.length && s.length, `${places(k, g)}, weak; ${k.names(s)} look at it`, ...g, ...s); });
/** The ninth part that sets as the rising one rises. */
const nav7 = (k: Kit) => mod(k.nav("As") + 6, 12);
w("24.10", "marriage", "+ Loved by the husband or wife, and lovely of form.", (k) => { const l = LORDS[nav7(k)]; return say(["Ju", "Ve", "Me", "Mo"].includes(l) && k.soft(l), `the setting ninth part is ${k.signName(nav7(k))}, a sign of ${k.name(l)}`, l); });
const MATE: [Graha, string, string][] = [
  ["Sa", "11", "women-[marriage] The husband or wife is much older, and slow to learn."], ["Ma", "11", "women-[marriage] The husband or wife is quick to anger and looks at others."], ["Ve", "11", "+ The husband or wife is good-looking and very fortunate."], ["Me", "11", "+ The husband or wife is learned and skilled."],
  ["Mo", "12", "+ The husband or wife is loving and soft of nature."], ["Ju", "12", "+ The husband or wife has good qualities and self-control."], ["Su", "12", "+ The husband or wife is very gentle and works very hard."],
];
for (const [g, v, text] of MATE) w(`24.${v}`, "marriage", text, (k) => { const a = k.lord(7) === g, b = LORDS[nav7(k)] === g; return say(a || b, [a && SEVENTH(k), b && `the setting ninth part is ${k.signName(nav7(k))}`].filter(Boolean).join("; ") + `, a sign of ${k.name(g)}`, g); });
w("24.13", "character", "~ Fond of comfort, and a little envious.", "Mo Ve in 1");
w("24.13", "learning fortune character", "+ Skilled in the arts, happy and full of good qualities.", "Mo Me in 1");
w("24.13", "self learning", "+ Charming, well liked, and knows the arts.", "Ve Me in 1");
w("24.13", "wealth fortune character", "+ Many kinds of wealth, comfort and good qualities.", (k) => { const g = k.in(1, "As", soft7(k)); return say(g.length > 2, places(k, g), ...g); });
w("24.14", "marriage", "loss-[marriage] The husband or wife may be lost, in the years of the planet whose ninth part the eighth lord holds.", (k) => { const g = k.in(8, "As", hard7(k)), l = k.lord(8); return say(g.length, `${places(k, g)}; the eighth lord, ${k.name(l)}, holds a ninth part of ${k.name(LORDS[k.nav(l)])}`, ...g, l); });
w("24.14", "marriage", "death-[marriage longevity] Goes before the husband or wife.", (k) => { const g = k.in(8, "As", hard7(k)), s = k.in(2, "As", soft7(k)); return say(g.length && s.length, places(k, [...g, ...s]), ...g, ...s); });
w("24.14", "children", "~ For a woman: few children.", "Mo sign Vi Sc Le Ta");
w("24.15", "learning fame release", "+ For a woman: widely known, skilled in many branches of learning, and a knower of the highest truth.", "Ju Ma Ve Me able; As even");
w("24.16", "release", "~ Takes to a religious life, of the kind the planet in the ninth stands for.", (k) => { const a = k.in(7, "As", hard7(k)), b = k.in(9, "As", SEVEN); return say(a.length && b.length, places(k, [...a, ...b]), ...a, ...b); });

export const RULES: BookRule[] = done();

/*
 * Left out, and why.
 * 10.3d and 10.4a: whose sign and which planet is meant is not said. 11.12, 12.1 to 12.3, 12.12, 13.4, 16 and 17 apart from the results, 18.4b, 18.20b, 19.9, 20.10, 20.11, 21.5, 22.2, 22.3, 22.5b, 22.6, 24.1, 24.6: method, counting or explanation.
 * 15.1 and 15.2 on planets beaten in war: needs the war itself, and the text does not say whose. 19.4c: the twelfth-part reading repeats verses 1 to 3. 21.3: two schools disagree on Aquarius rising. 21.6b: needs the pictures of the thirds from chapter 27.
 * 23.5b and c: the line on husband and wife alike, and on "both seen by gentle planets", is unclear. 23.9b: "these signs in trines" has no clear subject. 23.6c and 23.14: birth to a servant, and slavery. 23.17a: needs a halo round the Moon.
 * 24.3 to 24.5: the harsh verdicts on women by thirtieth parts; only the good ones are given. 24.7, 24.8b, 24.9d, 24.10a and b, 24.15a: shameful.
 * 1 to 7, 9 and 25 to 28: definitions, conception, birth room, early death, length of life, points, manner of death, lost charts and pictures of the thirds.
 */
