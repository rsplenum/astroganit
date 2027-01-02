/** Planet and star period systems: against PyJHora run as a black box for twelve births, and against the worked examples printed in the books.
 * Their Sun, Moon and planets leave out aberration (up to 20 arcseconds), which moves a period's start by as much as five days; nothing else is allowed for. */
import { beforeAll, describe, expect, test } from "vitest";
import fx from "./fixtures/deep-periods.json" with { type: "json" };
import { eph } from "./load.ts";
import { byDay, conditional, dayFacts, dignity, DAY_MS, GRAHAS, gulikaMandi, houseFrom, jdFromMs, makeChart, NAK, nakOf, SEVEN, vargaSign, VIM_YEARS, type Chart, type Graha } from "../src/index.ts";
import { ayurdaya, birthVowel, EDGE_STARS, KALA_YEARS, kalachakraPada, kalachakraTable, lordName, periodEntry, PLANET_SYSTEMS, planetSystem, rays, ripening, runningAt, skyNeeded, subSpans, tithiLord, YEAR_DAYS, type PeriodContext, type PeriodOptions, type Span } from "../src/deep/periods.ts";

type Row = [unknown[], number, number];
const DAYS = 5.5, rows = fx.rows as any[], all: { r: any; c: Chart; ctx: PeriodContext }[] = [];
beforeAll(async () => {
  for (const r of rows) {
    const [y, m, d, h, mi, lat, lon, tz] = r.birth, ms = Date.UTC(y, m - 1, d, h, mi) - tz * 3600e3, jd = jdFromMs(ms);
    await eph.cover(jd - 3, jd + 3);
    const c = makeChart(eph, ms, lat, lon, { node: "true", yearDays: YEAR_DAYS.sidereal, sunrise: "centre" });
    all.push({ r, c, ctx: { eph, day: dayFacts(eph, c, tz * 3600) } });
  }
});
const name = (x: unknown): string => (typeof x === "number" ? GRAHAS[x] ?? String(x) : x === "L" ? "As" : String(x));
/** Every birth where lords, lengths or dates part company. */
function against(get: (r: any) => Row[], id: string, o: PeriodOptions = {}, more: { n?: number; lord?: (s: Span) => string; theirs?: (x: unknown[]) => string; ctx?: (r: any) => PeriodContext } = {}): string[] {
  return all.flatMap(({ r, c, ctx }, i) => {
    const t = get(r), s = planetSystem(id).periods(c, { ...ctx, ...more.ctx?.(r) }, o).slice(0, Math.min(more.n ?? 9, t.length));
    expect(s.length, id).toBeGreaterThan(1);
    const a = s.map(more.lord ?? ((x) => x.lord)).join(" "), b = t.slice(0, s.length).map((x) => (more.theirs ?? ((l) => name(l[0])))(x[0])).join(" ");
    const off = s.some((x, k) => Math.abs(x.start - t[k][1]) > DAYS * DAY_MS || Math.abs(x.to - x.from - t[k][2]) > 0.011);
    return a !== b ? [`${i} ${a} | ${b}`] : off ? [`${i} dates`] : [];
  });
}
/** A chart with chosen longitudes, for the books' examples. */
function sky(lons: Partial<Record<Graha, number>>, asc = 15): Chart {
  const c = all[0].c, ascSign = Math.floor(asc / 30), at = (g: Graha) => lons[g] ?? c.p[g].lon, signs = Object.fromEntries(GRAHAS.map((g) => [g, Math.floor(at(g) / 30)])) as Record<Graha, number>;
  const p = Object.fromEntries(GRAHAS.map((g) => { const lon = at(g), n = nakOf(lon), sign = signs[g], house = houseFrom(sign, ascSign); return [g, { ...c.p[g], lon, sign, deg: lon % 30, house, bhava: house, nak: n.index, pada: n.pada, retro: false, combust: false, dignity: dignity(g, sign, lon % 30, signs), navamsa: vargaSign(9, lon), vargottama: vargaSign(9, lon) === sign }]; })) as Chart["p"];
  return { ...c, asc, ascSign, signs, p };
}
const deg = (s: number, d: number, m = 0, x = 0) => s * 30 + d + m / 60 + x / 3600;
/** Years, months, days, ghatis and palas of the 360-day reckoning the books use. */
const ymd = (y: number, m = 0, d = 0, g = 0, p = 0) => y + m / 12 + (d + g / 60 + p / 3600) / 360;
const DAY = 1 / 360, star = (n: number, share: number) => (n - 1 + share) * NAK, first = (id: string, c: Chart, o: PeriodOptions = {}, ctx: PeriodContext = {}) => planetSystem(id).periods(c, ctx, { year: 360, ...o });
const MRIGASHIRA = 3495 / 3571; // 58 ghatis 15 palas of 59:31, the birth BPHS 46 works through

