/**
 * Sarvartha Chintamani of Venkatesha: the houses and their lords, the yogas of each house, raja yogas, dangers, length of life, and the results of periods.
 * `at` is chapter.verse as the edition with Mahidhar Sharma's Hindi numbers them (17 chapters); where the print repeats or skips a number it is counted on from its neighbours.
 * Where the count starts again inside a chapter, the part is named too: 5.2.12 is verse 12 of the second part of chapter 5. So 5 is the fifth house and 5.2 the sixth; 7 the eighth and 7.2 the ninth; 8 the tenth, 8.2 renunciation, 8.3 the eleventh, 8.4 the twelfth; 9 raja yogas and 9.2 the yogas that break.
 *
 * How its words are read. "Strong" is `able`, "without strength" is `unable`. The ranks (Gopura, Simhasana and the rest) are counted over the ten divisions as 1.25 to 1.27 say;
 * "Vaiseshika" alone is Uttama or higher. "In its highest part" is within a ninth part of the degree of exaltation. Dry planets are the Sun, Mars and Saturn, watery ones the Moon and Venus;
 * watery signs are Cancer, Capricorn, Aquarius and Pisces (1.51). "The lord of its part" is the lord of the navamsa a planet holds. Soft and cruel sixtieths are told by their names.
 */
import {
  all, any, at, atFrom, bare, beats, bound, byDay, byNight, cradled, cruel60, eachFrom, exchanged, fullMoon, gulikaIn, HARD, held, hemmed, host, inMode, inNav, inNavOf, inSigns, inSignsOf, is, joined, L, meets, navHost,
  noneInFrom, not, rank, rising, risingMode, risingOf, same, seen, sees, SOFT, someFrom, sub, thinMoon, touched, unseen, untouched, vHost, who as find, withGulika, type Base, type Cond, type Group, type Place, type Spot, type State, type Who,
} from "./jparijata-words.ts";
import { EXALT, GRAHAS, LORDS, mod, SEVEN, yes, type Graha, type Kit, type Reason } from "./kit.ts";
import { scribe, type Extra } from "./phala.ts";
import type { BookId, BookRule, Kind } from "./rule.ts";

// ---------------------------------------------------------------- a short hand for conditions
/**
 * "L2 in angle; L2 seen soft | H2 with soft": clauses parted by ";" must all hold, and each may have choices parted by "|". The word "or" parts whole conditions.
 * Who: a planet, L2 (lord of the 2nd), L8@Mo (lord of the 8th from the Moon), h:X (lord of the sign X holds), n:X (lord of the navamsa X holds), d3:X (of its third, and so on), As; Gk is Gulika. H2 or H2@Ve is a house.
 * Groups: soft, hard, any, and male, dry, wet, kind, fierce; "2 hard", "all soft", "no hard" count them.
 * What: in HOUSES [from WHO], sign, nav (signs), of, navof (rulers), with, seen, touch and their opposites lone, unseen, untouch, swap, bound, same, beats, hemmed, cradled, mandi, and the words of condition and rank. "/" means any one of several.
 */
export type Part = string | Cond;
const SIGN = ["Ar", "Ta", "Ge", "Cn", "Le", "Vi", "Li", "Sc", "Sg", "Cp", "Aq", "Pi"];
const GROUPS: Record<string, Group> = { soft: SOFT, hard: HARD, any: GRAHAS, seven: SEVEN, male: ["Su", "Ma", "Ju"], dry: ["Su", "Ma", "Sa"], wet: ["Mo", "Ve"], kind: ["Me", "Ju", "Ve"], fierce: ["Su", "Ma", "Sa"], nodes: ["Ra", "Ke"] };
const HOUSES: Record<string, number[]> = { angle: [1, 4, 7, 10], trine: [1, 5, 9], kt: [1, 4, 5, 7, 9, 10], bad: [6, 8, 12], rise: [3, 6, 10, 11], next: [2, 5, 8, 11], last: [3, 6, 9, 12], good: [1, 2, 3, 4, 5, 7, 9, 10, 11] };
const MODE = ["movable", "fixed", "dual"], RANKS = ["Parijata", "Uttama", "Gopura", "Simhasana", "Paravata", "Devaloka", "Airavata"] as const;
const STATE = new Set<string>(["exalted", "fallen", "own", "root", "strong", "able", "unable", "combust", "clear", "retro", "friendly", "foe", "soft", "hard", "vargottama", "navExalted", "navFallen", "navOwn", "navFriend", "navFoe", "navSoft", "navHard", "softSign", "hardSign", "cruel60", "kind60", "odd", "even"]);
const WET = [3, 9, 10, 11];
/** The thirds this book calls serpent and fetter (17.12): Cancer 2 and 3, Scorpio 1 and 2, Pisces 3, Capricorn 1. */
const SNARE = new Set(["3.2", "3.3", "7.1", "7.2", "11.3", "9.1"]);
/** Within a ninth part of the degree of exaltation. */
const deepest = (k: Kit, g: Graha) => k.exalted(g) && Math.abs(k.deg(g) - EXALT[g][1]) <= 10 / 3;
/** On the way from fall to exaltation. */
const climbing = (k: Kit, g: Graha) => mod(k.lon(g) - (EXALT[g][0] * 30 + EXALT[g][1] + 180), 360) < 180;
const own: Record<string, [(k: Kit, g: Graha) => boolean, string]> = {
  deep: [deepest, "in the highest part of its exaltation"], climbing: [climbing, "on its way to exaltation"], sinking: [(k, g) => !climbing(k, g), "on its way to its fall"],
  wetsign: [(k, g) => WET.includes(k.sign(g)), "in a watery sign"], drysign: [(k, g) => !WET.includes(k.sign(g)) && ["Su", "Ma", "Sa"].includes(k.host(g)), "in a dry sign"],
  lowest: [(k, g) => k.fallen(g) && Math.abs(k.deg(g) - EXALT[g][1]) <= 10 / 3, "in the lowest part of its fall"],
  goodfriend: [(k, g) => k.dignity(g) === "great-friend", "in a great friend's sign"], plainfriend: [(k, g) => k.dignity(g) === "friend", "in a friend's sign"], evensign: [(k, g) => k.dignity(g) === "neutral", "in the sign of a planet that is neither friend nor foe"],
  plainfoe: [(k, g) => k.dignity(g) === "enemy", "in a foe's sign"], worstfoe: [(k, g) => k.dignity(g) === "great-enemy", "in a great foe's sign"],
  cruel3: [(k, g) => ["Su", "Ma", "Sa"].includes(LORDS[k.varga(3, g)]), "in the third part of a sign that a cruel planet rules"], nooseThird: [(k, g) => SNARE.has(`${k.sign(g)}.${k.third(g)}`), "in a serpent, noose or fetter third"],
  lit: [(k, g) => !k.unable(g), "not without strength"], waxing: [(k) => k.waxing, "growing"], waning: [(k) => !k.waxing, "shrinking"],
};
const one = (w: Who): Group => (k) => [find(k, w).g];
const target = (t: string): Who | "As" => (t === "As" ? "As" : whom(t));
const whom = (t: string): Who => {
  if ((GRAHAS as string[]).includes(t)) return t as Graha;
  const l = /^L(\d+)(?:@(.+))?$/.exec(t); if (l && +l[1] >= 1 && +l[1] <= 12) return L(+l[1], l[2] ? (target(l[2]) as Base) : "As");
  const d = /^(h|n|d(\d+)):(.+)$/.exec(t); if (d) return d[1] === "h" ? host(target(d[3])) : d[1] === "n" ? navHost(target(d[3])) : vHost(+d[2], target(d[3]));
  throw new Error(`who is "${t}"?`);
};
const place = (t: string): Place | null => { const m = t === "As" ? ["", "1", ""] : /^H(\d+)(?:@(.+))?$/.exec(t); return m ? { house: +m[1], from: m[2] ? (target(m[2]) as Base) : "As" } : null; };
const VERBS = new Set(["in", "sign", "nav", "of", "navof", "with", "seen", "touch", "lone", "unseen", "untouch", "swap", "bound", "same", "beats", "hemmed", "cradled", "mandi", "ranked", ...MODE, ...Object.keys(own), ...STATE, ...RANKS]);
const choice = (c: Cond[]) => (c.length > 1 ? any(...c) : c[0]);

function clause(text: string): Cond {
  const words = text.trim().split(/\s+/); if (words[0] === "not") { const c = clause(words.slice(1).join(" ")); return not(c); }
  if (words.length === 1) { const c = ({ day: byDay, night: byNight, thin: thinMoon, full: fullMoon } as Record<string, Cond>)[words[0]]; if (c) return c; }
  const i = words.findIndex((x, j) => j > +/^(\d+|all|no)$/.test(words[0]) && VERBS.has(x.split("/")[0])), v = words[i], rest = words.slice(i + 1), head = words.slice(0, i); if (i < 1) throw new Error(`cannot read "${text}"`);
  const signs = () => rest.map((x) => { const s = SIGN.indexOf(x); if (s < 0) throw new Error(`what sign is "${x}"?`); return s; });
  const from = rest.indexOf("from"), houses = () => { const h = (from < 0 ? rest : rest.slice(0, from)).flatMap((x) => HOUSES[x] ?? [+x]); if (!h.length || h.some((n) => !(n >= 1 && n <= 12))) throw new Error(`which houses are in "${text}"?`); return h; }, base = (): Base => (from < 0 ? "As" : (target(rest[from + 1]) as Base));
  const lead = /^(\d+|all|no)$/.test(head[0]) ? head.shift()! : "1", g = GROUPS[head[0]];
  if (g) { if (v !== "in") throw new Error(`a group can only be "in": ${text}`); return lead === "all" ? eachFrom(base(), g, ...houses()) : lead === "no" ? noneInFrom(base(), g, ...houses()) : someFrom(base(), +lead, g, ...houses()); }
  const args = (k: (w: Who) => Cond, group: (g: Group, n: number) => Cond): Cond => {
    const out: Cond[] = []; for (let j = 0; j < rest.length; j++) { let n = 1; if (/^\d+$/.test(rest[j])) n = +rest[j++]; out.push(choice(rest[j].split("/").map((t) => (GROUPS[t] ? group(GROUPS[t], n) : k(whom(t)))))); }
    if (!out.length) throw new Error(`by whom? "${text}"`); return all(...out);
  };
  const make = (t: string): Cond => {
    if (t === "Gk") { if (v !== "in") throw new Error(`Gulika can only be "in": ${text}`); return gulikaIn(...houses()); }
    const p = place(t), w = p ? null : whom(t), s: Spot = p ?? w!;
    if (t === "As") { if (v === "sign") return rising(...signs()); if (v === "nav") return inNav("As", ...signs()); if (v === "of") return risingOf(...(rest as Graha[])); if (v === "navof") return inNavOf("As", ...(rest as Graha[])); if (MODE.includes(v)) return risingMode(MODE.indexOf(v)); if (v === "vargottama") return (k) => (k.vargottama("As") ? { by: [], because: ["the ascendant holds the same sign in the navamsa"] } : null); }
    if (v === "with") return args((a) => (p ? atFrom(p.from ?? "As", a, p.house!) : joined(w!, a)), (x, n) => held(s, x, n));
    if (v === "seen") return args((a) => sees(a, s), (x, n) => seen(s, x, n));
    if (v === "touch") return args((a) => meets(a, s), (x, n) => touched(s, x, n));
    if (v === "lone") return args((a) => bare(s, one(a)), (x) => bare(s, x));
    if (v === "unseen") return args((a) => unseen(s, one(a)), (x) => unseen(s, x));
    if (v === "untouch") return args((a) => untouched(s, one(a)), (x) => untouched(s, x));
    if (v === "hemmed") return hemmed(s); if (v === "cradled") return cradled(s); if (v === "mandi") return withGulika(s);
    if (p && v === "sign") return (k) => { const x = k.at(p.house!); return p.from === "As" && signs().includes(x) ? { by: [], because: [`house ${p.house} is ${k.signName(x)}`] } : null; };
    if (p && v === "of") return (k) => { const x = k.at(p.house!), l = LORDS[x]; return rest.some((r) => (GROUPS[r] ? (typeof GROUPS[r] === "function" ? (GROUPS[r] as (k: Kit) => Graha[])(k) : (GROUPS[r] as Graha[])).includes(l) : r === l)) ? { by: [l], because: [`house ${p.house} is ${k.signName(x)}, a sign of ${k.name(l)}`] } : null; };
    if (!w) throw new Error(`cannot say that of a house: "${text}"`);
    if (v === "in") return atFrom(base(), w, ...houses());
    if (v === "sign") return inSigns(w, ...signs()); if (v === "nav") return inNav(w, ...signs()); if (v === "of") return inSignsOf(w, ...(rest as Graha[])); if (v === "navof") return inNavOf(w, ...(rest as Graha[]));
    if (v === "swap") return exchanged(w, whom(rest[0])); if (v === "bound") return bound(w, whom(rest[0])); if (v === "same") return choice(rest[0].split("/").map((x) => same(w, whom(x)))); if (v === "beats") return beats(w, whom(rest[0]));
    return choice(v.split("/").map((x) => x === "ranked" ? rank(w, "Uttama") : MODE.includes(x) ? inMode(w, MODE.indexOf(x)) : own[x] ? (k: Kit): Reason | null => { const y = find(k, w).g; return own[x][0](k, y) ? { by: [y], because: [`${sub(k, w)} ${own[x][1]}`] } : null; } : (RANKS as readonly string[]).includes(x) ? rank(w, x as (typeof RANKS)[number]) : STATE.has(x) ? is(w, x as State) : clause(`${t} ${x} ${rest.join(" ")}`)));
  };
  return all(...head.map((t) => choice(t.split("/").map(make))));
}
const known = new Map<string, Cond>();
/** All the parts hold. */
export const c = (...p: Part[]): Cond => all(...p.map((x) => { if (typeof x !== "string") return x; let f = known.get(x); if (!f) known.set(x, (f = choice(x.split(" or ").map((y) => all(...y.split(";").filter((t) => t.trim()).map((t) => choice(t.split("|").map(clause)))))))); return f; }));
/** Any one of several whole conditions. */
export const or = (...p: Part[]): Cond => any(...p.map((x) => c(x)));
const sort = (p: Part[]): Kind => { const t = p.length === 1 && typeof p[0] === "string" && !/[;|]/.test(p[0]) ? p[0].trim() : ""; return /^L\d+ in [^f]*$/.test(t) ? "lord" : /^\w\w in [^f]*$/.test(t) ? "house" : /^\w\w sign /.test(t) ? "sign" : "yoga"; };
/** A book's page. `w(verse, topics, text, ...condition)`: the text opens with its tone (+ - ~), a reason before it when an ordinary report leaves it out, and "||" between statements. */
export function page(book: BookId) {
  const b = scribe(book); let fixed: Kind | null = null;
  const when = (v: string, p: Part[]) => { let t: Cond; try { t = c(...p); } catch (e) { throw new Error(`${book}.${v}: ${(e as Error).message}`); } return (k: Kit): Reason | null => { const r = t(k); return r && yes(r.by.length ? r.by : [k.lord(1)], ...(r.because.length ? r.because : [k.putLord(1)])); }; };
  const put = (kind: Kind, v: string, topics: string, text: string, p: Part[], extra: Extra = {}) => { b.as(kind); b.put(v, topics, text, when(v, p), extra); };
  return {
    w: (v: string, topics: string, text: string, ...p: Part[]) => put(fixed ?? sort(p), v, topics, text, p),
    named: (name: string, v: string, topics: string, text: string, ...p: Part[]) => put(fixed ?? "yoga", v, topics, text, p, { name }),
    /** What a period brings: "Su", or "Su Mo" for the Moon's part of the Sun's period. With no condition, where the planets stand is the evidence. */
    per: (lords: string, v: string, topics: string, text: string, ...p: Part[]) => { const l = lords.split(" ") as Graha[]; put("period", v, topics, text, p.length ? p : [(k) => yes(l, ...l.map((g) => k.put(g)))], { lords: l }); },
    as: (x: Kind | null) => { fixed = x; }, done: b.done,
  };
}
const { w, named, per, as, done } = page("sarvartha");

/** The houses as the verses about "every house" speak of them: topics, what it is, and how the gain and the loss of it are marked. */
const HOUSE: [h: number, topics: string, of: string, loss: string][] = [
  [1, "self", "the body", "-"], [2, "wealth", "money and family", "-"], [3, "siblings", "brothers and sisters", "loss-[siblings]"], [4, "home mother", "home, kin and comfort", "-"], [5, "children", "children", "loss-[children]"], [6, "rivals", "the enemies", "+"],
  [7, "marriage", "marriage", "loss-[marriage]"], [8, "longevity", "the length of life", "death-"], [9, "fortune father", "fortune", "-"], [10, "work", "work and standing", "-"], [11, "gains", "gains", "-"], [12, "release", "spending", "+"],
];
const HARDS: Graha[] = ["Su", "Ma", "Sa", "Ra", "Ke"], SOFTS: Graha[] = ["Ju", "Ve", "Me", "Mo"];
/** Who can be the lord of house n as a verse wants it: Jupiter and Venus are never hard, the Sun, Mars and Saturn never gentle. */
const fit = (n: number, p: Part[]) => { const t = p.filter((x) => typeof x === "string").join(";"); return t.includes(`L${n} hard`) ? SEVEN.filter((g) => g !== "Ju" && g !== "Ve") : t.includes(`L${n} soft`) ? SOFTS : SEVEN; };
/** The period of the lord of house n, and in it the part of each of some planets ("$" in a condition). */
const lordPer = (n: number, antars: Graha[], v: string, topics: string, text: string, ...p: Part[]) => { for (const g of fit(n, p)) for (const a of antars) if (a !== g) per(`${g} ${a}`, v, topics, text, `${g} same L${n}`, ...p.map((x) => (typeof x === "string" ? x.replaceAll("$", a) : x))); };
const lordMain = (n: number, v: string, topics: string, text: string, ...p: Part[]) => { for (const g of fit(n, p)) per(g, v, topics, text, `${g} same L${n}`, ...p); };

/** The lord of a bad house (6th, 8th, 12th), not being the house's own lord, stands there. */
const spoiler = (h: number): Cond => (k) => { const own = k.lord(h), g = [6, 8, 12].map((n) => k.lord(n)).filter((x) => x !== own && k.h(x) === h); return g.length ? yes(g, ...g.map((x) => `${k.put(x)}, lord of a bad house`)) : null; };
/** A test on the whole chart in plain words. */
const so = (f: (k: Kit) => unknown, say: (k: Kit) => string, ...by: Graha[]): Cond => (k) => (f(k) ? yes(by.length ? by : [k.lord(1)], say(k)) : null);

// ================================================================ 2. every house; the livelihood; periods in brief; the birth; the body
const round = (h: number, ...n: number[]) => n.map((x) => mod(h + x - 2, 12) + 1);
for (const [h, t, of, loss] of HOUSE) if (![6, 8, 12].includes(h)) {
  w("2.2", t, `+ All goes well with ${of}.`, `H${h} touch soft/L${h}; H${h} untouch hard; L${h} lit`);
  w("2.2", t, `${loss} Harm to ${of}: hard planets hold the house and its lord is weak.`, `H${h} with hard; L${h} unable`);
  w("2.4", t, `${loss} The good of ${of} is lost.`, or(`L${h} in bad`, spoiler(h)), `H${h} unseen soft`);
  w("2.4", t, `+ Happiness from ${of}, though its lord is badly placed, for a gentle planet looks on.`, or(`L${h} in bad`, spoiler(h)), `H${h} seen soft`);
  w("2.5", t, `+ Full growth and good for ${of}.`, `soft in ${round(h, 5, 9, 2, 4, 7, 10).join(" ")} | L${h} in ${round(h, 5, 9, 2, 4, 7, 10).join(" ")}`, `no hard in ${round(h, 5, 9, 2, 4, 7, 10).join(" ")}`);
  w("2.6", t, `${loss} The good of ${of} is destroyed.`, `L${h} in 8 | L${h} combust | L${h} fallen/foe`, `L${h} untouch soft`);
  if (h > 1) w("2.75", t, `${loss} ${of[0].toUpperCase() + of.slice(1)} ${/^(brothers|children|gains)/.test(of) ? "come" : "comes"} to harm, for the lord of the sign its own lord holds is badly placed.`, `h:L${h} in bad`);
}
/** The stronger of the ascendant and the Moon; with the Sun too where the verse asks. */
const base2 = (k: Kit, ...more: Graha[]): "As" | Graha => { const g = k.strongest([k.lord(1), "Mo", ...more]); return g === "Mo" || more.includes(g) ? g : "As"; };
const baseSay = (k: Kit, b: "As" | Graha) => (b === "As" ? "the ascendant" : k.name(b).replace(/^(Sun|Moon)$/, "the $1"));
for (const [g, from] of [["Su", "the father"], ["Mo", "the mother"], ["Ma", "an enemy"], ["Me", "a friend"], ["Ju", "a brother"], ["Ve", "women"], ["Sa", "servants"]] as [Graha, string][])
  w("2.7", "work wealth", `+ Wealth comes from ${from}.`, so((k) => k.h(g, base2(k)) === 10, (k) => `${k.put(g)}, tenth from ${baseSay(k, base2(k))}, the stronger of the ascendant and the Moon`, g));
/** Lord of the navamsa held by the lord of the tenth from the strongest of ascendant, Moon and Sun. */
const trade = (g: Graha): Cond => (k) => { const b = base2(k, "Su"), l = k.lord(10, b); return LORDS[k.nav(l)] === g ? yes([l, g], `${k.name(l)}, lord of the tenth from ${baseSay(k, b)}, is in the navamsa of ${k.name(g)}`) : null; };
([["2.8", "Su", "Lives by medicine, gold, vehicles, pearls and gems, or by carrying messages for others."], ["2.9", "Su", "Lives by teaching sacred formulas, by alchemy, debate and amusement, and is honoured by rulers."],
  ["2.10", "Mo", "Lives by trade in things born of water, by farming, clay or entertainment, by the favour of a queen, or by cloth."], ["2.11", "Ma", "Lives by metals, quarrels, fighting, work with fire and daring acts."],
  ["2.12", "Me", "Lives by crafts, poetry, scripture, astrology, reciting for others and priestly work."], ["2.13", "Ju", "Lives by learned people and worship, by teaching, old books and law, by advice on right conduct, or by lending at interest."],
  ["2.14", "Ve", "Lives by gold and gems, elephants, horses and cattle, by sugar, rice, milk and curds, and through women."], ["2.15", "Sa", "Lives by low work, by woodwork and crafts, by carrying loads, and by the quarrels of others."]] as [string, Graha, string][])
  .forEach(([v, g, text]) => w(v, "work wealth", `~ ${text}`, trade(g)));
w("2.11", "work", "conduct-[work character] Lives by theft.", trade("Ma"), "Ma unable");
for (const g of SEVEN) per(g, "2.16", "fortune", "+ Well placed by sign or part: its periods do good.", `${g} strong/friendly/navOwn/vargottama`);
for (const g of SEVEN) if (g !== "Ju" && g !== "Ve") per(g, "2.17", "health", "- A hard planet without strength, lord of the eighth from a house: its periods harm that house.", `${g} hard; ${g} unable`, so(() => true, (k) => `${k.name(g)} rules the eighth from house ${k.rules(g).map((h) => mod(h - 8, 12) + 1).join(" and ")}`, g));
for (const g of SEVEN) per(g, "2.19", "longevity", "death- Linked with the eighth and weak: its period brings death.", `${g} same L8 | ${g} same n:L8`, `${g} unable`);
// What the periods of the houses' lords bring when they are hard, and the parts of the hard planets in them.
for (const a of ["Sa", "Ma", "Ra", "Su"] as Graha[]) lordPer(2, [a], "2.20", "wealth", "- Loss of money.", "L2 hard | H2 with hard");
lordMain(2, "2.21", "wealth", "loss-[wealth] The ruler's anger costs much wealth; loss of position and quarrels with those held dear.", "L2 hard; L2 hardSign");
for (const g of HARDS) for (const a of HARDS) if (a !== g) per(`${g} ${a}`, "2.22", "wealth family", "loss-[wealth family] Loss of comforts, money, standing, children and brothers.");
lordMain(2, "2.23", "wealth", "+ Gain of money.", "L2 soft; H2 with soft");
lordPer(2, ["Ju", "Ve", "Me", "Mo"], "2.23", "wealth children", "+ Honour, children and pleasant speech.", "L2 soft; $ soft");
lordPer(3, HARDS, "2.24", "siblings", "- Trouble from fire, weapons and thieves.", "L3 hard; H3 with hard");
lordMain(3, "2.25", "mind", "- Trouble from anger, fire, thieves and rulers, and a dull, heavy mind.", "L3 hard; L3 unseen soft");
lordPer(3, HARDS, "2.26", "siblings", "loss-[siblings] Loss among brothers and sisters. || -[siblings] Quarrels with brothers.");
lordPer(4, HARDS, "2.27", "home", "loss-[home family] Loss of home or position, and harm to kin.", "L4 hard");
lordPer(5, HARDS, "2.28", "mind", "- A confused mind and bad food.", "L5 hard");
lordPer(6, HARDS, "2.29", "rivals", "- Trouble from rulers, fire and thieves. || illness-[health] Urinary disease, swellings, wasting and disorders of bile.", "L6 hard");
lordMain(7, "2.30", "marriage", "loss-[marriage] Quarrels with the partner, and the partner's death. || illness-[health] Trouble of the bowels and the urine. || -[travel] Life abroad and the ruler's anger.", "L7 hard");
lordPer(8, ["Ra", "Ma", "Sa"], "2.31", "longevity", "death- Loss of life, good name and money, and the same for partner, kin and friends.");
lordPer(9, ["Sa", "Ra", "Su"], "2.32", "fortune", "- Loss of position, quarrels with kin and brothers, and life abroad.");
lordPer(10, HARDS, "2.33", "work", "loss-[work fame] Prison, many griefs, bad dreams and a bad name.", "L10 hard");
lordPer(11, HARDS, "2.34", "gains", "- Money is lost, and work fails through the ruler's anger.", "L11 hard");
lordPer(12, ["Sa", "Su", "Ma"], "2.35", "wealth", "- Quarrels, and loss of money and honour.");
lordPer(12, ["Ra"], "2.35", "rivals", "- Trouble from enemies and snakes.");
for (const g of SEVEN) for (const a of SEVEN) if (a !== g) { if (["Su", "Me", "Ve"].includes(g) && ["Su", "Me", "Ve"].includes(a)) continue; per(`${g} ${a}`, "2.36", "work longevity", "death- Loss of position, or even death, as the two stand sixth and eighth from each other.", `${g} in 6 8 from ${a}`); }
// The birth itself. The verses on conception, twins, the child's sex, births of animals, impotence and the women in the room are left out.
w("2.43", "self", "birth-[self] Born feet first.", "L1 in 10; H1 with Ra");
w("2.43", "self", "birth-[self] Born with the cord wound round like a snake.", "L8 with Ra; L8 in 1");
w("2.44", "self", "birth-[self] Born with the cord wound round like a snake.", or("Ra in angle; Ra mandi", "L1 in angle; L1 with L8"));
w("2.47", "self", "birth-[self] Born with the cord wound about the body.", or("H1 with hard; H1 seen 2 hard", "H1 with hard; H1 with nodes"));
w("2.48", "self", "birth-[self] Born with the cord wound about the body.", or("H1 hemmed; H1 with Ra", "Ma in 1; Ma seen Su", "Sa in 1; Sa seen Ma"));
w("2.46", "self", "birth-[self] Born with the cord wound about the limb the sign stands for.", "As sign Ar Ta Le; H1 with Ma/Sa");
w("2.58", "self", "birth~[self] Born without the rites of pregnancy having been held.", "L10 in bad; L9 in bad; L1 able");
w("2.59", "home", "birth~[home] The house of birth has two doors.", "As sign Le");
w("2.67", "home", "birth~[home] The lamp in the birth room was being moved about.", "As movable");
w("2.67", "home", "birth~[home] The lamp in the birth room stood still.", "As fixed");
// The body
w("2.69", "self health", "+ Comfort of body.", "L1 exalted/friendly/navOwn; L1 touch soft");
w("2.70", "self health", "+ Comfort of body.", "L1 able; L1 in kt; L1 unseen hard");
w("2.71", "fortune fame", "+ Great good fortune and fame.", "Su Devaloka; L1 able; L9 exalted");
w("2.72", "fortune fame wealth", "+ Good fortune, fame, money and grain. || death+ Long life.", "L1 exalted/navOwn; L1 with soft; L1 with L1/L4/L7/L10");
w("2.73", "self health", "- Comfort of body is lost.", "L1 with hard | L1 in 8", "L1 unseen soft");
w("2.74", "health", "illness- Sickly.", or("L1 in 1; L1 with L6/L8/L12", "L1 unable; L1 in bad"));
w("2.74", "health", "+ Free of illness.", "L1 able; L1 in kt");
w("2.75", "health", "illness- A weak body.", "h:L1 in bad");
w("2.76", "rivals wealth", "- In danger from cheats and thieves.", or("H1 with hard; Gk in trine", "Ra in 1", "L1 with hard; H1 mandi"));
w("2.77", "rivals wealth", "- In danger from cheats, thieves and rulers.", "L1 touch Sa");
w("2.78", "health", "illness- Swelling of the testicles.", or("L1 in 8; L1 with Ra", "Ra in 1; H1 mandi", "Ra in 1; Gk in trine; Ma in 8; Ma mandi"));
w("2.79", "health", "illness- Swelling of the testicles.", "n:L1 with Ra/Ma/Ke");
w("2.80", "health", "- A wound on the head from a stone or a blade.", "L1 same Ma; L1 in 1; L1 touch hard");
w("2.81", "health", "- A wound on the head from wind, fire, a weapon or a fall.", "L1 same Sa; L1 in 1; L1 touch hard");
w("2.82", "self", "~ A lean body.", "H1 with dry; H1 of Su Ma Sa; As sign Ar Le Sc");
w("2.83", "self", "~ A lean body.", "L1 with dry | L1 drysign");
w("2.83", "self health", "illness-[self health] A very lean body, with pain.", "L1 in 8; L1 drysign");
w("2.84", "self", "~ A lean body.", or("n:L1 drysign", "H1 with 2 hard; As sign Ar Le Sc"));
w("2.85", "self", "~ A stout body.", "As sign Cn Cp Aq Pi; H1 with soft");
w("2.85", "self", "~ A well filled body.", "L1 same Mo/Ve; L1 able; L1 with soft");
w("2.86", "self", "~ A stout body.", or("L1 wetsign; L1 with soft; L1 seen Mo/Ve", "L1 softSign; L1 wetsign", "n:L1 wetsign"));
w("2.87", "self", "~ A stout body.", or("H1 unseen hard; H1 of soft", "H1 touch Ju", "As sign Cn Cp Aq Pi; Ju wetsign; H1 seen Ju"));
w("2.88", "self", "~ A very stout body.", "H1 with soft; H1 seen soft");
w("2.88", "mind health", "illness- Troubled by spirits.", "Sa Ra in 1");
w("2.89", "health", "illness- Breathing trouble, wasting, abscesses and swellings in the belly.", "Su in 1; Su seen Ma");
w("2.89", "health", "- The body is hurt by blades and the like.", "Ma in 1; Ma seen Sa/Su");
w("2.90", "mind rivals", "- In fear of spirits and thieves.", "Ke in 1; Ke seen 2 hard");
w("2.90", "travel", "~ Always on the move.", "As movable | L1 movable");
w("2.91", "travel", "~ Given to wandering.", "As nav Ar Cn Li Cp");
w("2.91", "travel fortune", "+ Fortune is found abroad.", "As movable; L1 movable; H1 seen Mo/Ma/Me/Ve");
w("2.92", "home fortune", "+ Great fortune and wealth in the home country.", "As fixed; L1 fixed");
w("2.92", "travel fortune", "+ Fortune and fame in many countries.", or("As fixed; L1 movable", "As movable; L1 fixed"));
w("2.93", "character", "+ A person of depth.", "L1 able; L1 exalted");
w("2.93", "mind", "- Dull.", "L1 unable; L1 untouch soft");
w("2.94", "self", "+ Happy from childhood.", "H1 with soft; H1 seen soft; H1 untouch hard");
w("2.94", "self", "- Unhappy from childhood to the end of life.", "H1 touch 3 hard; H1 untouch soft");
w("2.95", "self", "+ Happy to the end of life.", "L1 vargottama/navExalted", "L1 touch soft");
w("2.96", "self", "+ Happy in the first and middle parts of life.", "H1 with soft; H12 with soft; H11 with soft; L1 able; L1 in angle; Ju Simhasana");
w("2.97", "self", "+ Happy in the first and middle parts of life.", "H1 touch soft; H2 touch soft; H3 touch soft; L1 soft; Ve Paravata");
w("2.98", "self marriage children", "+ Happy from childhood, with partner, children, friends and wealth.", "Ju in angle; L1 able; L1 Paravata");
w("2.99", "self", "+ Happy in the middle and last parts of life.", "Ve Devaloka; L1 Gopura; H1 seen soft");
w("2.100", "self", "~ Sorrow first, happiness after.", "H1 with soft; H2 with hard; hard in 4 7 10; L1 Uttama");
w("2.101", "self", "+ Happy in childhood.", "H1 with hard; H2 with soft; H9 with soft; L1 Devaloka");
w("2.102", "fame", "+ A good name.", "L1 in 10; Su in 1; H1 with soft", "L1 exalted | H10 touch soft");
w("2.103", "fame", "loss-[fame] A bad name.", "H1 with hard; n:L1 with Ra; n:L1 in angle; H10 with hard", so((k) => k.in(1).some((g) => k.fallen(g)) || k.seenBy("As").some((g) => k.fallen(g)), (k) => `${k.names([...k.in(1), ...k.seenBy("As")].filter((g) => k.fallen(g)))}, fallen, on the ascendant`));
w("2.104", "fame", "+ Widely famous.", "L1 climbing; L9 climbing; L1 with soft | L9 with soft");
w("2.105", "self", "+ Happy in the first half of life.", "Ve in 1");
w("2.105", "self", "- Sorrow in the later half of life.", "H4 with hard | H5 with hard");
w("2.106", "fortune fame wealth", "+ Good fortune, fame, money and grain. || death+ Long life.", "L1 touch soft; L1 in kt", "L1 exalted | L1 with L10 | L1 own");
w("2.107", "longevity wealth", "death+[longevity] Long life. || + Many virtues and great wealth.", "L1 able; L1 in angle; L1 unseen hard; L1 seen soft");
w("2.108", "longevity", "death+[longevity] Lives a hundred years in good health. || +[self character] Many pleasures and good works.", "no hard in 1 4 5 7 8 9 10; L1 Ju in angle");
w("2.109", "longevity", "death- A short or middling life; if it is long, it is full of troubles.", "L8 beats L1; hard in angle; hard in 8; hard in 12");
w("2.114", "self", "+ Happy after the 20th year.", "L1 in 2 | n:L1 in 2", "L10 in 2");
w("2.115", "self", "+ Happy after the 30th year.", "n:L1 in kt | n:L1 exalted", "n:L1 with L11");
w("2.116", "self", "+ Happy after the 16th year.", or("L1 softSign; L1 seen soft", "L1 Gopura"));

