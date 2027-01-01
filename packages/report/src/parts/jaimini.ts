/** Jaimini's reading: moving significators, images of houses, sights of signs, the soul's sign, argala. */
import { jaiminiDeep } from "../../../engine/src/deep/jaimini-deep.ts";
import { allPoints } from "../../../engine/src/deep/points.ts";
import type { Part } from "../part.ts";

const OF = ["the self as others see it", "money", "courage", "home", "children", "rivals", "the partner", "hidden matters", "fortune", "work", "gains", "the marriage bond"];
export const jaimini: Part = {
  id: "jaimini", title: "By Jaimini", sa: "जैमिनिसूत्रम्",
  lead: "A second way of reading the same sky. Here the planet furthest along its sign speaks for the soul, signs look at signs, and every house throws an image.",
  data(x) {
    const { c, L } = x, pts = allPoints(x.eph, c, x.day), at = (id: string) => pts.find((p) => p.id === id)?.lon, j = jaiminiDeep(c, { hora: at("hora"), ghati: at("ghati"), bhava: at("bhava"), ...(x.day ? { day: x.day } : {}) }), g = (l: (keyof typeof L.graha)[]) => l.map((q) => L.graha[q]).join(", "), h = (s: number) => ((s - c.ascSign + 12) % 12) + 1, extra: Record<number, string[]> = {};
    for (const p of j.padas) (extra[p.sign] ??= []).push(p.house === 1 ? "AL" : p.house === 12 ? "UL" : `A${x.n(p.house)}`);
    const facts = j.rajaYogas.filter((r) => r.applies), met = facts.filter((r) => r.met);
    return {
      chart: { asc: c.ascSign, signs: c.signs, extra }, seats: j.karakas.seats.map((s) => [s.name, s.about, g(s.grahas), s.deg === null ? "" : x.deg(s.deg), s.grahas[0] ? L.rashi[c.signs[s.grahas[0]]] : "", s.grahas[0] ? L.rashi[c.p[s.grahas[0]].navamsa] : ""]),
      soul: { g: L.graha[j.karakamsha.karaka], sign: L.rashi[j.karakamsha.sign], house: h(j.karakamsha.sign), birth: j.karakamsha.inBirthChart.houses.map((q) => [x.n(q.house), L.rashi[q.sign], g(q.planets), g(q.seenBy)]), nav: j.karakamsha.inNavamsha.houses.map((q) => g(q.planets)) },
      padas: j.padas.map((p) => [p.house === 1 ? "Arudha Lagna" : p.house === 12 ? "Upapada" : `A${x.n(p.house)}`, OF[p.house - 1], L.rashi[p.sign], x.n(h(p.sign)), g(p.planets), p.movedFrom === null ? "" : `moved from ${L.rashi[p.movedFrom]}`]),
      upa: `Upapada falls in ${L.rashi[j.upapada.sign]}, whose lord is ${L.graha[j.upapada.lord]}. How the bond lasts is read from the second from it, ${L.rashi[j.upapada.second.sign]}, which ${j.upapada.second.planets.length ? `holds ${g(j.upapada.second.planets)}` : "is empty"}.`,
      argala: j.argala.houses.map((a) => [x.n(a.house), ...a.lines.map((l) => (l.planets.length ? [l.planets.map((q) => L.tag[q]).join(" "), l.obstructors.map((q) => L.tag[q]).join(" "), l.stands] : ["", "", null])), a.third.argala ? "harsh planets in the third help" : ""]),
      sights: j.sights.signs.map((s) => [L.rashi[s.sign], x.n(h(s.sign)), s.sees.map((q) => L.rashi[q]).join(", "), g(s.seenBy)]),
      lords: [["Brahma", j.brahma ? L.graha[j.brahma.graha] : "none"], ["Maheshwara", L.graha[j.maheshwara.graha]], ["Rudra", L.graha[j.rudra.first.graha]]], fixed: x.pick.grave,
      yogada: j.yogadas?.filter((y) => y.wealth || y.power).map((y) => [L.graha[y.graha], y.grade === "maha" ? "money and power" : y.wealth ? "money" : "power"]) ?? [],
      met: met.map((r) => [r.name, r.gives, r.source]), asked: facts.length, order: j.order.signs.map((s) => L.rashi[s]),
    };
  },
};
