/** Chamatkara Chintamani: 2,500 births, and by hand against the verses. Every one of its rules is met among the births. */
import { beforeAll, expect, test } from "vitest";
import { eph } from "./load.ts";
import { jdFromMs } from "../src/time.ts";
import { makeChart, type Chart } from "../src/chart.ts";
import { dignity, GRAHAS, houseFrom, type Graha } from "../src/zodiac.ts";
import { Kit } from "../src/books/kit.ts";
import { RULES } from "../src/books/chamatkar.ts";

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
  ["1.10", "Cn; Su Ar; Aq", /like a ruler's.*mother suffers/],
  ["2.1", "Cn; Mo Cn; Aq", /master of wealth/, /poor/],
  ["2.1", "Li; Mo Li; Aq", /poor and thin.*hard of hearing/, /master/],
  ["2.7", "Ar; Mo Li, Su Sc; Aq", /dark half/],
  ["2.7", "Ar; Mo Li, Su Cn; Aq", /trade along the roads/, /dark half/],
  ["3.5", "Ar; Ma Le; Aq", /digestion.*children/],
  ["5.1", "Ar; Ju Ar; Aq", /virtue.*after this life/],
  ["5.7", "Ar; Ju Li; Aq", /Great understanding.*Proud/],
  ["7.1", "Ar; Sa Ar; Aq", /craving.*disease/],
  ["7.10", "Ar; Sa Cp; Ta", /grows slowly.*goat's milk.*not seen in childhood/],
  ["7.12", "Aq; Sa Cp; Ta", /lord of the ascendant here, destroys enemies/],
  ["7.12", "Ar; Sa Pi; Ta", /abroad/, /lord of the ascendant/],
  ["8.4", "Cp; Ra Ar; Ta", /mother's body.*friend of the ruler/],
  ["8.4", "Ar; Ra Cn; Ta", /friend of the ruler/],
  ["8.4", "Aq; Ra Ta; Le", /fire burns/, /friend of the ruler/],
  ["9.2", "Li; Ke Sc; Ta", /very great happiness/],
  ["9.2", "Ar; Ke Ta; Le", /loss of grain.*mouth/, /happiness/],
  ["9.4", "Le; Ke Sc; Ta", /restless.*happiness from kin/],
  ["9.7", "Ta; Ke Sc; Le", /always brings gain/],
  ["9.8", "Ar; Ke Sc; Le", /Piles.*gain of money/],
  ["9.10", "Ar; Ke Cp; Le", /No happiness from the father/, /destroys enemies/],
  ["9.10", "Le; Ke Ta; Le", /destroys enemies/],
];
const kits: Kit[] = [], BIRTHS = 2500;
beforeAll(async () => {
  const from = Date.UTC(1900, 0, 1), to = Date.UTC(2040, 0, 1);
  await eph.cover(jdFromMs(from) - 3, jdFromMs(to) + 3); await eph.coverSlow();
  let s = 777; const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647);
  for (let i = 0; i < BIRTHS; i++) kits.push(new Kit(makeChart(eph, from + rnd() * (to - from), 8 + rnd() * 27, 69 + rnd() * 27)));
}, 120_000);

test("every rule names a verse, has its own id, and speaks plainly", () => {
  expect(RULES.filter((r) => !/^[1-9]\.([1-9]|1[0-2])$/.test(r.at) || !r.id.startsWith(`chamatkar.${r.at}`)).map((r) => r.id)).toEqual([]);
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
test("by hand, against the Sanskrit verses", () => {
  for (const [at, text, yes, no] of HAND) { const s = said(sky(text), at); expect(s, `${at} in ${text}`).toMatch(yes); if (no) expect(s, `${at} in ${text}`).not.toMatch(no); }
});
