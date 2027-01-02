/** Sahams: against the worked chart in Vishvanatha's commentary on Tajika Neelakanthi (Bombay, 1888, Samjna-tantra 4, each saham worked out to the second), PyJHora run as a black box for twelve births,
 * P. V. R. Narasimha Rao's annual chart of 2000 (chapter 28), and the same sums done again here. */
import { beforeAll, describe, expect, test } from "vitest";
import fx from "./fixtures/deep-sahams.json" with { type: "json" };
import { eph } from "./load.ts";
import { ayanamsa, byDay, GRAHAS, houseFrom, jdFromMs, LORDS, makeChart, mod, nakOf, norm360, ttFromUt, type Chart, type Graha } from "../src/index.ts";
import { sahamList, sahams, type Saham, type SahamOptions } from "../src/deep/sahams.ts";
import { meanObliquity, nutation } from "../src/sky.ts";

const all: Chart[] = [], rows = fx.rows as { birth: number[]; saham: Record<string, number> }[];
const pos = (s: number, d: number, m = 0, x = 0) => s * 30 + d + m / 60 + x / 3600, off = (a: number, b: number) => ((a - b + 540) % 360) - 180;
beforeAll(async () => {
  for (const { birth: [y, m, d, h, mi, lat, lon, tz] } of rows) {
    const ms = Date.UTC(y, m - 1, d, h, mi) - tz * 3600e3;
    await eph.cover(jdFromMs(ms) - 3, jdFromMs(ms) + 3);
    all.push(makeChart(eph, ms, lat, lon, { node: "true" }));
  }
});
/** A chart with chosen longitudes, for the books' examples. */
function sky(lons: Partial<Record<Graha, number>>, asc: number, middles?: Record<number, number>): Chart {
  const c = all[0], ascSign = Math.floor(asc / 30);
  const p = Object.fromEntries(GRAHAS.map((g) => { const lon = lons[g] ?? c.p[g].lon, sign = Math.floor(lon / 30), n = nakOf(lon), house = houseFrom(sign, ascSign); return [g, { ...c.p[g], lon, sign, deg: lon % 30, house, bhava: house, nak: n.index, pada: n.pada, retro: false, combust: false }]; })) as Chart["p"];
  return { ...c, asc, ascSign, p, signs: Object.fromEntries(GRAHAS.map((g) => [g, p[g].sign])) as Chart["signs"], bhavaMiddles: Array.from({ length: 12 }, (_, i) => middles?.[i + 1] ?? norm360(asc + 30 * i)) };
}
const at = (c: Chart, o: SahamOptions = {}) => Object.fromEntries(sahams(c, o).map((s) => [s.id, s])) as Record<string, Saham>;

// The year chart worked through the whole of the 1888 edition. Saturn is printed 6s 6°46'54" in the table and 6s 6°48'54" where it is used for the father and the king.
const BOOK = (sa = pos(6, 6, 46, 54)) => sky({ Su: pos(9, 7, 30, 6), Mo: pos(5, 22, 9, 47), Ma: pos(8, 14, 32, 36), Me: pos(8, 12, 16, 8), Ju: pos(8, 29, 35, 13), Ve: pos(7, 24, 31, 48), Sa: sa }, pos(0, 18, 3, 54), { 2: pos(1, 13, 49, 30), 6: pos(5, 13, 45, 16), 8: pos(7, 13, 49, 30), 9: pos(8, 9, 26, 38), 11: pos(10, 9, 26, 38) });
const PRINTED: Record<string, [number, number, number, number]> = {
  punya: [9, 2, 43, 35], guru: [5, 3, 24, 13], vidya: [5, 3, 24, 13], yashas: [0, 14, 55, 32], bala: [0, 14, 55, 32], deha: [0, 14, 55, 32], mahatmya: [2, 6, 14, 53], shaurya: [2, 6, 14, 53], asha: [11, 0, 19, 0], samarthya: [2, 3, 6, 31], kali: [2, 3, 6, 31], kshama: [2, 3, 6, 31],
  bhratri: [4, 10, 52, 13], gaurava: [1, 14, 55, 32], matri: [10, 15, 41, 53], ambu: [10, 15, 41, 53], putra: [4, 25, 29, 20], jivita: [9, 25, 15, 35], upaya: [9, 25, 15, 35], karma: [1, 20, 20, 22], vyapara: [1, 20, 20, 22], roga: [7, 13, 58, 1], manmatha: [9, 25, 41, 5], shastra: [11, 5, 4, 27],
  bandhu: [4, 8, 10, 15], bandaka: [9, 27, 57, 33], vanik: [9, 27, 57, 33], mrityu: [7, 28, 26, 37], paradesha: [11, 27, 55, 19], artha: [6, 7, 21, 36], paradara: [11, 5, 5, 36], anyakarma: [0, 3, 26, 47], karyasiddhi: [3, 6, 3, 42], vivaha: [3, 5, 48, 48], prasava: [2, 5, 22, 59], santapa: [6, 28, 22, 23],
  shraddha: [11, 28, 3, 6], priti: [8, 18, 44, 32], jadya: [10, 20, 1, 50], paniyapata: [2, 2, 41, 1], shatru: [3, 25, 49, 36], daridra: [9, 2, 43, 35], guruta: [4, 20, 33, 48], jalapatha: [9, 26, 17, 0], kanya: [3, 20, 25, 55], ashva: [10, 4, 40, 7],
};

