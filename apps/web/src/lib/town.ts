/** The reader's own town: chosen once, kept in this browser, and told to every page that shows times. */
import type { Town } from "../i18n/languages.ts";
import { wirePlace } from "./birth.ts";
const ok = (t: any): t is Town => t && typeof t.place === "string" && Math.abs(t.lat) <= 90 && Math.abs(t.lon) <= 180 && typeof t.zone === "string";
export function myTown(otherwise: Town): Town { try { const t = JSON.parse(localStorage.getItem("ag.town") ?? "null"); if (ok(t)) { new Intl.DateTimeFormat("en", { timeZone: t.zone }); return t; } } catch {} return otherwise; }
export const short = (t: Town) => t.place.split(",")[0];
/** Wire the town button and its panel; `changed` runs on a new choice. */
export function wireTown(otherwise: Town, changed: (t: Town) => void): Town {
  const box = document.getElementById("town-box") as HTMLDialogElement, name = document.getElementById("town-name")!, start = myTown(otherwise);
  name.textContent = short(start);
  const town = wirePlace("town", (t) => { try { localStorage.setItem("ag.town", JSON.stringify(t)); } catch {} name.textContent = short(t); box.close(); changed(t); });
  document.getElementById("town-open")!.addEventListener("click", () => { town.input.value = ""; box.showModal(); town.input.focus(); });
  return start;
}
