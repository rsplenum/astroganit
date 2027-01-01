/** The birth chart in the reader's language: drawing, planets, periods and the day of birth. Names and numbers only. */
import { GRAHAS, panchang, running, vimshottari, type Graha } from "@astroganit/engine";
import { clock, day, local as civil, num } from "../i18n/format.ts";
import type { Words } from "../i18n/words.ts";
import { cast, eph, recall, save, toHash, wire, type Birth, nativeTown } from "./birth.ts";
import { kundli, type Names, type Style } from "./draw.ts";
import { esc, local, monthOf } from "./today.ts";

/** Each region draws the same chart its own way. */
const STYLE: Record<string, Style> = { ta: "south", te: "south", kn: "south", ml: "south", bn: "east", as: "east", or: "east" };
export function start() {
  const w = JSON.parse(document.getElementById("words")!.textContent!) as Words, input = wire("me"), out = document.getElementById("out")!, last = recall("me"), L = (k: string, fallback: string) => esc(w.w[k] ?? fallback);
  let style = STYLE[w.lang] ?? "north";
  const cut = (s: string, n: number) => [...new Intl.Segmenter(w.lang, { granularity: "grapheme" }).segment(s)].slice(0, n).map((x) => x.segment).join("");
  const names: Names = { graha: (g) => esc(w.grahas[g]), tag: (g) => esc(w.short[g]), sign: (s) => esc(w.rashis[s]), cell: (s) => esc(cut(w.rashis[s], 4)), lagna: esc(cut(w.w.lagna ?? "Asc", 2)), num: (n) => num(n, w) };
  async function show(b: Birth) {
    const [{ chart: c }, native] = await Promise.all([cast(b), nativeTown(b)]), timed = !b.unknown, here = { zone: b.zone, lon: b.lon }, p = await panchang(eph, b, b.lat, b.lon, b.zone), now = Date.now();
    const each = <T,>(f: (g: Graha) => T) => Object.fromEntries(GRAHAS.map((g) => [g, f(g)])) as Record<Graha, T>, d = { asc: c.ascSign, signs: c.signs, deg: each((g) => c.p[g].deg), retro: each((g) => c.p[g].retro && g !== "Ra" && g !== "Ke") };
    const draw = () => kundli(d, style, esc(w.w.kundli ?? "Kundli"), { names, draw: true }), at = (ms: number) => { const x = civil(ms, here.zone, here.lon); return `${num(x.day, w)} ${esc(w.monthsShort[x.month - 1])} ${num(x.year, w)}`; };
    const deg = (x: number) => `${num(Math.floor(x), w)}° ${num(String(Math.floor((x % 1) * 60)).padStart(2, "0"), w)}′`, periods = vimshottari(c).filter((x) => x.end > c.ms && x.start < c.ms + 100 * 365.25 * 864e5), run = running(vimshottari(c), now);
    const limb = (k: "tithi" | "nakshatra" | "yoga" | "karana") => { const l = p?.[k].find((x) => c.ms >= x.start && c.ms < x.end) ?? p?.[k][0]; return l ? `<div class="limb"><dt>${L(k, k)}</dt><dd><b>${esc((k === "tithi" ? local.paksha(l.note!, w) + " " : "") + local[k](l, w))}</b></dd></div>` : ""; };
    out.innerHTML = `<h1 class="text-4xl!">${esc(day(b, w))}</h1><p class="text-xl font-semibold mt-1">${timed ? clock(c.ms, here, w) + ", " : ""}${native ? esc(native) : `<span lang="en">${esc(b.place.split(",")[0])}</span>`}</p>
      <p class="mt-4"><button type="button" class="btn-quiet" id="again">${L("dateOfBirth", "Change")} ↺</button></p>
      <div class="two items-start"><div><div id="main-chart" class="max-w-md">${draw()}</div><div class="flex gap-2 mt-4" role="group" aria-label="${L("kundli", "Chart")}">${(["north", "south", "east"] as Style[]).map((s) => `<button type="button" class="btn-quiet tiny" data-style="${s}" aria-pressed="${s === style}" aria-label="${s}"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="${{ north: "M2 2h36v36H2ZM2 2l36 36M38 2 2 38M20 2 38 20 20 38 2 20Z", south: "M2 2h36v36H2ZM11 2v36M29 2v36M2 11h36M2 29h36M20 2v9M20 29v9M2 20h9M29 20h9", east: "M2 2h36v36H2ZM14 2v36M26 2v36M2 14h36M2 26h36M2 2l12 12M38 2 26 14M2 38l12-12M38 38 26 26" }[s]}"/></svg></button>`).join("")}</div></div>
      <dl>${timed ? `<div class="limb"><dt>${L("lagna", "Lagna")}</dt><dd><b>${esc(w.rashis[c.ascSign])}</b><span class="when">${deg(c.asc % 30)}</span></dd></div>` : ""}<div class="limb"><dt>${L("rashi", "Rashi")}</dt><dd><b>${esc(w.rashis[c.signs.Mo])}</b></dd></div>${limb("nakshatra")}${limb("tithi")}${p ? `<div class="limb"><dt>${L("month", "Month")}</dt><dd><b>${esc(monthOf(p, w))}</b></dd></div>` : ""}${limb("yoga")}${limb("karana")}</dl></div>
      <div class="part overflow-x-auto"><table class="planets"><thead><tr><th>${L("planet", "Graha")}</th><th>${L("rashi", "Rashi")}</th><th>${L("degree", "°")}</th><th>${L("nakshatra", "Nakshatra")}</th>${timed ? `<th>${L("house", "#")}</th>` : ""}</tr></thead><tbody>${GRAHAS.map((g) => `<tr><th>${esc(w.grahas[g])}</th><td>${esc(w.rashis[c.signs[g]])}</td><td>${deg(c.p[g].deg)}</td><td>${esc(w.nakshatras[c.p[g].nak])} ${num(c.p[g].pada, w)}</td>${timed ? `<td>${num(c.p[g].house, w)}</td>` : ""}</tr>`).join("")}</tbody></table></div>
      ${timed ? `<section class="part hours"><h2>${L("dasha", "Dasha")}</h2><p class="text-xl font-semibold">${run.map((x) => esc(w.grahas[x.lord])).join(" – ")}</p><ul class="mt-2 max-w-lg">${periods.map((x) => `<li class="${now >= x.start && now < x.end ? "bg-haldi text-neel px-2 -mx-2 font-semibold" : ""}"><span class="grow">${esc(w.grahas[x.lord])}</span><span class="when">${at(Math.max(x.start, c.ms))} – ${at(x.end)}</span></li>`).join("")}</ul></section>` : ""}
      <p class="part" lang="en" dir="ltr"><a class="btn" href="/kundli#${esc(toHash(b))}">Full reading, in English</a></p>`;
    out.hidden = false; document.getElementById("ask")!.hidden = true; scrollTo(0, 0);
    out.querySelectorAll<HTMLElement>("[data-style]").forEach((x) => x.addEventListener("click", () => { style = x.dataset.style as Style; out.querySelectorAll("[data-style]").forEach((y) => y.setAttribute("aria-pressed", String(y === x))); document.getElementById("main-chart")!.innerHTML = draw(); }));
    document.getElementById("again")!.addEventListener("click", () => { out.hidden = true; document.getElementById("ask")!.hidden = false; });
  }
  if (last) { input.fill(last); void show(last).catch(() => {}); }
  document.querySelector("[data-birth=me]")!.addEventListener("submit", async (e) => {
    e.preventDefault(); const b = await input.read(); if (!b) return;
    save("me", b); try { await show(b); } catch (x) { document.getElementById("me-error")!.textContent = (x as Error).message; }
  });
}
