/**
 * Uttara Kalamrita, the parts that judge a birth chart. `at` is kanda.chapter.verse for the first kanda ("1.4.22"), and "2.verse" for the second, which the text does not
 * divide. In chapter 6 a result often runs over two half verses; the number is that of the verse in which it ends.
 *
 * Read from P. S. Sastri's edition of 1994 and, for the Sanskrit, from the scan of his Hindi edition; the second kanda was compared with Laghu Parashari, which says most of the same.
 * "Favourable" of a period lord is read as strong and out of the 6th, 8th and 12th; "unfavourable" as weak, or in one of those houses without strength.
 * Gentle and hard are by nature, unless a line speaks of the houses a planet rules. Rahu and Ketu have the signs the book gives them in 1.6.21.
 */
import { cond, say, type Found, type Part } from "./facts.ts";
import { GRAHAS, LORDS, SEVEN, mod, type Graha, type Kit } from "./kit.ts";
import { scribe } from "./phala.ts";
import type { BookRule, Kind } from "./rule.ts";

const b = scribe("uttarak"); let kind: Kind = "yoga";
const as = (x: Kind) => { kind = x; };
const w = (at: string, topics: string, text: string, ...c: Part[]) => { b.as(kind); b.put(at, topics, text, cond(...c)); };
const named = (name: string, at: string, topics: string, text: string, ...c: Part[]) => { b.as(kind); b.put(at, topics, text, cond(...c), { name }); };
/** One planet: its main period. Two: the second's sub-period in the first's period. */
const per = (at: string, lords: Graha[], topics: string, text: string, ...c: Part[]) => { b.as("period"); b.put(at, topics, text, cond(...c), { lords }); };

const NAME: Record<Graha, string> = { Su: "the Sun", Mo: "the Moon", Ma: "Mars", Me: "Mercury", Ju: "Jupiter", Ve: "Venus", Sa: "Saturn", Ra: "Rahu", Ke: "Ketu" };
const cap = (s: string) => s[0].toUpperCase() + s.slice(1), N: Graha[] = ["Ra", "Ke"], BAD = [6, 8, 12];
const ORD = ["", "1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th", "10th", "11th", "12th"];
const any = (a: number[], c: number[]) => a.some((x) => c.includes(x)), list = (h: number[]) => h.map((x) => ORD[x]).join(" and ");
const rulesText = (k: Kit, g: Graha) => `${k.name(g)} rules the ${list(k.rules(g))}`;
const owns = (g: Graha, ...h: number[]) => (k: Kit): Found => say(any(k.rules(g), h), rulesText(k, g), g);
const free = (g: Graha, ...h: number[]) => (k: Kit): Found => say(!any(k.rules(g), h), rulesText(k, g), g);
/** How two planets are tied, in words; null when they are not. */
const tie = (k: Kit, x: Graha, y: Graha) => (x === y ? null : k.joined(x, y) ? `${k.name(x)} and ${k.name(y)} are together in ${k.signName(k.sign(x))}` : k.exchange(x, y) ? `${k.name(x)} and ${k.name(y)} are in each other's signs` : k.bound(x, y) ? `${k.name(x)} and ${k.name(y)} look at each other` : null);
const tied = (k: Kit, x: Graha, y: Graha): Found => { const t = tie(k, x, y); return t ? { text: t, by: [x, y] } : null; };
const gentle = (k: Kit, x: Graha | "As" | number) => k.touching(x).filter((g) => k.soft(g));
const hardOn = (k: Kit, x: Graha | "As" | number) => k.touching(x, GRAHAS).filter((g) => k.hard(g));
const spot = (k: Kit, g: Graha) => `${k.name(g)} in ${k.signName(k.sign(g))}, house ${k.h(g)}`;
const first = (...p: ((k: Kit) => Found)[]) => (k: Kit): Found => { for (const f of p) { const x = f(k); if (x) return x; } return null; };
const merge = (...f: Found[]): Found => (f.every(Boolean) ? { text: f.map((x) => (x as { text: string }).text).join("; "), by: f.flatMap((x) => (x as { by: Graha[] }).by) } : null);
/** Houses: topic, what they stand for, and how grave it is to lose or to keep it. The 6th and 12th are left out of the verses that say "every house": what their ruin means is not told. */
const HOUSE: [h: number, topics: string, of: string, lose: string, keep: string][] = [
  [1, "self", "the body", "-", "+"], [2, "wealth", "money", "-", "+"], [3, "siblings", "brothers and sisters", "loss-[siblings]", "+"], [4, "home mother", "happiness", "-", "+"], [5, "children", "children", "loss-[children]", "+"],
  [7, "marriage", "marriage", "loss-[marriage]", "+"], [8, "longevity", "length of life", "death-", "death+"], [9, "father fortune", "the father and fortune", "loss-[father fortune]", "+"], [10, "work", "work", "-", "+"], [11, "gains", "gains", "-", "+"],
];
/** What each house's planet by nature is, where the book leaves no doubt. */
const KARAKA: Record<number, Graha> = { 2: "Ju", 3: "Ma", 4: "Mo", 5: "Ju", 7: "Ve", 9: "Su", 11: "Ju" };

// ================================================================ Kanda 1, chapter 1: the birth itself
as("yoga");
const away = (mode: number) => (k: Kit): Found => say([8, 9].includes(k.h("Su")) && k.mode("Su") === mode && !k.sees("Mo", "As") && k.h("Mo") !== 1, `${k.put("Su")}; the Moon, in house ${k.h("Mo")}, does not look at the ascendant`, "Su", "Mo");
w("1.1.10", "father", "birth~[father] The father was in another village at the birth.", away(0));
w("1.1.10", "father", "birth~[father] The father was not at the birth, though in the home village.", away(1));
w("1.1.10", "father", "birth~[father] The father was on the road at the birth.", away(2));
w("1.1.10", "self", "birth-[self mother] The birth was a hard one.", "Mo with hard");

// ================================================================ chapter 2: periods by measured strength
const NEED: Partial<Record<Graha, number>> = { Su: 6.5, Mo: 6, Ma: 5, Me: 7, Ju: 6.5, Ve: 5.5, Sa: 5 };
const power = (g: Graha, lo: number, hi: number, plain: (k: Kit) => boolean) => (k: Kit): Found => {
  const f = k.more.force?.[g];
  if (f === undefined) return say(plain(k), `${spot(k, g)}: its strength is taken from its sign, as it was not measured`, g);
  const r = f * NEED[g]!; return say(r >= lo && r < hi, `${spot(k, g)}, with a measured strength of ${r.toFixed(1)} rupas`, g);
};
const rising = (k: Kit, g: Graha) => mod(k.lon(g) - (EX[g] + 180), 360) < 180;
const EX: Record<Graha, number> = { Su: 10, Mo: 33, Ma: 298, Me: 165, Ju: 95, Ve: 357, Sa: 200, Ra: 50, Ke: 230 };
for (const g of SEVEN) {
  per("1.2.22", [g], "fortune", "+ Of full strength: its period gives all that is hoped for.", power(g, 10, 99, (k) => k.strong(g) && !k.combust(g)));
  const mid = power(g, 5, 10, (k) => !(k.strong(g) && !k.combust(g)) && !k.unable(g));
  per("1.2.23", [g], "fortune", "+ Of middling strength and on its way up to its highest point: its period brings happiness.", mid, (k) => say(rising(k, g), `${k.name(g)} is moving from its fall towards its exaltation`, g));
  per("1.2.23", [g], "fortune", "- Of middling strength and on its way down to its fall: its period goes badly.", mid, (k) => say(!rising(k, g), `${k.name(g)} is moving from its exaltation towards its fall`, g));
  per("1.2.23", [g], "fortune", "- Of little strength: its period brings misery.", power(g, 0, 5, (k) => k.unable(g)));
}

// ================================================================ chapter 3: length of life
w("1.3.6", "longevity", "death+ Lives long.", "Ju Ve Me in angle trine");
w("1.3.6", "longevity", "death~ A middling span of life, not beyond 66.", "Ju Ve Me in 2 3 11");
w("1.3.6", "longevity", "death- A short life.", "Ju Ve Me in bad");
w("1.3.6", "fortune", "- Nothing good comes of the hard planets in these places.", "Su Ma Sa in angle trine 8 12");
/** Seen by a gentle planet that stands in an angle or a trine. */
const blessed = (k: Kit, x: Graha | "As") => k.seenBy(x).filter((g) => k.soft(g) && [1, 4, 5, 7, 9, 10].includes(k.h(g)));
const three = (k: Kit): (Graha | "As")[] => [k.lord(1), k.host(k.lord(1)), "As"];
w("1.3.7", "longevity", "death- A short life. || loss-[marriage children] Without partner and children. || -[mind] Without good sense.", (k) => say(three(k).every((x) => !blessed(k, x).length), `no gentle planet in an angle or trine looks at the ascendant, at its lord, ${k.name(k.lord(1))}, or at that planet's host, ${k.name(k.host(k.lord(1)))}`, k.lord(1), k.host(k.lord(1))));
w("1.3.7", "longevity", "death+ Lives long. || +[fortune wealth mind fame] Great fortune, wealth, good sense and fame.", (k) => { const x = three(k).map((y) => blessed(k, y)); return say(x.every((y) => y.length), `from angles or trines ${k.names([...new Set(x.flat())])} look at the ascendant, its lord and that planet's host`, k.lord(1), ...x.flat()); });
w("1.3.8", "longevity", "death- A very short life, however long a life the rest of the chart promises.",
  (k) => { const l = k.lord(1); return say(!gentle(k, l).some((g) => k.sees(g, l)) && !k.seenBy(k.host(l)).some((g) => k.soft(g)), `no gentle planet looks at the first lord, ${k.name(l)}, or at its host, ${k.name(k.host(l))}`, l); },
  first(...(["As", "Mo"] as const).map((x) => (k: Kit): Found => say(k.sees(k.lord(8), x) && k.lord(8) !== x, `the 8th lord, ${k.name(k.lord(8))}, looks at ${x === "As" ? "the ascendant" : "the Moon"}`, k.lord(8))),
    ...(["As", "Mo"] as const).map((x) => (k: Kit): Found => { const l = k.lord(8, x), s = k.seenBy(l).filter((g) => g === "Sa" || g === "Ma"); return say(s.length, `${k.names(s)} looks at ${k.name(l)}, lord of the 8th from ${x === "As" ? "the ascendant" : "the Moon"}`, l, ...s); })));

