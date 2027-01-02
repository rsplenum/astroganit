import { GRAHAS, type Graha } from "@astroganit/engine";
import { meets, plain, readRule, rows, sentence, wireRows, type Plain, type Rule } from "../terms.ts";
import { packed } from "../births.ts";
import { esc, type View } from "../view.ts";
const OLD: [string, Rule][] = [
  ["Gajakesari", { join: "all", terms: [{ who: "Ju", does: "house", what: ["1", "4", "7", "10"], from: "Mo" }] }],
  ["Hamsa", { join: "all", terms: [{ who: "Ju", does: "house", what: ["1", "4", "7", "10"], from: "As" }, { who: "Ju", does: "state", what: ["high"], from: "As" }] }],
  ["Lords of 9 and 10 together", { join: "all", terms: [{ who: "L9", does: "with", what: ["L10"], from: "As" }] }],
  ["Lord of 7 in 6, 8 or 12", { join: "all", terms: [{ who: "L7", does: "house", what: ["6", "8", "12"], from: "As" }] }],
];
/** How many of the twenty thousand a rule holds for. One moving view is used for all, so nothing is made in the loop. */
async function among(r: Rule): Promise<[number, number]> {
  const d = await packed(), n = d.length / 11, lon = {} as Record<Graha, number>; let at = 0, hit = 0;
  const b: Plain = { asc: 0, lon, back: (g) => !!(d[at + 10] & (1 << GRAHAS.indexOf(g))) };
  for (let i = 0; i < n; i++) { at = i * 11; b.asc = (d[at] / 65536) * 360; for (let j = 0; j < 9; j++) lon[GRAHAS[j]] = (d[at + 1 + j] / 65536) * 360; if (meets(b, r)) hit++; }
  return [hit, n];
}
export const VIEW: View = {
  id: "yoga", name: "Make your own yoga", about: "", group: "Finding", size: "m",
  async draw(x, o) {
    const r = readRule(o.rule), here = meets(plain(x.c), r), [hit, n] = await among(r), kept = [] as typeof x.others;
    for (const k of x.others) { const y = await x.once(`open:${k.id}`, () => x.open(k)); if (meets(plain(y.c), r)) kept.push(k); }
    const rare = hit === 0 ? `in none of ${n.toLocaleString("en-IN")} births` : hit / n > 0.15 ? `in ${Math.round((hit / n) * 100)} of 100 births` : `in 1 of ${Math.round(n / hit).toLocaleString("en-IN")} births`;
    return `${rows(x, r, false)}<div class="verdict ${here ? "yes" : ""}"><p><b>${here ? "Holds" : "Does not hold"} for ${esc(x.who.name)}</b></p><p class="big">${rare}</p><div class="dots" aria-hidden="true">${Array.from({ length: 100 }, (_, i) => `<i${i < Math.round((hit / n) * 100) ? ' class="f"' : ""}></i>`).join("")}</div>${x.others.length ? `<p>${kept.length ? `Also holds for ${kept.length === x.others.length ? "all" : kept.length} of the ${x.others.length === 1 ? "one other birth" : `${x.others.length} other births`} you keep: ${kept.map((k) => `<button type="button" class="link" data-show="${esc(k.id)}">${esc(k.name)}</button>`).join(", ")}` : `${x.others.length === 1 ? `Nor for ${esc(x.others[0].name)}` : `For none of the other ${x.others.length} births you keep`}.`}</p>` : ""}</div><p class="soft cap">${esc(sentence(x, r, false)).replace(/^./, (c) => c.toUpperCase())}. Counted in ${n.toLocaleString("en-IN")} random births of 1940 to 2020.</p><p class="cap">Start from ${OLD.map(([k], i) => `<button type="button" class="link" data-old="${i}">${esc(k)}</button>`).join(", ")}</p>`;
  },
  wire(el, x, o, set) { el.querySelectorAll<HTMLElement>("[data-show]").forEach((b) => b.addEventListener("click", () => x.show(b.dataset.show!))); wireRows(el, readRule(o.rule), (r) => set({ rule: JSON.stringify(r) })); el.querySelectorAll<HTMLElement>("[data-old]").forEach((b) => b.addEventListener("click", () => set({ rule: JSON.stringify(OLD[+b.dataset.old!][1]) }))); },
};
