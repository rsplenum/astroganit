/**
 * Choosing an hour by Kalaprakashika. Three witnesses: the book's own lists, typed here in the order the book prints them and apart from the module's short hand; its worked examples;
 * and `judge` read at instants `find` never looks at, which shares no edges with it.
 */
import { beforeAll, expect, test } from "vitest";
import { readFile } from "node:fs/promises";
import { eph } from "./load.ts";
import { grahaLon } from "../src/chart.ts";
import { Ephemeris } from "../src/ephemeris.ts";
import { limbsAt, panchang } from "../src/panchang.ts";
import { jdFromMs, msFromJd, offsetSeconds } from "../src/time.ts";
import { ACTS, actOf, CURES, DAY_STARS, DAY_YOGAS, EKARGALA, EMPTY, EMPTY_SIGNS, FAULTS, find, judge, pattern, ROADS, VISHA, wheelLord, type Act, type Facts, type Judged, type Three, type Who } from "../src/deep/elect.ts";

const DELHI = [28.6139, 77.209] as const, ZONE = "Asia/Kolkata", IST = 19800, H = 3_600_000, at = (y: number, m: number, d: number, h = 0) => Date.UTC(y, m - 1, d) + h * H - IST * 1000;
const STARS = "Ashwini Bharani Krittika Rohini Mrigashira Ardra Punarvasu Pushya Ashlesha Magha PurvaPhalguni UttaraPhalguni Hasta Chitra Swati Vishakha Anuradha Jyeshtha Mula PurvaAshadha UttaraAshadha Shravana Dhanishta Shatabhisha PurvaBhadrapada UttaraBhadrapada Revati".split(" "), SIGNS = "Aries Taurus Gemini Cancer Leo Virgo Libra Scorpio Sagittarius Capricorn Aquarius Pisces".split(" ");
const stars = (s: string) => s.split(" ").map((x) => { const i = STARS.indexOf(x); if (i < 0) throw new Error(x); return i; }).sort((a, b) => a - b), signs = (s: string) => s.split(" ").map((x) => SIGNS.indexOf(x)).sort((a, b) => a - b), sorted = (x: number[] | undefined) => [...(x ?? [])].sort((a, b) => a - b);
/** Tithis by number: the bright fortnight's, then the dark one's. */
const tithis = (bright: number[], dark = bright) => [...bright.map((n) => n - 1), ...dark.map((n) => n + 14)].sort((a, b) => a - b), rest = (n: number, ...x: number[][]) => Array.from({ length: n }, (_, i) => i).filter((i) => !x.flat().includes(i));
const ask = (act: string | Act, ms: number, who?: Who | Who[]) => judge(eph, act, ms, ...DELHI, IST, who), all = { most: 1e9, least: 0 }, line = (v: Judged, text: string | RegExp) => v.bad.find((b) => (typeof text === "string" ? b.why.includes(text) : text.test(b.why)));
const fault = (id: string) => FAULTS.find((f) => f.id === id)!, seat = (who: Who = {}) => ({ act: ACTS[0], who });
const FEB = at(2027, 2, 1), MAR = at(2027, 3, 1);
beforeAll(async () => { for (const [a, b] of [[at(2026, 5, 1), at(2026, 9, 1)], [at(2026, 12, 1), at(2027, 9, 15)]]) await eph.cover(jdFromMs(a) - 60, jdFromMs(b) + 60); });

test("every act is named once, in a group, with its chapter", () => {
  expect(ACTS.length).toBeGreaterThan(100);
  expect(new Set(ACTS.map((a) => a.id)).size).toBe(ACTS.length); expect(new Set(ACTS.map((a) => a.name)).size).toBe(ACTS.length);
  for (const a of ACTS) expect(a.ref).toMatch(/^Kalaprakashika ([3-9]|[12]\d|3[0-7])$/);
  expect(() => actOf("no such act")).toThrow(RangeError);
});

