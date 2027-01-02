/**
 * Bhavartha Ratnakara of Ramanuja: what each rising sign makes of the planets, wealth, houses, raja yogas, the end of life and periods.
 * Verses follow B. V. Raman's printed edition of 1947 (14 chapters). Two chapters number their verses afresh in each part, so those carry three numbers:
 * 1.<rising sign, Aries 1 to Pisces 12>.<verse>; 2.1 wealth, 2.2 poverty, 2.3 learning, 2.4 tastes and speech; 9.1 raja yogas, 9.2 pilgrimage.
 * "Combined" is read as standing in one sign, "combined or aspecting each other" as the two together or looking at each other. "Yoga" is a rise in life,
 * and a planet said to give it does so above all in its own period. The karaka of a house is the planet that stands for its matters.
 */
import { cond, say, type Found, type Part } from "./facts.ts";
import { DUSTHANA, GRAHAS, mod, ORDINAL, SEVEN, yes, type Graha, type Kit } from "./kit.ts";
import { scribe } from "./phala.ts";
import type { BookRule, Kind } from "./rule.ts";

const b = scribe("bhavartha"), NODES: Graha[] = ["Ra", "Ke"], PAIR: Graha[] = ["Ma", "Me", "Ju", "Ve", "Sa"];
/** The planet a short word means: "Ju", or "L9" for the ninth lord. */
const at = (k: Kit, t: string): Graha => (t[0] === "L" ? k.lord(+t.slice(1)) : (t as Graha));
const told = (k: Kit, t: string) => (t[0] === "L" ? k.putLord(+t.slice(1)) : k.put(at(k, t)));
/** All of these in one sign; two names for one planet do not make a meeting. */
const one = (...t: string[]) => (k: Kit): Found => { const g = [...new Set(t.map((x) => at(k, x)))]; return say(g.length > 1 && k.joined(...g), `together in ${k.signName(k.sign(g[0]))}: ${t.map((x) => told(k, x)).join("; ")}`, ...g); };
/** Together, or each looking at the other. */
const met = (k: Kit, a: Graha, c: Graha) => a !== c && (k.joined(a, c) || (k.sees(a, c) && k.sees(c, a)));
const tied = (...t: string[]) => (k: Kit): Found => { const g = [...new Set(t.map((x) => at(k, x)))]; return say(g.length > 1 && g.every((a, i) => g.slice(i + 1).every((c) => met(k, a, c))), `${t.map((x) => told(k, x)).join("; ")}: ${k.joined(...g) ? "together" : "in each other's sight"}`, ...g); };
const isLord = (g: Graha, h: number) => (k: Kit): Found => say(k.lord(h) === g, k.putLord(h), g);
const hards = (k: Kit, h: number) => k.in(h, "As", k.hards);
const hardIn = (...h: number[]) => (k: Kit): Found => { const g = h.map((x) => hards(k, x)); return say(g.every((x) => x.length), g.flat().map((x) => k.put(x)).join("; "), ...g.flat()); };
const shown = (...t: string[]) => (k: Kit): Found => say(true, t.map((x) => told(k, x)).join("; "), ...t.map((x) => at(k, x)));

let rise = "";
const when = (c: Part[]) => { const t = cond(...(rise ? [rise, ...c] : c)); return (k: Kit) => { const r = t(k); return r && (r.by.length ? r : yes([k.lord(1)], ...r.because)); }; };
const kind = (c: Part[]): Kind => { const t = !rise && c.length === 1 && typeof c[0] === "string" && !/[;|]/.test(c[0]) ? c[0] : ""; return /^L\d+ in [^f]*$/.test(t) ? "lord" : /^\w\w in [^f]*$/.test(t) ? "house" : "yoga"; };
const w = (v: string, topics: string, text: string, ...c: Part[]) => { b.as(kind(c)); b.put(v, topics, text, when(c)); };
const named = (name: string, v: string, topics: string, text: string, ...c: Part[]) => { b.as("yoga"); b.put(v, topics, text, when(c), { name }); };
/**
 * What a period brings. The period lord is a planet, a lord ("L9"), or any of some planets that pass a test. Two slots are a period and a sub-period.
 * A planet has one rule for each way the slots can be filled, for a rule must say whose period it speaks of.
 * CANNOT names the ways no sky can fill: Mercury and Venus keep near the Sun, and Rahu and Ketu are always opposite.
 */
type Slot = string | { of: Graha[]; is: (k: Kit, g: Graha) => Found };
const slot = (s: Slot) => (typeof s !== "string" ? s : s[0] === "L" ? { of: SEVEN, is: (k: Kit, g: Graha) => say(k.lord(+s.slice(1)) === g, k.putLord(+s.slice(1)), g) } : { of: [s as Graha], is: (k: Kit, g: Graha) => say(true, k.put(g), g) });
const LORDS12 = ["Ma", "Ve", "Me", "Mo", "Su", "Me", "Ve", "Ma", "Ju", "Sa", "Sa", "Ju"];
const could = (x: Slot, y: Slot, m: Graha, a: Graha) => typeof x !== "string" || typeof y !== "string" || x[0] !== "L" || y[0] !== "L" || LORDS12.some((_, s) => LORDS12[mod(s + +x.slice(1) - 1, 12)] === m && LORDS12[mod(s + +y.slice(1) - 1, 12)] === a);
const CANNOT = new Set(["9.1.8 L9 Ju", "11.5 L7 Su", "11.5 L7 Mo", "11.5 L9 Su", "10.3 L2 Su-Me", "10.3 L2 Su-Ve", "10.3 L2 Mo-Su", "10.3 L2 Mo-Me", "10.3 L2 Mo-Ve", "10.9 L6 Su-Ve", "10.9 L6 Mo-Me", "10.10 L8 Su-Me", "10.13 * Su-Me", "10.13 * Me-Su", "10.14 * Su-Me", "10.14 * Me-Su", "10.14 * Ra-Ke", "10.14 * Ke-Ra"]);
function per(v: string, topics: string, text: string, slots: Slot[], ...c: Part[]) {
  b.as("period"); const [x, y] = slots.map(slot), own = slots.length === 2 && slots[0] === slots[1];
  for (const m of x.of) for (const a of y ? (own ? [m] : y.of.filter((g) => g !== m && could(slots[0], slots[1], m, g))) : [null]) if (!CANNOT.has(`${v} ${typeof slots[0] === "string" ? slots[0] : "*"} ${m}${a ? "-" + a : ""}`)) b.put(v, topics, text, when([(k) => x.is(k, m), ...(y && a ? [(k: Kit) => y.is(k, a)] : []), ...c]), { lords: a ? [m, a] : [m] });
}
/** The same words for the period of each of several planets. */
const pers = (v: string, topics: string, text: string, who: string, ...c: Part[]) => { for (const g of who.split(" ")) per(v, topics, text, [g], ...c); };
const any = (of: Graha[], is: (k: Kit, g: Graha) => unknown): Slot => ({ of, is: (k, g) => say(is(k, g), k.put(g), g) });
const BAD: Graha[] = ["Su", "Ma", "Sa", "Ra", "Ke", "Me", "Mo"];

const LIFT = "+ Its period lifts the person in life.", GANGES = "+ Its period takes the person to bathe in the Ganges and other sacred waters.", RICH = "+ Its period brings wealth.", PLAIN = "~ Its period is ordinary.";

