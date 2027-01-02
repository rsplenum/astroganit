/** The Hindu day: five limbs with their ending times, month and year, and the day's good and poor hours. */
import { diff, mod, norm360 } from "./angle.ts";
import { DEFAULTS, grahaLon, type Settings } from "./chart.ts";
import type { Ephemeris } from "./ephemeris.ts";
import { riseSet, whenReaches } from "./sky.ts";
import { jdFromMs, msFromJd, resolveCivil } from "./time.ts";
import { NAK, NAKSHATRAS, nakOf, SIGNS, signOf, type Graha } from "./zodiac.ts";

export const TITHIS = ["Pratipada", "Dwitiya", "Tritiya", "Chaturthi", "Panchami", "Shashthi", "Saptami", "Ashtami", "Navami", "Dashami", "Ekadashi", "Dwadashi", "Trayodashi", "Chaturdashi", "Purnima"];
export const YOGAS_27 = ["Vishkambha", "Priti", "Ayushman", "Saubhagya", "Shobhana", "Atiganda", "Sukarma", "Dhriti", "Shula", "Ganda", "Vriddhi", "Dhruva", "Vyaghata", "Harshana", "Vajra", "Siddhi", "Vyatipata", "Variyana", "Parigha", "Shiva", "Siddha", "Sadhya", "Shubha", "Shukla", "Brahma", "Indra", "Vaidhriti"];
const HARD_YOGAS = [0, 5, 8, 9, 12, 14, 16, 18, 26];
const KARANAS = ["Bava", "Balava", "Kaulava", "Taitila", "Gara", "Vanija", "Vishti"];
export const MONTHS = ["Chaitra", "Vaishakha", "Jyeshtha", "Ashadha", "Shravana", "Bhadrapada", "Ashwina", "Kartika", "Margashirsha", "Pausha", "Magha", "Phalguna"];
export const VARAS = [["Ravivara", "Sunday", "Su"], ["Somavara", "Monday", "Mo"], ["Mangalavara", "Tuesday", "Ma"], ["Budhavara", "Wednesday", "Me"], ["Guruvara", "Thursday", "Ju"], ["Shukravara", "Friday", "Ve"], ["Shanivara", "Saturday", "Sa"]] as const;

export const tithiName = (i: number) => (i === 29 ? "Amavasya" : TITHIS[i % 15]);
export const paksha = (i: number) => (i < 15 ? "Shukla" : "Krishna");
export function karanaName(i: number): string {
  if (i === 0) return "Kimstughna";
  if (i >= 57) return ["Shakuni", "Chatushpada", "Naga"][i - 57];
  return KARANAS[(i - 1) % 7];
}
export interface Span { name: string; start: number; end: number; note?: string }
export interface Slot extends Span { good: boolean }

/** Elongation-based limbs at one instant. */
export function limbsAt(eph: Ephemeris, jdUT: number, s: Settings = DEFAULTS) {
  const sun = grahaLon(eph, "Su", jdUT, s), moon = grahaLon(eph, "Mo", jdUT, s), e = norm360(moon - sun);
  return { sun, moon, tithi: Math.floor(e / 12), karana: Math.floor(e / 6), yoga: Math.floor(norm360(sun + moon) / NAK), nak: nakOf(moon).index, pada: nakOf(moon).pada };
}

export interface Panchang {
  weekday: number; vara: string; sunrise: number; sunset: number; nextSunrise: number; moonrise: number | null; moonset: number | null;
  tithi: Span[]; nakshatra: Span[]; yoga: Span[]; karana: Span[];
  paksha: string; month: { amanta: string; purnimanta: string; extra: boolean; /** When the Sun enters two signs between two new Moons, one month holds two names and the year has one fewer: the second name, by each way of counting. From 1850 to 2149 it falls in 1963, 1983 and 2123. */ also: { amanta: string; purnimanta: string } | null }; shaka: number; vikram: number;
  sunSign: string; moonSign: string; ayana: "Uttarayana" | "Dakshinayana"; ritu: string;
  avoid: Span[]; good: Span[]; choghadiya: Slot[];
  /** Hours the South keeps. Durmuhurta: the day's spoilt fifteenths. Varjyam and amrita: the poisoned and the sweet part of each star the Moon passes. Gowri: the Tamil eighths. */
  durmuhurta: Span[]; varjyam: Span[]; amrita: Span[]; gowri: Slot[]; hora: { lord: Graha; start: number; end: number }[];
}

