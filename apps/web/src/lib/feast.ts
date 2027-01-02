/** Festival pages as HTML, from the engine's list and one language's words. The same code runs when the site is built and again in the browser for the reader's own town. */
import { FESTIVAL_RULES, festivals, jdFromMs, msFromJd, NAKSHATRAS, resolveCivil, riseSet, solarDate, type Ephemeris, type Festival, type Part, type Ymd } from "@astroganit/engine";
import { clock, day, iso, num, shift, span, today, weekday } from "../i18n/format.ts";
import { href, nameOf, type Town } from "../i18n/languages.ts";
import type { Names } from "../i18n/feasts.ts";
import type { Words } from "../i18n/words.ts";
import { esc, local } from "./today.ts";
import { TITHIS } from "@astroganit/engine";

const store = new Map<string, Promise<Festival[]>>();
/** A year of festivals for a town, worked out once. With `only`, one festival alone. */
export function yearOf(eph: Ephemeris, t: Town, year: number, only?: string): Promise<Festival[]> {
  const key = [t.lat, t.lon, t.zone, year, only].join();
  let got = store.get(key);
  if (!got) store.set(key, (got = festivals(eph, t, { year, month: 1, day: 1 }, { year, month: 12, day: 31 }, only)));
  return got;
}
const num3 = (d: Ymd) => d.year * 10000 + d.month * 100 + d.day;
/** Fasts that come every month. The list shows them in one line, and their page shows a whole year. */
export const MONTHLY = ["purnima", "amavasya", "pradosh-vrat", "sankashti-chaturthi", "vinayaka-chaturthi", "masik-shivaratri"];
const GREAT = ["nirjala-ekadashi", "devshayani-ekadashi", "dev-uthani-ekadashi", "vaikuntha-ekadashi", "mokshada-ekadashi"];
const isEkadashi = (id: string) => id.endsWith("-ekadashi"), small = (f: Festival) => MONTHLY.includes(f.id) || (isEkadashi(f.id) && !GREAT.includes(f.id)) || f.kind === "sankranti";
/** "ekadashi" is a page of its own, holding every Ekadashi of the year. */
export const belongs = (f: Festival, id: string) => (id === "ekadashi" ? isEkadashi(f.id) : f.id === id);
export const yearly = (id: string) => id === "ekadashi" || MONTHLY.includes(id);
export const titleOf = (id: string, w: Words, names: Names) => (id === "ekadashi" ? (w.lang === "en" ? "Ekadashi" : w.tithis[10]) : names[id]);

const wd = (d: Ymd, w: Words, short = false) => (short ? w.weekdaysShort : w.weekdays)[weekday(d)];
const tithiOf = (i: number, w: Words) => w.tithis[i === 29 ? 15 : i % 15];
const halfOf = (i: number, w: Words) => (i < 15 ? w.pakshas.shukla : w.pakshas.krishna);
/** The Moon's day or star a festival rests on, or the sign the Sun enters, in the reader's words. */
const enters = (s: number, w: Words) => (w.lang === "en" ? `Sun enters ${w.rashis[s]}` : `${w.rashis[s]} ${w.w.sankranti ?? ""}`.trim());
const rests = (f: Festival, w: Words) => (f.tithi ? (f.tithi.index === 14 || f.tithi.index === 29 ? "" : halfOf(f.tithi.index, w) + " ") + tithiOf(f.tithi.index, w) : f.star ? w.nakshatras[f.star.index] : f.why.sankranti ? enters(f.why.sankranti.sign, w) : "");

/** Two days under one name, such as Vasant Panchami and Saraswati Puja in Assamese, are written once. */
const once = (all: Festival[], names: Names) => { const seen = new Set<string>(); return all.filter((f) => { const k = num3(f.date) + (names[f.id] ?? f.id); return seen.has(k) ? false : seen.add(k); }); };

