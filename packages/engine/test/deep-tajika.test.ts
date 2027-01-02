/** Tajika: against the worked year chart in Vishvanatha's commentary on Tajika Neelakanthi (Bombay, 1888), the examples of the Venkateshvara edition's commentary, the annual charts of P. V. R. Narasimha Rao's
 * "Vedic Astrology: An Integrated Approach" (chapters 27-30), PyJHora run as a black box for 48 years of twelve lives, and the same rules worked again here another way. */
import { beforeAll, describe, expect, test } from "vitest";
import fx from "./fixtures/deep-tajika.json" with { type: "json" };
import { eph } from "./load.ts";
import { byDay, DAY_MS, grahaLon, GRAHAS, houseFrom, jdFromMs, LORDS, makeChart, mod, nakOf, norm360, ttFromUt, VIM_YEARS, type Chart, type Graha } from "../src/index.ts";
import * as T from "../src/deep/tajika.ts";

type Tara = T.Tara;
const rows = fx.rows as any[], all: Chart[] = [], years: { c: Chart; y: T.SolarChart; f: any; tag: string }[] = [];
const pos = (s: number, d: number, m = 0, x = 0) => s * 30 + d + m / 60 + x / 3600, apart = (a: number, b: number) => Math.abs(mod(a - b + 180, 360) - 180), utc = (y: number, m: number, d: number, h = 0, mi = 0, s = 0) => Date.UTC(y, m - 1, d, h, mi, s);
async function born(ms: number, lat: number, lon: number) { await eph.cover(jdFromMs(ms) - 3, jdFromMs(ms) + 3); return makeChart(eph, ms, lat, lon, { node: "true" }); }
beforeAll(async () => {
  for (const [i, r] of rows.entries()) {
    const [y, m, d, h, mi, lat, lon, tz] = r.birth, c = await born(Date.UTC(y, m - 1, d, h, mi) - tz * 3600e3, lat, lon);
    all.push(c);
    for (const f of r.years) years.push({ c, y: await T.solarChart(eph, c, f.age), f, tag: `${i}/${f.age}` });
  }
});
/** A chart with chosen longitudes, for the books' examples; the planets left out stand where `rest` puts them. */
function sky(lons: Partial<Record<Graha, number>>, asc: number, more: Partial<Record<Graha, Partial<Chart["p"]["Su"]>>> = {}): Chart {
  const c = all[0], ascSign = Math.floor(asc / 30);
  const p = Object.fromEntries(GRAHAS.map((g) => { const lon = lons[g] ?? c.p[g].lon, sign = Math.floor(lon / 30), n = nakOf(lon), house = houseFrom(sign, ascSign); return [g, { ...c.p[g], lon, sign, deg: lon % 30, house, bhava: house, nak: n.index, pada: n.pada, retro: false, combust: false, ...more[g] }]; })) as Chart["p"];
  return { ...c, asc, ascSign, p, signs: Object.fromEntries(GRAHAS.map((g) => [g, p[g].sign])) as Chart["signs"] };
}
const asYear = (c: Chart, natal: Chart, age: number, days = 360): T.SolarChart => ({ part: "year", age, path: [], arc: 0, start: 0, end: days * DAY_MS, chart: c, muntha: T.muntha(natal, c, 360 * age) });
const ids = (c: Chart, a: Tara, b: Tara, o?: T.YogaOptions) => T.readPair(c, a, b, o).yogas.map((y) => y.id), yoga = (c: Chart, a: Tara, b: Tara, id: T.YogaId) => T.readPair(c, a, b).yogas.find((y) => y.id === id);
// The year chart the 1888 edition works from beginning to end. Saturn is printed 46' in the table, 48' in the periods.
const BOOK = (sa = pos(6, 6, 46, 54)) => sky({ Su: pos(9, 7, 30, 6), Mo: pos(5, 22, 9, 47), Ma: pos(8, 14, 32, 36), Me: pos(8, 12, 16, 8), Ju: pos(8, 29, 35, 13), Ve: pos(7, 24, 31, 48), Sa: sa }, pos(0, 18, 3, 54));

