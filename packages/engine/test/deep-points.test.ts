import { expect, test } from "vitest";
import pj from "./fixtures/deep-points.json" with { type: "json" };
import { eph } from "./load.ts";
import * as E from "../src/index.ts";
import * as P from "../src/deep/points.ts";

// Two witnesses. (1) PyJHora 5.0.8.5 run as a black box (tools/oracle/pyjhora_points.py) for twelve births. (2) Worked examples and verses of
// Brihat Parashara Hora Shastra, Phaladeepika, Prasna Marga, Jaimini's commentaries, Brihat Jataka, Muhurta Chintamani.
type Row = (typeof pj.rows)[number];
const chartOf = async (birth: number[], settings: Partial<E.Settings> = { node: "true", yearDays: 365.256364, sunrise: "centre" }, back = 3) => {
  const [y, m, d, h, mi, lat, lon, tz] = birth, ms = Date.UTC(y, m - 1, d, h, mi) - tz * 3600e3, jd = E.jdFromMs(ms);
  await eph.cover(jd - back, jd + 3);
  const c = E.makeChart(eph, ms, lat, lon, settings);
  return { c, d: E.dayFacts(eph, c, tz * 3600)! };
};
const births = async () => Promise.all(pj.rows.map(async (r) => ({ r: r as Row, when: r.birth.slice(0, 5).join("-"), ...(await chartOf(r.birth)) })));
const off = (a: number, b: number) => E.sep(a, b), deg = (s: number, d: number, m = 0, sec = 0) => s * 30 + d + m / 60 + sec / 3600;
const lonIn = (list: P.MarkedPoint[], id: string) => list.find((x) => x.id === id)!.lon;
const bad: string[] = [];
const near = (what: string, a: number, b: number, tol: number, out = bad) => { if (!(off(a, b) <= tol)) out.push(`${what}: ${a.toFixed(3)} against ${b.toFixed(3)}`); };
const same = (what: string, a: unknown, b: unknown, out = bad) => { if (JSON.stringify(a) !== JSON.stringify(b)) out.push(`${what}: ${JSON.stringify(a)} against ${JSON.stringify(b)}`); };

test("day points agree with PyJHora, and the two rules for the lordless part are kept apart", async () => {
  const wrong: string[] = [];
  for (const { r, when, c, d } of await births()) {
    const names = [["kala", "kaala"], ["paridhi", "mrityu"], ["ardhaprahara", "artha_praharaka"], ["yamaghantaka", "yama_ghantaka"], ["gulika", "gulika"], ["mandi", "maandi"]] as const;
    // For a birth by night PyJHora gives the parts the night's lords but still counts them along the daylight (its times fall between sunrise and sunset).
    // BPHS 3.66-67 divides the night itself, so its night values are compared with the night's lords laid on the day, which proves the lords and no more.
    // It also takes the daylight of the civil date, so a birth after midnight is laid on the next day's.
    const day = c.jdUT < d.sunset, tol = day ? 0.05 : 0.5, noon = (r.birth[3] < 12 ? d.nextSunrise : d.sunrise) + 0.1, lit = E.dayFacts(eph, { ...c, jdUT: noon }, 0)!;
    const laid = day ? { c, d } : { c: { ...c, jdUT: noon }, d: { ...lit, weekday: (d.weekday + 4) % 7 } };
    const ours = P.dayPoints(laid.c, laid.d, { lordless: "after-saturn", mandi: "middle" })!;
    for (const [a, b] of names) near(`${when} ${a}`, lonIn(ours, a), r.day[b], tol, wrong);
    for (const at of ["begin", "middle"] as const) P.dayPoints(laid.c, laid.d, { lordless: "after-saturn", at })!.slice(0, 5).forEach((x, i) => near(`${when} ${at} ${x.id}`, x.lon, r.parts[at][[0, 2, 3, 4, 6][i]], tol, wrong));
  }
  expect(wrong).toEqual([]);
});

test("day points keep the verses: Phaladeepika's ghatis for every weekday, and the eighth part without a lord", async () => {
  const { c, d } = await chartOf(pj.rows[4].birth), by = { mandi: [26, 22, 18, 14, 10, 6, 2], yamaghantaka: [18, 14, 10, 6, 2, 26, 22], ardhaprahara: [14, 10, 6, 2, 26, 22, 18], kala: [2, 26, 22, 18, 14, 10, 6] }, night = [10, 6, 2, 26, 22, 18, 14];
  for (let w = 0; w < 7; w++) {
    const pts = P.dayPoints(c, { ...d, weekday: w }, { rule: "ghatis" })!;
    for (const [id, list] of Object.entries(by)) expect(pts.find((x) => x.id === id)!.ghati).toBe(list[w]);
    expect(pts.find((x) => x.id === "gulika")!.lon).toBe(pts.find((x) => x.id === "mandi")!.lon);
    expect(P.dayPoints({ ...c, jdUT: d.sunset + 0.1 }, { ...d, weekday: w }, { rule: "ghatis" })!.find((x) => x.id === "mandi")!.ghati).toBe(night[w]);
    const parts = P.dayParts(c, { ...d, weekday: w })!;
    expect(parts.parts[7].lord).toBe(null);
    expect(parts.parts[0].lord).toBe(E.SEVEN[w]);
    expect(parts.parts.filter((x) => x.holds)).toHaveLength(1);
  }
  // The engine's own Gulika and Mandi, by day and by night.
  for (const x of await births()) { const old = E.gulikaMandi(x.c, x.d), now = P.dayPoints(x.c, x.d)!; near(x.when + " gulika", lonIn(now, "gulika"), old[0].lon, 1e-9); near(x.when + " mandi", lonIn(now, "mandi"), old[1].lon, 1e-9); }
  expect(bad).toEqual([]);
  // Six to six by the clock: half of a twelve-hour day whatever the season.
  const six = P.dayParts(c, null, { from: "six", offsetSeconds: 19800 })!;
  expect(new Date(six.start + 19800e3).toISOString().slice(11, 16)).toBe("06:00");
  expect((six.end - six.start) / 3600e3).toBeCloseTo(12, 6);
  expect(six.weekday).toBe(d.weekday);
});

