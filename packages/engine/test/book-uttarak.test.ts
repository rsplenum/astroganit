/** Uttara Kalamrita: births with and without measured strength, skies made for the rarest, and by hand against the verses. */
import { beforeAll, expect, test } from "vitest";
import { eph } from "./load.ts";
import { jdFromMs } from "../src/time.ts";
import { makeChart, type Chart } from "../src/chart.ts";
import { dignity, GRAHAS, houseFrom, type Graha } from "../src/zodiac.ts";
import { Kit } from "../src/books/kit.ts";
import { moreOf } from "../src/books/more.ts";
import { dayFacts } from "../src/depth.ts";
import { RULES } from "../src/books/uttarak.ts";

const SIGN = ["Ar", "Ta", "Ge", "Cn", "Le", "Vi", "Li", "Sc", "Sg", "Cp", "Aq", "Pi"];
/** "Ar; Su Le 5, Mo Cn; Pi": Aries rises at 15 degrees, the Sun at 5 Leo, the Moon at 15 Cancer, and all others in the last sign given. */
function sky(text: string, combust: Graha[] = []): Kit {
  const [asc, put, rest] = text.split(";").map((x) => x.trim()), [a, at] = asc.split(" "), base = SIGN.indexOf(rest ?? "Ta") * 30 + 15, lon = Object.fromEntries(GRAHAS.map((g) => [g, base])) as Record<Graha, number>;
  for (const x of put.split(",")) { const w = x.trim().split(" "), deg = /^\d/.test(w[w.length - 1]) ? +w.pop()! : 15, s = SIGN.indexOf(w.pop()!); for (const g of w) lon[g as Graha] = s * 30 + deg; }
  const A = SIGN.indexOf(a), signs = Object.fromEntries(GRAHAS.map((g) => [g, Math.floor(lon[g] / 30)])) as Record<Graha, number>;
  const p = Object.fromEntries(GRAHAS.map((g) => [g, { id: g, lon: lon[g], deg: lon[g] % 30, sign: signs[g], house: houseFrom(signs[g], A), retro: false, combust: combust.includes(g), dignity: dignity(g, signs[g], lon[g] % 30, signs) }]));
  return new Kit({ asc: A * 30 + +(at ?? 15), ascSign: A, p, signs, mc: lon.Su + 5, ayan: 24, settings: { lagna: "ascendant" } } as unknown as Chart);
}
const said = (k: Kit, at: string) => RULES.filter((r) => r.at === at && r.when(k)).map((r) => r.says).join(" ");
/** Too rare for the births below, but each met among 3,000 others. */
const RARE = new Set(["uttarak.1.4.29a", "uttarak.1.4.29b"]);
/** Met in fewer than one birth in 4,000: a sky made for each. In these made-up skies the Sun is always just past noon. */
const MADE: [string, string, Graha[]?][] = [["uttarak.1.4.29c", "Ar; Su Li; Li", ["Mo", "Ma", "Me", "Ju", "Ve", "Sa"]], ["uttarak.1.4.30b", "Ge; Ju Cn, Ma Cp, Su Pi; Aq"], ["uttarak.1.4.30c", "Ge; Ju Cn, Sa Cp, Su Pi; Aq"]];
/** The text says these of every chart: whose results Saturn and Mars give in each other's periods. And 1.6.25 itself counts nine of the twelve places as good. */
const ALWAYS = /^uttarak\.(2\.89[a-d]|1\.6\.25[a-z]+)$/;
const HAND: [at: string, sky: string, yes: RegExp, no?: RegExp][] = [
  ["1.3.6", "Ar; Ju Ve Me Ar; Ta", /^Lives long/],
  ["1.3.6", "Ar; Ju Ve Me Vi; Ta", /^A short life/],
  ["1.3.6", "Ar; Ju Ar, Ve Ge, Me Ta; Ta", /^$/],
  ["1.4.3", "Cp; Me Ve Vi; Ar", /ruler/],
  ["1.4.3", "Ar; Ju Sa Sg; Ta", /^$/],
  ["1.4.7", "Ar; Ma Ar 5; Cp", /judge/, /district/],
  ["1.4.7", "Ar; Ma Ar 25, Ju Sg; Ta", /village.*Chief ruler/],
  ["1.4.9", "Cp; Ju Ar; Ta", /3rd and 12th/],
  ["1.4.9", "Le; Ju Pi; Ta", /lord of the 8th.*in the 8th/],
  ["1.4.14", "Ar; Ve Pi, Me Sc, Ju Vi; Ta", /Venus in the 12th.*Mercury in the 8th.*Jupiter in the 6th/],
  ["1.4.22", "Ge; Sa Ma Sc; Le", /prosperous and powerful/],
  ["1.4.22", "Ge; Sa Ma Ju Sc; Le", /^$/],
  ["1.4.26", "Ar; Mo Ar, Ju Vi, Ve Me Li; Ta", /victorious.*Lives long/],
  ["1.4.26", "Ar; Mo Ar, Ju Vi, Ve Me Li, Ma Li; Ta", /^$/],
  ["1.4.28", "Ar; Ve Ju Pi; Ge", /hundreds of thousands/, /is lost/], ["1.4.28", "Ar; Ve Ju Ma Pi; Ge", /the wealth is lost/, /hundreds of thousands/],
  ["1.6.24", "Ta; Sa Le; Ar", /very good/],
  ["2.80", "Le; Ma Ar; Ta", /very great good/],
  ["2.80", "Sg; Ma Ar; Ta", /only an angle or only a trine/],
  ["1.1.10", "Le; Su Ar, Mo Ta; Vi", /another village/], ["1.1.10", "Vi; Su Ta, Mo Ge; Li", /home village/], ["1.1.10", "Ar; Su Sg, Mo Ta; Ta", /on the road/],
  ["2.83", "Ge; Sa Ju Pi; Ta", /one of them also rules the 8th/],
  ["2.102", "Ar; Ve Ra Le; Ta", /fortune wanes/],
  ["2.102", "Ar; Ve Le, Ra Vi; Ta", /^$/],
  ["2.89", "Ar; Ma Cn, Mo Ar, Su Le; Ge", /Rises like a ruler/],
  ["2.90", "Ar; Su Ju Le; Ge", /the Sun and Jupiter together bring a rise/],
  ["2.94", "Sc; Su Mo Le; Ge", /the Sun and the Moon together bring a rise/],
  ["2.99", "Li; Sa Li; Ta", /Great wealth.*Becomes a ruler.*death/],
  ["2.99", "Li; Sa Li, Ju Ar; Ta", /Great wealth/, /Becomes a ruler/],
  ["2.100", "Ar; Ve Ar, Ju Li; Ta", /only 30 years/],
  ["2.103", "Ar; Ma Ar; Ta", /long life/],
  ["2.103", "Ta; Ve Le, Ju Aq; Ge", /short life/],
];
const kits: Kit[] = [], BIRTHS = 2500;
beforeAll(async () => {
  const from = Date.UTC(1900, 0, 1), to = Date.UTC(2040, 0, 1);
  await eph.cover(jdFromMs(from) - 3, jdFromMs(to) + 3); await eph.coverSlow();
  let s = 777; const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647);
  for (let i = 0; i < BIRTHS; i++) kits.push(new Kit(makeChart(eph, from + rnd() * (to - from), 8 + rnd() * 27, 69 + rnd() * 27)));
}, 120_000);

