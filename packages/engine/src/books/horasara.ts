/**
 * Hora Sara of Prithuyashas, son of Varahamihira: childhood dangers, spans of life, what each planet's period brings in every sign, yogas, houses, meetings,
 * ways of earning, hard yogas, the end of life, and the birth star, Moon sign and rising navamsa.
 * Verses follow the numbering of R. Santhanam's printed edition (32 chapters); where the print lost a number it is counted on from its neighbours.
 * "Malefics in" such houses is read as the Sun, Mars and Saturn all there, or one hard planet in each house named; "a malefic" is any one hard planet.
 * A planet "departed from" its exaltation or fall is past that degree, still in the sign.
 */
import { cond, say, type Found, type Part } from "./facts.ts";
import { EXALT, GRAHAS, KENDRA, LORDS, mod, SEVEN, UPACHAYA, yes, type From, type Graha, type Kit } from "./kit.ts";
import { scribe } from "./phala.ts";
import type { BookRule, Kind } from "./rule.ts";
import { natural } from "../zodiac.ts";

const b = scribe("horasara"), FOUL: Graha[] = ["Su", "Ma", "Sa"], KIND: Graha[] = ["Me", "Ju", "Ve"], FIVE: Graha[] = ["Ma", "Me", "Ju", "Ve", "Sa"], STARS = ["Ke", "Ve", "Su", "Mo", "Ma", "Ra", "Ju", "Sa", "Me"] as Graha[];
/** Two more words for the lines of `cond`: M1 is the lord of the Moon's sign (M8 of the eighth from it), N1 the lord of the navamsa that the ascendant holds, N7 and N8 of the navamsa their lords hold, NM of the Moon's. */
const more = (k: Kit, t: string): Graha => (t[0] === "M" ? k.lord(+t.slice(1), "Mo") : LORDS[k.nav(t === "N1" ? "As" : t === "NM" ? "Mo" : k.lord(+t.slice(1)))]);
const EXTRA = /\b(M\d+|N\d+|NM)\b/g, known = new Map<string, ReturnType<typeof cond>>();
const line = (t: string) => { if (!known.has(t)) known.set(t, cond(t)); return known.get(t)!; };
const part = (p: Part): Part => { if (typeof p !== "string" || !p.match(EXTRA)) { if (typeof p === "string") line(p); return p; } line(p.replace(EXTRA, "Ju")); return (k) => { const r = line(p.replace(EXTRA, (t) => more(k, t)))(k); return r && { text: [...new Set(p.match(EXTRA))].map((t) => `${t[0] === "M" ? `the lord of ${t === "M1" ? "the Moon's sign" : `house ${t.slice(1)} from the Moon`}` : "the lord of that navamsa"} is ${k.name(more(k, t))}`).join("; ") + "; " + r.because.join("; "), by: r.by }; }; };
const when = (c: Part[]) => { const t = cond(...c.map(part)); return (k: Kit) => { const r = t(k); return r && (r.by.length ? r : yes([k.lord(1)], ...r.because)); }; };
/** Any one of several whole conditions. */
const or = (...sets: Part[]): Part => { const all = sets.map((s) => when([s])); return (k) => { for (const t of all) { const r = t(k); if (r) return { text: r.because.join("; "), by: r.by }; } return null; }; };
const kind = (c: Part[]): Kind => { const t = c.length === 1 && typeof c[0] === "string" && !/[;|]/.test(c[0]) ? c[0] : ""; return /^L\d+ in [^f]*$/.test(t) ? "lord" : /^\w\w in [^f]*$/.test(t) ? "house" : /^\w\w sign /.test(t) ? "sign" : "yoga"; };
const w = (v: string, topics: string, text: string, ...c: Part[]) => { b.as(kind(c)); b.put(v, topics, text, when(c)); };
const named = (name: string, v: string, topics: string, text: string, ...c: Part[]) => { b.as("yoga"); b.put(v, topics, text, when(c), { name }); };
/** What a period brings: whose ("Su", or "Su Mo" for the Moon's part of the Sun's period), and what the chart must show. */
const per = (whose: string, v: string, topics: string, text: string, ...c: Part[]) => { const lords = whose.split(" ") as Graha[]; b.as("period"); b.put(v, topics, text, c.length ? when(c) : (k) => yes(lords, ...lords.map((g) => k.put(g))), { lords }); };
/** The same words for each of several planets that pass a test. */
const each = (of: Graha[], v: string, topics: string, text: string, is: (k: Kit, g: Graha) => unknown, why: (k: Kit, g: Graha) => string = (k, g) => k.put(g)) => { for (const g of of) per(g, v, topics, text, (k) => say(is(k, g), why(k, g), g)); };

const at = (k: Kit, g: Graha[]) => g.map((x) => k.put(x)).join("; ");
const hard = (k: Kit, h: number, from: From = "As") => k.in(h, from, k.hards), soft = (k: Kit, h: number, from: From = "As") => k.in(h, from, k.softs);
/** One hard planet at least in each of these houses; the same for gentle ones. */
const hardIn = (...h: number[]) => hardFrom("As", ...h);
const hardFrom = (from: From | ((k: Kit) => Graha), ...h: number[]) => (k: Kit): Found => { const f = typeof from === "function" ? from(k) : from, g = h.map((x) => hard(k, x, f)); return say(g.every((x) => x.length), `${at(k, g.flat())}${f === "As" ? "" : `, counted from ${k.name(f as Graha)}`}`, ...g.flat()); };
const softIn = (...h: number[]) => (k: Kit): Found => { const g = h.map((x) => soft(k, x)); return say(g.every((x) => x.length), at(k, g.flat()), ...g.flat()); };
const noneIn = (who: "soft" | "hard", ...h: number[]) => (k: Kit): Found => say(h.every((x) => !(who === "soft" ? soft : hard)(k, x).length), `no ${who === "soft" ? "gentle" : "hard"} planet in house ${h.join(", ")}`);
/** Born at a joint of the day: the Sun within twelve degrees of the horizon, or of the meridian too. */
const joint = (noon: boolean) => (k: Kit): Found => { const near = (x: number) => { const d = Math.abs(mod(k.lon("Su") - x + 180, 360) - 180); return d <= 12 || d >= 168; }; return near(k.lon("As")) ? say(true, "born at dawn or dusk", "Su") : say(noon && near(k.c.mc), "born at noon or midnight", "Su"); };
/** Some planet, or none, in a house. */
const held = (h: number, from: From = "As") => (k: Kit): Found => { const g = k.in(h, from); return say(g.length, at(k, g), ...g); };
const bare = (...h: number[]) => (k: Kit): Found => say(h.every((x) => !k.in(x).length), `house ${h.join(", ")} empty`);
const one = (...t: string[]) => (k: Kit): Found => { const g = [...new Set(t.map((x) => (x[0] === "L" ? k.lord(+x.slice(1)) : (x as Graha))))]; return say(g.length > 1 && k.joined(...g), `together in ${k.signName(k.sign(g[0]))}, house ${k.h(g[0])}: ${t.map((x) => (x[0] === "L" ? k.putLord(+x.slice(1)) : k.name(x as Graha))).join(", ")}`, ...g); };
/** One sign in the ninth-part chart. */
const oneNav = (...g: Graha[]) => (k: Kit): Found => say(g.every((x) => k.nav(x) === k.nav(g[0])), `${k.names(g)} are all in ${k.signName(k.nav(g[0]))} in the ninth-part chart`, ...g);
const waning = (k: Kit): Found => say(!k.waxing, "the Moon is waning", "Mo"), waxing = (k: Kit): Found => say(k.waxing, "the Moon is waxing", "Mo"), full = (k: Kit): Found => say(k.light > 0.93, "the Moon is full or nearly so", "Mo");
const byDay = (k: Kit): Found => say(k.day, "born by day"), byNight = (k: Kit): Found => say(!k.day, "born at night");
const gulikaRises = (k: Kit): Found => say(k.more.gulika === k.sign("As"), "Gulika rises");
const shut = (x: Graha | "As") => (k: Kit): Found => say(k.hemmed(x), `${x === "As" ? "the ascendant" : k.put(x)} stands between hard planets`, ...k.in(2, x), ...k.in(12, x));
/** In its exaltation or fall sign: "up" to the degree and "past" it; "low" and "rose" the same for the fall. */
const past = (g: Graha, high: boolean, over: boolean) => (k: Kit): Found => say((high ? k.exalted(g) : k.fallen(g)) && k.deg(g) > EXALT[g][1] === over, `${k.put(g)}, ${over ? "past" : "not past"} the degree of its ${high ? "exaltation" : "fall"}`, g);
const up = (g: Graha) => past(g, true, false), gone = (g: Graha) => past(g, true, true), low = (g: Graha) => past(g, false, false), rose = (g: Graha) => past(g, false, true);
/** The seven stand only in these houses, and every one of these houses is held. */
const fill = (...h: number[]) => (k: Kit): Found => { const s = new Set(SEVEN.map((g) => k.h(g))); return say(s.size === h.length && h.every((x) => s.has(x)), `the seven planets stand in houses ${h.join(", ")} and nowhere else`, ...SEVEN); };
const within = (...h: number[]) => (k: Kit): Found => say(SEVEN.every((g) => h.includes(k.h(g))), `all seven planets stand in houses ${h.join(", ")}`, ...SEVEN);
const mode = (n: number, t: string) => (k: Kit): Found => say(SEVEN.every((g) => k.mode(g) === n), `all seven planets are in ${t} signs`, ...SEVEN);
const navs = (g: Graha[], s: number[]) => (k: Kit): Found => say(g.every((x) => s.includes(k.nav(x))), `in the ninth-part chart ${g.map((x) => `${k.name(x)} is in ${k.signName(k.nav(x))}`).join(", ")}`, ...g);
const countIn = (n: number, ...h: number[]) => (k: Kit): Found => { const g = h.flatMap((x) => k.in(x, "As", SEVEN)); return say(g.length >= n, at(k, g), ...g); };
/** Natural malefics or benefics, each in one of these houses. */
const allIn = (g: Graha[], h: number[], from: From = "As") => (k: Kit): Found => say(g.every((x) => h.includes(k.h(x, from))), at(k, g), ...g);
const BAD = [6, 8, 12], LAST = [3, 6, 9, 12];

// ================================================================ 5. dangers in childhood
const CHILD = "longevity";
w("5.5", "father", "loss-[father] Harm comes to the father.", or("Su with hard; Su seen hard"));
w("5.5", "father", "loss-[father] Harm comes to the father.", shut("Su"));
w("5.6", "father siblings", "death-[father siblings] The father, or an elder brother or sister, is lost.", "Su nav Ar Sc; Su seen Sa");
w("5.7", "father", "loss-[father] Does not get to see the father.", "Ma in 4 9; Ma nav Le Cp Aq; Ma unseen Ju; Ma unseen Ve");
w("5.8", "mother", "loss-[mother] Harm comes to the mother.", or("Mo with hard; Mo seen hard"));
w("5.8", "mother", "loss-[mother] Harm comes to the mother.", shut("Mo"));
w("5.8", "mother", "loss-[mother] Loses the mother early.", waning, (k) => { const g = [...k.in(5, "Mo"), ...k.in(9, "Mo")]; return say(g.length && g.every((x) => k.hard(x)), `only hard planets in the fifth and ninth from the Moon: ${at(k, g)}`, "Mo", ...g); }, "Mo untouch soft");
w("5.9", "mother", "birth~[mother] Has two mothers to live with.", or(oneNav("Sa", "Ma"), "Sa Ma in angle from Mo"));
w("5.11", "home", "birth~[home] Born in the father's house.", "L1 able");
w("5.12", "father", "birth~[father travel] The father was away at the time of birth.", "As movable; As nav Ar Cn Li Cp; Su movable; Su nav Ar Cn Li Cp; not Su in 7");
w("5.12", "father", "birth~[father travel] The father was away at the time of birth.", "Mo movable; Mo nav Ar Cn Li Cp; not Mo in 7");
const edge = (k: Kit, g: Graha) => Math.min(k.deg(g), 30 - k.deg(g)) < 1;
w("5.13", "learning", "illness-[mind learning] Slow of mind, or without speech.", "Ju fallen; Me Ve with hard", (k) => say(edge(k, "Mo") || Math.min(k.deg("Mo") % (10 / 3), 10 / 3 - (k.deg("Mo") % (10 / 3))) < 1 / 3, `${k.put("Mo")}, at the edge of its sign or ninth part`, "Mo"));
w("5.14", "father", "illness-[father] The father was ill at the time of birth.", hardIn(4, 9), "L1 weak; L1 touch Ma");
w("5.15", "father", "birth-[father] The father was in misery at the time of birth.", "Sa nav Le", or("Sa seen Su", "Sa in 8 12"));
"head|face|neck or arms|chest|belly|waist|lower belly|private parts|thighs|knees|shins|feet".split("|").forEach((limb, i) => w("5.19", "self", `birth~[self] A mole or mark on the ${limb}.`, (k) => { const g = k.inSign(i, k.softs); return say(g.length, at(k, g), ...g); }));
w("5.24", CHILD, "death- The birth is in danger, and the life is short.", (k) => say(Math.min(k.deg("As"), 30 - k.deg("As")) < 1, `the ascendant is where two signs meet, at ${k.deg("As").toFixed(1)} degrees of ${k.signName(k.sign("As"))}`), "As touch hard");
const knot = (k: Kit): Found => say([8, 17, 26].includes(k.star("Mo")) ? k.quarter("Mo") === 4 : [0, 9, 18].includes(k.star("Mo")) && k.quarter("Mo") === 1, `${k.put("Mo")}, in the knot where a sign and a star end together`, "Mo");
w("5.24", "family", "loss-[family] Brings ruin to the family. || +[work fame] One who lives through it becomes a ruler with an army.", knot);
w("5.25", CHILD, "illness- Sickly as a child. || death- Lives three years.", "Su Mo in 3; Su with Ma/Sa/Ra/Ke; H3 host Su/Ma/Sa");
w("5.26", CHILD, "death- Dies soon after birth.", one("Mo", "L8"), "Mo in angle", held(8));
w("5.27", CHILD, "death- Dies within ten days of birth.", "Ma Su in 7 from Mo; Ra in 1");
w("5.28", CHILD, "death- Falls ill and dies within ten days.", or(hardIn(4, 8), hardIn(2, 12)));
w("5.30", CHILD, "death- Lives two months or six.", within(...LAST), (k) => say(SEVEN.every((g) => !k.able(g)), "none of the seven planets is strong", ...SEVEN));
w("5.31", CHILD, "death- Life hangs by a thread, and is as good as lost.", "L1 fallen | L1 in 8 | L1 combust");
w("5.34", CHILD, "death- Born under an eclipse: lives three fortnights, or three months.", (k) => { const g = k.gap("Su", "Mo"), n = Math.min(k.gap("Su", "Ra"), k.gap("Su", "Ke")); return say((g < 6 || g > 174) && n < 12, `the Sun and Moon are ${g.toFixed(0)} degrees apart, ${n.toFixed(0)} from the nodes`, "Su", "Mo"); }, hardIn(1), "As seen hard");
w("5.35", CHILD, "death- Lives only a few days.", "L1 M1 NM combust");
w("5.36", CHILD, "death- Life is short.", joint(true), "Mo touch hard; Mo untouch soft");
w("5.37", CHILD, "death- Life is short.", "Mo in 1 5 7 8 9 12; Mo with hard; Mo untouch soft");
w("5.38", CHILD, "death- Life may end in the year that has the number of the sign these lords hold.", "L1 M1 in bad; L1 M1 combust");
w("5.39", CHILD, "death- Life is short.", "Mo in 6 8; L1 in 1", byDay);
w("5.39", CHILD, "death- Life is short.", waning, "Mo seen hard; Mo seen soft", byDay);
w("5.40", CHILD, "death- Dies in the seventh year.", "L1 Mo in 8", waning, "Mo with Ra/Ke");
w("5.41", CHILD, "death- Lives six years or eight.", waning, "Mo with Ke; Ra with Su/Ma/Sa; M1 in 7 | M1 combust");
w("5.42", CHILD, "death- Dies in 21 years, 21 months or 21 days.", one("L1", "Ra"), "Ra in 7");
w("5.44", CHILD, "death- Dies in the seventh year.", hardIn(8), "L1 in angle; L1 with hard; L1 untouch soft");
w("5.45", CHILD, "death- Dies in the eleventh year.", one("Su", "Me"), "Su seen soft");
const FATE = { As: [8, 9, 22, 22, 25, 0, 4, 23, 0, 20, 21, 10], Mo: [26, 12, 13, 25, 24, 4, 26, 14, 13, 25, 5, 12] };
const fated = (x: "As" | "Mo") => (k: Kit): Found => say(Math.floor(k.deg(x)) + 1 === FATE[x][k.sign(x)], `${x === "As" ? "the ascendant" : "the Moon"} is in degree ${FATE[x][k.sign(x)]} of ${k.signName(k.sign(x))}`, ...(x === "Mo" ? ["Mo" as Graha] : []));
w("5.47", CHILD, "death- The rising degree is one that brings an early end.", fated("As"));
w("5.47", CHILD, "death- The Moon's degree is one that brings an early end.", fated("Mo"));
w("5.48", CHILD, "death-[longevity mother] Dies young, and the mother too.", fated("Mo"), or("Mo with hard; Mo lone soft", "Mo in 8 angle"));
w("5.49", CHILD, "death+ The dangers of childhood are overcome.", "L1 able; L1 in angle trine");
w("5.50", CHILD, "death+ The dangers to life are undone.", (k) => { const g = k.softs.filter((x) => k.able(x) && k.kendra(x) && !k.joined(x, k.lord(8))); return say(g.length, `${at(k, g)}, strong and apart from the eighth lord`, ...g); });
w("5.51", CHILD, "death+ The signs of a short life vanish.", (k) => { const g = SEVEN.filter((x) => x !== "Su" && k.able(x) && [1, 4, 10].includes(k.h(x)) && !k.joined(x, "Su")); return say(g.length, `${at(k, g)}, strong and apart from the Sun`, ...g); });
w("5.52", CHILD, "death+ The dangers to life vanish as darkness does before the Sun.", (k) => { const x = (["Mo", "As"] as const).find((y) => SEVEN.every((g) => g === y || k.sees(g, y))); return say(x, `every planet looks at ${x === "Mo" ? "the Moon" : "the ascendant"}`, ...SEVEN); });

