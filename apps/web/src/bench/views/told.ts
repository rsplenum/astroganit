import { running, subPeriods, timed, type Graha } from "@astroganit/engine";
import { bookOf, BOOKS, consult, during, everyRule, type Said } from "@astroganit/engine/books/index.ts";
import { moreOf } from "@astroganit/engine/books/more.ts";
import { esc, HUE, type Ctx, type View } from "../view.ts";

const said = (x: Ctx) => x.once("said", async () => ({ all: await consult(x.c, x.day ? moreOf(x.eph, x.c, x.day, x.offset) : {}), rules: (await everyRule()).length }));
const from = (s: Said) => `${(BOOKS as unknown as Record<string, string[]>)[bookOf(s.rule)]?.[0] ?? ""} ${s.rule.at}`;
const unique = (l: Said[]) => { const seen = new Set<string>(); return l.filter((s) => !seen.has(s.rule.says) && seen.add(s.rule.says)); };
export const VIEW: View = {
  id: "told", name: "Periods in the books", about: "", group: "Time", size: "l", moves: true,
  options: [{ id: "span", name: "Show", of: [["", "The period at the needle"], ["next", "And the nine after it"]] }],
  async draw(x, o) {
    if (!timed(x.c) || x.who.birth.unknown) return `<p class="soft">Periods need a time of birth.</p>`;
    const r = running(x.maha, x.now, 3); if (!r.length) return `<p class="soft">The needle stands outside the 120 years.</p>`;
    const grave = o.grave === "1", all = (await said(x)).all.filter((s) => grave || !s.rule.grave), name = (g: Graha) => esc(x.L.graha[g]), chain = r.map((p) => p.lord);
    const li = (s: Said) => `<li class="${s.rule.tone}"><p class="says">${esc(s.rule.says.charAt(0).toUpperCase() + s.rule.says.slice(1))}</p><p class="why">${s.reason.because.map(esc).join("; ")}</p><p class="from">${esc(from(s))}</p></li>`;
    const block = (title: string, when: string, l: Said[], lords: Graha[]) => { const u = unique(l), g = u.filter((s) => s.rule.tone !== "hard"), h = u.filter((s) => s.rule.tone === "hard"); return `<section class="told"><h4>${lords.map((q) => `<i style="background:${HUE[q]}"></i>`).join("")}${title}<small>${when}</small></h4>${u.length ? `<div class="two even"><ul class="verses one">${g.map(li).join("") || `<li class="soft">Nothing good is said.</li>`}</ul><ul class="verses one">${h.map(li).join("") || `<li class="soft">Nothing hard is said.</li>`}</ul></div>` : `<p class="soft">None of these books has a line that fits.</p>`}</section>`; };
    const when = (p: { start: number; end: number }) => `${x.date(p.start)} to ${x.date(p.end)}`;
    let html = [1, 2, 3].filter((k) => r[k - 1]).map((k) => block(k === 1 ? `${name(chain[0])}, the great period` : chain.slice(0, k).map(name).join(", "), when(r[k - 1]), during(all, chain, k as 1), chain.slice(0, k))).join("");
    if (o.span === "next") { const i = x.maha.indexOf(r[0]), next = x.maha.slice(i, i + 2).flatMap((m) => subPeriods(m).map((p) => ({ m, p }))).filter(({ p }) => p.start >= r[1].end - 1000).slice(0, 9); html += next.map(({ m, p }) => block(`${name(m.lord)}, ${name(p.lord)}`, when(p), during(all, [m.lord, p.lord], 2), [m.lord, p.lord])).join(""); }
    const left = (await said(x)).all.filter((s) => s.rule.kind === "period" && s.rule.grave).length;
    return `${html}${left ? `<label class="tick cap"><input type="checkbox" data-grave${grave ? " checked" : ""}><span>Also show lines on death, illness and disgrace, in every period</span></label>` : ""}`;
  },
  wire(el, _x, _o, set) { el.querySelector("[data-grave]")?.addEventListener("change", (e) => set({ grave: (e.target as HTMLInputElement).checked ? "1" : "" })); },
};