describe("the worked chart of 1888", () => {
  test("the Sun's fivefold strength and its twelve divisions (Samjna-tantra 1)", () => {
    const p = T.panchaVargiya(BOOK()).Su;
    expect([p.kshetra, p.hadda, p.drekkana, p.navamsha].map((x) => [x.points, x.lord])).toEqual([[7.5, "Sa"], [7.5, "Ju"], [5, "Ju"], [2.5, "Ju"]]);
    expect(p.uchcha.points * 60).toBeCloseTo(9 * 60 + 43, -0.5);
    expect(Math.abs(p.total * 60 - (32 * 60 + 13))).toBeLessThan(1);
    expect(Math.abs(p.vishva * 60 - (8 * 60 + 3))).toBeLessThan(1);
    expect(p.grade).toBe("middling");
    expect(T.dwadashaVargiya(BOOK()).Su.parts.map((x) => x.lord).join(" ")).toBe("Sa Mo Sa Ma Me Ma Su Me Ju Ju Me Ma");
  });
  test("lord of the year: five office-bearers, Saturn the strongest", () => {
    // Ascendant of birth 5s 10°53'50", 49 years gone: the Muntha stands at 6s 10°53'50".
    const natal = sky({}, pos(5, 10, 53, 50)), year = asYear(BOOK(), natal, 49), l = T.yearLord(natal, year, {}, true);
    expect(apart(year.muntha.lon, pos(6, 10, 53, 50))).toBeLessThan(1e-6);
    expect([year.muntha.house, year.muntha.lord]).toEqual([7, "Ve"]);
    expect(l.candidates.map((x) => x.planet)).toEqual(["Me", "Ma", "Ve", "Su", "Sa"]);
    expect([l.lord, l.verse]).toEqual(["Sa", "VT 1.6"]);
  });
  test("Patyayini: steps, lengths and sub-periods", () => {
    const p = T.patyayini(asYear(BOOK(pos(6, 6, 48, 54)), all[0], 49), { levels: 2 }), len = (x: { start: number; end: number }) => (x.end - x.start) / DAY_MS, step = Object.fromEntries(p.steps.map((x) => [x.lord, x.step * 3600]));
    expect(p.periods.map((x) => x.lord)).toEqual(["Sa", "Su", "Me", "Ma", "As", "Mo", "Ve", "Ju"]);
    for (const [g, m] of [["Su", 41 * 60 + 12], ["Me", 4 * 3600 + 46 * 60 + 2], ["Ma", 2 * 3600 + 16 * 60 + 28]] as const) expect(Math.abs(step[g] - m), g).toBeLessThan(1);
    expect(len(p.periods[0])).toBeCloseTo(82 + 55 / 60 + 18 / 3600, 2);
    expect(len(p.periods[0].sub![0])).toBeCloseTo(19 + 5 / 60 + 59 / 3600, 2);
    expect(p.periods.map((x) => x.sub![0].lord)).toEqual(p.periods.map((x) => x.lord));
  });
  test("Mudda: star of birth plus years gone, less two; and the printed table of its parts", () => {
    // Venkateshvara edition, end of the period chapter: Rohini, 8 years gone, remainder 1, the Sun first; 18 30 21 54 48 57 51 21 60 days.
    const natal = sky({ Mo: 42 }, 15), m = T.mudda(natal, asYear(BOOK(), natal, 8), { whole: true, levels: 2, mudda: "table" }).periods, len = (x: { start: number; end: number }) => (x.end - x.start) / DAY_MS;
    expect(m.slice(0, 9).map((x) => [x.lord, +len(x).toFixed(6)])).toEqual([["Su", 18], ["Mo", 30], ["Ma", 21], ["Ra", 54], ["Ju", 48], ["Sa", 57], ["Me", 51], ["Ke", 21], ["Ve", 60]]);
    expect(m[0].sub!.slice(0, 2).map((x) => [x.lord, +len(x).toFixed(6)])).toEqual([["Su", 1.2], ["Mo", 2.4]]);
  });
});

