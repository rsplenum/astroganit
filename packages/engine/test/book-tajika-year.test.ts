/** Tajika Neelakanthi's year: the list itself, a sweep of random years, years bent so that the rare rules are met, and readings by hand against the verses. */
import { unsaid } from "../src/books/marks.ts";
import { beforeAll, expect, test, vi } from "vitest";
import { eph } from "./load.ts";
import { jdFromMs } from "../src/time.ts";
import { makeChart, type Chart } from "../src/chart.ts";
import { haddaLord, link, TARAS, tajikaYear, type Link, type PanchaVargiya, type Tara } from "../src/deep/tajika.ts";
import { dignity, GRAHAS, houseFrom, LORDS, type Graha } from "../src/zodiac.ts";
import { Kit } from "../src/books/kit.ts";
import { TOPICS } from "../src/books/rule.ts";
import { consultYear, YEAR_RULES, yearOf, type Year } from "../src/books/tajika-year.ts";

/** Many of these read hundreds of years; the limit allows for a machine shared with the other tests. */
vi.setConfig({ testTimeout: 60_000 });
const SIGN = ["Ar", "Ta", "Ge", "Cn", "Le", "Vi", "Li", "Sc", "Sg", "Cp", "Aq", "Pi"], GRAVE = ["death", "illness", "loss", "conduct", "birth", "women"];
/** "Su Le 5, Mo Cn; Pi": the Sun at 5 Leo, the Moon at 15 Cancer, all others at 29 of the last sign. */
function chart(asc: string, text: string, flags: { retro?: Graha[]; burnt?: Graha[] } = {}): Chart {
  const [put, rest] = text.split(";").map((x) => x.trim()), A = SIGN.indexOf(asc), lon = Object.fromEntries(GRAHAS.map((g) => [g, SIGN.indexOf(rest) * 30 + 29])) as Record<Graha, number>;
  for (const x of put.split(",")) { const w = x.trim().split(" "), deg = /^\d/.test(w[w.length - 1]) ? +w.pop()! : 15, s = SIGN.indexOf(w.pop()!); for (const g of w) lon[g as Graha] = s * 30 + deg; }
  const signs = Object.fromEntries(GRAHAS.map((g) => [g, Math.floor(lon[g] / 30)])) as Record<Graha, number>, speed = { Su: 1, Mo: 13, Ma: 0.5, Me: 1.2, Ju: 0.08, Ve: 1.1, Sa: 0.03, Ra: -0.05, Ke: -0.05 } as Record<Graha, number>;
  const p = Object.fromEntries(GRAHAS.map((g) => [g, { id: g, lon: lon[g], deg: lon[g] % 30, sign: signs[g], house: houseFrom(signs[g], A), speed: speed[g], retro: !!flags.retro?.includes(g), combust: !!flags.burnt?.includes(g), dignity: dignity(g, signs[g], lon[g] % 30, signs) }]));
  return { asc: A * 30 + 15, ascSign: A, p, signs, mc: lon.Su, ayan: 24, settings: { lagna: "ascendant" } } as unknown as Chart;
}
interface Plan { born?: Chart; lord?: Tara; chosen?: Tara; muntha?: string; power?: Partial<Record<Tara, number>>; before?: Partial<Record<Tara, number>>; offices?: Tara[] }
/** A year put together by hand: each planet middling (8 of 20) unless told. */
function year(now: Chart, o: Plan = {}): Year {
  const k = new Kit(now), born = new Kit(o.born ?? chart("Ar", "Su Ar; Pi")), [name, deg] = (o.muntha ?? "Ar 15").split(" "), sign = SIGN.indexOf(name), lord = LORDS[sign] as Tara, power = (v: Partial<Record<Tara, number>> = {}) => Object.fromEntries(TARAS.map((g) => [g, { vishva: v[g] ?? 8 }])) as unknown as Record<Tara, PanchaVargiya>;
  const links: Record<string, Link> = Object.fromEntries(TARAS.flatMap((a, i) => TARAS.slice(i + 1).map((b) => [[a, b].sort().join(""), link(now, a, b)])));
  const saham = (id: string) => ({ id, name: id, sign: 11, deg: 1, house: houseFrom(11, now.ascSign), lord: "Ju" as Tara, strength: { verdict: "mixed" } });
  const sahams = new Proxy({}, { get: (_, id) => saham(String(id)) }) as unknown as Year["sahams"];
  return { applies: true, age: 30, born, k, muntha: { lon: sign * 30 + +deg, sign, deg: +deg, house: houseFrom(sign, now.ascSign), lord, lordHouse: k.h(lord) }, munthaBorn: houseFrom(sign, born.c.ascSign), lord: o.lord ?? "Ju", chosen: o.chosen ?? o.lord ?? "Ju", offices: o.offices ?? [], bornOffices: [], power: power(o.power), before: power(o.before), sahams, bornSahams: sahams, links };
}
const told = (y: Year, at: string) => consultYear(y).filter((x) => x.rule.at === at).map((x) => x.rule.says).join(" ");

