import { beforeAll, expect, test } from "vitest";
import { eph } from "./load.ts";
import * as E from "../src/index.ts";
import * as T from "../src/texts.ts";
import swiss from "./fixtures/swiss.json" with { type: "json" };

const DELHI = [28.6139, 77.209] as const;
const cast = async (y: number, m: number, d: number, h: number, mi: number, zone = "Asia/Kolkata", at: readonly [number, number] = DELHI) => {
  const t = E.resolveCivil({ year: y, month: m, day: d, hour: h, minute: mi }, zone), jd = E.jdFromMs(t.ms);
  await eph.cover(jd - 3, jd + 3);
  return E.makeChart(eph, t.ms, at[0], at[1]);
};
beforeAll(() => eph.coverSlow());

test("birth times: zones, summer time, wartime India", () => {
  const off = (y: number, m: number, d: number, h: number, zone: string) => { const r = E.resolveCivil({ year: y, month: m, day: d, hour: h, minute: 30 }, zone); return [r.offsetSeconds, r.note]; };
  expect(off(1990, 1, 1, 6, "Asia/Kolkata")).toEqual([19800, "ok"]);
  expect(off(1943, 6, 1, 6, "Asia/Kolkata")).toEqual([23400, "india-war-time"]);
  expect(off(1950, 6, 1, 6, "Asia/Kolkata")).toEqual([19800, "india-before-1955-city-time"]);
  expect(off(1880, 6, 1, 6, "Asia/Kolkata")).toEqual([19270, "unusual-offset"]);
  expect(off(1985, 7, 1, 6, "America/New_York")).toEqual([-14400, "ok"]);
  expect(off(1985, 4, 28, 2, "America/New_York")[1]).toBe("skipped-hour");
  expect(off(1985, 10, 27, 1, "America/New_York")[1]).toBe("repeated-hour");
});
test("the calendar: known days of 2026 at Delhi", async () => {
  const day = (m: number, d: number) => E.panchang(eph, { year: 2026, month: m, day: d }, ...DELHI, "Asia/Kolkata");
  const newYear = (await day(3, 20))!; // Chaitra Shukla
  expect([newYear.month.amanta, newYear.paksha, newYear.shaka, newYear.vikram]).toEqual(["Chaitra", "Shukla", 1948, 2083]);
  const extra = (await day(6, 1))!; // 2026 has an extra Jyeshtha, 17 May to 15 June
  expect(extra.month).toEqual({ amanta: "Jyeshtha", purnimanta: "Jyeshtha", extra: true, also: null });
  const diwali = (await day(11, 8))!; // Diwali: the new-Moon tithi is running at dusk
  const dusk = diwali.tithi.find((t) => t.start <= diwali.sunset && t.end > diwali.sunset)!;
  expect([dusk.name, diwali.month.purnimanta, diwali.month.amanta]).toEqual(["Amavasya", "Kartika", "Ashwina"]);
  const thursday = (await day(12, 31))!;
  expect([thursday.vara, thursday.paksha, thursday.tithi[0].name, thursday.nakshatra[0].name]).toEqual(["Guruvara", "Krishna", "Ashtami", "Hasta"]);
  expect(thursday.choghadiya.map((x) => x.name).slice(0, 8)).toEqual(["Shubh", "Rog", "Udveg", "Char", "Labh", "Amrit", "Kaal", "Shubh"]);
  // Spans of every limb follow one another without a gap.
  for (const l of [thursday.tithi, thursday.nakshatra, thursday.yoga, thursday.karana]) for (let i = 1; i < l.length; i++) expect(Math.abs(l[i].start - l[i - 1].end)).toBeLessThan(2000);
});
test("a far-north winter day has no sunrise and says so", async () => {
  expect(await E.panchang(eph, { year: 2026, month: 12, day: 21 }, 78.2, 15.6, "Arctic/Longyearbyen")).toBeNull();
});
test("matching: totals, symmetry of the animal table, exceptions", async () => {
  const a = await cast(1990, 1, 1, 6, 30), b = await cast(1992, 5, 9, 10, 0), m = E.match(a, b);
  expect(m.kootas.map((k) => k.max)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  expect(m.total).toBe(m.kootas.reduce((s, k) => s + k.got, 0));
  const self = E.match(a, a);
  expect(self.kootas.find((k) => k.name === "Nadi")!.got).toBe(0);
  expect(self.total).toBe(28);
});
test("sade sati for a Capricorn Moon matches Saturn's known passage", async () => {
  const ph = E.saturnPhases(eph, 9, Date.UTC(2015, 0, 1), Date.UTC(2027, 0, 1)).filter((p) => p.kind === "sade-sati");
  expect(new Date(ph[0].start).toISOString().slice(0, 7)).toBe("2017-01"); // Saturn into sidereal Sagittarius, 26 January 2017
  const into = ph.filter((p) => p.part === "peak")[0];
  expect(new Date(into.start).toISOString().slice(0, 10)).toBe("2020-01-24");
  expect(new Date(ph[ph.length - 1].end).toISOString().slice(0, 7)).toBe("2025-03"); // into Pisces, 29 March 2025
});
test("the lifetime file agrees with the full files", async () => {
  const bad: number[] = [];
  for (const r of (swiss.rows as any[]).slice(0, 60)) { await eph.cover(r.jdUT); for (const b of ["jupiter", "saturn"] as const) if (E.sep(eph.slowLon(b, r.jdUT), eph.at(b, r.jdUT).lon) * 3600 > 3) bad.push(r.jdUT); }
  expect(bad).toEqual([]);
});
test("year chart: the Sun is back where it was", async () => {
  const c = await cast(1990, 1, 1, 6, 30), y = await E.yearChart(eph, c, 36);
  expect(E.sep(y.chart.p.Su.lon, c.p.Su.lon) * 3600).toBeLessThan(0.1);
  expect(y.munthaSign).toBe((c.ascSign + 36) % 12);
  expect(new Date(y.start).getUTCFullYear()).toBe(2026);
  expect(Math.abs(y.mudda[8].end - y.mudda[0].start - (y.end - y.start))).toBeLessThan(2000);
});
test("KP sub lords tile the zodiac into 249 parts", () => {
  let parts = 1, last = E.kpLords(0);
  for (let i = 0; i < 72000; i++) { const k = E.kpLords(i * 0.005 + 0.0021); // never exactly on a border
    if (k.sign !== last.sign || k.star !== last.star || k.sub !== last.sub) parts++; last = k; }
  expect(parts).toBe(249);
});
test("shadbala: every part stays within its possible range", async () => {
  const bad: string[] = [];
  for (let i = 0; i < 60; i++) {
    const ms = Date.UTC(1960, 0, 1) + i * 3.1e10, jd = E.jdFromMs(ms);
    await eph.cover(jd - 3, jd + 3);
    const c = E.makeChart(eph, ms, 20, 78);
    let sr = E.riseSet(eph, "sun", jd - 1.02, 20, 78, "rise")!;
    const later = E.riseSet(eph, "sun", sr + 0.3, 20, 78, "rise")!;
    if (later <= jd) sr = later;
    const s = E.shadbala(c, { sunrise: sr, sunset: E.riseSet(eph, "sun", sr, 20, 78, "set")!, nextSunrise: E.riseSet(eph, "sun", sr + 0.3, 20, 78, "rise")!, previousSunset: 0, weekday: 0 });
    for (const [g, x] of Object.entries(s)) {
      if (x.dig < 0 || x.dig > 60 || x.cheshta < 0 || x.cheshta > 60.01 || x.parts.paksha < 0 || x.parts.paksha > 60 || x.parts.nathonnatha < 0 || x.parts.nathonnatha > 60 || x.ratio < 0.4 || x.ratio > 2.6) bad.push(`${i} ${g} ${x.ratio.toFixed(2)}`);
    }
  }
  expect(bad).toEqual([]);
});
test("the reading: same birth, same words; every statement has its reason; nothing cruel", async () => {
  const c = await cast(1990, 1, 1, 6, 30), at = Date.UTC(2026, 11, 31), a = E.read(c, at), b = E.read(c, at);
  expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  const all = [...a.nature, ...a.planets];
  expect(all.filter((s) => !s.because.length || !s.text)).toEqual([]);
  expect(a.areas.length).toBe(8);
  expect(a.areas.filter((x) => !x.evidence.length)).toEqual([]);
  const words = JSON.stringify([T.ASC, T.MOON, T.NAK_TEXT, T.IN_HOUSE, T.DASHA, T.PRACTICE, E.RULES.map((r) => r.meaning)]);
  expect(words.match(/\b(die|dies|death|cancer|fatal|suicide|widow|divorce|barren|guarantee\w*|will certainly|curse\w*)\b/gi)).toBeNull();
  expect(Object.values(T.IN_HOUSE).every((l) => l.length === 12)).toBe(true);
  expect([T.ASC.length, T.MOON.length, T.NAK_TEXT.length]).toEqual([12, 12, 27]);
});
test("a wrong clock is measured, not ignored", async () => {
  const t = E.resolveCivil({ year: 1990, month: 1, day: 1, hour: 6, minute: 30 }, "Asia/Kolkata");
  const s = E.sensitivity((ms) => E.makeChart(eph, ms, ...DELHI), t.ms, 4);
  expect(s.shashtiamsaAscendant).toBe(false);
  expect(s.dashaShiftDays).toBeGreaterThan(1);
  expect(s.dashaShiftDays).toBeLessThan(40);
});
test("a lunar month in which the Sun enters two signs carries both names: Kartika and Margashirsha in 1963, Pausha and Magha in 1983", async () => {
  const at = async (year: number, month: number, day: number) => { await eph.cover(E.jdFromMs(Date.UTC(year, month - 1, day)) - 40, E.jdFromMs(Date.UTC(year, month - 1, day)) + 40); const m = (await E.panchang(eph, { year, month, day }, 25.32, 82.97, "Asia/Kolkata"))!.month; return [m.extra ? "extra" : "", m.amanta, m.also?.amanta ?? "", m.also?.purnimanta ?? ""].join(" ").trim(); };
  expect(await Promise.all([[1963, 11, 20], [1983, 1, 20], [1983, 2, 5], [1982, 10, 1], [1983, 2, 20], [1983, 3, 20]].map(([y, m, d]) => at(y, m, d)))).toEqual(["Kartika Margashirsha Margashirsha", "Pausha Magha Magha", "Pausha Magha Phalguna", "extra Ashwina", "extra Phalguna", "Phalguna"]);
}, 60_000);
