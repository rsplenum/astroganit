/** Ashtakavarga: points each sign receives, who gave them, what is left after both reductions, and where the slow planets will walk over them. */
import { cut } from "../../../words/cut.ts";
import { binduSet, binduUses, GIVERS, type Giver } from "../../../engine/src/deep/bindus.ts";
import { stays } from "@astroganit/engine";
import type { Part } from "../part.ts";

export const bindus: Part = {
  id: "bindus", title: "Points for every sign", sa: "अष्टकवर्गः",
  lead: "Seven planets and the ascendant each give points to signs at fixed distances from themselves. A planet passing through a sign with many points does well there; 28 is the middle for the whole.",
  async data(x) {
    const { c, L } = x, set = binduSet(c), use = binduUses(set), name = (g: Giver) => (g === "As" ? L.w.lagna ?? "Asc" : L.graha[g]), signs = L.rashi.map(cut), best = [...set.sarva.keys()].sort((a, b) => set.sarva[b] - set.sarva[a]), h = (s: number) => ((s - c.ascSign + 12) % 12) + 1, now = x.pick.now, h1 = (n: number) => set.sarva[(c.ascSign + n - 1) % 12], grp = (id: string) => use.groups.find((g) => g.id === id)!, Y = 365.25 * 864e5;
    await x.eph.cover(2440587.5 + (now - 3 * Y) / 864e5, 2440587.5 + (now + 31 * Y) / 864e5);
    const walk = (["Sa", "Ju"] as const).map((g) => ({ g, name: L.graha[g], stays: stays(x.eph, g, now, now + (g === "Sa" ? 30 : 12) * Y, x.s).filter((s) => s.end - s.start > 20 * 864e5).map((s) => ({ from: x.my(s.start), to: x.my(s.end), sign: L.rashi[s.sign], own: set.rows[g].points[s.sign], all: set.sarva[s.sign] })) }));
    return {
      say: `House ${h(best[0])}, ${L.rashi[best[0]]}, has the most points, ${x.n(set.sarva[best[0]])}; house ${h(best[11])}, ${L.rashi[best[11]]}, the fewest, ${x.n(set.sarva[best[11]])}.`,
      chart: { asc: c.ascSign, signs: c.signs, extra: Object.fromEntries(set.sarva.map((v, i) => [i, [x.n(v)]])) }, signs, houses: signs.map((_, s) => h(s)),
      rows: GIVERS.map((g) => ({ name: name(g), points: set.rows[g].points, total: set.rows[g].total, at: g === "As" ? c.ascSign : c.signs[g] })), sarva: set.sarva, sum: set.sarva.reduce((a, b) => a + b, 0),
      left: GIVERS.filter((g) => g !== "As").map((g) => ({ name: name(g), points: set.rows[g].reduced, total: set.rows[g].left, rasi: set.rows[g].pinda.rasi, graha: set.rows[g].pinda.graha, pinda: set.rows[g].pinda.sum })),
      givers: GIVERS.map((g) => ({ name: name(g), short: GIVERS.map((k) => (k === "As" ? "As" : L.tag[k])), grid: GIVERS.map((k) => set.rows[g].givers.map((l) => l.includes(k))), at: GIVERS.map((k) => (k === "As" ? c.ascSign : c.signs[k])) })),
      uses: [
        ["Income beside effort", `House 11 has ${x.n(h1(11))}, house 10 has ${x.n(h1(10))}. ${h1(11) > h1(10) ? "More comes in than the work asks for." : h1(11) === h1(10) ? "The two are even." : "The work asks for more than comes in."}`],
        ["Income beside spending", `House 12 has ${x.n(h1(12))}. ${h1(11) > h1(12) ? "Income stays ahead of spending." : h1(11) === h1(12) ? "Income and spending are even." : "Spending runs ahead of income."}`],
        ["Houses of wealth", `1, 2, 4, 9, 10 and 11 add up to ${x.n(grp("vitta").points)}; above 164 is held good.`],
        ["Houses of trouble", `6, 8 and 12 add up to ${x.n(grp("trika").points)}; below 76 is held good.`],
        ["Thirds of life", use.parts[0] ? `The ${use.parts[0].best} third has the most: ${[use.parts[0].first, use.parts[0].middle, use.parts[0].last].map((v) => x.n(v)).join(", ")}.` : ""],
        ["Direction", `${use.directions.best.byHouse} by the houses, ${use.directions.best.byTrine} by the trines.`],
        ["Time of day", `The ${use.dayThirds.best === "third" ? "last" : use.dayThirds.best} third of the day, by the Sun's row.`],
      ].filter((r) => r[1]), walk,
    };
  },
};
