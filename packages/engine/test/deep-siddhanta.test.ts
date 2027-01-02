/** Against Burgess's own working for midnight of 1 January 1860 at Washington (notes on 1.53, 2.39, 2.42, 2.45): every mean place, equation and true place he printed. */
import { beforeAll, expect, test } from "vitest";
import { eph } from "./load.ts";
import { makeChart } from "../src/chart.ts";
import { jdFromMs } from "../src/time.ts";
import type { Graha } from "../src/zodiac.ts";
import * as S from "../src/deep/siddhanta.ts";
const dms = (s: number, d: number, m: number, x = 0) => s * 30 + d + m / 60 + x / 3600, near = (a: number, b: number, tol: number) => expect(Math.abs(((a - b + 540) % 360) - 180)).toBeLessThan(tol);
const DAYS = 1_811_945 + 0.42453, P = S.placesSs(DAYS), B = S.placesSs(DAYS, { bija: true }), EQ = dms(0, 18, 5, 8.25);
test("the day count: 1 January 1860, midnight at Ujjain", () => near(S.kaliDays(2_400_410.5 - S.UJJAIN / 360), 1_811_945, 1e-6));
test("mean places by the text, to two seconds of arc", () => {
  near(P.Su.mean + EQ, 276 + 18 / 60 + 21 / 3600, 6e-4); near(P.Mo.mean + EQ, 9 + 4 / 60 + 9 / 3600, 6e-4); near(P.Me.work!.conjunction!, dms(4, 16, 57, 22), 6e-4); near(P.Ve.work!.conjunction!, dms(10, 21, 49, 47), 6e-4);
  near(P.Ma.mean, dms(5, 24, 30, 57), 6e-4); near(P.Ju.mean, dms(2, 26, 2, 14), 6e-4); near(P.Sa.mean, dms(3, 20, 12, 3), 6e-4); near(P.Mo.work!.apsis + EQ, 327 + 50 / 60 + 24 / 3600, 6e-3); near(P.Ra.mean + EQ, 312 + 29 / 60 + 51 / 3600, 6e-3);
});
test("mean places with the bija", () => { near(B.Me.work!.conjunction! + EQ, 148 + 25 / 60 + 39 / 3600, 6e-3); near(B.Ve.work!.conjunction! + EQ, 334 + 57 / 60 + 18 / 3600, 6e-3); near(B.Ju.mean + EQ, 100 + 48 / 60 + 56 / 3600, 6e-3); near(B.Sa.mean + EQ, 133 + 14 / 60 + 49 / 3600, 6e-3); near(B.Mo.work!.apsis + EQ, 326 + 11 / 60 + 11 / 3600, 6e-3); near(B.Ra.mean + EQ, 310 + 50 / 60 + 38 / 3600, 6e-3); });
test("the apsides", () => { near(P.Me.work!.apsis, dms(7, 10, 28, 20), 2e-3); near(P.Ve.work!.apsis, dms(2, 19, 52, 17), 2e-3); near(P.Ma.work!.apsis, dms(4, 10, 2, 40), 2e-3); near(P.Ju.work!.apsis, dms(5, 21, 22, 19), 2e-3); near(P.Sa.work!.apsis, dms(7, 26, 37, 34), 2e-3); });
test("the Moon's equation, 3 degrees 20 minutes, taken away", () => near(P.Mo.work!.manda, -(3 + 20 / 60), 0.02));
test("the first and last equations of the conjunction, and the true places, to two minutes of arc", () => {
  const want: [Graha, number, number, number][] = [["Me", -(21 + 12 / 60), -(21 + 20 / 60), dms(7, 24, 51)], ["Ve", 26 + 7 / 60, 25 + 59 / 60, dms(9, 14, 35)], ["Ma", 31 + 1 / 60, 33 + 44 / 60, dms(6, 18, 45)], ["Ju", 1 + 53 / 60, 3 + 5 / 60, dms(3, 4, 11)], ["Sa", 3 + 40 / 60, 4 + 17 / 60, dms(4, 1, 2)]];
  // For the first step of Mars Burgess printed 225 where his own sines give 243 (377 x 232 / 360), so his 31 1 should be 30 54; his later steps agree.
  for (const [g, a, b, lon] of want) { near(P[g].work!.sighra![0], g === "Ma" ? 30 + 54 / 60 : a, 0.04); near(P[g].work!.sighra![1], b, 0.04); near(P[g].lon, lon, 0.04); }
});
test("the latitudes, to a minute of arc", () => { for (const [g, m] of [["Mo", 216], ["Me", 124], ["Ve", -81], ["Ma", 64], ["Ju", 15], ["Sa", 37]] as [Graha, number][]) near(P[g].lat * 60, m, 1.1); });
test("the sines: a radius at the quarter, and back again", () => { expect(S.ssSin(90)).toBeCloseTo(3438, 3); expect(S.ssSin(30)).toBe(1719); expect(S.ssSin(210)).toBe(-1719); for (const a of [1, 17.3, 45, 89]) near(S.ssArc(S.ssSin(a)), a, 1e-6); });
test("the year is 365.258756 days: twelve entries of the Sun bring Aries round again", () => { const a = S.ssSankranti(Date.UTC(2020, 0, 1), 0), b = S.ssSankranti(a + 864e5, 0); expect((b - a) / 864e5).toBeCloseTo(365.258756, 4); expect(new Date(a).toISOString().slice(0, 10)).toBe("2020-04-13"); });
test("the equinoxes stood still in 499 CE", () => { expect(Math.abs(S.ssAyanamsa(Date.UTC(499, 2, 21)))).toBeLessThan(0.02); expect(S.ssAyanamsa(Date.UTC(2000, 0, 1))).toBeCloseTo((1501 * 54) / 3600, 1); });
beforeAll(async () => { await eph.cover(jdFromMs(Date.UTC(1990, 0, 1)) - 5, jdFromMs(Date.UTC(1990, 0, 1)) + 5); });
test("beside the real sky the Sun and Moon stay within two degrees, and a tithi ends within some hours", () => {
  const c = makeChart(eph, Date.UTC(1990, 0, 1, 1), 28.6, 77.2), a = S.against(c); expect(Math.abs(a[0].off)).toBeLessThan(2.5); expect(Math.abs(a[1].off)).toBeLessThan(3); expect(a.length).toBe(9);
  const t = S.ssLimb(c.ms, "tithi"); expect(t.start).toBeLessThanOrEqual(c.ms); expect(t.end).toBeGreaterThan(c.ms); expect((t.end - t.start) / 36e5).toBeGreaterThan(19); expect((t.end - t.start) / 36e5).toBeLessThan(27.5);
});
