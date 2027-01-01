/** Today's page in the browser: the reader's own town, the wheel moving with the clock, and the picture to send. */
import { eph } from "./birth.ts";
import { fill, slotLine, wheelSvg, work, type Day } from "./today.ts";
import { wireTown } from "./town.ts";
import type { Town } from "../i18n/languages.ts";
import type { Words } from "../i18n/words.ts";

export function start() {
  const { W, town } = JSON.parse(document.getElementById("words")!.textContent!) as { W: Words; town: Town }, $ = (id: string) => document.getElementById(id)!;
  let d: Day | null = null, turn = 0, picked: number | undefined, mine = wireTown(town, (t) => { mine = t; void draw(); });
  async function draw() {
    const my = ++turn, now = Date.now();
    try { const got = await work(eph, mine, undefined, now); if (my !== turn) return; d = got; }
    catch (e) { if (my === turn) $("d-error").textContent = e instanceof Error ? e.message : String(e); return; }
    $("d-error").textContent = d ? "" : "The Sun does not rise and set here today, so the day cannot be divided. Choose a town further from the pole.";
    if (!d) return;
    for (const [id, html] of Object.entries(fill(d, W, now))) $(id).innerHTML = html;
    picked = undefined;
  }
  const tick = () => {
    if (!d || document.hidden) return;
    const now = Date.now();
    if (now >= d.p.nextSunrise || now < d.p.sunrise) return void draw();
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