// ---- The list of a year
export function listing(all: Festival[], w: Words, names: Names, show: (f: Festival) => boolean, now: Ymd): string {
  all = once(all, names);
  const first = all.find((f) => num3(f.date) >= num3(now) && !small(f) && names[f.id] && show(f));
  return w.months.map((month, m) => {
    const here = all.filter((f) => f.date.month === m + 1 && names[f.id] && show(f)), big = here.filter((f) => !small(f)), little = new Map<string, Festival[]>(), dates = [...new Set(big.map((f) => f.date.day))].map((d) => big.filter((f) => f.date.day === d));
    for (const f of here.filter(small)) { const k = isEkadashi(f.id) ? "ekadashi" : f.kind === "sankranti" ? "sankranti" : f.id; little.set(k, [...(little.get(k) ?? []), f]); }
    const moon = [...little].filter(([k]) => k !== "sankranti").map(([k, l]) => `<li><a href="${href(w.lang, "festivals/" + k)}">${esc(titleOf(k, w, names))}</a> ${l.map((f) => num(f.date.day, w)).join(", ")}</li>`).join("");
    return here.length ? `<details class="month"${here.some((f) => num3(f.date) >= num3(now)) || all.every((f) => num3(f.date) < num3(now)) ? " open" : ""}><summary><h2>${esc(month)}</h2></summary><ol class="feasts">${dates.map((l) => `<li class="${l.includes(first!) ? "next" : num3(l[0].date) < num3(now) ? "past" : ""}"><b>${num(l[0].date.day, w)}</b><span class="wk">${esc(wd(l[0].date, w, true))}</span><div>${l.map((f) => `<a href="${href(w.lang, "festivals/" + f.id)}"><span class="nm">${esc(names[f.id])}</span>${(f.tithi || f.star) && !names[f.id].includes(rests(f, w)) ? ` <span class="rs">${esc(rests(f, w))}</span>` : ""}</a>`).join("")}</div></li>`).join("")}</ol><ul class="moons">${moon}</ul></details>` : "";
  }).join("");
}
/** The day in the region's own solar calendar: ১৬ পৌষ ১৪৩৩, ധനു 17, 1202. Tamil almanacs are of two schools, so the school is named. */
export async function solarLine(eph: Ephemeris, d: Ymd, t: Town, w: Words): Promise<string> {
  if (!w.solar) return "";
  const s = await solarDate(eph, d, t, w.solar.system), m = w.solar.months[s.month], n = num(s.day, w);
  return esc(s.era === "bangabda" || s.era === "bhaskarabda" ? `${n} ${m} ${num(s.year, w)}` : s.era === "kollam" ? `${m} ${n}, ${num(s.year, w)}` : s.era === "thiruvalluvar" ? `${m} ${n}` : `${n} ${m}`) + (w.solar.note ? ` <small>${esc(w.solar.note)}</small>` : "");
}
/** What a day is, for the heading of that day: its festivals and fasts. */
export const kept = (all: Festival[], w: Words, names: Names, show: (f: Festival) => boolean, d: Ymd) => once(all, names).filter((f) => num3(f.date) === num3(d) && f.kind !== "sankranti" && names[f.id] && show(f) && f.id !== "purnima" && f.id !== "amavasya").map((f) => `<a href="${href(w.lang, "festivals/" + f.id)}">${esc(names[f.id])}</a>`).join(" ");
/** The next few for the home page. */
export const coming = (all: Festival[], w: Words, names: Names, show: (f: Festival) => boolean, from: Ymd, n: number) => once(all, names).filter((f) => num3(f.date) >= num3(from) && !small(f) && names[f.id] && show(f)).slice(0, n)
  .map((f) => `<li><a href="${href(w.lang, "festivals/" + f.id)}"><b>${esc(day(f.date, w, false))}</b><span class="nm">${esc(names[f.id])}</span></a></li>`).join("");

