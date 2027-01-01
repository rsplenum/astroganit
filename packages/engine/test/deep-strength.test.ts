/**
 * The Shadbala ledger and its companions against two kinds of witness:
 * (1) PyJHora 5.0.8.5 run as a black box on the twelve births (fixture by tools/oracle/pyjhora_strength.py);
 * (2) printed examples: B. V. Raman, Graha and Bhava Balas (the Standard Horoscope of 16 Oct 1918); V. P. Jain's birth of 13 Sep 1981;
 *     Jagannatha Hora's aspect table for 7 Dec 1996; BPHS ch. 7 and 73 with Santhanam's notes.
 * Where they part company the difference is listed by name, so a change on either side shows.
 */
import { beforeAll, describe, expect, test } from "vitest";
import fx from "./fixtures/deep-strength.json" with { type: "json" };
import { eph } from "./load.ts";
import * as E from "../src/index.ts";
import { MOOLA } from "../src/zodiac.ts";
import * as S from "../src/deep/strength.ts";

type T = S.Tara;
const TS = S.TARAS, G = E.GRAHAS, rows = fx.rows as any[];
const near = (a: number, b: number, by: number) => Math.abs(a - b) <= by;
const say = (what: string, a: number, b: number) => `${what} ${a.toFixed(2)} ${b.toFixed(2)}`;
async function birth(y: number, m: number, d: number, h: number, mi: number, lat: number, lon: number, tz: number, back = 3) {
  const ms = Date.UTC(y, m - 1, d, 0, 0) + (h + mi / 60 - tz) * 3600e3, jd = E.jdFromMs(ms);
  await eph.cover(jd - back, jd + 3);
  const c = E.makeChart(eph, ms, lat, lon, { node: "true", sunrise: "centre" });
  return { c, day: E.dayFacts(eph, c, tz * 3600)!, tz };
}
const all: { y: number; r: any; c: E.Chart; day: E.DayFacts; tz: number; good: E.Graha[] }[] = [];
beforeAll(async () => {
  for (const r of rows) {
    const b = await birth(...(r.birth as [number, number, number, number, number, number, number, number]), 370);
    // PyJHora calls the waxing Moon helpful whatever its light, and Mercury by company; where the two rules part, its own choice is used so that the sums can be compared.
    const good: E.Graha[] = ["Ju", "Ve", ...(E.waxing(b.c) ? ["Mo" as const] : []), ...([1990, 1972, 1998, 1955, 1918].includes(r.birth[0]) ? ["Me" as const] : [])];
    all.push({ y: r.birth[0], r, ...b, good });
  }
});
const over = (f: (x: (typeof all)[number], g: T, i: number) => [string, number, number, number] | null) => all.flatMap((x) => TS.flatMap((g, i) => { const v = f(x, g, i); return v && !near(v[1], v[2], v[3]) ? [`${x.y} ${g} ${v[0]}`] : []; }));
const ledgers = (o: (x: (typeof all)[number]) => S.StrengthOptions) => new Map(all.map((x) => [x, S.shadbalaLedger(x.c, x.day, o(x))]));

