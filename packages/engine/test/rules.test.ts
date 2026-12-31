/** Rules checked on real births: each case was found by an independent reading of the source verse, not by this code. All at Delhi, Indian time. */
import { beforeAll, expect, test } from "vitest";
import rarity from "../src/rarity.json" with { type: "json" };
import { eph } from "./load.ts";
import * as E from "../src/index.ts";

const cast = async (y: number, m: number, d: number, h: number, mi: number, s = {}) => { const ms = Date.UTC(y, m - 1, d, h, mi) - 19_800_000, jd = E.jdFromMs(ms); await eph.cover(jd - 3, jd + 3); return E.makeChart(eph, ms, 28.61, 77.21, s); };
const has = (c: E.Chart, id: string) => E.yogas(c).find((y) => y.id === id);
beforeAll(async () => { await eph.coverSlow(); });

test("Shakata is counted from Jupiter to the Moon", async () => {
  expect(has(await cast(1985, 1, 19, 1, 56), "shakata")).toBeTruthy();
  expect(has(await cast(1988, 3, 23, 11, 18), "shakata")).toBeFalsy();
  // Three houses in twelve, less the four angles in twelve: one birth in six.
  expect(Math.abs((rarity.share as any).shakata - 1 / 6)).toBeLessThan(0.02);
});
test("an exchange with a hard house is not praised", async () => {
  const c = await cast(1988, 10, 20, 10, 49), y = has(c, "dainya")!;
  expect(y.group).toBe("trial"); expect(y.because.join()).toMatch(/12/); expect(has(c, "parivartana")).toBeFalsy();
});
test("a cancelled debility is graded by what lifts it, and weighs less in the reading", async () => {
  const c = await cast(1996, 12, 29, 12, 44), l = E.lifted(c, "Ju")!;
  expect(c.p.Ju.dignity).toBe("debilitated"); expect(l).toBeTruthy(); expect(l.by).not.toContain("Ju");
  expect(has(await cast(1989, 11, 2, 13, 42), "neechabhanga")).toBeTruthy();
  const lines = E.read(c, Date.UTC(2027, 0, 1)).areas.flatMap((a) => a.evidence).filter((e) => /lord Jupiter is in its weakest/.test(e.text));
  expect(lines.length).toBeGreaterThan(0); expect(lines.every((e) => e.weight === -1 && /eased/.test(e.text))).toBe(true);
});
test("weak planets make a hard yoga press more, not less", async () => {
  const y = has(await cast(1990, 3, 21, 17, 32), "daridra")!; expect(y.group).toBe("trial"); expect(y.strength).toBe("strong");
});
test("Mahabhagya needs day with odd signs or night with even", async () => {
  expect(has(await cast(1985, 1, 1, 6, 30), "mahabhagya")).toBeFalsy();
  expect(Math.abs((rarity.share as any).mahabhagya - 1 / 8)).toBeLessThan(0.02);
});
test("Vasumati counts from the ascendant too; Saraswati needs Jupiter well placed", async () => {
  expect(has(await cast(1986, 1, 29, 11, 3), "vasumati")).toBeTruthy(); expect(has(await cast(2009, 5, 2, 19, 56), "saraswati")).toBeFalsy();
});
test("lords that guard their own house and planets good for the ascendant get credit", async () => {
  const v = E.read(await cast(1992, 10, 11, 6, 44), Date.UTC(2027, 0, 1)).areas.find((a) => a.id === "marriage")!;
  expect(v.evidence.some((e) => /7th lord Jupiter looks at its own house/.test(e.text) && e.weight === 1)).toBe(true);
  const t = await cast(1985, 1, 2, 15, 22); expect(t.ascSign).toBe(1); expect(t.p.Sa.house).toBe(7);
  expect(E.read(t, Date.UTC(2027, 0, 1)).areas.find((a) => a.id === "marriage")!.evidence.find((e) => /^Saturn, the best planet/.test(e.text))!.weight).toBe(2);
});
test("the best planet for each ascendant is the one that rules an angle and a trine", () => {
  for (let s = 0; s < 12; s++) for (const g of E.SEVEN) {
    const hs = E.LORDS.flatMap((l, sign) => (l === g ? [E.houseFrom(sign, s)] : [])), both = hs.some((h) => [4, 7, 10].includes(h)) && hs.some((h) => [5, 9].includes(h));
    expect(E.lordship({ ascSign: s } as E.Chart, g) === "yoga", `${E.SIGNS[s].en} ${g}`).toBe(both);
  }
});
test("with no birth time nothing rests on the ascendant", async () => {
  let births = 0;
  for (let i = 0; i < 40; i++) {
    const c = await cast(1950 + i, 1 + (i % 12), 1 + (i % 28), 12, 0, { lagna: "moon" }), r = E.read(c, Date.UTC(2027, 0, 1)), text = JSON.stringify([r.headline, r.nature, r.planets, r.now, r.yogas, r.doshas.map((d) => ({ ...d, open: "" })), r.areas]);
    expect(text).not.toMatch(/ascendant|rising|lagna/i); expect(r.now.chain).toEqual([]); expect(r.areas.every((a) => a.windows.length === 0)).toBe(true);
    // What it does say must hold at every hour the Moon keeps its star: compare with the same sky and each sign rising.
    for (const y of r.yogas) for (let s = 0; s < 12; s++) expect(E.yogas(E.turned(c, s)).some((x) => x.id === y.id), `${y.id} ${s}`).toBe(true);
    for (const y of r.yogas) { expect(y.because.length, y.id).toBeGreaterThan(0); for (const x of y.because) if (!/whatever the hour/.test(x)) for (let s = 0; s < 12; s++) expect(E.yogas(E.turned(c, s)).find((o) => o.id === y.id)!.because, `${y.id} ${s}`).toContain(x); }
    // Mars from the ascendant cannot be ruled out, so it is never simply "absent".
    expect(r.doshas.find((d) => d.id === "mangal")!.open).toMatch(/birth time/); expect(JSON.stringify(r.planets.find((p) => p.graha === "Mo")!.because)).not.toMatch(/°|quarter/);
    births++;
  }
  expect(births).toBe(40);
});
test("a planet that is weak where it sits is never counted as a strength there", async () => {
  const c = await cast(1999, 4, 21, 19, 13), m = E.read(c, Date.UTC(2027, 0, 1)).areas.find((a) => a.id === "marriage")!;
  expect(c.ascSign).toBe(6); expect(c.p.Sa.house).toBe(7); expect(c.p.Sa.dignity).toBe("debilitated"); expect(c.p.Sa.combust).toBe(true);
  expect(m.evidence.find((e) => /^Saturn.*is in the 7th/.test(e.text))!.weight).toBe(-1); expect(m.evidence.some((e) => /Mangal dosha stands/.test(e.text) && e.weight === -2)).toBe(true); expect(m.verdict).not.toBe("flows");
  const wrong: string[] = [];
  for (let i = 0; i < 400; i++) { const x = await cast(1950 + (i % 60), 1 + (i % 12), 1 + (i % 28), i % 24, 13); for (const a of E.read(x, Date.UTC(2027, 0, 1)).areas) for (const e of a.evidence) for (const g of E.GRAHAS) if (e.weight > 0 && e.text.startsWith(`${E.GRAHA_NAMES[g].en}`) && /is in the \d/.test(e.text) && (x.p[g].combust || (x.p[g].dignity === "debilitated" && !E.lifted(x, g)))) wrong.push(`${i} ${a.id}: ${e.text}`); }
  expect(wrong).toEqual([]);
});
test("a part of life never says no period touches it while the running lord does", async () => {
  let both = 0, alone = 0;
  for (let i = 0; i < 200; i++) { const x = await cast(1960 + (i % 45), 1 + (i % 12), 1 + (i % 28), i % 24, 41), at = Date.UTC(2027, 0, 1), r = E.read(x, at), lord = r.now.chain[0].lord; for (const a of r.areas) { if (a.windows.length) { both++; expect(a.lighter).toEqual([]); } else if (a.houses.some((h) => E.lordOf(x, h) === lord || x.p[lord].house === h)) { alone++; expect(a.throughout?.lord, `${i} ${a.id}`).toBe(lord); } } }
  expect(both).toBeGreaterThan(100); expect(alone).toBeGreaterThan(10);
});
test("each part of life is judged against other births", () => {
  for (const [id, t] of Object.entries((rarity as any).areas) as [string, Record<string, number>][]) {
    const share = (ok: (r: number) => boolean) => Object.entries(t).reduce((s, [k, v]) => s + (ok(E.rankOf(id, +k)) ? v : 0), 0);
    expect(Object.values(t).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 6);
    expect(share((r) => r >= 0.78), id + " flows").toBeGreaterThan(0.1); expect(share((r) => r >= 0.78), id + " flows").toBeLessThan(0.36);
    expect(share((r) => r <= 0.15), id + " care").toBeGreaterThan(0.08); expect(share((r) => r <= 0.15), id + " care").toBeLessThan(0.3);
  }
});
test("the ripe time: Jupiter and Saturn both touch the house on every day offered", async () => {
  const c = await cast(1985, 8, 15, 6, 45), sign = E.signOfHouse(c, 7), spans = E.ripe(eph, sign, Date.UTC(2020, 0, 1), Date.UTC(2040, 0, 1));
  expect(spans.length).toBeGreaterThan(2);
  for (const s of spans) for (const t of [s.start + 864e5, (s.start + s.end) / 2, s.end - 864e5]) { const jd = E.jdFromMs(t); await eph.cover(jd); for (const g of ["Ju", "Sa"] as const) expect([1, ...E.aspects(g)]).toContain(E.houseFrom(sign, E.signOf(E.grahaLon(eph, g, jd)))); }
});
test("the small periods of the year chart fill the whole year", async () => {
  const y = await E.yearChart(eph, await cast(1990, 1, 1, 6, 30), 24); expect(y.mudda.length).toBe(10); expect(y.mudda[9].end).toBe(y.end); expect(y.mudda[0].start).toBeLessThanOrEqual(y.start);
});
test("a planetary war moves strength from the loser to the winner, and nothing is made or lost", async () => {
  let seen = 0;
  for (let d = 0; d < 1500 && seen < 5; d += 3) {
    const c = await cast(1990, 1, 1 + d, 9, 0), w = E.wars(c); if (w.length !== 1) continue; seen++;
    const jd = Math.floor(c.jdUT - 0.5) + 0.5, day = { sunrise: jd + 0.04, sunset: jd + 0.5, nextSunrise: jd + 1.04, previousSunset: jd - 0.5, weekday: 1 }, s = E.shadbala(c, day);
    expect(s[w[0].winner].parts.war).toBeGreaterThan(0); expect(s[w[0].winner].parts.war + s[w[0].loser].parts.war).toBeCloseTo(0, 9);
    for (const g of E.SEVEN) expect(s[g].sthana + s[g].dig + s[g].kala + s[g].cheshta + s[g].naisargika + s[g].drik).toBeCloseTo(s[g].total, 6);
  }
  expect(seen).toBe(5);
});