// ================================================================ chapter 4: yogas and houses
/** Verse 1: what makes a planet one that raises; verse 2: what spoils it. Nearly every chart has some such pair that is spoilt, so verse 2 is told only by the silence of verse 1. */
const merit = (k: Kit, g: Graha): string | null => k.exalted(g) ? "is exalted" : k.root(g) ? "is in its root sign" : k.own(g) ? "is at home" : k.befriended(g) ? "is in a friend's sign" : k.kendra(g) && k.vargottama(g) ? "is in an angle and keeps its sign in the ninth part" : k.trikona(g) ? "is in a trine" : gentle(k, g).length || k.cradled(g) ? "has gentle planets about it" : any(k.rules(g), [4, 7, 10]) && any(k.rules(g), [5, 9]) ? "rules an angle and a trine" : null;
const flaw = (k: Kit, g: Graha): string | null => k.fallen(g) ? "is in its fall" : k.inFoeSign(g) ? "is in a foe's sign" : k.combust(g) ? "is lost in the Sun's light" : k.with(g).some((x) => x === "Su" || x === "Ra" || k.retro(x)) ? "is with the Sun, Rahu or a planet moving back" : hardOn(k, g).length || k.hemmed(g) ? "has hard planets about it" : null;
const couples = (k: Kit) => SEVEN.flatMap((x, i) => SEVEN.slice(i + 1).filter((y) => k.bound(x, y) && ((any(k.rules(x), [1, 4, 7, 10]) && any(k.rules(y), [1, 5, 9])) || (any(k.rules(y), [1, 4, 7, 10]) && any(k.rules(x), [1, 5, 9]))) && merit(k, x) && merit(k, y)).map((y) => [x, y] as const));
w("1.4.1", "work fame", "+ Great fame, and a place as ruler or head of the administration.", (k) => { const c = couples(k).find(([x, y]) => !flaw(k, x) && !flaw(k, y)); return c ? merge(tied(k, ...c), { text: c.map((g) => `${k.name(g)} ${merit(k, g)}`).join("; "), by: [...c] }) : null; });

/** The 9th and 10th lords, unless one of them rules the 8th or 11th. */
const clean = (k: Kit) => { const x = k.lord(9), y = k.lord(10); return any([...k.rules(x), ...k.rules(y)], [8, 11]) ? null : [x, y] as const; };
const both = (k: Kit) => `${k.putLord(9)}, and ${k.putLord(10)}`;
const RAJA = "+ Wealth and happiness, as in the life of a ruler.";
const raja = (test: (k: Kit, x: Graha, y: Graha) => boolean) => (k: Kit): Found => { const c = clean(k); return c && say(test(k, ...c), both(k), ...c); };
named("Raja", "1.4.3", "wealth work", RAJA, raja((k, x, y) => k.own(x) && k.own(y)));
named("Raja", "1.4.3", "wealth work", RAJA, raja((k, x, y) => x !== y && k.joined(x, y) && [9, 10].includes(k.h(x))));
named("Raja", "1.4.3", "wealth work", RAJA, raja((k, x, y) => k.exchange(x, y)));
named("Raja", "1.4.3", "wealth work", RAJA, raja((k, x, y) => x !== y && k.sees(x, y) && k.sees(y, x)));
named("Raja", "1.4.3", "wealth work", RAJA, raja((k, x, y) => [x, y].every((g) => [1, 4, 5, 7].some((h) => k.lord(h) !== x && k.lord(h) !== y && k.joined(k.lord(h), g)))), (k) => { const c = clean(k)!; return say(true, `with them ${k.names([...new Set([1, 4, 5, 7].map((h) => k.lord(h)).filter((l) => !c.includes(l) && c.some((g) => k.joined(g, l))))])}, lords of the 1st, 4th, 5th or 7th`, ...c); });
named("Raja", "1.4.3", "wealth work", RAJA, raja((k, x, y) => [x, y].every((g) => [1, 4, 5, 7].includes(k.h(g)))));
([[1, "", "high"], [9, " from the 9th", "middling"], [10, " from the 10th", "small"]] as const).forEach(([from, label, size]) =>
  w("1.4.4", "work wealth", `+ Wealth and a ${size} place among those who rule.`, (k) => {
    const s = k.at(from), x = k.lord(9, s), y = k.lord(10, s), h = k.host(k.lord(1)), t = tie(k, x, y), who = `${k.name(x)} and ${k.name(y)}, lords of the 9th and 10th${label}, are strong`;
    return say(x !== y && k.able(x) && k.able(y) && (t || [4, 7, 10].includes(k.h(x, y)) || (k.joined(x, h) && k.joined(y, h))), `${who}${t ? `; ${t}` : [4, 7, 10].includes(k.h(x, y)) ? " and in angles from each other" : ""}`, x, y);
  }));
/** All of a set stand in the set's own signs, or all look at each other from a friend's sign, home or exaltation. */
const ring = (k: Kit, set: Graha[], signs: number[]): boolean => { const u = [...new Set(set)]; return u.length > 1 && (u.every((g) => signs.includes(k.sign(g))) || (u.every((g) => k.exalted(g) || k.own(g) || k.befriended(g)) && u.every((g) => u.every((x) => x === g || k.joined(g, x) || (k.sees(g, x) && k.sees(x, g)))))); };
const set = (h: number[]) => (k: Kit): Found => { const g = h.map((x) => k.lord(x)); return say(ring(k, g, h.map((x) => k.at(x))), h.map((x) => k.putLord(x)).join("; "), ...g); };
w("1.4.5", "fortune", "+ Prosperity.", (k) => { const l = k.lord(1), n = LORDS[k.nav("As")], h = k.host(l); return say(ring(k, [l, n, h], [k.sign("As"), k.nav("As"), k.sign(l)]), `the lord of the ascendant, ${spot(k, l)}; of the ninth part rising, ${spot(k, n)}; and the first lord's host, ${spot(k, h)}`, l, n, h); });
w("1.4.5", "home", "+ Horses, elephants and other vehicles.", set([9, 10]));
w("1.4.5", "children home", "+ Happiness and children.", set([3, 4, 5, 7]));
w("1.4.5", "wealth", "+ Wealth.", set([2, 11]));

as("lord");
/** What weakens the lord of a house (verses 6 and 10). */
const ills = (k: Kit, l: Graha) => [k.fallen(l) && "in its fall", k.inFoeSign(l) && "in a foe's sign", k.combust(l) && "lost in the Sun's light", k.navFallen(l) && "in its fall in the ninth part", k.friend(l, LORDS[k.nav(l)]) === -1 && "in a foe's ninth part", k.touching(l).some((x) => k.friend(l, x) === -1) && "joined or seen by its foe"].filter(Boolean) as string[];
for (const [h, t, of, lose, keep] of HOUSE) {
  w("1.4.6", t, `${lose} The house of ${of} is ruined.`, (k) => { const l = k.lord(h), x = [k.h(l) === 8 && h !== 8 && "in the 8th", ...ills(k, l).filter((y) => /^(in its fall|in a foe's sign|lost in the Sun's light)$/.test(y))].filter(Boolean); return say(x.length && !gentle(k, l).length, `${k.putLord(h)}, is ${x.join(" and ")}, and no gentle planet joins or looks at it`, l); });
  w("1.4.10", t, `${lose} The house of ${of} comes to nothing at all.`, (k) => { const l = k.lord(h), x = ills(k, l); return say(k.dusthana(l) && k.h(l) !== h && x.length && !gentle(k, l).length, `${k.putLord(h)}, is ${x.join(" and ")}, with no help from a gentle planet`, l); });
  w("1.4.11", t, `${keep} The house of ${of} thrives beyond compare, and soon.`, (k) => { const l = k.lord(h), s = k.at(h), o = k.host(l), x = k.exalted(l) || k.own(l) || k.befriended(l) || k.navOwn(l) || k.cradled(l), y = k.exalted(o) ? `its host, ${k.name(o)}, is exalted` : gentle(k, l).length ? `${k.names(gentle(k, l))} joins or looks at it` : ""; return say([1, 3, 4, 5, 7, 9, 10, 11].includes(k.h(l, s)) && x && y, `${k.putLord(h)}, is well placed from its house, and ${y}`, l); });
  const c = KARAKA[h];
  if (c) w("1.4.12", t, `${lose} The house of ${of} is ruined: house, lord and the planet that stands for it are all beset.`, (k) => { const l = k.lord(h), s = k.at(h); return say([s, l, c].every((x) => (k.hemmed(x) || hardOn(k, x).length) && !gentle(k, x).length) && k.unable(l) && k.unable(c), `hard planets and no gentle ones are on ${k.signName(s)}, on its lord, ${k.name(l)}, and on ${k.name(c)}, and both planets are without strength`, l, c); });
  w("1.4.13", t, `${keep} Good comes of the house of ${of}.`, (k) => { const l = k.lord(h), x = k.host(l), y = LORDS[k.nav(l)]; return say(x !== l && y !== l && k.able(x) && k.able(y), `${k.putLord(h)}, has strong hosts in both charts, ${k.names([...new Set([x, y])])}`, l, x, y); });
  w("1.4.13", t, `${keep} A strong gentle planet gives the good of the house of ${of}.`, (k) => { const x = k.in(h).filter((g) => k.soft(g) && k.able(g) && k.friend(g, LORDS[k.nav(g)]) >= 0 && !k.navFallen(g)); return say(x.length, x.map((g) => k.put(g)).join("; "), ...x); });
  w("1.4.14", t, `${lose} The house of ${of} suffers, for its lord is in a bad place.`, (k) => { const l = k.lord(h); return say(k.dusthana(l) && k.h(l) !== h && !k.strong(l) && !k.befriended(l) && !k.seenBy(l).some((g) => k.soft(g)) && !(l === "Ve" && k.h(l) === 12) && !(l === "Me" && k.h(l) === 8) && !(l === "Ju" && k.h(l) === 6), k.putLord(h), l); });
  if (c && c !== "Mo") w("1.4.18", t, `${lose} The good of the house of ${of} is lost, for the planets concerned are at odds.`, (k) => { const l = k.lord(h), x = [k.host(l), LORDS[k.nav(l)]]; return say(k.friend(c, l) === -1 && x.every((g) => g !== l && (k.friend(g, l) === -1 || k.friend(g, c) === -1)), `${k.name(c)} is a foe of the lord, ${k.name(l)}, whose hosts in both charts, ${k.names([...new Set(x)])}, are hostile too`, l, c, ...x); });
  if (c) w("1.4.19", t, `${keep} Good fortune in the house of ${of}.`, (k) => { const l = k.lord(h); return tied(k, l, c); });
}

