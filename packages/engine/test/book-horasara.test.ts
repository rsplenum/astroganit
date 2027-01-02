/** Hora Sara: against 2,500 births, made-up skies, skies made for the rarest verses, and by hand. */
import { beforeAll, expect, test } from "vitest";
import { eph } from "./load.ts";
import { jdFromMs } from "../src/time.ts";
import { makeChart, type Chart } from "../src/chart.ts";
import { dignity, GRAHAS, houseFrom, SEVEN, type Graha } from "../src/zodiac.ts";
import { Kit, type More } from "../src/books/kit.ts";
import { RULES } from "../src/books/horasara.ts";

const BOOK = "horasara", SIGN = ["Ar", "Ta", "Ge", "Cn", "Le", "Vi", "Li", "Sc", "Sg", "Cp", "Aq", "Pi"];
const kit = (asc: number, lon: Record<Graha, number>, combust: Graha[] = [], retro: Graha[] = [], more: More = {}): Kit => {
  const A = Math.floor(asc / 30), signs = Object.fromEntries(GRAHAS.map((g) => [g, Math.floor(lon[g] / 30)])) as Record<Graha, number>;
  return new Kit({ asc, ascSign: A, signs, p: Object.fromEntries(GRAHAS.map((g) => [g, { id: g, lon: lon[g], deg: lon[g] % 30, lat: 0, sign: signs[g], house: houseFrom(signs[g], A), retro: retro.includes(g), combust: combust.includes(g), dignity: dignity(g, signs[g], lon[g] % 30, signs) }])) } as unknown as Chart, more);
};
/** "Ar; Su Le 5, Mo Cn; Ta": Aries rises at 15 degrees, the Sun at 5 Leo, the Moon at 15 Cancer, the rest in the middle of Taurus. */
function sky(text: string, combust: Graha[] = [], retro: Graha[] = [], more: More = {}): Kit {
  const [asc, put, rest] = text.split(";").map((x) => x.trim()), [a, at] = asc.split(" "), lon = Object.fromEntries(GRAHAS.map((g) => [g, SIGN.indexOf(rest ?? "Ta") * 30 + 15])) as Record<Graha, number>;
  for (const x of put.split(",")) { const w = x.trim().split(" "), deg = /^\d/.test(w[w.length - 1]) ? +w.pop()! : 15, s = SIGN.indexOf(w.pop()!); for (const g of w) lon[g as Graha] = s * 30 + deg; }
  return kit(SIGN.indexOf(a) * 30 + +(at ?? 15), lon, combust, retro, more);
}
const held = (k: Kit, at: string) => RULES.filter((r) => r.at === at && r.when(k));
const said = (k: Kit, at: string) => held(k, at).map((r) => r.says);
const whose = (k: Kit, at: string) => held(k, at).map((r) => r.lords!.join("-"));
const marks = (k: Kit, at: string) => held(k, at).map((r) => `${r.grave ?? ""}${{ good: "+", hard: "-", mixed: "~" }[r.tone]}`).join(" ");