test("the five points of the Sun: BPHS 3.61-64 and its worked example", () => {
  const five = (x: P.MarkedPoint[]) => x.map((p) => p.lon);
  const close = (a: number[], b: number[]) => a.forEach((x, i) => expect(off(x, b[i])).toBeLessThan(1e-3));
  close(five(P.sunShadows(deg(2, 4, 28, 1))), [deg(6, 17, 48, 1), deg(5, 12, 11, 59), deg(11, 12, 11, 59), deg(0, 17, 48, 1), deg(1, 4, 28, 1)]);
  close(five(P.sunShadows(deg(3, 21, 26))), [deg(8, 4, 46), deg(3, 25, 14), deg(9, 25, 14), deg(2, 4, 46), deg(2, 21, 26)]);
  close(five(P.sunShadows(40, "added")), [deg(5, 23, 20), deg(7, 16, 40), deg(1, 16, 40), deg(11, 23, 20), 10]);
});

test("special ascendants against PyJHora and the verses", async () => {
  const wrong: string[] = [];
  for (const { r, when, c, d } of await births()) {
    const L = P.lagnas(eph, c, d), hours = (c.jdUT - d.sunrise) * 24, g = r.lagnas;
    for (const [id, b] of [["shri", g.sree], ["indu", g.indu], ["kunda", g.kunda], ["bhrigu", g.bhrigu_bindhu]] as const) near(`${when} ${id}`, lonIn(L, id), b, 0.02, wrong);
    // Counted from sunrise, where PyJHora moves the Sun on to the birth; BPHS 5.2 starts from the Sun at sunrise. Births before dawn are left out: it counts those from another sunrise.
    if (hours < 17) for (const id of ["bhava", "hora", "ghati", "vighati"] as const) near(`${when} ${id}`, lonIn(L, id) + (hours / 24) * c.p.Su.speed, g[id], 0.07, wrong);
    if (hours < 17) near(`${when} pranapada`, lonIn(L, "pranapada"), g.pranapada, 0.08, wrong);
  }
  expect(wrong).toEqual([]);
  // BPHS 3.71-74: 16 ghatis 25 vighatis with the Sun at 15 degrees of a movable, a fixed and a dual sign; and Sitaram Jha's 6|43.
  expect([15, 45, 75].map((s) => P.pranapadaLon(s, 985))).toEqual([185, 95, 5]);
  expect(off(P.pranapadaLon(deg(2, 3, 9, 27), 403), deg(8, 29, 9, 27))).toBeLessThan(1e-6);
  // Prasna Marga 5.20-23: 25|42 ghatis of a day of 31, Sun at 24 Gemini, Thursday. The book rounds at each step.
  expect(off(P.prasnaPrana(84, 25.7, 31), deg(10, 8, 24))).toBeLessThan(0.15);
  // 5.23, the same question: Mrityu at Capricorn 0|18 and Kala at Taurus 0|18.
  const { mrityu, kala } = P.prasnaKala(4, 25.7, 31);
  expect([off(mrityu, deg(9, 0, 18)), off(kala, deg(1, 0, 18))].every((x) => x < 0.25)).toBe(true);
  // Uttara Kalamrita: Mercury lord of both ninths gives 32, less 24 is 8 for 8 and 8; here 16 is 4, the fourth from the Moon.
  expect(P.induSign(6, 9)).toBe(0);
});

test("varnada by four schools", async () => {
  const wrong: string[] = [];
  for (const { r, when } of await births()) {
    const [asc, hora] = [r.lon[0], r.lagnas.hora];
    for (const [school, n] of [["raman", "1"], ["santhanam", "2"], ["rath", "3"]] as const) P.varnadas(asc, hora, school).forEach((x, i) => near(`${when} ${school} ${i + 1}`, x, r.varnada[n][i], 0.01, wrong));
  }
  expect(wrong).toEqual([]);
  const sign = (a: number, h: number, s: P.VarnadaSchool) => E.signOf(P.varnadas(a * 30 + 10, h * 30 + 5, s)[0]);
  expect(sign(6, 6, "raman")).toBe(1);
  expect(sign(6, 7, "santhanam")).toBe(0);
  // Three examples of the 1951 commentary on Jaimini 1.1.31, and Mishra's.
  for (const [a, h, v] of [[deg(5, 3, 8, 2), deg(3, 4, 8, 2), deg(8, 7, 16, 4)], [deg(2, 8, 7, 6), deg(8, 7, 16, 5), deg(10, 15, 23, 11)], [deg(2, 8, 7, 6), deg(7, 25, 6, 9), deg(10, 3, 13, 15)], [deg(3, 5, 48), deg(7, 14, 51), deg(10, 20, 39)]]) expect(off(P.varnadas(a, h, "ojha")[0], v)).toBeLessThan(0.001);
});

