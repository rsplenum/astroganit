/** Good hours in the weeks ahead for the work of an ordinary life, by Kalaprakashika, judged for this birth star, sign and ascendant. */
import { NAKSHATRAS, tithiName, townOffset } from "@astroganit/engine";
import { actOf, find, type Choice } from "../../../engine/src/deep/elect.ts";
import type { Part } from "../part.ts";

const CHILD = ["first-rice", "ears", "tonsure", "birthday", "letters", "clothes", "ornament", "medicine", "recovery-bath"], YOUNG = ["letters", "study", "grammar", "arts", "medicine-study", "finish-study", "clothes", "new-things", "travel", "treatment"];
const GROWN = ["trade", "office", "audience", "hire", "borrow", "repay", "buy-land", "foundation", "enter-house", "new-things", "study", "travel", "treatment"];
const DAYS = 90, DAY = 864e5, WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const hours: Part = {
  id: "hours", title: "Good hours ahead", sa: "शुभमुहूर्ताः", short: true,
  lead: "Ninety days, searched to the minute for this birth star, this Moon sign and this rising sign, by the rules of Kalaprakashika.",
  async data(x) {
    if (Math.abs((x.pick.home ?? x.who).lat) > 66) return { none: true };
    const at = x.pick.home ?? x.who, age = x.age(x.pick.now), ids = age < 6 ? CHILD : age < 18 ? YOUNG : GROWN, local = (ms: number) => new Date(Math.round(ms / 6e4) * 6e4 + townOffset(ms, at.zone, at.lon) * 1000), first = Math.floor(local(x.pick.now).getTime() / DAY), me = { star: x.c.p.Mo.nak, sign: x.c.signs.Mo, asc: x.c.ascSign };
    const hm = (d: Date) => `${d.getUTCHours() % 12 || 12}:${String(d.getUTCMinutes()).padStart(2, "0")}`, half = (d: Date) => (d.getUTCHours() < 12 ? "am" : "pm");
    const say = (c: Choice) => { const a = local(c.start), b = local(c.end); return { day: x.n(a.getUTCDate()), mon: MON[a.getUTCMonth()], wd: WD[a.getUTCDay()], hour: x.n(`${hm(a)}${half(a) === half(b) ? "" : " " + half(a)} to ${hm(b)} ${half(b)}`), why: `${x.L.nak[c.star] ?? NAKSHATRAS[c.star].en}, ${tithiName(c.tithi)}, ${x.L.rashi[c.sign]} rising`, met: x.n(`${c.score.best}/${c.score.of}`) }; };
    const rows = []; for (const id of ids) {
      const l = (await find(x.eph, id, x.pick.now, x.pick.now + DAYS * DAY, at.lat, at.lon, at.zone, me, { most: 500, least: 15 })).filter((c) => { const h = local(c.start).getUTCHours(); return h >= 6 && h < 21; });
      // The best three, each on a different day, then set in order of time.
      const best: Choice[] = []; for (const c of l) { const d = Math.floor(local(c.start).getTime() / DAY); if (best.length < 3 && !best.some((b) => Math.floor(local(b.start).getTime() / DAY) === d)) best.push(c); }
      const act = actOf(id); rows.push({ name: act.name.replace(/ \(.*\)$/, ""), ref: act.ref.replace("Kalaprakashika ", ""), days: [...new Set(l.map((c) => Math.floor(local(c.start).getTime() / DAY) - first))].sort((a, b) => a - b), best: best.sort((a, b) => a.start - b.start).map(say) });
    }
    const months = []; for (let i = 0; i <= DAYS; i++) { const d = new Date((first + i) * DAY); if (i === 0 || d.getUTCDate() === 1) months.push([i, MON[d.getUTCMonth()], x.n(d.getUTCDate())]); }
    return { place: at.place.split(",")[0], home: !!x.pick.home, star: x.L.nak[me.star], sign: x.L.rashi[me.sign], rows, months, span: DAYS, from: x.date(x.pick.now) };
  },
};
