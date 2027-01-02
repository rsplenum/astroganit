/** Bhrigu Sutras: 2,500 births, and by hand against the sutras. Every one of its rules is met among the births. */
import { beforeAll, expect, test } from "vitest";
import { eph } from "./load.ts";
import { jdFromMs } from "../src/time.ts";
import { makeChart, type Chart } from "../src/chart.ts";
import { dignity, GRAHAS, houseFrom, type Graha } from "../src/zodiac.ts";
import { Kit } from "../src/books/kit.ts";
import { RULES } from "../src/books/bhrigu.ts";

const SIGN = ["Ar", "Ta", "Ge", "Cn", "Le", "Vi", "Li", "Sc", "Sg", "Cp", "Aq", "Pi"];
/** "Ar; Su Le 5, Mo Cn; Pi": Aries rises at 15 degrees, the Sun at 5 Leo, the Moon at 15 Cancer, and all others in the last sign given. */
function sky(text: string, combust: Graha[] = []): Kit {
  const [asc, put, rest] = text.split(";").map((x) => x.trim()), [a, at] = asc.split(" "), base = SIGN.indexOf(rest ?? "Ta") * 30 + 15, lon = Object.fromEntries(GRAHAS.map((g) => [g, base])) as Record<Graha, number>;
  for (const x of put.split(",")) { const w = x.trim().split(" "), deg = /^\d/.test(w[w.length - 1]) ? +w.pop()! : 15, s = SIGN.indexOf(w.pop()!); for (const g of w) lon[g as Graha] = s * 30 + deg; }
  const A = SIGN.indexOf(a), signs = Object.fromEntries(GRAHAS.map((g) => [g, Math.floor(lon[g] / 30)])) as Record<Graha, number>;
  const p = Object.fromEntries(GRAHAS.map((g) => [g, { id: g, lon: lon[g], deg: lon[g] % 30, sign: signs[g], house: houseFrom(signs[g], A), retro: false, combust: combust.includes(g), dignity: dignity(g, signs[g], lon[g] % 30, signs) }]));
  return new Kit({ asc: A * 30 + +(at ?? 15), ascSign: A, p, signs } as unknown as Chart);
}
const said = (k: Kit, at: string) => RULES.filter((r) => r.at === at && r.when(k)).map((r) => r.says).join(" ");
const HAND: [at: string, sky: string, yes: RegExp, no?: RegExp][] = [
  ["1.8", "Ar; Su Ar; Ge", /famous/],
  ["1.20", "Aq; Su Ma Aq; Cn", /fever in the 3rd year/],
  ["1.21", "Aq; Su Ma Aq, Ju Ge; Cn", /does not come/],
  ["1.31", "Ar; Su Ta, Ve Pi; Le", /eloquent/],
  ["1.47", "Ar; Su Cn, Mo Cn; Le", /palanquin/],
  ["1.56", "Ar; Su Ra Le, Ju Sg; Ta", /not lost/],
  ["1.54", "Ar; Su Ra Le, Ju Pi; Ta", /serpent/],
  ["1.86", "Ge; Su Sa Aq, Ju Ta; Cn", /father is lost/],
  ["2.13", "Ar; Mo Ta, Su Sc; Le", /complete wealth/],
  ["2.22", "Cp; Mo Sa Ar, Su Pi; Ge", /mother is lost/, /lives long/],
  ["2.22", "Ar; Mo Cn, Su Cp; Ge", /mother lives long/, /is lost/],
  ["3.52", "Cp; Ma Ge; Ar", /disease of the skin/],
  ["3.53", "Cp; Ma Ge, Ju Sg; Ar", /does not come/],
  ["3.83", "Ar; Ma Ju Sa Cp; Ta", /anointed/],
  ["3.87", "Ar; Ma Sa Aq; Ta", /power over a realm/],
  ["4.24", "Ar; Me Ta, Ju Sc; Le", /mathematics/],
  ["4.53", "Ar; Me Li, Ve Li; Le", /one marriage/],
  ["5.2", "Sg; Ju Sg; Ta", /three Vedas/],
  ["5.34", "Le; Ju Ra Cp; Ta", /great disease/],
  ["5.52", "Ar; Ju Ma Ve Aq; Ta", /elephants/],
  ["6.57", "Ar; Ve Mo Sg; Ta", /great fortune/],
  ["7.2", "Li; Sa Li; Ta", /town or village/],
  ["7.6", "Ar; Sa Ar, Mo Li, Su Cn; Ge", /alms/],
  ["7.7", "Ar; Sa Ar, Mo Li, Ju Le, Su Cn; Ge", /does not come to ask/],
  ["7.18", "Aq; Sa Ta; Le", /mother lives long/],
  ["8.2", "Ta; Ra Ta; Le", /kind/],
  ["8.2", "Ta; Ke Ta; Le", /kind/],
  ["8.17", "Ar; Ra Li; Ta", /Two marriages/],
  ["8.21", "Ar; Ra Ju Li; Ta", /one marriage only/],
  ["8.23", "Ar; Ke Sc, Ma Cp; Ta", /to 60/, /to 45/],
];
const kits: Kit[] = [], BIRTHS = 2500;
beforeAll(async () => {
  const from = Date.UTC(1900, 0, 1), to = Date.UTC(2040, 0, 1);
  await eph.cover(jdFromMs(from) - 3, jdFromMs(to) + 3); await eph.coverSlow();
  let s = 777; const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647);
  for (let i = 0; i < BIRTHS; i++) kits.push(new Kit(makeChart(eph, from + rnd() * (to - from), 8 + rnd() * 27, 69 + rnd() * 27)));
}, 120_000);