describe("against PyJHora, twelve births", () => {
  test("the default ledger adds up to shadbala()", () => {
    expect(over(({ c, day }, g) => ["total", S.shadbalaLedger(c, day).planets[g].total, (E.shadbala(c, day) as any)[g].total, 0.02])).toEqual([]);
  });
  test("lords of year, month, day and hour", () => {
    const L = ledgers(() => ({})), of = (k: "abda" | "masa" | "vara" | "hora", t: string) => over((x, g, i) => [k, L.get(x)!.planets[g].kala[k].value, x.r[t][i], 0.01]);
    expect(of("abda", "abdadhipathi")).toEqual([]);
    expect(of("vara", "vaaradhipathi")).toEqual([]);
    // 30 Dec 1998 is the last day of a thirty-day month that began on a Tuesday. PyJHora counts the running day in and gives Jupiter.
    expect(of("masa", "masadhipathi")).toEqual(["1998 Ma masa", "1998 Ju masa"]);
    // Hora: the panchanga side of PyJHora agrees with us in all twelve; its own strength table does not follow it in seven.
    expect(all.flatMap((x) => { const k = L.get(x)!.planets.Su.kala.hora.lord; return k === TS[x.r.hora_lord] ? [] : [`${x.y} ${k} ${TS[x.r.hora_lord]}`]; })).toEqual([]);
    expect([...new Set(of("hora", "hora_bala").map((x) => +x.slice(0, 4)))]).toEqual([1990, 1972, 1955, 1979, 2010, 1948, 1993]);
  });
  test("saptavargaja: they give the whole moolatrikona sign 45 in the rasi chart, we only its degrees (BPHS 3.51-54)", () => {
    const L = ledgers(() => ({}));
    expect(over((x, g, i) => ["sapta", L.get(x)!.planets[g].sthana.saptavargaja.value, x.r.sapthavargaja_bala1[i], 0.02])).toEqual(["1972 Ju sapta", "1964 Su sapta", "1979 Ma sapta", "2010 Ve sapta"]);
    expect(over((x, g, i) => { const own = L.get(x)!.planets[g].sthana.saptavargaja, whole = x.c.signs[g] === MOOLA[g]![0] && own.rows[0].standing === "own"; return ["sapta", own.value + (whole ? 15 : 0), x.r.sapthavargaja_bala1[i], 0.02]; })).toEqual([]);
  });
  test("ayana from the ecliptic place, and the whole of time strength", () => {
    const L = ledgers(({ good }) => ({ ayana: "ecliptic", doubled: "kala", benefics: good }));
    expect(over((x, g, i) => ["ayana", L.get(x)!.planets[g].kala.ayana.value, x.r.ayana_bala[i], 0.12])).toEqual([]);
    const off = over((x, g, i) => { const k = L.get(x)!.planets[g].kala; return ["kala", k.total - k.yuddha - k.hora.value - k.masa.value, x.r.kaala_bala[i] - x.r.yuddha_bala[i] - x.r.hora_bala[i] - x.r.masadhipathi[i], 0.12]; });
    // Six agree in every planet. In the others PyJHora steps outside 0-60: 1998 and 2001 leave the Moon's distance from the Sun above 180 unfolded; 1979 and 2010 give minus 1.5 and 61.4 for day and night strength,
    // and 1972 and 1993 lean the same way; 1972 also counts the waning Moon's own fortnight strength as a harmful planet's. The printed examples below settle both parts.
    expect([...new Set(off.map((x) => +x.slice(0, 4)))]).toEqual([1972, 2001, 1998, 1979, 2010, 1993]);
  });
  test("cheshta from Raman's tables of means", () => {
    const L = ledgers(() => ({ means: "raman" })), plain = over((x, g, i) => (i < 2 ? null : ["cheshta", L.get(x)!.planets[g].cheshta.value, x.r.cheshta_bala_new[i], 0.35]));
    // Where they differ PyJHora has left the kendra k above 180 (so the strength passes 60, which it cannot), or averaged 359 and 1 to 180: its figure is then k/3, (360-k)/3 or (180-k)/3.
    const slips = over((x, g, i) => { if (i < 2) return null; const k = L.get(x)!.planets[g].cheshta.kendra!.reduced, t = x.r.cheshta_bala_new[i] * 3, best = [k, 360 - k, 180 - k].reduce((a, b) => (Math.abs(b - t) < Math.abs(a - t) ? b : a)); return ["cheshta", best, t, 1.3]; });
    expect(slips).toEqual([]);
    expect(plain.length, plain.join()).toBe(14);
  });
  test("graded aspects and drik bala", () => {
    const off = all.flatMap(({ y, r, c }) => { const t = S.drishtiTable(c); return G.flatMap((g, i) => G.flatMap((h, j) => (g === h || near(t.planets[g][h], Math.min(60, r.aspects[i][j]), 0.1) ? [] : [say(`${y} ${g}>${h}`, t.planets[g][h], r.aspects[i][j])]))); });
    expect(off).toEqual([]);
    // Their table runs past a full aspect where Saturn's extra 45 meets a common 37 or more; a full aspect is 60 (BPHS 26.2-5), so that much is taken off before comparing.
    const L = ledgers(({ good }) => ({ benefics: good }));
    expect(over((x, g, i) => { const extra = TS.reduce((n, h, j) => n + (h === g ? 0 : ((x.good.includes(h) ? 1 : -1) * Math.max(0, x.r.aspects[j][i] - 60)) / 4), 0); return ["drik", L.get(x)!.planets[g].drik.value, x.r.drik_bala[i] - extra, 0.06]; })).toEqual([]);
  });
  test("bhava dig bala", () => {
    const off = all.flatMap(({ y, r, c, day }) => S.bhavaBala(c, day, S.shadbalaLedger(c, day)).flatMap((b, i) => (b.dig.value === r.bhava_dig_bala[i] ? [] : [`${y} ${i + 1} ${b.dig.value} ${r.bhava_dig_bala[i]}`])));
    expect(off).toEqual([]);
  });
  test("vimsopaka: the count of good charts, and our own two modules agree", () => {
    // Their Hora chart follows another rule (docs/ENGINE.md), so D2 is left out of the comparison; for the nodes they use other own signs.
    const sets = { shadvarga: "shadvarga", sapthavarga: "saptavarga", dhasavarga: "dashavarga", shodhasavarga: "shodashavarga" } as const;
    const off = all.flatMap(({ y, r, c }) => { const t = S.vimsopakaTable(c); return Object.entries(sets).flatMap(([k, s]) => TS.flatMap((g, i) => {
      const ours = t[g][s].rows.filter((x) => x.good && x.n !== 2).map((x) => `D${x.n}`).join("/"), theirs = r.vimsopaka[k][i][1][1].split("/").filter((x: string) => x && x !== "D2").join("/");
      return ours === theirs ? [] : [`${y} ${g} ${s} ${ours} ${theirs}`];
    })); });
    expect(off).toEqual([]);
    const own = all.flatMap(({ y, c }) => { const t = S.vimsopakaTable(c); return ([["six", "shadvarga"], ["seven", "saptavarga"], ["ten", "dashavarga"], ["sixteen", "shodashavarga"]] as const).flatMap(([a, b]) => { const v = E.vimsopaka(c, a); return G.flatMap((g) => (near(v[g].points, t[g][b].points, 1e-9) ? [] : [say(`${y} ${g} ${a}`, v[g].points, t[g][b].points)])); }); });
    expect(own).toEqual([]);
  });
});