w("1.4.7", "work", "+ A judge.", "L1 in 1", (k) => say(k.third(k.lord(1)) === 1, "the first lord is in the first ten degrees of the sign", k.lord(1)));
w("1.4.7", "work", "+ Rules over a district.", "L1 in 1", (k) => say(k.third(k.lord(1)) === 2, "the first lord is in the middle ten degrees of the sign", k.lord(1)));
w("1.4.7", "work", "+ Head of a village.", "L1 in 1", (k) => say(k.third(k.lord(1)) === 3, "the first lord is in the last ten degrees of the sign", k.lord(1)));
w("1.4.7", "work fame", "+ Chief ruler of the land, honoured by other rulers.", "L1 in 1", "L1 touch Ve/Ju/Me | L1 exalted");
as("yoga");
w("1.4.8", "learning character fame", "+ Knows everything, has every good quality, gives freely and is praised by all.", (k) => say(k.gap("Su", "Mo") >= 150, "the Moon is full or near it", "Mo"), "Mo in 4 7 9 10", "Mo able", "Mo touch Ju/Ve");
w("1.4.8", "learning character fame", "+ Knows everything, has every good quality, gives freely and is praised by all.", "Ma Sa in 2 10", "Ma Sa able", "Ma Sa seen soft");
as("house");
w("1.4.9", "fortune", "+ Jupiter, lord of the 3rd and 12th, still brings good.", owns("Ju", 3), owns("Ju", 12));
w("1.4.9", "fortune", "+ Jupiter as lord of the 8th brings good.", owns("Ju", 8));
w("1.4.9", "fortune", "+ Jupiter in the 8th brings good.", "Ju in 8");
w("1.4.9", "fortune", "+ Venus in the 6th brings good.", "Ve in 6");
w("1.4.9", "fortune", "+ Rahu here brings good.", "Ra in 4 7 9 10 11");
w("1.4.9", "fortune", "+ Ketu in the 3rd brings good.", "Ke in 3");
as("sign");
for (const g of SEVEN) w("1.4.13", "fortune", `+ Well placed by sign, ${NAME[g]} brings happiness${g === "Su" || g === "Ma" || g === "Sa" ? ", hard planet though it is" : ""}.`, `${g} high | ${g} friend | ${g} vargottama`);
as("house");
w("1.4.14", "fortune", "+ Venus in the 12th gives happiness.", "Ve in 12");
w("1.4.14", "fortune", "+ Mercury in the 8th gives happiness.", "Me in 8");
w("1.4.14", "fortune", "+ Jupiter in the 6th gives happiness.", "Ju in 6");
for (const h of BAD) w("1.4.14", "fortune", `+ A planet in the ${ORD[h]} does good there, for it is at home, exalted, with a friend, or seen by a gentle planet.`, (k) => { const x = k.in(h, "As", SEVEN).filter((g) => k.strong(g) || k.befriended(g) || k.seenBy(g).some((y) => k.soft(y))); return say(x.length, x.map((g) => k.put(g)).join("; "), ...x); });
w("1.4.16", "fortune", "+ Every gentle planet is well placed, none in the 8th or 12th.", (k) => say(k.softs.every((g) => ![8, 12].includes(k.h(g))), k.softs.map((g) => k.put(g)).join("; "), ...k.softs));
for (const g of ["Su", "Ma", "Sa", "Ra", "Ke"] as Graha[]) w("1.4.16", "fortune", `+ ${cap(NAME[g])}, a hard planet, does good in this house.`, `${g} in 3 6 10 11`);
w("1.4.16", "fortune", "+ The Sun does good in the 9th.", "Su in 9");
w("1.4.16", "fortune", "+ Saturn does good in the 9th.", "Sa in 9");
w("1.4.16", "fortune", "+ Saturn does good even in the ascendant, being at home, exalted or in a sign of Jupiter.", "Sa in 1", "Sa high | Sa host Ju");
w("1.4.16", "fortune", "+ Venus in the 12th does good, as neither its sign nor its ninth part is Saturn's.", "Ve in 12", "not Ve host Sa", "not Ve navhost Sa");
for (const g of ["Ju", "Ve"] as Graha[]) w("1.4.17", "fortune", `+ ${cap(NAME[g])}, in a gentle planet's sign and together with its lord, does good.`, (k) => { const l = k.host(g); return say(l !== g && k.soft(l) && k.joined(l, g), `${k.put(g)}, with its host, ${k.name(l)}`, g, l); });
as("yoga");
([[8, [6, 12]], [6, [8, 12]], [12, [6, 8]]] as const).forEach(([h, to]) => named("Viparita Raja", "1.4.22", "work fame wealth", "+ Becomes famous, prosperous and powerful, like a great ruler.", (k) => {
  const l = k.lord(h), o = BAD.filter((x) => x !== h).map((x) => k.lord(x)).filter((x) => x !== l && k.bound(l, x));
  const pure = [l, ...o].every((x) => SEVEN.every((y) => y === x || y === l || o.includes(y) || BAD.some((z) => k.lord(z) === y) || !k.bound(x, y)));
  return say((to as readonly number[]).includes(k.h(l)) && o.length && pure, `${k.putLord(h)}; ${o.map((x) => tie(k, l, x)).join("; ")}; no other planet is tied to them`, l, ...o);
}));
w("1.4.23", "work wealth fame learning", "+ A ruler honoured by other rulers, wise, very wealthy, famous and brave. || death+ Lives long.", (k) => { const l = [4, 9, 10].map((h) => k.lord(h)), f = k.hards.filter((g) => k.fallen(g)), s = k.softs.filter((g) => k.able(g) && (k.kendra(g) || k.trikona(g))); return say(f.length && s.length && k.joined(...l) && [9, 10].includes(k.h(l[0])), `${k.names([...new Set(l)])}, lords of the 4th, 9th and 10th, in house ${k.h(l[0])}; ${k.names(f)} in fall; ${k.names(s)} strong in an angle or trine`, ...l, ...f, ...s); });
as("lord");
for (const g of ["Su", "Mo"] as Graha[]) w("1.4.25", "fortune", `- ${cap(NAME[g])}, as lord of a harmful house, brings much suffering.`, owns(g, 6, 8));
as("yoga");
named("Adhi", "1.4.26", "work fame learning marriage children", "+ A ruler or one like a ruler, happy, victorious, famous and learned, with partner, children, friends, comforts and vehicles. || death+ Lives long.", "Me Ju Ve in 6 7 8 from Mo", "Me soft", (k) => say([6, 7, 8].every((h) => k.in(h, "Mo").every((g) => k.soft(g))), "no hard planet is in those houses", "Mo"));
const RAYS: Record<string, number> = { Su: 30, Mo: 16, Ma: 6, Me: 8, Ju: 10, Ve: 12, Sa: 1 };
const indu = (k: Kit) => { const x = k.lord(9), y = k.lord(9, "Mo"), n = (RAYS[x] + RAYS[y]) % 12 || 12, s = k.at(n, "Mo"); return { s, g: k.inSign(s), text: `the rays of the two ninth lords, ${k.name(x)} and ${k.name(y)}, point to ${k.signName(s)}, the ${ORD[n]} from the Moon` }; };
w("1.4.27", "wealth", "+ Wealth in the millions.", (k) => { const i = indu(k); return say(i.g.length && i.g.every((g) => k.soft(g)), `${i.text}, which holds only the gentle ${k.names(i.g)}`, ...i.g); });
w("1.4.27", "wealth", "~ Wealth in the thousands only.", (k) => { const i = indu(k), x = i.g.filter((g) => k.hard(g)); return say(x.length && !x.some((g) => k.exalted(g)), `${i.text}, which holds the hard ${k.names(x)}`, ...x); });
w("1.4.27", "wealth", "+ Wealth in the millions, for the hard planet there is exalted.", (k) => { const i = indu(k), x = i.g.filter((g) => k.hard(g) && k.exalted(g)); return say(x.length, `${i.text}, which holds ${k.names(x)}, exalted`, ...x); });
/** Strong lords of the 2nd, 5th, 9th and 11th tied to each other, and the lords of the 6th, 8th and 12th tied to them. */
const money = (k: Kit) => { const l = [...new Set([2, 5, 9, 11].map((h) => k.lord(h)))].filter((g) => k.able(g)), m = l.filter((g) => l.some((x) => k.bound(g, x))), e = [...new Set(BAD.map((h) => k.lord(h)))].filter((g) => !m.includes(g) && m.some((x) => k.bound(g, x))); return { m, e, text: m.map((g) => `${rulesText(k, g)} and is strong`).join("; ") }; };
const rich = (k: Kit): Found => { const { m, e, text } = money(k); return say(m.length && !e.length, `${text}; they are tied to each other`, ...m); };
const robbed = (k: Kit): Found => { const { m, e, text } = money(k); return say(m.length && e.length, `${text}; tied to them is ${k.names(e)}, lord of a harmful house`, ...m, ...e); };
named("Dhana", "1.4.28", "wealth", "+ Wealth in the hundreds of thousands.", rich);
w("1.4.28", "wealth rivals", "- All the wealth is lost; debts, and trouble from enemies.", robbed);
for (const g of SEVEN) {
  per("1.4.28", [g], "wealth", "+ The great wealth comes in this planet's period.", rich, (k) => say(money(k).m.includes(g), rulesText(k, g), g));
  per("1.4.28", [g], "wealth rivals", "- In this planet's period the wealth is lost, and debts and enemies press.", robbed, (k) => say([2, 5, 9, 11].some((h) => k.lord(h) === g), rulesText(k, g), g));
}
const squared = (k: Kit): Found => say(SEVEN.every((g) => [1, 4, 7, 10, 2, 5, 8, 11].includes(k.h(g))), "all seven planets are in angles and the houses next after them, none in the 3rd, 6th, 9th or 12th", ...SEVEN);
w("1.4.29", "work", "+ A ruler, or the head of the administration.", squared);
w("1.4.29", "wealth fame", "+ Wealthy, and praised by good people.", squared, (k) => { const x = (["Me", "Ju", "Ve"] as Graha[]).filter((g) => k.soft(g)); return say(k.gap("Su", "Mo") >= 150 && x.every((g) => !hardOn(k, g).length), `the Moon is full or near it, and no hard planet joins or looks at ${k.names(x)}`, "Mo", ...x); });
w("1.4.29", "wealth fame", "~ Less of the wealth and the praise, as the Moon is not full.", squared, (k) => say(k.gap("Su", "Mo") < 150, "the Moon is not full", "Mo"));
/** Degrees the heavens have turned since noon, 15 to the hour; 180 is midnight. */
const past = (k: Kit) => { const E = (23.44 * Math.PI) / 180, ra = (l: number) => { const x = ((l + k.c.ayan) * Math.PI) / 180; return (Math.atan2(Math.sin(x) * Math.cos(E), Math.cos(x)) * 180) / Math.PI; }; return mod(ra(k.c.mc) - ra(k.lon("Su")), 360); };
const hour = (k: Kit): Found => { const d = past(k), n = d % 180; return k.c.settings.lagna === "moon" ? null : say(n <= 12, `born ${Math.round(n * 4)} minutes after ${d < 180 ? "noon" : "midnight"}`, "Su"); };
w("1.4.30", "work rivals character learning", "+ A ruler who beats all enemies, keeps to good custom and is well read.", hour);
const fortune = (ok: (k: Kit, g: Graha) => boolean, how: string) => (k: Kit): Found => { const x = k.in(2, "As", SEVEN).filter((g) => k.exalted(g)), y = x.flatMap((g) => k.seenBy(g)).filter((g) => ok(k, g)); return say(y.length, `${k.names(x)} is exalted in the 2nd and seen by ${k.names([...new Set(y)])}, ${how}`, ...x, ...y); };
w("1.4.30", "wealth", "+ Wealth in the tens of millions.", hour, fortune((k, g) => k.exalted(g), "exalted too"));
w("1.4.30", "wealth", "+ Happy, with wealth in the hundreds of thousands.", hour, fortune((k, g) => k.own(g) && !k.exalted(g), "at home"));