/** Lunar month from the new Moon that opened it. */
function lunarMonth(eph: Ephemeris, jdUT: number, s: Settings) {
  const e = (t: number) => norm360(grahaLon(eph, "Mo", t, s) - grahaLon(eph, "Su", t, s));
  const age = e(jdUT) / 12.1908;
  let start = jdUT - age;
  for (let i = 0; i < 8; i++) start -= diff(e(start), 0) / 12.1908;
  const next = whenReaches(e, 0, start + 20, 12.1908);
  const a = signOf(grahaLon(eph, "Su", start, s)), b = signOf(grahaLon(eph, "Su", next, s));
  // A month in which the Sun changes no sign is extra (adhika) and borrows the next month's name.
  return { index: (a + 1) % 12, extra: a === b, two: (b - a + 12) % 12 === 2, start, next };
}

// Muhurta Chintamani names the lords of each weekday's spoilt hours; these are their places among the fifteen of the day, or of the night.
const DUR: [day: number[], night: number[]][] = [[[14], []], [[9, 12], []], [[4], [7]], [[8], []], [[6, 12], []], [[4, 9], []], [[1, 2], []]];
// Where varjyam and amrita begin in each star, in sixtieths of the Moon's stay. Each lasts four.
const VARJYAM = [50, 24, 30, 40, 14, 21, 30, 20, 32, 30, 20, 18, 21, 20, 14, 14, 10, 14, 20, 24, 20, 10, 10, 18, 16, 24, 30];
const AMRITA = [42, 48, 54, 52, 38, 35, 54, 44, 56, 54, 44, 42, 45, 44, 38, 38, 34, 38, 44, 48, 44, 34, 34, 42, 40, 48, 54];
// Gowri: seven names turn from the weekday (four further on at night), and the poison eighth is put in: by day always where Rahu Kalam falls.
export const GOWRI = ["Uthi", "Amirdha", "Rogam", "Laabam", "Dhanam", "Sugam", "Soram", "Visham"];
const RAHU = [8, 2, 7, 5, 6, 4, 3], VISHAM_NIGHT = [4, 5, 3, 8, 2, 7, 6];

