/** Daivajna Vallabha: its rules for a question, read by hand against the verses and swept over random skies. */
import { readFile } from "node:fs/promises";
import { beforeAll, expect, test } from "vitest";
import { eph } from "./load.ts";
import { jdFromMs } from "../src/time.ts";
import { makeChart, type Chart } from "../src/chart.ts";
import { dignity, GRAHAS, houseFrom, type Graha } from "../src/zodiac.ts";
import { Kit } from "../src/books/kit.ts";
import { ills } from "../src/books/marks.ts";
import { ASK_RULES } from "../src/books/dvallabha.ts";
import { ASK_RULES as PRASNA, consultQuestion, type Question } from "../src/books/prasna.ts";
import { MATTERS } from "../src/deep/prashna.ts";

const SIGN = ["Ar", "Ta", "Ge", "Cn", "Le", "Vi", "Li", "Sc", "Sg", "Cp", "Aq", "Pi"];
/** "Su Le, Mo Ve Cn:8, Ju* Sa^ Vi; Pi": the named planets in the middle of their signs or at the degree given, the others in the last sign; a star is a planet lost in the Sun's light, a hat one that moves backward. */
function sky(text: string, rising = "Ar", matter?: string): Question {
  const [put, rest] = text.split(";").map((x) => x.trim()), lon = Object.fromEntries(GRAHAS.map((g) => [g, SIGN.indexOf(rest) * 30 + 15])) as Record<Graha, number>, lost = new Set<string>(), back = new Set<string>();
  const place = (w: string) => { const [s, d] = w.split(":"); return SIGN.indexOf(s) * 30 + Number(d ?? 15); };
  for (const x of put.split(",").filter(Boolean)) { const w = x.trim().split(" "), at = place(w.pop()!); for (const g of w) { const id = g.slice(0, 2) as Graha; if (g.endsWith("*")) lost.add(id); if (g.endsWith("^")) back.add(id); lon[id] = at; } }
  const asc = place(rising), ascSign = Math.floor(asc / 30), signs = Object.fromEntries(GRAHAS.map((g) => [g, Math.floor(lon[g] / 30)])) as Record<Graha, number>;
  const p = Object.fromEntries(GRAHAS.map((g) => [g, { id: g, lon: lon[g], deg: lon[g] % 30, sign: signs[g], house: houseFrom(signs[g], ascSign), retro: back.has(g), combust: lost.has(g), dignity: dignity(g, signs[g], lon[g] % 30, signs) }]));
  return { k: new Kit({ asc, ascSign, p, signs, mc: 0, ayan: 24, settings: { lagna: "ascendant" } } as unknown as Chart), arudha: null, matter };
}
/** What the rules of one verse say, and why. */
const told = (q: Question, at: string) => ASK_RULES.flatMap((r) => { const x = r.at === at ? r.when(q) : null; return x ? [`${r.says} <- ${x.because.join("; ")}`] : []; }).join(" | ");

const FROM = Date.UTC(1940, 0, 1), TO = Date.UTC(2030, 0, 1);
function* skies(n: number, seed: number): Generator<Question> {
  let s = seed; const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647);
  for (let i = 0; i < n; i++) yield { k: new Kit(makeChart(eph, FROM + rnd() * (TO - FROM), 8 + rnd() * 27, 69 + rnd() * 27)), arudha: null, matter: MATTERS[i % MATTERS.length].id };
}
beforeAll(async () => { await eph.cover(jdFromMs(FROM) - 3, jdFromMs(TO) + 3); await eph.coverSlow(); }, 60_000);

/** Rules that ask for three to seven planets in named houses, so that no sky of 1,500 need show one. Each is tried on a chart made for it. */
const RARE: Record<string, [string, string]> = {
  "7.12": ["Ma Sa Ar, Ju Le, Su Cp, Ve Me Aq; Pi", "Ar"], "7.13": ["Ju Ar, Su Vi, Mo Cp; Pi", "Ar"], "7.14b": ["Me Cn:29, Mo Sc, Ve Li:1; Pi", "Ar"], "7.15": ["Ma Cp, Su Aq, Sa Ge, Mo Vi, Me Ju Ve Ar; Pi", "Ar"], "7.16a": ["Ma Su Sa Ge, Ju Ar; Pi", "Ar"], "7.17": ["Ma Sa Vi, Ju Mo Ar, Me Ve Aq, Su Cp; Pi", "Ar"], "7.18a": ["Sa Sg, Mo Le, Ma Ar; Pi", "Ar"],
  "7.19a": ["Ma Sa Sc, Su Ar; Pi", "Ar"], "7.22b": ["Mo Ma Ar, Sa Li; Pi", "Ar"], "7.25a": ["Ma Mo Li, Me Su Ar; Pi", "Ar"], "7.27": ["Su Sa Ar, Ma Mo Li, Me Pi, Ju Cp, Ve Vi; Pi", "Ar"], "9.6a": ["Su Mo Le, Sa Ma Aq; Pi", "Le"] };

