import { ask } from "@astroganit/engine/deep/search.ts";
import { readRule, rows, sentence, toQuery, wireRows, type Rule } from "../terms.ts";
import { esc, type View } from "../view.ts";
const Y = 365.25 * 864e5, FIRST: Rule = { join: "all", terms: [{ who: "Ju", does: "house", what: ["7"], from: "Mo" }] };
const OLD: [string, Rule][] = [
  ["Jupiter over my Moon", { join: "all", terms: [{ who: "Ju", does: "with", what: ["Mo"], from: "Mo" }] }],
  ["Saturn leaves my Moon alone and Jupiter is in the 11th", { join: "all", terms: [{ who: "Ju", does: "house", what: ["11"], from: "Mo" }, { who: "Sa", does: "house", what: ["12", "1", "2", "4", "8"], from: "Mo", not: true }] }],
  ["Jupiter and Saturn both look at my Venus", { join: "all", terms: [{ who: "Ju", does: "sees", what: ["Ve"], from: "As" }, { who: "Sa", does: "sees", what: ["Ve"], from: "As" }] }],
  ["Mercury going backward in my 10th", { join: "all", terms: [{ who: "Me", does: "state", what: ["back"], from: "As" }, { who: "Me", does: "house", what: ["10"], from: "As" }] }],
];
const span = (ms: number) => { const d = ms / 864e5; return d > 400 ? `${(d / 365.25).toFixed(1)} years` : d > 60 ? `${Math.round(d / 30.4)} months` : d > 2 ? `${Math.round(d)} days` : `${Math.round(d * 24)} hours`; };
export const VIEW: View = {
  id: "ask", name: "Ask the sky", about: "", group: "Finding", size: "m", moves: false,
  options: [{ id: "span", name: "Years", of: [["30", "30 years from the needle"], ["100", "The whole life"], ["3", "3 years from the needle"]] }],
  async draw(x, o) {
    const r = readRule(o.rule, FIRST), y = Number(o.span ?? 30), from = y === 100 ? x.c.ms : x.now, to = Math.min(from + y * Y, x.c.ms + 120 * Y), t = performance.now(), found = r.terms.some((k) => k.what.length) ? await ask(x.eph, toQuery(r, x.c), { from, to }, { chart: x.c }) : [], took = performance.now() - t, sum = found.reduce((s, f) => s + f.end - f.start, 0);
    return `${rows(x, r, true)}<div class="verdict"><p class="big">${found.length ? `${found.length} ${found.length === 1 ? "time" : "times"}` : "Never"}</p><p>${found.length ? `between ${x.my(from)} and ${x.my(to)}, ${((sum / (to - from)) * 100).toFixed(sum / (to - from) < 0.1 ? 1 : 0)}% of it` : `between ${x.my(from)} and ${x.my(to)}`}</p><div class="strip">${found.slice(0, 400).map((f) => `<i data-css="left:${((f.start - from) / (to - from)) * 100}%;width:${Math.max(0.25, ((f.end - f.start) / (to - from)) * 100)}%"></i>`).join("")}</div></div><ol class="found scroll">${found.slice(0, 300).map((f) => `<li><button type="button" data-go="${(f.start + f.end) / 2}"><span><b>${x.date(f.start)}</b> to <b>${x.date(f.end)}</b></span><span>${span(f.end - f.start)}${f.cut ? ", cut by the years asked" : ""}</span></button></li>`).join("")}</ol><p class="soft cap">When ${esc(sentence(x, r, true))}. Searched in ${Math.round(took)} ms, to the minute.</p><p class="cap">Try ${OLD.map(([k], i) => `<button type="button" class="link" data-old="${i}">${esc(k)}</button>`).join(", ")}</p>`;
  },
  wire(el, x, o, set) { wireRows(el, readRule(o.rule, FIRST), (r) => set({ rule: JSON.stringify(r) })); el.querySelectorAll<HTMLElement>("[data-old]").forEach((b) => b.addEventListener("click", () => set({ rule: JSON.stringify(OLD[+b.dataset.old!][1]) }))); el.querySelectorAll<HTMLElement>("[data-go]").forEach((b) => b.addEventListener("click", () => x.go(Number(b.dataset.go)))); },
};
