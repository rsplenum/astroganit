/**
 * Ashtakavarga against: our older `ashtakavarga()`; PyJHora 5.0.8.5 run as a black box on twelve births, rasi and navamsa, two point tables;
 * the example horoscope of BPHS 67-70 (Santhanam); the Standard Horoscope of C. S. Patel and C. A. Subramania Aiyar's "Ashtakavarga" (14 Sep 1874);
 * and exercises of P. V. R. Narasimha Rao's book, as quoted in PyJHora's own tests. Printed slips are listed where they fall.
 */
import { beforeAll, describe, expect, test } from "vitest";
import fx from "./fixtures/deep-bindus.json" with { type: "json" };
import { eph } from "./load.ts";
import * as E from "../src/index.ts";
import * as B from "../src/deep/bindus.ts";

const P7 = E.SEVEN as Exclude<B.Giver, "As">[], rows = fx.rows as any[];
const all: { y: number; r: any; c: E.Chart }[] = [];
beforeAll(async () => {
  for (const r of rows) {
    const [y, m, d, h, mi, lat, lon, tz] = r.birth, ms = Date.UTC(y, m - 1, d, h, mi) - tz * 3600e3, jd = E.jdFromMs(ms);
    await eph.cover(jd - 3, jd + 3);
    all.push({ y, r, c: E.makeChart(eph, ms, lat, lon, { node: "true", sunrise: "centre" }) });
  }
});
/** Row written from another sign than Aries, put back in order. */
const from = (sign: number, row: number[]) => Array.from({ length: 12 }, (_, s) => row[(s - sign + 12) % 12]);
/** A printed sign chart: index = sign, digits 0-8 = Sun to Ketu, L = ascendant. */
const placed = (houses: string[]) => {
  const signs: Partial<Record<E.Graha, number>> = {}; let asc = 0;
  houses.forEach((x, s) => x.split("/").filter(Boolean).forEach((k) => { if (k === "L") asc = s; else signs[E.GRAHAS[+k]] = s; }));
  return { asc, signs };
};

test("with no options it is ashtakavarga()", () => {
  const off = all.flatMap(({ y, c }) => { const a = E.ashtakavarga(c), b = B.binduSet(c); return P7.flatMap((g) => (JSON.stringify([a.bav[g], a.reduced[g], a.pinda[g]]) === JSON.stringify([b.rows[g].points, b.rows[g].reduced, b.rows[g].pinda.sum]) ? [] : [`${y} ${g}`])).concat(JSON.stringify(a.sav) === JSON.stringify(b.sarva) ? [] : [`${y} sarva`]); });
  expect(off).toEqual([]);
});
test("the tables hold the points the verses count", () => {
  const count = (t: B.PointTable) => (["Su", "Mo", "Ma", "Me", "Ju", "Ve", "Sa", "As", "Ra"] as B.Taker[]).map((k) => B.GIVERS.reduce((n, g) => n + B.POINT_TABLES[t][k][g].length, 0));
  for (const t of ["varahamihira", "parashara", "prasnamarga"] as const) expect(count(t)).toEqual([48, 49, 39, 54, 56, 52, 39, 49, 43]);
  const differ = (a: B.PointTable, b: B.PointTable) => [...B.GIVERS, "Ra" as const].flatMap((k) => B.GIVERS.flatMap((g) => (B.POINT_TABLES[a][k][g].join() === B.POINT_TABLES[b][k][g].join() ? [] : [`${k}<${g}`])));
  expect(differ("varahamihira", "prasnamarga")).toEqual(["Mo<Ju", "Ve<Ma"]);
  expect(differ("varahamihira", "parashara")).toEqual(["Mo<Mo", "Mo<Ma", "Mo<Ju", "Ve<Ma"]);
});
test("PyJHora: points, givers, both reductions and pinda, rasi and navamsa", () => {
  const off = all.flatMap(({ y, r, c }) => ([["varahamihira", { table: "varahamihira" }], ["parashara", { table: "parashara" }], ["navamsa", { varga: 9 }]] as [string, B.BinduOptions][]).flatMap(([k, o]) => {
    const s = B.binduSet(c, o), t = r[k];
    return B.GIVERS.flatMap((g, i) => {
      const x = s.rows[g], say = (what: string, a: unknown, b: unknown) => (JSON.stringify(a) === JSON.stringify(b) ? [] : [`${y} ${k} ${g} ${what} ${JSON.stringify(a)} ${JSON.stringify(b)}`]);
      const prastara = B.GIVERS.map((w) => x.givers.map((who) => (who.includes(w) ? 1 : 0)));
      return [...say("points", x.points, t.bav[i]), ...say("givers", prastara, t.prastara[i].slice(0, 8)), ...say("trikona", x.trikona, t.trikona[i]),
        // It leaves the ascendant's row at the first reduction; Patel and Aiyar reduce all eight alike, and their printed ascendant row is matched below.
        ...(g === "As" ? [] : [...say("reduced", x.reduced, t.ekadhipatya[i]), ...say("pinda", [x.pinda.rasi, x.pinda.graha, x.pinda.sum], [0, 1, 2].map((j) => t.pinda[j][i]))])];
    }).concat(JSON.stringify(s.sarva) === JSON.stringify(t.sav) ? [] : [`${y} ${k} sarva`]);
  }));
  expect(off).toEqual([]);
});