describe("against PyJHora 5.0.8.5", () => {
  test("Vimshottari from every seed, from the 4th, 5th and 8th star, and in thirds", () => {
    const v = (k: string) => (r: any) => r.vimshottari[k] as Row[];
    expect(against(v("Mo"), "vimshottari")).toEqual([]);
    for (const [k, seed] of [["As", "As"], ["0", "Su"], ["2", "Ma"], ["7", "Ra"]]) expect(against(v(k), "vimshottari", { seed }), k).toEqual([]);
    for (const n of [4, 5, 8]) expect(against(v("star" + n), "vimshottari", { star: n }), String(n)).toEqual([]);
    expect(against(v("tribhagi"), "vimshottari", { scale: "third" }, { n: 12 })).toEqual([]);
  });
  test("six orders of sub-periods", () => {
    const orders = ["own", "own-back", "next", "next-back", "previous", "previous-back"] as const, sys = planetSystem("vimshottari");
    const bad = all.slice(0, 2).flatMap(({ r, c }, i) => orders.flatMap((order, k) => {
      const ours = sys.periods(c, {}, { order }).slice(0, 2).flatMap((s) => subSpans(sys, s, c, {}, { order })), theirs = r.order[String(k + 1)] as Row[];
      return ours.every((s, n) => s.lord === name(theirs[n][0][1]) && Math.abs(s.start - theirs[n][1]) < DAYS * DAY_MS) ? [] : [`${i} ${order}`];
    }));
    expect(bad).toEqual([]);
  });
  test("years that follow the Sun and the Moon", async () => {
    const key = { MEAN_TROPICAL_YEAR: "tropical", TRUE_TROPICAL_YEAR: "solar-tropical", SAVANA_YEAR: "savana", TRUE_LUNAR_YEAR: "lunar" } as const, bad: string[] = [];
    for (const i of [0, 1, 4]) {
      const { r, c, ctx } = all[i];
      await eph.cover(...skyNeeded(c, { year: "lunar" })!);
      for (const [k, year] of Object.entries(key)) planetSystem("vimshottari").periods(c, ctx, { year }).slice(0, 9).forEach((s, n) => { const off = Math.abs(s.start - r.years[k][n]) / DAY_MS; if (off > DAYS) bad.push(`${i} ${k} ${n} ${off.toFixed(1)}`); });
    }
    expect(bad).toEqual([]);
  }, 30_000);
  test("Ashtottari from Ardra, with its sub-periods", () => {
    // Birth 10, Moon in Purva Ashadha: they give Saturn three stars; BPHS 46.17-20 counts Abhijit as his fourth, as its worked birth in Uttara Ashadha shows.
    const sys = planetSystem("ashtottari");
    expect(all.flatMap(({ r, c }, i) => { const ours = sys.periods(c).slice(0, 2).flatMap((s) => subSpans(sys, s, c)); return ours.flatMap((s, n) => (s.lord === name(r.ashtottari.ardra[n][0][1]) && Math.abs(s.start - r.ashtottari.ardra[n][1]) < DAYS * DAY_MS ? [] : [i])); }).filter((x, i, a) => a.indexOf(x) === i)).toEqual(all.flatMap(({ c }, i) => ([19, 20, 21].includes(c.p.Mo.nak) ? [i] : [])));
  });
  test("Ashtottari from Krittika: the same lords unless they give Rahu a fifth star", () => {
    // They end Rahu's share with Revati, five stars, and give Jupiter Purva Ashadha; the rule is four stars to a harsh planet and three to a kind one (BPHS 46.19-21).
    const off = against((r) => r.ashtottari.krittika, "ashtottari", { school: "krittika" }, { n: 8 }).map((x) => +x.split(" ")[0]);
    expect(off).toEqual(all.flatMap(({ c }, i) => ([19, 22, 23, 24, 25, 26].includes(c.p.Mo.nak) ? [i] : [])));
  });
  test("Yogini, and two systems from the ascendant's star", () => {
    const g = { lord: (s: Span) => s.graha! };
    expect(against((r) => r.yogini, "yogini", {}, g)).toEqual([]);
    expect(against((r) => r.yoginiLagna, "yogini", { seed: "As" }, g)).toEqual([]);
    expect(against((r) => r.shodashottariLagna, "shodashottari", { seed: "As" })).toEqual([]);
  });
  test("Shashtihayani: same lords; they forget the stars of the group already passed", () => {
    const size: Record<string, number> = { Ju: 3, Su: 4, Ma: 3, Mo: 4, Me: 3, Ve: 4, Sa: 3, Ra: 4 };
    const bad = all.flatMap(({ r, c }, i) => {
      const s = planetSystem("shashtihayani").periods(c), t = r.shastihayani as Row[], star = t[0][2] / size[s[0].lord], passed = ((t[0][1] - c.ms) / DAY_MS / YEAR_DAYS.sidereal - s[0].from) / star;
      return s.slice(0, 8).map((x) => x.lord).join() === t.slice(0, 8).map((x) => name(x[0][0])).join() && Math.abs(passed - Math.round(passed)) < 0.02 && Math.round(passed) >= 0 && passed < size[s[0].lord] ? [] : [`${i} ${passed}`];
    });
    expect(bad).toEqual([]);
  });
  test("periods from the lunar day, the yoga and the karana", () => {
    expect(fx.tithi.map((g) => GRAHAS[g])).toEqual(Array.from({ length: 30 }, (_, t) => tithiLord(t)));
    expect(fx.yoga.map((g) => GRAHAS[g])).toEqual(Array.from({ length: 27 }, (_, y) => planetSystem("yoga-vimshottari").periods(sky({ Su: 0, Mo: (y + 0.5) * NAK }))[0].lord));
    expect(against((r) => r.tithi_ashtottari, "tithi-ashtottari", {}, { n: 8 })).toEqual([]);
    expect(against((r) => r.tithi_yogini, "tithi-yogini", {}, { lord: (s) => s.graha! })).toEqual([]);
    expect(against((r) => r.yoga_vimsottari, "yoga-vimshottari")).toEqual([]);
    expect(against((r) => r.karana_chathuraaseethi_sama, "karana-chaturashiti", {}, { n: 7 })).toEqual([]);
  });
  test("Buddhi-gati both rounds, Kala by arc, the natural ages, Rashi-bhukta and the Sages", () => {
    expect(against((r) => r.buddhi_gathi, "buddhi-gati", {}, { n: 18 })).toEqual([]);
    expect(against((r) => r.kaala, "kala", { school: "arc" })).toEqual([]);
    expect(against((r) => r.naisargika, "naisargika", { school: "yavana" })).toEqual([]);
    for (const [id, k] of [["rashi-bhukta", "rashiBhukta"], ["saptarshi", "saptharishi_nakshathra"]]) expect(all.flatMap(({ r, c }, i) => {
      const sys = planetSystem(id), t = r[k] as Row[], ours = sys.periods(c).slice(0, 2).flatMap((s) => subSpans(sys, s, c)).slice(0, t.length), id_ = (x: unknown) => String(x);
      return ours.every((s, n) => s.lord === id_(t[n][0][1]) && Math.abs(s.start - t[n][1]) < DAYS * DAY_MS) ? [] : [i];
    }), id).toEqual([]);
  });
  test("Mula and Kendradi as Sanjay Rath teaches: every length, and the kendra, panaphara, apoklima order", () => {
    const check = (id: string, k: string, o: PeriodOptions, n: number, seeds: (c: Chart) => number[], known: string[]) => expect(all.flatMap(({ r, c, ctx }, i) => {
      const t = r[k] as Row[], ours = planetSystem(id).periods(c, ctx, o), len = Object.fromEntries(ours.slice(0, n).map((s) => [s.lord, s.to - s.from])), lords = t.slice(0, n).map((x) => name(x[0][0]) as Graha);
      const bad = t.slice(0, n).flatMap((x) => (Math.abs((len[name(x[0][0])] ?? 0) - x[2]) > 0.01 ? [`${i} ${name(x[0][0])}`] : []));
      const inOrder = (list: Graha[]) => seeds(c).some((s) => list.map((g) => (c.signs[g] - s + 12) % 3).every((q, j, a) => !j || q >= a[j - 1]));
      return [...bad, ...(inOrder(lords) ? [] : [`${i} their order`]), ...(inOrder(ours.slice(0, n).map((s) => s.lord as Graha)) ? [] : [`${i} our order`])];
    })).toEqual(known);
    check("mula", "moola", {}, 9, (c) => [c.ascSign, c.signs.Su, c.signs.Mo], []);
    // Jupiter fallen in Capricorn: they take the shorter way to Sagittarius; BPHS 46.177 says the longer, to Pisces.
    check("kendradi", "karaka_kendradhi", { school: "rath" }, 8, (c) => GRAHAS.map((g) => c.signs[g]), ["1 Ju"]);
  });
  test("Karaka: the same, but they drop a significator in the ascendant, which the book gives twelve years", () => {
    const bad = all.flatMap(({ r, c }, i) => {
      const t = (r.karaka as Row[]).map((x) => name(Array.isArray(x[0][0]) ? (x[0][0] as unknown[])[1] : (x[0] as unknown[])[1] ?? x[0][0]) + Math.round(x[2])), ours = planetSystem("karaka").periods(c).filter((s) => c.p[s.lord as Graha].house !== 1).map((s) => s.lord + Math.round(s.to - s.from));
      return ours.join() === t.join() ? [] : [`${i} ${ours} | ${t}`];
    });
    expect(bad).toEqual([]);
  });
  test("Tara in both orders, once the strongest planet is agreed", () => {
    const pick = (k: string) => (r: any): PeriodContext => ({ strength: { [name(r.tara[k][0][0][0])]: 1 } });
    expect(against((r) => r.tara["2"], "tara", {}, { ctx: pick("2") })).toEqual([]);
    expect(against((r) => r.tara["1"], "tara", { school: "rath" }, { ctx: pick("1") })).toEqual([]);
  });
  test("Panchasvara counted from the star, and Ashtakavarga by shares", () => {
    const vowel = (l: unknown[]) => "aiueo"[["aakaasha", "agni", "prithvi", "vaayu", "jala"].indexOf(l[0] as string)];
    expect(against((r) => r.panchasvara["1"], "panchasvara", { school: "star" }, { n: 5, theirs: vowel })).toEqual([]);
    expect(against((r) => r.panchasvara["2"], "panchasvara", { school: "shastri" }, { n: 5, theirs: vowel })).toEqual([]);
    expect(against((r) => r.ashtaka_varga, "ashtakavarga", { school: "share" }, { n: 7 })).toEqual([]);
  });
  test("years of life before any cut: Pinda, Nisarga and Amsha", () => {
    const bad = all.flatMap(({ r, c }, i) => (["pinda", "nisarga", "amsha"] as const).flatMap((k) => ayurdaya(c, k).slice(1).flatMap((x) => { const t = (r.ayus[k].base as Row[]).find((y) => name(y[0][0]) === x.giver)![2]; return Math.abs(t - x.base) > 0.011 ? [`${i} ${k} ${x.giver} ${x.base.toFixed(2)} ${t}`] : []; })));
    expect(bad).toEqual([]);
  });
  test("rays before the sign's share: theirs are ours times one of a few plain fractions", () => {
    // Their multipliers are their own (an own sign by 4/3, and doublings the verses lack) and Saturn starts from four rays; BPHS 73.1 gives him five, and 73.3-7 the multipliers we use.
    const plain = [1 / 2, 1, 4 / 3, 2, 8 / 3, 4];
    const bad = all.flatMap(({ r, c }, i) => { const ours = rays(c); return (r.rashmi as Row[]).slice(0, 7).flatMap((x) => { const g = name(x[0][0]), k = (x[2] / ours[g].base) * (g === "Sa" ? 5 / 4 : 1); return plain.some((p) => Math.abs(k - p) < 0.02) ? [] : [`${i} ${g} ${k.toFixed(2)}`]; }); });
    expect(bad).toEqual([]);
  });
  test("Kalachakra: the nine signs of all 108 quarters", () => {
    // In two of the four backward groups of stars (Magha and Shravana on) they print the nine from the far end; the verses begin from the jiva in all four (BPHS 46.95).
    const flip: number[] = [], bad: number[] = [];
    (fx.padas as number[][]).forEach((t, q) => { const s = kalachakraPada(q).signs.join(); if (s === t.join()) return; (s === [...t].reverse().join() ? flip : bad).push(q); });
    expect(bad).toEqual([]);
    expect(flip.map((q) => Math.floor(q / 12)).filter((x, i, a) => a.indexOf(x) === i)).toEqual([3, 7]);
  });
  test("Kalachakra: five schools, fourteen periods and five sets of sub-periods", () => {
    const sys = planetSystem("kalachakra"), bad: string[] = [];
    for (const [k, school] of [["SANTHANAM", "parashara"], ["SM_SINGH", "singh"], ["RAGHAVACHARYA", "raghava"], ["BV_RAMAN", "raman"], ["PVR_SANJAY_RATH", "rath"]]) all.forEach(({ r, c, ctx }, i) => {
      const t = r.kalachakra[k] as { maha: Row[]; antara: number[] }, m = sys.periods(c, ctx, { school, years: 240 }).slice(0, t.maha.length), subs = m.slice(0, 5).map((s) => subSpans(sys, s, c, ctx, { school }).map((x) => x.lord).join(" "));
      const maha = m.findIndex((s, n) => s.lord !== String(t.maha[n][0][0]) || Math.abs(s.start - t.maha[n][1]) > DAYS * DAY_MS), sub = subs.findIndex((s, n) => s !== t.antara.slice(n * 9, n * 9 + 9).join(" "));
      if (maha >= 0) bad.push(`${i} ${school} period ${maha}`); else if (sub >= 0) bad.push(`${i} ${school} sub-periods of ${sub}`);
    });
    // Birth 3, Moon in Revati: four of theirs count Revati with Bharani; BPHS 46.57-58 and JP 17.102 put it with Ashwini.
    // Birth 5, Krittika's last quarter: after it they return to a forward order; Rohini, the next star, runs backward (BPHS 46.71).
    // Birth 9: Scorpio comes twice in the nine, and they begin the first one's sub-periods from the second's place.
    // Raghava's sub-periods differ for births 0, 1, 8 and 11 by the far-end reading above.
    expect(bad).toEqual(["3 parashara period 0", "5 parashara period 1", "9 parashara sub-periods of 1", "3 singh period 0", "0 raghava sub-periods of 0", "1 raghava sub-periods of 0", "5 raghava period 4", "8 raghava sub-periods of 0", "11 raghava sub-periods of 0", "3 raman period 0", "3 rath period 0"]);
  });
});

