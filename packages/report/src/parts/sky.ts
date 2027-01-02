/** The sky itself at the minute of birth: two domes, risings and settings, stars beside planets, eclipses near, and what other measures of the same sky would change. */
import { GRAHAS, jdFromMs, msFromJd, nakOf, signOf, type Graha } from "@astroganit/engine";
import { half } from "../../../engine/src/deep/dome-draw.ts";
import { earthLines, earthSvg } from "../../../engine/src/deep/earth.ts";
import { dome, wind } from "../../../engine/src/deep/dome.ts";
import { aroundBirth } from "../../../engine/src/deep/eclipses.ts";
import { against } from "../../../engine/src/deep/siddhanta.ts";
import { starMeetings, STARS } from "../../../engine/src/deep/stars.ts";
import type { Part } from "../part.ts";

const BODY: Record<string, Graha> = { sun: "Su", moon: "Mo", mercury: "Me", venus: "Ve", mars: "Ma", jupiter: "Ju", saturn: "Sa" };
export const sky: Part = {
  id: "sky", title: "The sky that minute", sa: "जन्मकाले नभः", short: true,
  lead: "What stood over the birthplace, drawn as it was. On the left is the seen half, as if lying on one's back with the head to the north; on the right, the half under the earth.",
  data(x) {
    const { c, L, eph } = x, d = dome(eph, c.jdUT, c.lat, c.lon, c.ayan, { Ra: c.p.Ra.lon, Ke: c.p.Ke.lon });
    const ups = d.planets.filter((p) => p.alt >= 0 && p.graha !== "Ra" && p.graha !== "Ke"), high = [...ups].sort((a, b) => b.alt - a.alt)[0], clock = (jd: number | null) => (jd === null ? "" : x.time(msFromJd(jd))), light = { day: `The Sun stood ${Math.round(d.sun)}° high: it was day.`, dawn: `The Sun was ${Math.round(-d.sun)}° under the horizon and coming up.`, dusk: `The Sun was ${Math.round(-d.sun)}° under the horizon and going down.`, night: "It was full night." }[d.light];
    const near = starMeetings(eph, c.jdUT, 1.2, { As: c.asc + c.ayan }, STARS.filter((s) => s.mag < 3 || s.nak !== null)).filter((m) => BODY[m.body] || m.body === "As").slice(0, 8).map((m) => [m.body === "As" ? L.w.lagna ?? "Ascendant" : L.graha[BODY[m.body]], `${STARS.find((s) => s.id === m.star)?.name} (${STARS.find((s) => s.id === m.star)?.western.replace(/^.*\((.+)\)$/, "$1")})`, x.deg(Math.abs(m.ahead), false), m.gap < 3 ? "side by side in the sky" : `${Math.round(m.gap)}° apart in the sky`]);
    const e = aroundBirth(eph, jdFromMs(c.ms)), ecl = ([["solarBefore", "Sun, before"], ["lunarBefore", "Moon, before"], ["solarAfter", "Sun, after"], ["lunarAfter", "Moon, after"]] as const).map(([k, n]) => { const q = e[k] as { type: string; jdUT: number }, lon = (((eph.at(k.startsWith("solar") ? "sun" : "moon", q.jdUT).lon - c.ayan) % 360) + 360) % 360, days = Math.round(Math.abs(msFromJd(q.jdUT) - c.ms) / 864e5); return [n, x.date(msFromJd(q.jdUT)), `${days} days`, q.type, `${L.rashi[signOf(lon)]}, ${L.nak[nakOf(lon).index]}`, GRAHAS.filter((g) => g !== "Ra" && g !== "Ke" && Math.abs(((c.p[g].lon - lon + 540) % 360) - 180) < 3).map((g) => L.graha[g]).join(", ")]; });
    const AY = [["lahiri", "Lahiri"], ["trueChitra", "True Chitra"], ["kp", "Krishnamurti"], ["raman", "Raman"], ["yukteshwar", "Yukteshwar"], ["truePushya", "True Pushya"], ["faganBradley", "Fagan-Bradley"]] as const, own = AY.find(([k]) => k === x.s.ayanamsa)?.[0] ?? "lahiri";
    const rows = AY.map(([k, n]) => { const q = x.cast(c.ms, { ayanamsa: k }), m = nakOf(q.p.Mo.lon), moved = GRAHAS.filter((g) => q.signs[g] !== c.signs[g]); return { n, own: k === own, ay: x.deg(q.ayan, false), asc: [L.rashi[q.ascSign], q.ascSign !== c.ascSign], moon: [L.rashi[q.signs.Mo], q.signs.Mo !== c.signs.Mo], star: [`${L.nak[m.index]} ${m.pada}`, m.index !== c.p.Mo.nak || m.pada !== c.p.Mo.pada], moved: moved.map((g) => L.graha[g]).join(", ") }; });
    const ss = against(c).map((a) => [L.graha[a.graha], `${L.rashi[a.signSs]} ${x.deg(a.ss % 30, false)}`, `${L.rashi[a.signSky]} ${x.deg(a.sky % 30, false)}`, `${a.off < 0 ? "-" : "+"}${Math.abs(a.off).toFixed(1)}°`, a.sameSign ? (a.sameStar ? "the same" : "another star") : "another sign"]);
    return { above: half(d, true, L), below: half(d, false, L), said: [light, high ? `${L.graha[high.graha]} stood highest, at ${Math.round(high.alt)}° in the ${wind(high.az)}.` : "No planet was up.", `${["None", "One", "Two", "Three", "Four", "Five", "Six", "All"][ups.length]} of the seven planets ${ups.length === 1 ? "was" : "were"} above the ground.`].join(" "),
      rows: d.planets.filter((p) => p.graha !== "Ra" && p.graha !== "Ke").map((p) => [L.graha[p.graha], p.alt >= 0 ? `${Math.round(p.alt)}° up` : `${Math.round(-p.alt)}° under`, wind(p.az), clock(p.rose), clock(p.sets), p.alt < 0 ? "under the earth" : d.sun > -4 && p.graha !== "Su" && p.graha !== "Mo" ? "up, hidden by daylight" : p.graha !== "Su" && c.p[p.graha].combust ? "up, lost near the Sun" : "in sight"]), near, ecl, ay: rows, ss, earth: earthSvg(earthLines(eph, c), c, L), place: x.who.place.split(",")[0] };
  },
};