// ================================================================ 1. the twelve rising signs
rise = "As sign Ar";
w("1.1.1", "work fame", "+ Rises to power: the lords of the fourth and fifth together are enough.", one("Su", "Mo"));
w("1.1.2", "longevity", "death- Venus, lord of the second and seventh, becomes a planet that can end life.", shown("Ve"));
w("1.1.3", "longevity", "death- Jupiter in the tenth becomes a planet that can end life.", "Ju in 10");
w("1.1.4", "work", "~ The ninth and tenth lords together do not by themselves raise the person to power.", one("Ju", "Sa"));
w("1.1.5", "health", "illness- In danger from smallpox, weapons and wounds.");
per("1.1.6", "", "death- Its period can end life, through an illness of the head.", ["Ma"], one("Ma", "Me"));
w("1.1.7", "wealth fortune", "+ The second lord turns good in the twelfth.", "L2 in 12");
rise = "not As sign Ar";
w("1.1.7", "wealth fortune", "- The second lord does no good in the twelfth.", "L2 in 12");
rise = "As sign Ar";
w("1.1.8", "work fortune", "+ Mars with Venus still lifts the person in life. || death- Mars with Venus becomes a planet that can end life.", one("Ma", "Ve"));
w("1.1.9", "fame work", "+ Mars brings a rise and a name.", "Ma Ju Ve in 2");
w("1.1.10", "fame work", "~ Mars brings no rise.", "Ma Ju Ve in 3");
w("1.1.11", "fame work", "+ Mars brings a rise in life.", "Ma Ju in 4");
per("1.1.12", "fame work", LIFT, ["Ma"], "Ma in 5");
per("1.1.13", "fame work", "~ Its period brings no rise.", ["Ju"], "Ju in 11");
pers("1.1.14", "", "illness- Its period brings wounds, skin eruptions, smallpox and the like.", "Me Ma", "Me Ma in 6");
w("1.1.15", "wealth fortune", "+ Makes a fortune by own effort, and has some wealth.", "Ma Ve in 7");
w("1.1.16", "fame work", "~ Mars brings no rise.", "Ma in 8", (k) => say(!(k.joined("Ma", "Su", "Ve")), "the Sun and Venus are not both with it", "Ma"));
w("1.1.16", "fame", "+ Mars gives some fame.", "Ma Su Ve in 8");
w("1.1.17", "fame work", "+ Mars brings a special rise in life.", "Su Ma Ju Ve in 9; Sa in 7");
w("1.1.18", "fame work", "+ Venus is able to lift the person in life.", "Ve Su in 1; Ve unseen Ju");
w("1.1.19", "fame work", "~ Venus brings no rise, for Jupiter looks at it.", "Ve seen Ju");
w("1.1.19", "fame work", "+ The Sun lifts the person in life, for Jupiter looks at it.", "Su seen Ju");
pers("1.1.20", "fortune", "+ Its period brings good fortune.", "Su Me Ve", "Su Me Ve in 11");
w("1.1.21", "work fame", "+ Rises to power.", "Su/Mo in 4");
pers("1.1.22", "travel release", GANGES, "Ve Ju Su", "Ve Ju Su in 10");

rise = "As sign Ta";
w("1.2.1", "work fame", "~ Saturn makes no rise, though it rules the ninth and tenth.", shown("Sa"));
w("1.2.1", "work fame", "~ The Sun and Mercury make no rise, even in the ascendant.", "Su Me in 1");
w("1.2.2", "travel release", "+ Bathes in the Ganges.", "Ra in 10 | Ma Ju in 9");
w("1.2.3", "fortune work", "+ The Moon is able to lift the person in life.", "Mo in 4 | Mo seen Ju/Me");
w("1.2.4", "marriage fortune", "+ Mars does good.", "Ma in 7");
w("1.2.4", "longevity", "death+ Lives long.", "Su L9 in 11");
w("1.2.5", "wealth", "+ Wealth comes.", tied("Ju", "Me"), (k) => say(!k.touch("Ma", "Ju") && !k.touch("Ma", "Me"), "Mars neither joins nor looks at them", "Ju", "Me"));
w("1.2.6", "wealth", "- The wealth promised by Jupiter and Mercury is undone.", tied("Ju", "Me"), (k) => say(k.touch("Ma", "Ju") || k.touch("Ma", "Me"), `${k.put("Ma")}, joins or looks at them`, "Ma"));
w("1.2.7", "fortune work", "+ Jupiter, Mercury and Mars lift the person in life.", tied("Ju", "Me", "Ma"));
per("1.2.8", "wealth", "+ Its period makes the person prosper in money.", ["Ma"]);
per("1.2.8", "fortune", "~ Its period brings good and bad together.", ["Ju"]);
per("1.2.8", "work fortune", LIFT, ["Me"], "Me in angle");
per("1.2.9", "work fortune", "+ Its period brings a strong rise in life.", ["Me"], "Me Ve in 1; Ju in 7");
pers("1.2.10", "fortune", "+ Its period is fortunate.", "Me Ju", "Ma Ve in 1; Ju in 9");
pers("1.2.11", "travel release", GANGES, "Ma Ra", "Sa Me Ma in 9; Ra in 10");
per("1.2.12", "wealth", RICH, ["Ju"], "Mo Ve in 6; Me Ju in 11");
per("1.2.13", "wealth fortune", "+ Its period brings plenty of wealth and good fortune.", ["Ve"]);
w("1.2.14", "wealth", "- Does not gather much wealth.", "Mo in 1");
rise = "not As sign Ta";
w("1.2.15", "fortune", "+ Fortunate.", "Mo in 1");

rise = "As sign Ge";
per("1.3.1", "work fortune", "+ Its period lifts the person in life and brings good.", ["Me"], "Su Me in 3");
per("1.3.2", "wealth", RICH, ["Ve"], "Ve Ma Mo in 2");
per("1.3.4", "wealth", "~ Its period brings good and bad together.", ["Sa"], "Ma in 2; Mo Sa in 8");
per("1.3.4", "wealth", RICH, ["Ma"], "Ma in 2; Mo Sa in 8");
pers("1.3.6", "wealth", "loss-[wealth] Its period takes wealth and ruins property, though some money is left.", "Ma Sa", "Ma Sa in 2; Mo in 8");
w("1.3.7", "longevity", "death+ The Moon, though lord of the second, does not become a planet that ends life.", shown("Mo"));
w("1.3.8", "wealth", "+ Great wealth.", "Mo Ma in 11; Sa in 9");
pers("1.3.9", "travel release", GANGES, "Ju Sa", "Ju Sa in 9");
w("1.3.10", "siblings", "- Falls out with the eldest brother.", "Me in 11");

rise = "As sign Cn";
w("1.4.1", "work fortune", "~ Jupiter brings no special rise.", shown("Ju"));
rise = "As sign Cp";
w("1.4.1", "work fortune", "+ Mercury lifts the person in life.", shown("Me"));
rise = "As sign Cn";
w("1.4.2", "work fortune", "+ Mars lifts the person in life, for it rules the fifth and tenth.", shown("Ma"));
w("1.4.3", "work fortune", "+ Venus brings a rise in life.", "Ve in 2 12");
w("1.4.3", "work fortune", "~ Venus brings no rise in life.", "not Ve in 2 12");
w("1.4.4", "wealth fortune", "+ Wealthy and fortunate.", "Ma Ju Mo in 2; Su Ve in 5");
per("1.4.5", "work fortune", LIFT, ["Me"], "Me Ve in 5");
named("Maharaja", "1.4.7", "work fame character", "+ Becomes a capable and famous ruler of good character.", "Me Ve Mo in 11; Ju in 1; Sa in 10");
w("1.4.8", "wealth", "+ Becomes rich.", "Su Ma in 10");
per("1.4.8", "", "death- Its period can end life.", ["Ju"], "Su Ma in 10");
per("1.4.9", "work fame", "+ Its period raises the person to power.", ["Ve"], "Me Ve in 12");
w("1.4.10", "work fortune fame", "+ Rises to power; fortunate and famous.", "Mo Ju in 1");
w("1.4.11", "work fame", "+ Rises to power.", "Mo in 1; Ma in 7");
w("1.4.12", "work fame", "+ Rises to power.", "Mo in 1; Sa in 4");
w("1.4.13", "work fame", "+ Rises to power.", "Mo in 1; Su in 10");
per("1.4.15", "wealth", "loss-[wealth] Its period takes wealth away.", ["Su"], "Mo Ma in 1; Su Me in 4; Ve in 11");
pers("1.4.15", "wealth fortune", "+ Its period brings good.", "Mo Ma Me Ju Ve Sa Ra Ke", "Mo Ma in 1; Su Me in 4; Ve in 11");
per("1.4.16", "travel release", GANGES, ["Ra"], "Ju Me in 11; Sa Ra in 5");

