/** The month in the browser: the reader's own town, any month, and the whole year as a PDF made on their device. */
import { eph } from "./birth.ts";
import { sheet } from "./almanac.ts";
import { keeps, monthGrid, monthList } from "./month.ts";
import { ofMonth } from "./named.ts";
import { wireTown } from "./town.ts";
import { iso, num, today } from "../i18n/format.ts";
import type { Names } from "../i18n/feasts.ts";
import type { Town } from "../i18n/languages.ts";
import type { Words } from "../i18n/words.ts";
import type { Made } from "./almanac.worker.ts";

export function start() {
  const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T, { W, names, town, own } = JSON.parse($("words").textContent!) as { W: Words; names: Names; town: Town; own: string[] | null };
  let t = wireTown(town, (x) => { t = x; forget(); void draw(); }), turn = 0, worker: Worker | null = null;
  const asMonth = (s: string) => { const m = /^#?(\d{4})-(\d\d)$/.exec(s); return m && +m[1] > 1850 && +m[1] < 2149 && +m[2] > 0 && +m[2] < 13 ? { year: +m[1], month: +m[2] } : null; }, here = () => { const d = today(t); return { year: d.year, month: d.month }; };
  let at = asMonth(location.hash) ?? here();
  async function draw() {
    const my = ++turn;
    try {
      const s = await sheet(eph, t, at.year, at.month, W, names, keeps(own, t.place)); if (my !== turn) return;
      $("m-name").textContent = s.name; for (const e of document.querySelectorAll(".book-year")) e.textContent = s.year; $("m-year").textContent = s.year; $("m-lunar").textContent = s.lunar; $("m-grid").innerHTML = monthGrid(s, W, t.lat < 0, iso(today(t))); $("m-list").innerHTML = monthList(s, W); const sighted = document.getElementById("m-sighted"); if (sighted) sighted.hidden = !s.days.some((d) => d.feasts.some((f) => f.note)); $("m-error").textContent = ""; for (const e of document.querySelectorAll(".book-year")) e.textContent = s.year;
      const list = document.getElementById("m-named"); if (list) { const named = await ofMonth(eph, t, W, at.year, at.month); if (my === turn) list.innerHTML = named; }
    } catch (e) { if (my === turn) $("m-error").textContent = e instanceof Error ? e.message : String(e); }
  }
  const go = (by: number) => { const x = new Date(Date.UTC(at.year, at.month - 1 + by, 1)), to = asMonth(`${x.getUTCFullYear()}-${String(x.getUTCMonth() + 1).padStart(2, "0")}`); if (!to) return; if (to.year !== at.year) forget(); at = to; const h = here(), home = h.year === at.year && h.month === at.month; history.pushState(null, "", location.pathname + (home ? "" : `#${at.year}-${String(at.month).padStart(2, "0")}`)); void draw(); };
  $("month-back").addEventListener("click", () => go(-1)); $("month-next").addEventListener("click", () => go(1));
  for (const e of ["popstate", "hashchange"]) addEventListener(e, () => { const to = asMonth(location.hash) ?? here(); if (to.year !== at.year) forget(); at = to; void draw(); });
  // ---- The year as a PDF: the wall calendar, and the tables
  const books = [...document.querySelectorAll<HTMLElement>("[data-book]")].map((box) => {
    const part = <T extends HTMLElement>(c: string) => box.querySelector<T>("." + c)!, button = part<HTMLButtonElement>("make"), bar = part("bar"), done = part("done"), error = part("error"), book = box.dataset.book as "almanac" | "tables"; let url = "";
    const say = (share: number) => { bar.hidden = share <= 0; bar.style.setProperty("--at", `${Math.round(share * 100)}%`); bar.textContent = `${num(Math.round(share * 100), W)}%`; };
    /** A PDF made for another town or year is not this one's. */
    const drop = () => { done.hidden = true; if (url) URL.revokeObjectURL(url); url = ""; };
    button.addEventListener("click", () => {
      drop(); for (const b of books) b.button.disabled = true; say(0.01); const year = at.year, place = t.place, free = () => { for (const b of books) b.button.disabled = false; say(0); };
      worker ??= new Worker(new URL("./almanac.worker.ts", import.meta.url), { type: "module" });
      worker.onerror = () => { free(); error.textContent = "This browser could not make the PDF."; };
      worker.onmessage = ({ data: m }: MessageEvent<Made>) => {
        if ("share" in m) return say(m.share);
        free(); if ("error" in m) { error.textContent = m.error; return; }
        if (year !== at.year || place !== t.place) return;
        const title = ((book === "almanac" ? W.w.panchang : W.w.planet) ?? "Panchang").replace(/[^\p{L}\p{M}]/gu, ""), file = new File([m.pdf as BlobPart], `${title} ${year} ${place.split(",")[0]}.pdf`, { type: "application/pdf" }); url = URL.createObjectURL(file);
        const open = part<HTMLAnchorElement>("open"), keep = part<HTMLAnchorElement>("keep"), share = part<HTMLButtonElement>("share"); open.href = keep.href = url; keep.download = file.name; part("size").textContent = `PDF, ${num((m.pdf.length / 1048576).toFixed(1), W)} MB`;
        share.hidden = !navigator.canShare?.({ files: [file] }); share.onclick = () => void navigator.share({ files: [file], title: file.name }).catch(() => {}); done.hidden = false; error.textContent = "";
      };
      worker.postMessage({ book, town: t, year, W, names, own });
    });
    return { button, drop };
  });
  function forget() { for (const b of books) b.drop(); }
  const built = document.querySelector<HTMLElement>("[data-built]")!.dataset.built;
  if (t.lat !== town.lat || t.lon !== town.lon || built !== `${at.year}-${at.month}`) void draw(); else document.querySelector(`.month-grid a[href$="#${iso(today(t))}"]`)?.closest("td")?.classList.add("today");
}