// ---- the image of a house (arudha)
const PADA: [h: number, topics: string, of: string, lose: string][] = [[2, "wealth", "money", "-"], [4, "home learning", "home and learning", "-"], [5, "children", "children", "loss-[children]"], [7, "marriage", "marriage", "loss-[marriage]"], [9, "fortune", "fortune", "-"], [10, "work", "work and rank", "-"]];
const inPada = (k: Kit, h: number) => `the image of ${h === 1 ? "the ascendant" : `the ${ORD[h]} house`} is ${k.signName(k.pada(h))}`;
w("1.4.35", "fortune", "+ Every pleasure, and good fortune.", (k) => { const s = k.pada(1), x = k.inSign(s).filter((g) => k.soft(g)); return say(k.soft(LORDS[s]) && x.length, `${inPada(k, 1)}, a gentle planet's sign, and holds ${k.names(x)}`, ...x); });
w("1.4.35", "work learning", "+ A ruler and a great scholar.", (k) => { const x = k.softs; return say(x.every((g) => [1, 4, 5, 7, 9, 10].includes(k.h(g, k.pada(1)))), `${inPada(k, 1)}, and ${k.names(x)} are in angles and trines from it`, ...x); });
w("1.4.35", "fortune", "- Comforts, rank and learning are denied.", (k) => { const s = k.pada(1), at = (k2: Kit) => GRAHAS.filter((g) => [1, 4, 5, 7, 9, 10].includes(k2.h(g, s))), x = at(k).filter((g) => k.hard(g)); return say(x.length > 1 && !at(k).some((g) => k.soft(g)), `${inPada(k, 1)}, with ${k.names(x)} and no gentle planet in angles and trines from it`, ...x); });
w("1.4.35", "fortune", "- Hard planets in harmful places from the ascendant's image deny comfort and rank.", (k) => { const x = GRAHAS.filter((g) => k.hard(g) && BAD.includes(k.h(g, k.pada(1)))); return say(x.length > 2, `${inPada(k, 1)}, and ${k.names(x)} are in the 6th, 8th or 12th from it`, ...x); });
for (const [h, t, of, lose] of PADA) {
  w("1.4.35", t, `+ Good comes of ${of}.`, (k) => { const s = k.pada(h), x = k.inSign(s).filter((g) => k.soft(g)); return say(x.length && k.soft(LORDS[s]), `${inPada(k, h)}, a gentle planet's sign, and holds ${k.names(x)}`, ...x); });
  w("1.4.35", t, `${lose} Harm to ${of}.`, (k) => { const s = k.pada(h), x = k.inSign(s).filter((g) => k.hard(g)); return say(x.length && !k.inSign(s).some((g) => k.soft(g)) && !k.soft(LORDS[s]), `${inPada(k, h)}, a hard planet's sign, and holds ${k.names(x)}`, ...x); });
}
w("1.4.36", "children", "+ Many children.", (k) => { const p = [2, 5, 9].map((h) => k.pada(h)); return say(p.every((s) => !hardOn(k, s).length) && p.some((s) => gentle(k, s).length), `no hard planet joins or looks at the images of the 2nd, 5th and 9th, ${[...new Set(p)].map((s) => k.signName(s)).join(" and ")}`, "Ju"); });
const LOST = "loss-[children] Children are lost or born dead.", TRIO: Graha[] = ["Me", "Sa", "Ma"], SEATS = [2, 5, 9, 12];
w("1.4.37", "children", LOST, (k) => { const p = SEATS.map((h) => k.pada(h)); return say(TRIO.every((g) => p.includes(k.sign(g))), `${TRIO.map((g) => k.put(g)).join("; ")}: all in images of the 2nd, 5th, 9th or 12th`, ...TRIO); });
w("1.4.37", "children", LOST, (k) => { const l = [...new Set(SEATS.map((h) => k.lord(h)))]; return say(TRIO.every((g) => l.some((x) => x !== g && k.joined(x, g))), `Mercury, Saturn and Mars are each joined by a lord of the 2nd, 5th, 9th or 12th`, ...TRIO); });
w("1.4.37", "children", LOST, (k) => say(TRIO.every((g) => SEATS.includes(k.h(g)) && SEATS.includes(k.vh(9, g))), `${TRIO.map((g) => k.put(g)).join("; ")}: in the 2nd, 5th, 9th or 12th in both charts`, ...TRIO));
w("1.4.37", "children", LOST, "Sa Ju in 2 5 9 12", "Sa with Ju");
w("1.4.37", "children", "~ Adopts a child.", "H10 touch Sa", "L10 touch Sa");
w("1.4.38", "marriage", "loss+[marriage] The first partner is not lost.", "H8 with soft | H8 touch Ju");
const upa = (test: (k: Kit, s: number, hard: Graha[], soft: Graha[]) => boolean) => (k: Kit): Found => { const s = k.pada(12), x = k.inSign(s), h = x.filter((g) => k.hard(g)), f = x.filter((g) => k.soft(g)); return say(x.length && test(k, s, h, f), `the image of the 12th house is ${k.signName(s)} and holds ${k.names(x)}`, ...x); };
w("1.4.39", "marriage", "+ A beautiful partner of good character. || death+[marriage] The partner lives long.", upa((_, __, h, f) => f.length > 0 && !h.length));
w("1.4.39", "marriage", "loss-[marriage] Two partners are lost.", upa((k, _, h) => h.some((g) => k.fallen(g))));
w("1.4.39", "marriage", "~ More than one marriage, and the partners live.", upa((k, s, h) => h.some((g) => k.exalted(g)) && gentle(k, s).length > 0));
w("1.4.39", "marriage", "~ Does not marry again.", upa((k, s, h) => h.some((g) => k.exalted(g)) && !gentle(k, s).length));
const pair = (k: Kit) => [7, 12].map((h) => k.pada(h)), pairText = (k: Kit) => `the images of the 7th and 12th houses are ${pair(k).map((s) => k.signName(s)).join(" and ")}`;
w("1.4.40", "marriage family", "+ The partner brings happiness and carries the family on. || death+[marriage] The partner lives long.", (k) => { const x = pair(k).map((s) => gentle(k, s)); return say(x.every((g) => g.length) && pair(k).every((s) => !k.inSign(s).some((g) => k.hard(g))), `${pairText(k)}, with ${k.names([...new Set(x.flat())])} on them and no hard planet in them`, ...x.flat()); });
w("1.4.40", "marriage", "loss-[marriage] Partners are lost, as many as the hard planets there.", (k) => { const x = pair(k).map((s) => k.inSign(s).filter((g) => k.hard(g))); return say(x.every((g) => g.length) && pair(k).every((s) => !gentle(k, s).length), `${pairText(k)}, and hold ${k.names([...new Set(x.flat())])}`, ...x.flat()); });

