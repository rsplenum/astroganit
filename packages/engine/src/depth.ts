/**
 * The deeper tables an astrologer turns to after the main chart: the shadow points, special ascendants,
 * sixteen-chart strength, states of the planets, sahams, and seven of Parashara's conditional period systems.
 */
import { mod, norm360 } from "./angle.ts";
import { lordOf, type Chart } from "./chart.ts";
import type { Ephemeris } from "./ephemeris.ts";
import type { Period } from "./dashas.ts";
import type { DayFacts } from "./shadbala.ts";
import { angles, riseSet } from "./sky.ts";
import { DAY_MS } from "./time.ts";
import { vargaSign } from "./vargas.ts";
import { compound, EXALT, GRAHAS, isOdd, LORDS, modality, nakOf, SEVEN, type Dignity, type Graha } from "./zodiac.ts";

/** The Jyotish day (sunrise to sunrise) that holds a birth. `offsetSeconds` is the clock's offset from Greenwich, used only for the weekday. */
export function dayFacts(eph: Ephemeris, c: Chart, offsetSeconds: number): DayFacts | null {
  const jd = c.jdUT, up = (t: number) => riseSet(eph, "sun", t, c.lat, c.lon, "rise", c.settings.sunrise);
  // Near the Arctic Circle one sunrise can come much more than a day after the last, so look back further and step forward.
  let sunrise = up(jd - 1.25);
  if (sunrise === null || sunrise > jd) return null;
  for (let later = up(sunrise + 0.3); later !== null && later <= jd; later = up(later + 0.3)) sunrise = later;
  const sunset = riseSet(eph, "sun", sunrise + 0.01, c.lat, c.lon, "set", c.settings.sunrise), nextSunrise = up(sunrise + 0.3);
  if (sunset === null || nextSunrise === null || nextSunrise - sunrise > 1.2 || jd >= nextSunrise) return null;
  const previousSunset = riseSet(eph, "sun", sunrise - 0.95, c.lat, c.lon, "set", c.settings.sunrise) ?? sunset - 1;
  return { sunrise, sunset, nextSunrise, previousSunset, weekday: new Date((sunrise - 2440587.5) * DAY_MS + offsetSeconds * 1000).getUTCDay() };
}

export interface Point { name: string; lon: number; about: string }
/** Sun-made shadow points (aprakasha grahas), each a fixed distance from the Sun or from one another. */
export function sunPoints(c: Chart): Point[] {
  const dhuma = norm360(c.p.Su.lon + 133 + 20 / 60), vyatipata = norm360(360 - dhuma), parivesha = norm360(vyatipata + 180), chapa = norm360(360 - parivesha), upaketu = norm360(chapa + 16 + 40 / 60);
  return [["Dhuma", dhuma], ["Vyatipata", vyatipata], ["Parivesha", parivesha], ["Indrachapa", chapa], ["Upaketu", upaketu]].map(([name, lon]) => ({ name: name as string, lon: lon as number, about: "shadow point" }));
}
const ascendantAt = (c: Chart, jd: number) => { const a = angles(jd, c.lat, c.lon); return norm360(a.asc - a.dpsi - c.ayan); };
/** Gulika (start of Saturn's eighth of the day or night) and Mandi (by the ghatis Phaladeepika gives for each weekday; some schools take the middle of Saturn's part instead). */
export function gulikaMandi(c: Chart, d: DayFacts): Point[] {
  const day = c.jdUT < d.sunset, from = day ? d.sunrise : d.sunset, len = (day ? d.sunset : d.nextSunrise) - from;
  const part = mod(6 - (day ? d.weekday : d.weekday + 4), 7), ghati = (day ? [26, 22, 18, 14, 10, 6, 2] : [10, 6, 2, 26, 22, 18, 14])[d.weekday];
  return [{ name: "Gulika", lon: ascendantAt(c, from + (len * part) / 8), about: "Saturn's part of the day begins" }, { name: "Mandi", lon: ascendantAt(c, from + (len * ghati) / 30), about: "Saturn's sharper point" }];
}
/** Special ascendants. The first four count from sunrise, so they need a birth time good to the minute. */
export function specialAscendants(eph: Ephemeris, c: Chart, d: DayFacts, sunAtRise: number): Point[] {
  const hours = (c.jdUT - d.sunrise) * 24, sun = c.p.Su, moon = c.p.Mo;
  const KALA: Record<string, number> = { Su: 30, Mo: 16, Ma: 6, Me: 8, Ju: 10, Ve: 12, Sa: 1 };
  const sum = KALA[LORDS[mod(c.ascSign + 8, 12)]] + KALA[LORDS[mod(moon.sign + 8, 12)]];
  return [
    { name: "Bhava", lon: norm360(sunAtRise + hours * 15), about: "body, checked by the Sun" }, { name: "Hora", lon: norm360(sunAtRise + hours * 30), about: "wealth" }, { name: "Ghati", lon: norm360(sunAtRise + hours * 75), about: "power and standing" },
    { name: "Pranapada", lon: norm360(sun.lon + [0, 240, 120][modality(sun.sign)] + hours * 300), about: "breath; used to test a birth time" },
    { name: "Shri", lon: norm360(c.asc + nakOf(moon.lon).part * 360), about: "grace and plenty" }, { name: "Indu", lon: norm360((moon.sign + mod(sum - 1, 12)) * 30 + moon.deg), about: "earning" },
  ];
}

