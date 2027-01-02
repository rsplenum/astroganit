/** A year's almanac for one town: what a wall calendar prints, in the reader's own words and figures. The month on the page and the PDF are both made from this. */
import { PURPOSES, type Ephemeris, type Festival, type Graha, lunarYears, makeChart, msFromJd, panchang, solarDate, TITHIS, type Panchang, type Span } from "@astroganit/engine";
import { holidays } from "@astroganit/engine/deep/holidays.ts";
import NAMED from "../../../../packages/words/holidays.json";
import { iso, local as civil, num, weekday } from "../i18n/format.ts";
import { nameOf, type Town } from "../i18n/languages.ts";
import type { Names } from "../i18n/feasts.ts";
import type { Words } from "../i18n/words.ts";
import { MONTHLY, yearOf } from "./feast.ts";
import { eighths, holding, local, monthOf, type Date3 } from "./today.ts";

/** One square. `up` and `down` are sunrise and sunset; a time that falls after midnight carries a 1 in `+`. */
export interface Square {
  date: Date3; n: string; wd: number; /** The Moon's distance from the Sun at sunrise, for drawing her. */ e: number; up: string; down: string;
  tithi: Until[]; star: Until[]; rahu: string; feasts: { id: string; name: string; small: boolean; /** "±1" where the day waits on the Moon being seen. */ note?: string }[];
  /** The Moon's month when it opens on this day, and the day of the region's solar month. */ opens: string | null; solar: { n: string; month: string | null } | null;
}
export interface Until { name: string; till: string; late: boolean }
export interface Sheet { month: number; name: string; year: string; /** The months of the region's own calendar that share it: the Sun's where people count by the Sun, else the Moon's. */ lunar: string; /** The years of the eras that run in it. */ eras: [string, string][]; days: Square[] }
/** The typeface of each language's script, by the start of its file name. */
export const SCRIPT: Record<string, string> = { en: "-", hi: "AnekDevanagari", mr: "AnekDevanagari", ne: "AnekDevanagari", sa: "AnekDevanagari", mai: "AnekDevanagari", kok: "AnekDevanagari", doi: "AnekDevanagari", brx: "AnekDevanagari", ta: "AnekTamil", te: "AnekTelugu", kn: "AnekKannada", ml: "AnekMalayalam", bn: "AnekBangla", as: "AnekBangla", mni: "AnekBangla", gu: "AnekGujarati", pa: "AnekGurmukhi", or: "AnekOdia", ur: "NotoNaskhArabic", sd: "NotoNaskhArabic", ks: "NotoNaskhArabic", sat: "NotoSansOlChiki" };
const at = (ms: number, t: Town) => civil(ms, t.zone, t.lon);
/** 24-hour time: short enough for a square, and the same in every language. */
export const t24 = (ms: number, t: Town, w: Words) => { const d = at(ms, t); return num(`${d.hour}:${String(d.minute).padStart(2, "0")}`, w); };
/** What holds at sunrise and when it ends; and a second one only if it too is over before the next sunrise, since that one would be missed altogether. */
const until = (l: Span[], p: Panchang, d: Date3, t: Town, w: Words, name: (s: Span) => string): Until[] => l.filter((s) => s.end > p.sunrise && s.start < p.nextSunrise).filter((s, i) => !i || s.end < p.nextSunrise).map((s) => ({ name: name(s), till: t24(s.end, t, w), late: at(s.end, t).day !== d.day }));
/** Days kept by date or by the new crescent, beside those of the tithi. One that rests on the sight of the Moon says that it may move by a day. */
const others = new Map<string, Promise<{ date: Date3; id: string; name: string; note: string }[]>>();
function rest(eph: Ephemeris, t: Town, year: number, w: Words) {
  const key = [t.lat, t.lon, year, w.lang].join(); let got = others.get(key);
  if (!got) others.set(key, (got = holidays(eph, year, t, /India$/.test(t.place)).then((l) => l.map((h) => ({ date: h.date, id: h.id, name: (NAMED as Record<string, Record<string, string>>)[h.id][w.lang], note: h.sighted ? `\u2068±${num(1, w)}\u2069` : "" })).filter((h) => h.name))));
  return got;
}
const SMALL = (f: Festival) => MONTHLY.includes(f.id) || (f.id.endsWith("-ekadashi"));

