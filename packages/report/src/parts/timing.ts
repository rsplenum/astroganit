/** Where many ways of counting time, each on its own, bring the same matter to the front. */
import { agreement, counts, MATTERS } from "../../../engine/src/deep/agree.ts";
import type { Part } from "../part.ts";

export const timing: Part = {
  id: "timing", title: "Where the periods agree", sa: "दशासंवादः", short: true,
  lead: "Every period system divides a life by its own rule, from its own starting point. When many of them come to the same matter in the same months, an astrologer looks there first.",
  data(x) {
    const { c, L } = x, now = x.pick.now, YEAR = 365.25 * 864e5, list = counts(c, { eph: x.eph, day: x.day }), all = MATTERS.filter((m) => !m.past).map((m) => agreement(c, m, list));
    return {
      of: all[0].systems.length, names: all[0].systems.map((s) => s.name), now: x.age(now),
      rows: all.map((a) => {
        const n = a.share.length, k = 200, line = Array.from({ length: k }, (_, i) => { const p = Math.floor((i * n) / k), q = Math.max(p + 1, Math.floor(((i + 1) * n) / k)); let s = 0; for (let j = p; j < q; j++) s += a.share[j]; return +(s / (q - p)).toFixed(3); });
        const next = agreement(c, a.matter, list, now, now + 15 * YEAR, 3);
        return { name: a.matter.name, line, here: Math.round((a.share[Math.min(n - 1, Math.max(0, Math.round((now - a.from) / a.step)))] ?? 0) * a.systems.length), peaks: a.peaks.map((p) => [x.age(p.start), x.age(p.end)]),
          next: next.peaks.sort((p, q) => p.start - q.start).map((p) => ({ from: x.my(p.start), to: x.my(p.end), count: p.count, rare: p.rare < 0.1 ? "among the strongest tenth of this life" : "", who: p.backers.slice(0, 6).map((b) => `${b.name}: ${b.lords.map((l) => (l.kind === "sign" ? L.rashi[+l.id] : L.graha[l.id as keyof typeof L.graha] ?? l.id)).join(", ")}`), why: p.backers[0]?.why[0] ?? "" })) };
      }),
    };
  },
};
