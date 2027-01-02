import { type Graha } from "@astroganit/engine";
import { bhriguBindu, chakraAt, contacts, directionGroups, nadiChart, nadiReading, type Mover } from "@astroganit/engine/deep/nadi.ts";
import { esc, table, type View } from "../view.ts";
const YEAR = 365.2425 * 864e5;
export const VIEW: View = {
  id: "nadi", name: "The Nadi way", about: "", group: "Other schools", size: "l", moves: true,
  options: [{ id: "round", name: "Round of", of: [["", "Jupiter"], ["Sa", "Saturn"], ["Ra", "Rahu"], ["Ke", "Ketu"]] }, { id: "pace", name: "Pace", of: [["", "Its own"], ["year", "A sign a year"]] }],
  draw(x, o) {
    const n = nadiChart(x.c), g = (o.round || "Ju") as Mover, age = (x.now - x.c.ms) / YEAR, name = (l: Graha[]) => l.map((q) => esc(x.L.graha[q])).join(", ") || "–", b = bhriguBindu(x.c), k = chakraAt(x.c, x.now);
    const sides = directionGroups(n).map((d) => ({ cells: [d.direction, d.signs.map((s) => esc(x.L.rashi[s])).join(", "), d.planets.map((p) => `${esc(x.L.graha[p.planet])}${p.via === "place" ? "" : p.via === "look-back" ? " (turned back)" : " (by exchange)"}`).join(", ") || "–"] }));
    const matters = nadiReading(n).map((r) => { const at = (...t: string[]) => name(r.links.filter((l) => t.includes(l.tie)).map((l) => l.planet)); return { cells: [`<b>${esc(r.karaka.name.replace(/ karaka$/, ""))}</b><br><span class="cap">${esc(r.karaka.about)}</span>`, `${esc(x.L.graha[r.planet])}<br><span class="cap">${esc(x.L.rashi[r.sign])}</span>`, at("with", "trine"), at("next"), at("before"), at("across")] }; });
    const rounds = contacts(n, g, 100, o.pace === "year" ? "year" : "round").filter((q) => q.to > Math.max(0, age - 2)).slice(0, 14).map((q) => ({ cells: [x.my(x.c.ms + q.from * YEAR), esc(x.L.rashi[q.sign]), name(q.meets.filter((m) => m !== g)), name(q.trine.filter((m) => m !== g)), name(q.faces.filter((m) => m !== g))], mark: q.from <= age && q.to > age }));
    return `${table(["Matter", "Its planet", "In line with it", "In the sign after", "In the sign before", "Facing"], matters)}<p class="cap">No ascendant is used. A planet that is turned back also counts from the sign behind it; two that hold each other's signs count from both.</p><h3>By direction</h3>${table(["Side", "Signs", "Planets"], sides)}<p class="cap">Planets on one side act as if they stood together.</p><h3>The round of ${esc(x.L.graha[g])}</h3>${table(["From", "Sign", "Meets", "In line", "Facing"], rounds)}<h3>Bhrigu's point</h3><p>${esc(x.L.rashi[b.sign])} ${x.deg(b.deg)}, in the star of ${esc(x.L.graha[b.starLord])}: midway from Rahu to the Moon.</p>${k ? `<h3>The house of this year</h3><p>Year ${k.year} of life belongs to house ${k.house}, ${esc(x.L.rashi[k.sign])}, lord ${esc(x.L.graha[k.lord])} in house ${k.lordHouse}.${k.triggers.length ? ` ${k.triggers.map((t) => `${esc(x.L.graha[t.planet])} speaks about ${x.date(t.ms)}`).join("; ")}.` : ""}</p>` : ""}`;
  },
};
