/** The good-day pages in the browser: the reader's own town, other years, a birth star, and whose custom. */
import type { Custom } from "@astroganit/engine";
import { num, today } from "../i18n/format.ts";
import type { Town } from "../i18n/languages.ts";
import type { Words } from "../i18n/words.ts";
import { eph } from "./birth.ts";
import { customAt, daysOf, overview, yearList } from "./good.ts";
import { wireTown } from "./town.ts";
const $ = (id: string) => document.getElementById(id)!;
export function start() {
  const { W, town, id, custom: usual, built } = JSON.parse($("words").textContent!) as { W: Words; town: Town; id?: string; custom: Custom; built: { year: number; month: number; day: number } };
  const star = document.getElementById("g-star") as HTMLSelectElement | null, whose = document.getElementById("g-custom") as HTMLSelectElement | null, en = W.lang === "en";
  let turn = 0, t = wireTown(town, (x) => { t = x; if (whose) whose.value = customAt(x); void draw(); }), year = today(t).year, custom = en ? customAt(t) : usual;
  if (whose) whose.value = custom;
  async function draw() {
    const my = ++turn, now = today(t);
    custom = whose ? (whose.value as Custom) : en ? customAt(t) : usual;
    try {
      // A star may straddle two signs: the sign holding its middle is taken.
      const nak = star?.value ? +star.value : null, who = nak === null ? undefined : { nak, sign: Math.floor(((nak + 0.5) * 360) / 27 / 30) };
      const ask = { id: id!, town: t, custom, who }, html = id ? yearList(eph, ask, await daysOf(eph, ask, { year, month: 1, day: 1 }, new Date(Date.UTC(year, 1, 29)).getUTCDate() === 29 ? 366 : 365), W, now) : await overview(eph, t, custom, W, now);
      if (my !== turn) return;
      $("g-list").innerHTML = html; $("g-error").textContent = ""; if (id) $("g-year").textContent = num(year, W);
    } catch (e) { if (my === turn) $("g-error").textContent = e instanceof Error ? e.message : String(e); }
  }
  const go = (by: number) => { const y = year + by; if (y > 1850 && y < 2148) { year = y; void draw(); } };
  document.getElementById("year-back")?.addEventListener("click", () => go(-1)); document.getElementById("year-next")?.addEventListener("click", () => go(1));
  star?.addEventListener("change", () => void draw()); whose?.addEventListener("change", () => void draw());
  const now = today(t);
  if (t.lat !== town.lat || t.lon !== town.lon || custom !== usual || now.year !== built.year || now.month !== built.month || now.day !== built.day) void draw();
}
