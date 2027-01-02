/** Jataka Tattva: against 2,500 births, made-up skies, skies made for the rarest verses, and by hand. */
import { beforeAll, expect, test } from "vitest";
import { eph } from "./load.ts";
import { jdFromMs } from "../src/time.ts";
import { makeChart, type Chart } from "../src/chart.ts";
import { dignity, GRAHAS, houseFrom, SEVEN, type Graha } from "../src/zodiac.ts";
import { vargaSign } from "../src/vargas.ts";
import { Kit, type More } from "../src/books/kit.ts";
import { RULES } from "../src/books/jtattva.ts";

const BOOK = "jtattva", SIGN = ["Ar", "Ta", "Ge", "Cn", "Le", "Vi", "Li", "Sc", "Sg", "Cp", "Aq", "Pi"];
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

/** Skies of kings, of planets high in rank, and some that need Gulika: too rare to wait for. */
const MADE: [string, Kit][] = [
  ["3.2.117", sky("Ar; Me Pi 2, Mo Sc, Ma Cn, Sa Ar, Ve Cp 28, Su Aq 12; Ge")],
  ["3.10.72", sky("Ar; Ju Ar, Me Ma Sa Ta; Ge")], ["3.10.94", sky("Ge; Ju Ta, Sa Ar, Su Ge; Le")], ["3.10.95", sky("Ar; Su Ar, Mo Ta, Ma Cp, Ju Cn, Ve Pi, Sa Li; Ar")], ["3.10.102", sky("Vi; Sa Ta, Ma Cp, Me Ju Ve Cp; Sc")],
  ["3.10.113", sky("Ar; Su Le 29, Mo Cn, Ma Ar, Me Vi, Ju Sg, Ve Li 5, Sa Aq; Ta")], ["3.10.114", sky("Ge; Su Ar 5, Me Ta 1, Ve Aq 25, Mo Ju Le, Ma Cn, Sa Li; Ge")],
  ["3.10.125", sky("Ar; Mo Cn, Su Ar, Sa Li; Ge")], ["3.10.126", sky("Cp; Mo Cn, Su Ar, Ma Cp; Ge")], ["3.10.127", sky("Cn; Mo Ju Cn, Sa Li; Ge")], ["3.10.128", sky("Cn; Mo Ju Cn, Ma Cp; Ge")], ["3.10.129", sky("Li; Mo Cn, Sa Li, Ma Cp; Ge")],
  ["3.10.138", sky("Cp; Sa Ma Cp, Su Mo Sg; Ge")], ["3.10.139", sky("Cp; Mo Ma Cp, Su Sg; Ge")], ["3.10.141", sky("Ta; Mo Ta, Su Le, Sa Aq, Ju Sc; Ge")], ["3.10.149", sky("Vi; Me Vi 2, Ve Ge 28, Su Le 1, Mo Ju Pi, Sa Ma Cp; Ge")],
  ["3.10.152", sky("Cn; Sa Ma Li, Me Ju Ve Su Ar; Ge")], ["3.10.153", sky("Aq; Ve Aq 28, Su Ar 5, Mo Ta, Ju Cn, Sa Li; Ge")], ["3.10.203", sky("Ar; Su Li, Ma Cn, Sa Ar, Mo Ju Sc, Me Vi, Ve Vi; Ge")],
  ["3.6.154", sky("Ar; Ma Ar; Ge", [], [], { gulika: 4 })], ["3.9.22", sky("Ar; Ve Ma Le; Ge", [], [], { gulika: 4 })], ["3.4.143", sky("Ar; Ma Sa Ra Le, Ke Aq; Ge", [], [], { gulika: 4 })],
  ["3.2.14", sky("Ar; Me Ar 29, Ve Cn 1, Su Ta 26, Mo Li, Ju Cp; Ge")], ["3.5.171", sky("Sg; Su Ma Ar 0.05, Ju Le 17.55, Ve Aq 20; Ge")], ["3.8.13", sky("Vi; Su Le 0.05, Ma Ar 0.05, Sa Li 0.05, Mo Sg, Ra Ta, Ke Sc; Vi")],
  ["3.10.142", sky("Cp; Sa Cp, Mo Pi, Ma Ge, Me Vi, Ju Sg; Le")], ["3.10.144", sky("Pi; Mo Pi, Sa Aq, Ma Cp, Su Le; Ge")], ["3.10.148", sky("Cp; Sa Cp, Su Le, Mo Cn, Ma Ar, Me Ge, Ve Li; Ge")],
  ["3.5.98", sky("Sc; Ma Ju Ar, Sa Ge, Su Me Sc; Ta")],
  ["3.5.99", sky("Li; Su Li, Ma Ta, Sa Pi, Ra Aq, Ke Le; Ge")],
  ["3.5.100", sky("Ar; Ra Vi, Ke Pi, Ma Ju Sc, Sa Mo Le; Ge")],
  ["3.10.175", sky("Ar; Su Ar 5, Sa Ar 22; Ge")], ["3.1.257", sky("Le; Su Mo Le, Ma Aq, Sa Sc; Ge")],
  ["3.10.204", sky("Ar; Ra Ar, Ke Mo Li, Su Me Ju Ve Ge; Ge", ["Me", "Ju", "Ve"])],
];
/** 3.5.71 asks for Mercury exalted and rising, Venus in the 12th and the 2nd lord high in rank: that lord is Venus herself, in Leo, where she never reaches it. */
const NEVER = [`${BOOK}.3.5.71`];
const kits: Kit[] = [], BIRTHS = 2500; let seed = 4242; const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
beforeAll(async () => {
  const from = Date.UTC(1900, 0, 1), to = Date.UTC(2040, 0, 1);
  await eph.cover(jdFromMs(from) - 3, jdFromMs(to) + 3); await eph.coverSlow();
  for (let i = 0; i < BIRTHS; i++) kits.push(new Kit(makeChart(eph, from + rnd() * (to - from), 8 + rnd() * 27, 69 + rnd() * 27)));
}, 120_000);