describe("yogas: the commentators' examples", () => {
  test("nakta and yamaya: a third planet between two that do not see each other", () => {
    for (const mo of [8, 1]) { const y = yoga(sky({ Me: pos(4, 10), Ju: pos(11, 12), Mo: pos(mo, 8) }, 150), "Me", "Ju", "nakta"); expect(y?.through, String(mo)).toBe("Mo"); }
    expect(yoga(sky({ Ve: pos(0, 8), Mo: pos(1, 10), Ju: pos(3, 10) }, 180), "Ve", "Mo", "yamaya")?.through).toBe("Ju");
  });
  test("manau: Mars or Saturn takes the light", () => {
    for (const g of ["Ma", "Sa"] as const) { const c = sky({ Ve: pos(3, 15), Mo: pos(1, 10), Ma: pos(8, 1), Sa: pos(8, 1), [g]: pos(1, 12) }, 90); expect(T.link(c, "Mo", "Ve").state).toBe("itthashala"); expect(yoga(c, "Mo", "Ve", "manau")?.through).toBe(g); expect(T.readPair(c, "Mo", "Ve").verdict).toBe("broken"); }
  });
  test("kamboola at its best, and gairi-kamboola", () => {
    const k = yoga(sky({ Ma: pos(0, 20), Su: pos(0, 17), Mo: pos(3, 14) }, 15), "Ma", "Su", "kamboola");
    expect([k?.through, k?.kind]).toEqual(["Mo", "best-best"]);
    // Leo rises; the Moon, at the last degree of Virgo and tied to none, enters Libra where Saturn is exalted. The rest are kept where they do not see Virgo.
    const c = sky({ Su: pos(0, 8), Ma: pos(10, 12), Mo: pos(5, 29), Sa: pos(6, 5), Me: pos(0, 25), Ju: pos(0, 2), Ve: pos(10, 3) }, 135);
    expect(yoga(c, "Su", "Ma", "gairi-kamboola")?.through).toBe("Sa");
    expect(ids(c, "Su", "Ma")).not.toContain("kamboola");
  });
  test("at the end of a sign: itthashala across the edge, and tambira", () => {
    expect(T.link(sky({ Mo: pos(10, 29), Su: pos(11, 10) }, 15), "Mo", "Su").state).toBe("sign-end");
    expect(yoga(sky({ Ma: pos(3, 10), Sa: pos(10, 29), Ju: pos(11, 5) }, 105), "Ma", "Sa", "tambira")?.through).toBe("Ju");
  });
  test("radda is told from the planet that joins, whichever of the two is weak", () => {
    // Samjna-tantra 3.47, both examples with Aries rising. Told from the weak one, the first came out the other way round; and Jupiter, fallen at 10 Capricorn but in its own hadda, was not taken for weak at all.
    const fallsFirst = sky({ Ma: pos(11, 8), Ju: pos(9, 10) }, 15), failsLater = sky({ Ma: pos(3, 10), Ju: pos(11, 12) }, 15);
    for (const [a, b] of [["Ma", "Ju"], ["Ju", "Ma"]] as [Tara, Tara][]) {
      expect(yoga(fallsFirst, a, b, "radda")?.evidence).toContain("fails at first and comes in the end");
      expect(yoga(failsLater, a, b, "radda")?.evidence).toContain("begins well and then fails");
    }
  });
  test("debility and an enemy's sign weaken whatever smaller dignity stands beside them", () => {
    // Samjna-tantra 3.46: burnt, fallen, in an enemy's sign, turned back.
    const p = T.kutthaDurapha(sky({ Ju: pos(9, 10), Ma: pos(1, 28), Ve: pos(4, 1), Me: pos(5, 16), Sa: pos(6, 25) }, 15));
    expect(T.rankOf(sky({ Ju: pos(9, 10) }, 15), "Ju").rank).toBe("middling"); // its own hadda, for the Moon's yogas
    expect([p.Ju.hindered, p.Ju.weak.includes("debilitated"), p.Ju.strong.includes("in its own hadda")]).toEqual(["debilitated", true, true]);
    expect([p.Ma.hindered, p.Ma.strong.includes("in its own hadda"), p.Me.hindered, p.Sa.hindered]).toEqual(["in an enemy's sign", true, null, null]); // Mars in Taurus, its own hadda, Venus in the 4th from it
  });
  test("ikkabala and induvara", () => {
    const at = (houses: number[]) => T.tajikaYogas(sky(Object.fromEntries(T.TARAS.map((g, i) => [g, (houses[i] - 1) * 30 + 4 * i + 1])), 10)).whole?.id ?? null;
    expect([at([1, 2, 4, 5, 7, 8, 11]), at([3, 6, 9, 12, 3, 6, 9]), at([1, 3, 6, 9, 12, 3, 6])]).toEqual(["ikkabala", "induvara", null]);
  });
  test("orbs: the quick planet's own (default), the smaller, or the mean", () => {
    const c = sky({ Su: pos(0, 2), Sa: pos(2, 13) }, 15); // 11 degrees to go: the Sun's 15 holds it, Saturn's 9 does not, half their sum 12 does
    expect([T.link(c, "Su", "Sa").state, T.link(c, "Su", "Sa", { orb: "both", coming: 0 }).state, T.link(c, "Su", "Sa", { orb: "mean" }).state]).toEqual(["itthashala", "none", "itthashala"]);
    expect([T.link(c, "Su", "Sa").days, T.link(sky({ Su: pos(0, 2), Sa: pos(2, 2, 0, 20) }, 15), "Su", "Sa").complete]).toEqual([132, true]); // ST 3.6, twelve days a degree; ST 3.4, under half a minute
  });
});

