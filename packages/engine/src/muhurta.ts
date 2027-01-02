/**
 * Finds good days for a purpose: hours in which star, tithi, weekday and yoga all allow it,
 * with Rahu Kalam and Bhadra cut out, and the day checked against the person's own birth star if given.
 * Stars, weekdays and tithis follow Muhurta Chintamani, each list read against its verse in our library: work and trade 2.17, marriage 6.55, a new home 13.1 and 13.4,
 * a mount or vehicle 2.18 (Rohini added, as almanacs now print), a journey 11.9, first letters and study 5.37-38, a name 5.11. Where the book only bars the empty tithis and the new Moon, the 1st, 6th, 8th and full Moon are left out too. A wedding still needs its own ascendant, chosen by an astrologer.
 */
import type { Ephemeris } from "./ephemeris.ts";
import { grahaLon } from "./chart.ts";
import { MONTHS, panchang, type Panchang, type Span } from "./panchang.ts";
import { DAY_MS, jdFromMs, ttFromUt } from "./time.ts";
import { NAKSHATRAS, signOf, SIGNS } from "./zodiac.ts";
import { norm360, sep } from "./angle.ts";
import { angles, ayanamsa } from "./sky.ts";

export interface Purpose { id: string; name: string; stars: number[]; days: number[]; tithis: number[]; strict?: boolean }
const T = [1, 2, 4, 6, 9, 10, 11, 12]; // 2nd, 3rd, 5th, 7th, 10th to 13th, counted from 0
export const PURPOSES: Purpose[] = [
  { id: "begin", name: "Start work or open a business", stars: [0, 3, 4, 7, 11, 12, 13, 16, 20, 25, 26], days: [1, 3, 4, 5], tithis: T },
  { id: "marriage", name: "Marriage", stars: [3, 4, 9, 11, 12, 14, 16, 18, 20, 25, 26], days: [1, 3, 4, 5], tithis: T, strict: true },
  { id: "home", name: "Move into a home", stars: [3, 4, 11, 13, 16, 20, 25, 26], days: [1, 3, 4, 5, 6], tithis: T, strict: true },
  { id: "buy", name: "Buy a vehicle or something lasting", stars: [0, 3, 4, 6, 7, 12, 13, 14, 16, 21, 22, 23, 26], days: [1, 3, 4, 5], tithis: T },
  { id: "travel", name: "Set out on a journey", stars: [0, 4, 6, 7, 12, 16, 21, 22, 26], days: [0, 1, 3, 4, 5], tithis: T.filter((t) => t !== 11) },
  { id: "study", name: "Begin learning", stars: [0, 4, 5, 6, 7, 8, 10, 12, 13, 14, 16, 18, 19, 21, 22, 23, 24, 26], days: [0, 3, 4, 5], tithis: [1, 2, 4, 5, 9, 10, 11] },
  { id: "name", name: "Name a child", stars: [0, 3, 4, 6, 7, 11, 12, 13, 14, 16, 20, 21, 22, 23, 25, 26], days: [1, 3, 4, 5], tithis: T },
];
/** A stretch of good hours, with the star and the tithi that make it good: places in the lists of 27 stars and of 30 tithis, counted from the bright first. */
export interface GoodSpan extends Span { star: number; tithi: number }
/** A sign of the zodiac while it is on the eastern horizon. */
export interface Rising { sign: number; start: number; end: number }
export interface GoodDay { date: { year: number; month: number; day: number }; weekday: number; best: GoodSpan[]; minutes: number; why: string[]; against: string[]; /** The stretch of the year it falls in, when that alone rules it out; and what a careful family would still ask about on a day that is offered. */ closed: Season[]; ask: Season[]; caution: string | null; personal: "supports" | "neutral" | "against" | null; panchang: Panchang }
/** Birth star and sign of the person, when known. */
export interface Person { nak: number; sign: number }

const TARA = ["a star of the same planet as yours, neutral", "wealth", "obstacle", "well-being", "opposition", "achievement", "danger", "friend", "great friend"];
const cut = (free: GoodSpan[], bad: { start: number; end: number }[]) => bad.reduce((list, b) => list.flatMap((s) => (b.end <= s.start || b.start >= s.end ? [s] : [{ ...s, end: Math.max(s.start, b.start) }, { ...s, start: Math.min(s.end, b.end) }].filter((x) => x.end - x.start > 0))), free);

/**
 * Months kept free of weddings and house moves. Regions differ, and by more than a day: a northern almanac stops for the four months of Vishnu's sleep, while Kerala marries most in Chingam and Telugu families in Shravana, both inside them.
 *   north   Chaturmas, and the Sun in Sagittarius or Pisces (Kharmas); for a house also lunar Chaitra (Muhurta Chintamani 13.4)
 *   deccan  Telugu and Kannada: Ashadha, Bhadrapada and Pushya, and the Sun in Sagittarius; for a house also Chaitra
 *   tamil   Aadi, Purattasi and Margazhi; for a house also Aani, Maasi and Panguni
 *   kerala  Karkidakam, Kanni and Dhanu
 *   east    Bengal and Assam: Bhadra, Ashwin, Kartik, Poush and Chaitra of the Sun's calendar, and the wedding itself after dark. A Bengali almanac for 1426 (2019-20) gives 54 dates on this rule, all of their hours between sunset and sunrise, ten of them while Venus was hidden.
 */