/* ------------------------------------------------ printed examples ---------------------------------------------- */

const dm = (d: number, m = 0, s = 0) => d + m / 60 + s / 3600;
const list = (what: string, ours: number[], book: number[], by: number) => ours.flatMap((v, i) => (near(v, book[i], by) ? [] : [say(`${what} ${i + 1}`, v, book[i])]));

describe("Raman's Standard Horoscope, 16 October 1918, 2 pm local time, 13N 77E35", () => {
  let c: E.Chart, day: E.DayFacts, led: S.StrengthLedger;
  const col = (f: (x: S.StrengthLine) => number) => TS.map((g) => f(led.planets[g]));
  beforeAll(async () => {
    const b = await birth(1918, 10, 16, 14, 0, 13, dm(77, 35), dm(77, 35) / 15), half = [dm(294, 57), dm(328, 16, 20), dm(1, 35, 40), dm(34, 55), dm(61, 35, 40), dm(88, 16, 20)];
    day = b.day;
    c = S.chartFromPlaces(b.c, {
      lon: { Su: dm(179, 8), Mo: dm(311, 40), Ma: dm(229, 49), Me: dm(180, 33), Ju: dm(83, 35), Ve: dm(170, 4), Sa: dm(124, 51), Ra: dm(233, 23), Ke: dm(53, 23) },
      asc: dm(294, 57), mc: dm(214, 55), ayan: dm(21, 16), middles: [...half, ...half.map((x) => E.norm360(x + 180))],
    });
    led = S.shadbalaLedger(c, day, { ayana: "kranti", doubled: "kala", drekkana: "parashara", victor: "degrees", war: "disc", means: "raman" });
  });
  test("sthana bala", () => {
    expect(list("uchcha", col((x) => x.sthana.uchcha.value), [3.6, 32.9, 37.2, 54.8, 56.2, 2.3, 34.9], 0.08)).toEqual([]);
    expect(col((x) => x.sthana.ojayugma.value)).toEqual([0, 15, 15, 30, 15, 30, 15]);
    expect(col((x) => x.sthana.kendradi.value)).toEqual([15, 30, 30, 60, 15, 15, 30]);
    // His rule on p. 41 gives a female planet the third part, his table the second (the Moon 15, Venus nil): the table is BPHS 27.6.
    expect(col((x) => x.sthana.drekkana.value)).toEqual([0, 15, 0, 0, 0, 0, 0]);
    const book = { Su: [15, 30, 1.875, 15, 15, 30, 22.5], Mo: [3.75, 7.5, 7.5, 15, 3.75, 7.5, 3.75], Ma: [30, 22.5, 7.5, 7.5, 7.5, 7.5, 30], Me: [22.5, 22.5, 22.5, 22.5, 22.5, 22.5, 15], Ju: [1.875, 7.5, 15, 7.5, 7.5, 30, 1.875], Ve: [22.5, 1.875, 30, 1.875, 1.875, 30, 22.5], Sa: [7.5, 7.5, 7.5, 7.5, 22.5, 22.5, 7.5] };
    const off = TS.flatMap((g) => led.planets[g].sthana.saptavargaja.rows.flatMap((r, i) => (r.value === book[g][i] ? [] : [`${g} D${r.n} ${r.value} ${book[g][i]}`])));
    // Two slips of his: Mars at Scorpio 19 49 is in Jupiter's trimsamsa, not its own; Saturn at Leo 4 51 is in the second seventh part, Virgo.
    expect(off).toEqual(["Ma D30 7.5 30", "Sa D7 22.5 7.5"]);
  });
  test("dig, kala and ayana", () => {
    expect(list("dig", col((x) => x.dig.value), [48.07, 32.25, 55.03, 21.86, 10.45, 14.95, 56.7], 0.02)).toEqual([]);
    expect(list("natonnata", col((x) => x.kala.natonnata.value), [48.84, 11.16, 11.16, 60, 48.84, 48.84, 11.16], 0.05)).toEqual([]);
    expect(list("paksha", col((x) => x.kala.paksha.value), [15.83, 88.34, 15.83, 44.17, 44.17, 44.17, 15.83], 0.03)).toEqual([]);
    expect(col((x) => x.kala.tribhaga.value)).toEqual([0, 0, 0, 0, 60, 0, 60]);
    const k = led.planets.Su.kala;
    expect([k.abda.lord, k.masa.lord, k.vara.lord, k.hora.lord]).toEqual(["Sa", "Me", "Me", "Mo"]);
    expect(S.aharganaLords(c, day).ahargana + 1).toBe(714404130045); // he counts the running day in
    expect(list("kranti", col((x) => x.kala.ayana.kranti), [-8.07, -10.6, -22.48, -8.6, 23.14, -4.56, 13], 0.03)).toEqual([]);
    // Mars and Venus: his own sums give 1.90 and 24.30; he prints half a point less.
    expect(list("ayana", col((x) => x.kala.ayana.value), [39.82, 43.25, 1.9, 40.75, 58.92, 24.3, 13.75], 0.03)).toEqual([]);
  });
  test("cheshta, from his tables of means", () => {
    expect(list("kendra", TS.slice(2).map((g) => led.planets[g].cheshta.kendra!.value), [293.15, 353.6, 105.99, 342.7, 63.19], 0.1)).toEqual([]);
    expect(list("cheshta", col((x) => x.cheshta.value), [0, 0, 22.28, 2.13, 35.33, 5.76, 21.06], 0.04)).toEqual([]);
  });
  test("drik bala and the totals", () => {
    expect(list("drik", col((x) => x.drik.value), [16.72, -11.9, 5.35, 16.05, -6.57, 18.67, 7.37], 0.15)).toEqual([]);
    expect(led.wars).toEqual([]);
    const slips = [0, 0, 22.5 - 0.5 - 0.3, 0, 0, -0.5, -15]; // the slips above, and 0.3 in adding Mars up
    expect(list("total", col((x) => x.total).map((v, i) => v + slips[i]), [377.255, 416.18, 322.59, 580.46, 442.87, 356.965, 371.79], 0.2)).toEqual([]);
    expect(list("ishta", col((x) => x.ishta.sripati.ishta), [9.12, 38.13, 28.79, 10.83, 44.56, 3.63, 27.11], 0.08)).toEqual([]);
    expect(list("kashta", col((x) => x.ishta.sripati.kashta), [45.54, 20.66, 29.32, 17.34, 9.73, 55.94, 31.26], 0.08)).toEqual([]);
  });
  test("bhava bala", () => {
    const b = S.bhavaBala(c, day, led);
    expect(b.map((x) => x.dig.value)).toEqual([30, 50, 10, 0, 20, 10, 30, 40, 20, 30, 40, 40]);
    expect(list("drishti", b.map((x) => x.drishti.value), [60.4, 37.9, 59.4, 28.8, 11.9, 4.4, 2.8, 29.9, 46.4, 45.4, 27.7, 97], 0.15)).toEqual([]);
    const his: Record<string, number> = { Su: 377.255, Mo: 416.18, Ma: 322.59, Me: 580.46, Ju: 442.87, Ve: 356.965, Sa: 371.79 }, book = [402.19 + 60, 399.69 + 60, 452.29 - 60, 385.765, 612.36, 594.86, 448.98, 447.155, 423.365, 458.29 - 60, 510.57, 579.87];
    // With his own planet totals put in. In this one table he has given Saturn's sixty for the third part of the day to Mars, so houses 1 and 2 stand sixty low and 3 and 10 sixty high.
    expect(list("house", b.map((x) => x.total - x.adhipati.value + his[x.adhipati.lord]), book, 0.5)).toEqual([]);
  });
});