const N = 3000, seen = new Map<string, number>(), years: Year[] = [];
let untimed = 0;
beforeAll(async () => {
  const from = Date.UTC(1900, 0, 1), to = Date.UTC(2000, 0, 1);
  await eph.cover(jdFromMs(from) - 3, jdFromMs(to) + 366 * 72); await eph.coverSlow();
  let s = 777; const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647);
  for (let i = 0; i < N; i++) {
    const ms = from + rnd() * (to - from), lat = 8 + rnd() * 27, lon = 69 + rnd() * 27, age = Math.floor(rnd() * 70), natal = makeChart(eph, ms, lat, lon), annual = await tajikaYear(eph, natal, age);
    const y = await yearOf(eph, natal, annual, annual.year.start + rnd() * 0.999 * (annual.year.end - annual.year.start));
    for (const { rule, reason } of consultYear(i % 2 ? y : { ...y, running: undefined })) { expect(reason.because.length, rule.id).toBeGreaterThan(0); expect(reason.because.join(" ")).not.toMatch(/undefined|NaN|\[object/); seen.set(rule.id, (seen.get(rule.id) ?? 0) + 1); }
    if (i < 600) years.push(y);
    if (i < 300) { const bare = makeChart(eph, ms, lat, lon, { lagna: "moon" }), z = await yearOf(eph, bare, await tajikaYear(eph, bare, age), annual.year.start + 1e9); expect(z.applies).toBe(false); expect(consultYear(z)).toEqual([]); untimed++; }
  }
}, 300_000);

test("ids are unique, places are verses, and every line is short, plain and marked", () => {
  expect(YEAR_RULES.length).toBeGreaterThan(850);
  expect(new Set(YEAR_RULES.map((r) => r.id)).size).toBe(YEAR_RULES.length);
  expect(YEAR_RULES.filter((r) => !/^(varsha\.[1-8]|sanjna\.4)\.\d+$/.test(r.at)).map((r) => r.id)).toEqual([]);
  expect(YEAR_RULES.filter((r) => !/^[A-Z][\x20-\x7e]+\.$/.test(r.says) || / {2}|undefined|\bnative\b|\b(son|daughter|sons|daughters|caste)\b/.test(r.says) || r.says.split(/\s+/).length > 30).map((r) => `${r.id} ${r.says}`)).toEqual([]);
  expect(YEAR_RULES.filter((r) => !r.topics.length || r.topics.some((x) => !(TOPICS as readonly string[]).includes(x)) || (r.grave && !GRAVE.includes(r.grave))).map((r) => r.id)).toEqual([]);
  expect(YEAR_RULES.filter((r) => !r.grave && /\b(death|dies|illness|fever|disease|killed|prison|confine|fire|weapon|sword|iron|blow|wound|injur|burnt?\b|bleed|a fall|danger from vehicles|pain in the body)/i.test(r.says)).map((r) => `${r.id} ${r.says}`)).toEqual(UNMARKED);
});
/** Lines that name such a word only to say that it passes, or in passing. Harm to the body (fire, a weapon, a fall) is marked like illness. */
const UNMARKED = ["3.15.b Jupiter's look undoes the harm of a burnt Moon.", "5.57.b The fever ends in comfort.", "6.25.b A child is gained, and foes and illness go."].map((x) => `tajika.varsha.${x}`).concat("tajika.sanjna.4.41.a Fame, duty, victory, and vehicles and weapons gained.", "tajika.sanjna.4.44.a No illness.", "tajika.sanjna.4.51.a No confinement.");

