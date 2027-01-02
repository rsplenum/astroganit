import { makeChart, type Graha } from "@astroganit/engine";
import { earthLines, earthSvg, type Place } from "@astroganit/engine/deep/earth.ts";
import { esc, table, type View } from "../view.ts";
const G = ["Su", "Mo", "Ma", "Me", "Ju", "Ve", "Sa", "Ra", "Ke"] as Graha[];
export const VIEW: View = {
  id: "earth", name: "The same minute over the earth", about: "", group: "The chart", size: "l",
  options: [{ id: "who", name: "Lines of", of: [["", "All planets"], ...G.map((g): [string, string] => [g, { Su: "Sun", Mo: "Moon", Ma: "Mars", Me: "Mercury", Ju: "Jupiter", Ve: "Venus", Sa: "Saturn", Ra: "Rahu", Ke: "Ketu" }[g]!]), ["none", "None, signs only"]] }],
  draw(x, o) {
    if (x.who.birth.unknown) return `<p class="soft">This needs a time of birth.</p>`;
    const at = o.at ? (o.at.split(",").map(Number) as Place) : undefined, d = earthSvg(earthLines(x.eph, x.c), x.c, { rashi: x.L.rashi, tag: x.L.short }, { planets: o.who === "none" ? [] : o.who ? [o.who as Graha] : undefined, at });
    const q = at ? makeChart(x.eph, x.c.ms, at[1], at[0], x.c.settings) : null, place = ([lon, lat]: Place) => `${Math.abs(lat).toFixed(1)}° ${lat < 0 ? "south" : "north"}, ${Math.abs(lon).toFixed(1)}° ${lon < 0 ? "west" : "east"}`;
    return `<div class="wide"><svg class="earth" viewBox="${d.box.join(" ")}" role="img" aria-label="Map of the world with the lines of the planets">${d.inner}${d.words.map((w) => `<text x="${w.x.toFixed(0)}" y="${(w.y + (w.k === "road" ? 11 : 12)).toFixed(0)}" text-anchor="middle" style="${w.k === "road" ? "fill:#fff;font-size:32px;font-weight:700" : "fill:#b81a36;font-size:36px"};font-family:var(--font-sans)">${esc(w.t)}</text>`).join("")}</svg></div>
<p class="cap">Full line: the planet was rising there. Upright line: it stood overhead. Dashed: it was setting. Dotted: under foot. Each coloured band is where one sign was rising. Touch the map to see the chart of that place.</p>
${q && at ? `<h3>Born that minute at ${place(at)}</h3><p>The ascendant would be <b>${esc(x.L.rashi[q.ascSign])} ${x.deg(q.asc % 30)}</b>${q.ascSign === x.c.ascSign ? ", the same sign as here" : ""}. The signs, stars and periods stay the same; only the houses move.</p>${table(["", "House here", "House there"], G.map((g) => ({ cells: [`<b>${esc(x.L.graha[g])}</b>`, String(x.c.p[g].house), String(q.p[g].house)], mark: x.c.p[g].house !== q.p[g].house })))}` : ""}`;
  },
  wire(el, _x, o, set) {
    const svg = el.querySelector<SVGSVGElement>("svg.earth"); svg?.addEventListener("click", (e) => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM()!.inverse()), lon = Math.max(-179.9, Math.min(179.9, p.x / 10)), lat = Math.max(-65.9, Math.min(65.9, -p.y / 10)); set({ ...o, at: `${lon.toFixed(1)},${lat.toFixed(1)}` }); });
  },
};