describe("yogas in real years", () => {
  test("a pair reads the same from either side", () => {
    for (const { y, tag } of years) for (const a of T.TARAS) for (const b of T.TARAS) if (a < b) {
      const p = T.readPair(y.chart, a, b), q = T.readPair(y.chart, b, a), key = (r: T.PairReading) => r.yogas.map((x) => `${x.id} ${x.kind ?? ""} ${x.through ?? ""} ${/begins well|fails at first/.exec(x.evidence)?.[0] ?? ""}`).sort();
      expect([q.link, q.verdict, key(q)], `${tag} ${a}${b}`).toEqual([p.link, p.verdict, key(p)]);
    }
  });
  test("PyJHora joins and parts the same pairs, its orb a degree wider", () => {
    let seen = 0;
    for (const { y, f, tag } of years) for (const [i, a] of T.TARAS.entries()) for (const b of T.TARAS.slice(i + 1)) {
      const l = T.link(y.chart, a, b, { orb: "both", coming: 0 }), key = [a, b].sort().join(""), theirs = f.joins.includes(key) ? "itthashala" : f.parts.includes(key) ? "ishrafa" : "none";
      if (!l.aspect || (Math.abs(l.gap) > l.orb && Math.abs(l.gap) <= l.orb + 1)) continue; // it also joins planets in the 2nd, 6th, 8th and 12th from each other, which do not see
      seen++;
      expect(l.state === "sign-end" ? "none" : l.state, `${tag} ${key}`).toBe(theirs);
    }
    expect(seen).toBeGreaterThan(600);
  });
});

describe("strengths", () => {
  const H = ["Su", "Mo", "Ma", "Me", "Ju", "Ve", "Sa"];
  test("hadda: every degree as PyJHora has it, but for 14 to 22 Taurus", () => {
    // There it says Venus again; both editions, the old Egyptian terms and P. V. R. Narasimha Rao's table give Jupiter.
    const off = [...fx.hadda].flatMap((x, d) => (T.haddaLord(d + 0.5) === H[+x] ? [] : [d]));
    expect(off).toEqual([44, 45, 46, 47, 48, 49, 50, 51]);
    for (const row of T.HADDA) { expect(row.map(([g]) => g).sort()).toEqual(["Ju", "Ma", "Me", "Sa", "Ve"]); expect(row[4][1]).toBe(30); }
  });
  test("fivefold strength worked again from the tables", () => {
    const EX: Record<string, number> = { Su: 10, Mo: 33, Ma: 298, Me: 165, Ju: 95, Ve: 357, Sa: 200 }, SPEED = ["Ma", "Su", "Ve", "Me", "Mo", "Sa", "Ju"];
    for (const { y: { chart: c }, tag } of years) { const v = T.panchaVargiya(c); for (const g of T.TARAS) {
      const x = c.p[g].lon, share = (lord: string) => { const n = mod(c.signs[lord as Tara] - c.signs[g], 12); return lord === g ? 1 : [2, 4, 8, 10].includes(n) ? 0.75 : [0, 3, 6, 9].includes(n) ? 0.25 : 0.5; };
      const d = Math.floor(x), hadda = d >= 44 && d < 52 ? "Ju" : H[+fx.hadda[d]], low = apart(x, EX[g] + 180);
      expect(v[g].total, `${tag} ${g}`).toBeCloseTo(30 * share(LORDS[c.signs[g]]) + low / 9 + 15 * share(hadda) + 10 * share(SPEED[Math.floor(x / 10) % 7]) + 5 * share(LORDS[Math.floor(x / (10 / 3)) % 12]), 6);
    } }
  });
  test("the four joys: PyJHora's totals, but that it gives Venus the 12th for the 5th", () => {
    for (const { y, f, tag } of years) { const h = T.harshaBala(y.chart); T.TARAS.forEach((g, i) => { const shift = g !== "Ve" ? 0 : y.chart.p.Ve.house === 5 ? 5 : y.chart.p.Ve.house === 12 ? -5 : 0; expect(h[g].total - shift, `${tag} ${g}`).toBe(f.harsha[i]); }); }
  });
  test("aspects and their measure", () => {
    expect(Array.from({ length: 12 }, (_, k) => T.aspectKind(0, k))).toEqual(["open-enemy", null, "secret-friend", "secret-enemy", "open-friend", null, "open-enemy", null, "open-friend", "secret-enemy", "secret-friend", null]);
    expect([0, 60, 90, 120, 180, 240, 270, 300, 330].map((d) => T.sight(350, 350 + d))).toEqual([60, 40, 15, 45, 60, 45, 15, 10, 0]);
    expect([T.sight(0, 75), T.sight(0, 165), T.sight(0, 345)]).toEqual([27.5, 30, 30]);
  });
  test("lords of the three-sign groups change by day and night in the first eight signs only", () => {
    const day = "Su Ve Sa Ve Ju Mo Me Ma Sa Ma Ju Mo".split(" ");
    for (let s = 0; s < 12; s++) expect([T.trirashiLord(s, true), T.trirashiLord(s, false)]).toEqual([day[s], s < 8 ? day[(s + 4) % 8] : day[s]]);
  });
});

