/** Prashna Marga: its rules for a question and for a birth, read by hand against the verses and swept over random skies. */
import { beforeAll, expect, test } from "vitest";
import { eph } from "./load.ts";
import { jdFromMs } from "../src/time.ts";
import { makeChart, type Chart } from "../src/chart.ts";
import { dignity, GRAHAS, houseFrom, type Graha } from "../src/zodiac.ts";
import { Kit, type More } from "../src/books/kit.ts";
import { ills } from "../src/books/marks.ts";
import { ASK_RULES, consultQuestion, countedFrom, deityOf, RULES, TIMES, type Question } from "../src/books/prasna.ts";
import { MATTERS } from "../src/deep/prashna.ts";

const SIGN = ["Ar", "Ta", "Ge", "Cn", "Le", "Vi", "Li", "Sc", "Sg", "Cp", "Aq", "Pi"], EVERY = [...RULES, ...ASK_RULES];
/** "Su Le, Mo Ve Cn:8, Ju* Vi; Pi": the named planets in the middle of their signs or at the degree given, the others in the last sign; a star is a planet lost in the Sun's light. */
function sky(text: string, rising = "Ar", more: More = {}): Kit {
  const [put, rest] = text.split(";").map((x) => x.trim()), lon = Object.fromEntries(GRAHAS.map((g) => [g, SIGN.indexOf(rest) * 30 + 15])) as Record<Graha, number>, lost = new Set<string>();
  const place = (w: string) => { const [s, d] = w.split(":"); return SIGN.indexOf(s) * 30 + Number(d ?? 15); };
  for (const x of put.split(",").filter(Boolean)) { const w = x.trim().split(" "), at = place(w.pop()!); for (const g of w) { if (g.endsWith("*")) lost.add(g.slice(0, 2)); lon[g.slice(0, 2) as Graha] = at; } }
  const asc = place(rising), ascSign = Math.floor(asc / 30), signs = Object.fromEntries(GRAHAS.map((g) => [g, Math.floor(lon[g] / 30)])) as Record<Graha, number>;
  const p = Object.fromEntries(GRAHAS.map((g) => [g, { id: g, lon: lon[g], deg: lon[g] % 30, sign: signs[g], house: houseFrom(signs[g], ascSign), retro: false, combust: lost.has(g), dignity: dignity(g, signs[g], lon[g] % 30, signs) }]));
  return new Kit({ asc, ascSign, p, signs, mc: 0, ayan: 24, settings: { lagna: "ascendant" } } as unknown as Chart, more);
}
const asks = (k: Kit, arudha: string | null = null, matter?: string): Question => ({ k, arudha: arudha === null ? null : SIGN.indexOf(arudha), matter });
/** What the rules of one verse say, and why. */
const told = (q: Question, at: string) => ASK_RULES.flatMap((r) => { const x = r.at === at ? r.when(q) : null; return x ? [`${r.says} <- ${x.because.join("; ")}`] : []; }).join(" | ");
const born = (k: Kit, at: string) => RULES.flatMap((r) => { const x = r.at === at ? r.when(k) : null; return x ? [`${r.says} <- ${x.because.join("; ")}`] : []; }).join(" | ");

const FROM = Date.UTC(1940, 0, 1), TO = Date.UTC(2030, 0, 1);
function* skies(n: number, seed: number): Generator<Question> {
  let s = seed; const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647), upto = (m: number) => Math.floor(rnd() * m);
  for (let i = 0; i < n; i++) yield { k: new Kit(makeChart(eph, FROM + rnd() * (TO - FROM), 8 + rnd() * 27, 69 + rnd() * 27), { gulika: upto(12), weekday: upto(7) }), arudha: upto(12), matter: MATTERS[i % MATTERS.length].id };
}
beforeAll(async () => { await eph.cover(jdFromMs(FROM) - 3, jdFromMs(TO) + 3); await eph.coverSlow(); }, 60_000);