test("no list repeats itself or calls one thing both good and barred", () => {
  const SIZE: Record<string, [number, number]> = { tithi: [0, 29], day: [0, 6], star: [0, 26], sign: [0, 11], nav: [0, 11], month: [0, 11], sun: [0, 11], half: [0, 1], time: [0, 4], count: [1, 27], fromSign: [1, 12], fromAsc: [1, 12], fromSun: [1, 12], jupiter: [1, 12] };
  let seen = 0;
  for (const a of ACTS) for (const [key, [lo, hi]] of Object.entries(SIZE)) {
    const t = a[key as "tithi"] as Three | undefined; if (!t) continue;
    const L = [...t.best, ...t.mid, ...t.barred]; seen++;
    expect(new Set(L).size, `${a.id} ${key}`).toBe(L.length); expect(L.length, `${a.id} ${key}`).toBeGreaterThan(0); expect(L.every((n) => Number.isInteger(n) && n >= lo && n <= hi), `${a.id} ${key}`).toBe(true);
  }
  expect(seen).toBeGreaterThan(400);
  for (const a of ACTS) for (const p of a.place ?? []) { expect(new Set(p.in).size).toBe(p.in.length); expect(p.in.every((h) => h >= 1 && h <= 12)).toBe(true); }
  // One planet in one house is never both wanted and barred, whether the book names it or says "any".
  for (const a of ACTS) for (const g of ["Su", "Mo", "Ma", "Me", "Ju", "Ve", "Sa", "Ra", "Ke"] as const) for (let h = 1; h < 13; h++) { const k = new Set((a.place ?? []).filter((p) => p.in.includes(h) && (p.who === "any" || (Array.isArray(p.who) && p.who.includes(g)))).map((p) => (p.is === "good" ? "good" : "bad"))); expect(k.size, `${a.id} ${g} ${h}`).toBeLessThan(2); }
});

test("chapters 3 to 5: first rice, ears, tonsure", () => {
  const rice = actOf("first-rice"), ears = actOf("ears"), hair = actOf("tonsure");
  expect(sorted(rice.star!.barred)).toEqual(stars("Ardra Krittika Jyeshtha Bharani Ashlesha PurvaPhalguni PurvaAshadha PurvaBhadrapada")); expect(sorted(rice.count!.best)).toEqual([2, 4, 6, 8, 10, 11, 13, 15, 17, 19]); expect(rice.clear).toBeUndefined();
  expect(sorted(ears.star!.best)).toEqual(stars("Mrigashira Ardra Punarvasu Pushya Hasta Chitra Shravana Dhanishta Revati")); expect(sorted(ears.tithi!.best)).toEqual(tithis([2, 3, 5, 6, 7, 10, 11, 12, 13])); expect(sorted(ears.sign!.barred)).toEqual(signs("Leo Scorpio Aquarius"));
  expect(sorted(hair.star!.best)).toEqual(stars("Ashwini Mrigashira Punarvasu Pushya Hasta Chitra Shravana Dhanishta Revati")); expect(sorted(hair.sign!.barred)).toEqual(signs("Aries Leo Scorpio Sagittarius Aquarius")); expect(hair.age!.best).toEqual([3]); expect(hair.half!.barred).toEqual([1]);
});

test("chapters 7, 8 and 11: the thread and studies", () => {
  const thread = actOf("thread");
  expect(sorted(thread.count!.barred)).toEqual([1, 5, 7, 10, 16, 18, 19, 22, 23, 25, 27]); expect(sorted(thread.sign!.barred)).toEqual(signs("Aries Scorpio Capricorn Aquarius"));
  expect(sorted(actOf("grammar").star!.best)).toEqual(stars("Rohini Mrigashira Punarvasu Pushya Hasta Anuradha Dhanishta Revati")); expect(sorted(actOf("astrology").star!.best)).toEqual(stars("Ashwini Punarvasu Pushya Hasta Swati Mula Shatabhisha Revati")); expect(actOf("medicine-study").star!.best).toEqual(stars("Dhanishta"));
  expect(sorted(actOf("study").sign!.best)).toEqual(signs("Gemini Virgo Sagittarius Pisces")); expect(sorted(actOf("veda").tithi!.mid)).toEqual(tithis([7, 13]));
});

