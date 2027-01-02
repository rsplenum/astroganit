/** The page that makes the report. */
import type { Graha } from "@astroganit/engine";
import type { Words } from "../i18n/words.ts";
import { fromHash, nativeTown, recall, save, toHash, when, wire, wirePlace, type Birth, type Place } from "./birth.ts";
import { headed, mine } from "./letterhead.ts";
import { spend } from "./pass.ts";
import { myTown } from "./town.ts";
import type { Ask, Told } from "./press.worker.ts";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
export function start() {
  const all = JSON.parse($("words").textContent!) as Record<string, Pick<Words, "lang" | "digits" | "grahas" | "short" | "rashis" | "nakshatras">>, input = wire("me"), form = document.querySelector<HTMLFormElement>("[data-birth=me]")!, bar = $("bar"), said = $("said"), done = $("done");
  const you = wire("you"), pair = location.hash === "#two", last = pair ? recall("a") : fromHash(location.hash) ?? recall("me"), mate = recall("b"); if (last) input.fill(last); if (mate) you.fill(mate);
  if (pair) document.querySelector<HTMLInputElement>("[name=size][value=two]")!.checked = true;
  if (location.hash === "#patrika") document.querySelector<HTMLInputElement>("[name=size][value=patra]")!.checked = true;
  const tongue = $<HTMLSelectElement>("names"), figures = () => { const d = all[tongue.value]?.digits; $("own-figures").textContent = [...(d ?? "०१२३")].slice(1, 4).join(" "); };
  const picked = (n: string) => document.querySelector<HTMLInputElement>(`[name=${n}]:checked`)!.value, parts = () => { $("pick").hidden = picked("size") !== "some"; $("second").hidden = picked("size") !== "two"; const patra = picked("size") === "patra"; $("patra").hidden = !patra;
    for (const o of tongue.options) o.disabled = patra && o.dataset.patra === undefined; if (patra && tongue.selectedOptions[0].disabled) tongue.value = "hi";
    $("names-say").textContent = patra ? "Written in" : "Planets, signs and stars written in"; figures(); };
  document.querySelectorAll("[name=size]").forEach((i) => i.addEventListener("change", parts)); parts(); tongue.addEventListener("change", figures);
  // A town chosen on the panchang page is where this reader lives.
  const nowhere = { place: "", lat: 0, lon: 0, zone: "UTC" }, lives = $<HTMLInputElement>("home-place"); let home: Place | null = myTown(nowhere); if (home === nowhere) home = null; else lives.value = home.place;
  wirePlace("home", (p) => (home = p)); lives.addEventListener("input", () => (home = null));
  const own = mine(), line = $("headed"); if (headed(own)) { line.querySelector("label")!.hidden = false; line.querySelector("span")!.textContent = `On the letterhead of ${own.name.trim()}.`; line.querySelector("a")!.textContent = "Change it"; }
  let worker: Worker | null = null, url = "";
  const say = (t: string, share = 0) => { said.textContent = t; bar.hidden = !t; bar.style.setProperty("--at", `${Math.round(share * 100)}%`); };
  form.addEventListener("submit", async (e) => {
    e.preventDefault(); const b: Birth | null = await input.read(); if (!b) return;
    if (b.unknown) { $("me-error").textContent = "The full report needs the time of birth. Without one, the chart page reads what can be read from the day."; return; }
    const two = picked("size") === "two", m = two ? await you.read() : null; const mateBirth = m; if (two && !m) { $("second").scrollIntoView({ block: "center" }); return; }
    if (m?.unknown) { $("you-error").textContent = "The report for two needs the time of birth of both. The match page can work from the day alone."; $("second").scrollIntoView({ block: "center" }); return; }
    save("me", b); if (m) save("b", m); history.replaceState(null, "", "#" + toHash(b));
    const some = [...document.querySelectorAll<HTMLInputElement>("#pick input:checked")].map((i) => i.value);
    if (picked("size") === "some" && !some.length) { say("Tick at least one part."); return; }
    const patra = picked("size") === "patra", lang = tongue.value, w = all[lang], name = $<HTMLInputElement>("name").value.trim().slice(0, 60), head = $<HTMLInputElement>("on-mine").checked ? headed(mine()) : null;
    const person = (b: Birth, name: string) => ({ ...(name ? { name } : {}), year: b.year, month: b.month, day: b.day, hour: b.hour, minute: b.minute, later: b.later, place: b.place, lat: b.lat, lon: b.lon, zone: b.zone }), name2 = $<HTMLInputElement>("name2").value.trim().slice(0, 60);
    const ask: Ask = { who: person(b, name), settings: { ayanamsa: $<HTMLSelectElement>("ayan").value as "lahiri", node: $<HTMLSelectElement>("node").value as "mean" },
      pick: { style: picked("style") as "north", parts: picked("size") === "some" ? some : two ? "full" : (picked("size") as "full"), ...(patra ? { words: $<HTMLTextAreaElement>("lekha").value.trim(), figures: picked("figures") as "own" } : {}), ...(m ? { with: { who: person(m, name2), first: picked("role") === "bride" ? ("groom" as const) : ("bride" as const) } } : {}), now: Date.now(), ...(home ? { home: { place: home.place, lat: home.lat, lon: home.lon, zone: home.zone } } : {}), grave: $<HTMLInputElement>("grave").checked, invocation: $<HTMLInputElement>("verse").checked, ...(head ? { from: head.from } : {}) }, ...(head ? { pictures: head.pictures } : {}),
      names: { lang, digits: null, graha: w.grahas, tag: w.short as Record<Graha, string>, rashi: w.rashis, nak: w.nakshatras, w: { lagna: "Ascendant" } } };
    if (patra) {
      const [r, town] = await Promise.all([fetch(`/words/${lang}.json`).catch(() => null), nativeTown(b, lang).catch(() => null)]); if (!r?.ok) { say("The words for this language did not load. Check your connection and try again."); return; }
      ask.names = await r.json(); if (town) ask.who.place = town;
    }
    const button = form.querySelector("button")!; button.disabled = true; done.hidden = true; say("Fetching the typesetter, once", 0.02);
    worker ??= new Worker(new URL("./press.worker.ts", import.meta.url), { type: "module" });
    worker.onerror = () => { button.disabled = false; say("This browser could not run the typesetter. A newer one will."); };
    worker.onmessage = async ({ data: m }: MessageEvent<Told>) => {
      if ("step" in m) return say(m.step, 0.05 + (0.85 * m.done) / m.of);
      if ("pdf" in m && head) { const why = await spend(toHash(b) + (two && mateBirth ? "&" + toHash(mateBirth) : "")).catch(() => "The count could not be reached. Check your connection and try again."); if (why) { button.disabled = false; return say(why); } }
      button.disabled = false;
      if ("error" in m) return say(m.error); if ("look" in m) return;
      const file = new File([m.pdf as BlobPart], `${((two ? [name, name2].filter(Boolean).join(" and ") || "two charts" : name) || "birth chart").replace(/[^\p{L}\p{N} ]/gu, "")} ${when(b)}.pdf`, { type: "application/pdf" }), pages = (new TextDecoder("latin1").decode(m.pdf).match(/\/Type\s*\/Page[^s]/g) ?? []).length;
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(file); say(""); done.hidden = false; done.dataset.pages = String(pages);
      $("size-said").textContent = `${pages ? pages + " pages, " : ""}${(m.pdf.length / 1048576).toFixed(1)} MB`;
      const open = $<HTMLAnchorElement>("open"), keep = $<HTMLAnchorElement>("keep"), share = $<HTMLButtonElement>("share"); open.href = keep.href = url; keep.download = file.name;
      share.hidden = !navigator.canShare?.({ files: [file] }); share.onclick = () => void navigator.share({ files: [file], title: file.name }).catch(() => {});
      done.scrollIntoView({ block: "nearest" }); $("open").focus({ preventScroll: true });
    };
    worker.postMessage(ask);
  });
}