test("every rule has its own name, a verse that exists, and matters the engine knows", () => {
  const VERSES: Record<string, number> = { 2: 114, 4: 59, 5: 32, 6: 60, 7: 43, 8: 66, 9: 75, 10: 58, 11: 39, 12: 86, 13: 39, 14: 121, 15: 228, 16: 126 }, ids = EVERY.map((r) => r.id), known = new Set<string>(["any", ...MATTERS.map((m) => m.id)]);
  expect(ids.length).toBe(new Set(ids).size); expect(RULES.length).toBeGreaterThan(300); expect(ASK_RULES.length).toBeGreaterThan(500);
  expect(EVERY.filter((r) => { const [c, v] = r.at.split("."); return !(Number(v) >= 1 && Number(v) <= VERSES[c]); }).map((r) => r.id)).toEqual([]);
  expect(ASK_RULES.filter((r) => !r.about.length || r.about.some((a) => !known.has(a))).map((r) => r.id)).toEqual([]);
  expect(TIMES.filter((at) => !ASK_RULES.some((r) => r.at === at))).toEqual([]);
  // Every matter a person can ask about has rules of its own, besides those that speak of every question.
  expect(MATTERS.filter((m) => m.id !== "any" && ASK_RULES.filter((r) => r.about.includes(m.id)).length < 4).map((m) => m.id)).toEqual([]);
});
test("every line is short and plain, and what is grave is marked", () => {
  const list = (bad: (r: (typeof EVERY)[number]) => boolean) => EVERY.filter(bad).map((r) => `${r.id} ${r.says}`);
  expect(list((r) => !/^[A-Z][\x20-\x7e]+\.$/.test(r.says) || r.says.split(" ").length > 30 || /\bnative\b/i.test(r.says))).toEqual([]);
  expect(list((r) => !r.grave && (ills(r) || /\b(dies|die|death|dead|killed|short life|illness|ill|sick|disease|fever|wound|wounded|injured|bitten|poison|prison|bonds|poor|poverty|pain|madness)\b/i.test(r.says) && !/^(No|The question is not|The illness begins to ease|The illness soon|Most of the illness is past|The sick one)/.test(r.says)))).toEqual([]);
  // Nothing on the sex of an unborn child, on caste, or on spells.
  expect(list((r) => /\b(boy or girl|male child|female child|a son is born|a daughter is born|unborn|caste|brahmin|shudra|spell|curse|witch|ghost|spirit)\b/i.test(r.says))).toEqual([]);
});
test("every rule can hold, none throws, and every reason is whole", () => {
  const met = new Map<string, number>(), broken = new Set<string>(), N = 1500;
  for (const q of skies(N, 20270102)) {
    const k = q.k, hear = (id: string, x: { because: string[]; by: Graha[] } | null) => { if (!x) return; met.set(id, (met.get(id) ?? 0) + 1); if (!x.because.length || x.because.some((b) => !b || /undefined|null|NaN|  /.test(b)) || x.by.some((g) => !GRAHAS.includes(g))) broken.add(id); };
    for (const r of RULES) hear(r.id, r.when(k)); for (const r of ASK_RULES) hear(r.id, r.when(q));
  }
  expect([...broken]).toEqual([]);
  expect(EVERY.filter((r) => !met.has(r.id)).map((r) => `${r.id} ${r.says}`)).toEqual([]);
  // For a birth, a line that speaks of nearly everyone says nothing. For a question, the rules of time and of the couple's marks answer always.
  expect(RULES.filter((r) => met.get(r.id)! > 0.7 * N).map((r) => r.id)).toEqual([]);
  expect([...new Set(ASK_RULES.filter((r) => (met.get(r.id) ?? 0) > 0.7 * N).map((r) => r.at))].sort()).toEqual(["13.10", "13.12", "13.15", "13.9", "14.83", "16.19"]);
}, 60_000);
test("a question without a touched sign, a day or Gulika is still answered", () => {
  for (const q of skies(60, 77)) { const k = new Kit(q.k.c); for (const r of ASK_RULES) r.when({ k, arudha: null }); for (const r of RULES) r.when(k); expect(consultQuestion({ k, arudha: null }).length).toBeGreaterThan(5); }
}, 60_000);
test("what is asked about comes first, and other matters stay out", () => {
  for (const q of skies(12, 5)) {
    const all = consultQuestion({ k: q.k, arudha: q.arudha }, "marriage"), own = all.filter((x) => x.rule.about.includes("marriage")); expect(own.length).toBeGreaterThan(0);
    expect(all.slice(0, own.length)).toEqual(own); expect(all.slice(own.length).every((x) => x.rule.about.includes("any"))).toBe(true);
  }
}, 60_000);