test("chapters 14 and 16: marriage and the first night", () => {
  const m = actOf("marriage"), n = actOf("nuptials");
  expect(sorted(m.star!.best)).toEqual(stars("Rohini Mrigashira Magha UttaraPhalguni Hasta Swati Anuradha Mula UttaraAshadha UttaraBhadrapada Revati")); expect(sorted(m.star!.barred)).toEqual(rest(27, m.star!.best));
  expect(sorted(m.sign!.best)).toEqual(signs("Gemini Virgo Libra")); expect(sorted(m.jupiter!.barred)).toEqual([1, 3, 4, 6, 8, 10, 12]); expect(m.place!.some((p) => p.who === "any" && p.in.includes(7) && p.is === "bar")).toBe(true); expect(m.clear).toEqual(["Ju", "Ve"]);
  expect(sorted(n.star!.best)).toEqual(stars("Rohini UttaraPhalguni Hasta Swati Anuradha Mula UttaraAshadha Shravana Shatabhisha UttaraBhadrapada Revati")); expect(sorted(n.star!.mid)).toEqual(stars("Ashwini Mrigashira Punarvasu Pushya Chitra Dhanishta"));
});

test("chapters 19 to 24: farm, trade, clothes, ornaments", () => {
  expect(sorted(actOf("sow-roots").star!.best)).toEqual(stars("Bharani Krittika Magha PurvaPhalguni Vishakha Mula PurvaAshadha PurvaBhadrapada"));
  expect(sorted(actOf("lend").star!.barred)).toEqual(stars("Bharani Krittika Ardra Ashlesha Magha PurvaPhalguni Vishakha Jyeshtha Mula PurvaAshadha PurvaBhadrapada"));
  expect(sorted(actOf("new-grain").star!.barred)).toEqual(rest(27, stars("Ashwini Rohini Mrigashira Punarvasu Pushya Magha UttaraPhalguni Hasta Chitra Swati Vishakha Anuradha Mula UttaraAshadha Shravana Dhanishta Shatabhisha UttaraBhadrapada Revati")));
  expect(sorted(actOf("clothes").tithi!.barred)).toEqual(tithis([4, 9, 14], [4, 9, 14, 15])); expect(sorted(actOf("clothes").sign!.best)).toEqual(signs("Taurus Gemini Cancer Virgo Libra"));
  expect(sorted(actOf("ornament").star!.best)).toEqual(stars("Ashwini Rohini Mrigashira Punarvasu Pushya Magha UttaraPhalguni Hasta Chitra Swati Anuradha UttaraAshadha Shravana UttaraBhadrapada Revati")); expect(sorted(actOf("ornament").tithi!.best)).toEqual(tithis([1, 5, 6, 10, 11, 15], [1, 5, 6, 10, 11]));
});

test("chapters 25 to 28: the house, the office, the temple", () => {
  const house = actOf("foundation"), move = actOf("enter-house"), deity = actOf("deity");
  expect(sorted(house.sign!.best)).toEqual(signs("Taurus Leo Scorpio Aquarius")); expect(house.count!.barred).toEqual([27]);
  expect(sorted(move.star!.best)).toEqual(stars("Rohini Mrigashira Punarvasu Pushya UttaraPhalguni Hasta Anuradha UttaraAshadha Shravana Shatabhisha UttaraBhadrapada Revati")); expect(sorted(move.tithi!.best)).toEqual(tithis([2, 3, 5, 7, 10, 11, 13], [1, 2, 3, 5, 7, 10])); expect(sorted([...move.fromSign!.best, ...move.fromSign!.barred])).toEqual(rest(13, [0, 1]));
  expect(sorted(actOf("office").sign!.barred)).toEqual(signs("Virgo Libra Scorpio Capricorn"));
  expect(sorted(deity.star!.best)).toEqual(stars("Rohini Mrigashira Punarvasu Pushya UttaraPhalguni Hasta Swati UttaraAshadha UttaraBhadrapada")); expect(sorted(deity.star!.mid)).toEqual(stars("Ashwini Chitra Anuradha Mula Shravana Dhanishta"));
});

