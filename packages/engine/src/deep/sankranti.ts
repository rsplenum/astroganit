/**
 * The Sun's twelve crossings of a year, as chapter 3 of Muhurta Chintamani (Rama Daivajna, Kashi, 1600) reads them: what each is called, what it rides and wears,
 * what it says of grain and rain, and what it brings to each birth star.
 * The holy hours are those of the festival pages, by Dharma Sindhu. Verse 5 of the chapter is broader: sixteen ghatis on either side of any crossing.
 * The chapter also ties crossings to castes (verses 1-3 and 16). Those lines are not worked out here.
 */
import { mod, norm360 } from "../angle.ts";
import { jdFromMs, msFromJd, townOffset, ttFromUt } from "../time.ts";
import { ayanamsa, nutation, riseSet, whenReaches } from "../sky.ts";
import { DEFAULTS, grahaLon, type Settings } from "../chart.ts";
import { karanaName, limbsAt } from "../panchang.ts";
import { festivals, holyHours, type Interval, type Place } from "../festivals.ts";
import type { Ephemeris } from "../ephemeris.ts";

/** What the crossing rides, wears and holds, by the half of the lunar day it falls in, from Bava. Verses 14-17. */
export const RIDES = [
  ["Bava", "a lion", "white", "a sling", "rice", "musk", "punnaga"], ["Balava", "a tiger", "yellow", "a mace", "rice cooked in milk", "saffron", "jasmine"],
  ["Kaulava", "a boar", "green", "a sword", "food that was begged", "red sandal", "bakula"], ["Taitila", "a donkey", "pale yellow", "a staff", "fried sweets", "clay", "ketaki"],
  ["Gara", "an elephant", "red", "a bow", "milk", "gorochana", "bilva"], ["Vanija", "a buffalo", "dark blue", "a javelin", "curds", "lac", "arka"],
  ["Vishti", "a horse", "black", "a spear", "rice cooked with pulses", "civet", "durva grass"], ["Shakuni", "a dog", "many colours", "a noose", "jaggery", "turmeric", "lotus"],
  ["Chatushpada", "a ram", "a blanket", "a goad", "honey", "collyrium", "mallika"], ["Naga", "a bull", "nothing", "a thrown weapon", "ghee", "aloe wood", "patala"],
  ["Kimstughna", "a cock", "the colour of a cloud", "an arrow", "sugar", "camphor", "hibiscus"],
] as const;
/** Verse 13. */
const LIES = ["Taitila", "Naga", "Chatushpada"], STANDS = ["Kimstughna", "Shakuni", "Kaulava"];
/** Verses 1-2: the name by the weekday, Sunday first, and the stars that go with it. */
export const CALLED = [
  ["Ghora", [1, 9, 10, 19, 24]], ["Dhvankshi", [0, 7, 12]], ["Mahodari", [6, 14, 21, 22, 23]], ["Mandakini", [4, 13, 16, 26]], ["Manda", [3, 11, 20, 25]], ["Mishra", [2, 15]], ["Rakshasi", [5, 8, 17, 18]],
] as const;
/** Verse 10: stars of forty-five muhurtas and of fifteen. The rest have thirty. */
const LONG = [3, 6, 11, 15, 20, 25], SHORT = [1, 5, 8, 14, 17, 23];
/** Verse 12: how much of twenty the year is worth, from the weekday of the entry into Cancer, Sunday first. */
const YEAR = [10, 20, 8, 12, 18, 18, 5];
/** Verse 18: counted from the star before the one the crossing falls in. */
export const BRINGS = [[3, "a journey", 0], [6, "comfort", 1], [3, "aches", -1], [6, "new clothes", 1], [3, "money spent", -1], [6, "money", 1]] as const;

