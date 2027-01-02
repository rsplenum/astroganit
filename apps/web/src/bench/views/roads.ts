import { type Graha } from "@astroganit/engine";
import { roads, roadsSvg } from "@astroganit/engine/deep/paths.ts";
import { esc, table, type View } from "../view.ts";
const Y = 365.25 * 864e5;
export const VIEW: View = {
  id: "roads", name: "The planets through time", about: "", group: "Time", size: "l", moves: true,
  options: [{ id: "span", name: "Stretch", of: [["", "A year"], ["3", "Three years"], ["12", "Twelve years"], ["30", "Thirty years"], ["life", "The whole life"]] }, { id: "who", name: "Planets", of: [["", "All that fit"], ["slow", "The slow ones"], ["sun", "Sun, Mercury, Venus"]] }],
  async draw(x, o) {
    const n = o.span === "life" ? 100 : Number(o.span || 1), from = o.span === "life" ? x.c.ms : x.now - (n * Y) / 12, to = from + n * Y, who = o.who === "slow" ? (["Ju", "Sa", "Ra", "Ke"] as Graha[]) : o.who === "sun" ? (["Su", "Me", "Ve"] as Graha[]) : undefined;
    const r = await roads(x.eph, x.c, from, to, who), d = roadsSvg(r, x.c, { rashi: x.L.rashi, tag: x.L.short, when: (ms, year) => (year ? String(new Date(ms).getUTCFullYear()) : x.my(ms).split(" ")[0]) }, x.now);
    const ink = (k: string) => (k === "road" ? "fill:#fff;font-size:12px;font-weight:700" : k === "birth" ? "fill:currentColor;font-size:13px;font-weight:700" : "fill:currentColor;font-size:13px"), name = (g: string) => esc(x.L.graha[g as Graha] ?? g);
    const list = r.marks.filter((m) => m.ms >= x.now && m.point !== "Mc").slice(0, 24).map((m) => ({ cells: [x.date(m.ms), m.kind === "station" ? `${name(m.graha)} turns ${m.turn === "retrograde" ? "back" : "forward"}` : m.kind === "meet" ? `${name(m.graha)} meets ${name(m.with!)}` : `${name(m.graha)} comes to the birth ${m.point === "As" ? "ascendant" : name(m.point!)}`, m.lon !== undefined ? `${esc(x.L.rashi[Math.floor(m.lon / 30)])} ${x.deg(m.lon % 30)}` : ""] }));
    return `<div class="wide"><svg viewBox="${d.box.join(" ")}" role="img" aria-label="The roads of the planets through the signs">${d.inner}${d.words.map((w) => `<text x="${w.x.toFixed(1)}" y="${(w.y + 4.5).toFixed(1)}" text-anchor="${w.k === "sign" ? "end" : "middle"}" style="${ink(w.k)};font-family:var(--font-sans)">${esc(w.t)}</text>`).join("")}</svg></div><p class="cap">Dashed lines are the birth planets. A dot is a planet coming to one of them, a ring is two planets meeting, a bar is a turning.</p>${list.length ? `<h3>Next</h3>${table(["", "", ""], list)}` : ""}`;
  },
};