describe("lord of the year", () => {
  /** Varsha-tantra 1.5-8 once more, by sifting. */
  function again(natal: Chart, y: T.SolarChart, o: T.LordOptions = {}): { lord: string; five: Set<string> } {
    const c = y.chart, day = byDay(c), light = LORDS[c.signs[day ? "Su" : "Mo"]], mu = LORDS[mod(natal.ascSign + y.age, 12)], five = new Set<string>([LORDS[natal.ascSign], LORDS[c.ascSign], mu, T.trirashiLord(c.ascSign, day), light]);
    const v = T.panchaVargiya(c), at = (g: string) => v[g as Tara].vishva, sees = [...five].filter((g) => ![1, 5, 7, 11].includes(mod(c.signs[g as Tara] - c.ascSign, 12))), top = (l: string[]) => l.filter((g) => l.every((h) => at(h) - at(g) < 1 / 60));
    let lord = mu;
    if (!sees.length) { const t = top([...five]); if (t.length === 1) lord = t[0] as Tara; }
    else if (sees.some((g) => at(g) >= 5)) { const t = top(sees), by = (g: string) => [60, 0, 40, 15, 45, 0, 60, 0, 45, 15, 10, 0][mod(c.signs[g as Tara] - c.ascSign, 12)], best = t.filter((g) => t.every((h) => by(h) <= by(g))); if (best.length === 1) lord = best[0] as Tara; }
    if (lord === "Mo" && o.moon !== "keep") {
      // The Moon is the quickest: it applies when it stands behind, by up to its twelve degrees, in a sign that sees.
      const gap = (g: string) => c.p[g as Tara].deg - c.p.Mo.deg, to = [...five].filter((g) => g !== "Mo" && ![1, 5, 7, 11].includes(mod(c.signs[g as Tara] - c.signs.Mo, 12)) && gap(g) >= -0.5 / 60 && gap(g) <= 12).sort((a, b) => gap(a) - gap(b));
      lord = (to[0] ?? LORDS[c.signs.Mo]) as Tara;
    }
    return { lord, five };
  }
  test("seventy years of twelve lives", async () => {
    let handed = 0, toOther = 0;
    for (const [i, c] of all.entries()) for (let age = 0; age < 70; age += i < 9 ? 1 : 7) {
      const y = await T.solarChart(eph, c, age), l = T.yearLord(c, y), w = again(c, y);
      expect([l.lord, new Set(l.candidates.map((x) => x.planet))], `${i}/${age}`).toEqual([w.lord, w.five]);
      expect(T.yearLord(c, y, { moon: "keep" }).lord).toBe(l.chosen);
      if (l.chosen === "Mo") { handed++; if (l.lord !== LORDS[y.chart.signs.Mo]) { toOther++; expect(w.five.has(l.lord), `${i}/${age}`).toBe(true); } }
    }
    expect([handed > 20, toOther > 5]).toEqual([true, true]);
  });
  test("the Moon hands over only to another office-bearer", async () => {
    // Varsha-tantra 1.8 with both commentaries: in these years a planet without office stood first in the Moon's way, and used to be given the year.
    for (const [i, age, passed, lord] of [[0, 43, "Ma", "Ju"], [1, 2, "Sa", "Ve"], [2, 21, "Su", "Me"], [7, 20, "Ve", "Mo"]] as [number, number, Tara, Tara][]) {
      const y = await T.solarChart(eph, all[i], age), l = T.yearLord(all[i], y);
      expect([l.chosen, T.link(y.chart, "Mo", passed).state, l.candidates.some((x) => x.planet === passed), l.lord], `${i}/${age}`).toEqual(["Mo", "itthashala", false, lord]);
    }
  });
  test("lord of the month from six, of the day from seven", async () => {
    const c = all[1], y = await T.solarChart(eph, c, 30), m = await T.solarChart(eph, c, 30, [4]), d = await T.dayChart(eph, c, 30, 130), ml = T.monthLord(c, y, m), dl = T.monthLord(c, y, m, {}, d);
    expect(ml.candidates.flatMap((x) => x.offices).length).toBe(6);
    expect(dl.candidates.flatMap((x) => x.offices).length).toBe(7);
    expect([m.muntha.lon, d.muntha.lon].map((x) => mod(x - c.asc, 360))).toEqual([expect.closeTo(180 + 10, 6), expect.closeTo(180 + 10 + 10 / 12, 6)]); // thirty signs, then 2 1/2 degrees a month and 5 minutes a day
  });
});