/** Vimsopaka: a planet's standing across a set of charts, out of 20. `good` counts the charts where it is in its own or exaltation sign. */
const SETS = {
  six: { 1: 6, 2: 2, 3: 4, 9: 5, 12: 2, 30: 1 }, seven: { 1: 5, 2: 2, 3: 3, 7: 2.5, 9: 4.5, 12: 2, 30: 1 },
  ten: { 1: 3, 2: 1.5, 3: 1.5, 7: 1.5, 9: 1.5, 10: 1.5, 12: 1.5, 16: 1.5, 30: 1.5, 60: 5 },
  sixteen: { 1: 3.5, 2: 1, 3: 1, 4: 0.5, 7: 0.5, 9: 3, 10: 0.5, 12: 0.5, 16: 2, 20: 0.5, 24: 0.5, 27: 0.5, 30: 1, 40: 0.5, 45: 0.5, 60: 4 },
} as const;
export type VargaSet = keyof typeof SETS;
export function vimsopaka(c: Chart, set: VargaSet = "sixteen"): Record<Graha, { points: number; good: number }> {
  return Object.fromEntries(GRAHAS.map((g) => {
    let points = 0, good = 0;
    for (const [n, w] of Object.entries(SETS[set])) {
      // Full marks only in its own sign; elsewhere by friendship with that sign's lord, exaltation included.
      const s = vargaSign(+n, c.p[g].lon), lord = LORDS[s], own = lord === g || (g === "Ra" && s === 10) || (g === "Ke" && s === 7);
      points += (w * (own ? 20 : [5, 7, 10, 15, 18][compound(g, lord, c.signs) + 2])) / 20;
      if (own || s === EXALT[g][0]) good++;
    }
    return [g, { points, good }];
  })) as Record<Graha, { points: number; good: number }>;
}

/** States (avasthas): by age within the sign, by wakefulness, and by mood from the sign alone. Names are Parashara's (BPHS 45.7-9), who has none of his own for the sign of fall: there the planet takes the mood of a guest in its host's sign. All the moods, with company and light, are in deep/states.ts. */
const AGES = ["Bala (child)", "Kumara (youth)", "Yuva (prime)", "Vriddha (old)", "Mrita (spent)"];
const MOOD: Record<Dignity, string> = { exalted: "Dipta (shining)", moolatrikona: "Svastha (at home)", own: "Svastha (at home)", "great-friend": "Mudita (glad)", friend: "Shanta (calm)", neutral: "Dina (plain)", enemy: "Duhkhita (uneasy)", "great-enemy": "Duhkhita (uneasy)", debilitated: "" };
export function avasthas(c: Chart) {
  return Object.fromEntries(SEVEN.map((g) => {
    const p = c.p[g], i = Math.min(4, Math.floor(p.deg / 6)), d = p.dignity, awake = ["exalted", "moolatrikona", "own"].includes(d) ? "Awake" : ["great-friend", "friend", "neutral"].includes(d) ? "Dreaming" : "Asleep";
    return [g, { age: AGES[isOdd(p.sign) ? i : 4 - i], awake, mood: g !== "Su" && p.sign === c.p.Su.sign ? "Kopita (scorched)" : MOOD[d] || [MOOD["great-enemy"], MOOD.enemy, MOOD.neutral, MOOD.friend, MOOD["great-friend"]][compound(g, LORDS[p.sign], c.signs) + 2] }];
  })) as Record<Graha, { age: string; awake: string; mood: string }>;
}