test("V. P. Jain's worked birth, 13 September 1981, 1:30 am, Delhi", async () => {
  const { c, day } = await birth(1981, 9, 13, 1, 30, 28.65, 77.2167, 5.5);
  const led = S.shadbalaLedger(c, day, { ayana: "kranti", doubled: "kala", means: "raman", benefics: ["Mo", "Me", "Ju", "Ve"], victor: "degrees", war: "disc" }), P = led.planets, col = (f: (x: S.StrengthLine) => number) => TS.map((g) => f(P[g]));
  expect([
    ...list("uchcha", col((x) => x.sthana.uchcha.value), [14.54, 32.17, 4.94, 58.16, 34.85, 3.09, 48.81], 0.02),
    // He gives the whole of Leo and Virgo 45 for the Sun and Mercury; the Sun's moolatrikona ends at 20 degrees and Mercury's too (BPHS 3.51-54).
    ...list("saptavargaja", col((x) => x.sthana.saptavargaja.value), [112.5, 30, 135, 105, 58.13, 150, 82.5], 0.02),
    ...list("ojayugma", col((x) => x.sthana.ojayugma.value), [15, 0, 15, 0, 0, 15, 0], 0),
    ...list("sthana", col((x) => x.sthana.total), [172.04 - 15, 77.17, 184.94, 238.16 - 15, 152.98, 198.08, 206.31], 0.03),
    ...list("dig", col((x) => x.dig.value), [6.59, 12.22, 20.99, 31.97, 31.99, 53.29, 26.67], 0.02),
    ...list("natonnata", col((x) => x.kala.natonnata.value), [6.1, 53.9, 53.9, 60, 6.1, 6.1, 53.9], 0.05),
    ...list("paksha", col((x) => x.kala.paksha.value), [5.62, 108.76, 5.62, 54.38, 54.38, 54.38, 5.62], 0.02),
    ...list("ayana", col((x) => x.kala.ayana.value), [70.08, 43.19, 53.56, 37.1, 22.94, 15.41, 35.04], 0.03),
    ...list("kala before the war", col((x) => x.kala.total - x.kala.yuddha), [81.8, 205.85, 158.08, 210.68 + 0.8, 144.22 - 0.8, 135.89, 139.56], 0.06),
    ...list("cheshta", col((x) => x.cheshta.value), [0, 0, 20.93, 28.76, 8.43, 28.18, 5.05], 0.03),
    ...list("drik", col((x) => x.drik.value), [11.24, -0.32, -5.1, 4.29, 4.32, -2.86, 5.82], 0.02),
    ...list("total", col((x) => x.total - x.kala.yuddha), [331.67 - 15, 346.35, 396.98, 539.57 - 15 + 0.8, 376.23 - 0.8, 455.45, 391.98], 0.12),
  ]).toEqual([]);
  const k = P.Su.kala;
  expect([k.abda.lord, k.masa.lord, k.vara.lord, k.hora.lord]).toEqual(["Ma", "Ma", "Sa", "Me"]);
  // Mercury and Jupiter stand 0.06 degrees apart: he takes 0.80 from Mercury for Jupiter, which has the smaller longitude. The one war worked in print that we have.
  expect(led.wars.map((w) => [w.a, w.b, w.victor])).toEqual([["Me", "Ju", "Ju"]]);
  const gap = led.wars[0].before[0] - led.wars[0].before[1];
  expect(led.wars[0].passed).toBeCloseTo(gap / (190.4 - 6.6), 6);
  expect((gap + 15) / (190.4 - 16.6)).toBeCloseTo(0.8, 2); // his: Mercury 15 higher as above, and Venus's disc, 16.6, taken for Mercury's 6.6 (GBB 87)
});

