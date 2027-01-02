import { saturnLife, transitAt } from "@astroganit/engine/deep/transit.ts";
import { consultSky } from "@astroganit/engine/books/gochara.ts";
import { Kit } from "@astroganit/engine/books/kit.ts";
import { GRAHAS, running, type Graha } from "@astroganit/engine";
import { esc, table, type View } from "../view.ts";
const WORD = { good: "good", blocked: "blocked", bad: "hard", relieved: "relieved" } as const;
const SATURN: Record<string, string> = { "sade-sati": "Sade Sati", ardhashtama: "Saturn in the 4th", ashtama: "Saturn in the 8th", kantaka: "Saturn in an angle" };
export const VIEW: View = {
  id: "transit", name: "Sky at the needle", about: "", group: "Time", size: "m", moves: true,
  options: [{ id: "as", name: "Show", of: [["now", "At the needle"], ["verses", "What the verses say"], ["saturn", "Saturn through the life"]] }],
  async draw(x, o) {
    if (o.as === "saturn") {
      const all = await saturnLife(x.eph, x.c, { from: x.c.ms, to: x.c.ms + 100 * 365.25 * 864e5 });
      return table(["", "From", "To", "Parts"], all.filter((r) => r.kind !== "kantaka").map((r) => ({ mark: x.now >= r.start && x.now < r.end, cells: [`${SATURN[r.kind]} ${r.kind === "sade-sati" ? r.round : ""}`, x.date(r.start), x.date(r.end), r.passes.map((p) => `${p.part} ${x.my(p.start)}`).join(", ")] }))) + `<p class="soft cap">Counted from the Moon's sign, with each return while Saturn goes backward. It comes to everyone, about three times in a long life.</p>`;
    }
    const t = await transitAt(x.eph, x.c, x.now);
    if (o.as === "verses") {
      const lords = [...new Set(running(x.maha, x.now, 2).map((p) => p.lord))], sky = { lon: Object.fromEntries(t.rows.map((r) => [r.graha, r.lon])) as Record<Graha, number>, retro: t.rows.filter((r) => r.retro).map((r) => r.graha) }, all = consultSky(new Kit(x.c), sky, lords), grave = o.grave === "1", dark = all.filter((s) => s.grave || s.topics.every((q) => q === "longevity"));
      const one = (s: (typeof all)[number]) => `<li class="${s.tone}"><p class="says">${esc(s.says)}</p><p class="why">${esc(s.because)}</p><p class="from">Phaladeepika ${esc(s.at)}</p></li>`, order = [...GRAHAS].sort((a, b) => t.rows.find((r) => r.graha === b)!.leaves - t.rows.find((r) => r.graha === a)!.leaves);
      return `<p class="soft">Slowest first. The last lines of a planet speak of it as lord of the running period${lords.length ? ` (${lords.map((g) => esc(x.L.graha[g])).join(", ")})` : ""}.</p>${dark.length ? `<label class="tick cap"><input type="checkbox" data-grave${grave ? " checked" : ""}><span>Show the ${dark.length} that speak of death, length of life, illness and disgrace</span></label>` : ""}<div class="scroll">${order.map((g) => { const r = t.rows.find((q) => q.graha === g)!, l = all.filter((s) => s.planet === g && (grave || !dark.includes(s))); return l.length ? `<h3>${esc(x.L.graha[g])} <small class="soft">${esc(x.L.rashi[r.sign])}, until ${x.date(r.leaves)}</small></h3><ul class="verses">${l.map(one).join("")}</ul>` : ""; }).join("")}</div>`;
    }
    return table(["", "Stands in", "From Moon", "House", "Judged", "Points", "Leaves"], t.rows.map((r) => ({ cells: [`${esc(x.L.graha[r.graha])}${r.retro && r.graha !== "Ra" && r.graha !== "Ke" ? " <small>back</small>" : ""}`, `${esc(x.L.rashi[r.sign])} ${x.deg(r.lon % 30)}`, r.from.moon, x.who.birth.unknown ? "" : r.from.asc, `<span class="v ${r.verdict}">${WORD[r.verdict]}</span>${r.by.length ? ` by ${r.by.map((g) => esc(x.L.graha[g])).join(", ")}` : ""}`, r.points === null ? "" : `${r.points}${r.kakshya ? (r.kakshya.point ? " ●" : " ○") : ""}`, x.date(r.leaves)] })))
      + (t.double.length && !x.who.birth.unknown ? `<p class="cap"><b>Jupiter and Saturn both reach</b> house ${t.double.map((d) => d.house).join(", ")}.</p>` : "") + `<p class="soft cap">Judged by Phaladeepika 26 from the birth Moon. ● means the planet stands in degrees that hold a point for it.</p>`;
  },  wire(el, _x, _o, set) { el.querySelector("[data-grave]")?.addEventListener("change", (e) => set({ grave: (e.target as HTMLInputElement).checked ? "1" : "" })); },
};