// ================================================================ 6. spans of life
const lives = (v: string, tone: string, t: string, ...c: Part[]) => w(v, "longevity", `death${tone} ${t}`, ...c);
lives("6.2", "-", "Life lasts twenty years.", or("L1 with Su; L1 unseen soft", "M1 with Su; M1 unseen soft"), allIn(FOUL, KENDRA));
w("6.3", "longevity", "death- Life lasts twenty years. || illness- One who lives beyond that suffers harm to a limb, or sickness.", "Ma in 1; Su Sa in angle; Su Sa able");
lives("6.4", "-", "Dies in the twentieth year.", "Ma Su in 1; As movable; Ju in 10; Mo in 5 9");
lives("6.5", "-", "Life is short.", waning, "Mo in 8; Mo nav Sc");
lives("6.5", "-", "Lives twenty-five years at the most.", waning, "Mo in 8; Mo nav Sc; Mo seen Sa Ma");
lives("6.6", "-", "Lives twenty-five years at the most.", hardFrom("Mo", 8), "Mo in 6 8", (k) => { const g = k.softs.filter((x) => x !== "Mo"); return say(g.length && g.every((x) => LAST.includes(k.h(x)) && !k.able(x)), `${at(k, g)}, without strength`, ...g); });
lives("6.7", "-", "Does not live past thirty.", "L8 M8 in angle; Mo L1 weak", (k) => { const g = [...k.in(8), ...k.in(8, "Mo")]; return say(g.length, at(k, g), ...g); });
lives("6.8", "-", "Does not live past thirty.", "Su/Ma/Sa in 2; Su/Ma/Sa in 12; Ju Ra in 2 12; Mo in 7 8");
lives("6.9", "-", "Lives thirty years.", "Ma/Sa in 7 from Su; Ju Ra in 7 from Su; Mo in 6 8");
lives("6.10", "-", "Life is short.", "Ve Ju in 1; Ma Sa in 5; Mo weak");
lives("6.11", "-", "Dies at twenty-eight.", "Su Mo with Ra");
lives("6.11", "-", "Dies at twenty-eight without fail.", "Su Mo with Ra; Ju in 12");
lives("6.12", "-", "Dies in the twenty-second year.", "L8 Mo in angle; H1 untouch soft", held(8), (k) => { const g = KENDRA.flatMap((h) => soft(k, h)).filter((x) => x !== "Mo"); return say(!g.length, "no gentle planet in an angle"); });
lives("6.13", "-", "Lives thirty years.", waning, "Mo sign Cn; L8 in angle; L1 weak", hardIn(8));
lives("6.14", "-", "Dies in the twenty-seventh year.", (k) => { const a = k.lord(1), c = k.lord(8), s = Math.floor(mod(k.lon(a) + k.lon(c), 360) / 30), h = mod(s - k.sign("As"), 12) + 1, g = k.inSign(s, k.hards); return say(a !== c && [1, 4, 7, 10, 8].includes(h) && g.length, `the places of the first and eighth lords add up to ${k.signName(s)}, house ${h}, which holds ${k.names(g)}`, a, c, ...g); });
lives("6.15", "-", "Lives twenty-four years, whatever gentle planets look on.", "L8 in trine; L1 in 8; L1 touch hard");
lives("6.16", "-", "Lives twenty-two years.", "Ju seen Sa | Ju with Ra", hardIn(1), held(8));
lives("6.17", "-", "Dies at thirty.", "L1 in 1; Su Mo in 4; Mo with Ma/Sa/Ra/Ke; L8 in angle");
lives("6.18", "-", "Lives thirty years or thirty-two.", "L8 in angle; L1 weak");
lives("6.19", "-", "Lives forty years.", "Mo L1 weak; Mo L1 seen hard; Mo L1 in last");
lives("6.20", "-", "Lives thirty-six years.", "Ju Ve in angle; L1 with hard; L1 in last", joint(false));
w("6.21", "longevity", "illness- Always ill. || death- Dies in the thirty-sixth year.", "Su in 1; Su foe", shut("As"));
lives("6.22", "-", "Lives thirty-six years.", "Su Mo in 1", gulikaRises, (k) => say(KIND.every((g) => !k.kendra(g) && k.h(g) !== 8), `${at(k, KIND)}, none in an angle or the eighth`, ...KIND));
lives("6.23", "-", "Lives forty years.", "As fixed; L8 in 1", softIn(8));
lives("6.24", "~", "Lives fifty years.", (k) => { const a = k.lord(1), c = k.lord(8), g = k.hards.filter((x) => x !== a && x !== c && (k.nav(x) === k.nav(a) || k.nav(x) === k.nav(c))); return say(k.vh(9, a) === 8 && k.vh(9, c) === 1 && g.length, `in the ninth-part chart ${k.name(a)} is in the eighth, ${k.name(c)} in the first, with ${k.names(g)}`, a, c, ...g); });
lives("6.26", "~", "Lives sixty years.", "L1 in 12; L1 weak | L1 with hard; not Ju in 1");
lives("6.27", "-", "Lives forty-four years.", "L8 in angle; Ma in 1; Su Sa in 3 6");
lives("6.28", "-", "Lives forty-eight years.", "Mo vargottama; Mo in 1; Mo seen hard", (k) => say(KIND.every((g) => !k.able(g)), `${at(k, KIND)}, none of them strong`, ...KIND));
lives("6.29", "~", "Life is of middle length.", "Me Ju Ve host Su/Ma/Sa; Me Ju Ve navhost Su/Ma/Sa; not Me/Ju/Ve in angle; Su Ma Sa in angle");
lives("6.30", "~", "Lives fifty-two years.", "Sa in 1; As dual; Mo in 8 12");
lives("6.31", "~", "Lives fifty years.", "Su in 1; Su sign Cn Sc; Su with hard; Mo in 2; not Ju in angle");
lives("6.32", "~", "Life is of middle length.", hardIn(4, 8), "H4 H8 untouch soft");
lives("6.32", "~", "Life is of middle length.", hardFrom("Mo", 4, 8), (k) => say([4, 8].every((h) => !k.softs.some((g) => k.touch(g, k.at(h, "Mo")))), "no gentle planet holds or sees those houses", "Mo"));
lives("6.33", "~", "Life is of middle length.", one("Ju", "Ve"), hardIn(4, 10), "Mo in 12");
lives("6.34", "~", "Lives fifty-eight years.", "L1 nav Cp Aq; Mo in bad", one("Mo", "L8"));
w("6.35", "work fame", "+ Rises to rule. || death~ Lives fifty-eight years.", within(...BAD));
lives("6.36", "~", "Lives sixty years.", (k) => { const a = k.lord(1), g = FOUL.filter((x) => x !== a); return say(g.every((x) => BAD.includes(k.h(x, a))), `${at(k, g)}, in the sixth, eighth or twelfth from ${k.name(a)}`, a, ...g); }, noneIn("soft", 8));
lives("6.37", "~", "Lives sixty-five years.", "L1 M1 combust | L1 M1 in 7 8; not Ju in angle");
lives("6.38", "+", "Lives seventy years.", "Su Ma Sa in 1; Ju weak; Mo in 5 12");
w("6.40", "learning wealth", "death+ Lives long. || + Wise and wealthy.", countIn(4, 1, 2, 3, 4));
lives("6.40", "~", "Lives sixty years.", countIn(4, 5, 6, 7, 8));
lives("6.40", "-", "Life is short.", countIn(4, 9, 10, 11, 12));
lives("6.41", "+", "Lives eighty years.", (k) => say(FOUL.every((g) => FOUL.includes(k.host(g))) && KIND.every((g) => k.kendra(g)), at(k, [...FOUL, ...KIND]), ...FOUL, ...KIND));
lives("6.42", "+", "Lives eighty years.", "Ju Mo in 4; L1 in 11; L1 able; Me/Ve in 10");
lives("6.43", "+", "Lives eighty-five years.", "Su Ma Sa in angle; Su Ma Sa nav Sg Pi; Ju in 1; not Mo/Me/Ve in 8");
lives("6.44", "+", "Life is long.", "L1 able; Su Ma Sa host Su/Ma/Sa; Me Ju Ve host Mo/Me/Ju/Ve");
lives("6.45", "+", "Lives a hundred years.", "Ma in 8 | Su in 1; Ju in angle");
w("6.46", "health fortune character", "death+ Lives a hundred years. || + Free of illness, happy in every way, and works for the common good.", noneIn("hard", 1, 4, 7, 10, 5, 9, 8), "L1 Ju in angle");
w("6.47", "work", "death+ Lives long. || + Rules land.", navs(["Su", "Ma", "Sa"], [0, 3, 6, 9]), navs(["Ju", "Ve"], [1, 4, 7, 10]), navs(["Mo", "Me"], [2, 5, 8, 11]));
w("6.48", "health", "death+ Lives a hundred years. || + Free of illness.", full, "Mo in 1", (k) => { const a = k.softs.filter((g) => g !== "Mo" && [4, 9].includes(k.h(g)) && k.nav(g) % 2 === 0), c = hard(k, 1).filter((g) => k.nav(g) % 2 === 1); return say(a.length && c.length, `${at(k, a)}, in odd ninth parts; ${at(k, c)}, in even ones`, ...a, ...c); });
w("6.49", "character work", "death+ Lives long. || + Of fine character, with the bearing of a ruler.", "L1 able; L1 in angle; L1 unseen hard; L1 seen soft");
lives("6.50", "-", "Life is short, or is of middle length and hard.", (k) => { const a = k.lord(1), c = k.lord(8); return say(a !== c && k.strongest([c, a]) === c, `${k.putLord(8)}, stronger than the first lord`, c, a); }, "L8 in angle", hardIn(8, 12));
lives("6.51", "+", "Lives for an age, with the help of elixirs.", "Sa in 9", (k) => say(k.h("Me") === 1 && k.joined(...KIND) && KIND.every((g) => k.nav(g) === k.nav("Me")), `${at(k, KIND)}, in one ninth part`, ...KIND));
lives("6.52", "+", "Lives beyond all counting: two thousand years, the verse says.", "Ju Me Sa in 1 4 6 8 9", oneNav("Ju", "Me", "Sa"));
w("6.53", "release learning", "+ Takes to a life of penance in boyhood, and writes many learned works. || death+ Lives for an age.", navs(SEVEN, [8, 11]), within(1, 4, 7, 10, 9, 2));
w("6.54", "wealth", "death+ Lives for an age. || + Wealthy.", navs(["Su", "Ma", "Ju"], [9, 10]), "Su Ma Ju in angle 9; Su Ma Ju able; Mo in 1", (k) => say(k.deg("Mo") >= 80 / 3, "the Moon is at the end of her sign", "Mo"));
named("Muni", "6.55", "release learning", "+ A great sage who writes many learned works. || death+ Lives for an age.", "L9 in 9; L9 seen Ma; Mo nav Sc Ar");
lives("6.56", "+", "Lives years beyond counting.", waxing, "Mo in 1 11; Mo friend | Mo exalted; Sa in 9; Sa able", (k) => say(k.navOwn("Mo") || k.navExalted("Mo") || k.friend("Mo", LORDS[k.nav("Mo")]) === 1, `the Moon is in a good ninth part, ${k.signName(k.nav("Mo"))}`, "Mo"));
w("6.57", "release fame", "+ Liked by the sages. || death+ Lives long.", "Su Me in 1; Sa in 2 9 10", one("Sa", "Ju"), oneNav("Sa", "Ju"));
const ENDS = BAD.flatMap((h) => [h]), ends = (k: Kit) => ENDS.flatMap((h) => k.in(h));
lives("7.67", "-", "Life is short.", (k) => { const g = ends(k); return say(g.length && g.every((x) => k.hard(x)), `only hard planets in the sixth, eighth and twelfth: ${at(k, g)}`, ...g); });
lives("7.67", "+", "Life is long.", (k) => { const g = ends(k); return say(g.length && g.every((x) => k.soft(x)), `only gentle planets in the sixth, eighth and twelfth: ${at(k, g)}`, ...g); });
lives("7.67", "~", "Life is of middle length.", (k) => { const g = ends(k); return say(g.some((x) => k.hard(x)) && g.some((x) => k.soft(x)), `hard and gentle planets in the sixth, eighth and twelfth: ${at(k, g)}`, ...g); });

// ================================================================ 8. how periods ripen
w("8.3", "fortune", "+ Life goes well from birth on.", "M1 high | M1 friend | M1 navown; M1 unseen hard");
w("8.4", "fortune", "+ Happy in the early part of life.", allIn(KIND, [3, 6, 11]));
w("8.4", "marriage wealth children", "+ A partner, money and children come in the later part of life.", allIn(FOUL, [3, 6, 11]));
each(SEVEN, "8.6", "fortune", "~ Its period gives less and less good as it goes on.", (k, g) => mod(k.lon(g) - (EXALT[g][0] * 30 + EXALT[g][1]), 360) < 180, (k, g) => `${k.put(g)}, on its way down from exaltation to fall`);
each(SEVEN, "8.6", "fortune", "+ Its period gives its results in full.", (k, g) => mod(k.lon(g) - (EXALT[g][0] * 30 + EXALT[g][1]), 360) >= 180, (k, g) => `${k.put(g)}, on its way up from fall to exaltation`);
each(SEVEN, "8.11", "fortune", "+ Its period gives its results in full.", (k, g) => (k.hora(g) === "Su" && k.nav(g) !== 3) || (k.nav(g) === 4), (k, g) => `${k.put(g)}, in the hora or ninth part of the Sun`);
each(SEVEN, "8.11", "fortune", "- What its period promises comes only in dreams.", (k, g) => (k.hora(g) === "Mo" && k.nav(g) !== 4) || (k.nav(g) === 3 && k.hora(g) !== "Su"), (k, g) => `${k.put(g)}, in the hora or ninth part of the Moon`);
each(SEVEN, "8.12", "fortune", "+ Its period is good all the way through.", (k, g) => k.h(g) === 1 || k.exalted(g) || k.own(g) || LORDS[k.varga(3, g)] === g, (k, g) => `${k.put(g)}, rising, exalted, at home or in its own third`);

// ================================================================ 9. the Sun's period
per("Su", "9.1", "travel wealth", "~ Its period takes the person to live away from home, among forests, hills and forts. || +[wealth] Money comes through the learned, temples, fire, rulers, study and medicine.");
per("Su", "9.2", "work fame learning", "+ Its period makes the person skilled in sacred words, clear of speech, clever, bent on famous deeds, and a leader of armed men.");
per("Su", "9.3", "character wealth", "loss-[family children home] Its period may take away partner, child and home. || - Makes the person rash and unsteady, and brings debts. || conduct- Kills animals and snakes. || illness- Trouble of the eyes, belly, teeth and ears.");
per("Su", "9.4", "rivals", "- Its period brings danger from rulers and thieves, and quarrels with relatives. || loss-[wealth family] Money and the person's own people are lost.");
per("Su", "9.5", "work wealth fame", "+ Its period brings courage, work worthy of the person's birth, the father's property and a good name in the country. || - Trouble from the ruler's men.", up("Su"));
per("Su", "9.6", "family rivals", "illness- Its period brings trouble of the belly and the head. || - Falls out with own people, and is in danger from four-footed animals.", gone("Su"));
per("Su", "9.7", "family wealth fame", "loss-[wealth children marriage] Its period takes away farm, cattle, child and partner. || illness- Trouble of the heart, eyes and private parts. || - Strained terms with relatives. || + Keeps the good name unhurt.", "Su sign Ta");
per("Su", "9.8", "learning wealth", "+ Its period brings love of learning, arts and poetry, farms, cattle, grain, and money through cousins.", "Su sign Ge");
per("Su", "9.9", "fame wealth", "+ Its period brings fame and money from rulers. || loss-[family] Parted from father and relatives. || - Ruled by women, and very sharp. || illness- Ailments of wind.", "Su sign Cn");
per("Su", "9.10", "wealth work fame family", "+ Its period brings every kind of wealth, a ruler's standing, farms, great fame, and life with partner and children, in forts and forests.", "Su sign Le");
per("Su", "9.11", "wealth fame children", "+ Its period brings income through cattle, the learned and temples, children, and fame across the world.", "Su sign Vi");
per("Su", "9.12", "travel", "loss-[wealth children marriage] Its period ruins farm, children, friends, money and partner. || - Goes to foreign lands, in fear of thieves and fire.", low("Su"));
per("Su", "9.13", "wealth marriage", "+ Its period brings money from rulers and the comforts of it. || - Grief from a partner's hostility. || conduct- Gains by cheating others.", rose("Su"));
per("Su", "9.14", "rivals mind family", "+ Its period makes the person mighty in a fight, though without good sense. || - Danger from poison, water and weapons, and no way to reach the parents.", "Su sign Sc");
per("Su", "9.15", "family wealth learning fame", "+ Its period brings joy from partner and children, plenty of money, honour from rulers and the learned, and pleasure in study and music.", "Su sign Sg");
per("Su", "9.16", "work marriage", "- Its period puts the person to others' work, and brings misery through the partner. || loss-[wealth children] Money and children are lost. || illness- Jaundice, and harm to a limb.", "Su sign Cp");
per("Su", "9.17", "family character", "illness- Its period brings disease of the heart. || loss-[children] Children are lost. || - Carries tales, eats at others' tables, and is disliked by partner and relatives.", "Su sign Aq");
per("Su", "9.18", "wealth marriage fame children", "+ Its period brings respect, money, comfort and the partner's love; lives like a ruler, with the children always in mind. || illness- Fevers that come and go.", "Su sign Pi");

// ================================================================ 10. the Moon's period
const climbs = (k: Kit) => mod(k.lon("Mo") - 213, 360) < 180;
per("Mo", "10.7", "fortune fame", "+ Its period brings success in everything and fame across the world.", waxing, (k) => say(climbs(k), `${k.put("Mo")}, on her way up to exaltation`, "Mo"));
per("Mo", "10.7", "fortune", "loss- Its period brings only ruin.", waning, (k) => say(!climbs(k), `${k.put("Mo")}, on her way down from exaltation`, "Mo"));
per("Mo", "10.7", "work wealth learning character", "+ Its period makes the person a ruler's adviser, much respected, modest and skilled in the arts, with money through temples, the learned and sacred words.");
per("Mo", "10.8", "wealth fame marriage children", "+ Its period brings flowers, fruit and orchards, fame, courage, partner and children, good sense and wealth, and keeps the person on the move.");
per("Mo", "10.9", "release learning character", "+ Its period makes the person devout, helpful, well disposed, and expert in dance and other arts. || illness- Ailments of phlegm and wind.");
per("Mo", "10.10", "health family", "~ Its period gives bodily strength, but makes the person sleepy, lazy, and at odds with relatives. || conduct- Given to drink.", waning);
per("Mo", "10.11", "marriage children wealth work", "+ Its period brings partner and children, honest money, and service in foreign lands. || loss-[siblings] A brother is lost. || illness- Trouble of the head.", "Mo sign Ar");
per("Mo", "10.12", "work wealth children", "+ Its period brings a kingdom, children, jewels, elephants, horses and cattle. || ~ The partner rules the person.", up("Mo"));
per("Mo", "10.13", "travel wealth family", "~ Its period takes the person to live abroad, with money from farming and sales, and bad blood with relatives. || illness- Ailments of phlegm and wind.", (k) => say(k.root("Mo"), `${k.put("Mo")}, in her root part`, "Mo"));
per("Mo", "10.14", "fortune wealth marriage", "+ In the middle of life its period brings the height of happiness, much wealth, the company of ministers and the learned, and a loving partner.", "Mo sign Ta");
per("Mo", "10.15", "", "death-[mother] The mother may die in its period. || conduct- Turns to wrong.", "Mo sign Ta", (k) => say(k.deg("Mo") < 15, "the Moon is in the first half of Taurus", "Mo"));
per("Mo", "10.15", "", "loss-[father] Its period parts the person from the father.", "Mo sign Ta", (k) => say(k.deg("Mo") >= 15, "the Moon is in the second half of Taurus", "Mo"));
per("Mo", "10.16", "wealth mind travel release", "+ Its period makes the person clever and devout, with money, clothes and pleasures, moving from place to place.", "Mo sign Ge");
per("Mo", "10.17", "wealth learning travel", "+ Its period brings earnings from land, water, farms, cattle and grain, and skill in reading the stars; roams forests, hills and forts. || illness- Disease of the lower bowel.", "Mo sign Cn");
per("Mo", "10.18", "learning wealth fame", "+ Its period brings knowledge, money and wishes fulfilled, and puts the person above others. || illness- Harm to a limb. || ~[children] Few children.", "Mo sign Le");
per("Mo", "10.19", "travel learning marriage", "~ Its period takes the person abroad, with skill in letters and arts, aims reached, a new partner, and little money.", "Mo sign Vi");
per("Mo", "10.20", "marriage mind wealth", "- Its period brings trouble through a partner, blocked plans, an unsteady mind, poverty and grief. || conduct-[fame] Loses self-respect.", "Mo sign Li");
per("Mo", "10.21", "mind", "death- Its period may bring death. || illness- Many kinds of illness. || loss-[marriage] The partner may be lost. || - Spirits break, and the person regrets own thoughts.", low("Mo"));
per("Mo", "10.22", "marriage wealth", "~ Its period brings a partner of small means, and money from buying and selling. || illness- Disease of the private parts, and paralysis.", rose("Mo"));
per("Mo", "10.23", "wealth home children", "+ Its period brings elephants and horses, many houses, great wealth and joy in the children. || loss-[wealth] The family property is used up.", "Mo sign Sg");
per("Mo", "10.24", "character wealth learning", "- Its period makes the person jealous and poor, living in a dancer's house, though learned in the Vedas. || loss-[marriage children home] Partner, land and children are lost.", "Mo sign Cp");
per("Mo", "10.25", "work wealth mind", "- Its period brings low work, heavy debts and a changeable mind. || conduct- Keeps bad company in love. || illness- Disease of the lower bowel and stomach.", "Mo sign Aq");
per("Mo", "10.26", "rivals", "- Its period sets a powerful person against this one, and brings loss. || illness- Trouble of the teeth, eyes and ears. || loss-[family] Partner and children leave.", "Mo sign Aq; Mo vargottama");
per("Mo", "10.27", "wealth family rivals travel", "+ Its period brings money from river and sea, cattle, life with partner and children, victory over enemies, good sense and much travel.", "Mo sign Pi");
per("Mo", "10.28", "wealth children", "+ Its period brings hoarded wealth, comforts and children. || illness- Harm to a limb. || loss-[mother father] Loses the parents early.", "Mo sign Pi; Mo vargottama");
per("Mo", "10.29", "fame character learning", "+ Its period ripens old wishes, and makes the person chief among own people, clever, strong, good and very learned.", "Mo vargottama");
per("Mo", "10.30", "wealth", "+ Its period brings money from every side.", full, "Mo in 12");
per("Mo", "10.30", "wealth", "- What its period would bring shrinks day by day.", waning, "Mo in 12 | Mo foe | Mo fallen");
per("Mo", "10.32", "", "death- Its period may bring death. || illness- Often ill in its period.", "Mo fallen; Mo in 8");
per("Mo", "10.32", "", "death- Its period may bring death. || loss-[family] Or the person is cast out by the community.", "Mo fallen; Mo in 8; Mo with hard");
per("Mo", "10.33", "mind", "loss-[home work] Its period takes away kingdom or country, and brings ruin and grief. || illness- Jaundice and the like. || - Danger from water.", "Mo combust");