test("every rule names a verse, has its own id, and speaks plainly", () => {
  expect(RULES.filter((r) => !/^(1\.[1-8]|2)\.\d{1,3}$/.test(r.at) || !r.id.startsWith(`uttarak.${r.at}`)).map((r) => r.id)).toEqual([]);
  expect(new Set(RULES.map((r) => r.id)).size).toBe(RULES.length);
  expect(RULES.filter((r) => !/^[A-Z][\x20-\x7e]+\.$/.test(r.says) || / {2}|undefined|null|\bnative\b/.test(r.says) || r.says.split(/\s+/).length > 32 || !r.topics.length).map((r) => `${r.id} ${r.says}`)).toEqual([]);
  expect(RULES.filter((r) => !r.grave && /\b(dead|death|dies|sickly|unwell|leprosy|blind|cruel|prison|prostitutes?|thief|steals|others' partners?|lives? long|short life)\b/i.test(r.says)).map((r) => `${r.id} ${r.says}`)).toEqual([]);
  expect(RULES.filter((r) => (r.kind === "period") !== !!r.lords).map((r) => r.id)).toEqual([]);
});
test("over 2,500 births nothing fails, facts are always given, every rule is met, and none speaks of nearly everyone", () => {
  const seen = new Map<string, number>();
  for (const k of kits) for (const r of RULES) { const y = r.when(k); if (y) { if (!y.because.length || !y.by.length || y.because.some((b) => !b || /undefined|NaN|null/.test(b))) throw new Error(`${r.id}: ${y.because}`); seen.set(r.id, (seen.get(r.id) ?? 0) + 1); } }
  expect(RULES.filter((r) => !seen.has(r.id) && !RARE.has(r.id) && !MADE.some(([id]) => id === r.id)).map((r) => r.id)).toEqual([]);
  expect([...seen].filter(([id, n]) => n > BIRTHS * 0.72 && !ALWAYS.test(id)).map(([id, n]) => `${id} ${n}`)).toEqual([]);
}, 60_000);
test("the rarest hold in the skies made for them", () => {
  expect(MADE.filter(([id, text, combust]) => !RULES.find((r) => r.id === id)!.when(sky(text, combust))).map(([id]) => id)).toEqual([]);
});
test("nothing fails on 300 births with measured strength, and the strength is then told in rupas", () => {
  let told = 0;
  for (const k of kits.slice(0, 300)) { const m = new Kit(k.c, moreOf(eph, k.c, dayFacts(eph, k.c, 19800), 19800)); for (const r of RULES) { const y = r.when(m); if (y && r.at.startsWith("1.2.")) told += +/rupas/.test(y.because[0]); } }
  expect(told).toBeGreaterThan(1500);
}, 60_000);
test("by hand, against the verses", () => {
  for (const [at, text, yes, no] of HAND) { const s = said(sky(text), at); expect(s, `${at} in ${text}`).toMatch(yes); if (no) expect(s, `${at} in ${text}`).not.toMatch(no); }
});