describe("the books' own examples", () => {
  const book = () => sky({ Su: deg(9, 29, 36, 53), Mo: deg(2, 6, 22, 58), Ma: deg(1, 10, 56, 20), Me: deg(10, 13, 9, 26), Ju: deg(10, 13, 41, 18), Ve: deg(10, 20, 4, 2), Sa: deg(7, 13, 27, 24), Ra: deg(2, 14), Ke: deg(8, 14) }, deg(10, 10));
  test("BPHS 46: balances worked from ghatis", () => {
    const m = sky({ Mo: star(5, MRIGASHIRA) }), v = first("vimshottari", m)[0];
    expect(v.lord).toBe("Ma"); expect(-v.from).toBeCloseTo(ymd(6, 10, 6, 22, 5), 4); expect(v.to).toBeCloseTo(ymd(0, 1, 23, 37, 55), 4);
    // Uttara Ashadha of 64:16, its first three quarters count as the star; 24:20 gone
    const a = first("ashtottari", sky({ Mo: star(21, 1460 / 3856) }))[0];
    expect(a.lord).toBe("Sa"); expect(a.to).toBeCloseTo(ymd(6, 2, 25, 38, 36), 4);
    const s = first("shodashottari", sky({ Mo: star(4, 615 / 3920) }))[0];
    expect(s.lord).toBe("Ve"); expect(Math.floor((-s.from - 2) * 360 - 270)).toBe(26); expect(Math.floor((s.to - 15) * 360 - 60)).toBe(3);
    // Mrigashira is the second star of the Sun's four: Rohini is spent
    const x = first("shashtihayani", m)[0];
    expect([x.lord, -x.from]).toEqual(["Su", expect.closeTo(2.5 * (1 + MRIGASHIRA), 9)]);
    // the Sitaram edition: Swati, 20 of 60 ghatis gone, leaves 5 years 4 months of Mercury
    const y = first("shashtihayani", sky({ Mo: star(15, 1 / 3) }))[0];
    expect([y.lord, y.to]).toEqual(["Me", expect.closeTo(ymd(5, 4), 9)]);
  });
  test("BPHS 46: first lords for a birth in Mrigashira", () => {
    // Chaturashiti: the English edition prints Mars, but its own table and rule (18th from Swati, remainder 4) give Mercury, as PyJHora does.
    const m = sky({ Mo: star(5, MRIGASHIRA) }), want: Record<string, string> = { panchottari: "Me", shatabdika: "Ma", chaturashiti: "Me", shattrimsha: "Ju", yogini: "Sankata", panchasvara: "a" };
    for (const [id, lord] of Object.entries(want)) expect(first(id, m)[0].lord, id).toBe(lord);
    expect(first("chaturashiti", sky({ Mo: star(18, 0.5) }))[0].lord).toBe("Me"); // the Sitaram edition's birth in Jyeshtha
    expect(birthVowel(m, "राम")).toBe(3); expect(birthVowel(m, "ॐ")).toBe(0);
  });
  test("BPHS 46.44-49: Kala, 3 ghatis 25 palas after sunrise", () => {
    const c = sky({}), rise = c.jdUT - (3 + 25 / 60) / 60, day = { sunrise: rise, sunset: rise + 0.5, nextSunrise: rise + 1, previousSunset: rise - 0.5, weekday: 0 }, k = first("kala", c, {}, { day });
    expect(k.map((s) => s.lord)).toEqual(GRAHAS);
    expect(Math.round(k[0].to * 360)).toBe(Math.round(ymd(2, 2, 28) * 360)); // printed 2y 2m 28d
    expect(k[8].to).toBeCloseTo(45 * k[0].to, 9);
  });
  test("BPHS 46.175-178: Karaka and Kendradi", () => {
    const c = book(), k = first("karaka", c), yr = Object.fromEntries(k.map((s) => [s.lord, s.to - s.from]));
    expect(k[0].lord).toBe("Su");
    for (const [g, y] of Object.entries({ Su: 11, Ve: 12, Ra: 4, Ju: 12, Sa: 9, Me: 12, Mo: 4, Ma: 3 })) expect(yr[g], g).toBeCloseTo(y, 9);
    const d = first("kendradi", c), groups = d.map((s) => s.lord);
    expect([groups[0], d[0].to]).toEqual(["Su", expect.closeTo(5, 9)]); // Capricorn is even: back to Leo
    expect(new Set(groups.slice(1, 4))).toEqual(new Set(["Ra", "Ke", "Mo"])); expect(new Set(groups.slice(4))).toEqual(new Set(["Ve", "Ju", "Me", "Ma", "Sa"]));
    expect(first("kendradi", c, { school: "lagna" }).length).toBe(9);
  });
  test("BPHS 46.207-209: Tara from Jupiter", () => {
    const t = first("tara", book(), {}, { strength: { Ju: 1 } }).slice(0, 9);
    expect(t.map((s) => s.lord + " " + s.note)).toEqual(["Ju Pratyari", "Sa Sadhaka", "Me Vadha", "Ke Maitra", "Ve Ati-maitra", "Su Janma", "Mo Sampat", "Ma Vipat", "Ra Kshema"]);
  });
  test("BPHS 71: years by points", () => {
    const r = Object.fromEntries(ayurdaya(book(), "rekha").map((x) => [x.giver, x.years]));
    expect(r.Su * 2).toBeCloseTo(ymd(14, 0, 18, 30), 6);
    // The printed sum is 66y 2m 25d 30gh; months, days and ghatis agree, and the years are seven more than the printed rule gives.
    expect(Object.values(r).reduce((a, b) => a + b, 0)).toBeCloseTo(ymd(59, 2, 25, 30), 6);
  });
  test("BPHS 73: rays", () => {
    const r = rays(book()), near = (x: number, a: number, b: number) => expect(Math.abs(x - a - b / 60)).toBeLessThan(0.04);
    near(r.Me.base, 0, 51); near(r.Ju.base, 1, 30); near(r.Ju.rays, 1, 48); near(r.Ve.base, 6, 21); near(r.Sa.base, 4, 21); near(r.Sa.rays, 1, 44);
  });
  test("BPHS 43: Pinda for the birth of 21 May 1944 worked in the Santhanam edition", async () => {
    const ms = Date.UTC(1944, 4, 21, 19, 1, 15) - 6.5 * 3600e3, jd = jdFromMs(ms); // war time
    await eph.cover(jd - 2, jd + 2);
    const c = makeChart(eph, ms, 13 + 40 / 60, 79 + 20 / 60), a = Object.fromEntries(ayurdaya(c, "pinda").map((x) => [x.giver, x]));
    for (const [g, y] of Object.entries({ Su: 17.5642, Mo: 24.6247, Ma: 8.4036, Me: 6.9968, Ju: 14.12, Ve: 19.2327, Sa: 12.3979 })) expect(a[g].base, g).toBeCloseTo(y, 1);
    expect(a.Su.cuts).toContainEqual({ why: "in an enemy's sign", lost: 1 / 3 }); expect(a.Su.years).toBeCloseTo(11.7095, 1);
    expect(a.Mo.years).toBeCloseTo(12.3124, 1);
    expect(ayurdaya(c, "pinda", { strength: { Mo: 2, Ve: 1 } })[0].years).toBeCloseTo(3.2428, 1); // by the navamsa, whose lord is the stronger
  });
  test("BJ 8 and the Ashtakavarga school: order of dashas and ripening", () => {
    // Sun and Mercury in the 4th, Moon, Jupiter and Venus in the 5th, Saturn in the 8th, Mars in the 3rd
    const c = sky({ Su: 95, Me: 100, Mo: 125, Ju: 130, Ve: 135, Sa: 215, Ma: 65 }, 10), strength = { As: 8.702, Su: 7.348, Mo: 6.756, Me: 7.206, Sa: 7.997, Ve: 6.2, Ju: 5.368, Ma: 6 }, ctx = { strength };
    const order = first("ashtakavarga", c, {}, ctx).map((s) => s.lord);
    expect(order).toEqual(["As", "Su", "Me", "Sa", "Mo", "Ve", "Ju", "Ma"]);
    const w = (b: string) => strength[b as "As"], bodies = ["As", ...SEVEN] as ("As" | Graha)[], r = (g: "As" | Graha, every = false) => ripening(c, g, bodies, w as never, every), sum = (x: { share: number }[]) => x.reduce((a, b) => a + b.share, 0);
    expect(r("As").map((x) => x.lord)).toEqual(["As", "Mo", "Sa", "Su"]);
    const y = ymd(23, 1, 4, 41); expect(y / sum(r("As"))).toBeCloseTo(ymd(12, 7, 5, 17), 4); expect((y * (1 / 3)) / sum(r("As"))).toBeCloseTo(ymd(4, 2, 11, 46), 4);
    expect(r("Mo").map((x) => x.lord)).toEqual(["Mo", "Ve", "As", "Sa"]); expect(ymd(10, 9, 23, 55) / sum(r("Mo"))).toBeCloseTo(ymd(5, 2, 9, 5), 4);
    // Saturn's own are counted there by sign, in which he stands in the 9th, Mercury in the 5th and the Sun in the 4th
    const d = ripening(sky({ Su: 95, Ma: 97, Me: 125, Mo: 155, Ju: 160, Ve: 165, Sa: 245 }, 10), "Sa", bodies, w as never);
    expect(d.map((x) => x.lord)).toEqual(["Sa", "As", "Me", "Su"]); expect(ymd(9, 11, 17, 40) / sum(d)).toBeCloseTo(ymd(5, 2, 11, 49), 3);
    // BJ 8.3-4, every planet counted: Sun, Venus and Saturn with the ascendant, Jupiter in its trine, 4.8341 years
    const b = sky({ Su: 12, Ve: 14, Sa: 16, Ju: 125, Mo: 285, Ma: 65, Me: 335 }, 10), parts = ripening(b, "As", ["As", "Su", "Ve", "Sa", "Ju"], () => 1, true);
    expect(parts.map((x) => +((4.8341 * x.share) / sum(parts)).toFixed(4))).toEqual([1.7062, 0.8531, 0.8531, 0.8531, 0.5687]);
  });
});