test("chapters 29 and 31: the journey, the sickroom", () => {
  const go = actOf("travel");
  expect(sorted(go.star!.best)).toEqual(stars("Mrigashira Pushya Hasta Anuradha Dhanishta Shravana Revati Ashwini")); expect(sorted(go.star!.mid)).toEqual(stars("Rohini Punarvasu UttaraPhalguni Chitra Mula UttaraAshadha Shatabhisha"));
  // The book leaves Uttara Bhadrapada out of all three lists.
  expect(sorted(go.star!.barred)).toEqual(rest(27, go.star!.best, go.star!.mid, stars("UttaraBhadrapada")));
  expect(sorted(go.sun!.barred)).toEqual(signs("Cancer Scorpio Pisces")); expect(Object.keys(go.after!).map(Number).sort((a, b) => a - b)).toEqual(sorted(go.star!.barred));
  expect(sorted(actOf("surgery").star!.best)).toEqual(stars("Ardra Jyeshtha Ashlesha Mula")); expect(sorted(actOf("surgery").tithi!.best)).toEqual(tithis([4, 9, 14])); expect(sorted(actOf("medicine").star!.best)).toEqual(stars("Hasta Ashwini Chitra Punarvasu"));
});

test("every pattern can be read, and stars, cures and spared acts all exist", () => {
  const v = ask("borrow", FEB); expect(v.bad.length + v.good.length).toBeGreaterThan(0);
  let n = 0; for (const a of ACTS) for (const [when] of [...(a.signsOfLuck ?? []), ...(a.against ?? [])]) { expect(typeof pattern(when)).toBe("function"); n++; }
  expect(n).toBeGreaterThan(150); expect(() => pattern("Xx:1")).toThrow(); expect(() => pattern("s:Nobody")).toThrow();
  expect(new Set(FAULTS.map((f) => f.id)).size).toBe(FAULTS.length);
  for (const f of FAULTS) { expect(f.ref).toMatch(/^Kalaprakashika (29|3[35])$/); for (const c of f.cures) expect(CURES[c]).toBeDefined(); for (const a of f.spares ?? []) expect(() => actOf(a)).not.toThrow(); }
});

test("a pattern says what it means", () => {
  const f = { asc: 1, weekday: 4, tithi: 12, house: { Ju: 1, Ve: 4, Su: 11, Me: 2, Mo: 12, Ma: 3, Sa: 6, Ra: 11, Ke: 5 }, sign: { Ju: 1, Ve: 4, Su: 11, Me: 2, Mo: 0, Ma: 3, Sa: 6, Ra: 11, Ke: 5 }, star: { Mo: 7 }, good: ["Ju", "Ve", "Me", "Mo"], hard: ["Su", "Ma", "Sa", "Ra", "Ke"] } as unknown as Facts;
  for (const [w, is] of [["Ju:1", true], ["Ju:K", true], ["Ve|Me:1", false], ["Ve|Ju:1", true], ["hard:3,6,11", false], ["1hard:3", true], ["good:KT", false], ["^Ta d:Th", true], ["^Ta d:Fr", false], ["^Ta d:Fr|s:Pus t:13", true], ["!Ve:7", true], ["0:8", true], ["0:5", false], ["Mo@Ar", true], ["b", true]] as const) expect(pattern(w)(f), w).toBe(is);
});

