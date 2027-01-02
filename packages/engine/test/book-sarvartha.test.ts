/** Sarvartha Chintamani: births with and without measured strength, skies made for the rarest, and by hand against the verses. */
import { beforeAll, expect, test } from "vitest";
import { eph } from "./load.ts";
import { jdFromMs } from "../src/time.ts";
import { makeChart, type Chart } from "../src/chart.ts";
import { dignity, GRAHAS, houseFrom, type Graha } from "../src/zodiac.ts";
import { Kit } from "../src/books/kit.ts";
import { moreOf } from "../src/books/more.ts";
import { dayFacts } from "../src/depth.ts";
import { RULES } from "../src/books/sarvartha.ts";

const SIGN = ["Ar", "Ta", "Ge", "Cn", "Le", "Vi", "Li", "Sc", "Sg", "Cp", "Aq", "Pi"];
/** "Ar; Su Le 5, Mo Cn; Pi": Aries rises at 15 degrees, the Sun at 5 Leo, the Moon at 15 Cancer, and all others in the last sign given. Gulika's sign and the weekday are given apart. */
function sky(text: string, combust: Graha[] = [], more: Kit["more"] = {}): Kit {
  const [asc, put, rest] = text.split(";").map((x) => x.trim()), [a, at] = asc.split(" "), base = SIGN.indexOf(rest ?? "Ta") * 30 + 15, lon = Object.fromEntries(GRAHAS.map((g) => [g, base])) as Record<Graha, number>;
  for (const x of put.split(",")) { const w = x.trim().split(" "), deg = /^\d/.test(w[w.length - 1]) ? +w.pop()! : 15, s = SIGN.indexOf(w.pop()!); for (const g of w) lon[g as Graha] = s * 30 + deg; }
  const A = SIGN.indexOf(a), signs = Object.fromEntries(GRAHAS.map((g) => [g, Math.floor(lon[g] / 30)])) as Record<Graha, number>;
  const p = Object.fromEntries(GRAHAS.map((g) => [g, { id: g, lon: lon[g], deg: lon[g] % 30, sign: signs[g], house: houseFrom(signs[g], A), retro: false, combust: combust.includes(g), dignity: dignity(g, signs[g], lon[g] % 30, signs) }]));
  return new Kit({ asc: A * 30 + +(at ?? 15), ascSign: A, p, signs, mc: lon.Su + 5, ayan: 24, settings: { lagna: "ascendant" } } as unknown as Chart, more);
}
/** What a verse says of a chart; "16.3.16 Su Sa" asks only for Saturn's part of the Sun's period. */
const said = (k: Kit, text: string) => { const [at, ...lords] = text.split(" "); return RULES.filter((r) => r.at === at && (!lords.length || r.lords?.join(" ") === lords.join(" ")) && r.when(k)).map((r) => r.says).join(" "); };
/** Too rare for the births below: each asks for four or more things at once. All were met among 90,000 births. */
const RARE = new Set("2.96 2.101 2.108a 2.108b 3.24 3.45 4.155 5.28 7.9 9.1b 9.11 10.35a 10.35b 12.5a 12.16a 12.16b 12.20a 12.20b 12.36a 12.36b 12.44a 12.44b 12.45 12.50a 12.50b 12.50c 12.50d 16.3.9ba".split(" ").map((x) => `sarvartha.${x}`));
/** Not met in the births below, and some not even there: a sky made for each. */
const MADE: [id: string, sky: string, combust?: Graha[], more?: Kit["more"]][] = [
  ["sarvartha.5.21", "Ar 13; Su Ar 2.7, Mo Ge 6.7, Ma Cp 7.4, Me Ar 13.5, Ju Cn 28.2, Ve Ta 18.4, Sa Ra Sc, Ke Ta; Ar"],
  ["sarvartha.9.1a", "Ar; Su Ar 10, Mo Ta 3, Ma Cp 28, Ju Cn 5, Ve Pi 27, Sa Li 20, Me Ar; Ge"],
  ["sarvartha.9.2.9a", "Ar; Su Sc, Mo Vi, Ma Ta, Sa Pi; Ge"],
  ["sarvartha.3.4b", "Le; Su Le 12, Mo Le 24, Ma Ta 8, Me Le 24, Ju Sg 19, Ve Cn 7, Sa Sc 4, Ra Li 28; Ar"],
  ["sarvartha.3.4a", "Le; Su Le 22, Mo Le 27, Ma Ta 17, Me Le 14, Ju Ge 3, Ve Le 16, Sa Aq 20, Ra Le 2; Aq"],
  ["sarvartha.3.39", "Li; Su Ta 21, Mo Sg 9, Ma Sc 1, Me Ge 1.6, Ju Ta 21, Ve Ta 9, Sa Ge 7, Ra Cn 14; Cp"],
  ["sarvartha.3.102", "Sg; Su Aq 10, Mo Vi 6, Ma Vi 28, Me Pi 1, Ju Ge 21, Ve Sg 26, Sa Li 9, Ra Aq 7; Le"],
  ["sarvartha.3.137", "Sg; Su Cp 12, Mo Cn 23, Ma Vi 19, Me Aq 1, Ju Cp 28, Ve Cp 19, Sa Ta 27, Ra Ta 8; Sc"],
  ["sarvartha.3.142", "Cn; Su Aq 1, Mo Cp 5, Ma Li 26, Me Aq 28, Ju Ta 15, Ve Aq 6, Sa Aq 27, Ra Ar 18; Li"],
  ["sarvartha.4.114", "Ar; Su Cn 1, Mo Le 14, Ma Ta 20, Me Cn 16, Ju Le 15, Ve Ge 11, Sa Le 9, Ra Le 17; Aq"],
  ["sarvartha.5.2.18", "Pi; Su Cp 3, Mo Vi 13, Ma Vi 22, Me Sg 8, Ju Ta 2, Ve Sg 18, Sa Pi 17, Ra Vi 21; Pi"],
  ["sarvartha.5.2.36b", "Aq; Su Cn 13, Mo Cn 13, Ma Cn 16, Me Le 2, Ju Le 25, Ve Cn 9, Sa Ge 23, Ra Vi 3; Pi"],
  ["sarvartha.5.2.38", "Ar; Su Pi 3, Mo Sg 11, Ma Vi 23, Me Aq 14, Ju Li 18, Ve Aq 19, Sa Vi 10, Ra Pi 10; Vi"],
  ["sarvartha.5.2.39", "Sg; Su Sc 7, Mo Cn 9, Ma Aq 7, Me Sc 25, Ju Le 1, Ve Vi 25, Sa Ta 3, Ra Sc 12; Ta", [], { gulika: 1 }],
  ["sarvartha.5.2.45", "Li; Su Pi 13, Mo Aq 5, Ma Cn 25, Me Ar 7, Ju Li 5, Ve Pi 1, Sa Sc 6, Ra Li 23; Ar"],
  ["sarvartha.5.2.51", "Ta; Su Ge 1, Mo Ta 22, Ma Ta 1, Me Ge 15, Ju Ta 1, Ve Ta 22, Sa Sc 21, Ra Sc 2; Ta"],
  ["sarvartha.5.2.56", "Pi; Su Le 17, Mo Sg 2, Ma Le 16, Me Le 20, Ju Cn 19, Ve Le 4, Sa Le 1, Ra Ta 18; Sc"],
  ["sarvartha.7.2.29", "Ge; Su Sg 12, Mo Ar 9, Ma Aq 3, Me Sg 14, Ju Sc 16, Ve Sg 17, Sa Cn 3, Ra Ta 23; Sc"],
  ["sarvartha.7.14", "Ta; Su Sc 24, Mo Sg 14, Ma Vi 12, Me Sc 5, Ju Vi 27, Ve Sc 3, Sa Cp 4, Ra Le 9; Aq"],
  ["sarvartha.7.44c", "Li; Su Ar 5, Mo Cp 19, Ma Ar 14, Me Pi 9, Ju Aq 20, Ve Ar 9, Sa Ar 8, Ra Cn 8; Cp"],
  ["sarvartha.8.4.23a", "Le; Su Cp 28, Mo Cn 18.9, Ma Ge 10, Me Cp 16, Ju Cn 28.3, Ve Cp 19.6, Sa Sc 22, Ra Pi 21; Vi"],
  ["sarvartha.9.2.12a", "Sc; Su Sc 28, Mo Sc 13, Ma Vi 1, Me Sg 20, Ju Aq 3, Ve Sc 7, Sa Aq 14, Ra Cn 20; Cp", [], { weekday: 6 }],
  ["sarvartha.9.2.19", "Sc; Su Ge 9, Mo Sc 17, Ma Ge 25, Me Ge 21, Ju Ta 18, Ve Ta 22, Sa Ge 26, Ra Cn 17; Cp"],
  ["sarvartha.9.3b", "Le; Su Le 20, Mo Ta 21, Ma Sc 3, Me Vi 2, Ju Pi 12, Ve Li 5, Sa Li 12, Ra Cp 25; Cn"],
  ["sarvartha.9.3a", "Ta; Su Ar 19, Mo Ta 11, Ma Cp 25, Me Pi 28, Ju Cn 4, Ve Pi 19, Sa Li 23, Ra Cp 12; Cn"],
  ["sarvartha.9.31", "Cn; Su Le 16, Mo Li 5, Ma Sc 15, Me Vi 9, Ju Sg 26, Ve Cn 26, Sa Sg 26, Ra Sc 26; Ta"],
  ["sarvartha.9.37", "Pi; Su Cp 9, Mo Sc 6, Ma Cn 15, Me Aq 6, Ju Sc 13, Ve Aq 12, Sa Cp 28, Ra Sg 20; Ge"],
  ["sarvartha.10.37", "Vi; Su Li 18, Mo Li 16, Ma Cp 12, Me Li 18, Ju Ar 12, Ve Vi 8, Sa Aq 26, Ra Pi 20; Vi"],
  ["sarvartha.10.43", "Sg; Su Sc 15, Mo Sc 10, Ma Sg 27, Me Li 27, Ju Li 1, Ve Sg 23, Sa Cp 27, Ra Cn 21; Cp", [], { weekday: 2 }],
  ["sarvartha.10.64", "Sg; Su Sg 16, Mo Sg 7, Ma Pi 20, Me Sc 24, Ju Cp 24, Ve Sc 14, Sa Sg 20, Ra Ge 21; Sg"],
  ["sarvartha.11.12a", "Vi; Su Le 20, Mo Sc 19, Ma Le 19, Me Vi 9, Ju Aq 2, Ve Le 22, Sa Sc 3, Ra Ar 23; Li"],
  ["sarvartha.11.13", "Ta; Su Ar 7, Mo Li 1, Ma Cn 2, Me Ar 28, Ju Ar 27, Ve Ar 19, Sa Cp 24, Ra Li 25; Ar"],
  ["sarvartha.12.13a", "Sg; Su Le 16, Mo Ar 10, Ma Cn 28, Me Vi 13, Ju Sg 8, Ve Vi 14, Sa Sc 12, Ra Cn 15; Cp"],
  ["sarvartha.12.17a", "Ta; Su Ge 18, Mo Sc 2, Ma Vi 22, Me Ta 27, Ju Vi 28, Ve Ta 17, Sa Aq 12, Ra Ta 2; Sc"],
  ["sarvartha.12.17b", "Cp; Su Aq 17, Mo Cn 6, Ma Aq 12, Me Cp 27, Ju Ta 23, Ve Cp 19, Sa Li 23, Ra Vi 6; Pi"],
  ["sarvartha.12.21a", "Cp; Su Cp 21, Mo Sg 16, Ma Le 2, Me Cp 8, Ju Cp 16, Ve Aq 11, Sa Pi 22, Ra Ta 23; Sc"],
  ["sarvartha.12.21b", "Sg; Su Sg 17, Mo Sc 5, Ma Vi 10, Me Sg 15, Ju Sg 14, Ve Sg 13, Sa Pi 15, Ra Sc 22; Ta"],
  ["sarvartha.12.22a", "Cn; Su Cp 15, Mo Cn 26, Ma Vi 28, Me Aq 2, Ju Li 14, Ve Cp 27, Sa Ar 25, Ra Ge 22; Sg"],
  ["sarvartha.12.22b", "Cn; Su Cp 1, Mo Cn 12, Ma Ar 13, Me Cp 10, Ju Aq 9, Ve Cp 20, Sa Ar 13, Ra Ar 12; Li"],
  ["sarvartha.12.25", "Li; Su Ar 5, Mo Ta 21, Ma Aq 7, Me Ar 23, Ju Cp 1, Ve Pi 24, Sa Ar 18, Ra Cn 19; Cp"],
  ["sarvartha.12.34", "Ar; Su Cp 14, Mo Cn 22, Ma Aq 3, Me Cp 28, Ju Cn 20, Ve Cp 18, Sa Cp 1, Ra Cn 11; Cp"],
  ["sarvartha.12.43b", "Ta; Su Sc 1, Mo Aq 21, Ma Cp 7, Me Sc 2, Ju Cn 18, Ve Sc 25, Sa Ta 2, Ra Le 8; Aq"],
];
/** What the text says of every chart: how a period opens, turns and ends, and how rough and gentle sub-periods run. */
const ALWAYS = /^sarvartha\.(2\.22|13\.2\.25|13\.3\.27|14\.33|14\.34|14\.2\.34|15\.30|15\.3\.35|16\.5|16\.28|16\.2\.1|16\.2\.16|16\.3\.2[6789])[a-z]*$/;
const HAND: [at: string, sky: string, yes: RegExp, no?: RegExp][] = [
  ["3.9", "Li; Su Ma Ar; Ge", /heat, bile and phlegm/], ["3.9", "Li; Su Ar, Ma Le; Ge", /^$/],
  ["3.120", "Ar; Ve Me Ar, Sa Ma Pi; Le", /^The ears/], ["3.120", "Ar; Ve Me Ar, Sa Pi; Le", /^$/],
  ["5.2.20", "Ar; Sa Ar, Su Ra Mo Ta 10; Vi", /cut with a weapon/], ["5.2.20", "Ar; Sa Ar, Su Ra Mo Ta 10, Ju Li; Vi", /^$/],
  ["6.10", "Ar; Mo Li 5, Ra Su Li; Ge", /others' partners/], ["6.10", "Ar; Mo Li, Su Pi; Ge", /^$/],
  ["7.2.30", "Ar; Ju Me Le 21; Ta", /brother's money/], ["7.2.30", "Ar; Ju Le, Me Vi; Ta", /^$/],
  ["9.12", "Ar; Ju Me Le; Ta", /obey/], ["9.12", "Ar; Ju Le, Me Vi; Ta", /^$/],
  ["9.2.33", "Ar; Mo Pi, Sa Le, Su Li; Ge", /eyes/], ["9.2.33", "Ar; Mo Pi, Sa Ta, Su Li; Ge", /^$/],
  ["12.10", "Ar; Mo Le, Su Ra Sc, Ke Ta, Ma Sa Vi; Ge", /45/], ["12.10", "Ar; Mo Le, Su Ra Sc, Ke Ta, Ma Sa Li; Ge", /^$/],
  ["12.40", "Ar; Su Ma Ar, Ju Cn; Ge", /hundred/], ["12.40", "Ar; Su Ma Ta, Ju Cn; Ge", /^$/],
  ["13.2.31", "Ar; Su Cn; Le", /a fall from position/], ["13.2.33", "Ar; Su Cp; Le", /^Rank and money, courage/],
  ["13.3.6", "Ar; Mo Ta 10; Le", /joy through the mother/],
  ["14.25", "Ar; Ma Ge; Le", /rivals are destroyed/, /Death of a child/], ["14.25", "Ar; Ma Le; Ge", /Death of a child/, /rivals/],
  ["14.47", "Ar; Ma Cp 22; Le", /Death of a brother or sister/], ["14.48", "Ar; Ma Cn 22; Le", /all grow/], ["14.47", "Ar; Ma Cp 2; Le", /^$/],
  ["15.28", "Ar; Ju Ta 1; Le", /swellings/], ["15.2.34", "Ar; Ve Le; Ta", /no fruit/], ["15.3.21", "Ar; Sa Cn; Le", /the house burns/],
  ["15.2.13", "Ar; Ve Su Li; Le", /false blame/], ["15.2.14", "Ar; Ve Mo Ta; Le", /the lead in battle/],
  ["16.3", "Ar; Ra Ta, Ke Sc; Le", /comfort, rank/], ["16.4", "Ar; Ra Sc, Ke Ta; Le", /hanging/], ["16.27", "Ar; Ra Ma Cn; Le", /poor food/],
  ["16.3.16 Su Sa", "Ar; Su Ar, Sa Sc; Le", /danger of death/], ["16.3.16 Su Sa", "Ar; Su Ar, Sa Sg; Le", /^$/], ["16.3.15 Su Ju", "Ar; Su Ar, Ju Sc; Le", /hardship as it ends/],
  ["16.3.28 Ju Ve", "Ar; Su Ar; Le", /Position, vehicles/], ["16.3.28 Sa Ve", "Ar; Su Ar; Le", /then fear/], ["16.3.29 Ju Sa", "Ar; Su Ar; Le", /then good/],
  ["16.4.10 Su Sa", "Ar; Su Cn; Le", /Loss of the mother/], ["16.4.11 Su Ju", "Ar; Su Cn; Le", /Great comfort/], ["16.4.10 Su Sa", "Ar; Su Le; Ge", /^$/],
  ["16.9.10 Sa Ju", "Ar; Sa Vi; Le", /health, a bright look/], ["16.10.11 Me Ve", "Ar; Me Vi; Le", /cattle sicken/], ["16.12.19 Ve Ra", "Ar; Ve Ta; Le", /heart and eyes/],
  ["17.5", "Ar; Ma Ar, Su Cn, Sa Ra Li, Ke Ar; Ta", /^Short life/], ["17.5", "Ar; Ma Ar, Su Cn, Sa Ra Li, Ke Ar, Ju Cn; Ta", /^$/],
];
const kits: Kit[] = [], BIRTHS = 2500;
beforeAll(async () => {
  const from = Date.UTC(1900, 0, 1), to = Date.UTC(2040, 0, 1);
  await eph.cover(jdFromMs(from) - 3, jdFromMs(to) + 3); await eph.coverSlow();
  let s = 777; const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647);
  for (let i = 0; i < BIRTHS; i++) kits.push(new Kit(makeChart(eph, from + rnd() * (to - from), 8 + rnd() * 27, 69 + rnd() * 27), { gulika: Math.floor(rnd() * 12) }));
}, 120_000);

test("every rule names a verse, has its own id, and speaks plainly", () => {
  expect(RULES.filter((r) => !/^\d{1,2}\.(\d{1,2}\.)?\d{1,3}$/.test(r.at) || !r.id.startsWith(`sarvartha.${r.at}`)).map((r) => r.id)).toEqual([]);
  expect(new Set(RULES.map((r) => r.id)).size).toBe(RULES.length);
  expect(RULES.filter((r) => !/^[A-Z][\x20-\x7e]+\.$/.test(r.says) || / {2}|undefined|null|\bnative\b/.test(r.says) || r.says.split(/\s+/).length > 32 || !r.topics.length).map((r) => `${r.id} ${r.says}`)).toEqual([]);
  expect(RULES.filter((r) => !r.grave && /\b(death|dies|sick|sickly|unwell|illness|leprosy|blind|prison|jail|prostitutes?|thief|steals|others' partners?|lives? long|short life)\b/i.test(r.says.replace("Free of illness", ""))).map((r) => `${r.id} ${r.says}`)).toEqual([]);
  expect(RULES.filter((r) => (r.kind === "period") !== !!r.lords).map((r) => r.id)).toEqual([]);
});
test("over 2,500 births nothing fails, facts are always given, every rule is met, and none speaks of nearly everyone", () => {
  const seen = new Map<string, number>();
  for (const k of kits) for (const r of RULES) { const y = r.when(k); if (y) { if (!y.because.length || !y.by.length || y.because.some((b) => !b || /undefined|NaN|null/.test(b))) throw new Error(`${r.id}: ${y.because}`); seen.set(r.id, (seen.get(r.id) ?? 0) + 1); } }
  expect(RULES.filter((r) => !seen.has(r.id) && !RARE.has(r.id) && !MADE.some(([id]) => id === r.id)).map((r) => r.id)).toEqual([]);
  expect([...seen].filter(([id, n]) => n > BIRTHS * 0.72 && !ALWAYS.test(id)).map(([id, n]) => `${id} ${n}`)).toEqual([]);
}, 120_000);
test("the rarest hold in the skies made for them", () => {
  expect(MADE.filter(([id, text, combust, more]) => !RULES.find((r) => r.id === id)!.when(sky(text, combust, more))).map(([id]) => id)).toEqual([]);
});
test("nothing fails on 300 births with measured strength", () => {
  let told = 0;
  for (const k of kits.slice(0, 300)) { const m = new Kit(k.c, moreOf(eph, k.c, dayFacts(eph, k.c, 19800), 19800)); for (const r of RULES) if (r.when(m)) told++; }
  expect(told).toBeGreaterThan(30_000);
}, 60_000);
test("by hand, against the verses", () => {
  for (const [at, text, yes, no] of HAND) { const s = said(sky(text), at); expect(s, `${at} in ${text}`).toMatch(yes); if (no) expect(s, `${at} in ${text}`).not.toMatch(no); }
});