test("every rule has its own id and a verse, and speaks plainly", () => {
  expect(RULES.length).toBeGreaterThan(1500); expect(new Set(RULES.map((r) => r.id)).size).toBe(RULES.length);
  expect(RULES.filter((r) => !/^\d+(\.\d+)+$/.test(r.at) || !r.id.startsWith(`${BOOK}.${r.at}`) || !r.topics.length).map((r) => r.id)).toEqual([]);
  expect(RULES.filter((r) => !/^[A-Z][\x20-\x7e]+\.$/.test(r.says) || / {2}|undefined|null|\bnative\b/.test(r.says) || r.says.split(/\s+/).length > 32).map((r) => `${r.id} ${r.says}`)).toEqual([]);
  expect(RULES.filter((r) => !r.grave && /\b(die|dies|death|killed|lives? (long|a short)|sickly|disabled|cruel|without children)\b/i.test(r.says)).map((r) => `${r.id} ${r.says}`)).toEqual([]);
  expect(RULES.filter((r) => (r.kind === "period") !== !!r.lords?.length).map((r) => r.id)).toEqual([]);
});
test("nothing fails, facts are always given, and every rule is met", () => {
  const seen = new Map<string, number>();
  for (const k of kits) for (const r of RULES) { const y = r.when(k); if (y) { if (!y.because.length || !y.by.length || y.because.some((x) => !x || /undefined|NaN|null/.test(x))) throw new Error(`${r.id}: ${y.because}`); seen.set(r.id, (seen.get(r.id) ?? 0) + 1); } }
  // What a planet's period brings in general holds for everyone; nothing else may.
  // These four give two or more ways with "or" (va) between them, so most births have one.
  const WIDE = /^jtattva\.(3\.2\.124|3\.7\.72|3\.9\.16|3\.10\.10)$/;
  expect(RULES.filter((r) => r.kind !== "period" && !WIDE.test(r.id) && (seen.get(r.id) ?? 0) > BIRTHS * 0.65).map((r) => r.id)).toEqual([]);
  expect(RULES.filter((r) => r.kind !== "period" && (seen.get(r.id) ?? 0) > BIRTHS * 0.85).map((r) => r.id)).toEqual([]);
  let left = RULES.filter((r) => !seen.has(r.id) && !MADE.some(([at, k]) => r.at === at && r.when(k)));
  const turn = (x: number) => ((x % 360) + 360) % 360;
  for (let i = 0; i < 120_000 && left.length; i++) {
    const Su = rnd() * 360, Ra = rnd() * 360, lon = { Su, Mo: rnd() * 360, Ma: rnd() * 360, Me: turn(Su + (rnd() * 2 - 1) * 28), Ju: rnd() * 360, Ve: turn(Su + (rnd() * 2 - 1) * 47), Sa: rnd() * 360, Ra, Ke: turn(Ra + 180) };
    const k = kit(rnd() * 360, lon, (["Me", "Ve", "Mo", "Ma", "Ju", "Sa"] as Graha[]).filter((g) => Math.abs(((lon[g] - Su + 540) % 360) - 180) < 10), [], { gulika: Math.floor(rnd() * 12) });
    left = left.filter((r) => !r.when(k));
  }
  expect(left.map((r) => r.id)).toEqual(NEVER);
}, 120_000);
test("the rarest verses hold in the skies they describe", () => { MADE.forEach(([at, k], i) => expect(said(k, at).length, `${i} ${at}`).toBeGreaterThan(0)); });

