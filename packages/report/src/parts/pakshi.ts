/** Pancha Pakshi: the birth bird and a whole week of its hours. */
import { ACT_NAMES, BIRDS, birdOf, pakshiDay, relation } from "../../../engine/src/deep/pakshi.ts";
import { VARAS } from "@astroganit/engine";
import type { Part } from "../part.ts";

const TA: Record<string, string> = { vulture: "வல்லூறு", owl: "ஆந்தை", crow: "காகம்", cock: "கோழி", peacock: "மயில்" };
export const pakshi: Part = {
  id: "pakshi", title: "By the five birds", sa: "पञ्चपक्षी",
  lead: "The Siddhas of the Tamil country gave every birth one of five birds. Each day and night the bird rules, eats, walks, sleeps and lies dead in turn, and its hours are good or bad for starting things.",
  async data(x) {
    const { c, eph } = x, b = birdOf(eph, c), now = x.pick.now, DAY = 864e5, jd = (ms: number) => 2440587.5 + ms / DAY, ms = (j: number) => j; await eph.cover(jd(now) - 2, jd(now) + 10);
    const days = Array.from({ length: 7 }, (_, i) => { const k = x.cast(now + i * DAY + DAY / 4), d = pakshiDay(eph, k, x.offset, b.bird); if (!d) return null; const from = ms(d.sunrise), to = ms(d.nextSunrise); return { day: VARAS[d.weekday][1], date: x.date(from).split(" ").slice(0, 2).join(" "), rise: x.time(from), set: x.time(ms(d.sunset)), strong: d.strongDay, weak: d.weakDay, half: d.bright ? "bright" : "dark", yamas: d.yamas.map((y) => ({ act: y.act, a: (ms(y.start) - from) / (to - from), z: (ms(y.end) - from) / (to - from), t: x.time(ms(y.start)) })), best: d.best.slice(0, 3).map((s) => `${x.time(ms(s.start))} to ${x.time(ms(s.end))}`) }; }).filter(Boolean);
    return { bird: b.bird, ta: TA[b.bird], star: x.L.nak[b.star], half: b.bright ? "bright" : "dark", ties: BIRDS.filter((q) => q !== b.bird).map((q) => [q, TA[q], relation(b.bird, q, true), relation(b.bird, q, false)]), acts: Object.entries(ACT_NAMES).map(([k, v]) => [k, v[0], v[1]]), days, place: x.who.place };
  },
};