/** All seven planets in a few places: no birth or random sky below is sure to show these, so a sky is made for each. */
const MADE: [string, Kit][] = [
  ["6.53", sky("Ar; Su Mo Ma Me Ju Ve Sa Ar 28; Ge")], ["19.37", sky("Ar; Su Mo Ma Me Ju Ve Sa Cp; Ge")], ["24.30", sky("Ar; Su Ar; Ge", [], [], { yoga: 16 })], ["19.33", sky("Ar; Su Mo Ma Me Ju Ve Sa Cn; Ge")],
  ["6.43", sky("Sg; Ju Sg, Su Ma Sa Pi 28, Mo Ta, Me Ve Ar; Ge")], ["6.47", sky("Ar; Su Ma Sa Ar 1, Ju Ve Ta 15, Mo Ar 8, Me Ar 8; Ge")], ["6.57", sky("Ar; Su Me Ar, Sa Ju Ta; Ge")], ["26.38", sky("Ar; Mo Ar, Su Me Ve Sc, Ju Pi, Sa Cn; Ge", ["Su"])],
  ["19.54", sky("Ar; Su Me Ar 29, Ve Ge 10, Mo Le, Ma Li, Ju Sg, Sa Aq; Ta")], ["19.54", sky("Pi; Su Me Ar 29, Ve Ge 10, Mo Le, Ma Li, Ju Sg, Sa Aq; Ta")], ["19.54", sky("Ar; Su Me Ve Ta, Mo Le, Ma Sc, Ju Sa Aq; Ge")], ["19.54", sky("Ar; Su Me Ve Sg, Mo Aq, Ma Ar, Ju Sa Cn; Ge")],
  ["6.22", sky("Ar; Su Mo Ar, Me Ve Ta, Ju Ge; Le", [], [], { gulika: 0 })], ["24.45", sky("Ar; Ma Cn, Sa Le, Ju Pi, Mo Vi, Me Ve Su Cp; Cp")], ["26.27", sky("Ar; Mo Sc, Su Cn, Sa Li, Ma Ta; Le")], ["26.28", sky("Cp; Mo Li, Ma Vi, Sa Cp, Su Ta; Ge")], ["5.30", sky("Ar; Su Me Ve Vi, Mo Ma Ge, Ju Sa Sg 5; Ge", [...SEVEN])],
  ["26.33", sky("Ar; Su Ma Pi, Mo Ra Li, Ju Cn; Ar")], ["24.5", sky("Ar; Sa Li, Su Sc, Ma Cn; Ge", [], [], { gulika: 0 })], ["6.9", sky("Ar; Su Ar, Ra Ju Ma Li, Mo Vi; Ar")], ["6.51", sky("Ar; Me Ju Ve Ar 15, Sa Sg; Ge")], ["6.54", sky("Ar; Su Ju Cn 22, Ma Cp 2, Mo Ar 28; Ge")], ["6.12", sky("Ar; Ma Mo Li, Su Me Sc, Ve Sg, Ju Ta; Ge")], ["19.42", sky("Ar; Su Me Ve Ge, Mo Vi, Ma Sg, Ju Sa Pi; Ta")],
];
const kits: Kit[] = [], BIRTHS = 2500; let seed = 4242; const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
beforeAll(async () => {
  const from = Date.UTC(1900, 0, 1), to = Date.UTC(2040, 0, 1);
  await eph.cover(jdFromMs(from) - 3, jdFromMs(to) + 3); await eph.coverSlow();
  for (let i = 0; i < BIRTHS; i++) kits.push(new Kit(makeChart(eph, from + rnd() * (to - from), 8 + rnd() * 27, 69 + rnd() * 27)));
}, 120_000);

test("every rule has its own id and a verse, and speaks plainly", () => {
  expect(RULES.length).toBeGreaterThan(1400); expect(new Set(RULES.map((r) => r.id)).size).toBe(RULES.length);
  expect(RULES.filter((r) => !/^\d+\.\d+$/.test(r.at) || !r.id.startsWith(`${BOOK}.${r.at}`) || !r.topics.length).map((r) => r.id)).toEqual([]);
  expect(RULES.filter((r) => !/^[A-Z][\x20-\x7e]+\.$/.test(r.says) || / {2}|undefined|null|\bnative\b/.test(r.says) || r.says.split(/\s+/).length > 32).map((r) => `${r.id} ${r.says}`)).toEqual([]);
  expect(RULES.filter((r) => !r.grave && /\b(die|dies|death|killed|lives? (long|a short)|sickly|disabled|cruel|without children)\b/i.test(r.says)).map((r) => `${r.id} ${r.says}`)).toEqual([]);
  expect(RULES.filter((r) => (r.kind === "period") !== !!r.lords?.length).map((r) => r.id)).toEqual([]);
});
test("nothing fails, facts are always given, and every rule is met", () => {
  const seen = new Map<string, number>();
  for (const k of kits) for (const r of RULES) { const y = r.when(k); if (y) { if (!y.because.length || !y.by.length || y.because.some((x) => !x || /undefined|NaN|null/.test(x))) throw new Error(`${r.id}: ${y.because}`); seen.set(r.id, (seen.get(r.id) ?? 0) + 1); } }
  // What a planet's period brings in general holds for everyone; nothing else may.
  expect(RULES.filter((r) => r.kind !== "period" && (seen.get(r.id) ?? 0) > BIRTHS * 0.65).map((r) => r.id)).toEqual([]);
  let left = RULES.filter((r) => !seen.has(r.id) && !MADE.some(([at, k]) => r.at === at && r.when(k)));
  const turn = (x: number) => ((x % 360) + 360) % 360;
  for (let i = 0; i < 120_000 && left.length; i++) {
    const Su = rnd() * 360, Ra = rnd() * 360, lon = { Su, Mo: rnd() * 360, Ma: rnd() * 360, Me: turn(Su + (rnd() * 2 - 1) * 28), Ju: rnd() * 360, Ve: turn(Su + (rnd() * 2 - 1) * 47), Sa: rnd() * 360, Ra, Ke: turn(Ra + 180) };
    const k = kit(rnd() * 360, lon, (["Me", "Ve", "Mo", "Ma", "Ju", "Sa"] as Graha[]).filter((g) => Math.abs(((lon[g] - Su + 540) % 360) - 180) < 10), [], { gulika: Math.floor(rnd() * 12) });
    left = left.filter((r) => !r.when(k));
  }
  expect(left.map((r) => r.id)).toEqual([]);
}, 120_000);
test("the rarest verses hold in the skies they describe", () => { MADE.forEach(([at, k], i) => expect(said(k, at).length, `${i} ${at}`).toBeGreaterThan(0)); });

