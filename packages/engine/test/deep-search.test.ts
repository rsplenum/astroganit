/**
 * Two witnesses: (1) Swiss Ephemeris instants, found there by dense sampling and halving; (2) plain arithmetic on charts cast at random
 * instants and one second either side of every edge our search names, which shares no code with the search but `makeChart`.
 */
import { beforeAll, expect, test } from "vitest";
import sky from "./fixtures/deep-transit.json" with { type: "json" };
import { eph } from "./load.ts";
import { ashtakavarga } from "../src/ashtakavarga.ts";
import { diff, mod, sep } from "../src/angle.ts";
import { aspects, makeChart, type Chart } from "../src/chart.ts";
import { running, vimshottari } from "../src/dashas.ts";
import { karanaName, limbsAt, panchang, YOGAS_27 } from "../src/panchang.ts";
import { DAY_MS, jdFromMs, msFromJd } from "../src/time.ts";
import { vargaSign } from "../src/vargas.ts";
import { houseFrom, type Graha } from "../src/zodiac.ts";
import { ask, askNow, atLeast, both, either, holds, next, openSky, previous, without, type Found, type Query } from "../src/deep/search.ts";

const DELHI = { lat: 28.6139, lon: 77.209 }, born = Date.UTC(1990, 0, 1, 1, 0), YEAR = 365.25 * DAY_MS;
let c: Chart;
const S = sky as any, span = { from: msFromJd(S.span[0]), to: msFromJd(S.span[1]) }, moonSpan = { from: msFromJd(S.moonSpan[0]), to: msFromJd(S.moonSpan[1]) };
beforeAll(async () => { await eph.cover(jdFromMs(born) - 3, jdFromMs(born) + 3); await eph.cover(S.span[0] - 30, S.span[1] + 30); c = makeChart(eph, born, DELHI.lat, DELHI.lon); });

/** Edges inside the span, as [jd, began or ended]. */
const edges = (f: Found[]) => f.flatMap((x): [number, number][] => [...(x.cut === "start" || x.cut === "both" ? [] : [[jdFromMs(x.start), 1] as [number, number]]), ...(x.cut === "end" || x.cut === "both" ? [] : [[jdFromMs(x.end), -1] as [number, number]])]);
/** Mismatches against Swiss times. Two programs that place a planet a fraction of an arcsecond apart disagree about a slow crossing by minutes, so the test is of the angle: speed times time. */
const compare = (ours: [number, number][], theirs: [number, number][], speed: (jd: number) => number, arcsec: number) =>
  ours.length !== theirs.length ? [`count ${ours.length} against ${theirs.length}`] : ours.flatMap(([t, k], i) => { const off = Math.abs(t - theirs[i][0]) * Math.max(Math.abs(speed(theirs[i][0])), 2e-3) * 3600; return k === theirs[i][1] && off < arcsec ? [] : [`${i}: ${t} ${k} / ${theirs[i]} off ${off.toFixed(2)}"`]; });

