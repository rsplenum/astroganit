/** The page that hands out the figures. */
import { readBirths, type FiledBirth } from "@astroganit/engine/files.ts";
import { fromHash, recall, save, wire, type Birth } from "./birth.ts";
import type { Given, Want } from "./figures.worker.ts";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T, picked = (n: string) => document.querySelector<HTMLInputElement>(`[name=${n}]:checked`)!.value;
export function start() {
  const input = wire("me"), form = document.querySelector<HTMLFormElement>("[data-birth=me]")!, said = $("said"), last = fromHash(location.hash) ?? recall("me"); if (last) input.fill(last);
  const as = () => { $("sections").hidden = picked("as") === "table"; }; document.querySelectorAll("[name=as]").forEach((i) => i.addEventListener("change", as)); as();
  const tell = (t: string, share = 0) => { said.textContent = t; said.hidden = !t; said.style.setProperty("--at", `${Math.round(share * 100)}%`); };
  let worker: Worker | null = null, url = "";
  const go = (births: Want["births"], name: string, note: string[]) => {
    const kind = picked("as") as Want["as"], only = [...document.querySelectorAll<HTMLInputElement>("#sections input:checked")].map((i) => i.value); if (kind === "json" && !only.length) return tell("Tick at least one section.");
    $("given").hidden = true; tell(births.length > 1 ? `Working out ${births.length.toLocaleString("en-IN")} births` : "Working it out", 0.02);
    worker?.terminate(); worker = new Worker(new URL("./figures.worker.ts", import.meta.url), { type: "module" });
    worker.onerror = () => tell("This browser could not run the engine. A newer one will.");
    worker.onmessage = ({ data: m }: MessageEvent<Given>) => {
      if ("done" in m) return tell(`${m.done.toLocaleString("en-IN")} of ${m.of.toLocaleString("en-IN")}`, m.done / m.of);
      if ("error" in m) return tell(m.error);
      tell(""); if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(m.blob); const size = m.blob.size / 1024, a = $<HTMLAnchorElement>("keep");
      a.href = url; a.download = `${name}.${kind === "table" ? "csv" : births.length > 1 ? "jsonl" : "json"}`; a.textContent = `Save ${a.download}`;
      $("about").textContent = [`${(births.length - m.missed.length).toLocaleString("en-IN")} ${births.length === 1 ? "birth" : "births"}, ${size > 900 ? (size / 1024).toFixed(1) + " MB" : Math.max(1, Math.round(size)) + " KB"}, in ${(m.ms / 1000).toFixed(m.ms > 9950 ? 0 : 1)} seconds.`, ...note, ...(m.missed.length ? [`Left out: ${m.missed.slice(0, 5).join("; ")}${m.missed.length > 5 ? `; and ${m.missed.length - 5} more` : ""}.`] : [])].join(" ");
      $("sample").textContent = m.sample; $("given").hidden = false; $("given").scrollIntoView({ block: "nearest" });
    };
    worker.postMessage({ births, as: kind, only, settings: { ayanamsa: $<HTMLSelectElement>("ayan").value as "lahiri", node: $<HTMLSelectElement>("node").value as "mean" }, at: Date.now() } satisfies Want);
  };
  const one = (b: Birth | FiledBirth, name: string) => ({ name, place: b.place, year: b.year, month: b.month, day: b.day, hour: b.hour ?? 12, minute: b.minute ?? 0, lat: b.lat, lon: b.lon, zone: b.zone, ...("later" in b && b.later ? { later: true } : {}) });
  form.addEventListener("submit", async (e) => { e.preventDefault(); const b = await input.read(); if (!b) return; if (b.unknown) { $("me-error").textContent = "These figures need the time of birth."; return; } save("me", b); go([one(b, "")], `birth-${b.year}-${b.month}-${b.day}`, []); });
  const many = async (files: File[]) => {
    const all: Want["births"] = [], note: string[] = []; let bad = 0, none = 0;
    for (const f of files) { if (f.size > 3e7) { note.push(`${f.name} is too large.`); continue; } const r = readBirths(await f.text(), f.name); if (r.check && !note.includes(r.check)) note.push(r.check); for (const q of r.bad.slice(0, 3)) note.push(`${f.name}, line ${q.line}: ${q.why}.`); bad += r.bad.length; for (const b of r.births) if (b.hour === null) none++; else all.push(one(b, b.name)); }
    if (bad > 3) note.push(`${bad} lines were not read in all.`); if (none) note.push(`${none} had no time of birth and were left out.`);
    if (!all.length) return tell(["No births with a time were found.", ...note].join(" ")); go(all, "births", note);
  };
  const file = $<HTMLInputElement>("file"), drop = $("drop"); file.addEventListener("change", () => { const f = [...(file.files ?? [])]; file.value = ""; if (f.length) void many(f); });
  for (const k of ["dragover", "dragleave", "drop"] as const) drop.addEventListener(k, (e) => { e.preventDefault(); drop.classList.toggle("over", k === "dragover"); if (k === "drop") { const f = [...((e as DragEvent).dataTransfer?.files ?? [])]; if (f.length) void many(f); } });
}