// ---- Why this day: the strip
interface Frame { date: Ymd; rise: number; set: number; next: number; moon: number | null; dawnMoon: number | null }
const frames = new Map<string, Frame>();
function frame(eph: Ephemeris, date: Ymd, t: Town): Frame {
  const key = [iso(date), t.lat, t.lon, t.zone].join(), had = frames.get(key);
  if (had) return had;
  const mid = jdFromMs(resolveCivil({ ...date, hour: 0, minute: 0 }, t.zone).ms), at = (jd: number | null) => (jd === null ? null : msFromJd(jd));
  const rise = riseSet(eph, "sun", mid, t.lat, t.lon, "rise") ?? mid + 0.25, set = riseSet(eph, "sun", rise, t.lat, t.lon, "set") ?? rise + 0.5, next = riseSet(eph, "sun", rise + 0.3, t.lat, t.lon, "rise") ?? rise + 1, dawn = riseSet(eph, "moon", rise - 0.5, t.lat, t.lon, "rise");
  const f = { date, rise: msFromJd(rise), set: msFromJd(set), next: msFromJd(next), moon: at(riseSet(eph, "moon", rise + 0.2, t.lat, t.lon, "rise")), dawnMoon: dawn !== null && dawn < rise ? msFromJd(dawn) : null };
  frames.set(key, f);
  return f;
}
const M = 60_000;
/** The stretch of a day that a rule asks about. */
function hourOf(part: Part, f: Frame): [number, number] | null {
  const D = f.set - f.rise, N = f.next - f.set, near = (x: number | null): [number, number] | null => (x === null ? null : [x - 14 * M, x + 14 * M]);
  switch (part) {
    case "sunrise": return [f.rise, f.rise + 28 * M];
    case "purvahna": return [f.rise, f.rise + D / 2];
    case "madhyahna": return [f.rise + (D * 2) / 5, f.rise + (D * 3) / 5];
    case "aparahna": return [f.rise + (D * 3) / 5, f.rise + (D * 4) / 5];
    case "sunset": return near(f.set);
    case "pradosh": return [f.set, f.set + N / 5];
    case "first-watch": return [f.set, f.set + N / 4];
    case "nishita": return [f.set + (N * 7) / 15, f.set + (N * 8) / 15];
    case "arunodaya": return [f.rise - 96 * M, f.rise];
    case "moonrise": return near(f.moon);
    case "moonrise-before-dawn": return near(f.dawnMoon) ?? [f.rise - 96 * M, f.rise];
  }
}
/** Two or three days side by side, the Moon's day laid over them, and the hour that decides marked on each. It says why without a word, so it reads the same in every language. */
export function strip(eph: Ephemeris, f: Festival, t: Town, w: Words): string {
  const over = f.tithi ?? f.star, point = f.why.sankranti?.at, part = f.why.part;
  if (!over && !point) return "";
  const from = over ? over.start : point!, to = over ? over.end : point!, holds = (ms: number) => { const d = today(t, ms); return ms < frame(eph, d, t).rise ? shift(d, -1) : d; };
  const early = part === "arunodaya" || part === "moonrise-before-dawn", dates = [holds(from), holds(to), f.date, ...(early ? [shift(f.date, -1)] : [])].sort((a, b) => num3(a) - num3(b));
  let a = dates[0], b = dates.at(-1)!;
  if (num3(a) === num3(b)) b = shift(a, 1);
  while (num3(shift(a, 2)) < num3(b)) num3(a) < num3(f.date) ? (a = shift(a, 1)) : (b = shift(b, -1));
  const days: Frame[] = []; for (let d = a; num3(d) <= num3(b); d = shift(d, 1)) days.push(frame(eph, d, t));
  const W = 360, step = W / days.length, t0 = days[0].rise, t1 = days.at(-1)!.next;
  const x = (ms: number) => { const i = Math.max(0, days.findLastIndex((d) => d.rise <= ms)), d = days[i]; return Math.max(0, Math.min(W, (i + (ms - d.rise) / (d.next - d.rise)) * step)); }, n1 = (v: number) => v.toFixed(1);
  const band = days.map((d, i) => `<path class="sun" d="M${n1(i * step)} 50H${n1(x(d.set))}V90H${n1(i * step)}Z"/><path class="dark" d="M${n1(x(d.set))} 50H${n1((i + 1) * step)}V90H${n1(x(d.set))}Z"/>`).join("") + days.slice(1).map((_, i) => `<path class="edge" d="M${n1((i + 1) * step)} 44V112"/>`).join("");
  const hours = part ? days.flatMap((d) => { const h = hourOf(part, d); if (!h || h[1] < t0 || h[0] > t1) return []; const on = num3(d.date) === num3(f.date); return [`<path class="hour-box${on ? " on" : ""}" d="M${n1(x(h[0]))} 17H${n1(Math.max(x(h[1]), x(h[0]) + 5))}V90H${n1(x(h[0]))}Z"/>`]; }).join("") : "";
  const label = (ms: number) => clock(ms, t, w), l = x(from), r = x(to), tight = over && r - l < 150;
  // The name stands in the longer clear stretch of its bar, beside the hour that decides and never under it.
  const mark = part ? hourOf(part, days.find((d) => num3(d.date) === num3(f.date))!) : null, m0 = mark ? x(mark[0]) : l, m1 = mark ? Math.max(x(mark[1]), m0 + 5) : l, word = rests(f, w), room = [...word].length * 7, clear = m1 <= l || m0 >= r ? [l, r] : m0 - l > r - m1 ? [l, m0] : [m1, r], mid = clear[1] - clear[0] > Math.min(room, 110) ? (clear[0] + clear[1]) / 2 : (l + r) / 2;
  const bar = over ? `<path class="tithi" d="M${n1(l)} 20H${n1(r)}V42H${n1(l)}Z"/><text class="in" x="${n1(mid)}" y="35.500">${esc(word)}</text>${from >= t0 ? `<text x="${n1(tight ? Math.min(l, 250) : l + 1)}" y="12" text-anchor="${tight && l > 90 ? "end" : "start"}"${tight && l > 90 ? ` dx="-2"` : ""}>${label(from)}</text>` : ""}${to <= t1 ? `<text x="${n1(tight ? Math.max(r, 90) : r - 1)}" y="12" text-anchor="${tight && r < 270 ? "start" : "end"}"${tight && r < 270 ? ` dx="2"` : ""}>${label(to)}</text>` : ""}`
    : `<path class="entry" d="M${n1(l)} 20V98"/><circle class="entry" cx="${n1(l)}" cy="31" r="9"/><text x="${n1(l)}" y="12" text-anchor="${l < 60 ? "start" : l > 300 ? "end" : "middle"}">${label(from)}</text>`;
  const names = days.map((d, i) => { const on = num3(d.date) === num3(f.date), c = n1((i + 0.5) * step); return `${on ? `<path class="pick" d="M${n1(i * step + 2)} 96H${n1((i + 1) * step - 2)}V134H${n1(i * step + 2)}Z"/>` : ""}<text class="day${on ? " on" : ""}" x="${c}" y="111">${esc(wd(d.date, w, days.length > 2))}</text><text class="day${on ? " on" : ""}" x="${c}" y="128">${esc(day(d.date, w, false))}</text>`; }).join("");
  return `<svg class="strip" viewBox="0 0 360 136" role="img" aria-label="${esc(rests(f, w))}: ${esc(day(today(t, from), w))} ${clock(from, t, w)}${over ? ` – ${esc(day(today(t, to), w))} ${clock(to, t, w)}` : ""}">${band}${bar}${hours}${names}</svg>`;
}