test("chapter 35: each weekday holds each star once; the stars the book leaves out are named", () => {
  const missing = DAY_STARS.map((d) => { const L = Object.values(d).flat(); expect(new Set(L).size).toBe(L.length); return rest(27, L); });
  expect(missing).toEqual([stars("Pushya"), [], stars("Anuradha"), stars("Mrigashira"), stars("PurvaPhalguni Revati"), stars("Mula"), []]);
  // Wednesday with Anuradha and Monday with Krittika stand on both sides; the book gives no ruling.
  expect(DAY_STARS[3].siddha).toContain(16); expect(DAY_YOGAS.mrityu[3]).toContain(16); expect(DAY_STARS[1].subha).toContain(2); expect(DAY_YOGAS.nasa[1]).toContain(2);
});

test("chapter 33: the months leave twelve different signs empty, the tithis thirteen pairs", () => {
  expect(sorted(EMPTY.map((e) => e.sign))).toEqual(rest(12)); expect(EMPTY_SIGNS.length).toBe(13); expect(EMPTY.every((e) => e.tithi.length && e.star.length)).toBe(true);
  const L = EMPTY.flatMap((e) => e.star); expect(new Set(L).size).toBe(L.length); expect(rest(27, L).length).toBeLessThan(3);
});

test("chapter 33: Ekargala falls on the book's own example", () => {
  const f = (Su: number, Mo: number, yoga: number, day = true) => ({ star: { Su, Mo }, yoga, day, house: {}, good: [], hard: [] }) as unknown as Facts, x = fault("ekargala");
  expect(x.test(f(0, 18, 18), seat())).toBe(true); expect(x.test(f(0, 17, 18), seat())).toBe(false); expect(x.test(f(0, 18, 18, false), seat())).toBe(false); expect(x.test(f(0, 18, 17), seat())).toBe(false);
  // The yoga's own star follows from its place in the list of twenty-seven: half of it, going round.
  for (const [y, s] of Object.entries(EKARGALA)) expect((s * 2) % 27).toBe(Number(y));
  expect(CURES.barFree.test(f(0, 7, 18), seat())).toBe(true); expect(CURES.barFree.test(f(0, 18, 18), seat())).toBe(false);
});

test("chapter 33: the spoilt part of a star is where the almanac has it", async () => {
  const p = (await panchang(eph, { year: 2027, month: 2, day: 10 }, ...DELHI, ZONE))!; expect(p.varjyam.length).toBeGreaterThan(0);
  for (const v of p.varjyam) { for (const k of [0.02, 0.5, 0.98]) expect(line(ask("borrow", v.start + (v.end - v.start) * k), "spoilt four sixtieths"), new Date(v.start).toISOString()).toBeDefined(); expect(line(ask("borrow", v.start - 60_000), "spoilt four sixtieths")).toBeUndefined(); expect(line(ask("borrow", v.end + 60_000), "spoilt four sixtieths")).toBeUndefined(); }
  expect(VISHA.length).toBe(27);
});

test("chapter 33: Rahu Kalam, Yamaganda and the hours match the almanac", async () => {
  for (let d = 7; d < 14; d++) {
    const p = (await panchang(eph, { year: 2027, month: 2, day: d }, ...DELHI, ZONE))!, mid = (name: RegExp) => { const s = p.avoid.find((x) => name.test(x.name))!; return (s.start + s.end) / 2; };
    expect(line(ask("borrow", mid(/^Rahu/i)), "Rahu Kalam"), String(d)).toBeDefined(); expect(line(ask("borrow", mid(/^Yama/i)), "Yamaganda"), String(d)).toBeDefined(); expect(line(ask("borrow", mid(/^Guli/i)), "Gulika"), String(d)).toBeDefined(); expect(line(ask("trade", mid(/^Guli/i)), "Gulika")).toBeUndefined();
    for (const h of p.hora) { const v = ask("borrow", (h.start + h.end) / 2), hard = ["Su", "Ma", "Sa"].includes(h.lord); expect(!!line(v, "the hour belongs"), `${d} ${h.lord}`).toBe(hard); }
  }
});

