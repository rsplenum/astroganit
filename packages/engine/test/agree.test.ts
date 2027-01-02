import { beforeAll, describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import { Ephemeris } from "../src/ephemeris.ts";
import { eph } from "./load.ts";
import { dayFacts } from "../src/depth.ts";
import { makeChart } from "../src/chart.ts";
import { agreement, agreements, counts, matter, MATTERS, ranked, ties } from "../src/deep/agree.ts";
import { rectify } from "../src/deep/rectify.ts";

const at = { ms: Date.UTC(1990, 0, 1, 1, 0), lat: 28.6139, lon: 77.209 }, cast = (min = 0) => makeChart(eph, at.ms + min * 60_000, at.lat, at.lon);
beforeAll(async () => { await eph.cover(2447000, 2462000); await eph.coverSlow(); });
describe("agreement of the period systems", () => {
  it("covers the life without gaps in every system", () => {
    const c = cast(), bad: string[] = [];
    for (const k of counts(c, { eph, day: dayFacts(eph, c, 19800) }, 3)) { if (Math.abs(k.cells[0].start - c.ms) > 1000) bad.push(k.id + " start"); k.cells.forEach((x, i) => { if (i && Math.abs(x.start - k.cells[i - 1].end) > 1000) bad.push(`${k.id} ${i}`); if (x.lords.length !== 3) bad.push(k.id + " depth"); }); }
    expect(bad).toEqual([]);
  });
  it("ranks by time, so the mean rank of a life is a half", () => {
    const c = cast();
    for (const m of MATTERS) for (const k of counts(c)) { const r = ranked(k, ties(c, m)), t = r.reduce((s, x) => s + x.cell.end - x.cell.start, 0); expect(r.reduce((s, x) => s + x.rank * (x.cell.end - x.cell.start), 0) / t).toBeCloseTo(0.5, 6); }
  });
  it("ties the lord, the occupant and the natural planet to the matter", () => {
    const c = cast(), t = ties(c, matter("marriage")); // Sagittarius rising: Mercury rules the 7th, Jupiter sits there
    expect(t.planet.Me.why).toContain("rules the 7th"); expect(t.planet.Ju.why).toContain("sits in the 7th"); expect(t.planet.Ve.why).toContain("is its natural planet"); expect(t.sign[2].why[0]).toBe("is the 7th");
  });
  it("names only peaks inside the years asked for, and never foretells illness or a parting", () => {
    const c = cast(), from = Date.UTC(2027, 0, 1), to = Date.UTC(2042, 0, 1), all = agreements(c, {}, from, to);
    expect(all.map((a) => a.matter.id)).not.toContain("strain"); expect(all.map((a) => a.matter.id)).not.toContain("parting");
    for (const a of all) for (const p of a.peaks) { expect(p.start).toBeGreaterThan(from - a.step); expect(p.end).toBeLessThan(to + 2 * a.step); expect(p.count / p.of).toBeCloseTo(p.share, 6); expect(p.backers.length).toBe(p.count); }
  });
});
describe("birth time from events", () => {
  it("finds a hidden birth time when the events are made to fit it, and says chance would not", async () => {
    const hid = cast(23), list = counts(hid, { eph, day: dayFacts(eph, hid, 19800) }, 3, 45), year = 365.25 * 864e5;
    // Dates that suit the hidden time: for each matter, the day when most systems rank it highest.
    const events = ["marriage", "children", "work", "home", "learning", "travel", "fortune", "money"].map((id) => { const rows = list.map((k) => ranked(k, ties(hid, matter(id)))); let best = { ms: 0, v: -1 }; for (let ms = hid.ms + 18 * year; ms < hid.ms + 44 * year; ms += 5 * 864e5) { const v = rows.reduce((s, r) => s + r.find((x) => ms >= x.cell.start && ms < x.cell.end)!.rank, 0); if (v > best.v) best = { ms, v }; } return { matter: id, ms: best.ms }; });
    const r = await rectify(eph, at, events, { window: 40, step: 120, trials: 60, offsetSeconds: 19800 });
    expect(r.chance).toBeLessThan(0.05); expect(Math.abs((r.stretches[0].best - hid.ms) / 60_000)).toBeLessThanOrEqual(4);
    expect(r.held).toBeGreaterThan(0.5); expect(r.within).toBeLessThan(25);
  }, 60_000);
  it("works when all that has happened fell in childhood, on files not yet loaded", async () => {
    const fresh = new Ephemeris((f) => readFile(new URL("../data/eph/" + f, import.meta.url))), born = Date.UTC(1955, 4, 12, 3, 30), year = 365.25 * 864e5;
    const r = await rectify(fresh, { ms: born, lat: 28.6, lon: 77.2 }, [4, 10].map((a, i) => ({ matter: ["sibling", "home"][i], ms: born + a * year })), { window: 4, step: 120, trials: 40, offsetSeconds: 19800 });
    expect(r.held).toBeGreaterThanOrEqual(0); expect(r.chance).toBeGreaterThan(0);
  }, 60_000);
  it("says so when the dates mean nothing", async () => {
    const events = [1995, 2001, 2009, 2013, 2021].map((y, i) => ({ matter: ["home", "learning", "work", "marriage", "children"][i], ms: Date.UTC(y, (i * 5) % 12, 9) }));
    expect((await rectify(eph, at, events, { window: 30, step: 180, trials: 60, offsetSeconds: 19800 })).chance).toBeGreaterThan(0.1);
  }, 60_000);
});
describe("agreement is steady", () => { it("gives the same answer twice", () => { const c = cast(), l = counts(c), a = agreement(c, matter("work"), l), b = agreement(c, matter("work"), l); expect(a.peaks).toEqual(b.peaks); }); });