// ================================================================ 3. the second house: eyes, family, face, speech, learning, wealth, food
w("3.2", "health", "illness- Loss of sight.", "L2 with L1; L2 in bad");
w("3.2", "health", "illness- Blind at night.", "L2 with Ve Mo; L2 in 1; L2 unseen soft", "not L2 exalted");
w("3.3", "health", "illness- Blind from birth.", "L2 with Su Ve/L1");
w("3.3", "health", "illness- Harm to the left eye.", "Ma in 12");
w("3.3", "health", "illness- Harm to the right eye.", "Sa in 12");
w("3.4", "health", "illness- Loss of sight.", "As sign Le; Su Mo in 1; H1 seen Sa/Ma; H1 unseen soft");
w("3.4", "health", "illness- Bleary eyes.", "As sign Le; Su Mo in 1; H1 seen Sa/Ma; H1 seen soft");
w("3.5", "health", "~ Eyes that are half shut.", "H2 with hard; L2 touch soft");
w("3.5", "health", "illness- Diseased eyes.", "L1 with 2 hard; L1 seen Sa");
w("3.6", "self", "+ Large, fine eyes.", "H2 with soft; L2 with soft; Ve touch soft | Su touch soft");
w("3.7", "health", "illness- Disease of the eyes.", or("L2 with Sa Ma; L2 mandi", "H2 with 2 hard; H2 seen Sa"));
w("3.8", "health", "illness- Disease of the eyes.", "n:L2 with hard; n:L2 hardSign");
w("3.9", "health", "illness- Disease of the eyes from heat, bile and phlegm.", or("L2 same Ma; L2 touch Su", "L2 same Su/Ma; L2 mandi"));
w("3.9", "health", "illness- Disease of the eyes that comes without cause.", "L2 in bad; L2 with soft");
w("3.10", "self", "~ Red at the corners of the eyes.", "L2 touch Su Ma");
w("3.12", "family character", "+ A person of good works who protects the family and speaks with charm.", "L2 with soft", "L2 in angle | L2 exalted/friendly");
w("3.13", "family fame", "+ Protects many people by good works.", or("soft in 2; H2 seen soft; L2 exalted", "L2 able; L2 exalted"));
w("3.14", "character family", "+ Helps others and protects people.", "L2 same Ju/Ve/Me", "L2 in 2 or L2 in 4; L2 exalted/friendly");
w("3.15", "wealth", "- No one helps in making a living.", "L2 hard; L2 touch hard; L1 unable; L1 with hard");
w("3.16", "wealth", "- A living is never won with ease.", "H2 with hard; L2 unable; L2 seen hard; L1 in bad; L1 with hard");
w("3.17", "fame work", "+ Lord over people and land.", "L2 in 3; L2 seen male; L2 seen soft; L2 exalted | L2 softSign");
w("3.18", "family wealth", "+ Protects fifty people.", or("L2 Gopura; n:L2 soft", "L2 Simhasana"));
w("3.19", "fame work", "+ Lord over people and land.", "L2 exalted/root | L2 in 5 9 11", "L1 able; h:L2 in angle");
w("3.20", "wealth family", "- Food is won with difficulty.", "H2 with hard; L2 with hard; L2 seen hard");
w("3.21", "family wealth", "+ Protects twenty people.", "L2 with soft; L2 Paravata; Mo in 2");
w("3.22", "work fame", "+ Gives orders to three hundred people.", "L2 exalted/friendly/own | L2 Simhasana", "L2 seen Ju");
w("3.23", "work fame", "+ Protects a thousand people by personal power.", "L2 deep; L2 touch Ju");
w("3.24", "work fame", "+ Protects people beyond number.", "Ju Simhasana; Ve Gopura; L2 able; L2 Airavata");
w("3.25", "self", "+ A handsome face.", "L2 in angle; L2 seen soft | H2 with soft");
w("3.26", "self wealth", "+ A bright, open face, and riches.", "L2 in angle", "L2 exalted/friendly/own/Gopura");
w("3.27", "character", "conduct- A harsh face and harsh speech.", "H2 with hard; L2 with hard", "L2 fallen | L2 seen hard");
w("3.28", "character", "conduct- Full of anger, and sinful.", "L2 mandi");
w("3.28", "character rivals", "conduct- In the power of a low enemy.", "L2 touch 3 hard");
w("3.29", "learning", "+ Eloquent, and reasons well.", "L2 with soft; L2 in kt | L2 exalted", "L2 seen soft; L2 touch male");
w("3.30", "health", "illness- Without speech.", "L2 with Ju; L2 in 8");
w("3.31", "character", "~ A great talker.", "L2 in angle; L2 Paravata | L2 deep", "Ju/Ve Simhasana/vargottama", "Ju/Ve with Me");
w("3.32", "learning", "+ Very skilled in speech.", "n:L2 soft", "n:L2 exalted; n:L2 with soft or n:L2 Gopura");
w("3.33", "learning", "+ Eloquent, with an unfailing flow of words.", or("L2 able; L2 with soft", "L2 vargottama", "L2 with Ju", "L2 Paravata", "L2 with Ju Me"));
w("3.34", "learning mind", "- Cannot speak before an assembly.", "L2 with hard; L2 in 10", "L2 fallen/combust");
w("3.34", "mind", "- Dull.", "H2 mandi; Su in 2; H2 seen hard");
w("3.35", "learning work", "+ First among astrologers.", or("Me in angle; L2 able; Ve in 2 3; Ve with soft", "Ve in 2; Ve exalted"));
w("3.36", "learning", "+ A mathematician.", "Ma Mo in 2", "Ma seen Me | Me in angle");
w("3.37", "learning", "+ A mathematician.", "L2 same Me; Me exalted; Ju in 1; Sa in 8");
w("3.38", "learning", "+ A mathematician.", "Ju in kt; Ve exalted", "L2 same Me | Me in 2");
w("3.39", "learning", "+ Given to reasoning.", "L2 same Su/Ma; L2 seen Ju/Ve; Me Paravata");
w("3.40", "learning", "+ Among the best in logic.", "L2 same Ju/Ve; L2 seen Su/Ma; L2 exalted/root");
w("3.41", "learning", "+ A master of grammar.", "L2 same Ju; Ju able; Ju touch Su Ve");
w("3.42", "learning release", "+ Knows the philosophy of the Vedanta.", "L2 same Me; Me exalted", "Sa Gopura | Ju Simhasana");
w("3.43", "learning release", "+ Devoted to the study of the Vedanta.", "Ju in kt; Sa touch Me Ju; Sa Paravata");
w("3.44", "learning release", "+ A master of the Vedanta.", "Ve in angle; Ve Uttama; Mo Devaloka");
w("3.45", "learning", "+ At home in all six branches of learning.", "Ju in angle; Ve Simhasana; n:L2 same Me; Me Gopura");
w("3.46", "character", "conduct- Breaks promises.", "n:h:L2 same Sa/Ma", "n:h:L2 with hard; n:h:L2 in kt");
w("3.48", "learning", "+ Devoted to scripture and learning.", "Ju able; Ju in 2; n:L2 in kt; n:L2 touch soft");
w("3.49", "learning release", "+ Learned in scripture and its philosophy.", "L1 in 1 2; L1 with soft; L1 exalted/Paravata; Ve in 12");
w("3.50", "wealth", "+ Great wealth.", "n:h:n:L1 able/ranked; n:h:n:L1 seen soft");
w("3.51", "wealth gains", "+ Great wealth.", "L11 with L2; L11 touch n:L10; L11 ranked/deep");
w("3.52", "wealth", "+ Great wealth in childhood.", "L2 with L9; L2 seen n:L1; L2 in angle; L2 seen soft");
w("3.53", "wealth", "+ Wealth in childhood.", "H1 with soft; H2 with soft; H11 with soft", "H1 touch n:L2 | H2 touch n:L2 | H11 touch n:L2");
w("3.54", "wealth", "+ Great wealth and treasure.", "L1 in 2; L2 in 11 | L11 in 1");
w("3.55", "wealth", "+ Wealth won by personal power.", so((k) => SEVEN.every((g) => g === k.lord(1) || k.strongest([g, k.lord(1)]) === k.lord(1)), (k) => `${k.name(k.lord(1))}, lord of the first, is the strongest of all`), "L1 in angle; L1 touch Ju; L2 ranked");
w("3.56", "wealth", "+ Wealth won in many ways by personal power.", "h:n:L1 able; h:n:L1 in kt | h:n:L1 own", so((k) => { const a = find(k, host(navHost(L(1)))).g; return a !== k.lord(2) && k.friend(a, k.lord(2)) === 1; }, (k) => `it is a friend of ${k.name(k.lord(2))}, lord of the second`));
w("3.57", "wealth", "+ Wealth won by personal power in middle life.", "L2 with L11/L1; L2 in kt; L2 seen soft");
w("3.58", "wealth", "+ Wealth in the last part of life.", "L2 with L1; L2 with soft", "h:L2 in 1; h:L2 able");
w("3.59", "wealth siblings", "+ Wealth from a brother.", "L1 L2 in 3; L1 able | L2 able", "L2 touch male/L3");
w("3.60", "wealth siblings", "+ Wealth from a brother.", "L3 in 2; Ma in 2; L3 touch L1; L3/Ma ranked");
w("3.61", "wealth", "+ Wealth of many kinds.", "L1 L2 in angle; L1 seen L2; L2 seen L1 | L2 seen L9");
w("3.62", "wealth", "+ Wealth won honestly by personal power.", "L2 touch L1; L2 able");
w("3.62", "wealth siblings", "+ Wealth comes through brothers.", "L2 touch L3 Ma; L2 able");
w("3.63", "wealth mother", "+ Wealth from the mother.", "L2 able; L2 touch L4");
w("3.63", "wealth home", "+ Wealth from kin or from farming.", "L2 able; L2 touch L4; L2 ranked");
w("3.64", "wealth siblings", "+ Wealth from a brother.", "L2 in 2; L2 touch L3; Ma in 2 | L2 touch L1; L2 ranked");
w("3.65", "wealth children", "+ Wealth from a child.", "L2 able; L2 touch L5/Ju; L1 able; L1 ranked");
w("3.66", "wealth rivals", "+ Wealth taken from enemies.", "L2 able; L2 touch L6/Ma; L1 able; L1 ranked");
w("3.67", "wealth marriage", "+ Wealth from the partner.", "L2 able; L2 touch L7/Ve; L1 able; L1 ranked");
w("3.68", "wealth father", "+ Wealth from the father, a teacher or works of religion.", "L2 able; L2 touch L9 Su; L1 able");
w("3.68", "wealth work", "+ Wealth by trade and by a good name.", "L2 able; L2 touch L10; L1 able");
w("3.69", "wealth gains", "+ Wealth of many kinds.", "L2 able; L2 touch L11; L1 able");
w("3.70", "wealth", "+ Strong hard planets in the house of money bring wealth.", so((k) => k.in(2).some((g) => k.hard(g) && k.able(g)), (k) => `${k.names(k.in(2).filter((g) => k.hard(g) && k.able(g)))}, strong, in house 2`));
for (const [h, whose, t] of [[3, "brothers", "siblings"], [4, "kin", "home"], [5, "children", "children"], [6, "enemies", "rivals"], [7, "the partner", "marriage"]] as [number, string, string][]) w("3.71", `wealth ${t}`, `- Money is lost through ${whose}.`, `L${h} unable; L${h} touch L2 | L${h} in 2`);
w("3.72", "wealth", "loss-[wealth] The ruler takes the wealth.", or("L1 unable; L1 with hard; L2 in 12; L2 with Su", "L2 fallen; L2 seen hard; L1 unable"));
w("3.73", "wealth", "loss-[wealth] Wealth wasted by fines.", "L12 in 2; L11 in 12", "L2 in bad | L2 fallen");
w("3.74", "wealth", "loss-[wealth] Wealth wasted by fines.", "L2 in 8; L2 with hard", "L2 fallen | L2 with Su");
w("3.75", "wealth", "loss-[wealth] Wealth lost through the ruler's anger.", "L2 L12 in 2 12; L2 seen L1 | L12 seen L1");
w("3.75", "wealth", "loss-[wealth] Wealth lost through the ruler's anger.", "L2 L12 in 2 12; L1 in 8; L1 with hard");
w("3.76", "wealth", "loss-[wealth] Wealth lost through the ruler's anger.", "L10 in 11; L10 with L1; L10 cruel60");
w("3.77", "wealth", "loss-[wealth] Wealth lost by thieves, fire and the ruler.", "L2 L11 touch Ma/L6/L8; L2 L11 unable; L2 cruel60 | L11 cruel60");
w("3.78", "wealth fame", "loss-[wealth fame] Wealth lost through scandal.", "L10 in 8; L10 with hard; L10 cruel60 | L10 with L2/L11");
w("3.79", "wealth", "loss-[wealth] Wealth lost by thieves, fire and the ruler.", "n:L2 with L6/L8/L12; n:L2 in bad; n:L2 with hard; n:L2 seen L1");
w("3.80", "wealth", "- Without money.", "n:L2 in bad; n:L2 with hard | n:L2 cruel60");
w("3.81", "wealth", "- Without money.", "H2 with hard; L2 with hard; L11 with hard");
w("3.82", "wealth", "- Without money, even if the planet stands in an angle.", "n:L12 touch L2; n:L12 unable; n:L12 with hard");
w("3.83", "wealth", "- Without money.", "n:h:L2 cruel60; n:h:L2 unable");
w("3.84", "wealth", "~ Only a little money.", "L2 in kt; L2 cruel60", "L2 fallen/combust");
w("3.85", "wealth gains", "~ Only a little money comes in.", "n:L11 touch Ju Ve; n:L11 cruel60");
w("3.87", "wealth", "loss-[wealth] Loses everything.", "L2 ranked; L2 exalted/root; L11 cruel60");
w("3.89", "wealth work", "+ Rich at once.", "L2 with L10 | n:L10 with L11");
w("3.90", "wealth fame", "~ Rich in name only.", "L1 in 2; L11 in 10; n:L2 soft");
w("3.91", "wealth", "+ Owns a thousand gold coins.", "n:L1 soft; n:L2 soft | n:L2 seen Ju");
w("3.92", "wealth", "+ Owns a thousand gold coins.", "L1 in 2; L11 in 10; L1 seen L11/Ju");
w("3.93", "wealth", "+ Owns a thousand gold coins.", "n:L1 Gopura; n:L1 seen L10");
w("3.95", "wealth", "+ Owns three thousand gold coins.", "L2 L11 kind60; L2 L11 able; H2 with any; H11 with any");
w("3.96", "wealth", "+ Very rich.", "L2 same Ju/Mo/Su; L2 ranked; L11 able");
w("3.97", "wealth", "+ Owns eight thousand gold coins.", "n:d3:L2 exalted; n:d3:L2 able");
w("3.98", "wealth", "+ Comes to ten thousand.", "d7:d3:L1 ranked");
w("3.99", "wealth", "+ Comes to more than ten thousand.", "Ve in 12; Ju in 2; Ju navOwn/ranked; L1 ranked");
w("3.100", "wealth", "+ Comes to more than ten thousand.", "Ju with L1; Ju ranked; Ju in 2 1 4 5 7 9 10");
w("3.101", "wealth", "+ Comes to a hundred thousand.", "d7:d3:L10 Airavata");
w("3.102", "wealth", "+ Comes to two hundred thousand.", "all soft in angle; L2 Simhasana");
w("3.103", "wealth", "+ Comes to three hundred thousand.", "L2 L11 L12 ranked");
w("3.105", "wealth fortune", "+ Comes to a hundred thousand.", "L9 in kt; L9 able or L9 with L11; L9 ranked");
w("3.106", "wealth", "+ Worth ten million.", "n:L1 L9 deep; L11 ranked");
w("3.107", "wealth", "+ Has money to lend.", "n:L1 seen Ju; n:L1 kind60; n:L1 able");
w("3.108", "wealth", "+ Has money to lend.", "n:d3:L2 n:d3:L11 ranked; n:d3:L2 n:d3:L11 in kt");
w("3.109", "wealth", "- Sunk in debt.", "H2 with hard; L1 in 12; L10 touch L11");
w("3.110", "wealth", "- Sunk in debt.", "L2 fallen/combust; H2 with hard; H8 with hard");
w("3.111", "wealth", "- Sunk in debt.", "L2 L11 fallen; L2 cruel60 | L11 cruel60");
w("3.113", "health", "illness- Disease of the teeth, or their loss, in the periods of the planets concerned.", "L2 in 6; L2 with Ra/h:Ra");
w("3.114", "health", "illness- Disease of the teeth, or their loss, in the periods of the planets concerned.", "L6 with L2; h:L6 with L6");
w("3.115", "health", "- Harm from disorders of wind.", "L2 with Sa; L2 with hard");
w("3.115", "health", "- Harm from the ruler's anger.", "L2 with Su");
w("3.115", "health", "- Harm from heat.", "L2 with Ma");
w("3.116", "health", "illness- Disease of the palate in its periods.", "L2 with Me; L2 in 6; L2 with Ra/Ke/h:Ra");
w("3.117", "health", "illness- The eyes are torn out through the ruler's anger.", "L10 L6 in 1; Ve L2 in 1");
w("3.118", "health", "illness- Harm to the eyes.", "n:L10 n:L6 in bad; Ve L2 in 8 12; L2 unseen soft");
w("3.120", "health", "illness- The ears are cut or torn.", or("Sa with Ma; L2 in 1", "L6 L2 in 1; Sa Ma in 12"));
w("3.121", "wealth", "+ Eats from silver.", "L2 with Ve Mo; L2 in angle");
w("3.122", "wealth", "+ Eats from gold.", or("Ju with Me; Ju in angle", "L2 in kt; L2 ranked"));
w("3.123", "wealth", "+ Eats from gold.", "L2 deep; L2 kind60");
w("3.125", "wealth", "+ Many dishes at every meal.", "L2 Paravata; L2 able; L2 in angle; L2 seen soft");
w("3.126", "wealth", "+ Many kinds of dishes at every meal.", "L2 in angle; L2 able; Ve Ju Me lit; L2 with Ve/Ju/Me");
w("3.128", "wealth", "~ Eats from bell metal.", "L2 able; L2 ranked; L2 seen soft");
w("3.131", "health", "~ Eats a great deal.", "L2 with hard; L2 cruel60 | L2 navFallen; L2 untouch soft");
w("3.132", "self", "+ Eats in comfort.", "H2 with soft; L2 with soft; H2 touch 2 soft | L2 seen soft");
w("3.133", "wealth", "+ A hundred pleasures of the table, and riches.", "L2 able; L2 ranked | L2 touch Ju Ve");
w("3.134", "self", "+ Eats in comfort.", "L2 exalted/root; L2 able; Ju ranked; Ju seen soft");
w("3.135", "self", "~ Eats at the proper hours.", "L2 seen L1; L2 unseen hard; L2 lit");
w("3.136", "character", "+ Feeds others.", "L2 with Ju Me; L2 ranked | L2 kind60");
w("3.137", "character", "+ Feeds others.", "L2 with Ju Ve; L2 seen soft | L2 ranked");
w("3.138", "character", "+ Feeds others.", "n:L2 able; n:L2 in 1 3 4 6 7 10 11; n:L2 seen soft");
w("3.139", "character", "+ Gives others good food.", so((k) => k.in(2).some((g) => k.soft(g) && k.exalted(g)), (k) => `${k.names(k.in(2).filter((g) => k.exalted(g)))}, exalted, in house 2`), "H2 seen soft | L2 ranked");
w("3.140", "health", "~ Eats little and with relish.", "L2 softSign; L2 exalted/kind60; L2 seen soft");
w("3.141", "character", "conduct- Eats the food of others and finds fault with it.", "L2 cruel60", so((k) => k.seenBy(k.lord(2)).some((g) => k.fallen(g)), (k) => `${k.names(k.seenBy(k.lord(2)).filter((g) => k.fallen(g)))}, fallen, looks at the second lord`));
w("3.142", "self", "- Lives on the meals given for the dead.", "L2 same Sa | L2 with Sa", "L2 fallen/combust | L2 seen hard");
w("3.143", "self", "- Eats bad food.", "L2 with Sa Ma or L2 with Sa/Ma; L2 mandi", "L2 fallen/cruel60; L2 unseen soft");
w("3.144", "self", "~ Eats fast.", "L2 with soft; L2 able or H2 of soft; H2 with soft");
w("3.145", "self", "~ Eats slowly and finds fault with the food.", "L2 movable; L2 with hard");
w("3.146", "health", "- Danger from boils and fire.", "Su in 1 2 7 8; Su seen Ma or Ma in 1 2 7 8; Ma seen Su");
w("3.147", "health", "illness- Disease of skin and blood.", or("Ma in 1 6 7 12; Ma mandi", "Ma in 1 6 7 12; Ma seen Su", "Ma in 1 6 7 12; Ma unable"));
w("3.148", "health", "illness- Disease of the skin.", "Ma with Sa; Ma in 2 8; L2 touch Ma");
w("3.149", "health", "- In danger from dogs.", or("Sa in 2; Sa seen hard", "H2 with hard; Sa in 2; Sa with hard", "L2 touch Sa; L2 with hard"));
w("3.150", "health", "- In danger from snakes.", "Ra in 2; H2 mandi");
w("3.150", "self", "- Eats bad food.", "L2 with Ma; L2 unable");
w("3.151", "wealth", "+ Finds treasure and the like.", "L1 soft; L1 in 2");
w("3.151", "health", "illness- Stammers.", "Me in 2; Me unable; Me seen hard");
w("3.152", "health", "illness- Speech is hurt by disorder of wind.", "L2 unable; L2 cruel60");
w("3.152", "health", "illness- Stammers.", "L2 unable; L2 seen hard; L2 navHard");
w("3.153", "health", "- In danger from poison or from being cheated.", "H2 with hard; H2 seen hard; L2 with hard; L2 navHard");

