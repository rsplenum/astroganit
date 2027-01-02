/** Returns, praveshas, ingresses and meetings: against Swiss Ephemeris run as a black box (instants in TT, twelve births from 1886 to 2012, 64 north to 55 south), PyJHora for the birth tithi,
 * the leap months every almanac printed, and the worked times of P. V. R. Narasimha Rao's "Vedic Astrology: An Integrated Approach", chapter 27. */
import { beforeAll, describe, expect, test } from "vitest";
import fx from "./fixtures/deep-returns.json" with { type: "json" };
import { eph } from "./load.ts";
import { DAY_MS, DEFAULTS, grahaLon, jdFromMs, makeChart, msFromJd, ttFromUt, type Chart, type Graha } from "../src/index.ts";
import { compress, entries, lunarMonth, lunarNewYear, lunarReturn, MEAN_YEAR, meetings, moonPhase, nest, planetReturns, pravesha, praveshaDays, progression, solarIngress, sunGone, sunriseChart } from "../src/deep/returns.ts";

const rows = fx.rows as any[], all: Chart[] = [], tt = (ms: number) => ttFromUt(jdFromMs(ms)), utc = (...a: [number, number, number, number?, number?, number?]) => Date.UTC(a[0], a[1] - 1, ...(a.slice(2) as [number]));
const apart = (a: number, b: number) => Math.abs(((((a - b) % 360) + 540) % 360) - 180), ARCSEC = 1 / 3600, SECOND = 1 / 86400;
const sun = (c: Chart, ms: number) => grahaLon(eph, "Su", jdFromMs(ms), c.settings), moon = (c: Chart, ms: number) => grahaLon(eph, "Mo", jdFromMs(ms), c.settings);
/** Every mine with the nearest of theirs, seconds apart. */
const worst = (mine: number[], theirs: number[]) => (mine.length === theirs.length ? Math.max(0, ...mine.map((x, i) => Math.abs(tt(x) - theirs[i]) / SECOND)) : Infinity);
beforeAll(async () => {
  for (const r of rows) {
    const [y, m, d, h, mi, lat, lon, tz] = r.birth, ms = Date.UTC(y, m - 1, d, h, mi) - tz * 3600e3;
    await eph.cover(jdFromMs(ms) - 3, jdFromMs(ms) + 3);
    all.push(makeChart(eph, ms, lat, lon));
  }
});

describe("the Sun's return and its parts", () => {
  test("instants as Swiss Ephemeris has them, whole years and parts of them", async () => {
    const off: string[] = [];
    for (const [i, c] of all.entries()) for (const [age, k, want] of rows[i].solar) { const s = Math.abs(ttFromUt(await sunGone(eph, c, 360 * age + k)) - want) / SECOND; if (s > 4) off.push(`${i} ${age} ${k}: ${s.toFixed(1)} s`); }
    expect(off).toEqual([]);
  });
  test("the Sun stands in its birth place to an arcsecond at every age", async () => {
    for (const c of all.slice(0, 9)) for (const age of [1, 7, 33, 60]) { const jd = await sunGone(eph, c, 360 * age); expect(apart(grahaLon(eph, "Su", jd, c.settings), c.p.Su.lon)).toBeLessThan(ARCSEC); }
  });
  // Chapter 27: born 8 March 1967, 5:40 pm; the year of 2000 opens 8 March 4:41:21 am, its second month 7 April 10:38:06 am, the second sixty hours of that month 9 April 11:40:51 pm.
  // Its ephemeris rounds the Sun to an arcsecond, which is 24 seconds of time.
  test("printed times of a year, a month and sixty hours", async () => {
    const ms = utc(1967, 3, 8, 12, 10), IST = 5.5 * 3600e3;
    await eph.cover(jdFromMs(ms) - 3, jdFromMs(ms) + 3);
    const c = makeChart(eph, ms, 26.3, 73 + 4 / 60);
    for (const [arc, want] of [[0, utc(2000, 3, 8, 4, 41, 21)], [30, utc(2000, 4, 7, 10, 38, 6)], [32.5, utc(2000, 4, 9, 23, 40, 51)]]) expect(Math.abs(msFromJd(await sunGone(eph, c, 360 * 33 + arc)) + IST - want) / 1000, String(arc)).toBeLessThan(75);
  });
  test("mean years: the length each book gives", async () => {
    expect(MEAN_YEAR.neelakanthi).toBeCloseTo(365.25875, 6); // 1 day 15 ghati 31 pala 30 vipala over 52 weeks
    expect(MEAN_YEAR.surya).toBeCloseTo(365.258756, 6);
    for (const rule of ["mean", "surya", "neelakanthi"] as const) expect(await sunGone(eph, all[0], 360 * 40 + 90, rule)).toBeCloseTo(all[0].jdUT + 40.25 * MEAN_YEAR[rule], 8);
  });
  test("progression: a day or so for a year", async () => {
    const c = all[1], p = await progression(eph, c, 30), q = await progression(eph, c, 31), n = await progression(eph, c, 12, 10);
    expect(apart(p.chart.p.Su.lon, c.p.Su.lon + 30)).toBeLessThan(ARCSEC);
    expect(p.end).toBe(q.at);
    expect(apart(n.chart.p.Su.lon, c.p.Su.lon + 36)).toBeLessThan(ARCSEC);
    expect((await progression(eph, c, 0)).at).toBe(c.ms);
  });
});

