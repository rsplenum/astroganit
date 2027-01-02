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
  // Why: for the Sun, Moon and Mercury the translator took the odd degrees as sixtieths of a sign, not thirtieths. His Venus is 38/4/32 before the division by six, which makes 6.35 and not 6/3.
  const slip = (at: number, full: number) => ((Math.floor(at / 30) + (at % 30) / 60) * full) / 6;
  expect(list("slip", [slip(lon.Su - 190, 10), slip(213 - lon.Mo, 9), slip(345 - lon.Me, 5)], [dm(5, 33), dm(6, 40), dm(0, 51)], 0.02)).toEqual([]);
  expect(r.Ve.raw).toBeCloseTo((38 + 4 / 60 + 32 / 3600) / 6, 1);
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

/* ------------------------------------------ the same rules worked a second time ---------------------------------- */

/** Births the fixture has none like: before 1900, before sunrise, at midnight, far south, far north, on the equator, at an eclipse, in the thick of a war. Year to minute, latitude, longitude, hours from Greenwich. */
const WIDE = [[1863, 1, 12, 6, 33, 22.57, 88.36, 5.89], [1869, 10, 2, 7, 11, 21.64, 69.6, 4.64], [1879, 3, 14, 11, 30, 48.4, 10, 0.667], [1893, 1, 5, 20, 38, 26.76, 83.37, 5.56], [1901, 6, 21, 2, 10, 64.15, -21.94, -1.46], [1950, 12, 21, 23, 50, -54.8, -68.3, -4],
  [1968, 3, 20, 12, 0, 0, -78.5, -5], [1981, 9, 13, 1, 30, 28.65, 77.2167, 5.5], [1999, 8, 11, 11, 3, 51.5, 0, 1], [2001, 9, 11, 4, 44, -41.29, 174.78, 12], [2024, 2, 29, 0, 5, -1.29, 36.82, 3], [2099, 7, 4, 15, 15, -33.9, 18.4, 2]] as const;