/** Panchang for a civil date at a place. Returns null inside the polar circles on days with no sunrise. */
export async function panchang(eph: Ephemeris, date: { year: number; month: number; day: number }, lat: number, lon: number, zone: string, settings: Partial<Settings> = {}): Promise<Panchang | null> {
  const s = { ...DEFAULTS, ...settings };
  const midnight = jdFromMs(resolveCivil({ ...date, hour: 0, minute: 0 }, zone).ms);
  await eph.cover(midnight - 35, midnight + 35);
  const sunrise = riseSet(eph, "sun", midnight, lat, lon, "rise", s.sunrise);
  if (sunrise === null || sunrise > midnight + 1.1) return null;
  const sunset = riseSet(eph, "sun", sunrise, lat, lon, "set", s.sunrise), nextSunrise = riseSet(eph, "sun", sunrise + 0.3, lat, lon, "rise", s.sunrise);
  if (sunset === null || nextSunrise === null) return null;
  const weekday = new Date(Date.UTC(date.year, date.month - 1, date.day)).getUTCDay();
  const su = (t: number) => grahaLon(eph, "Su", t, s), mo = (t: number) => grahaLon(eph, "Mo", t, s);
  const e = (t: number) => norm360(mo(t) - su(t)), y = (t: number) => norm360(mo(t) + su(t));

  /** All spans of a limb that touch sunrise to next sunrise, named by index. */
  const spans = (f: (t: number) => number, width: number, rate: number, count: number, name: (i: number) => string, note?: (i: number) => string | undefined): Span[] => {
    const out: Span[] = [];
    let i = Math.floor(f(sunrise) / width) % count, t = whenReaches(f, i * width, sunrise - width / rate - 0.6, rate);
    while (t < nextSunrise) {
      const end = whenReaches(f, norm360((i + 1) * width), t + 0.02, rate);
      out.push({ name: name(i), start: msFromJd(t), end: msFromJd(end), note: note?.(i) });
      t = end; i = (i + 1) % count;
    }
    return out.filter((x) => x.end > msFromJd(sunrise));
  };
  const tithi = spans(e, 12, 12.1908, 30, tithiName, paksha), at = limbsAt(eph, sunrise, s);
  const m = lunarMonth(eph, sunrise, s), dark = at.tithi >= 15;
  const D = sunset - sunrise, N = nextSunrise - sunset, ms = msFromJd;
  const eighth = (k: number, name: string): Span => ({ name, start: ms(sunrise + (D * (k - 1)) / 8), end: ms(sunrise + (D * k) / 8) });
  const muhurta = (k: number, name: string): Span => ({ name, start: ms(sunrise + (D * (k - 1)) / 15), end: ms(sunrise + (D * k) / 15) });
  const good: Span[] = [{ name: "Brahma muhurta", start: ms(sunrise - (2 * N) / 15), end: ms(sunrise - N / 15) }];
  if (weekday !== 3) good.push(muhurta(8, "Abhijit muhurta")); // Wednesday's Abhijit is held to be spoilt
  good.push(muhurta(11, "Vijaya muhurta"));

  const DAY = ["Udveg", "Char", "Labh", "Amrit", "Kaal", "Shubh", "Rog"], NIGHT = ["Shubh", "Amrit", "Char", "Rog", "Kaal", "Labh", "Udveg"];
  const GOOD = ["Char", "Labh", "Amrit", "Shubh"], d0 = (weekday * 3) % 7, n0 = NIGHT.indexOf(["Shubh", "Char", "Kaal", "Udveg", "Amrit", "Rog", "Labh"][weekday]);
  const choghadiya: Slot[] = Array.from({ length: 16 }, (_, k) => {
    const day = k < 8, j = k % 8, name = day ? DAY[(d0 + j) % 7] : NIGHT[(n0 + j) % 7], a = day ? sunrise : sunset, w = (day ? D : N) / 8;
    return { name, good: GOOD.includes(name), start: ms(a + j * w), end: ms(a + (j + 1) * w) };
  });
  const fifteenths = (from: number, len: number, which: number[]) => which.map((k): Span => ({ name: "Durmuhurta", start: ms(from + (len * (k - 1)) / 15), end: ms(from + (len * k) / 15) }));
  const [dd, dn] = DUR[weekday], dur = [...fifteenths(sunrise, D, dd), ...fifteenths(sunset, N, dn)].reduce<Span[]>((a, x) => (a.length && Math.abs(a.at(-1)!.end - x.start) < 1000 ? [...a.slice(0, -1), { ...a.at(-1)!, end: x.end }] : [...a, x]), []);
  const gowri: Slot[] = Array.from({ length: 16 }, (_, k) => {
    const day = k < 8, j = k % 8, v = (day ? RAHU : VISHAM_NIGHT)[weekday] - 1, name = GOWRI[j === v ? 7 : (weekday + (day ? 0 : 4) + j - (j > v ? 1 : 0)) % 7], a = day ? sunrise : sunset, w = (day ? D : N) / 8;
    return { name, good: !["Rogam", "Soram", "Visham"].includes(name), start: ms(a + j * w), end: ms(a + (j + 1) * w) };
  });
  const stars = spans(mo, NAK, 13.1764, 27, (i) => String(i));
  const within = (table: number[], name: string) => stars.map((x): Span => { const L = x.end - x.start, a = x.start + (L * table[Number(x.name)]) / 60; return { name, start: a, end: a + L / 15 }; }).filter((x) => x.end > ms(sunrise) && x.start < ms(nextSunrise));
  const H: Graha[] = ["Su", "Ve", "Me", "Mo", "Sa", "Ju", "Ma"], h0 = H.indexOf(VARAS[weekday][2] as Graha);
  const hora = Array.from({ length: 24 }, (_, k) => {
    const day = k < 12, j = k % 12, a = day ? sunrise : sunset, w = (day ? D : N) / 12;
    return { lord: H[(h0 + k) % 7], start: ms(a + j * w), end: ms(a + (j + 1) * w) };
  });
  // The Shaka year turns at Chaitra's new Moon, so late lunar months early in the civil year belong to the year before.
  const early = date.month <= 4 && m.index >= 8, shaka = date.year - (early ? 79 : 78);
  const sunTrop = signOf(eph.at("sun", sunrise).lon), named = (i: number) => ({ amanta: MONTHS[i % 12], purnimanta: MONTHS[(dark && !m.extra ? i + 1 : i) % 12] });
  const rise = riseSet(eph, "moon", sunrise, lat, lon, "rise"), set = riseSet(eph, "moon", sunrise, lat, lon, "set");
  return {
    weekday, vara: VARAS[weekday][0], sunrise: ms(sunrise), sunset: ms(sunset), nextSunrise: ms(nextSunrise),
    moonrise: rise !== null && rise < nextSunrise ? ms(rise) : null, moonset: set !== null && set < nextSunrise ? ms(set) : null,
    tithi,
    nakshatra: stars.map((x) => ({ ...x, name: NAKSHATRAS[Number(x.name)].en })),
    yoga: spans(y, NAK, 14.1624, 27, (i) => YOGAS_27[i], (i) => (HARD_YOGAS.includes(i) ? "held to be hard" : undefined)),
    karana: spans(e, 6, 12.1908, 60, karanaName, (i) => (karanaName(i) === "Vishti" ? "Bhadra: avoid new starts" : undefined)),
    paksha: paksha(at.tithi),
    month: { ...named(m.index), extra: m.extra, also: m.two ? named(m.index + 1) : null },
    shaka, vikram: shaka + 135,
    sunSign: SIGNS[signOf(at.sun)].en, moonSign: SIGNS[signOf(at.moon)].en,
    ayana: sunTrop >= 9 || sunTrop <= 2 ? "Uttarayana" : "Dakshinayana",
    ritu: ["Vasanta (spring)", "Grishma (summer)", "Varsha (rains)", "Sharad (autumn)", "Hemanta (early winter)", "Shishira (late winter)"][Math.floor(mod(sunTrop + 1, 12) / 2)],
    avoid: [eighth(RAHU[weekday], "Rahu Kalam"), eighth([5, 4, 3, 2, 1, 7, 6][weekday], "Yamaganda"), eighth([7, 6, 5, 4, 3, 2, 1][weekday], "Gulika Kalam")],
    good, choghadiya, hora, durmuhurta: dur, varjyam: within(VARJYAM, "Varjyam"), amrita: within(AMRITA, "Amrita"), gowri,
  };
}

/** The day an instant belongs to: one before sunrise is still in the day before. */
export async function panchangAt(eph: Ephemeris, ms: number, date: { year: number; month: number; day: number }, lat: number, lon: number, zone: string, settings: Partial<Settings> = {}): Promise<Panchang | null> {
  const p = await panchang(eph, date, lat, lon, zone, settings); if (!p || ms >= p.sunrise) return p;
  const d = new Date(Date.UTC(date.year, date.month - 1, date.day - 1)); return panchang(eph, { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() }, lat, lon, zone, settings);
}
