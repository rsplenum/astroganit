/** What has already happened in a life: dates kept with the birth, used by the birth-time finder and by the pane that says what was running on each. */
import { MATTERS } from "@astroganit/engine/deep/agree.ts";
import { esc } from "../lib/birth.ts";

export interface Happened { /** Which matter it belongs to. */ m: string; /** yyyy-mm-dd, or empty while it is being filled. */ d: string; /** Days it may be out by. */ b: string }
export const BLUR: [string, string][] = [["3", "to the day"], ["10", "within a few days"], ["30", "to the month"], ["120", "to the season"]];
/** Read as data: anything that is not one of ours is dropped. */
export const clean = (l: unknown): Happened[] => (Array.isArray(l) ? l : []).flatMap((r) => (r && MATTERS.some((m) => m.id === r.m) ? [{ m: String(r.m), d: /^\d{4}-\d\d-\d\d$/.test(r.d) ? String(r.d) : "", b: BLUR.some(([k]) => k === r.b) ? String(r.b) : "10" }] : [])).slice(0, 30);
export const START: Happened[] = [{ m: "marriage", d: "", b: "10" }, { m: "work", d: "", b: "10" }, { m: "children", d: "", b: "10" }];
export const rowsOf = (l?: Happened[]) => structuredClone(l?.length ? l : START);
/** Noon in India on that day: near enough for any place, since a date is all that is known. */
export const msOf = (r: Happened) => Date.parse(r.d + "T06:30:00Z");
export const form = (rows: Happened[]) => `<div class="dates">${rows.map((e, i) => `<div data-i="${i}"><select aria-label="What happened" data-k="m">${MATTERS.map((m) => `<option value="${m.id}"${m.id === e.m ? " selected" : ""}>${esc(m.event)}</option>`).join("")}</select><input type="date" aria-label="When" data-k="d" value="${esc(e.d)}"><select aria-label="How sure" data-k="b">${BLUR.map(([k, n]) => `<option value="${k}"${k === e.b ? " selected" : ""}>${n}</option>`).join("")}</select><button type="button" data-k="off" aria-label="Remove">✕</button></div>`).join("")}</div>`;
export function wireForm(el: HTMLElement, rows: Happened[], put: (l: Happened[]) => void) {
  const box = el.querySelector(".dates"), at = (t: HTMLElement) => Number(t.closest<HTMLElement>("[data-i]")!.dataset.i);
  box?.addEventListener("change", (e) => { const t = e.target as HTMLInputElement; rows[at(t)][t.dataset.k as keyof Happened] = t.value; if (t.type !== "date" || t.value.length === 10) put(rows); });
  box?.addEventListener("click", (e) => { const t = e.target as HTMLElement; if (t.dataset.k !== "off") return; rows.splice(at(t), 1); put(rows); });
  el.querySelector("[data-more]")?.addEventListener("click", () => { rows.push({ m: "home", d: "", b: "10" }); put(rows); });
}
