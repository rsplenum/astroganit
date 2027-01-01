/** The festival pages in the browser: the reader's own town, other years, and the region shown. */
import type { Festival, Ymd } from "@astroganit/engine";
import { eph } from "./birth.ts";
import { listing, page, yearly, yearOf } from "./feast.ts";
import { myTown, wireTown } from "./town.ts";
import { num, today } from "../i18n/format.ts";
import type { Names } from "../i18n/feasts.ts";
import type { Town } from "../i18n/languages.ts";
import type { Words } from "../i18n/words.ts";

const $ = (id: string) => document.getElementById(id)!, data = () => JSON.parse($("words").textContent!), same = (a: Ymd, b: Ymd) => a.year === b.year && a.month === b.month && a.day === b.day;
const moved = (a: Town, b: Town) => a.lat !== b.lat || a.lon !== b.lon;
export function list() {
  const { W, names, town, year: built, own } = data() as { W: Words; names: Names; town: Town; year: number; own: string[] | null };
  let year = today(town).year, view = own ? "mine" : "", turn = 0, t = wireTown(town, (x) => { t = x; void draw(); });
  const show = (f: Festival) => !f.regions.length || f.regions.includes("jain") || (view === "mine" ? f.regions.some((r) => own!.includes(r)) : view === "" || view === "all" || f.regions.includes(view));
  async function draw() {
    const my = ++turn;
    try { const all = await yearOf(eph, t, year); if (my !== turn) return; $("l-list").innerHTML = listing(all, W, names, show, today(t)); $("l-year").textContent = num(year, W); $("l-error").textContent = ""; }
    catch (e) { if (my === turn) $("l-error").textContent = e instanceof Error ? e.message : String(e); }
  }
  const go = (by: number) => { const y = year + by; if (y > 1850 && y < 2149) { year = y; void draw(); } };
  $("year-back").addEventListener("click", () => go(-1)); $("year-next").addEventListener("click", () => go(1));
  document.getElementById("state")?.addEventListener("change", (e) => { view = (e.target as HTMLSelectElement).value; void draw(); });
  for (const b of document.querySelectorAll<HTMLButtonElement>("[data-view]")) b.addEventListener("click", () => { view = b.dataset.view!; for (const x of document.querySelectorAll("[data-view]")) x.setAttribute("aria-pressed", String(x === b)); void draw(); });
  if (moved(t, town) || year !== built) void draw();
}
export function one() {
  const { W, names, town, id, about, rite, built } = data() as { W: Words; names: Names; town: Town; id: string; about: string; rite: string; built: Ymd };
  let turn = 0;
  const t = wireTown(town, (x) => void draw(x));
  async function draw(t: Town) {
    const my = ++turn, now = today(t), ask = id === "ekadashi" ? undefined : id, put = (all: Festival[]) => { for (const [k, html] of Object.entries(page(eph, id, all, t, W, names, { about, rite }, now))) $(k).innerHTML = html; };
    try {
      // This year and the next come first, so a slow phone has its answer before the later years are worked out.
      const all: Festival[] = [];
      for (let y = now.year; y < now.year + (yearly(id) ? 2 : 6); y++) { all.push(...(await yearOf(eph, t, y, ask))); if (my !== turn) return; if (y > now.year) put(all); }
      $("f-error").textContent = "";
    } catch (e) { if (my === turn) $("f-error").textContent = e instanceof Error ? e.message : String(e); }
  }
  if (moved(myTown(town), town) || !same(today(t), built)) void draw(t);
}