test("graded aspects: Jagannatha Hora's printed table for 7 December 1996, 10:34, Chennai (percent)", async () => {
  // Rows: aspecting Sun to Ketu. Columns: Sun to Ketu, then the twelve houses from the ascendant's degree.
  const book = [[0, 0, 22, 0, 4, 0, 62, 8, 58, 26, 74, 49, 3, 99, 74, 49, 24, 0, 0, 0, 1], [12, 0, 0, 30, 56, 0, 0, 0, 16, 62, 24, 52, 87, 62, 37, 12, 0, 0, 0, 13, 51], [90, 10, 0, 76, 50, 23, 100, 0, 100, 5, 90, 100, 55, 28, 3, 0, 0, 0, 22, 92, 55],
    [0, 2, 37, 0, 0, 0, 70, 24, 74, 10, 46, 65, 29, 42, 90, 65, 40, 15, 0, 0, 0], [0, 16, 100, 0, 0, 2, 43, 60, 51, 0, 22, 69, 97, 11, 89, 78, 97, 33, 3, 0, 0], [0, 0, 0, 14, 29, 0, 28, 0, 20, 73, 51, 2, 96, 76, 51, 26, 1, 0, 0, 0, 24],
    [75, 75, 62, 90, 37, 61, 0, 96, 0, 0, 0, 0, 52, 87, 62, 24, 52, 87, 62, 76, 48], [41, 0, 0, 72, 62, 10, 84, 0, 100, 32, 36, 91, 66, 41, 16, 0, 0, 0, 9, 43, 66], [42, 79, 46, 26, 13, 65, 0, 100, 0, 0, 0, 0, 9, 43, 66, 32, 36, 91, 66, 41, 16]];
  const { c } = await birth(1996, 12, 7, 10, 34, 13.0878, 80.2785, 5.5), rules = ["joined", "parashara", "sripati"] as const;
  const off = rules.map((rule) => G.flatMap((g, i) => book[i].flatMap((v, j) => { const at = j < 9 ? c.p[G[j]].lon : c.asc + 30 * (j - 9), ours = S.sphutaDrishti(g, at - c.p[g].lon, rule) / 0.6; return j === i || near(ours, v, 1.6) ? [] : [`${g} ${j < 9 ? G[j] : "H" + (j - 8)}`]; })));
  expect(off[0]).toEqual([]);
  expect(off[1]).toEqual(["Ma Sa", "Ma Ke", "Ma H3", "Ju Ra", "Ju H5", "Ju H9"]); // where the letter of BPHS 26.9-12 leaves a jump
  expect(off[2].length).toBeGreaterThan(off[1].length);
});
test("graded aspects at the corners: the common scale and the special aspects of Mars, Jupiter and Saturn (BPHS 26.2-12)", () => {
  const at = (g: E.Graha, d: number, rule: S.DrishtiRule) => S.sphutaDrishti(g, d, rule);
  for (const rule of ["sripati", "parashara", "joined"] as const) {
    expect([0, 29, 30, 60, 90, 120, 150, 180, 240, 300, 330].map((d) => at("Su", d, rule))).toEqual([0, 0, 0, 15, 45, 30, 0, 60, 30, 0, 0]);
    expect([at("Ma", 90, rule), at("Ma", 210, rule), at("Ju", 120, rule), at("Ju", 240, rule), at("Sa", 60, rule), at("Sa", 270, rule)]).toEqual([60, 60, 60, 60, 60, 60]);
  }
  // "joined" never jumps.
  const jump = (rule: S.DrishtiRule) => (["Su", "Ma", "Ju", "Sa"] as const).flatMap((g) => Array.from({ length: 3600 }, (_, k) => k / 10).filter((d) => Math.abs(at(g, d, rule) - at(g, d + 0.1, rule)) > 1).map((d) => `${g} ${d + 0.1}`));
  expect(jump("joined")).toEqual([]);
  expect(jump("parashara").map((x) => x.split(" ")[0])).toEqual(["Ma", "Ju", "Ju"]);
});