describe("the Standard Horoscope of Patel and Aiyar (14 September 1874)", () => {
  // He counts from the bhava chart: ascendant Gemini; Sun and Mercury Virgo, Mars Leo, Moon, Jupiter and Venus Libra, Saturn Capricorn.
  const places = { asc: 2, signs: { Su: 5, Me: 5, Ma: 4, Mo: 6, Ju: 6, Ve: 6, Sa: 9 } as Partial<Record<E.Graha, number>> };
  let s: B.BinduSet, u: B.BinduUses;
  beforeAll(() => { s = B.binduSet(all[0].c, { places, table: "prasnamarga", ekadhipatya: "aiyar", occupants: "seven" }); u = B.binduUses(s); });
  test("rows before and after the reductions", () => {
    expect(s.rows.Su.points).toEqual(from(5, [5, 2, 4, 2, 2, 4, 6, 5, 4, 4, 4, 6]));
    expect(s.rows.Ma.points).toEqual(from(4, [6, 4, 1, 5, 1, 3, 3, 5, 2, 2, 3, 4]));
    expect(s.rows.Me.points).toEqual(from(5, [5, 2, 6, 1, 6, 5, 4, 3, 6, 4, 5, 7]));
    expect(s.rows.Ju.points).toEqual(from(6, [4, 6, 5, 2, 5, 5, 4, 5, 7, 5, 4, 4]));
    expect(s.rows.Sa.points).toEqual(from(9, [1, 2, 6, 3, 3, 5, 3, 5, 4, 2, 2, 3]));
// Cancer reads 5 in the scan, but the row is said to hold 49, which needs 4.
    expect(s.rows.As.points).toEqual(from(2, [6, 4, 5, 2, 5, 5, 4, 4, 4, 4, 4, 2]));
    expect(s.rows.Ma.trikona).toEqual(from(4, [5, 2, 0, 1, 0, 1, 2, 1, 1, 0, 2, 0]));
    expect(s.rows.Ma.reduced).toEqual(from(4, [5, 2, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0]));
    expect(s.rows.Ju.trikona).toEqual(from(6, [0, 1, 1, 0, 1, 0, 0, 3, 3, 0, 0, 2]));
    expect(s.rows.Ju.reduced).toEqual(from(6, [0, 1, 1, 0, 1, 0, 0, 3, 1, 0, 0, 2]));
    expect(s.rows.Sa.reduced).toEqual(from(9, [0, 0, 4, 0, 2, 0, 1, 2, 3, 0, 0, 0]));
    expect(s.rows.As.reduced).toEqual(from(2, [2, 0, 1, 0, 1, 1, 0, 2, 0, 0, 0, 0]));
    expect(s.rows.Mo.reduced).toEqual(Array.from({ length: 12 }, (_, i) => ({ 2: 3, 6: 1, 9: 2, 0: 3 } as Record<number, number>)[i] ?? 0));
    expect([s.rows.Su.left, s.rows.Me.left, s.rows.Ve.left]).toEqual([16, 13, 15]);
  });
  test("pindas", () => {
    expect(s.rows.Su.pinda.sum).toBe(204);
    expect([s.rows.Mo, s.rows.Ma, s.rows.Me, s.rows.Ju, s.rows.Ve, s.rows.Sa, s.rows.As].map((r) => [r.pinda.rasi, r.pinda.graha])).toEqual([[62, 32], [88, 65], [117, 53], [76, 20], [106, 42], [107, 46], [51, 40]]);
  });
  test("the whole, and who gives how much", () => {
    expect(s.sarva).toEqual([28, 28, 33, 32, 38, 27, 19, 33, 18, 23, 26, 32]);
    expect(B.GIVERS.map((g) => s.given[g])).toEqual([43, 36, 49, 46, 36, 40, 42, 45]);
  });
  test("houses, sums, parts of life and directions", () => {
    const g = Object.fromEntries(u.groups.map((x) => [x.id, x]));
    expect(["vitta", "trika", "inner", "outer", "bandhu", "sevaka", "poshaka", "ghataka", "kendra", "panaphara", "apoklima"].map((k) => g[k].points)).toEqual([178, 84, 155, 182, 78, 97, 84, 78, 110, 102, 125]);
    expect([g.vitta.holds, g.trika.holds]).toEqual([true, false]);
    expect(u.parts.slice(0, 1).concat(u.parts.slice(4)).map((p) => [p.first, p.middle, p.last])).toEqual([[121, 116, 100], [93, 116, 77], [110, 102, 125]]);
    expect([u.directions.best.byHouse, u.directions.best.byWheel]).toEqual(["North", "South"]);
    expect(u.dayThirds.points).toEqual([13, 17, 18]);
    expect(u.ages.As).toBe(33);
    expect(u.houses.filter((h) => h.grade === "poor").map((h) => h.house)).toEqual([5, 7, 8]);
  });
  test("timing numbers", () => {
    const t = (taker: B.Giver, origin: B.Giver, house: number) => B.timingNumber(s, taker, origin, house);
    // Star numbers in the book run from 1 (Ashvini) and signs from 1 (Aries); ours from 0.
    expect([t("Su", "Su", 9).product, t("Su", "Su", 9).star + 1]).toEqual([204 * 4, 6]);
    expect([t("Su", "Ju", 7).product, t("Su", "Ju", 7).star + 1]).toEqual([204 * 5, 21]);
    expect([t("Su", "Su", 7).product, t("Su", "Su", 7).star + 1]).toEqual([204 * 6, 9]);
    expect([t("Su", "Su", 8).product, t("Su", "Su", 8).sign + 1]).toEqual([204 * 5, 12]);
  });
});

