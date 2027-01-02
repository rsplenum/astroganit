/**
 * Jataka Tattva of Mahadeva of Ratlam (19th century): short aphorisms, house by house.
 * Read from the one scan at hand (V. Subrahmanya Sastri's print), whose text layer keeps only part of the Sanskrit and turns the English into noise. Only an
 * aphorism whose Sanskrit can be read, by itself or with the English beside it or the index of first words behind it, is given: about one in eight of the book.
 * Verses are numbered as the book is built: 2 is the chapter on birth, 3.1 to 3.12 the twelve houses, 3.13 the mixed chapter, 4 the chapter on women, 5 the chapter on periods.
 * Where the scan lost a number it is counted from its neighbours and may be out by a few.
 * "From the Karakamsa" is judged in the ninth-part chart, where the atmakaraka stands. Ranks from Parijata up count the ten charts in which a planet is exalted or at home.
 */
import { cond, say, type Found, type Part } from "./facts.ts";
import { EXALT, LORDS, mod, ORDINAL, SEVEN, yes, type From, type Graha, type Kit } from "./kit.ts";
import { cruel60 } from "./jparijata-words.ts";
import { scribe } from "./phala.ts";
import type { BookRule, Kind } from "./rule.ts";
import { natural } from "../zodiac.ts";

const b = scribe("jtattva"), FIVE: Graha[] = ["Ma", "Me", "Ju", "Ve", "Sa"];
const when = (c: Part[]) => { const t = cond(...c); return (k: Kit) => { const r = t(k); return r && (r.by.length ? r : yes([k.lord(1)], ...r.because)); }; };
/** Any one of several whole conditions. */
const or = (...sets: Part[][]): Part => { const all = sets.map(when); return (k) => { for (const t of all) { const r = t(k); if (r) return { text: r.because.join("; "), by: r.by }; } return null; }; };
const kind = (c: Part[]): Kind => { const t = c.length === 1 && typeof c[0] === "string" && !/[;|]/.test(c[0]) ? c[0] : ""; return /^L\d+ in [^f]*$/.test(t) ? "lord" : /^\w\w in [^f]*$/.test(t) ? "house" : "yoga"; };
const w = (v: string, topics: string, text: string, ...c: Part[]) => { b.as(kind(c)); b.put(v, topics, text, when(c)); };
/** What a period brings, and what the chart must show for it. */
const per = (lords: Graha[], v: string, topics: string, text: string, is: (k: Kit) => Found) => { b.as("period"); b.put(v, topics, text, when([is]), { lords }); };

const at = (k: Kit, g: Graha[]) => g.map((x) => k.put(x)).join("; ");
const hard = (k: Kit, h: number, from: From = "As") => k.in(h, from, k.hards), soft = (k: Kit, h: number, from: From = "As") => k.in(h, from, k.softs);
/** One hard planet at least in each of these houses; the same for gentle ones. */
const hardIn = (...h: number[]) => (k: Kit): Found => { const g = h.map((x) => hard(k, x)); return say(g.every((x) => x.length), at(k, g.flat()), ...g.flat()); };
const softIn = (...h: number[]) => (k: Kit): Found => { const g = h.map((x) => soft(k, x)); return say(g.every((x) => x.length), at(k, g.flat()), ...g.flat()); };
const who = (k: Kit, t: string) => (t[0] === "L" ? k.lord(+t.slice(1)) : (t as Graha)), label = (k: Kit, t: string) => (t[0] === "L" ? k.putLord(+t.slice(1)) : k.put(t as Graha));
/** Several planets or lords in one sign. */
const one = (...t: string[]) => (k: Kit): Found => { const g = [...new Set(t.map((x) => who(k, x)))]; return say(g.length > 1 && k.joined(...g), `together: ${t.map((x) => label(k, x)).join(", ")}`, ...g); };
/** Lords in each other's houses. */
const swap = (a: string, c: string) => (k: Kit): Found => say(k.exchange(who(k, a), who(k, c)), `${label(k, a)} and ${label(k, c)}, each in the other's sign`, who(k, a), who(k, c));
const waning = (k: Kit): Found => say(!k.waxing, "the Moon is waning", "Mo");
const between = (x: string) => (k: Kit): Found => { const s = x[0] === "H" ? k.at(+x.slice(1)) : who(k, x), n = typeof s === "number" ? s : k.sign(s); return say(k.cradled(s), `${x[0] === "H" ? `house ${x.slice(1)}` : label(k, x)}, between gentle planets`, ...k.inSign(mod(n + 1, 12)), ...k.inSign(mod(n - 1, 12))); };
const TEN = [1, 2, 3, 7, 9, 10, 12, 16, 30, 60], RANK = ["", "", "Parijata", "Uttama", "Gopura", "Simhasana", "Paravata", "Devaloka", "Brahmaloka", "Airavata", "Airavata"];
const count = (k: Kit, g: Graha) => TEN.filter((n) => { const s = k.varga(n, g); return LORDS[s] === g || s === EXALT[g][0]; }).length;
/** A planet that has reached this rank, or a higher one. */
const rank = (t: string, n: number) => (k: Kit): Found => { const g = who(k, t), c = count(k, g); return say(c >= n, `${label(k, t)}, at home or exalted in ${c} of the ten charts (${RANK[c]})`, g); };
/** In such a house of the ninth-part chart, counted from the Karakamsa. */
const kk = (g: Graha[], ...h: number[]) => (k: Kit): Found => say(g.every((x) => h.includes(mod(k.nav(x) - k.karakamsa, 12) + 1)), `the Karakamsa is ${k.signName(k.karakamsa)}; in the ninth-part chart ${g.map((x) => `${k.name(x)} is in ${k.signName(k.nav(x))}`).join(", ")}`, ...g);
/** The lord of the ninth part that a planet holds. */
const holder = (k: Kit, t: string) => LORDS[k.nav(who(k, t))];
const holds = (t: string, ...h: number[]) => (k: Kit): Found => { const l = holder(k, t); return say(h.includes(k.h(l)), `${k.put(l)}, lord of the ninth part held by ${label(k, t)}`, l, who(k, t)); };
const foes = (a: number, c: number) => (k: Kit): Found => { const x = k.lord(a), y = k.lord(c); return say(x !== y && k.bond(x, y) < 0 && k.bond(y, x) < 0, `${k.putLord(a)} and ${k.putLord(c)} are foes`, x, y); };
const count7 = (is: (k: Kit, g: Graha) => boolean, n: number, text: string) => (k: Kit): Found => { const g = SEVEN.filter((x) => is(k, x)); return say(g.length === n, `${text}: ${at(k, g)}`, ...g); };
const inSign = (...g: string[]) => (k: Kit): Found => { const t = g.map((x) => who(k, x)); return say(t.every((x) => (k.more.gulika ?? -1) === k.sign(x)), `with Gulika: ${g.map((x) => label(k, x)).join(", ")}`, ...t); };

