/** Which of two signs, or of a sign's two lords, is the stronger: the books' verses and examples, the same rules worked a second time by hand, and the promises any such comparison must keep. */
import { beforeAll, describe, expect, test } from "vitest";
import { eph } from "./load.ts";
import { GRAHAS, makeChart, norm360, type Chart, type Graha } from "../src/index.ts";
import { compareLords, compareSigns, countTo, isHigh, isLow, karakaOrder, oddFooted, orderSigns, signLord, signLords, signView, STRENGTHS, strongerSign, travelled, type SignView, type StrengthId } from "../src/deep/sign-strength.ts";

const SIGNS = "Ar Ta Ge Ca Le Vi Li Sc Sg Cp Aq Pi".split(" "), at = (s: string) => SIGNS.indexOf(s), names = (s: number[]) => s.map((x) => SIGNS[x]).join(" ");
const deg = (s: number, d: number, m = 0, x = 0) => s * 30 + d + m / 60 + x / 3600, SCHOOLS = Object.keys(STRENGTHS) as StrengthId[], TWELVE = [...SIGNS.keys()];
let base: Chart;
beforeAll(async () => { const ms = Date.UTC(1990, 0, 1, 1); await eph.cover(2447892, 2447894); base = makeChart(eph, ms, 28.6, 77.2); });
/** What the rules read: the ascendant and nine longitudes. Planets not named stand where a fixed list puts them. */
const SPARE: Record<Graha, number> = { Su: 275, Mo: 95, Ma: 3, Me: 276, Ju: 65, Ve: 185, Sa: 125, Ra: 155, Ke: 335 };
const view = (asc: number, lons: Partial<Record<Graha, number>>): SignView => { const all = { ...SPARE, ...lons }; return signView({ asc, p: Object.fromEntries(GRAHAS.map((g) => [g, { ...base.p[g], lon: all[g] }])) as Chart["p"] }); };
const BPHS = () => view(deg(10, 16, 28, 5), { Su: deg(9, 29, 36, 53), Mo: deg(2, 22, 6, 58), Ma: deg(1, 0, 56, 21), Me: deg(10, 13, 6, 26), Ju: deg(10, 13, 41, 58), Ve: deg(10, 20, 4, 2), Sa: deg(7, 13, 24, 27), Ra: deg(2, 13, 55, 34), Ke: deg(8, 13, 55, 34) });
const MISHRA = () => view(deg(3, 5, 48), { Su: deg(9, 11, 15), Mo: deg(2, 11, 19, 30), Ma: deg(7, 14, 42, 7), Me: deg(9, 15, 54), Ju: deg(4, 6, 0, 25), Ve: deg(10, 16, 25), Sa: deg(7, 7, 45), Ra: deg(7, 23, 20), Ke: deg(1, 23, 20) });
/** A hundred and fifty skies laid out by a fixed rule; in every third several planets crowd one sign, so that the later steps are reached. */
const skies = (): SignView[] => Array.from({ length: 150 }, (_, i) => { const x = (k: number) => norm360((i + 1) * 137.508 * (k + 1) + k * 41.3 + i * i * 7.77), near = i % 3 === 0 ? (k: number) => norm360(x(0) + (k % 4) * 90 + k * 3.1) : x; return view(x(9), { Su: near(0), Mo: near(1), Ma: near(2), Me: near(3), Ju: near(4), Ve: near(5), Sa: near(6), Ra: x(7), Ke: norm360(x(7) + 180) }); });

