/** Brihat Parashara Hora Shastra: the yoga chapters and the periods. Checked against the library text, against 4,000 births, and by hand. */
import { readFileSync } from "node:fs";
import { beforeAll, expect, test } from "vitest";
import { eph } from "./load.ts";
import { jdFromMs } from "../src/time.ts";
import { makeChart, type Chart } from "../src/chart.ts";
import { dignity, GRAHAS, houseFrom, type Graha } from "../src/zodiac.ts";
import { vargaSign } from "../src/vargas.ts";
import { Kit } from "../src/books/kit.ts";
import { RULES as YOGAS } from "../src/books/bphs-yogas.ts";
import { RULES as PERIODS } from "../src/books/bphs-periods.ts";

const RULES = [...YOGAS, ...PERIODS];
const book = JSON.parse(readFileSync(new URL("../../../library/bphs.json", import.meta.url), "utf8")) as { chapters: { n: number; verses: { n: string }[] }[] };
const verses = new Set(book.chapters.flatMap((c) => c.verses.map((v) => `${c.n}.${v.n}`)));

/** A sky made for the purpose: each planet as [sign, degree]. Those not given stand in the sign named last. */
function sky(asc: number, put: Partial<Record<Graha, [number, number?]>>, rest = 0): Kit {
  const lon = Object.fromEntries(GRAHAS.map((g) => { const [s, d] = put[g] ?? [rest]; return [g, s * 30 + (d ?? 15)]; })) as Record<Graha, number>;
  const signs = Object.fromEntries(GRAHAS.map((g) => [g, Math.floor(lon[g] / 30)])) as Record<Graha, number>;
  const p = Object.fromEntries(GRAHAS.map((g) => [g, { id: g, lon: lon[g], deg: lon[g] % 30, sign: signs[g], house: houseFrom(signs[g], asc), navamsa: vargaSign(9, lon[g]), retro: false, combust: false, dignity: dignity(g, signs[g], lon[g] % 30, signs) }]));
  return new Kit({ asc: asc * 30 + 15, ascSign: asc, p, signs } as unknown as Chart);
}
const rule = (id: string) => { const r = RULES.find((x) => x.id === "bphs." + id); if (!r) throw new Error("no rule " + id); return r; };
const holds = (k: Kit, id: string) => !!rule(id).when(k);

/** Rules too rare to meet in 4,000 births. Each was met among a million made-up skies, but for 35.11 and 83.68, which the Sun's nearness to Mercury forbids, and 35.16, 36.23 and 39.46 (seven planets in one sign, six well placed, six exalted). */
const RARE = new Set(`35.9b 35.9c 35.10a 35.11a 35.11b 35.14c 35.15a 35.15b 35.16a 36.23 39.16 39.29 39.46 41.3 41.4 41.5 41.13 41.26b 42.17a 83.8 83.13 83.15 83.20 83.21 83.25 83.27 83.28 83.29 83.35 83.38 83.39 83.40 83.41 83.42 83.44 83.45 83.46 83.52 83.53 83.54 83.55 83.56 83.58 83.61 83.65 83.67 83.68 83.72 83.73 83.77 83.86 83.88 83.89 83.90 83.91 83.92 83.97 83.100 83.101 83.103 83.105`.split(" "));
/** Periods the verses give to everyone, or state so broadly that most charts meet them. Chapter 61 names a period and nothing else. */
const ALWAYS = /^bphs\.(61\..*|47\.(42\.Ra|69\.Me|75\.Ke)|52\.(58\.SuKe|70\.SuVe)|55\.40\.RaKe|57\.63\.SaRa|59\.61\.KeSa)$/;
const BROAD = /^bphs\.(47\.(45\.Ju|62\.Me|66\.Me)|52\.(32\.SuJu|65\.SuVe)|53\.(32\.MoSa|39\.MoMe|65\.MoSu)|54\.(15\.MaJu|55\.MaVe|57\.MaVe)|55\.(8\.RaJu|21\.RaSa)|56\.(8\.JuSa|65\.JuMa)|57\.(1\.SaSa|71\.SaJu)|58\.(20\.MeSu|47\.MeRa|56\.MeJu|67\.MeSa)|59\.45\.KeRa|60\.(12\.VeSu|13\.VeSu|16\.VeSu|45\.VeJu|52\.VeSa))$/;

const kits: Kit[] = [], BIRTHS = 4000;
beforeAll(async () => {
  const from = Date.UTC(1900, 0, 1), to = Date.UTC(2040, 0, 1);
  await eph.cover(jdFromMs(from) - 3, jdFromMs(to) + 3); await eph.coverSlow();
  let s = 777; const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647), day = (n: number) => Math.floor(rnd() * n);
  for (let i = 0; i < BIRTHS; i++) {
    const c = makeChart(eph, from + rnd() * (to - from), 8 + rnd() * 27, 69 + rnd() * 27);
    // Half the charts carry what the almanac would add, half do not.
    kits.push(new Kit(c, i % 2 ? { weekday: day(7), tithi: 1 + day(30), yoga: day(27), karana: day(11), month: day(12), samvatsara: day(60), season: day(6), gulika: day(12) } : {}));
  }
}, 120_000);