// ================================================================ 2. birth
w("2.73", "longevity", "death+ The dangers that Rahu brings in childhood are undone.", "Ra seen Ju");

// ================================================================ 3.1 the first house: body and mind
w("3.1.85", "character siblings", "+ Brave.", (k) => { const g = k.hards.filter((x) => mod(k.nav(x) - k.karakamsa, 12) === 2); return say(g.length, `the Karakamsa is ${k.signName(k.karakamsa)}; third from it in the ninth-part chart: ${k.names(g)}`, ...g); });
w("3.1.105", "character", "conduct- A thief.", kk(["Ke"], 1));
w("3.1.108", "character", "conduct- A thief.", "L4 in 6");
w("3.1.124", "character", "conduct- Not to be trusted.", kk(["Ju", "Ve"], 9));
w("3.1.143", "health marriage", "illness-[health marriage] Weak in sexual power.", "Sa Ve in 10");
w("3.1.179", "self", "~ Eats fast.", "H2 host soft; H2 seen soft");
w("3.1.211", "work", "~ Works the land.", kk(["Ju"], 9));
w("3.1.213", "character", "- Lazy.", "Ju with Sa");
w("3.1.214", "character", "- Lazy.", "L1 with Sa");
w("3.1.215", "character", "- Lazy.", "L1 weak");
w("3.1.235", "health", "illness- Disease of the eyes.", (k) => { const g = [2, 12].flatMap((h) => hard(k, h)).filter((x) => x !== "Sa" && k.sees("Sa", x)); return say(g.length, `in a house of the eyes, seen by Saturn: ${at(k, g)}`, ...g, "Sa"); });
w("3.1.242", "health", "illness- Blind.", "Su Ra in 1; Sa Ma in trine");
w("3.1.299", "self", "+ A smiling face.", "Su Mo sign Pi");
w("3.1.301", "self", "+ A handsome face.", "L2 in angle; L2 with soft");

// ================================================================ 3.2 money, 3.3 brothers and sisters, 3.4 mother, home and friends
w("3.2.95", "wealth father", "- Money is lost through the father.", (k) => say(k.bound(k.lord(12), k.lord(10)), `${k.putLord(12)}, bound to ${k.putLord(10)}`, k.lord(12), k.lord(10)));
w("3.3.7", "siblings", "+ Has brothers and sisters.", rank("L3", 6), "L3 touch soft");
w("3.3.9", "siblings", "+ Has brothers and sisters.", "L3 in 3; L3 able");
w("3.4.53", "home", "+ Happy.", between("L4"));
w("3.4.61", "character", "conduct- Deceitful.", "L4 in 6 | L9 in 6");
w("3.4.117", "home", "- Sells land.", "L4 in 2; L4 with hard; L4 fallen | L4 foe");
w("3.4.125", "family", "~ Supported by friends.", count7((k, g) => k.befriended(g), 2, "two planets in friends' signs"));
w("3.4.138", "family", "~ Supported by relatives.", count7((k, g) => k.befriended(g), 4, "four planets in friends' signs"));
w("3.4.143", "home health", "- No comfort in sleep.", "L1 with Sa Ra", inSign("L1"));

// ================================================================ 3.5 mind, learning, children
w("3.5.4", "mind learning", "+ Quick to grasp and to remember.", rank("L5", 4));
w("3.5.8", "mind", "+ Intelligent.", "Ju in angle trine");
w("3.5.24", "learning work", "~ An alchemist, versed in mercury and elixirs.", kk(["Ve", "Mo"], 1));
w("3.5.40", "learning", "+ Knows Vedanta and music.", kk(["Ju", "Su"], 2, 3, 5), (k) => say(k.nav("Ju") === k.nav("Su"), "both in one ninth part", "Ju", "Su"));
w("3.5.64", "learning", "+ Knows Vedanta.", rank("Ve", 3), "Ve in 1");
w("3.5.75", "release", "+ Given wholly to the Supreme.", rank("L10", 7), "L10 touch soft");
w("3.5.76", "release", "+ Given wholly to the Supreme.", rank("L9", 6), "L9 touch soft");
w("3.5.105", "children", "birth- No child is conceived.", "Sa L6 in 6; Mo in 7");
w("3.5.111", "children", "- Distress over children.", "L5 touch hard", (k) => say(cruel60(k, k.lord(5)), `${k.putLord(5)}, in a sixtieth part of cruel name`, k.lord(5)));
w("3.5.117", "children", "loss-[children] The line of the family ends.", hardIn(1), "Mo in 4; L1 in 5; L5 weak");
w("3.5.119", "children", "loss-[children] The line of the family ends.", "Ve in 7; Mo in 10", hardIn(4));
w("3.5.121", "children", "- Little happiness from children.", "Mo L3 in angle trine");
w("3.5.127", "children", "loss-[children] Without children.", "Sa Ma in 9 | Sa Ma in 10");
w("3.5.133", "children", "loss-[children] A pregnancy may be lost.", hardIn(5), "H5 seen hard");
w("3.5.135", "children", "loss-[children] Children are lost at birth.", (k) => { const g = hard(k, 5); return say(g.length > 1, at(k, g), ...g); });
w("3.5.143", "children", "loss-[children] Without children.", "Ju L5 with hard; Ju L5 weak");
w("3.5.160", "children", "+ Children come.", (k) => { const x = k.lord(1), y = k.lord(5); return say(x !== y && k.sees(x, y) && k.sees(y, x), `${k.putLord(1)} and ${k.putLord(5)} look at each other`, x, y); });
w("3.5.167", "children", "+ Children come.", "L5 strong");
w("3.5.168", "children", "+ Children come.", rank("L5", 4));
w("3.5.169", "children", "+ Children come.", holds("L5", 1), holds("L1", 5));
w("3.5.204", "children father", "~ Parent and child stay indifferent to each other.", (k) => { const x = k.lord(1), y = k.lord(5); return say(x !== y && k.bond(x, y) === 0 && k.bond(y, x) === 0, `${k.putLord(1)} and ${k.putLord(5)} are neither friends nor foes here`, x, y); });
w("3.5.210", "children", "loss-[children] Without children.", "Mo Sa in 11");

