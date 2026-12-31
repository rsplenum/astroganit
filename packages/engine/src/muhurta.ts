/**
 * Finds good days for a purpose: daylight hours in which star, tithi, weekday and yoga all allow it,
 * with Rahu Kalam and Bhadra cut out, and the day checked against the person's own birth star if given.
 * Star lists follow Muhurta Chintamani as commonly printed. A wedding still needs its own ascendant, chosen by an astrologer.
 */
import type { Ephemeris } from "./ephemeris.ts";
import { grahaLon } from "./chart.ts";
import { panchang, type Panchang, type Span } from "./panchang.ts";
import { DAY_MS, jdFromMs } from "./time.ts";
import { NAKSHATRAS, signOf } from "./zodiac.ts";
import { sep } from "./angle.ts";

export interface Purpose { id: string; name: string; stars: number[]; days: number[]; tithis: number[]; strict?: boolean }
const T = [1, 2, 4, 6, 9, 10, 11, 12]; // 2nd, 3rd, 5th, 7th, 10th to 13th, counted from 0
export const PURPOSES: Purpose[] = [
  { id: "begin", name: "Start work or open a business", stars: [0, 3, 4, 7, 11, 12, 13, 16, 20, 25, 26], days: [1, 3, 4, 5], tithis: T },
  { id: "marriage", name: "Marriage", stars: [3, 4, 9, 11, 12, 14, 16, 18, 20, 25, 26], days: [1, 3, 4, 5], tithis: T, strict: true },
  { id: "home", name: "Move into a home", stars: [3, 4, 11, 13, 16, 20, 25, 26], days: [1, 3, 4, 5, 6], tithis: T, strict: true },
  { id: "buy", name: "Buy a vehicle or something lasting", stars: [0, 3, 4, 6, 7, 12, 13, 14, 16, 21, 22, 23, 26], days: [1, 3, 4, 5], tithis: T },
  { id: "travel", name: "Set out on a journey", stars: [0, 4, 6, 7, 12, 16, 21, 22, 26], days: [0, 1, 3, 4, 5], tithis: T },
  { id: "study", name: "Begin learning", stars: [0, 4, 5, 6, 7, 8, 10, 12, 13, 14, 16, 18, 19, 21, 22, 23, 24, 26], days: [0, 3, 4, 5], tithis: T },
  { id: "name", name: "Name a child", stars: [0, 3, 4, 6, 7, 11, 12, 13, 14, 16, 20, 21, 22, 23, 25, 26], days: [1, 3, 4, 5], tithis: T },
];
export interface GoodDay { date: { year: number; month: number; day: number }; weekday: number; best: Span[]; minutes: number; why: string[]; against: string[]; caution: string | null; personal: "supports" | "neutral" | "against" | null; panchang: Panchang }
/** Birth star and sign of the person, when known. */
export interface Person { nak: number; sign: number }

const TARA = ["a star of the same planet as yours, neutral", "wealth", "obstacle", "well-being", "opposition", "achievement", "danger", "friend", "great friend"];
const cut = (free: Span[], bad: { start: number; end: number }[]) => bad.reduce((list, b) => list.flatMap((s) => (b.end <= s.start || b.start >= s.end ? [s] : [{ ...s, end: Math.max(s.start, b.start) }, { ...s, start: Math.min(s.end, b.end) }].filter((x) => x.end - x.start > 0))), free);

/** Marriage and housewarming are not held in an extra month, while the Sun is in Sagittarius or Pisces, in the four months of Vishnu's sleep, or while Jupiter or Venus is lost in the Sun's light. */
function season(eph: Ephemeris, p: Panchang): string[] {
  const jd = jdFromMs(p.sunrise), lon = (g: "Su" | "Ju" | "Ve") => grahaLon(eph, g, jd), out: string[] = [], sun = lon("Su");
  if (p.month.extra) out.push("It is an extra month (Adhika), when these are not held");
  if ([8, 11].includes(signOf(sun))) out.push("The Sun is in a sign of Jupiter (Kharmas), when these are not held");
  if (sep(lon("Ju"), sun) < 11) out.push("Jupiter is hidden by the Sun");
  if (sep(lon("Ve"), sun) < 10) out.push("Venus is hidden by the Sun");
  const t = p.tithi[0], bright = t.note === "Shukla", past11 = ["Ekadashi", "Dwadashi", "Trayodashi", "Chaturdashi", "Purnima"].includes(t.name), m = p.month.amanta;
  if ((m === "Ashadha" && (!bright || past11)) || ["Shravana", "Bhadrapada", "Ashwina"].includes(m) || (m === "Kartika" && bright && !past11)) out.push("It falls in the four months of Vishnu's rest (Chaturmas), when these are not held");
  return out;
}