// ================================================================ 11. the period of Mars
per("Ma", "11.4", "wealth rivals", "+ Its period brings earnings from fire, land, vehicles and medicine. || conduct- Earns also by lies, tricks and cruel acts, serves a low partner and covets others' money. || illness- Bile, bad blood and fever. || loss-[family] Partner, children, relatives and teachers leave.");
per("Ma", "11.5", "marriage children wealth", "+ Its period keeps the person among own people, with partner, children, wealth, courage, strong desire and good sense.", (k) => say(k.root("Ma"), `${k.put("Ma")}, in its root part`, "Ma"));
per("Ma", "11.6", "fame mind", "+ Its period brings fame and high spirits. || illness- Trouble from bile. || - Danger of theft, and great worry.", "Ma sign Ar");
per("Ma", "11.7", "work character", "loss-[work] Its period takes away the person's post. || illness- Falls ill. || - Grieves, talks much, eyes others' money, and has small regard for teachers and gods.", "Ma sign Ta");
per("Ma", "11.8", "travel family mind", "~ Its period takes the person to foreign lands or cities, and makes for strong desire. || - Dislikes own relatives, and is much strained in mind. || illness- Ailments of wind.", "Ma sign Ge");
per("Ma", "11.9", "gains character", "+ Its period brings gain from water, gardens and fire, and good conduct. || loss-[family] Partner, child and relatives are lost. || illness- Harm to limbs. || conduct- Cheats the public.", "Ma sign Cn");
per("Ma", "11.10", "fame character rivals wealth", "+ Its period brings fame for rare virtues, strength, the lead over enemies, and a wealth of elephants and horses. || illness- Disease of the lower bowel.", rose("Ma"));
per("Ma", "11.11", "work fame", "+ Its period makes the person a leader of the people, full of zeal. || loss-[family wealth] Partner, children and money are lost. || - Trouble from weapons and fire.", "Ma sign Le");
per("Ma", "11.12", "work wealth marriage children", "+ Its period brings position, money, comforts, land, partner and children, and skill in arranging great rites. || illness- A squint.", "Ma sign Vi");
per("Ma", "11.13", "wealth work", "illness- Its period brings sores of the private parts and harm to a limb. || - Loses money through a partner, quarrels with workers, and has no horses or elephants.", "Ma sign Li");
per("Ma", "11.14", "learning wealth", "+ Its period brings knowledge of truth and philosophy, and wealth and grain from farming. || - Turns against friends. || death- May be killed by poison, fire or weapon.", "Ma sign Sc");
per("Ma", "11.15", "wealth fame", "+ Its period brings money through the learned, temples and rulers, and great respect; the person does what is hard to do. || - Stirs up quarrels.", "Ma sign Sg");
per("Ma", "11.16", "work wealth", "+ Its period brings vehicles, a kingdom and jewels; fights without check, and is chief of own people.", up("Ma"));
per("Ma", "11.17", "wealth character", "~ Its period sets the person working hard for wealth, with trouble from snakes, animals and weapons. || + Helps the fallen and keeps them happy.", gone("Ma"));
per("Ma", "11.18", "wealth", "- Its period brings want and misery. || conduct- Gives up right practice, and is proud and bad in ways. || loss-[children] Children are lost.", "Ma sign Aq");
per("Ma", "11.19", "wealth travel", "- Its period brings heavy spending, debts and life abroad. || illness- Sickness and wounds. || loss-[children] Children are lost.", "Ma sign Pi");
per("Ma", "11.20", "fame work", "+ Its period brings world-wide fame, strength and a name in the army, and doubles what its house gives.", "Ma vargottama");
per("Ma", "11.22", "mind", "loss- Its period brings worry over troubles of every sort, and a bent towards ruin.", "Ma combust");
per("Ma", "11.23", "rivals fame", "- Its period brings misunderstandings, lawsuits and hindrances, and puts the good name at stake for the sake of relatives. || death- May bring death.", "Ma in 8");
per("Ma", "11.24", "work rivals wealth", "+ Its period brings a kingdom, victory over enemies and neighbouring lands, vehicles, a following and wealth.", "Ma in 7 8 9 10 11 12 from Su; Ma exalted; Ma in 10 11");

// ================================================================ 12. the period of Mercury
per("Me", "12.1", "learning wealth work", "+ Its period has the person teaching, among relatives, earning by farming and rites, in work that fits the family.");
per("Me", "12.2", "learning home", "+ Its period brings skill in sculpture and other arts, music, a well-furnished house, a quick eye for people's hints, and lively speech.");
per("Me", "12.3", "marriage learning", "+ Its period brings love of the partner, modesty, learning and the teachers' favour. || illness~ Small ailments. || - Trouble through friends, or from clawed animals.");
per("Me", "12.4", "fortune wealth", "~ Its period is lucky, but money does not pile up. || illness- Trouble from wind, phlegm and bile.");
per("Me", "12.6", "learning mind", "+ Its period brings zeal for science, good sense and courage. || conduct- Tells lies, has no money, and has an eye on what others own.", "Me sign Ar");
per("Me", "12.7", "wealth fame family", "+ Its period brings wealth and fame. || -[mother family wealth] Unlucky for the mother; debts for relatives' sake, and an ill-disposed partner and children. || illness- Disease of the throat.", "Me sign Ta");
per("Me", "12.8", "wealth children marriage family", "+ Its period brings many kinds of wealth and pleasure, many children, good sense and the love of cousins. || ~[mother marriage] Has two mothers, and more than one partner.", "Me sign Ge");
per("Me", "12.9", "family travel wealth", "- Its period brings trouble from relatives and few comforts, and a wish to live far away. || + Money comes through poetry and the arts.", "Me sign Cn");
per("Me", "12.10", "learning siblings", "loss-[learning wealth] Its period takes away wisdom and wealth. || - No joy from brothers and relatives, and dislike of the partner. || +[fame] Celebrated among the public.", "Me sign Le");
per("Me", "12.11", "learning wealth rivals", "+ Its period brings wisdom and wealth, makes a writer with a love of poetry and a sense of politics, and overcomes enemies.", "Me exalted", (k) => say(k.deg("Me") <= 15, "Mercury is not past its degree of exaltation", "Me"));
per("Me", "12.12", "fame travel wealth", "+ Its period brings fame, a wish to live abroad, and wealth by honest strength.", (k) => say(k.root("Me"), `${k.put("Me")}, in its root part`, "Me"));
per("Me", "12.13", "family", "illness- Its period brings a fault in a limb. || - Falls out with own people. || loss-[wealth] Pleasures, cattle and money are lost.", "Me sign Vi", (k) => say(k.deg("Me") > 20, "Mercury is in the last part of Virgo, its own sign", "Me"));
per("Me", "12.14", "learning work mind", "+ Its period makes a good speaker, skilled in sculpture, who lives by trade. || illness- A fault of the eyes. || - Restless, and put to grief by elephants and horses.", "Me sign Li");
per("Me", "12.15", "home wealth", "- Its period has the person living on what is given, with trouble in the house and want. || conduct- A secret love with a servant.", "Me sign Sc");
per("Me", "12.16", "work fame wealth", "+ Its period makes a group leader and minister, with a title, and money from farming, cattle and grain.", "Me sign Sg");
per("Me", "12.17", "work travel", "- Its period brings debts, others' work, life abroad, wandering, low company and delusion. || illness- Bodily pain.", "Me sign Cp");
per("Me", "12.18", "wealth family travel", "- Its period dims the person's lustre, with little food, no money, grief from relatives, a bad partner and life far away.", "Me sign Aq");
per("Me", "12.19", "learning fame character", "+ Its period brings deep knowledge of the Vedas, a giving hand, and the lead among people who love the person.", "Me sign Pi");
per("Me", "12.20", "mind work", "- Its period brings unrest of mind, a petty life by farming, and lodging with others. || illness- Loses strength and falls ill. || loss-[family] Relatives are lost.", "Me fallen");
per("Me", "12.22", "mind", "loss-[home wealth] Its period makes the person give up land and waste money. || illness- Low spirits, jaundice and cough.", "Me combust");
per("Me", "12.23", "fortune", "~ Its period brings good and bad events together, doubled or trebled.", "Me vargottama");
per("Me", "12.24", "work learning wealth", "~ Its period gives mixed results, with the lead among own people, knowledge, comforts, wealth, and enemies too.", "Me in 10 11 1 4");

// ================================================================ 13. the period of Jupiter
per("Ju", "13.1", "learning release fame", "+ Its period brings wide knowledge of the Vedas, the four aims of life, great good sense and the lead among people.");
per("Ju", "13.2", "wealth work", "+ Its period brings earnings from teaching, worship, medicine and rites, and a ruler's favour.");
per("Ju", "13.3", "wealth marriage children fame", "+ Its period brings horses and vehicles, land, clothes, partner and children, good company, and a place of honour.");
per("Ju", "13.4", "mind learning", "+ Its period makes the person think before acting, know past, present and future, and act wisely. || illness- Disease of the spleen, abscesses, and trouble of the upper body.");
per("Ju", "13.6", "work wealth learning", "+ Its period makes the person a wise leader with a ruler's money, partner, children, friends and pleasures, free of grief.", "Ju sign Ar");
per("Ju", "13.7", "rivals travel wealth", "- Its period brings trouble from enemies, much grief, life abroad, and earnings made without heart.", "Ju sign Ta");
per("Ju", "13.8", "wealth family mother", "+ Its period brings wealth and a living from farming. || - Dislikes women and own relatives, and is bad luck to the mother. || illness- A fault in a limb.", "Ju sign Ge");
per("Ju", "13.9", "work wealth fame", "+ Its period brings work worthy of the person's birth, a kingdom, growing comfort and pleasure, a spotless name and wealth.", up("Ju"));
per("Ju", "13.10", "travel marriage wealth", "- Its period keeps the person roaming, with a bad partner and grief from parents. || loss-[wealth] Sells all the family property.", gone("Ju"));
per("Ju", "13.11", "release wealth family", "+ Its period makes a religious head, with money from the ruler, and cattle, children and partner won by rare qualities.", "Ju sign Le");
per("Ju", "13.13", "wealth learning home", "+ Its period brings money through the ruler and the partner, gains from cattle, learning, clothes and vehicles. || - Quarrels with workers, and loses the place held.", "Ju sign Vi");
per("Ju", "13.14", "family mind", "- Its period dulls the person's zeal. || loss-[family] Ruins own partner and children. || illness- Bad ulcers, and eats less day by day.", "Ju sign Li");
per("Ju", "13.15", "release character travel", "+ Its period has the person in sacred work, full of zeal, principled and minded to serve the public. || -[wealth] Wanders, and owes money on many sides.", "Ju sign Sc");
per("Ju", "13.16", "work fame wealth", "+ Its period makes a person of weight, a wise minister or ruler of a district, rich and happy, though ruled by women.", (k) => say(k.root("Ju"), `${k.put("Ju")}, in its root part`, "Ju"));
per("Ju", "13.17", "travel wealth release", "+ Its period brings money by travel, happiness, great rites, cattle and gains from farming.", "Ju sign Sg");
per("Ju", "13.18", "family work wealth", "- Its period brings grief through relatives, others' work and poverty. || illness- Trouble of the belly, ears and private parts.", "Ju fallen", (k) => say(k.deg("Ju") <= 5, "Jupiter is not past its degree of fall", "Ju"));
per("Ju", "13.19", "work wealth", "~ Its period has the person living in forests, gaining through hunters and farming. || - Hardship from trees, cheats and the like.", rose("Ju"));
per("Ju", "13.20", "wealth fame family", "+ Its period brings money by the person's own name and courage. || - Carries tales, lives by small work, is at odds with own people, and loses money.", "Ju sign Aq");
per("Ju", "13.21", "fame learning character", "+ Its period makes the person first among own people, humble and liked by women, earning by teaching and sacred talks.", "Ju sign Pi");
per("Ju", "13.22", "fame wealth family", "+ Its period brings honour from the public, plenty of wealth, and life with partner and children. || illness- Grows thin.", "Ju vargottama");
per("Ju", "13.23", "fortune", "~ Its period brings grief and happiness in equal parts.", "Ju combust");
per("Ju", "13.23", "", "loss-[family wealth] Its period takes away children, partner and wealth. || illness- Many diseases.", "Ju fallen | Ju foe");

// ================================================================ 14. the period of Venus
per("Ve", "14.1", "marriage wealth fame", "+ Its period brings a partner, ornaments, clothes, happiness, pleasure, respect and wealth.");
per("Ve", "14.2", "learning character", "+ Its period brings many branches of learning, good sense, skill in dance and song, courtesy, and the habit of feeding others.");
per("Ve", "14.3", "wealth marriage children work", "+ Its period brings skill in buying and selling, cattle, children, wealth, the family property, and a name for good qualities.");
per("Ve", "14.4", "siblings children", "illness- Its period brings ailments of wind, phlegm and bile. || - Great worry through brothers and children, and the hate of low people. || conduct- To be pitied for leaving the right path.");
per("Ve", "14.6", "marriage travel", "+ Its period brings the favour of a princess. || loss-[marriage wealth fame] Happiness, money and honour are lost through a partner. || ~[travel character] On the move, impatient, lordly, and living on little.", "Ve sign Ar");
per("Ve", "14.7", "wealth learning marriage children", "+ Its period brings farms, cattle, a partner, children, wide learning, generous gifts and the ruler's favour.", "Ve sign Ta");
per("Ve", "14.8", "work wealth travel", "+ Its period brings much activity, zeal, wealth, a love of strange tales and life abroad.", "Ve sign Ge");
per("Ve", "14.9", "work marriage wealth", "+ Its period keeps the person at work, of good character, with many ways of living. || ~[marriage] Two partners.", "Ve sign Cn");
per("Ve", "14.10", "wealth mind", "+ Its period brings money through a distinguished woman, and good sense. || - Eyes others' money, has few children, and loses cattle.", "Ve sign Le");
per("Ve", "14.11", "work mind travel", "- Its period brings no joy in the family's work, less zeal, a changeable mind and a wish to live abroad. || loss-[marriage] The partner leaves.", "Ve sign Vi");
per("Ve", "14.12", "wealth travel", "- Its period brings trouble from rulers and thieves, begging for food, and wandering. || illness- Unwell and weak.", "Ve sign Vi; Ve vargottama");
per("Ve", "14.13", "fame wealth", "+ Its period brings a high name, gains from farming, cattle and grain, and wealth from the wise.", "Ve sign Li");
per("Ve", "14.14", "travel wealth", "- Its period makes the person wander, talk too much, mind others' affairs, stir up disputes and fall deep in debt.", "Ve sign Sc");
per("Ve", "14.15", "rivals fame family learning", "+ Its period roots out enemies and brings leadership, respect, skill in poetry, the ruler's love, and joy in partner and children.", "Ve sign Sg");
per("Ve", "14.16", "mind rivals marriage", "+ Its period brings patience in any grief, happiness and victory over enemies. || - A bad partner, and a family spoken ill of. || illness- Ailments of wind and phlegm.", "Ve sign Cp");
per("Ve", "14.17", "mind", "- Its period keeps the person agitated. || illness- Falls ill. || conduct- Drawn to others' partners, breaks vows, and takes to mean acts.", "Ve sign Aq");
per("Ve", "14.18", "fame learning wealth self", "+ Its period makes the person foremost in the family, wise, wealthy and good-looking, a ruler, with money from farming.", "Ve sign Pi");
per("Ve", "14.19", "character fame", "+ Its period brings self-respect, and the making of tanks and canals for the public. || illness- Suffers from sickness.", "Ve sign Pi; Ve vargottama");