// ================================================================ 3.6 enemies, wounds, illness, dangers
w("3.6.4", "mother", "- At odds with the mother.", "L4 seen hard");
w("3.6.6", "father", "- The father turns foe.", or([foes(1, 10)], ["L10 in 6"], ["L10 in 6 from L1"]));
w("3.6.10", "rivals", "- Enemies give trouble.", "L6 in angle; L6 seen hard");
w("3.6.11", "rivals", "- Enemies give trouble.", hardIn(6));
w("3.6.11", "rivals", "- Enemies give trouble.", "L1 in 6; L6 in 1");
w("3.6.14", "marriage", "- The partner turns foe.", foes(1, 7));
w("3.6.24", "health", "illness- Sores on the feet.", "Sa in 1 8; Sa with L6");
"head|face|arms|chest|belly|waist|lower belly|private parts|thighs|knees|shins|feet".split("|").forEach((x, i) => w("3.6.25", "health", `illness- A sore or wound on the ${x}.`, `L6 sign ${"Ar Ta Ge Cn Le Vi Li Sc Sg Cp Aq Pi".split(" ")[i]}; L6 touch hard`));
w("3.6.31", "health", "illness- A sore on the left side of the body.", "Ma in 11 6; Ve in 12");
w("3.6.61", "health", "illness- Disease of the teeth or lips.", "Ra in 6 | Ke in 6");
w("3.6.67", "health", "illness- Disease of the private parts.", hardIn(8));
w("3.6.70", "health", "illness- Epilepsy.", "Mo with Sa; Mo seen Ma");
w("3.6.71", "health", "illness- Epilepsy.", "Mo Ra in 8");
w("3.6.72", "health", "illness- Epilepsy.", hardIn(8), "Mo with Ve; Mo in angle");
w("3.6.78", "health", "illness- Disease of the throat.", hardIn(3));
w("3.6.96", "health", "illness- A limb is lost or harmed.", "Sa in 2; Mo in 10; Ma in 7");
w("3.6.97", "health", "illness- Wasting of the body.", "Su sign Cn; Mo sign Le");
w("3.6.106", "health", "illness- Diabetes or another urinary disease.", "Ma in 10; Ma touch Sa");
w("3.6.113", "health", "illness- A wet, ulcerous disease of the skin.", "Mo Ma Sa Ve sign Cn Sc Pi; Mo Ma Sa Ve touch hard");
w("3.6.120", "health", "illness- A red and black disease of the skin.", one("Sa", "Su", "Ma"));
w("3.6.134", "health", "illness- Itch.", "Mo in 9; Mo with hard");
w("3.6.146", "health", "illness- Disease of the spleen, asthma and the like.", "Su sign Cp; Sa Ma in 2 12 from Mo; not Sa with Ma");
w("3.6.151", "longevity", "death- Danger from water.", "Mo in 8");
w("3.6.153", "longevity", "death- Danger from snakes.", "L3 in 1; L3 with Ra");
w("3.6.154", "wealth", "- Danger from thieves.", hardIn(1), (k) => say(k.more.gulika !== undefined && [1, 5, 9].includes(mod(k.more.gulika - k.sign("As"), 12) + 1), `Gulika in ${k.more.gulika === undefined ? "" : k.signName(k.more.gulika)}, in a trine`));
w("3.6.155", "mind", "- Danger from spirits and thieves.", "Ke in 1; Ke with hard");
w("3.6.156", "wealth", "- Trouble from thieves.", "L6 with Ra");
w("3.6.156", "home", "- Trouble from fire.", "L6 with Ke");
w("3.6.163", "health", "illness- Danger from dogs.", "Sa in 2; Sa touch hard");
w("3.6.166", "health", "illness- Danger from jackals and the like.", "L6 with Su");
w("3.6.168", "health", "illness- Danger from wild animals.", "Sa in 6; Sa with Ra/Ke");
w("3.6.172", "home", "- Danger from a house that falls in.", "Su in 8 5 9");
w("3.6.175", "longevity", "death- Danger from water.", "Mo in 1; Mo seen hard");
w("3.6.211", "work", "+ Leads an army.", "Ma strong");