/** The same days are asked for again and again as the purpose changes, so each town's days are worked out once. */
const seen = new WeakMap<Ephemeris, Map<string, Promise<Panchang | null>>>();
function dayOf(eph: Ephemeris, date: { year: number; month: number; day: number }, lat: number, lon: number, zone: string) {
  let m = seen.get(eph);
  if (!m) seen.set(eph, (m = new Map()));
  if (m.size > 1500) m.clear();
  const key = [date.year, date.month, date.day, lat, lon, zone].join();
  return m.get(key) ?? (m.set(key, panchang(eph, date, lat, lon, zone).catch((e) => { m.delete(key); throw e; })), m.get(key)!);
}

export async function goodDays(eph: Ephemeris, purpose: Purpose, from: { year: number; month: number; day: number }, days: number, lat: number, lon: number, zone: string, who?: Person): Promise<GoodDay[]> {
  const out: GoodDay[] = [], t0 = Date.UTC(from.year, from.month - 1, from.day);
  for (let i = 0; i < days; i++) {
    const d = new Date(t0 + i * DAY_MS), date = { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() }, p = await dayOf(eph, date, lat, lon, zone);
    if (!p) continue;
    const against: string[] = [], why: string[] = [];
    if (!purpose.days.includes(p.weekday)) against.push(`${WEEK[p.weekday]} is not chosen for this`); else why.push(`${WEEK[p.weekday]} suits it`);
    if (purpose.strict) against.push(...season(eph, p));
    const day: Span = { name: "", start: p.sunrise, end: p.sunset };
    const star = p.nakshatra.filter((s) => purpose.stars.includes(NAKSHATRAS.findIndex((x) => x.en === s.name))), tithi = p.tithi.filter((s) => purpose.tithis.includes(TITHI.indexOf(s.name)));
    if (!star.some((s) => s.start < p.sunset)) against.push(`${p.nakshatra[0].name} is not one of its stars`);
    if (!tithi.some((s) => s.start < p.sunset)) against.push(`${p.tithi[0].name} is not one of its tithis`);
    let best = star.flatMap((s) => tithi.map((x) => ({ name: `${s.name}, on ${x.note} ${x.name}`, start: Math.max(day.start, s.start, x.start), end: Math.min(day.end, s.end, x.end) }))).filter((s) => s.end > s.start);
    best = cut(best, [...p.avoid, ...p.yoga.filter((y) => y.note), ...p.karana.filter((k) => k.note)]).filter((s) => s.end - s.start >= 24 * 60_000).sort((a, b) => a.start - b.start);
    if (best.length) why.push(...[...new Set(best.map((b) => b.name))].map((x) => `The Moon is in ${x}`));
    else if (!against.length) against.push("Its good star and tithi are taken up by Bhadra, a hard yoga or Rahu Kalam");
    let personal: GoodDay["personal"] = null;
    if (who) {
      const at = best[0] ?? day, jd = jdFromMs(at.start + 60_000), moon = grahaLon(eph, "Mo", jd), nak = Math.floor((moon * 27) / 360) % 27, tara = (nak - who.nak + 27) % 9, house = ((signOf(moon) - who.sign + 12) % 12) + 1;
      const badTara = [2, 4, 6].includes(tara), badMoon = [4, 8, 12].includes(house);
      personal = badTara || badMoon ? "against" : tara === 0 ? "neutral" : "supports";
      (personal === "against" ? against : why).push(`From your birth star the day's star means ${nak === who.nak ? "your own star, neutral" : TARA[tara]}, and the Moon is ${house === 1 ? "in your own sign" : `${house}${house === 2 ? "nd" : house === 3 ? "rd" : "th"} from your Moon`}`);
    }
    // Kharmas bars weddings and moves above. For other beginnings customs differ, so it is said and left to the family.
    const sun = signOf(grahaLon(eph, "Su", jdFromMs(p.sunrise))), caution = ["begin", "buy", "name"].includes(purpose.id) && [8, 11].includes(sun) ? `It falls in Kharmas, when many families in the north wait for the Sun to change sign in mid-${sun === 8 ? "January" : "April"}.` : null;
    out.push({ caution, date, weekday: p.weekday, best: against.length ? [] : best, minutes: against.length ? 0 : best.reduce((a, s) => a + (s.end - s.start) / 60_000, 0), why, against, personal, panchang: p });
  }
  return out;
}
const WEEK = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const TITHI = ["Pratipada", "Dwitiya", "Tritiya", "Chaturthi", "Panchami", "Shashthi", "Saptami", "Ashtami", "Navami", "Dashami", "Ekadashi", "Dwadashi", "Trayodashi", "Chaturdashi", "Purnima"];