describe("charts of the year and its parts", () => {
  test("the Sun back in its place, the Muntha a sign on, and the parts end to end", async () => {
    for (const { c, y, f, tag } of years) {
      expect(apart(y.chart.p.Su.lon, c.p.Su.lon) * 3600, tag).toBeLessThan(1);
      expect(Math.abs(ttFromUt(jdFromMs(y.start)) - f.tt) * 86400, tag).toBeLessThan(3);
      expect([y.muntha.sign, y.muntha.lord]).toEqual([(c.ascSign + f.age) % 12, LORDS[(c.ascSign + f.age) % 12]]);
    }
    for (const c of [all[0], all[6], all[8], all[9]]) for (const path of [[], [3], [3, 0], [11, 11, 11], [3, 0, 11, 2]]) {
      const p = await T.solarChart(eph, c, 21, path), s = await T.partStarts(eph, c, 21, path), sub = await T.solarChart(eph, c, 21, [...path, 7]);
      expect([s.length, s[0], s[12]]).toEqual([13, expect.closeTo(p.start, -1), expect.closeTo(p.end, -1)]);
      expect([sub.start, sub.end]).toEqual([expect.closeTo(s[7], -1), expect.closeTo(s[8], -1)]);
      s.slice(1).forEach((t, k) => expect(apart(grahaLon(eph, "Su", jdFromMs(t), c.settings), grahaLon(eph, "Su", jdFromMs(s[k]), c.settings))).toBeCloseTo(p.part === "year" ? 30 : 2.5 / 12 ** (path.length - 1), 4));
    }
    const day = await T.dayChart(eph, all[2], 10, 45);
    expect(apart(day.chart.p.Su.lon, all[2].p.Su.lon + 45) * 3600).toBeLessThan(1);
    expect(() => T.solarChart(eph, all[0], 1, [12])).toThrow(RangeError);
  });
  // Chapter 27 and 30: born 4 April 1970 17:50 IST, 81°12' E 16°15' N; and 1 June 1972 04:16 IST at the same place.
  test("five printed beginnings of years", async () => {
    const IST = 5.5 * 3600e3, c = await born(utc(1970, 4, 4, 17, 50) - IST, 16.25, 81.2);
    for (const [age, t] of [[17, utc(1987, 4, 5, 2, 15, 41)], [21, utc(1991, 4, 5, 3, 5, 33)], [23, utc(1993, 4, 4, 15, 19, 3)], [25, utc(1995, 4, 5, 3, 28, 36)], [28, utc(1998, 4, 4, 21, 59, 49)]]) expect(Math.abs((await T.solarChart(eph, c, age)).start + IST - t) / 1000, String(age)).toBeLessThan(60);
  });
  test("the year of 2000: joys and lord", async () => {
    const c = await born(utc(1967, 3, 8, 12, 10), 26.3, 73 + 4 / 60), y = await T.solarChart(eph, c, 33), h = T.harshaBala(y.chart);
    expect(apart(y.chart.asc, pos(9, 10, 50))).toBeLessThan(0.3);
    expect(T.TARAS.map((g) => [g, h[g].total])).toEqual([["Su", 0], ["Mo", 15], ["Ma", 0], ["Me", 10], ["Ju", 5], ["Ve", 10], ["Sa", 5]]);
    expect(T.yearLord(c, y).lord).toBe("Ma");
  });
  test("the year of 1993: Patyayini, and Mudda's first lord and its rest", async () => {
    const c = await born(utc(1972, 5, 31, 22, 46), 16.25, 81.2), y = await T.solarChart(eph, c, 21), p = T.patyayini(y, { levels: 1 }), m = T.mudda(c, y, { levels: 1 }).periods, yr = y.end - y.start;
    const want: [string, number, number][] = [["Ve", 1 + 38 / 60, 24.98], ["Me", 4 + 47 / 60, 48.17], ["Mo", 4 + 49 / 60, 0.51], ["Sa", 6.5, 25.74], ["As", 7 + 14 / 60, 11.21], ["Ju", 10 + 59 / 60, 57.35], ["Su", 17 + 5 / 60, 93.29], ["Ma", 23 + 53 / 60, 103.99]];
    expect(p.steps.map((x) => x.lord)).toEqual(want.map((x) => x[0]));
    p.periods.forEach((x, i) => { expect(Math.abs(p.steps[i].deg - want[i][1]) * 60, x.lord).toBeLessThan(x.lord === "As" ? 20 : 2); expect(Math.abs(((x.end - x.start) / yr) * 365.2425 - want[i][2]), x.lord).toBeLessThan(x.lord === "As" || x.lord === "Ju" ? 6 : 1); });
    expect([m[0].lord, ((m[0].end - m[0].start) / yr) * (120 / 18)]).toEqual(["Ra", expect.closeTo(0.79, 1.7)]);
  });
});