// ================================================================ 3.7 marriage and trade
w("3.7.19", "character", "conduct- Loose in love.", "L7 L2 L10 in 10");
w("3.7.20", "character", "conduct- Loose in love.", "L7 with Ra/Ke; L7 seen hard");
w("3.7.48", "character", "conduct- Very loose in love.", "L7 with hard");
w("3.7.64", "marriage", "~ As many marriages as there are such planets.", (k) => { for (const h of [7, 8]) { const g = k.in(h, "As", SEVEN).filter((x) => k.able(x)), l = k.lord(h); if (g.length > 1 && k.sees(l, k.at(h))) return { text: `strong in house ${h}, under its lord's look: ${at(k, g)}`, by: [...g, l] }; } return null; });
w("3.7.68", "marriage", "~ Marries twice.", "L8 in 1 7");
w("3.7.69", "marriage", "~ Marries twice.", "L1 in 6");
w("3.7.70", "marriage", "~ Marries twice.", "L2 in 6", hardIn(7));
w("3.7.75", "marriage", "~ Marries three times.", (k) => { for (const h of [2, 7]) { const g = hard(k, h), l = k.lord(7); if (g.length > 2 && !k.sees(l, k.at(h)) && !g.includes(l)) return { text: `${at(k, g)}; the seventh lord, ${k.name(l)}, does not look there`, by: [...g, l] }; } return null; });
w("3.7.79", "marriage", "~ Marries many times.", or([(k) => { const g = k.in(1, "As", SEVEN).filter((x) => k.exalted(x)); return say(g.length, `exalted in the first house: ${k.names(g)}`, ...g); }], ["L1 exalted"]));
w("3.7.81", "marriage", "~ Marries many times.", (k) => say(k.lord(7) === "Sa", "Saturn rules the seventh", "Sa"), "Sa with hard");
w("3.7.83", "marriage", "~ Marries many times.", "L3 L12 in 3; L3 L12 seen Ju/L9");
w("3.7.87", "marriage", "illness-[marriage] The partner may have a flaw of limb.", kk(["Ma"], 7));
w("3.7.88", "marriage", "+ The partner is faithful.", kk(["Su"], 7));
w("3.7.89", "marriage", "~ The partner is the older of the two.", kk(["Sa"], 7));
w("3.7.102", "marriage", "+ A good partner.", or(["Ve strong"], [rank("Ve", 4)]));
w("3.7.103", "marriage", "+ The partner is faithful.", "L7/Ve able; L7/Ve touch Ju", (k) => say([k.lord(7), "Ve" as Graha].some((g) => g !== "Ju" && k.able(g) && k.touch("Ju", g)), "strength and Jupiter's favour fall on one planet", "Ju"));
w("3.7.104", "marriage", "+ The partner is faithful.", "Su in 7; Su seen soft");
w("3.7.137", "marriage", "+ Marries young.", or([rank("L7", 6), "L7 able"], [rank("L2", 6), "L2 able"]));
w("3.7.143", "marriage", "loss-[marriage] The partner may be lost.", or([(k) => { const g = k.in(1, "As", SEVEN).filter((x) => k.fallen(x)); return say(g.length, `in its fall in the first house: ${k.names(g)}`, ...g); }], ["L1 fallen"]));
w("3.7.145", "marriage", "loss-[marriage] Partners are lost, one for each hard planet that stands with Venus.", "Ve in bad; Ve with L7/L2; Ve with hard");
w("3.7.148", "marriage", "death-[marriage] The partner may be lost.", (k) => { const a = hard(k, 4, "Ve"), c = hard(k, 8, "Ve"); return say(a.length && c.length, `hard planets fourth and eighth from Venus: ${at(k, [...a, ...c])}`, "Ve", ...a, ...c); });
w("3.7.153", "marriage", "loss-[marriage] The partner may be lost.", "Ve in 4; Ve fallen | Mo in 4; Mo fallen");
w("3.7.155", "marriage", "illness-[marriage] The partner is troubled by spirits.", "Sa in 7 | Ma in 7 | Ra in 7 | Ke in 7");
w("3.7.167", "work", "~ A trader.", "Me with Ma");

// ================================================================ 3.8 the span and the end of life
const end = (v: string, t: string, ...c: Part[]) => w(v, "longevity", `death- ${t}`, ...c);
const long = (v: string, ...c: Part[]) => w(v, "longevity", "death+ Lives long.", ...c), brief = (v: string, ...c: Part[]) => end(v, "Life is short.", ...c);
long("3.8.1", "Mo in 5; Ju in 5 9; Ma in 10");
brief("3.8.2", "L8 in 11; L8 hard");
long("3.8.2", "L8 in 11; L8 soft");
long("3.8.9", "Sa in angle", one("Sa", "L10", "L1", "L8"));
brief("3.8.20", "L1 L8 in 6 12");
brief("3.8.21", "Sa Ma in 1; Mo in 8");
brief("3.8.23", "L1 in 8");
brief("3.8.24", hardIn(6, 8, 12), "L1 weak");
brief("3.8.27", (k) => { const g = [...hard(k, 12), ...hard(k, 2)]; return say(hard(k, 12).length && hard(k, 2).length && g.every((x) => !k.softs.some((y) => k.sees(y, x))), `unseen by any gentle planet: ${at(k, g)}`, ...g); });
end("3.8.28", "The child may be lost within a year.", "Sa Su Ma in 6 | Sa Su Ma in 8");
end("3.8.30", "Dies early.", "Ra in 1; Mo in 6 8");
end("3.8.36", "Death comes by a weapon.", "Ma Sa in 1; Mo in 8");
end("3.8.37", "Death comes by the bite of a dog.", "Ju Ma in 10; Su in 7");
end("3.8.45", "Dies in bed.", "Ve Me in 8");
end("3.8.51", "Dies on the road or in a temple of Shiva.", "Me Su in 9");
w("3.8.53", "longevity", "death+ Dies a good death.", "Mo L9 in 8");
end("3.8.55", "Death comes by a vehicle.", "L4 in 6; L4 with Sa");
end("3.8.59", "Death comes by a fall into a well.", "Sa in 4; Mo in 7; Ma in 10");
end("3.8.60", "Killed by own people.", "Su Mo sign Vi; Su seen hard");
end("3.8.61", "Death comes by drowning.", "Su Mo in 1; As dual");
end("3.8.62", "Death comes by dropsy.", "Mo sign Cp; Sa sign Cn");
end("3.8.64", "Death comes by disease of the blood.", "Mo sign Vi", (k) => say(k.hemmed("Mo"), "the Moon stands between hard planets", "Mo"));
end("3.8.66", "Death comes on account of a woman.", "Mo in 7; Mo with hard; Ve sign Ar; Su in 1");
end("3.8.67", "Death comes by a spear.", "Su Ma in 4; Sa in 10");
end("3.8.70", "Death comes by a blow from a log.", "Ma in 10; Su in 4; Ma/Su seen Sa");
end("3.8.73", "Death comes by a weapon, by fire or by a ruler's anger.", "Sa in 10; Su in 7; Ma in 4");
end("3.8.74", "Death comes by a fall from a vehicle.", "Ma in 4; Su in 10");
end("3.8.75", "Death comes by worms in a wound.", "Sa in 2; Mo in 4; Ma in 10");
end("3.8.76", "Crushed in a machine.", "Ma in 7; Mo Sa in 1");
end("3.8.77", "Dies amid filth.", "Ma sign Li; Sa sign Ar; Mo sign Cp Aq");
end("3.8.91", "Death comes by the bite of a snake.", "Sa Su Ra in 7");
([["3.8.100", 0, "disease of the spleen, poison or bile", "water", "a fall into a well or the like"], ["3.8.101", 1, "a donkey, a horse or the like", "bile, fire or thieves", "a fall from a height or from a horse"], ["3.8.102", 2, "cough or hard breathing", "all three humours at once", "a vehicle or a fall from a mountain"]] as [string, number, ...string[]][])
  .forEach(([v, s, ...how]) => how.forEach((x, i) => end(v, `Death comes by ${x}.`, (k) => say(k.at(8) === s && k.third("As") === i + 1, `the eighth house opens in the ${ORDINAL[i + 1]} third of ${k.signName(s)}`, k.lord(8)))));