describe("the worked chart of 1888", () => {
  test("forty-five sahams to the second", () => {
    const s = at(BOOK(), { day: true }), wrong = Object.entries(PRINTED).filter(([id, v]) => Math.abs(off(s[id].lon, pos(...v))) * 3600 > 2).map(([id, v]) => `${id} ${(off(s[id].lon, pos(...v)) * 3600).toFixed(0)}"`);
    expect(wrong).toEqual([]);
    const t = at(BOOK(pos(6, 6, 48, 54)), { day: true });
    for (const id of ["raja", "pitri"]) expect(Math.abs(off(t[id].lon, pos(9, 17, 22, 42))) * 3600).toBeLessThan(2);
  });
  test("the friend's saham takes the added sign, since Venus is not on the way from merit to learning", () => {
    // The text adds the sign in words; the scan does not show its figure clearly.
    const s = at(BOOK(), { day: true }).mitra;
    expect(s.added).toBe(true);
    expect(Math.abs(off(s.lon, pos(4, 25, 12, 26))) * 3600).toBeLessThan(2);
    // Learning carries an added sign of its own, which the older way leaves out too.
    expect([at(BOOK(), { day: true }).vidya.added, off(s.lon, at(BOOK(), { day: true, addSign: false }).mitra.lon)]).toEqual([true, expect.closeTo(60, 6)]);
  });
  test("by night the terms change places, but for those the book keeps", () => {
    const d = at(BOOK(), { day: true, addSign: false }), n = at(BOOK(), { day: false, addSign: false });
    const same = Object.keys(d).filter((id) => d[id].formula === n[id].formula);
    // ST 4.9-24. Samarthya and manmatha: the ascendant's lord stands first in the one (Mars) and the second formula is fixed.
    expect(same.sort()).toEqual(["artha", "bandhu", "bhratri", "kanya", "mrityu", "paradara", "paradesha", "priti", "putra", "roga", "samarthya", "santapa", "shraddha", "vanik", "vivaha", "vyapara"].sort());
    for (const id of same.filter((x) => x !== "priti")) expect(n[id].lon).toBe(d[id].lon); // learning and merit themselves turn by night
    for (const s of Object.values(n)) expect(s.reversed).toBe(!same.includes(s.id) && !["gaurava", "karyasiddhi", "guruta"].includes(s.id));
  });
});