test("sphutas: Prasna Marga's example, and PyJHora", async () => {
  // Prasna Marga 5.17-19. The book prints Deha as 212 deg 18 min, which is what 8 x 18|29 + 64|26 makes.
  const s = P.sphutaSums(deg(0, 43, 9), deg(0, 301, 12), deg(0, 18, 29), deg(0, 6, 9), deg(0, 64, 26));
  for (const [a, b] of [[s.tri, deg(0, 126, 4)], [s.chatur, deg(0, 67, 16)], [s.pancha, deg(0, 73, 25)], [s.prana, deg(0, 280, 11)], [s.deha, deg(0, 212, 18)], [s.mrityu, deg(0, 32, 14)]]) expect(off(a, b)).toBeLessThan(0.03);
  const wrong: string[] = [];
  for (const { r, when, c, d } of await births()) {
    const g = r.sphuta, sums = P.sphutaSums(r.lon[0], r.lon[1], r.lon[2], r.lon[8], r.day.gulika), mine = P.sphutas(c, d), f = P.fortune(c);
    for (const [a, b] of [["tri", g.tri], ["chatur", g.chatur], ["pancha", g.pancha], ["prana", g.prana], ["deha", g.deha], ["mrityu", g.mrityu], ["sukshma", g.sookshma_tri]] as const) near(`${when} ${a}`, sums[a], b, 0.01, wrong);
    for (const [a, b] of [["beeja", g.beeja], ["kshetra", g.kshetra], ["tithi", g.tithi], ["yoga", g.yoga], ["rahu-tithi", g.rahu_tithi]] as const) near(`${when} ${a}`, lonIn(mine, a), b, 0.03, wrong);
    near(`${when} yogi`, f.points[0].lon, g.yogi, 0.02, wrong); near(`${when} avayogi`, f.points[1].lon, g.avayogi, 0.02, wrong);
    same(`${when} avayogi is sixth from yogi`, E.VIM_ORDER[(E.VIM_ORDER.indexOf(f.yogi) + 5) % 9], f.avayogi, wrong);
    if (c.jdUT < d.sunset) near(`${when} trisphuta by gulika`, lonIn(P.sphutas(c, d, { sphutaGulika: "gulika" }), "trisphuta"), g.tri, 0.06, wrong);
  }
  expect(wrong).toEqual([]);
});

test("conception: Parashara's sum, Varahamihira's twelfth part, and the epoch rule, each on its book's example", async () => {
  // Santhanam's example to BPHS 4.25-30: born 17 February 1984, 22:35, New Delhi.
  const n = P.nishekaDegrees(deg(6, 2, 23, 6), deg(2, 4, 3, 13), deg(6, 22, 45, 38), deg(6, 28, 32, 6), deg(4, 14, 17), true);
  expect(n.a).toBeCloseTo(deg(0, 5, 46, 28), 3); expect(n.b).toBeCloseTo(deg(0, 241, 40, 7), 3); expect(n.total).toBeCloseTo(deg(0, 261, 43, 35), 3);
  expect(n.civilDays).toBeCloseTo(257 + 57 / 60 + 34 / 3600, 2);
  const a = await chartOf([1984, 2, 17, 22, 35, 28.6139, 77.209, 5.5], {}, 420), [p] = P.conception(eph, a.c, a.d);
  // He reaches 4 June 1983. Our ninth cusp is Sripati's middle and our Gulika to the minute, which moves it by days at most.
  expect(Math.abs(p.when - Date.UTC(1983, 5, 4, 17, 10)) / 864e5).toBeLessThan(6);
  for (const days of ["civil", "solar"] as const) expect(Math.abs(P.conception(eph, a.c, a.d, "parashara", { days })[0].days - p.days)).toBeLessThan(8);

  // Brihat Jataka 4.21, V. Subrahmanya Sastri's example: ascendant 3s 8|12|20 and Moon 4s 10|24|33 at conception.
  const b = P.birthFromConception(deg(4, 10, 24, 33), deg(3, 8, 12, 20));
  expect(E.signOf(b.moonLon)).toBe(0); expect(b.moonLon).toBeCloseTo(deg(0, 4, 54, 36), 1); expect(b.byDay).toBe(false); expect(b.share * 30).toBeCloseTo(8 + 12.33 / 60, 2);
  expect(E.signOf(P.birthFromConception(deg(4, 10, 24, 33), 98, "from-aries").moonLon)).toBe(4);
  // Run backward from a birth and forward again: Moon's sign and degree, day or night, and the share of it must return.
  const wrong: string[] = [];
  for (const r of [pj.rows[0], pj.rows[1], pj.rows[7]]) for (const method of ["brihat-jataka", "saravali"] as const) {
    const { c, d } = await chartOf(r.birth, {}, 420), list = P.conception(eph, c, d, method), day = c.jdUT < d.sunset;
    if (list.length !== 12) wrong.push(r.birth + " " + list.length);
    for (const x of list) {
      const f = P.birthFromConception(x.moonLon, x.ascLon, method === "saravali" ? "saravali" : "number");
      if (x.missHours! < 0.5) near(`${r.birth} ${method}`, f.moonLon, c.p.Mo.lon, 0.62 * 12 * x.missHours! + 0.01, wrong);
      same("by day", f.byDay, day, wrong);
      if (x.days < 259 || x.days > 287.5) wrong.push("days " + x.days);
    }
  }
  expect(wrong).toEqual([]);
  // The epoch rule in the notes to the same verse: 8 January 1900, 4 am, 13 N; conception 283 days before, in the early hours of 1 April 1899, with the Moon's degree rising.
  const e = await chartOf([1900, 1, 8, 4, 0, 13, 80.27, 5.35], {}, 420), [q] = P.conception(eph, e.c, e.d, "epoch");
  expect(q.school).toBe("longer"); expect(Math.abs(q.steps[1].value - 283.18)).toBeLessThan(0.2); expect(Math.abs(q.steps[0].value - 119.4)).toBeLessThan(1.5); expect(new Date(q.when + 5.35 * 3600e3).toISOString().slice(0, 10)).toBe("1899-04-01"); expect(off(q.ascLon, e.c.p.Mo.lon)).toBeLessThan(0.001);
}, 60000);