test("years without a birth time say nothing, and none throws", () => { expect(untimed).toBe(300); });

/** Not met in 3,000 years. The lord of the year and the planets of office are picked for their strength, so the verses on a weak one need a year in a thousand or fewer; the rest ask for three or four rare things at once. All of them hold in the bent years below, but for four that hang on places and are met by hand. */
const NEVER = ("1.17.a 1.17.b 1.17.c 1.20.a 1.20.b 1.20.c 1.20.d 1.21.a 1.21.b 1.21.c 1.21.d 1.30.a 1.30.b 1.30.c 1.33.a 1.33.b 1.33.c 1.37.b 4.10.a 5.28.b 5.29.b 5.34.a 5.39.a 5.43.d 5.56.b 5.80.a 5.80.b 5.92.a 5.93.a 5.128.a 5.129.a 5.130.a 5.130.b 5.133.a 5.135.a 5.135.b 8.11.a").split(" ").map((x) => `tajika.varsha.${x}`)
  .concat("b d h l p v z".split(" ").map((x) => `tajika.sanjna.4.28.${x}`), "tajika.sanjna.4.49.c");
test("every rule is met in random years, or is listed", () => { /* 5.99.b is one nobody is told: see marks.ts */ expect(YEAR_RULES.filter((r) => !seen.has(r.id) && !unsaid(r)).map((r) => r.id).sort()).toEqual([...NEVER].sort()); });
test("only the widest verses hold in more than seven years of ten", () => { expect([...seen].filter(([, n]) => n > N * 0.72).map(([id]) => id).sort()).toEqual(["tajika.varsha.1.14.a", "tajika.varsha.2.34.a", "tajika.varsha.2.34.b"]); });
test("the listed ones can hold: years with strengths and lords dealt at random", () => {
  let s = 4711; const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647), left = new Set(NEVER);
  for (let round = 0; round < 60 && left.size; round++) for (const y of years) {
    const power = Object.fromEntries(TARAS.map((g) => [g, { ...y.power[g], vishva: rnd() * 12 }])) as Year["power"], before = Object.fromEntries(TARAS.map((g) => [g, { ...y.before[g], vishva: rnd() * 12 }])) as Year["before"], lord = TARAS[Math.floor(rnd() * 7)], z: Year = { ...y, power, before, lord, chosen: lord, offices: TARAS.filter(() => rnd() < 0.5).concat(lord), month: y.month && { ...y.month, power } };
    for (const r of YEAR_RULES) if (left.has(r.id) && r.when(z)) left.delete(r.id);
  }
  expect([...left]).toEqual(BY_PLACE);
});
/** These four hang on where the planets stand, which no dealing of strengths can change: met by hand here. */
const BY_PLACE = ["4.10.a", "5.34.a", "5.56.b", "5.128.a"].map((x) => `tajika.varsha.${x}`);
test("4.10, 5.34, 5.56 and 5.128, which ask for several planets each in its own place, hold in charts made for them", () => {
  const spread = chart("Ar", "Ve Ta 4, Me Ta 10, Mo Ta, Su Ma Ge, Sa Aq; Pi"); expect([haddaLord(34), haddaLord(40)]).toEqual(["Ve", "Me"]);
  const met = [year(spread), year(chart("Ar", "Me Ve Ju Ge; Pi"), { born: chart("Ge", "Su Ar; Pi"), lord: "Ve", power: { Me: 12, Ve: 12 } }), year(chart("Ar", "Ju Sa Sc, Mo Ma Ar; Pi")), year(chart("Vi", "Me Ve Vi, Ju Pi 15; Ar"), { muntha: "Vi 15", power: { Me: 14 } })];
  met.forEach((y, i) => expect(consultYear(y).map((x) => x.rule.id), BY_PLACE[i]).toContain(BY_PLACE[i]));
});