rise = "As sign Le";
w("1.5.1", "wealth", "+ Good wealth.", one("Su", "Me", "Ma"));
w("1.5.2", "wealth", "+ Good wealth.", one("Su", "Ju", "Me"));
w("1.5.3", "fortune", "+ Some good fortune.", one("Su", "Me"));
w("1.5.4", "work fortune", "- Jupiter and Venus bring no rise, and undo the rise that others promise.", shown("Ju", "Ve"));
w("1.5.5", "fortune", "+ Venus does good.", "Ve in 3");
w("1.5.5", "work fortune", "- Venus does harm and brings no rise.", "Ve in 10");
per("1.5.6", "wealth fortune", "+ Its period brings much wealth and good fortune.", ["Me"], "Su Me Ma in 1");
per("1.5.7", "work fortune", LIFT, ["Sa"], "Ma Sa in 12");

rise = "As sign Vi";
const bound = (k: Kit): Found => { const g = (["Ve", "Mo"] as Graha[]).filter((x) => k.bound("Su", x)); return say(g.length, `the Sun is tied to ${k.names(g)}: together, in each other's sight or in each other's signs`, "Su", ...g); };
per("1.6.1", "wealth", RICH, ["Su"], bound);
per("1.6.2", "wealth", "loss-[wealth] Its period strips the person of wealth.", ["Ve"], (k) => say(k.bound("Su", "Ve"), "it is tied to the Sun", "Su"));
per("1.6.2", "wealth", "~ Its period brings good and bad together.", ["Mo"], (k) => say(k.bound("Su", "Mo"), "it is tied to the Sun", "Su"));
pers("1.6.4", "marriage", "women~ By its period the person has four or five partners, all living, and keeps company with others of high rank.", "Ju Ve", "Mo Ve in 7; Ju in 11; Su in 8");
pers("1.6.5", "work fortune", LIFT, "Ju Ve", "Ju Ve in 4");
per("1.6.6", "fortune", "+ Its period does good.", ["Sa"], "Sa in 11");

rise = "As sign Li";
w("1.7.1", "work fortune", "+ Saturn lifts the person in life.", shown("Sa"));
w("1.7.1", "work fortune", "+ Jupiter too is able to lift the person, though it rules the third and sixth.", shown("Ju"));
w("1.7.2", "longevity", "death+ Mars, though lord of the second and seventh, does not end life.", shown("Ma"));
const pox = (k: Kit): Found => say(met(k, "Ju", "Ve") || (["Ju", "Ve"] as Graha[]).every((g) => k.sees("Sa", g) && k.sees("Ma", g)) || (["Ju", "Ve"] as Graha[]).every((g) => [0, 7, 9, 10].includes(k.sign(g))), `${k.put("Ju")}; ${k.put("Ve")}: ${met(k, "Ju", "Ve") ? "together or in each other's sight" : (["Ju", "Ve"] as Graha[]).every((g) => [0, 7, 9, 10].includes(k.sign(g))) ? "both in signs of Saturn or Mars" : "both seen by Saturn and Mars"}`, "Ju", "Ve");
per("1.7.4", "", "illness- This sub-period brings smallpox, wounds or the like.", ["Ju", "Ve"], pox);
per("1.7.4", "", "illness- This sub-period brings smallpox, wounds or the like.", ["Ve", "Ju"], pox);
w("1.7.5", "father", "+ The father is fortunate. || death~[father] The father lives to middle age.", "Su Me in 12; Su Me seen Sa");
w("1.7.6", "fortune work", "+ Mars is able to do immense good.", tied("Ma", "Su"), tied("Ma", "Sa"), tied("Ma", "Me"));
w("1.7.7", "work fame", "+ Rises to power.", (k) => { const g = (["Ma", "Mo"] as Graha[]).filter((x) => k.joined("Su", "Sa", "Me", x)); return say(g.length, `the Sun, Saturn and Mercury are in ${k.signName(k.sign("Su"))} with ${k.names(g)}`, "Su", "Sa", "Me", ...g); });
w("1.7.8", "wealth fortune", "+ Fortunate and wealthy.", "Su Ve Me in 1");
per("1.7.10", "wealth fortune", "+ Its period makes the person rich and fortunate.", ["Me"], "Me Sa Ve in 1 | Mo Ma in 7");
w("1.7.11", "work fame", "+ Rises to great power.", "Ju in 8; Sa in 9; Ma Me in 11");
per("1.7.12", "fortune", "+ Its period is fortunate.", ["Sa"], "Ju in 6 12; Mo in 1");
w("1.7.13", "longevity", "death- Venus becomes a planet that can end life.", "Ve in 1");
w("1.7.14", "work fame", "+ Rises to power.", "Sa in 1; Mo in 10");
per("1.7.15", "travel release", "+ Its period takes the person on pilgrimage to bathe in sacred waters.", ["Ra"], "Sa Ju Me Ma in 5; Ra in 10");

rise = "As sign Sc";
w("1.8.1", "wealth", "+ Much wealth.", tied("Ju", "Me"));
w("1.8.2", "character", "+ Given to charity.", "Ju in 3");
per("1.8.3", "fame work", "+ Its period brings much fame and power.", ["Me"], "Su Me Ve in 7");
w("1.8.4", "wealth fortune", "+ Very fortunate and wealthy.", "Ju Me in 5; Mo in 11");
per("1.8.5", "fame work", "+ Its period brings fame and power.", ["Ju"], "Ju Mo Ke in 9");
per("1.8.5", "fortune", PLAIN, ["Ke"], "Ju Mo Ke in 9");

rise = "As sign Sg";
per("1.9.1", "work fortune", "+ Its period does good and lifts the person in life.", ["Sa"], "Sa in 5");
w("1.9.2", "work fortune", "+ Saturn brings a rise in life.", "Sa in 11");
rise = "not As sign Sg";
w("1.9.2", "work fortune", "~ Saturn brings no rise in life.", "Sa in 11");
rise = "As sign Sg";
per("1.9.3", "fame wealth", "+ Its period brings fame and wealth.", ["Sa"], "Su Ve in 9; Sa in 3");
per("1.9.4", "travel release", "+ Its period takes the person to bathe in the sea.", ["Ra"], "Ma Su in 3; Ra in 9");

rise = "As sign Cp";
w("1.10.2", "wealth", "- Poor all the same. || death+ Lives long.", "Me in 8; Ju in 1; Ju seen Ve");
w("1.10.3", "fortune", "+ Venus does good.", "Ve in 5");
w("1.10.3", "work fortune", "~ Venus may bring no rise.", "Ve in 10");
named("Maharaja", "1.10.5", "work fame", "+ Rises to the highest rule.", "Ve Me in 1; Mo in 5; Mo seen Ju");
per("1.10.6", "siblings wealth", "+ Its period brings money through brothers.", ["Ju"], "Ju in 1; Ve Ma in 11");
w("1.10.7", "home travel", "+ Comes to own conveyances.", shown("L1"));
w("1.10.8", "siblings wealth", "+ Gets wealth from brothers, and earns more alone.", "Su Mo Me in 1; Ma Ve in 12");
w("1.10.9", "fortune", "+ Fortunate.", "Sa Me in 9");
w("1.10.9", "work fortune", "+ Rahu lifts the person in life.", "Ra Ju in 12");
w("1.10.10", "work fame", "+ Rises to power.", "Mo in 7; Ma in 1");

rise = "";
w("1.11.1", "work", "~ The ninth and tenth lords together bring no special rise.", "As sign Aq Le", one("L9", "L10"));
rise = "As sign Aq";
pers("1.11.2", "work fortune", LIFT, "Ra Ju", "Ve Ra in 1; Su in 10");
pers("1.11.3", "mind", "- Its period brings sorrow.", "Su Ma", "Su Ma in 8");
per("1.11.3", "fortune", "+ Its period does good.", ["Me"], "Su Ma in 8");
per("1.11.4", "fortune", "~ Its period brings good and bad together.", ["Ju"], "Ju in 1; Sa in 2");
per("1.11.4", "fortune", "- Its period does no good.", ["Sa"], "Ju in 1; Sa in 2");
per("1.11.5", "work fortune", LIFT, ["Ve"], "Sa Ve in 11");
w("1.11.6", "work", "+ The Sun does good and can give political power.", "Su Me Ju in 3");