test("chapter 33: the eclipse of 2 August 2027 bars its day, and nothing cures it", () => {
  for (const h of [8, 15, 30]) { const v = ask("trade", at(2027, 8, 2, h - (h > 24 ? 1 : 0))), x = line(v, "an eclipse on this day"); expect(x).toMatchObject({ bars: true }); expect(x!.cancelled).toBeUndefined(); expect(v.verdict).toBe("barred"); }
  expect(line(ask("trade", at(2027, 8, 5, 12)), "less than seven days")).toBeDefined(); expect(line(ask("trade", at(2027, 8, 12, 12)), "eclipse")).toBeUndefined();
});

test("chapter 33: the Sun's entry spoils half a day, three days for Capricorn", () => {
  const enter = (deg: number, a: number) => { let lo = jdFromMs(a), hi = lo + 20; const f = (t: number) => ((grahaLon(eph, "Su", t) - deg + 540) % 360) - 180; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (f(m) < 0) lo = m; else hi = m; } return msFromJd(hi); };
  const aq = enter(300, at(2027, 2, 5)), cp = enter(270, at(2027, 1, 5)), near = (ms: number) => line(ask("trade", ms), "entry into");
  expect(near(aq - 11.9 * H)!.why).toContain("Aquarius"); expect(near(aq + 11.9 * H)).toBeDefined(); expect(near(aq - 12.1 * H)).toBeUndefined(); expect(near(aq + 12.1 * H)).toBeUndefined(); expect(near(cp - 71 * H)!.why).toContain("Capricorn"); expect(near(cp + 71 * H)).toBeDefined(); expect(near(cp + 73 * H)).toBeUndefined();
  // Shadashiti: the seventh navamsha of Taurus, which is Rohini's last quarter, and only its first day.
  const six = enter(50, at(2027, 5, 27)); expect(limbsAt(eph, jdFromMs(six)).sun).toBeCloseTo(50, 5); for (const [h, is] of [[-1, false], [1, true], [23, true], [25, false]] as const) expect(!!line(ask("trade", six + h * H), "first day of the Sun in a navamsha"), String(h)).toBe(is);
});

test("chapter 34: Vishti is over at midday", () => {
  let before = 0, after = 0;
  for (let t = FEB; t < MAR; t += H / 2) { const v = ask("haircut", t), x = line(v, "the half-tithi is Vishti"); if (!x) continue; const h = ((t + IST * 1000) / H) % 24; if (h > 12.8 || h < 6) { expect(x.cancelled).toBeDefined(); after++; } else if (h < 12 && h > 7.5 && !x.cancelled) { expect(v.verdict).toBe("barred"); before++; } }
  expect(before).toBeGreaterThan(0); expect(after).toBeGreaterThan(5);
});

test("a cured fault is kept in sight, and a cured bar of the act's own never makes an hour good", () => {
  let cured = 0;
  for (let i = 0; i < 400; i++) {
    const v = ask(ACTS[i % ACTS.length], FEB + i * 1.63 * H), open = v.bad.filter((b) => !b.cancelled);
    expect(v.verdict === "barred").toBe(open.some((b) => b.bars)); if (v.verdict === "good") expect(open).toEqual([]); expect(v.score).toMatchObject({ stands: open.length, cured: v.bad.length - open.length });
    const own = v.bad.some((b) => b.cancelled && /among the (rising signs|stars|weekdays|tithis) the book bars/.test(b.why)); if (own) { cured++; expect(v.verdict).not.toBe("good"); }
    for (const l of [...v.good, ...v.bad]) { expect(l.ref).toMatch(/^Kalaprakashika \d+$/); expect(l.why).not.toMatch(/death|\bdie|widow|disease|barren|undefined|NaN/i); expect(l.why.length).toBeLessThan(150); }
  }
  expect(cured).toBeGreaterThan(10);
});

