import { compound, GRAHAS, natural, type Graha } from "@astroganit/engine";
import { drishtiTable } from "@astroganit/engine/deep/strength.ts";
import { esc, table, type View } from "../view.ts";
const WORD = ["bitter foe", "foe", "even", "friend", "great friend"], SEVEN = GRAHAS.slice(0, 7) as Graha[];
export const VIEW: View = {
  id: "ties", name: "The planets among themselves", about: "", group: "The chart", size: "l",
  options: [{ id: "what", name: "Show", of: [["", "Friend and foe"], ["looks", "Who looks at whom"], ["houses", "Who looks at which house"]] }],
  draw(x, o) {
    const n = SEVEN.map((g) => esc(x.L.graha[g])), t = o.what ? drishtiTable(x.c) : null, heat = (v: number) => `<span style="display:block;background:color-mix(in srgb, #f5b90a ${Math.round(Math.min(1, v / 60) * 70)}%, transparent)">${Math.round(v) || "0"}</span>`, net = (v: number) => `<b class="${v > 0.5 ? "v good" : v < -0.5 ? "v bad" : ""}">${v > 0.5 ? "+" : ""}${Math.round(v)}</b>`;
    if (!t) return `${table(["", ...n], SEVEN.map((a, i) => ({ cells: [`<b>${n[i]}</b>`, ...SEVEN.map((b) => { if (a === b) return ""; const k = compound(a, b, x.c.signs); return `<span class="cap">${["foe", "even", "friend"][natural(a, b) + 1]}</span><br><span class="${k > 0 ? "v good" : k < 0 ? "v bad" : ""}">${WORD[k + 2]}</span>`; })] })))}<p class="cap">Read along a row: how that planet regards each of the others. The small word is its nature; the other is what the places in this chart make of it.</p>`;
    if (o.what === "looks") return `${table(["", ...n], [...SEVEN.map((a, i) => ({ cells: [`<b>${n[i]}</b>`, ...SEVEN.map((b) => (a === b ? "" : heat(t.planets[a][b])))] })), { cells: ["Help less harm", ...SEVEN.map((g) => net(t.onPlanets[g].net))] }])}<p class="cap">Out of sixty, by the true angle. The planet at the left looks; the one above is looked at.</p>`;
    return `${table(["", ...Array.from({ length: 12 }, (_, i) => String(i + 1))], [...SEVEN.map((a, i) => ({ cells: [`<b>${n[i]}</b>`, ...t.houses[a].map(heat)] })), { cells: ["Help less harm", ...t.onHouses.map((h) => net(h.net))] }])}<p class="cap">Out of sixty, on the middle of each house.</p>`;
  },
};