test("degrees of danger and grace against PyJHora", async () => {
  const wrong: string[] = [], ids = ["As", ...E.GRAHAS];
  const ORB = { As: 2 / 3, Su: 1 / 3, Mo: 2 / 3, Ma: 1 / 4, Me: 2 / 3, Ju: 1 / 4, Ve: 1 / 4, Sa: 1 / 4, Ra: 1 / 4, Ke: 1 / 4 };
  for (const { r, when, c, d } of await births()) {
    const s = P.sensitive(c, d, { orb: ORB });
    // PyJHora's own Mandi is left out here: its night values are wrong (first test).
    same(`${when} mrityu`, s.mrityu.filter((x) => x.within && x.id !== "mandi").map((x) => x.id).sort(), (r.mrityuBhaga as unknown[][]).map((x) => (x[0] === "L" ? "As" : ((E.GRAHAS[x[0] as number] as string) ?? "mandi"))).filter((x) => x !== "mandi").sort(), wrong);
    same(`${when} marana`, s.marana.filter((x) => x.here).map((x) => x.graha), (r.marana as number[][]).map((x) => E.GRAHAS[x[0]]), wrong);
    const [sign, lords] = r.badhaka as [number, number[]];
    same(`${when} badhaka`, [s.badhaka.sign, E.GRAHAS.indexOf(s.badhaka.lords[0])], [sign, lords[0]], wrong);
    for (const [i, key] of ["L", "0", "1", "2", "3", "4", "5", "6", "7", "8"].entries()) {
      const cut = s.critical.length && ids[i] === "As" ? s.critical[0] : ids[i] === "Mo" ? s.critical[1] : null;
      if (!cut) continue;
      same(`${when} 64th ${ids[i]}`, cut.navamsha64.sign, (r.navamsa64 as unknown as Record<string, number[]>)[key][0], wrong);
      same(`${when} 22nd ${ids[i]}`, cut.decanate22[0].sign, (r.drekkana22 as unknown as Record<string, number[]>)[key][0], wrong);
    }
    same(`${when} kharesh`, E.GRAHAS.indexOf(s.kharesh), (r.drekkana22 as unknown as Record<string, number[]>).L[1], wrong);
  }
  expect(wrong).toEqual([]);
});

test("lists of degrees are the printed ones", () => {
  // Phaladeepika 13.10 gives the Moon's in letters for numbers; Prasna Marga 9.69 the signs'. Its English print has 23 for Cancer, its Sanskrit 22.
  const KATAPAYADI: Record<string, number> = { क: 1, ख: 2, ग: 3, घ: 4, ङ: 5, च: 6, छ: 7, ज: 8, झ: 9, ञ: 0, ट: 1, ठ: 2, ड: 3, ढ: 4, ण: 5, त: 6, थ: 7, द: 8, ध: 9, न: 0, प: 1, फ: 2, ब: 3, भ: 4, म: 5, य: 1, र: 2, ल: 3, व: 4, श: 5, ष: 6, स: 7, ह: 8 };
  const num = (w: string) => Number([...w.replace(/(.)्(?=[क-ह])/gu, "")].filter((x) => x in KATAPAYADI).map((x) => KATAPAYADI[x]).reverse().join(""));
  expect(["चान्द्रं", "रूपं", "लोके", "शूरो"].map(num)).toEqual([26, 12, 13, 25]);
  expect(P.MRITYU_BHAGA.moon.phaladeepika.slice(0, 4)).toEqual([26, 12, 13, 25]);
  expect(["धनं", "खरः"].map(num)).toEqual([9, 22]);
  for (const list of [...Object.values(P.MRITYU_BHAGA.lagna), ...Object.values(P.MRITYU_BHAGA.moon), ...Object.values(P.MRITYU_BHAGA.planets)]) { expect(list).toHaveLength(12); expect(list.every((x) => x > 0 && x < 30)).toBe(true); }
});

