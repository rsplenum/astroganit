/** Vimshottari to the third level, then every other count by stars and planets: whether it applies here, and its great periods. */
import { PLANET_SYSTEMS, type PlanetSystem, type Span } from "../../../engine/src/deep/periods.ts";
import { GRAHAS, subPeriods, vimshottari, type Graha } from "@astroganit/engine";
import type { Ctx, Part } from "../part.ts";

const lord = (x: Ctx, s: Span) => (s.kind === "sign" ? x.L.rashi[+s.lord] : GRAHAS.includes(s.lord as Graha) ? x.L.graha[s.lord as Graha] : s.lord === "As" ? x.L.w.lagna ?? "Ascendant" : s.kind === "star" ? x.L.nak[+s.lord] ?? s.lord : s.lord);
/** First place a rule is taken from, without the rest of the list. */
export const short = (s: string) => { const t = s.split(";")[0]; return t.length > 46 ? t.split(",")[0].slice(0, 46) : t; };
const SKIP = ["vimshottari"];
export const periods: Part = {
  id: "periods", title: "Periods by the Moon's star", sa: "विंशोत्तरी दशा",
  lead: "The Moon's place among the stars at birth sets the count going. Each planet rules for its own span of years, and within it all nine take a turn.",
  data(x) {
    const { c, L } = x, now = x.pick.now, maha = vimshottari(c).filter((m) => m.end > c.ms), at = Math.max(0, maha.findIndex((m) => now >= m.start && now < m.end)), age = (ms: number) => x.n(Math.floor(Math.max(0, x.age(ms))));
    const third = (i: number) => (maha[i] ? { name: L.graha[maha[i].lord], g: maha[i].lord, from: x.date(maha[i].start), to: x.date(maha[i].end), subs: subPeriods(maha[i]).filter((a) => a.end > c.ms).map((a) => ({ name: L.graha[a.lord], g: a.lord, from: x.date(a.start), on: now >= a.start && now < a.end, subs: subPeriods(a).filter((p) => p.end > c.ms).map((p) => [L.graha[p.lord], x.date(p.start), now >= p.start && now < p.end]) })) } : null);
    const run = (s: PlanetSystem) => { try { const why = s.applies(c, { eph: x.eph, day: x.day }), list = s.periods(c, { eph: x.eph, day: x.day }); return { id: s.id, name: s.name, yes: why.applies, why: why.why, source: short(s.source), list: list.filter((p) => p.end > c.ms && x.age(p.start) < 100).slice(0, 30).map((p) => ({ n: lord(x, p), a: Math.max(0, x.age(p.start)), z: Math.min(100, x.age(p.end)), g: p.graha ?? p.lord, on: now >= p.start && now < p.end })) }; } catch { return null; } };
    const all = PLANET_SYSTEMS.filter((s) => !SKIP.includes(s.id) && (x.pick.grave || s.family !== "longevity")).map(run).filter((r) => r && r.list.length) as NonNullable<ReturnType<typeof run>>[];
    return {
      maha: maha.slice(0, 9).map((m) => ({ name: L.graha[m.lord], g: m.lord, from: x.date(Math.max(m.start, c.ms)), age: age(m.start), to: x.date(m.end), toAge: age(m.end), on: now >= m.start && now < m.end, subs: subPeriods(m).map((a) => [L.graha[a.lord], x.date(a.end), now >= a.start && now < a.end, a.end < c.ms]) })),
      third: [third(at), third(at + 1)].filter(Boolean), now: x.age(now),
      use: all.filter((r) => r.yes !== false), not: all.filter((r) => r.yes === false).map((r) => [r.name, r.why]),
    };
  },
};
