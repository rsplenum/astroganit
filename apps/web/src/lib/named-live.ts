/** The named-times pages in the browser: the reader's own town, and other years. */
import { num, today } from "../i18n/format.ts";
import type { Town } from "../i18n/languages.ts";
import type { Words } from "../i18n/words.ts";
import { eph } from "./birth.ts";
import { listOf, soon, yearOfNames, type Slug } from "./named.ts";
import { wireTown } from "./town.ts";
const $ = (id: string) => document.getElementById(id)!;
export function start() {
  const { W, town, slug, built } = JSON.parse($("words").textContent!) as { W: Words; town: Town; slug?: Slug; built: { year: number; month: number; day: number } };
  let turn = 0, t = wireTown(town, (x) => { t = x; void draw(); }), year = today(t).year;
  async function draw() {
    const my = ++turn;
    try { const html = slug ? listOf(slug, await yearOfNames(eph, t, year), t, W, Date.now()) : await soon(eph, t, W, today(t), Date.now()); if (my !== turn) return; $("n-list").innerHTML = html; $("n-error").textContent = ""; if (slug) $("n-year").textContent = num(year, W); }
    catch (e) { if (my === turn) $("n-error").textContent = e instanceof Error ? e.message : String(e); }
  }
  const go = (by: number) => { const y = year + by; if (y > 1850 && y < 2148) { year = y; void draw(); } };
  document.getElementById("year-back")?.addEventListener("click", () => go(-1)); document.getElementById("year-next")?.addEventListener("click", () => go(1));
  const now = today(t); if (t.lat !== town.lat || t.lon !== town.lon || now.year !== built.year || now.month !== built.month || now.day !== built.day) void draw();
}