describe("birth tithi, yoga and star come round", () => {
  test("every instant is one Swiss Ephemeris finds, and the angle is that of birth", async () => {
    for (const [i, c] of all.entries()) for (const [n, age] of [30, 37].entries()) for (const kind of ["tithi", "yoga", "nakshatra"] as const) {
      const p = await pravesha(eph, c, kind, age), theirs = rows[i][kind === "nakshatra" ? "moon" : kind][n] as number[], S = sun(c, p.start), M = moon(c, p.start), b = c.p;
      expect(Math.min(...theirs.map((t) => Math.abs(t - tt(p.start)))) / SECOND, `${i} ${age} ${kind}`).toBeLessThan(5);
      expect(kind === "tithi" ? apart(M - S, b.Mo.lon - b.Su.lon) : kind === "yoga" ? apart(M + S, b.Mo.lon + b.Su.lon) : apart(M, b.Mo.lon)).toBeLessThan(2 * ARCSEC);
      // With a hit in the Sun's sign of birth, one is taken, and the nearest to the Sun's own return.
      const back = await sunGone(eph, c, 360 * age), sign = (t: number) => Math.floor(grahaLon(eph, "Su", t - (ttFromUt(back) - back), c.settings) / 30), here = theirs.filter((t) => sign(t) === b.Su.sign);
      expect(p.sameSign).toBe(here.length > 0);
      expect(p.others.length).toBe(Math.max(0, here.length - 1));
      const near = (here.length ? here : theirs).reduce((x, y) => (Math.abs(y - ttFromUt(back)) < Math.abs(x - ttFromUt(back)) ? y : x));
      expect(Math.abs(near - tt(p.start)) / SECOND).toBeLessThan(5);
    }
  });
  test("one year runs into the next, twelve or thirteen months to each", async () => {
    for (const c of [all[2], all[6], all[7], all[9]]) for (const age of [0, 5, 18, 19]) for (const kind of ["tithi", "yoga", "nakshatra"] as const) {
      const p = await pravesha(eph, c, kind, age), q = await pravesha(eph, c, kind, age + 1);
      expect(p.end).toBe(q.start);
      const gaps = [...p.months, p.end].slice(1).map((t, k) => (t - p.months[k]) / DAY_MS), [lo, hi] = kind === "tithi" ? [29.2, 29.9] : kind === "yoga" ? [25, 26] : [27, 27.7];
      expect(Math.min(...gaps), `${kind} ${age}`).toBeGreaterThan(lo);
      expect(Math.max(...gaps), `${kind} ${age}`).toBeLessThan(hi);
    }
  });
  test("by the almanac: same lunar month, same tithi, never the leap one", async () => {
    for (const [i, c] of all.entries()) {
      const born = await lunarMonth(eph, c.ms, c.settings);
      expect(born.leap, String(i)).toBe([1, 4, 7, 10].includes(i)); // the leap months of 1985, 1993, 2012 and 2001
      for (const age of [1, 11, 19, 30]) { const p = await pravesha(eph, c, "tithi", age, { pick: "lunar-month" }); expect([p.month.index, p.month.leap], `${i} ${age}`).toEqual([born.index, false]); }
    }
  });
  test("PyJHora, which also holds to the Sun's sign, picks the same pravesha in 57 years of 60", async () => {
    const off: string[] = [];
    for (const [i, c] of all.entries()) for (const [age, want] of rows[i].vratha) {
      const p = await pravesha(eph, c, "tithi", age), d = tt(p.start) - want;
      if (Math.abs(d) < 0.02) continue;
      // Either the angle came twice in the sign and it took the one further from the Sun's return, or the Sun had not yet reached the sign at the one it took.
      const there = Math.floor(grahaLon(eph, "Su", jdFromMs(p.start) - d, c.settings) / 30) === c.p.Su.sign, back = tt(msFromJd(await sunGone(eph, c, 360 * age)));
      expect(p.sameSign && (there ? p.others.length === 1 && Math.abs(want - back) > Math.abs(tt(p.start) - back) : p.others.length === 0)).toBe(true);
      off.push(`${i}/${age}`);
    }
    expect(off).toEqual(["2/24", "4/1", "5/37"]);
  });
  test("thirty days in a tithi month, twenty-seven in the others", async () => {
    const c = all[4], p = await pravesha(eph, c, "tithi", 20), d = await praveshaDays(eph, c, "tithi", p.months[3]);
    expect(d.length).toBe(30);
    d.forEach((t, k) => expect(apart(moon(c, t) - sun(c, t), c.p.Mo.lon - c.p.Su.lon + 12 * k)).toBeLessThan(2 * ARCSEC));
    expect(d.every((t, k) => !k || (t - d[k - 1] > 0.7 * DAY_MS && t - d[k - 1] < 1.3 * DAY_MS))).toBe(true);
    expect(d[29]).toBeLessThan(p.months[4]);
    expect((await praveshaDays(eph, c, "nakshatra", p.start)).length).toBe(27);
  });
  // Leap months as the almanacs of India kept them, 1982 to 2034.
  test("leap months", async () => {
    const NAMES = ["Chaitra", "Vaishakha", "Jyeshtha", "Ashadha", "Shravana", "Bhadrapada", "Ashvina"];
    for (const [y, m, d, name] of [[2001, 10, 1, "Ashvina"], [2004, 8, 1, "Shravana"], [2007, 6, 1, "Jyeshtha"], [2010, 5, 1, "Vaishakha"], [2012, 9, 1, "Bhadrapada"], [2015, 7, 1, "Ashadha"], [2018, 6, 1, "Jyeshtha"], [2020, 10, 1, "Ashvina"], [2023, 8, 1, "Shravana"], [2026, 6, 1, "Jyeshtha"], [2029, 4, 1, "Chaitra"]] as const) {
      const x = await lunarMonth(eph, utc(y, m, d), DEFAULTS), next = await lunarMonth(eph, x.end + DAY_MS, DEFAULTS), last = await lunarMonth(eph, x.start - DAY_MS, DEFAULTS);
      expect([NAMES[x.index], x.leap, next.index, next.leap, last.leap, last.index], String(y)).toEqual([name, true, x.index, false, false, (x.index + 11) % 12]);
      expect(next.start).toBeCloseTo(x.end, -3);
    }
  });
});