rise = "";
w("1.12.1", "work fortune", "~ Venus in the twelfth brings no rise.", "As sign Pi Aq", "Ve in 12");
w("1.12.1", "fortune", "+ Venus in the twelfth does good.", "not As sign Pi Aq", "Ve in 12");
rise = "As sign Pi";
w("1.12.2", "fortune", "+ Saturn in the twelfth is good.", "Sa in 12");
w("1.12.2", "wealth", "loss-[wealth] Loses wealth.", "Mo in 12");
per("1.12.5", "wealth", RICH, ["Mo"], "Mo in 2; Ma in 5");
w("1.12.6", "fortune", "+ Becomes highly fortunate.", "Ju in 6; Ve in 8; Sa in 9; Mo Ma in 11");
w("1.12.7", "wealth home", "+ Has wealth and vehicles.", "Mo Me Ma in 11");
per("1.12.8", "fortune", "+ Its period is fortunate.", ["Ve"], "Sa Mo in 1; Ma in 11; Ve in 6");
pers("1.12.10", "work fame", "+ Its period sets the person in a seat of rule, with much fame.", "Me Ju Mo Ma", "Me Ju Mo Ma in 4; not Ve in 4");
w("1.12.11", "work fame", "+ Rises to power.", "Ju in 10");
const great = (n: (x: number) => boolean) => (k: Kit): Found => { const g = (Object.entries({ Mo: 1, Su: 4, Me: 5, Ve: 6, Ju: 8, Sa: 10, Ma: 9 }) as [Graha, number][]).filter(([g, s]) => k.sign(g) === s).map(([g]) => g); return say(n(g.length), g.map((x) => k.put(x)).join("; "), ...g); };
w("1.12.13", "fortune", "+ Great good fortune.", great((n) => n === 7));
w("1.12.14", "fortune character fame", "+ Fortunate, of good character and immensely famous: one or two of the seven places may be missing.", great((n) => n === 5 || n === 6));
rise = "";

// ================================================================ 2. wealth, poverty, learning, tastes
w("2.1.2", "wealth", "+ Earns much wealth.", "L2 in 5; L5 in 2");
w("2.1.2", "wealth", "+ Earns much wealth.", "L2 in 11; L11 in 2");
w("2.1.2", "wealth", "+ Earns much wealth.", "L5 in 5; L9 in 9");
const store = (kin: boolean) => (k: Kit): Found => {
  const a = k.lord(2), c = k.lord(11), t = k.lord(5), n = k.lord(9), all = k.inSign(k.sign(a), SEVEN), good = all.filter((g) => g === t || g === n), rest = all.filter((g) => g !== a && g !== c);
  return say(k.joined(a, c) && (kin ? good.length && all.length > 1 : !good.length && rest.length && !rest.includes(k.lord(12))), `the second and eleventh lords, ${k.names([...new Set([a, c])])}, stand in ${k.signName(k.sign(a))} with ${k.names(kin ? good : rest)}`, a, c, ...(kin ? good : rest));
};
w("2.1.3", "wealth gains", "+ Wealth is formed: the second and eleventh lords meet a lord of the fifth or ninth.", store(true));
w("2.1.4", "wealth gains", "~ No great wealth, but some is earned: the second and eleventh lords meet other lords than the fifth and ninth.", store(false));
w("2.1.5", "wealth", "- Does not gain much wealth.", one("L2", "L11", "L12"));
w("2.1.6", "wealth", "+ Wealth is formed.", one("Ju", "Me", "L2"));
w("2.1.7", "wealth gains", "+ Wealth is formed.", "L1 in 1; L2 in 2; L11 in 11");
w("2.1.8", "wealth gains", "+ Wealth is formed.", "L2 L11 in 1");
/** The planet that stands for each house, as the editor lists them from tradition. */
const KARAKA: [Graha, string, string][] = [["Su", "self", "the body and self"], ["Ju", "wealth family", "wealth"], ["Ma", "siblings", "brothers and sisters"], ["Mo", "mother home", "mother and home"], ["Ju", "children", "children"], ["Sa", "rivals", "rivals"], ["Ve", "marriage", "marriage"], ["Sa", "longevity", "length of life"], ["Su", "father fortune", "father and fortune"], ["Ju", "work", "work"], ["Ju", "gains", "gains"], ["Sa", "release", "spending and release"]];
KARAKA.forEach(([g, t, what], i) => { if (i !== 7) { b.as("house"); b.put("2.1.9", t, `- The house of ${what} loses strength and gives little, for the planet that stands for it sits there.`, when([`${g} in ${i + 1}`])); } });
w("2.1.10", "wealth", "+ Gets lost wealth back.", "As sign Cp; Mo in 2", (k) => say(!k.with("Mo").length, "no planet joins the Moon", "Mo"));

w("2.2.1", "wealth", "- Poor from birth.", "L1 L4 L9 in 8");
w("2.2.2", "wealth", "- Always poor.", "L2 in 12; L12 in 2");
w("2.2.3", "wealth", "loss-[wealth] Loses all wealth.", "L2 in 12; L12 in 1; L12 seen L7");
w("2.2.4", "wealth", "- Poor.", "L5 in 6; L9 in 8; L9 seen L2/L7");

w("2.3.1", "learning", "+ Skilled in music.", "Ve in 4");
w("2.3.1", "learning", "+ Skilled in astrology.", "Me in 4");
w("2.3.2", "learning", "+ Learned in astrology, and expert in the use of poisons as medicine.", "Su/Me in 5; Ra in 5");
w("2.3.3", "learning", "+ Well versed in astrology.", "Su Me in 2");
w("2.3.3", "learning", "+ Becomes a mathematician.", "Su Me in 2; Su Me seen Sa");
w("2.3.4", "learning", "+ Becomes a logician.", "Su Ma in 2");
w("2.3.4", "learning", "+ Well versed in philosophy.", "Sa Me Su in 5");
w("2.3.5", "learning", "+ Becomes a mathematician.", "Me in angle trine 11", one("Me", "Su"));
w("2.3.5", "learning", "+ Becomes a poet.", "Ve in 2");
w("2.3.6", "learning mind", "+ Grasps the inner meaning of things.", "Ra in 5");
w("2.3.6", "mother", "death+[mother] The mother lives long.", "Ra in 4");
w("2.3.7", "learning", "+ Expert in the Vedas and the studies that go with them.", "Ju in 2");
w("2.3.8", "learning fame", "+ Learned beyond doubt, and honoured in public assemblies.", "Ju in 2; Ju high");
w("2.3.8", "learning fame", "+ Learned in several branches of knowledge, and honoured in public.", "L2 Ju in angle trine");
w("2.3.9", "learning", "+ Learned in logic.", "Ma in 2");
w("2.3.9", "learning work", "+ A scholar or priest.", "Ma Mo in 2");
w("2.3.10", "learning", "+ Learned in poetry and the art of fine speech.", "Ve in 2");
w("2.3.10", "character", "conduct- Vengeful, ill-meaning and foolish.", "Sa in 2");

w("2.4.1", "health", "~ Likes sharp and sour tastes.", "Sa in 3 | Sa with L3 | H3 seen Sa");
w("2.4.2", "health", "~ Likes hot food.", "Ma in 3");
w("2.4.2", "health character", "+ Likes pure and simple food.", "Ju in 3");
w("2.4.3", "health", "~ Given to chewing betel. || conduct- Of loose morals.", "Ju in 2");
w("2.4.4", "learning character", "- Speaks rudely and not clearly.", "Sa in 2");
w("2.4.4", "learning", "+ A clever speaker.", "Ju/Ke in 2");
w("2.4.5", "learning character", "- Harsh in speech.", "Su Ma in 2");
w("2.4.5", "learning", "~ Talks a great deal.", "Mo in 2");
w("2.4.6", "learning", "+ Talks with wit and skill.", "Me in 2");
w("2.4.6", "character", "+ Humble in bearing.", "Ra in 2");
w("2.4.7", "health home", "+ Has milk and many kinds of dishes.", "Ve in 2");
w("2.4.7", "health home", "~ Eats whatever the day allows.", "Ra/Ke in 2");
w("2.4.8", "health home", "- Eats what others leave, and food from funeral rites.", "Sa in 2");

