/** The old wheels: the person's squares on the Sarvatobhadra, the fort and the fires, with the sky of the day the report was made. */
import { GRAHAS } from "@astroganit/engine";
import { star28 } from "../../../engine/src/deep/transit.ts";
import * as W from "../../../engine/src/deep/wheels.ts";
import { figures, fullMoonNear } from "../../../engine/src/deep/starman.ts";
import type { Part } from "../part.ts";
import { drawMan } from "../man-draw.ts";
import * as D from "../wheel-draw.ts";

const WHAT: Record<W.CellKind, string> = { star: "birth star", sign: "birth sign", letter: "first letter", vowel: "first vowel", tithi: "birth tithi" };
export const wheels: Part = {
  id: "wheels", title: "On the old wheels", sa: "चक्राणि",
  lead: "Kings' astrologers laid the stars on drawn wheels before a march. The Narapati Jayacharya of 1175 describes them star by star. Gold marks this birth; the discs are the planets on the day of this report.",
  async data(x) {
    const { c, eph } = x, now = x.pick.now, jd = 2440587.5 + now / 864e5; await eph.cover(jd - 2, jd + 2);
    const at = x.cast(now), sky = Object.fromEntries(GRAHAS.map((g) => [g, { lon: at.p[g].lon, speed: at.p[g].speed }])) as W.Movers, birth = star28(c.p.Mo.lon), tithi = Math.floor((((c.p.Mo.lon - c.p.Su.lon) % 360) + 360) % 360 / 12);
    const nak = (i: number) => (i === 27 ? (x.L.lang === "en" ? "Abhijit" : x.L.verse("अभिजित्")) : x.L.nak[i]), s: D.Said = { nak, rashi: x.L.rashi, short: x.L.tag, birth };
    const r = W.sarvatobhadra({ star: birth, sign: c.p.Mo.sign, tithi }, sky), f = W.fort(c, sky), fire = W.fires(c, sky), line = W.lineHits(birth, sky, 7), sat = W.saturnFigure(c, sky.Sa.lon), say = (p: W.Part) => (p.grave ? "the book's hardest place" : p.text);
    const jb = 2440587.5 + c.ms / 864e5; await eph.cover(jb - 32, jb + 32); const full = Math.round((fullMoonNear(eph, jb) - 2440587.5) * 864e5), men = figures(c, x.cast(full).p.Mo.nak);
    const own = c.p.Mo.nak, clash = W.clash(own, sky), five = W.lineHits(birth, sky, 5), rain = W.rain(sky), by = (l: { graha: typeof GRAHAS[number]; harsh: boolean }[]) => (l.length ? l.map((k) => `${x.L.graha[k.graha]} (${k.harsh ? "harsh" : "kind"})`).join(", ") : "no planet"), tone = (l: { harsh: boolean }[]) => (l.some((k) => k.harsh) ? false : l.length ? null : true);
    return {
      lines: [
        { svg: D.apart(D.drawLines(7, sky, s)), sa: "सप्तशलाका", n: "Seven lines", use: "for marriage and journeys", says: `Your star shares a line with ${nak(W.across(birth))}. On it: ${by(line.struckBy)}.`, tone: tone(line.struckBy) },
        { svg: D.apart(D.drawLines(5, sky, s)), sa: "पञ्चशलाका", n: "Five lines", use: "for the wedding day", says: `Here it faces ${nak(W.across(birth, 5))}. On it: ${by(five.struckBy)}.`, tone: tone(five.struckBy) },
        { svg: D.apart(D.drawClash(sky, s, own)), sa: "सङ्घट्टचक्र", n: "The clash", use: "nine triangles, for quarrels", says: `Your star is joined to ${clash.joined.map(nak).join(" and ")}. On them: ${by(clash.struckBy)}. ${clash.verdict === "quarrel" ? "The book expects a quarrel." : "The book expects no quarrel."}`, tone: tone(clash.struckBy) },
        { svg: D.apart(D.drawChannels(sky, s)), sa: "सप्तनाडी", n: "Seven channels", use: "for rain", says: `The Moon's channel that day gives ${{ heavy: "heavy rain", rain: "rain", clouds: "clouds", dry: "dry weather" }[rain.rain]}. This one is for the land, not for you.`, tone: null }],
      men: men.map((q) => ({ svg: drawMan(q, q.laid.limb), g: q.graha, n: x.L.graha[q.graha], from: nak(q.from), at: q.n, limb: q.laid.limb, says: q.laid.grave && !x.pick.grave ? "the book's hardest place" : q.laid.says, tone: q.laid.tone })), full: x.date(full),
      date: x.date(now), star: nak(birth), far: nak(W.across(birth)), said: r.text, verdict: { safe: "Safe", holds: "Holds", mixed: "Undecided", pressed: "Pressed", breached: "Open" }[f.verdict], fort: f.text,
      strikes: r.strikes.map((k) => [x.L.graha[k.graha], k.speed, WHAT[k.kind], `${W.STRIKER[k.graha]}; ${(k.harsh ? W.STRUCK : W.STRUCK_KIND)[k.kind]}`, k.harsh]),
      small: [
        ["Surya Kalanala", "counted from the Sun's star", `${x.n(fire.sun.n)}`, fire.sun.part.name, say(fire.sun.part), fire.sun.part.good], ["Chandra Kalanala", "counted from the Moon's star", x.n(fire.moon.n), fire.moon.part.name, say(fire.moon.part), fire.moon.part.good],
        ["Ghora Kalanala", "three stars to each planet", x.n(fire.fierce.n), x.L.graha[fire.fierce.graha], say(fire.fierce.part), fire.fierce.part.good], ["Shani Chakra", "a man drawn from Saturn's star", x.n(sat.n), sat.part.name, say(sat.part), sat.part.good],
        ["Seven lines", `shares a line with ${nak(W.across(birth))}`, "", line.struckBy.map((k) => x.L.graha[k.graha]).join(", ") || "no one there", line.struckBy.some((k) => k.harsh) ? "the whole star is struck" : line.struckBy.length ? "one quarter is touched" : "clear", line.struckBy.some((k) => k.harsh) ? false : line.struckBy.length ? null : true]],
      sbc: D.apart(D.drawSbc(sky, r.strikes, (q) => (q.kind === "star" && q.i === birth) || (q.kind === "sign" && q.i === c.p.Mo.sign) || (q.kind === "tithi" && q.i === (tithi % 15) % 5), s)), wall: D.apart(D.drawFort(f, sky, s)), sun: D.apart(D.drawSunFire(sky, s)), moon: D.apart(D.drawMoonFire(sky, s)),
    };
  },
};