// ================================================================ 15. the period of Saturn
per("Sa", "15.1", "fame learning work", "+ Its period brings fame greater than the father's, good sense, wide learning, and the lead of a group, village or town.");
per("Sa", "15.2", "wealth release home", "+ Its period brings elephants, horses, cattle, wealth and cousins' money, regard for the gods and the learned, an old house, and joy in little.");
per("Sa", "15.3", "character work marriage", "~ Its period makes the person drowsy yet able to work hard, modest, given to temple work, disliked by own people and drawn to older partners.");
per("Sa", "15.4", "", "illness- Its period brings ailments of wind and phlegm, weakness, and a fault in the limbs.");
per("Sa", "15.5", "home work", "loss-[home work siblings] Its period takes away home, work, brothers and relatives. || illness- Disease of the skin and feet. || - Cunning, and goes the person's own way.", "Sa sign Ar");
per("Sa", "15.6", "wealth mind", "+ Its period brings grain from farming. || - Grief from a fall, a low standing and no zeal.", rose("Sa"));
per("Sa", "15.7", "fame mind work", "+ Its period brings titles, great good sense, a ruler's standing, service in war, and great zeal for good deeds.", "Sa sign Ta");
per("Sa", "15.8", "children wealth", "+ Its period brings joy in children, wealth and happiness. || - Impatient; loses through women, thieves and fights, and is keen on others' work.", "Sa sign Ge");
per("Sa", "15.9", "mind", "- Its period brings worry and dependence on others, though the mind stays clever. || loss-[mother children family] Mother, children and relatives are lost. || illness- Sight and hearing grow weak.", "Sa sign Cn");
per("Sa", "15.10", "family wealth", "illness- Its period brings many diseases. || - Misunderstandings with children, partner and relatives. || + Wealth in cattle and horses.", "Sa sign Le | Sa nav Le");
per("Sa", "15.11", "learning wealth", "+ Its period brings learning, money by own labour, and the love of teachers, the learned and ascetics. || - Does harm to trees and waters.", "Sa sign Vi");
per("Sa", "15.12", "learning wealth fame", "+ Its period brings wisdom, wealth, regard for the person's learning, money that comes of itself, and happiness.", "Sa exalted");
per("Sa", "15.13", "work travel", "- Its period has the person wandering without aim, at the mercy of low people for a living. || conduct- Untruthful and unkind, and kills or traps small creatures.", "Sa sign Sc");
per("Sa", "15.14", "health fame wealth family", "+ Its period brings good health, honour from a ruler or rule itself, money by work or livestock, partner and children, and great vigour.", "Sa sign Sg");
per("Sa", "15.15", "wealth fortune", "+ Its period brings money by hard labour, good luck and the affection of older women. || - Loses money by trusting others.", "Sa sign Cp");
per("Sa", "15.16", "fortune fame wealth children", "+ Its period brings comfort, leadership, wisdom, children, and wealth from farming, cattle and grain.", (k) => say(k.root("Sa"), `${k.put("Sa")}, in its root part`, "Sa"));
per("Sa", "15.17", "wealth work release", "+ Its period brings money with little effort, and the lead over a group of villages; wants young partners and final release both.", "Sa sign Pi");
per("Sa", "15.18", "wealth mind fame", "~ Its period brings equal income and expense, and wide fame that soon breaks, with unhappiness and worry.", "Sa combust");

// ================================================================ 16. periods of any planet, and the five great yogas
each(FIVE, "16.2", "fame wealth", "+ Its period brings prestige, courage and wealth.", (k, g) => k.retro(g), (k, g) => `${k.put(g)}, moving backward`);
each(FIVE, "16.2", "work", "+ Its period brings a kingdom of the person's own.", (k, g) => k.retro(g) && ![8, 12].includes(k.h(g)) && (k.strong(g) || k.befriended(g) || k.navOwn(g) || k.navExalted(g)), (k, g) => `${k.put(g)}, moving backward in a good sign or ninth part`);
each(FIVE, "16.3", "family travel", "conduct- Its period brings bad acts, and the blame of relatives. || - Lives abroad, dependent on others.", (k, g) => k.retro(g) && (k.fallen(g) || k.inFoeSign(g)), (k, g) => `${k.put(g)}, moving backward in its fall or a foe's sign`);
per("Ra", "16.4", "mind", "- Its period holds two years of extreme grief.", (k) => say(k.hemmed("Ra"), `${k.put("Ra")}, stands between hard planets`, "Ra", ...k.in(2, "Ra"), ...k.in(12, "Ra")));
// Two planets can be each other's enemy only when neither is a friend by nature.
for (const m of SEVEN) for (const a of SEVEN) if (m !== a && natural(m, a) < 1 && natural(a, m) < 1) per(`${m} ${a}`, "16.4", "", "loss-[family] This sub-period parts the person from relatives. || illness- Brings disease.", (k) => say(k.bond(m, a) < 0 && k.bond(a, m) < 0, `${k.put(m)}; ${k.put(a)}: each the other's enemy`, m, a));
each(["Mo", "Ju", "Ve"], "16.5", "", "illness- Its period ends in disease and grief. || loss-[home] Ends in loss of place.", (k, g) => k.soft(g) && k.joined(g, "Ra"), (k, g) => `${k.put(g)}, with Rahu`);
each(SEVEN.filter((g) => g !== "Ju"), "16.6", "travel rivals", "loss-[home work] Its period brings wandering, and exile or loss of power. || - Insulted by enemies whose shelter is sought.", (k, g) => [k.lord(1), k.host("Mo")].some((l) => l !== g && k.friend(l, g) === -1), (k, g) => `${k.put(g)}, a foe of the first lord or of the lord of the Moon's sign`);
each(KIND, "16.7", "fortune", "- Its period turns out badly, gentle planet though it is.", (k, g) => k.fallen(g) || k.inFoeSign(g) || [6, 12].includes(k.h(g)));
per("Ve", "16.8", "", "illness- Its period brings sickness.", "Ve in 8; Ve own");
per("Ve", "16.8", "", "death- Its period may end in death.", "Ve in 8; Ve own; Ve with hard");
w("16.8", "longevity", "death- Life may end in the sub-period of the first lord.", "L1 in 8; L1 with hard");
each(SEVEN, "16.9", "fortune", "+ Its period is good, though it rules the eighth.", (k, g) => k.lord(8) === g && k.kendra(g) && !k.combust(g) && !k.joined(g, "Ra"), (k) => k.putLord(8));
each(SEVEN, "16.9", "", "death- Its period may bring death.", (k, g) => k.lord(8) === g && k.kendra(g) && (k.combust(g) || k.joined(g, "Ra")), (k, g) => `${k.putLord(8)}, ${k.combust(g) ? "lost in the Sun's light" : "with Rahu"}`);
w("16.12", "work fortune", "+ The lords of the ninth and tenth give good results.", "L9 L10 in angle");
w("16.14", "fortune", "+ Happy in the middle part of life.", or("L1 with Ju; L1 in angle", "M1 with Ju; M1 in angle"));
each(SEVEN, "16.15", "learning", "- Its period hinders study, when it falls in boyhood.", (k, g) => ["Su", "Ma", "Sa"].includes(LORDS[k.nav(g)]) && LORDS[k.nav(g)] !== g, (k, g) => `${k.put(g)}, in a ninth part ruled by ${k.name(LORDS[k.nav(g)])}`);
each(SEVEN, "16.15", "learning", "- Its period surely hinders study, when it falls in boyhood.", (k, g) => k.combust(LORDS[k.nav(g)]) && LORDS[k.nav(g)] !== g, (k, g) => `${k.put(g)}, in a ninth part ruled by ${k.name(LORDS[k.nav(g)])}, which is lost in the Sun's light`);
(["Ruchaka", "Bhadra", "Hamsa", "Malavya", "Shasha"]).forEach((name, i) => named(name, "16.18", "wealth fame work", "+ Lasting wealth, fame, merit and the rank of a great ruler, with elephants, horses and jewels. || death+ Lives long.", `${FIVE[i]} in angle; ${FIVE[i]} high; not ${FIVE[i]} combust`));
const great = (k: Kit) => FIVE.filter((g) => k.kendra(g) && k.strong(g));
w("16.19", "work children wealth", "~ The great yoga gives children and money only, not rule.", (k) => { const g = great(k).filter((x) => k.with(x, ["Su", "Mo"]).some((y) => k.unable(y))); return say(g.length, `${at(k, g)}, strong in an angle, beside a weak Sun or Moon`, ...g); });
each(SEVEN, "16.21", "work", "- Work begun in its period does not ripen.", (k, g) => k.fallen(g), (k, g) => `${k.put(g)}, in its fall`);
each(["Su", "Ma", "Sa", "Ra", "Ke"], "16.22", "", "death- Its period may bring death, by disease, on a journey or the like.", (k, g) => [6, 8].includes(k.h(g)) && k.seenBy(g).some((x) => BAD.includes(k.h(x)) && k.friend(g, x) === -1), (k, g) => `${k.put(g)}, seen by a foe in a bad house`);
per("Me", "16.25", "self wealth character", "+ Its period shows the lustre of earth: fine skin, hair and teeth, fragrance, contentment, money, a rise and good conduct.");
per("Ve", "16.26", "self fortune character", "+ Its period shows the lustre of water: clear and pleasing looks, a kind nature, comfort, growth and all-round prosperity.");
per("Ma", "16.27", "self work", "+ Its period shows the lustre of fire: bright as gold, quick to anger, with success and every wish fulfilled.");
per("Sa", "16.28", "mind wealth", "- Its period shows the lustre of air: dark, rough and dusty, with grief and no money. || loss-[wealth] Wealth gained before is lost.");
per("Ju", "16.29", "learning fame character", "+ Its period shows the lustre of space: understands words deeply, careful and respected, of great stature. || ~[self] Loose joints, and weak hands and legs.");
w("16.30", "fame", "~ The great yoga comes only in dreams, for its planet is weak.", (k) => { const g = great(k).filter((x) => k.combust(x) || k.navFallen(x)); return say(g.length, `${at(k, g)}, strong in an angle but without force`, ...g); });

// ================================================================ 18. sub-periods
w("18.3", "fortune", "- What the periods promise is spoilt.", "Ra in 1");
each(["Su", "Mo"], "18.4", "fortune", "- Its period gives results like those of Saturn.", (k, g) => k.joined(g, "Ra"), (k, g) => `${k.put(g)}, with Rahu`);
// The print says "the Sun's period" in 18.18 and 18.19, but the order of the verses makes it the Moon's.
for (const [v, whose, topics, text] of [
  ["18.9", "Su Mo", "wealth fortune", "+ This sub-period brings friends, money and pleasures. || - Danger from water when the period is bad. || illness- Paleness, dysentery and wasting when the period is bad."],
  ["18.10", "Su Ma", "wealth fame", "+ This sub-period brings gold and gems, fame and courage. || illness- Bile, and a weak digestion."],
  ["18.11", "Su Me", "fame wealth", "~ This sub-period brings fame and zeal, but also want and one accident after another. || illness- Disease of the skin."],
  ["18.12", "Su Ju", "learning fame wealth", "+ This sub-period brings a wish for knowledge, clothes and good food, service of the gods and the learned, fame and riches."],
  ["18.13", "Su Ve", "travel work", "- This sub-period brings a wish to leave home, and small, dry arguments, though the person is free. || illness- Trouble of the throat, ears and eyes, and fever."],
  ["18.14", "Su Sa", "rivals wealth work", "- This sub-period brings trouble from low people, enemies and thieves, friends who fall away, and a decline in money and work."],
  ["18.15", "Mo Su", "work wealth family", "- This sub-period brings service in bad places, shrinking wealth and quarrels with relatives. || conduct- Seeks bad company in love."],
  ["18.16", "Mo Ma", "home", "loss-[family children home] This sub-period takes away children, relatives and the place held. || illness- Falls ill, and is in danger. || conduct- Cunning."],
  ["18.17", "Mo Me", "wealth children character", "+ This sub-period brings wealth in cattle, elephants and horses, zeal, good conduct and children."],
  ["18.18", "Mo Ju", "wealth learning fame character", "+ This sub-period brings generosity, every luxury, rich knowledge, wealth, fame and life abroad."],
  ["18.19", "Mo Ve", "wealth marriage", "+ This sub-period brings wealth through women, and earnings from water, farms, cattle, jewels and boats."],
  ["18.20", "Mo Sa", "wealth", "loss-[wealth family] This sub-period takes money through rulers and thieves, and partner and children too. || illness- A serious disease that will not heal."],
  ["18.21", "Ma Su", "wealth learning", "+ This sub-period brings knowledge, a ruler's money and respect; wanders among forts and enjoys a dispute. || loss-[father family] Father and relatives give the person up."],
  ["18.22", "Ma Mo", "work mind", "+ This sub-period brings great zeal, many ways of earning, and the pleasing of many people. || illness- Too much bile and phlegm."],
  ["18.23", "Ma Me", "rivals work", "- This sub-period brings trouble from enemies, and defeat. || illness- Disease. || + The ruler gives support. || loss-[family] Without children or partner."],
  ["18.24", "Ma Ju", "family learning wealth", "+ This sub-period makes the person first in the family, with learning, the ruler's money, cattle, gifts to others, and the love of partner and children."],
  ["18.25", "Ma Ve", "travel", "illness- This sub-period brings sickness. || - Lives in another country, dislikes women and blames others. || conduct- Deceitful, and a shame to the family."],
  ["18.26", "Ma Sa", "", "loss-[family home] This sub-period brings unending grief, and the loss of partner, children, relatives and place. || death- May bring death."],
  ["18.27", "Me Su", "marriage wealth release", "+ This sub-period brings pleasure in love, unexpected money, a home near water, and devotion to God and teachers."],
  ["18.28", "Me Mo", "family", "loss-[children] This sub-period may bring a stillborn child, and no joy. || conduct- Seeks low company in love. || illness- Sickness, and disease of the skin. || - Trouble from cousins."],
  ["18.29", "Me Ma", "wealth", "illness- This sub-period brings trouble of the lower bowel and the upper limbs. || loss-[family] Without partner or children. || - Money flows out, and the person is happy in low company."],
  ["18.30", "Me Ju", "family work", "+ This sub-period brings life with partner and children, an end to sorrows, and the place of a ruler's minister or a leader. || loss-[father mother] Without father and mother."],
  ["18.31", "Me Ve", "wealth learning release", "+ This sub-period brings money, wisdom, clothes and jewels, and joy in serving the gods. || - Suffers from hunger."],
  ["18.32", "Me Sa", "mind", "- This sub-period puts the person level with low people, soft and weak of will, though content with little and fond of food and drink. || illness- Rheumatic pains."],
  ["18.33", "Ju Su", "children wealth fame", "+ This sub-period brings children, wealth, pleasures, fame, a title and everyone's respect."],
  ["18.34", "Ju Mo", "learning wealth marriage fame", "+ This sub-period brings learning, wealth, fame, high zeal and gains through the ruler. || ~[marriage] More than one partner."],
  ["18.35", "Ju Ma", "rivals home", "illness- This sub-period brings disease of the head, eyes and lower bowel. || - Lives in others' houses, without spirit, troubled by enemies."],
  ["18.36", "Ju Me", "travel mind", "conduct- In this sub-period the person leaves the good path. || - Lives far away, without zeal, changeable and argumentative, in danger from water."],
  ["18.37", "Ju Ve", "character learning", "illness- This sub-period brings ailments of wind and phlegm, and a weak digestion. || + Loves to do good, and seeks knowledge and fine clothes."],
  ["18.38", "Ju Sa", "wealth", "+ This sub-period brings money from farming and cattle. || conduct- Given to women. || illness- The body is worn down. || - Trouble from servants and poison."],
  ["18.39", "Ve Su", "family", "illness- This sub-period brings trouble of the eyes, the lower bowel and the spleen. || - The ruler's displeasure, and suffering through relatives. || loss-[wealth] Money is lost."],
  ["18.40", "Ve Mo", "wealth rivals", "illness- This sub-period brings trouble of digestion and bile. || - Danger from animals. || + Cannot be stopped in a fight, and wins it; money comes through women."],
  ["18.41", "Ve Ma", "mind", "conduct- This sub-period leads to low company in love. || illness- Bad teeth and bile. || - Zeal is lost."],
  ["18.42", "Ve Me", "wealth marriage", "~ This sub-period brings a business that fails, and pride. || + Money from cattle and fruit trees, love of the partner, and much happiness."],
  ["18.43", "Ve Ju", "wealth release family", "+ This sub-period brings back lost wealth, skill in sacred rites, and joy in partner and children."],
  ["18.44", "Ve Sa", "wealth marriage fame", "+ This sub-period brings land, a partner, the ruler's money, respect, courage and wealth. || ~[character] Of odd temper."],
  ["18.45", "Sa Su", "rivals", "- This sub-period brings everything but happiness, with danger from enemies and a wild, quarrelling mind. || loss-[family home] Partner, children and homeland are lost."],
  ["18.46", "Sa Mo", "mind family", "loss-[mother] The mother may be lost in this sub-period. || - Grief on account of relatives, burnt-out zeal, and a changeable, unkind mind."],
  ["18.47", "Sa Ma", "", "death- This sub-period may bring death. || illness- Disease. || loss-[home wealth family] Home, cattle, money, children and partner are ruined."],
  ["18.48", "Sa Me", "family wealth learning", "+ This sub-period brings life with partner and children, wealth, learning, service of good people and the ruler's love. || illness- Rheumatic pains and phlegm."],
  ["18.49", "Sa Ju", "learning wealth fame", "+ This sub-period brings knowledge of poetry and the arts, a ruler's money, wide respect, luxury and zeal."],
  ["18.50", "Sa Ve", "family wealth rivals learning", "+ This sub-period brings partner and children, great riches, good conduct, the end of enemies, and study that makes the person a teacher."],
] as const) per(whose, v, topics, text);
each(SEVEN, "18.52", "wealth mind", "- Its period brings grief, for it stands in company and in no sign of its own. || loss-[wealth] Courage and plenty go. || illness- Poor and sick.", (k, g) => k.with(g, SEVEN).length && !k.strong(g), (k, g) => `${k.put(g)}, with ${k.names(k.with(g, SEVEN))}`);
each(GRAHAS, "18.53", "fortune marriage children wealth", "+ Its period brings happiness, a partner, children and wealth.", (k, g) => k.trikona(g));
each(GRAHAS, "18.53", "fortune health wealth", "+ Its period brings friends, health, happiness and wealth.", (k, g) => k.h(g) === 4);
each(GRAHAS, "18.54", "marriage", "- Its period turns the person away from love and partners.", (k, g) => k.h(g) === 7);
each(GRAHAS, "18.54", "", "death- Its period may bring death. || illness- Brings sickness.", (k, g) => k.h(g) === 8);
for (const g of ["Su", "Mo", "Ma", "Sa"]) per(`${g} Ra`, "18.56", "", "death- This sub-period may bring death.");
each(SEVEN, "18.57", "marriage", "+ Its period brings marriage.", (k, g) => LORDS[k.nav(k.lord(7))] === g, (k) => `${k.putLord(7)}, in the ninth part of ${k.signName(k.nav(k.lord(7)))}`);
const SIGN12 = LORDS.map((_, s) => s);
for (const m of SEVEN) for (const a of SEVEN) if (m !== a && SIGN12.some((s) => LORDS[(s + 7) % 12] === m && LORDS[(s + 5) % 12] === a)) per(`${m} ${a}`, "18.58", "", "death- This sub-period may bring death.", (k) => say(k.lord(8) === m && k.lord(6) === a, `${k.putLord(8)}; ${k.putLord(6)}`, m, a));
each(SEVEN, "18.59", "", "death- Its period may bring death, in the sub-period of a planet that is its foe.", (k, g) => LORDS[k.nav("Ra")] === g, (k) => `Rahu is in the ninth part of ${k.signName(k.nav("Ra"))}`);
w("18.62", "health", "illness- Troubled by sickness in the periods.", "L1 fallen | Ve in 8", hardIn(1));