describe("the promises of a comparison", () => {
  test("if one sign beats another the other does not beat it, whatever the school", () => {
    for (const v of skies()) for (const r of SCHOOLS) for (const a of TWELVE) for (const b of TWELVE) if (a < b) {
      const x = compareSigns(v, a, b, r), y = compareSigns(v, b, a, r);
      expect(x.by).toBe(y.by);
      if (x.by) expect([x.stronger, x.weaker]).toEqual([y.stronger, y.weaker]); else { expect([x.stronger, y.stronger]).toEqual([a, b]); expect(x.tried.every((t) => Math.abs(t.scores[0] - t.scores[1]) < 1e-9)).toBe(true); }
    }
  });
  test("a sign and its seventh are never level, nor are the two lords of Scorpio or Aquarius", () => {
    for (const v of skies()) for (const r of SCHOOLS) { for (let s = 0; s < 6; s++) expect(compareSigns(v, s, s + 6, r).by).not.toBeNull(); for (const s of [7, 10]) { const [a, b] = signLords(s), w = compareLords(v, a, b, r, s); if (v.sign[a] !== s || v.sign[b] !== s) expect(w.by).not.toBeNull(); expect(signLord(v, s, r)).toBe(compareLords(v, b, a, r, s).by ? compareLords(v, b, a, r, s).stronger : a); } }
  });
  test("the order of the twelve agrees with every pair, and level signs keep their places", () => {
    for (const v of skies()) for (const r of SCHOOLS) {
      const o = orderSigns(v, TWELVE, r); expect([...o].sort((a, b) => a - b)).toEqual(TWELVE);
      for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) { const w = compareSigns(v, o[i], o[j], r); if (w.by) expect(w.stronger).toBe(o[i]); else expect(o[i]).toBeLessThan(o[j]); }
    }
    // Aries, Cancer and Libra all empty and told apart by the number of planets alone: as they were asked, either way round.
    const v = view(5, { Su: 275, Mo: 40, Ma: 41, Me: 42, Ju: 43, Ve: 44, Sa: 45, Ra: 150, Ke: 330 });
    expect(names(orderSigns(v, [0, 3, 6, 1], { signs: ["planets"] }))).toBe("Ta Ar Ca Li"); expect(names(orderSigns(v, [6, 3, 0, 1], { signs: ["planets"] }))).toBe("Ta Li Ca Ar");
  });
});

describe("the two lords of Scorpio and Aquarius, BPHS 46.158-166", () => {
  const lord = (l: Partial<Record<Graha, number>>, s = 7) => signLord(view(5, l), s, "parashara");
  test("one at home and one away: the one away", () => { expect(lord({ Ma: deg(7, 5), Ke: deg(3, 5), Ra: deg(9, 5) })).toBe("Ke"); expect(lord({ Ma: deg(3, 5), Ke: deg(7, 5), Ra: deg(1, 5) })).toBe("Ma"); });
  test("both away: the one in company, and of two in company the one in more", () => {
    expect(lord({ Ma: deg(0, 5), Su: deg(0, 9), Ke: deg(5, 5), Ra: deg(11, 5) })).toBe("Ma");
    expect(lord({ Ma: deg(0, 5), Su: deg(0, 9), Ke: deg(5, 5), Mo: deg(5, 9), Ve: deg(5, 20), Ra: deg(11, 5) })).toBe("Ke");
  });
  test("level in company: dual over fixed over movable", () => { expect(lord({ Ma: deg(0, 5), Ke: deg(4, 5), Ra: deg(10, 5), Sa: deg(8, 1) })).toBe("Ke"); expect(lord({ Ma: deg(8, 5), Ke: deg(4, 5), Ra: deg(10, 5), Sa: deg(1, 1) })).toBe("Ma"); });
  test("level in that too: the longer period", () => {
    // Scorpio counts onward: Mars in Aquarius is 3 years, Ketu in Leo 9; Saturn and Rahu from Aquarius, backward, 6 and 0.
    expect(lord({ Ma: deg(10, 5), Ke: deg(4, 5), Ra: deg(10, 9), Sa: deg(8, 1), Su: deg(4, 9) })).toBe("Ke");
    expect(compareLords(view(5, { Ma: deg(1, 5), Ke: deg(4, 5), Ra: deg(10, 9), Sa: deg(8, 1) }), "Ma", "Ke", "parashara", 7)).toMatchObject({ stronger: "Ke", by: "years" });
  });
  test("an exalted one before all that", () => expect(lord({ Ma: deg(9, 5), Ke: deg(5, 5), Mo: deg(5, 9), Ve: deg(5, 20), Su: deg(5, 21), Ra: deg(11, 5), Me: deg(2, 1) })).toBe("Ma"));
});