test("by hand: where the houses are counted from", () => {
  // 9.31 a journey from the rising sign, 9.33 a home from the touched sign; 9.35 when the two are equal, the touched sign.
  const k = sky("; Vi", "Ar"); expect(countedFrom(asks(k, "Cn", "traveller"))).toBe(0); expect(countedFrom(asks(k, "Cn", "abroad"))).toBe(0); expect(countedFrom(asks(k, "Cn", "home"))).toBe(3); expect(countedFrom(asks(k))).toBe(0);
  // 9.29 the stronger: Jupiter and Venus hold the touched sign and only look past the rising one.
  expect(countedFrom(asks(sky("Ju Ve Ta; Vi", "Ar"), "Ta", "money"))).toBe(1); expect(countedFrom(asks(sky("Ju Ve Ar; Ta", "Ar"), "Cp", "money"))).toBe(0);
});
test("by hand: the moment, the road and the week", () => {
  // 2.16: the fourth lunar day (the Moon 36 to 48 degrees past the Sun) is empty; the fifth is not. 2.18: Magha on a Sunday is the deadly pair, on a Monday it is not.
  expect(told(asks(sky("Su Ar:0, Mo Ta:12; Vi")), "2.16")).toContain("lunar day 4 of the bright half"); expect(told(asks(sky("Su Ar:0, Mo Ta:20; Vi")), "2.16")).not.toContain("lunar day");
  expect(told(asks(sky("Mo Le:5; Vi", "Ar", { weekday: 0 })), "2.18")).toContain("deadly pair"); expect(told(asks(sky("Mo Le:5; Vi", "Ar", { weekday: 1 })), "2.18")).not.toContain("deadly pair");
  // 2.82 the Moon in the eighth from the touched sign; 2.83 Mars there, and with Gulika a wound.
  expect(told(asks(sky("Mo Sc; Vi", "Li"), "Ar"), "2.82")).toContain("Last Monday the asker went without a meal"); expect(told(asks(sky("Mo Li; Vi", "Li"), "Ar"), "2.82")).toBe("");
  expect(told(asks(sky("Ma Sc; Vi", "Li", { gulika: 7 }), "Ar"), "2.83")).toContain("wounded"); const a = told(asks(sky("Ma Sc; Vi", "Li", { gulika: 1 }), "Ar"), "2.83"); expect(a).toContain("had a fall"); expect(a).not.toContain("wounded");
  // 2.94 Ketu in the eighth with Gulika: the foot is badly hurt; 2.93 without him, a stone.
  expect(told(asks(sky("Ke Sc; Vi", "Li", { gulika: 7 }), "Ar"), "2.94")).toContain("badly hurt"); expect(told(asks(sky("Ke Sc; Vi", "Li"), "Ar"), "2.94")).toBe(""); expect(told(asks(sky("Ke Sc; Vi", "Li"), "Ar"), "2.93")).toContain("stone");
});
test("by hand: the rising and the touched sign", () => {
  // 8.20 Gulika rising: illness; in the rising ninth-part too (the first ninth-part of a movable sign is its own): life in danger.
  expect(told(asks(sky("; Vi", "Ge", { gulika: 2 }), null, "health"), "8.20")).toContain("Illness is upon him"); expect(told(asks(sky("; Vi", "Ge", { gulika: 3 }), null, "health"), "8.20")).toBe(""); expect(told(asks(sky("; Vi", "Cn:1", { gulika: 3 }), null, "health"), "8.20")).toContain("Life is in danger");
  // 8.26 the sign the Sun has left looks up, his own looks down, the next to the side.
  const sun = sky("Su Ge; Vi", "Li"); expect(told(asks(sun, "Ta"), "8.26")).toContain("rises and prospers"); expect(told(asks(sun, "Ge"), "8.26")).toContain("wastes away"); expect(told(asks(sun, "Cn"), "8.26")).toBe("");
  // 8.58 the Moon at 15 degrees of Taurus is in the fifth ninth-part, Taurus itself; Venus there brings clothes, and 8.63 counts five months.
  const moon = asks(sky("Mo Ve Ta; Le")); expect(told(moon, "8.58")).toContain("Clothes come"); expect(told(moon, "8.63")).toContain("5 months"); expect(told(asks(sky("Mo Ta, Ve Ge; Le")), "8.58")).toBe("");
  // 8.58 Jupiter in the ninth-part of the Moon: a child. 8.61 Rahu there: illness of the head.
  expect(told(asks(sky("Mo Ta:28, Ju Vi; Cn")), "8.58")).toContain("A child is given"); expect(told(asks(sky("Mo Ta:28, Ra Vi; Cn")), "8.61")).toContain("Illness of the head");
  // 8.13 the strongest of the three lords alone in its root sign: one in the prime of youth; in its fall, one in a faint.
  expect(told(asks(sky("Ma Ar:5; Vi", "Ar"), "Sc"), "8.13")).toContain("prime of youth");
  // 8.23 Mars looks from Virgo at Pisces, the touched sign: lame.
  expect(told(asks(sky("Ma Vi; Ta"), "Pi"), "8.23")).toContain("lame"); expect(told(asks(sky("Ma Ta; Ta"), "Pi"), "8.23")).toBe("");
  // 16.2 far, near, neither. 16.5 the quarter of the rising sign's lord.
  for (const [s, way] of [["Cp", "far from his home"], ["Aq", "near his home"], ["Pi", "neither far"]]) expect(told(asks(sky("; Vi"), s), "16.2")).toContain(way);
  for (const [s, way] of [["Le", "to the east"], ["Cp", "to the west"], ["Ta", "to the south-east"], ["Sc", "to the south,"]]) expect(told(asks(sky("; Vi", s)), "16.5")).toContain(way);
});
test("by hand: the lord of the first, and long life", () => {
  // 9.9 in a friend's sign joy, in a foe's long illness; 9.10 in its fall he is driven out; 9.11 one planet over the first and the eighth, lost in the Sun's light.
  expect(told(asks(sky("Ma Sg, Ju Cp; Le")), "9.9")).toContain("Joy with wife"); expect(told(asks(sky("Ma Me Vi; Le")), "9.9")).toContain("Long illness");
  expect(told(asks(sky("Ma Cn; Le")), "9.10")).toContain("Foes drive him"); expect(told(asks(sky("Ma* Vi; Le")), "9.11")).toContain("rules both the first and the eighth"); expect(told(asks(sky("Ve* Vi; Le", "Ta")), "9.11")).toBe("");
  // 9.12 the lords of the first and the eighth together (Mars rules both for Aries, so Gemini: Mercury and Saturn).
  expect(told(asks(sky("Me Sa Aq; Le", "Ge")), "9.12")).toContain("together"); expect(told(asks(sky("Me Sc, Sa Ar; Le", "Ge")), "9.12")).toBe("");
});
test("by hand: verses read a second time", () => {
  const at = (text: string, v: string, touched: string | null = null, rising = "Ar") => told(asks(sky(text, rising), touched), v);
  // 2.98 the touched sign counts with the fourth and the tenth; 2.99 Rahu has eight feet, the Moon creeps.
  expect(at("Ma Ar; Ge", "2.98", "Ar")).toContain("bad ones"); expect(at("Ma Ta; Ge", "2.98", "Ar")).toBe("");
  expect(at("Ra Cn; Ge", "2.99", "Ar")).toContain("eight-legged"); expect(at("Mo Cn; Ge", "2.99", "Ar")).toContain("a snake"); expect(at("Mo Ta; Ge", "2.99", "Ar")).toBe("");
  // 8.25 the touched sign is the east, the fourth the south; a planet outside the angles shows no tree.
  expect(at("Ma Ar; Ge", "8.25", "Ar")).toMatch(/Thorn trees.*east side/); expect(at("Ve Ta; Ge", "8.25", "Aq")).toMatch(/Coconut palms.*south side/); expect(at("Ve Ta; Ge", "8.25", "Ar")).toBe("");
  // 9.10 lost in the Sun's light: the Sun himself is not the hard company the verse asks for.
  expect(at("Ma* Sa Vi; Le", "9.10")).toContain("maimed"); expect(at("Ma* Su Vi; Le", "9.10")).toBe("");
  // 9.70-71 the Moon's deadly degree in Capricorn is the 25th. 12.50 Saturn and Rahu both in the eighth.
  expect(born(sky("Mo Cp:24.5; Ge"), "9.70")).toContain("25th"); expect(born(sky("Mo Cp:20.5; Ge"), "9.70")).toBe("");
  expect(at("Sa Ra Sc, Su Le; Ge", "12.50")).toContain("falling sickness"); expect(at("Sa Sc, Su Le; Ge", "12.50")).toBe("");
  // 14.109 the middle third of Cancer has a serpent in Brihat Jataka 27.11; the first third has none.
  expect(at("Ma Cp; Ta", "14.109", null, "Cn:15")).toContain("serpent's"); expect(at("Ma Cp; Ta", "14.109", null, "Cn:5")).toBe("");
});
test("by hand: illness", () => {
  // 12.6 above the neck: a movable sign that looks up; between: a fixed one that looks to the side; below the waist: a dual one that looks down.
  expect(told(asks(sky("Su Ta; Vi", "Ar")), "12.6")).toContain("above the neck"); expect(told(asks(sky("Su Cn; Vi", "Le")), "12.6")).toContain("between the neck"); expect(told(asks(sky("Su Pi; Vi", "Pi")), "12.6")).toContain("below the waist"); expect(told(asks(sky("Su Ge; Vi", "Ar")), "12.6")).toBe("");
  // 12.75 Mars in the eighth fever, in the seventh food undigested; the Moon in the sixth foes; Gulika rising with Rahu facing him, poison.
  expect(told(asks(sky("Ma Sc; Ge")), "12.75")).toContain("Fever"); expect(told(asks(sky("Ma Li; Ge")), "12.75")).toContain("does not digest"); expect(told(asks(sky("Mo Vi; Ge")), "12.75")).toContain("Foes trouble him");
  expect(told(asks(sky("Ra Li; Ge", "Ar", { gulika: 0 })), "12.75")).toContain("Poison"); expect(told(asks(sky("Ra Ge; Ge", "Ar", { gulika: 0 })), "12.75")).not.toContain("Poison");
  // 13.7 the sixth lord in the later half of its sign: most is past. 13.9 from Aries to Mercury in Gemini, three months.
  expect(told(asks(sky("Me Ge:20; Le"), null, "health"), "13.7")).toContain("is past"); expect(told(asks(sky("Me Ge:5; Le"), null, "health"), "13.7")).toContain("still to come"); expect(told(asks(sky("Me Ge; Le"), "Ar", "health"), "13.9")).toContain("3 months");
  // 13.8 Jupiter in the sixth by day, Saturn there by night.
  expect(told(asks(sky("Ju Vi; Ge")), "13.8")).toContain("by day"); expect(told(asks(sky("Sa Vi; Ge")), "13.8")).toContain("by night");
  // 13.27 the full Moon rising, seen by Jupiter: soon well.
  expect(told(asks(sky("Su Li, Mo Ar, Ju Le; Ge")), "13.27")).toContain("soon well");
});
test("by hand: what is asked about, and the houses", () => {
  // 14.25 marriage, the seventh from Aries is Libra: Venus and Jupiter there and no hard planet near, it grows; Saturn alone there, it wastes.
  expect(told(asks(sky("Ve Ju Li; Vi"), null, "marriage"), "14.25")).toContain("grows"); expect(told(asks(sky("Sa Li; Vi"), null, "marriage"), "14.25")).toContain("wastes away");
  // 14.27 gentle planets in the second, seventh and twelfth from the matter. For a child, Leo: Mercury in Virgo, Jupiter in Aquarius, Venus in Cancer.
  expect(told(asks(sky("Me Vi, Ju Aq, Ve Cn; Ta"), null, "child"), "14.27")).toContain("Mercury in the 2nd, Jupiter in the 7th, Venus in the 12th"); expect(told(asks(sky("Me Vi, Ju Aq; Ta"), null, "child"), "14.27")).toBe("");
  // 14.45-46 a hard planet in the sixth is bad for the sick; a gentle one there ends foes.
  expect(told(asks(sky("Ma Vi; Ta")), "14.45")).toContain("is bad"); expect(told(asks(sky("Ju Vi; Ta")), "14.46")).toContain("Foes come to an end"); expect(told(asks(sky("Ju Li; Ta")), "14.46")).toBe("");
  for (const [who, at, says] of [["Ju Ar", "14.51", "Ease, victory"], ["Sa Ar", "14.51", "Defeat"], ["Su Ta", "14.52", "speaks harshly"], ["Ju Ge", "14.53", "Brothers and helpers thrive"], ["Sa Cn", "14.54", "No comfort"], ["Ju Le", "14.55", "A child is gained"], ["Ju Li", "14.57", "Marriage, and its joys"], ["Ma Li", "14.57", "journey is hindered"],
    ["Ju Sc", "14.60", "a long life"], ["Sa Sg", "14.61", "the heart hardens"], ["Ju Cp", "14.62", "Work succeeds"], ["Ma Aq", "14.63", "Copper"], ["Ve Aq", "14.63", "Grief ends"], ["Ju Pi", "14.64", "spends on gifts"]]) expect(told(asks(sky(`${who}; Vi`)), at), `${who} ${at}`).toContain(says);
  // 14.58 a strong gentle planet in the seventh: Venus in her own Libra.
  expect(told(asks(sky("Ve Li; Vi")), "14.58")).toContain("A new house"); expect(told(asks(sky("Ve Sc; Vi")), "14.58")).toBe("");
  // 14.92 Mars in the eleventh gives land and gold, in the twelfth and in its fall it takes them.
  expect(told(asks(sky("Ma Aq; Vi")), "14.92")).not.toContain("are lost"); expect(told(asks(sky("Ma Cn; Vi", "Le")), "14.92")).toContain("Land and gold are lost");
});
test("by hand: when it comes", () => {
  // 14.81 the Sun counts half-years. A child from Aries is the Sun's own Leo; at 8 degrees he has reached the third ninth-part.
  expect(told(asks(sky("Su Le:8; Vi"), null, "child"), "14.81")).toContain("3 half-years"); // Mars counts days: the contest's sixth from Gemini is Scorpio.
  expect(told(asks(sky("Ma Ta:2; Vi", "Ge"), null, "contest"), "14.81")).toMatch(/as many days.*1 day/);
  // 14.82 the second ninth-part of Aries is Taurus, ruled by Venus: two fortnights.
  expect(told(asks(sky("; Vi", "Ar:5")), "14.82")).toContain("2 fortnights");
  // 14.85 the lord in the half of the sky that is seen, soon; in the hidden half, late.
  expect(told(asks(sky("Su Sg; Vi"), null, "child"), "14.85")).toContain("It comes soon"); expect(told(asks(sky("Su Cn; Vi"), null, "child"), "14.85")).toContain("It comes late");
});
test("by hand: bonds, a wish hidden or open, and things met", () => {
  // 14.107 from Sagittarius the fifth and ninth, Aries and Leo, are hard planets' signs: Mars and the Sun there. 14.113 Saturn in a movable, fixed, dual sign.
  expect(told(asks(sky("Ma Ar, Su Le; Ge", "Sg")), "14.107")).toContain("is held"); expect(told(asks(sky("Ma Ta; Ta", "Sg")), "14.107")).toBe("");
  for (const [s, says] of [["Cp", "soon free"], ["Aq", "for long"], ["Pi", "a middling time"]]) expect(told(asks(sky(`Sa ${s}; Vi`)), "14.113")).toContain(says);
  // 14.111 the third third of Cancer rises, with Saturn and the Moon looking at it.
  expect(told(asks(sky("Mo Sa Cp; Ge", "Cn:25")), "14.111")).toContain("Prison"); expect(told(asks(sky("Mo Sa Cp; Ge", "Cn:5")), "14.111")).toBe("");
  // 14.120 the seventh lord hidden (houses 1 to 6) or seen.
  expect(told(asks(sky("Ve Ge; Vi")), "14.120")).toContain("kept hidden"); expect(told(asks(sky("Ve Sg; Vi")), "14.120")).toContain("open to all");
  // 16.6 an exalted planet in the first or seventh from the touched sign gives its own wealth.
  expect(told(asks(sky("Ve Pi; Le"), "Pi"), "16.6")).toContain("silver"); expect(told(asks(sky("Ve Pi; Le"), "Ar"), "16.6")).toBe("");
  // 16.14 all the gentle planets in angles: hidden wealth. 16.38 the Sun in the first and Venus in the second, gold comes.
  expect(told(asks(sky("Ju Ar, Ve Cn, Me Li, Mo Cp; Vi")), "16.14")).toContain("hidden wealth"); expect(told(asks(sky("Su Ar, Ve Ta; Vi")), "16.38")).toContain("Gold comes"); expect(told(asks(sky("Ve Ar, Su Pi; Vi")), "16.38")).toContain("Gold is lost");
  // 16.55-59 who is with Gulika.
  for (const [g, at, says] of [["Su", "16.55", "ruler is angry"], ["Mo", "16.55", "quarrel in the house"], ["Me", "16.56", "New pots"], ["Ra", "16.59", "snake"]]) { expect(told(asks(sky(`${g} Cn; Ta`, "Ar", { gulika: 3 })), at)).toContain(says); expect(told(asks(sky(`${g} Cn; Ta`, "Ar", { gulika: 4 })), at)).not.toContain(says); }
});
test("by hand: births", () => {
  // 9.60 for Cancer the eighth lord is Saturn, a foe of the Moon; 9.64 the Moon with Jupiter; 9.63 Jupiter rising.
  expect(born(sky("Mo Ar; Vi", "Cn"), "9.60")).toMatch(/neither friend nor foe to Moon|foe of Moon/); expect(born(sky("Mo Ju Ge; Vi"), "9.64")).toContain("joined by Jupiter"); expect(born(sky("Mo Ge; Vi"), "9.64")).not.toContain("Jupiter"); expect(born(sky("Ju Ar; Vi"), "9.63")).toContain("Jupiter in Aries, house 1");
  // 10.5 from Ashwini the third star is Krittika (the Sun), the fifth Mrigashira (Mars), the seventh Punarvasu (Jupiter).
  const five = born(sky("Mo Ar:3; Vi"), "10.5"); for (const g of ["Sun rules the 3rd", "Mars rules the 5th", "Jupiter rules the 7th"]) expect(five).toContain(g); expect(five.split(" | ").length).toBe(3);
  // 10.7 fallen or lost in the Sun's light. 11.1 in the eighth, 11.8 with Saturn, 11.5 the limb of the eighth sign, 11.34 its kind.
  expect(born(sky("Ma Cn, Ve* Ge; Le"), "10.7")).toMatch(/Mars in Cancer.*Venus in Gemini/); expect(born(sky("Ma Sc; Vi"), "11.1")).toContain("by a weapon"); expect(born(sky("Sa Mo Ge; Vi"), "11.8")).toContain("in the blood");
  expect(born(sky("; Vi", "Ar"), "11.5")).toContain("private parts"); expect(born(sky("; Vi", "Ar"), "11.34")).toContain("in his own country"); expect(born(sky("; Vi", "Ta"), "11.34")).toContain("on the road");
  // 14.67-70 Gulika by house. 14.73-74 Dhuma, 133 degrees 20 minutes past the Sun: from 15 Aries to 28 Leo, the fifth; 14.76-79 Upaketu, a sign short of the Sun.
  for (const [h, at, says] of [[1, "14.67", "marked by wounds"], [3, "14.67", "bold"], [5, "14.68", "no children"], [8, "14.69", "Sharp of wit"], [10, "14.70", "service"], [11, "14.70", "rich"]] as const) expect(born(sky("; Vi", "Ar", { gulika: h - 1 }), at)).toContain(says);
  expect(born(sky("Su Ar; Vi"), "14.73")).toContain("Dhuma, a point made from the Sun's place, is in Leo, house 5"); expect(told(asks(sky("Su Ar; Vi")), "14.73")).toContain("Quick to anger");
  const tail = RULES.flatMap((r) => { const x = r.when(sky("Su Ta; Vi")); return x?.because[0].startsWith("Upaketu") ? [x.because[0]] : []; }); expect(tail.length).toBeGreaterThan(0); for (const t of tail) expect(t).toContain("in Aries, house 1");
  // 14.39-40 the lord strong and well placed, weak and ill placed: Mars for Aries at home in the first, and fallen in the fourth is poor but enjoyed.
  expect(born(sky("Ma Ar; Vi"), "14.39")).toContain("Health, fame and success: had in full"); expect(born(sky("Ma Cn; Le"), "14.40")).toContain("Health, fame and success: weak or flawed, but enjoyed");
  // 16.66 the ninth lord in the eleventh, from the ascendant and from the Moon.
  expect(born(sky("Ju Aq, Mo Ar; Vi"), "16.66")).toContain("with love"); expect(born(sky("Ju Cp, Mo Ar; Vi"), "16.66")).not.toContain("with love");
});
test("by hand: the gods the planets stand for (15.3-7)", () => {
  const k = sky("Su Ge:5, Ma Ar, Me Le:5, Sa Cp; Pi"); expect(deityOf(k, "Su").name).toBe("Skanda"); expect(deityOf(sky("Su Ar; Pi"), "Su").name).toBe("Shiva"); expect(deityOf(k, "Ma").name).toContain("Bhairava"); expect(deityOf(k, "Me").name).toContain("Krishna"); expect(deityOf(k, "Ju").name).toContain("Vishnu"); expect(deityOf(k, "Sa")).toEqual({ at: "15.7", name: "Shasta" }); expect(deityOf(k, "Ra").name).toContain("serpent");
});