// ================================================================ 19. yogas of the Moon, of the Sun, of the ascendant, and of shape
const beside = (who: Graha | "As", h: number, not: Graha[]) => (k: Kit): Found => { const g = k.in(h, who, SEVEN.filter((x) => !not.includes(x))); return say(g.length, at(k, g), ...g); };
const clear = (who: Graha | "As", h: number, not: Graha[]) => (k: Kit): Found => say(!k.in(h, who, SEVEN.filter((x) => !not.includes(x))).length, `no other planet in the ${h === 2 ? "second" : "twelfth"} from ${who === "As" ? "the ascendant" : k.name(who)}`);
const S: Graha[] = ["Su", "Mo"];
named("Sunapha", "19.2", "wealth learning fame", "+ Enjoys money earned by own effort; wise, good, learned enough to write on the sciences, famous, and dear to rulers or one of them.", beside("Mo", 2, S), clear("Mo", 12, S));
named("Anapha", "19.3", "learning wealth character fame", "+ Steady, trained in politics and morals, learned and very wealthy. || - Very proud, and ruled by women.", beside("Mo", 12, S), clear("Mo", 2, S));
named("Durudhura", "19.4", "wealth work", "+ Luxury, money and cattle; an eloquent speaker, fond of battle, who leads an army or rules, and gives away what is owned. || ~[mind] Often bewildered.", beside("Mo", 2, S), beside("Mo", 12, S));
const adhi = (from: "Mo" | "As") => (k: Kit): Found => say(KIND.every((g) => [6, 7, 8].includes(k.h(g, from)) && !k.joined(g, "Su")), `${at(k, KIND)}: in the sixth, seventh and eighth from ${from === "Mo" ? "the Moon" : "the ascendant"}, apart from the Sun`, ...KIND);
named("Adhi", "19.5", "work wealth rivals", "+ Becomes a minister, commander or ruler, with wealth and courage, and destroys enemies. || death+ Lives long.", adhi("Mo"));
w("19.6", "fortune", "- The Adhi yoga is made by hard planets, and brings only adverse results, or good ones after long effort.", "Ma Sa in 6 7 8 from Mo");
w("19.7", "fortune", "- What the Moon promises comes poorly.", "Mo in angle from Su");
w("19.7", "fortune", "~ What the Moon promises comes in middling measure.", "Mo in next from Su");
w("19.7", "fortune", "+ What the Moon promises comes in full.", "Mo in last from Su");
w("19.7", "fortune", "- The good of the planets beside the Moon comes meagrely, for she is waning.", waning, (k) => { const g = [...k.in(2, "Mo", FIVE), ...k.in(12, "Mo", FIVE)]; return say(g.length, at(k, g), ...g); });
named("Kemadruma", "19.8", "wealth", "- Even one born to rule is brought to begging.", clear("Mo", 2, S), clear("Mo", 12, S), (k) => say(FIVE.every((g) => !k.kendra(g, "Mo") && !k.kendra(g)), "no planet but the Sun and Moon holds an angle from the Moon or the ascendant", "Mo"));
named("Vesi", "19.12", "character wealth", "~ Walks slowly, speaks softly, has hopeless-looking eyes, is dear to own people, and spends as much as comes in.", beside("Su", 2, S), clear("Su", 12, S));
named("Vasi", "19.12", "", "conduct- Given to wrong. || illness- A fault in a limb, and always sleepy. || -[work] Toils hard.", clear("Su", 2, S), (k) => { const g = k.in(12, "Su", FIVE); return say(g.length && g.every((x) => k.hard(x)), `${at(k, g)}, behind the Sun`, "Su", ...g); });
named("Vasi", "19.12", "wealth fortune", "+ Every kind of comfort and wealth.", clear("Su", 2, S), (k) => { const g = k.in(12, "Su", FIVE); return say(g.length && g.every((x) => k.soft(x) && k.able(x)), `${at(k, g)}, strong, behind the Sun`, "Su", ...g); });
named("Ubhayachari", "19.12", "work learning mind", "+ Wise, strong, eloquent, always keen, a leader of own people and dear to the ruler. || ~[character] Talks too much.", (k) => { const a = k.in(2, "Su", FIVE), c = k.in(12, "Su", FIVE); return say(a.length && c.length && [...a, ...c].every((g) => k.soft(g)), `gentle planets on both sides of the Sun: ${at(k, [...a, ...c])}`, "Su", ...a, ...c); });
named("Sushubha", "19.14", "wealth marriage work", "+ Wealthy, principled, always active, fond of luxury and of women, and in charge of money affairs. || -[mind] Changeable and hard to reason with.", beside("As", 2, S), clear("As", 12, S));
named("Ashubha", "19.14", "character fame", "+ Strong of body, a leader of own people, full of zeal, an able speaker, helpful, self-giving, dear to all and famous.", beside("As", 12, S), clear("As", 2, S));
named("Kartari", "19.15", "mind father travel", "- Very angry and grieved, without zeal, at odds with the parents, bent on living abroad, and in danger from poison, fire and weapons.", (k) => { const a = k.in(2, "As", FIVE), c = k.in(12, "As", FIVE); return say(a.length && c.length && [...a, ...c].every((g) => k.hard(g)), `hard planets on both sides of the ascendant: ${at(k, [...a, ...c])}`, ...a, ...c); });
named("Lagnadhi", "19.18", "work marriage character rivals", "+ Becomes a minister, commander or ruler; humble, good, free of enemies, and much married. || death+ Lives long.", adhi("As"), "Me Ju Ve untouch hard", noneIn("hard", 4));
named("Parvata", "19.20", "work character", "+ Rules the earth, good and modest, and founds villages, towns and cities.", bare(12, 8), (k) => { const g = [1, 4, 7, 10, 9].map((h) => k.in(h, "As", SEVEN)); return say(g.every((x) => x.length), `every angle and the ninth are held: ${at(k, g.flat())}`, ...g.flat()); });
named("Kundala", "19.24", "learning", "~ Lives on others' money, quick to anger and quickly pleased, though versed in letters and arts. || death- Life is short. || ~[children] Few children.", (k) => { const g = SEVEN.filter((x) => k.able(x)); return say(g.length === 2 && [3, 4, 10, 11].includes(k.h(g[0], g[1])) && g.every((x) => !k.with(x, SEVEN).length), `${at(k, g)}: the only two strong planets, each alone, with one or two signs between`, ...g); });
const signs = (n: number) => (k: Kit): Found => { const s = new Set(SEVEN.map((g) => k.sign(g))); return say(s.size === n, `the seven planets stand in ${n} sign${n > 1 ? "s" : ""}`, ...SEVEN); };
named("Vina", "19.27", "learning wealth fame", "+ Very learned, with many kinds of wealth and luxury; a wise and expert leader of own people who loves what is right.", signs(7));
named("Dama", "19.28", "character learning wealth", "+ Happy, kind, devoted to the public good, a noted scholar, wise and rich, and brave in war.", signs(6));
named("Pasha", "19.29", "mind work wealth", "+ Expert, of great intellect and zeal, dear to all and liked at court, busy with the home. || -[wealth] Burdened with many expenses.", signs(5));
named("Kedara", "19.30", "family wealth character", "+ Helps relatives, earns by farming, dutiful and honoured. || -[mind] Slow.", signs(4));
named("Shula", "19.31", "mind work marriage", "+ Clever, with many ways of living, by buying and selling. || illness- Very sick. || ~[marriage] Marries twice. || loss-[children] Without children.", signs(3));
named("Yuga", "19.32", "wealth family", "illness- Disabled. || conduct- Harsh of speech and without shame. || - Many debts and few relatives. || death- Life is short.", signs(2));
named("Gola", "19.33", "wealth travel", "death- Life is short. || illness- Poor sight. || loss-[family children home] No relatives, partner or children; banished. || - Poor, hungry and always on the move.", signs(1), (k) => say(![10, 11, 1, 9].includes(k.h("Su")), `they are in house ${k.h("Su")}, not in the first, ninth, tenth or eleventh`, "Su"));
named("Mangala", "19.36", "character children mind", "+ Always doing good deeds, an able speaker, clever, with children. || death+ Lives long.", within(1, 4, 7, 10), (k) => say(new Set(SEVEN.map((g) => k.h(g))).size > 1, "in more than one of them", ...SEVEN));
named("Madhya", "19.37", "travel family wealth", "- Lives in other countries, timid, troubled by relatives, with few children and no lasting wealth. || death- Dies through bad ways.", within(10));
named("Kliba", "19.38", "travel", "- Grieved, living in other countries, fond of disputes and in low company. || death- Life is not long, and ends in a distant land.", within(3, 6, 9, 12));
named("Rajju", "19.40", "work wealth", "- Not hard-working, poor, and joins bad people. || death~ Life is of middle length.", mode(0, "movable"));
named("Musala", "19.41", "marriage children wealth", "+ Energetic, with partner, children and every kind of wealth, wise and dear to own people.", mode(1, "fixed"));
named("Nala", "19.42", "mind wealth character", "+ Clever, rich, and bent on doing good to others. || illness- Disabled. || ~[children] Few children. || death~ Life is of middle length.", mode(2, "dual"));
named("Mala", "19.44", "learning wealth", "+ Learned and wealthy.", "Me Ju Ve in angle");
w("19.44", "family", "loss- The family comes to ruin.", "Me Ju Ve in 1 10");
named("Sarpa", "19.45", "home", "- Poor, talks too much, and leaves the father's place. || conduct- Troubles others and enjoys it. || death- Life is short.", "Su Ma Sa in angle");
named("Shatpada", "19.46", "wealth learning", "+ Has command over money, and gathers the essence of every subject.", within(1, 2, 3, 4, 5, 6));
named("Varaha", "19.47", "wealth home learning", "+ Land, wealth, happiness and wisdom.", fill(1, 4, 5));
named("Kantaka", "19.48", "wealth learning", "+ Wealthy and learned. || death~ Life is of middle length. || loss-[children] Without children.", fill(2, 3, 4));
named("Hala", "19.50", "wealth work", "- Angry and very poor, a farmer. || illness- Disabled. || death- Life is short.", fill(1, 12));
named("Shringataka", "19.50", "character", "~ A great person, but poor. || illness- Ailments of wind.", fill(1, 5, 9));
named("Shakata", "19.51", "mind travel", "- Always moving, like a cart, and idle. || conduct- Of bad mind. || loss-[marriage children] Partner and child are lost. || illness- Poor sight.", fill(1, 7));
named("Vihaga", "19.52", "wealth work home", "+ Happy, gathering wealth in several ways, of unmatched courage, with many homes, and loved wherever the person goes.", fill(4, 10));
named("Shankha", "19.54", "character learning", "+ A store of good qualities, brave and well read.", fill(9, 11, 1, 4));
named("Chakra", "19.54", "character work", "+ A store of good qualities, who comes to the throne of a large kingdom.", fill(1, 3, 5, 7, 9, 11));
named("Samudra", "19.54", "wealth children", "+ Dear to all, a master of money, with children. || -[character] Miserly.", fill(2, 4, 6, 8, 10, 12));
named("Indra", "19.54", "fame wealth", "+ Famous, with many titles, wealthy, and above other people.", fill(2, 5, 8, 11));

// ================================================================ 20. yogas that make a ruler
const RULE = "+ Becomes a ruler.", rule = (v: string, text: string, ...c: Part[]) => w(v, "work fame", text, ...c);
const eyes = (x: "Mo" | "As") => (k: Kit): Found => { const g = k.seenBy(x); return say(g.length > 3, `${k.names(g)} look at ${x === "Mo" ? "the Moon" : "the ascendant"}`, ...g); };
const navFriend = (k: Kit) => k.navOwn("Mo") || k.navExalted("Mo") || k.friend("Mo", LORDS[k.nav("Mo")]) === 1, navMoon = (k: Kit): Found => say(navFriend(k), `the Moon is in the ninth part of ${k.signName(k.nav("Mo"))}, her own, high or a friend's`, "Mo");
rule("20.1", RULE, "Mo vargottama", eyes("Mo"));
rule("20.1", RULE, "As vargottama", eyes("As"));
rule("20.3", RULE, "Ve in 2; L1 able", (k) => { const l = k.lord(1), g = k.with("Ve"); return say((l === "Ve" || g.includes(l)) && !g.some((x) => x !== l && (k.fallen(x) || k.friend("Ve", x) === -1)), `${k.putLord(1)}, with Venus, and no fallen or hostile planet there`, "Ve", l); });
const highs = (k: Kit) => SEVEN.filter((g) => (k.exalted(g) || k.own(g)) && !k.navFallen(g));
rule("20.4", "+ Becomes a ruler who overcomes a host of enemies.", (k) => { const g = highs(k); return say(g.length > 2, `${at(k, g)}: exalted or at home`, ...g); });
rule("20.5", RULE, (k) => { const g = highs(k); return say(g.length > 2 && g.some((x) => k.h(x) === 1), `${at(k, g)}: exalted or at home, one of them rising`, ...g); });
rule("20.6", RULE, "Mo Ma in 1 9 10; Su Ju able");
rule("20.7", "+ Becomes a ruler whose orders other rulers obey.", "Me seen Ju");
rule("20.8", RULE, byNight, navMoon, "Mo seen only Ve");
rule("20.9", RULE, byDay, navMoon, "Mo seen Ju");
rule("20.10", "+ Becomes a ruler, even from a humble family.", "As sign Le; not As nav Ta Li; Su in 1; Me sign Vi");
rule("20.11", RULE, "As sign Pi; As nav Pi; Ve sign Pi; Ve nav Pi");
rule("20.11", RULE, "Ma Sa in 1 5 10");
rule("20.12", RULE, full, "Mo in 9");
named("Pushkala", "20.13", "work fame", "+ Rules over the earth, and wears the crown if born to a ruling family.", "M1 able; M1 with L1; M1 in angle; M1 friend | M1 high", (k) => { const g = k.host("Mo"); return say(k.sees(g, "As"), `${k.put(g)}, looks at the ascendant`, g); });
rule("20.14", "+ Gains an empire.", "M1 able; M1 in angle");
rule("20.14", "+ Becomes a ruler, even from a humble family.", "M1 able; M1 in angle", (k) => { const l = k.host("Mo"), g = SEVEN.filter((x) => x !== l && k.friend(l, x) === 1 && k.touch(x, l)); return say(g.length, `${k.names(g)}, a friend, joins or looks at ${k.name(l)}`, l, ...g); });
rule("20.15", "+ Becomes a ruler with a great force of elephants and horses, who destroys every enemy.", "L1 exalted", (k) => say(k.lord(1) !== "Mo" && k.sees(k.lord(1), "Mo"), `${k.putLord(1)}, looks at the Moon`, k.lord(1), "Mo"));
rule("20.16", "+ Rules over the earth.", full, "Mo in 4 7 10; Mo seen Ju Ve");
rule("20.17", "+ Becomes a ruler of rulers.", "L1 exalted; L1 in angle; not L1 navfallen", (k) => { const l = k.lord(1); return say(k.friend(l, LORDS[k.nav(l)]) !== -1, `${k.name(l)} is not in a foe's ninth part`, l); }, (k) => say(!k.with(k.lord(1), SEVEN).length, `${k.name(k.lord(1))} stands alone`, k.lord(1)));
rule("20.18", "+ Becomes a ruler who destroys enemies by the strength of own arms.", "Ma in 1; Ma sign Ar Le Sg; Ma seen Su/Mo/Ju");
rule("20.19", RULE, "Ma in 10", (k) => say([0, 16, 22].includes(k.star("Ma")), `Mars is in ${["Ashwini", "Anuradha", "Dhanishtha"][[0, 16, 22].indexOf(k.star("Ma"))]}`, "Ma"));
rule("20.19", RULE, "Su in 1; not Su sign Li");
rule("20.20", "+ Becomes a ruler as rich as the god of wealth.", "Ju in 5 from Ma; Mo in 3 from Ma; Su in 9 from Ma");
const lifted = (k: Kit, need: (g: Graha, f: Graha) => boolean): Found => { for (const g of SEVEN) if (k.exalted(g)) { const f = SEVEN.find((x) => x !== g && k.friend(g, x) === 1 && need(g, x)); if (f) return say(true, `${k.put(g)}, exalted; ${k.put(f)}, its friend`, g, f); } return null; };
rule("20.21", RULE, (k) => lifted(k, (g, f) => k.sees(f, g)));
w("20.21", "work wealth", "+ Becomes a ruler with wealth and grain.", (k) => lifted(k, (g, f) => k.h(g) === 1 && k.joined(g, f)));
rule("20.22", "+ Becomes a ruler, if born to a ruling family, and is respected by all.", "Mo in 1; Mo sign Cn; not Mo combust", (k) => { const g = SEVEN.filter((x) => k.exalted(x)); return say(g.length, `${at(k, g)}, exalted`, ...g); });
rule("20.23", "+ Becomes a ruler skilled in politics, whom all salute.", "Me Ju Ve in 3 6 10 11", or(hardIn(1), hardIn(10)));
rule("20.24", "+ Becomes a ruler equal to the king of the gods.", "Ve in 11 12; Ve able; Ma in 1; Ma sign Cp; Sa in 9 12");
rule("20.24", "+ Becomes a ruler, though a fickle one.", "Mo Su in 7");
rule("20.25", "+ Becomes a ruler of good character, revered by all.", "Su Ma Sa in 3 6 11; M1 seen soft");
named("Bhagya", "20.27", "learning character wealth", "+ For a man: a scholar given to good works, with a knowledge of music, elephants and wealth.", byDay, waxing, "As odd", (k) => say(SEVEN.every((g) => k.odd(g)), "all seven planets are in odd signs", ...SEVEN));
named("Bhagya", "20.27", "learning character wealth", "+ For a woman: a scholar given to good works, with a knowledge of music, elephants and wealth.", byNight, waxing, "As even", (k) => say(SEVEN.every((g) => !k.odd(g)), "all seven planets are in even signs", ...SEVEN));

