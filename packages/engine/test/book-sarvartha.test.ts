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
/** "Ar; Su Le 5, Mo Cn; Pi": Aries rises at 15 degrees, the Sun at 5 Leo, the Moon at 15 Cancer, and all others in the last sign given. */
function sky(text: string, combust: Graha[] = []): Kit {
  const [asc, put, rest] = text.split(";").map((x) => x.trim()), [a, at] = asc.split(" "), base = SIGN.indexOf(rest ?? "Ta") * 30 + 15, lon = Object.fromEntries(GRAHAS.map((g) => [g, base])) as Record<Graha, number>;
  for (const x of put.split(",")) { const w = x.trim().split(" "), deg = /^\d/.test(w[w.length - 1]) ? +w.pop()! : 15, s = SIGN.indexOf(w.pop()!); for (const g of w) lon[g as Graha] = s * 30 + deg; }
  const A = SIGN.indexOf(a), signs = Object.fromEntries(GRAHAS.map((g) => [g, Math.floor(lon[g] / 30)])) as Record<Graha, number>;
  const p = Object.fromEntries(GRAHAS.map((g) => [g, { id: g, lon: lon[g], deg: lon[g] % 30, sign: signs[g], house: houseFrom(signs[g], A), retro: false, combust: combust.includes(g), dignity: dignity(g, signs[g], lon[g] % 30, signs) }]));
  return new Kit({ asc: A * 30 + +(at ?? 15), ascSign: A, p, signs, mc: lon.Su + 5, ayan: 24, settings: { lagna: "ascendant" } } as unknown as Chart);
}
/** What a verse says of a chart; "16.3.16 Su Sa" asks only for Saturn's part of the Sun's period. */
const said = (k: Kit, text: string) => { const [at, ...lords] = text.split(" "); return RULES.filter((r) => r.at === at && (!lords.length || r.lords?.join(" ") === lords.join(" ")) && r.when(k)).map((r) => r.says).join(" "); };
/** Too rare for the births below: each asks for four or more things at once. All were met among 90,000 births. */
const RARE = new Set("2.96 2.101 2.108a 2.108b 3.4a 3.24 3.39 3.45 4.155 5.28 7.9 9.1b 9.3a 9.11 10.35a 10.35b 12.5a 12.16a 12.16b 12.20a 12.20b 12.36a 12.36b 12.44a 12.44b 12.45 12.50a 12.50b 12.50c 12.50d 16.3.9ba".split(" ").map((x) => `sarvartha.${x}`));
/** Not met even there: a sky made for each. */
const MADE: [string, string, Graha[]?][] = [
  ["sarvartha.9.1a", "Ar; Su Ar 10, Mo Ta 3, Ma Cp 28, Ju Cn 5, Ve Pi 27, Sa Li 20, Me Ar; Ge"],
  ["sarvartha.9.2.9a", "Ar; Su Sc, Mo Vi, Ma Ta, Sa Pi; Ge"],
];
/** What the text says of every chart: how a period opens, turns and ends, and how rough and gentle sub-periods run. */
const ALWAYS = /^sarvartha\.(2\.22|13\.2\.25|13\.3\.27|14\.33|14\.34|14\.2\.34|15\.30|15\.3\.35|16\.5|16\.28|16\.2\.1|16\.2\.16|16\.3\.2[6789])[a-z]*$/;
const HAND: [at: string, sky: string, yes: RegExp, no?: RegExp][] = [
  ["3.9", "Li; Su Ma Ar; Ge", /heat, bile and phlegm/], ["3.9", "Li; Su Ar, Ma Le; Ge", /^$/],
  ["3.120", "Ar; Ve Me Ar, Sa Ma Pi; Le", /^The ears/], ["3.120", "Ar; Ve Me Ar, Sa Pi; Le", /^$/],
  ["5.2.20", "Ar; Sa Ar, Su Ra Ta 10, Mo Ar 20; Vi", /cut with a weapon/], ["5.2.20", "Ar; Sa Ar, Su Ra Ta 10, Mo Ar 20, Ju Li; Vi", /^$/],
  ["6.10", "Ar; Mo Li 5, Ra Su Li; Ge", /others' partners/], ["6.10", "Ar; Mo Li, Su Pi; Ge", /^$/],
  ["7.2.30", "Ar; Ju Me Le; Ta", /brother's money/], ["7.2.30", "Ar; Ju Le, Me Vi; Ta", /^$/],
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
  ["16.9.10 Sa Ju", "Ar; Sa Vi; Le", /health, a bright look/], ["16.10.11 Me Ve", "Ar; Me Pi; Le", /cattle sicken/], ["16.12.19 Ve Ra", "Ar; Ve Ta; Le", /heart and eyes/],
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
  expect(MADE.filter(([id, text, combust]) => !RULES.find((r) => r.id === id)!.when(sky(text, combust))).map(([id]) => id)).toEqual([]);
});
test("nothing fails on 300 births with measured strength", () => {
  let told = 0;
  for (const k of kits.slice(0, 300)) { const m = new Kit(k.c, moreOf(eph, k.c, dayFacts(eph, k.c, 19800), 19800)); for (const r of RULES) if (r.when(m)) told++; }
  expect(told).toBeGreaterThan(30_000);
}, 60_000);
test("by hand, against the verses", () => {
  for (const [at, text, yes, no] of HAND) { const s = said(sky(text), at); expect(s, `${at} in ${text}`).toMatch(yes); if (no) expect(s, `${at} in ${text}`).not.toMatch(no); }
});