describe("the example horoscope of BPHS 67-70", () => {
  // Ascendant Aquarius; Sun Capricorn, Moon Gemini, Mars Taurus, Mercury, Jupiter and Venus Aquarius, Saturn Scorpio. The nodes are left out.
  const places = { asc: 10, signs: { Su: 9, Mo: 2, Ma: 1, Me: 10, Ju: 10, Ve: 10, Sa: 7 } as Partial<Record<E.Graha, number>> };
  let s: B.BinduSet, u: B.BinduUses;
  // The notes state the "parashara" reading of the second reduction, but the worked Venus (62) comes only when the two empty signs 2 and 1 become 1 and 0: the reading of Patel and Aiyar.
  beforeAll(() => { s = B.binduSet(all[0].c, { places, ekadhipatya: "aiyar", occupants: "seven" }); u = B.binduUses(s); });
  test("printed rows", () => {
    expect(s.rows.Su.points).toEqual(from(9, [5, 3, 2, 4, 3, 4, 6, 5, 2, 3, 6, 5]));
    expect(s.rows.Su.reduced).toEqual(from(9, [3, 0, 0, 0, 1, 1, 4, 1, 0, 0, 4, 1]));
    expect(s.rows.Ma.points).toEqual(from(1, [3, 4, 5, 3, 2, 1, 6, 5, 2, 3, 2, 3]));
    expect(s.rows.Ve.points).toEqual(from(10, [4, 4, 5, 3, 6, 4, 3, 6, 6, 3, 5, 3])); // his Venus is Varahamihira's, not the one of BPHS 66
  });
  test("pindas", () => {
    const got = (g: B.Giver) => [s.rows[g].pinda.rasi, s.rows[g].pinda.graha];
    expect([got("Su"), got("Ve"), got("Sa")]).toEqual([[100, 48], [62, 10], [123, 74]]);
    expect(got("Ju")).toEqual([50, 65]); // he prints 60 and 65 but adds them to 115 and goes on with 115
    // Mars: from the very row he prints the rule gives 118 and 87, not his 80 and 33. Mercury likewise 132 and 99, not 95 and 59.
    expect([got("Ma"), got("Me")]).toEqual([[118, 87], [132, 99]]);
    // The Moon's printed row holds 51 points, two too many; reduced as it stands it gives his 95 and 63.
    const moon = B.ekadhipatyaShodhana(B.trikonaShodhana(from(2, [5, 3, 5, 4, 3, 6, 5, 2, 4, 5, 5, 4])), (x) => Object.values(places.signs).includes(x), "aiyar");
    expect(moon).toEqual([0, 2, 2, 0, 0, 0, 0, 3, 0, 0, 1, 2]);
    expect([moon.reduce((n, v, i) => n + v * B.RASI_GUNAKARA[i], 0), P7.reduce((n, g) => n + moon[places.signs[g]!] * B.GRAHA_GUNAKARA[g], 0)]).toEqual([95, 63]);
  });
  test("timing numbers and Saturn's counts", () => {
    const printed: Record<string, number> = { Mo: 158, Ma: 113, Me: 154 }; // his pindas where they differ from ours
    const his: B.BinduSet = { ...s, rows: Object.fromEntries(B.GIVERS.map((g) => [g, { ...s.rows[g], pinda: { ...s.rows[g].pinda, sum: printed[g] ?? s.rows[g].pinda.sum } }])) as B.BinduSet["rows"] };
    expect(B.binduUses(his).timing.map((t) => [t.taker, t.star + 1, t.sign + 1])).toEqual([["Su", 26, 8], ["Mo", 11, 8], ["Ma", 25, 1], ["Me", 14, 2], ["Ju", 1, 4], ["Ve", 27, 12], ["Sa", 8, 5]]);
    expect(u.saturnCounts).toEqual({ toSaturn: 30, fromSaturn: 16, together: 46 });
  });
});

