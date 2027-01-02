/** Manasagari: births with and without measured strength, skies made for the rarest, and by hand against the verses. */
import { beforeAll, expect, test } from "vitest";
import { eph } from "./load.ts";
import { jdFromMs } from "../src/time.ts";
import { makeChart, type Chart } from "../src/chart.ts";
import { dignity, GRAHAS, houseFrom, type Graha } from "../src/zodiac.ts";
import { Kit } from "../src/books/kit.ts";
import { moreOf } from "../src/books/more.ts";
import { dayFacts } from "../src/depth.ts";
import { RULES } from "../src/books/mansagari.ts";

const SIGN = ["Ar", "Ta", "Ge", "Cn", "Le", "Vi", "Li", "Sc", "Sg", "Cp", "Aq", "Pi"];
/** "Ar; Su Le 5, Mo Cn; Pi": Aries rises at 15 degrees, the Sun at 5 Leo, the Moon at 15 Cancer, and all others in the last sign given. */
function sky(text: string): Kit {
  const [asc, put, rest] = text.split(";").map((x) => x.trim()), [a, at] = asc.split(" "), base = SIGN.indexOf(rest ?? "Ta") * 30 + 15, lon = Object.fromEntries(GRAHAS.map((g) => [g, base])) as Record<Graha, number>;
  for (const x of put.split(",")) { const w = x.trim().split(" "), deg = /^\d/.test(w[w.length - 1]) ? +w.pop()! : 15, s = SIGN.indexOf(w.pop()!); for (const g of w) lon[g as Graha] = s * 30 + deg; }
  const A = SIGN.indexOf(a), signs = Object.fromEntries(GRAHAS.map((g) => [g, Math.floor(lon[g] / 30)])) as Record<Graha, number>;
  const p = Object.fromEntries(GRAHAS.map((g) => [g, { id: g, lon: lon[g], deg: lon[g] % 30, sign: signs[g], house: houseFrom(signs[g], A), retro: false, combust: false, dignity: dignity(g, signs[g], lon[g] % 30, signs) }]));
  return new Kit({ asc: A * 30 + +(at ?? 15), ascSign: A, p, signs, mc: lon.Su + 5, ayan: 24, settings: { lagna: "ascendant" } } as unknown as Chart);
}
/** What a verse says of a chart; "5.1.7 Su Sa" asks only for Saturn's part of the Sun's period. */
const said = (k: Kit, text: string) => { const [at, ...lords] = text.split(" "); return RULES.filter((r) => r.at === at && (!lords.length || r.lords?.join(" ") === lords.join(" ")) && r.when(k)).map((r) => r.says).join(" "); };
/** Too rare for the births below: four or more planets in one sign, or four or more things at once. All were met among 90,000 births. */
const RARE = new Set("2.12.2 2.12.3 2.12.4 2.12.15 2.12.21 2.12.23 2.12.24 2.12.25 2.12.26 2.12.28 2.12.30 2.13.4 2.13.6 2.13.8 2.13.9 2.13.10 2.13.12 2.13.16 2.13.18 2.13.20 2.14.1 2.14.3 2.14.5 2.14.6 2.15.1 4.10.3 4.14.1 4.14.2 4.14.4 4.14.8 4.14.9 4.14.10b 4.15.9 4.15.10 4.15.11 4.15.12 4.15.13 4.15.15 4.15.18 4.15.58 4.15.61 4.16.16 4.16.26 4.16.28 4.16.44 4.16.49 4.16.54 4.16.58 4.16.59 4.16.61 4.16.64 4.16.69 4.16.72 4.16.73 4.16.86 4.16.88 4.16.89 4.16.91 4.16.93 4.16.95 4.16.99 4.17.78 4.19.6 4.19.7 4.19.8 4.20.8 4.23.2 4.23.8 4.26.21 4.26.23".split(" ").map((x) => `mansagari.${x}`));
/** Not met even there: a sky made for each. */
const MADE: [string, string][] = ([
  ["2.13.5", "Ar; Su Mo Ma Ju Sa Ar; Ge"], ["2.13.14", "Ar; Su Ma Ju Ve Sa Ar; Ta"], ["2.13.17", "Ar; Mo Ma Me Ju Sa Ar; Pi"], ["2.13.21", "Ar; Ma Me Ju Ve Sa Ar; Pi"],
  ["2.14.2", "Ar; Su Mo Ma Me Ju Sa Ar; Ta"], ["2.14.4", "Ar; Su Mo Ma Ju Ve Sa Ar; Ta"], ["2.14.7", "Ar; Mo Ma Me Ju Ve Sa Ar; Ta"],
  ["4.14.11", "Ar; Su Ar, Mo Cn, Ju Sg, Ve Cp; Ge"], ["4.15.16", "Ar; Su Me Ta, Ve Cn, Ma Vi, Ju Sc, Sa Cp, Mo Pi; Ge"], ["4.15.35", "Ar; Su Mo Ma Me Ve Ar; Li"], ["4.15.37", "Ar; Ju Ar, Ve Cn 28, Me Li 2, Ma Cp; Vi"], ["4.15.63", "Ar; Ma Ar, Sa Aq, Su Ra Li; Ge"],
  ["4.16.30", "Ar; Ju Ta, Mo Ge, Ma Cp, Sa Le, Me Su Vi, Ve Li; Aq"], ["4.16.33", "Ar; Ve Ma Sg, Ju Pi, Me Li, Sa Ar, Mo Sc; Sg"], ["4.16.35", "Ar; Ve Me Pi, Ra Ta, Su Ar, Ma Ge; Sc"], ["4.16.47", "Ar; Ve Ju Mo Ma Su Sa Cn; Le"],
  ["4.16.55", "Cp; Ju Le, Ve Vi, Sa Ge, Ma Ar; Vi"], ["4.16.56", "Ar; Sa Mo Vi, Ju Le, Ra Aq, Ma Cp; Le"], ["4.16.57", "Ar; Ve Sg, Ju Cp, Su Aq, Ma Pi; Aq"], ["4.16.77", "Cn; Ju Mo Cn, Ve Li, Su Me Vi, Ma Sg, Sa Ta; Ge"],
  ["4.16.46", "Ar; Me Ve Ju Sa Ra Su Cn; Cp"],
] as const).map(([id, text]) => [`mansagari.${id}`, text]);
/** A period's result when no condition is set: it holds for every chart. */
const ALWAYS = /^mansagari\.5\.(\d\.\d+|10\.2|1[1-9]\.\d+[a-i])$/;
const HAND: [at: string, sky: string, yes: RegExp, no?: RegExp][] = [
  // Put right by a second reader: results that had been turned round, and who or what the verse names.
  ["2.7.2", "Ar; Sa Ta; Ge", /has money/, /no money/], ["2.10.3", "Ar; Su Me Ar; Ta", /money that stays/], ["4.16.12", "Ar; Sa Cp, Ma Ar; Ta", /./], ["4.16.12", "Ar; Ma Cp, Sa Ar; Ta", /^$/], ["3.1.5", "Ar; Ma Cn; Ta", /eats little/],
  // From the Moon: Jupiter in the 1st; the Sun in the 4th.
  ["1.4.1", "Ar; Mo Ju Le; Ta", /never poor/], ["1.4.1", "Ar; Mo Le, Ju Vi; Ta", /^$/], ["1.1.4", "Ar; Mo Ar, Su Cn; Ge", /mother's life/],
  // The Moon at 1 and at 29 Aries: the first quarter and the ninth.
  ["1.8.1", "Ar; Mo Ar 1; Ge", /like a ruler/, /marks/], ["1.8.1", "Ar; Mo Ar 29; Ge", /marks/, /like a ruler/],
  // In houses; two alone together, and the same two with a third.
  ["2.5.9", "Ar; Ju Sg; Ta", /rich as a ruler/], ["2.10.1", "Ar; Su Mo Le; Ta", /Led by the partner/], ["2.10.1", "Ar; Su Mo Ma Le; Ta", /^$/],
  // Lords: that of the 1st in the 2nd, and of the 2nd in the 1st.
  ["3.1.3", "Ar; Ma Ta; Le", /Long life.*Rich/], ["3.2.1", "Ar; Ve Ar; Le", /busy in trade/],
  ["3.13.1", "Ar; Su Li; Le", /Thick hands/], ["3.14.1", "Ar; Su Ar; Le", /skilled, fair/], ["3.14.1", "Ar; Su Ta; Le", /^$/], ["3.19.1", "Ar; Su Ar; Le", /blood and bile/],
  // Signs on houses, and the parts of signs: the Sun's half, Jupiter's ninth, Jupiter's and Mercury's thirtieth.
  ["3.32.3", "Ta; Mo Ar; Le", /many horses/], ["3.32.3", "Ar; Mo Ar; Le", /^$/], ["3.42.4", "Le; Mo Ar; Le", /sacred rites/],
  ["3.43.3", "Ar 5; Mo Ar; Le", /enjoys what he earns/], ["3.43.3", "Ar 20; Mo Ar; Le", /^$/], ["3.46.1", "Ar; Mo Ar 28; Le", /love of guests/], ["3.48.2", "Ar; Su Ar 12; Le", /^Kind/], ["3.48.2", "Ar; Su Ar 20; Le", /poetry/],
  // Mars exalted in an angle; Mars in the 12th from the Moon; the Moon with nothing beside it, and then with a planet on each side.
  ["4.1.1", "Ar; Ma Cp; Le", /^Bold and strong/], ["4.1.1", "Ar; Ma Aq; Le", /^$/], ["4.8.1", "Ar; Mo Ta, Ma Ar; Le", /own master/],
  ["4.10.1", "Ar; Mo Ta; Vi", /never free of sorrow/], ["4.10.1", "Ar; Mo Ta, Ju Ge; Vi", /^$/], ["4.10.2", "Ar; Mo Ta, Ju Ge, Ve Ar; Vi", /^Always with pleasures/],
  ["4.16.40", "Ar; Ju Ve Mo Pi; Le", /partner with many children/], ["4.14.12", "Ar; Ve Aq, Ma Ar, Ju Pi; Le", /conquers/],
  // Periods: in their place in the nine, and the foe of the ascendant's lord.
  ["5.9.7 Ve Ju", "Ar; Su Ar; Le", /Grain, gems and land/], ["5.1.1 Su", "Ar; Su Ar; Le", /life abroad/], ["5.8.10 Ke Me", "Ar; Su Ar; Le", /no trouble at all/],
  // The third level, whoever rules the main period; each list starts from the sub-period's own part.
  ["5.11.3 Ju Su Mo", "Ar; Su Ar; Le", /belly and skin/], ["5.11.7 Ju Su Me", "Ar; Su Ar; Le", /kin who come to visit/], ["5.15.5 Sa Ju Ve", "Ar; Su Ar; Le", /^Gold, clothes/], ["5.19.9 Me Ve Ke", "Ar; Su Ar; Le", /^Wandering/],
  ["5.10.4 Su Ve", "Le; Su Ar; Le", /danger to life/], ["5.10.4 Su Ve", "Ar; Su Ar; Le", /^$/], ["5.10.4 Su Ju", "Le; Su Ar; Le", /^$/],
];
const kits: Kit[] = [], BIRTHS = 2500;
beforeAll(async () => {
  const from = Date.UTC(1900, 0, 1), to = Date.UTC(2040, 0, 1);
  await eph.cover(jdFromMs(from) - 3, jdFromMs(to) + 3); await eph.coverSlow();
  let s = 777; const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647);
  for (let i = 0; i < BIRTHS; i++) kits.push(new Kit(makeChart(eph, from + rnd() * (to - from), 8 + rnd() * 27, 69 + rnd() * 27), { gulika: Math.floor(rnd() * 12) }));
}, 120_000);