test("by hand: childhood and the span of life", () => {
  // 5.27: Mars and the Sun in the 7th from the Moon, Rahu rising: ten days. 5.42: the 1st lord with Rahu in the 7th.
  expect(marks(sky("Ge; Mo Ar, Ma Su Li, Ra Ge, Ke Sg; Le"), "5.27")).toBe("death-"); expect(marks(sky("Ar; Ma Ra Li; Ge"), "5.42")).toBe("death-"); expect(marks(sky("Ar; Ma Ra Sc; Ge"), "5.42")).toBe("");
  // 5.49: the 1st lord strong in an angle or trine undoes the dangers: Mars in Capricorn for Aries, not in Cancer, its fall.
  expect(marks(sky("Ar; Ma Cp; Ge"), "5.49")).toBe("death+"); expect(marks(sky("Ar; Ma Cn; Ge"), "5.49")).toBe("");
  // 6.35: all seven planets in the 6th, 8th and 12th: rule, and 58 years.
  expect(marks(sky("Ar; Su Me Ve Vi, Mo Ma Sc, Ju Sa Pi; Ge"), "6.35")).toBe("+ death~"); expect(marks(sky("Ar; Su Me Ve Vi, Mo Ma Sc, Ju Sa Aq; Ge"), "6.35")).toBe("");
  // 6.40: four planets in the first four houses, in the next four, in the last four.
  expect(said(sky("Ar; Su Me Ar, Ve Ta, Mo Ge; Sg"), "6.40")).toEqual(["Lives long.", "Wise and wealthy."]); expect(said(sky("Ar; Su Me Le, Ve Vi, Mo Sc, Ma Ju Sa Ge; Ge"), "6.40")).toEqual(["Lives sixty years."]); expect(said(sky("Ar; Su Me Ve Aq, Mo Sg; Ge"), "6.40")).toEqual(["Life is short."]);
  // 6.45: Mars in the 8th, the Sun rising, Jupiter in an angle: a hundred years.
  expect(said(sky("Ar; Ma Sc, Su Ar, Ju Cn; Ge"), "6.45")).toEqual(["Lives a hundred years."]);
  // 6.55: Muni yoga: Aries: Jupiter at home in the 9th, seen by Mars from Gemini, the Moon in the ninth part of Aries.
  expect(held(sky("Ar; Ju Sg, Ma Ge, Mo Ar 1; Ta"), "6.55").map((r) => r.name)).toEqual(["Muni", "Muni"]); expect(said(sky("Ar; Ju Sg, Ma Cn, Mo Ar 1; Ta"), "6.55")).toEqual([]);
});
test("by hand: periods", () => {
  // 9.5 and 9.6: the Sun in Aries before and after its tenth degree. 9.12 and 9.13: the same in Libra.
  expect([said(sky("Ta; Su Ar 5; Ge"), "9.5").length, said(sky("Ta; Su Ar 5; Ge"), "9.6").length]).toEqual([2, 0]); expect([said(sky("Ta; Su Ar 20; Ge"), "9.5").length, said(sky("Ta; Su Ar 20; Ge"), "9.6").length]).toEqual([0, 2]);
  expect(marks(sky("Ta; Su Li 5; Ge"), "9.12")).toBe("loss- -"); expect(marks(sky("Ta; Su Li 20; Ge"), "9.13")).toBe("+ - conduct-");
  // 11.23 and 24: Mars in the 8th; Mars in the 10th.
  expect(marks(sky("Ar; Ma Sc; Ge"), "11.23")).toBe("- death-"); expect(whose(sky("Ar; Ma Cp; Ge"), "11.24")).toEqual(["Ma"]); expect(said(sky("Ar; Ma Sc; Ge"), "11.24")).toEqual([]);
  // 13.23: Jupiter lost in the Sun's light gives half and half; in its fall it takes the family.
  expect(marks(sky("Ar; Ju Su Ge; Ta", ["Ju"]), "13.23").split(" ")[0]).toBe("~"); expect(marks(sky("Ar; Ju Cp; Ta"), "13.23")).toBe("loss- illness-");
  // 15.14: Saturn in Sagittarius; 15.10 counts Leo in the sign or in the ninth part.
  expect(said(sky("Ar; Sa Sg; Ta"), "15.14").length).toBe(1); expect(said(sky("Ar; Sa Ar 15; Ta"), "15.10").length).toBe(3); expect(said(sky("Ar; Sa Ar 2; Ta"), "15.10")).toEqual([]);
  // 16.9: for Aries the 8th lord is Mars: good in an angle, deadly there with Rahu.
  expect(held(sky("Ar; Ma Cn; Ta"), "16.9").map((r) => `${r.lords} ${r.tone}`)).toEqual(["Ma good"]); expect(held(sky("Ar; Ma Ra Cn; Ta"), "16.9").map((r) => `${r.lords} ${r.grave}`)).toEqual(["Ma death"]);
  // 16.18: Jupiter in Cancer for Aries: Hamsa; nothing for Taurus, where it is no angle.
  expect(held(sky("Ar; Ju Cn; Ge"), "16.18").map((r) => r.name)).toEqual(["Hamsa", "Hamsa"]); expect(said(sky("Ta; Ju Cn; Ge"), "16.18")).toEqual([]);
  // 18.18 and 18.19 belong to the Moon's period, for the verses go through her sub-periods in order.
  expect([whose(kits[0], "18.18"), whose(kits[0], "18.19")]).toEqual([["Mo-Ju"], ["Mo-Ve"]]);
  // 18.57: the 7th lord for Aries is Venus; at 15 Taurus it is in the ninth part of Taurus, its own.
  expect(whose(sky("Ar; Ve Ta; Ge"), "18.57")).toEqual(["Ve"]); expect(whose(sky("Ar; Ve Ar 1; Ge"), "18.57")).toEqual(["Ma"]);
  // 18.58: Aries: 8th lord Mars, 6th lord Mercury: the 6th lord's turn in the 8th lord's period, not the other way.
  expect(whose(sky("Ar; Su Ar; Ge"), "18.58").sort()).toEqual(["Ma-Me"]);
  // 31.4: Mars in Ashwini, a star of Ketu: Ketu's period brings sorrow.
  expect(whose(sky("Ar; Ma Ar 5; Ta"), "31.4")).toContain("Ke"); expect(whose(sky("Ar; Ma Ar 15; Ta"), "31.4")).not.toContain("Ke");
});
test("by hand: yogas", () => {
  // 19.2 to 19.4: the Sun and the nodes do not count beside the Moon.
  const on = (t: string) => ["19.2", "19.3", "19.4"].filter((v) => said(sky(t), v).length).join();
  expect(on("Ar; Mo Cn, Ma Le; Li")).toBe("19.2"); expect(on("Ar; Mo Cn, Ma Ge; Li")).toBe("19.3"); expect(on("Ar; Mo Cn, Ma Ge, Sa Le; Li")).toBe("19.4"); expect(on("Ar; Mo Cn, Su Le; Li")).toBe("");
  // 19.8: nobody beside the Moon and no planet in an angle from her or the ascendant.
  expect(held(sky("Ar; Mo Cn, Su Cn; Ta"), "19.8").map((r) => r.name)).toEqual(["Kemadruma"]); expect(said(sky("Ar; Mo Cn, Su Cn, Ju Li; Ta"), "19.8")).toEqual([]);
  // 19.20: Parvata: every angle and the 9th held, the 8th and 12th empty.
  expect(held(sky("Ar; Su Me Ar, Mo Cn, Ma Li, Sa Cp, Ju Sg; Ta"), "19.20").map((r) => r.name)).toEqual(["Parvata"]); expect(said(sky("Ar; Su Me Ar, Mo Cn, Ma Li, Sa Cp, Ju Sg, Ve Pi; Ta"), "19.20")).toEqual([]);
  // 20.10: sunrise in Leo with Mercury in Virgo, unless the ninth part is one of Venus's: 5 degrees of Leo is in Taurus.
  expect(said(sky("Le 15; Su Le, Me Vi; Ta"), "20.10").length).toBe(1); expect(said(sky("Le 5; Su Le, Me Vi; Ta"), "20.10")).toEqual([]);
  // 20.20: from Mars, Jupiter 5th, the Moon 3rd, the Sun 9th. 20.22: an exalted planet, and the Moon rising in Cancer.
  expect(said(sky("Ta; Ma Ar, Ju Le, Mo Ge, Su Sg; Cp"), "20.20").length).toBe(1); expect(said(sky("Cn; Mo Cn, Sa Li; Ge"), "20.22").length).toBe(1); expect(said(sky("Cn; Mo Cn, Sa Sc; Ge"), "20.22")).toEqual([]);
  // 24.23: the Moon rising in a sign of Saturn, Saturn in an angle, Jupiter in the 12th: begs. 24.27: the Sun in the ninth part of Libra.
  expect(said(sky("Aq; Mo Aq, Sa Le, Ju Cp; Ta"), "24.23")).toEqual(["Lives by begging."]); expect(said(sky("Ar; Mo Aq, Sa Cn, Ju Pi; Ta"), "24.23")).toEqual([]); expect(marks(sky("Ge; Su Ar 21; Ta"), "24.27")).toBe("loss-"); expect(marks(sky("Ge; Su Ar 15; Ta"), "24.27")).toBe("");
});
test("by hand: houses, meetings, work, star and sign", () => {
  // 21.10: the Moon rising is good in Aries, Taurus and Cancer; elsewhere she is hard when weak. 21.40: Saturn rising at home makes a ruler.
  expect(marks(sky("Cn; Mo Cn; Ge"), "21.10")).toBe("+"); expect(marks(sky("Sc; Mo Sc; Ge"), "21.10")).toBe("-"); expect(marks(sky("Ta; Mo Ta; Ge"), "21.10")).toBe("+"); expect(said(sky("Aq; Sa Aq; Ge"), "21.40").length).toBe(1); expect(said(sky("Ar; Sa Ar; Ge"), "21.40")).toEqual([]);
  // 21.27: Jupiter rising lengthens life, but not in Capricorn.
  expect(marks(sky("Sg; Ju Sg; Ge"), "21.27")).toBe("death+ +"); expect(marks(sky("Cp; Ju Cp; Ge"), "21.27")).toBe("");
  // 22.8: the 10th lord for Aries is Saturn; at 15 Aries it is in the ninth part of Leo, so the Sun names the work.
  expect(["22.4", "22.10"].map((v) => said(sky("Ar; Sa Ar 15; Ge"), v).length)).toEqual([1, 0]);
  // 23.15 and 23.25: the Moon with Saturn, in the 10th and elsewhere; Venus with Saturn in the 7th.
  expect(said(sky("Ar; Mo Sa Cp; Ge"), "23.15")).toEqual(["Every kind of wealth."]); expect(marks(sky("Ar; Mo Sa Li; Ge"), "23.15")).toBe("illness- conduct- -"); expect(said(sky("Ar; Ve Sa Li; Ge"), "23.25").length).toBe(1);
  // 23.33: the Moon, Jupiter and Venus together.
  expect(said(sky("Ar; Mo Ju Ve Li; Ge"), "23.33").length).toBe(1);
  // 26.17: Saturn 4th, the Moon 7th, Mars 10th: a fall. 26.51: Pisces rising goes to heaven.
  expect(marks(sky("Ar; Sa Cn, Mo Li, Ma Cp; Ge"), "26.17")).toBe("death-"); expect(said(sky("Pi; Su Ar; Ge"), "26.51")[0]).toBe("After death the soul goes to heaven.");
  // 28.4: the Moon at 15 Taurus is in Rohini, the fourth star. 29.2: and in Taurus. 30: 15 Aries rises in the ninth part of Leo.
  const k = sky("Ar; Mo Ta; Ge"); expect([...Array(27)].flatMap((_, i) => (held(k, `28.${i + 1}`).length ? [i + 1] : []))).toEqual([4]); expect([...Array(12)].flatMap((_, i) => (held(k, `29.${i + 1}`).length ? [i + 1] : []))).toEqual([2]);
  expect(said(k, "30.10")).toEqual(["Years of danger to life or health: 10, 20, 30, 60 and 82."]);
});
