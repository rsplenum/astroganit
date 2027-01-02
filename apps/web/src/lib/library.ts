/** The library in the browser: letters of the reader's choice, the reader's own chart held against a chapter, and a search over every verse. */
import { carry } from "../../../../packages/words/sanskrit.ts";
import { plain, roman } from "../../../../packages/words/roman.ts";
import { cast, eph, esc, recall, when } from "./birth.ts";

const KEY = "ag.letters", $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
export function read() {
  const pick = $<HTMLSelectElement>("letters"), all = document.querySelectorAll<HTMLElement>("[data-sa]");
  const set = (l: string) => all.forEach((e) => { const s = e.dataset.sa!; e.textContent = l === "sa" ? s : l === "en" ? roman(s) : (carry(s, l, false, true) ?? s); e.lang = l === "en" ? "sa-Latn" : l === "sa" ? "sa" : "sa-" + l; e.toggleAttribute("data-roman", l === "en"); });
  let last = "sa"; try { last = localStorage.getItem(KEY) ?? "sa"; } catch {}
  if (![...pick.options].some((o) => o.value === last)) last = "sa";
  pick.value = last; if (last !== "sa") set(last);
  pick.addEventListener("change", () => { set(pick.value); try { localStorage.setItem(KEY, pick.value); } catch {} });
  const b = $("hold"), said = $("held"), page = document.querySelector<HTMLElement>(".verses")!;
  b?.addEventListener("click", async () => {
    if (page.dataset.done) { page.classList.toggle("only"); b.textContent = page.classList.contains("only") ? "Show every verse" : "Only what holds"; return; }
    const me = recall("me"); if (!me) { said.innerHTML = `Give your birth once on the <a href="/kundli">birth chart page</a>, then come back.`; return; }
    if (me.unknown) { said.textContent = "These verses count from the rising sign, so they need a time of birth."; return; }
    b.setAttribute("disabled", ""); said.textContent = "Reading";
    try {
      const [{ consult }, { moreOf }, { dayFacts }, { chart, time }] = await Promise.all([import("@astroganit/engine/books/index.ts"), import("@astroganit/engine/books/more.ts"), import("@astroganit/engine"), cast(me)]);
      const why = new Map((await consult(chart, moreOf(eph, chart, dayFacts(eph, chart, time.offsetSeconds), time.offsetSeconds))).map((s) => [s.rule.id, s.reason.because.join("; ")])); let n = 0;
      page.querySelectorAll<HTMLElement>("[data-ids]").forEach((e) => { const id = e.dataset.ids!.split(" ").find((i) => why.has(i)); if (!id) return; n++; e.classList.add("here"); e.closest(".verse")!.classList.add("holds"); const d = e.closest("details"); if (d) d.open = true; const p = e.querySelector(".eg") ?? e.appendChild(document.createElement("p")); p.className = "eg because"; p.textContent = `Holds for you: ${why.get(id)}.`; });
      said.textContent = n ? `${n} ${n === 1 ? "statement holds" : "statements hold"} for the birth of ${when(me)}.` : `None of these holds for the birth of ${when(me)}.`;
      if (n) { page.dataset.done = "1"; b.textContent = "Only what holds"; page.querySelector(".holds")?.scrollIntoView({ behavior: "smooth", block: "center" }); }
    } catch { said.textContent = "That did not load. Check your connection and try again."; }
    b.removeAttribute("disabled");
  });
}

