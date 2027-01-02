/** Good hours as HTML: the same code when the site is built and in the reader's browser. English only, since the book's reasons are sentences. */
import { NAKSHATRAS, SIGNS, tithiName, MONTHS, NAK, signOf, townOffset, jdFromMs, msFromJd, riseSet, type Ephemeris } from "@astroganit/engine";
import { ACTS, find, judge, type Act, type Choice, type Group, type Judged, type Three, type Who } from "@astroganit/engine/deep/elect.ts";
import type { Town } from "../i18n/languages.ts";
import { esc } from "./today.ts";
import { local } from "../i18n/format.ts";

export const GROUPS: [Group, string][] = [["home", "House and building"], ["money", "Money and trade"], ["office", "Work and office"], ["travel", "Journeys"], ["marriage", "Marriage and family"], ["child", "A child's firsts"], ["learning", "Learning"], ["wear", "Clothes and self"], ["health", "Health"], ["faith", "Worship"], ["farm", "Land, crops and cattle"]];
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"], PARTS = ["forenoon", "noon", "afternoon", "evening", "night"];
const clock = (ms: number, t: Town) => { const d = local(ms, t.zone, t.lon) as { hour: number; minute: number }; return `${d.hour % 12 || 12}:${String(d.minute).padStart(2, "0")} ${d.hour < 12 ? "am" : "pm"}`; };
/** A birth star that lies in one sign gives the Moon's sign as well. */
export const whoOf = (star: string): Who | undefined => { if (star === "") return undefined; const s = Number(star), a = signOf(s * NAK + 0.01), b = signOf((s + 1) * NAK - 0.01); return a === b ? { star: s, sign: a } : { star: s }; };

const lines = (j: Judged) => {
  const bad = j.bad.filter((b) => !b.cancelled), cured = j.bad.filter((b) => b.cancelled), by = new Map<string, string[]>(); for (const c of cured) by.set(c.cancelled!, [...(by.get(c.cancelled!) ?? []), c.why]);
  const list = (head: string, cls: string, l: string[]) => (l.length ? `<div><h4>${head}</h4><ul class="${cls}">${l.map((x) => `<li>${x}</li>`).join("")}</ul></div>` : "");
  const cap = (s: string) => esc(s[0].toUpperCase() + s.slice(1));
  return list("For it", "for", j.good.map((g) => cap(g.why))) + list("Against it", "against", bad.map((b) => cap(b.why) + (b.bars ? " <b>The book bars it.</b>" : ""))) + list("Faults that are undone", "undone", [...by].map(([why, l]) => `${cap(l.join("; "))}. <i>Undone: ${esc(why)}</i>`));
};
/** The hours found, by day. The three that meet most of what the book asks are marked. */
export function hoursList(eph: Ephemeris, l: Choice[], t: Town): string {
  if (!l.length) return `<p class="none">The book finds no good hour for this in these days. Try the next stretch.</p>`;
  const rank = [...l].sort((a, b) => b.score.best / b.score.of - a.score.best / a.score.of || a.score.stands - b.score.stands || b.score.helps - a.score.helps).slice(0, l.length > 5 ? 3 : 1), days = new Map<string, Choice[]>();
  for (const c of [...l].sort((a, b) => a.start - b.start)) { const d = local(c.start, t.zone, t.lon), k = `${d.year}-${d.month}-${d.day}`; days.set(k, [...(days.get(k) ?? []), c]); }
  return [...days].map(([k, cs]) => {
    const [y, m, d] = k.split("-").map(Number), from = Math.min(...cs.map((c) => c.start)), day = local(from, t.zone, t.lon) as { hour: number; minute: number }, zero = from - (day.hour * 60 + day.minute) * 6e4, at = (ms: number) => Math.max(0, Math.min(100, ((ms - zero) / 864e5) * 100));
    // The strip runs from midnight to midnight, and its gold is the true daylight of that day and place.
    const edge = (w: "rise" | "set") => { const r = riseSet(eph, "sun", jdFromMs(zero), t.lat, t.lon, w); return r === null ? "0" : at(msFromJd(r)).toFixed(1); }, up = edge("rise"), down = edge("set"), wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    return `<section class="date"><h3><b>${d}</b> <span>${MON[m - 1]} ${y}<small>${DAYS[wd]}</small></span></h3><div><div class="day24" aria-hidden="true" style="background:linear-gradient(90deg,var(--night) ${up}%,var(--day) ${up}% ${down}%,var(--night) ${down}%)">${cs.map((c) => `<i style="left:${at(c.start).toFixed(2)}%;width:${Math.max(0.5, at(c.end) - at(c.start)).toFixed(2)}%"></i>`).join("")}<u style="left:25%"></u><u style="left:50%"></u><u style="left:75%"></u></div>
${cs.map((c) => `<details><summary><b>${clock(c.start, t)} to ${clock(c.end, t)}</b><span>${SIGNS[c.sign].en} rising, ${NAKSHATRAS[c.star].en}, ${tithiName(c.tithi)}</span>${rank.includes(c) ? `<em>Best of these</em>` : ""}</summary><div class="reasons">${c.weekday === wd ? "" : `<p>Before sunrise the panchang still counts this as ${DAYS[c.weekday]}.</p>`}${lines(c)}</div></details>`).join("")}</div></section>`;
  }).join("");
}
export const verdict = (j: Judged) => `<p class="said ${j.verdict}">${{ good: "The book calls this a good hour.", middling: "Middling. It can be used if no better hour is to be had.", barred: "The book bars this hour." }[j.verdict]} <span>It meets ${j.score.best} of the ${j.score.of} things asked.</span></p><div class="reasons">${lines(j)}</div>`;

