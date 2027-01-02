import { jaiminiDeep } from "@astroganit/engine/deep/jaimini-deep.ts";
import { allPoints } from "@astroganit/engine/deep/points.ts";
import { esc, table, type View } from "../view.ts";
export const VIEW: View = {
  id: "jaimini", name: "Jaimini", about: "", group: "Other schools", size: "m",
  options: [{ id: "as", name: "Show", of: [["seats", "Significators"], ["padas", "Images of houses"], ["soul", "Karakamsha"], ["argala", "Argala"], ["raja", "Signs of rise"]] }],
  draw(x, o) {
    if (x.who.birth.unknown) return `<p class="soft">This needs the time of birth.</p>`;
    const { c, L } = x, j = x.once("jai", () => { const p = allPoints(x.eph, c, x.day), at = (id: string) => p.find((q) => q.id === id)?.lon; return jaiminiDeep(c, { hora: at("hora"), ghati: at("ghati"), bhava: at("bhava"), ...(x.day ? { day: x.day } : {}) }); }), g = (l: readonly string[]) => esc(l.map((q) => L.graha[q as "Su"]).join(", ")), s = (l: readonly string[]) => esc(l.map((q) => L.short[q as "Su"]).join(" ")), h = (q: number) => ((q - c.ascSign + 12) % 12) + 1, r = (q: number) => esc(L.rashi[q]);
    if (o.as === "padas") return table(["Image", "In", "House", "Holds"], j.padas.map((p) => ({ cells: [p.house === 1 ? "Arudha Lagna" : p.house === 12 ? "Upapada" : `A${p.house}`, r(p.sign), h(p.sign), g(p.planets)] }))) + `<p class="soft cap">As far from the lord as the lord is from the house. An image that falls on its own house or the seventh from it moves to the tenth from there.</p>`;
    if (o.as === "soul") return `<p><b>${esc(L.graha[j.karakamsha.karaka])}</b> speaks for the self. Its navamsa sign, <b>${r(j.karakamsha.sign)}</b>, is house ${h(j.karakamsha.sign)} of the birth chart.</p>` + table(["From it", "Sign", "Holds", "Seen by", "Holds, in the navamsa"], j.karakamsha.inBirthChart.houses.map((q, i) => ({ cells: [q.house, r(q.sign), g(q.planets), g(q.seenBy), g(j.karakamsha.inNavamsha.houses[i].planets)] })));
    if (o.as === "argala") return table(["House", "Pushed from the 2nd", "4th", "11th", "5th"], j.argala.houses.map((a) => ({ cells: [a.house, ...a.lines.map((l) => (l.planets.length ? `<span class="v ${l.stands ? "good" : "blocked"}">${s(l.planets)}</span>${l.obstructors.length ? ` against ${s(l.obstructors)}` : ""}` : ""))] }))) + `<p class="soft cap">Green: the push stands. Grey: planets opposite it hold it back.</p>`;
    if (o.as === "raja") { const all = j.rajaYogas.filter((q) => q.applies), met = all.filter((q) => q.met); return table(["Holds here", "Gives", "From"], met.map((q) => ({ cells: [esc(q.name), esc(q.gives), esc(q.source)] }))) + `<p class="soft cap">${met.length} of ${all.length} tests hold.</p>`; }
    return table(["Seat", "Of", "Planet", "Degree", "Sign", "Navamsa"], j.karakas.seats.map((q) => ({ cells: [esc(q.name), esc(q.about), g(q.grahas), q.deg === null ? "" : x.deg(q.deg), q.grahas[0] ? r(c.signs[q.grahas[0]]) : "", q.grahas[0] ? r(c.p[q.grahas[0]].navamsa) : ""] })));
  },
};
