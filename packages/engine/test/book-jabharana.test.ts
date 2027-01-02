/** Jatakabharana: against 2,500 births, made-up skies, skies made for the rarest verses, and by hand. */
import { beforeAll, expect, test } from "vitest";
import { eph } from "./load.ts";
import { jdFromMs } from "../src/time.ts";
import { makeChart, type Chart } from "../src/chart.ts";
import { dignity, GRAHAS, houseFrom, type Graha } from "../src/zodiac.ts";
import { vargaSign } from "../src/vargas.ts";
import { Kit, type More } from "../src/books/kit.ts";
import { RULES } from "../src/books/jabharana.ts";

const BOOK = "jbharana", SIGN = ["Ar", "Ta", "Ge", "Cn", "Le", "Vi", "Li", "Sc", "Sg", "Cp", "Aq", "Pi"];
const kit = (asc: number, lon: Record<Graha, number>, combust: Graha[] = [], retro: Graha[] = [], more: More = {}): Kit => {
  const A = Math.floor(asc / 30), signs = Object.fromEntries(GRAHAS.map((g) => [g, Math.floor(lon[g] / 30)])) as Record<Graha, number>;
  return new Kit({ asc, ascSign: A, signs, p: Object.fromEntries(GRAHAS.map((g) => [g, { id: g, lon: lon[g], deg: lon[g] % 30, lat: 0, sign: signs[g], navamsa: vargaSign(9, lon[g]), house: houseFrom(signs[g], A), retro: retro.includes(g), combust: combust.includes(g), dignity: dignity(g, signs[g], lon[g] % 30, signs) }])) } as unknown as Chart, more);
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

/** Skies too rare to wait for. */
const MADE: [string, Kit][] = [
  ["49.5", sky("Ar; Su Ar, Ma Cp, Ju Cn, Sa Li; Ta")], ["49.11", sky("Cn; Ju Cn, Su Ar 1, Sa Ve Me Ta; Ge")], ["49.20", sky("Ta; Mo Ta, Su Le, Ju Sc, Sa Aq; Le")], ["49.27", sky("Ar; Su Ar, Ju Cn, Sa Mo Li; Ar")], ["49.32", sky("Ar; Me Le 10, Ve Ju Le 5, Su Vi 5, Ma Cp, Sa Sg; Ge")],
  ["49.34", sky("Pi; Ve Pi, Mo Ju Cn, Su Ma Ar; Ar")], ["52.4", sky("Ar 2; Ve Ar 29, Su Ge 5, Me Cn 1, Mo Li, Ju Cp; Ge")], ["61.15", sky("Ar; Ra Ar, Ke Li; Ta")],
  ["49.8", sky("Vi; Me Vi 28, Su Li 20, Ve Sg 1, Ma Sa Cp, Ju Mo Sg; Ge")], ["49.13", sky("Vi; Me Vi 1, Su Le 6, Ve Ge 29, Ma Sa Cp, Mo Ju Pi; Ge")], ["49.14", sky("Le; Su Le, Mo Ar, Sa Aq, Ju Sg, Ma Cp; Le")], ["49.16", sky("Cn; Ju Cn, Ve Cp, Sa Li, Ma Ar; Cp")],
  ["49.19", sky("Ar; Su Ge 4.5, Mo Cn 8.8, Ma Ta 23.3, Me Ta 18.4, Ju Pi 21.9, Ve Ar 21, Sa Ge 28.3; Ar")], ["49.22", sky("Pi; Ve Pi, Ma Cp, Ju Mo Sg; Ar")], ["49.36", sky("Cp; Sa Cp, Su Mo Cn, Ma Sc, Ve Le; Cn")], ["49.52", sky("Ar; Me Ve Ju Su Ta, Sa Mo Ma Li; Ge")],
  ["49.58", sky("Ar; Ve Sg 20, Mo Cp, Su Aq 1, Ma Me Ju Sa Aq; Ge")], ["49.60", sky("Cp; Su Pi 28, Mo Ta 0, Ma Ta 16, Me Ar 19, Ju Ta 5, Ve Ar 0, Sa Ta 8, Ra Cn, Ke Cp; Ta")], ["49.61", sky("Ar; Su Le, Mo Cn, Ju Sc; Le")],
  ["53.40", sky("Ta; Ra Ar, Ke Li; Ta")], ["60.15", sky("Ar; Ju Ra Ar, Mo Ke Li, Ma Sa Cn; Cp")], ["61.11", sky("Ar; Ra Ar, Ke Li; Ge")], ["61.20", sky("Li; Ju Mo Cn, Su Le, Ma Sc, Sa Aq; Le")], ["61.21", sky("Ar; Ju Ar, Su Ma Sa Ge, Me Ve Mo Cn; Ge")],
];
/** Verses that ask for what no sky can show: Mercury and Venus never stand so far from the Sun. */
const NEVER = ["39.4", "39.10", "39.16", "39.22", "39.28", "39.34", "39.40", "42.1", "42.7a", "42.7b", "42.13", "42.19", "42.25a", "42.25b", "42.31a", "42.31b", "42.37", "49.12", "49.23", "49.25", "49.33", "49.62", "53.25", "53.26"].map((x) => `jbharana.${x}`);
const kits: Kit[] = [], BIRTHS = 2500; let seed = 9901; const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647), pick = (n: number, from = 0) => from + Math.floor(rnd() * n);
/** What the almanac would give of the day, drawn by chance but true to the Sun and the Moon. */
const day = (lon: Record<Graha, number>): More => { const gap = (lon.Mo - lon.Su + 360) % 360, half = Math.floor(gap / 6); return { weekday: pick(7), tithi: Math.floor(gap / 12) + 1, yoga: Math.floor(((lon.Mo + lon.Su) % 360) / (360 / 27)), karana: half === 0 ? 10 : half >= 57 ? half - 50 : (half - 1) % 7, month: (Math.floor(lon.Su / 30) + 1) % 12, samvatsara: pick(60), season: Math.floor(((Math.floor(lon.Su / 30) + 1) % 12) / 2), gulika: pick(12) } as More; };
beforeAll(async () => {
  const from = Date.UTC(1900, 0, 1), to = Date.UTC(2040, 0, 1);
  await eph.cover(jdFromMs(from) - 3, jdFromMs(to) + 3); await eph.coverSlow();
  for (let i = 0; i < BIRTHS; i++) { const c = makeChart(eph, from + rnd() * (to - from), 8 + rnd() * 27, 69 + rnd() * 27); kits.push(new Kit(c, day(Object.fromEntries(GRAHAS.map((g) => [g, c.p[g].lon])) as Record<Graha, number>))); }
}, 120_000);

