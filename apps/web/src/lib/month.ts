/** One month as HTML, drawn the same way when the site is built and in the reader's browser. */
import { num } from "../i18n/format.ts";
import { href } from "../i18n/languages.ts";
import type { Words } from "../i18n/words.ts";
import { iso } from "../i18n/format.ts";
import { esc } from "./today.ts";
import type { Sheet, Until } from "./almanac.ts";

/** The Moon as she stands at sunrise: lit on the right while she grows, in the northern half of the earth. */
export function moon(e: number, south = false): string {
  const a = south ? 360 - e : e, grows = a < 180, k = Math.cos((a * Math.PI) / 180), limb = grows ? 1 : 0, wide = Math.abs(k) * 9;
  return `<svg class="moon" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9"/><path d="M10 1A9 9 0 0 ${limb} 10 19A${wide.toFixed(2)} 9 0 0 ${(k > 0) === grows ? 0 : 1} 10 1"/></svg>`;
}
const till = (u: Until, cls: string, w: Words) => `<span class="${cls}"><span>${esc(u.name)}</span><span class="t">${u.till}${u.late ? `<sup>+${num(1, w)}</sup>` : ""}</span></span>`;
export function monthGrid(s: Sheet, w: Words, south: boolean, now: string): string {
  const first = s.days[0].wd, cells = [...Array.from({ length: first }, () => "<td></td>"), ...s.days.map((d) => {
    const key = iso(d.date), big = d.feasts.filter((f) => !f.small), small = d.feasts.filter((f) => f.small);
    return `<td class="${[d.wd === 0 && "su-day", key === now && "today", big.length && "has-feast"].filter(Boolean).join(" ")}"><a href="${href(w.lang)}#${key}"><span class="cap"><b>${d.n}</b>${d.solar ? `<i>${d.solar.n}${d.solar.month ? ` ${esc(d.solar.month)}` : ""}</i>` : d.opens ? `<i>${esc(d.opens)}</i>` : ""}${d.up ? moon(d.e, south) : ""}</span>${d.tithi.map((u) => till(u, "ti", w)).join("")}${d.star.map((u) => till(u, "st", w)).join("")}${big.map((f) => `<mark>${esc(f.name)}${f.note ? ` <small>${f.note}</small>` : ""}</mark>`).join("")}${small.map((f) => `<em>${esc(f.name)}</em>`).join("")}</a></td>`;
  })];
  while (cells.length % 7) cells.push("<td></td>");
  return `<table class="month-grid"><thead><tr>${w.weekdays.map((x, i) => `<th scope="col"><span class="full">${esc(x)}</span><span class="abbr" aria-hidden="true">${esc(w.weekdaysShort[i])}</span></th>`).join("")}</tr></thead><tbody>${Array.from({ length: cells.length / 7 }, (_, r) => `<tr>${cells.slice(r * 7, r * 7 + 7).join("")}</tr>`).join("")}</tbody></table>`;
}
/** The month's feasts as a list, for a phone, where a square has room for the date and the Moon alone. */
export const monthList = (s: Sheet, w: Words) => s.days.filter((d) => d.feasts.length).map((d) => `<li><a href="${href(w.lang)}#${iso(d.date)}"><b>${d.n}</b><span class="wk">${esc(w.weekdaysShort[d.wd])}</span><span>${d.feasts.map((f) => (f.small ? esc(f.name) : `<strong>${esc(f.name)}</strong>${f.note ? ` <small>${f.note}</small>` : ""}`)).join(", ")}</span></a></li>`).join("");
/** Which region's days an English reader in this town keeps, by the state in the town's name. */
export const STATES: Record<string, string> = { "Andhra Pradesh": "AP", Assam: "AS", Bihar: "BR", Chandigarh: "CH", Chhattisgarh: "CG", Delhi: "DL", Goa: "GA", Gujarat: "GJ", Haryana: "HR", "Himachal Pradesh": "HP", "Jammu and Kashmir": "JK", Jharkhand: "JH", Karnataka: "KA", Kerala: "KL", "Madhya Pradesh": "MP", Maharashtra: "MH", Odisha: "OD", Punjab: "PB", Puducherry: "PY", Rajasthan: "RJ", "Tamil Nadu": "TN", Telangana: "TG", Tripura: "TR", "Uttar Pradesh": "UP", Uttarakhand: "UK", "West Bengal": "WB" };
export const keeps = (own: string[] | null, place: string) => { const mine = own ?? Object.entries(STATES).filter(([n]) => place.includes(n)).map(([, c]) => c); return (f: { regions: string[] }) => !f.regions.length || f.regions.includes("jain") || f.regions.some((r) => mine.includes(r)); };