describe("Kalachakra by the verses", () => {
  const sys = planetSystem("kalachakra"), signs = (q: number) => kalachakraPada(q).signs.map((s) => s + 1).join(" ");
  test("BPHS 46.60-81, Phaladeepika 22.5-9: printed quarters", () => {
    expect([0, 1, 2, 3].map(signs)).toEqual(["1 2 3 4 5 6 7 8 9", "10 11 12 8 7 6 4 5 3", "2 1 12 11 10 9 1 2 3", "4 5 6 7 8 9 10 11 12"]); // Ashwini
    expect([4, 5, 6, 7].map(signs)).toEqual(["8 7 6 4 5 3 2 1 12", "11 10 9 1 2 3 4 5 6", "7 8 9 10 11 12 8 7 6", "4 5 3 2 1 12 11 10 9"]); // Bharani
    expect([12, 13, 14, 15].map(signs)).toEqual(["9 10 11 12 1 2 3 5 4", "6 7 8 12 11 10 9 8 7", "6 5 4 3 2 1 9 10 11", "12 1 2 3 5 4 6 7 8"]); // Rohini
    expect([16, 17, 18, 19].map(signs)).toEqual(["12 11 10 9 8 7 6 5 4", "3 2 1 9 10 11 12 1 2", "3 5 4 6 7 8 12 11 10", "9 8 7 6 5 4 3 2 1"]); // Mrigashira
  });
  test("like stars have like quarters, and the paramayus is 100, 85, 83 or 86", () => {
    const t = kalachakraTable();
    expect(t.length).toBe(108);
    for (const p of t) { expect(p.paramayus).toBe([100, 85, 83, 86][p.amsha % 4]); expect(p.paramayus).toBe(p.signs.reduce((a, s) => a + KALA_YEARS[s], 0)); expect([p.deha, p.jiva]).toEqual(p.savya ? [p.signs[0], p.signs[8]] : [p.signs[8], p.signs[0]]); }
    const row = (s: number) => [0, 1, 2, 3].map((k) => signs((s - 1) * 4 + k)).join("|");
    for (const s of [3, 7, 9, 13, 15, 19, 21, 25, 27]) expect(row(s), String(s)).toBe(row(1)); // third stars repeat the first
    for (const s of [8, 14, 20, 26]) expect(row(s), String(s)).toBe(row(2));
    for (const s of [10, 16, 22]) expect(row(s), String(s)).toBe(row(4));
    for (const s of [6, 11, 12, 17, 18, 23, 24]) expect(row(s), String(s)).toBe(row(5));
  });
  test("leaps: frog, monkey and lion (BPHS 46.96-100)", () => {
    const g = (q: number) => kalachakraPada(q).gatis.map((x) => (x ? x[0] + x[1] : "-")).join(" ");
    expect(g(1)).toBe("- - - si - - ma ma ma"); // Pisces to Scorpio, Virgo to Cancer, Cancer to Leo, Leo to Gemini
    expect(kalachakraPada(1).gatis[7]).toMatch(/^markati/); expect(kalachakraPada(1).gatis[6]).toMatch(/^manduki/);
    expect(g(12)).toBe("- - - - - - - ma ma"); expect(g(0)).toBe("- - - - - - - - -"); expect(kalachakraPada(2).gatis[6]).toMatch(/^simha/);
  });
  test("BPHS 46.90-93: what is left at birth", () => {
    // Krittika's third quarter, 90 of its 200 minutes gone, of 83 years
    const k = first("kalachakra", sky({ Mo: deg(1, 4, 50) }))[0];
    expect([lordName(k), k.to]).toEqual(["Capricorn", expect.closeTo(ymd(3, 7, 24), 9)]);
    // Mrigashira's last quarter, 90 years 9 months gone of 100: two years three months of Taurus, then Aries and, as that table has it, the same nine again
    const m = first("kalachakra", sky({ Mo: star(5, 0.75 + 0.9075 / 4) }), { school: "repeat" });
    expect(m.slice(0, 4).map(lordName)).toEqual(["Taurus", "Aries", "Sagittarius", "Scorpio"]); expect(m[0].to).toBeCloseTo(2.25, 9);
  });
  test("JP 17: both views of a Moon at 14°29'39\" Capricorn", () => {
    const c = sky({ Mo: deg(9, 14, 29, 39) }), a = first("kalachakra", c), b = first("kalachakra", c, { school: "raghava" });
    expect(a.slice(0, 7).map(lordName)).toEqual(["Scorpio", "Pisces", "Aquarius", "Capricorn", "Sagittarius", "Scorpio", "Libra"]); expect(a[0].to).toBeCloseTo(3.095, 2);
    const p = subSpans(sys, a[1], c, {}, { year: 360 }); expect(p.slice(0, 2).map((s) => [lordName(s), +(s.to - s.from).toFixed(4)])).toEqual([["Pisces", 1.2048], ["Aquarius", 0.4819]]);
    expect(b.slice(0, 7).map(lordName)).toEqual(["Libra", "Virgo", "Leo", "Cancer", "Gemini", "Taurus", "Aries"]); expect(b[0].to).toBeCloseTo(10.43, 2);
    const l = subSpans(sys, b[2], c, {}, { year: 360, school: "raghava" }); expect(l.slice(0, 2).map((s) => [lordName(s), +(s.to - s.from).toFixed(3)])).toEqual([["Pisces", 0.5], ["Aries", 0.35]]);
  });
  test("BPHS 51.5-12: sub-periods in the quarter of Aries", () => {
    const c = sky({ Mo: 0.001 }), ar = first("kalachakra", c)[0], s = subSpans(sys, ar, c, {}, { year: 360 }), len = (i: number) => s[i].to - s[i].from;
    expect(len(0)).toBeCloseTo(ymd(0, 5, 26, 24), 9); expect(len(1)).toBeCloseTo(ymd(1, 1, 13, 12), 9); expect(len(8)).toBeCloseTo(ymd(0, 8, 12), 9);
  });
});

