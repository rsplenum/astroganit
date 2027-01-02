/** The good-hour page in the browser: the reader's town and birth star, later days, and an hour they already have in mind. */
import { resolveCivil } from "@astroganit/engine";
import { iso, today } from "../i18n/format.ts";
import type { Town } from "../i18n/languages.ts";
import { eph } from "./birth.ts";
import { check, hoursList, search, SPAN, verdict, whoOf } from "./hour.ts";
import { wireTown } from "./town.ts";
export function start() {
  const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T, { id, town } = JSON.parse($("words").textContent!) as { id: string; town: Town };
  const stars = [...document.querySelectorAll<HTMLSelectElement>("[id^=star-]")], back = $<HTMLButtonElement>("h-back"), list = $("h-list"), when = $<HTMLInputElement>("h-when"), day = $<HTMLSelectElement>("h-day"); let turn = 0, step = 0, t = wireTown(town, (x) => { t = x; void draw(); void look(); });
  const who = () => { const w = stars.map((s) => whoOf(s.value)); return w.some(Boolean) ? w.map((x) => x ?? {}) : undefined; };
  async function draw() {
    const my = ++turn; list.setAttribute("aria-busy", "true"); back.disabled = !step;
    // One breath first, so that the page answers a tap before the long count begins.
    await new Promise((r) => setTimeout(r, 30));
    try { const l = await search(eph, id, Date.now() + step * SPAN * 864e5, t, who(), day.value === "day"); if (my !== turn) return; list.innerHTML = hoursList(eph, l, t); $("h-error").textContent = ""; }
    catch (e) { if (my === turn) $("h-error").textContent = e instanceof Error ? e.message : String(e); } finally { if (my === turn) list.removeAttribute("aria-busy"); }
  }
  async function look() {
    const m = when.value.match(/^(\d+)-(\d+)-(\d+)T(\d+):(\d+)/); if (!m) return; const [year, month, day, hour, minute] = m.slice(1).map(Number);
    try { const ms = resolveCivil({ year, month, day, hour, minute }, t.zone, false, t.lon).ms; $("h-said").innerHTML = verdict(await check(eph, id, ms, t, who())); } catch (e) { $("h-said").textContent = e instanceof Error ? e.message : String(e); }
  }
  for (const s of stars) s.addEventListener("change", () => { void draw(); void look(); });
  day.addEventListener("change", () => void draw());
  $("h-next").addEventListener("click", () => { step++; void draw().then(() => list.scrollIntoView({ block: "start" })); }); back.addEventListener("click", () => { step--; void draw(); });
  $("h-check").addEventListener("submit", (e) => { e.preventDefault(); void look(); }); when.value = `${iso(today(t))}T10:00`; void draw();
}