// ================================================================ 4. the third house: brothers and sisters, courage, ears and throat; the fourth: house, kin, land, happiness, mother, heart, vehicles
// The verses that count brothers and sisters or reckon the time of a mother's death by arithmetic, and all that judge a mother's or a son's conduct in love (4.115 to 4.129), are left out.
const DIES = "loss-[siblings] Brothers and sisters are lost.";
w("4.2", "siblings", DIES, "L3 Ma in 8; L3 seen hard | Ma seen hard");
w("4.2", "siblings", "loss-[siblings] Brothers and sisters are born and then lost.", "L3 Ma hardSign; L3 with hard | Ma with hard");
w("4.3", "siblings", "loss-[siblings] Brothers and sisters are born and then lost.", "L3 fallen/navFallen; Ma fallen/navFallen or L3 with hard; L3 cruel60; Ma cruel60");
w("4.4", "siblings", DIES, "H3 with hard | H3 seen hard", "L3 hemmed");
w("4.5", "siblings", DIES, "H3 hemmed; H3 touch hard; H3 unseen soft");
w("4.6", "siblings", DIES, "n:L3 in 8; n:L3 fallen/foe/combust");
w("4.7", "siblings", DIES, "H3 with Sa | H3 mandi", "H3 seen hard; L3 fallen");
w("4.8", "siblings", DIES, "L3 hemmed; Ma hemmed");
w("4.9", "siblings", DIES, "H3 seen hard", "L3 in 3; L3 hard or L3 cruel60; L3 with hard");
w("4.10", "siblings", DIES, "n:L3 fallen/foe; n:L3 combust or n:L3 unable; n:L3 with hard");
w("4.11", "siblings", "loss-[siblings] Brothers and sisters are lost, even if the planet is exalted.", or("L3 in bad; L3 seen hard", "Ma in bad; Ma seen hard; Ma unable"));
w("4.13", "siblings", "loss-[siblings] Brothers and sisters are lost in childhood.", "H3 with 2 hard | Ma with 2 hard | L3 with 2 hard");
w("4.14", "siblings", "loss-[siblings] Brothers and sisters are lost, but only after a long time.", "H3 with hard; L3 unable; H3 touch soft");
w("4.15", "siblings", "+ Gains brothers and sisters.", "H3 with soft; H3 seen soft; L3 able or H3 touch 2 soft; L3 able");
w("4.16", "siblings", "+ Brothers and sisters thrive.", "L3 Ma touch soft; L3 able");
w("4.17", "siblings", "+ Gains brothers and sisters.", "L3 in kt; L3 strong/friendly or Ma in kt; Ma strong/friendly");
w("4.18", "siblings", "+ Brothers and sisters thrive.", "L3 with soft; L3 navSoft; Ma navSoft");
w("4.19", "siblings", "+ Gains brothers and sisters.", "L3 Gopura; H3 of soft; Ma Simhasana or L3 softSign; L3 Gopura");
w("4.20", "siblings", "+ Many brothers and sisters.", "L3 Paravata; L3 in angle; L3 with soft or L3 soft; L3 navSoft; L3 in angle");
w("4.21", "siblings", "+ Brothers and sisters are born.", "L3 in 3; L3 able or Ma in 3; Ma exalted/own; L3 able");
w("4.22", "siblings", "+ Brothers and sisters are born.", "L3 kind60; L3 touch 2 soft");
w("4.23", "siblings", "+ Brothers and sisters thrive.", "L3 ranked; L3 seen soft; L3 kind60");
for (const [h, whom2, t] of [[3, "brothers", "siblings"], [4, "the mother and kin", "mother"], [5, "children", "children"], [7, "the partner", "marriage"], [9, "the father", "father"]] as [number, string, string][]) {
  const tie = (good: boolean): Cond => (k) => { const a = k.lord(1), b = k.lord(h), x = a === b ? 0 : Math.min(k.bond(a, b), k.bond(b, a)), y = a === b ? 0 : Math.max(k.bond(a, b), k.bond(b, a)); return (good ? x > 0 : y < 0) ? yes([a, b], `${k.name(a)} and ${k.name(b)}, lords of the first and house ${h}, are ${good ? "friends" : "foes"} in this chart`) : null; };
  w("4.24", t, `+ Friendship with ${whom2}.`, tie(true)); if (h !== 5 && h !== 9) w("4.24", t, `- Ill will with ${whom2}.`, tie(false));
}
w("4.25", "siblings", "~ Brothers are born after.", "Ma nav Ar Ge Le Li Sg Aq; Ma seen Ju/Su; H3 sign Ar Ge Le Li Sg Aq");
w("4.26", "siblings", "~ Sisters are born.", "L3 nav Ta Cn Vi Sc Cp Pi; L3 even; Ma nav Ta Cn Vi Sc Cp Pi; Ma even");
w("4.31", "character", "+ A steadfast person.", or("L3 exalted; L3 able; L3 in kt; L3 seen soft", "Ma in trine; Ma own/friendly; Ma ranked"));
w("4.32", "character", "+ A steadfast person.", "L3 soft; L3 navSoft; L3 with soft");
w("4.32", "character", "+ Brave.", "Ma softSign; Ma with soft");
w("4.33", "character", "+ Firm, and skilled in fights and disputes.", "n:n:L3 own/exalted");
w("4.34", "character", "~ Firm only until the fight begins.", "L3 exalted; L3 in 8 12; L3 with hard or L3 movable; L3 nav Ar Cn Li Cp; L3 with hard; L3 in 8 12");
w("4.35", "character", "~ Firm only until the fight begins.", "H3 of Su Ma Sa; H3 with hard; L3 hardSign; L3 with hard");
w("4.36", "character", "- Helpless in a fight.", "L3 cruel60 | L3 fallen", "L3 touch hard");
w("4.37", "rivals", "- Beaten in a fight.", "L3 in 8 12; Ma unable or L3 in 8 12; Ma cruel60");
w("4.38", "character rivals", "+ Skilled in war and glad of it.", "L3 Gopura; L3 touch soft or L3 Gopura; L3 kind60");
w("4.39", "character rivals", "+ Longs for battle and is skilled in it.", "L3 with Me; L3 exalted/ranked; L3 kind60 or L3 with Me; L3 able; L3 ranked");
w("4.40", "character", "+ Steadfast and brave.", "L3 with Su");
w("4.40", "character", "+ A firm mind.", "L3 with Mo");
w("4.40", "character", "- Dull and quick to anger.", "L3 with Ma");
w("4.40", "character mind", "+ A pure and lively mind.", "L3 with Me");
w("4.41", "character learning", "+ Steadfast, and at home in every branch of learning.", "L3 with Ju");
w("4.42", "character", "- Dull.", "L3 with Sa");
w("4.42", "character", "~ Firm without and dull within.", "L3 with Ra/Ke | L3 mandi");
w("4.43", "health", "- In danger from four footed beasts.", "Ju in 1; Ju with L3");
w("4.43", "health", "- In danger from cattle and from water.", "As sign Cn Cp Aq Pi; L3 in 1");
w("4.44", "health", "- In danger from snakes.", "L3 with h:Ra; L3 in 1 or L3 with h:Ra; L3 with Ra");
w("4.44", "health", "illness- Disease of the throat.", "L3 with Me; L3 unable or L3 with Me; L3 touch hard");
w("4.45", "health", "- In danger from poison.", "L3 with Me; L3 unable; L3 seen hard or L3 same Me; Me unable; Me seen hard");
w("4.46", "wealth", "+ Eats and drinks the best of food.", "Mo able; Mo seen soft; L3 exalted/friendly/own; L3 with soft or Mo able; H3 seen soft; L3 in 3; L3 exalted/friendly/own");
w("4.47", "health", "illness- Disease of the throat.", "H3 with 2 hard or H3 with hard; H3 mandi");
w("4.47", "health", "illness- Disease of the ear.", "Ma in 3; Ma cruel60");
w("4.48", "health", "illness- Disease of the ear from disorder of wind.", "Sa in 3; H3 unseen soft");
w("4.49", "health", "illness- Disease of the ear.", "n:h:L3 in angle; n:h:L3 touch hard; H3 touch hard or L3 cruel60; L3 touch hard");
w("4.50", "wealth", "+ Wears ornaments in the ears.", "H3 touch soft; L3 with soft");
for (const [v, g, text] of [["4.51", "Ve", "pearls"], ["4.51", "Ju", "ornaments beyond compare"], ["4.51", "Su", "fine rubies"], ["4.51", "Sa", "sapphires"], ["4.52", "Mo", "ornaments of many kinds"], ["4.52", "Me", "dark stones"], ["4.52", "Ma", "ornaments of many colours"]] as [string, Graha, string][]) w(v, "wealth", `+ Wears ${text} in the ears.`, `H3 with ${g}; H3 unseen hard`);
w("4.53", "learning release", "+ Hears sacred stories.", "H3 of soft; H3 with soft");
w("4.53", "character", "- Hears harsh things.", "H3 of hard; H3 with hard");
// The fourth house: the home
w("4.55", "home", "+ A house comes without effort.", "L1 in 1; L1 with L4", "H1 seen soft | L4 exalted/friendly/own");
w("4.56", "home", "+ Gains a house.", "L4 in angle; L4 able; L4 seen soft or L4 ranked; L4 deep");
w("4.57", "home", "+ Gains a house.", "n:h:n:L4 in angle");
w("4.58", "home", "+ A fine and curious house.", "L9 in angle; L4 exalted/friendly", so((k) => k.in(4).some((g) => k.exalted(g)), (k) => `${k.names(k.in(4).filter((g) => k.exalted(g)))}, exalted, in house 4`));
w("4.59", "home", "+ A great house with walls about it.", "H3 with soft; L4 able; L3 able");
w("4.60", "home", "+ A house with a white and lofty front.", "L4 Gopura; L4 lit or L4 ranked; L4 kind60; L4 able");
w("4.61", "home", "+ A house like a palace of the gods.", "L4 Gopura; L4 seen Ju/Mo");
w("4.62", "home", "+ A house adorned with many colours, towers and walls.", "L10 with L4; L4 in angle; L4 with Sa or L10 with L4; L4 in angle; L4 same Sa");
w("4.63", "home", "loss-[home] The house is lost.", "L4 in 8; L4 seen hard or n:L4 in 8; n:L4 touch hard");
w("4.64", "family fame", "+ Honoured among kin.", "H4 with soft; H4 seen soft or H4 with soft; Mo able");
w("4.65", "family fame", "+ First among kin.", "Ju in 4; L4 with soft or L4 with soft; H4 seen Ju; L4 touch Ju");
w("4.66", "family character", "+ Does good to kin.", "L4 in kt; L4 ranked; L4 untouch hard");
w("4.67", "family character", "+ Helps kin.", "H4 with soft; H4 of Ju Ve Mo Me; L4 kind60");
w("4.68", "family", "- Forsaken by kin.", "L4 with hard; L4 cruel60 or L4 with hard; L4 fallen/foe");
w("4.69", "family", "- Speaks ill of kin.", "H4 with 2 hard or L4 with 2 hard; Mo touch hard");
w("4.70", "family", "- Does harm to kin.", "n:n:L4 fallen/combust");
w("4.71", "family", "+ Finds comfort with kin.", "L4 in angle; L4 seen soft; L4 Gopura/kind60");
w("4.72", "family character", "+ Helps kin.", "L4 in 2 11 5 9 1; L4 seen soft; L4 navSoft");
w("4.73", "family", "- Always at odds with kin.", "H4 touch hard; H4 untouch soft", so((k) => k.in(4).some((g) => k.fallen(g) || k.combust(g)), (k) => `${k.names(k.in(4).filter((g) => k.fallen(g) || k.combust(g)))}, fallen or lost in the Sun's light, in house 4`));
w("4.74", "family fame", "+ Honoured among kin.", "H4 seen Ju", so((k) => k.in(4).some((g) => k.exalted(g) || k.befriended(g)), (k) => `${k.names(k.in(4).filter((g) => k.exalted(g) || k.befriended(g)))}, exalted or in a friend's sign, in house 4`));
w("4.75", "home travel", "~ Has homes in many places.", "H4 sign Ar Cn Li Cp; L4 movable; Mo movable or H4 sign Ar Cn Li Cp; L4 movable; Ma movable");
w("4.76", "home", "+ Keeps one home for good.", "H4 sign Ta Le Sc Aq; L4 fixed; L4 touch soft or H4 sign Ta Le Sc Aq; L4 fixed; Mo fixed");
w("4.77", "home", "loss-[home] Houses are lost, as many as the hard planets that stand with the lords.", "L2 with hard; L4 with hard; L2 L4 unseen soft or L12 with hard; L4 with hard; L12 L4 unseen soft");
w("4.78", "home", "+ Houses are kept, as many as the lords that stand well.", "L2 L4 L12 in kt");
w("4.79", "home wealth", "+ Owns many fields.", "L4 in 10; L10 in 4; Ma able");
w("4.80", "home wealth", "+ Owns many fields.", "L10 L4 able", so((k) => k.lord(4) !== k.lord(10) && k.bond(k.lord(4), k.lord(10)) > 0, (k) => `${k.name(k.lord(4))} and ${k.name(k.lord(10))} are friends in this chart`));
w("4.81", "home wealth", "+ Owns many fields and much wealth.", "H4 with soft; L4 with soft or H4 with soft; L4 soft; Ma with soft");
w("4.82", "home wealth", "+ Owns many fields.", "L4 in 5; L4 Gopura/kind60");
w("4.83", "home siblings", "+ Gets a brother's land.", "L4 with Ma/L3; H4 with Ma/L3");
w("4.84", "home siblings", "+ Gets a brother's land and money.", "n:L4 in angle; n:L4 touch Ma; L4 touch Ma or n:L4 in angle; n:L4 same Ma; L4 touch Ma");
w("4.85", "home", "+ Gets land by personal effort.", "L1 in 4; L1 able; L1 touch soft or L4 in 1; L4 able; L4 touch soft");
w("4.86", "home marriage", "+ Gets land through the partner.", "Ve in 4; L4 in 7 or L4 in 7; L4 bound L7");
w("4.87", "home rivals", "+ Gets land from an enemy.", "L6 in 4; L6 able or L4 in 6; L6 able");
w("4.88", "home wealth", "+ Owns a great deal of land.", "L4 Gopura; L4 own; L4 able or L4 in rise; L4 climbing; L4 seen soft; L4 able");
w("4.89", "home wealth", "+ A house of great worth.", "L2 L11 touch L4; L4 seen soft; L4 ranked or L2 L11 in 4; L4 seen soft");
w("4.90", "home", "loss-[home] Land and house are lost.", "L4 fallen/combust; L4 touch hard or L4 hemmed; L4 foe; L4 seen hard");
w("4.91", "home", "loss-[home] Land is lost.", "Ma hemmed; Ma touch hard or Ma hardSign; Ma touch 2 hard; Ma cruel60");
w("4.92", "home", "loss-[home] Land and the like are lost.", "L4 cruel60", "H4 with hard | L4 fallen", "L4 in bad | L4 foe | L4 fallen");
w("4.93", "home", "loss-[home] Land is lost.", "L4 in 2; L4 with hard; L4 fallen/foe");
w("4.93", "home", "- Sells land.", "L4 exalted; L4 with hard");
w("4.94", "home", "loss-[home] Land is lost by the ruler's order.", "L10 in 4; L10 with hard; L10 cruel60");
w("4.95", "home", "loss-[home] Land is lost by the ruler's order.", "L10 L4 cruel60; L10 in 8 or L10 L4 cruel60; L10 L4 sinking; Ma cruel60");
w("4.96", "home", "loss-[home] Land is lost by the ruler's order.", "Su with L4; Su fallen/unable or n:n:L2 with L4; L4 with hard");
// Happiness
w("4.97", "home self", "+ Happy, and first among people.", "L4 touch Ju; H4 with soft or H4 cradled; H4 with soft");
w("4.98", "home self", "+ Enjoys happiness.", "Ju with L4; Ju able; Ju in angle or L4 seen Ju; L4 kind60; L4 able");
w("4.99", "home self", "+ Happy, and first among all.", "Ju in 4; Ju able or H4 cradled; H4 with soft; Ju beats L1");
w("4.100", "home self", "+ Happy.", "L4 Gopura; L4 touch Ju or L4 same Ju; L4 Gopura");
w("4.101", "self wealth", "~ Unhappy, though well supplied with money.", "H4 with hard; Ju unable; L4 with hard");
w("4.102", "self", "~ Unhappy, though there are children, money and kin.", "L5 L2 in 4; H4 with hard", so((k) => k.in(4).some((g) => k.fallen(g)), (k) => `${k.names(k.in(4).filter((g) => k.fallen(g)))}, fallen, in house 4`));
w("4.103", "self", "- Always unhappy.", "L4 with Su Ma; L4 unseen soft or L4 with Su/Ma; L4 cruel60; L4 unseen soft; L4 sinking");
w("4.104", "home wealth", "loss-[home wealth] Loses house and money by carelessness.", "Su Ma in 4; L4 cruel60 or Su in 4; Su navFallen/navFoe; L4 cruel60; H4 touch 2 hard or Ma in 4; Ma navFallen/navFoe; L4 cruel60; H4 touch 2 hard");
w("4.105", "character", "conduct- Sinful, even if a gentle planet looks on.", "H4 touch hard; L4 cruel60; L4 touch hard or H4 hemmed; L4 cruel60");
w("4.106", "character", "conduct- Sins often.", "H4 with 2 hard; L4 foe/combust or H4 with 2 hard; L4 with 2 hard");
w("4.107", "self wealth", "+ Enjoys the good things of the earth.", "H4 of Ve Mo Me Ju; L4 able; H4 with soft; H4 seen soft");
w("4.109", "health", "- Falls into a well, a pond or other water.", "L4 unable; H4 sign Cn Cp Aq Pi or L4 unable; H7 sign Cn Cp Aq Pi", so((k) => [...k.in(4), ...k.in(7)].some((g) => (k.fallen(g) || k.combust(g)) && WET.includes(k.sign(g))), (k) => `${k.names([...k.in(4), ...k.in(7)].filter((g) => (k.fallen(g) || k.combust(g)) && WET.includes(k.sign(g))))}, fallen or combust, in a watery sign`));
w("4.110", "health", "death-[longevity] Drowns.", "L1 in 4; L1 unable; L1 with hard or L1 in 4; L1 unable; L4 unable; L4 with Mo/Ve");
w("4.111", "health", "death-[longevity] Falls to death at a river, a well or its bank.", "L4 with L1; L4 in 4; L4 seen L10");
w("4.112", "health", "- Falls into a well or the like.", "h:L4 touch L4; h:L4 unable");
w("4.113", "health", "- Hit by a stone.", "Su Ma in 4; H4 touch L10 or Su Ma touch L4; H4 with Su/Ma");
w("4.114", "health", "- Hurt by stones.", "L4 with Ra Sa; L4 unseen soft or L4 with Ra/Sa; L4 seen Ma; L4 unseen soft");
// The mother, the heart
w("4.130", "mother", "death+[mother] The mother lives long.", "H4 with soft; Mo with soft; L9 able or H4 with soft; Mo with soft; L4 able");
w("4.131", "mother", "death+[mother] The mother lives long.", "Mo able; Mo seen soft; Mo navSoft; Mo in angle or Mo able; H4 with soft; Mo seen soft");
w("4.132", "mother", "death+[mother] The mother lives long.", "n:n:L4 in angle; n:n:L4 able; n:n:L4 in angle from Mo");
w("4.133", "mother", "death-[mother] The mother dies early.", "Mo hemmed; Mo touch hard or Mo with hard; Mo seen hard; Ve touch 2 hard");
w("4.134", "mother", "death-[mother] The mother dies early.", "2 hard in 7 from Mo | 2 hard in 7 from Ve");
w("4.134", "mother", "death-[mother] The mother dies soon.", "Sa in 4; Sa seen hard; Sa unseen soft");
w("4.135", "mother", "death-[mother] The mother dies, but after a long time.", "Sa in 4; Sa seen soft");
w("4.135", "mother", "death-[mother] The mother dies early.", "Sa in 4; Sa hardSign; Sa with hard");
w("4.139", "character", "conduct- Deceit in the heart.", "H4 with hard; L4 seen hard or H4 hemmed");
w("4.140", "character", "conduct- Deceit in the heart.", "H4 with 2 hard; H4 untouch soft or L4 with 2 hard; L4 untouch soft");
w("4.141", "character", "conduct- Deceitful.", "L10 in 4; L10 hard; L10 seen hard or L8 in 4; L8 with hard");
w("4.142", "character", "conduct~ Deceitful for a moment, and honest after.", "L4 in 4; Mo in 4; thin or Mo in 4; thin; Mo with L4");
w("4.143", "character", "+ Free of deceit.", "H4 with soft; H4 of soft", so((k) => k.in(4).some((g) => k.soft(g) && (k.strong(g) || k.befriended(g))), (k) => `${k.names(k.in(4).filter((g) => k.soft(g)))}, well placed in house 4`));
w("4.144", "character", "+ A clean heart and a calm nature.", "L4 able; L4 untouch hard or L4 Gopura; L4 kind60");
w("4.145", "character", "+ Free of deceit.", "L1 in 4; L1 soft or L1 touch soft; L1 Paravata");
w("4.146", "character", "+ A clean heart.", "Ju Ve in 1");
w("4.146", "character", "conduct- A crooked heart.", "H4 with hard; L4 with hard");
w("4.147", "character", "conduct- Clean without, deceitful within.", "Ra in 4; Ra seen hard or H4 with 3 hard");
w("4.148", "mother", "+ Loved by the mother.", "L1 L4 seen soft", so((k) => k.lord(1) !== k.lord(4) && k.bond(k.lord(1), k.lord(4)) > 0 && k.bond(k.lord(4), k.lord(1)) > 0, (k) => `${k.name(k.lord(1))} and ${k.name(k.lord(4))} are friends in this chart`));
w("4.149", "mother", "+ Loved by the mother.", "L4 in angle; L4 seen L1; L4 touch soft");
w("4.150", "mother", "- At odds with the mother.", "L4 with hard; L4 seen hard", so((k) => k.lord(1) !== k.lord(4) && k.bond(k.lord(4), k.lord(1)) < 0, (k) => `${k.name(k.lord(4))} is a foe of ${k.name(k.lord(1))} in this chart`));
w("4.151", "mother", "- At odds with the mother.", "L4 in 8 from L1 | L4 in 8");
// Vehicles and rank
w("4.152", "wealth home", "+ Vehicles and the like.", "L4 able; H4 with soft; H4 touch 2 soft or L4 able; H4 with soft; L4 seen soft");
w("4.153", "wealth home", "+ Gold, cloth, ornaments and vehicles.", "Ve in 4 | L4 with Ve");
w("4.153", "wealth home", "+ Gains horses.", "L4 with Mo; L4 in 1; L1 in 1 or L4 with Mo L1");
w("4.154", "wealth home", "+ Is carried in a litter.", "L4 with Ve; L4 in 1");
w("4.154", "wealth home", "+ Rides in a carriage with horses.", "L4 with Ve Ju; L4 in 1 or L4 with Ve; L4 in 1; L4 seen Ju");
w("4.155", "wealth home", "+ Has vehicles of three kinds.", "L4 in 1; L4 with Mo Ju Ve or L4 in 1; L4 with Ju Ve; L4 lit");
w("4.156", "work fame", "+ Reaches a throne.", "L9 L1 L4 in 10; L9 L1 L4 lit or L10 in 1; L9 L4 in 10 1; L9 L4 lit; L1 in 10 1");
w("4.157", "wealth home", "+ Much land, ornaments, money and vehicles.", "L4 in 9; Ve Ju in 4 or L4 with Ve Ju; L9 in kt or Ve Ju in 4; L9 in kt");
w("4.158", "wealth home", "+ Land, money and vehicles by the ruler's favour.", "L4 with L9; L4 seen Ju; L4 strong or L4 with L9; L4 touch Ju; L4 in 4 5 9 1; L4 able");
w("4.159", "wealth fortune", "+ Vehicles and every good fortune.", "L4 with L9; L4 able/ranked", "L4 in 4 10 | H4 seen L4");
w("4.161", "work wealth", "+ A large following, land, ornaments and vehicles.", "L4 with soft; L4 with L9");
w("4.162", "wealth fame", "+ Famous, with vehicles beyond number.", "L1 in 11 from L9; L4 in 9 or L4 in 9; L1 in 4 11");
w("4.163", "wealth", "+ Many vehicles and much money.", "L4 in angle; h:L4 in 1");
w("4.163", "wealth", "+ Many vehicles.", "L10 in 1; h:L10 in 10");
w("4.164", "work wealth", "+ Master of arms, horses and treasure.", "L4 in 4; L4 with soft");
w("4.164", "work fame", "+ The equal of a ruler.", "L10 in 11; L10 able; Me in 11 or L10 in 11; L10 able; L10 ranked");
w("4.165", "work wealth", "+ Rank, money, comfort, ornaments and vehicles.", "L4 with Ma Ju or L4 same Ma/Ju; Ma with Ju");
w("4.166", "work fame", "+ Reaches a throne.", or("H1 with soft; H9 with soft; L2 exalted", "H9 seen soft; L2 in angle; L2 with soft; L2 exalted/own"));
w("4.167", "work fame", "+ Reaches a throne.", "2 soft in angle; all fierce in 3 6 11");
w("4.168", "home travel", "~ Leaves the father's house and builds abroad.", "L4 in 12");
w("4.168", "home", "+ Makes a house by personal effort.", "L4 in 8");
w("4.169", "wealth home", "+ Owner of vehicles.", "L2 in 1; L10 in 2", so((k) => k.in(4).some((g) => k.exalted(g)), (k) => `${k.names(k.in(4).filter((g) => k.exalted(g)))}, exalted, in house 4`));
w("4.170", "wealth home", "+ Owner of vehicles.", "L1 in angle from L4; L9 in angle from L1; L4 in angle from L9; L1 able");
w("4.171", "wealth home", "+ Has vehicles.", "L4 able; L4 seen L9/L10/L11; L4 Gopura");
w("4.172", "wealth home", "+ Has a great many vehicles.", "L9 deep; L9 in angle", so((k) => SEVEN.filter((g) => k.exalted(g)).length > 1, (k) => `${k.names(SEVEN.filter((g) => k.exalted(g)))} are exalted`));
w("4.173", "wealth home", "+ Owner of vehicles.", "L12 exalted; L12 with L2; L12 seen L9");
w("4.174", "wealth home", "+ Many vehicles and much land.", "L10 in 4; L10 with L11/L9");
w("4.175", "wealth home", "+ Owner of vehicles.", "H10 seen L1/L9", so((k) => k.in(10).some((g) => k.exalted(g)), (k) => `${k.names(k.in(10).filter((g) => k.exalted(g)))}, exalted, in house 10`));
w("4.176", "wealth home", "+ Many vehicles and much land.", "L10 L4 Gopura; L4 seen L1 or L10 L4 Gopura; L10 seen L1");
w("4.177", "wealth home", "+ Vehicles in plenty.", "L9 L10 L11 in 4 11 3");
w("4.178", "wealth home", "+ Has three vehicles.", "L4 exalted; h:L4 in kt; H12 lone any");
w("4.179", "wealth home", "+ Vehicles, with music going before.", "Ve deep; L10 in 4 or Ve deep; L10 own");
w("4.180", "wealth home", "+ Vehicles, with conches and drums going before.", "L9 with soft; L10 in angle; L10 exalted or L9 in 4; L10 exalted; L10 in kt");
w("4.181", "wealth home", "+ Travels with drums going before.", "L10 with Sa; L10 in angle; L10 with soft or L10 same Sa; L10 in angle; L10 with soft");
w("4.184", "home self", "+ Happiness, vehicles and other gains.", "H4 with soft; L4 in kt; L9 deep or H4 with soft; L4 exalted; L9 exalted");
w("4.185", "wealth home", "+ Gains many vehicles and the like.", "L10 in 4; L11 with L4; H1 seen soft");
w("4.186", "work fame", "+ Goes with drums, horns and conches.", "L10 in 4; L10 with soft; L4 able");

// ================================================================ 5. the fifth house: children, understanding, the heart
// The verses on a first child's sex and on counting children (5.54 to 5.57) are left out.
const CHILD = "+ Children are born.", LOST = "loss-[children] Children are lost.", LINE = "loss-[children] The family line comes to an end.";
w("5.3", "wealth father", "+ Gets the father's wealth.", "Su in 4");
w("5.3", "mother", "death-[mother] The mother dies.", "Mo in 5");
w("5.3", "children", CHILD, "H5 with soft; H5 seen soft");
w("5.4", "children", CHILD, "L5 in 5; L5 touch soft or Ju in 5; Ju touch soft");
w("5.5", "children", CHILD, "H5 with Su/Ma/Sa; L5 able; Ju able");
w("5.6", "children", CHILD, "L5 same Ju; Ju able | Ju touch L1; Ju lit");
w("5.7", "children", CHILD, "Ju ranked; L5 ranked | L5 seen soft; L5 lit");
w("5.8", "children", CHILD, "L2 in 5; L2 able; L2 touch Ju");
w("5.9", "children", CHILD, "L1 bound L5");
w("5.10", "children", CHILD, "L1 L5 in angle; L1 with soft | L5 with soft; L2 able");
w("5.11", "children", CHILD, "n:L5 touch soft; n:L5 lit");
w("5.12", "children", CHILD, "L1 in 7; L9 in 7; L2 in 1");
w("5.13", "children", CHILD, "n:L7 seen L1/L2/L9; n:L7 touch 2 seven; n:L7 lit");
w("5.14", "children", LOST, "H5 hemmed; L5 hemmed or H5 hemmed; L5 with hard; Ju with hard");
w("5.15", "children", LOST, "n:L9 n:L5 n:L7 with hard");
w("5.16", "children", LOST, "L5 cruel60; L5 fallen/combust; L5 seen hard | L5 in bad");
w("5.18", "children", LOST, "L5 in bad; L5 cruel60 | L5 seen hard");
w("5.19", "children", CHILD, "L5 in 5; L5 kind60 or L5 Gopura");
w("5.20", "children", CHILD, "n:L5 in 1; n:Ju in angle or n:L1 in 5; n:Ju in angle");
w("5.21", "children", CHILD, "L5 L9 Gopura; L1 seen soft");
w("5.23", "children", LINE, "Mo in 10; Ve in 7; H4 with hard");
w("5.24", "children", LINE, "hard in 12; hard in 5; hard in 8");
w("5.24", "children", LINE, "Mo Ju in 1; H7 with Ma/Sa");
w("5.25", "children", LINE, "all fierce in 4");
w("5.25", "children", LINE, "hard in 1; hard in 12; hard in 5; hard in 8");
w("5.26", "children", LINE, "hard in 8; hard in 1; hard in 12; Mo in 5");
w("5.26", "children", LINE, "Me Ve in 7; H4 with hard; Ju in 5");
w("5.27", "children", LINE, "2 hard in 8 from Mo");
w("5.27", "children", LINE, "H1 with hard; Mo in 4; L1 in 5; L5 unable");
w("5.28", "children", LINE, "Mo in 1; thin; Ju of Sa; Ju combust");
w("5.29", "children", "loss-[children] The joy of a child is lost early.", "all fierce in trine | H1 with hard; H5 with hard; H9 with hard");
w("5.29", "children", "loss-[children] The joy of a child is lost early.", "Me in 5; Me with hard | H1 with hard | H4 with hard", "H5 unseen soft; Me hard");
w("5.30", "children", "loss-[children] No joy from children.", "H5 with 2 hard; H5 untouch soft");
w("5.30", "children", "loss-[children] No joy from children.", "Ma in 1; Sa in 8; H5 unseen soft | Su in 5", "H5 unseen soft");
w("5.31", "children", "+ Children come in time.", "H5 with 2 hard; H5 seen soft");
w("5.31", "children", "~ A child is born late in life.", "Sa in 1; Ju in 8; Ma in 12");
w("5.32", "mind character", "+ Intelligent and just.", "L5 soft; L5 seen soft | L5 softSign");
w("5.33", "mind", "+ A sharp mind.", "H5 touch L5; H5 cradled", so((k) => k.in(5).some((g) => k.exalted(g)), (k) => `${k.names(k.in(5).filter((g) => k.exalted(g)))}, exalted, in house 5`));
w("5.34", "mind", "+ A sharp mind.", "Me able; L5 seen soft; H5 with soft");
w("5.35", "mind", "+ A sharp mind.", "n:L5 seen soft; n:L5 ranked");
w("5.36", "mind", "+ A sharp mind.", "n:Me in kt; n:Me seen L5");
w("5.37", "mind learning", "+ Skilled in the ways of thought.", "H5 with soft; H5 cradled; Ju in kt");
w("5.38", "mind", "+ Intelligent.", "L5 soft; Ju in 5; H5 cradled | H5 touch 2 soft");
w("5.39", "mind learning", "+ Quick to grasp things.", "L5 in angle; L5 with soft", so((k) => k.strong(k.lord(5)) || k.with(k.lord(5)).some((g) => k.exalted(g)), (k) => `${k.name(k.lord(5))} is exalted, at home or joined by an exalted planet`));
w("5.40", "mind learning", "+ Keeps in mind what is learnt.", "L5 Me kind60; L5 touch soft; Me touch soft or L5 same Me; Me kind60; Me touch soft");
w("5.41", "mind learning", "+ Keeps in mind what is learnt.", "L5 Gopura; Me ranked");
w("5.42", "mind", "+ Reads the minds of others, and is wise.", "h:Me in kt; h:Me seen Me/L5");
w("5.43", "mind", "+ Reads the minds of others.", "d3:L5 soft; d3:L5 in kt; d3:L5 seen soft; d3:L5 with L5/Me");
w("5.44", "mind", "- Understanding is ruined.", "H5 with hard; L5 with hard | L5 cruel60; L5 unseen soft");
w("5.45", "mind", "- Understanding is ruined.", "L5 unable; L5 seen hard; L5 cruel60");
w("5.46", "mind", "- A dull mind.", "Sa in 5; L1 seen Sa; L5 with hard");
w("5.47", "mind", "- Often forgets.", "H5 with Sa Ra or H5 with Sa/Ra; H5 mandi", "H5 untouch soft; L5 touch hard");
w("5.48", "mind", "~ Understands, but forgets.", "Me with soft; L5 with hard | L5 cruel60; L5 touch hard");
w("5.49", "mind learning", "+ Gives understanding to all.", "Me in 5; Me touch Ju/Ve or L5 same Me; Me touch Ju Ve");
w("5.50", "mind learning", "+ Able to argue both sides of a question.", "L5 Gopura");
w("5.51", "work mind", "+ Minister of a ruler, and generous.", "h:Me seen L1; Ju able or h:Ju seen L1; Ju able");
w("5.52", "work mind", "+ A minister who sees what is to come.", "L5 with Me/Ju; L5 in kt; L5 ranked");
w("5.53", "mind learning", "+ Knows past, present and future.", "Ve touch Me; Ve navSoft; Ju navOwn; Ju kind60");
w("5.58", "children", "+ Friendship between parent and child.", (k) => { const a = k.lord(1), b = k.lord(5); return a !== b && k.bond(a, b) > 0 && k.bond(b, a) > 0 ? yes([a, b], `${k.name(a)} and ${k.name(b)}, lords of the first and fifth, are friends in this chart`) : null; });
w("5.59", "children", "+ A child who serves the parents.", "L1 seen L5; L5 seen L1 or L1 swap L5");
w("5.59", "children", "+ A child who serves the parents.", "L1 navof Mo", (k) => { const a = k.lord(1), b = k.lord(5); return a !== b && LORDS[k.nav(a)] === b && LORDS[k.nav(b)] === a ? yes([a, b], `${k.name(a)} and ${k.name(b)} are in each other's navamsas`) : null; });
w("5.60", "children", "+ A child who obeys.", "H1 seen L5 | L5 in 1 | L1 in 5");
w("5.61", "father", "conduct-[father character] Always speaks ill of the father.", "L5 in bad; L5 seen L1; L5 touch Ma/Ra");
w("5.62", "character", "+ Feeds others.", "Ju Ve in 5; H5 with Su or Ju Ve in 5; H5 of Ju Ve Su");
w("5.63", "character", "+ Feeds others.", "L3 in 3; L5 in 4; L5 with soft | L5 exalted");
w("5.64", "character", "+ Always giving food to others.", "L5 softSign; L5 with soft; L3 with soft");
w("5.65", "health", "illness- Disease of the heart.", "H5 with hard; L5 with hard; H5 hemmed or H5 with hard; L5 with hard; H5 seen hard; H5 untouch soft");
w("5.66", "health", "illness- Pain at the heart.", "n:L5 cruel60; n:L5 seen hard");
w("5.67", "health", "illness- Disease of the heart.", "L5 in 8; L5 with L8 | L5 unable");

// ---------------------------------------------------------------- 5, second part: the sixth house. The print begins its numbers again at 1; they are given here as 5.2.1 and on.
w("5.2.2", "health", "illness- Sores on the body.", "L6 with hard; L6 in 1 8");
for (const [g, limb] of [["Su", "the head"], ["Mo", "the face"], ["Ma", "the neck"], ["Me", "the navel"], ["Ju", "the nose"], ["Ve", "the eyes"], ["Sa", "the feet"]] as [Graha, string][]) w("5.2.4", "health", `illness- A sore on ${limb}.`, `L6 in 1 8; L6 with hard; L6 same ${g} | L6 with ${g}`);
w("5.2.5", "health", "illness- Disease of the bowel's end.", "L1 with Mo/Me/Ma; Ma Mo in 4 12; L1 in 4 12 or L1 Ma Mo Me in 4 12 or H6 seen L1 Ma Mo Me");
w("5.2.6", "health", "illness- White leprosy.", "L1 with Mo Me; L1 with Ra/Ke; L1 unseen soft or L1 same Mo/Me; Mo with Me; Mo with Ra/Ke; Mo unseen soft");
w("5.2.8", "health", "illness- Red leprosy.", "L1 with Mo Me; L1 with Ma/Su or L1 same Mo/Me; Mo with Me; Mo with Ma");
w("5.2.8", "health", "illness- Black leprosy.", "L1 with Mo Me; L1 with Sa or L1 same Mo/Me; Mo with Me; Mo with Sa");
for (const [g, v, text] of [["Su", "9", "illness- Fever."], ["Mo", "9", "illness- Swellings from water."], ["Ma", "9", "illness- Wounds in war, boils and the like."], ["Me", "10", "illness- Diseases of bile."], ["Ju", "10", "+ Free of disease."], ["Ve", "10", "- Trouble through the partner."], ["Sa", "10", "illness- Diseases of wind, and trouble from low people."], ["Ra", "11", "- Trouble from snakes, thieves and fire, and mishaps from fear."], ["Ke", "11", "- Trouble from snakes, thieves and fire, and mishaps from fear."]] as [Graha, string, string][])
  w(`5.2.${v}`, "health", text, `L1 L6 with ${g}`);
w("5.2.13", "rivals", "loss- Prison.", "L6 with L1; L1 with Sa; L1 in kt or L1 same Sa; Sa with L6; Sa in kt");
w("5.2.13", "rivals", "loss- Prison in chains.", "L6 with L1; L1 with Ra/Ke; L1 in kt");
w("5.2.16", "health", "illness- A limb is cut.", "Ra Sa Me in 10");
w("5.2.17", "longevity", "death- The head is cut off.", "Su touch Ve/Ju; Sa with Ra; Sa cruel60 | Su cruel60; Su with Sa | Su seen Sa");
w("5.2.18", "health", "illness- A hand and a foot are cut.", "Sa in 1; Ra in 7; Ve in 10; Mo waning or Sa in 1; Ve in 10; Mo in 7; Mo waning");
w("5.2.19", "health", "illness- The belly is cut open.", "Ma in 1 | H1 of Ma | As navof Ma", "Su with Mo; Su with Ra; Me combust | Me with Ra");
w("5.2.20", "health", "illness- The belly is cut with a weapon.", "Sa in 1; H1 unseen soft; Su with Ra; Mo waning | thin");
w("5.2.21", "longevity", "death- The head is cut off.", "Mo with Ra; thin; Mo touch Sa");
w("5.2.21", "self", "~ Very short of stature.", "Sa in 1; Me own or Sa in 3 4; Sa with Me");
w("5.2.22", "longevity", "death- A bad death.", "Mo in bad; Mo seen L1; Mo with Sa/Ra or Mo in bad; Mo seen L1; Mo mandi");
w("5.2.23", "longevity", "death- A bad death.", "Mo fallen/foe/combust; Mo touch hard; Mo cruel60");
w("5.2.24", "longevity", "death- Dies by a noose or by disease.", (k) => { const g = k.lord(8), s = `${k.sign(g)}.${k.third(g)}`; return ["3.2", "7.1", "11.3", "7.2"].includes(s) ? yes([g], `${k.name(g)}, lord of the eighth, is in the ${s === "7.2" ? "noose" : "serpent"} third of ${k.signName(k.sign(g))}`) : null; });
w("5.2.25", "longevity", "death- Dies by a noose.", "d3:L8 with Sa Ra or d3:L8 with Sa/Ra; d3:L8 mandi or d3:L8 with Ke; d3:L8 with Sa");
w("5.2.26", "longevity", "death- Dies in a fight.", "L6 L8 with L3 | Mo with L3; L3 with Sa/Ra; L3 cruel60 | Mo cruel60");
w("5.2.27", "longevity", "death- Dies in a fight.", "d3:L8 with Sa; d3:L8 touch Ma or d3:L8 same Sa; Sa touch Ma; Sa of Ma or d3:L8 same Sa; Sa touch Ma; Sa navof Ma");
w("5.2.28", "longevity", "death- Dies in a fight.", "Su seen Ma; Ma seen Su or Su swap Ma");
w("5.2.28", "longevity", "death- Dies in a fight.", "Su navof Ma; Ma navof Su");
w("5.2.29", "longevity", "death- Sudden death.", "H8 with 2 hard", so((k) => k.in(8).some((g) => k.hard(g) && (k.host(g) === "Ma" || LORDS[k.nav(g)] === "Ma")), () => "a hard planet there is in a sign or part of Mars"));
w("5.2.31", "longevity", "death- Sudden death.", "Sa Su touch L8; Ra with L8 | Ra with Su | Ra with Sa");
for (const [g, v, text] of [["Su", "32", "Sores at the navel from bile."], ["Mo", "33", "Diseases of wind."], ["Ma", "33", "Diseases of blood and bile."], ["Me", "34", "Diseases of phlegm and wind."], ["Ju", "34", "Abscesses."], ["Ve", "34", "Urinary disease and loose bowels."], ["Sa", "35", "Swellings in the belly."]] as [Graha, string, string][])
  w(`5.2.${v}`, "health", `illness- ${text}`, `${g} in 6; H6 touch hard; L6 touch hard`);
