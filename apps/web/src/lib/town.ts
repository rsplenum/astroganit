/** The reader's own town: chosen once, kept in this browser, and told to every page that shows times. */
import { nameOf, type Town } from "../i18n/languages.ts";
import { nativeTown, wirePlace } from "./birth.ts";
const ok = (t: any): t is Town => t && typeof t.place === "string" && Math.abs(t.lat) <= 90 && Math.abs(t.lon) <= 180 && typeof t.zone === "string";
export function myTown(otherwise: Town): Town { try { const t = JSON.parse(localStorage.getItem("ag.town") ?? "null"); if (ok(t)) { new Intl.DateTimeFormat("en", { timeZone: t.zone }); return t; } } catch {} return otherwise; }
/** Write the town on its button, in the page's letters once their list has loaded. */
async function show(t: Town, el: HTMLElement, lang: string): Promise<Town> {
  const put = (x: Town) => { el.textContent = nameOf(x, lang); el.lang = lang !== "en" && x.names?.[lang] ? lang : "en"; };
  put(t);
  if (lang === "en" || t.names?.[lang]) return t;
  const n = await nativeTown(t);
  if (!n) return t;
  const named = { ...t, names: { ...t.names, [lang]: n } };
  put(named);
  return named;
}
/** Wire the town button and its panel; `changed` runs on a new choice. */
export function wireTown(otherwise: Town, changed: (t: Town) => void): Town {
  const box = document.getElementById("town-box") as HTMLDialogElement, name = document.getElementById("town-name")!, lang = document.documentElement.lang, keep = (t: Town) => { try { localStorage.setItem("ag.town", JSON.stringify(t)); } catch {} };
  const saved = myTown(otherwise), start = saved.lat === otherwise.lat && saved.lon === otherwise.lon ? { ...saved, names: { ...saved.names, ...otherwise.names } } : saved;
  void show(start, name, lang).then((t) => { if (t !== start && t.names) { start.names = t.names; keep(t); } });
  const town = wirePlace("town", async (t: Town) => { box.close(); const named = await show(t, name, lang); keep(named); changed(named); });
  document.getElementById("town-open")!.addEventListener("click", () => { town.input.value = ""; box.showModal(); town.input.focus(); });
  return start;
}