/** Sahams: sensitive points of the Tajika school, A - B + C. The ones that speak of death, illness and imprisonment are left out on purpose,
 * and so is Gaurava, on which our books disagree. */
type S = { name: string; about: string; f: (x: Ctx) => [number, number, number]; same?: boolean; plain?: boolean };
interface Ctx { l: (g: Graha) => number; asc: number; h: (n: number) => number; lord: (n: number) => Graha; punya: number; shastra: number; day: boolean }
const SAHAMS: S[] = [
  { name: "Punya", about: "fortune", f: (x) => [x.l("Mo"), x.l("Su"), x.asc] }, { name: "Vidya", about: "learning", f: (x) => [x.l("Su"), x.l("Mo"), x.asc] },
  { name: "Yashas", about: "good name", f: (x) => [x.l("Ju"), x.punya, x.asc] }, { name: "Mitra", about: "friends", f: (x) => [x.l("Ju"), x.punya, x.l("Ve")] },
  { name: "Mahatmya", about: "greatness of heart", f: (x) => [x.punya, x.l("Ma"), x.asc] }, { name: "Asha", about: "hopes", f: (x) => [x.l("Sa"), x.l("Ma"), x.asc] },
  { name: "Samartha", about: "ability", f: (x) => (x.lord(1) === "Ma" ? [x.l("Ju"), x.l("Ma"), x.asc] : [x.l("Ma"), x.l(x.lord(1)), x.asc]) },
  { name: "Bhratri", about: "brothers and sisters", f: (x) => [x.l("Ju"), x.l("Sa"), x.asc], same: true },
  { name: "Pitri", about: "father", f: (x) => [x.l("Sa"), x.l("Su"), x.asc] }, { name: "Matri", about: "mother", f: (x) => [x.l("Mo"), x.l("Ve"), x.asc] },
  { name: "Putra", about: "children", f: (x) => [x.l("Ju"), x.l("Mo"), x.asc] }, { name: "Karma", about: "work", f: (x) => [x.l("Ma"), x.l("Me"), x.asc] },
  { name: "Shastra", about: "scripture and skill", f: (x) => [x.l("Ju"), x.l("Sa"), x.l("Me")] }, { name: "Bandhu", about: "kin", f: (x) => [x.l("Me"), x.l("Mo"), x.asc] },
  { name: "Paradesha", about: "foreign lands", f: (x) => [x.h(9), x.l(x.lord(9)), x.asc], same: true }, { name: "Artha", about: "wealth", f: (x) => [x.h(2), x.l(x.lord(2)), x.asc], same: true },
  { name: "Vanik", about: "trade", f: (x) => [x.l("Mo"), x.l("Me"), x.asc] }, { name: "Vivaha", about: "marriage", f: (x) => [x.l("Ve"), x.l("Sa"), x.asc] },
  { name: "Shraddha", about: "devotion", f: (x) => [x.l("Ve"), x.l("Ma"), x.asc] }, { name: "Priti", about: "affection", f: (x) => [x.shastra, x.punya, x.asc] },
  { name: "Vyapara", about: "enterprise", f: (x) => [x.l("Ma"), x.l("Sa"), x.asc], same: true }, { name: "Labha", about: "gains", f: (x) => [x.h(11), x.l(x.lord(11)), x.asc], same: true },
];
export function sahams(c: Chart, day: boolean): Point[] {
  const one = ([a, b, z]: [number, number, number], swap: boolean) => {
    const [p, q] = swap ? [b, a] : [a, b];
    // One sign is added when the third point does not lie on the way from the second to the first.
    return norm360(p - q + z + (norm360(z - q) <= norm360(p - q) ? 0 : 30));
  };
  const x: Ctx = { l: (g) => c.p[g].lon, asc: c.asc, h: (n) => norm360(c.asc + (n - 1) * 30), lord: (n) => lordOf(c, n), punya: 0, shastra: 0, day };
  x.punya = one(SAHAMS[0].f(x), !day);
  x.shastra = one(SAHAMS.find((s) => s.name === "Shastra")!.f(x), !day);
  return SAHAMS.map((s) => ({ name: s.name, about: s.about, lon: one(s.f(x), !day && !s.same) }));
}

