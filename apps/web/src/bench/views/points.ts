import { allPoints, badhaka, burntSigns, dayParts, navaTara, specialStars, specialTithis, type PointGroup } from "@astroganit/engine/deep/points.ts";
import { nakOf, type Graha } from "@astroganit/engine";
import { esc, table, type View } from "../view.ts";
const GROUP: Record<PointGroup, string> = { lagna: "Other ascendants", day: "From the parts of the day", sun: "Shadows of the Sun", varnada: "Varnada", sphuta: "Sums of longitudes", fortune: "Yogi and avayogi" };
export const VIEW: View = {
  id: "points", name: "Special points", about: "", group: "The chart", size: "m",
  options: [{ id: "as", name: "Show", of: [...(Object.entries(GROUP) as [string, string][]), ["tara", "Nine groups of stars"], ["stars", "Stars with a name"], ["tithi", "A lunar day for each house"], ["parts", "The day in eight parts"], ["burnt", "Signs emptied by the lunar day"]] }],
  draw(x, o) {
    if (x.who.birth.unknown) return `<p class="soft">This needs the time of birth.</p>`;
    const { c, L } = x, who = (q: string) => esc(q === "As" ? "Ascendant" : L.graha[q as Graha] ?? q);
    if (o.as === "tara") return table(["Group", "Brings", "Stars", "Lord", "Holds"], navaTara(c).groups.map((t) => ({ cells: [t.name, `<span class="v ${t.good ? "good" : "bad"}">${esc(t.about)}</span>`, esc(t.stars.map((s) => L.nak[s]).join(", ")), who(t.lord), t.planets.map(who).join(", ")] })));
    if (o.as === "stars") { const b = badhaka(c); return table(["", "For", "Star", "Holds"], specialStars(c).stars.map((s) => ({ cells: [s.name, esc(s.about), s.star < 27 ? esc(L.nak[s.star]) : "Abhijit", s.planets.map(who).join(", ")] }))) + `<p class="cap">The sign that obstructs is ${esc(L.rashi[b.sign])}, house ${b.house}; its lord is ${b.lords.map(who).join(" with ")}.</p>`; }
    if (o.as === "tithi") return table(["House", "", "For", "Lunar day"], specialTithis(c).map((t) => ({ cells: [t.house, t.name, esc(t.about), t.label] })));
    if (o.as === "parts") { const p = dayParts(c, x.day); return p ? `<p>The ${p.day ? "day" : "night"} of the birth, ${p.day ? "sunrise to sunset" : "sunset to sunrise"}, in eight equal parts.</p>` + table(["From", "To", "Lord"], p.parts.map((q) => { return { mark: q.holds, cells: [x.time(q.start), x.time(q.end), q.lord ? who(q.lord) : "none"] }; })) + `<p class="cap">The part that holds the birth is marked. Gulika rises with Saturn's part.</p>` : `<p class="soft">The Sun does not rise and set here on that day.</p>`; }
    if (o.as === "burnt") { const b = burntSigns(c); return b.signs ? table(["Sign", "House", "Lord"], b.signs.map((s, i) => ({ cells: [esc(L.rashi[s]), b.houses[i], who(b.lords[i])] }))) + `<p>${b.planets.length ? `${b.planets.map(who).join(" and ")} ${b.planets.length === 1 ? "stands" : "stand"} there.` : "No planet stands there."}</p><p class="cap">Each lunar day empties some signs. What stands there is held to give little until its own period wakes it.</p>` : `<p>This lunar day empties no sign.</p>`; }
    const pts = x.once("pts", () => allPoints(x.eph, c, x.day)).filter((p) => p.group === (o.as ?? "lagna"));
    return table(["", "Sign", "Degree", "House", "Star", "What it is"], pts.map((p) => { const s = Math.floor(p.lon / 30); return { cells: [esc(p.name), esc(L.rashi[s]), x.deg(p.lon % 30), ((s - c.ascSign + 12) % 12) + 1, esc(L.nak[nakOf(p.lon).index]), esc(p.about)] }; }));
  },
};
