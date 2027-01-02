/** Phaladeepika, periods and the chapters after them: births with and without measured facts, and by hand against the verses. */
import { readFileSync } from "node:fs";
import { beforeAll, expect, test } from "vitest";
import { eph } from "./load.ts";
import { jdFromMs } from "../src/time.ts";
import { makeChart, type Chart } from "../src/chart.ts";
import { dignity, GRAHAS, houseFrom, type Graha } from "../src/zodiac.ts";
import { Kit, type More } from "../src/books/kit.ts";
import { moreOf } from "../src/books/more.ts";
import { dayFacts } from "../src/depth.ts";
import { RULES } from "../src/books/phala-periods.ts";
import { RULES as EARLIER } from "../src/books/phala.ts";

const SIGN = ["Ar", "Ta", "Ge", "Cn", "Le", "Vi", "Li", "Sc", "Sg", "Cp", "Aq", "Pi"];
/** "Ar; Su Le 5, Mo Cn; Pi": Aries rises at 15 degrees, the Sun at 5 Leo, the Moon at 15 Cancer, and all others in the last sign given. */
function sky(text: string, more: More = {}): Kit {
  const [asc, put, rest] = text.split(";").map((x) => x.trim()), [a, at] = asc.split(" "), base = SIGN.indexOf(rest ?? "Ta") * 30 + 15, lon = Object.fromEntries(GRAHAS.map((g) => [g, base])) as Record<Graha, number>;
  for (const x of put.split(",")) { const w = x.trim().split(" "), deg = /^\d/.test(w[w.length - 1]) ? +w.pop()! : 15, s = SIGN.indexOf(w.pop()!); for (const g of w) lon[g as Graha] = s * 30 + deg; }
  const A = SIGN.indexOf(a), signs = Object.fromEntries(GRAHAS.map((g) => [g, Math.floor(lon[g] / 30)])) as Record<Graha, number>;
  const p = Object.fromEntries(GRAHAS.map((g) => [g, { id: g, lon: lon[g], deg: lon[g] % 30, sign: signs[g], house: houseFrom(signs[g], A), retro: false, combust: false, dignity: dignity(g, signs[g], lon[g] % 30, signs) }]));
  return new Kit({ asc: A * 30 + +(at ?? 15), ascSign: A, p, signs, mc: lon.Su + 5, ayan: 24, settings: { lagna: "ascendant" } } as unknown as Chart, more);
}
/** What a verse says of a chart; "21.4 Su Mo" asks only for the Moon's part of the Sun's period. */
const met = (k: Kit, text: string) => { const [at, ...lords] = text.split(" "); return RULES.filter((r) => r.at === at && (!lords.length || r.lords?.join(" ") === lords.join(" "))).flatMap((r) => { const y = r.when(k); return y ? [{ says: r.says, why: y.because.join("; ") }] : []; }); };
const said = (k: Kit, text: string) => met(k, text).map((x) => x.says).join(" ");
/** They hold for every chart: what a pair gives whatever the chart, natural foes, and the numbers of chapter 24, where the evidence carries the star, sign or year. */
const ALWAYS = /^(19|21)\.|^20\.(28|29|43|44)$|^24\.(2|3|6|7|8|9|10|11|12|13|14|15|42|43)$/;
const HAND: [at: string, sky: string, yes: RegExp, no?: RegExp][] = [
  // The Sun in the 12th, then in the 10th; Rahu in Virgo; the Moon's ten days.
  ["19.5", "Ar; Su Pi; Le", /sudden anger/], ["19.6", "Ar; Su Pi; Le", /^$/], ["19.6", "Ar; Su Cp; Le", /Great fame/], ["19.16", "Ar; Ra Vi; Le", /lost when the period ends/], ["19.16", "Ar; Ra Le; Le", /^$/],
  ["19.8", "Ar; Su Ar, Mo Le; Ta", /in full/], ["19.8", "Ar; Su Ar, Mo Ta; Ta", /middling/], ["19.8", "Ar; Su Ar, Mo Aq; Ta", /gives little/],
  // Aries rising: its lord Mars in Capricorn (exalted, 10th), then in Cancer (fallen), then in Scorpio (own sign but the 8th: nothing said).
  ["20.2", "Ar; Ma Cp; Le", /young Moon/], ["20.15 Ma", "Ar; Ma Cp; Le", /^$/], ["20.15 Ma", "Ar; Ma Cn; Le", /Confinement/, /Dull in company/], ["20.2", "Ar; Ma Cn; Le", /^$/], ["20.2", "Ar; Ma Sc; Ta", /^$/], ["20.15 Ma", "Ar; Ma Sc; Ta", /^$/],
  // The lord of the 6th in the 6th itself is well off; the lord of the 12th in the 6th is not.
  ["20.7 Me", "Ar; Me Vi; Le", /by daring/], ["20.20 Ju", "Ar; Ju Vi; Le", /wanes like the Moon/],
  // Born under Ashwini (Ketu's star): the fifth period is that of Mars. Under Mrigashira (Mars): the fourth is Saturn's.
  ["20.24 Ma", "Ar; Mo Ar 5; Le", /fifth in the order/], ["20.24 Sa", "Ar; Mo Ta 28; Le", /fourth in the order/], ["20.24 Sa", "Ar; Mo Ar 5; Le", /^$/],
  ["20.23 Su Su", "Ar; Mo Ar 5; Ta", /^Harm from thieves/], ["20.23 Su Ve", "Ar; Mo Ar 5; Ta", /^$/],
  ["20.25", "Ar; Ma Cp, Su Ge; Le", /realm is won/], ["20.25", "Ar; Ma Aq, Su Ge; Le", /^$/], ["20.25", "Ar; Ma Aq, Su Sc; Le", /realm is won/],
  ["20.26", "Ge; Ve Pi; Le", /Many gems/], ["20.26", "Ge; Ve Ma Pi; Le", /^$/],
  ["20.29 Su Ma", "Ar; Su Ar, Ma Vi; Le", /sorrow/], ["20.29 Su Ma", "Ar; Su Ar, Ma Le; Ta", /comfort/],
  ["20.30 Su", "Ar; Su Ar; Le", /the whole of its good/], ["20.30 Su", "Ar; Su Le 5; Ta", /three parts in four/], ["20.30 Su", "Ar; Su Le 25; Ta", /half of its good/], ["20.30 Su", "Ar; Su Li; Ta", /none of its good/],
  // Jupiter for Gemini rises rules the 7th and 10th; Saturn for Taurus the 9th and 10th.
  ["20.41 Ju", "Ge; Su Ar; Le", /does not do the good/], ["20.47 Sa", "Ta; Su Ar; Le", /angle and a trine together/], ["20.47 Sa", "Ge; Su Ar; Le", /^$/], ["20.33", "Ar; Ju Cn, Ma Cp, Mo Ta, Ve Li; Le", /middle of life/],
  ["20.52 Ra", "Ar; Ra Cn, Su Cn, Ke Cp; Ta", /^In an angle/], ["20.57 Su", "Ar; Su Li 21; Ta", /second half/],
  // Every part of a period, and the same pair one level down.
  ["21.4 Su Mo", "Ar; Su Ar; Le", /Foes perish/], ["21.40 Ju Sa", "Ar; Su Ar; Le", /courtesans/], ["21.83 Ve Ke", "Ar; Su Ar; Le", /joy of children/], ["21.83 Su Ve Ke", "Ar; Su Ar; Le", /joy of children/], ["21.74 Ke Me", "Ar; Su Ar; Le", /A fine child/],
  ["23.23", "Ar; Ma Ar; Le", /^Full growth in the matters of this house \(body/, /Sure loss in the matters of this house \(body/], ["23.24", "Le; Ju Cn; Ta", /rules a bad house/], ["23.24", "Ar; Ma Cp; Le", /^$/], ["23.24", "Ta; Sa Li; Ta", /good houses only/],
  ["27.1", "Ar; Sa Su Mo Ma Me Ar; Vi", /Reaches release/], ["27.2", "Ar; Su Mo Ma Me Ar; Vi", /strongest/], ["27.3", "Ar; Mo Cp 5, Ma Cn, Sa Cn; Ta", /^Lives as an ascetic\./], ["27.4", "Ar; Mo Ar, Ma Vi, Sa Pi, Ju Ar; Le", /Surely takes vows/],
];
const kits: Kit[] = [], BIRTHS = 3000;
beforeAll(async () => {
  const from = Date.UTC(1900, 0, 1), to = Date.UTC(2040, 0, 1);
  await eph.cover(jdFromMs(from) - 3, jdFromMs(to) + 3); await eph.coverSlow();
  let s = 4711; const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647);
  for (let i = 0; i < BIRTHS; i++) kits.push(new Kit(makeChart(eph, from + rnd() * (to - from), 8 + rnd() * 27, 69 + rnd() * 27), { gulika: Math.floor(rnd() * 12) }));
}, 120_000);

test("every rule names a verse of the library, has its own id, and speaks plainly", () => {
  const book = JSON.parse(readFileSync(new URL("../../../library/phala.json", import.meta.url), "utf8")) as { chapters: { n: number; verses: { n: string }[] }[] }, have = new Set(book.chapters.flatMap((c) => c.verses.map((v) => `${c.n}.${v.n}`)));
  expect([...new Set(RULES.filter((r) => !have.has(r.at) || !r.id.startsWith(`phala.${r.at}`)).map((r) => r.at))]).toEqual([]);
  const ids = [...RULES, ...EARLIER].map((r) => r.id); expect(new Set(ids).size).toBe(ids.length);
  expect(RULES.filter((r) => !/^[A-Z][\x20-\x7e]+\.$/.test(r.says) || / {2}|undefined|null|\bnative\b/.test(r.says) || r.says.split(/\s+/).length > 32 || !r.topics.length).map((r) => `${r.id} ${r.says}`)).toEqual([]);
  expect(RULES.filter((r) => !r.grave && /\b(death|dies|killed?|sick|unwell|illness(es)?|disease|fever|blind|prison|confinement|courtesans?|loss of (life|child|kin|the partner))\b/i.test(r.says.replace(/free of illness/gi, ""))).map((r) => `${r.id} ${r.says}`)).toEqual([]);
  expect(RULES.filter((r) => (r.kind === "period") !== !!r.lords).map((r) => r.id)).toEqual([]);
});
test("over 3,000 births nothing fails, facts are always given, every rule is met, and none speaks of nearly everyone", () => {
  const seen = new Map<string, number>(), two = RULES.filter((r) => (r.lords?.length ?? 0) < 3);
  for (const k of kits) for (const r of two) { const y = r.when(k); if (y) { if (!y.because.length || !y.by.length || y.because.some((b) => !b || /undefined|NaN|null/.test(b))) throw new Error(`${r.id}: ${y.because}`); seen.set(r.id, (seen.get(r.id) ?? 0) + 1); } }
  expect(two.filter((r) => !seen.has(r.id)).map((r) => r.id)).toEqual([]);
  expect(two.filter((r) => (seen.get(r.id) ?? 0) > BIRTHS * 0.72 && !ALWAYS.test(r.at)).map((r) => `${r.id} ${seen.get(r.id)}`)).toEqual([]);
}, 120_000);
test("the third level repeats the pair, whoever rules the main period", () => {
  const three = RULES.filter((r) => r.lords?.length === 3), pairOf = (r: (typeof RULES)[number], from: number) => `${r.lords!.slice(from).join(" ")} ${r.at} ${r.says}`, two = new Set(RULES.filter((r) => r.lords?.length === 2 && r.at.startsWith("21.")).map((r) => pairOf(r, 0)));
  expect(new Set(three.map((r) => r.lords!.join(" "))).size).toBe(729);
  expect(three.filter((r) => !two.has(pairOf(r, 1))).length).toBe(0); expect(three.every((r) => r.when(kits[0]))).toBe(true);
});
test("nothing fails on 300 births with measured facts, nor without a birth time", () => {
  let told = 0;
  for (const k of kits.slice(0, 300)) for (const m of [new Kit(k.c, moreOf(eph, k.c, dayFacts(eph, k.c, 19800), 19800)), new Kit(k.c), new Kit(makeChart(eph, k.c.ms, k.c.lat, k.c.lon, { lagna: "moon" }))]) for (const r of RULES) if (r.when(m)) told++;
  expect(told).toBeGreaterThan(900_000);
}, 60_000);
test("by hand, against the verses", () => {
  for (const [at, text, yes, no] of HAND) { const s = said(sky(text), at); expect(s, `${at} in ${text}`).toMatch(yes); if (no) expect(s, `${at} in ${text}`).not.toMatch(no); }
});
test("Gulika by house, by company, and through the lord of his sign", () => {
  expect(said(sky("Ar; Su Ar; Le", { gulika: 5 }), "25.11")).toMatch(/Destroys many foes/); expect(said(sky("Ar; Su Ar; Le", { gulika: 0 }), "25.15")).toMatch(/father's life/); expect(said(sky("Ar; Su Ar; Le"), "25.15")).toBe("");
  expect(said(sky("Ar; Ju Cn; Le", { gulika: 8 }), "25.30")).toMatch(/Leads chariots/); expect(said(sky("Ar; Ju Ta; Le", { gulika: 8 }), "25.30")).toBe("");
});
test("the unseen points and the numbers of chapter 24, worked by hand", () => {
  // The Sun at 15 Aries: smoke at 28 20 Leo, the fall at 1 40 Scorpio, the halo at 1 40 Taurus, the rainbow at 28 20 Aquarius, the comet at 15 Pisces.
  const k = sky("Ar; Su Ar; Le"); expect(met(k, "25.23 Su")[0].why).toMatch(/Dhuma is in Leo, house 5/); expect(met(k, "25.24 Ve")[0].why).toMatch(/Parivesha is in Taurus, house 2/); expect(said(k, "25.26")).toBe("Full of faults.");
  // Mars at 15 Aries, all the rest at 15 Leo, Aries rising. In the 3rd from Mars (Gemini) Mars gains from the planets in Leo, whose 11th it is: the Sun, Moon, Mercury, Jupiter, Venus and Saturn; and from the ascendant's 3rd.
  expect(met(sky("Ar; Ma Ar; Le"), "24.9")[0].why).toBe("Mars has 7 points in Gemini");
});