// ---- Why this day: the sentence, in English only
const HOUR: Record<Part, string> = { sunrise: "at sunrise", purvahna: "in the first half of the day", madhyahna: "at midday, the middle fifth of daylight,", aparahna: "in the afternoon, the fourth fifth of daylight,", sunset: "at sunset", pradosh: "in the hours after sunset", "first-watch": "in the first quarter of the night", nishita: "at midnight, the eighth of the night's fifteen parts,", arunodaya: "in the 96 minutes before sunrise", moonrise: "at moonrise", "moonrise-before-dawn": "at the moonrise before dawn" };
const TITHI = [...TITHIS, "Amavasya"];
export function because(f: Festival, t: Town, w: Words): string {
  const place = esc(nameOf(t, w.lang)), when = (ms: number) => { const d = today(t, ms); return `${clock(ms, t, w)} on ${day(d, w, false)}`; }, out: string[] = [], rule = FESTIVAL_RULES[f.why.rule], it = f.tithi ? TITHI[f.tithi.index === 29 ? 15 : f.tithi.index % 15] : f.star ? "The star " + NAKSHATRAS[f.star.index].en : "";
  if (f.tithi || f.star) { const s = (f.tithi ?? f.star)!; out.push(`In ${place} ${it.replace("The", "the")} runs from ${when(s.start)} to ${when(s.end)}.`); }
  if (f.why.sankranti) out.push(`The Sun enters ${esc(w.rashis[f.why.sankranti.sign])} at ${when(f.why.sankranti.at)}, ${place} time.`);
  const { held, part, took } = f.why;
  if (part && held === "one") out.push(`It is there ${HOUR[part]} on one day only, ${wd(f.date, w)}.`);
  if (part && held === "both") out.push(`It is there ${HOUR[part]} on both days, and the rule takes the ${took === "first" ? "first" : "second"}.`);
  if (part && held === "neither") out.push(`It is there ${HOUR[part]} on neither day, and then the rule takes the ${took === "first" ? "first" : "second"}.`);
  if (f.why.bhadra) out.push(`Bhadra, which the rite avoids, runs from ${when(f.why.bhadra.start)} to ${when(f.why.bhadra.end)}.`);
  return `<p>${out.join(" ")}</p><p class="rule"><b>The rule.</b> ${esc(rule.en)}${rule.basis === "custom" ? "" : ` <span class="src">${esc(rule.basis)}</span>`}</p>`;
}

