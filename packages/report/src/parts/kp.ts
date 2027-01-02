/** Krishnamurti's reading: cusps, sub lords, who speaks for which house, what each matter's cusp promises, and when. */
import { cuspLinks, fourStep, fruitfulSignificators, housesOf, houseSignificators, kpFrame, KP_QUESTIONS, kpVerdict, kpWindows, rulingPlanets } from "../../../engine/src/deep/kp-deep.ts";
import { GRAHAS, type Graha } from "@astroganit/engine";
import { drawing, type Part } from "../part.ts";

const SAY: Record<string, [string, string]> = { promised: ["promised", "good"], mixed: ["promised, with opposition", "plain"], denied: ["not promised", "hard"], silent: ["says nothing either way", "plain"] };
export const kp: Part = {
  id: "kp", title: "By Krishnamurti", sa: "के॰पी॰ पद्धतिः",
  lead: "K. S. Krishnamurti cut every star into nine unequal parts. The lord of the part on a house's cusp says whether its matter is promised; the running periods say when.",
  data(x) {
    const { c, L } = x, k = x.cast(c.ms, { ayanamsa: "kp" }), f = kpFrame(k, { ayanamsa: "chart" }); if (!f) return { none: true };
    const at = (lon: number) => `${L.rashi[Math.floor(lon / 30)]} ${x.deg(lon % 30, false)}`, now = x.pick.now, l = (g: Graha[]) => g.map((q) => L.tag[q]).join(" "), hs = (n: number[]) => n.map((q) => x.n(q)).join(" ");
    const rule = rulingPlanets(x.eph, now, c.lat, c.lon, x.offset, "chart" as never), asks = KP_QUESTIONS.filter((q) => x.pick.grave || !q.grave);
    return {
      none: false, chart: drawing(Math.floor(f.asc / 30), k.signs, k), ayan: x.deg(f.ayan),
      cusps: f.cusps.map((q, i) => [x.n(i + 1), at(q.lon), L.graha[q.signLord], L.graha[q.starLord], L.graha[q.subs[0]], L.graha[q.subs[1]], x.n(q.number)]),
      planets: GRAHAS.map((g) => { const q = f.planets[g]; return [L.graha[g], at(q.lon), L.graha[q.starLord], L.graha[q.subs[0]], L.graha[q.subs[1]], x.n(q.house), hs(q.rules), hs(housesOf(f, g))]; }),
      houses: houseSignificators(f).map((h) => [x.n(h.house), ...h.grades.slice(0, 4).map(l), h.agents.length ? l(h.agents) : ""]),
      steps: GRAHAS.map((g) => [L.graha[g], ...fourStep(f, g).map((s) => `${L.tag[s.planet]}: ${hs(s.full)}${s.weak.length ? ` (${hs(s.weak)})` : ""}`)]),
      links: cuspLinks(f).map((q) => [x.n(q.house), L.graha[q.subLord], hs(q.tiedTo), hs(q.sameSub), hs(q.asStar), hs(q.asSubSub)]),
      asks: asks.map((q) => { const v = kpVerdict(f, q), win = v.verdict === "promised" || v.verdict === "mixed" ? kpWindows(f, k, q, now, now + 12 * 365.25 * 864e5).filter((w) => w.whole).slice(0, 2) : []; return { n: q.name, cusp: x.n(q.cusp), sub: L.graha[v.subLord], f: hs(v.for), a: hs(v.against), v: v.verdict ? SAY[v.verdict][0] : "shown without a verdict", tone: v.verdict ? SAY[v.verdict][1] : "plain", delay: v.delay, who: fruitfulSignificators(f, q, rule).slice(0, 4).map((w) => L.tag[w.planet]).join(" "), when: win.map((w) => `${x.my(w.start)} to ${x.my(w.end)}, ${w.lords.map((g) => L.tag[g]).join(" ")}`) }; }),
      ruling: rule ? rule.list.map((r) => [r.role, L.graha[r.planet]]) : [], now: `${x.date(now)}, ${x.time(now)}`, fortuna: `${at(f.fortuna.lon)}, house ${x.n(f.fortuna.house)}`,
    };
  },
};
