/** The day as HTML, from the engine's panchang and one language's words. The same code runs when the site is built and again in the reader's browser for their own town. */
import { anandas, DAY_NAMES, dayNames, GOWRI, limbsAt, jdFromMs, norm360, panchang, signDays, TITHIS, YOGAS_27, MONTHS, NAKSHATRAS, SIGNS, type Ananda, type DayName, type DayNameId, type Ephemeris, type Panchang, type SignDay, type Span } from "@astroganit/engine";
import { clock, day, num, span, today, weekday, type Here } from "../i18n/format.ts";
import { has, href, type Town } from "../i18n/languages.ts";
import { CHOGHADIYA, KARANAS_11, type Words } from "../i18n/words.ts";
import { quarters, wheel, type Shape } from "./wheel.ts";

export interface Date3 { year: number; month: number; day: number }
export interface Day { p: Panchang; date: Date3; town: Town; e: number; signs: SignDay[]; named: DayName[]; ananda: Ananda[] }
/** The eighths of the day as this reader keeps them: Gowri in Tamil, choghadiya elsewhere. */
export const eighths = (p: Panchang, w: Words) => (w.lang === "ta" ? p.gowri : p.choghadiya);
/** Durmuhurta, varjyam and amrita are part of every Telugu and Kannada almanac, and of few in the north. */
const SOUTH = ["te", "kn"];
const RITUS = ["Vasanta", "Grishma", "Varsha", "Sharad", "Hemanta", "Shishira"];
export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Before sunrise the Hindu day is still yesterday's, so "today" is the day whose sunrise has passed. */
export async function work(eph: Ephemeris, town: Town, date?: Date3, now = Date.now()): Promise<Day | null> {
  const get = (d: Date3) => panchang(eph, d, town.lat, town.lon, town.zone);
  let d = date ?? today(town, now), p = await get(d);
  if (!date && p && now < p.sunrise) { const x = new Date(Date.UTC(d.year, d.month - 1, d.day - 1)); d = { year: x.getUTCFullYear(), month: x.getUTCMonth() + 1, day: x.getUTCDate() }; p = await get(d); }
  if (!p) return null;
  const ms = now >= p.sunrise && now < p.nextSunrise ? now : p.sunrise, at = limbsAt(eph, jdFromMs(ms));
  return { p, date: d, town, e: norm360(at.moon - at.sun), signs: signDays(eph, ms), named: dayNames(eph, p), ananda: anandas(eph, p) };
}
const TITHI_16 = [...TITHIS, "Amavasya"];
/** The engine names things in Sanskrit; this finds the reader's word for the same thing. */
export const local = {
  tithi: (s: Span, w: Words) => w.tithis[TITHI_16.indexOf(s.name)], nakshatra: (s: Span, w: Words) => w.nakshatras[NAKSHATRAS.findIndex((n) => n.en === s.name)],
  yoga: (s: Span, w: Words) => w.yogas[YOGAS_27.indexOf(s.name)], karana: (s: Span, w: Words) => w.karanas[KARANAS_11.indexOf(s.name)],
  slot: (s: Span, w: Words) => (GOWRI.includes(s.name) ? w.gowri!.names[GOWRI.indexOf(s.name)] : w.choghadiya[CHOGHADIYA.indexOf(s.name)]), month: (name: string, w: Words) => w.lunarMonths[MONTHS.indexOf(name)], sign: (name: string, w: Words) => w.rashis[SIGNS.findIndex((x) => x.en === name)],
  hour: (s: Span, w: Words) => w.times[({ "Rahu Kalam": "rahu", Yamaganda: "yama", "Gulika Kalam": "gulika", "Abhijit muhurta": "abhijit", "Brahma muhurta": "brahma", "Vijaya muhurta": "vijaya", Durmuhurta: "dur", Varjyam: "varjyam", Amrita: "amrita" } as const)[s.name as "Yamaganda"]],
  paksha: (name: string, w: Words) => (name === "Shukla" ? w.pakshas.shukla : w.pakshas.krishna),
};
/** The month as the reader's region names it: to the full Moon in the north, to the new Moon in the south, west and east. */
const NORTH = ["hi", "ur", "pa", "mai", "ne", "doi", "ks", "en", "sa", "or", "brx", "sat"];
export const monthOf = (p: Panchang, w: Words) => [p.month, p.month.also].filter((m) => !!m).map((m) => local.month(NORTH.includes(w.lang) ? m.purnimanta : m.amanta, w)).join("-");
export const ritu = (p: Panchang, w: Words) => w.ritus[RITUS.findIndex((r) => p.ritu.startsWith(r))];
/** What holds at a moment, or at sunrise. */
export const holding = (l: Span[], ms: number) => l.find((x) => ms >= x.start && ms < x.end) ?? l[0];

