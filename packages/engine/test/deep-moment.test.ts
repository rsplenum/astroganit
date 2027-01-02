import { describe, expect, it } from "vitest";
import { dayFacts, jdFromMs, makeChart, NAKSHATRAS, whenReaches } from "../src/index.ts";
import { grahaLon } from "../src/chart.ts";
import { HOT, moment, NECTAR, POISON } from "../src/deep/moment.ts";
import { eph } from "./load.ts";
const at = async (iso: string, who = {}, lat = 10.52, lon = 76.21) => { const ms = Date.parse(iso + "+05:30"); await eph.cover(jdFromMs(ms) - 60, jdFromMs(ms) + 60); const c = makeChart(eph, ms, lat, lon); return { c, m: moment(eph, c, dayFacts(eph, c, 19800)!, who) }; }, has = (m: { faults: { id: string }[] }, id: string) => m.faults.some((f) => f.id === id);
describe("the moment of a question, Prasna Marga 2.16-21", () => {
  it("keeps the printed tables", () => {
    expect([HOT.length, NECTAR.length, POISON.length]).toEqual([27, 27, 27]); expect(HOT[8]).toEqual([21, 30]); expect(NECTAR[8]).toBe(56); expect(POISON[8]).toBe(32);
    // Nectar begins 24 ghatis after poison, save for two stars where that would pass the star's end or the verse sets it apart.
    expect(NECTAR.map((n, i) => (n - POISON[i] === 24 ? "" : NAKSHATRAS[i].en)).filter(Boolean)).toEqual(["Ashwini", "Rohini"]);
  });
  it("turns poisoned, hot and sweet at the very minute the star says", async () => {
    await eph.cover(jdFromMs(Date.UTC(2026, 0, 1)), jdFromMs(Date.UTC(2026, 3, 1))); const mo = (t: number) => grahaLon(eph, "Mo", t); let seen = 0;
    for (let s = 0, t = jdFromMs(Date.UTC(2026, 0, 20)); s < 27; s++) {
      const star = Math.floor(mo(t) / (40 / 3)), a = whenReaches(mo, ((star + 1) % 27) * (40 / 3), t, 13.1764), b = whenReaches(mo, ((star + 2) % 27) * (40 / 3), a + 0.4, 13.1764), n = (star + 1) % 27, when = (g: number) => a + ((b - a) * g) / 60;
      const ask = (g: number) => { const c = makeChart(eph, (when(g) - 2440587.5) * 864e5, 28.6, 77.2), m = moment(eph, c, dayFacts(eph, c, 19800)!); return [has(m, "visha"), has(m, "hot"), m.blessings.some((x) => x.id === "nectar")]; };
      expect([ask(POISON[n] - 0.05)[0], ask(POISON[n] + 0.05)[0], ask(POISON[n] + 3.95)[0], ask(POISON[n] + 4.05)[0]], NAKSHATRAS[n].en).toEqual([false, true, true, false]);
      expect([ask(HOT[n][0] + 0.05)[1], ask(HOT[n][1] - 0.05)[1], ask(HOT[n][0] + (HOT[n][0] ? -0.05 : HOT[n][1] + 0.05))[1]], NAKSHATRAS[n].en).toEqual([true, true, false]); expect([ask(NECTAR[n] - 0.05)[2], ask(NECTAR[n] + 0.05)[2]], NAKSHATRAS[n].en).toEqual([false, true]);
      t = a + 0.01; seen++;
    }
    expect(seen).toBe(27);
  });
  it("finds the balance of Sun and Moon in the stars the book's own rough list gives for each month", async () => {
    // Sun in Aries or Libra: Magha and Shatabhisha; and so on. The list is rough and was made when the equinox stood five degrees on, so a near star may hold it instead.
    const LIST = [[9, 23], [21, 7], [19, 5], [3, 17], [1, 14], [26, 12]], off: string[] = []; await eph.cover(jdFromMs(Date.UTC(2026, 2, 1)), jdFromMs(Date.UTC(2027, 4, 1)));
    let n = 0; for (let t = jdFromMs(Date.UTC(2026, 3, 14, 6)); t < jdFromMs(Date.UTC(2027, 3, 14)); t += 0.5) { const c = makeChart(eph, (t - 2440587.5) * 864e5, 10.5, 76.2), m = moment(eph, c, dayFacts(eph, c, 19800)!); if (!has(m, "half-circle")) continue; n++; const near = [-4, 0, 4].map((x) => Math.floor(((c.p.Su.lon + x + 360) % 360) / 30) % 6).flatMap((q) => LIST[q]).some((s) => { const d = Math.abs(s - c.p.Mo.nak); return Math.min(d, 27 - d) <= 3; }); if (!near) off.push(`${new Date(c.ms).toISOString()} ${c.signs.Su} ${c.p.Mo.nak}`); }
    expect(n).toBeGreaterThan(40); expect(off).toEqual([]);
  });
  it("finds the star of one bolt as in the worked example: Sun at 116°, the 19th star", async () => {
    await eph.cover(jdFromMs(Date.UTC(2026, 7, 1)), jdFromMs(Date.UTC(2026, 8, 20))); const su = whenReaches((t) => grahaLon(eph, "Su", t), 116, jdFromMs(Date.UTC(2026, 7, 5)), 0.9856), found = new Set<number>();
    // The book's list from Mula: itself, the 2nd, 7th, 10th, 11th, 14th, 16th, 18th and 20th. Sun within two degrees of the example.
    const want = [1, 2, 7, 10, 11, 14, 16, 18, 20].map((n) => (18 + n - 1) % 27).sort((a, b) => a - b); expect(want).toEqual([0, 1, 4, 6, 8, 10, 18, 19, 24]);
    for (let t = su - 2; t < su + 2; t += 0.25) { const c = makeChart(eph, (t - 2440587.5) * 864e5, 10.5, 76.2); if (Math.floor((360 - c.p.Su.lon) / (40 / 3)) !== 18) continue; const d = dayFacts(eph, c, 19800)!, m = moment(eph, c, d), light = t >= d.sunrise && t < d.sunset; expect(has(m, "ekargala")).toBe(light && want.includes(c.p.Mo.nak)); found.add(c.p.Mo.nak); }
    expect(found.size).toBeGreaterThan(2);
  });
  it("knows an eclipse, a solar entry, midnight and the asker's own stars", async () => {
    expect(has((await at("2026-08-13T10:00")).m, "eclipse")).toBe(true); expect(has((await at("2026-08-12T10:00")).m, "eclipse")).toBe(false); expect(has((await at("2026-08-17T10:00")).m, "eclipse")).toBe(false);
    expect(has((await at("2026-01-14T12:00")).m, "entry")).toBe(true); expect(has((await at("2026-01-20T12:00")).m, "entry")).toBe(false); expect(has((await at("2026-01-21T00:30")).m, "midnight")).toBe(true);
    const { c, m } = await at("2026-02-10T09:00", { star: 0, moon: 0, asc: 0 }), n = (c.p.Mo.nak % 9) + 1; expect(has(m, "own-star")).toBe([3, 5, 7].includes(n)); expect(has(m, "own-moon")).toBe(c.signs.Mo === 7); expect(m.of.faults).toBe(22);
  });
});