// ---- the planet furthest along its sign
const lead = (...g: Graha[]) => (k: Kit): Found => { const a = k.karaka("AK"); return say(!g.includes(a) && g.every((x) => k.joined(x, a)), `${k.name(a)}, the planet furthest along its sign, is with ${k.names(g)}`, a, ...g); };
w("1.4.42", "work", "+ An adviser on strategy in the ruler's palace.", lead("Su"));
w("1.4.42", "wealth learning", "+ Wealthy, a scholar, with many pleasures.", lead("Mo", "Ve"), (k) => say(k.waxing, "the Moon is growing", "Mo"));
w("1.4.42", "work", "~ A soldier, a commander or a worker in metal. || conduct- A rogue.", lead("Ma"));
w("1.4.43", "work", "+ Skilled in sculpture, or a trader in pots, cloth and other goods.", lead("Me"));
w("1.4.43", "learning", "+ Skilled in rites, and well versed in the Vedas and the studies that go with them.", lead("Ju"));
w("1.4.43", "longevity", "death+ Lives long.", lead("Ve"));
w("1.4.43", "work", "~ Busy with many kinds of work.", lead("Sa"));
w("1.4.43", "work", "+ Skilled with poisons and drugs, and in working metal.", first(lead("Ra"), lead("Ke")));
/** The nth sign from that planet (or from the ascendant's image). */
const fromLead = (n: number, test: (k: Kit, s: number) => Graha[] | null, label = "the planet furthest along its sign", base = (k: Kit) => k.sign(k.karaka("AK"))) => (k: Kit): Found => { const s = k.at(n, base(k)), x = test(k, s); return x && say(x.length, `${k.names(x)} ${x.length > 1 ? "are" : "is"} in ${x.every((g) => k.sign(g) === s) ? "" : "or look at "}${k.signName(s)}, the ${ORD[n]} from ${label}`, ...x); };
const on = (...g: Graha[]) => (k: Kit, s: number) => (g.every((x) => k.touch(x, s)) ? g : null);
w("1.4.44", "work", "+ Serves a ruler.", fromLead(2, on("Su", "Ve")));
w("1.4.44", "character", "+ Brave.", fromLead(3, (k, s) => k.inSign(s).filter((g) => k.hard(g))));
w("1.4.44", "character", "- Timid, and always afraid.", fromLead(3, (k, s) => k.inSign(s).filter((g) => k.soft(g))));
w("1.4.44", "travel work", "+ A great sailor.", fromLead(4, (k, s) => (k.sign("Mo") === s && k.sees("Ve", s) ? ["Mo", "Ve"] : null)));
w("1.4.44", "home", "+ Palaces and happiness.", fromLead(4, on("Mo", "Ve")));
const image = (test: (k: Kit, s: number) => Graha[] | null) => fromLead(4, test, "the ascendant's image", (k) => k.pada(1));
w("1.4.45", "home", "+ Many great houses.", image(on("Mo", "Ve")));
w("1.4.45", "home", "+ Many great houses. || illness- White patches, or leprosy.", image((k, s) => k.inSign(s).filter((g) => k.exalted(g))));

// ================================================================ chapter 6: periods
const KIND: Record<string, number[]> = { Ra: [1, 2, 6, 10], Ke: [5, 7, 9] }, CRUEL: Record<string, number[]> = { Ra: [4, 7], Ke: [1, 3] };
const fit = (k: Kit, g: Graha) => (N.includes(g) ? KIND[g].includes(k.sign(g)) : k.able(g)), unfit = (k: Kit, g: Graha) => (N.includes(g) ? CRUEL[g].includes(k.sign(g)) : k.unable(g));
const well = (g: Graha) => (k: Kit): Found => say(fit(k, g) && !k.dusthana(g), `${k.put(g)}: strong and well placed`, g);
const ill = (g: Graha) => (k: Kit): Found => say(unfit(k, g) || (k.dusthana(g) && !fit(k, g)), `${k.put(g)}: ${unfit(k, g) ? "without strength" : "in a harmful house"}`, g);
const PERIOD: [Graha, string, string, string, string, string][] = [
  ["Su", "7", "children learning wealth fame", "+ Children, intelligence, knowledge, power, a way to wealth, fame, happiness and the favour of God.", "wealth work rivals", "- Great trouble, work without fruit, loss of money, worry, enemies and the ruler's displeasure. || illness- Ill health. || death-[father] Danger to the father's life."],
  ["Mo", "8", "mother home wealth", "+ The mother thrives; tanks are dug; land, gardens, a house, wealth, blessings, happy events and a palanquin.", "wealth mind", "- Want of food, misery, loss of pleasure and money, no learning, a short temper and the dislike of others. || illness- Ill health and fevers. || death-[mother] Danger to the mother's life."],
  ["Ma", "9", "home mind wealth rivals siblings", "+ Land, things long wished for, wisdom, a clear mind, courage, money, enemies destroyed, and younger brothers and sisters.", "siblings home work", "- Distress to younger brothers and sisters, quarrels, trouble over land, fire, the government's pressure and the anger of the wise. || illness- Wounds, harm to the eyes and disease."],
  ["Me", "10", "wealth home family", "+ Good clothes, great wealth, more grain, happiness, a home, relatives, success and things wished for.", "travel mind wealth home", "- Journeys abroad, temper, a duller mind, worry from traders, quarrels, danger, and loss of land and money. || loss- Relatives are lost."],
  ["Ju", "11", "work children wealth home", "+ Charge over many villages, children, wealth, good fortune, good qualities, people who depend on one, horses, palanquins and splendour.", "work wealth father", "- The ruler's displeasure, worry, lost courage, want of grain and money, trouble from priests and the father's anger. || illness- Disease, and a wasting illness."],
  ["Ve", "12", "fortune wealth home", "+ Happiness, prosperity, high position, palanquins, every form of wealth, a mind set on what is right, gold, gardens, horses, music and festivals.", "marriage wealth", "- Fear about the partner, and loss of money. || conduct- Turns base and thievish, and makes grave mistakes. || illness- Disease that comes of many affairs."],
  ["Sa", "13", "work wealth home mind", "+ Prosperity, good sense, rites performed, land, the headship of a village or town, success in trade and in much else, and constant zeal.", "work", "- The ruler's anger. || loss- Loss of wealth. || illness- Harm from poison, ailments of the body, lameness and disease. || conduct- Does what is forbidden."],
  ["Ra", "14", "work wealth learning travel", "+ Full prosperity, a high place of authority, right conduct, wealth, knowledge of scripture, pilgrimage, influence and a rise.", "rivals", "- Fear of snakes and poison, danger from weapons and fire, a fall from a tree and torment by enemies. || illness- Ailments of the whole body."],
  ["Ke", "15", "wealth learning rivals", "+ Success, wealth after hard and harsh work, good fortune from a foreign ruler, a start in poetry, and enemies destroyed.", "work", "- Great difficulty, failure, work without profit, loss of position and stubborn folly. || illness- Ulcers, fever in the bones and trembling."],
];
for (const [g, v, t1, good, t2, hard] of PERIOD) { per(`1.6.${v}`, [g], t1, good, well(g)); per(`1.6.${v}`, [g], t2, hard, ill(g)); }