/** Parashara's conditional period systems (Shashtihayani, the eighth, waits for the Jyotishi: books differ on how its first period is measured). Each is meant only for births that meet its condition; `applies` tells. */
interface System { id: string; name: string; total: number; first: number; back?: boolean; lords: [Graha, number][]; when: string; applies: (c: Chart, day: boolean) => boolean }
const each = (n: number, gs: string): [Graha, number][] => gs.split(" ").map((g) => [g as Graha, n]);
const inSunHora = (c: Chart) => vargaSign(2, c.asc) === 4, bright = (c: Chart) => norm360(c.p.Mo.lon - c.p.Su.lon) < 180;
export const SYSTEMS: System[] = [
  { id: "shodashottari", name: "Shodashottari", total: 116, first: 7, lords: [["Su", 11], ["Ma", 12], ["Ju", 13], ["Sa", 14], ["Ke", 15], ["Mo", 16], ["Me", 17], ["Ve", 18]], when: "ascendant in the Moon's hora in the dark fortnight, or the Sun's hora in the bright", applies: (c) => inSunHora(c) === bright(c) },
  { id: "dwadashottari", name: "Dwadashottari", total: 112, first: 26, back: true, lords: [["Su", 7], ["Ju", 9], ["Ke", 11], ["Me", 13], ["Ra", 15], ["Ma", 17], ["Sa", 19], ["Mo", 21]], when: "ascendant in a navamsa of Venus", applies: (c) => LORDS[vargaSign(9, c.asc)] === "Ve" },
  { id: "panchottari", name: "Panchottari", total: 105, first: 16, lords: [["Su", 12], ["Me", 13], ["Sa", 14], ["Ma", 15], ["Ve", 16], ["Mo", 17], ["Ju", 18]], when: "Cancer rising, in Cancer's own twelfth part", applies: (c) => c.ascSign === 3 && vargaSign(12, c.asc) === 3 },
  { id: "shatabdika", name: "Shatabdika", total: 100, first: 26, lords: [["Su", 5], ["Mo", 5], ["Ve", 10], ["Me", 10], ["Ju", 20], ["Ma", 20], ["Sa", 30]], when: "ascendant in the same sign in the navamsa", applies: (c) => vargaSign(9, c.asc) === c.ascSign },
  { id: "chaturashiti", name: "Chaturashiti-sama", total: 84, first: 14, lords: each(12, "Su Mo Ma Me Ju Ve Sa"), when: "lord of the 10th in the 10th", applies: (c) => c.p[lordOf(c, 10)].house === 10 },
  { id: "dwisaptati", name: "Dwisaptati-sama", total: 72, first: 18, lords: each(9, "Su Mo Ma Me Ju Ve Sa Ra"), when: "ascendant's lord in the 7th, or the 7th lord in the ascendant", applies: (c) => c.p[lordOf(c, 1)].house === 7 || c.p[lordOf(c, 7)].house === 1 },
  { id: "shattrimsha", name: "Shat-trimsha-sama", total: 36, first: 21, lords: [["Mo", 1], ["Su", 2], ["Ju", 3], ["Ma", 4], ["Me", 5], ["Sa", 6], ["Ve", 7], ["Ra", 8]], when: "born by day with the ascendant in the Sun's hora, or by night in the Moon's", applies: (c, day) => inSunHora(c) === day },
];
export function conditional(c: Chart, day: boolean): { id: string; name: string; when: string; applies: boolean; total: number; periods: Period[] }[] {
  const { index, part } = nakOf(c.p.Mo.lon), year = c.settings.yearDays * DAY_MS;
  return SYSTEMS.map((s) => {
    const i0 = mod(s.back ? s.first - index : index - s.first, 27) % s.lords.length;
    let t = c.ms - part * s.lords[i0][1] * year;
    const periods = s.lords.map((_, k) => { const [lord, y] = s.lords[(i0 + k) % s.lords.length], start = t; t += y * year; return { lord, start, end: t, level: 1 }; });
    return { id: s.id, name: s.name, when: s.when, applies: s.applies(c, day), total: s.total, periods };
  });
}
