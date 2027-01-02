/** The two books an astrologer keeps beside the almanac, for one town and one year: where every planet stands each morning, and when each sign begins to rise each day. Names, figures and drawings only, so it is the same in every language. */
import { angles, ayanamsa, type Ephemeris, type Graha, GRAHAS, jdFromMs, makeChart, norm360, NAKSHATRAS, panchang, resolveCivil, rising, ttFromUt } from "@astroganit/engine";
import far from "../../../../packages/words/far-planets.json";
import { num, weekday } from "../i18n/format.ts";
import { nameOf, type Town } from "../i18n/languages.ts";
import type { Words } from "../i18n/words.ts";
import { t24, yearSky } from "./almanac.ts";

const COLUMNS: Graha[] = ["Su", "Mo", "Ma", "Me", "Ju", "Ve", "Sa", "Ra"], FAR = ["uranus", "neptune", "pluto"] as const, MIN = 60_000, SIDEREAL = 86164.0905e3;
const FAR_NAMES = (lang: string) => (far as unknown as Record<string, string[]>)[lang] ?? ["Uranus", "Neptune", "Pluto"];
export async function tables(eph: Ephemeris, town: Town, year: number, w: Words, step: (done: number, of: number) => void = () => {}) {
  const at = (jd: number) => { const a = angles(jd, town.lat, town.lon); return Math.floor(norm360(a.asc - a.dpsi - ayanamsa("lahiri", ttFromUt(jd))) / 30) % 12; }, sign = (ms: number) => at(jdFromMs(ms));
  const clock = (y: number, month: number, day: number, hour: number, minute: number) => resolveCivil({ year: y, month, day, hour, minute }, town.zone, false, town.lon).ms, dm = (x: number) => { const m = Math.round(x * 60) % 21600; return [num(Math.floor(m / 60) % 30, w), num(String(m % 60).padStart(2, "0"), w), Math.floor(m / 1800)] as const; };
  await eph.cover(jdFromMs(Date.UTC(year, 0, 1)) - 5, jdFromMs(Date.UTC(year + 1, 0, 1)) + 5);
  const months: unknown[] = [], ayan: string[] = []; let last: (number | null)[] = Array(12).fill(null);
  for (let m = 1; m <= 12; m++) {
    const days: unknown[] = [], count = new Date(Date.UTC(year, m, 0)).getUTCDate(), was: (number | null)[] = Array(12).fill(null);
    for (let d = 1; d <= count; d++) {
      const ms = clock(year, m, d, 5, 30), c = makeChart(eph, ms, town.lat, town.lon), p = await panchang(eph, { year, month: m, day: d }, town.lat, town.lon, town.zone), tt = ttFromUt(c.jdUT);
      if (d === 1) { const x = Math.round(c.ayan * 3600); ayan.push(num(`${Math.floor(x / 3600)}°${String(Math.floor(x / 60) % 60).padStart(2, "0")}′${String(x % 60).padStart(2, "0")}″`, w)); }
      const evening = makeChart(eph, ms + 12 * 60 * MIN, town.lat, town.lon), rows: [number, boolean][] = [[c.p.Su.lon, false], [c.p.Mo.lon, false], [evening.p.Mo.lon, false], ...COLUMNS.slice(2).map((g): [number, boolean] => [c.p[g].lon, c.p[g].speed < 0 && g !== "Ra"]), ...FAR.map((b): [number, boolean] => { const q = eph.at(b, tt); return [norm360(q.lon - c.ayan), q.speed < 0]; })];
      const cells = rows.map(([lon, back], i) => { const [dd, mm, s] = dm(lon), fresh = s !== was[i]; was[i] = s; return { d: dd, m: mm, s: fresh ? w.rashis[s] : "", back }; });
      // Signs come up about four minutes sooner each day, so yesterday's time leads to today's.
      const from = clock(year, m, d, 0, 0), to = from + 24 * 60 * MIN, now: (number | null)[] = Array(12).fill(null);
      if (last.every((x) => x !== null)) last.forEach((x, s) => { let g = x! + SIDEREAL; if (g - SIDEREAL >= from) g -= SIDEREAL; if (g >= to) g -= SIDEREAL; let a = g - 3 * MIN, b = g + 3 * MIN; if (sign(a) === s || sign(b) !== s) return; while (b - a > 1000) { const k = (a + b) / 2; if (sign(k) === s) b = k; else a = k; } now[s] = b; });
      if (now.some((x) => x === null || x < from)) { now.fill(null); for (const r of rising(from, to, town.lat, town.lon).slice(1)) now[r.sign] ??= r.start; }
      last = now;
      days.push({ n: num(d, w), wd: w.weekdaysShort[weekday({ year, month: m, day: d })], sun: weekday({ year, month: m, day: d }) === 0, cells, up: p ? t24(p.sunrise, town, w) : "", down: p ? t24(p.sunset, town, w) : "", mup: p?.moonrise ? t24(p.moonrise, town, w) : "–", mdn: p?.moonset ? t24(p.moonset, town, w) : "–",
        lagna: now.map((x) => (x === null ? { t: "–", day: false } : { t: t24(x, town, w), day: !!p && x >= p.sunrise && x < p.sunset })) });
    }
    months.push({ name: w.months[m - 1], days }); step(m, 14);
  }
  const sky = await yearSky(eph, town, year, w), lords = ["Ke", "Ve", "Su", "Mo", "Ma", "Ra", "Ju", "Sa", "Me"] as Graha[]; step(14, 14);
  return { lang: w.lang, rtl: w.dir === "rtl", town: nameOf(town, w.lang), year: num(year, w), one: num(1, w), numbers: NAKSHATRAS.map((_, i) => num(i + 1, w)), ayanName: w.lang === "en" ? "Lahiri ayanamsa" : "", title: w.lang === "en" ? "Ephemeris" : w.w.planet ?? w.grahas.Su, lagnaTitle: w.lang === "en" ? "Rising signs" : w.w.lagna ?? "Lagna", sheets: months, months: w.months, monthsShort: w.monthsShort, ayan, rashis: w.rashis, when: [num("5:30", w), num("17:30", w)],
    heads: [...COLUMNS.slice(0, 2).map((g) => w.grahas[g]), w.grahas.Mo, ...COLUMNS.slice(2).map((g) => w.grahas[g]), ...FAR_NAMES(w.lang)], ids: ["Su", "Mo", "Mo", "Ma", "Me", "Ju", "Ve", "Sa", "Ra", "x", "x", "x"], marks: { up: "Sunrise", down: "Sunset", mup: "Moonrise", mdn: "Moonset" },
    ...sky, stars: NAKSHATRAS.map((_, i) => ({ name: w.nakshatras[i], lord: w.grahas[lords[i % 9]], id: lords[i % 9], from: (() => { const [a, b, s] = dm((i * 40) / 3); return `${a}°${b}′ ${w.rashis[s]}`; })(), padas: [0, 1, 2, 3].map((k) => w.rashis[(i * 4 + k) % 12]) })), starsTitle: w.w.nakshatra ?? "Nakshatra", grahas: GRAHAS.map((g) => w.grahas[g]) };
}
