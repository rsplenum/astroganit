import { cut } from "../../../../../packages/words/cut.ts";
import { divisionChart } from "@astroganit/engine/deep/divisions.ts";
import { GRAHAS } from "@astroganit/engine";
import { kundli } from "../../lib/draw.ts";
import { words } from "./chart.ts";
import { esc, type View } from "../view.ts";
const SIXTEEN = [1, 2, 3, 4, 7, 9, 10, 12, 16, 20, 24, 27, 30, 40, 45, 60];
export const VIEW: View = {
  id: "divisions", name: "All divisions", about: "", group: "The chart", size: "l",
  options: [{ id: "as", name: "Show as", of: [["grid", "Table of signs"], ["charts", "Sixteen charts"]] }],
  draw(x, o) {
    if (x.who.birth.unknown) return `<p class="soft">The time of birth is not known, so the finer charts cannot be drawn.</p>`;
    const all = x.once("sixteen", () => SIXTEEN.map((n) => divisionChart(x.c, n, { times: false })));
    if (o.as === "charts") return `<div class="sixteen">${all.map((d) => `<figure>${kundli({ asc: d.ascSign, signs: d.signs }, x.style, d.name, { names: words(x) })}<figcaption><b>D${d.n} ${esc(d.name)}</b><br>${esc(d.about)}</figcaption></figure>`).join("")}</div>`;
    return `<div class="scroll"><table class="fig heat"><thead><tr><th></th>${all.map((d) => `<th scope="col" title="${esc(d.name)}: ${esc(d.about)}">D${d.n}</th>`).join("")}</tr></thead><tbody><tr><th scope="row">Asc</th>${all.map((d) => `<td>${esc(cut(x.L.rashi[d.ascSign]))}</td>`).join("")}</tr>${GRAHAS.map((g) => `<tr><th scope="row">${esc(x.L.graha[g])}</th>${all.map((d) => { const p = d.points.find((q) => q.id === g)!; return `<td class="dig ${p.dignity}" title="${esc(x.L.rashi[p.sign])}, house ${p.house}, ${p.dignity!.replace("-", " ")}${p.vargottama && d.n > 1 ? ", same sign as at birth" : ""}">${esc(cut(x.L.rashi[p.sign]))}${p.vargottama && d.n > 1 ? "<sup>=</sup>" : ""}</td>`; }).join("")}</tr>`).join("")}</tbody></table></div><p class="key"><span class="dig exalted">exalted</span><span class="dig moolatrikona">root sign</span><span class="dig own">own</span><span class="dig great-friend">great friend</span><span class="dig friend">friend</span><span class="dig neutral">neutral</span><span class="dig enemy">enemy</span><span class="dig great-enemy">great enemy</span><span class="dig debilitated">fallen</span><span><sup>=</sup> the sign it had at birth</span></p>`;
  },
};