interface Book { id: string; title: string; chapters: { n: number; verses: { n: string; sa: string; mean?: { hi: string; en: string } }[] }[] }
/** A word typed in any of the scripts that share one plan, back in Devanagari. */
const back = (q: string) => [...q.normalize("NFC")].map((c) => { const x = c.codePointAt(0)!; return x >= 0x980 && x < 0xd80 ? String.fromCodePoint(0x900 + (x & 0x7f)) : c; }).join("");
export function find() {
  const form = $<HTMLFormElement>("find"), q = $<HTMLInputElement>("q"), out = $("found"); let said: Promise<[string, number, string, string][]> | null = null, texts: Promise<Book[]> | null = null;
  const ids = [...document.querySelectorAll<HTMLAnchorElement>("#bundles a")].map((a) => a.pathname.split("/").pop()!), name: Record<string, string> = Object.fromEntries([...document.querySelectorAll<HTMLAnchorElement>("#bundles a")].map((a) => [a.pathname.split("/").pop()!, a.querySelector("b")!.textContent ?? ""]));
  const json = async (u: string) => { const r = await fetch(u); if (!r.ok) throw 0; return r.json(); };
  const run = async () => {
    const t = q.value.trim(); if (t.length < 2) { out.hidden = true; $("bundles").hidden = false; return; }
    out.hidden = false; $("bundles").hidden = true; out.innerHTML = `<p class="text-soft">Reading the books</p>`; history.replaceState(null, "", "#" + encodeURIComponent(t));
    try {
      const means: [string, number, string, string][] = await (said ??= json("/library/find.json")), books: Book[] = await (texts ??= Promise.all(ids.map((i) => json(`/library/text/${i}.json`)))), latin = /^[\p{Script=Latin}\s'’-]+$/u.test(t), w = t.toLowerCase(), p = plain(t), d = back(t).replace(/\s+/g, "");
      const byMeaning = new Map(means.filter((m) => m[3].toLowerCase().includes(w)).map((m) => [`${m[0]}.${m[1]}.${m[2]}`, m[3]])), all = new Map(means.map((m) => [`${m[0]}.${m[1]}.${m[2]}`, m[3]])), hits: { b: string; c: number; n: string; sa: string; en: string; hi: string; told: boolean }[] = [], hindi = t.normalize("NFC");
      for (const b of books) for (const c of b.chapters) for (const v of c.verses) { const k = `${b.id}.${c.n}.${v.n}`, told = byMeaning.has(k) || !!v.mean && (latin ? v.mean.en.toLowerCase().includes(w) : v.mean.hi.includes(hindi)); if (told || (latin ? p.length > 2 && plain(roman(v.sa)).includes(p) : back(v.sa).replace(/\s+/g, "").includes(d))) hits.push({ b: b.id, c: c.n, n: v.n, sa: v.sa, en: v.mean?.en ?? all.get(k) ?? "", hi: v.mean?.hi ?? "", told }); }
      hits.sort((a, b) => +b.told - +a.told);
      out.innerHTML = `<h2 class="text-2xl! mb-3">${hits.length ? `${hits.length.toLocaleString("en-IN")} ${hits.length === 1 ? "verse" : "verses"} for “${esc(t)}”` : `Nothing found for “${esc(t)}”`}</h2>${hits.length ? "" : "<p>Try the word without its ending, or in English.</p>"}<ol class="hits">${hits.slice(0, 80).map((h) => `<li><a href="/library/${h.b}/${h.c}#v${h.n}">${esc(name[h.b])} ${h.c}.${h.n}</a><p lang="sa">${esc(h.sa)}</p>${h.hi ? `<p lang="hi" class="text-soft">${esc(h.hi)}</p>` : ""}${h.en ? `<p class="text-soft">${esc(h.en.length > 260 ? h.en.slice(0, 260).replace(/\s\S*$/, "") + " …" : h.en)}</p>` : ""}</li>`).join("")}</ol>${hits.length > 80 ? `<p class="text-soft mt-4">The first 80 are shown.</p>` : ""}`;
    } catch { said = texts = null; out.innerHTML = `<p class="error">The books did not load. Check your connection and try again.</p>`; }
  };
  form.addEventListener("submit", (e) => { e.preventDefault(); void run(); }); q.addEventListener("search", () => { if (!q.value) void run(); });
  if (location.hash.length > 1) { try { q.value = decodeURIComponent(location.hash.slice(1)).slice(0, 60); void run(); } catch {} }
}
