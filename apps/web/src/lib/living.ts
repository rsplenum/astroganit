/** Today's page in the browser: the reader's own town, the wheel moving with the clock, and the picture to send. */
import { eph } from "./birth.ts";
import { fill, slotLine, wheelSvg, work, type Date3, type Day } from "./today.ts";
import { coming, kept, solarLine, yearOf } from "./feast.ts";
import { wireTown } from "./town.ts";
import { day, iso, shift, today } from "../i18n/format.ts";
import type { Town } from "../i18n/languages.ts";
import type { Names } from "../i18n/feasts.ts";
import type { Words } from "../i18n/words.ts";

/** Writes only what has changed: a page drawn this morning is not drawn again for the same words. */
const put = (el: HTMLElement, html: string) => { const t = document.createElement("template"); t.innerHTML = html; if (t.innerHTML !== el.innerHTML) el.innerHTML = html; };
export function start() {
  const { W, town, names, own } = JSON.parse(document.getElementById("words")!.textContent!) as { W: Words; town: Town; names: Names; own: string[] | null }, $ = (id: string) => document.getElementById(id)!;
  const pick = $("day-pick") as HTMLInputElement, asDate = (s: string): Date3 | undefined => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s), x = m && { year: +m[1], month: +m[2], day: +m[3] }; return x && x.year > 1850 && x.year < 2149 && x.month > 0 && x.month < 13 && x.day > 0 && x.day < 32 ? x : undefined; };
  // A date after the # is another day; without one the page is always today, and moves on by itself.
  let other = asDate(location.hash.slice(1));
  let d: Day | null = null, turn = 0, picked: number | undefined, mine = wireTown(town, (t) => { mine = t; void draw(); });
  async function draw() {
    const my = ++turn, now = Date.now();
    try { const got = await work(eph, mine, other, now); if (my !== turn) return; d = got; }
    catch (e) { if (my === turn) $("d-error").textContent = e instanceof Error ? e.message : String(e); return; }
    $("d-error").textContent = d ? "" : "The Sun does not rise and set here today, so the day cannot be divided. Choose a town further from the pole.";
    if (!d) return;
    for (const [id, html] of Object.entries(fill(d, W, now))) { const el = document.getElementById(id); if (el) put(el, html); }
    picked = undefined; pick.value = iso(d.date);
    for (const [id, by] of [["day-back", -1], ["day-next", 1]] as const) $(id).setAttribute("aria-label", day(shift(d.date, by), W));
    setTimeout(() => void feasts(my, d!.date).catch(() => {}), 60);
  }
  /** The festivals come after the day itself is on the page: a year of them takes a slow phone a moment. */
  const show = (f: { regions: string[] }) => !f.regions.length || !own || f.regions.includes("jain") || f.regions.some((r) => own.includes(r));
  async function feasts(my: number, at: Date3) {
    const solar = await solarLine(eph, at, mine, W);
    if (my !== turn) return;
    put($("d-solar"), solar);
    if (!document.getElementById("d-coming")) return;
    const all = [...(await yearOf(eph, mine, at.year))];
    if (my !== turn) return;
    put($("d-feast"), kept(all, W, names, show, at));
    if (at.month > 10) all.push(...(await yearOf(eph, mine, at.year + 1)));
    if (my === turn) put($("d-coming"), coming(all, W, names, show, at, 6));
  }
  const go = (to: Date3 | undefined) => { const hash = to && iso(to) !== iso(today(mine)) ? "#" + iso(to) : ""; if (hash !== location.hash) history.pushState(null, "", location.pathname + hash); other = asDate(hash.slice(1)); void draw(); };
  $("day-back").addEventListener("click", () => d && go(shift(d.date, -1)));
  $("day-next").addEventListener("click", () => d && go(shift(d.date, 1)));
  pick.addEventListener("change", () => { const to = asDate(pick.value); if (to) go(to); });
  pick.addEventListener("click", () => { try { pick.showPicker(); } catch {} });
  for (const e of ["popstate", "hashchange"]) addEventListener(e, () => { other = asDate(location.hash.slice(1)); void draw(); });
  const tick = () => {
    if (!d || document.hidden) return;
    const now = Date.now();
    if (now >= d.p.nextSunrise || now < d.p.sunrise) return void (other || draw());
    $("d-wheel").innerHTML = wheelSvg(d, W, now);
    if (picked === undefined) $("d-now").innerHTML = slotLine(d, W, now);
  };
  $("d-wheel").addEventListener("click", (e) => { const at = (e.target as Element).closest("[data-at]")?.getAttribute("data-at"); if (!d) return; picked = at == null ? undefined : Number(at); $("d-now").innerHTML = slotLine(d, W, Date.now(), picked); });
  setInterval(tick, 20_000);
  document.addEventListener("visibilitychange", tick);
  $("share").addEventListener("click", async () => {
    if (!d) return;
    const button = $("share") as HTMLButtonElement; button.disabled = true;
    try { const { send } = await import("./card.ts"); await send(d, W); } catch (e) { $("d-error").textContent = "The picture could not be made on this device."; console.error(e); } finally { button.disabled = false; }
  });
  void draw();
}