// ================================================================ 3. brothers
w("3.2", "character siblings", "+ Brave and bold.", "L3 Su Ma in 3");
w("3.3", "character", "+ Brave.", "Ra/Ke in 3");
w("3.3", "character", "- Timid.", "Me in 3");
w("3.4", "siblings", "+ Has brothers and sisters, though the third house is weak.", "L3 weak; H3 touch Ju Ma");
w("3.5", "siblings", "- Suffers sorrow through an elder brother.", "Ju in 11 | H11 seen Sa", "Ju/Ma in 11");
w("3.6", "siblings", "loss-[siblings] Has no elder brother.", "Ma in 11; Ma seen Sa");
w("3.6", "siblings", "death-[siblings] Brothers die.", "L3 in 6 8");
w("3.7", "work fame", "- A rise to power is undone.", "L10 in 3");
w("3.8", "character", "+ Generous.", one("L3", "L2"));
w("3.9", "character", "- A miser.", one("Sa", "L2", "L3"));
w("3.10", "siblings", "death-[siblings] Brothers die.", "L3 in bad", (k) => say(!k.softs.some((g) => DUSTHANA.includes(k.h(g))), "no gentle planet stands in the sixth, eighth or twelfth", k.lord(3)));
w("3.10", "siblings", "death~[siblings] Brothers die, but late in life.", "L3 in bad", (k) => { const g = k.softs.filter((x) => DUSTHANA.includes(k.h(x))); return say(g.length, g.map((x) => k.put(x)).join("; "), ...g); });

// ================================================================ 4. conveyances, home, children
w("4.1", "fortune home", "+ Has good fortune and vehicles.", "L4 L9 in 1");
w("4.2", "home mind", "+ Very happy.", "Ju in 4 | H4 seen Ju");
w("4.3", "home mind", "+ Happy.", isLord("Ju", 4), "Ju in angle trine");
w("4.4", "home", "+ Has ordinary vehicles.", "Ve L4 in 4", one("Ve", "L4"));
w("4.5", "home", "+ Has many vehicles.", isLord("Ve", 4), "Ve in 9 10 11");
w("4.6", "home", "+ Has horses and carriages.", (k) => { const l = k.lord(4); return say(k.bound(l, "Mo"), `${k.putLord(4)}, is tied to the Moon`, l, "Mo"); });
per("4.7", "home", "+ This sub-period brings vehicles.", ["Me", "Ve"], "As sign Cn; Me Ve in 4");
w("4.8", "home", "+ Has horses and horse-drawn carriages.", "Ju in 4");
w("4.8", "marriage", "conduct~ Very passionate.", "Ve in 7");
w("4.9", "travel home", "- Lives abroad, in old and broken houses. || conduct- Hard of heart.", "Sa in 4");
for (const [v, x, y] of [[10, 4, 9], [11, 4, 11], [12, 4, 5], [13, 1, 4], [14, 5, 9], [15, 5, 11]]) named("Bhagya Vahana", `4.${v}`, "fortune home", "+ Has good fortune and vehicles.", `L${x} in ${y}; L${y} in ${x}`);
named("Bhagya Vahana", "4.16", "fortune home", "+ Has good fortune and vehicles.", "L4 in 4; L5 in 5");
named("Bhagya Vahana", "4.17", "fortune home", "+ Has good fortune and vehicles.", "L9 in 9; L1 in 1");
named("Bhagya Vahana", "4.18", "fortune home", "+ Has good fortune and vehicles.", "L5 in 9; L9 in 10");
w("4.19", "children", "+ Children are born.", tied("Ju", "L5"));
w("4.20", "children", "+ Finds happiness in children.", "Ju L5 L1 in angle trine");

// ================================================================ 5. enemies and illness
w("5.1", "health", "illness- Of sickly body.", "L8 in 1");
w("5.1", "rivals family", "- Troubled by cousins. || illness- Troubled by illness.", "L6 in 1");
const SIX: [Graha, string, string][] = [["Su", "health", "illness- In danger from fever."], ["Mo", "health", "illness- In danger from water."], ["Ma", "health", "illness- Suffers from wounds, weapons and plague."], ["Me", "health", "illness- Suffers from bile."], ["Ju", "health", "+ Free of illness."], ["Sa", "rivals", "- In danger from thieves."], ["Ra", "health", "illness- In danger from snakes."], ["Ke", "health", "illness- In danger from beasts of the cat kind."], ["Ve", "marriage", "loss-[marriage] The partner is in danger."]];
const VERSE: Record<string, string> = { Su: "5.2", Mo: "5.2", Ma: "5.3", Me: "5.3", Ju: "5.4", Sa: "5.4", Ra: "5.5", Ke: "5.5", Ve: "5.6" };
for (const [g, t, s] of SIX) w(VERSE[g], t, s, one(g, "L1", "L6"));
w("5.6", "longevity", "death- Dies in war.", one("L3", "Ma"));
w("5.7", "health", "+ All illness is destroyed.", "L8 in 12; L1 able", (k) => { const l = k.lord(8), g = k.with(l, SEVEN).filter((x) => k.fallen(x) || k.inFoeSign(x)); return say(g.length, `${k.names(g)}, fallen or in a foe's sign, with it`, ...g); });
w("5.8", "rivals", "+ Enemies turn into friends.", (k) => say(k.lord(1) === k.lord(6), `${k.name(k.lord(1))} rules the ascendant and the sixth`, k.lord(1)), "L1 weak; L1 with soft");

// ================================================================ 6. marriage
w("6.1", "marriage", "+ Marries only once.", one("L7", "Ve"), "L7 untouch hard");
w("6.2", "marriage", "~ Marries more than once.", "L7 with hard", hardIn(2, 7));
w("6.3", "marriage", "~ Marries more than once.", "Ve in 11 | Ve fallen");
w("6.3", "marriage", "~ Marries more than once.", "L7 in 6 12");
w("6.4", "marriage", "~ Marries more than once.", hardIn(1));
w("6.5", "marriage", "~ Marries twice.", "Sa Ma Ve in 2 4 7 8 12");
w("6.6", "marriage", "~ Marries twice.", "Ma in 2 4 7 8 12");
w("6.6", "marriage", "~ Takes a second partner late in life.", "Ju in 2");
w("6.7", "marriage", "~ Marries twice.", "Sa in 2 | Ra in 7");
w("6.10", "marriage character", "+ Stays true to the partner.", "Ve Sa in 7");
w("6.11", "marriage", "conduct- Drawn to other people's partners.", "Me in 7");
w("6.11", "marriage", "+ The partner is deeply devoted.", "Ju in 7");
w("6.12", "marriage", "conduct- Drawn to other people's partners.", "L7 L2 L10 in 4");
w("6.13", "work learning", "+ Becomes skilful.", "Ra in 7");

// ================================================================ 7. health and length of life
w("7.1", "longevity", "death+ Lives long.", one("Ju", "L1"));
w("7.2", "longevity", "death+ Lives long.", "Sa with L8 | Sa seen L8");
w("7.3", "longevity", "death+ Lives long.", "Sa in 8");
w("7.3", "longevity", "death- Lives a short life.", "L8 Ke in 1");
w("7.4", "father", "death+[father] The father lives long.", one("Su", "L9"));
w("7.5", "father", "death-[father] The father lives a short life.", "Su in 9");
w("7.5", "mother", "death-[mother] The mother lives a short life.", "Mo in 4");
w("7.6", "father", "death-[father] The father lives a short life.", "Su L9 in 9", one("Su", "L9"));
w("7.6", "father", "death+[father] The father lives long.", "L9 in 11");
w("7.7", "mother", "death+[mother] The mother lives long.", one("Mo", "L4"));
w("7.8", "siblings", "death-[siblings] Brothers live short lives.", "Ma in 3");
w("7.8", "siblings", "- Ill falls on brothers.", "Ju in 3");
w("7.9", "siblings", "~ Has only one brother.", "Ju in 3; Ju own");
w("7.10", "children", "death-[children] Shortens the life of a child.", "Ju in 5");
w("7.10", "marriage", "death-[marriage] The partner lives a short life.", "Ve in 7");
w("7.11", "mother", "death+[mother] The mother lives long.", "L4 Mo in 5 10 11");
w("7.12", "mother", "death+[mother] The mother lives long.", "L4 in 4", (k) => say(k.root(k.lord(4)), `${k.name(k.lord(4))} is in its moolatrikona`, k.lord(4)));
w("7.13", "mother", "death-[mother] The mother lives a short life.", "L4 Mo in 4; H4 seen Sa", (k) => say(!k.waxing, "the Moon is waning", "Mo"));

