/** The box other sites show: the day of the town in the address, kept right as the clock moves. It stores nothing and asks nothing. */
import { eph } from "./birth.ts";
import { fill, slotLine, wheelSvg, work, type Day } from "./today.ts";
import { nameOf, type Town } from "../i18n/languages.ts";
import type { Words } from "../i18n/words.ts";
/** A town from the address: ?place=Pune&lat=18.52&lon=73.86&zone=Asia/Kolkata. Anything wrong gives the language's own town. */
export function townIn(search: string, otherwise: Town): Town {
  const q = new URLSearchParams(search), lat = Number(q.get("lat") || NaN), lon = Number(q.get("lon") || NaN), zone = q.get("zone") ?? "", place = (q.get("place") ?? "").slice(0, 60);
  if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180) || !place) return otherwise;
  try { new Intl.DateTimeFormat("en", { timeZone: zone }); } catch { return otherwise; }
  return zone ? { place, lat, lon, zone } as Town : otherwise;
}
export function start() {
  const $ = (id: string) => document.getElementById(id)!, { W, town } = JSON.parse($("words").textContent!) as { W: Words; town: Town }, mine = townIn(location.search, town); let d: Day | null = null;
  if (new URLSearchParams(location.search).get("show") === "line") $("box").dataset.show = "line";
  if (mine !== town) $("d-town").textContent = nameOf(mine, W.lang);
  const draw = async () => { const now = Date.now(); d = await work(eph, mine, undefined, now); if (!d) return; for (const [id, html] of Object.entries(fill(d, W, now))) { const e = document.getElementById(id); if (e) e.innerHTML = html; } };
  const tick = () => { if (!d || document.hidden) return; const now = Date.now(); if (now >= d.p.nextSunrise) return void draw().catch(() => {}); $("d-wheel").innerHTML = wheelSvg(d, W, now); $("d-now").innerHTML = slotLine(d, W, now); };
  setInterval(tick, 30_000); document.addEventListener("visibilitychange", tick); draw().catch((e) => console.error(e));
}
