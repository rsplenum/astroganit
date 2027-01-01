import { divisionChart, divisions } from "@astroganit/engine/deep/divisions.ts";
import { GRAHAS, grahaLon, jdFromMs, signOf, type Graha } from "@astroganit/engine";
import { kundli, type Names } from "../../lib/draw.ts";
import { esc, HUE, type Ctx, type View } from "../view.ts";

const cut = (s: string, n: number, lang: string) => [...new Intl.Segmenter(lang, { granularity: "grapheme" }).segment(s)].slice(0, n).map((x) => x.segment).join("");
export const words = (x: Ctx): Names | undefined => (x.L.lang === "en" ? undefined : { graha: (g) => esc(x.L.graha[g]), tag: (g) => esc(x.L.short[g]), sign: (s) => esc(x.L.rashi[s]), cell: (s) => esc(cut(x.L.rashi[s], 4, x.L.lang)), lagna: "·", num: String });

/** The sky at the needle as a ring of marks outside the chart: each planet stands beside the sign it is passing through. */
function around(x: Ctx, asc: number): string {
  const at = (g: Graha) => grahaLon(x.eph, g, jdFromMs(x.now), x.c.settings), by = Array.from({ length: 12 }, () => [] as Graha[]);
  for (const g of GRAHAS) by[(signOf(at(g)) - asc + 12) % 12].push(g);
  return `<dl class="round"><dt>Sky at the needle</dt>${by.map((l, h) => (l.length ? `<dd><b>${h + 1}</b> ${l.map((g) => `<i style="background:${HUE[g]}">${esc(x.L.short[g])}</i>`).join("")}</dd>` : "")).join("")}</dl>`;
}
export const VIEW: View = {
  id: "chart", name: "Chart", about: "", group: "The chart", size: "s", moves: true,
  options: [
    { id: "n", name: "Division", of: divisions().map((d) => [String(d.n), `D${d.n} ${d.name}`]) },
    { id: "from", name: "Houses counted from", of: [["As", "From the ascendant"], ["Mo", "From the Moon"], ["Su", "From the Sun"]] },
    { id: "scheme", name: "Way of dividing", of: (_, o) => (divisions().find((d) => d.n === Number(o.n ?? 1))?.schemes ?? []).map((s) => [s.id, s.name]) },
  ],
  draw(x, o) {
    const n = Number(o.n ?? 1), d = x.once(`div.${n}.${o.scheme ?? ""}`, () => divisionChart(x.c, n, { times: false, ...(o.scheme ? { scheme: o.scheme } : {}) })), from = o.from === "Mo" ? d.signs.Mo : o.from === "Su" ? d.signs.Su : d.ascSign;
    if (x.who.birth.unknown && n > 1) return `<p class="soft">The time of birth is not known, so the finer charts cannot be drawn.</p>`;
    const pts = Object.fromEntries(d.points.map((p) => [p.id, p])), full = n === 1;
    return kundli({ asc: from, signs: d.signs, ...(full ? { deg: Object.fromEntries(GRAHAS.map((g) => [g, x.c.p[g].deg])) } : {}), retro: Object.fromEntries(GRAHAS.map((g) => [g, x.c.p[g].retro && g !== "Ra" && g !== "Ke"])) } as never, x.style, `${d.name} chart`, { names: words(x) })
      + `<p class="soft cap">${esc(d.about)}${o.from ? `. House 1 is the sign of the ${o.from === "Mo" ? "Moon" : "Sun"}` : ""}</p>` + (full ? around(x, from) : `<p class="cap">${GRAHAS.map((g) => `<span class="dig ${pts[g].dignity}">${esc(x.L.short[g])} ${pts[g].dignity!.replace("-", " ")}</span>`).join(" ")}</p>`);
  },
};