test("the person's own star and sign count", () => {
  const ms = at(2027, 2, 19, 10), l = limbsAt(eph, jdFromMs(ms)), mine = l.nak, eighth = (Math.floor(l.moon / 30) + 5) % 12;
  expect(line(ask("trade", ms, { star: mine }), "it is the birth star")).toMatchObject({ ref: "Kalaprakashika 33" }); expect(line(ask("trade", ms, { star: (mine + 27 - 21) % 27 }), "the 22nd from the birth star")).toBeDefined(); expect(line(ask("trade", ms), "birth star")).toBeUndefined();
  expect(line(ask("trade", ms, { sign: eighth }), "8th sign from the birth sign")).toBeDefined(); expect(line(ask("trade", ms, { sign: (eighth + 1) % 12 }), "8th sign from the birth sign")).toBeUndefined();
  // The mantra wants the very star that other acts avoid.
  const v = ask("mantra", ms, { star: mine }); expect(line(v, "birth star")).toBeUndefined(); expect(v.good.some((g) => g.why.includes("the birth star, which it wants"))).toBe(true);
  // Jupiter is counted from the second person's sign.
  const ju = Math.floor(grahaLon(eph, "Ju", jdFromMs(ms)) / 30), two = ask("marriage", ms, [{ sign: ju }, { sign: (ju + 11) % 12 }]); expect(line(two, "Jupiter is")).toBeUndefined(); expect(two.good.some((g) => g.why.includes("Jupiter is 2nd from the birth sign"))).toBe(true); expect(line(ask("marriage", ms, [{ sign: (ju + 11) % 12 }, { sign: ju }]), "Jupiter is 1st from the birth sign")).toBeDefined();
});

test("chapter 29: weekday thorns pass, the Yogini moves, and the wheel turns backward as in the book's examples", async () => {
  const p = (await panchang(eph, { year: 2027, month: 2, day: 22 }, ...DELHI, ZONE))!; expect(p.weekday).toBe(1);
  const east = (ghati: number) => line(ask("travel", p.sunrise + ghati * 24 * 60_000, { towards: 0 }), "Monday stands in the way"); expect(east(7.9)).toBeDefined(); expect(east(8.1)).toBeUndefined(); expect(line(ask("travel", p.sunrise + 60_000, { towards: 4 }), "Monday stands")).toBeUndefined();
  expect([0, 1, 2, 3].map((n) => wheelLord(0, n))).toEqual(["Su", "Ra", "Mo", "Sa"]); expect(wheelLord(3, 0)).toBe("Me"); expect(wheelLord(3, 1)).toBe("Ju");
  for (const half of [0, 15]) { const L = ROADS.yogini.slice(half, half + 15); expect(new Set(L).size).toBe(10); expect(L.slice(10)).toEqual(L.slice(0, 5)); }
  expect(sorted(ROADS.tithi.flat())).toEqual([...rest(14), 14, 29, ...rest(14).map((t) => t + 15)].sort((a, b) => a - b));
});

test("stretches agree with judge at their start, middle and end", async () => {
  let n = 0;
  for (const [act, who] of [["haircut"], ["trade"], ["enter-house"], ["travel", { star: 3, sign: 1, asc: 4, towards: 6 }], ["foundation", { star: 12, sign: 5 }], ["sow"], ["simanta", { star: 21, sign: 9 }], ["treatment"], ["first-rice", { star: 8, sign: 3 }], ["marriage"], ["clothes"], ["borrow", { star: 0, sign: 0 }]] as [string, Who?][]) {
    for (const s of await find(eph, act, FEB, at(2027, 3, 20), ...DELHI, ZONE, who, all)) {
      n++; expect(s.end).toBeGreaterThanOrEqual(s.start); expect(s.start % 1000 + (s.end % 1000)).toBe(0);
      for (const t of [s.start, (s.start + s.end) / 2, s.end]) { const v = ask(act, t, who); expect(v.verdict, `${act} ${new Date(t).toISOString()}`).toBe("good"); const l = limbsAt(eph, jdFromMs(t)); expect([l.tithi, l.nak]).toEqual([s.tithi, s.star]); for (const g of s.good) expect(v.good.some((h) => h.why === g.why), g.why).toBe(true); expect(v.score.helps).toBeGreaterThanOrEqual(s.score.helps); }
    }
  }
  expect(n).toBeGreaterThan(200);
}, 30_000);