// ================================================================ 8. good fortune
w("8.1", "fortune gains", "+ Fortunate.", (k) => { const a = k.lord(9), c = k.lord(11); return say(k.exchange(a, c) ? k.h(a) === 11 && k.h(c) === 9 : met(k, a, c), `${k.putLord(9)}; ${k.putLord(11)}`, a, c); });
const pairs = (n: number) => (k: Kit): Found => { const s = Array.from({ length: 12 }, (_, i) => k.inSign(i)).filter((x) => x.length === 2); return say(s.length === n, `in pairs: ${s.map((x) => `${k.names(x)} in ${k.signName(k.sign(x[0]))}`).join("; ")}`, ...s.flat()); };
w("8.2", "fortune", "+ Very fortunate: eight planets stand in four houses, two and two.", pairs(4));
w("8.3", "fortune", "+ Fortunate: six planets stand in three signs, two and two.", pairs(3));
w("8.4", "fortune wealth", "~ Not very fortunate, but has some wealth.", (k) => { const g: Graha[] = ["Mo", "Me", "Ju", "Ve"], s = g.map((x) => k.seenBy(x, k.hards)); return say(g.every((x) => k.soft(x)) && s.every((x) => x.length), `each gentle planet is seen by a hard one: ${g.map((x, i) => `${k.name(x)} by ${k.names(s[i])}`).join("; ")}`, ...g, ...s.flat()); });
w("8.5", "fortune gains", "+ Fortunate.", hardIn(3, 6, 11));
for (const [g, t, what] of [["Su", "self father", "self and father"], ["Mo", "mother home", "mother and home"], ["Ma", "siblings", "brothers and sisters"], ["Ju", "wealth children work gains", "wealth, children, work and gains"], ["Ve", "marriage", "marriage"], ["Sa", "rivals longevity", "the houses it stands for, the sixth and eighth"]]) { b.as("house"); b.put("8.6", t, `+ Fortunate in ${what}: the planet that stands for them is in the twelfth.`, when([`${g} in 12`])); }
per("8.8", "home wealth", "+ Its own sub-period in its period brings elephants: the means and mounts of the great.", ["Sa", "Sa"], "L4 Ve L7 L9 in 9 11; L4 Ve L7 L9 touch Sa");
const throne = (k: Kit): Found => { const t = k.lord(10), g = [1, 9, 4].map((h) => k.lord(h)); return say([10, 1, 7].includes(k.h(t)) && g.every((x) => k.joined(x, t)), `the lords of the ascendant, ninth, fourth and tenth, ${k.names([...new Set([...g, t])])}, are together in house ${k.h(t)}`, t, ...g); };
per("8.10", "work fame fortune", "+ Its period sets the person on a throne, very fortunate and widely famous.", [any(SEVEN, (k, g) => [1, 9, 4].some((h) => k.lord(h) === g))], throne);
w("8.11", "fortune fame", "+ Fortunate and famous.", (k) => { const g = GRAHAS.filter((x) => k.exalted(x) && [5, 9].includes(k.h(x))); return say(g.length, g.map((x) => `${k.put(x)}, exalted`).join("; "), ...g); });
per("8.12", "wealth", "+ Its period earns much wealth.", ["Me"], "Su Ve Me in 5; Ju in 11");
w("8.13", "father fortune", "+ Fortune comes through the father.", "Su L9 in 12");
w("8.14", "father", "+ The father is fortunate.", "Su exalted");
w("8.14", "father", "- The father is unfortunate.", "Su fallen; not As sign Sg");
w("8.15", "father fortune", "+ Fortune comes through the father, and flows freely even with the Sun in Libra.", "As sign Sg", shown("Su"));
w("8.16", "father", "+ The father is fortunate.", "L12 L9 Su in 12 | Ju L12 in 12");
w("8.17", "marriage", "+ Fortunate in the partner.", "Ve in 12");
w("8.17", "mother", "+ Fortunate in the mother.", "Mo in 12");
w("8.18", "siblings", "+ Fortunate in brothers.", "Ma in 12");
w("8.18", "father", "+ Fortunate in the father.", "L9 in 12");
w("8.19", "marriage wealth", "+ Fortunate in the partner, and makes wealth by own effort.", "L9 in 7; L7 in 9");
w("8.20", "wealth family", "+ Gets money through cousins.", "Me in 6");
w("8.20", "wealth family", "+ Gets money through cousins: the second lord and Mercury hold the sixth.", "Me L2 in 6", one("Me", "L2"));
w("8.21", "children", "+ The children are fortunate.", isLord("Ju", 5), "Ju exalted");

// ================================================================ 9. raja yogas, and pilgrimage
w("9.1.2", "work wealth", "+ Rises to power.", "L2 L11 in 10; L2 L11 untouch hard");
per("9.1.3", "work fame", "+ Its period raises the person to power.", ["Ra"], "Ra in 4 5 10 11");
w("9.1.4", "fortune", "+ Ketu does good here.", "Ke in 3");
w("9.1.4", "fortune", "- Ketu is unlucky here.", "Ke in 5 9");
w("9.1.5", "work", "+ Venus is able to give power.", "Ve Mo in 3");
w("9.1.6", "work", "~ Holds power only for a time, not always.", "L10 in 3 11");
per("9.1.8", "fame fortune", "~ Its period brings no fame.", ["L9"], "L9 in 8", (k) => say(k.lord(9) !== "Ju", "the ninth lord is not Jupiter", k.lord(9)));
w("9.1.8", "fortune", "+ Highly fortunate.", isLord("Ju", 9), "Ju in 8");
per("9.1.9", "fame work", "+ Its period brings fame and power.", ["L8"], tied("L8", "L9"));
per("9.1.10", "fame work", "~ Its period as a whole brings no fame or power; they come in the sub-period of the eighth lord.", ["L9"], tied("L8", "L9"));
per("9.1.10", "fame work", "+ This sub-period, of the eighth lord, brings the fame and power.", ["L9", "L8"], tied("L8", "L9"));
per("9.1.11", "work fame", "+ Its period raises the person to power.", ["L11"], tied("L10", "L11"));
per("9.1.12", "work", "~ Good and bad are equal in its period.", ["L10"], tied("L10", "L11"));
per("9.1.13", "fame wealth", "loss-[fame wealth] This sub-period takes away fame and prosperity.", ["L10", "L11"], tied("L10", "L11"));
per("9.1.13", "work fortune", "~ Its period brings no rise.", ["Ve"], "Ve in 10");
per("9.1.13", "work fame", "+ Its period raises the person to power.", ["Sa"], "Sa in 7");
w("9.1.14", "fame wealth", "+ Gives fame and prosperity.", "Ra in 7");
w("9.1.14", "work fortune", "+ Saturn brings a rise in life.", "Sa in 3 9");
w("9.1.15", "fame wealth", "+ Gives fame and prosperity.", "Ju in 3 8 9");
w("9.1.15", "release", "+ Goes to heaven after death.", "Ju in 12");
w("9.1.16", "work fame", "+ Rises to power, with much fame.", "L9 in 10; L10 in 9");
w("9.1.18", "work fame", "+ Much fame and power.", "L9 in 9; L10 in 10");
w("9.1.19", "work fame", "+ Power and fame.", "L10 in 10; L5 in 5");
w("9.1.20", "work fame", "+ Power and fame.", "L9 in 7; L10 in 1");
w("9.1.21", "work fame", "+ Power and much fame.", "L6 L7 L10 in angle trine");
w("9.1.22", "work fame", "+ Rises to rule.", "Su sign Ar; Ju Mo sign Cn; Sa sign Li; Ma sign Cp");
w("9.2.1", "character work", "+ Busy with good deeds.", one("Ju", "L10"));
w("9.2.1", "character work", "+ Busy with good deeds.", "Ju seen L10");
w("9.2.3", "travel release", "+ Bathes in rivers as sacred as the Ganges, though not the Ganges itself.", one("L5", "L7", "L9", "L10", "Ju"), (k) => say([3, 7, 9, 11].includes(k.sign("Ju")), `${k.signName(k.sign("Ju"))} is a watery sign`, "Ju"));
for (const h of ["L5", "L7"]) per("9.2.4", "release travel", "~ No pilgrimage in its period; the person listens to the stories of Vishnu instead.", [h]);
w("9.2.7", "character release", "+ Deeply religious.", one("L10", "Ju"));
w("9.2.7", "character release", "conduct- Not religious.", "L10 in 6 12");

