/** Bhavartha Ratnakara: against 2,500 births, 60,000 made-up skies, skies made for the rarest verses, and by hand. */
import { beforeAll, expect, test } from "vitest";
import { eph } from "./load.ts";
import { jdFromMs } from "../src/time.ts";
import { makeChart, type Chart } from "../src/chart.ts";
import { dignity, GRAHAS, houseFrom, type Graha } from "../src/zodiac.ts";
import { Kit } from "../src/books/kit.ts";
import { RULES } from "../src/books/bhavartha.ts";

const BOOK = "bhavartha", SIGN = ["Ar", "Ta", "Ge", "Cn", "Le", "Vi", "Li", "Sc", "Sg", "Cp", "Aq", "Pi"];
const kit = (asc: number, lon: Record<Graha, number>, combust: Graha[] = [], retro: Graha[] = []): Kit => {
  const A = Math.floor(asc / 30), signs = Object.fromEntries(GRAHAS.map((g) => [g, Math.floor(lon[g] / 30)])) as Record<Graha, number>;
  return new Kit({ asc, ascSign: A, signs, p: Object.fromEntries(GRAHAS.map((g) => [g, { id: g, lon: lon[g], deg: lon[g] % 30, lat: 0, sign: signs[g], house: houseFrom(signs[g], A), retro: retro.includes(g), combust: combust.includes(g), dignity: dignity(g, signs[g], lon[g] % 30, signs) }])) } as unknown as Chart);
};
/** "Ar; Su Le 5, Mo Cn; Ta": Aries rises at 15 degrees, the Sun at 5 Leo, the Moon at 15 Cancer, the rest in the middle of Taurus. */
function sky(text: string, combust: Graha[] = [], retro: Graha[] = []): Kit {
  const [asc, put, rest] = text.split(";").map((x) => x.trim()), [a, at] = asc.split(" "), lon = Object.fromEntries(GRAHAS.map((g) => [g, SIGN.indexOf(rest ?? "Ta") * 30 + 15])) as Record<Graha, number>;
  for (const x of put.split(",")) { const w = x.trim().split(" "), deg = /^\d/.test(w[w.length - 1]) ? +w.pop()! : 15, s = SIGN.indexOf(w.pop()!); for (const g of w) lon[g as Graha] = s * 30 + deg; }
  return kit(SIGN.indexOf(a) * 30 + +(at ?? 15), lon, combust, retro);
}
const held = (k: Kit, at: string) => RULES.filter((r) => r.at === at && r.when(k));
const said = (k: Kit, at: string) => held(k, at).map((r) => r.says);
const whose = (k: Kit, at: string) => held(k, at).map((r) => r.lords!.join("-"));