describe("planets", () => {
  const SPAN: Record<string, number> = { Me: 800, Ve: 900, Ma: 1500, Ju: 5200, Sa: 11500 };
  test("every pass over the birth place, in groups of one or three", async () => {
    for (const [i, c] of all.entries()) for (const [g, span] of Object.entries(SPAN)) {
      const from = c.jdUT + 100, r = await planetReturns(eph, c, g as Graha, c.ms + DAY_MS, msFromJd(from + span)), mine = r.flatMap((x) => x.passes.map((p) => p.at)).filter((t) => jdFromMs(t) > from + 260 && jdFromMs(t) < from + span);
      expect(worst(mine, rows[i].planet[g].filter((t: number) => t > ttFromUt(from + 260) && t < ttFromUt(from + span))), `${i} ${g}`).toBeLessThan(g === "Sa" || g === "Ju" ? 120 : 30);
      for (const x of r) {
        expect([1, 3], `${i} ${g}`).toContain(x.passes.length);
        expect(x.passes.map((p) => p.forward)).toEqual(x.passes.length === 3 ? [true, false, true] : [true]);
        expect(x.start).toBe(x.passes[0].at);
      }
      r.forEach((x, k) => { expect(x.cycle).toBe(k + 1); if (k) expect(r[k - 1].end).toBe(x.start); });
    }
  });
  test("the return running at a date is whole, whichever day one asks", async () => {
    // A window that opened after the first pass used to lose the return, or to call its second or third pass the first.
    for (const [i, g] of [[0, "Ju"], [0, "Sa"], [1, "Sa"], [2, "Ju"], [3, "Ma"], [5, "Ma"], [6, "Ve"], [8, "Me"]] as [number, Graha][]) {
      const c = all[i], span = { Ju: 30, Sa: 62, Ma: 9, Ve: 5, Me: 5 }[g as "Ju"] * 365.25, full = await planetReturns(eph, c, g, c.ms, c.ms + span * DAY_MS);
      for (const r of full) for (const days of [1, 90, 200, 330, 500]) {
        const at = r.start + days * DAY_MS;
        if (at >= r.end) continue;
        const now = await planetReturns(eph, c, g, at, at + DAY_MS);
        expect([now.length, now[0]?.cycle, now[0]?.passes.length, Math.abs(now[0]?.start - r.start) < 1000], `${i} ${g} ${r.cycle} +${days}`).toEqual([1, r.cycle, r.passes.length, true]);
      }
    }
  });
  test("the Moon's return", async () => {
    for (const [i, c] of all.entries()) for (const [n, age] of [30, 37].entries()) {
      const at = c.ms + age * 365.25636 * DAY_MS, r = await lunarReturn(eph, c, at), before = (rows[i].moon[n] as number[]).filter((t) => t <= tt(at)).at(-1)!;
      expect(Math.abs(tt(r.at) - before) / SECOND).toBeLessThan(5);
      expect(r.at <= at && at < r.end).toBe(true);
      expect(apart(r.chart.p.Mo.lon, c.p.Mo.lon)).toBeLessThan(2 * ARCSEC);
      const again = await lunarReturn(eph, c, r.end);
      expect(Math.abs(again.at - r.end)).toBeLessThan(200);
    }
  });
  test("meetings and facings", async () => {
    for (const [p, q, angle, a, b, want] of fx.world.meet as any[]) { const m = await meetings(eph, p, q, msFromJd(a), msFromJd(b), DEFAULTS, angle); expect(worst(m.map((x) => x.at), want), `${p} ${q}`).toBeLessThan(600); }
  });
  test("entries into signs, stars and ninths", async () => {
    for (const [g, size, k, a, span] of [["Ju", 30, 2, 2460676.5, 500], ["Sa", 30, 11, 2460676.5, 900], ["Ma", 30, 3, 2460500.5, 400], ["Me", 360 / 27, 20, 2461041.5, 120], ["Ju", 30 / 9, 24, 2460676.5, 700]] as [Graha, number, number, number, number][]) {
      const all = await entries(eph, g, size, msFromJd(a), msFromJd(a + span), DEFAULTS), want = (fx.world.enter as any[]).find((x) => x[0] === g && x[2] === k)[4];
      // Theirs are passes over one edge: mine reach it going forward into k or backward into the part before.
      expect(worst(all.filter((x) => x.into === (x.forward ? k : k - 1)).map((x) => x.at), want), g).toBeLessThan(200);
      const n = Math.round(360 / size);
      all.forEach((x, i) => { if (i) expect((x.into - all[i - 1].into + n) % n).toBe(x.forward ? 1 : n - 1); });
    }
    const moonIn = await entries(eph, "Mo", 30, utc(2026, 1, 1), utc(2026, 3, 1), DEFAULTS), nodes = await entries(eph, "Ra", 30, utc(2020, 1, 1), utc(2026, 1, 1), DEFAULTS);
    expect(moonIn.every((x, i) => x.forward && (!i || x.into === (moonIn[i - 1].into + 1) % 12))).toBe(true);
    expect(nodes.every((x, i) => !x.forward && (!i || x.into === (nodes[i - 1].into + 11) % 12))).toBe(true);
  });
});

