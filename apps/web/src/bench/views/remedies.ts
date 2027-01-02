import { GRAHAS } from "@astroganit/engine";
import { illPlaced, riteBirths, WORSHIP } from "@astroganit/engine/deep/remedies.ts";
import { esc, table, type View } from "../view.ts";
export const VIEW: View = {
  id: "remedies", name: "What the books prescribe", about: "", group: "Reading", size: "l",
  draw(x) {
    const b = riteBirths(x.eph, x.c), here = b.filter((r) => r.here);
    return `${table(["", "Mantra", "Said", "Flowers", "Wood", "Food", "Gift", "Stone"], GRAHAS.map((g) => { const w = WORSHIP[g], ill = !x.who.birth.unknown && illPlaced(x.c, g); return { cells: [`<b>${esc(x.L.graha[g])}</b>${ill ? `<br><span class="cap">in house ${x.c.p[g].house}</span>` : ""}`, `<span lang="sa">${w.mantra}</span><br><span class="cap">${w.veda}</span>`, `${w.thousands},000`, w.colour, w.wood, w.food, w.gift, w.stone], mark: ill }; }))}<p class="cap">Parashara 84, for a planet that stands ill: here, in the sixth, eighth or twelfth house. "By one's means, or whatever is at hand" (84.24). The stones are from Phaladeepika 2.29, which names them as the planets' own and does not tell anyone to wear one.</p><h3>Births for which Parashara keeps a rite</h3>${here.map((r) => `<p><b>${r.name}.</b> ${r.rite} <span class="cap">${r.source}</span></p>`).join("") || "<p>This birth is none of them.</p>"}${table(["Tested", "", ""], b.map((r) => ({ cells: [r.name, r.test, r.source], mark: r.here })))}`;
  },
};
