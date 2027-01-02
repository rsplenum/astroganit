/** Charts that come round: the birthday by the lunar day, the planets back at their birth places, and the sky as each running period opened. */
import { running, timed, TITHIS, vimshottari, type Chart, type Graha } from "@astroganit/engine";
import { planetReturns, pravesha } from "../../../engine/src/deep/returns.ts";
import { drawing, type Part } from "../part.ts";

const YEAR = 365.2564 * 864e5;
export const rounds: Part = {
  id: "rounds", title: "Charts that come round", sa: "प्रवेशचक्राणि",
  lead: "A birth chart is one moment. These are the later moments that answer to it: when the lunar day of birth returned, when a great planet came back to its place, and the sky at the minute each running period opened.",
  async data(x) {
    const { c, L } = x, now = x.pick.now; if (now < c.ms) return { none: true };
    const at = (s: number) => x.n(((s - c.ascSign + 12) % 12) + 1), pic = (k: Chart) => drawing(k.ascSign, k.signs, k), span = (a: number, b: number) => `${x.date(a)}, ${x.time(a)}, to ${x.date(b)}`;
    let age = Math.max(0, Math.floor((now - c.ms) / YEAR)), t = await pravesha(x.eph, c, "tithi", age);
    if (now >= t.end) t = await pravesha(x.eph, c, "tithi", ++age); else if (now < t.start && age > 0) t = await pravesha(x.eph, c, "tithi", --age);
    const k = Math.floor(t.angle / 12), day = k === 29 ? "Amavasya" : k === 14 ? "Purnima" : `${k < 15 ? "Shukla" : "Krishna"} ${TITHIS[k % 15]}`, charts: { head: string; span: string; say: string; chart: unknown }[] = [];
    charts.push({ head: `Year ${x.n(age + 1)}, by the lunar day of birth`, span: span(t.start, t.end), say: `The Moon stands as far from the Sun as at birth, in ${day}. ${L.rashi[t.chart.ascSign]} rises, house ${at(t.chart.ascSign)} of the birth chart.`, chart: pic(t.chart) });
    if (timed(c)) for (const [i, p, up] of running(vimshottari(c), now, 2).map((p, i, l) => [i, p, l[i - 1]] as const)) {
      // The first sub-period opens with its great period, and that sky is drawn already.
      if (p.start < c.ms || Math.abs(p.start - (up?.start ?? 0)) < 6e4) continue; await x.eph.cover(p.start / 864e5 + 2440587.5 - 2, p.start / 864e5 + 2440587.5 + 2); const q = x.cast(p.start), g = p.lord as Graha;
      charts.push({ head: i ? `${L.graha[g]}'s sub-period opens` : `${L.graha[g]}'s great period opens`, span: span(p.start, p.end), say: `${L.graha[g]} then stood in ${L.rashi[q.p[g].sign]}: house ${x.n(q.p[g].house)} of this chart, house ${at(q.p[g].sign)} of the birth chart.`, chart: pic(q) });
    }
    const all = await Promise.all((["Ju", "Sa", "Ra"] as const).map((g) => planetReturns(x.eph, c, g, c.ms, c.ms + 100 * YEAR)));
    for (const last of [all[1], all[0], all[2]].map((l) => l.filter((r) => r.start <= now).at(-1))) {
      if (!last || charts.length > 3) continue; await x.eph.cover(last.start / 864e5 + 2440587.5 - 2, last.start / 864e5 + 2440587.5 + 2); const q = x.cast(last.start);
      charts.push({ head: `${L.graha[last.planet]} back in its birth place`, span: span(last.start, last.end), say: `Return number ${x.n(last.cycle)}.${last.passes.length > 1 ? ` It turned about and crossed the place ${x.n(last.passes.length)} times; the first is drawn.` : ""} ${L.rashi[q.ascSign]} rises, house ${at(q.ascSign)} of the birth chart.`, chart: pic(q) });
    }
    return { none: false, charts, returns: all.map((l, i) => ({ n: L.graha[(["Ju", "Sa", "Ra"] as const)[i]], list: l.map((r) => [x.date(r.start), x.n(Math.floor(x.age(r.start))), now >= r.start && now < r.end]) })), months: t.months.map((m) => [x.date(m), x.time(m), now >= m && !t.months.some((z) => z > m && z <= now)]) };
  },
};