export type Custom = "north" | "deccan" | "tamil" | "kerala" | "east";
/** Why a whole stretch of days is left out. `month` is a lunar month and `sun` the sign the Sun is in, where that is the reason. */
export interface Season { id: "extra" | "chaturmas" | "month" | "sun" | "jupiter" | "venus" | "weekday"; month?: number; sun?: number }
const SUNS: Record<Custom, number[]> = { north: [8, 11], deccan: [8], tamil: [3, 5, 8], kerala: [3, 5, 8], east: [4, 5, 6, 8, 11] }, HOUSE_SUNS: Partial<Record<Custom, number[]>> = { tamil: [2, 3, 5, 8, 10, 11] };
/** In the north a wedding is held after dark as often as by day, so its hours run to the next sunrise; in the east they begin at sunset. In both, a weekday outside the best four is a second choice and not a bar. In the south it is held by day, and on Sundays too. */
const AFTER_DARK: Custom[] = ["north", "east"];
function season(eph: Ephemeris, p: Panchang, custom: Custom, home: boolean): { out: Season[]; hidden: Season[] } {
  const jd = jdFromMs(p.sunrise), lon = (g: "Su" | "Ju" | "Ve") => grahaLon(eph, g, jd), out: Season[] = [], sun = lon("Su"), sign = signOf(sun), m = MONTHS.indexOf(p.month.amanta);
  if (p.month.extra) out.push({ id: "extra" });
  if (((home && HOUSE_SUNS[custom]) || SUNS[custom]).includes(sign)) out.push({ id: "sun", sun: sign });
  const hidden: Season[] = [...(sep(lon("Ju"), sun) < 11 ? [{ id: "jupiter" } as const] : []), ...(sep(lon("Ve"), sun) < 10 ? [{ id: "venus" } as const] : [])];
  if (home && m === 0 && (custom === "north" || custom === "deccan")) out.push({ id: "month", month: 0 });
  if (custom === "deccan" && [3, 5, 9].includes(m)) out.push({ id: "month", month: m });
  if (custom === "north") {
    const t = p.tithi[0], bright = t.note === "Shukla", past11 = ["Ekadashi", "Dwadashi", "Trayodashi", "Chaturdashi", "Purnima"].includes(t.name);
    if ((m === 3 && (!bright || past11)) || [4, 5, 6].includes(m) || (m === 7 && bright && !past11)) out.push({ id: "chaturmas" });
  }
  // Printed Tamil and Bengali lists keep wedding dates while Jupiter or Venus is hidden; elsewhere those weeks are left empty.
  return !home && (custom === "tamil" || custom === "east") ? { out, hidden } : { out: [...out, ...hidden], hidden: [] };
}
const SAID = (s: Season) => s.id === "extra" ? "It is an extra month (Adhika), when these are not held" : s.id === "chaturmas" ? "It falls in the four months of Vishnu's rest (Chaturmas), when these are not held" : s.id === "jupiter" ? "Jupiter is hidden by the Sun" : s.id === "venus" ? "Venus is hidden by the Sun" : s.id === "month" ? `It is ${MONTHS[s.month!]}, when these are not held` : [8, 11].includes(s.sun!) ? "The Sun is in a sign of Jupiter (Kharmas), when these are not held" : `The Sun is in ${SIGNS[s.sun!].en}, when these are not held`;