type Born = { y: number; c: E.Chart; day: E.DayFacts };
/** Every part from the rule in the book and the bare longitudes, with no helper of the engine: its own divisions, friendships, means and aspects. */
function again({ c, day }: Born): Record<T, Record<string, number>> {
  const lon = (g: T) => c.p[g].lon, turn = (x: number) => x - 360 * Math.floor(x / 360), gap = (a: number, b: number) => Math.min(turn(a - b), turn(b - a)), sign = (x: number) => Math.floor(turn(x) / 30);
  const LORD: T[] = ["Ma", "Ve", "Me", "Mo", "Su", "Me", "Ve", "Ma", "Ju", "Sa", "Sa", "Ju"], HIGH: Record<T, number> = { Su: 10, Mo: 33, Ma: 298, Me: 165, Ju: 95, Ve: 357, Sa: 200 }, ROOT: Record<T, [number, number]> = { Su: [120, 140], Mo: [33, 60], Ma: [0, 12], Me: [165, 170], Ju: [240, 250], Ve: [180, 195], Sa: [300, 320] };
  const FRIEND: Record<T, string> = { Su: "+++0+--", Mo: "+00+000", Ma: "+++-+00", Me: "+-0+0+0", Ju: "+++-+-0", Ve: "--0+0++", Sa: "---+0++" }, I = (g: T) => TS.indexOf(g);
  const inPart = (n: number, x: number) => { const s = sign(x), d = turn(x) % 30, k = Math.floor((d * n) / 30), odd = s % 2 === 0;
    if (n === 1) return s; if (n === 2) return (d < 15) === odd ? 4 : 3; if (n === 3) return (s + 4 * k) % 12; if (n === 7) return (s + k + (odd ? 0 : 6)) % 12; if (n === 9) return ([0, 9, 6, 3][s % 4] + k) % 12; if (n === 12) return (s + k) % 12;
    return (odd ? [[5, 0], [10, 10], [18, 8], [25, 2], [30, 6]] : [[5, 1], [12, 5], [20, 11], [25, 9], [30, 7]]).find(([to]) => d < to)![1]; };
  const points = (g: T, n: number) => { const l = LORD[inPart(n, lon(g))]; if (n === 1 && lon(g) >= ROOT[g][0] && lon(g) < ROOT[g][1]) return 45; if (l === g) return 30; const near = [1, 2, 3, 9, 10, 11].includes((sign(lon(l)) - sign(lon(g)) + 12) % 12); return ({ "+": [7.5, 22.5], "0": [3.75, 15], "-": [1.875, 7.5] } as Record<string, number[]>)[FRIEND[g][I(l)]][near ? 1 : 0]; };
  const isDay = c.jdUT >= day.sunrise && c.jdUT < day.sunset, share = isDay ? (c.jdUT - day.sunrise) / (day.sunset - day.sunrise) : (c.jdUT - day.sunset) / (day.nextSunrise - day.sunset);
  const noon = (day.sunrise + day.sunset) / 2, off = Math.abs(c.jdUT - noon), byDay = 60 - 120 * Math.min(off, Math.abs(1 - off)), moon = gap(lon("Mo"), lon("Su")) / 3;
  const good = (g: T) => g === "Ju" || g === "Ve" || (g === "Mo" && moon >= 24) || (g === "Me" && !(["Su", "Ma", "Sa", "Ra", "Ke"] as const).some((x) => c.signs[x] === c.signs.Me));
  // Each hour belongs to the sixth weekday lord from the last. The year and month belong to the weekday their first day fell on; day nought of the count was a Sunday.
  const hour = (day.weekday + 5 * (Math.floor(share * 12) + (isDay ? 0 : 12))) % 7, count = 714402296627 + Math.floor(day.sunrise + c.lon / 360 - 588465.5), third = [["Me", "Su", "Sa"], ["Mo", "Ve", "Ma"]][isDay ? 0 : 1][Math.floor(share * 3)];
  // Means from the JPL table of 1800-2050, which stands on the fixed stars of 2000, so the ayanamsa of 2000 makes them sidereal.
  const cent = (c.jdTT - 2451545) / 36525, JPL: Partial<Record<T, [number, number]>> = { Su: [280.46457, 35999.37245], Me: [252.25032, 149472.67411], Ve: [181.9791, 58517.81539], Ma: [355.44657, 19140.30268], Ju: [34.39644, 3034.74613], Sa: [49.95424, 1222.49362] }, mean = (g: T) => turn(JPL[g]![0] + JPL[g]![1] * cent - (c.ayan - 1.39689 * cent));
  const sight = (g: T, at: number) => { const d = turn(at - lon(g)), rows: [number, number, number][] = [[30, 0, 15], [60, 15, 45], [90, 45, 30], [120, 30, 0], [150, 0, 60], [180, 60, 0]], i = d >= 300 || d < 30 ? -1 : d >= 180 ? 5 : Math.floor(d / 30) - 1, plain = i < 0 ? 0 : rows[i][1] + ((rows[i][2] - rows[i][1]) * (d - rows[i][0])) / (i === 5 ? 120 : 30);
    const s = Math.floor(d / 30), more = g === "Ma" && (s === 3 || s === 7) ? 15 : g === "Ju" && (s === 4 || s === 8) ? 30 : g === "Sa" && (s === 2 || s === 9) ? 45 : 0; return Math.min(60, plain + more); };
  const CORNER: Record<T, number> = { Su: c.mc, Ma: c.mc, Mo: c.mc + 180, Ve: c.mc + 180, Me: c.asc, Ju: c.asc, Sa: c.asc + 180 };
  return Object.fromEntries(TS.map((g, i) => {
    const d = lon(g) % 30, she = g === "Mo" || g === "Ve", he = ["Su", "Ma", "Ju"].includes(g), even = (s: number) => s % 2 === 1, dec = c.p[g].declination, ayana = Math.max(0, 30 + ((g === "Me" ? Math.abs(dec) : g === "Mo" || g === "Sa" ? -dec : dec) * 60) / 46.9), pak = good(g) || g === "Mo" ? moon : 60 - moon;
    const inner = g === "Me" || g === "Ve", m = g === "Su" || g === "Mo" ? 0 : mean(inner ? "Su" : g), lean = turn(lon(g) - m + 180) - 180, fast = g === "Su" || g === "Mo" ? 0 : mean(inner ? g : "Su");
    return [g, { uchcha: 60 - gap(lon(g), HIGH[g]) / 3, sapta: [1, 2, 3, 7, 9, 12, 30].reduce((t, n) => t + points(g, n), 0), oja: [1, 9].filter((n) => even(inPart(n, lon(g))) === she).length * 15, kendradi: [60, 30, 15][(sign(lon(g)) - sign(c.asc) + 12) % 3], drekkana: Math.floor(d / 10) === (he ? 0 : she ? 2 : 1) ? 15 : 0,
      dig: 60 - gap(lon(g), CORNER[g]) / 3, natonnata: g === "Me" ? 60 : ["Su", "Ju", "Ve"].includes(g) ? byDay : 60 - byDay, paksha: pak, tribhaga: g === "Ju" || g === third ? 60 : 0, abda: (Math.floor(count / 360) * 360) % 7 === i ? 15 : 0, masa: (Math.floor(count / 30) * 30) % 7 === i ? 30 : 0, vara: day.weekday === i ? 45 : 0, hora: hour === i ? 60 : 0, ayana,
      cheshta: g === "Su" ? ayana : g === "Mo" ? pak : gap(fast, m + lean / 2) / 3, naisargika: (60 * (["Sa", "Ma", "Me", "Ju", "Ve", "Mo", "Su"].indexOf(g) + 1)) / 7, drik: TS.reduce((t, x) => t + (x === g ? 0 : ((good(x) ? 1 : -1) * sight(x, lon(g))) / 4), 0) }];
  })) as unknown as Record<T, Record<string, number>>;
}
const parts = (x: S.StrengthLine): Record<string, number> => ({ uchcha: x.sthana.uchcha.value, sapta: x.sthana.saptavargaja.value, oja: x.sthana.ojayugma.value, kendradi: x.sthana.kendradi.value, drekkana: x.sthana.drekkana.value, dig: x.dig.value, natonnata: x.kala.natonnata.value, paksha: x.kala.paksha.value, tribhaga: x.kala.tribhaga.value,
  abda: x.kala.abda.value, masa: x.kala.masa.value, vara: x.kala.vara.value, hora: x.kala.hora.value, ayana: x.kala.ayana.value, cheshta: x.cheshta.value, naisargika: x.naisargika, drik: x.drik.value });

