import { anandas, charaKarakas, DAY_NAMES, dayNames, doshas, GRAHAS, limbsAt, named, nakOf, paksha, running, sadeSatis, SIGNS, tithiName, karanaName, vimshottari, YOGAS_27, VARAS, type Graha } from "@astroganit/engine";
import { drawing, type Ctx, type Part } from "../part.ts";

export const DIGNITY: Record<string, string> = { exalted: "Exalted", moolatrikona: "Moolatrikona", own: "Own sign", "great-friend": "Great friend", friend: "Friend", neutral: "Neutral", enemy: "Enemy", "great-enemy": "Great enemy", debilitated: "Fallen" };
/** The almanac of the birth moment, with the day counted from sunrise. */
export function dayLine(x: Ctx) {
  const l = limbsAt(x.eph, x.c.jdUT, x.s), p = x.p;
  const on = <T extends { start: number; end: number }>(q: T) => x.c.ms >= q.start && x.c.ms < q.end, meets = x.sunless ? [] : dayNames(x.eph, p, x.s).filter(on), an = x.sunless ? undefined : anandas(x.eph, p, x.s).find(on);
  return { limbs: l, vara: VARAS[x.day?.weekday ?? p.weekday], tithi: `${paksha(l.tithi)} ${tithiName(l.tithi)}`, yoga: YOGAS_27[l.yoga], karana: karanaName(l.karana), p, named: [...new Set(meets.map((q) => DAY_NAMES[q.id].name))], ananda: an };
}
export const glance: Part = {
  id: "glance", title: "The chart on one page", sa: "जन्मकुण्डली", short: true,
  lead: "Everything an astrologer asks for first. The gold cell is the ascendant; red numbers are signs, counted from Aries.",
  data(x) {
    const { c, L } = x, d = dayLine(x), p = d.p, now = x.pick.now, run = running(vimshottari(c), Math.max(now, c.ms), 5), nak = nakOf(c.asc), names = ["Maha dasha", "Antar dasha", "Pratyantar", "Sukshma", "Prana"];
    const nav = Object.fromEntries(GRAHAS.map((g) => [g, c.p[g].navamsa])), kar = Object.fromEntries(charaKarakas(c).map((k) => [k.graha, k.name.replace("karaka", "")])), ss = sadeSatis(x.eph, c.p.Mo.sign, now - 11 * 365.25 * 864e5, now + 32 * 365.25 * 864e5, x.s).find((s) => s.end > now);
    const here = ss?.parts.find((q) => q.start <= now && now < q.end);
    return {
      birth: [["Born", `${x.date(c.ms)}, ${x.time(c.ms, !!x.who.second)}`], ["Place", x.who.place], ["Position", `${x.n(Math.abs(x.who.lat).toFixed(3))}° ${x.who.lat < 0 ? "S" : "N"}, ${x.n(Math.abs(x.who.lon).toFixed(3))}° ${x.who.lon < 0 ? "W" : "E"}`], ["Clock", `UTC ${x.offset < 0 ? "−" : "+"}${Math.floor(Math.abs(x.offset) / 3600)}:${String(Math.round((Math.abs(x.offset) % 3600) / 60)).padStart(2, "0")}`], ["Ayanamsa", `${x.deg(c.ayan)} Lahiri`.replace("Lahiri", AYAN[x.s.ayanamsa])]],
      almanac: [["Weekday", d.vara[1]], ["Tithi", d.tithi], ["Nakshatra", `${L.nak[c.p.Mo.nak]}, quarter ${x.n(c.p.Mo.pada)}`], ["Yoga", d.yoga], ["Karana", d.karana], ["Month", `${p.month.extra ? "Adhika " : ""}${p.month.amanta}${p.month.also ? ` and ${p.month.also.amanta} in one` : ""}${p.month.amanta !== p.month.purnimanta ? ` (north: ${p.month.purnimanta})` : ""}`], ["Era", `Vikram ${x.n(p.vikram)}, Shaka ${x.n(p.shaka)}`], ...(d.named.length || d.ananda ? [["Named times", [...d.named, ...(d.ananda ? [`${d.ananda.name} of the 28`] : [])].join(", ")]] : []), ["Sunrise, sunset", x.sunless ? "the Sun did not cross the horizon that day" : `${x.time(p.sunrise)}, ${x.time(p.sunset)}`]],
      signs: [["Ascendant", L.rashi[c.ascSign], x.deg(c.asc % 30, false)], ["Moon sign", L.rashi[c.p.Mo.sign], x.deg(c.p.Mo.deg, false)], ["Sun sign", L.rashi[c.p.Su.sign], x.deg(c.p.Su.deg, false)], ["Birth star", L.nak[c.p.Mo.nak], `quarter ${x.n(c.p.Mo.pada)}`]],
      rasi: drawing(c.ascSign, c.signs, c), navamsa: drawing(Math.floor((c.asc * 9) / 30) % 12, nav),
      rows: [[L.w.lagna, L.rashi[c.ascSign], x.deg(c.asc % 30), L.nak[nak.index], x.n(nak.pada), L.graha[nak.lord], x.n(1), "", "", ""], ...GRAHAS.map((g) => { const q = c.p[g]; return [L.graha[g], L.rashi[q.sign], x.deg(q.deg), L.nak[q.nak], x.n(q.pada), L.graha[q.nakLord], x.n(q.house), DIGNITY[q.dignity], kar[g] ?? "", [q.retro && g !== "Ra" && g !== "Ke" ? "retrograde" : "", q.combust ? "hidden by the Sun" : "", q.vargottama ? "vargottama" : ""].filter(Boolean).join(", ")]; })],
      dasha: run.map((r, i) => [names[i], L.graha[r.lord], x.date(r.start), x.date(r.end)]), made: x.date(now),
      saturn: ss ? `Sade sati ${ss.start <= now ? "is running" : "next comes"}: ${x.my(ss.start)} to ${x.my(ss.end)}${here ? `, in its ${here.part === "peak" ? "middle" : here.part === "rising" ? "first" : "last"} part` : ""}.` : "No sade sati in the next thirty years.",
      doshas: doshas(c).filter((q) => q.present).map((q) => [q.name, q.strength]), sign: SIGNS[c.ascSign].en, who: named("Su" as Graha),
    };
  },
};
export const AYAN: Record<string, string> = { lahiri: "Lahiri", trueChitra: "True Chitra", truePushya: "True Pushya", raman: "Raman", kp: "Krishnamurti", yukteshwar: "Yukteshwar", faganBradley: "Fagan-Bradley" };