describe("charts for the world", () => {
  const S = DEFAULTS;
  test("the Sun's entry into every sign of four years", async () => {
    for (const [y, list] of Object.entries(fx.world.ingress) as [string, [number, number][]][]) for (const [sign, want] of list) {
      const e = await solarIngress(eph, msFromJd(want + 3), S, "month");
      expect(e.sign).toBe(sign);
      expect(Math.abs(tt(e.start) - want) / SECOND, `${y} ${sign}`).toBeLessThan(4);
    }
  });
  test("asked at its own first instant, an entry, a moon or a new year is the one running", async () => {
    // The end of one and the start of the next are the same moment: a chain of them must go forward.
    for (const which of ["month", "aries", "capricorn"] as const) for (const zodiac of ["sidereal", "tropical"] as const) {
      let e = await solarIngress(eph, utc(2026, 2, 10), S, which, zodiac);
      for (let k = 0; k < (which === "month" ? 13 : 4); k++) { const n = await solarIngress(eph, e.end, S, which, zodiac); expect(Math.abs(n.start - e.end), `${which} ${zodiac} ${k}`).toBeLessThan(100); expect(n.sign).toBe(which === "month" ? (e.sign + 1) % 12 : e.sign); e = n; }
    }
    for (const which of ["new", "full"] as const) { let e = await moonPhase(eph, utc(2026, 2, 10), S, which); for (let k = 0; k < 6; k++) { const n = await moonPhase(eph, e.end, S, which); expect(Math.abs(n.start - e.end)).toBeLessThan(100); e = n; } }
    { let m = await lunarMonth(eph, utc(2026, 2, 10), S); for (let k = 0; k < 14; k++) { const n = await lunarMonth(eph, m.end, S); expect(Math.abs(n.start - m.end)).toBeLessThan(100); m = n; } }
    for (const from of ["chaitra", "kartika"] as const) { let e = await lunarNewYear(eph, utc(2026, 2, 10), S, from); for (let k = 0; k < 5; k++) { const n = await lunarNewYear(eph, e.end, S, from); expect(Math.abs(n.start - e.end)).toBeLessThan(100); e = n; } }
  });
  // US Naval Observatory: equinox 20 March 2026 14:46, solstice 21 December 2026 20:50, both UT. Counted from the mean equinox, without nutation, the first came 2.5 minutes late.
  test("equinox and solstice", async () => {
    expect(Math.abs((await solarIngress(eph, utc(2026, 7, 1), S, "aries", "tropical")).start - utc(2026, 3, 20, 14, 46)) / 60e3).toBeLessThan(1.1);
    expect(Math.abs((await solarIngress(eph, utc(2027, 1, 1), S, "capricorn", "tropical")).start - utc(2026, 12, 21, 20, 50)) / 60e3).toBeLessThan(1.1);
    const mid = await solarIngress(eph, utc(2026, 3, 1), S, "aries");
    expect(new Date(mid.start).getUTCFullYear()).toBe(2025);
    expect([mid.name, (await solarIngress(eph, utc(2026, 7, 1), S, "aries", "tropical")).name]).toEqual(["Mesha sankranti", "March equinox"]);
  });
  test("new and full moons of 2026", async () => {
    for (const [which, want] of fx.world.moons as [string, number][]) { const e = await moonPhase(eph, msFromJd(want + 2), S, which as "new"); expect(Math.abs(tt(e.start) - want) / SECOND).toBeLessThan(5); expect((e.end - e.start) / DAY_MS).toBeGreaterThan(29.2); }
  });
  test("lunar new year: 2024 to 2030, and the doubled Chaitra of 2029", async () => {
    // First days of bright Chaitra by the almanacs: 9 April 2024, 30 March 2025, 19 March 2026, 7 April 2027, 27 March 2028; 2029 opens with the leap month.
    for (const [y, m, d] of [[2024, 4, 8], [2025, 3, 29], [2026, 3, 19], [2027, 4, 6], [2028, 3, 26], [2029, 3, 15], [2030, 4, 2]]) { const e = await lunarNewYear(eph, utc(y, 6, 1), S); expect(new Date(e.start).toISOString().slice(0, 10)).toBe(`${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`); expect(e.leap).toBe(y === 2029); }
    // The new moon of Diwali: 1 November 2024, 21 October 2025.
    for (const [y, day] of [[2024, "2024-11-01"], [2025, "2025-10-21"]] as const) expect(new Date((await lunarNewYear(eph, utc(y, 12, 1), S, "kartika")).start).toISOString().slice(0, 10)).toBe(day);
  });
  test("the sunrise that opened the day", async () => {
    for (const c of all) {
      const r = await sunriseChart(eph, c.ms, c, c.settings);
      expect(r).not.toBeNull();
      expect(c.ms - r!.at >= 0 && c.ms - r!.at < 1.02 * DAY_MS).toBe(true);
      expect(apart(r!.chart.asc, r!.chart.p.Su.lon)).toBeLessThan(Math.abs(c.lat) > 60 ? 16 : Math.abs(c.lat) > 50 ? 5 : 2.5);
    }
    expect(await sunriseChart(eph, utc(2024, 12, 25, 12), { lat: 74, lon: 20 })).toBeNull();
  });
});

