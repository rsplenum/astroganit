import { areaScores, rankOf, read, HOUSES, type Area } from "@astroganit/engine";
import type { Ctx, Part } from "../part.ts";

const MIN = 60_000;
/** How far the birth time can move before the verdict on a part of life changes, in minutes each way, up to half an hour. */
function steadiness(x: Ctx, areas: Area[]) {
  const word = (id: string, s: number) => { const r = rankOf(id, s); return r >= 0.78 ? "flows" : r <= 0.15 ? "asks for care" : "steady"; }, at = new Map<number, Record<string, number>>(), score = (m: number) => at.get(m) ?? (at.set(m, areaScores(x.cast(x.c.ms + m * MIN))), at.get(m)!);
  return Object.fromEntries(areas.map((a) => { const run = (dir: number) => { for (let m = 2; m <= 30; m += 2) if (word(a.id, score(dir * m)[a.id]) !== a.verdict) return m; return 31; }; return [a.id, [run(-1), run(1)]]; }));
}
export const reading: Part = {
  id: "reading", title: "The reading", sa: "फलादेशः", short: true,
  lead: "Eight parts of life, each weighed on the evidence of this chart, for and against. The mark shows where it stands among all births.",
  data(x) {
    const r = read(x.c, x.pick.now), hold = steadiness(x, r.areas), windows = (a: Area) => a.windows.map((w) => ({ when: `${x.my(w.start)} to ${x.my(w.end)}`, lords: w.lords[0] === w.lords[1] ? x.L.graha[w.lords[0]] : `${x.L.graha[w.lords[0]]}, ${x.L.graha[w.lords[1]]}`, why: w.why }));
    return {
      headline: r.headline, nature: r.nature.map((s) => ({ title: s.title, text: s.text, because: s.because })), now: r.now.text, houses: HOUSES.map((h) => h.area), practice: r.practice.map((p) => ({ name: x.L.graha[p.graha], text: p.text, why: p.why })),
      areas: r.areas.map((a) => ({ id: a.id, title: a.title, verdict: a.verdict, rank: Math.round(a.rank * 100), lead: a.lead, up: a.evidence.filter((e) => e.weight > 0), down: a.evidence.filter((e) => e.weight < 0), level: a.evidence.filter((e) => !e.weight), windows: windows(a), throughout: a.throughout ? `${x.L.graha[a.throughout.lord]}'s great period runs to ${x.my(a.throughout.end)}: it ${a.throughout.why}.` : "",
        lighter: a.lighter.map((l) => `${x.my(l.start)} to ${x.my(l.end)}, ${x.L.graha[l.lord]}`), hold: hold[a.id] })),
    };
  },
};