test("every rule names a verse, has its own id, and speaks plainly", () => {
  expect(RULES.filter((r) => !/^[1-8]\.\d{1,3}$/.test(r.at) || !r.id.startsWith(`bhrigu.${r.at}`)).map((r) => r.id)).toEqual([]);
  expect(new Set(RULES.map((r) => r.id)).size).toBe(RULES.length);
  expect(RULES.filter((r) => !/^[A-Z][\x20-\x7e]+\.$/.test(r.says) || / {2}|undefined|null|\bnative\b/.test(r.says) || r.says.split(/\s+/).length > 32 || !r.topics.length).map((r) => `${r.id} ${r.says}`)).toEqual([]);
  expect(RULES.filter((r) => !r.grave && /\b(dead|death|dies|sickly|unwell|leprosy|blind|cruel|prison|prostitutes?|thief|steals|others' partners?|lives? long|short life)\b/i.test(r.says)).map((r) => `${r.id} ${r.says}`)).toEqual([]);
  expect(RULES.filter((r) => (r.kind === "period") !== !!r.lords).map((r) => r.id)).toEqual([]);
});
test("over 2,500 births nothing fails, facts are always given, every rule is met, and none speaks of nearly everyone", () => {
  const seen = new Map<string, number>();
  for (const k of kits) for (const r of RULES) { const y = r.when(k); if (y) { if (!y.because.length || !y.by.length || y.because.some((b) => !b || /undefined|NaN|null/.test(b))) throw new Error(`${r.id}: ${y.because}`); seen.set(r.id, (seen.get(r.id) ?? 0) + 1); } }
  expect(RULES.filter((r) => !seen.has(r.id)).map((r) => r.id)).toEqual([]);
  expect([...seen].filter(([id, n]) => n > BIRTHS * 0.7).map(([id, n]) => `${id} ${n}`)).toEqual([]);
}, 60_000);
test("by hand, against the sutras", () => {
  for (const [at, text, yes, no] of HAND) { const s = said(sky(text), at); expect(s, `${at} in ${text}`).toMatch(yes); if (no) expect(s, `${at} in ${text}`).not.toMatch(no); }
});