test("knots, edges and the burnt signs", async () => {
  expect(P.knotOf("x", 359)).toMatchObject({ knot: "Revati-Ashwini", deg: -1, navamsha: true, ghatis: false });
  expect(P.knotOf("x", 120.2)).toMatchObject({ knot: "Ashlesha-Magha", ghatis: true }); expect(P.knotOf("x", 244)).toMatchObject({ knot: "Jyeshtha-Mula", navamsha: false });
  const { c } = await chartOf(pj.rows[0].birth), at = (mo: number, su: number): E.Chart => ({ ...c, p: { ...c.p, Mo: { ...c.p.Mo, lon: mo }, Su: { ...c.p.Su, lon: su, sign: E.signOf(su) } } });
  expect(P.gandantas(at(240.1, 180.1)).tithi.here).toBe(true); expect(P.gandantas(at(239.5, 100)).star).toMatchObject({ here: false, knot: "Jyeshtha-Mula" }); expect(P.gandantas(at(239.5, 100)).abhuktaMula).toBe(true); expect(P.gandantas(at(239.7, 100)).star.here).toBe(true);
  expect(P.edges(c).filter((x) => x.nearStar).map((x) => x.id).sort()).toEqual(["As", ...E.GRAHAS].filter((id) => { const x = (id === "As" ? c.asc : c.p[id as E.Graha].lon) % E.NAK; return x <= 1 || x >= E.NAK - 1; }).sort());
  // Muhurta Chintamani 1.17 on a third lunar day, and the day burnt by the Sun in Sagittarius (the second).
  expect(P.burntSigns(at(275, 245), "muhurta-chintamani").signs).toEqual([4, 9]); expect(P.burntSigns(at(260, 245))).toMatchObject({ signs: [8, 11], burntTithi: { tithi: 2, here: true } });
  expect(P.burntSigns(at(75, 245), "full", 0)).toMatchObject({ tithi: 15, signs: [6, 9], monthSign: 10 }); expect(P.burntSigns(at(260, 245), "muhurta-chintamani").signs).toBe(null);
  expect(P.badhaka(c, 0).sign).toBe(10); expect(P.badhaka(c, 1).sign).toBe(9); expect(P.badhaka(c, 2).sign).toBe(8); expect(P.badhaka(c, 10, "prasna-marga").sign).toBe(3);
});

test("nine stars, special stars and kicks against PyJHora and the books", async () => {
  const wrong: string[] = [];
  for (const { r, when, c } of await births()) {
    const t = P.navaTara(c, "As");
    same(`${when} nine`, t.groups.map((g) => [E.GRAHAS.indexOf(g.lord), g.stars]), r.nineStars, wrong);
    // PyJHora counts Rath's list with Abhijit, from the ascendant, names Abhijit and Shravana by one number, and takes the 28th for the crowning star. Rao's worked charts pass Abhijit over, and that is our default.
    const mine = [...P.specialStars(c, t.star, "rath", true).stars.filter((x) => x.id !== "abhisheka"), P.specialStars(c, t.star).stars.at(-1)!], order = ["janma", "karma", "samudayika", "sanghatika", "jati", "naidhana", "desha", "abhisheka", "adhana", "vinasha", "manasa"];
    same(`${when} special`, order.map((id) => mine.find((x) => x.id === id)!.star).map((x) => (x === 27 ? 21 : x)), (r.specialStars as number[][]).map((x) => x[1]), wrong);
    const kicks = P.starKicks(c, "zodiac"), theirs = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => (r.latta27 as number[][])[i][1] - 1);
    same(`${when} latta`, kicks.map((k) => k.star), theirs, wrong);
  }
  expect(wrong).toEqual([]);
  // Rao 26: coronation star of Purva Phalguni is Dhanishta; work star is Purva Ashadha; the end star of Dhanishta is Bharani and its undoing Anuradha.
  const { c } = await chartOf(pj.rows[0].birth), star = (from: number, id: string) => P.specialStars(c, from, "rath").stars.find((x) => x.id === id)!.star;
  expect([star(10, "abhisheka"), star(10, "karma"), star(22, "naidhana"), star(22, "vinasha"), star(24, "desha")]).toEqual([22, 19, 1, 16, 8]);
  // Phaladeepika counts 28, so the crowning star is the one before the birth star.
  expect(P.specialStars(c, 5).stars.at(-1)!.star).toBe(4);
  // Piyushadhara: Rahu in Ashwini kicks Ashlesha. Notes to Phaladeepika: the Sun in Mula kicks Krittika, Venus in Shravana kicks Jyeshtha.
  expect([P.kicked("Ra", 0), P.kicked("Su", 18), P.kicked("Ve", 21), P.kicked("Ke", 0)]).toEqual([8, 2, 17, null]);
});