/** Lords of these houses that join a node or look at it (`only` joined). */
const lordsOn = (g: Graha, h: number[], only = false) => (k: Kit): Found => { const l = [...new Set(h.map((x) => k.lord(x)))].filter((x) => (only ? k.joined(x, g) : k.touch(x, g))); return say(l.length, `${k.name(g)} is ${only ? "joined" : "joined or seen"} by ${l.map((x) => `${k.name(x)}, lord of the ${list(k.rules(x))}`).join(" and ")}`, g, ...l); };
const noLords = (g: Graha, h: number[]) => (k: Kit): Found => say(!h.some((x) => k.touch(k.lord(x), g)), `no lord of houses ${h.join(", ")} bears on ${k.name(g)}`, g);
for (const g of N) {
  per("1.6.16", [g], "longevity", "death- This planet's period ends the life.", `${g} in trine`, lordsOn(g, [2, 7]));
  per("1.6.16", [g], "wealth", "+ Wealth. || death+ Long life.", `${g} in 2 7`, lordsOn(g, [1, 5, 9]));
  per("1.6.16", [g], "longevity", "death- In a house that ends life and joined by the lord of such a house, it brings death in its period.", `${g} in 2 7`, lordsOn(g, [2, 7], true));
  const yoke = first(lordsOn(g, [1, 4, 5, 7, 9, 10], true), (k) => { const o = k.host(g), l = [1, 4, 5, 7, 9, 10].map((h) => k.lord(h)).filter((x) => x !== o && k.joined(x, o)); return say(l.length, `${k.name(o)}, host of ${k.name(g)}, is with ${k.names([...new Set(l)])}, lord of an angle or trine`, g, o, ...l); });
  per("1.6.17", [g], "wealth work", "+ Wealth and power.", `${g} dual`, yoke);
  per("1.6.17", [g], "fortune", "- Little good comes of it. || death-[mother] The mother or one of her family dies.", `${g} dual`, lordsOn(g, BAD));
  per("1.6.18", [g], "fortune", "+ Great fortune.", `${g} movable | ${g} fixed`, lordsOn(g, [1, 4, 5, 7, 9, 10], true), `not ${g} in bad`);
  per("1.6.18", [g], "fortune", "- No good results.", `${g} movable | ${g} fixed`, `${g} in bad`);
  per("1.6.18", [g], "longevity", "death- Brings death, being in a harmful house with a gentle planet.", `${g} movable | ${g} fixed`, `${g} in bad`, `${g} with soft`);
  per("1.6.19", [g], "fortune", "- Brings harm.", `${g} in bad`, lordsOn(g, BAD));
  per("1.6.19", [g], "longevity", "death- Brings death.", `${g} in bad`, lordsOn(g, [2, 7, 6, 8, 12], true));
  per("1.6.19", [g], "fortune", "~ Some happiness in its period, at first. || death- In the end its period brings death, by disease, wounds, weapons, water or in prison.", `${g} in bad`, lordsOn(g, [1, 4, 5, 7, 9, 10], true));
  const maker = (k: Kit): Found => { const x = k.with(g, SEVEN).filter((y) => k.able(y) && any(k.rules(y), [1, 4, 7, 10]) && any(k.rules(y), [1, 5, 9])); return say(x.length, x.map((y) => `${k.name(g)} is with ${k.name(y)}, strong, lord of the ${list(k.rules(y))}`).join("; "), g, ...x); };
  per("1.6.20", [g], "wealth children work home", "+ Wealth, happiness, children, power under the government and the best of vehicles.", `${g} in 1 3 4 7 10 11`, maker, noLords(g, [2, 7]));
  per("1.6.20", [g], "wealth", "- Loss of wealth. || death- Death comes in its period.", `${g} in 1 3 4 7 10 11`, lordsOn(g, [2, 7]));
  per("1.6.22", [g], "fortune", "+ Gives the good of the house it stands in, whose lord is strong.", (k) => { const o = k.host(g); return say(k.able(o), `${k.put(g)}; its host, ${k.name(o)}, is strong`, g, o); });
  per("1.6.22", [g], "fortune", "- Gives the ill of the house it stands in, whose lord is without strength.", (k) => { const o = k.host(g); return say(k.unable(o), `${k.put(g)}; its host, ${k.name(o)}, is without strength`, g, o); });
}
for (const g of SEVEN) {
  per("1.6.24", [g], "fortune", "+ As lord of an angle or a trine, and of no harmful house, its periods are very good.", owns(g, 1, 4, 5, 7, 9, 10), free(g, ...BAD));
  if (g !== "Ma" && g !== "Ve") per("1.6.24", [g], "fortune", "~ As lord of the 2nd, 3rd or 11th, its periods are middling.", owns(g, 2, 3, 11), free(g, 1, 4, 5, 6, 7, 8, 9, 10, 12));
  per("1.6.24", [g], "fortune", "- As lord of the 6th, 8th or 12th, its periods are full of trouble.", owns(g, ...BAD), free(g, 1));
}
const apart = (m: Graha, a: Graha, h: number[]) => (k: Kit): Found => say(h.includes(k.h(a, m)), `${k.name(a)} is in the ${ORD[k.h(a, m)]} from ${k.name(m)}`, m, a);
/** Is there a rising sign at all in which these two can rule such houses? Pairs that never can are not written. */
const can = (m: Graha, a: Graha, f: (m: number[], a: number[]) => boolean) => Array.from({ length: 12 }, (_, asc) => (g: Graha) => LORDS.flatMap((l, s) => (l === g ? [((s - asc + 12) % 12) + 1] : []))).some((h) => f(h(m), h(a)));
for (const m of GRAHAS) for (const a of GRAHAS) if (m !== a) {
  const nodes = N.includes(m) && N.includes(a), sub = `The sub-period of ${NAME[a]} in the period of ${NAME[m]}`;
  if (!nodes && !(["SuMe", "MeSu"].includes(m + a)) && !(["SuVe", "VeSu", "MeVe", "VeMe"].includes(m + a))) per("1.6.25", [m, a], "fortune", `- ${sub} goes badly, as the two are in harmful places from each other.`, apart(m, a, BAD));
  else if (!nodes) per("1.6.25", [m, a], "fortune", `- ${sub} goes badly, for the one stands next before the other.`, apart(m, a, [12]));
  if (!nodes) per("1.6.25", [m, a], "fortune", `+ ${sub} brings good and prosperity, as the two are well placed from each other.`, apart(m, a, [1, 2, 3, 4, 5, 7, 9, 10, 11]));
}
// "Harmful" and "good" here are by the houses ruled, as verse 24 has just set them out.
const vile = (h: number[]) => any(h, BAD) && !h.includes(1), kindly = (h: number[]) => any(h, [1, 4, 5, 7, 9, 10]) && !any(h, BAD), yoked = (h: number[]) => any(h, [4, 7, 10]) && any(h, [5, 9]);
const twain = (k: Kit, m: Graha, a: Graha) => `${rulesText(k, m)}, ${rulesText(k, a)}, and they are ${k.joined(m, a) ? `together in ${k.signName(k.sign(m))}` : "not together"}`;
for (const m of SEVEN) for (const a of SEVEN) if (m !== a) {
  const sub = `The sub-period of ${NAME[a]}, lord of good houses, in the period of ${NAME[m]}, lord of a harmful one,`;
  if (can(m, a, (x, y) => vile(x) && kindly(y) && !yoked(y))) {
    per("1.6.26", [m, a], "fortune", `- ${sub} goes badly: they are not together.`, (k) => say(vile(k.rules(m)) && kindly(k.rules(a)) && !yoked(k.rules(a)) && !k.joined(m, a), twain(k, m, a), m, a));
    per("1.6.26", [m, a], "fortune", `~ ${sub} brings good and ill mixed: they are together.`, (k) => say(vile(k.rules(m)) && kindly(k.rules(a)) && k.joined(m, a), twain(k, m, a), m, a));
  }
  if (can(m, a, (x, y) => vile(x) && yoked(y))) per("1.6.26", [m, a], "fortune", `- The sub-period of ${NAME[a]} brings sorrow in the period of ${NAME[m]}, though ${NAME[a]} makes a yoga: they are not together.`, (k) => say(vile(k.rules(m)) && yoked(k.rules(a)) && !k.joined(m, a), twain(k, m, a), m, a));
}

const ways = (x: Graha, y: Graha) => [[x, y], [y, x]];
const sound = (g: Graha) => (k: Kit): Found => say(k.able(g) && !k.dusthana(g), `${k.put(g)}: strong and in a good house`, g);
for (const p of ways("Ju", "Ve")) {
  per("1.6.28", p, "work wealth marriage children", "+ The rank of a ruler or minister, wealth, happiness with partner and children, rites, births, a wedding and other good events.", sound("Ju"), sound("Ve"), "Ju Ve touch soft");
  per("1.6.29", p, "marriage work", "- Hatred from strong priests, and fear of the ruler. || loss-[marriage children] Separation from partner and children. || conduct- Trouble through an affair. || illness- Fear of fits.",
    (k) => say(k.unable("Ju") && k.unable("Ve"), "Jupiter and Venus are both without strength", "Ju", "Ve"), first(apart("Ju", "Ve", [2, 6, 8, 12]), (k) => { const l = BAD.map((h) => k.lord(h)).filter((x) => x !== "Ju" && x !== "Ve" && (k.touch(x, "Ju") || k.touch(x, "Ve"))); return say(l.length, `${k.names([...new Set(l)])}, lord of a harmful house, joins or looks at them`, ...l); }));
}
const grand = (g: Graha) => (k: Kit) => (k.strong(g) || k.vargottama(g)) && !k.fallen(g) && !(k.combust(g) && !k.strong(g)), faint = (g: Graha) => (k: Kit) => k.unable(g);
for (const p of ways("Sa", "Ve")) {
  per("1.6.30", p, "wealth work", "- Even a ruler or a man of great riches is brought to beg, and loses all power.", (k) => say(grand("Ve")(k) && grand("Sa")(k), `${k.put("Ve")}, and ${k.put("Sa")}: both strong by sign`, "Ve", "Sa"));
  per("1.6.30", p, "fortune", "+ The stronger of the two gives its yoga, as the other is weak.", (k) => say((grand("Ve")(k) && faint("Sa")(k)) || (grand("Sa")(k) && faint("Ve")(k)), `${k.put("Ve")}, and ${k.put("Sa")}: ${grand("Ve")(k) ? "Venus" : "Saturn"} is strong, the other without strength`, "Ve", "Sa"));
  per("1.6.31", p, "fortune", "+ Happiness and enjoyment, as both are weak and in harmful places from each other.", (k) => say(faint("Ve")(k) && faint("Sa")(k), "Venus and Saturn are both without strength", "Ve", "Sa"), apart("Sa", "Ve", BAD));
  per("1.6.31", p, "fortune", "+ Good results, as one rules a harmful house and the other good ones.", (k) => say(any(k.rules("Ve"), BAD) !== any(k.rules("Sa"), BAD) && !(grand("Ve")(k) && grand("Sa")(k)), `${rulesText(k, "Ve")}; ${rulesText(k, "Sa")}`, "Ve", "Sa"));
  per("1.6.31", p, "fortune", "+ Very good results, as both rule harmful houses.", (k) => say(any(k.rules("Ve"), BAD) && any(k.rules("Sa"), BAD) && !(grand("Ve")(k) && grand("Sa")(k)), `${rulesText(k, "Ve")}; ${rulesText(k, "Sa")}`, "Ve", "Sa"));
}
const throne = (k: Kit): Found => { const g: Graha[] = ["Su", "Sa"]; return say(g.every((x) => (k.own(x) || k.exalted(x) || k.navOwn(x) || k.navExalted(x)) && !k.fallen(x) && (k.kendra(x) || k.trikona(x) || any(k.rules(x), [1, 4, 5, 7, 9, 10]))), `${k.put("Su")}, and ${k.put("Sa")}: both at home or exalted in the birth chart or the ninth part`, ...g); };
per("1.6.32", ["Sa", "Su"], "work wealth", "+ The ruler's favour, wealth and happiness.", throne);
per("1.6.32", ["Su", "Sa"], "wealth work", "+ Happiness, wealth and success.", throne);
for (const p of ways("Su", "Sa")) per("1.6.32", p, "wealth", "- Losses.", (k) => say(["Su", "Sa"].every((g) => k.unable(g as Graha) || any(k.rules(g as Graha), BAD)) && !throne(k), `${rulesText(k, "Su")}, in ${k.signName(k.sign("Su"))}; ${rulesText(k, "Sa")}, in ${k.signName(k.sign("Sa"))}`, "Su", "Sa"));
for (const p of ways("Ma", "Ju")) {
  per("1.6.33", p, "work wealth children marriage", "+ Rises like a ruler, with pleasures, luxury, happiness, good children who live, weddings and other good events.", sound("Ma"), sound("Ju"), "Ma/Ju touch soft");
  per("1.6.33", p, "work wealth children marriage", "- No rise, no comfort and no good events; the reverse of these.", (k) => say(!k.able("Ma") && !k.able("Ju") && (k.unable("Ma") || k.unable("Ju")), `${k.put("Ma")}, and ${k.put("Ju")}: neither is strong`, "Ma", "Ju"));
}
for (const [x, y] of [["Me", "Ju"], ["Ve", "Me"], ["Ju", "Mo"], ["Mo", "Ve"], ["Ju", "Su"], ["Su", "Ma"], ["Su", "Me"]] as Graha[][]) for (const p of ways(x, y)) per("1.6.34", p, "learning work marriage children", "+ Good deeds, learning, skill in trade, a partner, children and happiness.", sound(x), sound(y));

