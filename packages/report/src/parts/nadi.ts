/** The Nadi readers' way: no ascendant, each matter from its own planet, and time told by Jupiter's and Saturn's rounds. */
import { GRAHAS, houseFrom, msFromJd, nakOf, type Graha } from "@astroganit/engine";
import { bhriguBindu, chakraAt, chakraYear, contacts, nadiAmsha, nadiChart, nadiReading, passes } from "../../../engine/src/deep/nadi.ts";
import type { Part } from "../part.ts";

const YEAR = 365.2425 * 864e5;
export const nadi: Part = {
  id: "nadi", title: "As the Nadi readers see it", sa: "नाडीपद्धतिः",
  lead: "Bhrigu's readers leave the ascendant aside. Each matter has its planet; the planets in line with that one say how it goes, and the year when Jupiter reaches them says when.",
  async data(x) {
    const { c, L, eph } = x, n = nadiChart(c), now = x.pick.now, age = (now - c.ms) / YEAR, name = (l: Graha[]) => l.map((g) => L.graha[g]).join(", "), b = bhriguBindu(c);
    const rows = nadiReading(n).map((r) => { const at = (t: string) => name(r.links.filter((l) => l.tie === t).map((l) => l.planet)); return { of: r.karaka.name.replace(/ karaka$/, ""), about: r.karaka.about, g: r.planet, n: L.graha[r.planet], sign: L.rashi[r.sign], lord: L.graha[r.lord], with: at("with"), trine: at("trine"), next: at("next"), before: at("before"), across: at("across"), helps: name(r.helps), hinders: name(r.hinders) }; });
    await eph.cover(c.jdUT, c.jdUT + 1); const meets = passes(eph, c, b.lon, ["Ju", "Sa", "Ra"], now, now + 365 * 864e5).slice(0, 8).map((p) => [x.date(p.ms), L.graha[p.planet], p.kind === "on" ? "on the point" : "facing it", p.retro ? "turned back" : ""]);
    const round = (g: "Ju" | "Sa") => contacts(n, g).filter((q) => q.to > age).slice(0, g === "Ju" ? 12 : 5).map((q) => [x.my(c.ms + q.from * YEAR), L.rashi[q.sign], name(q.meets.filter((m) => m !== g)) || "", name(q.trine.filter((m) => m !== g)), name(q.faces.filter((m) => m !== g)), q.from <= age]);
    const k = chakraAt(c, now), years = k ? Array.from({ length: 6 }, (_, i) => chakraYear(c, k.year + i)).map((q) => [String(q.year), x.date(q.from), String(q.house), L.rashi[q.sign], L.graha[q.lord], name(q.planets), name(q.seenBy), q.triggers.map((t) => `${L.graha[t.planet]} ${x.my(t.ms)}`).join(", ")]) : [];
    const parts = GRAHAS.map((g) => { const a = nadiAmsha(c.p[g].lon); return [L.graha[g], `${L.rashi[c.p[g].sign]} ${x.deg(c.p[g].deg, false)}`, String(a.number), a.name]; }), asc = nadiAmsha(c.asc);
    return { rows, bindu: { at: `${L.rashi[b.sign]} ${x.deg(b.deg, false)}`, star: L.nak[nakOf(b.lon).index], house: houseFrom(b.sign, c.ascSign), lord: L.graha[b.lord], starLord: L.graha[b.starLord] }, meets, ju: round("Ju"), sa: round("Sa"), years, parts: [[L.w.lagna ?? "Ascendant", `${L.rashi[c.ascSign]} ${x.deg(c.asc % 30, false)}`, String(asc.number), asc.name], ...parts], day: x.date(msFromJd(c.jdUT)) };
  },
};