test("every rule has its own id and a verse, and speaks plainly", () => {
  expect(RULES.length).toBeGreaterThan(2100); expect(new Set(RULES.map((r) => r.id)).size).toBe(RULES.length);
  expect(RULES.filter((r) => !/^\d+(\.\d+)+$/.test(r.at) || !r.id.startsWith(`${BOOK}.${r.at}`) || !r.topics.length).map((r) => r.id)).toEqual([]);
  expect(RULES.filter((r) => !/^[A-Z][\x20-\x7e]+\.$/.test(r.says) || / {2}|undefined|null|\bnative\b/.test(r.says) || r.says.split(/\s+/).length > 32).map((r) => `${r.id} ${r.says}`)).toEqual([]);
  expect(RULES.filter((r) => !r.grave && /\b(die|dies|death|killed|lives? (long|a short)|sickly|disabled|cruel|without children)\b/i.test(r.says)).map((r) => `${r.id} ${r.says}`)).toEqual([]);
  expect(RULES.filter((r) => (r.kind === "period") !== !!r.lords?.length).map((r) => r.id)).toEqual([]);
});
test("nothing fails, facts are always given, and every rule is met", () => {
  const seen = new Map<string, number>();
  for (const k of kits) for (const r of RULES) { const y = r.when(k); if (y) { if (!y.because.length || !y.by.length || y.because.some((x) => !x || /undefined|NaN|null/.test(x))) throw new Error(`${r.id}: ${y.because}`); seen.set(r.id, (seen.get(r.id) ?? 0) + 1); } }
  expect(RULES.filter((r) => r.kind !== "period" && (seen.get(r.id) ?? 0) > BIRTHS * 0.67).map((r) => r.id)).toEqual([]);
  let left = RULES.filter((r) => !seen.has(r.id) && !MADE.some(([at, k]) => r.at === at && r.when(k)));
  const turn = (x: number) => ((x % 360) + 360) % 360;
  for (let i = 0; i < 120_000 && left.length; i++) {
    const Su = rnd() * 360, Ra = rnd() * 360, lon = { Su, Mo: rnd() * 360, Ma: rnd() * 360, Me: turn(Su + (rnd() * 2 - 1) * 28), Ju: rnd() * 360, Ve: turn(Su + (rnd() * 2 - 1) * 47), Sa: rnd() * 360, Ra, Ke: turn(Ra + 180) };
    const k = kit(rnd() * 360, lon, (["Me", "Ve", "Mo", "Ma", "Ju", "Sa"] as Graha[]).filter((g) => Math.abs(((lon[g] - Su + 540) % 360) - 180) < 10), (["Ma", "Me", "Ju", "Ve", "Sa"] as Graha[]).filter(() => rnd() < 0.3), day(lon));
    left = left.filter((r) => !r.when(k));
  }
  expect(left.map((r) => r.id)).toEqual(NEVER);
}, 240_000);
test("the rarest verses hold in the skies they describe", () => { MADE.forEach(([at, k], i) => expect(said(k, at).length, `${i} ${at}`).toBeGreaterThan(0)); });