test("lords of year and month: Santhanam's day, 1 June 1984; and by the Sun's ingress", async () => {
  const { c, day } = await birth(1984, 6, 1, 12, 0, 28.65, 77.2167, 5.5), a = S.aharganaLords(c, day);
  expect([a.year, a.month, TS[day.weekday]]).toEqual(["Ju", "Ve", "Ve"]);
  // Mesha sankranti by Lahiri's ayanamsa: Thursday 13 April 1972, Friday 13 April 2001 (evening both), Thursday 13 April 1989.
  const got = all.filter((x) => [1990, 1972, 2001].includes(x.y)).map((x) => S.solarLords(eph, x.c, x.tz * 3600)!);
  expect(got.map((x) => new Date((x.yearFrom - 2440587.5) * 864e5 + 5.5 * 3600e3).toISOString().slice(0, 10))).toEqual(["1989-04-13", "1972-04-13", "2001-04-13"]);
  expect(got.map((x) => x.year)).toEqual(["Ju", "Ju", "Ve"]);
  // Whatever the birth, the month starts within the 32 days before it and the year within 366.
  const all12 = all.map((x) => ({ x, s: S.solarLords(eph, x.c, x.tz * 3600)! }));
  expect(all12.filter(({ x, s }) => !(x.c.jdUT - s.monthFrom >= 0 && x.c.jdUT - s.monthFrom < 32 && x.c.jdUT - s.yearFrom >= 0 && x.c.jdUT - s.yearFrom < 366.3 && s.monthFrom >= s.yearFrom - 1e-6))).toEqual([]);
});

