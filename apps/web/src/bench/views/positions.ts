import { GRAHAS, houseFrom, kpLords, LORDS, type Graha } from "@astroganit/engine";
import { esc, table, type View } from "../view.ts";
export const VIEW: View = {
  id: "positions", name: "Positions", about: "", group: "The chart", size: "m",
  draw(x) {
    const c = x.c, L = x.L, timed = !x.who.birth.unknown, short = (g: Graha) => esc(L.short[g]);
    const row = (name: string, lon: number, house: number | string, state: string, cls = ""): { cls: string; cells: (string | number)[] } => { const k = kpLords(lon), at = lon * 108 / 360; return { cls, cells: [name, esc(L.rashi[Math.floor(lon / 30)]), timed ? x.deg(lon % 30) : `${Math.floor(lon % 30)}°`, `${esc(L.nak[Math.floor(at / 4)])}${timed ? ` ${(Math.floor(at) % 4) + 1}` : ""}`, short(k.star), timed ? short(k.sub) : "", house, state] }; }, moon = c.p.Mo.lon, [from, to] = [c.ms - 12 * 36e5, c.ms + 12 * 36e5].map((ms) => x.cast(ms).p.Mo.lon);
    const loose = () => ({ cls: "", cells: [esc(L.graha.Mo), [...new Set([from, moon, to].map((v) => esc(L.rashi[Math.floor(v / 30)])))].join(" or "), "", [...new Set([from, moon, to].map((v) => esc(L.nak[Math.floor((v * 27) / 360)])))].join(" or "), "", "", "", "moved through these that day"] });
    return table(["", "Sign", "Degree", "Star", "Its lord", "Sub", "House", "State"], [
      ...(timed ? [row("Ascendant", c.asc, 1, `ruled by ${esc(L.graha[LORDS[c.ascSign]])}`, "asc")] : []),
      ...GRAHAS.map((g) => { const p = c.p[g]; return g === "Mo" && !timed ? loose() : row(esc(L.graha[g]), p.lon, timed ? p.house : "", [p.dignity.replace("-", " "), p.retro && g !== "Ra" && g !== "Ke" ? "going backward" : "", p.combust ? "hidden by the Sun" : ""].filter(Boolean).join(", ")); }),
      ...c.outer.map((p) => row(p.name, p.lon, timed ? houseFrom(Math.floor(p.lon / 30), c.ascSign) : "", p.retro ? "going backward" : "", "soft")),
    ]) + `<p class="soft cap">${esc(x.c.settings.ayanamsa)} ayanamsa ${x.deg(c.ayan)}. Sub is the Krishnamurti sub-lord.</p>`;
  },
};