export interface Crossing {
  sign: number; at: number; /** Counted from sunrise, Sunday 0. */ weekday: number; star: number; karana: string;
  kind: "ayana" | "vishuva" | "shadashiti" | "vishnupada";
  /** Its name by the weekday, its name by the star, and whether the two agree, as the verse wants for the full effect. */
  called: { day: string; star: string; full: boolean };
  ride: { mount: string; cloth: string; weapon: string; food: string; paste: string; flower: string };
  posture: "lying" | "sitting" | "standing"; muhurtas: 15 | 30 | 45;
  /** What the star says of the price of grain this month, and what the posture says of grain and rain: 1 cheap or good, 0 level, -1 dear or poor. */
  grain: -1 | 0 | 1; rain: -1 | 0 | 1;
  /** For the entry into Cancer only: how much of twenty the year is worth. */
  year?: number;
  /** Its holy hours where the reader is, as the festival pages reckon them. */
  holy?: Interval;
  /** When the Sun enters the same sign of the moving zodiac: verse 9 holds it holy for gifts and prayer. */
  moving: number;
}
const KIND = (s: number): Crossing["kind"] => (s === 3 || s === 9 ? "ayana" : s % 6 === 0 ? "vishuva" : s % 3 === 2 ? "shadashiti" : "vishnupada");

/** The weekday an instant belongs to when days run from sunrise. */
function dayFromSunrise(eph: Ephemeris, jd: number, place: Place): number {
  // The day is named by the town's clock, which near the date line is not the day its longitude would give.
  const turn = townOffset(msFromJd(jd), place.zone, place.lon) / 86400, day = Math.floor(jd + 0.5 + turn), up = riseSet(eph, "sun", day - 0.5 - turn, place.lat, place.lon, "rise");
  return mod(day + 1 - (up !== null && jd < up ? 1 : 0), 7);
}

/** What a crossing that fell in `star` brings to those born under `birth`. */
export function brings(star: number, birth: number): { says: string; tone: -1 | 0 | 1 } {
  let n = mod(birth - (star - 1), 27);
  for (const [k, says, tone] of BRINGS) { if (n < k) return { says, tone }; n -= k; }
  throw new Error("unreachable");
}

/** The crossings of one civil year at a place, in the order they come. */
export async function crossings(eph: Ephemeris, place: Place, year: number, settings: Settings = DEFAULTS): Promise<Crossing[]> {
  const all = (await festivals(eph, place, { year, month: 1, day: 1 }, { year, month: 12, day: 31 })).filter((f) => f.id.startsWith("sankranti-") && f.why.sankranti);
  // The festival pages keep the almanacs' ayanamsa. By any other the Sun crosses at another hour, often on another day.
  const ours = settings.ayanamsa === DEFAULTS.ayanamsa, sun = (t: number) => grahaLon(eph, "Su", t, settings), open = jdFromMs(Date.UTC(year, 0, 1) - townOffset(Date.UTC(year, 0, 1), place.zone, place.lon) * 1000);
  const list = ours ? all.map((f) => ({ ...f.why.sankranti!, holy: f.muhurta })) : Array.from({ length: 12 }, (_, sign) => { const jd = whenReaches(sun, sign * 30, open, 0.9856); return { sign, at: msFromJd(jd), holy: holyHours(eph, place, sign, jd) }; }).sort((a, b) => a.at - b.at);
  return list.map(({ sign, at, holy }): Crossing => {
    const jd = jdFromMs(at), l = limbsAt(eph, jd + 1e-5, settings), karana = karanaName(l.karana), r = RIDES.find((x) => x[0] === karana)!, weekday = dayFromSunrise(eph, jd, place), byStar = CALLED.find((c) => (c[1] as readonly number[]).includes(l.nak))![0];
    const aya = ayanamsa(settings.ayanamsa, ttFromUt(jd)), posture = LIES.includes(karana) ? "lying" : STANDS.includes(karana) ? "standing" : "sitting", muhurtas = LONG.includes(l.nak) ? 45 : SHORT.includes(l.nak) ? 15 : 30;
    return {
      sign, at, weekday, star: l.nak, karana, kind: KIND(sign), called: { day: CALLED[weekday][0], star: byStar, full: byStar === CALLED[weekday][0] },
      ride: { mount: r[1], cloth: r[2], weapon: r[3], food: r[4], paste: r[5], flower: r[6] }, posture, muhurtas, grain: muhurtas === 45 ? 1 : muhurtas === 15 ? -1 : 0, rain: posture === "standing" ? 1 : posture === "lying" ? -1 : 0,
      ...(sign === 3 ? { year: YEAR[weekday] } : {}), ...(holy ? { holy } : {}), moving: msFromJd(whenReaches((t) => { const tt = ttFromUt(t); return norm360(eph.at("sun", tt).lon + nutation(tt).dpsi); }, sign * 30, jd - aya * 1.02 - 1, 0.9856)),
    };
  });
}