w("5.2.35", "mind health", "illness- Troubled by spirits.", "H6 with nodes; L6 touch hard");
w("5.2.37", "health", "illness- Wasting disease.", "Ma Me in 6; H6 seen Ve/Mo or Ma Me in 6; Ma cruel60");
w("5.2.38", "health", "illness- Ill for a long time.", "Sa Ma in 6; L1 unable or Sa Ma in 6; H6 seen Su or Sa Ma in 6; Ra in 6");
w("5.2.39", "health", "illness- Breathing trouble, cough and wasting.", "Sa in 6; H6 mandi; H6 untouch soft or Sa in 6; H6 seen Su/Ma; H6 untouch soft");
w("5.2.40", "health", "illness- Urinary disease.", "Mo in 6; Mo wetsign; L6 seen Me | Mo seen Me | L6 wetsign");
w("5.2.41", "health", "illness- Catarrh of the nose.", "Mo in 6; Sa in 8; H12 with hard; L1 navHard");
w("5.2.42", "health", "illness- Disease of the head and face, or abscesses.", "L6 unable; Ma in 10");
w("5.2.44", "rivals", "- Trouble from enemies.", "L6 in angle; L6 seen hard or H6 with 2 hard; L6 lit");
w("5.2.45", "rivals", "- Trouble from enemies.", "L1 in 6; L6 in 10; L6 with Sa/Ra or L1 in 6; L6 in 10; L6 mandi");
w("5.2.46", "rivals", "- Trouble from enemies.", "L6 seen hard; L6 unable; L6 hemmed | L6 with hard");
w("5.2.47", "rivals", "+ Enemies are destroyed.", "L6 in bad; L6 unable; L1 able");
w("5.2.48", "rivals", "+ Makes friends of enemies.", "L6 touch soft; L6 with soft; L6 softSign | L6 seen soft");
w("5.2.49", "rivals", "+ Makes friends of enemies.", "L1 beats L6; L6 with soft; L6 seen soft");
w("5.2.50", "rivals family", "- Trouble from kinsmen.", "L1 in 8; L1 seen L6 or L1 L6 in 1");
w("5.2.51", "rivals family", "- Trouble from kinsmen.", "Ju/Ve in 1; L6 in 1; H1 touch Sa/Ma/Ra");
w("5.2.52", "family", "+ Lives among kinsmen.", "L1 with soft; H6 with soft; Me in kt | Ju in kt | Ve in kt");
w("5.2.53", "family", "+ Has many kinsmen.", "L6 same Ju; Ju kind60 | Ju with soft; Ju lit or L6 with Ju; L6 kind60");
w("5.2.54", "family", "loss-[family] Kinsmen are lost.", "L6 with hard; L6 untouch soft; L6 cruel60 | L6 unable");
w("5.2.55", "family fame", "+ Rises above the kinsmen.", "L1 ranked; L1 seen soft; L6 unable");
w("5.2.56", "rivals", "- Trouble from thieves and fire.", "L9 in 6; L9 seen L6 | L9 with L6; L6 with Sa/Ma | L6 same Sa/Ma");
w("5.2.57", "family character", "+ Helps the kinsmen.", "L6 ranked; L6 touch Su; L1 able");
w("5.2.58", "health", "~ Fond of relishes.", "Me in 6; L6 with soft | H6 hemmed");
w("5.2.60", "health", "~ Fond of sweet food.", "L6 same Ju/Ve; L6 ranked");
w("5.2.61", "health", "~ Fond of sweet food.", "Ve in 6; Ve with soft | Ve navSoft; Ve able");
w("5.2.62", "health", "~ Fond of sour food.", "Ve Me in 6");
w("5.2.63", "health", "~ Fond of sour food.", "Ve in 6; Ve seen Ma/Su or Ma in 6; Ma with Ve");

// ================================================================ 6. the seventh house: marriage, and what is eaten
// Left out: the verses on a partner's body, chastity and rank by birth, on a child's parentage and on acts of love (6.8, 6.46, 6.48, 6.50, 6.52, 6.54, 6.56, 6.58, 6.68 to 6.72, 6.79 to 6.104, 6.112).
const AGAIN = "~ Marries more than once.", MANYP = "conduct~[marriage] Has many partners.", DRAWN = "conduct- Drawn to others' partners.", WIFE = "loss-[marriage] The partner is lost.", GOODP = "+ A good partner.", POORP = "- A poor partner.";
w("6.2", "marriage", GOODP, "L7 soft; L7 clear; L7 lit");
w("6.2", "marriage", "+ Devoted to the partner.", "Ju in 7");
for (const [g, v] of [["Me", "6.2"], ["Ma", "6.2"], ["Su", "6.3"]] as [Graha, string][]) w(v, "marriage character", DRAWN, `${g} in 7`);
w("6.4", "marriage character", DRAWN, "L1 L2 L7 L6 with hard; L1 same Ve | L2 same Ve | L7 same Ve | L6 same Ve | L1 with Ve or L6 with hard; L6 in 1");
w("6.5", "marriage character", DRAWN, "L1 L2 L6 with hard; L7 with hard | Sa in 7 or L7 in 2; L7 with hard");
w("6.6", "marriage character", DRAWN, "L7 with Ra/Ke; L7 seen hard or L10 L2 L7 in 10");
w("6.10", "marriage character", DRAWN, "Mo in 7; thin; Mo with hard");
w("6.10", "marriage character", DRAWN, "H1 with hard; L7 with hard; L7 unseen soft");
w("6.9", "marriage children", "loss~[marriage children] More than one marriage, and no child.", "L9 L7 in bad; L9 L7 lit");
w("6.11", "marriage", WIFE, "L5 in 7; L5 with hard; Ve unable");
w("6.12", "marriage", WIFE, "Ve fallen; Ve in 4 | Mo fallen; Mo in 4 | Mo fallen; Ve in 4");
w("6.13", "marriage", "~ One marriage.", "L7 in 7; L2 in 2");
w("6.15", "marriage", MANYP, "L7 exalted/retro; L7 ranked | L7 in 7 | L7 own");
w("6.16", "marriage", AGAIN, "L1 in 8 12; H7 with hard; H2 with hard");
w("6.17", "marriage", WIFE, "L7 with Sa Ma or L7 with Ra; L7 touch Sa/Ma or L7 cruel60; L7 with hard");
w("6.18", "marriage", AGAIN, "L7 with soft; L7 foe/fallen; H7 with hard");
w("6.19", "marriage", AGAIN, "Ve with hard; Ve seen hard or Ve fallen/navFallen; Ve touch hard");
w("6.21", "marriage", AGAIN, "H2 touch hard; L2 unable or H7 touch hard; L7 unable");
w("6.22", "marriage", AGAIN, "H7 with hard; H8 with hard; Ma in 12; H7 unseen L7");
w("6.23", "marriage", "~ Marries three times.", "H2 with 2 hard; L2 touch hard or H7 with 2 hard; L7 touch hard");
w("6.24", "marriage", "~ Marries three times.", "hard in 1; hard in 2; L7 fallen/combust/foe or H7 with hard; L7 fallen/combust/foe; hard in 1 2");
w("6.25", "marriage", AGAIN, "L1 fallen/combust/foe; L7 fallen/combust/foe or L7 cruel60; L7 fallen/combust/foe");
w("6.26", "marriage", AGAIN, "n:L7 fallen/combust/foe; n:L7 hemmed | n:L7 seen hard");
w("6.27", "marriage", WIFE, "H7 hemmed; L7 hemmed | L2 hemmed | Ve hemmed");
w("6.28", "marriage", MANYP, "Me in 10 from L1; Me able; Mo in 3 from L7");
w("6.29", "marriage", MANYP, "L2 L12 in 3; L2 seen Ju/L9; L12 seen Ju/L9");
w("6.30", "marriage", MANYP, "L7 in kt; L7 exalted/own | L7 in kt; L7 with L10");
w("6.31", "marriage", MANYP, "L11 bound L7; L11 L7 able or L11 L7 in trine; L11 L7 able");
w("6.32", "marriage", MANYP, "L9 in 7; L7 in 4; L4 in angle | L11 in angle");
for (const [v, n, ...x] of [["6.33", "a hundred", "n:n:L7 ranked; n:n:L7 able; n:n:L7 with soft"], ["6.34", "three hundred", "n:h:L2 Gopura; n:h:L2 able; n:h:L2 kind60"], ["6.35", "two hundred", "n:h:n:Ve Gopura; n:h:n:Ve in angle; n:h:n:Ve kind60"], ["6.36", "ten", "L7 Gopura; L10 in 7 | L10 L2 Gopura"]]) w(v, "marriage", `conduct~[marriage] Has many partners; the verse says ${n}.`, ...x);
w("6.37", "marriage", POORP, "L7 with hard; L7 cruel60 or H7 with hard; L7 with hard");
w("6.38", "marriage", POORP, "n:L7 hard; L7 cruel60; L7 touch hard");
w("6.39", "marriage", POORP, "L7 navFallen | L7 fallen; Ve navFallen | Ve fallen | Ve with hard; H7 unseen soft; L7 unseen soft");
w("6.40", "marriage", GOODP, "L7 with soft; L7 seen soft | L7 cradled");
w("6.41", "marriage", GOODP, "L7 softSign; L7 navSoft; Ve softSign; Ve navSoft; L10 able");
w("6.42", "marriage", GOODP, "Ve exalted/own/friendly/Gopura; Ve kind60");
w("6.43", "marriage", "+ A devoted partner.", "L7 touch Ju; L7 able or Ve touch Ju; Ve able");
w("6.44", "marriage", "+ A devoted partner, firm in duty.", "L7 same Su/Ve; L7 seen soft; L7 with Ju or L7 same Su/Ve; L7 seen soft; Ju in 7");
w("6.45", "marriage", "+ A devoted partner.", "L7 in angle; L7 seen soft; L7 navSoft; L7 softSign");
w("6.47", "marriage", "+ A devoted partner.", "L7 same Su; Su able; Su with soft or L7 same Su; Su softSign; Su seen soft");
w("6.49", "marriage", "+ A partner of good heart and good conduct.", "L7 same Mo; Mo touch soft; Mo softSign | Mo navSoft | Mo exalted/own");
w("6.51", "marriage", "+ A partner who keeps to the right way, though hard of speech.", "L7 same Ma; Ma friendly/own/exalted; Ma touch soft");
w("6.53", "marriage", "+ A partner with children and joy, firm in duty and in vows.", "L7 same Me; Me touch soft; Me lit");
w("6.53", "marriage", "+ A partner with children and joy, firm in duty and in vows.", "L7 same Ju; Ju lit; Ju touch soft | Ju clear");
w("6.55", "marriage", "+ A talkative partner, with children and good qualities.", "L7 same Ve; Ve able; Ve with soft | Ve navSoft | Ve kind60");
w("6.57", "marriage", "+ A partner who helps others, loves duty and is of good conduct.", "L7 same Sa; Sa seen Ju; Sa able | Sa with soft");
w("6.59", "marriage", "+ Marries young.", "L7 in 1 2 12; L1 in 1 2 12 or Ve in 6 7 8; L7 in 6 7 8; H7 with soft");
w("6.60", "marriage", "+ Marries young.", "H2 touch soft; H7 touch soft; L7 touch soft; L2 touch soft");
w("6.61", "marriage", "+ Marries young.", "L7 ranked; L2 able; L1 kind60");
w("6.62", "marriage fortune", "+ Fortune rises after marriage.", "Ve in 7 3 6 11 10; Ve able; Ve seen soft | Ve with soft");
w("6.62", "marriage fortune", "+ Fortune rises after marriage.", "L1 in 2 10; L1 touch soft; L1 able");
w("6.63", "marriage fortune", "loss-[fortune] Fortune falls after marriage.", "Ve L7 in bad; L2 in bad | L1 in bad or L7 in bad; Ve fallen/combust; L7 with hard");
w("6.64", "marriage fortune", "~ Fortune falls and then rises again.", "Ve cruel60; Ve with soft; Ve seen soft");
w("6.65", "marriage fortune", "~ Fortune comes long after marriage.", "L7 in trine; L7 with hard or Ve with hard; Ve in 2 10");
w("6.66", "marriage", "~ Marries late.", "hard in 10; hard in 2; L7 touch hard | hard in 7; L7 touch hard; hard in 9");
w("6.73", "marriage", "- The partner's family are unfriendly.", (k) => { const a = k.lord(1), b = k.lord(7); return k.bond(a, b) < 0 ? yes([a, b], `${k.name(a)}, lord of the first, holds ${k.name(b)}, lord of the seventh, as a foe`) : null; });
w("6.73", "marriage", "+ The partner's family are friends.", (k) => { const a = k.lord(1), b = k.lord(7); return k.bond(a, b) > 0 ? yes([a, b], `${k.name(a)}, lord of the first, holds ${k.name(b)}, lord of the seventh, as a friend`) : null; });
w("6.76", "marriage", "+ A handsome partner of good qualities.", "L7 seen Ju Ve or Ve seen Ju; L7 touch Ju/Ve; L7 clear");
// What is eaten
w("6.105", "self", "+ Eats lentils, curds and ghee.", "L7 same Me; Me seen Ju; Me lit");
w("6.106", "self", "+ Eats lentils, curds and ghee.", "L7 same Ju; Ju navSoft; Ju lit; Ju touch soft");
w("6.107", "self", "+ Eats lentils, curds and ghee.", "Ma in 7; H7 seen Mo; full | Mo able; H7 unseen Su/Sa");
w("6.108", "self", "~ Eats curds and lentils only now and then.", "L7 same Su/Ma; L7 seen soft | L7 in 2");
w("6.109", "self", "- Goes without ghee and lentils.", "H7 with hard; L7 with hard | L7 cruel60");
w("6.110", "self", "+ Drinks milk.", "L7 same Mo/Ju; L7 wetsign | L7 nav Cn Cp Aq Pi; L7 touch Mo/Ve | L7 able");
w("6.111", "self", "+ Drinks milk sweetened with molasses.", "n:L7 seen soft; L7 navSoft; n:L7 lit");

// ================================================================ 7. the eighth house: length and end of life, humiliation; the ninth: duty, father, fortune, gifts, teacher
const LONG = "death+[longevity] Lives long.", SHORT = "death-[longevity] A short life.", FULL = "death+[longevity] Lives the full span.", MID = "death~[longevity] A life of middle length.";
w("7.2", "longevity", SHORT, "L8 in 6 12; L8 with hard or L8 in 6 12; L1 with L8; L1 unable");
w("7.3", "longevity", LONG, "L8 own");
w("7.3", "longevity", LONG, "L8 exalted/friendly; L8 touch soft");
w("7.4", "longevity", LONG, "L6 L12 in 1; L6 L12 seen soft or L1 with L8; L1 in 6 12; L1 seen soft");
w("7.5", "longevity", LONG, "L10 L1 L8 in angle | L10 exalted");
w("7.6", "longevity", LONG, "L10 L1 L8 in kt 11; L10 L1 L8 unseen Sa");
w("7.7", "longevity", LONG, "L1 in angle; L1 with Ju/Ve | L1 seen Ju/Ve");
w("7.8", "longevity", FULL, "H4 with soft; H8 with soft; L1 with soft; L1 seen Ju or H1 with soft; H4 with soft; L1 with soft; L1 seen Ju");
w("7.9", "longevity", FULL, "all fierce in 3 6 11; all kind in kt; L1 able");
w("7.10", "longevity", FULL, "all kind in 6 7 8; all fierce in 3 6 11 or 2 soft in 6 7 8; no hard in 6 7 8; all fierce in 3 6 11");
w("7.11", "longevity", LONG, "L8 in 1; L8 seen Ju/Ve or L8 in 1; L1 in angle");
w("7.12", "longevity", LONG, "no hard in 8", (k) => { const g = SEVEN.filter((x) => k.exalted(x)), n = k.in(8).length + g.length; return g.length > 2 || (g.length > 0 && n > 2 && g.includes(k.lord(8))) ? yes(g, `${k.names(g)} exalted, with the lord of the eighth among them or three in all`) : null; });
w("7.13", "longevity", LONG, "L1 able", (k) => { const g = k.in(8).filter((x) => k.exalted(x) || k.own(x) || k.befriended(x)); return g.length > 1 ? yes(g, `${k.names(g)}, well placed, in house 8`) : null; });
w("7.14", "longevity", FULL, "all kind in kt", (k) => { const g = (["Su", "Ma", "Sa"] as Graha[]).filter((x) => k.h(x) in { 1: 1, 4: 1, 5: 1, 7: 1, 9: 1, 10: 1 }); return g.length > 1 && g.some((x) => k.strong(x)) ? yes(g, `${k.names(g)} in angles or trines, strong`) : null; });
w("7.15", "longevity children", "death-[longevity children] A short life, or no child.", "hard in 6; hard in 8; hard in 12; L1 unable or 3 hard in 6 8 12; L1 unable; L1 untouch soft");
w("7.17", "longevity", SHORT, "2 hard in angle; no soft in angle; L1 unable");
w("7.18", "longevity", SHORT, "hard in 12; hard in 2; H12 H2 unseen soft; H12 H2 lone soft");
for (const [n, text] of [[1, LONG], [0, MID], [-1, SHORT]] as [number, string][])
  w(n ? "7.20" : "7.21", "longevity", text, (k) => { const l = k.lord(1); return l !== "Su" && k.friend("Su", l) === n ? yes([l, "Su"], `${k.name(l)}, lord of the first, is ${["a foe", "neutral", "a friend"][n + 1]} to the Sun`) : null; });
w("7.21", "longevity", MID, "L1 unable; Ju in kt; 2 hard in 6 8 12");
w("7.22", "longevity", MID, "soft in kt; Sa able; hard in 6 8; L1 lit");
w("7.23", "longevity", MID, "hard in kt; soft in kt; hard in 6 8; soft in 6 8");
w("7.26", "longevity", "death- Dies in battle, above all by a weapon.", "L8 L1 unable; L8 L1 with Ma/L6");
w("7.27", "longevity", "death- Killed by a weapon or by thieves.", "L8 L1 in 6; L8 L1 with Ra/Ke/Sa or L8 L1 with Sa; L8 L1 with Ra/Ke");
w("7.28", "longevity", "death- Death comes by a vehicle.", "L8 with L1 L4");
w("7.28", "longevity", "death- Death comes by indigestion.", "L1 with L8 Ju | L1 in 6; Ju in 6");
w("7.29", "longevity", "death- Death comes by indigestion.", "L1 with L4 Ju or L1 with L4 L2");
w("7.31", "longevity", "death- Dies by eating poison.", "L10 L1 with Sa | L10 L1 in bad; L10 L1 touch Sa; L10 L1 unable");
w("7.31", "longevity", "death- Dies by a noose.", "L10 L1 with Ra/Ke; L10 L1 in bad");
w("7.32", "health", "- In danger from wild animals.", "L6 same Sa; Sa with Ra/Ke or Sa in 6; Sa with Ra/Ke");
w("7.32", "health", "- In danger from elephants.", "L6 same Sa; Sa with Ju or Sa in 6; Sa with Ju");
w("7.32", "health", "- In danger from horses.", "L6 same Sa; Sa with Mo or Sa in 6; Sa with Mo; not Sa exalted/own");
w("7.33", "health", "- In danger from horned animals.", "L6 same Sa; Sa with Su or Sa in 6; Sa with Su; not Sa exalted/own");
w("7.33", "health", "- In danger from dogs.", "L6 same Sa; Sa with Ma or Sa in 6; Sa with Ma; not Sa exalted/own");
w("7.34", "mother father", "death-[mother father] In the period when these act, the mother dies with the father.", "L4 L9 L1 in kt");
w("7.35", "health mind", "illness- Falling sickness.", "Mo in 8; Mo with Ra; Mo unable");
w("7.35", "health mind", "illness- Trouble from spirits and from water.", "Mo in 8; Mo with Sa; Mo unable");
w("7.36", "health mind", "illness- Dies of falling sickness, or is troubled by spirits.", "Mo in 8; thin; Mo with Ma/Sa or Mo in bad; thin; Mo with Ma Sa");
w("7.37", "health", "illness- Fever that comes back on the fourth day.", "H8 with Ra/Ke; L8 with Ra/Ke | L8 cruel60; H8 with hard");
w("7.38", "father", "death-[father] The father dies by a ruler's anger, or loses money by it.", "Su fallen; Su seen hard or Su in 6 8; Su seen hard");
w("7.39", "family", "death-[family] The mother's brother dies.", "Ma in 9 10; Ma seen hard");
w("7.39", "children", "death-[children] A child dies.", "Ma in 9 10; Ma with Sa");
w("7.39", "mother", "death-[mother] The mother dies.", "Ma in 9 10; Mo with Ma");
w("7.40", "father", "death-[father] The father dies.", "Su in 9 10; Su touch hard; Su unseen soft");
w("7.40", "longevity", "death-[longevity] Dies in childhood.", "L1 with 2 hard; Mo with 2 hard");
w("7.42", "father", "death-[father] The father dies.", "Sa Ma in 9 11; Sa Ma with Ra or Sa Ma in 9 11; Sa Ma seen Ra or Sa with Ma; Sa in 9 11");
w("7.43", "longevity", "death-[longevity] Dies in childhood.", "Ma in 7 8; Ma seen hard");
w("7.43", "siblings", "death-[siblings] Brothers and sisters are lost.", "Ma in 3; Ma with hard | Ma seen hard");
w("7.44", "mother", "death-[mother] The mother dies.", "Mo in 7; Mo with hard; Mo seen hard");
w("7.44", "father", "death-[father] The father dies.", "Su in 7; Su touch hard; Su unseen soft");
w("7.44", "children", "death-[children] A child dies.", "Su in 7; Su with Ma/Sa");
w("7.45", "longevity siblings", "death-[longevity siblings] Dies in childhood, or a brother does.", "hard in 3; hard in 6; soft in 12 or hard in 4; hard in 8; H4 H8 untouch soft");
w("7.46", "longevity", "death-[longevity] Dies in childhood.", "Mo in 1; 2 hard in 12; H1 unseen soft or Mo in 1; hard in 12; H1 untouch soft; thin");
w("7.46", "children", "death-[children] A child dies.", "Su in 7; Mo in 1; H1 with hard");
w("7.47", "health", "illness- Blind.", "Su Mo in 12; Su Mo unseen soft or Su Mo in 12; Su Mo with hard");
w("7.47", "health", "illness- One eye is lost.", "Su in 12; Su untouch soft; Su touch hard or Mo in 12; Mo untouch soft; Mo touch hard");
w("7.48", "longevity", "death-[longevity] The body does not last.", "Su Mo in 12; L12 in 1");
w("7.50", "siblings", "- No joy from brothers and sisters.", "L3 in bad; Ma in bad");
w("7.51", "siblings", "+ Joy from brothers and sisters, as is wished.", "L3 Ma in kt");
w("7.51", "father", "death-[father] The father dies at night.", "L9 in 8; Su in 8 | Sa in 8");
w("7.52", "father", "death-[father] The father dies by day.", "L9 Su with L6 | L9 in 8; Su in 8; L6 in 8");
w("7.54", "father", "death~[father] The father is far away when he dies.", "L9 movable; L9 in 8");
w("7.54", "father", "death~[father] The father is near when he dies.", "L9 fixed/dual; L9 in 8");
w("7.56", "mother", "death-[mother] Grave danger to the mother.", "L9 able; Mo L1 L4 unable or L9 able; Mo L4 unable; L1 foe");
w("7.57", "health", "illness- Disease of the private parts.", "H8 with 2 hard; H8 unseen soft");
w("7.58", "self", "+ Happy.", "H8 with soft; H8 seen soft");
w("7.58", "self", "~ Eats coarse food.", "H8 touch hard; H8 untouch soft");
w("7.58", "self", "+ Eats fine food.", "H8 touch soft; H8 untouch hard");
w("7.59", "fame self", "- Meets with humiliation.", "L8 with hard; L8 seen hard; L8 hemmed or H8 with hard; H8 of hard; L8 touch hard");
w("7.60", "fame self", "+ Is not humbled.", "H8 touch soft; L8 touch soft; H8 untouch hard");
w("7.60", "longevity travel", "death~ Dies in a far country.", "H8 sign Ar Cn Li Cp; L8 movable or H8 sign Ar Cn Li Cp; Sa movable | Sa nav Ar Cn Li Cp; L8 movable");
w("7.61", "longevity home", "death~ Dies at home.", "H8 sign Ta Le Sc Aq; L8 fixed or H8 sign Ta Le Sc Aq; Sa fixed | Sa nav Ta Le Sc Aq; L8 fixed");
w("7.62", "longevity travel", "death~ Dies on the road.", "H8 sign Ge Vi Sg Pi; L8 dual or H8 sign Ge Vi Sg Pi; Sa dual | Sa nav Ge Vi Sg Pi; L8 dual");

// ---------------------------------------------------------------- 7, second part: the ninth house; the print begins again at 1, given here as 7.2.1 and on
// Left out: 7.2.3 to 7.2.5 (the teacher's wife); 7.2.21 to 7.2.26 need the father's own chart.
w("7.2.6", "character", "+ Firm and pure of mind in duty.", "L9 with soft; L9 ranked | L9 navSoft; not L9 cruel60");
w("7.2.7", "character work", "+ Put in charge of works of duty.", "L9 able; Ju/Ve exalted/own/navExalted/navOwn; Ju/Ve navSoft; Ju/Ve touch L9 or L9 able; Ju/Ve exalted; Ju/Ve navSoft or L9 able; Ju/Ve own; Ju/Ve navOwn");
w("7.2.8", "character", "+ Given to duty.", "L9 navof Ju Ve Me; L9 seen soft; L9 cradled | L9 with soft | L9 touch 2 soft");
w("7.2.9", "character", "conduct- Takes up duty for show.", "H9 with soft", (k) => { const g = k.in(9).filter((x) => k.soft(x) && (HARDS.includes(LORDS[k.nav(x)]) || cruel60(k, x))); return g.length ? yes(g, `${k.names(g)}, in house 9, in a hard part`) : null; });
w("7.2.10", "character", "+ A life of duty.", "L9 with soft; L9 navSoft; L9 seen soft or Ju with soft; L9 navSoft; Ju navSoft; Ju seen soft");
w("7.2.11", "character", "conduct- Sinful.", "H9 with hard; L9 with hard | L9 cruel60 | L9 hemmed");
w("7.2.12", "character", "conduct- Does very cruel things.", "H9 with Ra Sa or H9 with Ra/Sa; H9 mandi or H9 with Ra/Sa; L9 cruel60; L9 hardSign");
w("7.2.13", "father", "+ The father is happy.", "L9 soft; Su with soft | H9 with soft");
w("7.2.14", "father", "+ The father is happy.", "L9 ranked | Su ranked | L9 navExalted | Su navExalted | L9 navFriend", "L9 lit; L9 touch soft");
w("7.2.15", "father", "+ The father is happy.", "L9 cradled; L9 touch Ju/Ve or L9 with Ju Ve");
w("7.2.16", "father", "+ The father is happy.", "Su Gopura; Su unseen hard; Su touch L9 or Su Gopura; Su unseen hard; Su same L9");
w("7.2.17", "father", "- The father suffers.", "Su with hard; L9 with hard; Su seen hard | L9 seen hard or L9 hemmed; Su hemmed");
w("7.2.18", "father", "- The father suffers.", "L9 navHard; L9 navFallen | L9 cruel60; L9 with Sa/Ra/Ke or Su navFallen; Su with Sa/Ra/Ke or L9 navHard; L9 mandi");
w("7.2.19", "father", "- The father suffers.", "H9 with soft; L9 fallen/foe; L9 cruel60 or L9 soft; L9 fallen/foe; L9 cruel60");
w("7.2.20", "father", "- The father suffers.", "n:n:L9 fallen/foe/navFallen; n:n:L9 hard");
w("7.2.27", "fortune", "+ Among the best of people.", "L9 L1 in 3 9; L9 L1 able or L9 L1 exalted");
w("7.2.28", "fortune wealth", "+ Rich, with great good fortune.", "L9 in kt; L9 touch soft; L9 able; L9 ranked");
w("7.2.29", "fortune", "+ Very fortunate.", "L2 in 11; L11 in 9; L9 in 2; L9 touch L10 or L2 in 11; L11 in 9; L9 touch L10 or L11 in 9; L9 in 2; L9 touch L10");
w("7.2.30", "fortune siblings", "+ Fortune comes through a brother's money.", "L9 with L3; L9 touch soft | L9 navSoft");
w("7.2.31", "fortune children", "+ Fortune and money come through a child.", "L5 in 9; L5 touch L9 or Ju in 5; L9 in 5 or L5 swap L9");
w("7.2.32", "fortune family", "+ Shares the good fortune of kin.", "L4 in 9; L9 in 4 or L4 in 9; L4 with Me or L9 in 4; L9 with Me");
w("7.2.33", "fortune marriage", "+ Fortune comes through the partner.", "L7 in 9; L9 in 7 or L7 in 9; L7 with Ve or L9 in 7; L9 with Ve");
w("7.2.34", "fortune rivals", "+ Gains the fortune of enemies.", "L6 in 9; L9 in 6 or L6 in 9; L6 touch L9 or L9 in 6; L9 touch L6");
w("7.2.35", "fortune", "- No good fortune.", "L9 in 12; L9 foe/fallen/combust | L9 in 12; L9 cruel60; L9 touch hard");
w("7.2.36", "fortune", "- No good fortune.", "H9 with 2 hard; L9 unable or H9 with 2 hard; L1 unable");
w("7.2.37", "fortune character", "+ Steady, and gains good fortune again.", "H9 touch Ju/Ve; L9 touch Ju/Ve; L1 lit; L2 lit");
w("7.2.39", "fortune wealth", "+ Money, good fortune and comfort.", "L1 in 9; L9 in 1 or L1 in 9; L9 in 11 or L11 with L9; L9 in 1 11");
w("7.2.40", "release", "+ Given to prayer and meditation, and becomes absorbed in them.", "L1 in 9; L9 able; L9 touch Ju/Ve");
w("7.2.41", "release", "+ Given to prayer and meditation, and becomes absorbed in them.", "n:L10 able; n:L10 touch L9 or n:L10 able; n:L10 in 9");
w("7.2.42", "release", "+ Firmly fixed in the highest truth.", "L10 Devaloka; L10 touch Ju/Ve/Me or L9 Paravata; L9 touch Ju/Ve/Me");
const GIVER = "+ Gives great gifts.";
w("7.2.43", "character", "+ A giver of gifts.", "L9 exalted; L9 seen soft or L9 exalted; H9 with soft");
w("7.2.44", "character", GIVER, "L9 ranked; L9 seen Ju; L1 seen Ve | L1 seen Ju");
w("7.2.45", "character", GIVER, "H1 seen L9; L9 in kt or L1 seen L9; L9 in kt");
w("7.2.46", "character", GIVER, "L9 Simhasana; L9 seen L1/L10");
w("7.2.50", "character", GIVER, "L9 in 4; L10 in angle; L12 touch Ju");
w("7.2.51", "character", GIVER, "Me exalted; Me seen L9; L11 in angle or Me own; Me seen L9; L11 in angle");
w("7.2.52", "fortune wealth", "+ Is given gifts.", "L1 in 11; L10 able; L1 seen L10 | L10 touch L1");
w("7.2.53", "fortune wealth", "+ Is given gifts.", "L1 in 9; L1 with L10/L9 | L1 seen L9");
w("7.2.54", "fortune wealth", "+ Is given gifts.", "L9 seen L10; L9 in kt; L9 ranked | L9 exalted | L9 able");
w("7.2.55", "character learning", "+ Devoted to the teacher.", "H9 with Ju; H9 unseen hard or L9 touch Ju; L9 navSoft");
w("7.2.56", "character learning", "+ Devoted to the teacher.", "H9 with soft; H9 touch Ju; L9 kind60 | L9 touch soft");