w("3.8.114", "release", "death+[release] Reaches the higher world after death.", or([softIn(8)], [(k) => { const g = k.softs.filter((x) => mod(k.nav(x) - k.karakamsa, 12) === 7); return say(g.length, `the Karakamsa is ${k.signName(k.karakamsa)}; eighth from it in the ninth-part chart: ${k.names(g)}`, ...g); }]));
w("3.8.119", "release", "death+[release] Becomes one with the Supreme.", "H10 sign Pi; Me/Ma in 10");
end("3.8.124", "Struck by a stone.", "Su in 10; Ma in 4");
end("3.8.131", "Death comes by water.", "L1 weak", hardIn(4));
end("3.8.132", "Death comes by water.", "L4 weak", hardIn(4));
end("3.8.133", "Death comes by water.", "L4 in angle; L4 with hard");
end("3.8.135", "Death comes by water.", (k) => { const l = k.lord(4), n = holder(k, "L4"); return say(k.touch(n, l), `${k.putLord(4)}, joined or seen by ${k.name(n)}, lord of its ninth part`, l, n); });
end("3.8.146", "Struck down by poison or a weapon.", "Ma Su in 11");
end("3.8.147", "Struck by wood or stone.", "Ra in 11 | Sa in 11");
end("3.8.149", "Danger from vehicles.", waning, "Mo in 4");

// ================================================================ 3.9 virtue, faith, fortune
w("3.9.3", "character", "+ Virtuous.", rank("Ve", 4));
w("3.9.4", "character", "+ Virtuous.", rank("Ju", 5));
w("3.9.7", "character", "+ Virtuous.", (k) => { const g = k.seenBy(k.at(9)), s = g.filter((x) => k.soft(x)); return say(s.length > g.length - s.length, `gentle looks on the ninth house outnumber hard ones: ${k.names(s)}`, ...s); });
const sin = (v: string, t: string, ...c: Part[]) => w(v, "character", `conduct- ${t}`, ...c);
sin("3.9.8", "Does wrong.", "Mo Ma in 1; Sa in 7");
sin("3.9.10", "Does great wrong.", (k) => say(k.nav("Su") === k.nav("Mo"), `the Sun and Moon are both in ${k.signName(k.nav("Su"))} in the ninth-part chart`, "Su", "Mo"), "Su with Ma/Sa/Ra/Ke; Mo with Ma/Sa/Ra/Ke");
sin("3.9.12", "Does wrong.", "Ma with Su");
sin("3.9.19", "Has hidden faults and bad habits.", "Sa in 12");
sin("3.9.21", "Does wrong.", waning, "Mo with Ma");
sin("3.9.22", "Does wrong.", inSign("L2"), "L2 with hard");
sin("3.9.23", "Does wrong.", "Ju in 1; Sa in 7");
w("3.9.28", "release", "~ Worships Gauri.", kk(["Ke", "Mo"], 1));
w("3.9.36", "learning character", "+ Devoted to the teacher.", "H9 host soft; H9 touch Ju");
w("3.9.45", "release", "~ Worships a male deity.", "Su/Ma/Ju in 5 | L5 with Su/Ma/Ju");
w("3.9.46", "work fame", "+ Heads a religious body.", "Ju exalted | Ve exalted | Ju navhost Mo/Me/Ve | Ve navhost Mo/Me/Ju", "L9 able");
w("3.9.59", "fame", "loss-[fame] Loses good name.", "Sa in 2 from Mo | Sa in 2 from Ve");
w("3.9.62", "fortune marriage", "loss-[fortune marriage] Fortune turns bad after marriage.", "L1 L2 L7 in bad");
w("3.9.66", "fortune", "- Unfortunate.", "L1 weak");
w("3.9.68", "fortune", "+ Fortunate.", "L2 in 11; L2 touch L10");
w("3.9.87", "travel release", "+ Bathes in the Ganges.", (k) => say(k.light > 0.93, "the Moon is full or nearly so", "Mo"), "Mo Ju in 10");
w("3.9.88", "travel release", "+ Bathes in the Ganges.", "Ju in 10");
w("3.9.99", "travel release", "+ Goes on a great pilgrimage.", one("L9", "L10"));
sin("3.9.112", "Only looks like one who has renounced the world.", kk(["Ke"], 1), (k) => { const s = k.karakamsa, g = SEVEN.filter((x) => k.signSees(k.nav(x), s)); return say(g.length === 1 && g[0] === "Sa", "Saturn alone looks at it", "Sa"); });