test("the star table", () => {
  expect(P.STAR_TABLE).toHaveLength(28);
  expect(new Set(P.STAR_TABLE.flatMap((s) => s.syllables.map((x) => x.dev))).size).toBe(112);
  // The nine sounds printed for each sign in every Hindi almanac.
  const signs = ["चू चे चो ला ली लू ले लो अ", "ई उ ए ओ वा वी वू वे वो", "का की कू घ ङ छ के को हा", "ही हू हे हो डा डी डू डे डो", "मा मी मू मे मो टा टी टू टे", "टो पा पी पू ष ण ठ पे पो", "रा री रू रे रो ता ती तू ते", "तो ना नी नू ने नो या यी यू", "ये यो भा भी भू धा फा ढा भे", "भो जा जी खी खू खे खो गा गी", "गू गे गो सा सी सू से सो दा", "दी दू थ झ ञ दे दो चा ची"];
  expect(signs.map((_, i) => P.signSyllables(i).map((x) => x.dev).join(" "))).toEqual(signs);
  // Each yoni pairs one male and one female star; the mongoose's mate is Abhijit.
  const pairs = new Map<string, string[]>();
  for (const s of P.STAR_TABLE) pairs.set(s.yoni!.animal, [...(pairs.get(s.yoni!.animal) ?? []), s.yoni!.sex]);
  expect([...pairs.values()].every((x) => x.length === 2 && new Set(x).size === 2)).toBe(true);
  // Seven to a quarter from Krittika; nine of each quality and gana.
  expect(["east", "south", "west", "north"].map((q) => P.STAR_TABLE.filter((s) => s.direction === q).length)).toEqual([7, 7, 7, 7]);
  expect([P.STAR_TABLE[2], P.STAR_TABLE[9], P.STAR_TABLE[16], P.STAR_TABLE[27], P.STAR_TABLE[22]].map((s) => s.direction)).toEqual(["east", "south", "west", "west", "north"]);
  // Muhurta Chintamani 2.2-9, by name.
  const named = (f: (s: P.StarInfo) => boolean) => P.STAR_TABLE.filter(f).map((s) => s.name);
  expect(named((s) => s.nature.startsWith("fixed"))).toEqual(["Rohini", "Uttara Phalguni", "Uttara Ashadha", "Uttara Bhadrapada"]); expect(named((s) => s.nature.startsWith("swift"))).toEqual(["Ashwini", "Pushya", "Hasta", "Abhijit"]);
  expect(named((s) => s.face === "down")).toEqual(["Bharani", "Krittika", "Ashlesha", "Magha", "Purva Phalguni", "Vishakha", "Mula", "Purva Ashadha", "Purva Bhadrapada"]);
  expect(named((s) => s.face === "up")).toEqual(["Rohini", "Ardra", "Pushya", "Uttara Phalguni", "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha", "Uttara Bhadrapada"]);
  expect(P.STAR_TABLE.slice(0, 27).reduce((n, s) => n + s.count, 0)).toBe(3 + 3 + 6 + 5 + 3 + 1 + 4 + 3 + 5 + 5 + 2 + 2 + 5 + 1 + 1 + 4 + 4 + 3 + 11 + 2 + 2 + 3 + 4 + 100 + 2 + 2 + 32);
});

test("the almanac of the birth moment", async () => {
  const wrong: string[] = [];
  for (const { r, when, c, d } of await births()) {
    // Ten times a small difference in the Moon can cross a border: where PyJHora's own figure is within a hundredth of a lunar day of one, either side will do.
    const e = r.lon[2] - r.lon[1];
    P.specialTithis(c).forEach((t, i) => { const x = E.norm360(e * (i + 1)) / 12, edge = Math.abs(x - Math.round(x)) < 0.01; if (!edge) same(`${when} tithi ${i + 1}`, t.tithi + 1, (r.specialTithis as number[][][])[0][i][0], wrong); });
    const h = P.birthHour(c, d)!, day = c.jdUT < d.sunset, share = day ? (c.jdUT - d.sunrise) / (d.sunset - d.sunrise) : 1 + (c.jdUT - d.sunset) / (d.nextSunrise - d.sunset), [g, p, v] = r.vedicTime as number[];
    // PyJHora stretches day and night to thirty ghatis each. Ours is the plain count the almanacs call ishta kala; the stretched one checks day and night length. It takes the day's edge where the disc's rim is seen, so a few palas differ.
    if (Math.abs(share * 30 - (g + p / 60 + v / 3600)) > 0.25) wrong.push(`${when} ${share * 30} against ${r.vedicTime}`);
    near(`${when} ishta`, h.ishta.ghati + h.ishta.pala / 60 + h.ishta.vipala / 3600, (c.jdUT - d.sunrise) * 60, 0.001, wrong);
    same(`${when} weekday`, h.weekday, r.weekday, wrong);
    const b = P.birthStar(eph, c), at = (ms: number) => E.grahaLon(eph, "Mo", E.jdFromMs(ms), c.settings);
    near(`${when} star begins`, at(b.start), b.star * E.NAK, 1e-4, wrong); near(`${when} star ends`, at(b.end), (b.star + 1) * E.NAK, 1e-4, wrong);
    if (!(b.bhayata > 0 && b.bhayata < b.bhabhoga && b.bhabhoga > 48 && b.bhabhoga < 69)) wrong.push(`${when} bhabhoga ${b.bhabhoga}`);
  }
  // Hour lord and poisoned ghatis against this engine's panchang, which is checked against printed almanacs.
  for (const i of [1, 4, 8]) {
    const r = pj.rows[i], [y, m, day, , , lat, lon] = r.birth, { c, d } = await chartOf(r.birth, {}), p = (await E.panchang(eph, { year: y, month: m, day }, lat, lon, "Asia/Kolkata"))!;
    same(`${r.birth} hora`, P.birthHour(c, d)!.hora.lord, p.hora.find((x) => c.ms >= x.start && c.ms < x.end)!.lord, wrong);
    const visha = P.birthStar(eph, c).spans[0], seen = p.varjyam.find((x) => Math.abs(x.start - visha.start) < 90e3);
    if (visha.start > p.sunrise && visha.start < p.nextSunrise && !seen) wrong.push(`${r.birth} visha`);
  }
  expect(wrong).toEqual([]);
  // Rahu's part of each day as every almanac has it: 8, 2, 7, 5, 6, 4, 3.
  const { c, d } = await chartOf(pj.rows[4].birth);
  expect([0, 1, 2, 3, 4, 5, 6].map((w) => Array.from({ length: 8 }, (_, k) => P.birthHour({ ...c, jdUT: d.sunrise + ((d.sunset - d.sunrise) * (k + 0.5)) / 8 }, { ...d, weekday: w })!.kala.lord).indexOf("Ra") + 1)).toEqual([8, 2, 7, 5, 6, 4, 3]);
});

