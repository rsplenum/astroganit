import { beforeAll, describe, expect, it } from "vitest";
import { eph } from "./load.ts";
import fx from "./fixtures/deep-kp.json" with { type: "json" };
import { diff, mod, norm360, sep } from "../src/angle.ts";
import { grahaLon, makeChart, type Chart } from "../src/chart.ts";
import { DAY_MS, jdFromMs } from "../src/time.ts";
import { stays } from "../src/transits.ts";
import { GRAHAS, type Graha } from "../src/zodiac.ts";
import { kpFrame } from "../src/deep/kp-deep.ts";
import * as N from "../src/deep/nadi.ts";

/** Signs as in the book's drawings; an r marks a retrograde planet. */
const draw = (s: string): N.NadiChart => { const p = s.split(" ").map((x) => [x.slice(0, 2), parseInt(x.slice(2)), x.endsWith("r")] as const); return { signs: Object.fromEntries(p.map(([g, n]) => [g, n])) as Record<Graha, number>, retro: p.filter(([, , r]) => r).map(([g]) => g as Graha) }; };
const tie = (n: N.NadiChart, a: Graha, b: Graha) => N.nadiLinks(n, a).filter((l) => l.planet === b).map((l) => `${l.tie}/${l.via}`);
const birth = (r: { birth: number[] }) => { const [y, m, d, h, mi, lat, lon, tz] = r.birth; return { ms: Date.UTC(y, m - 1, d, h, mi) - tz * 3600e3, lat, lon }; };