describe("births of every kind", () => {
  const born: Born[] = [];
  beforeAll(async () => { for (const [y, m, d, h, mi, lat, lon, tz] of WIDE) born.push({ y, ...(await birth(y, m, d, h, mi, lat, lon, tz)) }); });
  const wide = () => [...born, ...all];

  test("seventeen parts for each planet agree with a second working from the books", () => {
    // Saturn and Jupiter pull each other up to half a degree off the straight means over two centuries, hence the wider margin for cheshta.
    const off = wide().flatMap((b) => { const mine = S.shadbalaLedger(b.c, b.day).planets, other = again(b); return TS.flatMap((g) => Object.entries(parts(mine[g])).flatMap(([k, v]) => (near(v, other[g][k], k === "cheshta" ? 0.25 : 1e-6) ? [] : [say(`${b.y} ${g} ${k}`, v, other[g][k])]))); });
    expect(off).toEqual([]);
  });
  test("the total is the sum of the parts and the war, and both Shadbalas of the engine give it", () => {
    const off = wide().flatMap(({ y, c, day }) => { const l = S.shadbalaLedger(c, day), short = E.shadbala(c, day) as any; return TS.flatMap((g) => { const x = l.planets[g], t = Object.values(parts(x)).reduce((a, b) => a + b, 0) + x.kala.yuddha; return near(t, x.total, 1e-9) && near(x.total, short[g].total, 0.02) && near(x.rupas * 60, x.total, 1e-9) && x.strong === x.total >= S.REQUIRED_VIRUPAS[g] ? [] : [say(`${y} ${g}`, t, x.total)]; }); });
    expect(off).toEqual([]);
  });
  test("bounds: 60 for each part, save ayana by true declination, and the counted marks", () => {
    const top: Record<string, number> = { sapta: 225, oja: 30, drekkana: 15, abda: 15, masa: 30, vara: 45 };
    const off = wide().flatMap(({ y, c, day }) => (["ecliptic", "kranti", "khanda", "declination"] as const).flatMap((ayana) => TS.flatMap((g) => Object.entries(parts(S.shadbalaLedger(c, day, { ayana }).planets[g])).flatMap(([k, v]) => {
      const beyond = Math.abs(c.p[g].declination) > 23.45 && (k === "ayana" || (k === "cheshta" && g === "Su")); // only a planet further from the equator than the Sun ever goes
      return k === "drik" || (v >= 0 && v <= (top[k] ?? (ayana === "declination" && beyond ? 67 : 60.05))) ? [] : [`${y} ${g} ${k} ${ayana} ${v}`]; }))));
    expect(off).toEqual([]);
  });
  test("one of each: a lord of the year, month, day, hour and third; and day strength and night strength make 60 between them", () => {
    const off = wide().flatMap(({ y, c, day }) => { const p = S.shadbalaLedger(c, day).planets, held = (k: "abda" | "masa" | "vara" | "hora") => TS.filter((g) => p[g].kala[k].value > 0).length, k = p.Su.kala;
      return ["abda", "masa", "vara", "hora"].every((x) => held(x as "abda") === 1) && TS.filter((g) => p[g].kala.tribhaga.value).length === 2 && near(k.natonnata.value + p.Mo.kala.natonnata.value, 60, 1e-9) && near(p.Ju.kala.paksha.value + p.Sa.kala.paksha.value, 60, 1e-9) ? [] : [String(y)]; });
    expect(off).toEqual([]);
    // The count of days since creation must itself fall on the weekday of the birth.
    expect(wide().flatMap(({ y, c, day }) => (S.aharganaLords(c, day).ahargana % 7 === day.weekday ? [] : [y]))).toEqual([]);
  });
  test("noon and midnight, and the corners of the sky", () => {
    const { c, day } = all[0], sky = (at: Parameters<typeof S.chartFromPlaces>[1]) => S.chartFromPlaces(c, at), led = (x: E.Chart, o: S.StrengthOptions = {}) => S.shadbalaLedger(x, day, o).planets, moment = (jdUT: number) => led({ ...c, jdUT });
    const noon = moment((day.sunrise + day.sunset) / 2), night = moment((day.sunrise + day.sunset) / 2 + 0.5), n = (p: ReturnType<typeof led>) => TS.map((g) => Math.round(p[g].kala.natonnata.value * 1e6) / 1e6);
    expect([n(noon), n(night)]).toEqual([[60, 0, 0, 60, 60, 60, 0], [0, 60, 60, 60, 0, 0, 60]]);
    const deep: Record<T, number> = { Su: 10, Mo: 33, Ma: 298, Me: 165, Ju: 95, Ve: 357, Sa: 200 }, away = (by: number) => led(sky({ lon: Object.fromEntries(TS.map((g) => [g, deep[g] + by])) }));
    expect([0, 90, 180, 270].map((by) => TS.map((g) => +away(by)[g].sthana.uchcha.value.toFixed(6)))).toEqual([60, 30, 0, 30].map((v) => Array(7).fill(v)));
    // Sun and Mars strong in the south, the Moon and Venus in the north, Mercury and Jupiter in the east, Saturn in the west.
    const at = (on: number) => led(sky({ asc: 100, mc: 10, lon: Object.fromEntries(TS.map((g) => [g, on])) }));
    expect([10, 190, 100, 280].map((on) => TS.filter((g) => near(at(on)[g].dig.value, 60, 1e-9)).join())).toEqual(["Su,Ma", "Mo,Ve", "Me,Ju", "Sa"]);
    expect([10, 190, 100, 280].map((on) => TS.filter((g) => near(at(on)[g].dig.value, 0, 1e-9)).join())).toEqual(["Mo,Ve", "Su,Ma", "Sa", "Me,Ju"]);
    // New moon and full moon.
    const moon = (by: number) => led(sky({ lon: { Su: 200, Mo: 200 + by } })); expect([0, 180].map((by) => [moon(by).Ju, moon(by).Sa, moon(by).Mo].map((x) => x.kala.paksha.value))).toEqual([[0, 60, 0], [60, 0, 60]]);
  });
  test("war: only within a degree, paid by the loser to the victor, and nobody else touched", () => {
    const { c, day } = born[1], apart = (by: number, o: S.StrengthOptions = {}) => S.shadbalaLedger(S.chartFromPlaces(c, { lon: { Su: 10, Mo: 130, Ma: 50, Me: 15, Ju: 200, Ve: 90, Sa: 200 + by } }), day, o);
    expect([0.99, 1, 1.01, 359.01, 359].map((by) => apart(by).wars.length)).toEqual([1, 0, 0, 1, 0]);
    expect([apart(0.5, { victor: "degrees" }).wars[0].victor, apart(-0.5, { victor: "degrees" }).wars[0].victor]).toEqual(["Ju", "Sa"]); // fewer degrees wins, Sripati
    for (const war of ["gap", "disc"] as const) { const l = apart(0.5, { war }), w = l.wars[0]; expect(w.victor).toBe(c.p.Ju.lat > c.p.Sa.lat ? "Ju" : "Sa"); expect(w.passed).toBeGreaterThan(0); expect(TS.map((g) => l.planets[g].kala.yuddha)).toEqual(TS.map((g) => (g === w.victor ? w.passed : g === w.loser ? -w.passed : 0))); }
    // No Sun, Moon or node ever fights.
    expect(S.warsOf(S.chartFromPlaces(c, { lon: { Su: 10, Mo: 10.2, Ra: 10.4, Ma: 10.5, Me: 90, Ju: 150, Ve: 210, Sa: 300 } }))).toEqual([]);
  });
  test("least marks of the parts (BPHS 27.34-36): sthana, dig, cheshta, time, ayana in the order of the verse", () => {
    // Sitaram Jha's and R. C. Sharma's Sanskrit both read sthana-dik-cheshta-samaya-ayana; the Hindi with the first spells out cheshta 50 and time 112. Santhanam's English has the two exchanged.
    const verse: [T[], number[]][] = [[["Ju", "Me", "Su"], [165, 35, 50, 112, 30]], [["Ve", "Mo"], [133, 50, 30, 100, 40]], [["Ma", "Sa"], [96, 30, 40, 67, 20]]], order = ["sthana", "dig", "cheshta", "kala", "ayana"] as const;
    const { c, day } = all[2], p = S.shadbalaLedger(c, day).planets, need = (g: T, part: string) => p[g].floors.find((f) => f.part === part)!.need;
    for (const [who, marks] of verse) for (const g of who) expect(order.map((k) => need(g, k))).toEqual(marks);
    // No part is asked for more than it can hold: dig, cheshta and ayana end at 60.
    expect(TS.flatMap((g) => ["dig", "cheshta", "ayana"].filter((k) => need(g, k) > 60))).toEqual([]);
    const off = wide().flatMap((b) => { const a = S.shadbalaLedger(b.c, b.day).planets, k = S.shadbalaLedger(b.c, b.day, { doubled: "kala" }).planets; return TS.flatMap((g) => { const x = a[g], have = (q: string) => x.floors.find((f) => f.part === q)!; return near(have("kala").have, x.kala.total - x.kala.ayana.value, 1e-9) && have("cheshta").have === x.cheshta.value && x.floors.every((f) => f.met === f.have >= f.need) && x.floors.every((f, i) => near(f.have, k[g].floors[i].have, 1e-9)) ? [] : [`${b.y} ${g}`]; }); });
    expect(off).toEqual([]);
    // Every mark is one that some planet of each group reaches and some other misses.
    const seen = verse.flatMap(([who]) => order.flatMap((k) => { const met = wide().flatMap((b) => who.map((g) => S.shadbalaLedger(b.c, b.day).planets[g].floors.find((f) => f.part === k)!.met)); return met.includes(true) && met.includes(false) ? [] : [`${who[0]} ${k}`]; }));
    expect(seen).toEqual([]);
  });
  test("houses: the fifteen for the way a sign rises, by day, by night and at twilight (BPHS 27.30-31)", () => {
    const { c, day } = all[1], led = S.shadbalaLedger(c, day), twelve = { ...c, bhavaMiddles: Array.from({ length: 12 }, (_, i) => i * 30 + 5) }, strong = (jdUT: number) => S.bhavaBala({ ...twelve, jdUT }, day, led).filter((b) => b.rising.value === 15).map((b) => E.SIGNS[b.sign].en);
    const noon = (day.sunrise + day.sunset) / 2, head = ["Gemini", "Leo", "Virgo", "Libra", "Scorpio", "Aquarius"], back = ["Aries", "Taurus", "Cancer", "Sagittarius", "Capricorn"];
    // As Sitaram Jha's Hindi lists them: six by day, five by night, Pisces alone at dawn and dusk, and no other sign gains at that hour.
    expect([strong(noon), strong(noon + 0.5), strong(day.sunrise + 0.005), strong(day.sunset - 0.005)]).toEqual([head, back, ["Pisces"], ["Pisces"]]);
    const b = S.bhavaBala(c, day, led); expect(b.filter((x) => !near(x.full, x.total + x.rising.value + x.occupants.reduce((n, o) => n + o.value, 0), 1e-9))).toEqual([]);
  });
  test("houses: each strong in its own corner, half a sign at a time (BPHS 27.26-28)", () => {
    // Sign and half, and the house where the book makes it strongest: the one opposite the point it has taken away.
    const own: [number, number][] = [[5, 10], [35, 10], [65, 1], [95, 4], [125, 10], [155, 1], [185, 1], [215, 7], [245, 1], [265, 10], [275, 10], [290, 4], [305, 1], [335, 4]], { c, day } = all[1], led = S.shadbalaLedger(c, day);
    const off = own.flatMap(([lon, house]) => { const m = Array.from({ length: 12 }, (_, i) => E.norm360(lon + 30 * (i - house + 1))), at = (dig: "arc" | "steps", h: number) => { const x = Array.from({ length: 12 }, (_, i) => E.norm360(lon + 30 * (i - h + 1))); return S.bhavaBala({ ...c, bhavaMiddles: x }, day, led, { dig })[h - 1].dig.value; }, far = ((house + 5) % 12) + 1;
      return m[house - 1] === lon && (["arc", "steps"] as const).every((d) => near(at(d, house), 60, 1e-9) && near(at(d, far), 0, 1e-9)) ? [] : [`${lon} ${house}`]; });
    expect(off).toEqual([]);
  });
  test("twenty points: full marks at home in every chart, and each set adds to 20", () => {
    expect(Object.values(S.VIMSOPAKA_SETS).map((x) => Object.values(x).reduce((a: number, b) => a + b, 0))).toEqual([20, 20, 20, 20]);
    const off = wide().flatMap(({ y, c }) => { const t = S.vimsopakaTable(c); return G.flatMap((g) => Object.entries(t[g]).flatMap(([s, v]) => (v.points >= 5 - 1e-9 && v.points <= 20 && v.good === v.rows.filter((r) => r.good).length && (v.good < 2) === (v.honour === null) && v.rows.every((r) => r.standing !== "own" || r.points === r.full) ? [] : [`${y} ${g} ${s}`]))); });
    expect(off).toEqual([]);
  });
});