describe("exercises from P. V. R. Narasimha Rao's book", () => {
  test("rows of two charts", () => {
    const a = B.binduSet(all[0].c, { places: placed(["8/5", "", "2/0/3", "", "6/4", "L", "7", "", "", "", "", "1"]), table: "parashara" });
    expect(B.GIVERS.map((g) => a.rows[g].points)).toEqual([[5, 3, 5, 3, 4, 4, 2, 3, 5, 4, 5, 5], [3, 2, 5, 3, 6, 3, 4, 5, 5, 5, 3, 5], [4, 3, 4, 3, 4, 3, 2, 5, 1, 3, 3, 4], [7, 4, 7, 4, 4, 3, 4, 4, 4, 3, 6, 4], [4, 3, 5, 6, 3, 7, 4, 3, 5, 6, 5, 5], [8, 7, 4, 3, 3, 2, 4, 6, 4, 4, 4, 3], [3, 3, 4, 3, 2, 3, 2, 3, 4, 5, 3, 4], [5, 5, 6, 3, 6, 3, 1, 7, 3, 4, 3, 3]]);
    expect(a.sarva).toEqual([34, 25, 34, 25, 26, 25, 22, 29, 28, 30, 29, 30]);
    expect(P7.map((g) => a.rows[g].pinda.graha)).toEqual([71, 91, 107, 75, 35, 35, 48]);
    // His sign pindas here are 108, 132, 90, 77, 119, 128, 69. Five of the seven are the trines alone, without the second reduction, and with Virgo as 6; the next chart is worked with both reductions and Virgo as 5.
    const six = P7.map((g) => a.rows[g].trikona.reduce((n, v, i) => n + v * (i === 5 ? 6 : B.RASI_GUNAKARA[i]), 0));
    expect(six).toEqual([108, 132, 106, 77, 119, 128, 74]);
    const b = B.binduSet(all[0].c, { places: placed(["8", "5", "", "", "", "L", "7", "2/4", "0/3", "1", "", "6"]), table: "parashara" });
    expect(b.sarva).toEqual([24, 25, 31, 28, 27, 39, 33, 29, 26, 22, 28, 25]);
  });
  test("a third chart, with its pindas", () => {
    const s = B.binduSet(all[0].c, { places: placed(["6/1/7", "", "", "", "", "", "8/4", "L", "3/2", "0", "5", ""]), table: "parashara" });
    expect(P7.map((g) => s.rows[g].points)).toEqual([[4, 2, 3, 4, 6, 5, 5, 3, 2, 6, 6, 2], [6, 3, 5, 3, 5, 5, 6, 3, 3, 4, 4, 2], [3, 2, 3, 4, 2, 5, 4, 3, 3, 4, 3, 3], [4, 6, 4, 3, 4, 7, 4, 5, 6, 3, 5, 3], [4, 4, 3, 5, 6, 5, 6, 4, 6, 4, 3, 6], [3, 5, 5, 4, 6, 2, 3, 6, 5, 2, 7, 4], [3, 2, 2, 3, 5, 6, 3, 4, 1, 3, 6, 1]]);
    expect(s.sarva).toEqual([27, 24, 25, 26, 34, 35, 31, 28, 26, 26, 34, 21]);
    expect(P7.map((g) => [s.rows[g].pinda.rasi, s.rows[g].pinda.graha])).toEqual([[152, 81], [85, 55], [52, 43], [95, 33], [68, 56], [154, 54], [162, 63]]);
  });
});