test("one list of everything, plain data, and nothing when the Sun does not rise", async () => {
  const { c, d } = await chartOf(pj.rows[1].birth), all = P.allPoints(eph, c, d), none = P.allPoints(eph, c, null);
  expect(new Set(all.map((x) => x.id)).size).toBe(all.length);
  expect(all.length).toBeGreaterThan(50);
  expect(all.every((x) => x.lon >= 0 && x.lon < 360 && x.source && x.about)).toBe(true);
  expect(JSON.parse(JSON.stringify(all))).toEqual(all);
  expect(none.some((x) => x.group === "day" || x.group === "varnada" || x.id === "hora")).toBe(false);
  expect(P.dayPoints(c, null)).toBe(null);
  expect(JSON.parse(JSON.stringify(P.sensitive(c, d)))).toEqual(P.sensitive(c, d));
});

/** Births unlike those of the fixture: before 1900, before sunrise, at midnight, far south and far north, on the equator, and ahead of us. */
const WIDE = [[1863, 1, 12, 6, 33, 22.57, 88.36, 5.89], [1869, 10, 2, 7, 11, 21.64, 69.6, 4.64], [1879, 3, 14, 11, 30, 48.4, 10, 0.667], [1893, 1, 5, 20, 38, 26.76, 83.37, 5.56], [1901, 6, 21, 2, 10, 64.15, -21.94, -1.46], [1950, 12, 21, 23, 50, -54.8, -68.3, -4],
  [1968, 3, 20, 12, 0, 0, -78.5, -5], [2001, 9, 11, 4, 44, -41.29, 174.78, 12], [2024, 2, 29, 0, 5, -1.29, 36.82, 3], [2099, 7, 4, 15, 15, -33.9, 18.4, 2]];
/** The degree rising, from the plain formula of spherical astronomy: mean sidereal time of 1982 and the mean obliquity. */
const rising = (c: E.Chart, jd: number) => { const T = (jd - 2451545) / 36525, r = Math.PI / 180, th = (280.46061837 + 360.98564736629 * (jd - 2451545) + c.lon) * r, e = (23.439291 - 0.0130042 * T) * r; return E.norm360(Math.atan2(Math.cos(th), -(Math.sin(th) * Math.cos(e) + Math.tan(c.lat * r) * Math.sin(e))) / r - c.ayan); };

test("births of every kind: each point worked a second time by hand", async () => {
  const wrong: string[] = [];
  for (const b of WIDE) {
    const { c, d } = await chartOf(b, {}), day = c.jdUT < d.sunset, from = day ? d.sunrise : d.sunset, len = (day ? d.sunset : d.nextSunrise) - from, w = d.weekday, tag = b.slice(0, 5).join("-"), [su, mo, ra] = [c.p.Su.lon, c.p.Mo.lon, c.p.Ra.lon];
    near(`${tag} ascendant`, c.asc, rising(c, c.jdUT), 0.05, wrong);
    // Saturn's eighth is the seventh of a Sunday and comes one sooner each day; by night it is the third of a Sunday. Mandi in ghatis as Prasna Marga's notes to 5.16 list them.
    const eighth = (day ? [6, 5, 4, 3, 2, 1, 0] : [2, 1, 0, 6, 5, 4, 3])[w], ghati = (day ? [26, 22, 18, 14, 10, 6, 2] : [10, 6, 2, 26, 22, 18, 14])[w], gulika = rising(c, from + (len * eighth) / 8), mandi = rising(c, from + (len * ghati) / 30), pts = P.allPoints(eph, c, d), at = (id: string) => lonIn(pts, id);
    near(`${tag} gulika`, at("gulika"), gulika, 0.05, wrong); near(`${tag} mandi`, at("mandi"), mandi, 0.05, wrong);
    near(`${tag} gulika by its end`, lonIn(P.dayPoints(c, d, { at: { gulika: "end" } })!, "gulika"), rising(c, from + (len * (eighth + 1)) / 8), 0.05, wrong);
    // Jupiter's part, two before Saturn's in the week, by its middle.
    near(`${tag} yamaghantaka`, at("yamaghantaka"), rising(c, from + (len * (((eighth + 5) % 7) + 0.5)) / 8), 0.05, wrong);
    const gh = (c.jdUT - d.sunrise) * 60, rise = E.grahaLon(eph, "Su", d.sunrise, c.settings), ninth = [0, 240, 120][Math.floor(su / 30) % 3];
    for (const [id, want] of [["bhava", rise + gh * 6], ["hora", rise + gh * 12], ["ghati", rise + gh * 30], ["vighati", rise + gh * 120], ["pranapada", su + ninth + gh * 120], ["dhuma", su + 133 + 1 / 3], ["upaketu", su - 30], ["beeja", su + c.p.Ve.lon + c.p.Ju.lon], ["kshetra", mo + c.p.Ma.lon + c.p.Ju.lon],
      ["santana-tithi", 5 * (mo - su)], ["kunda", 81 * c.asc], ["bhrigu", ra + E.norm360(mo - ra) / 2], ["yogi", su + mo + 93 + 1 / 3], ["avayogi", su + mo + 280]] as [string, number][]) near(`${tag} ${id}`, at(id), E.norm360(want), 1e-6, wrong);
    const m = at("mandi"); for (const [id, want] of [["trisphuta", c.asc + mo + m], ["chatusphuta", c.asc + mo + m + su], ["panchasphuta", c.asc + mo + m + su + ra], ["prana", 5 * c.asc + m], ["deha", 8 * mo + m], ["mrityu", 7 * m + su], ["prana-nine", 9 * c.asc], ["deha-nine", 9 * mo], ["mrityu-nine", 9 * m]] as [string, number][]) near(`${tag} ${id}`, at(id), E.norm360(want), 1e-6, wrong);
    if (![c.jdUT - d.sunrise, d.nextSunrise - c.jdUT].every((x) => x >= 0) || P.dayParts(c, d)!.parts.filter((x) => x.holds).length !== 1) wrong.push(`${tag} day`);
  }
  expect(wrong).toEqual([]);
});