test("by hand: body, mind and children", () => {
  // 3.1.213 to 215: Jupiter with Saturn, the 1st lord with Saturn, the 1st lord weak: lazy.
  expect(said(sky("Ar; Ju Sa Ge; Le"), "3.1.213")).toEqual(["Lazy."]); expect(said(sky("Ar; Ma Sa Ge; Le"), "3.1.214")).toEqual(["Lazy."]); expect(said(sky("Ar; Ma Cn; Le"), "3.1.215")).toEqual(["Lazy."]); expect(said(sky("Ar; Ma Cp; Le"), "3.1.215")).toEqual([]);
  // 3.1.301: the 2nd lord in an angle with a gentle planet: for Aries, Venus and Jupiter in Cancer, not in Leo.
  expect(said(sky("Ar; Ve Ju Cn; Ge"), "3.1.301")).toEqual(["A handsome face."]); expect(said(sky("Ar; Ve Ju Le; Ge"), "3.1.301")).toEqual([]);
  // 3.1.105: Ketu in the Karakamsa. The Sun at 29 degrees of Aries is the atmakaraka, in the ninth part of Sagittarius; Ketu at 29 of Leo is there too.
  expect(marks(sky("Ar; Su Ar 29, Ke Le 29, Ra Aq 29; Ge"), "3.1.105")).toBe("conduct-"); expect(marks(sky("Ar; Su Ar 29, Ke Le 2, Ra Aq 2; Ge"), "3.1.105")).toBe("");
  // 3.1.242: the Sun with Rahu rising, Saturn and Mars in trines. 3.2.95: for Aries, Jupiter and Saturn rule the 12th and 10th. 3.4.116: for Capricorn, Mars beside Saturn in Aquarius, a foe; for Aries, the Moon beside Saturn in Taurus is exalted, so nothing.
  expect(marks(sky("Ar; Su Ra Ar, Ke Li, Sa Le, Ma Sg; Ge"), "3.1.242")).toBe("illness-"); expect(marks(sky("Ar; Su Ra Ar, Ke Li, Sa Le, Ma Cp; Ge"), "3.1.242")).toBe("");
  expect(said(sky("Ar; Ju Sa Le; Ge"), "3.2.95")).toEqual(["Money is lost through the father."]); expect(said(sky("Ar; Ju Le, Sa Vi; Ge"), "3.2.95")).toEqual([]);
  expect(said(sky("Cp; Ma Sa Aq; Ge"), "3.4.116")).toEqual(["Sells land."]); expect(said(sky("Ar; Mo Sa Ta; Ge"), "3.4.116")).toEqual([]);
  // 3.5.3: Jupiter in an angle or trine: intelligent. 3.5.8: the 5th lord high in rank, for Aries the Sun at the start of Aries. 3.5.210: the Moon and Saturn in the 11th: without children.
  expect(said(sky("Ar; Ju Le; Ge"), "3.5.3")).toEqual(["Intelligent."]); expect(said(sky("Ar; Ju Vi; Ge"), "3.5.3")).toEqual([]);
  expect(said(sky("Ar; Su Ar 0.05; Ge"), "3.5.8")).toEqual(["Quick to grasp and to remember."]); expect(said(sky("Ar; Su Li; Ge"), "3.5.8")).toEqual([]);
  expect(marks(sky("Ar; Mo Sa Aq; Ge"), "3.5.210")).toBe("loss-"); expect(marks(sky("Ar; Mo Aq, Sa Pi; Ge"), "3.5.210")).toBe("");
  // 3.5.119: Venus in the 7th, the Moon in the 10th, a hard planet in the 4th: the line ends.
  expect(marks(sky("Ar; Ve Li, Mo Cp, Ma Cn; Ge"), "3.5.119")).toBe("loss-"); expect(marks(sky("Ar; Ve Li, Mo Cp, Ju Cn; Ge"), "3.5.119")).toBe("");
});
test("by hand: enemies, illness and marriage", () => {
  // 3.6.25: the 6th lord's sign names the limb: for Aries, Mercury with Saturn in Leo: the belly.
  expect(said(sky("Ar; Me Sa Le; Vi"), "3.6.25")).toEqual(["A sore or wound on the belly."]); expect(said(sky("Ar; Me Ju Le; Vi"), "3.6.25")).toEqual([]);
  // 3.6.31: Mars in the 6th or 11th and Venus in the 12th: the left side. 3.6.97: the Sun and Moon in each other's signs.
  expect(marks(sky("Ar; Ma Aq, Ve Pi; Ge"), "3.6.31")).toBe("illness-"); expect(marks(sky("Ar; Su Cn, Mo Le; Ge"), "3.6.97")).toBe("illness-"); expect(marks(sky("Ar; Su Le, Mo Cn; Ge"), "3.6.97")).toBe("");
  // 3.6.156: the 6th lord with Rahu: thieves; with Ketu: fire.
  expect(said(sky("Ar; Me Ra Le, Ke Aq; Ge"), "3.6.156")).toEqual(["Trouble from thieves."]); expect(said(sky("Ar; Me Ke Le, Ra Aq; Ge"), "3.6.156")).toEqual(["Trouble from fire."]);
  // 3.7.64: strong planets in the 7th under the look of its lord. For Libra, the Sun exalted and Jupiter with a friend in Aries, Mars looking from Capricorn; not with Mars in Taurus.
  expect(said(sky("Li; Su Ju Ar, Ma Cp; Ge"), "3.7.64")).toEqual(["As many marriages as there are such planets."]); expect(said(sky("Li; Su Ju Ar, Ma Ta; Ge"), "3.7.64")).toEqual([]);
  // 3.7.68: the 8th lord in the 1st or 7th: twice married. 3.7.145: Venus and the 2nd lord in the 8th, and a hard planet looks at her: for Leo, Mercury, and Mars from Virgo.
  expect(said(sky("Ta; Ju Ta; Ge"), "3.7.68")).toEqual(["Marries twice."]); expect(marks(sky("Le; Ve Me Pi, Ma Vi; Ta"), "3.7.145")).toBe("loss-"); expect(marks(sky("Le; Ve Me Ma Pi; Ta"), "3.7.145")).toBe("");
});
test("by hand: the span and the end of life", () => {
  // 3.8.1: the Moon in the 5th, Jupiter in a trine, Mars in the 10th: long life.
  expect(marks(sky("Ar; Mo Le, Ju Sg, Ma Cp; Ge"), "3.8.1")).toBe("death+"); expect(marks(sky("Ar; Mo Le, Ju Cp, Ma Cp; Ge"), "3.8.1")).toBe("");
  // 3.8.2: the 8th lord in the 11th shortens life if hard, lengthens it if gentle: Mars for Aries, Jupiter for Taurus.
  expect(marks(sky("Ar; Ma Aq; Ge"), "3.8.2")).toBe("death-"); expect(marks(sky("Ta; Ju Pi; Ge"), "3.8.2")).toBe("death+");
  // 3.8.59, 3.8.73: a planet in the 4th, 7th and 10th, and how the end comes.
  expect(said(sky("Ar; Sa Cn, Mo Li, Ma Cp; Ge"), "3.8.59")).toEqual(["Death comes by a fall into a well."]); expect(said(sky("Ar; Sa Cp, Su Li, Ma Cn; Ge"), "3.8.73")).toEqual(["Death comes by a weapon, by fire or by a ruler's anger."]);
  // 3.8.100 to 102: Virgo rising puts the 8th house in Aries; its first ten degrees and its last. Scorpio rising: Gemini.
  expect(said(sky("Vi 5; Su Ar; Ge"), "3.8.100")).toEqual(["Death comes by disease of the spleen, poison or bile."]); expect(said(sky("Vi 25; Su Ar; Ge"), "3.8.100")).toEqual(["Death comes by a fall into a well or the like."]);
  expect(said(sky("Sc 15; Su Ar; Ta"), "3.8.102")).toEqual(["Death comes by all three humours at once."]); expect(said(sky("Sc 15; Su Ar; Ta"), "3.8.100")).toEqual([]);
});
test("by hand: faith, kings, vehicles and spending", () => {
  // 3.10.115 to 117: three exalted: a ruler; cruel if all are hard, good if all are gentle, mixed otherwise.
  const ruler = (t: string) => [...said(sky(t), "3.10.115"), ...said(sky(t), "3.10.116"), ...said(sky(t), "3.10.117")];
  expect(ruler("Ge; Su Ar, Ma Cp, Sa Li; Ge")).toEqual(["A ruler, if born of a ruling family.", "A ruler, but a cruel one."]); expect(ruler("Ge; Mo Ta, Ju Cn, Ve Pi, Su Aq; Ge")).toContain("A ruler of good mind.");
  expect(ruler("Ge; Su Ar, Ju Cn, Sa Li; Ge")).toEqual(["A ruler, if born of a ruling family.", "A ruler of mixed mind."]); expect(ruler("Ge; Su Ar, Ju Cn; Ge")).toEqual([]);
  // 3.10.112: the 9th and 10th lords in each other's signs: for Aries, Jupiter in Capricorn and Saturn in Sagittarius.
  expect(said(sky("Ar; Ju Cp, Sa Sg; Ge"), "3.10.112")).toEqual(["A ruler."]);
  // 3.11.22: the 1st lord in the 10th and the 10th lord in the 1st: vehicles. 3.12.22: Jupiter in the 12th: taxes. 3.12.31: hard planets in the 2nd, 5th, 9th and 12th.
  expect(said(sky("Ar; Ma Cp, Sa Ar; Ge"), "3.11.22")).toEqual(["Happiness from vehicles."]); expect(said(sky("Ar; Ju Pi; Ge"), "3.12.22")).toEqual(["Money goes in taxes."]);
  expect(marks(sky("Ar; Ma Ta, Sa Le, Su Sg, Ra Pi, Ke Vi; Ge"), "3.12.31")).toBe("loss-"); expect(marks(sky("Ar; Ma Ta, Sa Le, Su Sg, Ra Ar, Ke Li; Ge"), "3.12.31")).toBe("");
});
test("by hand: periods", () => {
  // 5.29 to 5.33: for Aries, Mars rules the 8th, Jupiter the 9th and 12th, Saturn the 10th and 11th.
  const k = sky("Ar; Su Le; Ge"); expect(["5.29", "5.30", "5.31", "5.32", "5.33"].map((v) => whose(k, v).join())).toEqual(["Ma", "Ju", "Sa", "Sa", "Ju"]);
  // 5.34: Jupiter in the 1st, Saturn in the 7th. 5.35: Mars and Jupiter sixth and eighth from each other, in either order.
  expect(whose(sky("Ar; Ju Ar, Sa Li; Ge"), "5.34")).toEqual(["Ju", "Sa"]); expect(whose(sky("Ar; Ma Ar, Ju Vi, Su Mo Me Ve Sa Ra Ke Ge; Ge"), "5.35")).toEqual(expect.arrayContaining(["Ma-Ju", "Ju-Ma"]));
  // 5.6, 5.7: the Sun goes down from 10 degrees of Aries to 10 of Libra, then climbs. At 15 of Taurus it is in the ninth part of Taurus, a foe's; at 15 of Sagittarius in that of Leo, its own.
  const way = (t: string, v: string) => held(sky(t), v).filter((r) => r.lords![0] === "Su").map((r) => r.tone);
  expect(way("Ar; Su Ta; Ge", "5.6")).toEqual(["hard"]); expect(way("Ar; Su Ta; Ge", "5.7")).toEqual([]); expect(way("Ar; Su Sg; Ge", "5.6")).toEqual([]); expect(way("Ar; Su Sg; Ge", "5.7")).toEqual(["good"]);
  // 5.15: a planet going backward; 5.36 and 5.37: hard then gentle, gentle then hard.
  expect(whose(sky("Ar; Sa Li; Ge", [], ["Sa"]), "5.15")).toEqual(["Sa"]); expect(whose(k, "5.36")).toContain("Sa-Ju"); expect(whose(k, "5.37")).toContain("Ju-Sa");
});
test("by hand: what the second scan gave, 2 to 3.6", () => {
  // 2.51: Saturn, the Sun, the Moon and Mars in the 12th, 9th, 1st and 8th.
  expect(marks(sky("Ar; Sa Pi, Su Sg, Mo Ar, Ma Sc; Ge"), "2.51")).toBe("death-"); expect(marks(sky("Ar; Sa Pi, Su Sg, Mo Ar, Ma Li; Ge"), "2.51")).toBe("");
  // 3.1.61, which stood as 3.4.61: the 4th lord in the 6th. 3.4.61: the Karakamsa is Leo; the Sun at 16 of Aries is the atmakaraka, in the ninth part of Leo.
  expect(said(sky("Ar; Mo Vi; Ge"), "3.1.61")).toEqual(["Deceitful."]); expect(said(sky("Ar; Mo Le; Ge"), "3.1.61")).toEqual([]);
  expect(said(sky("Ar; Su Ar 16; Ge"), "3.4.61")).toEqual(["Danger from dogs and the like."]); expect(said(sky("Ar; Su Ar 18; Ge"), "3.4.61")).toEqual([]);
  // 3.1.124: Jupiter and the Sun ninth from the Karakamsa. Mars at 29 of Aries makes it Sagittarius; 15 of Aries is in the ninth part of Leo. 3.1.217: Jupiter there, with or without the Sun.
  expect(said(sky("Ar; Ma Ar 29, Ju Su Ar 15; Ge"), "3.1.124")).toEqual(["Slow to trust others."]); expect(said(sky("Ar; Ma Ar 29, Ju Ve Ar 15; Ge"), "3.1.124")).toEqual([]); expect(said(sky("Ar; Ma Ar 29, Ju Ve Ar 15; Ge"), "3.1.217")).toEqual(["Works the land."]);
  // 3.2.5: the 2nd lord high in rank: for Aries, Venus in the middle of Taurus. 3.2.57: the 2nd and 11th lords in each other's houses.
  expect(said(sky("Ar; Ve Ta 14.55; Ge"), "3.2.5")).toEqual(["Wealthy."]); expect(said(sky("Ar; Ve Vi 1; Ge"), "3.2.5")).toEqual([]); expect(said(sky("Ar; Ve Aq, Sa Ta; Ge"), "3.2.57")).toEqual(["Money flows in."]); expect(said(sky("Ar; Ve Aq, Sa Ge; Ge"), "3.2.57")).toEqual([]);
  // 3.3.26: hard planets in the 2nd, Rahu in the 3rd. 3.5.48: Jupiter exalted in the 2nd, for Gemini.
  expect(marks(sky("Ar; Ma Ta, Ra Ge, Ke Sg; Le"), "3.3.26")).toBe("loss-"); expect(marks(sky("Ar; Ju Ta, Ra Ge, Ke Sg; Le"), "3.3.26")).toBe(""); expect(said(sky("Ge; Ju Cn; Ge"), "3.5.48")).toEqual(["A chief among astrologers."]); expect(said(sky("Ta; Ju Cn; Ge"), "3.5.48")).toEqual([]);
  // 3.6.105: Saturn, the Sun and Venus in the 8th. 3.6.171: the 1st and 6th lords with Jupiter: elephants; with the Moon: horses.
  expect(marks(sky("Ar; Sa Su Ve Sc; Ge"), "3.6.105")).toBe("illness-"); expect(marks(sky("Ar; Sa Su Ve Le; Ge"), "3.6.105")).toBe("");
  expect(said(sky("Ar; Ma Me Ju Le; Vi"), "3.6.171")).toEqual(["Fear of elephants."]); expect(said(sky("Ar; Ma Me Mo Le; Vi"), "3.6.171")).toEqual(["Fear of horses."]); expect(said(sky("Ar; Ma Me Le; Vi"), "3.6.171")).toEqual([]);
});
test("by hand: what the second scan gave, 3.7 to 3.9", () => {
  // 3.7.1: for Gemini, Saturn with the Sun in Leo, the 3rd. 3.7.11: Mars exalted.
  expect(said(sky("Ge; Su Sa Le; Ge"), "3.7.1")).toEqual(["Bold and sure of self in a fight."]); expect(said(sky("Ge; Su Le, Sa Vi; Ge"), "3.7.1")).toEqual([]); expect(said(sky("Ar; Ma Cp; Ge"), "3.7.11")).toEqual(["Leads an army."]); expect(said(sky("Ar; Ma Cn; Ge"), "3.7.11")).toEqual([]);
  // 3.7.83: for Cancer, the Sun and Mercury, lords of the 2nd and 12th, in Virgo under Jupiter's look from Pisces. 3.7.104: for Aquarius, the Sun rules the 7th; Jupiter looks at him from Libra.
  expect(said(sky("Cn; Su Me Vi, Ju Pi; Ge"), "3.7.83")).toEqual(["Marries many times."]); expect(said(sky("Cn; Su Me Vi, Ju Ar; Ge"), "3.7.83")).toEqual([]);
  expect(said(sky("Aq; Su Ar, Ju Li; Ge"), "3.7.104")).toEqual(["The partner is faithful."]); expect(said(sky("Aq; Su Ar, Ju Vi; Ge"), "3.7.104")).toEqual([]); expect(said(sky("Ar; Su Ar, Ju Li; Ge"), "3.7.104")).toEqual([]);
  // 3.8.35, 3.8.88, 3.8.106: a snake; the planet in the 8th; Pisces rising puts the 8th house in Libra, here in its first and its last third.
  expect(said(sky("Ar; Su Cp, Ma Cn, Sa Sc; Ge"), "3.8.35")).toEqual(["Death comes by the bite of a snake."]); expect(said(sky("Ar; Ju Sc; Ge"), "3.8.88")).toEqual(["Death comes by all three humours at once."]); expect(said(sky("Ar; Ju Sg; Ge"), "3.8.88")).toEqual([]);
  expect(said(sky("Pi 5; Su Ar; Ge"), "3.8.106")).toEqual(["Death comes by a fall, a partner or a beast."]); expect(said(sky("Pi 25; Su Ar; Ge"), "3.8.106")).toEqual(["Death comes by snakes or water."]);
  // 3.9.25: Ketu and the Sun in the Karakamsa. 3.9.98: the 9th lord from the Moon in an angle: from Aries, Jupiter. 3.9.103: four planets in Leo, the Sun at home the strongest.
  expect(said(sky("Ar; Su Ar 29, Ke Le 29, Ra Aq 29; Ge"), "3.9.25")).toEqual(["Worships Shiva."]); expect(said(sky("Ar; Su Ar 29, Ke Le 2, Ra Aq 2; Ge"), "3.9.25")).toEqual([]);
  expect(said(sky("Ar; Mo Ar, Ju Cn; Ge"), "3.9.98")).toEqual(["Goes on a great pilgrimage."]); expect(said(sky("Ar; Mo Ar, Ju Le; Ge"), "3.9.98")).toEqual([]);
  expect(said(sky("Ar; Su Mo Me Ve Le; Ge"), "3.9.103")).toEqual(["If the world is left, lives as a hard ascetic."]); expect(said(sky("Ar; Su Mo Me Le, Ve Vi; Ge"), "3.9.103")).toEqual([]);
});
test("by hand: what the second scan gave, 3.10 to 5", () => {
  // 3.10.8: the 10th between gentle planets. 3.10.62: the Sun and Mars in the 10th. 3.10.124: the Moon at home, the Sun and Jupiter exalted, one of them rising. 3.10.140: the Moon and Saturn in the 7th, the Sun rising, Jupiter in Sagittarius.
  expect(said(sky("Ar; Ju Sg, Ve Aq; Ge"), "3.10.8")).toEqual(["Held in honour."]); expect(said(sky("Ar; Ju Sg, Sa Aq; Ge"), "3.10.8")).toEqual([]); expect(marks(sky("Ar; Su Ma Cp; Ge"), "3.10.62")).toBe("death-"); expect(marks(sky("Ar; Su Cp, Ma Aq; Ge"), "3.10.62")).toBe("");
  expect(said(sky("Ar; Su Ar, Mo Ju Cn; Ge"), "3.10.124")).toEqual(["A ruler."]); expect(said(sky("Ta; Su Ar, Mo Ju Cn; Ge"), "3.10.124")).toEqual([]); expect(said(sky("Ar; Su Ar, Mo Sa Li, Ju Sg; Ge"), "3.10.140")).toEqual(["A ruler."]); expect(said(sky("Ar; Su Ar, Mo Sa Li, Ju Cp; Ge"), "3.10.140")).toEqual([]);
  // 3.11.1: gentle planets in the 11th, hard ones, and both.
  expect(["Ju", "Ma", "Ju Ma"].map((g) => said(sky(`Ar; ${g} Aq; Ge`), "3.11.1").join())).toEqual(["Gains by fair means.", "Gains by foul means.", "Gains by fair means and foul."]);
  // 3.12.1: the Moon in the 6th, Saturn in the 7th. 3.12.27: the 2nd lord with the Sun in the 2nd, lost in his light.
  expect(marks(sky("Ar; Mo Vi, Sa Li; Ge"), "3.12.1")).toBe("loss-"); expect(marks(sky("Ar; Mo Le, Sa Li; Ge"), "3.12.1")).toBe(""); expect(said(sky("Ar; Su Ve Ta; Ge", ["Ve"]), "3.12.27")).toEqual(["Deep in debt."]); expect(said(sky("Ar; Su Ve Ta; Ge"), "3.12.27")).toEqual([]);
  // 3.13.80: Mercury, Jupiter and Venus sixth, seventh and eighth from the Moon. 3.13.94: the Moon with Venus.
  expect(said(sky("Ar; Mo Ar, Me Vi, Ju Li, Ve Sc; Ge"), "3.13.80")).toHaveLength(1); expect(said(sky("Ar; Mo Ar, Me Vi, Ju Li, Ve Sg; Ge"), "3.13.80")).toEqual([]); expect(said(sky("Ar; Mo Ve Le; Ge"), "3.13.94")).toEqual(["Skilled in weaving, tailoring and dyeing."]);
  // 4.38: one, two or three gentle planets in the 7th. 5.22 to 5.24: the lords of the 1st, 2nd and 3rd.
  expect(["Ju", "Ju Ve", "Ju Ve Me"].map((g) => said(sky(`Ar; ${g} Li; Ge`), "4.38").join())).toEqual(["For a woman: loved by the husband.", "For a woman: of high standing.", "For a woman: a queen."]);
  expect(["5.22", "5.23", "5.24"].map((v) => whose(sky("Ar; Su Le; Ge"), v).join())).toEqual(["Ma", "Ve", "Me"]);
  // 5.18: a planet with Rahu. 5.20, 5.21: the Sun holds Jupiter, second from him, a great friend, and Saturn beside him a great foe.
  expect(whose(sky("Ar; Ju Ra Le, Ke Aq; Ge"), "5.18")).toEqual(["Ju"]); const k = sky("Ar; Su Sa Le, Ju Vi; Ge"); expect(whose(k, "5.20")).toContain("Su-Ju"); expect(whose(k, "5.21")).toContain("Su-Sa"); expect(whose(k, "5.21")).not.toContain("Su-Ju");
});