describe("the same sums done again, for twelve births", () => {
  // A less B plus C, a sign added when C is not met on the way forward from B to A.
  const sum = (a: number, b: number, c: number) => { let x = b, met = false; for (let k = 0; k <= 36000 && !met; k++) { x = b + k / 100; if (x - b > mod(a - b, 360)) break; if (mod(c - x, 360) < 0.01 || mod(x - c, 360) < 0.01) met = true; } return mod(a - b + c + (met ? 0 : 30), 360); };
  test("by day and by night", () => {
    for (const c of all) for (const day of [true, false]) {
      const L = (g: Graha) => c.p[g].lon, A = c.asc, lord = (h: number) => L(LORDS[(c.ascSign + h - 1) % 12]), two = (a: number, b: number, z: number) => (day ? sum(a, b, z) : sum(b, a, z)), H = c.bhavaMiddles, lag = LORDS[c.ascSign], punya = two(L("Mo"), L("Su"), A), vidya = two(L("Su"), L("Mo"), A);
      const want: Record<string, number> = {
        punya, vidya, guru: vidya, yashas: two(L("Ju"), punya, A), mitra: two(vidya, punya, L("Ve")), mahatmya: two(punya, L("Ma"), A), asha: two(L("Sa"), L("Ve"), A), samarthya: lag === "Ma" ? sum(L("Ju"), L("Ma"), A) : two(L("Ma"), lord(1), A), bhratri: sum(L("Ju"), L("Sa"), A),
        gaurava: day ? sum(L("Ju"), L("Mo"), L("Su")) : sum(L("Ju"), L("Su"), L("Mo")), raja: two(L("Sa"), L("Su"), A), matri: two(L("Mo"), L("Ve"), A), putra: sum(L("Ju"), L("Mo"), A), jivita: two(L("Sa"), L("Ju"), A), karma: two(L("Ma"), L("Me"), A), roga: sum(A, L("Mo"), A),
        manmatha: lag === "Mo" ? sum(L("Su"), L("Mo"), A) : two(L("Mo"), lord(1), A), shastra: two(L("Ju"), L("Sa"), L("Me")), mrityu: sum(H[7], L("Mo"), L("Sa")), paradesha: sum(H[8], lord(9), A), artha: sum(H[1], lord(2), A), anyakarma: two(L("Mo"), L("Sa"), A),
        karyasiddhi: day ? sum(L("Sa"), L("Su"), L(LORDS[c.signs.Su])) : sum(L("Sa"), L("Mo"), L(LORDS[c.signs.Mo])), vivaha: sum(L("Ve"), L("Sa"), A), santapa: sum(L("Sa"), L("Mo"), H[5]), priti: sum(vidya, punya, A), jadya: two(L("Ma"), L("Sa"), L("Me")), daridra: two(punya, L("Me"), L("Me")),
        guruta: day ? sum(pos(0, 10), L("Su"), A) : sum(pos(1, 3), L("Mo"), A), jalapatha: two(pos(3, 15), L("Sa"), A), bandhana: two(punya, L("Sa"), A), ashva: two(punya, L("Su"), H[10]),
      }, s = at(c, { day });
      for (const [id, x] of Object.entries(want)) expect(Math.abs(off(s[id].lon, x)), `${id} ${day ? "day" : "night"} ${new Date(c.ms).toISOString()}`).toBeLessThan(1e-6);
    }
  });
  test("day or night comes from the Sun's height when not told", () => {
    const heights = all.map((c) => byDay(c));
    expect(heights).toEqual([false, true, true, false, false, false, false, false, true, true, true, true]); // births at 6:30, 14:20, 10:15, 19:15, 21:33, 0:40, 4:10, 5:20, 11:45, 18:30 in a southern November, 13:05, 14:20
    all.forEach((c, i) => expect(at(c).punya.lon).toBe(at(c, { day: heights[i] }).punya.lon));
  });
});