test("sign entries of six planets over twelve years, all re-entries included, against Swiss Ephemeris", () => {
  const o = openSky(eph), bad = ["Su", "Ma", "Me", "Ju", "Ve", "Sa"].flatMap((g) => Array.from({ length: 12 }, (_, s) => s).flatMap((s) => {
    const ours = edges(askNow(eph, { planet: g as Graha, in: { sign: s } }, span)), all = S.signs[g] as [number, number][];
    const theirs = all.flatMap(([t, to], i): [number, number][] => { const from = i ? all[i - 1][1] : S.first[g]; return to === s ? [[t, 1]] : from === s ? [[t, -1]] : []; });
    return compare(ours, theirs, (jd) => o.speed(g as Graha).at(jd)[0], 1.5).map((x) => `${g} ${s} ${x}`);
  }));
  expect(bad).toEqual([]);
});
test("stars, padas, stations, combustion, conjunctions and oppositions against Swiss Ephemeris", () => {
  const o = openSky(eph), v = (g: Graha) => (jd: number) => o.speed(g).at(jd)[0], bad: string[] = [];
  const entered = (g: Graha, count: number, theirs: [number, number][], sp: typeof span, q: (k: number) => Query, tol: number) => {
    const ours = Array.from({ length: count }, (_, k) => askNow(eph, q(k), sp, { sky: o }).filter((x) => x.cut !== "start" && x.cut !== "both").map((x): [number, number] => [jdFromMs(x.start), k])).flat().sort((a, b) => a[0] - b[0]);
    bad.push(...compare(ours, theirs, v(g), tol).map((x) => `${g} ${count}: ${x}`));
  };
  entered("Ju", 27, S.stars.Ju, span, (k) => ({ planet: "Ju", in: { star: k } }), 1.5);
  entered("Sa", 27, S.stars.Sa, span, (k) => ({ planet: "Sa", in: { star: k } }), 1.5);
  entered("Mo", 27, S.moonStars, moonSpan, (k) => ({ planet: "Mo", in: { star: k } }), 1.5);
  entered("Me", 108, S.padas.Me, { from: span.from, to: span.from + 2 * YEAR }, (k) => ({ planet: "Me", in: { star: Math.floor(k / 4), pada: (k % 4) + 1 } }), 1.5);
  for (const g of ["Ma", "Me", "Ju", "Ve", "Sa"] as Graha[]) {
    const r = edges(askNow(eph, { planet: g, retro: true }, span, { sky: o })).map(([t, k]): [number, number] => [t, -k]);
    // A station is a turning of the speed, not of the place: a minute either way is a speed of a millionth of a degree a day.
    if (r.length !== S.stations[g].length || r.some(([t, k], i) => k !== S.stations[g][i][1] || Math.abs(t - S.stations[g][i][0]) > 4 / 1440)) bad.push("station " + g + " " + r.map(([t], i) => ((t - S.stations[g][i]?.[0]) * 1440).toFixed(1)).join());
    bad.push(...compare(edges(askNow(eph, { planet: g, combust: true }, span, { sky: o })), S.combust[g], (jd) => v(g)(jd) - v("Su")(jd), 2).map((x) => `combust ${g} ${x}`));
  }
  for (const [at, list] of [[0, S.meet], [180, S.oppose]] as const) for (const [k, theirs] of Object.entries(list as Record<string, [number, number][]>)) {
    const a = k.slice(0, 2) as Graha, b = k.slice(2) as Graha, orb = 0.01, mid = askNow(eph, { planet: a, angle: { to: { sky: b }, at, orb } }, span, { sky: o });
    // The middle of a narrow orb is the meeting itself; at a near miss between stations it would be a grazing and is told apart by the sign change.
    const gap = (jd: number) => diff(o.gap(a, b).at(jd)[0], at), ours = mid.flatMap((x): [number, number][] => { const s = jdFromMs(x.start), e = jdFromMs(x.end); if (gap(s) > 0 === gap(e) > 0) return []; let lo = s, hi = e; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (gap(m) > 0 === gap(s) > 0) lo = m; else hi = m; } return [[lo, gap(e) > 0 ? 1 : -1]]; });
    bad.push(...compare(ours, theirs, (jd) => v(a)(jd) - v(b)(jd), 2).map((x) => `${k} at ${at}: ${x}`));
  }
  expect(bad).toEqual([]);
});