describe("the eight parts of a sign and transits", () => {
  test("parts", () => {
    expect([0, 3.74, 3.75, 29.99].map((x) => B.kakshyaOf(60 + x).lord)).toEqual(["Sa", "Sa", "Ju", "As"]);
    expect(B.kakshyaOf(64, "horaprakasha")).toEqual({ index: 2, lord: "Sa", from: 63.75, to: 67.5 });
    // The Sun in Gemini in the Standard Horoscope has four points: from the Sun, Mars, Mercury and Jupiter.
    const places = { asc: 2, signs: { Su: 5, Me: 5, Ma: 4, Mo: 6, Ju: 6, Ve: 6, Sa: 9 } as Partial<Record<E.Graha, number>> }, s = B.binduSet(all[0].c, { places, table: "prasnamarga" }), t = B.kakshyaTable(s, "Su");
    expect(t.lords.filter((_, i) => t.parts[2][i]).sort()).toEqual(["Ju", "Ma", "Me", "Su"]);
    // A row has as many pointed parts as points.
    expect(all.flatMap(({ c }) => { const b = B.binduSet(c, { rahu: true }); return [...B.GIVERS, "Ra" as const].filter((g) => JSON.stringify(B.kakshyaTable(b, g).parts.map((p) => p.filter(Boolean).length)) !== JSON.stringify((g === "Ra" ? b.rahu! : b.rows[g]).points)); })).toEqual([]);
  });
  test("transit at the birth instant reads the birth places themselves", () => {
    const off = all.flatMap(({ y, c }) => { const b = B.binduSet(c), t = B.transitPoints(eph, c, b, c.jdUT); return t.planets.filter((p) => p.sign !== c.signs[p.id] || p.points !== b.rows[p.id].points[c.signs[p.id]] || p.houseFromMoon !== E.houseFrom(p.sign, c.signs.Mo)).map((p) => `${y} ${p.id}`).concat(t.score === P7.reduce((n, g) => n + b.rows[g].points[c.signs[g]], 0) && t.pointed === t.planets.filter((p) => b.rows[p.id].givers[p.sign].includes(B.kakshyaOf(p.lon).lord)).length ? [] : [`${y} sums`]); });
    expect(off).toEqual([]);
  });
});
test("the other readings of the two reductions", () => {
  const row = [3, 2, 4, 0, 5, 2, 1, 2, 3, 2, 4, 0]; // Ar Le Sg 3 5 3, Ta Vi Cp 2 2 2, Ge Li Aq 4 1 4, Cn Sc Pi 0 2 0
  const t = (rule: B.TrikonaRule) => B.trikonaShodhana(row, rule);
  expect(t("least")).toEqual([0, 0, 3, 0, 2, 0, 0, 2, 0, 0, 3, 0]);
  expect(t("phaladeepika")).toEqual([0, 0, 3, 0, 2, 0, 0, 0, 0, 0, 3, 0]);
  expect(t("prasnamarga")).toEqual([0, 0, 3, 0, 2, 0, 0, 0, 0, 0, 3, 0]);
  expect(t("level")).toEqual([3, 2, 1, 0, 3, 2, 1, 0, 3, 2, 1, 0]);
  // Venus owns Taurus and Libra, 4 and 2: both empty, then Libra occupied, then Taurus.
  const e = (rule: B.EkadhipatyaRule, held: number[]) => { const x = B.ekadhipatyaShodhana([0, 4, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0], (s) => held.includes(s), rule); return [x[1], x[6]]; };
  expect((["common", "parashara", "aiyar"] as const).map((k) => [e(k, []), e(k, [6]), e(k, [1]), e(k, [1, 6])])).toEqual([[[2, 2], [2, 2], [4, 0], [4, 2]], [[2, 2], [2, 2], [4, 0], [4, 2]], [[2, 0], [2, 2], [4, 0], [4, 2]]]);
  expect(B.ekadhipatyaShodhana([0, 3, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0], (s) => s === 6, "parashara")[1]).toBe(1);
});
test("every set adds up and is plain data", () => {
  const off = all.flatMap(({ y, c }) => [1, 9, 10, 60].flatMap((varga) => (["varahamihira", "parashara", "prasnamarga"] as const).flatMap((table) => { const s = B.binduSet(c, { varga, table }), n = (x: number[]) => x.reduce((a, b) => a + b, 0), u = B.binduUses(s); return n(s.sarva) === 337 && n(s.sarvaWithAscendant) === 386 && n(Object.values(s.given)) === 337 && u.parts.filter((p) => !p.scheme.includes("without")).every((p) => p.first + p.middle + p.last === 337) && JSON.stringify(JSON.parse(JSON.stringify(u))) === JSON.stringify(u) ? [] : [`${y} ${varga} ${table}`]; })));
  expect(off).toEqual([]);
});