describe("the books' own comparisons", () => {
  test("BPHS 46, Santhanam edition", () => {
    const v = BPHS(), by = (a: string, b: string) => { const w = compareSigns(v, at(a), at(b), "parashara"); return `${SIGNS[w.stronger]} by ${w.by}`; };
    // 46.181-182: the empty Pisces over the empty Virgo, because Jupiter is the stronger lord. Virgo has the longer period, so length cannot be the test.
    expect(by("Vi", "Pi")).toBe("Pi by lord-degree"); expect(countTo(5, v.sign.Me)).toBeGreaterThan(countTo(11, v.sign.Ju));
    // 46.175-176: the four fixed signs and the four dual ones, strongest first.
    expect(names(orderSigns(v, [1, 4, 7, 10], "parashara"))).toBe("Aq Ta Sc Le"); expect(names(orderSigns(v, [2, 5, 8, 11], "parashara"))).toBe("Ge Sg Pi Vi");
    expect([by("Aq", "Le"), by("Cp", "Ca")]).toEqual(["Aq by planets", "Cp by planets"]);
    // 46.183-184: Aquarius is the strongest of its trine.
    expect(orderSigns(v, [10, 2, 6], "parashara")[0]).toBe(10);
  });
  test("Jaimini 2.3.6-17, as Suresh Chandra Mishra works it", () => {
    const v = MISHRA(), order = (s: string) => names(orderSigns(v, s.split(" ").map(at), "commentators"));
    expect(karakaOrder(v)[0]).toBe("Ve");
    // 2.4.11-12: the angles, succedents and cadents of Aquarius; Ketu in Taurus is fallen, so Leo with Jupiter goes before.
    expect([order("Ta Le Sc"), order("Pi Ge Vi Sg"), order("Ar Ca Li Cp")]).toEqual(["Sc Le Ta", "Ge Sg Pi Vi", "Cp Ar Li Ca"]);
    // 2.4.24: four sets of trines. Gemini is put before Aquarius, one planet each, as the dual sign, though Aquarius holds the Atmakaraka.
    expect([order("Ca Sc Pi"), order("Le Sg Ar"), order("Vi Cp Ta"), order("Li Aq Ge")]).toEqual(["Sc Pi Ca", "Le Sg Ar", "Cp Ta Vi", "Ge Aq Li"]);
    expect(compareSigns(v, at("Ge"), at("Aq"), "jaimini")).toMatchObject({ stronger: at("Aq"), by: "atmakaraka" });
  });
});