test("no good hour is missed, and none is made up", async () => {
  let x = 20_27, good = 0; const roll = () => (x = (x * 48271) % 2147483647) / 2147483647;
  for (const act of ["haircut", "trade", "nuptials", "make-medicine", "give-gold", "enter-house", "simanta", "move-cow"]) {
    const L = await find(eph, act, FEB, MAR, ...DELHI, ZONE, { star: 14, sign: 6 }, all);
    for (let i = 0; i < 120; i++) { const t = FEB + roll() * (MAR - FEB); if (L.some((s) => Math.min(Math.abs(t - s.start), Math.abs(t - s.end)) < 3000)) continue; const is = ask(act, t, { star: 14, sign: 6 }).verdict === "good"; good += Number(is); expect(L.some((s) => t >= s.start && t <= s.end), `${act} ${new Date(t).toISOString()}`).toBe(is); }
  }
  expect(good).toBeGreaterThan(40);
}, 30_000);

test("the best come first, short ones are dropped, and middling hours only when asked for", async () => {
  const L = await find(eph, "trade", FEB, MAR, ...DELHI, ZONE, undefined, { most: 8 }), WED = at(2027, 2, 8), M = await find(eph, "marriage", WED, MAR, ...DELHI, ZONE, undefined, { middling: true, most: 30 });
  expect(L.length).toBe(8); expect(L.every((s) => s.verdict === "good" && s.end - s.start >= 600_000)).toBe(true);
  for (let i = 1; i < L.length; i++) expect(L[i - 1].score.best * 100 + L[i - 1].score.helps).toBeGreaterThanOrEqual(L[i].score.best * 100 + L[i].score.helps);
  // Magha, from the new Moon of 6 February to that of 8 March, is shut to weddings: no good hour, only hours that Jupiter mends.
  expect(await find(eph, "marriage", WED, MAR, ...DELHI, ZONE)).toEqual([]); expect(M.length).toBeGreaterThan(0); expect(M.every((s) => s.verdict === "middling" && s.bad.some((b) => b.why.includes("Magha")))).toBe(true);
  expect(await find(eph, "trade", MAR, FEB, ...DELHI, ZONE)).toEqual([]);
});

test("the same question has the same answer, whatever was asked before", async () => {
  const fresh = new Ephemeris((f) => readFile(new URL("../data/eph/" + f, import.meta.url))), q = (e: Ephemeris) => find(e, "travel", FEB, MAR, ...DELHI, ZONE, { star: 3, sign: 1, towards: 2 }, all);
  const a = await q(eph); await find(eph, "haircut", at(2027, 7, 1), at(2027, 8, 1), ...DELHI, ZONE); const b = await q(eph), c = await q(fresh);
  expect(a.length).toBeGreaterThan(0); expect(b).toEqual(a); expect(c).toEqual(a);
});

test("it reads other places and clocks, and says so where the Sun will not rise", async () => {
  const from = Date.UTC(2026, 5, 1, 4), L = await find(eph, "trade", from, from + 30 * 24 * H, 40.7128, -74.006, "America/New_York", undefined, { most: 5 }); expect(L.length).toBeGreaterThan(0);
  for (const s of L) expect(judge(eph, "trade", (s.start + s.end) / 2, 40.7128, -74.006, offsetSeconds(s.start, "America/New_York")).verdict).toBe("good");
  expect(() => judge(eph, "trade", from, 69.6, 18.9, 7200)).toThrow(RangeError);
});

test("a month takes under two seconds", async () => {
  for (const o of [{ act: "borrow", middling: false }, { act: "marriage", middling: true }]) { const t = performance.now(); await find(eph, o.act, at(2026, 7, 1), at(2026, 8, 1), 19.076, 72.8777, ZONE, { star: 5, sign: 2 }, { middling: o.middling }); expect(performance.now() - t).toBeLessThan(2000); }
});