// ================================================================ 8. the tenth house: work, sacrifice, command, fame; renunciation; the eleventh: gains; the twelfth: spending, the beds and the world after
w("8.2", "work", "- Work falls short.", "L10 unable; L10 with hard");
w("8.2", "work character", "+ Performs sacrifices.", "L10 Ju Me able");
w("8.3", "work character", "+ Performs a great sacrifice.", "L10 Ju Me able; L10 Ju Me seen soft");
w("8.3", "work", "- The work is ruined.", "Me Ju Ve in bad; Me Ju Ve touch hard or 2 kind in bad; Me Ju Ve untouch soft; hard in bad | Me Ju in bad; Me Ju seen hard");
w("8.4", "work", "- The work is ruined.", "Me Ju Ve in 8 or n:Me n:Ju n:Ve in 8 or h:Me h:Ju h:Ve in 8");
const GANGA = "+ Bathes in the Ganges, or in waters as holy.";
w("8.4", "release travel", GANGA, "H10 with Ra/Su");
w("8.5", "release", "+ Reaches release.", "H10 sign Pi; H10 with soft/Ma");
w("8.5", "release travel", GANGA, "Mo Ju in 10; Mo wetsign; full or Mo Ju in 10; Mo wetsign; Mo waxing");
w("8.6", "release travel", GANGA, "Ju in 10; Ju with Ve or Ju in angle; Ju exalted or Ju in 2; Ju with Ve");
w("8.7", "release travel", GANGA, "Me in 12 | L12 exalted or Mo in 3; Mo wetsign; Mo with soft");
w("8.8", "release travel", GANGA, "L9 in angle; L9 wetsign; L9 seen soft");
w("8.8", "work fame", "+ Builds walls, halls and gate towers.", "L10 same Me; Me with Ju/Ma or L10 with Me; Me with Ju/Ma");
w("8.9", "work fame", "+ Restores old temples and wells.", "Me in 10; Me with L10 or L10 same Me; Me in 10");
w("8.10", "work fame", "+ Makes wells, ponds and open ground for all.", "L10 Gopura or L10 kind60; L10 seen soft; L10 seen L9");
w("8.11", "work character", "+ Performs sacrifices.", "Me in 10; L10 in 9; L10 touch soft; L10 untouch hard");
w("8.12", "work character", "+ Performs sacrifices.", "L10 same Me; Me exalted/own | Me in 9; Me lone Ra Ke Sa Ma Su");
w("8.13", "work", "- The sacrifice is hindered.", "L10 exalted; L10 with hard or L10 fallen/foe; L10 with hard; L10 cruel60");
w("8.14", "work character", "+ Performs sacrifices.", "Me in 9 10; L10 exalted; L10 seen Me/soft or L10 own; L10 with Me; L10 seen soft");
w("8.15", "work", "+ Gives orders to others.", "L10 soft; L10 touch soft | L10 navSoft");
w("8.16", "work character", "~ Gives harsh orders.", "Su in 10 | H10 with Ma; L10 in angle");
w("8.17", "work character", "~ Gives harsh orders.", "L10 with Sa L8; L10 cruel60 | L10 in angle or L10 same Sa; L10 with L8; L10 cruel60 | L10 in angle");
w("8.18", "work character", "+ Gives mild orders.", "L10 in angle; L10 touch soft; L10 kind60 | L10 navSoft");
w("8.19", "work character", "~ Gives harsh orders.", "H10 with Ra/Ke | H10 mandi | H8 with Ra/Ke; L9 fallen");
w("8.20", "fame", "+ A good name.", "Mo own; Mo seen Ju/Ve | Mo ranked or Mo seen Ju Ve; Mo ranked");
w("8.21", "fame", "+ A good name.", "h:Mo with soft; h:Mo navSoft | h:Mo cradled");
w("8.22", "fame", "+ A good name.", "L10 soft; L10 exalted/friendly/own; L10 kind60");
w("8.23", "fame", "+ A good name.", "L10 Devaloka; L1 able or L9 Simhasana; L1 able; L10 ranked");
w("8.24", "fame", "- A bad name.", "L10 touch hard; L10 unable; L10 cruel60");
w("8.25", "fame", "- A bad name.", "H10 with Su/Sa; H10 hemmed | H10 seen hard", (k) => { const g = (["Su", "Sa"] as Graha[]).filter((x) => k.h(x) === 10 && HARDS.includes(LORDS[k.nav(x)])); return g.length ? yes(g, `${k.names(g)}, in house 10, in a hard part`) : null; });
w("8.26", "fame character", "+ Self-respecting, and keeps every vow.", "L10 touch soft; L10 exalted/own or H10 touch soft; L10 exalted/own");
w("8.27", "fame mind", "+ Reads others at a sign, and is self-respecting.", "Ju in 10 | H10 with soft", "L10 touch soft | L10 cradled");
w("8.28", "fame", "- Without honour.", "H10 with hard; H10 seen hard; L10 fallen | L10 navHard; H10 untouch soft");
w("8.29", "travel", "~ Always on the move.", "L10 nav Ar Cn Li Cp; L10 movable");
w("8.29", "character", "+ Steady.", "L10 nav Ta Le Sc Aq; L10 fixed");
w("8.29", "travel", "~ Fond of hunting and outings.", "L10 nav Ge Vi Sg Pi; L10 dual");
w("8.30", "work wealth", "+ Has men and women to serve.", "L6 in 10; L10 with Sa or L10 with Sa; L10 in kt");
w("8.31", "work wealth", "+ Has many servants.", "n:L10 touch Sa; n:L10 touch L6 or n:L10 same Sa; Sa touch L6");
w("8.32", "work wealth", "+ Has many servants.", "H10 seen soft; L10 with Sa or H10 seen soft; L10 same Sa");
w("8.33", "health", "illness- Weak knees.", "H10 with hard; L10 touch hard");
const MONK = "~ Gives up the world.";
w("8.2.1", "release", MONK, (k) => { const h = [1, 4, 5, 7, 9, 10].find((n) => k.in(n).filter((g) => SEVEN.includes(g)).length >= 4), g = h ? k.in(h) : []; return h && ![1, 5, 9].includes(h) ? yes(g, `${k.names(g)} stand together in house ${h}`) : null; });
w("8.2.1", "release", MONK, "4 seven in angle; 1 seven in 1; 1 seven in 4; 1 seven in 7; 1 seven in 10");
w("8.2.2", "release", MONK, (k) => { const l = k.lord(1), a = k.seenBy(l); return l !== "Sa" && a.length === 1 && a[0] === "Sa" ? yes([l, "Sa"], `${k.name(l)}, lord of the first, is seen by Saturn alone`) : null; });
w("8.2.2", "release", MONK, "L1 unable; L1 seen Sa; L1 unseen Su/Ma/Ju or Sa unable; Sa seen L1");
w("8.2.3", "release", MONK, "d3:Mo same Sa; Mo seen Sa or Mo navof Ma Sa; Mo seen Sa");
w("8.2.4", "release", "conduct- The renunciation is broken or falls short.", "Mo navof Ma Sa; Mo seen Sa; Sa with Ra or d3:Mo same Sa; Mo seen Sa; Sa mandi | Sa cruel60; Sa untouch soft");
// The eleventh
const GET = "+ Gains money.", LOSE = "- Loses money.";
w("8.3.2", "gains wealth", GET, "L11 in kt or H11 with hard");
w("8.3.3", "gains wealth", GET, "L2 in 11; L11 in 2 or L2 L11 in angle");
w("8.3.4", "gains wealth", GET, "H11 cradled | L11 cradled; L11 ranked");
w("8.3.5", "gains wealth", GET, "h:L11 seen soft; h:L11 lit | h:L11 cradled");
w("8.3.6", "gains wealth", GET, "n:L11 soft; n:L11 seen L2");
w("8.3.7", "gains wealth", GET, "d3:L11 soft; d3:L11 seen L10");
w("8.3.8", "gains wealth", LOSE, "L11 touch 2 hard; L11 untouch soft");
w("8.3.10", "gains wealth", LOSE, "H11 with hard; L11 touch hard; L11 unable");
w("8.3.11", "gains", "+ Wears ornaments in the ears.", "L3 soft; L3 seen soft; L3 able");
w("8.3.12", "health", "illness- The ear ornaments are lost, or the ears ail.", "L3 touch 2 hard; L3 untouch soft");
w("8.3.13", "health", "+ Sound ears.", "L11 L3 touch soft; L11 L3 untouch hard");
w("8.3.13", "health", "illness- Disease of the ears.", "L11 L3 touch hard; L11 L3 untouch soft");
w("8.3.14", "longevity", "death+[longevity] Lives long.", "H11 with soft; L11 touch soft; L1 lit");
w("8.3.15", "gains wealth", LOSE, "H11 with hard; L11 with hard; L11 foe/fallen/combust");
// The twelfth
const SIN = "conduct- Money goes on wrong things.", GOOD = "+ Money goes on good works.";
w("8.4.2", "wealth", SIN, "H12 with hard; L12 hard; L12 seen hard");
w("8.4.3", "wealth", SIN, "H12 with Sa/Ra/Ke; L12 cruel60 or H12 mandi; L12 cruel60 or L12 with Sa/Ra/Ke; L12 cruel60");
w("8.4.4", "wealth character", GOOD, "n:L12 soft; n:L12 navSoft; n:L12 cradled | n:L12 seen soft");
w("8.4.5", "wealth character", GOOD, "Ju Ve in 12 or Ju/Ve in 12; Ju/Ve seen soft; Ju/Ve ranked or Me/Mo in 12; Me/Mo seen soft; Me/Mo ranked");
w("8.4.6", "wealth", SIN, "L12 in kt; L12 seen hard | L12 cruel60; L12 unseen soft");
w("8.4.7", "wealth", SIN, "L10 hard; L12 seen L10; L12 navFallen/navFoe/fallen/foe or L10 hard; L12 with L10; L12 navFallen/navFoe/fallen/foe");
w("8.4.8", "wealth character", GOOD, "L10 soft; L12 touch L10; L12 exalted/friendly/own/navOwn/navFriend");
w("8.4.9", "wealth rivals", "- Money is lost through enemies.", "L12 unable; L12 touch L6 or L12 mandi; L12 touch L6");
w("8.4.10", "wealth marriage", "- Money is lost through the partner.", "L7 unable; L12 touch L7; L12 cruel60");
w("8.4.11", "wealth siblings", "- Money is lost through brothers.", "L3 unable; L12 touch L3; L12 cruel60 or Ma unable; L12 touch Ma; L12 cruel60");
w("8.4.12", "wealth children", "- Money is spent through children.", "L5 unable; L12 touch L5; L12 cruel60 or L5 unable; L5 in 12; H12 of hard");
w("8.4.13", "wealth father", "- Money is spent through the father.", "L12 touch L9; L12 touch Su or L12 with L9; L12 touch Su or L12 same Su; L12 with L9");
w("8.4.14", "wealth mother", "- Money is spent through the mother.", "L12 touch L4; L12 touch Mo; L12 cruel60 or L12 touch L4 Mo; H12 with hard");
w("8.4.15", "health", "illness- The body is maimed.", "L12 unable; L12 cruel60; L12 hardSign or L12 fallen; L12 touch hard | L12 navFallen; L12 touch hard");
w("8.4.16", "health", "illness- The body is maimed.", "H12 with 2 hard; L12 with Sa/Ra/Ke or H12 with 2 hard; L12 mandi");
w("8.4.17", "release", "conduct- Falls into a dark world after death.", "L12 navHard; L12 hardSign; L12 with hard; L12 seen hard or L12 cruel60; L12 with hard; L12 seen hard");
w("8.4.18", "release", "conduct- Falls into a dark world after death.", "Ra in 12; H12 seen L6 | L8 in 12 or Ra in 12; H12 mandi");
w("8.4.19", "release", "conduct- Falls into a dark world after death.", "L12 cruel60; L12 seen 2 hard or L12 cruel60; L12 touch hard; L12 untouch soft");
for (const [gs, text] of [[["Ju"], "death+[release] Goes after death to the world of the gods."], [["Mo", "Ve"], "death+[release] Goes after death to the world of the fathers."], [["Su", "Ma"], "conduct- Is born next among animals."], [["Me", "Sa"], "conduct- Goes after death to a dark world."]] as [Graha[], string][])
  w("8.4.21", "release", text, (k) => { const l = k.strongest(["Su", "Mo"]), d = vHost(3, l)(k); return gs.includes(d.g) ? yes([l, d.g], `${k.name(l)}, the stronger of the Sun and Moon, is in the third of ${k.signName(k.sign(l))} that ${k.name(d.g)} rules`) : null; });
w("8.4.23", "release", "+ Reaches heaven.", (k) => { const g = k.in(12).filter((x) => k.soft(x) && k.exalted(x)); return g.length ? yes(g, `${k.names(g)}, exalted, in house 12`) : null; });
w("8.4.23", "release", "+ Reaches heaven.", "L12 soft; L12 exalted; L12 touch soft | L12 Devaloka");
w("8.4.24", "release", "+ Reaches heaven.", "L10 same Ju; Ju in 12 | Ju in 10; Ju touch soft");
w("8.4.25", "health", "+ A sound left eye and sound feet.", "L12 with soft; L12 kind60; L12 touch soft; L12 untouch hard");
w("8.4.26", "health", "illness- Harm to the left eye and the feet.", "L12 with hard; L12 cruel60; L12 untouch soft");
w("8.4.27", "wealth home", "+ Has vehicles.", "H12 with Ju/Ve/Me; H12 untouch hard");
w("8.4.28", "self", "+ Good beds and seats, and sound sleep.", "H12 touch soft; L12 touch soft");
w("8.4.29", "self", "+ Sleeps on a fine bed.", "L12 exalted; L12 seen soft | L12 navSoft");
w("8.4.30", "self wealth", "+ A splendid bed set with gems.", "L12 deep or L12 exalted; L12 touch L9");
w("8.4.31", "self", "- No comfort in bed or sleep.", "H12 touch hard; L12 touch hard; L12 cruel60; L12 untouch soft");
w("8.4.32", "self", "+ Good beds and sound sleep.", "L12 hard; L12 exalted/friendly/own; H12 with h:L12 or L12 in 12; L12 hard");
w("8.4.33", "self", "- No comfort in bed or sleep.", "L1 fallen | L1 in 12; L1 seen L6; L1 with Sa/Ra/Ke or L1 in 12; L1 with L6; L1 mandi or L1 in 12; L1 with L6; L1 with Sa/Ra/Ke or L1 fallen; L1 with L6");
// The god a person turns to, from the fifth house
w("8.4.34", "release", "~ Worships goddesses.", "Ma Mo in 5 or H5 seen Ve Mo or Ve Mo in 5");
w("8.4.35", "release", "~ Worships gods in male form.", "H5 with male; H5 lone Mo Ve");
for (const [g, v, text] of [["Su", "35", "the Sun and Shiva"], ["Mo", "36", "Yakshini"], ["Me", "37", "Sharada, goddess of learning"], ["Ju", "37", "Vishnu in a gentle form"], ["Ve", "37", "Chamunda"], ["Sa", "38", "a spirit that feeds on the dead, in burning grounds"], ["Ra", "38", "a power that harms others"], ["Ke", "38", "a power that harms others"]] as [Graha, string, string][])
  w(`8.4.${v}`, "release", `~ Worships ${text}.`, `${g} in 5`);
w("8.4.36", "release", "~ Worships Skanda or Bhairava.", "Mo in 5; Mo touch Me/Ju/Ve");
w("8.4.40", "release", "+ The god worshipped is gentle.", "H5 with any; H5 seen soft; L5 kind60");

// ================================================================ 9. raja yogas, and the yogas that break a life
// Left out: 9.16 to 9.19 (how the thirds of life compare), 9.54 to 9.60 (acts of love), 9.1b and 9.2b (chandala: caste).
const EQUAL = "+ The equal of a ruler.", KING = "+ Rules land.", OVER = "+ A ruler over rulers.";
/** So many of the seven planets pass a test. */
const many = (n: number, f: (k: Kit, g: Graha) => boolean, how: string, among: Graha[] = SEVEN): Cond => (k) => { const g = among.filter((x) => f(k, x)); return g.length >= n ? yes(g, `${k.names(g)} ${g.length > 1 ? "are" : "is"} ${how}`) : null; };
const up = (n: number) => many(n, (k, g) => k.exalted(g), "exalted"), calm = (k: Kit, g: Graha) => !k.navFallen(g) && !cruel60(k, g);
w("9.1", "work fame", "+ A ruler over rulers, lord of many lands.", up(6));
w("9.1", "work fame", KING, up(5), "Ju in 1");
w("9.2", "work fame", KING, up(4), "As sign Aq or Ve in 1");
w("9.2", "work fame", KING, many(4, (k, g) => k.exalted(g) && calm(k, g), "exalted, outside a fallen part and a cruel sixtieth"));
w("9.3", "work fame", KING, "As sign Ta; Mo in 1", up(3));
w("9.3", "work fame", EQUAL, up(1), many(5, (k, g) => k.exalted(g) || k.own(g), "exalted or at home"));
w("9.4", "work fame", EQUAL, up(1), many(5, (k, g) => k.root(g) || k.befriended(g) || k.retro(g) || k.exalted(g), "exalted, in a root or a friend's sign, or retrograde"), many(7, (k, g) => !k.navFallen(g), "outside a fallen part"));
w("9.5", "work fame wealth", "+ A ruler, with great wealth and the help of friends.", (k) => { const g = SEVEN.find((x) => k.exalted(x) && SEVEN.some((y) => k.sees(y, x) && k.friend(x, y) > 0)); return g ? yes([g], `${k.name(g)} is exalted and seen by a friend`) : null; });
w("9.5", "wealth health", "loss- Without money or comfort, dull, ill, in prison and in deep distress.", many(5, (k, g) => k.inFoeSign(g) || k.fallen(g), "in a foe's sign or fallen"));
w("9.6", "fortune", "+ A fortunate birth.", "As vargottama or soft in 2 from Su; Su clear or 1 seven in 1; 1 seven in 4; 1 seven in 7; 1 seven in 10");
w("9.8", "work fame wealth longevity", "+ Commander, minister or ruler, as one, two or three signs are filled; rich, happy, free of enemies and of fear. || death+[longevity] Lives long.", (k) => { const g = (["Me", "Ju", "Ve"] as Graha[]); return g.every((x) => [6, 7, 8].includes(k.h(x, "Mo"))) ? yes(g, `Mercury, Jupiter and Venus are in the sixth, seventh and eighth from the Moon`) : null; });
w("9.9", "work fame", EQUAL, "Mo in 1; Ju in 4; Ve in 10; Sa exalted/own");
w("9.10", "work fame", EQUAL, "all kind in 10 11 12 1 2 3; Mo in 10 11 12 1 2 3");
w("9.11", "work fame", EQUAL, "all kind in kt; all fierce in 3 6 11; L1 able");
w("9.12", "work fame", "+ Rulers obey this person's word.", "Ju touch Me");
w("9.13", "work fame character", "+ A just ruler over the whole earth.", (k) => { const g = SEVEN.filter((x) => k.fallen(x)).map((x) => [x, k.host(x), LORDS[EXALT[x][0]]] as [Graha, Graha, Graha]).find(([, a, b]) => k.kendra(a) || k.kendra(b)); return g ? yes(g, `${k.name(g[0])} is fallen, and the lord of that sign, or of the sign where it would be exalted, is in an angle`) : null; });
w("9.14", "fortune work", "+ Fortune equal to a ruler's.", "Mo in 4 7 10 5 9; Mo seen Ju; Ju able | Ju lit; Mo waxing or Mo in 4 7 10 5 9; Mo seen Ve; Mo able");
w("9.15", "fortune work", "+ Fortune equal to a ruler's.", many(1, (k, g) => k.fallen(g) && k.navExalted(g), "fallen by sign but exalted by navamsa"));
w("9.15", "fortune", "- The exalted planet does not give its fortune.", many(1, (k, g) => k.exalted(g) && k.navFallen(g), "exalted by sign but fallen by navamsa"));
w("9.20", "work fame", EQUAL, "Ju in 1; Me in angle; Me seen L9/L1 or Ju in 1; Me in angle; Ju seen L9/L1");
w("9.21", "work fame", EQUAL, "Ju in 7 5 9; Ju seen L1");
w("9.22", "work fame", "+ Honoured as a ruler is.", "Sa in kt; Sa exalted/root; Sa seen L10 or Sa in kt; Sa exalted/root; Sa same L10");
w("9.23", "work fame", OVER, "L10 in 8; L10 exalted/navExalted/navFriend/Paravata");
w("9.24", "work fame", OVER, "Ju fallen; Ju in 1 8; L9 exalted/navExalted/Paravata or Ju fallen; L9 in 8; L9 ranked");
w("9.25", "work fame", OVER, "Ju in 12; Sa in 11 | Su in 11; L1 in 12 3 11");
w("9.26", "work fame", KING, "Mo in kt; Mo with Ju; As fixed; L1 in 10");
w("9.27", "work fame", KING, "all seven in 1 2 3 4 5 6 or L9 in 2; L9 with Mo");
w("9.28", "work fame", OVER, "h:Mo n:Mo in kt 11; Me in angle or h:Mo in angle; n:Mo in angle; h:Mo in angle from Me");
w("9.29", "work fame", OVER, "Mo with Ma; Mo in 2 3; Ra in 5");
w("9.30", "work fame", "+ First among rulers.", "n:L9 in 4 5; n:L9 lit");
w("9.31", "work fame", OVER, "1 seven in 1; 1 seven in 2; 1 seven in 3; 1 seven in 4; 1 seven in 5 or L10 in 1; 1 seven in 2; 1 seven in 3; 1 seven in 4");
w("9.32", "work travel", "+ Rules land in another country.", "As movable; L1 movable; L1 nav Ar Cn Li Cp; L9 movable");
w("9.34", "work fame", EQUAL, "Mo ranked; Ju lit; Su kind60; not Ju navFallen");
w("9.35", "work fame", KING, many(2, (k, g) => k.fallen(g) && (!cruel60(k, g) || k.navExalted(g)), "fallen, in a kind sixtieth or an exalted part"));
w("9.36", "work fame", KING, "As movable; L1 nav Ar Cn Li Cp", (k) => { const g = SEVEN.filter((x) => k.fallen(x)).map((x) => LORDS[k.nav(x)]).find((x) => k.kendra(x) || k.trikona(x)); return g ? yes([g], `${k.put(g)}, rules the navamsa of a fallen planet`) : null; });
w("9.37", "work fame", EQUAL, "Ra in 10; Sa in 11; L1 touch L9/Ju or Ra in 10; Sa in 11; Sa seen L9");
// The yogas that break
w("9.2.2", "learning fame", "+ Masters every branch of learning and is honoured for it.", "Ju with Ke/Ra/Sa; Ju touch Ve/Me; Ju with Ra/Ke");
w("9.2.3", "wealth self", "loss-[wealth] Lives by begging.", "Mo sign Ar; Mo seen Sa; Mo unseen soft");
w("9.2.3", "wealth self", "- Without money.", "Mo sign Ar; Mo seen Ma; Mo unseen soft");
w("9.2.3", "character", "- Always craving more.", "Mo in 1; Mo touch Sa; Mo unseen soft");
w("9.2.5", "work", "loss-[wealth work] Serves others and lives on alms.", "H1 unseen soft; h:Mo with Ma; h:Mo in angle; Mo unseen soft or Sa in 1; Mo with Ma; Mo unseen soft");
w("9.2.6", "health", "illness- Breathing trouble, wasting, a swollen spleen, growths and abscesses.", "Mo hemmed; Sa in 7");
w("9.2.7", "health", "illness- A maimed body.", "Sa in 2 from Su; Mo in 10; Ma in 7");
w("9.2.7", "health", "illness- The body wastes away.", "Mo swap Su or Mo navof Su; Su navof Mo");
w("9.2.8", "health", "illness- The body wastes away.", "Su Mo sign Cn or Su Mo sign Le");
w("9.2.9", "health", "illness- Blind, through disorder of the humour of the strongest of these planets.", "Su in 8; Mo in 6; Ma in 2; Sa in 12");
w("9.2.9", "mind", "illness-[mind] The mind is unhinged.", "Ju in 1; Ma in 7");
w("9.2.10", "mind", "illness-[mind] The mind is unhinged.", "Sa in 1; Ma in 7 5 9");
w("9.2.11", "mind", "illness-[mind] The mind is unsteady.", "Sa in 1; Su in 12; Mo in trine | Ma in trine");
w("9.2.12", "mind", "illness-[mind] The mind is unhinged.", "Su Mo in trine; Ju in angle; Sa with Ju | Sa in angle");
w("9.2.12", "mind", "illness-[mind] Given to confusion.", "Me Mo in angle; Me navHard; Mo navHard; Me untouch Ju Ve");
w("9.2.13", "mind wealth", "- Dull, and lives on what belongs to others.", "Sa Mo Su in angle");
w("9.2.14", "character self", "conduct- Eats bad food, acts badly and is drawn to others' partners.", "L9 in 12; L12 in 2; hard in 3");
w("9.2.15", "family", "conduct- Ruins the family line.", "L1 fallen | L1 navFallen; hard in 6 8; Gk in 1; L1 untouch soft or L1 fallen; 2 hard in 6 8; L1 untouch soft");
w("9.2.16", "wealth", "loss-[wealth] Lives by begging.", many(4, (k, g) => (k.fallen(g) || k.inFoeSign(g)) && k.h(g) !== 10, "fallen or in a foe's sign, outside the tenth"), "no seven in 10; H10 unseen soft");
w("9.2.17", "fame travel", "loss-[fame wealth] Falsely accused, lives abroad, begs and is worn in body.", "L11 in 12; H10 with hard; Mo with Ma");
w("9.2.18", "health", "illness- Falling sickness.", "Sa Ma in 6 or Sa Ma in 8");
w("9.2.19", "health", "illness- Falling sickness, and much grief.", "2 hard in 8; Mo Ve in angle; no hard in angle");
w("9.2.20", "character", "conduct- Falls away from right conduct and good works.", "Me with Mo Ve; Me in angle; Ra in 1 | Ra in 4 7 10");
w("9.2.21", "fame", "- Loses standing.", "hard in 10 2; H10 H2 untouch soft; Ju unable");
w("9.2.22", "family marriage", "loss-[wealth marriage children] Ruins the family, and loses partner, child and money.", "L9 in 12; L9 with hard; L1 combust | L1 with Su; L1 untouch soft");
w("9.2.23", "marriage family", "loss-[marriage] Without a partner, and ends the family line.", "hard in angle; soft in angle; Mo seen L1; Mo with Sa | Mo navof Sa");
w("9.2.24", "wealth family", "loss-[wealth] Leaves home, partner and children, and lives by begging.", "Sa in angle; Mo in 1; Ju in 12");
w("9.2.25", "work", "- Lives by work that is looked down upon.", "L1 in 2 5 from Mo; hard in 8; Mo in 10 or hard in 8; Mo in 10");
w("9.2.26", "travel", "- Leaves the land of birth.", "hard in 6 8 12 from L10; 3 hard in 6 8 12 from L10");
w("9.2.27", "wealth self", "loss-[wealth marriage children] Very unhappy, without partner or child, and lives with hardship.", "Ju fallen | Ju foe; Ju navFallen/navFoe; Sa navof Ju or Ju fallen; Sa navof Ju");
w("9.2.28", "work", "- Falls low, though born to rank.", "Su exalted; Su navFallen or Su in 1; Su seen hard; Su navFallen | Su fallen");
w("9.2.29", "work fame", "- Brought low, whatever raja yogas there may be.", so((k) => k.sign("Su") === 6 && Math.abs(k.deg("Su") - 10) <= 1, (k) => `the Sun is at ${Math.floor(k.deg("Su"))} degrees of Libra, the depth of its fall`, "Su"));
w("9.2.30", "work fame", "- A raja yoga is broken.", "Ve fallen");
w("9.2.31", "work", "- Always carries out the orders of others.", "Ve fallen | Ve navof Sa; Ve in 12; Mo Su in 7 or Mo Su in 7; Mo seen Sa");
w("9.2.32", "wealth", "loss-[wealth] Wears torn clothes.", "Mo waning; thin; Ve in 7; Sa in 1 or Mo waning; Ve in 7; Sa in 1");
w("9.2.32", "work", "loss- Goes to prison.", "Sa in 1; Mo in 10; Mo seen Ve");
w("9.2.33", "health", "illness- Weak or diseased eyes.", "Mo in 12; Sa in trine; Su in 7 8 or Su in 12; Sa in trine; hard in 7 8");
w("9.2.34", "health", "illness- Blind.", "hard in 5; hard in 4; Mo in 8 12 6; Mo unseen soft; H5 H4 unseen soft");
w("9.2.35", "health", "illness- A limb is lost.", "Mo in 10; Ma in 7 | Me in 7; Sa in 2");
w("9.2.36", "health", "illness- Leprosy.", (k) => { const m = k.sign("Mo") === 8 && k.nav("Mo") === 4, x = [9, 3, 11, 1].includes(k.nav("Mo")), g = (["Sa", "Ma"] as Graha[]).filter((y) => k.touch(y, "Mo")); return (m || x) && g.length && !k.softs.some((s) => s !== "Mo" && k.touch(s, "Mo")) ? yes(["Mo", ...g], `the Moon is in the navamsa of ${k.signName(k.nav("Mo"))} and touched by ${k.names(g)}, with no gentle planet near`) : null; });
w("9.2.37", "health", "illness- Growths in the belly.", "Mo nav Cn Aq Sc; Mo with Ra/Ke or Mo nav Cn Aq Sc; Mo mandi");
w("9.2.37", "health", "illness- Disease of the teeth and throat.", "Mo in 4; Mo navof Ma Sa; Mo with hard");
w("9.2.38", "mind character", "illness-[mind] The mind is unhinged; angry and always fond of quarrels.", "Mo with hard; Mo with Ra; Mo in 12 or Mo with hard; Mo in 12; soft in 8");
w("9.2.40", "health", "illness- Pain at the heart.", "Mo sign Ta Cn; Mo with 2 hard or Mo Ma combust; Mo Ma unseen soft or Mo Ma in 7; Mo unseen soft");
w("9.2.41", "fortune character", "conduct-[fortune character] Without luck, and steals what comes to hand.", "Sa in angle; Ju/Mo/Su in 1; H1 seen Sa");
w("9.2.42", "learning wealth", "- Without learning or money; lives on others' food, worn in body.", "L9 in 12; 2 hard in angle; L9 unseen soft");
w("9.2.43", "father children", "- The rites due from a father to a child, or from a child to a father, go undone.", "Ju in angle; Ju untouch soft; Ju touch hard");
w("9.2.44", "health", "- In danger from vehicles.", "Mo Ma in angle; Mo with Ma; 1 seven in 8 or Mo in 4; thin; 1 seven in 8");
w("9.2.45", "health", "~ A hot body, yet happy.", "Su in 4; Su seen hard");
w("9.2.45", "father", "death-[father] The father dies in water.", "Mo in 9 from Su; Mo seen hard or Su Mo sign Pi; Su Mo seen hard");
w("9.2.46", "health", "- In danger from water.", "Sa in 4 | Sa with Ma Ra");
w("9.2.47", "character", "conduct- Kills the learned.", "Ve fallen; Ve in 9; Ve with hard; Ve seen hard");
w("9.2.47", "health", "illness- Without ears.", "Ve fallen; Ve in 9; Ve with Ra");
w("9.2.48", "character", "conduct- Kills children.", "Ju fallen | Su fallen; Ju in angle; Ju with hard; Ju unseen soft or Su fallen; Su in angle; Su with hard; Su unseen soft");
w("9.2.48", "character", "conduct- Kills cattle and deer.", "Ve in angle | Ve in 8; Ve with hard; Ve seen soft; Ve unable");
w("9.2.49", "character", "conduct- Always killing birds.", "Mo Me in 10; Mo touch 2 hard; Me touch 2 hard");
w("9.2.50", "longevity", "death- Dies by the throat.", "Ju fallen; Ju in 8");
w("9.2.50", "health", "illness- The left eye is lost.", "Mo in 12 7; Mo with Ve; Mo touch hard");
w("9.2.61", "home", "+ A new and strong house.", "Mo able; full or Mo able; Mo waxing; Mo in 4");
w("9.2.61", "home", "- An old and worn house.", "Mo in 4; thin | Mo unable; Mo waning");
w("9.2.61", "home", "- The house is hurt by fire.", "Sa Ra in bad; H4 touch hard or Sa Ke in bad; H4 touch hard");
w("9.2.62", "wealth character", "+ Money goes to the gods and the learned.", (k) => { const l = k.lord(1), g = [2, 11].map((h) => k.lord(h)); return g.every((x) => x !== l && k.bond(x, l) > 0) ? yes([...new Set([...g, l])], `${k.names([...new Set(g)])}, lords of the second and eleventh, are friends of ${k.name(l)}`) : null; });

// ================================================================ 10. dangers: the yogas of an early death
// 10.1 to 10.12 explain method; 10.13 to 10.15 and 10.47 to 10.52 name periods and degrees; the rest are yogas. The omens of the sky (10.23, 10.24b) and the father's chart (10.77) cannot be read from a chart.
const SOON = "death-[longevity] Dies in infancy.", span = (t: string) => `death-[longevity] Dies ${t}.`;
for (const [n, text] of [[-1, SHORT], [0, MID], [1, LONG]] as [number, string][])
  w("10.7", "longevity", text, (k) => { const l = k.lord(1); return l !== "Su" && k.bond("Su", l) * (n || 0) > 0 || (l !== "Su" && !n && k.bond("Su", l) === 0) ? yes([l, "Su"], `in this chart the Sun holds ${k.name(l)}, lord of the first, as ${["a foe", "neutral", "a friend"][n + 1]}`) : null; });