/** Four to nine planets must each keep one place: no birth or random sky below shows these, so a sky is made for each. */
const MADE: [string, string][] = [
  ["1.2.12", "Ta; Mo Ve Li, Me Ju Pi, Su Aq; Cn"], ["1.4.4", "Cn; Ma Ju Mo Le, Su Ve Sc; Ta"], ["1.4.15", "Cn; Mo Ma Cn, Su Me Li, Ve Ta; Ge"], ["1.7.15", "Li; Sa Ju Me Ma Aq, Ra Cn, Ke Cp, Su Cp; Ar"],
  ["1.11.2", "Aq; Ve Ra Aq, Ke Le, Su Sc; Ta"], ["1.12.6", "Pi; Ju Le, Ve Li, Sa Sc, Mo Ma Cp, Su Vi; Ge"], ["1.12.13", "Pi; Mo Ta, Su Le, Me Vi, Ve Li, Ju Sg, Sa Aq, Ma Cp; Ge"], ["1.12.14", "Pi; Mo Ta, Su Le, Me Vi, Ve Li, Ju Sg, Sa Aq; Ge"],
  ["1.1.17", "Ar; Su Ma Ju Ve Sg, Sa Li; Cp"], ["9.1.22", "Cn; Su Ar, Ju Mo Cn, Sa Li, Ma Cp; Ta"], ["13.5", "Ar; Mo Ar, Ma Ta, Ra Ge, Su Cn, Me Le, Ve Vi, Ju Li, Sa Sc, Ke Sg"], ["13.6", "Pi; Su Ra Ar, Me Ta, Ve Ge, Mo Cn, Ma Le, Ju Vi, Ke Li, Sa Sc"],
  ["1.2.11", "Ta; Su Sa Me Ma Cp, Ra Aq, Ke Le; Ge"], ["1.4.7", "Cn; Me Ve Mo Ta, Ju Cn, Su Sa Ar; Ge"], ["1.7.11", "Li; Ju Ta, Sa Ge, Su Ma Me Le; Cp"], ["1.10.8", "Cp; Su Mo Me Cp, Ma Ve Sg; Ge"], ["1.12.8", "Pi; Sa Mo Pi, Ma Cp, Su Ve Le; Ge"], ["1.12.10", "Pi; Su Me Ju Mo Ma Ge, Ve Ta; Ar"], ["8.10", "Cn; Mo Ju Ve Ma Ar; Ta"],
];
/** What the text says of every chart, or nearly: Saturn and Venus in each other's periods, the Sun in company, hard planets that rule or hold an angle. */
const COMMON = ["11.1a", "11.1b", "11.23a", "12.6f", "12.6g"].map((x) => `${BOOK}.${x}`);
const kits: Kit[] = [], BIRTHS = 2500; let seed = 4242; const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
beforeAll(async () => {
  const from = Date.UTC(1900, 0, 1), to = Date.UTC(2040, 0, 1);
  await eph.cover(jdFromMs(from) - 3, jdFromMs(to) + 3); await eph.coverSlow();
  for (let i = 0; i < BIRTHS; i++) kits.push(new Kit(makeChart(eph, from + rnd() * (to - from), 8 + rnd() * 27, 69 + rnd() * 27)));
}, 120_000);

test("every rule has its own id and a verse, and speaks plainly", () => {
  expect(RULES.length).toBeGreaterThan(900); expect(new Set(RULES.map((r) => r.id)).size).toBe(RULES.length);
  expect(RULES.filter((r) => !/^\d+(\.\d+){1,2}$/.test(r.at) || !r.id.startsWith(`${BOOK}.${r.at}`)).map((r) => r.id)).toEqual([]);
  expect(RULES.filter((r) => !/^[A-Z][\x20-\x7e]+\.$/.test(r.says) || / {2}|undefined|null|\bnative\b/.test(r.says) || r.says.split(/\s+/).length > 32).map((r) => `${r.id} ${r.says}`)).toEqual([]);
  expect(RULES.filter((r) => !r.grave && /\b(die|dies|end life|lives? (long|a short)|smallpox|wounds|strips|ruins)\b/i.test(r.says)).map((r) => `${r.id} ${r.says}`)).toEqual([]);
  expect(RULES.filter((r) => (r.kind === "period") !== !!r.lords?.length).map((r) => r.id)).toEqual([]);
});
test("nothing fails, facts are always given, and every rule is met", () => {
  const seen = new Map<string, number>();
  for (const k of kits) for (const r of RULES) { const y = r.when(k); if (y) { if (!y.because.length || !y.by.length || y.because.some((x) => !x || /undefined|NaN|null/.test(x))) throw new Error(`${r.id}: ${y.because}`); seen.set(r.id, (seen.get(r.id) ?? 0) + 1); } }
  expect([...seen].filter(([id, n]) => n > BIRTHS * 0.62 && !COMMON.includes(id)).map(([id, n]) => `${id} ${n}`)).toEqual([]);
  let left = RULES.filter((r) => !seen.has(r.id));
  const turn = (x: number) => ((x % 360) + 360) % 360;
  for (let i = 0; i < 60_000 && left.length; i++) {
    const Su = rnd() * 360, Ra = rnd() * 360, k = kit(rnd() * 360, { Su, Mo: rnd() * 360, Ma: rnd() * 360, Me: turn(Su + (rnd() * 2 - 1) * 28), Ju: rnd() * 360, Ve: turn(Su + (rnd() * 2 - 1) * 47), Sa: rnd() * 360, Ra, Ke: turn(Ra + 180) });
    left = left.filter((r) => !r.when(k));
  }
  const made = MADE.map(([at, text]) => [at, sky(text)] as const);
  expect(left.filter((r) => !made.some(([at, k]) => r.at === at && r.when(k))).map((r) => r.id)).toEqual([]);
}, 90_000);
test("the rarest verses hold in the skies they describe", () => { for (const [at, text] of MADE) expect(said(sky(text), at).length, at).toBeGreaterThan(0); });