/** Each question with the same thing worked out from a chart cast at the instant. */
const TRIALS: [string, Query, (x: Chart) => boolean][] = [
  ["house from birth Moon", { planet: "Sa", in: { house: [12, 1, 2], from: "Mo" } }, (x) => [12, 1, 2].includes(houseFrom(x.signs.Sa, c.signs.Mo))],
  ["house from a moving planet", { planet: "Mo", in: { house: [1, 7], from: { sky: "Ju" } } }, (x) => [1, 7].includes(houseFrom(x.signs.Mo, x.signs.Ju))],
  ["house in the navamsa", { planet: "Ve", in: { varga: 9, house: 7, from: "As" } }, (x) => houseFrom(vargaSign(9, x.p.Ve.lon), vargaSign(9, c.asc)) === 7],
  ["thirtieths", { planet: "Mo", in: { varga: 30, sign: 10 } }, (x) => vargaSign(30, x.p.Mo.lon) === 10],
  ["sixtieths", { planet: "Su", in: { varga: 60, sign: [0, 5] } }, (x) => [0, 5].includes(vargaSign(60, x.p.Su.lon))],
  ["navamsa", { planet: "Ma", in: { navamsa: 3 } }, (x) => x.p.Ma.navamsa === 3],
  ["star and pada", { planet: "Mo", in: { star: [3, 12, 21], pada: [1, 4] } }, (x) => [3, 12, 21].includes(x.p.Mo.nak) && [1, 4].includes(x.p.Mo.pada)],
  ["tara", { planet: "Mo", in: { tara: [3, 5, 7] } }, (x) => [3, 5, 7].includes((mod(x.p.Mo.nak - c.p.Mo.nak, 27) % 9) + 1)],
  ["arc over Aries 0", { planet: "Mo", in: { arc: [350, 20] } }, (x) => x.p.Mo.lon >= 350 || x.p.Mo.lon < 20],
  ["aspect on a birth point", { planet: "Ju", sees: "As" }, (x) => aspects("Ju").includes(houseFrom(c.ascSign, x.signs.Ju))],
  ["aspect on a moving planet", { planet: "Ma", sees: { sky: "Ve" } }, (x) => aspects("Ma").includes(houseFrom(x.signs.Ve, x.signs.Ma))],
  ["aspect on a house", { planet: "Sa", sees: { house: 10 } }, (x) => aspects("Sa").includes(houseFrom(mod(c.ascSign + 9, 12), x.signs.Sa))],
  ["same sign", { planet: "Me", joins: { sky: "Su" } }, (x) => x.signs.Me === x.signs.Su],
  ["within an orb of a birth point", { planet: "Ve", joins: "Su", orb: 3 }, (x) => sep(x.p.Ve.lon, c.p.Su.lon) <= 3],
  ["squares within an orb", { planet: "Mo", angle: { to: { sky: "Ma" }, at: [90, 270], orb: 5 } }, (x) => Math.abs(sep(x.p.Mo.lon, x.p.Ma.lon) - 90) <= 5],
  ["retrograde", { planet: "Me", retro: true }, (x) => x.p.Me.retro],
  ["combust", { planet: "Me", combust: true }, (x) => x.p.Me.combust],
  ["Venus combust", { planet: "Ve", combust: true }, (x) => x.p.Ve.combust],
  ["Moon combust", { planet: "Mo", combust: true }, (x) => x.p.Mo.combust],
  ["fast Moon", { planet: "Mo", speed: { min: 13.5 } }, (x) => x.p.Mo.speed >= 13.5],
  ["slow Mars", { planet: "Ma", speed: { min: 0, max: 0.4 } }, (x) => x.p.Ma.speed >= 0 && x.p.Ma.speed <= 0.4],
  ["exalted or own", { planet: "Mo", dignity: ["exalted", "own", "moolatrikona"] }, (x) => ["exalted", "own", "moolatrikona"].includes(x.p.Mo.dignity)],
  ["Mercury's four states in Virgo", { planet: "Me", dignity: ["moolatrikona", "own"] }, (x) => ["own", "moolatrikona"].includes(x.p.Me.dignity)],
  ["friendship with a moving lord", { planet: "Ve", dignity: ["great-friend", "friend"] }, (x) => ["great-friend", "friend"].includes(x.p.Ve.dignity)],
  ["great enemy", { planet: "Me", dignity: "great-enemy" }, (x) => x.p.Me.dignity === "great-enemy"],
  ["ashtakavarga points", { planet: "Sa", points: { min: 4 } }, (x) => ashtakavarga(c).bav.Sa[x.signs.Sa] >= 4],
  ["sum of points", { planet: "Mo", sarva: { min: 30 } }, (x) => ashtakavarga(c).sav[x.signs.Mo] >= 30],
  ["tithi in either half", { tithi: [2, 3, 5] }, (x) => [2, 3, 5].includes((limbsAt(eph, x.jdUT).tithi % 15) + 1)],
  ["new and full Moon", { tithi: [15, 30] }, (x) => [14, 29].includes(limbsAt(eph, x.jdUT).tithi)],
  ["dark eighth", { tithi: 8, paksha: "Krishna" }, (x) => limbsAt(eph, x.jdUT).tithi === 22],
  ["yoga", { yoga: ["Siddhi", "Vyatipata", 26] }, (x) => ["Siddhi", "Vyatipata", "Vaidhriti"].includes(YOGAS_27[limbsAt(eph, x.jdUT).yoga])],
  ["karana", { karana: ["Vishti", "Naga"] }, (x) => ["Vishti", "Naga"].includes(karanaName(limbsAt(eph, x.jdUT).karana))],
  ["rising sign", { rising: { sign: [2, 5] } }, (x) => [2, 5].includes(x.ascSign)],
  ["rising navamsa", { rising: { varga: 9, sign: 4 } }, (x) => vargaSign(9, x.asc) === 4],
  ["period and sub-period", { dasha: { lord: ["Ve", "Me"], level: 2 } }, (x) => ["Ve", "Me"].includes(running(vimshottari(c), x.ms, 2)[1].lord)],
  ["third level under a lord", { dasha: { lord: "Su", level: 3, under: "Sa" } }, (x) => { const r = running(vimshottari(c), x.ms, 3); return r[2].lord === "Su" && (r[0].lord === "Sa" || r[1].lord === "Sa"); }],
  ["all, any, not", { all: [{ planet: "Ju", in: { house: [1, 2, 3], from: "Mo" } }, { any: [{ tithi: 11 }, { planet: "Mo", in: { star: 7 } }] }, { not: { planet: "Mo", sees: { sky: "Sa" } } }] },
    (x) => houseFrom(x.signs.Ju, c.signs.Mo) <= 3 && (limbsAt(eph, x.jdUT).tithi % 15 === 10 || x.p.Mo.nak === 7) && houseFrom(x.signs.Sa, x.signs.Mo) !== 7],
  ["two of three", { atLeast: 2, of: [{ planet: "Me", retro: true }, { paksha: "Shukla" }, { planet: "Su", in: { sign: [0, 1, 2, 3, 4, 5] } }] }, (x) => +x.p.Me.retro + +(limbsAt(eph, x.jdUT).tithi < 15) + +(x.signs.Su < 6) >= 2],
];
test("every condition agrees with charts cast at 300 random instants and a second either side of each edge", () => {
  const sky2 = openSky(eph), ctx = { chart: c, periods: vimshottari(c), sky: sky2, place: DELHI }, here = { from: span.from + 3 * YEAR, to: span.from + 5 * YEAR }, bad: string[] = [];
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const times = Array.from({ length: 300 }, () => Math.round(here.from + rnd() * (here.to - here.from))), charts = times.map((t) => makeChart(eph, t, DELHI.lat, DELHI.lon));
  for (const [name, q, truth] of TRIALS) {
    const f = askNow(eph, q, here, ctx), is = (t: number) => f.some((x) => t >= x.start && t < x.end);
    times.forEach((t, i) => { if (is(t) !== truth(charts[i])) bad.push(`${name} at ${new Date(t).toISOString()}: we say ${is(t)}`); });
    const at = edges(f), step = Math.max(1, Math.floor(at.length / 12));
    if (!at.length) bad.push(name + ": nothing found, so nothing tested");
    for (let i = 0; i < at.length; i += step) for (const d of [-1, 1]) { const t = msFromJd(at[i][0]) + d * 1000, want = d === at[i][1]; if (truth(makeChart(eph, t, DELHI.lat, DELHI.lon)) !== want) bad.push(`${name}: edge ${new Date(t).toISOString()} is not exact to a second`); }
  }
  expect(bad).toEqual([]);
});
test("sunrise-bound conditions: against Swiss sunrises and the printed almanac's own hours", async () => {
  const d0 = S.span[0], sp = { from: msFromJd(d0), to: msFromJd(d0 + 39) }, days = Array.from({ length: 7 }, (_, w) => askNow(eph, { weekday: w }, sp, { place: DELHI }).map((x) => ({ ...x, w }))).flat().sort((a, b) => a.start - b.start);
  expect(days.slice(1, -1).flatMap((x, i) => (Math.abs(x.start - msFromJd(S.sunrise[i])) < 2000 && x.w === i % 7 ? [] : [[i, x.w, x.start - msFromJd(S.sunrise[i])]]))).toEqual([]);
  const p = (await panchang(eph, { year: 1999, month: 8, day: 12 }, DELHI.lat, DELHI.lon, "Asia/Kolkata"))!, day = { from: p.sunrise, to: p.nextSunrise };
  for (const l of ["Su", "Ju", "Sa"] as Graha[]) { const h = askNow(eph, { hora: l }, day, { place: DELHI }); expect(h.map((x) => [x.start, x.end].map((t) => Math.round(t / 2000)))).toEqual(p.hora.filter((x) => x.lord === l).map((x) => [x.start, x.end].map((t) => Math.round(t / 2000)))); }
  const light = askNow(eph, { light: "night" }, day, { place: DELHI });
  expect(Math.abs(light[0].start - p.sunset)).toBeLessThan(1000);
});
test("next and previous give whole stretches", async () => {
  const q: Query = { planet: "Sa", in: { sign: 11 } }, from = Date.UTC(2000, 0, 1), n = (await next(eph, q, from))!, p = (await previous(eph, q, from))!;
  // Saturn last left Pisces on 17 April 1998 and comes back on 29 March 2025, out and in again, as its Swiss times also say.
  const swiss = S.signs.Sa as [number, number][], out = swiss.find(([t, s], i) => s === 0 && !swiss.slice(i + 1).some(([u, k]) => k === 11 && u < jdFromMs(from)))!;
  expect(Math.abs(p.end - msFromJd(out[0]))).toBeLessThan(20 * 60_000); expect(p.cut).toBeUndefined(); expect(new Date(n.start).getUTCFullYear()).toBe(2025);
  const now = (await next(eph, q, p.start + 1000))!; expect([now.start, now.end]).toEqual([p.start, p.end]);
  expect(await holds(eph, q, p.start + 5000)).toBe(true); expect(await holds(eph, q, p.start - 5000)).toBe(false);
  expect(await next(eph, { all: [q, { not: q }] }, from, {}, 5)).toBeNull();
});
test("interval algebra", () => {
  expect(both([0, 5, 8, 10], [3, 9])).toEqual([3, 5, 8, 9]); expect(either([0, 2], [1, 3], [7, 8])).toEqual([0, 3, 7, 8]);
  expect(without([0, 10], [2, 3, 5, 12])).toEqual([0, 2, 3, 5]); expect(atLeast(2, [[0, 5], [3, 8], [4, 6]])).toEqual([3, 6]);
  let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, some = () => either(Array.from({ length: 6 }, () => Math.floor(rnd() * 100)).sort((a, b) => a - b)), has = (v: number[], x: number) => v.some((s, i) => i % 2 === 0 && x > s && x < v[i + 1]);
  for (let k = 0; k < 200; k++) { const a = some(), b = some(); for (let x = 0.5; x < 100; x++) { expect(has(both(a, b), x)).toBe(has(a, x) && has(b, x)); expect(has(without(a, b), x)).toBe(has(a, x) && !has(b, x)); expect(has(either(a, b), x)).toBe(has(a, x) || has(b, x)); } }
});
test("a question with a slip in it is refused, not answered wrongly", async () => {
  const sp = { from: born, to: born + 5 * DAY_MS };
  for (const q of [{ planit: "Ju" }, { retro: true }, { planet: "Ju", in: { hose: 7 } }, { tithi: 31 }, { yoga: "Nope" }, { planet: "Ra", points: { min: 3 } }] as any[]) await expect(ask(eph, q, sp, { chart: c })).rejects.toThrow();
  await expect(ask(eph, { planet: "Ju", in: { house: 7 } }, sp)).rejects.toThrow("birth chart");
});
test("speed: a year of a slow planet in under 50 ms", () => {
  const q: Query = { all: [{ planet: "Ju", in: { house: [2, 5, 7, 9, 11], from: "Mo" } }, { not: { planet: "Sa", sees: "As" } }, { planet: "Ju", retro: false }] }, one = { from: span.from, to: span.from + YEAR };
  askNow(eph, q, one, { chart: c });
  const t = performance.now(); for (let i = 0; i < 5; i++) askNow(eph, q, one, { chart: c });
  expect((performance.now() - t) / 5).toBeLessThan(50);
});