test("every rule names a verse, has its own id, and speaks plainly", () => {
  expect(RULES.filter((r) => !/^\d{1,2}\.(\d{1,2}\.)?\d{1,3}$/.test(r.at) || !r.id.startsWith(`mansagari.${r.at}`)).map((r) => r.id)).toEqual([]);
  expect(new Set(RULES.map((r) => r.id)).size).toBe(RULES.length);
  expect(RULES.filter((r) => !/^[A-Z][\x20-\x7e]+\.$/.test(r.says) || / {2}|undefined|null|\bnative\b/.test(r.says) || r.says.split(/\s+/).length > 32 || !r.topics.length).map((r) => `${r.id} ${r.says}`)).toEqual([]);
  expect(RULES.filter((r) => !r.grave && /\b(death|dies|sick|sickly|unwell|illness|leprosy|blind|prison|jail|prostitutes?|thief|steals|others' partners?|lives? long|short life)\b/i.test(r.says.replace(/free of illness|illness (and \w+ \w+ leave|ends|leaves?)|without others' partners|turns away from others' partners/gi, ""))).map((r) => `${r.id} ${r.says}`)).toEqual([]);
  expect(RULES.filter((r) => (r.kind === "period") !== !!r.lords).map((r) => r.id)).toEqual([]);
});
test("over 2,500 births nothing fails, facts are always given, every rule is met, and none speaks of nearly everyone", () => {
  const seen = new Map<string, number>();
  for (const k of kits) for (const r of RULES) { const y = r.when(k); if (y) { if (!y.because.length || !y.by.length || y.because.some((b) => !b || /undefined|NaN|null/.test(b))) throw new Error(`${r.id}: ${y.because}`); seen.set(r.id, (seen.get(r.id) ?? 0) + 1); } }
  expect(RULES.filter((r) => !seen.has(r.id) && !RARE.has(r.id) && !MADE.some(([id]) => id === r.id)).map((r) => r.id)).toEqual([]);
  expect([...seen].filter(([id, n]) => n > BIRTHS * 0.72 && !ALWAYS.test(id)).map(([id, n]) => `${id} ${n}`)).toEqual([]);
}, 120_000);
test("the rarest hold in the skies made for them", () => {
  expect(MADE.filter(([id, text]) => !RULES.find((r) => r.id === id)!.when(sky(text))).map(([id]) => id)).toEqual([]);
});
test("nothing fails on 300 births with measured strength", () => {
  let told = 0;
  for (const k of kits.slice(0, 300)) { const m = new Kit(k.c, moreOf(eph, k.c, dayFacts(eph, k.c, 19800), 19800)); for (const r of RULES) if (r.when(m)) told++; }
  expect(told).toBeGreaterThan(30_000);
}, 60_000);
test("by hand, against the verses", () => {
  for (const [at, text, yes, no] of HAND) { const s = said(sky(text), at); expect(s, `${at} in ${text}`).toMatch(yes); if (no) expect(s, `${at} in ${text}`).not.toMatch(no); }
});