test("by hand: verses found by the index and by the broken Sanskrit", () => {
  // 3.10.85: the Moon rising, Jupiter in the 4th, Venus in the 10th, Saturn exalted. 3.1.257: Leo rising with the Sun and Moon, seen by Mars from Aquarius and by Saturn from Scorpio; from Cancer Saturn does not see Leo.
  expect(held(sky("Ar; Mo Ar, Ju Cn, Ve Cp, Sa Li; Ge"), "3.10.85").length).toBe(1); expect(held(sky("Ar; Mo Ar, Ju Cn, Ve Cp; Ge"), "3.10.85").length).toBe(0);
  expect(marks(sky("Le; Su Mo Le, Ma Aq, Sa Sc; Ge"), "3.1.257")).toBe("illness-"); expect(marks(sky("Le; Su Mo Le, Ma Aq, Sa Cn; Ge"), "3.1.257")).toBe("");
  // 3.6.96 counts from the Sun: Saturn 2nd, Moon 10th, Mars 7th. 3.8.139: Saturn beside Mars in Aries.
  expect(marks(sky("Le; Su Ar, Sa Ta, Mo Cp, Ma Li; Ge"), "3.6.96")).toBe("illness-"); expect(marks(sky("Ar; Su Ge, Sa Ta, Mo Cp, Ma Li; Ge"), "3.6.96")).toBe("");
  expect(marks(sky("Ge; Sa Ma Ar; Ta"), "3.8.139")).toBe("illness-"); expect(marks(sky("Ge; Sa Ma Ta; Ta"), "3.8.139")).toBe("");
  // 3.9.13: Cancer, the 4th, lies between Mars and the Sun, and Saturn looks at it from Capricorn. 3.4.123: Mars and Venus rule the 1st and 7th, friends for the time when in neighbouring signs, not when together.
  expect(marks(sky("Ar; Ma Ge, Su Le, Sa Cp, Mo Pi; Ta"), "3.9.13")).toBe("conduct-"); expect(marks(sky("Ar; Ma Ta, Su Le, Sa Cp, Mo Pi; Ta"), "3.9.13")).toBe("");
  expect(held(sky("Ar; Ma Ar, Ve Ta; Ge"), "3.4.123").length).toBe(1); expect(held(sky("Ar; Ma Ve Ar; Ge"), "3.4.123").length).toBe(0);
  // 3.10.73: the Sun and Moon in Pisces, seen by Saturn from Capricorn, not from Aries.
  expect(marks(sky("Ar; Su Mo Pi, Sa Cp; Ge"), "3.10.73")).toBe("death-"); expect(marks(sky("Ar; Su Mo Pi, Sa Ar; Ge"), "3.10.73")).toBe("");
});