/** The star a period's lord rules, counted from the birth star in nines: 3 danger, 5 hindrance, 7 death. */
const nine = (k: Kit, g: Graha) => mod(["Ke", "Ve", "Su", "Mo", "Ma", "Ra", "Ju", "Sa", "Me"].indexOf(g) - (k.star("Mo") % 9), 9) + 1;
const turn = (g: Graha, ...n: number[]): Cond => (k) => (n.includes(nine(k, g)) ? yes([g, "Mo"], `${k.name(g)} rules period number ${nine(k, g)} from birth`) : null);
for (const [g, n, t] of [["Ma", 5, "fifth"], ["Ju", 6, "sixth"], ["Sa", 4, "fourth"], ["Ra", 7, "seventh"]] as [Graha, number, string][]) per(g, "10.13", "longevity", `death- As the ${t} period from birth, it can bring death.`, turn(g, n));
for (const g of GRAHAS) per(g, "10.14", "longevity", "death- A hard period, as its star is the third, fifth or seventh from the birth star and a hard planet looks on.", turn(g, 3, 5, 7), `${g} seen hard; ${g} unseen soft`);
for (const g of SEVEN) per(g, "10.15", "longevity", "death- Brings death, as its star is the third, fifth or seventh from the birth star and the planet is weak.", turn(g, 3, 5, 7), `${g} fallen/foe/combust; ${g} with hard`);
/** At the joint of two signs, or of a watery sign and a fiery one. */
const joint = (x: Graha | "As", wide: number, water = false): Cond => (k) => { const d = k.deg(x), s = k.sign(x); return (d <= wide && (!water || s % 4 === 0)) || (d >= 30 - wide && (!water || s % 4 === 3)) ? yes(x === "As" ? [] : [x], `${x === "As" ? "the ascendant" : k.name(x)} is at ${d.toFixed(1)} degrees of ${k.signName(s)}, at the joint`) : null; };
w("10.16", "longevity", SOON, or(joint("As", 1), joint("Mo", 1)), "H1 touch hard | Mo touch hard");
w("10.17", "longevity work", "death-[longevity family] Born at the joint of a watery and a fiery sign: dies early, or harms the parents' families. || +[work] If life holds, a ruler with elephants and horses.", or(joint("As", 2, true), joint("Mo", 2, true)));
w("10.18", "health longevity", "illness- Ill, and near death.", "Su in 3; Su hardSign; Su seen hard or Mo in 3; Mo hardSign; Mo seen hard");
w("10.19", "longevity", span("within ten days"), "Su in 7 from Mo; Ma in 7 from Mo or Su in 7 from Mo; Ma in 1");
w("10.20", "longevity", SOON, "Mo in 1; thin", (k) => { const g = k.in(7).filter((x) => k.hard(x) && ["0.1", "2.2", "4.1", "6.2", "10.1", "2.3", "5.2", "8.1", "8.3"].includes(`${k.sign(x)}.${k.third(x)}`)); return g.length ? yes(g, `${k.names(g)}, in house 7, in an armed third`) : null; });
w("10.21", "longevity", "death-[longevity] Lives with hardship, near to death.", "L1 fallen; L1 in 8 or L1 in 8; L1 with Su");
w("10.22", "longevity", span("within two to six months"), "all seven in 3 6 9 12");
w("10.25", "longevity", span("within days"), "L1 combust; h:Mo combust");
w("10.26", "longevity", SOON, or(...[0, 6, 12, 18].map((h) => so((k) => Math.abs(mod(k.lon("Su") - k.lon("As") + [0, 90, 180, 270][h / 6] + 180, 360) - 180) < 3, () => "birth is at a joint of the day", "Su"))), "H1 with hard; H1 untouch soft or Mo with hard; Mo untouch soft");
w("10.27", "longevity", SOON, "Ra in angle; Ra touch hard; Ra unseen soft or hard in angle; Sa in trine; hard in 6; hard in 8; hard in 12");
w("10.28", "longevity", SOON, "Mo in 1 7; thin; Mo seen hard; Mo unseen soft or Mo in 1 7; Mo with Ra; not Mo sign Ar Ta Cn");
w("10.29", "longevity", SOON, "hard in 2; hard in 12; H1 untouch soft; Mo untouch soft or hard in 6; hard in 8; H1 untouch soft; Mo untouch soft");
w("10.29", "longevity", span("in the eighth year"), "Mo in 5 8; thin; Mo with hard");
w("10.30", "longevity", span("within a year"), "2 hard in angle from Mo; no kind in angle from Mo; Mo unseen soft");
w("10.30", "longevity", span("in the eighth year"), "L1 in 1; L1 with hard; L1 seen Sa; L1 lone Ju");
w("10.31", "longevity", SOON, joint("Mo", 2, true), "Mo in bad; Mo touch hard; Mo unseen soft");
w("10.31", "longevity", span("in the eighth year"), joint("Mo", 2, true), "Mo in bad; Mo touch hard; Mo seen soft");
w("10.33", "longevity", span("in the eighth year"), "Ju in 1; As sign Ge Li; Ju with Me/Ve; Ju seen hard or Ju in 8; Ju sign Ge Li; Ju with Me/Ve; Ju seen hard");
w("10.34", "longevity", SOON, "Mo in 1; thin; hard in 8; hard in angle; Mo unseen soft or Mo hemmed; Mo in 8 4 7; Mo unseen soft");
w("10.34", "longevity mother", "death-[longevity mother] Mother and child die.", "H1 hemmed; Mo in 1; hard in 7 8; H1 unseen soft");
w("10.35", "longevity mother", "death-[longevity mother] Mother and child die.", "Mo in 1; Mo with Ra; Mo with Su/Ma/Sa; Ma in 8");
w("10.35", "longevity", "death-[longevity] Dies by a weapon or a fall.", "Su in 1; Su with Ra/Ke; Su with Ma/Sa | Su with 2 hard; Ma in 8");
w("10.36", "longevity", span("in the third year"), "Su in 7; Sa in 1; H1 unseen soft or Su in 7; Ma in 8; H1 unseen soft");
w("10.36", "longevity", SOON, "Su in 7; Sa in 1; Mo seen hard or Su in 7; Ma in 8; Mo seen 2 hard");
w("10.37", "longevity", span("in the third year"), "Ju in 8; Ju of Ma; Ju seen Su/Mo/Ma/Sa; Ju unseen Ve");
w("10.38", "longevity", span("in the second year"), "Sa retro; Sa of Ma; Sa in 6 8 1 4 7 10; Sa seen Ma; Ma able");
w("10.39", "longevity", SOON, "Sa in 7 1; Mo in 1 or Sa in 7 1; Mo sign Sc", "soft in angle");
w("10.40", "longevity", span("within a month"), "Ju fallen | Ju of Ma", joint("As", 2, true), "Ju untouch soft | H1 touch hard");
w("10.43", "longevity", SOON, "H1 of Ma; Ma in 1 | Sa in 1; thin; L1 combust");
w("10.44", "longevity", SOON, "Mo in 5 7 9 12 1 8; Mo with hard; Mo untouch Ve Me Ju; Mo waning");
w("10.45", "longevity", SOON, "Mo in 1 7 8; thin; Mo with hard; no kind in angle; Mo unseen Ju");
w("10.45", "longevity", SOON, "Mo Su Ma Sa in 9 12 8 1; Mo unseen Ju");
w("10.46", "longevity", SOON, "Mo in 1 | Su in 1; hard in angle; Ve Su Mo in 8 | Ve Su Mo in trine; Ve with Su Mo");
w("10.51", "longevity", "death-[longevity] Dies early, for the Moon is in a degree of death; the years are as many as the degrees.", (k) => { const d = [20, 25, 22, 22, 21, 1, 4, 23, 18, 20, 15, 10][k.sign("Mo")]; return Math.floor(k.deg("Mo")) + 1 === d ? yes(["Mo"], `the Moon is in degree ${d} of ${k.signName(k.sign("Mo"))}`) : null; }, "Mo unseen soft");
w("10.53", "longevity", span("within a month"), "Ma Su Sa in 8");
w("10.55", "longevity", SOON, "Su in 10; Su of Ma Mo; Su seen hard; Su untouch soft");
w("10.56", "longevity", span("in the seventh year"), (k) => { const n = `${k.sign("As")}.${k.third("As")}`; return ["3.2", "3.3", "7.1", "7.2", "9.1", "11.3", "0.2", "4.1", "6.2", "6.3", "10.1", "8.1"].includes(n) ? yes([], `the third of ${k.signName(k.sign("As"))} that rises is a snake, bird, noose or fetter`) : null; }, "H1 with hard; H1 seen hard; H1 untouch soft");
w("10.57", "longevity", span("in the fifth year"), "Su with Mo Ma Ju or Su with Sa Ma Mo");
w("10.58", "longevity", span("in the eleventh year"), "Su with Me; Su seen Mo/Ju/Ve; Su in 6 8 12");
w("10.59", "longevity", span("in the seventh year"), "Su Sa Ma in 1; Mo of Ve; thin; Mo unseen Ju or Su Sa Ma in 1; Mo unseen Ju");
w("10.60", "longevity", span("in the fourth year"), "Ma in angle; Ma combust; Ma touch Sa");
w("10.61", "longevity", span("in the third year"), "Mo in 8 from L1; Mo waning; Mo seen 2 hard; Mo unseen soft");
w("10.62", "longevity", span("in the ninth year"), "L1 hard; L1 in 12 from Mo; L1 seen hard or L1 hard; L1 in 12 from Mo; h:Mo navHard; L1 unseen soft");
w("10.63", "longevity", span("in the fifth year"), "Ra in 1; Ra touch hard; all kind in 7 8 9 10 11 12 1; all fierce in 1 2 3 4 5 6 7");
w("10.64", "longevity", span("in the twelfth year"), "Ra in 7; Ra seen Mo/Su; Ra unseen Ju/Ve/Me");
w("10.65", "longevity", span("in the seventeenth year"), "Ra in 1; As sign Aq Sc Le; Ra seen hard; Ra untouch Ju");
w("10.66", "longevity", span("within days"), "thin; Mo seen hard; Mo touch Ra; Mo unseen soft");
w("10.67", "longevity", span("in the twelfth year"), "L1 h:Mo in bad; L1 h:Mo with Su; L1 untouch soft or L1 same h:Mo; L1 in bad; L1 with Su; L1 untouch soft");
w("10.69", "longevity", span("in the ninth year"), "Su Mo Ma in 5; H5 untouch soft");
w("10.70", "longevity", span("in the fourth month"), "L1 in 1; all fierce in 2 3 4 5 6; L1 untouch soft");
w("10.71", "longevity", span("in the twelfth year"), "h:Mo with Su; Sa with Su; h:Mo in 8 or h:Mo same Su; Su with Sa; Su in 8");
w("10.72", "longevity", span("in the sixteenth year"), "Su in 6 8; Su with hard; Su unseen soft; L1 in 3 6 9 12");
w("10.73", "longevity", span("in the eighteenth year"), "L1 swap L8; L1 L8 untouch soft or L1 L8 in 12 6; L1 with Ju or L1 in 12 6; L1 with Ju L8");
w("10.74", "longevity", span("in the twentieth year"), "2 hard in angle; Mo in 6 8; Mo unseen soft");
w("10.75", "longevity", span("in the twenty second year"), "Su Ju in 1; As sign Sc Cn; L8 in angle");
w("10.76", "longevity", span("in the twenty second year"), "Mo with Ra; Mo in 7 8; Ju in 1");
w("10.78", "longevity", span("at twenty six or twenty seven"), "Sa in 1; Sa foe; all kind in 3 6 9 12 or Sa in 1; Sa foe; 2 kind in 3 6 9 12; no kind in angle; no kind in trine");
w("10.79", "longevity", span("in the twenty ninth year"), "Mo with Sa; Mo in 8; Su in 8 or Mo seen Sa; Mo Su in 8");
w("10.80", "longevity", span("in the twenty eighth year"), "hard in 1; hard in 8; no kind in angle");
w("10.81", "longevity", span("at twenty seven or thirty"), "Mo in 2 3 4 5 6 7; Ju in 12; Mo unseen soft");
w("10.82", "longevity", span("in the twenty eighth year"), "L8 seen Ju; L8 hard; L8 seen hard or h:Mo in 8; h:Mo seen hard; h:Mo seen Ju or L1 in 8; L8 seen Ju; L8 seen hard");
w("10.83", "longevity", span("at thirty or thirty two"), "L8 in angle; L1 unable; L8 able");
w("10.84", "longevity", span("at thirty or thirty two"), "Sa in 8; hard in 1; no kind in angle");
w("10.85", "longevity", span("at thirty or thirty two"), (k) => { const g = k.in(1).filter((x) => k.hard(x) && SEVEN.includes(x)).filter((x) => k.hard(k.host(x)) && k.seenBy(x, GRAHAS).some((y) => k.hard(y))); return g.length > 1 ? yes(g, `${k.names(g)}, hard and seen by hard planets, in house 1`) : null; }, "Mo in 12");
w("10.86", "longevity", span("in the twenty second year"), "h:Mo L8 in angle; 1 any in 8; no kind in angle or L1 L8 in angle; 1 any in 8; no kind in angle; 2 hard in angle");
w("10.87", "longevity", span("in the thirty second year"), "Mo with Su; thin; L8 in angle; hard in 8; L1 unable");
w("10.88", "longevity", span("in the twenty seventh year"), "L1 with L8; L1 with hard; L1 L8 untouch soft; L1 L8 lit");
w("10.89", "longevity", "death-[longevity] Does not live beyond thirty.", "Mo in 12; Mo with Me; L8 in angle; L8 touch soft | L8 unable");
w("10.90", "longevity", span("at twenty four"), "L8 in 9 2 1; L1 in 8; L1 touch hard; L1 seen soft");
w("10.91", "longevity", "death-[longevity] Does not live beyond thirty.", "L8 in 1; L1 unable");
w("10.92", "longevity", "death-[longevity] Does not live beyond thirty.", "Mo in 3 6 9 12; L1 in 3 6 9 12; L1 touch hard; L1 unable");
w("10.93", "longevity", "death-[longevity] Lives to thirty six at the most.", "Ju Ve in angle; L1 with hard; L1 in 3 6 9 12");
w("10.94", "longevity", "death-[longevity] Lives to sixty at the most.", "Su in 1; H1 hemmed; Su foe; H1 unseen soft or Su in 1; Su foe; Su hemmed");
w("10.95", "longevity", span("in the thirty sixth year"), "Ma Mo in 1; no kind in angle; no kind in 8 or Ma Mo in 1; H8 lone kind; H4 H7 H10 lone kind");

// ================================================================ 11. what sets the dangers aside
// 11.15 (stars rising at the birth) is left out.
const SAFE = "death+[longevity] The dangers of childhood are set aside.";
/** What a planet is in the decan of. */
const inThird = (x: Graha, among: Graha[]): Cond => (k) => { const g = LORDS[k.varga(3, x)]; return among.includes(g) ? yes([x, g], `${k.name(x)} is in the third of a sign that ${k.name(g)} rules`) : null; };
w("11.1", "longevity", SAFE, "Ju in 1");
w("11.2", "longevity fortune", "death+[longevity] Lives long. || +[fortune] Fortunate.", "L1 able; L1 in angle; L1 touch soft; L1 unseen hard");
w("11.3", "longevity", "death+[longevity] The child lives, if watched day and night.", "L8 same Mo", inThird("Mo", ["Ju", "Ve", "Me"]));
w("11.4", "longevity", SAFE, "full; Mo softSign | Mo navSoft; Mo seen Ve or Mo waxing; Mo softSign; Mo navSoft; Mo seen Ve");
w("11.5", "longevity", SAFE, (k) => { const g = (["Ju", "Ve", "Me"] as Graha[]).find((x) => k.kendra(x) && k.able(x) && !k.hards.some((y) => k.touch(y, x))); return g ? yes([g], `${k.put(g)}, is strong and free of hard planets`) : null; });
w("11.6", "longevity", SAFE, "Mo foe", inThird("Mo", ["Ju", "Ve", "Me"]));
w("11.7", "longevity", SAFE, "Mo in 6 8; Mo waxing; night; Mo seen soft or Mo in 6 8; Mo waning; day; Mo seen hard");
w("11.8", "longevity", SAFE, "full; Mo navSoft; Mo seen soft or Mo waxing; Mo navSoft; Mo seen Ju/Ve; Mo clear");
w("11.9", "longevity", SAFE, "Ju in angle; Ju clear or Ju Mo Ve Me navSoft");
w("11.10", "longevity", SAFE, "h:Mo soft; h:Mo in angle; h:Mo seen soft", "h:Mo lit");
w("11.10", "longevity", SAFE, (k) => { const l = k.lord(1), g = k.seenBy(l).filter((x) => k.soft(x) && k.navOwn(x)); return g.length ? yes([l, ...g], `${k.name(l)}, lord of the first, is seen by ${k.names(g)}, in its own navamsa`) : null; });
w("11.11", "longevity", SAFE, "Ra in 3 6 11; Ra untouch Su Ma Sa; Ra seen soft");
w("11.12", "longevity", SAFE, many(7, (k, g) => [2, 4, 5, 6, 7, 10].includes(k.sign(g)), "in signs that rise head first"));
w("11.12", "longevity", SAFE, "full; Mo lone hard; Mo seen soft");
w("11.13", "longevity", SAFE, "full", (k) => { const g = k.seenBy("Mo"); return g.length >= 3 ? yes(["Mo", ...g], `the full Moon is seen by ${k.names(g)}`) : null; });
w("11.14", "longevity", SAFE, "H1 of soft; H1 seen soft", many(3, (k, g) => k.able(g) && k.soft(g), "gentle and strong"), many(1, (k, g) => k.unable(g) && k.hard(g), "hard and weak"));
w("11.16", "longevity", SAFE, "Ra in 1; As sign Ar Ta Cn");
w("11.17", "longevity", SAFE, "Mo softSign; Mo navSoft; Mo seen soft; Mo waning");
w("11.18", "longevity", SAFE, "all kind in 6 7 8 from Mo");
w("11.19", "longevity", SAFE, "Mo hardSign; Mo seen h:Mo; Mo navSoft");
w("11.20", "longevity", SAFE, "h:Mo in 1; h:Mo seen soft or Mo exalted; Mo seen Ve");
w("11.21", "longevity", SAFE, "Mo exalted/own/friendly; Mo seen soft; Mo untouch hard; Mo waxing");

// ================================================================ 12. lives of middle length, and long ones
// The verses that promise thousands of years through elixirs and sacred formulas (12.52 to the end) are left out.
const years = (n: string, more = "") => `death${+n >= 60 ? "+" : "-"}[longevity] Lives to about ${n}.${more}`;
w("12.2", "longevity", years("33"), "Mo of Ma; Mo in 1; Mo seen hard; no kind in angle");
w("12.3", "longevity", years("33"), "L8 hard; L8 with Mo; L8 in kt; hard in 10");
w("12.4", "longevity", years("33"), "Sa in 1; Sa with Mo; Ma sign Aq");
w("12.5", "longevity", years("37"), "H1 hemmed; L1 sign Ge; Ju in 4");
w("12.5", "longevity", years("42"), "L8 in 1; L8 with Ma or Ma in 8 12; Ma fixed");
w("12.6", "longevity", years("44"), "Ju in angle; Sa in 10; As movable");
w("12.8", "longevity learning wealth", years("44", " || +[learning wealth] Rich and learned in many books."), "Sa in 10; Ju in 7 or Sa in 1; Sa exalted; Ju in 7; Sa able");
w("12.9", "longevity", years("47"), "L1 in 8; L1 with hard; no kind in angle");
w("12.10", "longevity", years("45"), "h:Mo in 8; h:Mo with hard; L8 in 6; L8 with hard; L8 unseen soft | L8 able");
w("12.11", "longevity work", years("48", " || +[work] Comes to rule land."), "Mo in 1; Mo sign Ar; Mo seen soft; Mo unseen hard; Mo waxing");
w("12.12", "longevity character learning", years("52", " || +[learning character] Learned in the highest knowledge, and of good conduct."), "Sa in 1; H1 with 2 seven; Mo in 8 12");
w("12.13", "longevity", years("57"), "Ju in 1; As sign Sg; Ma in 8; Ma with Ra or Ju in 1; Ju own; Ma in 8");
w("12.13", "longevity", years("58"), "L8 in 7; Mo in 6 8; Mo with hard or L8 in 7; Mo with hard; Mo in 10");
w("12.14", "longevity learning character", years("60", " || +[learning character] Knows the meaning of books, and does good."), "L8 with Ju; Ju in 1 or Ju sign Aq; Ju with hard; Ju in angle");
w("12.15", "longevity family", "death-[longevity] Dies by fire. || conduct-[family] Ruins the family line.", "L1 in 8; L1 with hard; hard in angle; L1 of Su/Ma | L1 with Su/Ma; L1 untouch soft or L1 in 12; hard in angle; Ma in 8");
w("12.16", "longevity work", years("60", " || +[work] Comes to rule."), "Sa in 1; Mo in 4; Ma in 7; Su in 10");
w("12.17", "longevity work wealth", years("60", " || +[work wealth] A rich ruler of land."), "Ve in 1; Ju in 5; H1 seen Mo | H1 seen Ju or Ju in 5; H1 seen Me Mo | H1 seen Me Ju | H1 with Ve Me");
w("12.18", "longevity work", years("60", " || +[work] Comes to rule land."), "Ve in 1; Me Sa in angle; 1 seven in 3 11", up(1));
w("12.19", "longevity work wealth fame", years("66", " || +[work wealth fame] A ruler with fame and money."), "L1 h:Mo in 8; L8 in angle or L1 same h:Mo; L1 in 8; L8 in angle");
w("12.20", "longevity work", years("68", " || +[work] Comes to rule land."), "Su in 10; Su with Mo; Sa in 1; Ju in 4");
w("12.21", "longevity wealth", years("66", " || +[wealth] Rich and happy."), "Ju in 1; Ju with Me Su; Mo in 12 or Ju in 1; Ju with Me Su; Sa sign Pi");
w("12.22", "longevity learning", years("65", " || +[learning] First among those who know."), "Mo in 1; Mo sign Cn; Su in 7 | Sa in 7");
w("12.23", "longevity learning character", years("70", " || +[learning character] Learned, wise and devoted to duty."), "Sa fallen; Sa in kt; Me/Ju/Ve in angle; Su in angle | Me in angle");
w("12.24", "longevity", years("70"), "no soft in 8; kind in angle; L1 in angle; H1 seen L1/hard or L1 in 7; kind in angle; no soft in 8; H1 seen hard");
w("12.25", "longevity", years("70"), "Ma in 5; Su in 7; Sa fallen or Ma in 5; Su in 7; Sa foe");
w("12.27", "longevity", LONG, "all seven in 1 2 3 4 5 6 or all seven in 7 8 9 10 11 12");
w("12.28", "longevity wealth character", "death+[longevity] Lives to about 80. || +[wealth character] Bright, good and prosperous.", "all kind in 1 2 3 4 5 6; all fierce in 7 8 9 10 11 12");
w("12.29", "longevity self", years("80", " || +[self] Happy, but only after hard years."), "Me in angle; Mo in 9 5; Sa in 9 10");
w("12.30", "longevity fortune", "death+[longevity] Lives long. || +[fortune] The highest fortune.", "As sign Ar Ge Le Li Sg Aq", many(6, (k, g) => k.odd(g), "in odd signs"), "Mo odd; Mo waxing");
w("12.31", "longevity fortune", "death+[longevity] For a woman: lives long. || +[fortune] For a woman: fortunate.", "As sign Ta Cn Vi Sc Cp Pi", many(6, (k, g) => !k.odd(g), "in even signs"), "Mo even; Mo waxing");
w("12.34", "longevity", years("80"), "Ju in angle; Ju with Mo; Ju seen soft; all fierce in 10 11 12 or Ju in angle; Ju with Mo; all fierce in 10 11 12");
w("12.35", "longevity", years("86"), "2 kind in angle; no hard in 8; Mo in 6");
w("12.36", "longevity work", "death+[longevity] Lives long. || +[work] Master of thousands of villages.", "all fierce in 3 11 6; Mo in 6 8; Ju in angle");
w("12.37", "longevity work", "death+[longevity] Lives long. || +[work] Self-controlled, with fortune; some say a ruler.", many(5, (k, g) => [1, 4, 5, 7, 8, 9, 10].includes(k.h(g)), "in the angles, trines and the eighth"), "H1 touch soft; L1 able");
w("12.38", "longevity", "death+[longevity] Lives to a hundred, in good health.", "Ju in angle from L1; no fierce in kt");
w("12.39", "longevity", years("70"), "Ju in angle from L1");
w("12.40", "longevity work wealth", "death+[longevity] Lives to a hundred. || +[work wealth] Gains wealth and leads many.", "Ju in angle; Su Ma in 1 or Ju in angle; Su Ma in 8");
w("12.41", "longevity", "death+[longevity] Lives to a hundred.", "As sign Pi; 4 seven in angle", so((k) => k.deg("As") >= 80 / 3, () => "the last navamsa of Pisces rises"));
w("12.42", "longevity", "death+[longevity] Lives to a hundred.", "Mo in 1; Mo navOwn | Mo sign Pi Cn; Mo lone any; 4 seven in angle or As sign Le; 4 seven in trine");
w("12.43", "longevity", "death+[longevity] Lives the longest life there is.", "As sign Ta Cn; Ju in 1", up(3));
w("12.43", "longevity", "death+[longevity] Lives the longest life there is.", "Ma exalted; Ju exalted; 3 seven in angle");
w("12.44", "longevity learning fame", "death+[longevity] Lives long. || +[learning fame] Learned and well known.", "Ve in 4; Ju in 1; Sa with Mo; Sa in 10");
/** The rising half of a sign is later than the planet's, in the same sign. */
const before = (g: Graha, s: number): Cond => (k) => (k.sign("As") === s && k.sign(g) === s && k.deg("As") >= 15 && k.deg(g) < 15 ? yes([g], `${k.name(g)} is in the first half of ${k.signName(s)} and the second half rises`) : null);
const LAST = "death+[longevity] Lives the longest life there is.";
w("12.45", "longevity", LAST, before("Ma", 9), "Ju in angle; Ju with Mo");
w("12.46", "longevity", LAST, or(before("Ma", 2), before("Ju", 8)));
w("12.47", "longevity", LAST, "Sa in angle; Ve with Mo; Ve in 9 | Ve in 10");
w("12.47", "longevity", LAST, before("Me", 5));
w("12.48", "longevity", "death+[longevity] Lives beyond a hundred.", up(3));
w("12.48", "longevity", LAST, "all fierce in 3 6 11; Me in 8 | Me in 12");
w("12.49", "longevity", LAST, "Sa in 1; Ju in angle; Ve in angle or Sa in 1; Sa able; Ju in angle");
w("12.50", "longevity character", "death+[longevity] Lives beyond a hundred. || +[character] Does good.", before("Ma", 2), "Ju in 1; Ve Me in angle");
w("12.50", "longevity character", "death+[longevity] Lives beyond a hundred. || +[character] Does good.", before("Ma", 2), "Ju in angle");