// ================================================================ 21. planets in houses, and the Sun and Moon in some signs
for (const line of `
21.1|Su 1|character children|- Restless, unkind and fond of fighting, a person of few words with few children, who lives in other countries, yet happy. || illness- Weak sight.
21.4|Su 2|wealth rivals|+ Wealthy. || illness- Disease of the face. || - The ruler's anger, and fear of theft.
21.4|Su 3|character fame|+ Strong and famous. || - Quick to anger. || death- Dies among relatives.
21.5|Su 4|wealth mind|- No money of own, and distressed, though wise and brave.
21.5|Su 5|learning children wealth|~ Quick of speech and sharp of memory, with few children and little wealth.
21.6|Su 6|work fame learning|+ Becomes a minister or leader, learned and famous.
21.6|Su 7|marriage mind|- Playful and restless, and not attached to the partner.
21.7|Su 8|fame children|illness- Poor sight and sickness. || ~ Few children, but fame.
21.7|Su 9|character family father|+ Of good character, with partner and children. || -[father] Dislikes the father.
21.8|Su 10|work fame|+ Always in the ruler's work, brave, fond of war and widely famous.
21.8|Su 11|wealth gains|+ Very rich, with friendly servants, and dear to the ruler.
21.9|Su 12|wealth travel|- Without money, and lives in other countries. || illness- Disabled and ill.
21.11|Mo 2|wealth character|+ Brave, rich, dear to women, and happy with little.
21.11|Mo 3|character|conduct- Speaks ill of others, unkind and cunning.
21.12|Mo 4|fortune character|+ Good food, modesty and happiness. || conduct- Too fond of women.
21.12|Mo 5|marriage mind wealth|+ A partner, wisdom and strength. || ~ Wealth is hard earned.
21.13|Mo 6|wealth rivals siblings|- Idle and poor, with many enemies; keeps down brothers and sisters.
21.13|Mo 7|marriage work character|+ Close to the partner, generous, and a leading person in the ruler's service.
21.14|Mo 8|wealth mind|+ Wealthy, fond of luxury, wise and very brave.
21.14|Mo 9|character wealth|+ Of good character, talkative, and in charge of money. || conduct- Runs after women.
21.15|Mo 10|wealth marriage|+ Gathers money by every fair means, and has a clever, artful partner.
21.15|Mo 11|wealth learning|+ Rich, a good scholar, modest, with cattle, and acceptable to the ruler.
21.17|Ma 1|character fame|+ Brave, strong, respected and mighty. || - Changeable, wild and idle. || illness- Harm to a limb, and ailments of bile. || death- Life is short.
21.18|Ma 2|wealth|- Spends much and speaks harshly. || illness- Harm to a limb.
21.18|Ma 3|wealth siblings|+ Becomes rich and lucky, though the money is hard to earn. || - Dislikes brothers.
21.19|Ma 4|home wealth|~ Wealthy, and likes to live in others' houses. || illness- Sickly.
21.19|Ma 5|mind|- Grieved and ill-natured, though very clever.
21.20|Ma 6|character|- Low in ways and idle.
21.20|Ma 7|marriage travel|- Under the partner's rule, and lives in foreign lands.
21.20|Ma 8|fortune|- Getting by is hard. || loss-[family] Left by partner and children.
21.21|Ma 9|character|conduct- Kills people on the road.
21.21|Ma 10|fame mind|+ Dear to the public, and highly clever.
21.21|Ma 11|wealth character|+ Wealthy, with excellent qualities.
21.21|Ma 12|fortune|loss- A fallen person. || illness- Disabled.
21.22|Me 1|learning wealth character|+ Learned, wealthy and kind.
21.22|Me 2|wealth fortune|+ Rich and lucky.
21.22|Me 3|wealth character|+ Grows rich by own good qualities.
21.22|Me 4|learning wealth|+ Learned and wealthy.
21.23|Me 5|mind learning|+ Very clever, sweet of speech and wise, and approved by scholars.
21.23|Me 6|character travel|- Argues, dislikes people, and lives in foreign lands.
21.24|Me 7|learning character fame|+ Knows right from wrong as a philosopher does, generous and widely famous.
21.24|Me 8|fame wealth work|+ Famous, wise, a master of money and a ruler.
21.25|Me 9|character wealth|+ Very brave and keen, with wealth and grain.
21.25|Me 10|wealth fame|+ A master of money, giving, clever and famous.
21.26|Me 11|wealth gains|+ Earns in many fair ways and grows rich; good, and dear to women.
21.26|Me 12|character wealth|conduct- Cruel and unkind. || - Spends freely.
21.28|Ju 3|wealth siblings character|- Ill-natured and without wealth, and bad luck to brothers, sisters and relatives.
21.28|Ju 4|fortune marriage home|+ Happy, with a good partner, good food, a home and vehicles.
21.29|Ju 5|marriage children learning|+ A good partner and children, fortune, scholarship and able speech.
21.29|Ju 6|rivals work|+ Without enemies, prudent, and a ruler's minister.
21.30|Ju 7|marriage children learning|+ A good partner and children, and ever better scholarship.
21.30|Ju 8|learning rivals work|death+ Lives long. || + Becomes a ruler, learned, with enemy forces destroyed.
21.31|Ju 9|fortune learning wealth|+ Every kind of happiness, learning, splendour, good character and wealth.
21.31|Ju 10|fame wealth work|+ Wide fame, good works and great wealth.
21.32|Ju 11|gains wealth learning|+ Gains from many sources, heads a treasury, well read, and first in the family.
21.32|Ju 12|wealth character|~ Spends on charity and on dances. || illness- A fault in a limb.
21.33|Ve 1|self wealth learning|+ As beautiful as the god of love, with qualities to match; wealthy, well read, and won by women.
21.33|Ve 2|wealth character|+ Careful, wealthy, cheerful of face and kind.
21.34|Ve 3|wealth|- Without wealth or luxury. || conduct- Joins low company for pleasure.
21.34|Ve 4|fortune character family|+ Happy, kind and forgiving, with partner and children.
21.35|Ve 5|work learning children|+ A ruler's minister or a leader, learned, with children.
21.35|Ve 6|rivals|+ Without enemies. || conduct- Cunning. || illness- Sickly. || loss-[wealth children] Wealth and children are lost.
21.36|Ve 7|marriage|~ Carried away by passion, dislikes friends, and is close to chief persons.
21.36|Ve 8|family|~ Of mixed nature but cheerful, with partner and children. || illness- Sickly.
21.37|Ve 10|work fame|+ A ruler's minister, dear to women, who has wells and tanks dug for the public.
21.38|Ve 11|learning wealth gains|+ High knowledge, wealth, kindness, gains and contentment.
21.38|Ve 12|character|conduct- Runs after women and neglects duty, though otherwise upright.
21.39|Sa 1|character travel|illness- Very sick in childhood, with ailments of wind and a disability. || - Mostly poor, dirty and wandering. || conduct- Wicked, and unfaithful in love.
21.41|Sa 2|learning character wealth|+ Self-respecting, brave, wealthy and learned. || -[father] Gets no money from the father.
21.41|Sa 3|character|~ Brave and witty, but unkind, and not respected.
21.42|Sa 4|family children|- Troubled by own relatives, with few children, and unhappy.
21.42|Sa 5|mind children travel|- Dull, a wanderer, with few children. || illness- Disease of the eyes.
21.43|Sa 6|rivals health fame|+ Helpful, free of enemies and illness, and very famous.
21.43|Sa 7|marriage mind|- Mean, changeable and grieved, and fond of a partner who is bad.
21.44|Sa 8|wealth children|~ Wealthy, changeable, with few children. || illness- Sickly, with weak sight.
21.44|Sa 9|character learning children|+ Holds the flag of right conduct high, a great expert, wise and just, with children.
21.45|Sa 10|character wealth work|+ Good-hearted, wealthy, happy, and chief of own people.
21.45|Sa 11|fame learning|+ Lordly and famous, a scientist, expert in weapons and surgery.
21.46|Sa 12|wealth|- Blames others, carries heavy expenses, and is unhappy.`.trim().split("\n")) { const [v, p, topics, ...text] = line.split("|"); w(v, topics, text.join("|"), `${p.slice(0, 2)} in ${p.slice(3)}`); }
w("21.2", "fame wealth learning", "+ Famous, strong, wealthy and learned. || illness- Half blind.", "Su in 1; Su sign Ar");
w("21.2", "wealth character", "- Without courage, poor for most of life. || conduct- Does low deeds.", "Su in 1; Su sign Li");
w("21.3", "family", "+ Head of the family line.", "Su in 1; Su sign Le");
w("21.3", "mind", "+ Clever and firm.", "Su in 1; Su sign Cn");
w("21.3", "work", "- Serves women.", "Su in 1; Su sign Pi");
w("21.3", "marriage character", "~ Devoted to the partner, but ungrateful.", "Su in 1; Su sign Vi");
w("21.9", "fortune", "- The Sun adds to the troubles of its house, for it is in its fall or a foe's sign in the ninth-part chart.", (k) => say(k.navFallen("Su") || (!k.navOwn("Su") && k.friend("Su", LORDS[k.nav("Su")]) === -1), `${k.put("Su")}, in the ninth part of ${k.signName(k.nav("Su"))}`, "Su"));
w("21.10", "wealth fortune", "+ Wealthy, happy and equal to a ruler.", "Mo in 1; Mo sign Ar Ta Cn");
w("21.10", "wealth learning", "- Short of speech, wisdom, wealth and strength.", "Mo in 1; Mo weak; not Mo sign Ar Ta Cn");
w("21.16", "mind", "illness- Trouble of the eyes, and a fault in a limb. || - Changeable, and suffers through women.", "Mo in 12; not Mo sign Ta Cn", waning);
w("21.16", "fortune wealth", "+ Happy and wealthy.", "Mo in 12", (k) => say(k.waxing || k.exalted("Mo") || k.own("Mo"), "the Moon is waxing, exalted or at home", "Mo"));
w("21.27", "mind fortune", "death+ Lives long. || + Wise and happy.", "Ju in 1; not Ju fallen");
w("21.27", "wealth learning release", "+ Wealthy, a good speaker, kind, and given to worship.", "Ju in 2");
w("21.37", "learning character family", "+ Wise and good, with luxuries, partner and children.", "Ve in 9; Ve able");
w("21.38", "wealth marriage", "+ Wealthy, and marries a famous partner.", "Ve in 12; Ve high");
w("21.40", "fame learning wealth work", "+ First in the family, wise, wealthy and a ruler.", "Sa in 1; Sa high");
for (const [g, n] of [["Su", "The Sun"], ["Mo", "The Moon"], ["Ma", "Mars"], ["Me", "Mercury"], ["Ju", "Jupiter"], ["Ve", "Venus"], ["Sa", "Saturn"]]) w("21.47", "fortune", `- ${n} harms the house it stands in, being in its fall or a foe's sign.`, `${g} fallen | ${g} foe`);

// ================================================================ 22. ways of earning
"father|mother|brothers and sisters|relatives|an elder or teacher|the partner|working people".split("|").forEach((who, i) => w("22.2", "wealth work", `+ Money comes through ${who}.`, `${SEVEN[i]} in 10 | ${SEVEN[i]} in 10 from Mo | ${SEVEN[i]} in 10 from Su`));
(["Su", "Mo", "Ma", "Me", "Ju", "Ve", "Sa"] as Graha[]).forEach((g, i) => { b.as("division"); b.put(`22.${i + 4}`, "work wealth", [
  "+ Earns by fruit and trees, medicine, metals, sculpture and the ruler's service, or by betting, lies and tricks.", "+ Earns by pearls, boats and water, farming, cloth, cattle, sugar, the company of women, and hymns and worship.",
  "+ Earns by teaching sacred words, courage, weapons or surgery, fire, medicine and market trade, or through ruling families.", "+ Earns by writing, drawing, literature, mathematics, bets, dance, gifts received, teaching and pleasant speech.",
  "+ Earns by teaching, temple work, sacred words, astrology and omens, and the ruler's favour.", "+ Earns by cattle, horses and elephants, medicine, beauty and song, and the company of women, and is happy in it.",
  "+ Earns by fruit, roots and leaves, carrying loads, labour, servants, and the sale of grain, oilseed, salt, grass, firewood and water."][i], when([(k) => say(LORDS[k.nav(k.lord(10))] === g, `${k.putLord(10)}, in the ninth part of ${k.signName(k.nav(k.lord(10)))}, ruled by ${k.name(g)}`, k.lord(10), g)])); });
const earner = (is: (k: Kit, g: Graha) => unknown, why: string) => (k: Kit): Found => { const g = LORDS[k.nav(k.lord(10))]; return say(is(k, g), `${k.putLord(10)}, in the ninth part of ${k.signName(k.nav(k.lord(10)))}; its ruler, ${k.put(g)}, ${why}`, g, k.lord(10)); };
w("22.11", "wealth work", "+ Money comes without effort.", earner((k, g) => k.strong(g) && !k.combust(g), "is very strong"));
w("22.11", "wealth work", "- The money of that line of work comes in small measure.", earner((k, g) => k.fallen(g), "is in its fall"));
w("22.13", "work wealth home", "+ Earns in the person's own country.", (k) => say(k.touch(k.lord(10), k.at(10)), `${k.putLord(10)}, holds the tenth or looks at it`, k.lord(10)));
w("22.13", "work wealth travel", "~ Earns in other countries.", (k) => { const l = k.lord(10), g = k.touching(k.at(10)).filter((x) => x !== l); return say(!k.touch(l, k.at(10)) && g.length, `${k.names(g)}, and not its lord, on the tenth`, ...g); });
w("22.15", "work travel", "+ Earns in other countries, and is happy there.", earner((k, g) => k.nav(g) % 3 === 0, "is in a movable ninth part"));
w("22.15", "work home", "+ Earns only in the person's own country.", earner((k, g) => k.nav(g) % 3 === 1, "is in a fixed ninth part"));
w("22.15", "work travel", "+ Earns anywhere.", earner((k, g) => k.nav(g) % 3 === 2, "is in a dual ninth part"));
w("22.16", "wealth work", "+ Money comes in many ways.", earner((k, g) => k.retro(g), "is moving backward"));
for (const from of ["As", "Mo"] as const) w("22.17", "fame family", "+ Lasting fame for the person and the family.", (k) => { const g = k.in(10, from, k.softs).filter((x) => x !== "Mo" && k.able(x) && !GRAHAS.some((y) => y !== x && k.friend(x, y) === -1 && k.touch(y, x))); return say(g.length, `${at(k, g)}, in the tenth from ${from === "As" ? "the ascendant" : "the Moon"}, strong and clear of its foes`, ...g); });

// ================================================================ 23. planets together
b.as("pair");
const pair = (v: string, who: string, topics: string, text: string, ...c: Part[]) => { b.as("pair"); b.put(v, topics, text, when([one(...who.split(" ")), ...c])); };
/** Two verdicts on one meeting: in these houses, and in all others. */
const split = (v: string, who: string, h: string, t1: string, good: string, t2: string, rest: string) => { const g = who.slice(0, 2); pair(v, who, t1, good, `${g} in ${h}`); pair(v, who, t2, rest, `not ${g} in ${h}`); };
split("23.5", "Su Me", "4 8", "work wealth", "+ Equal to a ruler in qualities, and wealthy.", "character", "+ Of good character.");
split("23.6", "Su Ma", "10 11 1 8", "family self", "+ Born to a great family, and very strong.", "wealth", "- Without wealth.");
pair("23.7", "Su Ju", "work fame", "+ Strong command and fame; too great to be easily reached.", "Su in 1 9 10 11");
split("23.8", "Su Ve", "10 8 5", "fame work", "+ Equal to a ruler, famous and mighty.", "wealth", "- Poor and unhappy.");
split("23.9", "Su Sa", "9 2 6", "fame fortune", "+ Widespread fame, and happiness.", "wealth", "- Without wealth.");
split("23.10", "Mo Ma", "1 10 9 5 11", "wealth work", "+ Wealthy, and equal to a ruler.", "family", "loss-[family fortune] Without relatives and happiness.");
split("23.11", "Mo Me", "3 12 6 8", "learning wealth", "+ Learned in poetry and the arts, and wealthy.", "wealth character", "- Fearless, but poor.");
pair("23.12", "Mo Ju", "wealth family character", "+ Wealthy, well mannered, with partner and children.", "not Mo in 3 6; not Ju fallen; not Mo fallen");
pair("23.13", "Mo Ve", "work wealth", "+ An expert trader with fine clothes, a good life and much money.", "Mo in 10");
pair("23.13", "Mo Ve", "wealth travel", "+ Gets money from foreign countries.", "Mo in 12");
split("23.14", "Ma Sa", "9 5 4 10 2", "family children wealth character", "+ Children, relatives, good character and wealth.", "fortune", "- Unlucky and dirty.");
split("23.15", "Mo Sa", "3 6 10 11", "wealth", "+ Every kind of wealth.", "mother learning", "illness- A wasted body. || conduct- Bent on low deeds. || -[mother learning] Dislikes the mother, and is foolish.");
split("23.16", "Ma Me", "1 4 7 10", "wealth fortune", "+ Gets wealth, and is happy.", "mind character", "- Unsteady of mind, dirty, content with little, and fond of eating at others' tables.");
split("23.17", "Ma Ju", "6 8 12", "wealth", "illness- Sickly. || conduct- Given to bad habits. || - Little wealth.", "children character", "death+ Lives long. || + Has children, and behaves well.");
split("23.18", "Ma Ve", "1 4 10", "work fame", "+ Chief of own people, or head of a village.", "mind marriage", "- Changeable, and at the partner's disposal. || conduct- Does wicked things.");
split("23.19", "Ma Sa", "3 6 10 11", "fame work", "+ Equal to a ruler, liked by all and famous.", "health", "illness- Ailments of wind and bile.");
split("23.20", "Me Ju", "12 8 6", "fortune fame character", "+ Lucky, famous and of good character.", "learning", "illness- Deaf, with disease of the eyes. || + Learned.");
split("23.21", "Me Ve", "9 5 1", "fame wealth", "+ Wins titles and great wealth.", "fortune marriage", "illness- A fault in a limb. || ~ Fortune rises and falls; loves a partner and children who are not good.");
split("23.22", "Me Sa", "10 1 9", "wealth family", "+ Wealth, partner, children and friends.", "fortune", "- Nothing turns out well.");
split("23.23", "Ju Ve", "1 5 9 8", "marriage wealth children", "+ Joy in partner, wealth and children.", "mind", "illness- Troubled by disease. || - Sorrowful.");
split("23.24", "Ju Sa", "3 6 10 11", "fame", "+ Famous, and honoured by the ruler.", "wealth character", "- Without self-respect or money.");
split("23.25", "Ve Sa", "1 5 9 4 10", "work wealth marriage", "+ Chief in the ruler's service, and wealthy, though ruled by the partner.", "wealth", "- Without strength or money.");
for (const line of `
23.26|Su Mo Ma|work family|conduct- Bent on wrong, a miser, and blamed by the public. || death- Life is short. || loss-[family] Without relatives, partner or children. || illness- Disabled.
23.27|Su Ma Me|wealth travel|conduct- Against what is right, unkind and a miser. || - Lives in distant countries, and is sorrowful. || loss-[wealth] Wealth gained is lost.
23.28|Su Me Ju|mind work|+ Clever, and dear to a ruler. || -[wealth character] Penniless in the end, living on others, and hurts people's feelings.
23.29|Su Ju Ve|fame work|+ Generous, praised by the public, and a ruler. || loss-[wealth] Cheated by women and in gambling, and loses money. || - Trouble from enemies, and grief.
23.30|Su Ve Sa|wealth|conduct- Without faith, and a great cheat. || - Miserable and without income, though some money comes in old age. || illness- Sickly.
23.31|Mo Ma Me|fame learning character|+ Famous, honoured by the public, learned, eloquent and kind. || -[wealth] Penniless in the middle of life.
23.32|Mo Me Ju|fame learning wealth work|+ Of very high standing, learned, rich, brave and a ruler.
23.33|Mo Ju Ve|work wealth|+ Becomes a ruler without doubt, with elephants, horses, vehicles, servants and a treasury.
23.34|Mo Ve Sa|wealth character children|+ Self-respecting, rich, kind, with luxuries, children and cattle, respected by relatives, and neither high nor low in rank.
23.35|Su Mo Sa|wealth work|- Gains little wealth, begs, and lives by service and dance. || illness- Diseased and disabled.
23.36|Ma Me Ve|work learning fame|+ Knows the fine arts and good manners, a prince, and very famous. || illness- A little sickly from childhood.
23.37|Ma Ju Ve|fame wealth children|+ Vehicles, attendants, great fame, wealth, children and land, and much enjoyment.
23.38|Ma Ve Sa|mother travel|loss-[mother] Bad luck for the mother. || - Wanders in foreign lands, and is insulted at court. || conduct- Low in ways, and drawn to others' partners.
23.39|Su Ma Sa||conduct- Given to wrong, and deceives others' partners. || death- Life is short, and ends abroad by poison, fire or prison.
23.40|Su Ma Me|travel wealth|- Always roaming, and has to find each day's food.
23.41|Me Ju Ve|work wealth fame|+ Becomes a ruler with many possessions, modest, and famous through the region.
23.42|Me Ve Sa|work wealth fame learning|+ A ruler of people, wealthy, steady, famous, learned and liked by all. || death+ Lives long.
23.43|Su Me Sa|travel family|illness- Full of blood and bile, thin, with veins showing. || - Dislikes own people, lives abroad, and is low-minded.
23.44|Su Me Ve|wealth family fame|+ Luxury, wealth, respect and courage, in the company of parents and relatives.
23.45|Ma Me Sa|travel family|conduct- Keeps low company in love. || - Bent on living far away, poor, and hostile to own people. || death- Life is short. || loss-[wealth marriage] Cattle and partner are lost.
23.46|Ju Ve Sa|family fame|+ First among own people, happy with the family, famous and liked by all. || ~[wealth] Gains and luxuries are small.
23.47|Su Ma Ju|wealth fame learning health|+ Wealthy, honoured by the people, learned, free of illness and enemies, with every happiness.
23.48|Ma Ju Sa|work wealth|+ Head of a town, strong, patient in hardship, wealthy, respected and brave. || -[character] Jealous.
23.49|Mo Ju Sa|character children|+ Happy, with children; sweet of speech, friendly, and respects parents, teachers and gods. || conduct- Runs after women.`.trim().split("\n")) { const [v, who, topics, ...text] = line.split("|"); pair(v, who, topics, text.join("|")); }
w("23.50", "work mind wealth", "+ Busy with many things, of many good qualities, very clever, and enjoys life like the lord of wealth.", (k) => { const h = [1, 10, 9].find((x) => k.in(x, "As", SEVEN).length > 2); return say(h, at(k, k.in(h!, "As", SEVEN)), ...k.in(h ?? 1, "As", SEVEN)); });
pair("23.51", "Mo Ju Ma", "wealth self", "+ Vigour and wealth.", "not Mo in 6 7 8 12; not Mo/Ju/Ma fallen");
pair("23.52", "Sa Mo Ma Ve", "family travel", "~ Without family ties, lives abroad, and is happy.", "Mo in 9 10 1");
w("23.53", "fortune", "+ A very good result for the house where only gentle planets meet.", (k) => { const s = LORDS.map((_, i) => k.inSign(i)).filter((g) => g.length > 1 && g.every((x) => k.soft(x))); return say(s.length, s.map((g) => at(k, g)).join("; "), ...s.flat()); });
w("23.53", "fortune", "- A bad result for the house where only hard planets meet.", (k) => { const s = LORDS.map((_, i) => k.inSign(i, SEVEN)).filter((g) => g.length > 1 && g.every((x) => k.hard(x))); return say(s.length, s.map((g) => at(k, g)).join("; "), ...s.flat()); });
w("23.54", "fortune", "~ Mixed results for the house where four or more planets meet, seen in their periods.", (k) => { const s = LORDS.map((_, i) => k.inSign(i, SEVEN)).find((g) => g.length > 3); return say(s, s ? at(k, s) : "", ...(s ?? [])); });