// ================================================================ Kanda 2, verses 77 on: planets by the houses they rule (with verses 78 to 89 compare Laghu Parashari)
as("lord");
for (const g of ["Mo", "Me", "Ju", "Ve"] as Graha[]) {
  w("2.79", "fortune", `- ${cap(NAME[g])}, gentle but lord of an angle, does not give good results.`, `${g} soft`, owns(g, 4, 7, 10), free(g, 1, 5, 9));
}
for (const g of SEVEN) w("2.79", "fortune", `+ ${cap(NAME[g])}, lord of a trine, does good.`, owns(g, 1, 5, 9));
for (const g of ["Su", "Ma", "Sa", "Mo", "Me"] as Graha[]) w("2.79", "fortune", `+ ${cap(NAME[g])}, hard but lord of an angle, does no harm.`, `${g} hard`, owns(g, 4, 7, 10));
for (const g of SEVEN) w("2.79", "fortune", `~ ${cap(NAME[g])}, lord of the 2nd or 12th, gives what its company and its other house give.`, owns(g, 2, 12));
for (const g of ["Ma", "Me", "Ju", "Ve", "Sa"] as Graha[]) w("2.79", "fortune", `- ${cap(NAME[g])}, lord of the 8th, does no good: the 8th is the house of loss to the 9th.`, owns(g, 8), free(g, 1));
for (const [g, h] of [["Ma", 8], ["Ve", 8]] as [Graha, number][]) w("2.80", "fortune", `+ ${cap(NAME[g])} does good: it rules the ${ORD[h]}, but the ascendant too.`, owns(g, 1), owns(g, h));
for (const g of ["Ju", "Ve", "Me"] as Graha[]) {
  if (g !== "Me") w("2.80", "fortune", `- ${cap(NAME[g])}, lord of an angle, does no good by it.`, owns(g, 4, 7, 10), free(g, 1, 5, 9));
  per("2.80", [g], "longevity", "death- Lord of an angle and standing in a house that ends life, it ends the life in its period.", owns(g, 4, 7, 10), `${g} in 2 7`);
}
for (const g of ["Su", "Mo"] as Graha[]) w("2.80", "longevity", `death+ ${cap(NAME[g])} rules the 8th but does not kill.`, owns(g, 8));
w("2.80", "fortune", "+ Mars does very great good, as lord of an angle and a trine.", owns("Ma", 4, 10), owns("Ma", 5, 9));
w("2.80", "fortune", "- Mars does no great good, as it rules only an angle or only a trine.", (k) => say([8, 9, 10].includes(k.c.ascSign), rulesText(k, "Ma"), "Ma"));
as("yoga");
const crown = (k: Kit): Found => { const x = k.lord(9), y = k.lord(10); return say(x !== y && [x, y].every((g) => [9, 10].includes(k.h(g))), both(k), x, y); };
w("2.82", "fortune work", "+ The lords of the 9th and 10th hold the 9th and 10th, together or each in the other's: a rise in life.", crown);
w("2.82", "fortune", "+ Happiness: the lord of the 9th or 10th is tied to the lord of the 5th.", first((k) => tied(k, k.lord(9), k.lord(5)), (k) => tied(k, k.lord(10), k.lord(5))));
for (const g of N) {
  w("2.83", "fortune", `+ ${NAME[g]}, in an angle or trine and with the lord of one, does good.`, `${g} in angle trine`, lordsOn(g, [1, 4, 5, 7, 9, 10]));
}
for (const l of SEVEN) per("2.82", [l], "fortune", "+ Happiness in this planet's period, as it makes the yoga of the 9th and 10th lords.", owns(l, 9, 10), crown);
w("2.83", "work fortune", "- The good of the 9th and 10th lords is lost, as one of them also rules the 8th or 11th.", (k) => say([9, 10].some((h) => any(k.rules(k.lord(h)), [8, 11])) && tie(k, k.lord(9), k.lord(10)), `${tie(k, k.lord(9), k.lord(10))}; ${rulesText(k, k.lord(9))}; ${rulesText(k, k.lord(10))}`, k.lord(9), k.lord(10)));
w("2.83", "work fortune", "- The good of the 9th and 10th lords is lost, as the 8th or 11th lord is with them.", (k) => { const x = k.lord(9), y = k.lord(10), l = [8, 11].map((h) => k.lord(h)).filter((z) => z !== x && z !== y && (k.joined(z, x) || k.joined(z, y))), t = tie(k, x, y); return say(t && l.length, `${t}; with them is ${k.names([...new Set(l)])}, lord of the 8th or 11th`, x, y, ...l); });
for (const g of SEVEN) per("2.84", [g], "longevity", "death- Lord of the 2nd or 7th, the houses that end life, it can bring the end in its period.", owns(g, 2, 7));
for (const g of ["Su", "Ma", "Sa", "Ra", "Ke"] as Graha[]) per("2.84", [g], "longevity", "death- A hard planet in the 2nd or 7th, the houses that end life, it can bring the end in its period.", `${g} in 2 7`);
for (const g of ["Su", "Ma", "Sa", "Ra", "Ke"] as Graha[]) per("2.84", [g], "longevity", "death- A hard planet joined to the lord of the 2nd or 7th, it can bring the end in its period.", `not ${g} in 2 7`, lordsOn(g, [2, 7], true));
for (const g of SEVEN) per("2.84", [g], "fortune", "- As lord of the 12th, its period brings great sorrow or misfortune.", owns(g, 12), free(g, 1));
per("2.85", ["Sa"], "longevity", "death- Saturn, more than any other planet, brings death in its period or sub-period.", (k) => { const l = [2, 7].map((h) => k.lord(h)).filter((x) => x !== "Sa" && k.bound("Sa", x)); return l.length ? say(true, `${tie(k, "Sa", l[0])}; ${rulesText(k, l[0])}`, "Sa", l[0]) : null; });
for (const m of SEVEN) for (const a of SEVEN) if (m !== a && can(m, a, (x, y) => any(x, [5, 9]) && any(y, [4, 7, 10]))) {
  const c = [owns(m, 5, 9), owns(a, 4, 7, 10)];
  per("2.86", [m, a], "fortune", `- The sub-period of ${NAME[a]}, lord of an angle, is not good even in the period of ${NAME[m]}, lord of a trine, as the two are not tied.`, ...c, (k) => say(!k.bound(m, a), `${k.put(m)}, and ${k.put(a)}: neither together, nor in each other's signs, nor in each other's sight`, m, a));
  per("2.86", [m, a], "fortune", `+ The sub-period of ${NAME[a]}, lord of an angle, is good in the period of ${NAME[m]}, lord of a trine, as the two are tied.`, ...c, (k) => tied(k, m, a));
}
for (const g of ["Ma", "Ve", "Sa"] as Graha[]) per("2.87", [g], "fortune work", "+ Lord of an angle and a trine, it does good all through its period, even in the parts of planets not tied to it.", owns(g, 4, 7, 10), owns(g, 5, 9));
for (const m of ["Mo", "Me", "Ju", "Ve"] as Graha[]) for (const a of N) per("2.87", [m, a], "fortune", `+ The sub-period of ${NAME[a]} is good in the period of the gentle ${NAME[m].replace("the ", "")}, as a gentle planet is with ${NAME[a]}.`, `${m} soft`, `${a} with soft`);
for (const [m, a, like] of [["Sa", "Sa", "Ma"], ["Sa", "Ma", "Sa"], ["Ma", "Ma", "Sa"], ["Ma", "Sa", "Ma"]] as [Graha, Graha, Graha][]) per("2.89", [m, a], "fortune", `~ In ${NAME[m]}'s period the sub-period of ${NAME[a]} gives the results that belong to ${NAME[like]}.`, (k) => say(true, `${k.put("Sa")}, and ${k.put("Ma")}`, m, a));
named("Raja", "2.89", "work", "+ Rises like a ruler.", (k) => { const x = k.lord(1), y = k.host("Mo"); return say(x !== y && k.exchange(x, y), `${k.name(x)}, lord of the ascendant, and ${k.name(y)}, lord of the Moon's sign, are in each other's signs`, x, y); });
named("Raja", "2.89", "work", "+ Rises like a ruler.", (k) => { const x = k.lord(9), y = k.lord(10); return x !== y && (k.joined(x, y) || k.exchange(x, y)) ? tied(k, x, y) : null; });

