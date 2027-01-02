import { beforeAll, describe, expect, it } from "vitest";
import { eph } from "./load.ts";
import fx from "./fixtures/deep-kp.json" with { type: "json" };
import { makeChart } from "../src/chart.ts";
import { jdFromMs } from "../src/time.ts";
import { GRAHAS, type Graha } from "../src/zodiac.ts";
import { companions, houseOfYear, houseTies, kindActs, lalChart, lalDay, lalHour, lalMonth, lalPlanets, lalYear, LAL_ENEMIES, LAL_FRIENDS, LAL_ROUND, masnui, rins, roundPlanet, runningYear, sleepingHouses, tewaKinds, WAKING, yearHouse, type LalChart } from "../src/deep/lalkitab.ts";

const birth = (r: { birth: number[] }) => { const [y, m, d, h, mi, lat, lon, tz] = r.birth; return { ms: Date.UTC(y, m - 1, d, h, mi) - tz * 3600e3, lat, lon }; };
const chart = (at: Record<Graha, number>): LalChart => ({ kind: "birth", at });
const put = (s: string) => chart(Object.fromEntries(s.split(" ").map((x) => [x.slice(0, 2), +x.slice(2)])) as Record<Graha, number>);
const holds = (l: LalChart) => tewaKinds(l).filter((t) => t.holds).map((t) => t.id);
/** The book's own example (1952, 220-221): born 10 May 1898, 5.43 in the evening. */
const BOOK = put("Su7 Mo3 Ma6 Me7 Ju12 Ve8 Sa2 Ra3 Ke9");