describe("periods of the year", () => {
  const tile = (l: T.YearPeriod[], a: number, b: number): boolean => l.length > 0 && Math.abs(l[0].start - a) < 1 && Math.abs(l[l.length - 1].end - b) < 1 && l.every((x, i) => x.end >= x.start && (!i || Math.abs(x.start - l[i - 1].end) < 1) && (!x.sub || tile(x.sub, x.start, x.end)));
  test("all five systems fill the year, and each period its own, without gap or overlap", async () => {
    for (const { c, y, tag } of years) for (const moon of ["progressed", "year", "birth"] as const) for (const whole of [false, true]) {
      if (moon !== "progressed" && !tag.endsWith("/24")) continue;
      for (const s of [T.mudda(c, y, { moon, whole }), T.muddaYogini(c, y, { moon, whole }), T.patyayini(y), T.varshaNarayana(y), T.varshaAshtottari(c, y, { moon, whole })]) { expect(tile(s.periods, y.start, y.end), `${tag} ${s.id} ${moon} ${whole}`).toBe(true); expect(s.periods[0].sub?.[0].sub?.length, s.id).toBeGreaterThan(0); }
    }
  });
  test("Mudda, Yogini and Ashtottari begin where the star of birth, moved a star a year, puts them", () => {
    const VIM = ["Ke", "Ve", "Su", "Mo", "Ma", "Ra", "Ju", "Sa", "Me"], YOG = ["Mangala", "Pingala", "Dhanya", "Bhramari", "Bhadrika", "Ulka", "Siddha", "Sankata"], len = (p: T.YearPeriod, y: T.SolarChart) => (p.end - p.start) / (y.end - y.start);
    for (const { c, y, tag } of years) {
      const star = Math.floor(c.p.Mo.lon / (40 / 3)), left = 1 - (c.p.Mo.lon / (40 / 3) - star), m = T.mudda(c, y, { levels: 1 }).periods, g = T.muddaYogini(c, y, { levels: 1 }).periods, lord = VIM[(star + y.age) % 9], k = (star + 1 + 3 + y.age - 1) % 8;
      expect([m[0].lord, len(m[0], y)], tag).toEqual([lord, expect.closeTo((left * VIM_YEARS[lord as Graha]) / 120, 5)]);
      expect(m.slice(0, 9).map((x) => x.lord)).toEqual(VIM.map((_, i) => VIM[(star + y.age + i) % 9]));
      expect([g[0].lord, len(g[0], y), len(g[1], y)], tag).toEqual([YOG[k], expect.closeTo((left * (k + 1)) / 36, 5), expect.closeTo((((k + 1) % 8) + 1) / 36, 5)]);
    }
  });
  test("Patyayini as PyJHora has it, order and lengths", () => {
    for (const { y, f, tag } of years) { const p = T.patyayini(y, { levels: 1 }).periods; expect(p.map((x) => [x.lord, (x.end - x.start) / (y.end - y.start)]), tag).toEqual(f.patyayini.map(([l, s]: [string, number]) => [l, expect.closeTo(s, 2.7)])); }
  });
  test("Patyayini: on level degrees the stronger first, and a planet at zero still has its place", () => {
    const c = sky({ Su: pos(0, 10), Mo: pos(1, 10), Ma: pos(3, 20), Me: pos(5, 15), Ju: pos(3, 5), Ve: pos(11, 27), Sa: pos(0, 20) }, 142), p = T.patyayini(asYear(c, c, 3)), v = T.panchaVargiya(c), at = (g: string) => p.steps.findIndex((x) => x.lord === g);
    expect([at("Su") < at("Mo"), at("Ma") < at("Sa")]).toEqual([v.Su.vishva > v.Mo.vishva, v.Ma.vishva > v.Sa.vishva]);
    expect(p.steps.reduce((t, x) => t + x.step, 0)).toBeCloseTo(27, 9);
    expect(tile(p.periods, 0, 360 * DAY_MS)).toBe(true);
  });
  test("Varsha Narayana: PyJHora's order of signs from the same start, and its years where one planet rules", async () => {
    // It starts from another sign than the book's Muntha, so the start is given. Aquarius and Scorpio, ruled by two, and Gemini with Mercury exalted in Virgo (the book adds a year, it does not) are left out.
    // For the birth of 20 December 1970 and one year gone it looked at the sky of the year after.
    let n = 0;
    for (const { c, y: own, f, tag } of years) {
      const y = tag === "8/1" ? await T.solarChart(eph, c, 2) : own, p = T.varshaNarayana(y, { levels: 1, narayanaFrom: f.seed }).periods, theirs = (f.narayana as [number, number][]).filter((x) => x[1] > 0).slice(0, p.length - 1);
      expect(p.slice(0, theirs.length).map((x) => +x.lord), tag).toEqual(theirs.map((x) => x[0]));
      theirs.forEach(([s, v], i) => { if (s === 7 || s === 10 || (s === 2 && y.chart.signs.Me === 5)) return; n++; expect(((p[i].end - p[i].start) / (y.end - y.start)) * 120, `${tag} ${s}`).toBeCloseTo(v, 3); });
    }
    expect(n).toBeGreaterThan(400);
    for (const { c, y } of years) { const first = +T.varshaNarayana(y, { levels: 1 }).periods[0].lord; expect([0, 6]).toContain(mod(first - c.ascSign - y.age, 12)); }
  });
  test("how a lord fares, and the ascendant's own period by decanate", () => {
    const at = (house: number) => sky({ Su: (house - 1) * 30 + 5, Sa: (house - 1) * 30 + 5, Ju: (house - 1) * 30 + 5 }, 3), good = (g: Tara) => Array.from({ length: 12 }, (_, i) => i + 1).filter((h) => T.lordFares(at(h), g).lifted);
    expect([good("Su"), good("Sa"), good("Ju")]).toEqual([[3, 6, 10, 11], [3, 6, 11], [1, 2, 3, 4, 5, 7, 9, 10, 11]]);
    expect([0, 1, 2].map((s) => [5, 15, 25].map((d) => T.ascendantPeriod(sky({}, s * 30 + d))))).toEqual([["good", "middling", "poor"], ["poor", "good", "middling"], ["poor", "middling", "good"]]);
  });
});