test("Rao's and Parashara's rules worked a second time", () => {
  const LORD: Graha[] = ["Ma", "Ve", "Me", "Mo", "Su", "Me", "Ve", "Ma", "Ju", "Sa", "Sa", "Ju"], HIGH: [Graha, number][] = [["Su", 0], ["Mo", 1], ["Ma", 9], ["Me", 5], ["Ju", 3], ["Ve", 11], ["Sa", 6], ["Ra", 1], ["Ke", 7]];
  // Signs in sight of a sign: for a movable one the fixed but the next, for a fixed one the movable but the last, for a dual one the other duals.
  const SEES = TWELVE.map((s) => TWELVE.filter((t) => (s % 3 === 2 ? t % 3 === 2 && t !== s : s % 3 === 0 ? t % 3 === 1 && t !== s + 1 : t % 3 === 0 && t !== s - 1)));
  const went = (v: SignView, g: Graha) => (g === "Ra" || g === "Ke" ? 30 - v.deg[g] : v.deg[g]), held = (v: SignView, s: number) => GRAHAS.filter((g) => v.sign[g] === s), touch = (v: SignView, g: Graha, s: number) => v.sign[g] === s || SEES[v.sign[g]].includes(s), odd = (s: number) => s % 2 === 0, high = (v: SignView, g: Graha) => HIGH.some(([h, s]) => h === g && v.sign[g] === s);
  const first = (a: number[], b: number[]) => { const i = a.findIndex((x, k) => Math.abs(x - b[k]) > 1e-9); return i < 0 ? 0 : a[i] - b[i]; };
  const two = (v: SignView, s: number, key: (g: Graha) => number[]): Graha => (s !== 7 && s !== 10 ? LORD[s] : ([LORD[s], s === 7 ? "Ke" : "Ra"] as Graha[]).reduce((a, b) => (first(key(b), key(a)) > 0 ? b : a)));
  const friends = (v: SignView, s: number, but?: Graha) => [["Ju"], ["Me"], s === 7 ? ["Ma", "Ke"] : s === 10 ? ["Sa", "Ra"] : [LORD[s]]].filter((set) => set.some((g) => g !== but && touch(v, g as Graha, s))).length;
  const years = (v: SignView, s: number, g: Graha) => { let n = 0, x = s; while (x !== v.sign[g]) { x = (x + (s % 6 < 3 ? 1 : 11)) % 12; n++; } return n || 12; };
  const rao = (v: SignView, s: number) => { const l = two(v, s, (g) => [v.sign[g] === s ? 0 : 1, held(v, v.sign[g]).length, friends(v, v.sign[g], g), +high(v, g), v.sign[g] % 3, went(v, g)]); return [held(v, s).length, friends(v, s), +held(v, s).some((g) => high(v, g)), +(odd(s) !== odd(v.sign[l])), s % 3, went(v, l)]; };
  const parashara = (v: SignView, s: number) => { const l = two(v, s, (g) => [v.sign[g] === s ? 0 : 1, +high(v, g), held(v, v.sign[g]).length, v.sign[g] % 3, years(v, s, g), went(v, g)]); return [held(v, s).length, s % 3, went(v, l)]; };
  for (const v of skies()) for (const [r, by] of [["pvr", rao], ["parashara", parashara]] as const) for (const a of TWELVE) for (const b of TWELVE) if (a !== b) { const d = first(by(v, a), by(v, b)); expect(strongerSign(v, a, b, r), `${r} ${SIGNS[a]} ${SIGNS[b]}`).toBe(d >= 0 ? a : b); }
});

test("the small parts", () => {
  expect(TWELVE.filter(oddFooted).map((s) => SIGNS[s]).join(" ")).toBe("Ar Ta Ge Li Sc Sg");
  // From Taurus onward to Aquarius 9; from Cancer backward to Gemini 1; an even sign goes back when only oddness counts.
  expect([countTo(1, 10), countTo(3, 2), countTo(1, 10, "odd"), countTo(3, 2, "direct"), countTo(4, 4)]).toEqual([9, 1, 3, 11, 0]);
  const v = view(5, { Ra: deg(1, 10), Ke: deg(7, 10), Ve: deg(5, 27), Me: deg(5, 15) });
  expect([travelled(v, "Ra"), travelled(v, "Me")]).toEqual([expect.closeTo(20, 9), expect.closeTo(15, 9)]);
  expect([isHigh(v, "Me"), isLow(v, "Ve"), isHigh(v, "Ra"), isLow(v, "Ke"), isHigh(v, "Ke")]).toEqual([true, true, true, false, true]);
  const g = signView({ asc: 5, p: { ...base.p } }, 1, "gemini"); expect([g.high.Ra, g.high.Ke]).toEqual([2, 8]);
  // Navamsha: 3°20' a part, a fire sign's from Aries, an earth sign's from Capricorn, an air sign's from Libra, a water sign's from Cancer; the part is then stretched to a sign.
  const START = [0, 9, 6, 3];
  for (const c of skies().slice(0, 30)) { const lons = Object.fromEntries(GRAHAS.map((x) => [x, c.sign[x] * 30 + c.deg[x]])) as Record<Graha, number>, n = signView({ asc: 5, p: Object.fromEntries(GRAHAS.map((x) => [x, { ...base.p[x], lon: lons[x] }])) as Chart["p"] }, 9); for (const x of GRAHAS) { const part = Math.floor(c.deg[x] / (10 / 3)); expect(n.sign[x]).toBe((START[c.sign[x] % 4] + part) % 12); expect(n.deg[x]).toBeCloseTo((c.deg[x] - (part * 10) / 3) * 9, 5); } }
});