test("vimsopaka: Santhanam's Venus of 17 February 1984 makes 16.8 in the six charts", async () => {
  const { c } = await birth(1984, 2, 17, 22, 5, 28.65, 77.2167, 5.5), v = S.vimsopakaTable(c).Ve.shadvarga;
  expect(v.rows.map((r) => +r.points.toFixed(2))).toEqual([5.4, 0.5, 3.6, 4.5, 1.8, 1]);
  expect(v.points).toBeCloseTo(16.8, 9);
  expect([v.grade, v.yields]).toEqual(["Purna", "full"]);
});

test("rays: the example of BPHS 73", async () => {
  const { c: sky } = await birth(1990, 1, 1, 6, 30, 28.6139, 77.209, 5.5);
  const lon = { Su: dm(299, 36, 53), Mo: dm(66, 22, 58), Ma: dm(40, 56, 20), Me: dm(313, 9, 26), Ju: dm(313, 41, 18), Ve: dm(320, 4, 2), Sa: dm(223, 27, 24) }, c = S.chartFromPlaces(sky, { lon, asc: 310 });
  const r = S.planetRays(c).planets;
  // Printed raw rays, in rays and sixtieths: Su 5/33, Mo 6/40, Ma 2/22, Me 0/51, Ju 1/30, Ve 6/3, Sa 4/21. Jupiter and Saturn agree; for the rest the rule as printed gives the figures on the left, and the printed ones do not follow from it.
  expect(list("raw", TS.map((g) => r[g].raw), [6.09, 7.33, 2.14, 0.89, 1.5, 6.36, 4.35], 0.02)).toEqual([]);
  // The corrections printed with them: Jupiter 1/30 to 1/48, Venus 6/3 to 8/4, Saturn 4/21 to 1/44.
  expect([r.Ju, r.Ve, r.Sa].map((x) => x.factors[0].by)).toEqual([6 / 5, 4 / 3, 2 / 5]);
  expect([r.Ju.rays, r.Sa.rays].map((x) => +x.toFixed(2))).toEqual([1.81, 1.74]);
});