describe("the common frame", () => {
  test("every system: plain data, no gaps, six levels that fill their parent, and a reason", async () => {
    const ids = PLANET_SYSTEMS.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length); expect(ids.length).toBe(31);
    for (const { c, ctx } of all.slice(0, 4)) for (const s of PLANET_SYSTEMS) for (const school of [undefined, ...(s.schools ?? []).map((x) => x.id)]) {
      const o = { school }, list = s.periods(c, ctx, o), a = s.applies(c, ctx, o), tag = `${s.id} ${school ?? ""}`;
      expect(a.why.length, tag).toBeGreaterThan(5); expect(s.about.length * s.source.length, tag).toBeGreaterThan(0);
      expect(JSON.parse(JSON.stringify(list)), tag).toEqual(list);
      if (s.id === "tara" && !a.applies) { expect(list).toEqual([]); continue; }
      expect(list.length, tag).toBeGreaterThan(1); expect(list[0].start, tag).toBeLessThanOrEqual(c.ms + 1);
      list.forEach((p, i) => { if (i) expect(p.start, tag).toBe(list[i - 1].end); expect(p.end, tag).toBeGreaterThan(p.start); expect(lordName(p).length, tag).toBeGreaterThan(0); });
      if (s.total && !["kalachakra"].includes(s.id)) expect(list[Math.min(list.length, 99) - 1].to, tag).toBeGreaterThan(Math.min(s.total, 99));
      let at = list[1];
      for (let level = 2; level <= 6; level++) {
        const kids = subSpans(s, at, c, ctx, o);
        expect(kids.length, tag).toBeGreaterThan(0); expect([kids[0].start, kids[kids.length - 1].end, kids[0].level], tag).toEqual([at.start, at.end, level]);
        for (let i = 1; i < kids.length; i++) expect(kids[i].start, tag).toBe(kids[i - 1].end);
        at = kids[Math.floor(kids.length / 2)];
      }
      expect(subSpans(s, at, c, ctx, o)).toEqual([]);
    }
  });
  test("what runs at an instant, and when a period begins", () => {
    const { c, ctx } = all[0], s = planetSystem("vimshottari"), list = s.periods(c, ctx), ms = c.ms + 30 * 365.25 * DAY_MS, chain = runningAt(s, list, ms, 6, c, ctx);
    expect(chain.map((x) => x.level)).toEqual([1, 2, 3, 4, 5, 6]);
    for (const x of chain) expect(ms >= x.start && ms < x.end).toBe(true);
    const entry = periodEntry(s, [chain[0].lord, chain[1].lord, chain[2].lord], c, ctx)!;
    expect(entry).toBe(chain[2].start);
    expect(periodEntry(s, ["Ju"], c, ctx)).toBe(list.find((x) => x.lord === "Ju")!.start); expect(periodEntry(s, ["Nobody"], c, ctx)).toBeNull();
  });
  test("the seven conditional systems are those of depth.ts, which has its own check against PyJHora", () => {
    for (const { c, ctx } of all) for (const old of conditional(c, byDay(c))) {
      const s = planetSystem(old.id), list = s.periods(c, ctx).slice(0, 5);
      expect(s.applies(c, ctx).applies, old.id).toBe(old.applies); expect(s.total).toBe(old.total);
      list.forEach((x, i) => { expect(x.lord, old.id).toBe(old.periods[i].lord); expect(Math.abs(x.end - old.periods[i].end), old.id).toBeLessThan(60_000); });
    }
  });
  test("seeds by name and by longitude, and the 60-year form", () => {
    const { c, ctx } = all[0], v = planetSystem("vimshottari"), points = Object.fromEntries(gulikaMandi(c, ctx.day!).map((p) => [p.name, p.lon]));
    for (const [n, lon] of Object.entries(points)) { const a = v.periods(c, { points }, { seed: n }); expect(a).toEqual(v.periods(c, {}, { seed: lon })); expect(a[0].lord).toBe(["Ke", "Ve", "Su", "Mo", "Ma", "Ra", "Ju", "Sa", "Me"][nakOf(lon).index % 9]); }
    expect(() => v.periods(c, {}, { seed: "Gulika" })).toThrow(/Gulika/);
    const half = v.periods(c, {}, { scale: "half" }); expect(half[9].start - half[0].start).toBeCloseTo(60 * c.settings.yearDays * DAY_MS, -1);
    const by = (school: string) => planetSystem("naisargika").periods(c, ctx, { school }).map((x) => x.lord + Math.round(x.to - x.from)).join(" ");
    expect(by("varahamihira").split(" ").slice(0, 7)).toEqual(["Mo1", "Ma2", "Me9", "Ve20", "Ju18", "Su20", "Sa50"]); // BJ 8.9
  });
  test("a year by the Sun brings the Sun back; 360 tithis bring the tithi back; time and arc agree at a star's edge", async () => {
    const { c, ctx } = all[1]; await eph.cover(...skyNeeded(c, { year: "solar" })!);
    const a = planetSystem("naisargika").periods(c, ctx, { year: "solar" }), b = planetSystem("naisargika").periods(c, ctx, { year: "lunar" });
    for (const x of a.slice(0, 5)) expect(makeChart(eph, x.end, c.lat, c.lon, c.settings).p.Su.lon).toBeCloseTo(c.p.Su.lon, 4);
    for (const x of b.slice(0, 5)) { const y = makeChart(eph, x.end, c.lat, c.lon, c.settings); expect((y.p.Mo.lon - y.p.Su.lon + 720) % 360).toBeCloseTo((c.p.Mo.lon - c.p.Su.lon + 720) % 360, 3); }
    const v = planetSystem("vimshottari"), arc = v.periods(c, ctx)[0], time = v.periods(c, ctx, { measure: "time" })[0];
    expect(time.lord).toBe(arc.lord); expect(Math.abs(time.from - arc.from)).toBeLessThan(0.02 * VIM_YEARS[arc.lord as Graha]); expect(time.from).not.toBe(arc.from);
    expect(skyNeeded(c, { year: "julian" })).toBeNull(); expect(() => v.periods(c, {}, { year: "solar" })).toThrow(/ctx\.eph/);
  }, 30_000);
  test("when a system is meant to be used", () => {
    const why = (id: string, c: Chart) => planetSystem(id).applies(c).applies;
    for (const { r, c, ctx } of all) {
      expect(planetSystem("shashtihayani").applies(c, ctx).applies).toBe(r.applies.shastihayani);
      // They know only the first of the two conditions; BPHS 46.23 adds day births in the dark half and night births in the bright.
      const a = planetSystem("ashtottari").applies(c, ctx);
      expect(a.why.startsWith("Rahu stands")).toBe(r.applies.ashtottari); if (r.applies.ashtottari) expect(a.applies).toBe(true);
    }
    // Rahu in the 4th from the ascendant's lord; then Rahu rising
    expect(why("ashtottari", sky({ Ma: 15, Ra: 105, Su: 50, Mo: 200 }, 45 - 30))).toBe(true);
    expect(why("panchottari", sky({}, 91))).toBe(true); expect(why("panchottari", sky({}, 95))).toBe(false);
    expect(why("dwisaptati", sky({ Ma: 200 }, 10))).toBe(true); expect(why("chaturashiti", sky({ Sa: 280 }, 10))).toBe(true);
    const moonChart = makeChart(eph, all[0].c.ms, 28.6, 77.2, { lagna: "moon" });
    expect(why("ashtottari", moonChart)).toBeNull(); expect(planetSystem("karaka").periods(moonChart)).toEqual([]);
  });
  test("Abhijit's edges", () => { expect(EDGE_STARS.length).toBe(28); expect(EDGE_STARS[21]).toBeCloseTo(276 + 40 / 60, 9); expect(EDGE_STARS[22]).toBeCloseTo(280 + 53 / 60 + 20 / 3600, 9); });
});