// ---- verses 90 to 96: each rising sign
const RISING = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
const names = (g: Graha[]) => { const n = g.map((x) => NAME[x]); return n.length < 2 ? n.join("") : `${n.slice(0, -1).join(", ")} and ${n[n.length - 1]}`; };
const up = (i: number, g: Graha[]) => (k: Kit): Found => say(k.c.ascSign === i, `${RISING[i]} rises; ${g.filter((x) => !N.includes(x)).map((x) => rulesText(k, x)).join("; ")}`, ...g);
type Lagna = { at: string; i: number; good?: Graha[]; best?: Graha[]; bad?: Graha[]; kills?: Graha[]; spares?: Graha[]; pairs?: [Graha, Graha, "+" | "-"][] };
const LAGNA: Lagna[] = [
  { at: "90", i: 0, good: ["Su", "Ju"], bad: ["Me"], kills: ["Ve"], spares: ["Sa"], pairs: [["Su", "Ju", "+"], ["Ju", "Sa", "+"]] },
  { at: "90", i: 1, good: ["Sa", "Su"], bad: ["Ju", "Ve", "Mo"] }, { at: "91", i: 1, best: ["Sa"] },
  { at: "91", i: 2, bad: ["Su", "Ma", "Ju"], spares: ["Mo"], pairs: [["Ju", "Sa", "+"]] },
  { at: "91", i: 3, good: ["Ju"], bad: ["Me", "Ve"] }, { at: "92", i: 3, best: ["Ma"], spares: ["Su"] },
  { at: "92", i: 4, best: ["Ma", "Ju"], kills: ["Me"], pairs: [["Ju", "Ve", "-"]] },
  { at: "92", i: 5, good: ["Ve"], bad: ["Ma", "Ju", "Mo"] }, { at: "93", i: 5, kills: ["Ve"], pairs: [["Me", "Ve", "+"]] },
  { at: "93", i: 6, good: ["Sa", "Me"], bad: ["Ju", "Su", "Ma"], kills: ["Ma"], spares: ["Su", "Ju"], pairs: [["Mo", "Me", "+"]] },
  { at: "94", i: 7, good: ["Mo"], bad: ["Ma", "Me", "Ve"], kills: ["Me"], spares: ["Ju"], pairs: [["Su", "Mo", "+"]] },
  { at: "94", i: 8, best: ["Su", "Ma"], bad: ["Ve"] }, { at: "95", i: 8, kills: ["Me"], spares: ["Ve"], pairs: [["Su", "Me", "+"]] },
  { at: "95", i: 9, good: ["Me"], best: ["Ve"], bad: ["Mo", "Ma", "Ju"], kills: ["Ma"], spares: ["Sa"] },
  { at: "96", i: 10, good: ["Ve"], bad: ["Mo", "Ma", "Ju"], kills: ["Su", "Ma"], spares: ["Ju"], pairs: [["Ma", "Me", "+"]] },
  { at: "96", i: 11, kills: ["Me", "Sa"], spares: ["Ma"], pairs: [["Ma", "Ju", "+"]] },
];
as("lord");
for (const { at, i, good, best, bad, kills, spares, pairs } of LAGNA) {
  const r = `${RISING[i]} rising: `, s = (g: Graha[], one: string, many: string) => `${names(g)} ${g.length > 1 ? many : one}`;
  if (good) w(`2.${at}`, "fortune", `+ ${r}${s(good, "does", "do")} good.`, up(i, good));
  if (best) w(`2.${at}`, "fortune work", `+ ${r}${s(best, "does", "do")} the greatest good.`, up(i, best));
  if (bad) w(`2.${at}`, "fortune", `- ${r}${s(bad, "does", "do")} harm.`, up(i, bad));
  if (kills) w(`2.${at}`, "longevity", `death- ${r}${s(kills, "has", "have")} the power to end life.`, up(i, kills));
  if (spares) w(`2.${at}`, "longevity", `death+ ${r}${s(spares, "does", "do")} not end life of ${spares.length > 1 ? "themselves" : "itself"}.`, up(i, spares));
  for (const [x, y, t] of pairs ?? []) w(`2.${at}`, "work fortune", `${t} ${r}${NAME[x]} and ${NAME[y]} together bring ${t === "+" ? "a rise" : "harm"}.`, up(i, [x, y]), `${x} with ${y}`);
}
for (const g of ["Mo", "Me", "Ju", "Ve"] as Graha[]) per("2.97", [g], "marriage children father gains", "+ Partner and children, happiness to the father, and gains, by way of the houses it rules and holds.", `${g} soft`, `${g} able`);
for (const g of ["Su", "Ma", "Sa"] as Graha[]) per("2.99", [g], "longevity", "death- Exalted, and lord of a house that ends life: there is no telling the harm it can do.", `${g} exalted`, owns(g, 2, 7));
as("house");
w("2.99", "wealth fortune", "+ Great wealth and prosperity.", "Sa in 1", "Sa sign Li Sg Pi");
w("2.99", "work", "+ Becomes a ruler.", "Sa in 1", "Sa sign Li Sg Pi", "H7 untouch Ju/Me");
for (const g of ["Ma", "Me"] as Graha[]) per("2.99", [g], "longevity", "death- Yet death may be foretold for the period or sub-period of this planet, lord of the 7th.", "Sa in 1", "Sa sign Li Sg Pi", owns(g, 7));
as("yoga");
w("2.100", "longevity", "death- Lives only 30 years.", "Ve in 1", "Ju in 7");
w("2.100", "longevity", "death- Lives only 30 years.", "Ju in 8 from L8", (k) => { const x = k.hards.filter((g) => k.h("Ju", g) === 12); return say(x.length, `Jupiter is in the 12th from the hard ${k.names(x)}`, "Ju", ...x); });
const oddNav = (k: Kit): Found => say(k.nav("Sa") % 2 === 0, `Saturn's ninth part is ${k.signName(k.nav("Sa"))}, an odd sign`, "Sa");
w("2.100", "fortune", "- Prosperity does not last.", "Sa in 8 from L9", oddNav);
w("2.100", "home", "- Vehicles are lost.", "Sa in 8 from L4", oddNav);
w("2.101", "home fortune", "+ Good vehicles all through life, and prosperity.", "Mo with Ve", (k) => { const l = k.host("Mo"); return say(k.kendra(l) || k.trikona(l), `their host, ${k.name(l)}, is in house ${k.h(l)}`, l); });
w("2.101", "siblings", "loss-[siblings] Brothers or sisters are lost.", "L10 in 1 3 6 7 11");
w("2.101", "longevity", "death- Dies early.", (k) => { const x = k.in(8).filter((g) => k.fallen(g)); return say(x.length && !x.includes("Ju") && k.h("Ju") !== 8 && !k.sees("Ju", k.at(8)), `${k.names(x)}, in fall, is in the 8th, and Jupiter neither joins nor looks`, ...x); });
w("2.102", "longevity", "death- A short life.", "L4 seen Mo");
per("2.102", ["Ke"], "fortune", "- From this planet's period on, fortune wanes.", "Ve with Ra");
const modes = (ok: string[], span: string, t: string) => w("2.103", "longevity", `death${t} ${span}`, (k) => { const x = k.lord(1), y = k.lord(8), m = [k.mode(x), k.mode(y)].sort().join(""); return say(ok.includes(m), `the first lord, ${k.name(x)}, is in a ${["movable", "fixed", "dual"][k.mode(x)]} sign and the eighth lord, ${k.name(y)}, in a ${["movable", "fixed", "dual"][k.mode(y)]} one`, x, y); });
modes(["00", "12"], "A long life.", "+"); modes(["22", "01"], "A life of middling length.", "~"); modes(["11", "02"], "A short life.", "-");

export const RULES: BookRule[] = b.done();

/*
 * Left out, and why.
 * Not about a birth chart's results: 1.1.1 to 1.1.8 and 1.2 up to 21 (reckoning and strength), 1.3.1 to 1.3.3 (sum of years), 1.4.20, 24, 31, 32 and 34 (terms and measures), 1.5 (the long lists of what houses and planets stand for),
 *   1.6.1 to 1.6.6 and 21 (names of states, reckoning of periods, signs of the nodes), 1.6.34 to 43 (the yearly chart), 1.7 (questions and lost birth times), 1.8 (choice of times, omens), 2.1 to 2.76 (rites) and 2.77, 78 and 98.
 * 1.4.2 is not a rule of its own: what spoils the yoga of 1.4.1 is part of that rule. 1.4.42: the Moon cannot be full beside Venus, so a growing Moon is taken.
 * 1.1.9 and 11: the room, the lamp and the people at the birth. 1.3.4 and 5: merit and length of past, present and future lives from a sum of sevenfold strengths; the edition itself finds it does not work.
 * 1.4.12, second half: hard planets in five places from house, lord and planet at once, with a condition on their ninth parts that does not hang together. 1.4.14, last part: calls planets in the 6th, 8th and 12th good when strong and good again when weak.
 * 1.4.15: states by degree; the line that gives their result is cut in the scan. 1.4.17: shares of good and ill. 1.4.18, second half: says both that a hard planet in the sign of a house's planet destroys and that it only lessens. 1.4.21: words on aspects, unclear.
 * 1.4.33: how near the aspect must be. 1.4.36, second half: number of boys and girls. 1.4.38, first part: how to read later marriages. 1.4.41: brothers and sisters from ninth parts; the edition finds it does not hold. 1.4.43: caste, within the line on Jupiter.
 * 1.6.16: "any hard planet with the lords of the 2nd, 7th, 5th or 9th" kills; doubtful. 1.6.23 is the rule of 25 in other words. 1.6.27: too general to test.
 * 2.81: nodes give the fruit of the house they hold and of its lord, and the lords of an angle and a trine do good when tied: said again in 82 and 83 (Laghu Parashari 13 to 15). 2.88: nodes between two hard planets, whose periods it names cannot be told apart.
 * 2.91: Taurus, "if alone they do not cause death". 2.92: Leo, Mercury and Venus called good; 2.96: Pisces, Mars and the Moon called harmful, Venus and Saturn good. In both the edition goes against Parashara and Laghu Parashari.
 * 2.102, second half: Venus with a comet. 2.104 and 105: incomplete in the text; 104 judges a birth, 105 only names a yoga.
 */