// ================================================================ 13 to 15. the states of planets, and the period of each
// Inside a chapter the count starts again with each planet: 13.2 the Sun, 13.3 the Moon; 14 Mars, 14.2 Mercury; 15 Jupiter, 15.2 Venus, 15.3 Saturn.
// "Combust" stands for "gone to the Sun", "retrograde" for strength of motion, and the house where a planet has its strength of direction for that strength. Verses on strength of place, time, nature and sight
// (13.2.36 to 42, 13.3.35 to 40, 14.35 to 42, 14.2.36 to 42, 15.38 to 41, 15.2.35 to 38, 15.3.36 to 38) are left out where a chart does not show them one by one. 13.13 (a planet beaten in war) needs the latitudes; 13.3.8 (the Moon in a great foe's sign) cannot happen, since the Moon has no foe by nature.
type Told = [verse: number | string, cond: string, topics: string, text: string];
/** What a planet's own period brings in each state of that planet. Company with the Sun is too common to count against Mercury. */
const dasha = (g: Graha, at: string, rows: Told[]) => { for (const [v, told, topics, text] of rows) { const s = `${at}.${v}`, cond = told.replace("with hard", `with ${["Su", "Ma", "Sa", "Ra", "Ke"].filter((x) => x !== g && !(g === "Me" && x === "Su")).join("/")}`); if (cond) per(g, s, topics, text, /^(thin|full)$/.test(cond) ? cond : cond.split("; ").map((x) => (/^\d/.test(x) ? `${g} in ${x}` : `${g} ${x}`)).join("; ")); else per(g, s, topics, text); } };
for (const g of SEVEN) dasha(g, "13", ([
  [6, "exalted", "work wealth", "+ Rank, drive and courage; money and vehicles; joy of partner and children; honour from kin and rulers."],
  [7, "own", "health wealth", "+ Good health, money and comfort from the ruler, learning, a good name, land and children."],
  [8, "friendly", "wealth learning", "+ Clothes, land, scents, children and money; hears of duty and old lore, sings, and gives."],
  [9, "softSign; with soft", "wealth learning", "+ Comfort and courage, land, partner and children, learning and duty, and honour from rulers."],
  [10, "fallen", "work family", "loss-[work] Loses position, falls out with kin, and lives by mean work, ill and forsaken."],
  [11, "foe", "travel mind", "- Griefs of many kinds, life abroad away from kin, and fear of thieves, fire and rulers."],
  [12, "with hard", "health mind", "illness- A troubled mind, harm to the father, partner and children, and loss by thieves."],
  [14, "combust", "fame wealth", "loss- Learning, good name, partner, money and land are lost in many ways."],
] as Told[]).filter(([, cond]) => !(g === "Su" && cond === "combust")));
dasha("Su", "13.2", [
  [1, "deep", "work wealth", "+ Good works, money, land, partner and children, a good name, courage, honour from the ruler, and good company."],
  [2, "exalted", "wealth travel", "~ Cattle, grain and money grow; much coming and going, and quarrels with kin lead to another country."],
  [3, "exalted", "work rivals", "~ A living from the ruler, honour, and a carriage with drums before it; but people turn on each other."],
  [4, "climbing", "fame wealth", "+ Greatness, fame and joy; helps others; partner, children, land, cattle, horses and crops."],
  [5, "sinking", "wealth rivals", "loss- Crops, money, house and what is dear are lost; thieves, fire, quarrels, the ruler's anger, and a move abroad."],
  [6, "fallen", "fame family", "loss- Honour and money are lost by the ruler's anger; loss through kin, children and friends, and a bad name."],
  [7, "lowest", "home family", "death- Disaster, the home left behind, life abroad, death of elders, and loss of partner, children and land."],
  [8, "root", "wealth work", "+ Fields, money, partner, children and kin; the ruler's shelter, rank, and the wish of the heart."],
  [9, "own", "fame wealth", "+ Joy of kin, good crops, wealth, fame, learning, and honour from the ruler."],
  [10, "worstfoe", "wealth rivals", "loss- Money and partner are lost; cattle, friends and father suffer, and people on every side turn hostile."],
  [11, "plainfoe", "wealth rivals", "loss- Sorrow; children, money and partner are lost; trouble from ruler, fire and thieves, and a dispute with parents."],
  [12, "plainfriend", "fame wealth", "+ Honoured by friends, children and ruler; a house of one's own, good company, vehicles, clothes and ornaments."],
  [13, "goodfriend", "wealth marriage", "+ Great comfort; partner, children, grain, money, carriages, clothes and ornaments."],
  [14, "evensign", "wealth health", "~ Crops, land, grain, cattle, clothes and comfort; but worn by debt or a fight, and partner and children are vexed."],
  [17, "with hard", "mind wealth", "- The mind is always worn; poor food and clothes, mean ways, little money, and a thin body."],
  [18, "with soft", "wealth mind", "+ Comfort, land, money, clothes, good friends, a polished tongue and kind speech."],
  [19, "seen soft", "learning fame", "+ Learning, fame, partner and children, a bright look, the comfort of parents, and honour from the ruler."],
  [20, "seen hard", "family health", "loss- Great sorrow, loss of parents, harm to partner and children, and fear of thieves, fire and ruler."],
  [21, "in angle", "work home", "loss-[work home] Punished by the ruler, loses position, is parted from kin, and the crops fail."],
  [22, "in trine", "mind father", "death-[mind father] An unsettled mind, a slight from the ruler, comfort gone, the father's death, and work left half done."],
  [23, "navExalted", "wealth father", "~ A living won by personal courage, fortune, pleasures, partner and clothes; but a loss in the father's line."],
  [24, "navFallen", "wealth health", "illness- Partner, money and land are lost; life abroad, forsaken by one's own, with fevers and urinary illness."],
  [25, "", "learning father", "illness~ It opens with grief and the father's illness, costs cattle and money in the middle, and ends with learning and greatness."],
  [26, "6", "health wealth", "illness- Loss of money and much grief; swellings, wasting, loose bowels, and urinary illness."],
  [27, "8", "health work", "illness- Bodily pain, danger from fire, fevers, trouble in the eyes, cough, loose bowels, and loss of position."],
  [28, "12", "family travel", "loss- Hardship; partner, kin, children, land or parents are lost; wandering, poison, fear of the ruler, and quarrels."],
  [29, "in 2; lone soft", "wealth character", "- Grief and parting from kin, harsh speech and anger; partner and money are lost, and the ruler is feared."],
  [30, "3", "self siblings", "~ Courage, great comfort, the ruler's honour and money; but ill will with brothers and trouble for them."],
  [31, "4", "home wealth", "loss- Comforts, land, servants and crops are lost; a fall from position or from a vehicle; thieves, poison and fire."],
  [32, "7", "marriage health", "illness- The partner falls ill or dies; poor food without milk or ghee."],
  [33, "10", "work fame", "+ Rank and money, courage, success with fame, victory in disputes, and the ruler's honour."],
  [34, "11", "gains children", "+ Money, good works, success, joy of partner and children, vehicles, clothes, ornaments and bodily ease."],
  [43, "cruel60", "work health", "death- Loss of position, fear of ruler and thieves, anger, headaches, and the death of the father or his like."],
  [44, "kind60", "fame learning", "+ Red cloth and ornaments, a title, the ruler's honour, and knowledge of scripture and law."],
  [45, "Paravata", "fame wealth", "+ Great fame, more kin, money, the ruler's honour, children, good friends and a good partner."],
  [47, "nooseThird", "health mind", "illness- Danger from poison, fire or the ruler, and griefs of many kinds."],
  [48, "exalted; navFallen", "wealth family", "loss- Partner and money are lost, quarrels break out in the family, and the father and elders suffer."],
  [49, "fallen; navExalted", "self work", "~ Great comfort and the burden of rule, with a little trouble at the end."],
]);
dasha("Mo", "13.3", [
  [1, "deep", "fame wealth", "+ Flowers and fine clothes, greatness, partner, money, children, and a glad heart."],
  [2, "exalted", "wealth travel", "~ Children, partner, money, sweet food, clothes and ornaments; travel abroad, and quarrels with one's own people."],
  [3, "climbing", "wealth fame", "+ Partner, children, money, clothes, fame, comfort, rank and good food; worships the gods and feeds the learned."],
  [4, "sinking", "mind wealth", "loss- Partner, children, friends and comfort are lost; a troubled mind, quarrels, and danger from thieves, fire, ruler and water."],
  [5, "navFallen", "wealth work", "- Money lost in many ways, poor food, service under a mean master, and blame."],
  [6, "root", "wealth mother", "+ Money from the ruler, land, children, partner, ornaments, honour, and joy through the mother."],
  [7, "own", "wealth fame", "+ Money from farming or the ruler, comfort, honour, partner, children and kin."],
  [9, "plainfoe", "travel work", "- Vehicles, clothes and ornaments are lost; serves others abroad without kin, and is sad."],
  [10, "plainfriend", "work gains", "+ The ruler's friendship, success in work, gains from water, coloured clothes and ornaments."],
  [11, "goodfriend", "learning wealth", "+ Great comfort, learning, the ruler's honour, fields, money, partner and children."],
  [12, "evensign", "wealth family", "illness~[wealth family] Gold and land and a little comfort; but kin fall ill and there is travel abroad."],
  [13, "fallen", "mind wealth", "loss- Disaster, money lost, life in the woods, chains or jail, hunger, and fear of thieves, fire and the ruler."],
  [14, "thin", "wealth mind", "illness- Rank, money, land, partner and friends dwindle; the mind is unhinged, one's own people quarrel, and debt grows."],
  [15, "full", "learning fame", "+ Learning, the ruler's honour, partner, children, servants, money, and gain through good works."],
  [17, "with hard", "family wealth", "loss- Fire, thieves and the ruler; loss of partner, children and kin; life abroad and wrong deeds."],
  [18, "with soft", "wealth fame", "+ Good work, cattle, land, gold, clothes, ornaments, and bathing at holy places."],
  [19, "seen hard", "work mother", "loss-[work mother] Work bears no fruit, anger grows, the food is poor, and there is parting from the mother."],
  [20, "seen soft", "fame gains", "+ Helps others and wins great fame; wishes met, kin arriving, the ruler's honour, and gains from water."],
  [21, "root", "wealth fame", "~ Much treasure, many children and a modest manner; quarrels with kin, yet becomes the chief."],
  [22, "4", "home mother", "loss~ Parted from the mother; yet comfort, vehicles, land, money from crops, fame, and poems that bear one's name."],
  [23, "7", "marriage health", "illness~[marriage health] Gains a partner, children's joy, a good bed and clothes; but urinary illness and worry."],
  [24, "10", "fame learning", "+ Fame, learning, rites, comforts of many kinds, land, children, vehicles, clothes, and respect from kin."],
  [25, "navFallen", "health rivals", "illness- A great illness, pain in feet and eyes, defeat in a fight, and loss of zeal."],
  [26, "navExalted", "wealth health", "+ Great comfort, money in many ways, the ruler's honour, and a well-fed body."],
  [27, "", "fame family", "loss~ It opens with honour, fame and comfort, costs partner or children in the middle, and ends with house, money and comfort."],
  [28, "6", "health rivals", "illness- Grief, quarrels and partings; fear of thieves, fire, ruler and water; painful urine, and loss of money."],
  [29, "8", "health travel", "illness- A wasted body, danger from water, grief, travel abroad, quarrels with all, poor food, and hardship for the mother's people."],
  [30, "12", "wealth work", "loss- The living is lost, and with it position, money and fortune; great grief."],
  [31, "2", "wealth family", "+ Money, children, partner, comfort and fortune; sweet food and drink, clothes, and bathing at holy places."],
  [32, "3", "self siblings", "+ Great comfort, much money, a firm mind, joy of brothers, crops, food, clothes and ornaments."],
  [33, "11", "gains mind", "+ Gains of many kinds, soft food and clothes, children, partner, and a playful heart."],
  [34, "combust", "marriage mother", "loss- Grief, one's own people opposed, partner lost, fear of fire and thieves, parting from the mother, and crops ruined."],
  [37, "4", "gains fame", "+ Fine things arrive from far countries; learning, the ruler's friendship, respect from kin, elephants and horses."],
  [41, "cruel60", "mind family", "loss- Much grief, loss of partner and children, the ruler's anger, disputes over learning, and quarrels with people."],
  [42, "kind60", "children learning", "+ Many children, money, victory, comfort, fame, and above all learning."],
  [43, "Paravata", "fame learning", "+ Great fame, delight in learning, comfort, worship, and bathing at holy places."],
  [44, "cruel3", "health character", "illness- Illness, and deeds that hurt cattle and the learned."],
]);
dasha("Ma", "14", [
  [1, "deep", "rivals wealth", "+ Fields, money, victory in battle, a lead over others, the ruler's honour, and merry talk with partner, children and siblings."],
  [2, "exalted", "work travel", "+ Rank, or money from the ruler; land, partner, children and friends; vehicles, and travel abroad."],
  [3, "climbing", "fame wealth", "+ Comfort, the ruler's respect, first place, courage, wishes met, fortune, and herds of cattle and horses."],
  [4, "sinking", "work rivals", "loss-[work rivals] Position and money are lost; quarrels, anger, life abroad, one's own people opposed, thieves, fire and the ruler."],
  [5, "fallen", "work family", "loss- Lives by mean work and keeps one's own people on poor food; cattle and kin are lost to ruler, fire and thieves."],
  [6, "root", "wealth siblings", "+ Sweet food and drink, clothes, ornaments, old lore and duty, joy of brothers, and gain from crops."],
  [7, "own", "wealth work", "+ Land and money, a position of command, comfort, vehicles, a second name, and the joy of brothers."],
  [8, "worstfoe", "rivals health", "illness- Quarrels and grief, the ruler's anger, one's own people opposed; illness, and trouble over land, money, partner, children and friends."],
  [9, "plainfoe", "health rivals", "illness- Hurt in battle; grief, fire, poison and the ruler; carelessness, painful urine, and illness of the eyes."],
  [10, "plainfriend", "rivals health", "illness~ Foes become friends; but thieves, fire, poor digestion, sore eyes, a land dispute, ruined crops and quarrels."],
  [11, "goodfriend", "wealth travel", "+ Land and money by the ruler's favour; clothes, rites, disputes, vows, and fortune in another country."],
  [12, "evensign", "wealth family", "- Too little money to keep the house in repair; partner, children, servants and siblings turn hostile; ruler and fire."],
  [15, "with hard", "character siblings", "conduct- Does wrong day after day; by bad ways harms worship, the learned and siblings."],
  [16, "with soft", "health rivals", "illness~ A little comfort, a thin and ailing body, disputes, victory in battle, debate, and life abroad."],
  [17, "seen soft", "wealth home", "- Land and money are lost; but if Mars then passes through a good place, the time is very good."],
  [18, "seen hard", "mind travel", "- Much grief and hardship; parted from partner and friends by the ruler's anger, and living abroad."],
  [19, "in angle", "rivals travel", "- Griefs from thieves and poison, quarrels and enmity, and a move to another country."],
  [20, "4", "home work", "loss-[home work] Loss of position, kin opposed, trouble from thieves and fire, fear of the ruler, and a hard pass."],
  [21, "7", "marriage health", "illness- Loss of the partner, and painful urine; this holds when Mars then passes through a bad place."],
  [22, "10", "work fame", "- Work goes wrong, efforts fail, and the name suffers; learning, money and honour are lost, and children and partner suffer."],
  [23, "combust", "work marriage", "loss-[work marriage] Sorrow, a partner opposed, a fall from rank, and a move abroad driven by rivals."],
  [24, "2", "wealth health", "illness~[wealth health] Money grows and the family is rich; but the ruler takes a share, and face and eyes ail."],
  [25, "3", "self siblings", "+ Comfort; rivals are destroyed; courage, money, children, partner, siblings, and honour from the ruler."],
  [25, "5", "children mind", "death-[children mind] Death of a child, a confused mind, and dullness."],
  [25, "6", "health siblings", "illness- Grief through land and siblings, and a great illness."],
  [26, "5", "fame health", "illness~[fame health] Fame and good judgement; but sore eyes, loss of money, and quarrels."],
  [27, "8", "health travel", "illness- Grief and great fear, sores on the skin, no taste for food, loss of place, and travel abroad."],
  [28, "9", "work father", "loss-[work father] A fall from position, trouble for elders, and hindrance to prayer and duty."],
  [29, "11", "gains fame", "+ Rank and money, the ruler's honour, victory and glory in battle, help given with words, and fame."],
  [30, "12", "wealth family", "loss- Money lost, fear of the ruler, and loss of place, partner, children and land; siblings live abroad."],
  [31, "navExalted", "fame work", "+ Wishes met, victory, comfort, first place, and a name for right conduct."],
  [32, "navFallen", "work wealth", "- Low company, work that goes wrong, money lost, punishment by the ruler, and a life for the belly alone."],
  [33, "", "wealth fame", "~ It opens with gains of many kinds but less honour; in the middle come fire, the ruler and thieves."],
  [34, "", "siblings health", "illness- Its end brings parting from a brother, pain to partner and children, swellings, and painful urine."],
  [37, "10", "rivals fame", "+ Fields and money from the ruler, glory in battle, cattle, land, gold, vehicles, and fame to the ends of the earth."],
  [41, "retro", "travel work", "loss- Great fear; thieves, fire and snakes, life in the woods, and a fall from position."],
  [43, "cruel60", "mind work", "loss- Great pain, jail, and the end of all power."],
  [44, "kind60", "wealth home", "+ Great comfort, land, money, grain, vehicles and good food."],
  [45, "Paravata", "marriage work", "+ Good comes: a wedding, vows, rites, and help given to all."],
  [46, "cruel3", "mind health", "illness- Pain of mind, fetters, danger from poison, and bondage."],
  [47, "exalted; navFallen", "siblings", "death- Death of a brother or sister, and danger from ruler, fire and poison."],
  [48, "fallen; navExalted", "wealth family", "+ Land, partner, money, children and friends all grow."],
]);
dasha("Me", "14.2", [
  [1, "deep", "wealth fame", "+ Rich and famous; comfort, knowledge, the lead among people, partner, children, land, and great feasts."],
  [2, "exalted", "wealth health", "+ Greatness, money, comfort, a well-fed body, grain, children, cattle, horses, and music."],
  [3, "climbing", "gains work", "+ Festive rites, cattle and horses, soft clothes, ornaments, vehicles, gains from trade, land, and help given to others."],
  [4, "sinking", "mind learning", "- Great hardship and grief, no skill, and fear of ruler, fire and thieves."],
  [5, "fallen", "learning travel", "loss- Knowledge fails, kin part and oppose, position is lost, and life abroad or in the woods is hard."],
  [6, "root", "learning fame", "+ Rank, great comfort, fame, delight in learning and scripture, and purity from hearing old lore."],
  [7, "own", "wealth gains", "+ Money and grain, trade, cattle, land, partner, children, good food, clothes and ornaments."],
  [8, "plainfoe", "rivals learning", "- Fear of rivals, the ruler's anger, no learning, service to mean people, poor food, and loss of money."],
  [9, "worstfoe", "work family", "- Disaster and grief; efforts break, kin oppose, rites are hindered, and good works fail."],
  [10, "plainfriend", "wealth fame", "+ Money comes, comfort, a second name, and prose and verse that bear one's name."],
  [11, "goodfriend", "fame wealth", "+ Greatness, the ruler's friendship, comfort, money, partner, children, and honour among kin."],
  [12, "evensign", "work health", "illness~[work health] Comfort, grain, children and clothes; but loss of rank, hindrance, no skill, and boils."],
  [15, "with hard", "wealth character", "conduct- Wrongdoing; fields, money, cattle and land are lost, and partner and children suffer."],
  [16, "with soft", "work fame", "+ Great comfort, ties to the ruler, fame, and joy from partner, children and ruler."],
  [17, "seen soft", "fame learning", "+ Great fame, honour won by learning, beauty, glory and a good name."],
  [18, "seen hard", "work travel", "loss-[work travel] Grain is lost, kin part, and after a fall from position comes life abroad in another's service, with quarrels."],
  [19, "in angle", "fame wealth", "+ The ruler's friendship, money, grain, partner, children, rites, honour, good food, a good bed, clothes and ornaments."],
  [20, "1", "fame work", "+ Honour, crops, vehicles and fortune, a carriage with drums and music, bathing at holy places, and fame in the world."],
  [21, "2", "learning wealth", "+ Learning and great fame, fortune like a ruler's, and first place at court."],
  [22, "3", "mind health", "illness~[mind health] Dullness, a living made by song, swellings and trouble with food; yet honour from the ruler."],
  [23, "4", "home mother", "death- House, grain and comfort are lost, the mother is ill or dies, efforts break, and position is lost."],
  [24, "5", "mind work", "~ A harsh mind and great hardship, a mean living; money comes with toil from the ruler's service."],
  [25, "6 8 12", "health", "illness- Many skin troubles, itch and jaundice, a thin body, and danger to life from ruler, fire or thieves."],
  [26, "12", "health marriage", "illness- A body that fails, ill will with partner and kin, the ruler's anger, and a sudden fear of death."],
  [27, "7", "marriage learning", "+ Children, partner, money, delight in learning, clean clothes, a title, and the ruler's friendship."],
  [28, "9", "fortune wealth", "+ Fortune rises; partner, children, money, bathing at holy places, prayer, gifts and rites."],
  [29, "10", "work fame", "+ Comfort from the ruler, writings that bear one's name, a second name, partner, children and money."],
  [30, "11", "fame gains", "+ Worships the gods and honours the learned; wide rule, the lead among people, poetry, and vows with one's own people."],
  [31, "11", "gains wealth", "+ Money comes in many ways: by gift, by the ruler's honour, by crops, and by thought given to trade."],
  [32, "navExalted", "mind home", "+ Comfort and ornaments, a glad heart, a lovely house, zeal, courage, and holy bathing."],
  [33, "navFallen", "work fame", "- Lives by mean work, in another's service, and is mocked."],
  [34, "", "wealth fame", "~ It opens with money and grain, brings the ruler's honour in the middle, and ends in quarrels with one's own people."],
  [35, "combust", "mind health", "illness- Many griefs of mind, one's own family opposed, blame, and illness of the eyes and ears."],
  [38, "1", "wealth fame", "+ Rich and wise to the ends of the land, a friend of nearby rulers, with scents and garlands."],
  [41, "retro", "fortune wealth", "+ Fortune, partner, children and money; hears old lore, gives, and bathes in the sea."],
  [43, "cruel60; unseen soft; lone soft", "rivals mind", "- Great fear, from thieves, fire and the ruler."],
  [44, "kind60", "work character", "+ Gains rank and great comfort; gentle to every being; crops, children and money."],
  [45, "Paravata", "fame learning", "+ High honour from the ruler, scents, clothes and garlands, learned meetings, and trusted counsel."],
  [46, "cruel3", "work rivals", "loss-[work rivals] Fear of thieves, fire and the ruler, loss of position, and great danger."],
  [47, "exalted; navFallen", "fame work", "loss-[fame work] Gives rank, comfort and fame, and takes them away at once."],
  [48, "fallen; navExalted", "self fortune", "~ Bad at first, good at the end."],
]);
dasha("Ju", "15", [
  [1, "deep", "work fame", "+ Rank, great comfort and fame; a glad heart, horses and elephants, a crowning, and the headship of the family."],
  [2, "exalted", "work travel", "~ Fortune rises by the ruler's honour, with travel abroad and great authority; yet griefs wear the body thin."],
  [3, "climbing", "fame wealth", "+ Greatness, money and land, song, partner and children, the ruler's honour, and glory by one's own strength."],
  [4, "climbing", "work mind", "+ A lord or the head of a district, enriched by the learned and by rulers; clever, bright, and skilled in policy."],
  [5, "sinking", "fortune", "~ Comfort comes and goes: now glory, now rank, and now their loss."],
  [6, "lowest", "home work", "loss-[home work] The household breaks up with ill will on all sides, the crops are ruined, and one serves another."],
  [7, "root", "work wealth", "+ Rank, money, land, partner, children, vehicles, money won by one's own strength, and a seat of honour."],
  [8, "own", "wealth learning", "+ Money, grain, comfort and clothes from the ruler; gives sweet food; poetry, holy lore and scripture."],
  [9, "worstfoe", "mind wealth", "loss- Sorrow and dispute; land, money and partner are lost; grief from ruler, fire, thieves and illness."],
  [10, "plainfoe", "wealth family", "~ Fields, money, a good bed, clothes and the ruler's honour; but pain for partner, children, servants and siblings."],
  [11, "goodfriend", "fame work", "+ Honoured by rulers; rides with the sound of drums, with a fortune that reaches the ends of the land."],
  [12, "plainfriend", "fame learning", "+ The ruler's friendship, fame, victory in learned debate, good food, scents, clothes, and help given to others."],
  [13, "evensign", "wealth work", "~ Modest fortune from the ruler; crops, money, cattle, land, fine clothes and ornaments."],
  [16, "with hard", "character wealth", "conduct~ Hides wrong in the heart and shows good deeds outside; yet land, money, partner and children bring joy."],
  [17, "with soft", "work fame", "+ A carriage from the ruler, soft clothes, money by gift or honour, and gain by rites and good ways."],
  [18, "seen hard", "self wealth", "~ A little comfort and courage, fame here and ease there; some money comes, and it goes again."],
  [19, "seen soft", "travel fortune", "+ Money from a ruler in another country, worship, holy bathing, and honour for teachers."],
  [20, "in angle", "work fame", "+ Rank, land, partner, the ruler's honour, comforts of many kinds, care for many people, and first place."],
  [21, "1", "self fame", "+ Comfort, clothes, ornaments, a carriage with drums, and a train of horses, elephants and soldiers."],
  [22, "4", "home work", "+ Vehicles and the ruler's friendship; with a royal yoga in the chart, kingship, and otherwise something like it."],
  [23, "7", "marriage travel", "+ Joy of partner, money and children; travel abroad, victory in battle, deep prayer, and good works."],
  [24, "10", "work fame", "+ Rank is gained, say the sages; or else money, partner, children, good works and royal favour."],
  [25, "5", "children learning", "+ Prayer with sacred words, great comfort, a child, the ruler's honour, and study of the Vedanta."],
  [26, "in trine", "children wealth", "+ Partner, children, grain, money, good judgement, soft food, silk clothes, vehicles, and ease at home."],
  [27, "navExalted", "fame wealth", "+ Fortune rises, the ruler's honour, coral, pearls and gems, and friendship with everyone."],
  [28, "navFallen", "health work", "illness- Fear of the ruler, swellings, distaste and itch, loss of position, kin opposed, and grief from one's own family."],
  [29, "combust", "health character", "illness- Sudden fever and wasting, illness in the upper body, bad conduct, and a scattered life."],
  [30, "", "fame children", "~ It opens with the ruler's honour and comfort, gives partner and children in the middle, and ends in hardship."],
  [31, "2", "wealth learning", "+ Money grows, the ruler's honour, debate at court, help to all, victory and comfort."],
  [33, "3", "siblings wealth", "+ Joy of brothers, money from the ruler, comfort, scents, garlands and clothes."],
  [34, "6", "health marriage", "illness~[health marriage] At first health, and a partner and children; at the end, trouble over partner and money, thieves, and illness."],
  [35, "8", "work marriage", "loss~[work marriage] Comfort, but one's own kin are lost; loss of position, life abroad, and at the end honour, partner and children."],
  [36, "11", "gains rivals", "~ Rank, much money, partner and children; but the ruler is opposed and one's own kin turn hostile."],
  [37, "12", "travel work", "~ Gains vehicles and the like; lives abroad, weighed down by hardships of many kinds."],
  [38, "1", "fame", "+ Renowned in the world."],
  [40, "retro", "wealth rivals", "+ Great wealth, partner and children, victory in battle, the ruler's friendship, scents, clothes and fine talk."],
  [42, "cruel60", "work mind", "- Great hardship, the ruler's anger, and contempt."],
  [43, "kind60", "home family", "+ Great comfort, a vehicle, honour among kin, rites, weddings and other good events."],
  [44, "Paravata", "wealth", "+ Great comfort, soft food, silk clothes, gold, and ornaments."],
  [45, "nooseThird", "marriage rivals", "loss- Bondage, jail and fetters, and quarrels with the partner."],
  [46, "exalted; navFallen", "fortune", "loss-[fortune] Great fortune comes and is lost at that very moment."],
  [47, "fallen; navExalted", "fortune", "+ Fortune returns even after it has been ruined."],
]);
dasha("Ve", "15.2", [
  [1, "deep", "wealth marriage", "+ Enjoys what is dear: garlands, clothes, good food and bed, partner, children and money."],
  [2, "exalted", "father mother", "death~ Loss of money, a contrary faith, the death of parents, grief, and pain in the head; yet the ruler's honour."],
  [3, "climbing", "wealth mother", "loss~[wealth mother] Grain, clothes, ornaments, beauty and success in work; but one's own people oppose, and the mother or her like is lost."],
  [4, "sinking", "health wealth", "illness~[health wealth] Money comes; but illness among the family, a troubled mind, and pain of the heart."],
  [5, "lowest", "health work", "illness- Worn by worry and illness, always busy with work that bears no fruit; pain to self, partner and children."],
  [6, "root", "work fame", "+ Great authority; clever in buying and selling, rich, famous, and one who knows the rules."],
  [7, "own", "wealth fame", "+ Partner, children, friends, money and courage; always eager, serves the gods, helps others, and grows great."],
  [8, "worstfoe", "family health", "illness- Children, money and partner are lost; a broken household, a worn body, wasting, sore eyes, and loose bowels."],
  [9, "plainfoe", "wealth character", "loss- Children, money and partner are lost; the ruler's anger, and wrong deeds."],
  [10, "plainfriend", "learning wealth", "+ Helps others, knows the arts and the rules, and spends on gardens, crops, gods and people."],
  [11, "goodfriend", "fame wealth", "+ The ruler's honour and comfort, cattle and horses, and the company of great elephants."],
  [12, "evensign", "health fame", "illness~[health fame] Urinary illness, swellings and sore eyes, little comfort, fear of ruler, fire and thieves; yet writings in one's own name."],
  [15, "with hard", "work rivals", "conduct- Loss of position, kin opposed, lapses of conduct, love of quarrels, and loss of crops and land."],
  [16, "with soft", "fortune wealth", "+ Fortune, friends, children, grain, the ruler's honour, horses and elephants, coral, pearls and gems."],
  [17, "seen hard", "fame marriage", "loss-[fame marriage] Honour and money are lost; grief, a partner opposed, a fall from position, life abroad, and one's own work neglected."],
  [18, "seen soft", "wealth fame", "+ Money and the ruler's honour, authority over people, a fine body, and joy of partner, friends and children."],
  [19, "in angle", "self wealth", "+ Vehicles, clothes, gems and a fine body; rank, money, land, crops and arms; life in forts and woods, and holy bathing."],
  [20, "1", "fame wealth", "~ The ruler's honour, gems, cattle and crops, and great zeal; but also slander."],
  [21, "4", "home work", "+ Rank, great comfort and a vehicle; crops, money, cattle and children grow, with glory and fame."],
  [22, "7", "marriage health", "illness- Loss of the partner, or life abroad; urinary illness and swellings, and a falling away of money, children and kin."],
  [23, "10", "work learning", "+ Learning, money and the ruler's respect; fortune, a bright body, and fame on every side."],
  [24, "in trine", "fame father", "+ Honoured by the ruler, with gain from rites, joy of teacher and father, and a good name."],
  [25, "5", "children fame", "+ The birth of a child, fame, the ruler's honour, and help given to all."],
  [26, "2", "wealth character", "~ Money is lost and money comes; good food, charming talk, help to others, and the ruler's honour."],
  [27, "3", "self siblings", "+ Courage, zeal and a generous heart; bright clothes, ornaments, a vehicle, and great fortune for siblings."],
  [28, "6", "health family", "illness- Grain, money, kin, children and siblings are lost; a great illness, and fear of foes, ruler, fire and thieves."],
  [29, "8", "health wealth", "illness~[health wealth] Weapons, fire, thieves and wounds; yet now a little comfort, now money, and now fame from the ruler."],
  [30, "11", "gains fame", "+ Scents, clothes and the ruler's honour; joy of children and money, trade in crops, gifts, and verses in one's own name."],
  [31, "12", "wealth mother", "loss~[wealth mother] Grain, money and the ruler's honour; but loss of place, life abroad, and parting from the mother."],
  [32, "of Ju", "family mother", "loss- Partner, children and land are lost; always anxious at work, sad at heart, with the mother in trouble."],
  [33, "combust", "marriage family", "loss- Sorrow in the family, good things held back, loss of the partner, parting from siblings, and quarrels."],
  [34, "sign Le", "mind work", "illness-[mind work] Troubles of many kinds and grief of mind; worn by toil and illness over work that bears no fruit."],
  [35, "4", "fame wealth", "+ Great fame, children, money, partner and clothes."],
  [37, "retro", "fame work", "+ High honour from rulers, a carriage with drums, bright clothes, ornaments, and rank."],
  [39, "cruel60", "rivals wealth", "- Disaster; fear of thieves, fire and the ruler; quarrels; cattle and land are lost."],
  [40, "kind60", "home fame", "+ Great comfort; builds wells, gardens and ponds, and worships the gods."],
  [41, "Paravata", "wealth family", "+ Great comfort, a vehicle, the ruler's honour, brothers, partner and money."],
  [42, "cruel3", "rivals", "loss- Fear of weapons, jail, great hardship, and danger from fire."],
  [43, "exalted; navFallen", "work", "loss-[work] Great hardship, and the loss of rank or of place."],
  [44, "fallen; navExalted", "wealth gains", "+ Crops, cattle, land, trade, money and grain grow."],
]);
dasha("Sa", "15.3", [
  [1, "deep", "work father", "death~ Head of a village, a council or a district, and merry; but the father dies and kin quarrel."],
  [2, "exalted", "work mind", "illness- Loss of one's country, a sick mind and grief; trade, vigour and crops fail, and the ruler is opposed."],
  [3, "climbing", "work wealth", "+ Fortune from the ruler, gains from trade, crops and land, cattle, horses, vehicles, partner and children."],
  [4, "sinking", "work wealth", "loss- Position, partner, children and money are lost; fortune fades, the ruler is angry, and one serves, with sore eyes."],
  [5, "fallen", "family work", "loss- Partner, children and siblings are lost; hard toil in the fields, and a living made by mean work."],
  [6, "root", "travel work", "~ Life abroad and in the woods for a time; then a second name and the headship of an assembly or a town; partner and children turn cold."],
  [7, "own", "self fame", "+ Strength, courage and fame; the ruler's shelter, gold, ornaments, land, patience, and comfort to match one's worth."],
  [8, "worstfoe", "work rivals", "loss-[work rivals] Loss of position, kin opposed, fear of thieves, work hindered, and servants, partner and children angry."],
  [9, "plainfoe", "wealth health", "loss- Land and crops are lost, with a fall from position, feuds, and pain of body."],
  [10, "plainfriend", "learning work", "~ Knows crafts and their worth; knowledge, strength and glory, with both grief and greatness."],
  [11, "goodfriend", "wealth fame", "+ Comfort, the ruler's honour, partner, children and money, and trade in cattle, crops and buffaloes."],
  [12, "evensign", "mind health", "illness~[mind health] An even mind toward partner, children and friends; trouble for servants, a feud with kin, wasting, and bile."],
  [15, "with hard", "character rivals", "conduct- Hidden wrongs, and quarrels with thieves and mean people."],
  [16, "with soft", "learning wealth", "+ Knowledge above all; helps others, gains fortune from the ruler, dark grain and iron."],
  [17, "seen hard", "family fame", "loss- Servants, money, partner, children and siblings are lost; slander, and poor food."],
  [18, "seen soft", "wealth work", "~ At first partner, children, servants and money; later greatness with hardship, and loss of cattle, land, trade and crops."],
  [19, "in angle", "family mind", "death- Quarrels, toil and pain, and death among children, friends, partner or kin."],
  [20, "1", "health work", "illness- Pain of body, loss of position, life abroad, the ruler's anger, and headaches."],
  [21, "4", "mother home", "death- The mother and her people are lost, the house burns, position falls, and thieves and the ruler trouble one."],
  [22, "7", "rivals health", "illness- Trouble from rivals, painful urine, and great hatred."],
  [23, "10", "work travel", "loss-[work travel] Work is ruined; another country, a fall from position, fetters, and pressure from the ruler."],
  [24, "2", "wealth health", "illness- Money is lost; sore eyes, the ruler's anger, a burning mind, and no wish for food."],
  [25, "3", "wealth siblings", "loss~[wealth siblings] Crops, cattle and money; a dull mind and then zeal; but loss among brothers."],
  [26, "5", "children mind", "death-[children mind] Loss of a child, a sick mind, the ruler's anger, loss of servants, and disorder over kin, partner and money."],
  [27, "6", "rivals health", "illness- Trouble from foes, illness, thieves and poison; house and fields are lost."],
  [28, "8", "family wealth", "loss- Children, partner, money and servants are lost, and cattle, buffaloes and land with them."],
  [29, "9", "father travel", "death-[father travel] Loss of parents and of the teacher, life abroad, and deaths in one's own family."],
  [30, "11", "gains family", "+ Gains of many kinds, comfort and honour; joy of partner, children and servants, and money from crops."],
  [31, "12", "travel rivals", "loss- Fear of thieves, fire and the ruler; many troubles, life abroad, and the loss of one's own kin."],
  [32, "combust", "family work", "- One's own people turn hostile, servants and children oppose, and great efforts go wrong."],
  [33, "navFallen", "work mind", "- Lives by mean ways in everyone's service; grief over money, partner and children."],
  [34, "navExalted", "fortune work", "+ Comforts, joy and fortune of many kinds, travel abroad, and the headship of a village, council or district."],
  [35, "", "mother travel", "death- It opens with great grief and the loss of the mother; then life abroad; it ends in another's house on another's food."],
  [37, "7", "fame family", "loss~ Children, money and fame from far countries; but loss of partner or siblings, and kin opposed."],
  [39, "retro", "work siblings", "loss-[work siblings] Deeds bear no fruit, efforts break, grief comes, and brothers are lost."],
  [40, "cruel60", "work mind", "loss-[work mind] Great fear, the ruler's anger, a fall from position, and jail."],
  [41, "kind60", "wealth family", "~ Great comfort, partner, children, money and plenty; but quarrels with kin."],
  [42, "Paravata", "fame wealth", "+ Comfort, high honour from the ruler, and bright clothes and ornaments."],
  [43, "cruel3", "health rivals", "illness- Great fear: hanging, poison, and danger from ruler, thieves and fire."],
  [44, "fallen; navExalted", "self fortune", "~ Grief as it opens, comfort as it ends."],
  [45, "exalted; navFallen", "self fortune", "~ Comfort as it opens, hardship as it ends."],
]);
// A planet that shares a house with one in its fall, or in its exaltation.
for (const [g, low, high] of [
  ["Su", ["13.2.15", "work wealth", "- Lives by mean work; partner, children, grain and cattle are given up, and the mind is troubled."], ["13.2.16", "fortune learning", "+ Wishes met, holy bathing, praise of Vishnu, walls and wells built, and old books heard."]],
  ["Mo", null, ["13.3.16", "mind marriage", "+ A clear mind and joy, with partner, children and servants."]],
  ["Ma", ["14.13", "mind work", "- A deeply troubled mind, service to others for another's food, loss in the family, and danger from ruler, fire and thieves."], ["14.14", "wealth family", "~ A little comfort, food, clothes and drink; a living with toil, the ruler's respect, and pain for partner and children."]],
  ["Me", ["14.2.13", "work mind", "illness-[work mind] Great hardship, fear for one's position, loss of kin and of work, and a sick mind."], ["14.2.14", "fortune learning", "+ Great comfort; fortune rises; learning, trade, cattle and crops."]],
  ["Ju", ["15.14", "mind work", "illness-[mind work] A sick mind, service to others, slander, and children opposed."], ["15.15", "home fame", "+ Great comfort; builds many towers and halls, and is honoured by the ruler."]],
  ["Ve", ["15.2.13", "fame rivals", "- Great fear, and false blame that follows from wrong deeds."], ["15.2.14", "work wealth", "+ Rank, greatness, the lead in battle, gold, clothes, gems, ornaments, and a carriage with drums."]],
  ["Sa", ["15.3.13", "work mind", "- Great fear, partings and fasting, and a living made by mean work."], ["15.3.14", "work wealth", "~ Great comfort, a little power and gain from crops; but servants and money are lost."]],
] as [Graha, [string, string, string] | null, [string, string, string]][]) for (const [row, state, word] of [[low, "fallen", "in its fall"], [high, "exalted", "exalted"]] as const) if (row)
  per(g, row[0], row[1], row[2], (k) => { const x = k.with(g).filter((y) => k[state](y)); return x.length ? yes([g, ...x], ...x.map((y) => `${k.name(y)}, ${word}, stands with ${k.name(g)}`)) : null; });