test("Prasna Marga 5.23 for every weekday: the step added is Mrityu, taken away it is Kala", async () => {
  // Signs and degrees of the stanza, Sunday first. Its commentary in Sanskrit says the same in four words: joined, death; cleansed, time.
  const steps = [deg(1, 0), deg(10, 0), deg(2, 15), deg(5, 5), deg(4, 0), deg(7, 0), deg(8, 15)], { c, d } = await chartOf(pj.rows[1].birth), y = ((c.jdUT - d.sunrise) / (d.sunset - d.sunrise)) * 35 * 30, wrong: string[] = [];
  steps.forEach((step, weekday) => { const L = P.lagnas(eph, c, { ...d, weekday }); near(`${weekday} mrityu`, lonIn(L, "mrityu-sphuta-prasna"), E.norm360(y + step), 1e-6, wrong); near(`${weekday} kala`, lonIn(L, "kala-sphuta"), E.norm360(y - step), 1e-6, wrong); });
  expect(wrong).toEqual([]);
});

test("lists read off the page: months that empty a sign, and the hot, poisoned and sweet ghatis", async () => {
  const { c } = await chartOf(pj.rows[0].birth), sign = (n: string) => E.SIGNS.findIndex((s) => s.sa === n);
  // Narada Samhita 36.112 and Muhurta Chintamani 1.16, Chaitra first.
  expect(Array.from({ length: 12 }, (_, m) => P.burntSigns(c, "full", m).monthSign)).toEqual(["Kumbha", "Meena", "Vrishabha", "Mithuna", "Mesha", "Kanya", "Vrischika", "Tula", "Dhanu", "Karka", "Makara", "Simha"].map(sign));
  // Narada 36.113-114 names the odd days: first, third, fifth, seventh, ninth, eleventh, thirteenth. The ninth is Leo and Scorpio with him, Cancer and Leo in Muhurta Chintamani; the full list goes with Narada, save Taurus with Leo on the thirteenth.
  const day = (t: number) => P.burntSigns({ ...c, p: { ...c.p, Su: { ...c.p.Su, lon: 10 }, Mo: { ...c.p.Mo, lon: 10 + 12 * t - 6 } } }).signs; expect([1, 3, 5, 7, 9, 11].map(day)).toEqual([["Tula", "Makara"], ["Simha", "Makara"], ["Mithuna", "Kanya"], ["Karka", "Dhanu"], ["Simha", "Vrischika"], ["Dhanu", "Meena"]].map((x) => x.map(sign)));
  // The table under Prasna Marga 3: start of the poisoned ghatis and span of the hot ones, Ashwini first. It prints 11 for Ardra and 22 for Hasta, where the verse of Muhurta Chintamani has 21 for both.
  const visha = [50, 24, 30, 40, 14, 11, 30, 20, 32, 30, 20, 18, 22, 20, 14, 14, 10, 14, 20, 24, 20, 10, 10, 18, 16, 24, 30], sweet = [42, 48, 54, 52, 38, 35, 54, 44, 56, 54, 44, 42, 45, 44, 38, 38, 28, 38, 44, 48, 44, 34, 34, 42, 40, 48, 54];
  expect(P.VISHA.flatMap((x, i) => (x === visha[i] ? [] : [E.NAKSHATRAS[i].en]))).toEqual(["Ardra", "Hasta"]); expect(P.AMRITA_GHATI.flatMap((x, i) => (x === sweet[i] ? [] : [E.NAKSHATRAS[i].en]))).toEqual(["Anuradha"]); // its 28 breaks the step of 24 kept by its neighbours
  const hot = (star: number) => { const x = P.birthStar(eph, { ...c, p: { ...c.p, Mo: { ...c.p.Mo, nak: star } } }).spans[2]; return [x.fromGhati, x.toGhati]; };
  expect(["Ashwini", "Bharani", "Krittika", "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha", "Purva Bhadrapada", "Uttara Bhadrapada", "Revati"].map((n) => hot(E.NAKSHATRAS.findIndex((x) => x.en === n)))).toEqual([[7.5, 15], [55, 60], [21, 30], [7.5, 15], [55, 60], [21, 30], [1, 8], [52, 60], [20, 30], [1, 8], [52, 60], [20, 30]]);
});
