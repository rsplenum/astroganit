/** Times with a name of their own, such as Guru Pushya and Panchaka, as lists of a year for one town. The same code draws them when the site is built and in the reader's browser. */
import { dayNames, NAKSHATRAS, panchang, TITHIS, type DayNameId, type DayNameKind, type Ephemeris } from "@astroganit/engine";
import { clock, day, iso, local, num, shift, span, weekday } from "../i18n/format.ts";
import { has, href, type Town } from "../i18n/languages.ts";
import type { Words } from "../i18n/words.ts";
import { esc, MARK, PAGES } from "./today.ts";

export const LISTED = PAGES;
export type Slug = keyof typeof LISTED;
export const SLUGS = Object.keys(LISTED) as Slug[], slugOf = (id: DayNameId) => SLUGS.find((s) => LISTED[s] === id);

type Ymd = { year: number; month: number; day: number };
interface Hit { id: DayNameId; kind: DayNameKind; date: Ymd; start: number; end: number; note?: string; star: number; tithi: number }
const store = new Map<string, Promise<Hit[]>>(), n3 = (d: Ymd) => d.year * 1e4 + d.month * 100 + d.day;
/** Every named time of a stretch of days, each once. A time that runs over from before the first day is put on that day. */
export function hits(eph: Ephemeris, t: Town, from: Ymd, days: number): Promise<Hit[]> {
  const key = [t.lat, t.lon, t.zone, n3(from), days].join(); let got = store.get(key); if (got) return got;
  got = (async () => {
    const out: Hit[] = [], last = new Map<DayNameId, Hit>();
    for (let i = 0; i < days; i++) {
      const d = shift(from, i), p = await panchang(eph, d, t.lat, t.lon, t.zone); if (!p) continue;
      for (const x of dayNames(eph, p)) {
        const had = last.get(x.id); if (had && x.start - had.end < 90_000 && had.kind === x.kind && had.note === x.note) { had.end = Math.max(had.end, x.end); continue; }
        const long = ["bhadra", "panchaka", "ganda-mula"].includes(x.id), own = local(x.start, t.zone, t.lon), at = (l: { start: number; end: number }[]) => Math.max(0, l.findIndex((y) => x.start + 1000 < y.end));
        const date = long && n3(own) >= n3(from) ? { year: own.year, month: own.month, day: own.day } : d, tithi = p.tithi[at(p.tithi)], star = p.nakshatra[at(p.nakshatra)], hit: Hit = { ...x, date, star: STAR(star.name), tithi: TITHI(tithi) };
        out.push(hit); last.set(x.id, hit);
      }
    }
    return out;
  })(); store.set(key, got); return got;
}
const STAR = (name: string) => NAKSHATRAS.findIndex((n) => n.en === name), TITHI = (s: { name: string; note?: string }) => (s.name === "Amavasya" ? 29 : TITHIS.indexOf(s.name) + (/krishna/i.test(s.note ?? "") ? 15 : 0));
export const yearOfNames = (eph: Ephemeris, t: Town, year: number) => hits(eph, t, { year, month: 1, day: 1 }, new Date(Date.UTC(year, 1, 29)).getUTCDate() === 29 ? 366 : 365).then((l) => l.filter((x) => x.date.year === year));

