/** Our rules against PyJHora's printed numbers for twelve births. Where schools differ, the test says which and why. */
import { beforeAll, expect, test } from "vitest";
import pj from "./fixtures/pyjhora.json" with { type: "json" };
import { eph } from "./load.ts";
import { makeChart, type Chart } from "../src/chart.ts";
import { VARGAS, vargaSign } from "../src/vargas.ts";
import { ashtakavarga, BAV_TOTALS } from "../src/ashtakavarga.ts";
import { ashtottari, chara, vimshottari, yogini, YOGINIS } from "../src/dashas.ts";
import { arudhas, charaKarakas } from "../src/jaimini.ts";
import { GRAHAS, SEVEN, VIM_YEARS, type Graha } from "../src/zodiac.ts";
import { DAY_MS, jdFromMs } from "../src/time.ts";
import { sep } from "../src/angle.ts";

const rows = pj.rows as any[];
const charts: Chart[] = [];
beforeAll(async () => {
  for (const r of rows) {
    const [y, m, d, h, mi, lat, lon, tz] = r.birth, ms = Date.UTC(y, m - 1, d, h, mi) - tz * 3600e3, jd = jdFromMs(ms);
    await eph.cover(jd - 3, jd + 3);
    charts.push(makeChart(eph, ms, lat, lon, { node: "true", yearDays: 365.256364 }));
  }
});
const lons = (c: Chart) => [c.asc, ...GRAHAS.map((g) => c.p[g].lon)];

test("twelve births, places within a minute of arc", () => {
  expect(rows.length).toBe(12);
  // They leave aberration out (20 arcseconds); we keep it, as Swiss Ephemeris and most almanacs do.
  const bad = rows.flatMap((r, i) => lons(charts[i]).flatMap((x, k) => (sep(x, r.rasi[k][1][0] * 30 + r.rasi[k][1][1]) * 60 > 1.2 ? [[i, k]] : [])));
  expect(bad).toEqual([]);
});
test("every divisional chart agrees, all ten points, all twelve births", () => {
  const bad: string[] = [];
  let checked = 0;
  rows.forEach((r, i) => VARGAS.forEach(({ n }) => {
    if (n === 1 || n === 2) return; // D2: they default to a different school's hora
    lons(charts[i]).forEach((x, k) => {
      const near = Math.min((x * n) % 30, 30 - ((x * n) % 30)) / n < 0.012; // within 40" of a border the two can fairly differ
      if (near) return;
      checked++;
      if (vargaSign(n, x) !== r.vargas[n][k]) bad.push(`birth ${i} D${n} point ${k}`);
    });
  }));
  expect(bad).toEqual([]);
  expect(checked).toBeGreaterThan(1500);
});
test("ashtakavarga: points and the deep totals", () => {
  const bad: string[] = [];
  rows.forEach((r, i) => {
    const av = ashtakavarga(charts[i]);
    expect(av.sav.reduce((a, b) => a + b)).toBe(337);
    SEVEN.forEach((g, k) => {
      expect(av.bav[g].reduce((a, b) => a + b)).toBe(BAV_TOTALS[g]);
      // Moon and Venus rows have two published readings (Varahamihira's, used here, and Parashara's).
      if (g === "Mo" || g === "Ve") return;
      if (String(av.bav[g]) !== String(r.av.bav[k])) bad.push(`birth ${i} ${g} points`);
      if (av.pinda[g] !== r.av.pinda[2][k]) bad.push(`birth ${i} ${g} pinda`);
    });
  });
  expect(bad).toEqual([]);
});
test("Vimshottari, Yogini and Ashtottari: same lords, same dates", () => {
  const bad: string[] = [], worst = { vim: 0, yogini: 0, ashtottari: 0 };
  rows.forEach((r, i) => {
    // Start from their Moon and their year (365.2425 days) to test the rule itself. Their own printed start dates
    // still wander by up to 34" of Moon from the Moon they print, which is worth a few days in a long period.
    const m = r.rasi[2][1][0] * 30 + r.rasi[2][1][1], c: Chart = { ...charts[i], settings: { ...charts[i].settings, yearDays: 365.2425 }, p: { ...charts[i].p, Mo: { ...charts[i].p.Mo, lon: m } } };
    const tz = r.birth[7], at = (t: any) => Date.UTC(t[0], t[1] - 1, t[2]) + (t[3] - tz) * 3600e3;
    const v = vimshottari(c);
    v.slice(0, 9).forEach((p, k) => { // ours adds the first lord again at the end, to fill 120 years of life
      if (GRAHAS.indexOf(p.lord) !== r.vim[k][0]) bad.push(`birth ${i} vimshottari ${k}`);
      worst.vim = Math.max(worst.vim, Math.abs(jdFromMs(p.start) + tz / 24 - r.vim[k][1]));
    });
    const yo = yogini(c);
    r.yogini.slice(0, 8).forEach((x: any, k: number) => {
      if (GRAHAS.indexOf(YOGINIS.find((q) => q[0] === yo[k].lord)![1] as Graha) !== x[0][0]) bad.push(`birth ${i} yogini ${k}`);
      worst.yogini = Math.max(worst.yogini, Math.abs(at(x[1]) - yo[k].start) / DAY_MS);
    });
    ashtottari(c).periods.forEach((p, k) => {
      if (GRAHAS.indexOf(p.lord) !== r.ashtottari[k][0][0]) bad.push(`birth ${i} ashtottari ${k}`);
      // Moon among Saturn's stars: we give Abhijit its own quarter of the ten years, they do not.
      if (r.ashtottari[0][0][0] === 6) return;
      worst.ashtottari = Math.max(worst.ashtottari, Math.abs(at(r.ashtottari[k][1]) - p.start) / DAY_MS);
    });
  });
  expect(bad).toEqual([]);
  console.log("dasha dates, worst difference in days", worst);
  expect(worst.vim).toBeLessThan(6);
  expect(worst.yogini).toBeLessThan(6);
  expect(worst.ashtottari).toBeLessThan(6);
  expect(Object.values(VIM_YEARS).reduce((a, b) => a + b)).toBe(120);
});
test("Chara dasha and arudhas: only the two-lord signs may differ", () => {
  // Scorpio and Aquarius have two lords in Jaimini; the schools choose between them differently. Everything else must match.
  const bad: string[] = [];
  let split = 0;
  rows.forEach((r, i) => {
    chara(charts[i]).forEach((p, k) => {
      const [lord, , years] = r.chara["1"][k], ours = Math.round((p.end - p.start) / DAY_MS / 365.256364);
      if (ours !== years) { if (lord[0] === 7 || lord[0] === 10) split++; else bad.push(`birth ${i} sign ${lord[0]}: ${ours} vs ${years}`); }
    });
    arudhas(charts[i]).forEach((a, k) => {
      const s = (charts[i].ascSign + k) % 12;
      if (a !== r.arudha[k]) { if (s === 7 || s === 10) split++; else bad.push(`birth ${i} arudha ${k + 1}`); }
    });
  });
  expect(bad).toEqual([]);
  expect(split).toBeLessThan(12);
  expect(charaKarakas(charts[0]).length).toBe(7);
});