describe("Bhrigu Nandi Nadi worked charts", () => {
  const one = draw("Su5 Mo8 Ma0r Me6 Ju9 Ve5 Sa6 Ra2 Ke8");
  it("chart 1: what the Master sees between the planets", () => {
    expect(tie(one, "Su", "Sa")).toEqual(["next/place"]); expect(tie(one, "Su", "Ve")).toContain("with/place"); expect(tie(one, "Sa", "Ma")).toContain("facing/place"); expect(tie(one, "Ju", "Mo")).toEqual(["before/place"]);
    expect(N.seats(one, "Ve")).toEqual([{ sign: 5, via: "place" }, { sign: 6, via: "exchange", with: "Me" }]); // Mercury and Venus have exchanged,
    expect(tie(one, "Ve", "Ma")).toContain("facing/exchange"); // so Mars looks at Venus in her own sign.
  });
  it("chart 1: Jupiter's rounds, with the ages the book gives", () => {
    const ju = N.contacts(one, "Ju", 60), at = (sign: number, round: number) => { const c = ju.filter((x) => x.sign === sign)[round - 1]; return [c.from, c.to]; };
    expect(ju.slice(0, 12).filter((c) => c.meets.length).map((c) => c.meets.join("+"))).toEqual(["Ju", "Ma", "Ra", "Su+Ve", "Me+Sa", "Mo+Ke"]);
    expect([at(11, 1), at(0, 1)]).toEqual([[2, 3], [3, 4]]); expect(ju[2].back).toEqual(["Ma"]); // ages 3 to 5: Pisces under retrograde Mars, then Aries
    expect([at(2, 1), at(5, 1), at(6, 1)]).toEqual([[5, 6], [8, 9], [9, 10]]); // the sixth year; the ninth and tenth
    expect([at(2, 2), at(2, 4), at(2, 5), at(9, 4)]).toEqual([[17, 18], [41, 42], [53, 54], [36, 37]]); // 17-18, 41-42, 53, and his own place again at 36
    expect(N.progressed(one, "Ju", 18)).toBe(2);
  });
  it("chart 196: retrograde Jupiter reads from the sign behind, which faces Venus", () => {
    const c = draw("Su2 Mo7 Ma2 Me2 Ju10r Ve3 Sa0 Ra5 Ke11"); expect(tie(c, "Ju", "Ve")).toEqual(["facing/look-back"]); expect(tie({ ...c, retro: [] }, "Ju", "Ve")).toEqual([]);
  });
  it("Saturn and Rahu keep their own pace: Saturn from Pisces is in Virgo a second time at 44-45, Rahu from Aries meets the Sun in Sagittarius at 6-7", () => {
    const c = draw("Su8 Mo7 Ma6 Me8 Ju1 Ve6 Sa11 Ra0 Ke6"), sa = N.contacts(c, "Sa", 60).filter((x) => x.sign === 5)[1], ra = N.contacts(c, "Ra", 20).find((x) => x.meets.includes("Su"))!;
    expect(Math.floor(sa.from)).toBe(44); expect(Math.floor(ra.from)).toBe(6); expect([N.progressed(c, "Ra", 2), N.progressed(c, "Ke", 13), N.progressed(c, "Sa", 3)]).toEqual([11, 6, 1]);
    expect(N.contacts(c, "Sa", 12, "year").map((x) => x.sign)).toEqual([11, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });
  it("directions are the trines; a woman is read from Venus, her husband from Mars", () => {
    expect(N.directionGroups(one).map((d) => d.planets.map((p) => p.planet).join(" "))).toEqual(["Mo Ma Ke", "Su Me Ju Ve", "Me Ve Sa Ra", "Ma"]);
    expect(N.nadiReading(one, true).filter((r) => ["jiva", "marriage"].includes(r.karaka.id)).map((r) => r.planet)).toEqual(["Ve", "Ma"]);
  });
});
describe("the 150 parts", () => {
  it("both cuts, against Santhanam's worked places and PyJHora's edges", () => {
    expect(N.NADI_NAMES.length).toBe(150); expect(N.NADI_EDGES.length).toBe(151); expect(Math.max(...N.NADI_EDGES.map((x, i) => Math.abs(x - fx.nadiEdges[i])))).toBeLessThan(1e-6);
    // Notes in Deva Keralam: Kshama, Vishva, and the 123rd and 99th, each in a movable, a fixed and a dual sign. Vishva in a dual sign is printed 23 deg 12 min, a slip for 22 deg 12 min: its own rule gives the latter.
    const at = (n: number) => [0, 1, 2].map((s) => Math.round(N.nadiSpan(s, n).from * 60));
    const dm = (d: number, m: number) => d * 60 + m;
    expect([at(34), at(37), at(123), at(99)]).toEqual([[dm(6, 36), dm(23, 12), dm(21, 36)], [dm(7, 12), dm(22, 36), dm(22, 12)], [dm(24, 24), dm(5, 24), dm(9, 24)], [dm(19, 36), dm(10, 12), dm(4, 36)]]);
    expect([N.nadiAmsha(6.7).name, N.nadiAmsha(30 + 23.3).name, N.nadiAmsha(60 + 21.7).name]).toEqual(["Kshama", "Kshama", "Kshama"]); expect(N.nadiAmsha(66.65).half).toBe(1); expect(N.nadiLabel(N.nadiAmsha(0.15))).toBe("Aries Vasudha, second half");
  });
  it("there and back for every part of every sign", () => {
    const bad: string[] = [];
    for (const cut of ["even", "uneven"] as const) for (let s = 0; s < 12; s++) { const seen = new Set<number>(); for (let p = 1; p <= 150; p++) { const e = (k: number) => (cut === "even" ? k / 5 : N.NADI_EDGES[k]), a = N.nadiAmsha(s * 30 + (e(p - 1) + e(p)) / 2 - 1e-5, cut), b = N.nadiSpan(s, a.number, cut); seen.add(a.number); if (a.part !== p || Math.abs(b.from - a.from) + Math.abs(b.to - a.to) > 1e-9) bad.push(`${cut} ${s} ${p}`); } if (seen.size !== 150) bad.push(`${cut} ${s}`); }
    expect(bad).toEqual([]);
  });
});
describe("real charts", () => {
  const charts: Chart[] = [];
  beforeAll(async () => { await eph.coverSlow(); for (const r of fx.rows) { const b = birth(r), j = jdFromMs(b.ms); await eph.cover(j - 3, j + 3); charts.push(makeChart(eph, b.ms, b.lat, b.lon)); } await eph.cover(jdFromMs(Date.UTC(2020, 0, 1)), jdFromMs(Date.UTC(2026, 0, 1))); });
  it("Bhrigu Bindu agrees with PyJHora or lies exactly opposite, where it takes the other arc", () => {
    // Its default is the true node.
    const apart = fx.rows.map((r) => sep(N.bhriguBindu(makeChart(eph, birth(r).ms, birth(r).lat, birth(r).lon, { node: "true" })).lon, (r.bhrigu as number[])[0] * 30 + (r.bhrigu as number[])[1])); expect(apart.filter((x) => x > 0.02 && Math.abs(x - 180) > 0.02)).toEqual([]);
  });
  it("crossings of the point, on it and facing it, retrograde ones too", () => {
    const c = charts[0], lon = N.bhriguBindu(c).lon, from = Date.UTC(2020, 0, 2), to = Date.UTC(2025, 11, 30), all = N.passes(eph, c, lon, ["Ju", "Sa", "Ra", "Ke", "Ma"], from, to), off: string[] = [];
    for (const p of all) { const d = diff(grahaLon(eph, p.planet, jdFromMs(p.ms), c.settings), lon + (p.kind === "on" ? 0 : 180)); if (Math.abs(d) > 1e-4) off.push(`${p.planet} ${d}`); }
    expect(off).toEqual([]);
    // Count again by brute force, day by day.
    let n = 0; for (const g of ["Ju", "Sa", "Ra", "Ke", "Ma"] as Graha[]) for (let t = from; t + DAY_MS <= to; t += DAY_MS) { const a = Math.floor(norm360(grahaLon(eph, g, jdFromMs(t), c.settings) - lon) / 180), b = Math.floor(norm360(grahaLon(eph, g, jdFromMs(t + DAY_MS), c.settings) - lon) / 180); if (a !== b) n++; }
    expect(all.length).toBe(n); expect(all.filter((p) => p.planet === "Ke").length).toBe(all.filter((p) => p.planet === "Ra").length);
  });
  it("Bhrigu Chakra: the seventh house comes at 7, 19, 31, 43, 55; each turn has its lord", () => {
    const c = charts[0]; for (const y of [7, 19, 31, 43, 55]) expect(N.chakraYear(c, y).house).toBe(7);
    expect([1, 13, 25, 37, 49, 61, 73, 85, 97].map((y) => N.chakraYear(c, y).turnLord)).toEqual(["Mo", "Me", "Ve", "Su", "Ma", "Ju", "Sa", "Ra", "Ke"]); expect(N.chakraYear(c, 109).turnLord).toBe(null);
    const y = N.chakraYear(c, 30); expect(N.chakraAt(c, y.from)!.year).toBe(30); expect(N.chakraAt(c, y.from - 1)!.year).toBe(29); expect(N.chakraAt(c, c.ms - 1)).toBe(null);
    for (const ch of charts) for (let k = 1; k <= 12; k++) { const z = N.chakraYear(ch, k); for (const t of z.triggers) expect(t.ms >= z.from && t.ms < z.to && ch.signs[t.planet] === z.sign).toBe(true); }
  });
  it("links are mutual, and everything is plain data", () => {
    const back: Record<N.NadiTie, N.NadiTie> = { with: "with", trine: "trine", next: "before", before: "next", facing: "facing", across: "across" }, bad: string[] = [];
    for (const c of charts) {
      const n = N.nadiChart(c); for (const a of GRAHAS) for (const l of N.nadiLinks(n, a)) if (!N.nadiLinks(n, l.planet).some((m) => m.planet === a && m.tie === back[l.tie])) bad.push(`${a} ${l.planet} ${l.tie}`);
      const f = kpFrame(c)!, all = { n, d: N.directionGroups(n), r: N.nadiReading(n), c: N.contacts(n, "Sa"), b: N.bhriguBindu(c), y: N.chakraYear(c, 30), s: N.nadiScript(f), h: N.fullHouses(f), t: N.stayContacts(n, "Sa", stays(eph, "Sa", c.ms, c.ms + 3000 * DAY_MS)) };
      expect(JSON.parse(JSON.stringify(all))).toEqual(all); for (const s of all.s) expect(s.promises.filter((id) => /grave/.test(id))).toEqual([]);
      expect(all.c.slice(0, 12).flatMap((x) => x.meets).length).toBe(9); expect(mod(all.c[12].sign - n.signs.Sa, 12)).toBe(0);
    }
    expect(bad).toEqual([]);
  });
});
