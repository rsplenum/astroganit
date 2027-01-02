import { beforeAll, describe, expect, it } from "vitest";
import { eph } from "./load.ts";
import fx from "./fixtures/deep-kp.json" with { type: "json" };
import { norm360, sep } from "../src/angle.ts";
import { makeChart, type Chart } from "../src/chart.ts";
import { significators } from "../src/kp.ts";
import { jdFromMs } from "../src/time.ts";
import { GRAHAS, type Graha } from "../src/zodiac.ts";
import * as K from "../src/deep/kp-deep.ts";

const AT: Graha[] = ["Su", "Mo", "Ma", "Me", "Ju", "Ve", "Sa", "Ra", "Ke"];
const at = async (ms: number, lat: number, lon: number): Promise<Chart> => { const jd = jdFromMs(ms); await eph.cover(jd - 3, jd + 3); return makeChart(eph, ms, lat, lon, { ayanamsa: "kp" }); };

describe("the 249 numbers", () => {
  it("the rule gives the printed table", () => {
    expect(K.KP_TABLE.length).toBe(249);
    expect([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((s) => K.KP_TABLE.filter((n) => n.sign === s).length)).toEqual([22, 19, 21, 21, 22, 19, 21, 21, 22, 19, 21, 21]);
    const at = (n: number) => { const t = K.KP_TABLE[n - 1]; return [t.sign, t.signLord, t.starLord, t.sub]; };
    expect([at(70), at(153), at(236)]).toEqual([[3, "Mo", "Sa", "Su"], [7, "Ma", "Sa", "Su"], [11, "Ju", "Sa", "Su"]]);
    expect([K.kpNumberOf(279 + 58 / 60), K.kpNumberOf(280 + 3 / 60), K.kpNumberOf(281 + 8 / 60)]).toEqual([194, 195, 196]);
    expect([K.kpNumberOf(0), K.kpNumberOf(359.999), K.kpNumberOf(360)]).toEqual([1, 249, 1]);
    K.KP_TABLE.forEach((t, i) => { expect(t.from).toBeCloseTo(i ? K.KP_TABLE[i - 1].to : 0, 9); expect(K.kpNumberOf(t.from)).toBe(t.number); });
  });
  it("the finer numbers: 2,193, each inside its own of the 249", () => {
    const fine = K.kpFine(); expect(fine.length).toBe(2193);
    fine.forEach((t, i) => { expect(t.from).toBeCloseTo(i ? fine[i - 1].to : 0, 9); const p = K.kpPoint((t.from + t.to) / 2), big = K.KP_TABLE[p.number - 1]; expect([t.sign, t.starLord, t.sub, t.subSub]).toEqual([p.sign, p.starLord, p.subs[0], p.subs[1]]); expect([big.sub, big.sign]).toEqual([t.sub, t.sign]); });
    expect(fine.at(-1)!.to).toBeCloseTo(360, 9);
  });
  it("PyJHora's table, to a second of arc, but for three misprinted edges", () => {
    const wrong = fx.table249.flatMap(([sign, from, to, a, b, c], i) => {
      const t = K.KP_TABLE[i], ok = t.sign === sign && t.signLord === AT[a] && t.starLord === AT[b] && t.sub === AT[c] && Math.abs(t.from - sign * 30 - from) < 3e-4 && Math.abs(t.to - sign * 30 - to) < 3e-4;
      return ok ? [] : [t.number];
    });
    // Three inner edges of its table break the years rule that its other 246 entries keep (171 ends at 5.8889 where the Mars sub of a Ketu star ends at 5.5556).
    expect(wrong).toEqual([171, 172, 201, 202, 212, 213]);
  });
  it("five levels of lords under the star", () => {
    const wrong = fx.lords.filter(([lon, , ...rest]) => { const p = K.kpPoint(lon); return [p.signLord, p.starLord, ...p.subs].map((g) => AT.indexOf(g)).join() !== rest.join(); }).map((r) => r[0]);
    expect(wrong).toEqual([]);
  });
});

describe("cusps against Swiss Ephemeris", () => {
  it("a number that starts a sign puts the first house in that sign, at any hour", async () => {
    const edges = K.KP_TABLE.filter((t) => Math.abs(t.from / 30 - Math.round(t.from / 30)) < 1e-9), wrong: string[] = []; expect(edges.length).toBe(12);
    for (let i = 0; i < 40; i++) { const c = await at(Date.UTC(2027, 0, 2, 5) + i * 7.3 * 36e5, 8 + i * 0.6, 77.2); for (const t of edges) { const f = K.kpFrame(c, { number: t.number })!; if (f.cusps[0].signLord !== t.signLord || f.cusps[6].sign !== (t.sign + 6) % 12) wrong.push(`${i} ${t.number}`); } }
    expect(wrong).toEqual([]);
  });
  it("birth cusps under both KP ayanamsas, and cusps solved from a number", async () => {
    const wrong: string[] = [];
    for (const r of fx.rows) {
      const [y, m, d, h, mi, lat, lon, tz] = r.birth, c = await at(Date.UTC(y, m - 1, d, h, mi) - tz * 36e5, lat, lon);
      for (const k of ["old", "new"] as const) K.kpFrame(c, { ayanamsa: k })!.cusps.forEach((x, i) => { if (sep(x.lon, r[k].cusps[i]) > 3e-4) wrong.push(`${r.birth} ${k} ${i + 1}`); });
      for (const [n, cusps] of r.horary as [number, number[]][]) {
        const f = K.kpFrame(c, { number: n })!; expect(f.cusps[0].number).toBe(n); const t = K.KP_TABLE[n - 1]; expect([f.cusps[0].sign, f.cusps[0].signLord, f.cusps[6].sign]).toEqual([t.sign, t.signLord, (t.sign + 6) % 12]);
        f.cusps.forEach((x, i) => { if (sep(x.lon, cusps[i]) > 3e-4) wrong.push(`${r.birth} number ${n} ${i + 1}`); });
      }
    }
    expect(wrong).toEqual([]);
  });
  it("Krishnamurti's printed ayanamsa, to the minute", () => {
    const jd = (y: number) => jdFromMs(Date.UTC(y, 0, 1)), off = ([y, m]: number[]) => Math.abs(K.kpAyanamsa("old", jd(y)) * 60 - 1380 - m);
    expect([[1960, 12], [1963, 15], [1965, 16], [1970, 20], [1980, 29], [1990, 37], [2000, 46], [2001, 47]].filter((x) => off(x) > 0.6)).toEqual([]);
    expect((K.kpAyanamsa("new", jd(2000)) - K.kpAyanamsa("old", jd(2000))) * 60).toBeCloseTo(1.19, 1);
  });
});

describe("worked examples in KP II", () => {
  it("3 November 1939, 6.02 p.m. (272-273): every star and sub lord, and the ruling planets of 23 May 1966", async () => {
    const f = K.kpFrame(await at(Date.UTC(1939, 10, 3, 12, 32), 13.08, 80.27))!, of = (g: Graha) => `${f.planets[g].starLord}/${f.planets[g].subs[0]}`;
    expect(AT.map(of)).toEqual(["Ra/Ve", "Sa/Sa", "Ma/Ju", "Sa/Ve", "Sa/Me", "Ju/Ra", "Ke/Mo", "Ma/Mo", "Ke/Ra"]);
    expect([Math.round(f.asc), f.planets.Sa.house, f.planets.Ke.house]).toEqual([24, 12, 12]);
    const ms = Date.UTC(1966, 4, 23, 13, 12); await at(ms, 13.08, 80.27);
    const r = K.rulingPlanets(eph, ms, 13.08, 80.27, 19800)!, by = Object.fromEntries(r.list.map((x) => [x.role, x.planet]));
    expect([by.day, by["Moon star"], by["Moon sign"], by["ascendant sign"], by["ascendant star"]]).toEqual(["Mo", "Ra", "Me", "Ma", "Sa"]);
  });
  it("12 March 1965, 5.30 p.m., Ahmedabad, number 33 of 108 (280-281): the houses of the planets", async () => {
    const f = K.kpFrame(await at(Date.UTC(1965, 2, 12, 12, 0), 23.03, 72.62), { asc: 100 + 20 / 3 })!;
    expect(Object.fromEntries(AT.map((g) => [g, f.planets[g].house]))).toEqual({ Ma: 2, Ke: 5, Sa: 8, Ve: 8, Su: 8, Me: 9, Ju: 10, Ra: 11, Mo: 12 });
    expect([f.planets.Mo.starLord, f.planets.Mo.subs[0], f.planets.Ra.starLord, f.planets.Sa.starLord]).toEqual(["Ju", "Ju", "Ma", "Ra"]);
    expect([f.cusps[2].signLord, f.cusps[11].signLord]).toEqual(["Me", "Me"]); // Mercury rules 3 and 12
    expect(f.planets.Ju.rules).toEqual([6, 9]);
    const travel = K.KP_QUESTIONS.find((q) => q.id === "travel")!; // the book reads 3, 9 and 12 through the Moon's star and sign lords
    expect(K.housesOf(f, "Mo").filter((h) => travel.want.includes(h))).toEqual([9, 12]);
  });
});

describe("significators, questions, periods", () => {
  let c: Chart, f: K.KpFrame;
  beforeAll(async () => { c = await at(Date.UTC(1990, 0, 1, 1, 0), 28.6139, 77.209); f = K.kpFrame(c)!; });
  it("grades follow their definitions and the shorter table already in kp.ts", () => {
    const rows = K.houseSignificators(f), short = significators(c)!;
    rows.forEach((r, i) => {
      expect(r.grades.slice(0, 4)).toEqual(short[i].grades);
      for (const g of r.grades[0]) expect(f.planets[f.planets[g].starLord].house).toBe(r.house);
      expect(new Set(r.order).size).toBe(r.order.length);
      for (const g of [...r.grades[0], ...r.grades[1]]) expect(r.order).toContain(g);
    });
  });
  it("a planet stands for its star lord's house first, and a node brings its agents", () => {
    for (const g of GRAHAS) {
      const s = K.signifies(f, g); expect(s[0]).toMatchObject({ via: "star-occupies" });
      expect(s.map((x) => x.house)).toContain(f.planets[g].house);
      expect(new Set(s.map((x) => x.house)).size).toBe(s.length);
    }
    const a = K.nodeAgency(f, "Ra"); expect(a.actsFor).toContain(f.planets.Ra.signLord);
    for (const g of a.together) expect(f.planets[g].sign).toBe(f.planets.Ra.sign);
  });
  it("verdicts are consistent, and health gets none", () => {
    for (const q of K.KP_QUESTIONS) {
      const v = K.kpVerdict(f, q); expect(v.subLord).toBe(f.cusps[q.cusp - 1].subs[0]);
      expect(q.want.filter((h) => q.against.includes(h))).toEqual([]);
      if (q.grave) expect(v.verdict).toBeNull(); else expect(v.verdict).toBe(v.for.length ? (v.verdict === "mixed" ? "mixed" : "promised") : v.against.length ? "denied" : "silent");
    }
    expect(K.KP_QUESTIONS.find((q) => q.id === "recovery")!.grave).toBe(true);
  });
  it("four steps, links, fruitful planets and windows", () => {
    for (const g of GRAHAS) { const s = K.fourStep(f, g); expect([s[0].planet, s[1].planet, s[2].planet, s[3].planet]).toEqual([g, f.planets[g].starLord, f.planets[g].subs[0], f.planets[f.planets[g].subs[0]].starLord]); expect(s[1].full).toContain(f.planets[s[1].planet].house); }
    const links = K.cuspLinks(f); expect(links.length).toBe(12); for (const l of links) for (const h of l.sameSub) expect(links[h - 1].sameSub).toContain(l.house);
    const q = K.KP_QUESTIONS[0], from = Date.UTC(2010, 0, 1), to = Date.UTC(2025, 0, 1), w = K.kpWindows(f, c, q, from, to); expect(w.length).toBeGreaterThan(0);
    w.forEach((x, i) => { expect(x.start).toBeLessThan(x.end); if (i) expect(x.start).toBeGreaterThanOrEqual(w[i - 1].end - 1); for (const l of x.lords) expect(K.housesOf(f, l).some((h) => q.want.includes(h))).toBe(true); });
    const h = K.kpHorary(eph, c.ms, c.lat, c.lon, 19800, 70, q)!; expect(h.frame.number).toBe(70); expect(sep(h.frame.asc, K.KP_TABLE[69].from)).toBeLessThan(1e-6);
    expect(norm360(h.frame.fortuna.lon - h.frame.asc)).toBeCloseTo(norm360(h.frame.planets.Mo.lon - h.frame.planets.Su.lon), 6);
    expect(K.kpFrame(c, { number: 250 })).toBeNull();
    expect(JSON.parse(JSON.stringify(h))).toEqual(h);
  });
  it("no Placidus houses, no KP chart", async () => { expect(K.kpFrame(await at(Date.UTC(1990, 5, 1), 70, 20))).toBeNull(); });
});