// ================================================================ 24. hard yogas
named("Jala", "24.2", "wealth mind", "- Of no account, without wisdom, wealth or a fixed mind, stubborn, worried, and fed by others.", "Su Mo Ma in angle 9 12; Su Mo Ma weak", (k) => say((["Su", "Mo", "Ma"] as Graha[]).every((g) => k.with(g, GRAHAS).every((x) => ["Su", "Mo", "Ma"].includes(x))), "no other planet stands with them", "Su", "Mo", "Ma"));
named("Kemadruma", "24.4", "wealth", "conduct- Drawn to others' partners, and does bad deeds. || - Looks to others for food, and has many debts.", "L9 in 12; L12 in 2; L12 weak", hardIn(3));
w("24.5", "family", "loss- Destroys the person's own family.", hardIn(7, 8), "L1 fallen | L1 navfallen", gulikaRises);
named("Abhi", "24.7", "travel wealth", "- Wanders in distant places, in want.", "L1 in 12; Mo with Ma", hardIn(10));
named("Paishacha", "24.9", "mind", "illness- The mind may be lost.", one("Mo", "Me"), "Mo in angle", (k) => say(!k.touching("Mo").some((g) => g !== "Me") && !k.with("Mo").some((g) => g !== "Me"), "no other planet joins or looks at them", "Mo", "Me"));
named("Mahagada", "24.10", "mind", "illness- The mind may be lost.", "Ve Mo in angle", (k) => { const g = [...hard(k, 8), ...hard(k, 5)]; return say(g.length, at(k, g), ...g); });
w("24.12", "fame", "loss-[fame] Falls below the station of birth, and does not shine.", "Ma Sa in 1; L1 in 2 8; L1 with Mo; Me Ve in angle");
w("24.13", "family", "conduct- Gives up the duties of the family.", "Ma Sa in angle; Ra in 1; Me Ju Ve in 12 6");
w("24.14", "character", "conduct- Takes to mean acts.", "Me Ve Mo in angle; Ra in 1");
w("24.16", "health", "illness- Suffers from disease all through life.", "Sa Ma in 1; L1 in 2 8 9", noneIn("soft", 1, 4, 7, 10));
named("Kemadruma", "24.17", "home", "- Stays bound to the birthplace.", "Mo Sa Ve in angle; Su Ma in 12 8", (k) => say(!k.joined("Su", "Ma"), "one in each", "Su", "Ma"));
w("24.18", "family", "loss- Cast out by the community.", hardIn(6, 8, 12));
w("24.19", "family fame", "loss- Harms the good name of the family, and loses partner and children.", "L9 in 12; M1 L1 with hard; M1 L1 combust");
named("Kulapamsana", "24.21", "wealth travel", "loss- Left by the family, and loses partner and children. || - Very poor, living abroad, with many stains on the name.", (k) => { const g = KENDRA.flatMap((h) => k.in(h)); return say(g.some((x) => k.hard(x)) && g.some((x) => k.soft(x)), `hard and gentle planets in the angles: ${at(k, g)}`, ...g); }, "Mo seen L1 | Mo nav Cp Aq");
w("24.22", "work", "conduct- Takes to mean work.", "L9 in 2 5; L9 with Su; L9 unseen soft", hardIn(3, 6));
w("24.23", "wealth work", "- Lives by begging.", "Mo in 1; Mo host Sa; Sa in angle; Ju in 12");
w("24.24", "home travel", "- Leaves the birthplace.", hardFrom((k) => k.lord(1), 8, 6, 12));
w("24.24", "home", "loss- Leaves the birthplace, through a sale or a fault.", hardFrom((k) => k.host("Mo"), 8, 6, 12), "not L9 in 9");
w("24.25", "family", "loss- Suffers for the faults of the family, and is without partner and children.", "Me foe | Me fallen | Me navfallen; Ju foe | Ju fallen | Ju navfallen; Ve foe | Ve fallen | Ve navfallen; Sa in 1 8");
w("24.26", "fortune work", "- The Sun alone undoes the good of the whole chart, however strong the others are.", "Su fallen", (k) => say(Math.abs(k.deg("Su") - 10) <= 1, "the Sun is within a degree of its lowest point", "Su"));
w("24.27", "work fortune", "loss-[work] Even an emperor's child is thrown down.", "Su nav Li");
w("24.28", "work", "- A thousand yogas for rule are cancelled.", "Su sign Li", (k) => say(Math.floor(k.deg("Su")) === 9, "the Sun is in the tenth degree of Libra", "Su"));
w("24.29", "work", "- Even an unequalled empire declines.", "Ve nav Vi");
w("24.30", "wealth", "- Lives on alms, even if born to a ruling family.", (k) => say(k.more.yoga === 16, "born in the yoga called Vyatipata"));
w("24.31", "work", "~ Becomes an artisan, even if born to a ruling family.", (k) => say(LORDS[k.varga(3, "As")] === "Me", `the rising third is ${k.signName(k.varga(3, "As"))}, ruled by Mercury`, "Me"), "Mo in 7");
w("24.32", "work mother", "- Serves others, together with the mother.", "Ve fallen | Ve nav Cp Aq; Su Mo in 7; Su Mo seen Sa");
w("24.33", "self", "illness- Thin of body.", one("Su", "Mo"), "Su nav Cn; Mo nav Le");
w("24.34", "health", "illness- Loses the sight.", "Su in 8; Mo in 6; Ma in 2; Sa in 12");
w("24.35", "health", "illness- Hearing is damaged.", hardIn(9, 11, 3, 5), "H9 H11 H3 H5 unseen soft");
w("24.35", "self", "illness- Unsightly teeth.", hardIn(7), "H7 unseen soft");
w("24.36", "mind", "illness- The mind may be lost.", "Sa in 1; Ma in 7 5 9", waning);
w("24.36", "mind", "illness- The mind may be lost.", "Sa in 1; Ma in 7 5 9; Su in 12 from Mo");
w("24.37", "marriage", "death-[marriage] The partner may die by fire, poison or confinement.", hardFrom("Ve", 4, 8), (k) => say([4, 8].every((h) => !k.softs.some((g) => k.touch(g, k.at(h, "Ve")))), "no gentle planet holds or sees those houses", "Ve"));
w("24.38", "marriage", "death-[marriage] The partner may die by fire, poison or confinement.", shut("Ve"), "Ve weak", (k) => say(k.navFallen("Ve") || k.friend("Ve", LORDS[k.nav("Ve")]) === -1, `Venus is in the ninth part of ${k.signName(k.nav("Ve"))}, its fall or a foe's`, "Ve"));
w("24.39", "marriage", "illness-[marriage] The partner is disabled. || - Sorrowful. || conduct- Drawn to others' partners.", "Ve weak; Ve with Su; Ve in trine", held(1), held(7));
w("24.40", "children marriage", "birth-[children marriage] The marriage may be without children.", "Sa in 1; Mo/Ve in 7");
w("24.40", "children", "loss-[children] Without children.", hardIn(1, 12, 8), "Mo in 5");
w("24.41", "marriage children", "loss-[marriage children] The partner is lost, or children.", "L7 in 5");
w("24.41", "family", "loss- The family is destroyed.", hardIn(1, 5, 8, 12));
w("24.42", "family children", "loss-[family children] The family line ends, and not even Jupiter in the fourth can save it.", "Me Ve in 7", hardIn(4), hardFrom("Mo", 8));
w("24.43", "children family", "loss-[children family] No descendants.", "L8 in 5; L5 weak; Mo in 4", hardIn(1));
w("24.44", "health", "illness- Loses one eye.", or("Mo in 12; Mo weak", "Su in 12; Su weak"));
w("24.44", "health", "illness- Disease of the eyes, and decay of the teeth.", "Su in 7 8; Su with hard");
w("24.45", "health", "illness- Becomes blind.", hardIn(4, 5), "Ju in 12; Mo in 6 8; Mo untouch Me Ve");
w("24.46", "family", "illness- Disabled. || loss- Cast out by the community.", "Mo in 10; Ma in 7; Sa in 2 from Su");
w("24.47", "health", "illness- A wasting disease of the skin.", "Mo nav Sg Cp Pi; Mo with hard");
w("24.47", "health", "illness- A wasting disease of the skin.", "As nav Sc Cn Ar Ta; As with hard");
w("24.48", "health", "illness- Disease of the private parts.", "Mo nav Cn Sc; Mo with hard");
w("24.49", "mind", "illness- The mind may be lost. || - Quarrelsome and easily vexed.", "Mo in 12 8 9; Mo with Ra; Mo with Su/Ma/Sa/Me");
w("24.50", "release fortune", "- Unlucky. || ~[release] Becomes an ascetic.", "Sa able; Sa in angle; M1 weak; M1 seen Sa");
w("24.51", "family wealth travel", "loss- Brings about the end of the family line, without partner, children or money. || - Lives abroad.", one("Ma", "Su", "Ju", "Sa"), "Ma Su Ju Sa weak; not Ma in angle 5 9");
w("24.52", "release work", "+ Leads people, and gains a holy order.", (k) => { const g = (["Ju", "Mo", "Su"] as Graha[]).filter((x) => [1, 10, 12].includes(k.h(x)) && k.sees("Sa", x)); return say(g.length && k.strong("Sa"), `${at(k, g)}, seen by a strong Saturn`, "Sa", ...g); });
w("24.53", "release", "~ Becomes an ascetic, and is not happy.", "Mo able; Mo navhost Me/Ju/Ve; Mo seen Sa; Sa high | Sa friend");
w("24.54", "release wealth", "- Takes to penance, in grief, without wealth or followers, and finds food with difficulty.", waxing, "Mo able; L1 seen Ma; Ma weak");
w("24.55", "family fame", "loss-[family fame] Spoils the nobility of birth.", "L1 with Su; Ve/Ju in 1; As seen hard", (k) => say(k.sees(k.lord(1), "Mo"), `${k.name(k.lord(1))} looks at the Moon`, k.lord(1), "Mo"));
w("24.56", "release home", "~ Gives up the duties of the house, sage-like, and follows others' ideas all through life.", "Ve fallen | Ve foe; As unseen soft", (k) => say(k.navFallen("Ve") || k.friend("Ve", LORDS[k.nav("Ve")]) === -1, `Venus is in the ninth part of ${k.signName(k.nav("Ve"))}, its fall or a foe's`, "Ve"), (k) => { const g = [1, 5, 9].flatMap((h) => hard(k, h)); return say(g.length, at(k, g), ...g); });

// ================================================================ 25. on women. What fits either partner is given for both; verdicts that shame are left out
const HER = "+ For a woman: ", ref = (k: Kit) => (k.able("Mo") ? "Mo" : "As") as "Mo" | "As";
w("25.5", "character", `${HER}womanly in nature and ways.`, "As Mo even; As Mo nav Ta Cn Vi Sc Cp Pi");
w("25.5", "character fame", `${HER}lucky, famous and of fine character.`, "As Mo even; As Mo nav Ta Cn Vi Sc Cp Pi; As touch soft; Mo touch soft");
for (const [v, sign, p, topics, text] of [
  ["25.8", "Ma", "Ju", "children marriage", "has children, is dear to the husband, and carries many expenses."], ["25.10", "Me", "Me", "family", "the foremost of her family."], ["25.10", "Me", "Ve", "wealth", "cattle, wealth and luxuries."],
  ["25.11", "Me", "Ju", "marriage", "loving and beloved in marriage."], ["25.13", "Ju", "Ju", "wealth", "very rich."], ["25.13", "Ju", "Me", "fame", "adored by all."], ["25.14", "Ju", "Ve", "children marriage character", "has children, is good, and is dear to the husband."],
  ["25.15", "Ve", "Me", "learning self character", "loves poetry, arts, song and music; beautiful and good."], ["25.16", "Ve", "Ju", "marriage children wealth", "has husband, children and wealth."], ["25.16", "Ve", "Ve", "fortune mind", "has every luxury, a sharp mind and everyone's love."],
  ["25.19", "Sa", "Ju", "marriage fortune fame", "dear to the husband, lucky and widely famous."], ["25.21", "Su", "Ju", "fame", "liked by the ruler."], ["25.23", "Mo", "Me", "work learning", "an artisan."],
] as [string, Graha, Graha, string, string][]) w(v, topics, HER + text, (k) => { const x = ref(k); return say(LORDS[k.sign(x)] === sign && LORDS[k.varga(30, x)] === p, `${x === "Mo" ? "the Moon" : "the ascendant"}, the stronger of the two, is in ${k.signName(k.sign(x))}, in the thirtieth part ruled by ${k.name(p)}`, ...(x === "Mo" ? ["Mo" as Graha] : []), p); });
w("25.25", "marriage", "- The partner does not amount to much.", bare(7), "H7 seen hard; H7 unseen soft");
w("25.27", "marriage travel", "~ The partner likes to be away from home.", "H7 movable; L7 nav Ar Cn Li Cp");
w("25.27", "marriage home", "~ The partner likes to stay at home.", "H7 fixed");
w("25.29", "marriage", "loss-[marriage] The partner may leave.", "Su in 7");
w("25.29", "marriage", "loss-[marriage] The partner may be lost early.", "Ma in 7");
w("25.29", "marriage", "loss-[marriage] Marriage may not come at all.", "Sa in 7; H7 seen hard");
w("25.30", "marriage", "loss~[marriage] Marries a second time.", hardIn(7), softIn(7));
w("25.30", "marriage", "loss-[marriage] The partner may be lost.", "Ma Sa in 7; H7 host Su/Ma/Sa");
w("25.31", "marriage", "loss-[marriage] The partner may leave.", (k) => { const g = hard(k, 7).filter((x) => x !== "Ra" && x !== "Ke" && k.unable(x)); return say(g.length, `${at(k, g)}, without strength`, ...g); }, "H7 seen soft");
w("25.36", "marriage", "+ Much loved by the partner, and above others in worth.", "H7 seen soft", (k) => { const l = LORDS[(k.nav("As") + 6) % 12]; return say(k.soft(l), `the setting ninth part is ruled by ${k.name(l)}`, l); });
(["Su", "Mo", "Ma", "Me", "Ju", "Ve", "Sa"] as Graha[]).forEach((g, i) => w("25.40", "marriage", ["~ The partner is passionate and soft of speech.", "~ The partner is soft of speech, and under another's sway.", "- The partner is poor. || conduct-[marriage] The partner is drawn to others.", "+ The partner is learned and happy.", "+ The partner is good, and master of the senses.", "+ The partner is lucky and happy.", "- The partner is old and dull."][i], `${g} in 7; ${g} own | ${g} navown`));
w("25.42", "marriage travel", "~ For a woman: happy and always on the move, but at odds with the husband.", "As host soft; Mo Ve in 1");
w("25.43", "learning fame", `${HER}the foremost of her line, who teaches the Vedas.`, "Mo Me in 1");
w("25.43", "fortune fame", `${HER}lucky, and the foremost of her line.`, "Ve Me in 1");
w("25.44", "wealth fortune", `${HER}plenty of comfort and money.`, "Me Mo Ve in 1");
w("25.44", "wealth children", `${HER}very great wealth, prosperity and children.`, "Ju in 1");
w("25.45", "marriage", "death-[marriage] The partner may be lost.", hardIn(8));
w("25.45", "marriage", "death-[marriage] The partner may be lost, for certain.", hardIn(8), "H8 seen hard");
each(SEVEN, "25.45", "marriage", "death-[marriage] Its period may take the partner.", (k, g) => LORDS[k.nav(k.lord(8))] === g && hard(k, 8).length, (k) => `${k.putLord(8)}, in the ninth part of ${k.signName(k.nav(k.lord(8)))}; ${at(k, hard(k, 8))}`);
w("25.46", "marriage", "death-[marriage longevity] Goes before the partner.", softIn(8), noneIn("hard", 8));
w("25.46", "marriage", "death-[marriage longevity] Both partners leave the world at one time.", softIn(8), hardIn(8));
w("25.47", "marriage children", "+ Happiness in partner and children after all. || death+ Both live long.", softIn(9), (k) => { const g = [...hard(k, 7), ...hard(k, 8)]; return say(g.length, at(k, g), ...g); });
w("25.49", "children", "~ Few children, for man or woman.", "Mo in 5; Mo sign Le Sc Ta Vi");
w("25.50", "fortune", "- Much grief.", hardIn(1, 7, 8, 9), noneIn("soft", 1, 7, 8, 9));
w("25.51", "children", "birth~[children] For a woman: gives birth many times.", hardIn(4));