// ================================================================ 3.10 work, honour, father, kings
w("3.10.3", "work", "~ A trader.", one("L10", "L1"));
w("3.10.10", "fame", "+ Held in honour.", between("H10"));
w("3.10.11", "fame", "+ Held in honour.", rank("L10", 3));
w("3.10.23", "fame", "+ Good fame.", rank("L10", 6));
w("3.10.31", "fame", "loss-[fame] Becomes notorious.", (k) => say(k.hemmed(k.at(10)), "the tenth house stands between hard planets", ...k.in(9), ...k.in(11)));
w("3.10.43", "work", "+ Carries out the ruler's work.", "Ju in 1 4");
w("3.10.55", "father", "- Little happiness from the father.", "L4 in bad");
w("3.10.56", "father", "+ Happiness from the father.", "L10 soft; L10 touch soft");
w("3.10.57", "father", "+ Happiness from the father.", rank("L10", 6));
w("3.10.59", "father", "+ Happiness from the father.", rank("Su", 4));
w("3.10.60", "father", "conduct-[father] The father goes after other women.", "L10 L6 in 10");
w("3.10.71", "father", "death-[father] The father does not live.", "Su in 7; Ma in 10; Ra in 12");
w("3.10.72", "father", "death-[father] The father dies at the time of the marriage.", "Ju in 1; Me Ma Sa in 2");
const king = (v: string, text: string, ...c: Part[]) => w(v, "work fame", text, ...c), RULER = "+ A ruler.", LIKE = "+ The equal of a king.", GREAT = "+ A king over kings.";
king("3.10.84", LIKE, or(["Mo Ju in 5"], [rank("Mo", 3), rank("Ju", 3)]));
king("3.10.86", LIKE, softIn(10, 11, 3));
king("3.10.94", LIKE, "Ju in 12; Sa in 11; L3 in 1 2 3 4 5 6 7 8 9 10 11 12", (k) => say(k.lord(3) === "Su", `the Sun rules the third: ${k.put("Su")}`, "Su"));
king("3.10.95", GREAT, (k) => { const g = SEVEN.filter((x) => k.exalted(x)); return say(g.length > 5, `exalted: ${at(k, g)}`, ...g); });
king("3.10.96", GREAT, "L10 in 5; L4 in 10; L4 seen L5/L9");
king("3.10.102", GREAT, "Sa in 9; Ma exalted; Me Ju Ve in 5");
king("3.10.112", RULER, or([swap("L9", "L10")], [(k) => { const x = k.lord(9, "Mo"), y = k.lord(10, "Mo"); return say(k.exchange(x, y), `${k.putLord(9, "Mo")} and ${k.putLord(10, "Mo")}, each in the other's sign`, x, y); }]));
king("3.10.113", RULER, count7((k, g) => k.own(g), 7, "all seven at home"));
king("3.10.114", RULER, count7((k, g) => natural(g, LORDS[k.sign(g)]) > 0, 7, "all seven in friends' signs"));
const high = (k: Kit) => SEVEN.filter((g) => k.exalted(g));
king("3.10.115", "+ A ruler, if born of a ruling family.", (k) => { const g = high(k); return say(g.length > 2, `exalted: ${at(k, g)}`, ...g); });
w("3.10.116", "work character", "conduct~[work character] A ruler, but a cruel one.", (k) => { const g = high(k); return say(g.length > 2 && g.every((x) => k.hard(x)), `exalted: ${at(k, g)}`, ...g); });
w("3.10.117", "work character", "+ A ruler of good mind.", (k) => { const g = high(k); return say(g.length > 2 && g.every((x) => k.soft(x)), `exalted: ${at(k, g)}`, ...g); });
w("3.10.117", "work character", "~ A ruler of mixed mind.", (k) => { const g = high(k); return say(g.length > 2 && g.some((x) => k.soft(x)) && g.some((x) => k.hard(x)), `exalted: ${at(k, g)}`, ...g); });
for (const [v, x, y] of [["125", "Sa", "Su"], ["126", "Su", "Ma"], ["127", "Sa", "Ju"], ["128", "Ju", "Ma"], ["129", "Sa", "Ma"]]) king(`3.10.${v}`, RULER, `Mo sign Cn; ${x} ${y} exalted; ${x}/${y} in 1`);
king("3.10.138", RULER, "As sign Cp; Sa Ma in 1; Su Mo sign Sg");
king("3.10.139", RULER, "As sign Cp; Mo Ma in 1; Su sign Sg");
king("3.10.141", RULER, "Mo in 1; Mo exalted; Su sign Le; Sa in 10; Ju in 7");
king("3.10.149", RULER, "Me in 1; Me exalted; Ve in 10; Mo Ju in 7; Sa Ma in 5");
const fromAK = (soft: boolean, ...h: number[]) => (k: Kit): Found => { const a = k.karaka("AK"), g = h.map((x) => k.in(x, a, soft ? k.softs : k.hards)); return say(g.every((x) => x.length), `counted from the atmakaraka, ${k.put(a)}: ${at(k, g.flat())}`, a, ...g.flat()); };
king("3.10.150", RULER, fromAK(true, 2, 4, 5));
king("3.10.151", RULER, fromAK(false, 6, 3));
king("3.10.152", RULER, "As sign Cn; Sa Ma in 4; Me Ju Ve Su in 10");
king("3.10.153", RULER, "As sign Aq; Ve in 1", (k) => { const g = high(k); return say(g.length > 3, `exalted: ${at(k, g)}`, ...g); });
king("3.10.162", RULER, "Ra Ma Mo in 5");
king("3.10.163", RULER, "As movable; L9 in angle", rank("L9", 5));
king("3.10.165", RULER, holds("L9", 4, 5));
king("3.10.175", RULER, "Ve Ju exalted; Ve Ju in angle trine");
const NONE = "- The signs of royal rank come to nothing.";
king("3.10.189", NONE, "L9 L11 L10 fallen");
king("3.10.193", "loss-[work fame] Even one born to rule falls low.", "Su exalted; Su navfallen");
king("3.10.194", NONE, (k) => say(k.fallen("Su") && Math.abs(k.deg("Su") - 10) < 1, `${k.put("Su")}, at its lowest degree`, "Su"));
king("3.10.202", NONE, (k) => { const g = (["Ju", "Ve"] as Graha[]).filter((x) => k.fallen(x) && Math.abs(k.deg(x) - EXALT[x][1]) < 1); return say(g.length, `at the lowest degree: ${at(k, g)}`, ...g); });
king("3.10.203", NONE, "Su Ma Sa fallen; Su Ma Sa in angle", (k) => say(k.softs.every((x) => k.dusthana(x)), `gentle planets only in the sixth, eighth and twelfth: ${at(k, k.softs)}`, ...k.softs));