describe("fitting periods into a span", () => {
  test("shares kept, edges cut, children inside their parents", () => {
    const top = [["a", 0, 30], ["b", 30, 90], ["c", 90, 120]].map(([lord, start, end]) => ({ lord: lord as string, start: start as number, end: end as number, level: 1 }));
    const tree = nest(top, 3, (p) => [0, 1].map((k) => ({ lord: p.lord + k, start: p.start + (k * (p.end - p.start)) / 2, end: p.start + ((k + 1) * (p.end - p.start)) / 2, level: p.level + 1 })));
    const all = compress(tree, 1000, 1240), cut = compress(tree, 0, 60, { start: 15, end: 75 });
    expect(all.map((p) => [p.start, p.end])).toEqual([[1000, 1060], [1060, 1180], [1180, 1240]]);
    expect(all[1].sub![1].sub!.map((p) => [p.lord, p.start, p.end])).toEqual([["b10", 1120, 1150], ["b11", 1150, 1180]]);
    expect(cut.map((p) => [p.lord, p.start, p.end])).toEqual([["a", 0, 15], ["b", 15, 60]]);
    expect(cut[0].sub!.map((p) => [p.lord, p.start, p.end])).toEqual([["a1", 0, 15]]);
    expect(cut[1].sub!.map((p) => [p.lord, p.start, p.end])).toEqual([["b0", 15, 45], ["b1", 45, 60]]);
    expect(compress([], 0, 1)).toEqual([]);
  });
});