describe("the later list", () => {
  test("PyJHora: the same sums; they part only in the added sign, and only where the third place is not the ascendant", () => {
    const off30: string[] = [], third = new Set(["gaurava", "priti", "shastra", "santapa", "karyasiddhi", "mitra", "jadya"]);
    all.forEach((c, i) => {
      const s = at(c, { rule: "jhora", houses: "equal" });
      for (const [id, want] of Object.entries(rows[i].saham)) {
        const d = off(s[id].lon, want);
        if (Math.abs(d) < 0.05) continue;
        expect(Math.abs(Math.abs(d) - 30), `${i} ${id} ${d.toFixed(2)}`).toBeLessThan(0.05);
        expect(third.has(id), id).toBe(true);
        off30.push(id);
      }
    });
    expect(Object.keys(rows[0].saham).sort()).toEqual(sahamList("jhora").map((x) => x.id).sort());
    expect(off30.length).toBeLessThan(40); // of 432
  });
  // Chapter 28, the annual chart of 8 March 2000, before sunrise: Capricorn 10°50' rising.
  test("three sahams worked in P. V. R. Narasimha Rao's book", () => {
    const s = at(sky({ Sa: pos(0, 19, 10), Ma: pos(11, 24, 58), Mo: pos(11, 15, 14), Me: pos(10, 11, 28) }, pos(9, 10, 50)), { rule: "jhora", houses: "equal", day: false });
    for (const [id, want] of [["artha", 212 + 30 / 60], ["samarthya", 335 + 2 / 60], ["vanik", 247 + 4 / 60]] as const) expect(Math.abs(off(s[id].lon, want)) * 60, id).toBeLessThan(0.6);
    expect([s.artha.added, s.samarthya.added, s.vanik.added]).toEqual([false, true, false]);
  });
});

describe("what hangs on a saham", () => {
  test("lord, house, halves and verdict hold together", () => {
    for (const c of all) for (const rule of ["neelakanthi", "jhora"] as const) {
      const l = sahams(c, { rule });
      expect(l.length).toBe(rule === "jhora" ? 36 : 50);
      for (const s of l) {
        const k = s.strength, touch = [...k.withIt, ...k.seenBy], away = (g: Graha) => houseFrom(s.sign, c.signs[g]);
        expect([s.lord, s.house, s.sign]).toEqual([LORDS[s.sign], houseFrom(s.sign, c.ascSign), Math.floor(s.lon / 30)]);
        expect(touch.every((g) => ![2, 6, 8, 12].includes(away(g)))).toBe(true); // ST 2.9-12: no planet sees the 2nd, 6th, 8th or 12th
        expect(touch.length + GRAHAS.slice(0, 7).filter((g) => [2, 6, 8, 12].includes(away(g))).length).toBe(7);
        expect(k.withIt.every((g) => away(g) === 1)).toBe(true);
        const three = [k.lordSees || k.beneficTouch, k.lordVishva >= 5, !k.fallen].filter(Boolean).length;
        expect(k.verdict).toBe(three === 3 ? "strong" : three ? "mixed" : "weak");
        if (k.halves) expect(k.halves[0]).not.toBe(k.halves[1]);
      }
    }
  });
  test("days to the fruit: degrees from its lord, by the rising time of its sign", () => {
    // ST 4.25. Rising time worked from oblique ascension: right ascension less the rising's lead, asin(tan latitude x tan declination).
    const R = Math.PI / 180;
    for (const c of all.filter((x) => Math.abs(x.lat) < 64)) {
      const t = ttFromUt(c.jdUT), e = (meanObliquity(t) + nutation(t).deps) * R, ay = ayanamsa(c.settings.ayanamsa, t) + nutation(t).dpsi;
      const oblique = (lon: number) => { const l = (lon + ay) * R, dec = Math.asin(Math.sin(e) * Math.sin(l)); return (Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)) - Math.asin(Math.tan(c.lat * R) * Math.tan(dec))) / R; };
      for (const s of sahams(c)) { const rise = mod(oblique(s.sign * 30 + 30) - oblique(s.sign * 30), 360) * 10 * 0.99727, days = (mod(s.lon - c.p[s.lord].lon, 360) * rise) / 300; expect(Math.abs(s.fruitDays - days)).toBeLessThan(0.02 + days * 0.006); }
    }
  });
  test("near the polar circle and in the far south everything still has a value", () => {
    for (const i of [8, 9]) for (const s of sahams(all[i])) expect(Number.isFinite(s.lon) && Number.isFinite(s.fruitDays) && s.fruitDays >= 0 && s.fruitDays < 900, s.id).toBe(true);
  });
});