describe("the other readings", () => {
  test("each option moves only its own part", () => {
    const { c, day } = all[1], base = S.shadbalaLedger(c, day).planets;
    const changed = (o: S.StrengthOptions) => { const p = S.shadbalaLedger(c, day, o).planets, parts = (x: S.StrengthLine) => ({ sthana: x.sthana.total, dig: x.dig.value, kala: x.kala.total, cheshta: x.cheshta.value, drik: x.drik.value }); return Object.keys(parts(base.Su)).filter((k) => TS.some((g) => Math.abs((parts(p[g]) as any)[k] - (parts(base[g]) as any)[k]) > 1e-9)); };
    expect(changed({ saptavargaja: "parashara" })).toEqual(["sthana"]);
    expect(changed({ drekkana: "parashara" })).toEqual(["sthana"]);
    expect(changed({ means: "raman" })).toEqual(["cheshta"]);
    expect(changed({ cheshta: "motion" })).toEqual(["cheshta"]);
    expect(changed({ drik: "whole" })).toEqual(["drik"]);
    expect(changed({ aspects: "parashara" })).toEqual(["drik"]);
    expect(changed({ ayana: "khanda" })).toEqual(["kala", "cheshta"]); // the Sun's ayana is also his cheshta
    const k = S.shadbalaLedger(c, day, { doubled: "kala" }).planets;
    expect(TS.every((g) => near(k[g].total, base[g].total, 1e-9))).toBe(true);
  });
  test("every part lies within its bounds, and the ledger adds up", () => {
    const off = all.flatMap(({ y, c, day }) => { const l = S.shadbalaLedger(c, day); return TS.flatMap((g) => {
      const x = l.planets[g], sum = x.sthana.total + x.dig.value + x.kala.total + x.cheshta.value + x.naisargika + x.drik.value, in60 = [x.sthana.uchcha.value, x.dig.value, x.kala.natonnata.value, x.kala.paksha.value, x.cheshta.value, x.kala.ayana.value, x.ishta.sripati.ishta, x.ishta.parashara.kashta].every((v) => v >= 0 && v <= 61.5);
      return near(sum, x.total, 1e-9) && in60 && near(x.ishta.griha.shubha + x.ishta.griha.ashubha, 240, 1e-9) ? [] : [`${y} ${g}`];
    }); });
    expect(off).toEqual([]);
  });
  test("results are plain data and the summary ranks once each", () => {
    const { c, day } = all[4], s = S.strengthSummary(c, day), led = S.shadbalaLedger(c, day);
    expect(JSON.parse(JSON.stringify(led))).toEqual(led);
    expect(s.planets.map((p) => p.rank)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(s.houses.map((h) => h.rank)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(s.planets.map((p) => p.g)).toEqual(led.order);
  });
});
