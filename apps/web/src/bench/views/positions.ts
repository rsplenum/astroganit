import { GRAHAS, houseFrom, kpLords, LORDS, type Graha } from "@astroganit/engine";
import { esc, table, type View } from "../view.ts";
export const VIEW: View = {
  id: "positions", name: "Positions", about: "", group: "The chart", size: "m",
  draw(x) {
    const c = x.c, L = x.L, short = (g: Graha) => esc(L.short[g]);
    const row = (name: string, lon: number, house: number | string, state: string, cls = "") => { const k = kpLords(lon), at = lon * 108 / 360; return { cls, cells: [name, esc(L.rashi[Math.floor(lon / 30)]), x.deg(lon % 30), `${esc(L.nak[Math.floor(at / 4)])} ${(Math.floor(at) % 4) + 1}`, short(k.star), short(k.sub), house, state] }; }, timed = !x.who.birth.unknown;
    return table(["", "Sign", "Degree", "Star", "Its lord", "Sub", "House", "State"], [
      ...(timed ? [row("Ascendant", c.asc, 1, `ruled by ${esc(L.graha[LORDS[c.ascSign]])}`, "asc")] : []),
      ...GRAHAS.map((g) => { const p = c.p[g]; return row(esc(L.graha[g]), p.lon, timed ? p.house : "", [p.dignity.replace("-", " "), p.retro && g !== "Ra" && g !== "Ke" ? "going backward" : "", p.combust ? "hidden by the Sun" : ""].filter(Boolean).join(", ")); }),
      ...c.outer.map((p) => row(p.name, p.lon, timed ? houseFrom(Math.floor(p.lon / 30), c.ascSign) : "", p.retro ? "going backward" : "", "soft")),
    ]) + `<p class="soft cap">${esc(x.c.settings.ayanamsa)} ayanamsa ${x.deg(c.ayan)}. Sub is the Krishnamurti sub-lord.</p>`;
  },
};