// ================================================================ 3.11 gains and vehicles, 3.12 spending
w("3.11.7", "home travel", "+ Many vehicles.", "L4 in 1; L4 seen Ju");
w("3.11.8", "home travel", "+ Owns vehicles.", "Ve in 7 from Mo");
w("3.11.9", "home travel", "+ Owns a whole fleet of vehicles.", "Ju with L4 | Ve with L4", (k) => say(k.joined("Ju", "Ve", k.lord(4)) && [1, 4, 7, 10, 5, 9, 11].includes(k.h("Ju")), `Jupiter, Venus and the fourth lord together in house ${k.h("Ju")}`, "Ju", "Ve", k.lord(4)));
w("3.11.10", "home travel", "+ Owns vehicles.", "Ju Ve in 9 | Ju Ve in 4", (k) => say(k.joined("Ju", "Ve", k.lord(9)), k.putLord(9), k.lord(9)));
w("3.11.11", "home travel", "+ Owns vehicles.", "L12 exalted; L12 with L2; L12 seen L9");
w("3.11.15", "home travel", "+ Happiness from vehicles.", "L4 in 1; L4 with Ve");
w("3.11.21", "home travel", "+ Happiness from vehicles.", "L4 in angle", (k) => { const l = k.host(k.lord(4)); return say(k.h(l) === 1, `${k.name(l)}, lord of the sign it holds, is in the first house`, l); });
w("3.11.22", "home travel", "+ Happiness from vehicles.", "L1 in 10; L10 in 1");
w("3.11.24", "wealth home", "+ Has elephants to ride.", rank("L4", 9));
w("3.11.25", "wealth home", "+ Has elephants to ride.", or([rank("L4", 3), "L4 in angle"], [rank("L11", 4)]));
w("3.12.9", "character", "+ Very generous in gifts.", rank("L9", 5), "L9 seen L10/L1", (k) => { const l = k.lord(9), g = [k.lord(10), k.lord(1)].filter((x) => x !== l); return say(g.every((x) => k.sees(x, l)), `both ${k.putLord(10)} and ${k.putLord(1)} have a part in it`, ...g); });
w("3.12.10", "character", "+ Very generous in gifts.", "L9 in 4; L10 in angle; L12 seen Ju");
w("3.12.21", "wealth", "~ Money goes to the ruler.", "Su Ra Ve in 12");
w("3.12.22", "wealth", "~ Money goes in taxes.", "Ju in 12");
w("3.12.23", "wealth", "- The ruler takes away wealth.", "Su in 12; Mo in 12");
w("3.12.24", "wealth", "+ What is saved lasts.", softIn(12));
w("3.12.25", "wealth siblings", "- Money goes through brothers.", "Sa Ma in 12");
w("3.12.31", "travel", "loss-[travel] Bound or held in prison.", hardIn(12, 5, 9, 2));

// ================================================================ 3.13 the mixed chapter
w("3.13.4", "marriage", "loss-[marriage] The partner may be lost, or the heart turns from the world.", "L1 in 7");
w("3.13.6", "health character", "+ Free of disease, brave and strong.", "L1 in 6; L6 in 1");
w("3.13.7", "father marriage", "~ Serves the father and the partner's brother.", "L1 in 7; L7 in 1");
w("3.13.28", "release marriage", "loss-[release marriage] Renounces the world, or loses the partner.", hardIn(1), (k) => say(!soft(k, 1).length, "no gentle planet there"), "As unseen soft");
w("3.13.29", "travel wealth", "+ Travels much, and is religious and wealthy.", "L12 in 1");
w("3.13.30", "wealth", "~ A miser with many cattle.", "L12 own");
w("3.13.31", "fame", "+ Famous and mighty.", swap("L10", "L1"));
w("3.13.42", "marriage children", "loss-[marriage children] Partner and children are lost.", hardIn(1, 12, 7));
w("3.13.44", "character", "conduct- Eats well, does wrong, and desires the partners of others.", "L9 in 12; L12 in 2", hardIn(3));
w("3.13.45", "mind", "loss-[mind marriage children] Very unhappy, without partner or children.", "Ju fallen | Ju navfallen; Su navhost Ju");
w("3.13.56", "self character", "+ Loves sweet things, speaks sweetly and truly.", "Ju in 1 2");
w("3.13.67", "health", "illness- Weak digestion and disease of the belly.", "Mo Ve in 6 | Mo Ve in 8");
w("3.13.68", "siblings wealth", "+[wealth] Wealthy. || loss-[siblings] Without brothers or sisters.", "Ke Mo in 3");
w("3.13.69", "marriage", "loss-[marriage] The partner may be lost.", "Ma in 6; Ra in 7; Sa in 8");
w("3.13.78", "wealth", "loss-[wealth mind] Bears much trouble, and has no money.", "Ju L2 in 6 12");
w("3.13.91", "mind", "- Greedy, with an unsteady mind.", "Mo with Ma");
w("3.13.92", "mind fortune", "+ Kind of speech, able in money matters, lucky and famous.", "Mo with Me");
w("3.13.93", "rivals wealth", "+ Overcomes enemies, heads the family, and is rich. || ~[mind] Of a changing mind.", "Mo with Ju");
w("3.13.98", "mind character", "-[mind] Unhappy. || conduct- Speaks untruth.", "Sa with Ma");
w("3.13.104", "wealth", "+ Very rich, and succeeds.", (k) => { const g = k.in(1, "As", SEVEN).filter((x) => k.exalted(x)).find((x) => k.touching(x, SEVEN).some((y) => natural(x, y) > 0)); return say(g, g ? `${k.put(g)}, exalted, joined or seen by a friend` : "", ...(g ? [g] : [])); });

// ================================================================ 4. on women: only what shames nobody
const pair = "As Mo even";
w("4.5", "character", "+ For a woman: womanly in all her ways.", pair);
w("4.5", "character", "+ For a woman: of good character, which is her ornament.", `${pair}; As/Mo seen soft`);
for (const [p, t] of [["Ma", "has many fine qualities."], ["Me", "wise."]] as [Graha, string][]) { b.as("division"); b.put("4.15", "character learning", `+ For a woman: ${t}`, when([(k) => { const x = (["As", "Mo"] as const).find((y) => k.host(y) === "Ju" && LORDS[k.varga(30, y)] === p); return say(x, x ? `${x === "As" ? "the ascendant" : "the Moon"} is in a sign of Jupiter, in the thirtieth part ruled by ${k.name(p)}` : "", p); }])); }
w("4.21", "marriage", "women~[marriage] For a woman: may marry a second time.", hardIn(7), softIn(7));
w("4.36", "self marriage learning", "+ For a woman: lovely to look at, dear to the husband, and skilled in the arts.", "Me Ve in 1");
w("4.37", "wealth character", "+ For a woman: rich in money, happiness and good qualities.", (k) => { const g = soft(k, 1); return say(g.length && !hard(k, 1).length, at(k, g), ...g); });