describe("the readings that are not the default, each by its own verse", () => {
  const at = (lon: Partial<Record<E.Graha, number>>, more: Partial<Parameters<typeof S.chartFromPlaces>[1]> = {}) => S.chartFromPlaces(all[0].c, { lon, ...more }), led = (c: E.Chart, o: S.StrengthOptions) => S.shadbalaLedger(c, all[0].day, o).planets;
  test("ayana by Parashara's 45, 33 and 12 (BPHS 27.15-17): a whole sign of each in turn, over a base of ninety", () => {
    const go = (g: T) => [0, 30, 60, 90, 180, 210, 270, 300].map((l) => +led(at({ [g]: l }, { ayan: 0 }), { ayana: "khanda" })[g].kala.ayana.value.toFixed(6)), north = [30, 45, 56, 60, 30, 15, 0, 4];
    for (const g of ["Su", "Ma", "Ju", "Ve"] as const) expect(go(g)).toEqual(north);
    for (const g of ["Mo", "Sa"] as const) expect(go(g)).toEqual(north.map((v) => 60 - v));
    expect(go("Me")).toEqual([30, 45, 56, 60, 30, 45, 60, 56]);
    // His three steps and Sripati's six draw the same curve to within a point and a half.
    for (let l = 0; l < 360; l += 7) { const c = at({ Su: l }, { ayan: 0 }); expect(Math.abs(led(c, { ayana: "khanda" }).Su.kala.ayana.value - led(c, { ayana: "kranti" }).Su.kala.ayana.value)).toBeLessThan(1.5); }
  });
  test("seven charts by Parashara's marks (27.2-4), moolatrikona in all of them", () => {
    const mark: Record<string, number> = { moolatrikona: 45, own: 30, "great-friend": 20, friend: 15, neutral: 10, enemy: 4, "great-enemy": 2 }, root: Record<T, number> = { Su: 4, Mo: 1, Ma: 0, Me: 5, Ju: 8, Ve: 6, Sa: 10 };
    const off = all.flatMap(({ y, c, day }) => { const p = S.shadbalaLedger(c, day, { saptavargaja: "parashara" }).planets; return TS.flatMap((g) => p[g].sthana.saptavargaja.rows.flatMap((r) => (r.value === mark[r.standing] && (r.n === 1 || (r.standing === "moolatrikona") === (r.sign === root[g])) ? [] : [`${y} ${g} D${r.n}`]))); });
    expect(off).toEqual([]);
  });
  test("eight kinds of motion and their marks (27.21-23)", () => {
    const mars = (deg: number, speed: number) => { const c = at({ Ma: 60 + deg }); return led({ ...c, p: { ...c.p, Ma: { ...c.p.Ma, speed } } }, { cheshta: "motion" }).Ma.cheshta; };
    const say8 = ([[15, -0.3], [0.1, -0.3], [15, 0.01], [15, 0.2], [15, 0.4], [15, 0.524], [15, 0.7], [29.8, 0.7]] as const).map(([d, v]) => { const x = mars(d, v); return `${x.motion!.kind} ${x.value}`; });
    expect(say8).toEqual(["vakra 60", "anuvakra 30", "vikala 15", "mandatara 15", "manda 30", "sama 7.5", "chara 45", "atichara 30"]);
  });
  test("rays by Saravali 36.6-9: the twelfth part's lord, home, height, retreat, and the Sun's fire", () => {
    const ray = (lon: Partial<Record<E.Graha, number>>, g: T, retro: E.Graha[] = [], full: "ten" | "seven" = "ten") => S.planetRays(at({ Su: 100, ...lon }, { retro }), "saravali", full).planets[g];
    // Jupiter at his height has all seven rays, threefold; at his lowest none. Seven for every planet by the larger school.
    expect([ray({ Ju: 95 }, "Ju").raw, ray({ Ju: 275 }, "Ju").raw, ray({ Su: 10 }, "Su", [], "seven").raw]).toEqual([7, 0, 7]);
    expect([ray({ Ju: 250 }, "Ju").factors[0].by, ray({ Ju: 20 }, "Ju", ["Ju"]).factors[0].by]).toEqual([3, 3]);
    expect([ray({ Ju: 98 }, "Ju").rays, ray({ Ve: 101 }, "Ve").rays > 0, ray({ Sa: 101 }, "Sa").rays > 0]).toEqual([0, true, true]); // near the Sun all but Venus and Saturn go dark
  });
});
