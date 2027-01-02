import { makeChart } from "@astroganit/engine";
import { dome, wind } from "@astroganit/engine/deep/dome.ts";
import { half, type Half } from "@astroganit/engine/deep/dome-draw.ts";
import { esc, table, type View } from "../view.ts";
const LOOK: Record<string, string> = { sign: "font:400 8px var(--font-display)", star: "font:400 6px var(--font-sans)", wind: "font:700 9px var(--font-sans)", asc: "font:600 8px var(--font-sans)", graha: "font:700 7.5px var(--font-sans)", sun: "font:700 7.5px var(--font-sans)" };
const fill = (k: string, day: boolean) => (k === "sign" ? (day ? "#b81a36" : "#f5b90a") : k === "star" ? (day ? "#5d5c86" : "#cfcee2") : k === "wind" ? "currentColor" : k === "asc" ? "var(--bad, #b81a36)" : k === "sun" ? "#fff" : "#1c1b5a");
const draw = (h: Half, name: string) => `<figure><svg viewBox="-118 -112 236 224" role="img" aria-label="${esc(name)}">${h.inner}${h.words.map((w) => `<text x="${w.x.toFixed(1)}" y="${(w.y + 2.6).toFixed(1)}" text-anchor="middle" style="${LOOK[w.k]}" fill="${fill(w.k, h.day)}">${esc(w.t)}</text>`).join("")}</svg><figcaption class="cap">${esc(name)}</figcaption></figure>`;
export const VIEW: View = {
  id: "sky", name: "The sky over the birthplace", about: "", group: "The chart", size: "l", moves: true,
  options: [{ id: "when", name: "Moment", of: [["", "At birth"], ["now", "At the needle"]] }],
  draw(x, o) {
    if (!o.when && x.who.birth.unknown) return `<p class="soft">The sky turns once a day, so this needs a time of birth.</p>`;
    const c = o.when ? makeChart(x.eph, x.now, x.c.lat, x.c.lon, x.c.settings) : x.c, d = dome(x.eph, c.jdUT, c.lat, c.lon, c.ayan, { Ra: c.p.Ra.lon, Ke: c.p.Ke.lon }), L = { rashi: x.L.rashi.map((r) => r.split(" ")[0]), tag: x.L.short };
    const clock = (jd: number | null) => (jd === null ? "" : x.time((jd - 2440587.5) * 864e5)), rows = d.planets.filter((p) => p.graha !== "Ra" && p.graha !== "Ke").map((p) => ({ cells: [`<b>${esc(x.L.graha[p.graha])}</b>`, p.alt >= 0 ? `${Math.round(p.alt)}° up` : `${Math.round(-p.alt)}° under`, wind(p.az), clock(p.rose), clock(p.sets)], mark: p.alt >= 0 && (p.graha === "Su" || p.graha === "Mo" || d.sun < -4) }));
    return `<p>${o.when ? `${x.date(x.now)}, ${x.time(x.now)}. ` : ""}${{ day: `The Sun is ${Math.round(d.sun)}° high.`, dawn: `The Sun is ${Math.round(-d.sun)}° under the horizon and coming up.`, dusk: `The Sun is ${Math.round(-d.sun)}° under the horizon and going down.`, night: "It is full night." }[d.light]}</p><div class="two even domes">${draw(half(d, true, L), "Above the horizon, looking up")}${draw(half(d, false, L), "Under the earth")}</div>${table(["", "Height", "Towards", "Last rose", "Next set"], rows)}<p class="cap">The marked ones could be seen with the eye.</p>`;
  },
};