// ================================================================ 5. periods
for (const g of SEVEN) {
  per([g], "5.5", "wealth", "+ Its period gives in full, and brings wealth.", (k) => say(k.exalted(g) && !k.combust(g), `${k.put(g)}, exalted`, g));
  // From the highest degree to the lowest a planet goes down; from there it climbs again. The ninth part it holds can turn either way.
  const falls = (k: Kit) => mod(k.lon(g) - EXALT[g][0] * 30 - EXALT[g][1], 360) < 180, held = (k: Kit) => LORDS[k.nav(g)], up = (k: Kit) => k.navExalted(g) || natural(g, held(k)) > 0, down = (k: Kit) => k.navFallen(g) || natural(g, held(k)) < 0;
  const part = (k: Kit, t: string) => `${k.put(g)}, ${t}; in ${k.signName(k.nav(g))} in the ninth-part chart`;
  per([g], "5.6", "mind", "- Its period, on the way down, brings trouble.", (k) => say(falls(k) && !up(k), part(k, "going down from its highest degree"), g));
  per([g], "5.6", "mind", "~ Its period, on the way down but in a friend's part, is of middle worth.", (k) => say(falls(k) && up(k), part(k, "going down from its highest degree"), g));
  per([g], "5.7", "fortune", "+ Its period, on the way up, brings good.", (k) => say(!falls(k) && !down(k), part(k, "climbing from its lowest degree"), g));
  per([g], "5.7", "fortune", "- Its period, on the way up but in a foe's part, is poor.", (k) => say(!falls(k) && down(k), part(k, "climbing from its lowest degree"), g));
  if (FIVE.includes(g)) per([g], "5.15", "work mind", "loss-[work fame mind] Its period lessens position, honour and happiness.", (k) => say(k.retro(g), `${k.put(g)}, going backward`, g));
  const lord = (h: number) => (k: Kit): Found => say(k.lord(h) === g, k.putLord(h), g);
  per([g], "5.29", "longevity", "death- Its period may bring death.", lord(8));
  per([g], "5.30", "release character", "+ Its period brings religious acts.", lord(9));
  per([g], "5.31", "work wealth", "+ Its period brings money from a ruler's support.", lord(10));
  per([g], "5.32", "gains", "+ Its period brings gains.", lord(11));
  per([g], "5.33", "wealth", "- Its period brings loss of money and trouble.", lord(12));
  const [house, way] = ({ Su: [10, "east"], Mo: [4, "north-west"], Ma: [10, "south"], Me: [1, "north"], Ju: [1, "north-east"], Ve: [4, "south-east"], Sa: [7, "west"] } as Record<string, [number, string]>)[g];
  per([g], "5.34", "fame travel", `+ Its period brings great standing, in the ${way}.`, (k) => say(k.h(g) === house, `${k.put(g)}, where it has the strength of direction`, g));
  const near: Graha[] = ["Su", "Me", "Ve"]; // never so far apart as the sixth and eighth
  for (const a of SEVEN) if (a !== g) {
    if (!near.includes(g) || !near.includes(a)) per([g, a], "5.35", "mind", "- A time of great fear.", (k) => say([6, 8].includes(k.h(a, g)), `${k.put(g)} and ${k.put(a)}, sixth and eighth from each other`, g, a));
    if (!["Ju", "Ve"].includes(g) && !["Su", "Ma", "Sa"].includes(a)) per([g, a], "5.36", "mind", "~ Trouble at first, then happiness.", (k) => say(k.hard(g) && k.soft(a), `${k.name(g)} is hard and ${k.name(a)} gentle in this chart`, g, a));
    if (!["Su", "Ma", "Sa"].includes(g) && !["Ju", "Ve"].includes(a)) per([g, a], "5.37", "mind", "~ Happiness at first, then fear.", (k) => say(k.soft(g) && k.hard(a), `${k.name(g)} is gentle and ${k.name(a)} hard in this chart`, g, a));
  }
}
/*
 * Left out: everything the scan does not give. Of the chapter on birth (about 100 aphorisms), 3.1 (about 350), 3.2 (110), 3.3 (110) and 3.4 (145) nearly all are lost; of 3.5 to 3.13 (about 1,250), 4 (65) and 5 (53) the better part.
 * Read in part, but not enough to trust: 2.43-44, 2.101, 2.104, 3.1.10, 3.1.222-231, 3.1.243-246, 3.2.55, 3.2.71, 3.2.81, 3.2.108-109, 3.3.22-24, 3.3.27, 3.3.62, 3.3.70, 3.4.24, 3.4.137, 3.5.22, 3.5.25, 3.5.47, 3.5.60-62, 3.5.65-66, 3.5.74, 3.5.78,
 *   the curses of 3.5.80-100, 3.5.128, 3.5.142, 3.5.144-158, 3.6.16-19, 3.6.27, 3.6.32, 3.6.62, 3.6.75, 3.6.90-92, 3.6.98, 3.6.104, 3.6.111, 3.6.115-121, 3.6.174-190, 3.7.54, 3.7.67, 3.7.82, 3.7.84, 3.7.131,
 *   3.8.5-10, 3.8.16-18, 3.8.31-35, 3.8.38-43, 3.8.46-52, 3.8.79-90, 3.8.92, 3.8.103-112, 3.8.115, 3.8.126, 3.8.134, 3.8.139-145, 3.8.148, 3.9.13, 3.9.20, 3.9.25-35, 3.9.37-43, 3.9.52, 3.9.65, 3.9.69-76, 3.10.14-20, 3.10.33, 3.10.50, 3.10.62, 3.10.73, 3.10.93,
 *   3.10.97, 3.10.103-111, 3.10.120, 3.10.140, 3.10.142, 3.10.154-161, 3.10.164, 3.10.166-174, 3.10.177, 3.10.200-201, 3.10.204, 3.11.1, 3.11.23, 3.12.30, 3.12.32, 3.13.46-50, 5.27, 5.53.
 * Needs what a chart here does not hold: the twelve moods of planets (Netrapani, Bhojana, Nidra, Prakasha), 3.5.134, 3.7.159, 3.8.89, 3.8.120, 3.9.5, 3.9.6, 3.13.66. 3.10.182 cannot be: it parts Mercury and Venus from the Sun by too much.
 * By rule: the sex of children (3.5.154, 3.5.180-203), doubts on birth (3.5.218-219 and the like in 2), castes and the killing of Brahmins (3.7.37, 3.8.151-155), kin and animals in love (3.7.25-36, 3.7.55-62), and all that shames women (3.7.51, 3.7.110-130, 4.13-4.20, 4.22-4.35, 4.38-4.65).
 * Read with care: 3.1.235 takes "the eye" as the second and twelfth houses. 3.8.9 has Saturn with the three lords, as the English seems to say. 3.8.45 adds a word for "in between" that is not clear. 3.8.114 counts from the ascendant or the Karakamsa.
 */
export const RULES: BookRule[] = b.done();
