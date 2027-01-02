/** Exact places: planets, houses, every special point, the birth star and the nine groups of stars. */
import { allPoints, badhaka, birthHour, birthStar, gandantas, navaTara, specialStars, specialTithis, STAR_TABLE, type PointGroup } from "../../../engine/src/deep/points.ts";
import { KP_TABLE, kpPoint } from "../../../engine/src/deep/kp-deep.ts";
import { GRAHAS, nakOf, type Graha } from "@astroganit/engine";
import { DIGNITY } from "./glance.ts";
import type { Part } from "../part.ts";

const GROUP: Record<PointGroup, string> = { lagna: "Other ascendants", day: "Points made by the parts of the day", sun: "Shadows of the Sun", varnada: "Varnada", sphuta: "Sums of longitudes", fortune: "Yogi and avayogi" };
export const positions: Part = {
  id: "positions", title: "Exact places", sa: "स्पष्टग्रहाः",
  lead: "Every planet to the second of arc, the middle of every house, and the points astrologers work out from the time and the Sun.",
  data(x) {
    const { c, L, eph } = x, h = (s: number) => ((s - c.ascSign + 12) % 12) + 1, at = (lon: number) => [L.rashi[Math.floor(lon / 30)], x.deg(lon % 30)], who = (id: string) => (id === "As" ? L.w.lagna ?? "Ascendant" : L.graha[id as Graha] ?? id), sub = (lon: number) => L.graha[kpPoint(lon).subs[0]];
    void KP_TABLE;
    const pts = allPoints(eph, c, x.day), star = birthStar(eph, c), info = STAR_TABLE[c.p.Mo.nak], hour = birthHour(c, x.day), tara = navaTara(c), gand = gandantas(c), bad = badhaka(c), named = specialStars(c);
    const moved = GRAHAS.filter((g) => c.p[g].bhava !== c.p[g].house);
    return {
      planets: [[who("As"), ...at(c.asc), L.nak[nakOf(c.asc).index], x.n(nakOf(c.asc).pada), L.graha[nakOf(c.asc).lord], sub(c.asc), "", "", "", x.n(1), ""], ...GRAHAS.map((g) => { const p = c.p[g]; return [L.graha[g], ...at(p.lon), L.nak[p.nak], x.n(p.pada), L.graha[p.nakLord], sub(p.lon), x.n((p.speed * 60).toFixed(1)) + "′", x.n(p.lat.toFixed(2)), x.n(p.declination.toFixed(2)), x.n(p.house), [p.retro && g !== "Ra" && g !== "Ke" ? "going back" : "", p.combust ? "near the Sun" : "", DIGNITY[p.dignity].toLowerCase()].filter(Boolean).join(", ")]; })],
      outer: c.outer.map((o) => `${o.name} ${L.rashi[Math.floor(o.lon / 30)]} ${x.deg(o.lon % 30, false)}${o.retro ? ", going back" : ""}`).join("; "),
      houses: c.bhavaMiddles.map((m, i) => { const prev = c.bhavaMiddles[(i + 11) % 12], start = (prev + ((m - prev + 360) % 360) / 2) % 360; return [x.n(i + 1), at(start).join(" "), at(m).join(" "), c.placidus ? at(c.placidus[i]).join(" ") : "", GRAHAS.filter((g) => c.p[g].bhava === i + 1).map((g) => L.tag[g]).join(" ")]; }),
      moved: moved.length ? `Measured from the middle of each house, ${moved.map((g) => `${L.graha[g]} falls in house ${x.n(c.p[g].bhava)}, not ${x.n(c.p[g].house)}`).join("; ")}.` : "Measured from the middle of each house, every planet keeps the house it has by sign.",
      varnada: pts.filter((p) => p.group === "varnada").map((p) => L.rashi[Math.floor(p.lon / 30)]),
      groups: (Object.keys(GROUP) as PointGroup[]).filter((k) => k !== "varnada").map((k) => ({ name: GROUP[k], list: pts.filter((p) => p.group === k).map((p) => [p.name, ...at(p.lon), x.n(h(Math.floor(p.lon / 30))), L.nak[nakOf(p.lon).index], p.about]) })).filter((g) => g.list.length),
      star: { name: L.nak[c.p.Mo.nak], sa: info.dev, facts: [["Deity", info.deity], ["Sign of the star", info.symbol], ["Stars in it", x.n(info.count)], ["Nature", info.nature], ["Gana", info.gana ?? ""], ["Yoni", info.yoni ? `${info.yoni.animal}, ${info.yoni.sex}` : ""], ["Nadi", info.nadi ?? ""], ["Varna", info.varna], ["Tree", info.tree], ["Direction", info.direction], ["First sounds of a name", info.syllables.map((s, i) => (i + 1 === c.p.Mo.pada ? `${s.dev} (${s.roman})` : s.dev)).join("  ")]].filter((r) => r[1]), from: `${x.date(star.start)}, ${x.time(star.start)}`, to: `${x.date(star.end)}, ${x.time(star.end)}`, gone: `${x.n(star.bhayata.toFixed(2))} of ${x.n(star.bhabhoga.toFixed(2))} ghatis` },
      hour: hour ? [["Since sunrise", `${x.n(hour.ishta.ghati)} ghati ${x.n(hour.ishta.pala)} pala ${x.n(Math.round(hour.ishta.vipala))} vipala`], ["Length of day", `${x.n(hour.dinamana.toFixed(2))} ghatis`], ["Length of night", `${x.n(hour.ratrimana.toFixed(2))} ghatis`], ["Hour of", L.graha[hour.hora.lord]], ["Day of", L.graha[hour.weekdayLord]]] : [],
      tara: tara.groups.map((t) => ({ n: t.name === "Naidhana" ? "Naidhana" : t.name, about: t.about, good: t.good, stars: t.stars.map((s) => L.nak[s]), lord: L.graha[t.lord], who: t.planets.map(who).join(", ") })),
      named: named.stars.map((s) => [s.name, s.about, s.star < 27 ? L.nak[s.star] : "Abhijit", s.planets.map((g) => L.graha[g]).join(", ")]),
      tithis: specialTithis(c).map((t) => [x.n(t.house), t.name, t.about, t.label]),
      notes: [gand.star.here || gand.lagna.here || gand.tithi.here ? `Born at a knot: ${[gand.star.here ? "of the stars" : "", gand.lagna.here ? "of the rising sign" : "", gand.tithi.here ? "of the lunar day" : ""].filter(Boolean).join(", ")}. The books ask for a rite, no more.` : "Not born at a knot of stars, signs or lunar days (gandanta).", `The sign that obstructs (badhaka) is ${L.rashi[bad.sign]}, house ${x.n(bad.house)}; its lord is ${bad.lords.map((g) => L.graha[g]).join(" with ")}.`],
      ayan: x.deg(c.ayan), jd: x.n(c.jdUT.toFixed(5)),
    };
  },
};