// ================================================================ 26. the end of life
const ends26 = (v: string, t: string, ...c: Part[]) => w(v, "longevity", `death- ${t}`, ...c);
`26.5|fever, poison, bile or weak digestion
26.6|a weapon, thirst, or all three humours at once
26.7|cough, hard breathing, heat or colic
26.7|rheumatic pain, trouble of mind, or loose bowels
26.8|a tumour, poison, a weapon or fever
26.8|weak digestion, disease of the private parts, a quarrel or a fall
26.9|a mistake of judgement, fever or delirium
26.10|jaundice or disease of the spleen
26.10|a tree, water, a weapon or wood
26.10|a spear, work in the field, or a wandering mind
26.11|a wild beast, a weapon, a snake, cough, fever or wasting
26.12|a snake, a journey, wind, a machine, or thunder on the water`.split("\n").forEach((x, i) => { const [v, how] = x.split("|"); ends26(v, `Death comes by ${how}.`, `H8 sign ${"Ar Ta Ge Cn Le Vi Li Sc Sg Cp Aq Pi".split(" ")[i]} | L8 nav ${"Ar Ta Ge Cn Le Vi Li Sc Sg Cp Aq Pi".split(" ")[i]}${i === 8 || i === 10 ? "; H8 with hard | L8 with hard" : ""}`); });
ends26("26.15", "Death comes by water or a machine.", fated("Mo"), "Mo in 1 12 8");
ends26("26.16", "Death comes in the midst of water.", "Mo Su in 1; As dual; As touch hard");
ends26("26.17", "Death comes by a fall from a tree or into a well.", "Sa in 4; Mo in 7; Ma in 10");
ends26("26.18", "Death comes by a rope, lightning or a weapon.", "Mo sign Ar Sc Cp Aq Vi; Mo lone soft", shut("Mo"));
ends26("26.19", "Death comes by a spear, rheumatism or the heart.", hardIn(4, 10), (k) => { const g = [...soft(k, 8), ...soft(k, 1)]; return say(g.length, at(k, g), ...g); });
ends26("26.21", "Death comes by hanging.", hardIn(5, 9));
ends26("26.21", "Death comes by hanging.", hardFrom("Mo", 5, 9));
ends26("26.21", "Death comes by hanging.", "L8 with Ra");
ends26("26.22", "Death comes by poison or a weapon.", "Su Ra in 1; Mo in 6 8", hardIn(12));
ends26("26.23", "Death comes by poison, a weapon or fire.", "Ra in 4 8 12; Ra seen L8");
ends26("26.24", "Death comes by hanging.", "Su in 7; Su with Ra/Ke; Ve in 8; Ma/Sa in 1");
ends26("26.25", "Death comes by the person's own anger.", "L1 in angle", (k) => say(k.hemmed(k.lord(1)), `${k.putLord(1)}, between hard planets`, k.lord(1)), held(8));
ends26("26.26", "Death comes by a tree, lightning or a wall.", "Su in 1; Sa in 5; Ma in 2 9");
ends26("26.27", "Death comes by a falling log.", "Mo in 8; Su in 4; Sa in 7; Ma in 2");
ends26("26.28", "Death comes by fire or in prison.", "Mo in 10; Ma in 9; Sa in 1; Su in 5");
ends26("26.29", "Death comes amid filth.", "Ma sign Li; Su sign Ar Sc; Mo sign Ar Sc Cp Aq");
ends26("26.30", "Death comes by the ruler's anger or the person's own weapon.", "Ma in 4; Su in 7; Sa in 10", held(8));
ends26("26.31", "Death comes by worms.", "Sa in 2 4; Mo in 10; Ma in 7");
ends26("26.32", "Death comes on a journey or by lightning.", hardIn(4, 10), waning, "Mo in 6 8 12");
ends26("26.33", "Dies in a distant place, a temple or a garden.", "Su Ma in 12; Mo Ra in 7; Ju in angle");
ends26("26.34", "Death comes by a wild animal, a snake or a well, or in the person's own home.", or("L8 in 8; L8 sign Cn Sc Pi", "L8 in 6 12"));
ends26("26.35", "Death comes of bad ways.", "Ke in 8; L8 in angle; L1 weak", hardIn(12));
ends26("26.38", "Killed by weapons at night, or after the loss of hands and eyes.", "Mo in 1; Su in 8; Su weak; Ju in 12", hardIn(4));
ends26("26.39", "Death comes by flies or a poisonous reptile.", "Ma/Me in 8; L1 host Mo/Me/Ju/Ve | L1 navhost Mo/Me/Ju/Ve");
ends26("26.40", "Dies together with many people.", one("L8", "L1"), (k) => { const g = k.in(4); return say(g.length > 2, at(k, g), ...g); });
ends26("26.41", "Dies together with a child.", one("L1", "L5", "L8"));
ends26("26.41", "Dies together with the partner.", one("L1", "L7", "L8"));
w("26.44", "longevity", "death~ Death comes in the night.", "As sign Ar Ta Ge Cn Sg Cp", bare(1));
w("26.44", "longevity", "death~ Death comes by day.", "As sign Le Vi Li Sc Aq Pi", bare(1));
ends26("26.46", "Killed in the middle of water.", "L1 sign Cn Sc Pi | L1 nav Cn Sc Pi; H4 touch Mo/Ve", hardIn(8, 12));
w("26.47", "longevity", "death~ Dies a natural death, in a country without relatives.", (k) => { const l = k.lord(1); return say(k.vh(9, l) === 8 || k.combust(l) || k.inFoeSign(l), `${k.putLord(1)}, ${k.combust(l) ? "lost in the Sun's light" : k.inFoeSign(l) ? "in a foe's sign" : "in the eighth of the ninth-part chart"}`, l); });
w("26.51", "release", "death+[release] After death the soul goes to heaven.", "As sign Sg Pi");
w("26.51", "release", "death+[release] After death the soul goes to the world of the ancestors.", "As sign Ta Li Cn");
w("26.51", "release", "death~[release] After death the soul comes back to this world.", "As sign Ar Sc Le");
w("26.51", "release", "death-[release] After death the soul goes to the lower world.", "Ke in 1");
w("26.51", "release", "death-[release] Is born next as an animal.", "As sign Ge Vi | Me in 1");
w("26.51", "release", "death-[release] Becomes a spirit without rest.", "As sign Cp Aq | Sa in 1 | Ra in 1");

// ================================================================ 28. the birth star
b.as("star");
`family character|+ Scholarly, steady, expert, true to duty, self-respecting and much honoured; important in the family, though of middle rank.
character friends siblings|+ Quiet, brave, self-respecting, helpful to friends and dear to brothers. || - Unsteady in thought, with few children. || conduct- Runs after women. || death+ Lives long.
mind home|+ Strong, very bright, truthful and clear of mind, with many kinds of food and many homes. || - Changeable, and talks too much.
fame wealth learning|+ Leads people, wealthy and learned. || -[mother] Bad luck for the mother. || conduct- Cheats others. || birth~[self] Thick hair above, and marks on back, face and sides.
mind rivals|~ Keen and broad of body, but changeable, with many enemies and troubles. || illness- Sickly, and prone to accidents as a child.
mind wealth|~ Gets a ruler's money, self-respecting, wavering, with few children. || conduct- A crafty speaker who takes others' money. || death+ Lives long.
character fortune|+ Generous, happy, of good qualities, and content with a small income. || - Slow of mind. || illness- Sickly and thirsty.
learning wealth|+ Clever, bold, learned in many things, wealthy, independent, and helpful to relatives. || -[character] Very angry, and talks too much. || conduct- A thief.
wealth work mind|+ Leads people, eloquent and wise, with much money from many sources. || conduct- Cruel and cunning. || - Changeable, with few children.
character work fortune|+ Wise, modest, praised by good people, hard-working, with many servants and luxuries; respects the gods and the father. || - Lasting enemies. || conduct- Cruel.
character fame|+ Pleasant of speech, generous, famous, dear to the ruler, with obedient servants. || - Low in spirits, many expenses, and fear of war.
marriage fortune wealth|+ Lucky, wise, a leader, generous, with income from the ruler and the partner's love. || - Talks much. || ~[marriage] Marries more than once.
work rivals wealth|+ Clever, expert, a good speaker, rich, keen in war, and destroys enemies; wants to live abroad. || conduct- Given to desire and to theft.
character travel|+ Keen in many ways, happy, with fine clothes, in foreign lands. || - Argumentative. || conduct- Given to wrong and to bad company in love.
character travel|+ Gentle, happy, kind, good, pleasant and simple in dress. || - In debt, abroad, at odds with relatives, and with few children.
wealth learning family|+ Children, partner, much money and wisdom; respects the learned and teachers. || - Disliked, talks too much, and is not generous. || illness- Disease of the eyes.
character travel|+ Kind, good and lucky. || - Troubled by hunger and thirst, sorrowful, a wanderer in foreign lands.
character family|+ Content and good, with many children and friends, and first in the family. || - Quick to anger, and troubled by relatives.
wealth work|+ Wise, happy, rich and lucky, the eldest of the children, and a ruler. || - Unsteady of mind. || illness- Prone to disease. || conduct- A great thief.
character work marriage|+ Firm in friendship, modest, clever, a leader, dear to the ruler, with many children, good food and a loving partner.
learning character travel|+ Fond of fun, modest, kind and highly learned. || - Distressed, with many enemies and much wandering. || ~[marriage] Marries more than once.
learning fame wealth|+ Knows the Vedas; wealthy, famous, happy and powerful, with a fine partner, in foreign lands. || - Few children, many enemies and many expenses.
wealth character travel|+ Wealthy, generous, brave, happy abroad, fond of dance and song. || - Talks too much. || conduct- Untruthful. || loss-[marriage] The partner may be lost.
wealth rivals|+ Wealthy, and destroys enemies. || - Foul of mouth, changeable, dependent and miserly. || conduct- A cheat, and cunning. || loss-[children siblings] Children and brothers are lost.
wealth work|+ Gets money from the ruler, enjoys life and keeps to duty. || - Hard to win over, without a fixed home. || conduct- Low, and unfaithful. || death+ Lives long.
character children wealth|+ A good speaker, happy and good, with children, and bent on gathering money. || - Timid and greedy, with lasting enemies.
fortune character|+ Lucky, self-respecting, full of spirit and very brave. || - Proud, spiteful, and ruled by women. || death+ Lives the full span.`.split("\n").forEach((x, i) => { const [topics, ...t] = x.split("|"); b.put(`28.${i + 1}`, topics.replace("friends ", ""), t.join("|"), when([(k) => say(k.star("Mo") === i, `${k.put("Mo")}, in the ${i + 1}${["st", "nd", "rd"][i % 10] && (i < 10 || i > 13) ? ["st", "nd", "rd"][i % 10] : "th"} star, quarter ${k.quarter("Mo")}`, "Mo")])); });

// ================================================================ 29. the Moon's sign
b.as("sign");
const ZODIAC = "Ar Ta Ge Cn Le Vi Li Sc Sg Cp Aq Pi".split(" ");
`self character siblings|+ Liked and respected by people, wise and brave, eldest among the brothers, with cattle. || - Changeable, quick to anger, miserly, a wanderer with many expenses and few children, troubled by relatives. || ~[self] Round eyes, a crooked walk, and eats little.
self fortune mind|+ Happy from mid-life to the end, strong, wise, forgiving, an able speaker, fond of the partner, with many children. || loss-[children family] Left by children and relatives. || ~[self] Tall, with full thighs and face.
self mind marriage|+ As handsome as the god of love, clear of voice, witty, generous and brave, fond of the partner, music and food. || - Changeable, self-willed, at odds with relatives, with few children. || conduct- Fond of betting, and either cold or very hot in love.
mind wealth learning|+ Very clever, strong and happy, above the relatives, reads the stars, has many houses, and gains wealth through rulers. || -[wealth] Wealth declines. || illness- Ailments of wind. || conduct- Has children in secret.
character wealth mother|+ Deep, wise, good and kind, fearless, very wealthy, stronger than enemies, and dear to the mother. || - Cunning, stubborn, angry for long over small things, away from own people, with few children. || ~[self] Broad of face, lean and lovely.
mind character|+ Very clever, good, sweet of speech and comfortable, with a beautiful face. || - Dirty, changeable, with little wealth; eyes others' money. || death+ Lives long, and ends in peace.
character work wealth|+ Good, broad-minded, smiling, wise and rich, an expert trader, and helpful to relatives. || loss- Distressed, and without children. || ~[self] Slight of body, fond of drink; named after a god, and the last child of the family.
character learning|+ A poet, skilled in argument, strong, dear to the ruler. || - Without teachers, lazy and soon tired, at odds with relatives, and close to low people. || illness- Sickly as a child. || conduct- Does bad deeds. || death- Life is short, and its end is not peaceful. || ~[self] Honey-coloured eyes and a long face.
learning character self|+ Beautiful, deeply learned, self-controlled, strong, good and honoured by scholars. || - Many enemies, falling wealth, heavy expenses, miserly, and not kind to the children. || death+ Lives very long. || loss-[family] Without partner or children.
work character|+ Expert, very brave, of pure nature, and dear to people, above all to older women. || - Without money in mid-life, a changeable wanderer, with many troubles, some through the children. || illness- Rheumatism, and a weakness of the senses. || ~[self] Short.
character wealth|+ Happy, with many children. || - Talks too much, lazy, a wanderer without family property, and makes own troubles. || conduct- Does wrong in secret, and has others' money. || illness- Hard of hearing, with disease of the heart. || ~[self] Long of body, shaped like a pot.
self marriage travel|+ Beautiful, strong, bold of speech, winning in love, wise and famous, and lives in foreign places. || ~[marriage] Marries more than once.`.split("\n").forEach((x, i) => { const [topics, ...t] = x.split("|"); b.as("sign"); b.put(`29.${i + 1}`, topics, t.join("|"), when([`Mo sign ${ZODIAC[i]}`])); });

// ================================================================ 30. the rising navamsa
`character health|- Mischievous and without peace. || illness- Weak of sight, full of bile. || conduct- Given to desire.|12, 25, 50 and 65
mind character|+ Wise, strong and fond of pleasures, with many children. || ~[self] A big belly, a long face, moving eyes and an awkward walk.|10, 22, 32 and 72
self learning mind|+ Bright of looks, eloquent, skilled in the sciences, modest, very clever and fond of pleasures. || - Changeable, and without a partner.|16, 24, 34, 63 and 40
wealth travel family|+ Wealthy, helps relatives, and is bent on living in foreign lands. || - Quick to anger, and swayed by own people. || ~[self] Odd of body, with a crooked look.|8, 18, 21, 22, 72 and 80
learning character|+ Knows everything in the world, strong and very self-respecting. || - Lives where no people are, and is grieved. || ~[self] A thin belly and weak teeth.|10, 20, 30, 60 and 82
fortune learning travel|+ Happy in childhood, lucky, generous, versed in the arts, busy with others' work, and bent on living abroad; wealth grows to the end. || -[children] Few children. || conduct- Given to theft.|20, 50 and 60
travel wealth|- Poor and miserly, always moving, at odds with relatives, with few children. || illness- Ailments of phlegm. || ~[self] Thin of body.|3, 23, 46, 27, 38 and 76
mind|- Mischievous, though wise. || loss-[family] Has no elders. || conduct- Cruel, and does wrong in secret. || illness- Weak of sight. || ~[self] Long of body, with a round belly.|13, 18, 23, 28, 55 and 70
wealth character|+ Earns own money, is good, content with little, and a master of wealth. || - Lazy, and talks much. || ~[self] A long neck and a big nose.|4, 9, 16, 36, 44 and 72
character marriage|+ Enjoys life greatly. || - Changeable, mischievous, not bold, and unlucky in the partner. || ~[self] Short of body.|19, 27, 34, 49, 54 and 68
mind wealth travel|- Weak, low in mind, a wanderer troubled by expenses. || conduct- Speaks ill of others, unkind and cunning. || ~[self] Long of body.|14, 20, 28, 32, 61 and 7
learning wealth work|+ Scholarly and wealthy, and earns from water. || - Lives in others' houses. || conduct- Runs after women. || ~[marriage] Marries more than once. || ~[self] Thin, with a belly like a fish.|10, 12, 21, 26, 52 and 61`.split("\n").forEach((x, i) => { const p = x.split("|"), years = p.pop()!, topics = p.shift()!; b.as("division"); b.put(`30.${2 * i + 1}`, topics, p.join("|"), when([`As nav ${ZODIAC[i]}`])); b.put(`30.${2 * i + 2}`, "longevity", `death- Years of danger to life or health: ${years}.`, when([`As nav ${ZODIAC[i]}`])); });
w("30.26", "fortune", "+ A planet in the same sign in the ninth-part chart gives happiness, and twofold results.", (k) => { const g = SEVEN.filter((x) => k.vargottama(x)); return say(g.length, at(k, g), ...g); });

// ================================================================ 31. the periods counted from the stars
each(STARS, "31.4", "mind", "- Its period brings sorrow.", (k, g) => k.hards.some((x) => STARS[k.star(x) % 9] === g), (k, g) => `${at(k, k.hards.filter((x) => STARS[k.star(x) % 9] === g))}, in a star ruled by ${k.name(g)}`);
each(SEVEN, "31.6", "", "illness- Its period brings disease.", (k, g) => Math.min(k.deg(g), 30 - k.deg(g)) < 1, (k, g) => `${k.put(g)}, where two signs meet`);
each(SEVEN, "31.6", "", "death- Its period may end in death.", (k, g) => k.deg(g) >= 29, (k, g) => `${k.put(g)}, in the last degree of its sign`);
/*
 * Left out.
 * Method, counting or explanation: 5.1-5.4, 5.10, 5.20-5.23, 5.33, 6.1, 6.58, 6.59, chapter 7 but for 7.67, 8.1, 8.2, 8.5, 8.7-8.10, 9.19-9.22, 10.1-10.6, 11.1-11.3, 13.5, 15.19, 15.20, 16.1, 16.10, 16.11, 16.13, 16.17, 16.20, 16.24, 16.31,
 *   chapter 17 (Ashtakavarga), 18.1, 18.2, 18.5-18.8, 18.51, 18.55, 20.28, 21.48, 22.1, 22.12, 23.1-23.4, 24.57, 25.1-25.3, 25.24, 25.41, 26.1-26.4, 26.13, 26.14, 26.42, 26.43, 26.45, 26.52-26.54, 28.28, 29.13, 30.25, 31.1-31.3, 31.5, 31.7-31.13, chapter 32. Chapters 1 to 4 define and describe conception.
 * Needs the sky of another time: 8.13-8.18 (the Moon when a period opens) and the transits of 18.60-18.71. Needs what a chart does not hold: 5.32 (meteors), 24.8 (the planetary hour), 24.15 (a halo round the Moon), 26.36 (the poison hour), 28.30 (the parents' stars).
 * No sky can show them: 20.2 (the Sun and Mercury looking at Venus) and 24.6 (all planets in their fall, or all exalted). 5.43 would hold for nearly everyone.
 * Cannot be read with confidence: 5.11b, 5.28b, 10.34, 11.21, 16.21b, 19.21 and 19.22 (Dhvaja), 24.18b, 24.48b, 26.23b, 26.37, and the Virgo and Sagittarius degrees of 5.47.
 * By rule: 5.18 (doubts the father), the harsh verdicts on women in 25.4, 25.7-25.9, 25.12-25.23, 25.28, 25.32-25.35, 25.48 and 28.29. 24.11 repeats 24.10.
 * Read with care: 14.12 is taken as Venus in Virgo in both charts, 10.26 as the Moon so in Aquarius (each stands between its neighbours). 20.9 is read with both the Moon's ninth part and Jupiter's look. 24.47 is read with a hard planet in both halves. The Moon of 26.27 and 26.28 is called waning, but with the Sun so placed she waxes, so the word is dropped.
 *   Jupiter always looks at some angle, so 6.12 asks only that no gentle planet holds one or sees the ascendant; and from the twelfth it always sees the Moon of 24.45, so only Mercury and Venus are kept from her. 23.14 and 23.19 are both printed for Mars and Saturn and do not agree.
 */
export const RULES: BookRule[] = b.done();
