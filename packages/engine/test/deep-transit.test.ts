/**
 * Transits against three witnesses: Swiss Ephemeris instants (found there by dense sampling and halving), PyJHora run as a black box,
 * and the verses themselves. The book decides where a program differs, and the difference is written down here.
 */
import { beforeAll, expect, test } from "vitest";
import sky from "./fixtures/deep-transit.json" with { type: "json" };
import wheels from "./fixtures/deep-wheels.json" with { type: "json" };
import { eph } from "./load.ts";
import { sep, diff } from "../src/angle.ts";
import { ashtakavarga } from "../src/ashtakavarga.ts";
import { makeChart, type Chart } from "../src/chart.ts";
import { jdFromMs, msFromJd } from "../src/time.ts";
import { GRAHAS, houseFrom, SEVEN, type Graha } from "../src/zodiac.ts";
import * as T from "../src/deep/transit.ts";

const S = sky as any, W = wheels as any, YEAR = 365.25 * 86_400_000, span = [msFromJd(S.span[0]), msFromJd(S.span[1])] as const;
const all: { r: any; c: Chart }[] = [];
beforeAll(async () => {
  for (const r of W.rows) {
    const [y, m, d, h, mi, lat, lon, tz] = r.birth, ms = Date.UTC(y, m - 1, d, h, mi) - tz * 3600e3, jd = jdFromMs(ms);
    await eph.cover(jd - 3, jd + 3);
    all.push({ r, c: makeChart(eph, ms, lat, lon, { node: "true" }) });
  }
});

