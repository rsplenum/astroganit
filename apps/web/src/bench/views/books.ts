import { running } from "@astroganit/engine";
import { bookOf, BOOKS, consult, everyRule, TOPICS, type BookRule, type Said } from "@astroganit/engine/books/index.ts";
import { moreOf } from "@astroganit/engine/books/more.ts";
import rarity from "@astroganit/engine/books/rarity.json";
import { esc, type Ctx, type View } from "../view.ts";
import { HELD } from "../../lib/held.ts";
const RARE = (rarity as unknown as { rules: Record<string, number> }).rules, SHOW = 60;
const TOPIC: Record<string, string> = { self: "Self", character: "Character", mind: "Mind", learning: "Learning", wealth: "Money", family: "Family", siblings: "Brothers and sisters", home: "Home and land", mother: "Mother", father: "Father", children: "Children", rivals: "Rivals and debts", health: "Health", marriage: "Marriage", fortune: "Fortune", work: "Work", fame: "Name", gains: "Gains", travel: "Travel", release: "Release", longevity: "Length of life" };
interface Book { sanskrit: string; chapters: { n: number | string; verses: { n: string; sa: string }[] }[] }
const books = new Map<string, Promise<Book | null>>(), lib = (id: string) => books.get(id) ?? (books.set(id, !HELD.has(id) ? Promise.resolve(null) : fetch(`/library/text/${id}.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null)), books.get(id)!);
const verse = async (r: BookRule) => { const b = await lib(bookOf(r)), at = r.at.split("."), v = at.pop(), ch = at.join("."); return b?.chapters.find((c) => String(c.n) === ch)?.verses.find((q) => q.n === v)?.sa ?? null; };
const rare = (p?: number) => (p === undefined ? "" : p <= 0 ? "under 1 in 10,000 births" : p > 0.15 ? `${Math.round(p * 10)} in 10 births` : `1 in ${Math.round(1 / p).toLocaleString("en-IN")} births`), title = (id: string) => (BOOKS as unknown as Record<string, string[]>)[id]?.[0] ?? id;
const said = (x: Ctx) => x.once("said", async () => ({ all: await consult(x.c, x.day ? moreOf(x.eph, x.c, x.day, x.offset) : {}), rules: (await everyRule()).length }));
export const VIEW: View = {
  id: "books", name: "What the old books say", about: "", group: "Reading", size: "l", moves: true,
  options: [
    { id: "topic", name: "Matter", of: [["", "Every matter"], ...TOPICS.map((t) => [t, TOPIC[t]] as [string, string])] }, { id: "book", name: "Book", of: [["", "Every book"], ...Object.entries(BOOKS).map(([k, v]) => [k, v[0]] as [string, string])] },
    { id: "sort", name: "Order", of: [["rare", "Rarest first"], ["book", "By book and verse"]] }, { id: "kind", name: "Kind", of: [["", "All kinds"], ["yoga", "Combinations"], ["house", "Planets in houses"], ["lord", "Lords in houses"], ["sign", "Planets in signs"], ["period", "Periods"], ["pair", "Planets together"]] },
  ],
  async draw(x, o) {
    if (x.who.birth.unknown) return `<p class="soft">Most of these verses count from the ascendant, which needs a time of birth.</p>`;
    const got = await said(x), rules = got.rules, now = running(x.maha, x.now, 3).map((p) => p.lord), all = got.all.filter((s) => !s.rule.lords || s.rule.lords.every((g, i) => g === now[i])), grave = o.grave === "1", fit = all.filter((s) => (grave || !s.rule.grave) && (!o.topic || s.rule.topics.includes(o.topic as never)) && (!o.book || bookOf(s.rule) === o.book) && (!o.kind || s.rule.kind === o.kind)), left = all.filter((s) => s.rule.grave).length;
    const list = o.sort === "book" ? fit : [...fit].sort((a, b) => (RARE[a.rule.id] ?? 1) - (RARE[b.rule.id] ?? 1)), most = Number(o.most ?? SHOW), good = fit.filter((s) => s.rule.tone === "good").length, hard = fit.filter((s) => s.rule.tone === "hard").length;
    const one = async (s: Said) => { const sa = await verse(s.rule); return `<li class="${s.rule.tone}"><p class="says">${s.rule.name ? `<b>${esc(s.rule.name)}.</b> ` : ""}${esc(s.rule.says)}</p><p class="why">${s.reason.because.map(esc).join("; ")}</p><p class="from">${/^(raman|practice)/.test(s.rule.at) ? "Common practice" : `${esc(title(bookOf(s.rule)))} ${esc(s.rule.at)}`}${RARE[s.rule.id] !== undefined ? `, ${rare(RARE[s.rule.id])}` : ""}${sa ? ` <button type="button" class="link" aria-expanded="false" data-v>verse</button>` : ""}</p>${sa ? `<p class="sa" lang="sa" hidden>${esc(sa)} ॥</p>` : ""}</li>`; };
    return `<p class="soft">${all.length} of ${rules.toLocaleString("en-IN")} statements in the books hold for this birth. ${fit.length !== all.length ? `${fit.length} shown by your choice: ` : ""}${good} speak well, ${hard} speak hard.</p>${left ? `<label class="tick cap"><input type="checkbox" data-grave${grave ? " checked" : ""}><span>Show the ${left} that speak of death, illness and disgrace</span></label>` : ""}<ul class="verses scroll">${(await Promise.all(list.slice(0, most).map(one))).join("")}</ul>${list.length > most ? `<button type="button" class="btn-quiet tiny" data-more>Show ${Math.min(200, list.length - most)} more of ${list.length - most}</button>` : ""}`;
  },
  wire(el, _x, o, set) {
    el.querySelector("[data-grave]")?.addEventListener("change", (e) => set({ grave: (e.target as HTMLInputElement).checked ? "1" : "" })); el.querySelector("[data-more]")?.addEventListener("click", () => set({ most: String(Number(o.most ?? SHOW) + 200) }));
    el.querySelectorAll<HTMLElement>("[data-v]").forEach((b) => b.addEventListener("click", () => { const p = b.closest("li")!.querySelector<HTMLElement>(".sa")!; p.hidden = !p.hidden; b.setAttribute("aria-expanded", String(!p.hidden)); }));
  },
};
