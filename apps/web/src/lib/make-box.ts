/** Builds the line another site pastes in, and shows the box as it will stand there. */
import { wirePlace } from "./birth.ts";
import type { Town } from "../i18n/languages.ts";
export function start() {
  const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T, lang = $<HTMLSelectElement>("lang"), shown = $<HTMLInputElement>("shown"), code = $<HTMLTextAreaElement>("code"), box = $<HTMLIFrameElement>("try"), form = $<HTMLFormElement>("make");
  let town: Town | null = null, tall = 780;
  const path = () => { const q = new URLSearchParams(); if (town) for (const [k, v] of Object.entries({ place: shown.value.trim() || town.place.split(",")[0], lat: town.lat.toFixed(3), lon: town.lon.toFixed(3), zone: town.zone })) q.set(k, v); if (new FormData(form).get("show")) q.set("show", "line"); const s = q.toString(); return `/embed/${lang.value}${s ? "?" + s : ""}`; };
  const write = () => { code.value = `<iframe src="${(location.origin + path()).replaceAll("&", "&amp;").replaceAll('"', "%22")}" title="Panchang" loading="lazy" style="width:100%;max-width:360px;height:${tall}px;border:0"></iframe>`; };
  const draw = () => { box.src = path(); write(); };
  // The box is as tall as its words make it, which differs by language, so it is measured where it stands.
  box.addEventListener("load", () => { const fit = () => { const d = box.contentDocument?.getElementById("box"); if (!d) return; d.style.minHeight = "0"; tall = Math.ceil((d.getBoundingClientRect().height + 8) / 10) * 10; box.height = String(tall); write(); }; fit(); setTimeout(fit, 1500); });
  wirePlace("box", (t: Town) => { town = t; draw(); }); form.addEventListener("change", (e) => { if ((e.target as HTMLElement).id !== "box-place") draw(); }); form.addEventListener("submit", (e) => e.preventDefault());
  $("copy").addEventListener("click", async () => { try { await navigator.clipboard.writeText(code.value); $("done").textContent = "Copied"; } catch { code.select(); $("done").textContent = "Press Ctrl and C to copy"; } });
  write();
}