test("every rule names a verse of our library, has its own id, and speaks plainly", () => {
  expect(RULES.filter((r) => !verses.has(r.at)).map((r) => r.id)).toEqual([]);
  expect(RULES.filter((r) => !r.id.startsWith(`bphs.${r.at}`)).map((r) => r.id)).toEqual([]);
  expect(new Set(RULES.map((r) => r.id)).size).toBe(RULES.length);
  expect(RULES.filter((r) => !/^[\x20-\x7e]+$/.test(r.says) || / {2}|undefined|null/.test(r.says) || !/^[A-Z0-9].*\.$/.test(r.says)).map((r) => r.id)).toEqual([]);
  expect(RULES.filter((r) => r.says.split(/\s+/).length > 32).map((r) => `${r.id} ${r.says.split(/\s+/).length}`)).toEqual([]);
  expect(PERIODS.filter((r) => r.kind !== "period" || !r.lords?.length).map((r) => r.id)).toEqual([]);
});
test("plain words of death, illness and loss are marked grave", () => {
  expect(RULES.filter((r) => !r.grave && /\b(death|dies|die|widow|suicide|leprosy|consumption)\b/.test(r.says) && !/after death|does not (kill|itself bring death)/.test(r.says)).map((r) => `${r.id} ${r.says}`)).toEqual([]);
});
test("over 4,000 births nothing fails, facts are always given, and each rule keeps to its rate", () => {
  const seen = new Map<string, number>();
  for (const k of kits) for (const r of RULES) { const y = r.when(k); if (y) { if (!y.because.length || y.because.some((b) => !b || /undefined|NaN|null/.test(b))) throw new Error(`${r.id}: ${y.because}`); seen.set(r.id, (seen.get(r.id) ?? 0) + 1); } }
  expect(RULES.filter((r) => !seen.has(r.id) && !RARE.has(r.id.slice(5))).map((r) => r.id)).toEqual([]);
  expect([...seen].filter(([id, n]) => n > BIRTHS * 0.7 && !ALWAYS.test(id) && !BROAD.test(id)).map(([id, n]) => `${id} ${n}`)).toEqual([]);
  expect(RULES.filter((r) => ALWAYS.test(r.id) && seen.get(r.id) !== BIRTHS).map((r) => r.id)).toEqual([]);
}, 180_000);

test("by hand: named yogas", () => {
  // Gaja Kesari: Jupiter in Cancer, tenth from Libra rising, with Venus beside it. Move Jupiter to the third, or to Capricorn where it falls, and it is gone.
  expect(holds(sky(6, { Ju: [3], Ve: [3], Mo: [8] }), "36.3")).toBe(true);
  expect(holds(sky(6, { Ju: [8], Ve: [8], Mo: [7] }), "36.3")).toBe(false);
  expect(holds(sky(6, { Ju: [9], Ve: [9], Mo: [7] }), "36.3")).toBe(false);
  // Rajju wants all seven in movable signs; the nodes do not count. One planet in Taurus undoes it.
  const movable = { Su: [0], Mo: [3], Ma: [6], Me: [0], Ju: [9], Ve: [0], Sa: [6], Ra: [1], Ke: [7] } as Partial<Record<Graha, [number]>>;
  expect(holds(sky(1, movable), "35.7a")).toBe(true); expect(holds(sky(1, { ...movable, Sa: [1] }), "35.7a")).toBe(false);
  // Shakata: all seven in the 1st and 7th. From another ascendant the same sky is Vihaga, in the 4th and 10th.
  const cart = { Su: [0], Me: [0], Ve: [0], Ma: [0], Mo: [6], Ju: [6], Sa: [6], Ra: [2], Ke: [8] } as Partial<Record<Graha, [number]>>;
  expect([holds(sky(0, cart), "35.9b"), holds(sky(0, cart), "35.9c")]).toEqual([true, false]); expect([holds(sky(3, cart), "35.9b"), holds(sky(3, cart), "35.9c")]).toEqual([false, true]);
  // Gola is all seven in one sign, and only when no other shape is made: in Aries they also make Rajju.
  expect(holds(sky(4, { Ra: [3], Ke: [9] }, 1), "35.16a")).toBe(false);
});
test("by hand: houses, periods and states", () => {
  // Mars in the 7th from Aries rising, and then in the 6th.
  expect(rule("80.18b").when(sky(0, { Ma: [6] }, 2))!.because).toEqual(["Mars in Libra, house 7"]); expect(holds(sky(0, { Ma: [5] }, 2), "80.18b")).toBe(false);
  // Karakamsha: Mars at 29 degrees of Aries is furthest along, and the last ninth of Aries is Sagittarius.
  const self = sky(0, { Ma: [0, 29] }, 2);
  expect(self.karakamsa).toBe(8); expect(holds(self, "33.6a")).toBe(true); expect(holds(self, "33.2a")).toBe(false);
  // Hungry: Saturn beside Venus is enough; Venus at home with Mercury, and nobody hostile near, is not.
  expect(holds(sky(0, { Ve: [3], Sa: [3] }, 11), "45.28.Ve")).toBe(true); expect(holds(sky(0, { Ve: [6], Me: [6], Sa: [1], Mo: [7], Su: [7], Ma: [7], Ju: [7] }, 7), "45.28.Ve")).toBe(false);
  // Ashamed asks for the 5th house: the Moon with Ketu there, and the same pair in the 4th.
  expect(holds(sky(0, { Mo: [4], Ke: [4], Ra: [10] }, 8), "45.22")).toBe(true); expect(holds(sky(0, { Mo: [3], Ke: [3], Ra: [9] }, 8), "45.22")).toBe(false);
  // The twelve states need the time since sunrise, so each planet is in exactly one of them in a true chart.
  const k = kits[0], lies = YOGAS.filter((r) => /^bphs\.45\.(5[2-9]|6[0-3])/.test(r.id) && r.when(k)); expect(lies.length).toBeLessThanOrEqual(1);
});
