/**
 * Days that are not reckoned by tithi, for a calendar that hangs in every kind of home: the nation's three, the Christian feasts that follow Easter, and the Islamic months, which open when the new crescent is first seen.
 *
 * Easter: the Gregorian rule (the anonymous algorithm printed in Nature, 1876). Crescent: B. D. Yallop's test of 1997 (Royal Greenwich Observatory, NAO Technical Note 69), which weighs how high the Moon stands above the Sun against how wide her lit edge is,
 * taken four ninths of the way from sunset to moonset. A month opens on the day after the evening she falls in his class A, easily seen with the naked eye, which is what a whole country looking needs; his wider class B, seen by a keen eye in clear air, opens a quarter of the months a day early. Against the days India kept from 2018 to 2025 it gives 31 of 32. Eyes, clouds and committees have the last word, so these days may move by one, and say so.
 */
import type { Ephemeris } from "../ephemeris.ts";
import { crossing, newMoonAfter, topocentric, type Spot } from "./sky-deep.ts";

export type HolidayId = "republic-day" | "independence-day" | "gandhi-jayanti" | "ambedkar-jayanti" | "good-friday" | "easter" | "christmas" | "ramadan" | "eid-al-fitr" | "eid-al-adha" | "ashura" | "mawlid";
export interface Holiday { id: HolidayId; date: { year: number; month: number; day: number }; /** The day rests on the sight of the Moon and may fall one sooner or later. */ sighted: boolean; /** Kept by India alone. */ nation: boolean }

const RAD = Math.PI / 180, DAY = 864e5;
const dayOf = (ms: number) => { const d = new Date(ms); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() }; };
/** Easter Sunday of a year of the Gregorian calendar. */
export function easter(year: number): { year: number; month: number; day: number } {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
  return { year, month: Math.floor(n / 31), day: (n % 31) + 1 };
}
/** Yallop's q for the evening of a civil day, given as the UT Julian day of its noon at the place. Null when the Moon sets before the Sun or either does not set. */
export function crescent(eph: Ephemeris, noon: number, s: Spot): { q: number; seen: boolean } | null {
  const sunset = crossing(eph, "sun", noon, s, "set", -0.8333), moonset = crossing(eph, "moon", noon, s, "set", -0.8333);
  if (sunset === null || moonset === null || sunset - noon > 0.6 || moonset <= sunset || moonset - sunset > 0.4) return null;
  const at = sunset + (4 / 9) * (moonset - sunset), sun = topocentric(eph, "sun", at, s), moon = topocentric(eph, "moon", at, s);
  // Yallop weighs heights as from the Earth's centre: the parallax is put back. The width of the lit edge is as seen from the ground.
  const over = moon.alt + moon.parallax - sun.alt, aside = (moon.az - sun.az) * RAD, apart = Math.acos(Math.cos(over * RAD) * Math.cos(aside)), half = (Math.asin(1737.4 / moon.dist) / RAD) * 60, W = half * (1 - Math.cos(apart));
  const q = (over - (11.8371 - 6.3226 * W + 0.7319 * W * W - 0.1018 * W ** 3)) / 10;
  return { q, seen: q > 0.216 };
}
/** India keeps one day, and a sighting anywhere in it is taken: the month opens when any of these sees the crescent. */
const INDIA: Spot[] = [{ lat: 28.61, lon: 77.21 }, { lat: 18.97, lon: 72.83 }, { lat: 22.57, lon: 88.36 }, { lat: 13.08, lon: 80.27 }, { lat: 26.85, lon: 80.95 }];
/** The Islamic months that open from one instant to another: number of the month, 0 = Muharram, the year, and the first day. */
export function islamicMonths(eph: Ephemeris, fromMs: number, toMs: number, place: Spot, india: boolean): { month: number; year: number; first: number }[] {
  const spots = india ? INDIA : [place], out: { month: number; year: number; first: number }[] = [];
  for (let t = fromMs / DAY + 2440587.5 - 32; ; ) {
    const moon = newMoonAfter(eph, t), zone = (india ? 77.2 : place.lon) / 360; if ((moon - 2440587.5) * DAY > toMs) return out;
    // The local civil day that holds the conjunction, then the next two: the crescent is never later than that in these latitudes, and the month is thirty days at most.
    const day0 = Math.floor(moon + 0.5 + zone); let k = 0; while (k < 3 && !spots.some((s) => crescent(eph, day0 + k - zone, s)?.seen)) k++;
    // Counted from the conjunction of 5 July 2024, which opened Muharram 1446.
    const n = Math.round((moon - 2460497.46) / 29.530588), first = (day0 + k + 1 - 2440588) * DAY;
    if (first >= fromMs - 31 * DAY && first < toMs) out.push({ month: ((n % 12) + 12) % 12, year: 1446 + Math.floor(n / 12), first });
    t = moon + 20;
  }
}
const ISLAMIC: [HolidayId, number, number][] = [["ashura", 0, 10], ["mawlid", 2, 12], ["ramadan", 8, 1], ["eid-al-fitr", 9, 1], ["eid-al-adha", 11, 10]];
/** The year's holidays at a place, in order. `nation` ones are left out where the place is not in India. */
export async function holidays(eph: Ephemeris, year: number, place: Spot, india: boolean): Promise<Holiday[]> {
  const from = Date.UTC(year, 0, 1), to = Date.UTC(year + 1, 0, 1), sunday = easter(year), east = Date.UTC(year, sunday.month - 1, sunday.day);
  await eph.cover(from / DAY + 2440587.5 - 50, to / DAY + 2440587.5 + 10);
  const out: Holiday[] = [{ id: "good-friday", date: dayOf(east - 2 * DAY), sighted: false, nation: false }, { id: "easter", date: sunday, sighted: false, nation: false }, { id: "christmas", date: { year, month: 12, day: 25 }, sighted: false, nation: false }];
  if (india) { const at = (id: HolidayId, month: number, day: number, since: number) => { if (year >= since) out.push({ id, date: { year, month, day }, sighted: false, nation: true }); }; at("republic-day", 1, 26, 1950); at("independence-day", 8, 15, 1947); at("gandhi-jayanti", 10, 2, 1948); at("ambedkar-jayanti", 4, 14, 1957); }
  for (const m of islamicMonths(eph, from - 12 * DAY, to, place, india)) for (const [id, month, day] of ISLAMIC) { const ms = m.first + (day - 1) * DAY; if (m.month === month && ms >= from && ms < to) out.push({ id, date: dayOf(ms), sighted: true, nation: false }); }
  const key = (h: Holiday) => h.date.month * 100 + h.date.day;
  return out.sort((a, b) => key(a) - key(b));
}
