import { jdFromMs } from "@astroganit/engine";
import { goodsAt, worldSigns } from "@astroganit/engine/books/samhita.ts";
import { fair, INK, omenChart, omenTall } from "../../lib/omens.ts";
import { esc, HUE, table, type View } from "../view.ts";
const KINDS: [string, string][] = [["", "All of it"], ["eclipse", "Eclipses"], ["war", "Wars of planets"], ["star", "Planets in the stars"], ["seen", "First and last sights"], ["price", "Prices"], ["horns", "The new Moon's horns"], ["crops", "The two crops"]];
export const VIEW: View = {
  id: "omens", name: "What the sky says for the world", about: "", group: "Time", size: "l", moves: true,
  options: [{ id: "k", name: "Show", of: KINDS }, { id: "at", name: "Seen from", of: [["", "New Delhi"], ["here", "The birthplace"]] }, { id: "dark", name: "War, famine and rulers", of: [["", "Left out"], ["on", "Told as written"]] }],
  async draw(x, o) {
    const y = new Date(x.now + x.offset * 1000).getUTCFullYear(), from = Date.UTC(y, 0, 1) - x.offset * 1000, to = Date.UTC(y + 1, 0, 1) - x.offset * 1000, spot = o.at ? { lat: x.c.lat, lon: x.c.lon } : { lat: 28.6139, lon: 77.209 };
    await x.eph.cover(jdFromMs(from) - 900, jdFromMs(to) + 200);
    const all = await x.once(`omens-${y}-${o.at ?? ""}`, () => worldSigns(x.eph, from, to, spot, x.c.settings)), dark = o.dark === "on", list = all.filter((e) => (fair(e) || dark) && (!o.k || e.kind === o.k || (o.k === "star" && ["turn", "year", "meeting", "cover"].includes(e.kind)))), left = all.filter((e) => e.dark || !fair(e)).length;
    const goods = goodsAt(x.eph, x.now, x.c.settings), who = (l: string[]) => l.map((g) => `<i class="dot" style="background:${HUE[g]}"></i>${esc(x.L.short[g as "Su"])}`).join(" ") || "none";
    return `${omenChart(all, from, to, x.now)}${omenTall(all, from, to, x.now)}
<p class="key"><span><i class="sw" style="background:${INK.good}"></i>good</span><span><i class="sw" style="background:${INK.mixed}"></i>mixed</span><span><i class="sw" style="background:${INK.hard}"></i>hard</span><span>One block for each reading, in the fortnight it falls.</span></p>
<h4>${y}, ${list.length} readings</h4><div class="scroll"><ul class="verses">${list.map((e) => `<li class="${e.tone}"><b>${x.date(e.when)}</b>${e.till && e.till < to ? ` to ${x.date(e.till)}` : ""} <span class="soft">${esc(e.sky)}${e.also ? `; ${e.also} where months end at the full Moon` : ""}${e.here === false ? "; not seen from here" : ""}</span><br>${esc(e.says)}${dark && e.dark ? ` ${esc(e.dark)}` : ""}${dark && e.lands ? ` <span class="soft">Lands the verse names: ${esc(e.lands)}.</span>` : ""} <span class="soft nw">${e.at}</span></li>`).join("")}</ul></div>
<h4>What the sky at the needle makes plentiful, and what dear</h4>${table(["Goods", "Of", "Plentiful by", "Dear by", "So"], goods.map((g) => ({ cells: [g.goods, esc(x.L.rashi[g.sign]), who(g.more), who(g.less), g.verdict === "plentiful" ? '<span class="v good">plentiful</span>' : g.verdict === "dear" ? `<span class="v bad">dear</span>${g.eased ? ", eased" : ""}` : "between"] })))}
<p class="cap">Varahamihira, Brihat Samhita, chapters 4 to 10, 17, 18, 20 and 39 to 41, in our words, from the Sanskrit. These are readings of the sixth century, kept as history: for rain trust the weather office, and do not trade on them.${dark ? " Lands go by their old names; the book does not speak of any country of today." : ` What ${left} of them say of war, famine and rulers is left out.`}</p>`;
  },
};