/* By hand. Each test reads the verse in its own words first. */
const SU = "Su Ar; Pi";
test("1.15-1.36: the lord of the year gives by its strength; Jupiter's look keeps a weak Mars from bad policy", () => {
  const sun = (v: number) => year(chart("Ar", "Su Le; Pi"), { lord: "Su", power: { Su: v } });
  expect(told(sun(14), "varsha.1.15")).toContain("Authority"); expect(told(sun(14), "varsha.1.17")).toBe("");
  expect(told(sun(8), "varsha.1.16")).toContain("middling"); expect(told(sun(3), "varsha.1.17")).toContain("Severe illness"); expect(told(sun(3), "varsha.1.15")).toBe("");
  const mars = (jupiter: string) => told(year(chart("Ar", `Ma Cn 15, Ju ${jupiter}; Ge`), { lord: "Ma", power: { Ma: 3 } }), "varsha.1.24");
  expect(mars("Le 15")).toContain("bad policy"); expect(mars("Pi 15")).not.toContain("bad policy");
});
test("1.18: the Moon hands the year on, and applies to its new lord, and the birth was by night: an excellent year", () => {
  const night = chart("Ar", "Su Ta; Pi"), noon = chart("Ar", "Su Cp; Pi"), now = chart("Ar", "Mo Ar 10, Ju Le 15; Pi");
  expect(new Kit(night).day).toBe(false); expect(new Kit(noon).day).toBe(true);
  expect(told(year(now, { born: night, chosen: "Mo", lord: "Ju" }), "varsha.1.18")).toBe("An excellent year."); expect(told(year(now, { born: noon, chosen: "Mo", lord: "Ju" }), "varsha.1.18")).toBe(""); expect(told(year(now, { born: night, lord: "Ju" }), "varsha.1.18")).toBe("");
});
test("2.5-16: the Muntha house by house", () => {
  const words = ["Foes dwindle", "good name", "courage", "Pain in the body", "a child", "Foes rise", "Zeal is broken", "far journey", "fortune dawns", "post is gained", "what one longs for", "Much spending"];
  words.forEach((w, i) => expect(told(year(chart("Ar", SU), { muntha: `${SIGN[i]} 15` }), `varsha.2.${i + 5}`), `house ${i + 1}`).toContain(w));
});
test("2.19 and 2.22: the Muntha in the 8th from the birth ascendant with Saturn is ruin, unless a soft planet looks; in the 4th from it with Venus, the father's property", () => {
  const at8 = (venus: string) => told(year(chart("Ar", `Sa Sc 15, Ve ${venus}, Ju Ge 15, Ma Ge; Ge`), { muntha: "Sc 15" }), "varsha.2.19");
  expect(at8("Ge 15")).toContain("ruined"); expect(at8("Cn 15")).toBe("");
  expect(told(year(chart("Ar", "Ve Cn; Pi"), { muntha: "Cn 15" }), "varsha.2.22")).toBe("Gain of the father's property."); expect(told(year(chart("Ar", "Sa Cn; Pi"), { muntha: "Cn 15" }), "varsha.2.22")).toContain("hardship");
});
test("2.30-32: Rahu moves back, so the lower degrees of his sign are his mouth, the higher his back, and the 7th sign his tail", () => {
  const at = (m: string, v: string) => told(year(chart("Ar", "Ra Le 20, Ke Aq 20; Ge"), { muntha: m }), v);
  expect(at("Le 5", "varsha.2.30")).toContain("Money, fame"); expect(at("Le 25", "varsha.2.30")).toBe(""); expect(at("Le 25", "varsha.2.32")).toContain("No good"); expect(at("Aq 5", "varsha.2.32")).toContain("Fear of foes"); expect(at("Le 5", "varsha.2.32")).toBe("");
});
test("2.35: the Muntha's lord with the lord of the 8th is danger of death, and its hostile look is like death; both are marked", () => {
  const at = (mars: string) => consultYear(year(chart("Ar", `Su Ge, Ma ${mars}; Pi`), { muntha: "Le 15" })).filter((x) => x.rule.at === "varsha.2.35").map((x) => [x.rule.says, x.rule.grave]);
  expect(at("Ge 15")).toEqual([["Danger of death.", "death"]]); expect(at("Vi 15")).toEqual([["Trouble like death.", "death"]]); expect(at("Le 15")).toEqual([]);
});
test("3.1 and 3.7: the ascendant's lord in the 8th under the look of Mars; and the two lords of the 1st and 8th in each other's places", () => {
  expect(told(year(chart("Le", "Su Pi 10, Ma Ge 12; Cp")), "varsha.3.1")).toContain("weapon"); expect(told(year(chart("Le", "Su Pi 10, Ma Le 12; Cp")), "varsha.3.1")).toBe("");
  expect(told(year(chart("Le", "Su Pi, Ju Le; Cp")), "varsha.3.7")).toContain("death"); expect(told(year(chart("Le", "Su Pi, Ju Vi; Cp")), "varsha.3.7")).toBe("");
});
test("3.17: a hard planet moving on in the 12th and one moving back in the 2nd bring illness; both moving on do not", () => {
  const at = (retro: Graha[]) => told(year(chart("Le", "Ma Cn, Sa Vi; Pi", { retro })), "varsha.3.17");
  expect(at(["Sa"])).toContain("Illness."); expect(at([])).toBe(""); expect(at(["Ma", "Sa"])).toBe("");
});
test("4.6: hard planets in the 3rd, 6th and 11th and soft ones in angles and trines", () => {
  expect(told(year(chart("Ar", "Su Ge, Ma Vi, Sa Aq, Me Cn, Ju Ar, Ve Le; Pi")), "varsha.4.6")).toContain("Gems"); expect(told(year(chart("Ar", "Su Ge, Ma Vi, Sa Aq, Me Cn, Ju Ta, Ve Le; Pi")), "varsha.4.6")).toBe("");
});
test("5.24-27: Jupiter, lord of the birth 2nd and of the year, by house", () => {
  const born = chart("Sc", "Su Ar; Pi"), words = ["one's own self", "Gold", "brothers and sisters", "land", "children", "Foes", "the partner", "death", "on the road", "from the ruler", "ruler's family", "spent"];
  words.forEach((w, i) => { const y = year(chart("Ar", `Ju ${SIGN[i]}; Pi`), { born, lord: "Ju" }); expect(told(y, `varsha.5.${24 + Math.floor(i / 3)}`), `house ${i + 1}`).toContain(w); });
  expect(told(year(chart("Ar", "Ju Ta; Pi"), { born, lord: "Ma" }), "varsha.5.24")).toBe("");
});
test("5.45 and 5.47: Jupiter's birth sign rising gives a child and Saturn's hardship; an exalted Jupiter in the 5th gives one, a retrograde Mars there takes one", () => {
  const born = chart("Ar", "Ju Ge, Sa Sc, Me Ve Ma Cp; Cp");
  expect(told(year(chart("Ge", SU), { born }), "varsha.5.45")).toBe("A child is gained."); expect(told(year(chart("Sc", SU), { born }), "varsha.5.45")).toBe("Hardship for a child.");
  expect(told(year(chart("Pi", "Ju Cn; Ar")), "varsha.5.47")).toBe("A child is gained."); expect(told(year(chart("Pi", "Ma Cn; Ar", { retro: ["Ma"] })), "varsha.5.47")).toContain("losing a child");
});
test("5.56: the loss of a limb asks for Jupiter with a hard planet in the 8th and the Moon with Mars in the ascendant", () => {
  expect(told(year(chart("Ar", "Ju Sa Sc, Mo Ma Ar; Pi")), "varsha.5.56")).toContain("Loss of a limb"); expect(told(year(chart("Ar", "Ju Sa Sc, Ma Ar; Pi")), "varsha.5.56")).toBe("Sloth and fainting."); expect(told(year(chart("Ar", "Mo Ma Ar; Pi")), "varsha.5.56")).not.toContain("limb");
});
test("5.79-80: a weak Mars, lord of the year and struck, wounds with iron; in a fiery sign fire; in the 10th the ruler", () => {
  const at = (asc: string, v: string) => told(year(chart(asc, "Ma Sa Le; Pi"), { lord: "Ma", power: { Ma: 3 } }), v);
  expect(at("Ar", "varsha.5.79")).toContain("iron"); expect(at("Ar", "varsha.5.79")).toContain("fire"); expect(at("Sc", "varsha.5.80")).toContain("ruler, ministers"); expect(at("Ta", "varsha.5.80")).toContain("mother"); expect(at("Ar", "varsha.5.80")).toBe("");
});
test("5.95 and 5.100: the year's lord with Mars in the 8th is one yoga and the Moon with Mars in the 12th another, and a tie with a soft planet undoes them", () => {
  const at = (put: string, v = "varsha.5.95") => told(year(chart("Ar", `${put}; Pi`), { lord: "Su" }), v);
  expect(at("Su Ma Sc")).toContain("death"); expect(at("Mo Ma Pi 9, Su Ge")).toContain("death"); expect(at("Mo Pi 9, Su Sc, Ma Ta")).toBe("");
  expect(at("Su Sc 10, Ma Sc 12, Ve Sc 6", "varsha.5.100")).toContain("lose their force"); expect(at("Su Sc 10, Ma Sc 12", "varsha.5.100")).toBe("");
});
test("5.109-110: Mercury where Saturn stood at birth is a road of quarrel if it held an office then; Jupiter in the 9th goes far when it holds none this year", () => {
  const born = chart("Ge", "Sa Sg; Pi"), now = chart("Ar", "Me Sg 10, Ma Sg 12, Ju Sg 28; Pi"), y = year(now, { born, offices: ["Su"] });
  expect(told({ ...y, bornOffices: ["Me"] }, "varsha.5.109")).toContain("quarrel with foes"); expect(told(y, "varsha.5.109")).not.toContain("quarrel with foes"); expect(told(y, "varsha.5.109")).toContain("long journey");
  expect(told(y, "varsha.5.110")).toContain("company of rulers"); expect(told({ ...y, offices: ["Ju"] }, "varsha.5.110")).toBe("");
});
test("5.114 and 5.132: a strong lord of the year in the 10th gives rule; Saturn exalted there health and money", () => {
  const y = year(chart("Cp", "Sa Li; Pi"), { lord: "Sa", power: { Sa: 16 } });
  expect(told(y, "varsha.5.114")).toContain("Rule, money"); expect(told(y, "varsha.5.132")).toContain("Health, and money"); expect(told(year(chart("Cp", "Sa Li; Pi"), { lord: "Sa", power: { Sa: 8 } }), "varsha.5.114")).toBe("");
});
test("6.5-39: each lord's period has one of four fruits, a step better in the houses that lift it", () => {
  const first: Record<Tara, number> = { Su: 5, Mo: 10, Ma: 15, Me: 20, Ju: 25, Ve: 30, Sa: 35 }, lifts: Partial<Record<Tara, number[]>> = { Su: [3, 6, 10, 11], Ma: [3, 6, 11], Sa: [3, 6, 11] };
  for (const y0 of years.slice(0, 200)) { const y = { ...y0, running: undefined }, held = new Set(consultYear(y, ["period"]).map((x) => x.rule.at)); for (const g of TARAS) {
    const v = y.power[g].vishva, h = y.k.h(g), up = lifts[g] ? lifts[g]!.includes(h) : ![6, 8, 12].includes(h), step = v > 15 ? 0 : v > 10 ? 1 : v > 5 ? 2 : 3, want = up && step > 0 && step < 3 ? step - 1 : step;
    if (Math.abs(v - 5) < 0.01) continue;
    expect([0, 1, 2, 3].filter((i) => held.has(`varsha.6.${first[g] + i}`)), `${g} ${v} house ${h}`).toEqual([want]);
  } }
});
test("7.3-4: in the Sun's period the Moon, Mars and Jupiter do well and Saturn does not; other lords' periods are not told while it runs", () => {
  const y = (sub: string): Year => ({ ...year(chart("Ar", "Su Ge; Pi")), running: { lord: "Su", sub } });
  for (const s of ["Mo", "Ma", "Ju"]) expect(told(y(s), "varsha.7.3")).toBe("This sub-period is good.");
  for (const s of ["Me", "Ve", "Sa"]) expect(told(y(s), "varsha.7.3")).toBe("This sub-period is not good.");
  expect(consultYear(years[0]).filter((x) => x.rule.period && x.rule.period !== years[0].running!.lord)).toEqual([]);
});
test("7.5-16: the Moon in the 3rd and Venus in the 5th are the greatest joy, Mars in the 6th beats foes, Saturn in the 10th costs cattle and in the 12th gives joy", () => {
  const at = (put: string, h: number) => told(year(chart("Ar", `${put}; Ta`)), `varsha.7.${h + 4}`);
  expect(at("Mo Ge", 3)).toContain("greatest joy"); expect(at("Ve Le", 5)).toContain("greatest joy"); expect(at("Ma Vi", 6)).toContain("foes beaten"); expect(at("Sa Cp", 10)).toContain("Cattle"); expect(at("Sa Pi", 12)).toContain("Joy grows"); expect(at("Mo Sa Sc", 8)).toContain("Danger of death");
});
test("8.18 and 8.32-33: the day's soft planets in trines and angles with the hard in 3, 6 and 11; the Moon's twelve states", () => {
  const top = year(chart("Ar", SU)), day = (c: Chart): Year => ({ ...top, day: { ...year(c), within: top } });
  expect(told(day(chart("Ar", "Su Ge, Ma Vi, Sa Aq, Me Cn, Ju Ar, Ve Le, Mo Ta; Pi")), "varsha.8.18")).toContain("Pleasure, honour"); expect(told(top, "varsha.8.18")).toBe("");
  const states = ["A journey", "Money is lost", "Fear of death", "Victory", "Pleasure", "Love", "Comfort", "Sleep", "Pain", "Fear", "Fever", "Comfort"];
  states.forEach((w, i) => expect(told(day(chart("Ar", `Mo Ta ${i * 2.5 + 1}; Pi`)), i < 5 ? "varsha.8.32" : "varsha.8.33"), `${i}`).toContain(w));
});
test("Sanjna 4.39 and 4.28-29: a saham with its lord or a soft planet bears fruit, and with hard ones and the lord of the 8th does not", () => {
  const at = (put: string) => { const y = year(chart("Ar", `${put}; Vi`)), s = { ...y.sahams.vivaha, id: "vivaha", name: "Vivaha", sign: 4, deg: 15, house: 5, lord: "Su" as Tara }; return { ...y, sahams: new Proxy(y.sahams, { get: (o, id) => (id === "vivaha" ? s : o[String(id)]) }) }; };
  expect(told(at("Su Ve Le, Ma Ju Mo Vi, Ra Cp, Ke Cn"), "sanjna.4.39")).toBe("Marriage comes."); expect(told(at("Ma Le, Su Cp 1, Ra Cp, Ke Cn"), "sanjna.4.39")).toBe("No marriage this year."); expect(told(at("Ve Ma Le, Su Cp 1, Ra Cp, Ke Cn"), "sanjna.4.39")).toContain("with hardship");
});