test("every rule has its own name, a verse in our edition, and matters the engine knows", async () => {
  const book = JSON.parse(await readFile(new URL("../../../library/dvallabha.json", import.meta.url), "utf8")) as { chapters: { n: number; verses: { n: number }[] }[] }, verses = new Set(book.chapters.flatMap((c) => c.verses.map((v) => `${c.n}.${v.n}`)));
  const ids = ASK_RULES.map((r) => r.id), known = new Set<string>(["any", ...MATTERS.map((m) => m.id)]); expect(ids.length).toBe(new Set(ids).size); expect(ids.length).toBeGreaterThan(300);
  expect(ASK_RULES.filter((r) => !verses.has(r.at) || !/^dvallabha\.ask\.\d+\.\d+[a-z]*$/.test(r.id) || !r.id.startsWith(`dvallabha.ask.${r.at}`)).map((r) => r.id)).toEqual([]);
  expect(ASK_RULES.filter((r) => !r.about.length || r.about.some((a) => !known.has(a))).map((r) => r.id)).toEqual([]);
  // Chapter 1 defines, and chapter 13 tells the sex of children, which is never told.
  expect([...new Set(ASK_RULES.map((r) => +r.at.split(".")[0]))].sort((a, b) => a - b)).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15]);
});
test("every line is short and plain, and what is grave is marked", () => {
  const list = (bad: (r: (typeof ASK_RULES)[number]) => boolean) => ASK_RULES.filter(bad).map((r) => `${r.id} ${r.says}`);
  expect(list((r) => !/^[A-Z][\x20-\x7e]+\.$/.test(r.says) || r.says.split(" ").length > 30 || /\bnative\b/i.test(r.says))).toEqual([]);
  expect(list((r) => !r.grave && (ills(r) || /\b(dies|die|dying|death|dead|killed|illness|ill|sick one dies|blind|wound|captive|captivity|pain|ruined|poor)\b/i.test(r.says)) && !/^(The sick one is free|The one who fell ill far from home gets well|It turns out well|There is ill will)/.test(r.says))).toEqual([]);
  expect(list((r) => /\b(sons?|daughters?|boys?|girls?|male|female|unborn|womb|pregnan\w*|caste|brahmin|shudra|unchaste|harlot|courtesan|ugly)\b/i.test(r.says))).toEqual([]);
});
test("no rule throws, every reason is whole, and every rule can hold", () => {
  const met = new Map<string, number>(), broken = new Set<string>(), N = 1500;
  const hear = (q: Question) => { for (const r of ASK_RULES) { const x = r.when(q); if (!x) continue; met.set(r.id, (met.get(r.id) ?? 0) + 1); if (!x.because.length || x.because.some((b) => !b || /undefined|null|NaN|  |\[object/.test(b)) || x.by.some((g) => !GRAHAS.includes(g))) broken.add(r.id); } };
  for (const q of skies(N, 20270102)) hear(q);
  // The time of a traveller's coming (6.11) is given to nearly everyone who asks.
  expect(ASK_RULES.filter((r) => (met.get(r.id) ?? 0) > 0.7 * N).map((r) => r.at)).toEqual(["6.11"]);
  expect(ASK_RULES.filter((r) => !met.has(r.id) && !(r.id.replace("dvallabha.ask.", "") in RARE)).map((r) => `${r.id} ${r.says}`)).toEqual([]);
  for (const [id, [text, rising]] of Object.entries(RARE)) { const r = ASK_RULES.find((x) => x.id === `dvallabha.ask.${id}`)!, q = sky(text, rising); expect(r?.when(q), id).toBeTruthy(); hear(q); }
  expect([...broken]).toEqual([]);
}, 60_000);
test("the same reader serves both books", () => {
  for (const q of skies(12, 5)) {
    const all = consultQuestion({ k: q.k, arudha: null }, "marriage", ASK_RULES), own = all.filter((x) => x.rule.about.includes("marriage")); expect(own.length).toBeGreaterThan(0); expect(all.slice(0, own.length)).toEqual(own);
    expect(all.every((x) => x.rule.id.startsWith("dvallabha.ask.") && (x.rule.about.includes("any") || x.rule.about.includes("marriage")))).toBe(true);
    const old = consultQuestion({ k: q.k, arudha: 3 }, "marriage"); expect(old.length).toBeGreaterThan(0); expect(old).toEqual(consultQuestion({ k: q.k, arudha: 3 }, "marriage", PRASNA)); expect(old.every((x) => x.rule.id.startsWith("prasna.ask."))).toBe(true);
  }
}, 60_000);

test("by hand: good or bad, and gain", () => {
  // 2.2 money is in the second, Taurus; Venus, its lord, looks at it from Scorpio. With Mars instead, it shrinks. Study is asked of the fifth, Leo.
  expect(told(sky("Ve Sc; Ge", "Ar", "money"), "2.2")).toContain("grows"); expect(told(sky("Ma Sc; Ge", "Ar", "money"), "2.2")).toContain("shrinks"); expect(told(sky("Ju Sg; Pi", "Ar", "studies"), "2.2")).toContain("house 5, Leo; it is joined or seen by Jupiter");
  // 2.20 Libra comes up head first and is Venus's sign: good. Capricorn comes up back first and is Saturn's: bad. Cancer back first, yet the Moon's: mixed.
  expect(told(sky("; Vi", "Li"), "2.20")).toContain("It turns out well"); expect(told(sky("; Vi", "Cp"), "2.20")).toContain("does not turn out well"); expect(told(sky("; Vi", "Cn"), "2.20")).toContain("come mixed");
  // 2.21 Jupiter in the fourth and Venus in the fifth, the Sun, Mars and Saturn in the sixth and eleventh; Mars in the tenth spoils it.
  expect(told(sky("Ju Cn, Mo Sg, Ve Le, Me Ta, Su Vi, Sa Ma Aq; Ge"), "2.21")).toContain("Every aim is reached"); expect(told(sky("Ju Cn, Mo Sg, Ve Le, Me Ta, Su Vi, Sa Aq, Ma Cp; Ge"), "2.21")).toBe("");
  // 3.2 the Moon in the seventh, seen by Jupiter in the first; in the eighth she gives nothing.
  expect(told(sky("Mo Li, Ju Ar; Pi"), "3.2")).toContain("through a woman"); expect(told(sky("Mo Sc, Ju Ta; Pi"), "3.2")).not.toContain("through a woman");
  // 3.4 the Moon in the fourth, the Sun in the tenth, Jupiter in the seventh.
  expect(told(sky("Mo Cn, Su Cp, Ju Li; Pi"), "3.4")).toContain("Money comes at once"); expect(told(sky("Mo Cn, Su Cp, Ju Le; Pi"), "3.4")).toBe("");
});
test("by hand: the road and the one who is away", () => {
  // 4.2 Venus in rising Aries: he goes; Saturn there, moving backward: he does not. In a fixed sign she turns him back (4.3).
  expect(told(sky("Ve Ar; Pi"), "4.2")).toContain("starts soon"); expect(told(sky("Sa^ Ar; Pi"), "4.2")).toContain("does not start"); expect(told(sky("Ve Ta; Pi", "Ta"), "4.3")).toContain("turns back");
  // 4.9 the Sun in Aries, house 5 from Sagittarius, the only one exalted. At 15 degrees he is in the fifth ninth-part, Leo, a fixed sign: twice five months. At 11, in the fourth, Cancer: five.
  expect(told(sky("Su Ar; Vi", "Sg"), "4.9")).toMatch(/twice as many months.*10 months/); expect(told(sky("Su Ar:11, Me Pi, Ju Ve Sa Ma Mo Aq; Aq", "Sg"), "4.9")).toMatch(/after as many months.*: 5 months/);
  // 6.1 Jupiter and Venus in the second and the fifth. 6.11 the first planet met from the rising sign in the third house: three times twelve days.
  expect(told(sky("Ju Ta, Ve Le; Pi"), "6.1")).toContain("comes soon"); expect(told(sky("Ma Ge; Vi"), "6.11")).toContain("Mars in Gemini, house 3: 36 days"); expect(told(sky("Ma^ Ge; Vi"), "6.11")).toContain("turns back");
  // 6.4 Aries comes up back first. Saturn in the seventh looks at it: death or bonds; Jupiter looking too takes that away.
  expect(told(sky("Sa Li; Ta"), "6.4")).toContain("killed or held captive"); expect(told(sky("Sa Li, Ju Li; Ta"), "6.4")).not.toContain("killed");
  // 6.7 Saturn in Scorpio, Mars's sign, in the eighth, seen by the Sun in Taurus. In Libra, Venus's sign, he takes no one.
  expect(told(sky("Sa Sc, Su Ta; Pi"), "6.7")).toContain("held captive"); expect(told(sky("Sa Li, Su Ar; Pi", "Pi"), "6.7")).toBe("");
});
test("by hand: the rival, and who wins", () => {
  // 5.4 the Moon in Taurus, Aries rising: he comes. The Moon in Aries, Taurus rising: he does not.
  expect(told(sky("Mo Ta; Pi", "Ar"), "5.4")).toContain("The other side comes"); expect(told(sky("Mo Ar; Pi", "Ta"), "5.4")).toContain("does not come");
  // 5.12 the Moon in the fourth and nothing between: four days. Mars in the third stops the count.
  expect(told(sky("Mo Cn; Pi"), "5.12")).toContain("4 days"); expect(told(sky("Mo Cn, Ma Ge; Pi"), "5.12")).toBe("");
  // 7.1 Jupiter and Venus in the tenth and the seventh: the one who stays wins. 7.3 hard planets in the tenth and eleventh: the one who goes out.
  expect(told(sky("Ju Cp, Ve Li; Ta"), "7.1")).toContain("stays in its place wins"); expect(told(sky("Ma Cp, Sa Aq; Ta"), "7.3")).toContain("good for the side that goes out");
  // 7.2 the third to the eighth house is the side that stays: two gentle planets there, the hard ones all on the other side.
  expect(told(sky("Ju Ge, Ve Cn, Mo Le, Su Ma Sa Me Pi; Pi"), "7.2")).toContain("stays in its place wins"); expect(told(sky("Ju Ge, Ve Cn, Mo Le, Su Ma Sa Me Pi; Pi"), "7.2")).toContain("goes out is beaten");
  // 7.10 the Sun rising and the Moon in the eighth; Mars in the seventh looks at him, Saturn in the eleventh at both.
  expect(told(sky("Su Ar, Mo Sc, Ma Li, Sa Aq; Pi"), "7.10")).toContain("The asker is beaten"); expect(told(sky("Su Ar, Mo Sc, Ma Li, Sa Ta; Pi"), "7.10")).toContain("beaten"); expect(told(sky("Su Ar, Mo Sc, Ma Li, Sa Ge; Pi"), "7.10")).toBe("");
});
test("by hand: the sick, and the lost thing", () => {
  // 8.2 Aries rising back first, the Moon in the eighth, Mars and Saturn in angles. 8.6 the Moon in the sixth, Jupiter and Venus in the fifth.
  expect(told(sky("Mo Sc, Ma Cn, Sa Cp; Pi"), "8.2")).toContain("dies"); expect(told(sky("Mo Sc, Ma Cn, Sa Cp; Pi", "Ge"), "8.2")).toBe(""); expect(told(sky("Mo Vi, Ju Ve Le; Pi"), "8.6")).toContain("gets well");
  // 8.7 the full Moon rising, seen by Jupiter; a thin Moon does not do.
  expect(told(sky("Mo Ar, Su Li, Ju Le; Pi"), "8.7")).toContain("free of the illness"); expect(told(sky("Mo Ar, Su Ar, Ju Le; Pi"), "8.7")).toBe("");
  // 9.1 Aries at 2 degrees is in its own ninth-part: still there. At 5, in that of Taurus, a fixed sign: there too. At 8, in that of Gemini: taken by someone from outside.
  expect(told(sky("; Pi", "Ar:2"), "9.1")).toContain("still there"); expect(told(sky("; Pi", "Ar:5"), "9.1")).toContain("still there"); expect(told(sky("; Pi", "Ar:8"), "9.1")).toContain("from outside");
  // 9.5 Saturn exalted in the seventh: a very old thief. 9.8 the middle third: dropped, inside the house. 9.9 Mars alone in an angle: south; with no planet in one, the east for Aries.
  expect(told(sky("Sa Li; Pi"), "9.5")).toContain("very old"); expect(told(sky("; Pi", "Ar:12"), "9.8")).toContain("dropped, and is inside"); expect(told(sky("Ma Cn; Pi"), "9.9")).toContain("to the south."); expect(told(sky("; Pi"), "9.9")).toContain("to the east.");
  // 9.16 Leo rising, seen by Saturn from Aquarius: gone. Taurus, seen by Jupiter from Scorpio: found.
  expect(told(sky("Sa Aq; Vi", "Le"), "9.16")).toContain("gone for good"); expect(told(sky("Ju Sc; Ar", "Ta"), "9.16")).toContain("got back");
});
test("by hand: what is in the mind, and rain", () => {
  // 10.9 Aries at 2 degrees rises in the ninth-part of Aries, whose lord is Mars. He looks there from Libra: at 5 degrees from the ninth-part of Scorpio, his own, so metal; at 25 from that of Taurus, another's, so a living thing. From Cancer he does not look there.
  expect(told(sky("Ma Cn; Vi", "Ar:2"), "10.9")).toBe(""); expect(told(sky("Ma Li:25; Vi", "Ar:2"), "10.9")).toContain("living"); expect(told(sky("Ma Li:5; Vi", "Ar:2"), "10.9")).toContain("metal");
  // 10.10 the second ninth-part: a root in an odd sign and in an even one; the first is metal in Aries and a living thing in Taurus.
  expect(told(sky("; Pi", "Ar:5"), "10.10")).toContain("root"); expect(told(sky("; Pi", "Ta:5"), "10.10")).toContain("root"); expect(told(sky("; Pi", "Ar:1"), "10.10")).toContain("metal"); expect(told(sky("; Pi", "Ta:1"), "10.10")).toContain("living");
  // 11.4 Venus rising in Pisces, a watery sign, seen by the Moon from Virgo, a friend's sign. 11.2 the Moon waxing in rising Cancer.
  expect(told(sky("Mo Vi, Ve Pi; Le", "Pi"), "11.4")).toContain("rains hard"); expect(told(sky("Mo Vi, Ve Aq; Le", "Aq"), "11.4")).toBe(""); expect(told(sky("Mo Cn, Su Ar; Le", "Cn"), "11.2")).toContain("sure to rain"); expect(told(sky("Mo Cn, Su Vi; Le", "Cn"), "11.2")).toBe("");
});
test("by hand: marriage, and the houses of a question", () => {
  // 12.1 and 12.11 the Moon in the fifth seen by Jupiter alone: soon. Saturn looking too: late.
  expect(told(sky("Mo Le, Ju Ar; Pi"), "12.11")).toContain("takes place soon"); const late = told(sky("Mo Le, Ju Ar, Sa Ge; Pi"), "12.11"); expect(late).toContain("comes late"); expect(late).not.toContain("soon");
  // 12.3 Saturn in the sixth, an even house; in the seventh, an odd one.
  expect(told(sky("Sa Vi; Pi"), "12.3")).toContain("is made"); expect(told(sky("Sa Li; Pi"), "12.3")).toContain("not made");
  // 15.2 and 15.8: in the tenth the Sun and Mars give victory and Saturn defeat. 15.4 Venus alone in the seventh does not help the road, and 15.7 has her take his land.
  expect(told(sky("Ma Cp; Pi"), "15.8")).toContain("victory"); expect(told(sky("Sa Cp; Pi"), "15.8")).toContain("defeat"); expect(told(sky("Ve Li; Pi"), "15.4")).toBe(""); expect(told(sky("Ve Li; Pi"), "15.7")).toContain("his own land"); expect(told(sky("Ju Li; Pi"), "15.4")).toContain("good for the road");
  // 15.28 Gemini rising puts Taurus in the twelfth; 15.38 Jupiter in the fifth from Mars.
  expect(told(sky("; Pi", "Ge"), "15.28")).toContain("house 12 is Taurus"); expect(told(sky("; Pi", "Cp"), "15.28")).toBe(""); expect(told(sky("Ma Ar, Ju Le; Pi"), "15.38")).toContain("Jupiter is in the fifth from Mars");
});