test("before standard time a birth uses its own town's clock", async () => {
  // Gandhi, Porbandar, 2 October 1869, 7:12 in the morning: Libra rising by the town's own time, Virgo by Calcutta's.
  const lon = 69.61, t = E.resolveCivil({ year: 1869, month: 10, day: 2, hour: 7, minute: 12 }, "Asia/Kolkata", false, lon);
  expect([t.offsetSeconds, t.note]).toEqual([Math.round(lon * 240), "local-mean-time"]);
  const jd = E.jdFromMs(t.ms); await eph.cover(jd - 3, jd + 3); expect(E.makeChart(eph, t.ms, 21.64, lon).ascSign).toBe(6);
  const off = (y: number, m: number, zone: string, at: number) => { const r = E.resolveCivil({ year: y, month: m, day: 1, hour: 12, minute: 0 }, zone, false, at); return [r.offsetSeconds, r.note]; };
  expect(off(1880, 5, "America/New_York", -84.39)).toEqual([-20254, "local-mean-time"]); expect(off(1890, 5, "America/New_York", -84.39)).toEqual([-18000, "ok"]);
  expect(off(1905, 12, "Asia/Kolkata", 77.21)[1]).toBe("local-mean-time"); expect(off(1906, 1, "Asia/Kolkata", 77.21)).toEqual([19800, "india-before-1955-city-time"]);
  expect(off(1990, 5, "Asia/Kolkata", 77.21)).toEqual([19800, "ok"]); expect(off(1990, 5, "UTC", 40)).toEqual([0, "ok"]);
  // Alaska kept Asia's date until 1867.
  expect(off(1860, 5, "America/Juneau", -134.4)[0]).toBe(-32256 + 86400);
});
test("what the third reader found stays fixed", async () => {
  const lifted: Record<string, [number, number]> = {}, bare: string[] = [], weak: string[] = [], lost: string[] = [], far: string[] = [], late: string[] = [];
  for (let i = 0; i < 1500; i++) {
    const c = await cast(1926 + (i % 90), 1 + (i % 12), 1 + (i % 28), i % 24, (i * 7) % 60), tag = String(i);
    for (const g of E.SEVEN) if (c.p[g].dignity === "debilitated") { const l = (lifted[g] ??= [0, 0]); l[0]++; if (E.lifted(c, g)) l[1]++; }
    const d = E.dayFacts(eph, c, 19800);
    if (d) { if (d.sunrise > c.jdUT || d.nextSunrise <= c.jdUT) late.push(tag); for (const x of Object.values(E.shadbala(c, d))) if (x.total < 0 || x.kala < 0) weak.push(tag); }
    if (i % 5) continue;
    for (const a of E.read(c, Date.UTC(2027, 0, 1)).areas) if (!a.evidence.length) bare.push(`${tag} ${a.id}`);
    if (!E.running(E.vimshottari(c), c.ms + 119.9 * 365.25 * E.DAY_MS, 1).length) lost.push(tag);
    if (E.sensitivity((ms) => E.makeChart(eph, ms, c.lat, c.lon), c.ms).dashaShiftDays > 25) far.push(tag);
  }
  // A fallen planet is often lifted, never always: the Moon does not vouch for itself.
  for (const [g, [n, up]] of Object.entries(lifted)) expect(up, g).toBeLessThan(n);
  expect({ bare, weak, lost, far, late }).toEqual({ bare: [], weak: [], lost: [], far: [], late: [] });
  const one = await cast(2001, 1, 13, 5, 33); expect(E.sensitivity((ms) => E.makeChart(eph, ms, one.lat, one.lon), one.ms).dashaShiftDays).toBeLessThan(12);
  // Murmansk, days after the Sun comes back: sunrise moves by more than half an hour a day.
  const ms = Date.UTC(1985, 0, 11, 4, 15), jd = E.jdFromMs(ms); await eph.cover(jd - 3, jd + 3); const far69 = E.makeChart(eph, ms, 68.97, 33.09), d = E.dayFacts(eph, far69, 10800); if (d) { expect(d.sunrise).toBeLessThanOrEqual(jd); expect(d.nextSunrise).toBeGreaterThan(jd); }
});
