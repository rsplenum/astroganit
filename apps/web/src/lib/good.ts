/** Good days, drawn the same way when the site is built and in the reader's browser: the next few for every purpose, and a whole year for one. */
import { goodDays, PURPOSES, rising, type Custom, type Ephemeris, type GoodDay, type Season } from "@astroganit/engine";
import { clock, day, local as civil, num, span, type Here } from "../i18n/format.ts";
import { href, type Town } from "../i18n/languages.ts";
import type { Words } from "../i18n/words.ts";
import { esc } from "./today.ts";

type Ymd = GoodDay["date"];
const num3 = (d: Ymd) => d.year * 10000 + d.month * 100 + d.day;
export const nameOfPurpose = (id: string, w: Words) => w.purposes![PURPOSES.findIndex((p) => p.id === id)];
/** A region of custom by the state a town is in, for a reader in English. */
const STATES: [RegExp, Custom][] = [[/Tamil Nadu|Puducherry|Sri Lanka|Singapore/, "tamil"], [/Kerala/, "kerala"], [/Karnataka|Telangana|Andhra Pradesh/, "deccan"], [/West Bengal|Assam|Tripura|Bangladesh/, "east"]];
export const customAt = (t: Town): Custom => STATES.find(([r]) => r.test(t.place))?.[1] ?? "north";

/** Good hours that touch are one stretch, though the star or the tithi changes inside them. */
const joined = (d: GoodDay) => d.best.reduce<{ start: number; end: number }[]>((l, s) => { const p = l[l.length - 1]; if (p && s.start - p.end < 60_000) p.end = s.end; else l.push({ start: s.start, end: s.end }); return l; }, []);
/** "7:20 pm – 4:10 am, 24 January": an end after midnight carries its own date. */
const stretch = (s: { start: number; end: number }, d: Ymd, h: Here, w: Words) => { const e = civil(s.end, h.zone, h.lon); return `<span>${span(s, h, w)}${e.day !== d.day ? `, ${esc(day(e, w, false).replace(/ /g, "\u00a0"))}` : ""}</span>`; };
const hours = (d: GoodDay, h: Here, w: Words) => joined(d).map((s) => stretch(s, d.date, h, w)).join(" ");
const sky = (d: GoodDay, w: Words) => { const both = (s: GoodDay["best"][0]) => [w.nakshatras[s.star], `${s.tithi < 15 ? w.pakshas.shukla : w.pakshas.krishna} ${w.tithis[s.tithi % 15]}`], all = d.best.map(both); return [...new Set(all.map((x) => x[0])), ...new Set(all.map((x) => x[1]))].map(esc).join(", "); };
/** A season by the name the region gives it: खरमास, ஆடி, চাতুর্মাস্য, or the Sun and its sign where there is no such name. */
export function seasonName(s: Season, w: Words): string {
  if (s.id === "month") return w.lunarMonths[s.month!];
  if (s.id === "sun") return ([8, 11].includes(s.sun!) && w.seasons?.kharmas) || w.solar?.months[s.sun!] || (w.lang === "en" ? `Sun in ${w.rashis[s.sun!]}` : `${w.grahas.Su}: ${w.rashis[s.sun!]}`);
  return s.id === "weekday" ? "" : w.seasons?.[s.id] ?? "";
}
/** What a careful family would still ask about: a half mark, and the day or the season it rests on. */
const asks = (d: GoodDay, w: Words) => d.ask.map((s) => (s.id === "weekday" ? w.weekdays[d.weekday] : seasonName(s, w))).filter(Boolean).map((x, i) => `<span class="ask"><span class="mark half"></span>${esc(w.lang === "en" ? (d.ask[i].id === "weekday" ? `Some avoid a ${x}` : `${x}: some wait`) : `${w.seasons!.middling}: ${x}`)}</span>`).join("");

export interface Ask { id: string; town: Town; custom: Custom; who?: { nak: number; sign: number } }
export const daysOf = (eph: Ephemeris, a: Ask, from: Ymd, n: number) => goodDays(eph, PURPOSES.find((p) => p.id === a.id)!, from, n, a.town.lat, a.town.lon, a.town.zone, a.who, a.custom);
/** The next good days for every purpose, looked for in steps so that a near one is found at once. */
export async function overview(eph: Ephemeris, town: Town, custom: Custom, w: Words, from: Ymd): Promise<string> {
  const out: string[] = [];
  for (const p of PURPOSES) {
    const found: GoodDay[] = [];
    for (let i = 0; i < 400 && found.length < 3; i += 40) { const d = new Date(Date.UTC(from.year, from.month - 1, from.day + i)); found.push(...(await daysOf(eph, { id: p.id, town, custom }, { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() }, 40)).filter((x) => x.best.length)); }
    out.push(`<section><h2><a href="${href(w.lang, `muhurta/${p.id}`)}">${esc(nameOfPurpose(p.id, w))}</a></h2><ol class="soon">${found.slice(0, 3).map((d) => `<li><b>${esc(day(d.date, w, d.date.year !== from.year))}</b> <span class="wk">${esc(w.weekdaysShort[d.weekday])}</span><span class="hrs">${hours(d, town, w)}</span></li>`).join("")}</ol></section>`);
  }
  return out.join("");
}
/** One year for one purpose, by month. A month with no day in it says why. */
export function yearList(eph: Ephemeris, a: Ask, all: GoodDay[], w: Words, now: Ymd): string {
  const good = all.filter((d) => d.best.length), next = good.find((d) => num3(d.date) >= num3(now)), lagna = ["marriage", "home"].includes(a.id), en = w.lang === "en";
  return w.months.map((name, m) => {
    const here = good.filter((d) => d.date.month === m + 1), count = new Map<string, number>();
    if (!here.length) for (const d of all) if (d.date.month === m + 1) for (const s of new Set(d.closed.map((c) => seasonName(c, w)))) count.set(s, (count.get(s) ?? 0) + 1);
    // Every reason that closes at least a third of the month is named, the longest first.
    const why = [...count].filter(([s, n]) => s && n > 9).sort((x, y) => y[1] - x[1]).map(([s]) => esc(s)).join(", ");
    const row = (d: GoodDay) => `<p class="dt"><b>${num(d.date.day, w)}</b><span class="wk">${esc(w.weekdaysShort[d.weekday])}</span></p><div><p class="hrs">${hours(d, a.town, w)}</p><p class="rs">${sky(d, w)}</p>${asks(d, w)}</div>`;
    const rise = (d: GoodDay) => `<dl class="rise"><dt>${esc(w.w.lagna ?? "Lagna")}</dt><dd>${joined(d).flatMap((s) => rising(s.start, s.end, a.town.lat, a.town.lon)).filter((r) => r.end - r.start > 5 * 60_000).map((r) => `<span class="nb"><b>${esc(w.rashis[r.sign])}</b> ${clock(r.start, a.town, w)}</span>`).join(" ")}</dd></dl>`;
    const cls = (d: GoodDay) => (d === next ? "next" : num3(d.date) < num3(now) ? "past" : "");
    return `<section class="month"><h2>${esc(name)} <span class="n">${num(here.length, w)}</span></h2>${here.length ? `<ol class="feasts good">${here.map((d) => `<li class="${cls(d)}">${lagna ? `<details><summary>${row(d)}</summary>${rise(d)}</details>` : row(d)}</li>`).join("")}</ol>` : `<p class="none">${why || (en ? "No day passes" : "–")}</p>`}</section>`;
  }).join("");
}