export const svgOf = (shapes: Shape[]) => shapes.map((s) => `<path class="${s.cls}" d="${s.d}"${s.at === undefined ? "" : ` data-at="${s.at}"`}/>`).join("");
/** Long names get smaller type, since every script runs to a different length. */
const fit = (s: string, room: number, most: number) => Math.min(most, room / Math.max(1, [...new Intl.Segmenter("und", { granularity: "grapheme" }).segment(s)].length * 0.62)).toFixed(1);
export function wheelSvg(d: Day, w: Words, now: number): string {
  const { p } = d, live = now >= p.sunrise && now < p.nextSunrise, ms = live ? now : p.sunrise, t = holding(p.tithi, ms), n = holding(p.nakshatra, ms), tn = local.tithi(t, w), nn = local.nakshatra(n, w);
  return `<svg class="wheel" viewBox="0 0 400 400" role="img" aria-label="${esc([local.paksha(t.note!, w), tn, nn].join(", "))}">${svgOf(wheel({ ...p, choghadiya: eighths(p, w) }, d.e, live ? now : null, d.town.lat < 0))}
    ${quarters(p).map((q) => `<text class="hour ${q.y > 300 ? "n" : ""}" x="${q.x}" y="${q.y}" text-anchor="${q.side}">${clock(q.ms, d.town, w, false)}</text>`).join("")}
    <text class="name" x="200" y="136" font-size="${fit(tn, 168, 25)}">${esc(tn)}</text><text class="name n" x="200" y="282" font-size="${fit(nn, 168, 25)}">${esc(nn)}</text></svg>`;
}
/** One line for the choghadiya now, or the one tapped. */
export function slotLine(d: Day, w: Words, now: number, at?: number): string {
  const all = eighths(d.p, w), s = all[at ?? all.findIndex((s) => now >= s.start && now < s.end)];
  if (!s) return "";
  return `<span class="mark ${s.good ? "good" : "poor"}"></span><span>${at === undefined && w.w.now ? `<span class="opacity-80">${esc(w.w.now)}</span> ` : ""}<b>${esc(local.slot(s, w))}</b></span><span class="tabular-nums">${span(s, d.town, w)}</span>`;
}
export function heading(d: Day, w: Words): string {
  const { p, date } = d, wd = w.weekdays[weekday(date)], t = p.tithi[0];
  return `<p class="wd">${esc(wd)}</p><h1>${esc(day(date, w))}</h1><p class="sub">${esc([(p.month.extra ? "Adhika " : "") + monthOf(p, w), `${local.paksha(t.note!, w)} ${local.tithi(t, w)}`].join(", "))}</p>`;
}
const row = (name: string, when: string, mark = "") => `<li>${mark ? `<span class="mark ${mark}"></span>` : ""}<span class="grow">${esc(name)}</span><span class="when">${when}</span></li>`;
/** A time that falls on the next civil day carries that day's name, or "until 2:25" would be read as today. */
const ends = (ms: number, d: Day, w: Words) => { const x = today(d.town, ms); return clock(ms, d.town, w) + (x.day === d.date.day ? "" : `, ${esc(w.weekdaysShort[weekday(x)])}`); };
const ends2 = (s: Span, d: Day, w: Words) => { const x = today(d.town, s.start); return span(s, d.town, w) + (x.day === d.date.day ? "" : `, ${esc(w.weekdaysShort[weekday(x)])}`); };
/** Both ends with their own weekday, for times that run over more than one day. */
const across = (s: { start: number; end: number }, d: Day, w: Words) => (today(d.town, s.end).day === today(d.town, s.start).day && today(d.town, s.start).day === d.date.day ? span(s, d.town, w) : `${ends(s.start, d, w)} – ${ends(s.end, d, w)}`);
const en = (w: Words, s: string) => (w.lang === "en" ? s : "");
export function limbs(d: Day, w: Words): string {
  const { p } = d, end = p.nextSunrise;
  const limb = (key: "tithi" | "nakshatra" | "yoga" | "karana", about: string) => `<div class="limb"><dt>${esc(w.w[key] ?? key)}${en(w, `<span> ${about}</span>`)}</dt>${p[key].filter((x) => x.start < end).map((x) => `<dd><b>${esc(local[key](x, w))}</b><span class="when">${(esc(w.w.until ?? "– {0}")).replace("{0}", ends(x.end, d, w))}</span></dd>`).join("")}</div>`;
  return limb("tithi", "the Moon's day") + limb("nakshatra", "the Moon's star") + limb("yoga", "Sun and Moon together") + limb("karana", "half a tithi");
}
export function rises(d: Day, w: Words): string {
  const { p } = d, c = (ms: number | null) => (ms === null ? "–" : ends(ms, d, w)), ic = { sunrise: "M4 17h16M7 17a5 5 0 0 1 10 0M12 4v5m-3-2 3-3 3 3", sunset: "M4 17h16M7 17a5 5 0 0 1 10 0M12 4v5m-3-2 3 3 3-3", moonrise: "M4 19h16M15 13.5A5 5 0 1 1 10.5 6 4 4 0 0 0 15 13.5M18 9V4m-2 2 2-2 2 2", moonset: "M4 19h16M15 13.5A5 5 0 1 1 10.5 6 4 4 0 0 0 15 13.5M18 4v5m-2-2 2 2 2-2" };
  return (["sunrise", "sunset", "moonrise", "moonset"] as const).map((k) => `<li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ic[k]}"/></svg><span class="lab">${esc(w.w[k] ?? "")}</span><b class="tabular-nums">${c(p[k])}</b></li>`).join("");
}
const hours = (l: Span[], d: Day, w: Words, mark: string) => l.map((s) => row(local.hour(s, w), ends2(s, d, w), s.name === "Rahu Kalam" ? "rahu" : mark)).join("");
export const avoid = (d: Day, w: Words) => hours([...d.p.avoid, ...(SOUTH.includes(w.lang) ? [...d.p.durmuhurta, ...d.p.varjyam] : [])], d, w, "poor");
export const good = (d: Day, w: Words) => hours([...d.p.good, ...(SOUTH.includes(w.lang) ? d.p.amrita : [])], d, w, "good");
/** The named times people look up by the year, by the address of their page. */
export const PAGES = { "guru-pushya": "guru-pushya", "ravi-pushya": "ravi-pushya", "amrita-siddhi": "amrita", "sarvartha-siddhi": "sarvartha", "ravi-yoga": "ravi", dvipushkara: "dvipushkara", tripushkara: "tripushkara", bhadra: "bhadra", panchaka: "panchaka", "ganda-mula": "ganda-mula" } as const satisfies Record<string, DayNameId>;
export const MARK = { good: "good", hard: "poor", both: "two", some: "some" } as const;
/** The day's named times, good ones first. One that takes in another's hours is not said twice: Guru Pushya is that Thursday's Amrita Siddhi. */
export function named(d: Day, w: Words): string {
  if (!w.named) return "";
  const rank = { good: 0, both: 1, some: 2, hard: 3 }, l = d.named.filter((x) => !(x.id === "amrita" && d.named.some((y) => y.id === "guru-pushya")) && !(x.id === "sarvartha" && d.named.some((y) => y.id === "ravi-pushya")));
  return l.sort((a, b) => rank[a.kind] - rank[b.kind] || a.start - b.start).map((x) => `<li><span class="mark ${MARK[x.kind]}"></span><span class="grow">${((name, slug) => (slug && has(w.lang, "named-times") ? `<a href="${href(w.lang, `named-times/${slug}`)}">${name}</a>` : name))(esc(w.named![x.id]), Object.entries(PAGES).find(([, id]) => id === x.id)?.[0])}${en(w, `<small>${esc(DAY_NAMES[x.id].says)}${x.note ? `; ${esc(x.note)}` : ""}</small>`)}</span><span class="when">${across(x, d, w)}</span></li>`).join("");
}
/** Which of the twenty-eight yogas from Ananda on the day has: for English readers, among the southern hours. */
export const anandaLine = (d: Day, w: Words) => d.ananda.map((x) => `<li><span class="mark ${x.good ? "good" : "poor"}"></span><span class="grow">${esc(x.name)}<small>${x.good ? "one of the good ones" : x.free === null ? "hard throughout" : `hard until ${clock(x.free, d.town, w)}`}, ${x.i + 1} of 28</small></span><span class="when">${across(x, d, w)}</span></li>`).join("");
/** For English readers, the hours that only the southern almanacs print. */
export const south = (d: Day, w: Words) => hours([...d.p.durmuhurta, ...d.p.varjyam], d, w, "poor") + hours(d.p.amrita, d, w, "good");
export const slots = (d: Day, w: Words, half: 0 | 1, gowri = false) => (gowri ? d.p.gowri : eighths(d.p, w)).slice(half * 8, half * 8 + 8).map((s) => row(local.slot(s, w), span(s, d.town, w), s.good ? "good" : "poor")).join("");
export const horas = (d: Day, w: Words, half: 0 | 1) => d.p.hora.slice(half * 12, half * 12 + 12).map((s) => row(w.grahas[s.lord], span(s, d.town, w))).join("");
/** The twelve Moon signs today: one dot for each planet, filled when its house is held to be good. */
export const signs = (d: Day, w: Words) => d.signs.map((s) => `<details class="sign${s.eighth ? " eighth" : ""}"><summary><b>${esc(w.rashis[s.sign])}</b><span class="dots" role="img" aria-label="${s.good} / 9">${s.planets.map((t) => `<i class="${t.good ? "good" : "poor"}"></i>`).join("")}</span></summary><ul>${s.planets.map((t) => `<li><i class="${t.good ? "good" : "poor"}"></i><span class="grow">${esc(w.grahas[t.graha])}</span><b>${num(t.fromMoon, w)}</b></li>`).join("")}</ul></details>`).join("");
/** Everything a page shows for one day, by the id of the element that holds it. */
export const fill = (d: Day, w: Words, now: number): Record<string, string> => ({ "d-head": heading(d, w), "d-wheel": wheelSvg(d, w, now), "d-now": slotLine(d, w, now), "d-rise": rises(d, w), "d-limbs": limbs(d, w), "d-avoid": avoid(d, w), "d-good": good(d, w), "d-named": named(d, w), "d-day": slots(d, w, 0), "d-night": slots(d, w, 1), "d-hora-1": horas(d, w, 0), "d-hora-2": horas(d, w, 1), "d-signs": signs(d, w), ...(w.lang === "en" ? { "d-south": south(d, w), "d-ananda": anandaLine(d, w), "d-gowri-1": slots(d, w, 0, true), "d-gowri-2": slots(d, w, 1, true) } : {}) });