describe("the 120-year table", () => {
  it("every year sends the twelve houses to twelve different houses, and every block of twelve years is a Latin square", () => {
    const bad: string[] = [], whole = (v: number[]) => [...v].sort((a, b) => a - b).join() === "1,2,3,4,5,6,7,8,9,10,11,12", H = Array.from({ length: 12 }, (_, i) => i + 1);
    for (let y = 1; y <= 120; y++) if (!whole(H.map((h) => yearHouse(y, h)))) bad.push(`year ${y}`);
    for (let b = 0; b < 10; b++) for (const h of H) if (!whole(H.map((i) => yearHouse(b * 12 + i, h)))) bad.push(`block ${b + 1} house ${h}`);
    expect(bad).toEqual([]);
  });
  it("rows as the 1952 edition prints them, with the four misprints settled", () => {
    const row = (y: number) => Array.from({ length: 12 }, (_, i) => yearHouse(y, i + 1)).join(" ");
    expect([1, 2, 3, 20, 89, 117, 120].map(row)).toEqual(["1 9 10 3 5 2 11 7 6 12 4 8", "4 1 12 9 3 7 5 6 2 8 10 11", "9 4 1 2 8 3 10 5 7 11 12 6", "2 7 5 12 3 9 10 1 4 6 8 11", "11 10 9 4 1 6 7 12 3 8 5 2", "12 2 4 5 6 1 8 9 3 11 10 7", "6 8 7 12 2 3 5 4 11 1 9 10"]);
    expect([yearHouse(76, 8), yearHouse(96, 12)]).toEqual([12, 8]);
  });
  it("the book's worked example: 44th year, 5th month, 17th day, 23rd hour", () => {
    const y = lalYear(BOOK, 44)!, m = lalMonth(y, 5), d = lalDay(m, 17), h = lalHour(d, 23);
    expect(y.at).toEqual(put("Su12 Mo5 Ma9 Me12 Ju11 Ve8 Sa10 Ra5 Ke1").at);
    expect(m.at).toEqual(put("Su5 Mo10 Ma2 Me5 Ju4 Ve1 Sa3 Ra10 Ke6").at);
    expect(d.at).toEqual(put("Su9 Mo2 Ma6 Me9 Ju8 Ve5 Sa7 Ra2 Ke10").at);
    expect(h.at).toEqual(put("Su7 Mo12 Ma4 Me7 Ju6 Ve3 Sa5 Ra12 Ke8").at);
    expect([lalYear(BOOK, 0), lalYear(BOOK, 121)]).toEqual([null, null]);
  });
  it("running years, the house of the year and the 35-year round", () => {
    const born = Date.UTC(1898, 4, 10, 12, 13);
    expect([runningYear(born, born), runningYear(born, Date.UTC(1941, 4, 10, 12, 12)), runningYear(born, Date.UTC(1941, 4, 10, 12, 14))]).toEqual([1, 43, 44]);
    expect([1, 3, 4, 10, 13, 19, 36, 37].map((y) => houseOfYear(y))).toEqual([1, 1, 2, 10, 11, 4, 9, 1]);
    expect([1, 10, 12, 13].map((y) => houseOfYear(y, true))).toEqual([7, 12, 8, 11]);
    expect(LAL_ROUND.reduce((n, [, y]) => n + y, 0)).toBe(35);
    for (const g of ["Ju", "Su", "Mo", "Ve", "Ma", "Me"] as Graha[]) expect(roundPlanet(WAKING[g].age).planet, g).toBe(g);
    expect([roundPlanet(36), roundPlanet(42), roundPlanet(48)].map((r) => r.planet)).toEqual(["Sa", "Ra", "Ke"]);
  });
});
describe("readings on made-up charts", () => {
  const scattered = "Su1 Mo2 Ma3 Me4 Ju5 Ve6 Sa8 Ra9 Ke3";
  it("kinds of chart", () => {
    expect(holds(put("Su4 Mo2 Ma3 Me3 Ju5 Ve6 Sa7 Ra9 Ke3"))).toEqual(["half-blind"]);
    expect(holds(put("Su10 Mo2 Ma3 Me9 Ju5 Ve6 Sa10 Ra9 Ke3"))).toEqual(["blind"]);
    expect(holds(put("Su2 Mo3 Ma3 Me5 Ju6 Ve8 Sa11 Ra4 Ke10"))).toEqual(["righteous", "minor"]);
    expect(holds(put("Su2 Mo3 Ma3 Me7 Ju6 Ve8 Sa9 Ra12 Ke6"))).toEqual(["minor"]);
    expect(holds(put("Su5 Mo1 Ma3 Me6 Ju9 Ve4 Sa9 Ra8 Ke2"))).toEqual(["grown"]);
    expect(holds(put(scattered))).toEqual([]);
  });
  it("sleep: a planet wakes when the house it needs is filled or it is at home", () => {
    const asleep = (l: LalChart) => lalPlanets(l).filter((p) => p.asleep).map((p) => p.planet);
    expect(asleep(put("Su2 Mo2 Ma3 Me5 Ju6 Ve4 Sa4 Ra6 Ke1"))).toEqual(["Su", "Mo", "Me", "Ve", "Sa", "Ra", "Ke", "Ju"].filter((g) => GRAHAS.includes(g as Graha)).sort((a, b) => GRAHAS.indexOf(a as Graha) - GRAHAS.indexOf(b as Graha)));
    expect(asleep(put("Su2 Mo10 Ma3 Me5 Ju9 Ve4 Sa4 Ra6 Ke12"))).toEqual([]);
    expect(sleepingHouses(put("Su1 Mo1 Ma1 Me1 Ju1 Ve1 Sa1 Ra1 Ke1")).map((s) => s.house)).toEqual([2, 3, 4, 5, 6, 8, 9, 10, 11, 12]);
  });
  it("companions, made-up planets, ties and debts", () => {
    expect(companions(put("Su10 Mo3 Ma3 Me3 Ju1 Ve1 Sa5 Ra1 Ke1"))).toEqual([{ pair: ["Su", "Sa"], by: "home", enemies: true }]);
    expect(masnui(put("Su5 Mo2 Ma3 Me9 Ju8 Ve5 Sa4 Ra10 Ke12")).map((m) => [m.acts, m.house])).toEqual([["Ju", 5]]);
    expect(houseTies(put("Su1 Mo8 Ma3 Me3 Ju5 Ve12 Sa12 Ra6 Ke12")).filter((t) => t.from === "Su").map((t) => [t.to, t.tie])).toEqual([["Mo", "clash"], ["Ma", "sudden"], ["Me", "sudden"], ["Ju", "help"]]);
    const r = rins(put("Su4 Mo1 Ma3 Me9 Ju10 Ve8 Sa7 Ra6 Ke12")).filter((x) => x.holds);
    expect(r.map((x) => [x.id, x.away, x.by])).toEqual([["pitri", true, [{ planet: "Me", house: 9 }]]]);
    expect(rins(put("Su1 Mo2 Ma3 Me1 Ju9 Ve3 Sa3 Ra10 Ke4")).filter((x) => x.holds).map((x) => x.id)).toEqual(["mother", "wife", "kin"]);
  });
  it("the friendship table: nobody is friend and enemy at once", () => { for (const g of GRAHAS) expect(LAL_FRIENDS[g].filter((x) => LAL_ENEMIES[g].includes(x) || x === g)).toEqual([]); });
});
describe("real charts", () => {
  beforeAll(async () => { const jd = jdFromMs(Date.UTC(1898, 4, 10)); await eph.cover(jd - 3, jd + 3); for (const r of fx.rows) { const j = jdFromMs(birth(r).ms); await eph.cover(j - 3, j + 3); } });
  it("the book's example birth gives the book's own houses", () => {
    // 5.43 pm, local time near Jalandhar.
    expect(lalChart(makeChart(eph, Date.UTC(1898, 4, 10, 17, 43) - (75.6 / 15) * 3600e3, 31.3, 75.6)).at).toEqual(BOOK.at);
  });
  it("every reading is plain data, and the kind acts carry no fear or cost", () => {
    for (const r of fx.rows) {
      const b = birth(r), l = lalChart(makeChart(eph, b.ms, b.lat, b.lon)), all = { l, p: lalPlanets(l), s: sleepingHouses(l), c: companions(l), m: masnui(l), t: houseTies(l), k: tewaKinds(l), r: rins(l), a: kindActs(l), y: lalYear(l, 30) };
      expect(JSON.parse(JSON.stringify(all))).toEqual(all); expect(all.p.length).toBe(9); expect(all.r.length).toBe(9);
    }
    const every = Array.from({ length: 12 }, (_, h) => kindActs(chart(Object.fromEntries(GRAHAS.map((g) => [g, h + 1])) as Record<Graha, number>))).flat();
    expect(every.length).toBeGreaterThan(25); expect(every.filter((a) => /death|die|curse|gold|silver|priest|pandit|astrologer|bury|must|otherwise/i.test(a.act))).toEqual([]);
  });
});