const named = (l: number[], f: (i: number) => string) => [...new Set(l.map(f))].join(", ");
/** What the book asks, as a table of its own lists. */
export function asks(a: Act): string {
  const row = (head: string, t: Three | undefined, f: (i: number) => string, all: number): string => {
    if (!t || !(t.best.length || t.mid.length || t.barred.length) || t.best.length >= all) return "";
    return `<div><dt>${head}</dt><dd>${t.best.length ? `<span class="best">${named(t.best, f)}</span>` : ""}${t.mid.length ? `<span class="mid">${named(t.mid, f)}</span>` : ""}${t.barred.length ? `<span class="no">${named(t.barred, f)}</span>` : ""}</dd></div>`;
  };
  const sign = (i: number) => SIGNS[i].en, tithi = (i: number) => `${i === 14 || i === 29 ? "" : i < 15 ? "bright " : "dark "}${tithiName(i)}`, short = (t?: Three): Three | undefined => t && { best: pair(t.best), mid: pair(t.mid), barred: pair(t.barred) };
  const pair = (l: number[]) => l.filter((i) => !(i >= 15 && i !== 29 && l.includes(i - 15))), both = (t: Three) => (i: number) => [t.best, t.mid, t.barred].some((l) => l.includes(i) && l.includes(i + 15)) && i < 14 ? tithiName(i) : tithi(i);
  return `<dl class="asks">${row("Stars", a.star, (i) => NAKSHATRAS[i].en, 27)}${row("Days", a.day, (i) => DAYS[i], 7)}${a.tithi ? row("Lunar days", short(a.tithi), both(a.tithi), 30) : ""}${row("Rising signs", a.sign, sign, 12)}${row("Lunar months", a.month, (i) => MONTHS[i], 12)}${row("Sun in", a.sun, sign, 12)}${row("Half of the year", a.half, (i) => ["Sun going north", "Sun going south"][i], 2)}${row("Part of the day", a.time, (i) => PARTS[i], 5)}</dl>${a.age?.text ? `<p class="mt-3">Age: ${esc(a.age.text)}</p>` : ""}${a.note ? `<p class="mt-3 text-soft">${esc(a.note)}</p>` : ""}`;
}
export const SPAN = 60;
export const search = (eph: Ephemeris, id: string, from: number, t: Town, who?: Who[], day = false, days = SPAN) => find(eph, id, from, from + days * 864e5, t.lat, t.lon, t.zone, who, { most: 400 }).then((l) => (day ? l.filter((c) => { const h = (ms: number) => { const d = local(ms, t.zone, t.lon); return d.hour + d.minute / 60; }; return h(c.start) >= 6 && h(c.start) < 21; }) : l).slice(0, 24));
export const check = async (eph: Ephemeris, id: string, ms: number, t: Town, who?: Who[]) => { await eph.cover(jdFromMs(ms) - 60, jdFromMs(ms) + 60); return judge(eph, id, ms, t.lat, t.lon, townOffset(ms, t.zone, t.lon), who); };
export { ACTS };