/** Calendars whose own year is the one people use: ১৪৩৩ in Bengal and Assam, 1202 in Kerala. */
const OWN_YEAR = ["bangabda", "bhaskarabda", "kollam"];

export async function sheet(eph: Ephemeris, town: Town, year: number, month: number, w: Words, names: Names, show: (f: Festival) => boolean): Promise<Sheet> {
  const count = new Date(Date.UTC(year, month, 0)).getUTCDate(), all = (await yearOf(eph, town, year)).filter((f) => f.date.month === month && f.kind !== "sankranti" && names[f.id] && show(f)), more = (await rest(eph, town, year, w)).filter((h) => h.date.month === month), days: Square[] = []; let before = "", sunMonth = -1, sun = null as Awaited<ReturnType<typeof solarDate>> | null;
  const lunar: string[] = [], solarMonths: string[] = [];
  for (let day = 1; day <= count; day++) {
    const date = { year, month, day }, p = await panchang(eph, date, town.lat, town.lon, town.zone), wd = weekday(date), n = num(day, w);
    const seen = new Set<string>(), feasts = all.filter((f) => f.date.day === day && f.id !== "purnima" && f.id !== "amavasya").map((f) => ({ id: f.id, name: names[f.id], small: SMALL(f) } as Square["feasts"][0])).concat(more.filter((h) => h.date.day === day).map((h) => ({ id: h.id, name: h.name, small: false, note: h.note }))).filter((f) => (seen.has(f.name) ? false : seen.add(f.name)));
    // A solar month has at least 29 days, so its end is looked for only from the 28th on.
    if (w.solar && p) sun = sun && sun.day < 28 ? { ...sun, day: sun.day + 1 } : await solarDate(eph, date, town, w.solar.system);
    const solar = sun && p ? { n: num(sun.day, w), month: sun.month !== sunMonth ? w.solar!.months[sun.month] : null } : null;
    if (sun && sun.month !== sunMonth) { sunMonth = sun.month; solarMonths.push(w.solar!.months[sun.month] + (OWN_YEAR.includes(sun.era) ? ` ${num(sun.year, w)}` : "")); }
    // Near the poles the Sun may not rise; the square then holds its date and its feasts.
    if (!p) { days.push({ date, n, wd, e: 0, up: "", down: "", tithi: [], star: [], rahu: "", feasts, opens: null, solar }); continue; }
    const t = holding(p.tithi, p.sunrise), i = (t.note === "Krishna" ? 15 : 0) + (t.name === "Amavasya" ? 14 : TITHIS.indexOf(t.name)), e = 12 * (i + (p.sunrise - t.start) / (t.end - t.start)), m = (p.month.extra ? "+ " : "") + monthOf(p, w);
    if (m !== before && !lunar.includes(m)) lunar.push(m);
    days.push({ date, n, wd, e, up: t24(p.sunrise, town, w), down: t24(p.sunset, town, w), tithi: until(p.tithi, p, date, town, w, (q) => local.tithi(q, w)), star: until(p.nakshatra, p, date, town, w, (q) => local.nakshatra(q, w)), rahu: `${t24(p.avoid[0].start, town, w)}–${t24(p.avoid[0].end, town, w)}`, feasts, opens: m !== before && before ? m : null, solar });
    before = m;
  }
  return { month, name: w.months[month - 1], year: num(year, w), lunar: (solarMonths.length ? solarMonths : lunar).join(" – "), eras: sun && OWN_YEAR.includes(sun.era) ? [] : await erasOf(eph, town, { year, month, day: 1 }, { year, month, day: count }, w), days };
}
/** Vikram and Shaka years turn in spring, so a month or a year of the common calendar may hold two: "2083 – 2084". */
async function erasOf(eph: Ephemeris, town: Town, from: Date3, to: Date3, w: Words): Promise<[string, string][]> {
  const a = await lunarYears(eph, from, town), b = await lunarYears(eph, to, town), both = (x: number, y: number) => (x === y ? num(x, w) : `${num(x, w)} – ${num(y, w)}`);
  return ([[w.w.vikramSamvat, both(a.vikram, b.vikram)], [w.w.shakaSamvat, both(a.shaka, b.shaka)]] as [string | null, string][]).filter((x): x is [string, string] => !!x[0]);
}
/** What is good of each weekday's sixteen parts, as the region names them. */
export async function eighthsOfWeek(eph: Ephemeris, town: Town, year: number, w: Words) {
  const out: { name: string; good: boolean }[][] = [];
  for (let d = 1; out.length < 7 && d < 15; d++) { const date = { year, month: 3, day: d + 13 }; if (weekday(date) !== out.length) continue; const p = await panchang(eph, date, town.lat, town.lon, town.zone); if (!p) return null; out.push(eighths(p, w).map((s) => ({ name: local.slot(s, w), good: s.good }))); }
  return out;
}
/** The whole year, ready for the typesetter. */
export async function almanac(eph: Ephemeris, town: Town, year: number, w: Words, names: Names, show: (f: Festival) => boolean, step: (done: number, of: number) => void = () => {}) {
  const sheets: Sheet[] = []; for (let m = 1; m <= 12; m++) { sheets.push(await sheet(eph, town, year, m, w, names, show)); step(m, 14); }
  const eras: [string, string][] = sheets[0].eras.length || !sheets[0].lunar.match(/\p{N}/u) ? await erasOf(eph, town, { year, month: 1, day: 1 }, { year, month: 12, day: 31 }, w) : [["", `${sheets[0].lunar.split(" – ")[0]} – ${sheets[11].lunar.split(" – ").at(-1)}`]], all = (await yearOf(eph, town, year)).filter((f) => names[f.id] && show(f)), seen = new Set<string>(), feasts = all.filter((f) => !SMALL(f) && f.kind !== "sankranti").filter((f) => { const k = iso(f.date) + names[f.id]; return seen.has(k) ? false : seen.add(k); }).map((f) => ({ day: f.date.day, m: f.date.month, d: num(f.date.day, w), wd: w.weekdaysShort[weekday(f.date)], name: names[f.id] })).concat((await rest(eph, town, year, w)).map((h) => ({ m: h.date.month, d: num(h.date.day, w), wd: w.weekdaysShort[weekday(h.date)], name: h.note ? `${h.name} ${h.note}` : h.name, day: h.date.day }))).sort((a, b) => a.m - b.m || a.day - b.day);
  const { customAt, daysOf, nameOfPurpose } = await import("./good.ts"), { customOf } = await import("../i18n/languages.ts"), from = { year, month: 1, day: 1 }, length = (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 864e5;
  const good: { name: string; months: string[] }[] = []; if (w.purposes) for (const p of PURPOSES) { const l = (await daysOf(eph, { id: p.id, town, custom: w.lang === "en" ? customAt(town) : customOf(w.lang) }, from, length)).filter((d) => d.best.length); good.push({ name: nameOfPurpose(p.id, w), months: w.months.map((_, m) => l.filter((d) => d.date.month === m + 1).map((d) => num(d.date.day, w)).join("  ")) }); }
  if (w.named && good.length) { const { yearOfNames } = await import("./named.ts"), l = await yearOfNames(eph, town, year), end = (x: { start: number; end: number; date: { day: number; month: number } }) => { const e = civil(x.end, town.zone, town.lon); return e.day === x.date.day ? num(x.date.day, w) : `${num(x.date.day, w)}–${num(e.day, w)}`; };
    for (const id of ["guru-pushya", "ravi-pushya", "tripushkara", "dvipushkara", "panchaka"] as const) good.push({ name: w.named[id], months: w.months.map((_, m) => [...new Set(l.filter((x) => x.id === id && x.date.month === m + 1 && !/spoils/.test(x.note ?? "")).map((x) => (id === "panchaka" ? end(x) : num(x.date.day, w))))].join("  ")) }); }
  step(13, 14);
  const sky = await yearSky(eph, town, year, w);
  step(14, 14);
  return {
    numbers: Array.from({ length: 31 }, (_, i) => num(i + 1, w)), one: num(1, w), skyTitle: w.lang === "en" ? "Planets" : w.w.planet ?? w.grahas.Su, lang: w.lang, rtl: w.dir === "rtl", title: w.w.panchang ?? w.w.calendar ?? "Panchang", town: nameOf(town, w.lang), year: num(year, w), eras, weekdays: w.weekdays, short: w.weekdaysShort, months: w.months, monthsShort: w.monthsShort, rahu: w.grahas.Ra, sheets, feasts, feastsTitle: w.w.festival ?? w.w.calendar ?? "Festivals", good, goodTitle: w.w.muhurta ?? "Muhurta",
    eighths: { title: w.lang === "ta" ? w.gowri!.title : w.w.choghadiya ?? "", days: await eighthsOfWeek(eph, town, year, w), day: w.w.day ?? "☀", night: w.w.night ?? "☾" }, rashis: w.rashis, ...sky, south: town.lat < 0,
  };
}
/** The sky of a year: the planets' roads, the hours of light, every change of sign and of direction, and the eclipses this town will see. */
export async function yearSky(eph: Ephemeris, town: Town, year: number, w: Words) {
  const length = (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 864e5;
  const { eclipses, localEclipse } = await import("@astroganit/engine/deep/eclipses.ts"), { events } = await import("@astroganit/engine/deep/transit.ts"), t0 = at0(year, town), t1 = at0(year + 1, town), day = (ms: number) => { const d = at(ms, town); return { m: d.month, d: num(d.day, w), t: t24(ms, town, w) }; };
  const ms = (jd: number) => (jd - 2440587.5) * 864e5, dark = eclipses(eph, t0 / 864e5 + 2440587.5, t1 / 864e5 + 2440587.5).map((e) => ({ sun: e.kind === "solar", l: localEclipse(eph, e, { lat: town.lat, lon: town.lon }) })).filter((x) => x.l.visible && x.l.seenFrom !== null).map(({ sun, l }) => ({ ...day(ms(l.seenFrom!)), sun, to: t24(ms(l.seenTo!), town, w), share: Math.round(l.obscuration * 100) }));
  const moves = (await events(eph, {}, t0, t1, { planets: ["Su", "Ma", "Me", "Ju", "Ve", "Sa", "Ra", "Ke"], kinds: ["sign", "station"] }));
  const SHOWN: Graha[] = ["Su", "Me", "Ve", "Ma", "Ju", "Sa", "Ra", "Ke"], road: { g: Graha; name: string; pts: [number, number][]; tags: [number, number][] }[] = SHOWN.map((g) => ({ g, name: w.grahas[g], pts: [], tags: [] })), light: [number, number, number][] = [];
  for (let d = 0; d <= length; d += 3) { const ms = t0 + Math.min(d, length) * 864e5, c = makeChart(eph, ms, town.lat, town.lon); for (const r of road) r.pts.push([Math.min(d, length) / length, c.p[r.g].lon]); }
  // Each road is named twice, where it runs farthest from its neighbours.
  const gap = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);
  for (const r of road) for (const [a, b] of [[0.01, 0.42], [0.5, 0.9]]) { const last = r.pts.length - 1, room = (i: number) => Math.min(...road.filter((x) => x !== r).flatMap((x) => [0, 4, 8].map((k) => gap(x.pts[Math.min(last, i + k)][1], r.pts[i][1] + 5))), r.pts[i][1] > 345 ? 0 : 99); let best = Math.ceil(a * last); for (let i = best; i < b * last; i++) if (room(i) > room(best) + 0.5) best = i; r.tags.push(r.pts[best]); }
  for (let d = 0; d < length; d += 5) { const x = new Date(Date.UTC(year, 0, 1 + d)), p = await panchang(eph, { year, month: x.getUTCMonth() + 1, day: x.getUTCDate() }, town.lat, town.lon, town.zone); if (p) { const h = (ms: number) => { const q = at(ms, town); return q.hour + q.minute / 60; }; light.push([d / length, h(p.sunrise), h(p.sunset)]); } }
  return { road, light, hours: [4, 6, 8, 10, 12, 14, 16, 18, 20].map((h) => num(h, w)), moves: moves.map((m) => ({ ...day(m.ms), id: m.graha, g: w.grahas[m.graha], sign: m.kind === "sign" ? w.rashis[m.to!] : "", back: m.kind === "station" ? m.turn === "retrograde" : m.retro })), dark };
}
const at0 = (year: number, t: Town) => { const guess = Date.UTC(year, 0, 1), d = at(guess, t); return guess - ((d.hour * 60 + d.minute) * 6e4 - (d.year < year ? 864e5 : 0)); };