/** Time differences turned into angle by the planet's own speed: a fraction of an arcsecond between two planetary theories moves a slow crossing by minutes. */
const off = (ours: number, theirs: number, speed: number) => Math.abs(jdFromMs(ours) - theirs) * Math.max(Math.abs(speed), 2e-3) * 3600;
test("twelve years of sign and star entries, stations, combustion, meetings and oppositions: every event, none extra, against Swiss Ephemeris", async () => {
  const e = await T.events(eph, { node: "true" }, ...span), { openSky } = await import("../src/deep/search.ts"), o = openSky(eph, { node: "true" }), bad: string[] = [];
  const check = (name: string, ours: [number, number][], theirs: [number, number][], g: Graha, tol = 1.5, w?: Graha) => {
    if (ours.length !== theirs.length) return bad.push(`${name}: ${ours.length} against ${theirs.length}`);
    ours.forEach(([t, k], i) => { const v = o.speed(g).at(theirs[i][0])[0] - (w ? o.speed(w).at(theirs[i][0])[0] : 0); if (k !== theirs[i][1] || off(t, theirs[i][0], v) > tol) bad.push(`${name} ${i}: ${new Date(t).toISOString()} ${k} / ${theirs[i]} ${off(t, theirs[i][0], v).toFixed(2)}"`); });
  };
  for (const g of Object.keys(S.signs) as Graha[]) check("sign " + g, e.filter((x) => x.kind === "sign" && x.graha === g).map((x) => [x.ms, x.to!]), S.signs[g], g);
  for (const g of Object.keys(S.stars) as Graha[]) check("star " + g, e.filter((x) => x.kind === "star" && x.graha === g).map((x) => [x.ms, x.to!]), S.stars[g], g);
  // The osculating node swings by a degree and a half every fortnight and is worked out here from our own Moon, so it is held to ten arcseconds.
  check("true Rahu", e.filter((x) => x.kind === "sign" && x.graha === "Ra").map((x) => [x.ms, x.to!]), S.trueRahu, "Ra", 10);
  for (const g of Object.keys(S.combust) as Graha[]) check("combust " + g, e.filter((x) => x.kind === "combust" && x.graha === g).map((x) => [x.ms, x.begins ? 1 : -1]), S.combust[g], g, 2, "Su");
  for (const g of Object.keys(S.stations) as Graha[]) { const st = e.filter((x) => x.kind === "station" && x.graha === g), th = S.stations[g] as [number, number][]; if (st.length !== th.length || st.some((x, i) => (x.turn === "direct" ? 1 : -1) !== th[i][1] || Math.abs(x.ms - msFromJd(th[i][0])) > 4 * 60_000)) bad.push("station " + g); }
  for (const kind of ["meet", "oppose"] as const) for (const k of Object.keys(S[kind])) {
    const a = k.slice(0, 2) as Graha, b = k.slice(2) as Graha, ours = e.filter((x) => x.kind === kind && [x.graha, x.with].sort().join() === [a, b].sort().join()), flip = GRAHAS.indexOf(a) < GRAHAS.indexOf(b) ? 1 : -1;
    check(kind + k, ours.map((x) => [x.ms, 0]), (S[kind][k] as [number, number][]).map(([t]) => [t, 0]), a, 2, b); void flip;
  }
  expect(bad).toEqual([]);
});
test("PyJHora's own finders for the next sign entry and the next conjunction", async () => {
  const bad: string[] = [];
  for (const [p, jd, [when]] of S.pyjhora.entries) {
    const g = GRAHAS[p], e = (await T.events(eph, {}, msFromJd(jd - 5.5 / 24), msFromJd(jd + 900), { planets: [g], kinds: ["sign"] }))[0];
    // Its clock is the place's (India, 5.5 h). Its positions leave out some light-time terms, so hold it to twenty arcseconds.
    const gap = Math.abs(jdFromMs(e.ms) + 5.5 / 24 - when) * 24 * 60; if (gap > ({ Mo: 2, Su: 10, Me: 15, Ve: 15, Ma: 20, Ju: 90, Sa: 200 } as any)[g]) bad.push(`${g} ${gap.toFixed(1)} min`);
  }
  for (const [p1, p2, jd, x] of S.pyjhora.pairs) {
    const e = (await T.events(eph, {}, msFromJd(jd), msFromJd(jd + 1200), { planets: [GRAHAS[p1], GRAHAS[p2]], kinds: ["meet"] }))[0], when = Array.isArray(x) ? x[0] : x;
    if (Math.abs(jdFromMs(e.ms) + 5.5 / 24 - when) > 0.3) bad.push(`${GRAHAS[p1]}-${GRAHAS[p2]} ${jdFromMs(e.ms) + 5.5 / 24 - when}`);
  }
  expect(bad).toEqual([]);
});
test("latta, nine taras and burnt planets against PyJHora for twelve births", () => {
  const bad = all.flatMap(({ r, c }, i) => {
    const at = Object.fromEntries(GRAHAS.map((g) => [g, c.p[g].lon])) as T.Sides, out: string[] = [];
    // PyJHora counts round 28 but puts the extra place after Revati, not before Shravana where Abhijit lies, so each count that crosses Revati falls one star short.
    // The verses (PD 26.42-44, MC 6.59) give plain counts and name no Abhijit: 27 is the rule here, and the two agree wherever Revati is not crossed.
    T.latta(c, at).forEach((x, k) => { const [from, to] = r.latta[k], n = T.LATTA[x.graha], end = from + Math.sign(n) * (Math.abs(n) - 1), crossed = end > 27 || end < 1, short = crossed ? -Math.sign(n) : 0; if (from - 1 !== x.from || (crossed && to === 28 ? false : (to - 1 - short + 54) % 27 !== x.kicks)) out.push(`${i} ${x.graha} latta ${x.from}->${x.kicks} / ${from - 1}->${to - 1}`); });
    GRAHAS.forEach((g) => { const [k] = [T.tara(c.p.Mo.nak, c.p[g].lon).tara]; const row = (r.tara[1] ?? r.tara["1"]) as [number, number[]][], j = row.findIndex(([, stars]) => stars.includes(c.p[g].nak)); if (j !== k - 1) out.push(`${i} ${g} tara ${k} / ${j + 1}`); });
    return out;
  });
  expect(bad).toEqual([]);
  // Burnt planets: nine births agree. In the other three PyJHora calls Mercury burnt at 15.4° and the Moon at 13.7°, and passes over Saturn at 14.9°. Surya Siddhanta 9.6-8 gives Mercury 14 (12 going backward) and Saturn 15, and 10.1 the Moon 12, so ours stand.
  const burnt = all.flatMap(({ r, c }, i) => { const o = GRAHAS.filter((g) => c.p[g].combust).map((g) => GRAHAS.indexOf(g)).join(); return o === r.combust.join() ? [] : [`${i}: ${o || "none"} / ${r.combust}`]; });
  expect(burnt).toEqual(["0: 6 / 3,6", "8: 3,6 / 3", "9: none / 1"]);
  for (const { c } of all) for (const x of T.latta(c, Object.fromEntries(GRAHAS.map((g) => [g, c.p[g].lon])) as T.Sides, { abhijit: true })) expect(x.kicks).toBeLessThan(28);
});
test("the gochara table as the verses print it", () => {
  // MC 4.1-3 in its own number-words, read pair by pair; PD 26.3-8 quotes the same pairs from Narada.
  const MC: Partial<Record<Graha, string>> = { Su: "6-12 10-4 3-9 11-5", Ma: "6-9 11-5 3-12", Mo: "10-4 3-9 11-8 1-5 6-12 7-2", Me: "2-5 4-3 6-9 8-1 10-8 11-12", Ju: "5-4 2-12 9-10 7-3 11-8", Ve: "1-8 2-7 3-1 4-10 5-9 8-5 9-11 12-6 11-3" };
  for (const [g, v] of Object.entries(MC)) expect([...T.GOCHARA.phaladeepika[g as Graha]].map((p) => p.join("-")).sort(), g).toEqual(v!.split(" ").sort());
  // PD 26.2: the nodes are good where the Sun is. What blocks them is from MC 4.1, and the tenth, which it does not know, is blocked by nothing.
  expect(T.GOCHARA.phaladeepika.Ra.map(([h]) => h).sort()).toEqual(T.GOCHARA.phaladeepika.Su.map(([h]) => h).sort()); expect(T.GOCHARA.phaladeepika.Ra).toEqual([[3, 12], [6, 9], [10, -1], [11, 5]]); expect(T.GOCHARA["muhurta-chintamani"].Ra).toEqual(T.GOCHARA.phaladeepika.Ma);
  for (const t of Object.values(T.GOCHARA)) for (const p of Object.values(t)) expect(new Set(p.map(([h]) => h)).size).toBe(p.length);
});
test("vedha, its reverse, and the father-son pairs", () => {
  const c = { ...all[0].c, signs: { ...all[0].c.signs, Mo: 0 } } as Chart, H = (h: number) => (h - 1) * 30 + 5;
  const read = (o: Partial<Record<Graha, number>>, x: T.GocharaOptions = {}) => Object.fromEntries(T.gochara(c, Object.fromEntries(GRAHAS.map((g) => [g, H(o[g] ?? 8)])) as T.Sides, x).map((r) => [r.graha, r]));
  let r = read({ Su: 6, Ju: 12 }); expect([r.Su.verdict, r.Su.by]).toEqual(["blocked", ["Ju"]]);
  r = read({ Su: 6, Sa: 12 }); expect(r.Su.verdict).toBe("good");
  r = read({ Su: 12, Ju: 6 }); expect([r.Su.verdict, r.Su.by]).toEqual(["relieved", ["Ju"]]);
  r = read({ Su: 12, Sa: 6 }); expect([r.Su.verdict, r.Sa.verdict]).toEqual(["bad", "good"]);
  r = read({ Mo: 1, Me: 5 }); expect(r.Mo.verdict).toBe("good"); r = read({ Mo: 1, Ve: 5 }); expect(r.Mo.by).toEqual(["Ve"]);
  r = read({ Ve: 12, Ma: 6 }); expect(r.Ve.by).toEqual(["Ma"]); r = read({ Ve: 11, Ma: 6 }); expect(r.Ve.verdict).toBe("good");
  // MC 4.4: a bright Moon in the fifth is good, unless the fourth is held.
  r = read({ Mo: 5, Su: 1 }, { book: "muhurta-chintamani" }); expect(r.Mo.verdict).toBe("good"); r = read({ Mo: 5, Su: 4 }, { book: "muhurta-chintamani" }); expect(r.Mo.verdict).toBe("blocked"); r = read({ Mo: 5, Su: 9 }, { book: "muhurta-chintamani" }); expect(r.Mo.verdict).toBe("bad");
  // MC 4.5, Kashyapa's way: the lifting house is counted from the planet. Sun twelfth, sixth from the Sun is the fifth.
  r = read({ Su: 12, Ju: 5 }, { liftFrom: "planet" }); expect(r.Su.verdict).toBe("relieved");
});
test("kakshya points add up to the ashtakavarga of every birth", () => {
  for (const { c } of all) { const { bav } = ashtakavarga(c); for (const g of SEVEN) for (let s = 0; s < 12; s++) expect(T.KAKSHYA.filter((f) => T.gives(c, g, f, s)).length).toBe(bav[g][s]); }
  expect(T.kakshya(all[0].c, "Sa", 30 * 4 + 3.8)).toMatchObject({ part: 2, lord: "Ju", from: 123.75, to: 127.5 }); expect(T.kakshya(all[0].c, "Ra", 10)).toBeNull();
});
test("tara by rounds (MC 4.13)", () => {
  const NAK = 360 / 27, at = (count: number, part: number) => T.tara(5, ((5 + count - 1) % 27) * NAK + part * NAK);
  expect([3, 5, 7].map((n) => at(n, 0.5).good)).toEqual([false, false, false]); expect([12, 14, 16].map((n) => [0.1, 0.4, 0.6, 0.9].map((p) => at(n, p).good))).toEqual([[false, true, true, true], [true, true, true, false], [true, true, false, true]]); // first, last, third quarter
  expect([21, 23, 25].every((n) => at(n, 0.5).good)).toBe(true); expect(at(27, 0.5)).toMatchObject({ count: 27, round: 3, tara: 9, name: "Parama Mitra" });
});
test("murti: the worked example printed by A. K. Gour", async () => {
  // Saturn entered Leo on 1 November 2006 at 07:12 Indian time with the Moon in Aquarius; for a birth Moon in Gemini that is the ninth, so silver.
  const c = { ...all[0].c, signs: { ...all[0].c.signs, Mo: 2 } } as Chart, s = await T.stays(eph, c, "Sa", Date.UTC(2006, 0, 1), Date.UTC(2008, 0, 1)), x = s.find((y) => y.sign === 4)!;
  expect(Math.abs(x.start - Date.UTC(2006, 10, 1, 1, 42))).toBeLessThan(25 * 60_000); expect(x.murti).toBe("silver");
  expect([1, 2, 3, 4].map((h) => T.murti(0, h - 1).metal)).toEqual(["gold", "silver", "copper", "iron"]);
});
test("Saturn through a life: every phase and re-entry against Swiss Ephemeris", async () => {
  const c = all[2].c, life = await T.saturnLife(eph, c, { from: msFromJd(S.saturnLife.span[0]), to: msFromJd(S.saturnLife.span[1]) }), moon = c.signs.Mo, entries = S.saturnLife.signs as [number, number][];
  const theirs = entries.filter(([, s]) => [12, 1, 2, 4, 7, 8, 10].includes(houseFrom(s, moon))), ours = life.flatMap((r) => r.passes).sort((a, b) => a.start - b.start).filter((p) => p.murti);
  expect(ours.length).toBe(theirs.length); expect(ours.flatMap((p, i) => (p.sign === theirs[i][1] && off(p.start, theirs[i][0], 0.03) < 3 ? [] : [[i, p.sign, theirs[i], (p.start - msFromJd(theirs[i][0])) / 60000]]))).toEqual([]);
  const sati = life.filter((r) => r.kind === "sade-sati"); expect(sati.length).toBeGreaterThanOrEqual(3);
  for (const r of sati.slice(1, -1)) { expect((r.end - r.start) / YEAR).toBeGreaterThan(6.9); expect((r.end - r.start) / YEAR).toBeLessThan(8.3); expect(new Set(r.passes.map((p) => p.part)).size).toBe(3); }
  expect(life.some((r) => r.passes.some((p) => p.backward))).toBe(true);
  // By degrees the parts are thirty wide about the Moon itself.
  const by = await T.saturnLife(eph, c, { degrees: true }), peak = by.find((r) => r.kind === "sade-sati" && r.passes.some((p) => p.part === "peak"))!.passes.find((p) => p.part === "peak")!; await eph.cover(jdFromMs(peak.start) - 5, jdFromMs(peak.start) + 5);
  const o = T.placesAt(eph, peak.start, c.settings).Sa; expect(Math.abs(sep(o, c.p.Mo.lon) - 15)).toBeLessThan(0.001);
});
test("returns, retrograde runs, double transit and eclipses", async () => {
  const c = all[1].c, ju = await T.returns(eph, c, "Ju"), sa = await T.returns(eph, c, "Sa"), ra = await T.returns(eph, { ...c, settings: { ...c.settings, node: "mean" } }, "Ra");
  expect(sa.length).toBe(3); expect(ju.length).toBe(8); expect(ra.length).toBe(5);
  for (const [g, l] of [["Ju", ju], ["Sa", sa]] as const) for (const r of l) for (const p of r.passes) { await eph.cover(jdFromMs(p.ms)); expect(sep(T.placesAt(eph, p.ms, c.settings)[g], c.p[g].lon)).toBeLessThan(1e-5); expect([1, 3]).toContain(r.passes.length); }
  const back = await T.retrogrades(eph, {}, Date.UTC(1995, 0, 1), Date.UTC(2007, 0, 1)), me = back.filter((x) => x.graha === "Me" && !x.cut);
  expect(back.filter((x) => x.graha === "Ma").length).toBe(6); for (const x of me) { expect(x.arc).toBeGreaterThan(8); expect(x.arc).toBeLessThan(17); expect(x.shadow[0]!).toBeLessThan(x.start); expect(x.shadow[1]!).toBeGreaterThan(x.end); }
  const d = await T.doubleTransit(eph, c, Date.UTC(2000, 0, 1), Date.UTC(2010, 0, 1)); expect(d.length).toBeGreaterThan(5);
  for (const x of d) { const m = (x.start + x.end) / 2, at = T.placesAt(eph, m, c.settings), t = (g: "Ju" | "Sa") => [1, 7, ...(g === "Ju" ? [5, 9] : [3, 10])].includes(houseFrom(x.sign, Math.floor(at[g] / 30))); expect(t("Ju") && t("Sa")).toBe(true); }
  // The total eclipse of 11 August 1999 stood at 24°30' Cancer.
  const [e] = await T.eclipseHits(eph, c, [{ ms: Date.UTC(1999, 7, 11, 11, 3), kind: "solar" }]); expect(Math.abs(diff(e.lon, 114.47))).toBeLessThan(0.05); expect(e.house).toBe(houseFrom(3, c.signs.Mo));
});
test("the whole reading at an instant", async () => {
  const t = Date.UTC(2024, 5, 1, 6), c = all[0].c, r = await T.transitAt(eph, c, t); expect(r.rows.map((x) => x.graha)).toEqual(GRAHAS);
  for (const x of r.rows) { expect(x.entered).toBeLessThanOrEqual(t); expect(x.leaves).toBeGreaterThan(t); expect(x.from.moon).toBe(x.house); }
  expect(JSON.parse(JSON.stringify(r))).toEqual(r);
  const h = T.housesFrom(c, T.placesAt(eph, t, c.settings), ["Mo", "Ve"], [1, 9]); expect(h.length).toBe(4); expect(h[0].house.Sa).toBe(r.rows[6].house);
  for (const x of T.contacts(c, Object.fromEntries(GRAHAS.map((g) => [g, c.p[g].lon + 0.3])) as T.Sides, Object.fromEntries(GRAHAS.map((g) => [g, -1])) as any).filter((y) => y.graha === y.point)) { expect(x.off).toBeCloseTo(0.3, 9); expect(x.applying).toBe(true); }
  const p = T.paya(c); expect(["gold", "silver", "copper", "iron"]).toContain(p.byHouse);
});