// ---- One festival
/** A stretch of time that breaks only after its dash, for narrow columns. */
const tied = (s: string) => s.split(" – ").map((x) => x.replace(/ /g, "\u00a0")).join("\u00a0– ");
/** "Saphala", on a page already headed Ekadashi. */
const bare = (name: string, w: Words) => { const i = name.lastIndexOf(" "), last = name.slice(i + 1); return i > 0 && (w.lang === "en" || last.slice(0, 2) === w.tithis[10].slice(0, 2)) ? name.slice(0, i) : name; };
export interface About { rite?: string; about?: string }
export function page(eph: Ephemeris, id: string, all: Festival[], t: Town, w: Words, names: Names, about: About, now: Ymd): Record<string, string> {
  const list = all.filter((f) => belongs(f, id)).map((x) => (about.rite ? x : { ...x, muhurta: null })), f = list.find((x) => num3(x.date) >= num3(now)) ?? list.at(-1), en = w.lang === "en";
  if (!f) return { "f-head": "", "f-strip": "", "f-facts": "", "f-why": "", "f-years": "" };
  const days = Math.round((Date.UTC(f.date.year, f.date.month - 1, f.date.day) - Date.UTC(now.year, now.month - 1, now.day)) / 864e5);
  const row = (k: string, v: string) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`, far = (ms: number) => { const d = today(t, ms); return d.day === f.date.day && d.month === f.date.month ? "" : `, ${esc(day(d, w, false))}`; };
  const two = (s: { start: number; end: number }) => (today(t, s.start).day === today(t, s.end).day ? span(s, t, w) + far(s.start) : `${clock(s.start, t, w)}${far(s.start) || `, ${esc(day(today(t, s.start), w, false))}`} – ${clock(s.end, t, w)}, ${esc(day(today(t, s.end), w, false))}`);
  const fr = frame(eph, f.date, t), rite = (x: Festival) => (isEkadashi(x.id) ? w.w.parana : w.w.muhurta), sub = isEkadashi(f.id) && id === "ekadashi" ? names[f.id] : "";
  const facts = [f.why.part === "moonrise" && f.why.moonrise ? row(w.w.moonrise ?? "Moonrise", clock(f.why.moonrise, t, w)) : "", f.muhurta ? row(en ? about.rite ?? "Hour of the rite" : rite(f) ?? "", two(f.muhurta)) : "", f.tithi || f.star ? row(rests(f, w), two((f.tithi ?? f.star)!)) : "", f.why.sankranti ? row(rests(f, w), clock(f.why.sankranti.at, t, w) + (far(f.why.sankranti.at) || `, ${esc(day(f.date, w, false))}`)) : "", row(w.w.sunrise ?? "Sunrise", clock(fr.rise, t, w)), row(w.w.sunset ?? "Sunset", clock(fr.set, t, w))].join("");
  const also = f.also.filter((x) => num3(x.date) !== num3(f.date) && (en || w.w.someAlmanacs)).map((x) => `<p class="also">${en ? `Some keep <b>${wd(x.date, w)} ${day(x.date, w, false)}</b>. ${esc(FESTIVAL_RULES[x.rule].en)}` : `${esc(w.w.someAlmanacs ?? "")} <b>${esc(wd(x.date, w))}, ${esc(day(x.date, w, false))}</b>`}</p>`).join("");
  const rows = (yearly(id) ? list : list.filter((x, i, l) => l.findIndex((y) => y.date.year === x.date.year) === i)).filter((x) => num3(x.date) >= num3(now)).slice(0, yearly(id) ? 26 : 6);
  return {
    "f-head": `<p class="wd">${esc(wd(f.date, w))}${en && days >= 0 ? `, ${days === 0 ? "today" : days === 1 ? "tomorrow" : `in ${days} days`}` : ""}</p><p class="when-big">${esc(day(f.date, w))}</p>${sub ? `<p class="sub">${esc(sub)}</p>` : ""}`,
    "f-strip": strip(eph, f, t, w), "f-facts": facts, "f-why": (en ? because(f, t, w) : "") + also,
    "f-years": rows.map((x) => `<tr><th scope="row">${esc(yearly(id) ? (id === "ekadashi" ? bare(names[x.id] ?? "", w) : w.lunarMonths[x.tithi!.month]) : num(x.date.year, w))}</th><td><b>${esc(day(x.date, w, yearly(id) && x.date.year !== now.year))}</b>, ${esc(wd(x.date, w, true))}</td><td>${x.why.part === "moonrise" && x.why.moonrise ? clock(x.why.moonrise, t, w) : x.muhurta ? (x.muhurta.end - x.muhurta.start > 12 * 36e5 ? tied(clock(x.muhurta.start, t, w)) : tied(span(x.muhurta, t, w))) : ""}</td></tr>`).join(""),
  };
}