describe("the rest", () => {
  test("three-banner wheel: the Moon goes round by nines, the others by fours, the nodes back", () => {
    for (const c of [all[0], all[4]]) for (const [age, mo, rest] of [[0, 0, 0], [3, 3, 3], [4, 4, 0], [8, 8, 0], [9, 0, 1], [33, 6, 1]]) { const w = T.triPatakiSigns(c, age); for (const g of GRAHAS) expect(mod(w[g] - c.signs[g], 12), `${age} ${g}`).toBe(g === "Mo" ? mo : g === "Ra" || g === "Ke" ? mod(-rest, 12) : rest); }
  });
  test("twelve states of the Moon in a sign", () => expect([0, 2.4, 2.6, 15, 29.9].map((d) => T.moonState(sky({ Mo: 60 + d }, 15)))).toEqual(["Pravasa", "Pravasa", "Nasha", "Krida", "Sthira"].map((x, i) => (i === 3 ? T.MOON_STATES[6] : x))));
  test("the whole of a year in one call, north and south, near the circle and before 1900", async () => {
    for (const c of [all[6], all[8], all[9]]) { const y = await T.tajikaYear(eph, c, 33); expect([y.applies, y.months.length, y.periods.length, y.yogas.pairs.length, y.yogas.houses.length]).toEqual([true, 12, 5, 21, 11]); expect([y.months[0].start, y.months[11].end]).toEqual([expect.closeTo(y.year.start, -1), expect.closeTo(y.year.end, -1)]); expect(y.lord.candidates.length).toBeLessThanOrEqual(5); }
  });
});