/** Both ends, each with its date where it is not the day of the list. */
function when(x: Hit, t: Town, w: Words): string {
  const end = (ms: number) => { const d = local(ms, t.zone, t.lon); return clock(ms, t, w) + (n3(d) === n3(x.date) ? "" : `, ${esc(day(d, w, d.year !== x.date.year).replace(/ /g, "\u00a0"))}`); }, a = local(x.start, t.zone, t.lon), b = local(x.end, t.zone, t.lon);
  return n3(a) === n3(b) && n3(a) === n3(x.date) ? span(x, t, w) : n3(a) === n3(b) ? `${clock(x.start, t, w)} – ${end(x.end)}` : `${end(x.start)} – ${end(x.end)}`;
}
const sky = (x: Hit, w: Words) => [w.nakshatras[x.star], `${x.tithi < 15 ? w.pakshas.shukla : w.pakshas.krishna} ${w.tithis[x.tithi === 29 ? 15 : x.tithi % 15]}`].map(esc).join(", ");
/** What makes one date of the list unlike the rest: a tithi that spoils it, or where Bhadra lives. */
const remark = (x: Hit, w: Words) => { const half = x.kind === "some" && ["guru-pushya", "amrita"].includes(x.id), says = (x.id === "bhadra" && w.lang === "en") || half ? x.note : ""; return says ? `<span class="ask">${half ? '<span class="mark half"></span>' : ""}${w.lang === "en" ? esc(x.id === "bhadra" ? says[0].toUpperCase() + says.slice(1) : `The ${says.match(/\d+/)![0]}th tithi spoils it`) : half ? esc(w.tithis[(x.tithi === 29 ? 15 : x.tithi % 15)]) : ""}</span>` : ""; };
export function listOf(slug: Slug, all: Hit[], t: Town, w: Words, now: number): string {
  const l = all.filter((x) => x.id === LISTED[slug]), next = l.find((x) => x.end > now);
  // A rare one has its months alone; twelve headings over four dates would hide them.
  return w.months.map((name, m) => { const here = l.filter((x) => x.date.month === m + 1); if (!here.length && l.length && l.length < 24) return "";
    return `<section class="month"><h2>${esc(name)} <span class="n">${num(here.length, w)}</span></h2>${here.length ? `<ol class="feasts good">${here.map((x) => `<li class="${x === next ? "next" : x.end < now ? "past" : ""}"><p class="dt"><b>${num(x.date.day, w)}</b><span class="wk">${esc(w.weekdaysShort[weekday(x.date)])}</span></p><div><p class="hrs">${when(x, t, w)}</p><p class="rs">${sky(x, w)}</p>${remark(x, w)}</div></li>`).join("")}</ol>` : `<p class="none">${w.lang === "en" ? "None this month" : "–"}</p>`}</section>`; }).join("");
}
/** One month of them: each name once, with every day it falls on. The ones that spoil a day stand last. */
export async function ofMonth(eph: Ephemeris, t: Town, w: Words, year: number, month: number): Promise<string> {
  if (!w.named) return ""; const all = (await hits(eph, t, { year, month, day: 1 }, new Date(Date.UTC(year, month, 0)).getUTCDate())).filter((x) => x.date.month === month && !(x.kind === "some" && /spoils/.test(x.note ?? "")));
  const page = has(w.lang, "named-times");
  return SLUGS.map((s) => { const l = all.filter((x) => x.id === LISTED[s]); return l.length ? `<li><${page ? `a href="${href(w.lang, `named-times/${s}`)}"` : "b"}><span class="mark ${MARK[l[0].kind]}"></span>${esc(w.named![LISTED[s]])}</${page ? "a" : "b"}><span>${[...new Map(l.map((x) => [x.date.day, x])).values()].map((x) => `<a href="${href(w.lang)}#${iso(x.date)}" title="${esc(when(x, t, w).replace(/<[^>]*>/g, ""))}">${num(x.date.day, w)}</a>`).join("")}</span></li>` : ""; }).join("");
}
/** The next two of each, for the page that lists them all. */
export async function soon(eph: Ephemeris, t: Town, w: Words, from: Ymd, now: number): Promise<string> {
  const all = await hits(eph, t, from, 400);
  return SLUGS.map((s) => { const l = all.filter((x) => x.id === LISTED[s] && x.end > now && !(x.kind === "some" && /spoils/.test(x.note ?? ""))).slice(0, 3);
    return `<section><h2><a href="${href(w.lang, `named-times/${s}`)}">${esc(w.named![LISTED[s]])}</a></h2><ol class="soon">${l.map((x) => `<li><b>${esc(day(x.date, w, x.date.year !== from.year))}</b> <span class="wk">${esc(w.weekdaysShort[weekday(x.date)])}</span><span class="hrs">${when(x, t, w)}</span></li>`).join("")}</ol></section>`; }).join("");
}