// ================================================================ 16. the nodes, and the periods inside periods
// 16 Rahu, 16.2 Ketu, 16.3 any sub-period by its place from the lord of the period, then the sub-periods inside each planet's period by the house that planet holds: 16.4 Sun, 16.5 Moon, 16.6 Mars, 16.7 Rahu, 16.8 Jupiter, 16.9 Saturn, 16.10 Mercury, 16.11 Ketu, 16.12 Venus.
// The book sets Rahu's exaltation in Taurus and Ketu's in Scorpio (16.1); the sign opposite is the fall. Left out: 16.3.9, 16.3.25, 16.3.30 and 16.4.2 to 16.4.4 as rules of their own (they say how to weigh the rest; 16.4.2 is used for the Sun in the 1st and 3rd).
dasha("Ra", "16", [
  [2, "6 8 12", "mind", "- Brings hardship."],
  [3, "sign Ta", "work wealth", "+ Brings comfort, rank, friends, and a growing store of money and grain."],
  [4, "sign Sc", "rivals health", "illness- Danger from thieves, fire and the ruler, from hanging and from poison."],
  [5, "", "rivals travel", "- Trouble from ruler, thieves and fire; grief, life abroad, and the perils of wild places."],
  [6, "1", "mind rivals", "loss-[mind rivals] Good sense fails; danger from poison, fire and weapons, loss of kin, grief, and defeat in a fight."],
  [7, "2", "wealth mind", "loss-[wealth mind] Rank and money are lost; poor food, service under a mean ruler, a troubled mind, and anger."],
  [8, "3", "siblings work", "+ Joy of children, partner, money and siblings; crops grow; authority, travel abroad, and the ruler's respect."],
  [9, "4", "mother home", "death- Danger to the mother's life or one's own; crops and money are lost, the ruler is angry, and griefs are many."],
  [10, "4", "home mind", "illness- Thieves, fire, bonds and a troubled mind; partner and children fall ill, and the home breaks up."],
  [11, "5", "children mind", "death-[children mind] A confused mind, no joy in food, disputes over learning, the ruler's anger, and loss of a child."],
  [12, "6", "health rivals", "illness- Fear of thieves, fire and ruler; urinary illness, swellings, wasting, bile and skin trouble, even danger to life."],
  [13, "7", "marriage travel", "death- The partner is soon lost; life abroad, crops and fortune ruined, danger from snakes, and loss of children and money."],
  [14, "8", "longevity family", "death- Danger of death; children and money are lost; thieves, fire, ruler, wild beasts, and hardship in the woods."],
  [15, "9", "father travel", "death-[father travel] Loss of parents, elders and kin; life abroad, bathing in the sea, and loss of children and money."],
  [16, "10; softSign", "work learning", "+ Takes up work and duty; hears old lore, and is made clean by the water of the Ganges."],
  [17, "10; hardSign", "work", "- Work and duty go wrong, where a gentle sign would have brought good."],
  [18, "10; hardSign; with hard", "fame family", "- False accusations; partner and children suffer, and there is danger from fire."],
  [19, "11", "gains home", "+ Honour from the ruler, money, a partner, and plenty of houses and fields."],
  [20, "12", "travel mind", "loss- Loss of one's country and a sick mind; cut off from partner and children; crops, cattle, money and grain are lost."],
  [21, "sign Cn Ta Ar", "wealth learning", "+ Money, delight in learning, the ruler's honour, and joy of partner and servants."],
  [22, "sign Vi Pi Sg", "work family", "~ Partner and children, the lordship of a region and a litter to ride in; at its end all is lost."],
  [23, "hardSign", "health rivals", "illness- A thin body, loss in one's own family, danger from fraud and foes; urinary illness, cough and wasting."],
  [24, "seen soft", "work family", "death~[work family] Work bears fruit and the ruler honours one; but kin die."],
  [25, "seen hard", "work rivals", "- Work is ruined, efforts break, the body suffers; trouble from thieves, fire and the ruler."],
  [28, "", "fame father", "death- It opens with grief, gives comfort and fame in the middle, and ends with loss of place, father and elders."],
]);
dasha("Ke", "16.2", [
  [1, "", "family travel", "loss- Loss in the family, fear of the ruler, great hardship; illness, falls, poison, water and weapons; life abroad, and quarrels."],
  [3, "in angle", "work wealth", "loss- Work bears no fruit; rank, money, partner and children are lost, and disaster comes."],
  [4, "1", "health", "illness- Great fear, fevers, loose bowels, urinary illness, boils and cholera."],
  [5, "2", "wealth character", "loss-[wealth character] Money is lost; harsh speech, grief, poor food and a sick mind."],
  [6, "3", "siblings mind", "~ Great comfort, but a restless mind and deep ill will with brothers."],
  [7, "4", "home family", "loss- Comfort is lost; partner and children are unsettled, though the house has grain."],
  [8, "5", "children mind", "death-[children mind] Loss of a child, a confused mind, the ruler's anger, and loss of money."],
  [9, "6", "rivals health", "- Great fear of thieves, fire and poison."],
  [10, "7", "marriage health", "illness- Great fear; partner, children and money are lost; painful urine, and a sick mind."],
  [11, "8", "father health", "death- The father's death; short breath, cough, loose bowels and wasting."],
  [12, "9", "father fortune", "loss- Disaster for father and teacher, grief, and the ruin of good works."],
  [13, "10", "work fame", "~ Some comfort; but honour is lost, the mind is dull, and the name suffers."],
  [14, "11", "gains siblings", "+ Comfort, joy of brothers, and more rites and gifts."],
  [15, "12", "travel health", "illness- Great hardship: loss of position, life abroad, trouble from the ruler, and loss of sight."],
  [16, "", "self", "illness~[self] Comfort as it opens, great fear in the middle, and at its end fear of the ruler or a dull body."],
  [17, "seen soft", "home work", "+ Comfort, rank and money, peace at home, and the ruler's honour."],
  [18, "seen hard", "health", "illness- Grief; fevers, loose bowels, urinary illness, skin trouble, and pressure from the ruler."],
  [18, "with hard", "health", "illness- Grief; fevers, loose bowels, urinary illness, skin trouble, and pressure from the ruler."],
]);
for (const [state, v, topics, text] of [
  ["exalted", "16.26", "work wealth", "+ Rank is gained, with plenty of partner, children and money, clothes, ornaments and scents."], ["fallen", "16.27", "work", "- Lives by mean work, on poor food, with little joy of partner and child."],
] as const) per("Ra", v, topics, text, (k) => { const x = k.with("Ra").filter((y) => k[state](y)); return x.length ? yes(["Ra", ...x], ...x.map((y) => `${k.name(y)}, ${state}, stands with Rahu`)) : null; });
for (const g of SEVEN) {
  per(g, "16.3.1", "fame wealth", "+ Bright and very happy, with steady wealth, money from the ruler, and fame.", `${g} navOwn`);
  per(g, "16.3.2", "fame wealth", "+ Widely known, rich, easy in effort, clean in look and body, and gentle.", `${g} seen soft`);
}
const KIND: Graha[] = ["Mo", "Me", "Ju", "Ve"], ROUGH: Graha[] = ["Su", "Ma", "Sa", "Ra", "Ke"];
/** How many signs apart the Sun, Mercury and Venus can ever be; a verse that asks more of them cannot hold. */
const NEAR: Record<string, number> = { SuMe: 1, MeSu: 1, SuVe: 2, VeSu: 2, MeVe: 3, VeMe: 3 };
const reach = (m: Graha, a: Graha, cond: string) => { const h = / in ([\d ]+) from/.exec(cond); return !h || h[1].split(" ").some((n) => Math.min(+n - 1, 13 - +n) <= (NEAR[m + a] ?? 6)); };
/** Sub-periods by where their lord stands from the lord of the period. "" holds always. */
for (const [v, who, cond, topics, text] of [
  [3, "", "$ in 6 8 from @", "rivals family", "loss- Fear of the ruler; servants, partner and friends oppose; loss in the family; foes, fire, thieves, and a troubled mind."],
  [4, "", "$ in 12 from @", "work travel", "illness- Loss of position, kin opposed, life abroad, and illness of feet, eyes and heart."],
  [5, "", "$ with @", "family work", "loss- Partner, children, servants, money and crops suffer; efforts break, one's own people oppose, and blame comes suddenly."],
  [6, "", "$ in 2 from @", "wealth family", "+ Soft food and drink, clothes and garlands; helps others, and has the company of partner, children, kin and friends."],
  [7, "", "$ in 3 from @", "wealth siblings", "+ Money and comfort from the ruler; scents, garlands, clothes, ornaments, friends, and good meals."],
  [8, "", "$ in 4 from @; $ softSign | $ with soft", "home wealth", "+ Partner, children, money, house, duty and vehicles; sweet food and drink, clothes and ornaments."],
  [8, "", "$ in 4 from @; $ hardSign; $ lone soft", "home wealth", "- House, vehicles, food and family give trouble instead of comfort."],
  [9, "hard", "$ in 4 from @; $ own/exalted", "home", "+ A rough planet gives good here, being strong in its sign."],
  [9, "soft", "$ in 4 from @; $ fallen/foe", "home", "- A gentle planet does no good here, being weak in its sign."],
  [10, "soft", "$ in 5 from @", "children mind", "+ Children, and comfort."],
  [10, "hard", "$ in 5 from @", "children", "death-[children] Loss of a child."],
  [11, "hard", "$ in 6 from @", "rivals work", "loss-[rivals work] Trouble from thieves and debt, pain of body, and an unsettled position."],
  [12, "soft", "$ in 6 from @; not $ own/exalted/root", "wealth rivals", "- Debt grows."],
  [12, "soft", "$ in 6 from @; $ own/exalted/root", "children", "~ Debt grows; yet children and friends are gained."],
  [13, "hard", "$ in 7 from @", "marriage family", "loss- Partner, money, children and kin are lost, and the ruler is feared."],
  [14, "soft", "$ in 7 from @; not $ fallen/foe", "marriage wealth", "+ Comfort, good gems, clothes and ornaments."],
  [15, "soft", "$ in 8 from @", "self", "~ Comfort and good as it opens, hardship as it ends."],
  [16, "hard", "$ in 8 from @", "longevity rivals", "death- Fear, danger of death, poor food, and trouble from thieves, fire and the ruler."],
  [17, "hard", "$ in 9 from @", "fortune work", "loss-[fortune work] Ill luck, a fall from work and place, and a sick mind."],
  [18, "soft", "$ in 9 from @", "fortune marriage", "+ A wedding, vows and rites, and gifts."],
  [19, "hard", "$ in 10 from @", "work fame", "- Work is ruined, the name suffers, and troubles of many kinds come."],
  [20, "soft", "$ in 10 from @", "work fame", "+ Comfort; builds ponds and gates, and gathers good works."],
  [21, "hard", "$ in 11 from @", "gains children", "+ Money, children, friends, and a lasting place."],
  [22, "soft", "$ in 11 from @", "gains fortune", "+ Comfort, rising fortune, the ruler's favour, and more family."],
  [23, "hard", "$ in 12 from @", "wealth work", "loss-[wealth work] Grief, loss of money, the ruler's anger, loss of place, and a failing memory."],
  [24, "soft", "$ in 12 from @", "wealth travel", "+ Vehicles, pleasures and fortune, clothes and ornaments."],
  [26, "hard", "$ in 1 2 3 from @; $ lone soft", "mind", "- Grief."],
  [26, "hard", "$ in 1 2 3 from @; $ with soft", "self", "+ Good comes, since a gentle planet stands with the giver."],
  [27, "rough in rough", "", "family work", "loss- Great fear; place, eyes, kin, children, money and partner are at risk, and the ruler is feared."],
  [28, "kind in kind", "", "work wealth", "+ Position, vehicles and ornaments."],
  [28, "kind in rough", "", "mind", "~ Comfort first, then fear."],
  [29, "rough in kind", "", "mind", "~ Hardship first, then good."],
] as [number, string, string, string, string][]) for (const m of GRAHAS) for (const a of GRAHAS) if (a !== m && reach(m, a, cond) && !(["Ra", "Ke"].includes(a) && ["Ra", "Ke"].includes(m) && cond)) {
  const soft = KIND.includes(a), kind = KIND.includes(m); if ((who === "soft" && !soft) || (who === "hard" && soft) || (who.includes(" in ") && who !== `${soft ? "kind" : "rough"} in ${kind ? "kind" : "rough"}`)) continue;
  const t = cond.replaceAll("$", a).replaceAll("@", m); if (t) per(`${m} ${a}`, `16.3.${v}`, topics, text, t); else per(`${m} ${a}`, `16.3.${v}`, topics, text);
}
/** Sub-periods of gentle (+) or rough (-) planets while a planet in these houses rules the period. */
const bhukti = (m: Graha, at: string, rows: [verse: number, houses: string, who: "+" | "-", topics: string, text: string, more?: string][]) => {
  for (const [v, h, who, topics, text, more] of rows) for (const a of who === "+" ? KIND : ROUGH) if (a !== m && !(["Ra", "Ke"].includes(a) && ["Ra", "Ke"].includes(m) && /\$/.test(more ?? ""))) per(`${m} ${a}`, `${at}.${v}`, topics, text, `${m} in ${h}${more ? `; ${more.replaceAll("$", a)}` : ""}`);
};
const WELL = "$ own/exalted/root/friendly; $ in good; $ clear", ILL = "not $ own/exalted/root/friendly | $ in bad | $ combust";
bhukti("Su", "16.4", [
  [1, "1", "-", "work home", "loss- Grief; rank, money and house are lost.", ILL], [1, "1", "-", "work home", "+ Comfort in all things.", WELL],
  [5, "1", "+", "wealth children", "+ Crops, cattle, children, partner and land."],
  [6, "2", "-", "wealth health", "illness- Money lost, harsh speech, grief, sore eyes and great fear."], [7, "2", "+", "wealth learning", "+ Great comfort, learning, the ruler's favour, clothes, vehicles and ornaments."],
  [8, "3", "-", "self", "+ Great comfort.", WELL], [8, "3", "-", "self", "- Little good comes.", ILL], [9, "3", "+", "self children", "+ Great comfort, courage, money, children, and victory everywhere."],
  [10, "4", "-", "mother home", "death-[mother home] Loss of the mother, grief, and trouble from thieves, fire and the ruler."], [11, "4", "+", "home work", "+ Great comfort, rank, money, partner and children, clothes, garlands and scents."],
  [12, "5", "-", "children rivals", "loss-[children rivals] Children suffer, and thieves, fire and the ruler press hard."], [13, "5", "+", "children work", "+ A child, rank, vehicles and ornaments."],
  [14, "6", "-", "rivals wealth", "- Debt, and a sure fear of thieves, fire and the ruler."], [15, "6", "+", "self", "~ Comfort first, grief after."],
  [16, "7", "+", "marriage mind", "+ A partner, high spirits, vehicles, clothes and ornaments."], [17, "7", "-", "health", "illness- Grief, fevers, loose bowels, bile, and painful urine."],
  [18, "8", "+", "wealth health", "~ A little grief and much good; a good bed, clothes and ornaments."], [19, "8", "-", "longevity health", "death- Great fear: death, or a hard illness, or a life in another's service."],
  [20, "9", "+", "fortune work", "+ Good works, gifts, rites, and great feasts."], [21, "9", "-", "father mind", "loss- Many griefs, and trouble for father and teacher."],
  [22, "10", "-", "work rivals", "- Grief over work, and trouble from thieves, fire and the ruler."], [23, "10", "+", "work fame", "+ Wide rank, and a fame that lasts like the moon and stars."],
  [24, "11", "-", "gains", "~ Grief first, comfort after."], [25, "11", "+", "gains fame", "+ Money, the ruler's honour, and the joy and comfort of partner and children."],
  [26, "12", "-", "work travel", "loss-[work travel] Great fear, loss of position, life abroad, and disgrace through the ruler's anger."], [27, "12", "+", "wealth home", "+ Great comfort; cattle, land, clothes, grain, gems, coral and ornaments."],
]);
bhukti("Mo", "16.5", [
  [1, "1", "+", "health fame", "+ A healthy body, the ruler's favour, vehicles, clothes and ornaments."], [2, "1", "-", "wealth mind", "- Grief, and loss of crops, cattle and land."],
  [3, "2", "-", "family", "loss- Partner, children and kin suffer, and the ruler is feared."], [4, "2", "+", "wealth mind", "+ Great comfort, good food, clothes and drink, and high spirits."],
  [5, "3", "+", "fame self", "+ Great comfort, and respect from the ruler."], [6, "3", "-", "siblings self", "loss- Failing powers; brothers and courage are lost."],
  [7, "4", "+", "home fame", "+ Great comfort, the ruler's favour, and joy at home."], [8, "4", "-", "home wealth", "loss- Great hardship; house, partner and money are lost; fear of thieves, fire and the ruler."],
  [9, "5", "+", "children wealth", "+ Great comfort, partner, money, children, friends and clothes."], [10, "5", "-", "mind children", "- A shaken and burning mind, and fear for children, for the partner, and of the ruler."],
  [11, "6", "-", "health wealth", "illness- Crops fail and debt grips; grief through urinary illness, wasting and jaundice."], [12, "6", "+", "rivals", "+ Friendship on every side, and no more fear of thieves and fire."],
  [13, "7", "+", "marriage wealth", "+ Partner, children, plenty, vehicles, clothes and ornaments."], [14, "7", "-", "marriage travel", "loss- Life abroad, and loss of children, money, partner and kin."],
  [15, "8", "-", "longevity family", "death- Great fear, deaths in the family, poor food, and defeat."], [16, "8", "+", "fame", "+ Great comfort, great fame, courage, vehicles and ornaments."],
  [17, "9", "+", "father fortune", "+ Joy through the father, duty, rites, a wedding, rank and money."], [18, "9", "-", "fortune home", "loss- Duty is lost; grief of mind; rank, money and house are lost."],
  [19, "10", "+", "work learning", "+ Love of one's own work, learning, and a turn to duty and giving."], [20, "10", "-", "work fame", "- Work is ruined, the name suffers, and fear is great."],
  [21, "11", "+", "gains wealth", "+ Money, grain, clothes, vehicles, rank, and comforts of many kinds."], [22, "11", "-", "wealth health", "illness- Money is lost; crops, eyes and body suffer; trouble from ruler and thieves."],
  [23, "12", "-", "rivals wealth", "- Loss of money, great hardship, and enmity on every side."], [24, "12", "+", "wealth family", "+ Clothes, garlands and gems; partner, money, children and friends grow; vehicles and comfort."],
]);
bhukti("Ma", "16.6", [
  [1, "1", "-", "health", "illness- Great hardship from wounds, poor digestion, and great fear."], [2, "1", "+", "fame siblings", "+ The ruler's favour, joy of brothers, crops and vehicles."],
  [3, "2", "+", "siblings learning", "+ Joy of brothers, high spirits, learning, vehicles and ornaments."], [4, "2", "-", "wealth health", "illness- Old savings are lost; the ruler's anger, fever, and danger from fire."],
  [5, "3", "-", "siblings mind", "death-[siblings mind] A troubled mind, and losses among brothers."], [6, "3", "+", "wealth self", "+ Good food, clothes and comfort, crops, ornaments and vehicles."],
  [7, "4", "-", "home rivals", "loss-[home rivals] Great fear; house and friends are lost; trouble from ruler, thieves, fire and foes."], [8, "4", "+", "home wealth", "+ A house, clothes and comfort, cattle, vehicles and ornaments."],
  [9, "5", "-", "children wealth", "loss- Crops, cattle, money and grain are lost; children and partner suffer."], [10, "5", "+", "children fame", "+ Good comes: the ruler's honour, a child, and prayer with sacred words."],
  [11, "6", "-", "health rivals", "illness- Hardship; thieves, fire and the ruler; boils, wasting and urinary illness."], [12, "6", "+", "rivals family", "~ The ruler's friendship; then kin are lost and the mind grieves; comfort comes at the end."],
  [13, "7", "-", "marriage rivals", "- Fear for partner and children, and fear of the ruler."], [13, "7", "+", "marriage work", "+ Great comfort, and a vehicle and ornaments from the ruler."],
  [14, "8", "-", "longevity", "death- Great danger to life."], [14, "8", "+", "wealth fame", "+ Great comfort, crops, cattle, and the ruler's honour."],
  [15, "9", "-", "father mind", "death-[father mind] Loss of father and teacher, duty neglected, and a sick mind."], [16, "9", "+", "fortune marriage", "+ Plenty of cattle and money, a wedding, rites and vows, and worship."],
  [17, "10", "-", "work travel", "- Grief, life abroad, a bad name, and defeat."], [18, "11", "-", "work gains", "+ Wide rank, scents, garlands and ornaments."],
  [19, "11", "+", "gains fortune", "+ Great comfort, and a store of gifts and good works."], [20, "12", "-", "mind rivals", "loss- Griefs without number, and jail."],
  [21, "12", "+", "wealth work", "illness~[wealth work] Comfort, vehicles, clothes and ornaments; at its end the ruler's anger, a fall from position, and a sick mind."],
]);
bhukti("Ra", "16.7", [
  [1, "1", "-", "mind rivals", "- Many griefs, and trouble from ruler, thieves and fire."], [2, "1", "+", "home wealth", "+ Good comes: house and fields grow; food, clothes and ornaments."],
  [3, "6 8 12", "-", "health rivals", "illness- Quarrels, illness, fire, ruler, thieves, poison and snakes; short breath and wasting; loss of position."],
  [5, "6 8 12", "+", "health fame", "~ Health, great comfort, the ruler's honour and money; at its end fear of the ruler, loss of place, and losses in the family."],
  [7, "angle", "-", "home health", "illness- House, body and eyes suffer; fear for partner and children; loss of position, sudden quarrels, and lapses from one's own ways."],
  [9, "angle", "+", "fame work", "~ Now comfort, now fame; at its end the ruler's anger, money lost, defeat, and disputes over learning."],
  [11, "5 9", "-", "character fame", "conduct- Great hardship and wrong ways; a bad name, poor food, loss of crops, cattle and land, and a fall from the lead."],
  [13, "5 9", "+", "work children", "+ Good works, partner, children and money; a little comfort, travel abroad, prayer, and high spirits."],
  [17, "2", "-", "wealth family", "loss- Money is lost, by trade too; grief, losses in the family, and faults of speech."],
  [18, "2", "+", "wealth character", "conduct~[wealth character] Good food, clothes, vehicles and ornaments; but trade goes wrong, efforts break, and there is hidden wrong."],
]);
bhukti("Ju", "16.8", [
  [1, "angle", "-", "health wealth", "illness- Pain of body, the ruler's anger, money, crops and cattle lost, kin opposed, zeal broken; good only as it ends."],
  [3, "angle", "+", "work fortune", "+ Rank, high spirits, clothes, vehicles; gifts, offerings and prayer; the ruler's affection and honour, help to all, and gold."],
  [5, "5 9", "+", "fortune learning", "+ Builds walls and gates, worships; fortune, great fame, family, money from abroad, learning and victory."],
  [7, "5 9", "-", "family work", "death- Anger of partner, children and ruler; deaths among kin; a confused mind, loss of rank, and work blocked."],
  [10, "6 8 12", "-", "family wealth", "death- The ways of the family are dropped; rank and money go; deaths among one's own, life abroad, land disputes and illness."],
  [12, "8", "+", "work health", "+ Great comfort, the lordship of a country or village, great fame, health, gems, horses, and rich food."],
  [14, "3 11", "+", "fame work", "+ Great fame, clothes, vehicles, gems and gold; rules a country or serves as its adviser."],
  [16, "3 11", "-", "family travel", "loss- Great fear, lapses from good ways, losses in the family, life abroad and hardship; comfort, vehicles and food as it ends."],
  [18, "9", "+", "wealth learning", "+ Money, learning, victory, joy of partner, children and ruler; rich, kind to all, well fed, and given to good works."],
  [20, "2", "-", "wealth work", "loss- Griefs without number; the ruler takes money, kin are hostile, speech is humbled, and the work is mean."],
]);
bhukti("Sa", "16.9", [
  [1, "angle", "-", "work travel", "loss-[work travel] Loss of position, life abroad, and trouble from ruler, thieves and fire."],
  [2, "angle", "+", "work health", "illness~[work health] Great comfort, a crowning, the lordship of a village or country; at its end illness, slander, and loss of kin and money."],
  [4, "5 9", "-", "father health", "death- Loss of father or child, great hardship; wind, eye trouble and piles; quarrels with one's own; land and grain are lost."],
  [6, "5 9", "+", "fame family", "+ Great comfort, the ruler's honour, gains from crops, money and grain; a healthy family, servants, friends and good works."],
  [8, "6 8 12", "-", "health family", "death- Hardship, loss of place and money; hidden illness, poison, fever, sore feet; death of near kin, and loss of cattle."],
  [10, "6 8 12", "+", "health work", "+ Great comfort, health, a bright look, and the lordship of a country or village."],
  [11, "3 11", "+", "fame gains", "+ Good comes: the ruler's affection, and ornaments."],
  [12, "3 11", "-", "siblings travel", "loss~[siblings travel] Money comes, but with grief: losses among brothers, life abroad, quarrels, poor food, and another's service."],
  [14, "2", "-", "rivals health", "illness- The ruler's punishment, great hindrance, jail; zeal broken, fever and loose bowels; rank lost, and cattle and horses die."],
  [16, "2", "+", "mind wealth", "+ A firm mind; helps others; games, learning, song and play; good food, success, rank, gems and gold."],
]);
bhukti("Me", "16.10", [
  [1, "angle", "-", "work mind", "- Work hindered, great grief, a restless mind, zeal broken; cattle, land, gold and learning are lost, and friends turn away."],
  [3, "angle", "+", "marriage learning", "+ A wedding, rites, gifts and prayer; more knowledge, the ruler's favour, crops and land, pearls, gems and vehicles."],
  [5, "5 9", "-", "wealth family", "loss- Partner, children, money and work suffer; farming and trade fail, kin are lost, and a foot is hurt."],
  [7, "5 9", "+", "health fame", "+ The ruler's favour, health and great comfort; verses in one's own name, a second name, good food, and lordship."],
  [9, "6 8 12", "-", "health rivals", "death- Thieves and foes, fever and loose bowels; deaths among kin, losses in the family, disputes, and partings."],
  [11, "6 8 12", "+", "fame health", "~ Great fame, health, a bright look, and worship; at its end comfort goes, cattle sicken, speech is harsh, and the ruler is feared."],
  [13, "3 11", "+", "learning gains", "+ Courage and high spirits, goods from abroad, victory by learning, rich food, rites, weddings, and old lore."],
  [15, "3 11", "-", "siblings work", "loss- Great fear; losses among brothers; trouble from ruler, thieves, foes and fire; no work, and crops fail."],
  [17, "2", "-", "wealth rivals", "loss- The ruler's punishment, fetters, poison; money, crops and cattle are lost; enmity with all, and daily duty dropped."],
  [19, "2", "+", "wealth learning", "+ Money, great joy, worship, rites, gifts and prayer; honour among kin, high spirits, and learning."],
]);
bhukti("Ke", "16.11", [
  [1, "angle", "-", "mother work", "death- Honour broken and great hatred; danger to the mother or her kin; losses in the family, loss of work and position, and sudden quarrels."],
  [3, "angle", "+", "health fame", "illness~[health fame] The ruler's favour, health, comfort, kin met, good food; at its end a sick mind, broken efforts, and a loss in the family."],
  [5, "5 9", "-", "family mind", "death- A burning mind and many troubles; deaths among children or parents; place and money lost, and servants and kin opposed."],
  [7, "5 9", "+", "wealth learning", "~ Crops, cattle, land, learning and kin, food, clothes and comfort; at its end a move from one's place, and sudden quarrels."],
  [9, "6 8 12", "-", "longevity health", "death- Danger to life, life abroad or a fall from position; urinary illness and swellings; ruler and thieves; a little comfort as it ends."],
  [11, "6 8 12", "+", "family health", "illness~[family health] Partner and children thrive; grain, clothes, gems and gold; but partings, a fall from the lead, hostile kin, and pain of head and eyes."],
  [13, "3 11", "+", "gains fame", "+ Great comfort, the ruler's favour, bright clothes, vehicles, land and scents; a letter from far away, and respect from kin."],
  [15, "3 11", "-", "character family", "conduct- Does wrong, hinders everyone, is forsaken by kin and serves others; as it ends, comfort, family and money."],
  [17, "2", "-", "wealth family", "loss- Griefs of many kinds, begged food, a sick mind; children, friends and partner are lost, and ruler or thief takes the money."],
  [19, "2", "+", "wealth learning", "~ Money, victory in learned debate, help to all, good food and clothes; at its end a small loss, harsh speech, and worry."],
]);
bhukti("Ve", "16.12", [
  [1, "angle", "+", "work fame", "+ Rank, the ruler's honour, vehicles, high spirits and fame; family and money; fortune, courage, and office at the ruler's gate."],
  [3, "angle", "-", "wealth home", "~ Money is lost, food and clothes are poor, good works fail; but it ends well, with crops, land, and money from far away."],
  [5, "5 9", "+", "children health", "+ Good works, devotion, partner and children grow; rites, cattle, victory, health, a bright look, and wishes met."],
  [7, "5 9", "-", "health mind", "illness- A sick mind and body; ruler, thieves and fire; pain of belly and wind, hostile kin, confusion, bad dreams, and a bad name."],
  [9, "6 8 12", "-", "fame family", "loss~[fame family] Great fame, the ruler's honour, money, children, clothes and vehicles; at its end a sick mind, hostile kin, and losses in the family."],
  [11, "6 8 12", "+", "health wealth", "~ Health, great comfort, fine food, silk, scents and garlands; at its end hardship, thieves, foes, and loss of kin."],
  [13, "3 11", "-", "wealth rivals", "loss- Grief; money and grain are lost; efforts break; thieves, fire and ruler; a land dispute, and loss of kin and position."],
  [15, "3 11", "+", "fame work", "+ Great comfort, the ruler's honour, courage, lordship of a village, vehicles, family and servants; builds wells, gardens and ponds."],
  [17, "2", "+", "wealth learning", "+ Great joy; partner, children and money; keeps one's own people, wins by learning, worships, and earns a second name."],
  [19, "2", "-", "health work", "illness- The ruler's punishment, grief, and pain of heart and eyes; disputes over learning, crops ruined, and work and position shaken."],
]);

// ================================================================ 17. odds and ends
// 17.1 and 17.2 (the strength of the birth star and lunar day) need a count the chart does not give; 17.9 to 17.11 are general; 17.12 to 17.14 name thirds and signs.
w("17.3", "wealth health", "illness- Poor and grieved, with short breath, wasting, and illness of the spleen and belly.", "3 hard in angle; no soft in angle");
w("17.4", "marriage", WIFE, (k) => { const g = (["Su", "Ma", "Sa"] as Graha[]).filter((x) => k.h(x) === 10 && k.fallen(x) && k.seenBy(x).some((y) => ["Su", "Ma", "Sa"].includes(y) && k.retro(y))); return g.length ? yes(g, ...g.map((x) => `${k.name(x)}, fallen in the 10th, is seen by a retrograde cruel planet`)) : null; });
w("17.5", "character longevity", "death- Short life. || conduct- Grieved and dull, at odds with people, poor, and of bad name.", "4 hard in angle; no soft in angle");
w("17.10", "work", "+ Lord of land.", (k) => { const l = k.at(1), n = k.nav("As"), t = LORDS[mod(l + 9, 12)]; return LORDS[n] === t && k.rules("Ju").includes(2) && k.sees("Ju", "As") ? yes([t, "Ju"], `the rising navamsa belongs to ${k.name(t)}, lord of the 10th`, `Jupiter, lord of the 2nd, looks at the rising sign`) : null; });

// A few verses taken up after the rest of their chapters.
w("4.12", "siblings", DIES, "n:h:L3 unable; L3 touch hard");
w("4.108", "self", "+ Eats fine food.", "Ve in 4; Ve seen Me or Ve in 4; Ve cradled | Ve Gopura");
w("4.160", "wealth", "~ Vehicles or troops that do not stay.", "L4 in bad; L4 unable; L4 seen L9/L11");
w("5.2.15", "health", "illness- A hand is cut.", "Sa in 3 9; Ju in 3 9; Su in 8 12 or Mo in 7 8; Mo with Ma; Mo waning");
w("5.2.30", "longevity", "death- Sudden death.", "Me fallen/foe/combust; Ju fallen/foe/combust; Ve fallen/foe/combust; Me/Ju/Ve with Su/Ma/Sa/Ra/Ke");
w("5.2.36", "health", "illness- Giddiness and jaundice.", "Mo in 6; Mo with Ma");
w("5.2.36", "health", "illness- Sharp pains and spreading sores.", "Ma in 6; Ma with Su");

export const RULES: BookRule[] = done();

/*
 * Verses left out, and why. The OCR of one printing was read in Sanskrit against its Hindi.
 *
 * General teaching, method, praise or a summary, with nothing to test: 2.1, 2.3, 2.18, 2.38 to 2.42, 3.1, 3.11, 4.1, 4.27 to 4.30, 5.1, 5.2, 5.2.1, 6.1, 7.1, 7.2.1 to 7.2.5, 8.1, 8.3.1, 8.4.1, 9.16 to 9.19, 10.1 to 10.6, 10.8 to 10.12, 11.15, 12.1, 13.1 to 13.5, 13.2.35, 13.2.46, 13.3.45,
 *   16.1, 16.3.9 (in part), 16.3.25, 16.3.30, 17.1, 17.2, 17.6 to 17.9, 17.11 to 17.14.
 * The birth itself, omens, or another person's chart, which one chart does not show: 2.45, 2.49 to 2.57, 2.60 to 2.66, 2.68, 7.2.21 to 7.2.26, 10.23, 10.24, 10.77.
 * Women's bodies, chastity, acts of love, or caste: 6.7, 6.8, 6.14, 6.20, 6.46 to 6.58 (in part), 6.67 to 6.72, 6.74, 6.75, 6.77 to 6.104, 6.113, 9.2.1, 9.2.54 to 9.2.60. Lines of this sort inside a longer verse (most often in chapters 13 to 16) are dropped and the rest is kept.
 * Lives of thousands of years through elixirs and formulas: 12.52 to the end.
 * Planetary war, or strengths a chart does not show one by one: 13.13, 13.2.36 to 42, 13.3.35, 36, 38 to 40, 14.35, 36, 38 to 40, 42, 14.2.36, 37, 39, 40, 42, 15.39, 15.41, 15.2.36, 15.2.38, 15.3.36, 15.3.38.
 * The print contradicts itself: 7.2.38.
 * Too broken in the OCR to read with confidence, or the same as its neighbour: 2.110 to 2.113, 3.47, 3.86, 3.88, 3.94, 3.104, 3.112, 3.119, 3.124, 3.127, 3.129, 3.130, 4.54, 4.115 to 4.129, 4.136 to 4.138, 4.182, 4.183, 4.187, 5.17, 5.22, 5.54 to 5.57,
 *   5.2.3, 5.2.7, 5.2.12, 5.2.14, 5.2.43, 5.2.59, 5.2.64 to 5.2.66, 6.112, 7.16, 7.19, 7.24, 7.25, 7.30, 7.41, 7.49, 7.53, 7.55, 7.2.47 to 7.2.49, 8.3.9, 8.3.16, 8.4.20, 8.4.22, 8.4.39, 8.4.41 to 8.4.43, 9.7, 9.33, 9.38, 9.2.4, 9.2.39, 9.2.51 to 9.2.53, 9.2.63,
 *   10.32, 10.41, 10.42, 10.52, 10.54, 10.68, 10.96, 11.22, 12.7, 12.26, 12.32, 12.33, 12.51, 15.32, 16.7.15, 16.7.16, 16.8.9.
 *
 * Readings that could be wrong: 3.2 "asthi" (bone) is taken as "akshi" (eye); 3.54 the 7th as the 11th; 2.96 the houses 1, 12 and 11; 3.109 the 10th lord, where the Hindi has the 9th; 4.107 and 4.160; 8.24 "bad name", where the print has "good name" beside hard planets;
 *   14.19 "poison", where the Hindi has water; 14.2.30 the 11th house, from the Hindi alone; 15.3.2 "country", where the Hindi has teeth; a "cruel third" as the third part of a sign that a cruel planet rules.
 */