test("by hand: the rising signs", () => {
  // 1.1.3: for Aries, Jupiter in the 10th may kill; for Taurus the verse says nothing.
  expect(held(sky("Ar; Ju Cp; Ge"), "1.1.3").map((r) => r.grave)).toEqual(["death"]); expect(said(sky("Ta; Ju Aq; Ge"), "1.1.3")).toEqual([]);
  // 1.1.7: the 2nd lord in the 12th is good for Aries alone.
  expect(said(sky("Ar; Ve Pi; Ge"), "1.1.7")).toEqual(["The second lord turns good in the twelfth."]); expect(said(sky("Ta; Me Ar; Ge"), "1.1.7")).toEqual(["The second lord does no good in the twelfth."]);
  // 1.1.18 and 19: Venus and the Sun rising in Aries lift, unless Jupiter looks at them from Libra; the Sun is then the better for it.
  expect(said(sky("Ar; Ve Su Ar, Ju Ge; Ge"), "1.1.18").length).toBe(1); expect(said(sky("Ar; Ve Su Ar, Ju Li; Ge"), "1.1.18")).toEqual([]); expect(said(sky("Ar; Ve Su Ar, Ju Li; Ge"), "1.1.19").length).toBe(2);
  // 1.2.5 and 6: for Taurus, Jupiter and Mercury facing each other bring wealth; Mars with either undoes it.
  expect(said(sky("Ta; Ju Vi, Me Pi, Ma Cn; Ge"), "1.2.5").length).toBe(1); const spoilt = sky("Ta; Ju Vi, Me Pi, Ma Pi; Ge"); expect(said(spoilt, "1.2.5")).toEqual([]); expect(said(spoilt, "1.2.6").length).toBe(1);
  // 1.2.14 and 15: the Moon rising keeps wealth from Taurus and brings fortune to the rest.
  expect(said(sky("Ta; Mo Ta; Ge"), "1.2.14").length).toBe(1); expect(said(sky("Ta; Mo Ta; Ge"), "1.2.15")).toEqual([]); expect(said(sky("Le; Mo Le; Ge"), "1.2.15")).toEqual(["Fortunate."]);
  // 1.3.4: Gemini, Mars in the 2nd, Moon and Saturn in the 8th: Saturn's period is mixed, Mars's brings wealth. 1.3.6: move Saturn beside Mars and both periods take it.
  expect(held(sky("Ge; Ma Cn, Mo Sa Cp; Ta"), "1.3.4").map((r) => `${r.lords} ${r.tone}`)).toEqual(["Sa mixed", "Ma good"]); expect(held(sky("Ge; Ma Sa Cn, Mo Cp; Ta"), "1.3.6").map((r) => `${r.lords} ${r.grave}`)).toEqual(["Ma loss", "Sa loss"]);
  // 1.4.10 to 13: the Moon rising in Cancer with Jupiter there, Mars in Capricorn, Saturn in Libra, the Sun in Aries.
  expect(["1.4.10", "1.4.11", "1.4.12", "1.4.13"].map((v) => said(sky("Cn; Mo Ju Cn, Ma Cp, Sa Li, Su Ar; Ta"), v).length)).toEqual([1, 1, 1, 1]);
  // 1.7.4: for Libra, Jupiter and Venus together: the sub-period of each in the other's period.
  expect(whose(sky("Li; Ju Ve Cn; Ta"), "1.7.4")).toEqual(["Ju-Ve", "Ve-Ju"]); expect(whose(sky("Li; Ju Cn, Ve Le; Ta"), "1.7.4")).toEqual([]);
  // 1.9.2: Saturn in the 11th lifts Sagittarius only.
  expect(held(sky("Sg; Sa Li; Ta"), "1.9.2").map((r) => r.tone)).toEqual(["good"]); expect(held(sky("Cp; Sa Sc; Ta"), "1.9.2").map((r) => r.tone)).toEqual(["mixed"]);
  // 1.12.10: Pisces, four planets in the 4th; with Venus there too the verse does not hold.
  expect(whose(sky("Pi; Me Ju Mo Ma Ge; Ta"), "1.12.10")).toEqual(["Me", "Ju", "Mo", "Ma"]); expect(whose(sky("Pi; Me Ju Mo Ma Ve Ge; Ta"), "1.12.10")).toEqual([]);
});
test("by hand: wealth, houses and raja yogas", () => {
  // 2.1.2: Aries: the 2nd lord Venus in Leo and the 5th lord, the Sun, in Taurus. (No real sky: they are too far apart; the verse is about lords.) 2.2.2: Leo: Mercury in Cancer, the Moon in Virgo.
  expect(said(sky("Ar; Ve Le, Su Ta; Ge"), "2.1.2")).toEqual(["Earns much wealth."]); expect(said(sky("Le; Me Cn, Mo Vi; Ta"), "2.2.2")).toEqual(["Always poor."]);
  // 2.1.3 to 5: Aries: Venus and Saturn, lords of the 2nd and 11th, with the Sun (5th lord), with the Moon (4th lord), with Jupiter (lord of 9th and 12th).
  expect(["2.1.3", "2.1.4", "2.1.5"].map((v) => said(sky("Ar; Ve Sa Su Ge; Ta"), v).length)).toEqual([1, 0, 0]); expect(["2.1.3", "2.1.4", "2.1.5"].map((v) => said(sky("Ar; Ve Sa Mo Ge; Ta"), v).length)).toEqual([0, 1, 0]); expect(said(sky("Ar; Ve Sa Ju Ge; Ta"), "2.1.5").length).toBe(1);
  // 2.3.3: the Sun and Mercury in the 2nd know astrology; seen by Saturn from the 8th, mathematics too.
  expect(said(sky("Ar; Su Me Ta, Sa Sc; Ge"), "2.3.3").length).toBe(2); expect(said(sky("Ar; Su Me Ta; Ge"), "2.3.3").length).toBe(1);
  // 3.10: the 3rd lord in the 6th takes brothers; a gentle Venus in the 8th puts it off.
  expect(held(sky("Ar; Me Vi, Su Vi, Mo Le, Ju Ta, Ve Ta; Ta"), "3.10").map((r) => r.tone)).toEqual(["hard"]); expect(held(sky("Ar; Me Vi, Ve Sc; Ta"), "3.10").map((r) => r.tone)).toEqual(["mixed"]);
  // 4.10: lords of the 4th and 9th in each other's houses: Aries, the Moon in Sagittarius, Jupiter in Cancer.
  expect(held(sky("Ar; Mo Sg, Ju Cn; Ta"), "4.10").map((r) => r.name)).toEqual(["Bhagya Vahana"]); expect(said(sky("Ar; Mo Sg, Ju Cn; Ta"), "4.11")).toEqual([]);
  // 5.3 and 5.4: Aries: Mars and Mercury (1st and 6th lords) together with Jupiter: no illness.
  expect(said(sky("Ar; Ma Me Ju Ge; Ta"), "5.4")).toEqual(["Free of illness."]);
  // 7.6: the 9th lord in the 9th with the Sun shortens the father's life; in the 11th it lengthens it.
  expect(held(sky("Ar; Su Ju Sg; Ta"), "7.6").map((r) => `${r.grave} ${r.tone} ${r.topics}`)).toEqual(["death hard father"]); expect(held(sky("Ar; Ju Aq; Ta"), "7.6").map((r) => r.tone)).toEqual(["good"]);
  // 8.2: eight planets in four signs, two and two.
  expect(said(sky("Ar; Su Me Ar, Mo Ma Ta, Ju Ve Ge, Sa Ra Cn, Ke Cp; Ta"), "8.2").length).toBe(1);
  // 9.1.8: the 9th lord in the 8th brings its period no fame, but Jupiter there as 9th lord is a great fortune.
  expect(whose(sky("Ta; Sa Sg; Ge"), "9.1.8")).toEqual(["Sa"]); expect(held(sky("Ar; Ju Sc; Ge"), "9.1.8").map((r) => r.says)).toEqual(["Highly fortunate."]);
  // 9.1.9 and 10: Taurus: Jupiter (8th) and Saturn (9th) together: Jupiter's period gives, Saturn's gives only in Jupiter's sub-period.
  expect(whose(sky("Ta; Ju Sa Ge; Ar"), "9.1.9")).toEqual(["Ju"]); expect(whose(sky("Ta; Ju Sa Ge; Ar"), "9.1.10")).toEqual(["Sa", "Sa-Ju"]);
});
test("by hand: the end of life, periods, garlands", () => {
  // 10.1: Cancer: the 2nd lord is the Sun and the 12th Mercury; each ends life in the other's period.
  expect(whose(sky("Cn; Su Ar; Ta"), "10.1")).toEqual(["Me-Su", "Su-Me"]);
  // 10.15: Mercury and Venus in the 5th. 10.16: Mars in the 5th counts only where it rules the 6th, 8th or 12th: Aries, not Cancer.
  expect(whose(sky("Ar; Me Ve Le; Ta"), "10.15")).toEqual(["Me-Ve", "Ve-Me"]); expect(whose(sky("Ar; Ma Le; Ta"), "10.16")).toEqual(["Ma"]); expect(whose(sky("Cn; Ma Sc; Ta"), "10.16")).toEqual([]);
  // 11.1 and 11.2: Saturn and Venus in each other's periods are bad, but not for Sagittarius and Pisces.
  expect(held(sky("Ar; Su Ar"), "11.1").map((r) => r.tone)).toEqual(["hard", "hard"]); expect(held(sky("Pi; Su Ar"), "11.1")).toEqual([]); expect(held(sky("Pi; Su Ar"), "11.2").map((r) => r.tone)).toEqual(["good", "good"]);
  // 11.16: Jupiter and Saturn facing each other: Saturn's period shines, Jupiter's is ordinary.
  expect(held(sky("Ar; Ju Cn, Sa Cp; Ta"), "11.16").map((r) => `${r.lords} ${r.tone}`)).toEqual(["Sa good", "Ju mixed"]);
  // 13.1: the seven planets fill houses 1 to 5; an empty house among them breaks the garland.
  expect(held(sky("Ar; Su Me Ar, Ve Ta, Mo Ge, Ma Ju Cn, Sa Le; Le"), "13.1").map((r) => r.name)).toEqual(["Panchagraha Malika"]); expect(held(sky("Ar; Su Me Ve Ar, Mo Ge, Ma Ju Cn, Sa Le; Le"), "13.1")).toEqual([]);
  // 13.10 and 11: Mars, lord of the ascendant and the 8th for Aries, in an even sign gives the trine first; in an odd sign, last.
  expect(whose(sky("Ar; Ma Cn; Ge"), "13.10")).toContain("Ma"); expect(whose(sky("Ar; Ma Le; Ta"), "13.10")).not.toContain("Ma"); expect(whose(sky("Ar; Ma Le; Ta"), "13.11")).toContain("Ma");
});