// ================================================================ 10. the end of life
const END = "death- This sub-period can end life.", SELF = "death- Its period can end life.";
const inHard = (h: number): Slot => any(BAD, (k, g) => k.h(g) === h && k.hard(g));
per("10.1", "", END, ["L12", "L2"]);
per("10.1", "", END, ["L2", "L12"]);
per("10.2", "", "death- Its period can strongly end life.", ["L12"], "L12 with L2 | L12 seen L2");
per("10.3", "", "death- This sub-period can strongly end life.", ["L2", any(GRAHAS, (k, g) => k.h(g) === 12 && k.sees(k.lord(12), g) && k.lord(12) !== g)]);
per("10.4", "", END, ["L12", inHard(12)]);
per("10.5", "", "death- Its period, and its sub-period in any period, can end life.", [any(BAD, (k, g) => k.h(g) === 2 && k.hard(g) && g !== k.lord(12) && k.h(k.lord(12)) === 2)]);
per("10.6", "", SELF, [inHard(12)]);
per("10.6", "fortune", "- Its period turns harmful, for it stands with the second lord.", [any(GRAHAS, (k, g) => g !== k.lord(2) && k.joined(g, k.lord(2)))]);
per("10.7", "", "death- Its own sub-period in its period can end life.", ["L8", "L8"]);
per("10.7", "", END, ["L6", "L8"]);
per("10.8", "", END, ["L8", inHard(6)]);
per("10.9", "", END, ["L6", any(GRAHAS, (k, g) => k.h(g) === 8 && g !== k.lord(8))]);
per("10.10", "", END, ["L8", any(GRAHAS, (k, g) => g !== k.lord(8) && (k.sees(k.lord(8), g) || (g !== k.lord(6) && k.joined(g, k.lord(6)))))]);
per("10.11", "", END, [inHard(8), "L6"]);
per("10.12", "", END, [inHard(6), "L8"]);
per("10.13", "", "death- This sub-period ends life: the eighth lord stands in the eighth.", [inHard(6), "L8"], "L8 in 8");
per("10.14", "", END, [inHard(8), inHard(6)]);
per("10.15", "", END, ["Me", "Ve"], "Me Ve in 5");
per("10.15", "", END, ["Ve", "Me"], "Me Ve in 5");
per("10.16", "", SELF, ["Ma"], "Ma in 5", (k) => { const h = k.rules("Ma").filter((x) => DUSTHANA.includes(x)); return say(h.length, `Mars rules the ${h.map((x) => ORDINAL[x]).join(" and ")}`, "Ma"); });
per("10.17", "", "death- Its period has strong power to end life, even where it rules good houses.", ["Sa"], (k) => { const g = k.with("Sa", SEVEN).filter((x) => x === k.lord(2) || x === k.lord(7)); return say(g.length, `${k.names(g)}, which can end life, with it`, ...g); });
per("10.18", "", SELF, ["L8"], "L8 in 1");

// ================================================================ 11. periods
for (const s of [["Sa", "Ve"], ["Ve", "Sa"]]) {
  per("11.1", "fortune", "- This sub-period is unfortunate.", s, "not As sign Sg Pi");
  per("11.2", "fortune", "+ This sub-period lifts the person in life.", s, "As sign Sg Pi");
}
for (const h of ["L6", "L12"]) per("11.3", "", END, ["L8", h], "L8 in bad");
per("11.3", "", "death- Its own sub-period in its period can end life.", ["L8", "L8"], "L8 in bad");
per("11.4", "fortune", "- Its period takes good fortune away.", ["L10"], tied("L3", "L10"));
per("11.4", "fortune", "+ Its period brings good fortune.", ["L3"], tied("L3", "L10"));
for (const h of ["L5", "L7", "L9"]) per("11.5", "travel release", GANGES, [h], "L5 in 5; L7 in 7; L9 in 9");
per("11.6", "wealth", "+ Its period brings wealth by the person's own effort.", [any(GRAHAS, (k, g) => [1, 7].includes(k.h(g)))]);
per("11.13", "work fame", "+ Its period raises the person to power.", ["Ve"], "Ve Ju sign Sc");
per("11.14", "fortune", "+ Its period is highly favourable.", ["Me"], tied("Su", "Me"));
per("11.14", "fortune", PLAIN, ["Su"], tied("Su", "Me"));
for (const [v, good, plain] of [["11.15", "Mo", "Ma"], ["11.16", "Sa", "Ju"], ["11.17", "Ma", "Ju"]]) {
  per(v, "fortune", "+ Its period is very fortunate.", [good], tied(good, plain));
  per(v, "fortune", PLAIN, [plain], tied(good, plain));
}
per("11.18", "fortune wealth", "+ Its period is highly prosperous.", ["Mo"], one("Mo", "Ju"));
per("11.18", "fortune", PLAIN, ["Ju"], one("Mo", "Ju"));
per("11.19", "work fame", "+ Its period raises the person to power, with much fame.", ["Ra"], "Ra in angle trine");
w("11.20", "wealth fame fortune", "+ Very wealthy, famous and fortunate.", tied("Ju", "Me", "Ve"));
const near = "Ve with Me/Ju | Ve seen Me/Ju";
per("11.21", "wealth", "+ Its period earns much wealth.", ["Ve"], near);
per("11.22", "wealth", "loss-[wealth] Its period strips the person of wealth.", ["Ju"], "Ve with Ju | Ve seen Ju");
per("11.22", "wealth", "~ Its period brings good and bad together.", ["Me"], "Ve with Me | Ve seen Me");
const sunny = (k: Kit): Found => { const g = k.with("Su", SEVEN); return say(g.length, `${k.names(g)} with the Sun`, "Su", ...g); };
per("11.23", "fame wealth", "+ Its period brings fame and wealth.", ["Su"], sunny);
per("11.23", "fortune", PLAIN, [any(["Mo", ...PAIR], (k, g) => k.joined(g, "Su"))]);
per("11.25", "character fortune", "+ Its period brings courage and good fortune.", ["Ra"], "Ra Su Sa in 3");
per("11.26", "character", "- Its period makes the person timid.", ["Ra"], "Me in 3");

