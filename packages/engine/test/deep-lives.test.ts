import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { jdFromMs, makeChart, mod, norm360 } from "../src/index.ts";
import { BODIES, BORN, BORN0, DAY0, DAYS, DaySky, luckOf, SHIFTS, test as trial, testSun } from "../src/deep/lives.ts";
import { eph } from "./load.ts";
const file = (f: string) => new Uint8Array(readFileSync(new URL(`../data/lives/${f}`, import.meta.url))), sky = new DaySky(file("sky.bin"));
/** A steady stream of numbers from 0 to 1, the same every time. */
const dice = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
describe("testing a saying on real lives", () => {
  it("keeps the sky of every day as the engine has it", async () => {
    await eph.cover(jdFromMs(DAY0) , jdFromMs(DAY0 + DAYS * 864e5));
    const wrong: string[] = [];
    for (let d = 3; d < DAYS; d += 1237) {
      const c = makeChart(eph, DAY0 + (d + 0.5) * 864e5, 20, 77), at = new Date(DAY0 + d * 864e5).toISOString().slice(0, 10);
      for (const g of [...BODIES, "Ke"] as const) { if (sky.sign(g, d) !== c.signs[g]) wrong.push(`${at} ${g} sign`); if (sky.star(g, d) !== c.p[g].nak) wrong.push(`${at} ${g} star`); if (["Ma", "Me", "Ju", "Ve", "Sa"].includes(g) && sky.back(g, d) !== c.p[g].retro && Math.abs(c.p[g].speed ?? 1) > 0.02) wrong.push(`${at} ${g} motion`); if (sky.from(g, "Mo", d) !== mod(c.signs[g] - c.signs.Mo, 12) + 1) wrong.push(`${at} ${g} from the Moon`); }
      if (sky.tithi(d) !== Math.floor(norm360(c.p.Mo.lon - c.p.Su.lon) / 12)) wrong.push(`${at} tithi`); if (sky.weekday(d) !== new Date(DAY0 + d * 864e5).getUTCDay()) wrong.push(`${at} weekday`);
    }
    expect(wrong).toEqual([]);
  });
  it("finds nothing in births drawn by lot, and no more often than luck should", () => {
    let far = 0; for (let k = 0; k < 60; k++) { const r = dice(k + 1), c = new Uint8Array(BORN); for (let i = 0; i < 9000; i++) c[Math.floor(r() * BORN)]++; if (trial(c, (d) => sky.sign("Mo", d) === k % 12).luck < 0.05) far++; }
    expect(far).toBeLessThan(9);
  });
  it("finds a link that was put there, and only that one", () => {
    // Nine in ten can be born on any day; the rest only with the Moon in Leo.
    const s = dice(5), c2 = new Uint8Array(BORN); let n = 0; while (n < 12000) { const d = Math.floor(s() * BORN); if (sky.sign("Mo", d + BORN0) !== 4 && s() < 0.1) continue; c2[d]++; n++; }
    expect(trial(c2, (d) => sky.sign("Mo", d) === 4).luck).toBeLessThan(0.0001); expect(trial(c2, (d) => sky.sign("Mo", d) === 11).luck).toBeGreaterThan(0.001);
  });
  it("is not taken in by a calling that grew with the years, nor by the season of birth", () => {
    const r = dice(9), c = new Uint8Array(BORN); let n = 0; while (n < 20000) { const d = Math.floor(Math.sqrt(r()) * BORN), month = new Date(DAY0 + (d + BORN0) * 864e5).getUTCMonth(); if (month > 2 && r() < 0.4) continue; if (c[d] < 255) { c[d]++; n++; } }
    for (const [g, s] of [["Sa", 9], ["Ju", 3], ["Ve", 11], ["Me", 10], ["Ra", 1]] as const) expect(trial(c, (d) => sky.sign(g, d) === s).luck, g).toBeGreaterThan(0.01);
    const even = [...Array(8)].map((_, k) => { const q = dice(100 + k), e = new Uint8Array(BORN); for (let i = 0; i < 20000; i++) e[Math.floor(q() * BORN)]++; return e; });
    expect(testSun(c, even, (d) => sky.sign("Su", d) === 9).luck).toBeLessThan(0.0001);
  });
  it("knows the table of Student's t", () => { expect(luckOf(2.069)).toBeCloseTo(0.05, 3); expect(luckOf(2.807)).toBeCloseTo(0.01, 3); expect(luckOf(0)).toBeCloseTo(1, 6); expect(luckOf(2.262, 9)).toBeCloseTo(0.05, 3); });
  it("moves a group by whole years and keeps its date", () => { expect(SHIFTS).toHaveLength(24); for (const y of SHIFTS) { const a = new Date(DAY0 + (BORN0 + 200) * 864e5), b = new Date(DAY0 + (BORN0 + 200 + Math.round(y * 365.2425)) * 864e5); expect(b.getUTCFullYear() - a.getUTCFullYear()).toBe(y); expect(Math.abs(b.getUTCDate() - a.getUTCDate())).toBeLessThan(2); } });
});