const DAY: More = { weekday: 0, tithi: 11, yoga: 3, month: 0, season: 0, samvatsara: 2, karana: 1 };
test("by hand: the calendar and the stars", () => {
  // 1.3: Shukla, the third year: glad and generous. 8.1: Sunday: brave, of excess bile. 7.11: the 11th tithi: worship and vows. 15.4: Cancer rises: sweet food.
  const k = sky("Cn; Mo Cn 10, Su Ar; Ar", [], [], DAY);
  expect(said(k, "1.3")[0]).toMatch(/^Always glad, very generous/); expect(said(k, "1.4")).toEqual([]); expect(said(k, "8.1")[0]).toMatch(/^Brave, thin-haired/); expect(said(k, "7.11")[0]).toMatch(/^Worships, keeps vows/); expect(said(k, "15.4")[0]).toMatch(/^Eats sweet food/);
  // 9.8: Pushya: devoted to father and mother. 9.44: Mula, which the book takes after the long passage on its knot. 9.53: Revati; the count skips 9.47, which is Abhijit.
  expect(said(k, "9.8")[0]).toMatch(/devoted to father and mother/); const mula = sky("Ar; Mo Sg 5, Su Ge; Le"); expect(marks(mula, "9.44")).toBe("+ conduct-"); expect(marks(mula, "9.45")).toBe("");
  expect(said(sky("Ar; Mo Pi 20; Ge"), "9.53").length).toBe(1); expect(said(sky("Ar; Mo Cp 15; Ge"), "9.48")[0]).toMatch(/^Devoted to study/);
  // 9.25: the second quarter of Mula harms the mother, the fourth is good; in Ashlesha the third harms the mother.
  expect(said(mula, "9.25")).toEqual(["Harm to the mother."]); expect(marks(sky("Ar; Mo Sg 12; Le"), "9.25")).toBe("+"); expect(said(sky("Ar; Mo Cn 25; Ge"), "9.25")).toEqual(["Harm to the mother."]);
  // 16: the Sun's star and the next two are the head; the last six are the feet.
  expect(said(sky("Ar; Su Mo Le; Ge"), "16.3")[0]).toMatch(/^Shines with gems/); expect(said(sky("Ar; Su Ar 5, Mo Pi 20; Ge"), "16.12")[0]).toMatch(/^Works the land/);
});
test("by hand: planets in houses and signs, and together", () => {
  // 30.3: the Sun in the 3rd: few younger siblings. 34.4: Jupiter in the 4th: a ruler's kindness. 37.1: Rahu rising: pain in the head. 46.13: the Moon in Aries: ruled by the spouse.
  const k = sky("Ar; Ra Ar, Ke Li, Ju Cn, Ma Le; Ge"); expect(said(k, "30.3")[0]).toMatch(/few younger brothers/); expect(said(k, "34.4")[0]).toMatch(/ruler's kindness/); expect(marks(k, "37.1")).toBe("- illness- conduct-"); expect(said(k, "30.4")).toEqual([]);
  expect(said(sky("Ar; Mo Ar; Ge"), "46.13")[0]).toMatch(/ruled by the spouse/);
  // 39.2: the Sun in a sign of Mars, seen by the Moon: a giver with many servants. 39.3: by Mars: steady in battle, but cruel.
  expect(said(sky("Ge; Su Ar, Mo Li; Ge"), "39.2")[0]).toMatch(/^A giver with many servants/); expect(marks(sky("Ge; Su Sc, Ma Ta; Ge"), "39.3")).toBe("~ conduct-"); expect(said(sky("Ge; Su Ar, Mo Vi; Ge"), "39.2")).toEqual([]);
  // 47.1: the Sun with the Moon: stone work and machines. 48.2 wants three: the Sun, the Moon and Mercury, and no fourth.
  expect(said(sky("Ar; Su Mo Le; Ge"), "47.1")[0]).toMatch(/^Clever in stone work/); expect(said(sky("Ar; Su Mo Me Le; Ge"), "47.1")).toEqual([]); expect(said(sky("Ar; Su Mo Me Le; Ge"), "48.2").length).toBeGreaterThan(0); expect(said(sky("Ar; Su Mo Me Ve Le; Ge"), "48.2")).toEqual([]);
});
test("by hand: the shapes of the sky, and yogas of the Sun and Moon", () => {
  // 53.15 Rajju: all in movable signs. 53.18 Mala, 53.20 Gada, 53.28 Vapi, 53.29 Yupa. A count of signs (53.40 on) speaks only when no shape does.
  expect(held(sky("Ta; Su Mo Ma Ar, Me Ju Ve Sa Cn; Le"), "53.15").map((r) => r.name)).toEqual(["Rajju"]); expect(held(sky("Ar; Ju Ar, Ve Me Cn, Mo Li, Su Ma Sa Ta; Ta"), "53.18").map((r) => r.name)).toEqual(["Mala"]);
  const gada = sky("Ar; Su Mo Ma Ar, Me Ju Ve Sa Cn, Ra Ta; Le"); expect(said(gada, "53.20").length).toBe(1); expect(said(gada, "53.41")).toEqual([]); expect(said(sky("Ar; Su Mo Ar, Ma Ta, Me Ju Ge, Ve Sa Cn; Le"), "53.29")[0]).toMatch(/^Steady and generous/);
  // 56: Veshi with Mars in the 2nd from the Sun, Voshi in the 12th; the Moon does not count. 57: Sunapha, Anapha, Durudhara, Kemadruma.
  const sun = (t: string) => ["56.2", "56.3", "56.4"].map((v) => held(sky(t), v).length).join(""), moon = (t: string) => ["57.3", "57.4", "57.5", "57.6"].map((v) => held(sky(t), v).length).join("");
  expect(sun("Ar; Su Ar, Ma Ta; Le")).toBe("010"); expect(sun("Ar; Su Ar, Ma Pi; Le")).toBe("100"); expect(sun("Ar; Su Ar, Ma Pi, Sa Ta; Le")).toBe("001"); expect(sun("Ar; Su Ar, Mo Ta; Le")).toBe("000");
  expect(moon("Ar; Mo Ar, Ma Ta; Le")).toBe("1000"); expect(moon("Ar; Mo Ar, Ma Pi; Le")).toBe("0100"); expect(moon("Ar; Mo Ar, Ma Pi, Ju Ta; Le")).toBe("0010"); expect(moon("Ar; Mo Ar, Su Ta; Le")).toBe("0001");
  // 57.9: planets in all four angles turn Kemadruma into the wishing tree.
  expect(said(sky("Ar; Mo Ar, Ju Cn, Sa Li, Ma Cp; Le"), "57.9").length).toBe(1); expect(said(sky("Ar; Mo Ar, Ju Cn, Sa Li; Le"), "57.9")).toEqual([]);
});
test("by hand: kings, great persons and those who leave the world", () => {
  // 49.27: the Sun rising in Aries, Jupiter in Cancer, Saturn and the Moon in Libra. 51.11: Jupiter exalted in an angle, free of the Sun and the Moon; with the Moon there is none (51.19).
  expect(said(sky("Ar; Su Ar, Ju Cn, Sa Mo Li; Ar"), "49.27").length).toBe(1); expect(said(sky("Ar; Su Ar, Ju Cn, Sa Li, Mo Sc; Ar"), "49.27")).toEqual([]);
  expect(said(sky("Cn; Ju Cn, Su Ar, Mo Li; Ge"), "51.11").length).toBe(1); expect(said(sky("Cn; Ju Mo Cn, Su Ar; Ge"), "51.11")).toEqual([]); expect(whose(sky("Cn; Ju Mo Cn, Su Ar; Ge"), "51.19")).toEqual(["Ju"]);
  // 58.2, 58.6: four in one sign; the strongest names the order: Jupiter exalted in Cancer, a restrained ascetic. Three are not enough.
  const four = sky("Ar; Su Ma Ju Sa Cn, Mo Le; Ge"); expect(said(four, "58.2").length).toBe(1); expect(said(four, "58.6")).toEqual(["Leaves the world as a restrained ascetic who keeps his vows."]); expect(said(sky("Ar; Su Ju Sa Cn, Ma Mo Le, Ve Vi, Me Ge; Ta"), "58.2")).toEqual([]);
});
test("by hand: childhood, and how the end comes", () => {
  // 59.13: the Moon in the 6th seen by Saturn and by no gentle planet; Jupiter's look saves. 59.4: Saturn with the Sun and the Moon. 59.51: the Moon in the 8th degree of Aries.
  expect(marks(sky("Ar; Mo Vi, Sa Pi, Ma Cp; Ge"), "59.13")).toBe("death-"); expect(marks(sky("Ar; Mo Vi, Sa Pi, Ju Cp; Ge"), "59.13")).toBe(""); expect(said(sky("Ar; Su Mo Sa Ta; Ge"), "59.4")).toEqual(["Danger to life in the ninth year."]); expect(said(sky("Ar; Mo Ar 7.5; Ge"), "59.51")).toEqual(["Danger to life in the 8th year."]);
  // 61.1: a strong Jupiter rising undoes all. 61.18: exalted there, with Venus in an angle, a hundred years.
  expect(marks(sky("Ar; Ju Ar; Ge"), "61.1")).toBe("death+"); expect(said(sky("Cn; Ju Cn, Ve Li; Ge"), "61.18")).toEqual(["A life of 100 years."]);
  // 79: the Sun in the 8th, fire and bile; Aries there is a movable sign, so in another land. 79.28: Mars, the Sun and Saturn in the 4th, 7th and 10th.
  const k = sky("Vi 5; Su Ar; Ge"); expect([...said(k, "79.1"), ...said(k, "79.4"), ...said(k, "79.2")]).toEqual(["Death comes by fire.", "Death comes from bile.", "Death comes in another land."]);
  expect(said(sky("Ar; Ma Cn, Su Li, Sa Cp; Ge"), "79.28")).toEqual(["Death comes by a weapon, fire or a ruler's anger."]);
  // 80.1: the Moon in Aries: 90 years if a gentle planet looks at it.
  expect(said(sky("Ar; Mo Ar, Ju Le; Ge"), "80.1")).toContain("A span of 90 years."); expect(said(sky("Ar; Mo Ar, Ju Vi; Ge"), "80.1")).not.toContain("A span of 90 years.");
});
test("by hand: periods", () => {
  // 63.4 and 63.5: the Sun before and after its highest point, 10 of Aries. 65.7 and 65.8: Mars in Cancer, and past its lowest point. 66.10 to 66.12: the three stretches of Virgo. 67.16, 67.17: Jupiter in Capricorn to 5 degrees, and on.
  const p = (t: string, ...v: string[]) => v.map((x) => held(sky(t), x).length ? 1 : 0).join("");
  expect(p("Ge; Su Ar 5; Le", "63.4", "63.5")).toBe("10"); expect(p("Ge; Su Ar 15; Le", "63.4", "63.5")).toBe("01"); expect(p("Ge; Ma Cn 29; Le", "65.7", "65.8")).toBe("11"); expect(p("Ge; Ma Cn 27; Le", "65.7", "65.8")).toBe("10");
  expect(["14", "18", "25"].map((d) => p(`Ge; Me Vi ${d}; Le`, "66.10", "66.11", "66.12"))).toEqual(["100", "010", "001"]); expect([p("Ge; Ju Cp 3; Le", "67.16", "67.17"), p("Ge; Ju Cp 6; Le", "67.16", "67.17")]).toEqual(["10", "01"]);
  // 62.7: a planet climbs from its fall to its exaltation. 70.4: backward. 70.9: the 1st lord in the 8th. 78.8: for Aries, Mars with its foe Mercury.
  const way = (t: string) => held(sky(t), "62.7").filter((r) => r.lords![0] === "Sa").map((r) => r.tone); expect(way("Ge; Sa Cn; Le")).toEqual(["good"]); expect(way("Ge; Sa Cp; Le")).toEqual(["hard"]);
  expect(whose(sky("Ar; Sa Li; Ge", [], ["Sa"]), "70.4")).toEqual(["Sa"]); expect(whose(sky("Ar; Ma Sc; Ge"), "70.9")).toEqual(["Ma", "Ma"]); expect(whose(sky("Ar; Su Le; Ge"), "78.8")).toEqual(["Ma-Me"]);
  // 72 to 78: every pair has its word, whatever the chart. 74.5: in Mars's period, Jupiter's part brings strength and money.
  expect(new Set(RULES.filter((r) => /^7[2-8]\.[1-9]$/.test(r.at) && r.lords?.length === 2).map((r) => r.lords!.join())).size).toBeGreaterThanOrEqual(42); expect(held(sky("Ar; Su Le; Ge"), "74.5").map((r) => r.tone)).toEqual(["good"]);
});