// ================================================================ 12. what strengthens and spoils
KARAKA.forEach(([g, t, what], i) => w("12.1", t, `${i === 7 ? "death" : ""}+ The house of ${what} grows strong.`, one(`L${i + 1}`, g)));
b.as("lord");
for (const g of SEVEN) {
  const owns = (h: number[]) => (k: Kit): Found => { const r = k.rules(g).filter((x) => h.includes(x)); return say(r.length, `${k.name(g)} rules the ${r.map((x) => ORDINAL[x]).join(" and ")}`, g); };
  b.put("12.2", "fortune", `- ${g === "Su" || g === "Mo" ? "The " : ""}${{ Su: "Sun", Mo: "Moon", Ma: "Mars", Me: "Mercury", Ju: "Jupiter", Ve: "Venus", Sa: "Saturn" }[g as "Su"]} does harm, as lord of the third, eighth or eleventh.`, when([owns([3, 8, 11])]));
  b.put("12.2", "fortune", `+ ${g === "Su" || g === "Mo" ? "The " : ""}${{ Su: "Sun", Mo: "Moon", Ma: "Mars", Me: "Mercury", Ju: "Jupiter", Ve: "Venus", Sa: "Saturn" }[g as "Su"]} does good, as lord of the fifth or ninth.`, when([owns([5, 9])]));
}
const rulesOf = (g: Graha, h: number[]) => (k: Kit): Found => { const r = k.rules(g).filter((x) => h.includes(x)); return say(r.length, `${k.name(g)} rules the ${r.map((x) => ORDINAL[x]).join(" and ")}`, g); };
b.put("12.3", "fortune", "- Even Jupiter turns harmful, as lord of the third or sixth.", when([rulesOf("Ju", [3, 6])]));
b.put("12.3", "fame wealth", "+ Jupiter gives fame and wealth, though it rules the eighth.", when([rulesOf("Ju", [8])]));
w("12.4", "fame wealth", "+ Fame and plenty.", "Ve in 6");
w("12.4", "fame wealth", "+ Fame and plenty.", "Ve in 12");
w("12.5", "fame wealth", "+ Fame and plenty.", "Ra in 4 5 10 11");
b.as("lord");
for (const g of ["Mo", "Me", "Ju", "Ve"] as Graha[]) b.put("12.6", "fortune", "- A gentle planet turns harmful by ruling an angle.", when([(k) => say(k.soft(g), `${k.name(g)} is gentle`, g), rulesOf(g, [4, 7, 10])]));
for (const g of ["Su", "Ma", "Sa"] as Graha[]) b.put("12.6", "work fame", "+ A hard planet raises the person to power by ruling or holding an angle.", when([(k) => { const r = k.rules(g).filter((x) => [1, 4, 7, 10].includes(x)); return say(r.length || k.kendra(g), r.length ? `${k.name(g)} rules the ${r.map((x) => ORDINAL[x]).join(" and ")}` : k.put(g), g); }]));
KARAKA.forEach(([, t, what], i) => { if (i !== 7) w("12.7", t, `- The house of ${what} is spoiled by Saturn.`, i === 2 || i === 8 ? `Sa in ${i + 1}` : `Sa in ${i + 1} | H${i + 1} seen Sa`); });
for (const i of [2, 8]) w("12.8", KARAKA[i][1], `+ The house of ${KARAKA[i][2]} gains strength from Saturn's look.`, `H${i + 1} seen Sa`);
w("12.9", "mind character", "- Dull, and leans on others.", "Mo in 1", (k) => say(!k.waxing, "the Moon is waning", "Mo"));
w("12.9", "wealth character", "+ Rich, and of good character.", "Mo in 1", (k) => say(k.waxing, "the Moon is growing", "Mo"));
w("12.10", "fortune", "+ Fortunate.", "Mo Ma in 1 | Mo Ma in 8");
w("12.10", "home wealth", "+ Comes to own land and houses.", one("Ma", "L4"));
w("12.11", "home wealth", "+ Comes to own cattle and other tame animals.", "Ju L4 in 4", one("Ju", "L4"));
KARAKA.forEach(([g, t, what], i) => w("12.12", t, `${i === 7 ? "death" : ""}- The house of ${what} gives bad results: it, its lord or the planet that stands for it is hemmed in by hard planets.`, (k) => { const s = k.at(i + 1), l = k.lord(i + 1), x = [...(k.hemmed(s) ? [`${k.signName(s)}, house ${i + 1},`] : []), ...(k.hemmed(l) ? [k.putLord(i + 1)] : []), ...(k.hemmed(g) ? [k.put(g)] : [])]; return say(x.length, `between hard planets: ${x.join("; ")}`, l, g); }));
w("12.13", "gains fortune", "+ The eleventh and twelfth lords do good.", tied("L11", "L12"));
w("12.13", "gains", "+ The eleventh lord does good.", "L11 in 3 12");
w("12.14", "fortune", "~ No rise in life; results are ordinary.", "L9 in 8");
w("12.15", "mind learning", "+ Intelligent.", "Mo in 6");
w("12.15", "mind character", "- Fickle of mind.", "Mo in 3");

// ================================================================ 13. garlands of planets, and when a period gives what
const GARLAND = ["", "", "", "", "", "Panchagraha Malika", "Shashtagraha Malika", "Saptagraha Malika", "Ashtagraha Malika", "Navagraha Malika"];
/** Every house from the first to the nth holds a planet and no planet stands outside. Rahu and Ketu are seven houses apart, so they can count only from seven houses on. */
const garland = (n: number, from: "As" | "Su") => (k: Kit): Found => { const who = n < 7 ? SEVEN : GRAHAS, h = who.map((g) => k.h(g, from)); return say(h.every((x) => x <= n) && Array.from({ length: n }, (_, i) => i + 1).every((x) => h.includes(x)), `${n < 7 ? "the seven planets" : "all nine planets"} fill houses 1 to ${n}${from === "Su" ? " from the Sun" : ""}, none left empty`, ...who); };
for (const n of [5, 6, 7, 8, 9]) {
  named(GARLAND[n], `13.${n - 4}`, "fortune", "+ Fortunate: the planets make a garland from the ascendant.", garland(n, "As"));
  if (n < 9) named(GARLAND[n], "13.6", "fortune", "+ Fortunate: the planets make a garland from the Sun, as some count it.", garland(n, "Su"));
}
for (const even of [true, false]) per(even ? "13.10" : "13.11", "fortune", even ? "~ Its period gives first what it owes as lord of a trine, and later what it owes for its other house." : "~ Its period gives first what it owes for its other house, and later what it owes as lord of a trine.",
  [{ of: PAIR, is: (k, g) => { const h = k.rules(g), t = h.filter((x) => [1, 5, 9].includes(x)); return say(h.length === 2 && t.length === 1 && k.odd(g) !== even, `${k.put(g)}, ${even ? "an even" : "an odd"} sign; it rules the ${h.map((x) => ORDINAL[x]).join(" and ")}`, g); } }]);
w("13.15", "fortune", "- Gentle planets in the eleventh or twelfth from the Sun move fast and lose strength.", (k) => { const g = k.softs.filter((x) => [11, 12].includes(k.h(x, "Su"))); return say(g.length, g.map((x) => `${k.put(x)}, house ${k.h(x, "Su")} from the Sun`).join("; "), ...g); });
w("13.16", "fortune", "+ Hard planets do good by moving backward.", (k) => { const g = (["Ma", "Sa"] as Graha[]).filter((x) => k.retro(x)); return say(g.length, g.map((x) => `${k.put(x)}, retrograde`).join("; "), ...g); });

// ================================================================ 14. places of the planets
per("14.29", "work fame", "+ Its period gives political power and fame.", ["Ra"], "Ra exalted");

export const RULES: BookRule[] = b.done();

/*
 * Left out, and why.
 * Lost pages (77 and 94 in both scans): 9.1.1, the end of 11.6, and 11.7 to 11.12. 9.1.2 to 9.1.6 are read from the editor's own summary of them.
 * Unclear: 1.12.3 (which yoga it lessens is not said), 6.8 and 6.9 (counts partners by planets, and how is not plain), 9.1.7 (Jupiter as tenth lord in the third acts "as its lord", effect not stated).
 * 1.4.7 prints Saturn in the tenth and names Brihat Jataka as its source, where the planet is the Sun; kept as printed.
 * Method, not a result: 3.1, 11.24, 12.16, 13.7, 13.12 to 13.14 and 14 (dignities). Not a matter of one chart: 10.19 (the children's periods). Said twice in the book: 9.1.17, 9.2.5, 9.2.6.
 * By our own rule: 1.12.4 (more children of one sex), the part of 2.4.8 and 5.4 that turns on caste, and the part of 6.13 that abuses a wife.
 */