/** The signs that rise between two instants at a place, to the second. A wedding or a move is held under a chosen one. */
export function rising(from: number, to: number, lat: number, lon: number): Rising[] {
  const at = (ms: number) => { const jd = jdFromMs(ms), a = angles(jd, lat, lon); return signOf(norm360(a.asc - a.dpsi - ayanamsa("lahiri", ttFromUt(jd)))); }, out: Rising[] = [], STEP = 4 * 60_000;
  let t = from, sign = at(from);
  out.push({ sign, start: from, end: to });
  while (t < to) {
    const n = Math.min(t + STEP, to), s = at(n);
    if (s !== sign) {
      let a = t, b = n;
      while (b - a > 1000) { const m = (a + b) / 2; if (at(m) === sign) a = m; else b = m; }
      out[out.length - 1].end = b; out.push({ sign: s, start: b, end: to }); sign = s;
    }
    t = n;
  }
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

export async function goodDays(eph: Ephemeris, purpose: Purpose, from: { year: number; month: number; day: number }, days: number, lat: number, lon: number, zone: string, who?: Person, custom: Custom = "north"): Promise<GoodDay[]> {
  const out: GoodDay[] = [], t0 = Date.UTC(from.year, from.month - 1, from.day);
  for (let i = 0; i < days; i++) {
    const d = new Date(t0 + i * DAY_MS), date = { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() }, p = await dayOf(eph, date, lat, lon, zone);
    if (!p) continue;
    const against: string[] = [], why: string[] = [];
    const wedding = purpose.id === "marriage", late = wedding && AFTER_DARK.includes(custom), other = !purpose.days.includes(p.weekday), { out: closed, hidden } = purpose.strict ? season(eph, p, custom, purpose.id === "home") : { out: [], hidden: [] };
    if (other && !late && !(wedding && p.weekday === 0)) against.push(`${WEEK[p.weekday]} is not chosen for this`); else if (!other || !late) why.push(`${WEEK[p.weekday]} suits it`);
    against.push(...closed.map(SAID));
    const day = { name: "", start: wedding && custom === "east" ? p.sunset : p.sunrise, end: late ? p.nextSunrise : p.sunset };
    const star = p.nakshatra.filter((s) => purpose.stars.includes(NAKSHATRAS.findIndex((x) => x.en === s.name))), tithi = p.tithi.filter((s) => purpose.tithis.includes(TITHI.indexOf(s.name)));
    if (!star.some((s) => s.start < day.end)) against.push(`${p.nakshatra[0].name} is not one of its stars`);
    if (!tithi.some((s) => s.start < day.end)) against.push(`${p.tithi[0].name} is not one of its tithis`);
    let best = star.flatMap((s) => tithi.map((x) => ({ name: `${s.name}, on ${x.note} ${x.name}`, star: NAKSHATRAS.findIndex((k) => k.en === s.name), tithi: TITHI.indexOf(x.name) + (x.note === "Shukla" ? 0 : 15), start: Math.max(day.start, s.start, x.start), end: Math.min(day.end, s.end, x.end) }))).filter((s) => s.end > s.start);
    const met = best.some((s) => s.end > s.start);
    best = cut(best, [...p.avoid, ...p.yoga.filter((y) => y.note), ...p.karana.filter((k) => k.note)]).filter((s) => s.end - s.start >= 24 * 60_000).sort((a, b) => a.start - b.start);
    if (best.length) why.push(...[...new Set(best.map((b) => b.name))].map((x) => `The Moon is in ${x}`));
    else if (!against.length) against.push(met ? "Its good star and tithi are taken up by Bhadra, a hard yoga or Rahu Kalam" : "Its good star and its good tithi do not meet on this day");
    let personal: GoodDay["personal"] = null;
    if (who) {
      const read = (ms: number) => { const moon = grahaLon(eph, "Mo", jdFromMs(ms)), nak = Math.floor((moon * 27) / 360) % 27, tara = (nak - who.nak + 27) % 9, house = ((signOf(moon) - who.sign + 12) % 12) + 1; return { nak, tara, house, sign: signOf(moon), bad: [2, 4, 6].includes(tara) || [4, 8, 12].includes(house) }; };
      // The Moon may change sign inside a stretch, and a day may hold two stars, so each part is asked for itself and only the good ones are kept.
      const parts = best.flatMap((s) => {
        const a = read(s.start + 1000).sign; if (read(s.end - 1000).sign === a) return [s];
        let x = s.start, y = s.end; while (y - x > 1000) { const m = (x + y) / 2; if (read(m).sign === a) x = m; else y = m; }
        return [{ ...s, end: x }, { ...s, start: y }].filter((q) => q.end - q.start >= 24 * 60_000);
      }), kept = parts.filter((s) => !read(s.start + 60_000).bad);
      if (kept.length) best = kept;
      const at = best[0] ?? day, { nak, tara, house, bad } = read(at.start + 60_000);
      personal = bad ? "against" : tara === 0 ? "neutral" : "supports";
      (personal === "against" ? against : why).push(`From your birth star the day's star means ${nak === who.nak ? "your own star, neutral" : TARA[tara]}, and the Moon is ${house === 1 ? "in your own sign" : `${house}${house === 2 ? "nd" : house === 3 ? "rd" : "th"} from your Moon`}`);
    }
    // Kharmas bars weddings and moves above. For other beginnings customs differ, so it is said and left to the family.
    const sun = signOf(grahaLon(eph, "Su", jdFromMs(p.sunrise))), ask: Season[] = [...(other && late ? [{ id: "weekday" } as const] : []), ...hidden, ...(["begin", "buy", "name"].includes(purpose.id) && [8, 11].includes(sun) && (custom === "north" || sun === 8) ? [{ id: "sun", sun } as const] : [])], caution = ask.some((x) => x.id === "sun") ? `It falls in Kharmas, when many families in the north wait for the Sun to change sign in mid-${sun === 8 ? "January" : "April"}.` : null;
    out.push({ closed, ask, caution, date, weekday: p.weekday, best: against.length ? [] : best, minutes: against.length ? 0 : best.reduce((a, s) => a + (s.end - s.start) / 60_000, 0), why, against, personal, panchang: p });
  }
  return out;
}
const WEEK = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const TITHI = ["Pratipada", "Dwitiya", "Tritiya", "Chaturthi", "Panchami", "Shashthi", "Saptami", "Ashtami", "Navami", "Dashami", "Ekadashi", "Dwadashi", "Trayodashi", "Chaturdashi", "Purnima"];
