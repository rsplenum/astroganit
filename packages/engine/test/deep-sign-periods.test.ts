/** Periods that run by signs: against the worked examples printed in the books, against PyJHora run as a black box for twelve births, and against what must hold in every chart. */
import { beforeAll, describe, expect, test } from "vitest";
import fx from "./fixtures/deep-sign-periods.json" with { type: "json" };
import { eph } from "./load.ts";
import { dayFacts, DAY_MS, GRAHAS, jdFromMs, makeChart, norm360, sep, type Chart, type Graha } from "../src/index.ts";
import { ttFromUt } from "../src/time.ts";
import { brahma, maheshwara, moolaYears, runningSignsAt, SIGN_SYSTEMS, signNeeds, signSubSpans, signSystem, varnada, type SignOptions, type SignSpan } from "../src/deep/sign-periods.ts";
import { signLord, signView } from "../src/deep/sign-strength.ts";

const SIGNS = "Ar Ta Ge Ca Le Vi Li Sc Sg Cp Aq Pi".split(" "), at = (s: string) => SIGNS.indexOf(s);
const say = (s: SignSpan[], years = true) => s.map((p) => SIGNS[p.sign] + (years ? " " + +p.years.toFixed(3) : "")).join(years ? ", " : " ");
const deg = (s: number, d: number, m = 0, x = 0) => s * 30 + d + m / 60 + x / 3600;
type Birth = { c: Chart; need: SignOptions; r: any };
const births: Birth[] = []; let base: Chart;
beforeAll(async () => {
  for (const r of fx.rows as any[]) {
    const [y, m, d, h, mi, lat, lon, tz] = r.birth, ms = Date.UTC(y, m - 1, d, h, mi) - tz * 3600e3, jd = jdFromMs(ms);
    await eph.cover(jd - 3, jd + 3);
    const c = makeChart(eph, ms, lat, lon, { node: "true", yearDays: 365.256364, sunrise: "centre" }), f = dayFacts(eph, c, tz * 3600)!;
    births.push({ r, c, need: signNeeds(c, f, norm360(eph.at("sun", ttFromUt(f.sunrise)).lon - c.ayan)) });
  }
  base = births[0].c;
});
/** A chart with chosen longitudes: these systems read only the ascendant, the nine places and the hour of birth. */
const sky = (asc: number, lons: Record<Graha, number>): Chart => ({ ...base, asc, ascSign: Math.floor(asc / 30), signs: Object.fromEntries(GRAHAS.map((g) => [g, Math.floor(lons[g] / 30)])) as Chart["signs"], p: Object.fromEntries(GRAHAS.map((g) => [g, { ...base.p[g], lon: lons[g], sign: Math.floor(lons[g] / 30), deg: lons[g] % 30 }])) as Chart["p"] });
const run = (c: Chart, id: string, o: SignOptions = {}) => signSystem(id).periods(c, o), sub = (c: Chart, id: string, sign: string, o: SignOptions = {}) => say(signSubSpans(id, c, run(c, id, o).find((p) => p.sign === at(sign))!, o), false);

/** The birth that BPHS ch. 46 of the Santhanam edition works its examples with (the chart stands after verse 167). */
const BPHS = () => sky(deg(10, 16, 28, 5), { Su: deg(9, 29, 36, 53), Mo: deg(2, 22, 6, 58), Ma: deg(1, 0, 56, 21), Me: deg(10, 13, 6, 26), Ju: deg(10, 13, 41, 58), Ve: deg(10, 20, 4, 2), Sa: deg(7, 13, 24, 27), Ra: deg(2, 13, 55, 34), Ke: deg(8, 13, 55, 34) });
/** The birth that runs through Suresh Chandra Mishra's edition of the Jaimini Sutras (places printed in the notes on 2.1, with the life-span example). */
const MISHRA = () => sky(deg(3, 5, 48), { Su: deg(9, 11, 15), Mo: deg(2, 11, 19, 30), Ma: deg(7, 14, 42, 7), Me: deg(9, 15, 54), Ju: deg(4, 6, 0, 25), Ve: deg(10, 16, 25), Sa: deg(7, 7, 45), Ra: deg(7, 23, 20), Ke: deg(1, 23, 20) });
const P = { school: "parashara" }, J = { school: "jaimini" };

describe("the worked examples of BPHS 46 and 51", () => {
  test("Chara years, 46.155-167", () => {
    // The book gives Scorpio six years, to Mars; its own rule in 46.163 sends it to Ketu in the dual Sagittarius, one sign off. That one figure is left out.
    expect(say(run(BPHS(), "chara", P).filter((p) => p.sign !== 7))).toBe("Aq 8, Pi 1, Ar 1, Ta 9, Ge 8, Ca 1, Le 7, Vi 7, Li 4, Sg 2, Cp 2");
  });
  test("Sthira from Brahma, who is Mercury, 46.168-173", () => {
    expect(brahma(signView(BPHS()), "parashara")).toMatchObject({ graha: "Me", sign: 10 });
    expect(say(run(BPHS(), "sthira", P))).toBe("Aq 8, Pi 9, Ar 7, Ta 8, Ge 9, Ca 7, Le 8, Vi 9, Li 7, Sc 8, Sg 9, Cp 7");
  });
  test("Yogardha, the mean of those two, 46.174", () => {
    // Leo is printed 8 where the mean of 7 and 8 is 7½; Scorpio hangs on the figure left out above.
    expect(say(run(BPHS(), "yogardha", P).filter((p) => p.sign !== 7))).toBe("Aq 8, Pi 5, Ar 4, Ta 8.5, Ge 8.5, Ca 4, Le 7.5, Vi 8, Li 5.5, Sg 5.5, Cp 4.5");
  });
  test("Lagna Kendradi: each four strongest first, 46.175-176", () => {
    const s = run(BPHS(), "lagna-kendradi", P).map((p) => SIGNS[p.sign]);
    expect(s.slice(0, 9).join(" ")).toBe("Aq Ta Sc Le Ge Sg Pi Vi Cp");
    // The last three are all empty movable signs. The book lists them Ar, Ca, Li without saying why; here the lord's degree decides.
    expect(s.slice(9).sort()).toEqual(["Ar", "Ca", "Li"]);
  });
  test("Kendradi from an even sign: angles, then the signs before them, then those after", () => {
    // The Atmakaraka, the Sun, is in Capricorn: its angles, then the 12th, 9th, 6th and 3rd from it, and Scorpio with the other four last (text after 46.177).
    const s = run(BPHS(), "karaka-kendradi", { ...J, strength: "parashara" }).map((p) => SIGNS[p.sign]);
    expect([s[0], s.slice(0, 4).sort(), s.slice(4, 8).sort(), s.slice(8).sort()]).toEqual(["Cp", ["Ar", "Ca", "Cp", "Li"], ["Ge", "Pi", "Sg", "Vi"], ["Aq", "Le", "Sc", "Ta"]]);
  });
  test("Mandooka, 46.179-180", () => expect(say(run(BPHS(), "mandooka", P))).toBe("Aq 8, Ta 8, Le 8, Sc 8, Pi 9, Ge 9, Vi 9, Sg 9, Ar 7, Ca 7, Li 7, Cp 7"));
  test("Shoola from the stronger of 2nd and 8th, Pisces before Virgo by its lord, 46.181-182", () =>
    expect(say(run(BPHS(), "niryana-shula", P))).toBe("Pi 9, Aq 8, Cp 7, Sg 9, Sc 8, Li 7, Vi 9, Le 8, Ca 7, Ge 9, Ta 8, Ar 7"));
  // The years in the book's own table for Trikona do not agree with its Chara table, so only the order is held to.
  test("Trikona, 46.183-184", () => expect(say(run(BPHS(), "trikona", P), false)).toBe("Aq Ge Li Pi Ca Sc Ar Le Sg Ta Vi Cp"));
  test("Drig, 46.185-187", () => expect(say(run(BPHS(), "drig", P))).toBe("Li 7, Le 8, Ta 8, Aq 8, Sc 8, Cp 7, Ar 7, Ca 7, Sg 9, Pi 9, Ge 9, Vi 9"));
  test("Lagnadi rashi with its balance, 46.188-190", () => {
    // The book has 3495 of Mrigashira's 3571 palas gone, and takes the ascendant here as 26°28'05" of Aquarius; it lands on 18°48'22" of Aquarius, with 2 years 11 months 24 days to come.
    const c = BPHS(), d = sky(deg(10, 26, 28, 5), { ...Object.fromEntries(GRAHAS.map((g) => [g, c.p[g].lon])) as Record<Graha, number>, Mo: (4 + 3495 / 3571) * (40 / 3) }), s = run(d, "tara-lagna", { ...P, yearDays: 360 });
    expect(say(s.slice(0, 6))).toBe("Aq 8, Pi 9, Ar 7, Ta 8, Ge 9, Ca 7");
    expect((s[0].end - d.ms) / DAY_MS).toBeCloseTo(2 * 360 + 11 * 30 + 24, -0.5);
  });
  test("Chakra of a day birth, 46.50-51: Saturn alone is asked for, not Rahu", () => {
    expect(SIGNS[run(BPHS(), "chakra", { when: "day" })[0].sign]).toBe("Sc");
    expect([run(BPHS(), "chakra", { when: "night" })[0].sign, run(BPHS(), "chakra", { when: "twilight" })[0].sign]).toEqual([10, 11]);
  });
  test("sub-periods of a fixed and a dual sign, 51.5-12", () => {
    expect(sub(BPHS(), "chara", "Aq", P)).toBe("Aq Ca Sg Ta Li Pi Le Cp Ge Sc Ar Vi");
    expect(sub(BPHS(), "chara", "Pi", P)).toBe("Pi Sg Vi Ge Sc Le Ta Aq Ca Ar Cp Li");
  });
});

describe("the worked examples of Mishra's Jaimini", () => {
  test("Drig, 2.4.21-23", () => expect(say(run(MISHRA(), "drig", J), false)).toBe("Pi Sg Vi Ge Ar Aq Sc Le Ta Ca Li Cp"));
  test("Mandooka, 2.4.15", () => expect(say(run(MISHRA(), "mandooka", J), false)).toBe("Cp Li Ca Ar Sg Vi Ge Pi Sc Le Ta Aq"));
  test("Lagna Kendradi, 2.4.7-10", () => expect(say(run(MISHRA(), "lagna-kendradi", J), false)).toBe("Cp Sg Sc Li Vi Le Ca Ge Ta Ar Pi Aq"));
  test("Karaka Kendradi from an odd sign, 2.4.11-12: Leo before Taurus, where Ketu is fallen", () => expect(say(run(MISHRA(), "karaka-kendradi", J))).toBe("Aq Sc Le Ta Ge Sg Pi Vi Cp Ar Li Ca".split(" ").join(" 9, ") + " 9"));
  test("Trikona, 2.4.24: Gemini before Aquarius, which holds the Atmakaraka", () => {
    // Scorpio is printed 12; by his rule on 1.1.28 its years go to the lord that is away, Ketu. Left out of the years.
    expect(say(run(MISHRA(), "trikona", J), false)).toBe("Sc Pi Ca Le Sg Ar Cp Ta Vi Ge Aq Li");
    expect(say(run(MISHRA(), "trikona", J).slice(1, 10))).toBe("Pi 7, Ca 1, Le 7, Sg 8, Ar 7, Cp 2, Ta 9, Vi 8, Ge 7");
  });
  test("Varnada, 1.1.32-33: from the weaker lagna, nine years to Cancer and six to Gemini", () => {
    // He counts from Scorpio back to Aquarius, and from Gemini to Sagittarius. The rest of his table cannot be read in the scan.
    expect(say(run(MISHRA(), "varnada", { ...J, hora: deg(7, 14, 51) }).slice(0, 2))).toBe("Ca 9, Ge 6");
  });
  test("Maheshwara is Mercury, 2.1.46", () => expect(maheshwara(signView(MISHRA()), "jaimini", 7).graha).toBe("Me"));
});

describe("against PyJHora 5.0.8.5", () => {
  const MATCH: [string, string, string, ("order" | "subs")?][] = [
    ["chara/1", "chara", "rao", "order"], ["chara/2", "chara", "parashara", "order"], ["chara/3", "chara", "iranganti", "order"], ["narayana/1", "narayana", "rao", "subs"], ["drig/1", "drig", "parashara", "subs"], ["drig/2", "drig", "rao", "subs"],
    ["shula/0", "shula", "rao", "subs"], ["niryana/0", "niryana-shula", "rao", "subs"], ["navamsha/1", "navamsha", "rath", "subs"], ["navamsha/2", "navamsha", "iranganti", "subs"], ["navamsha/3", "navamsha", "mishra", "subs"], ["navamsha/4", "navamsha", "sastri", "subs"],
    ["chaturvidha-uttara/1", "chaturvidha-uttara", "lagna", "subs"], ["chaturvidha-uttara/2", "chaturvidha-uttara", "kendra", "subs"], ["chaturvidha-uttara/3", "chaturvidha-uttara", "trikona", "subs"], ["chaturvidha-uttara/4", "chaturvidha-uttara", "dasha", "subs"],
    ["trikona/1", "trikona", "rao", "subs"], ["trikona/2", "trikona", "raman", "subs"], ["trikona/3", "trikona", "raghava", "subs"], ["yogardha/0", "yogardha", "rao", "subs"], ["padanathamsha/3", "padanathamsha", "rath"], ["sudasa/1", "sudasa", "rao", "order"],
    ["rashiyanka/1", "rashiyanka", "venkateshwar", "subs"], ["karaka-kendradi/0", "karaka-kendradi", "rao", "subs"], ["lagna-kendradi/0", "lagna-kendradi", "rao", "subs"], ["tara-lagna/0", "tara-lagna", "hora"], ["varnada/1", "varnada", "hora", "subs"],
  ];
  // PyJHora's second round of Niryana Shula is cut by other rules, so only the first is read.
  const of = (t: string) => [...t].map((x) => "0123456789ab".indexOf(x));
  test("the twelve births stand alike", () => {
    for (const { c, r } of births) { expect(sep(c.asc, r.pos[0]), String(r.birth)).toBeLessThan(0.05); GRAHAS.forEach((g, i) => expect(sep(c.p[g].lon, r.pos[i + 1]), g).toBeLessThan(0.02)); }
  });
  for (const [key, id, school, how] of MATCH) test(`${id}, ${school}`, () => {
    const off: string[] = [];
    births.forEach(({ c, need, r }, n) => {
      const o: SignOptions = { ...need, school, strength: "program" }, t = r[key] as [string, number[], string[]], mine = run(c, id, o).filter((p) => p.years > 1e-9), L = Math.min(id === "niryana-shula" ? 12 : 99, mine.length, t[0].length), s = mine.slice(0, L);
      if (L < 9 || s.some((p, i) => p.sign !== of(t[0])[i])) { off.push(`${n} order ${say(s, false)} | ${of(t[0]).map((x) => SIGNS[x]).join(" ")}`); return; }
      if (how !== "order" || id !== "chara" || school === "rao") {
        // PyJHora also lifts and drops the nodes in Gemini and Sagittarius, and gives nothing for Mercury exalted in Virgo: a year either way for those lords alone.
        const nodes = (["Ra", "Ke"] as Graha[]).some((g) => [1, 2, 7, 8].includes(signView(c, id === "padanathamsha" ? 9 : 1).sign[g])), v = signView(c, id === "padanathamsha" ? 9 : 1, "gemini");
        s.forEach((p, i) => { const g = signLord(v, p.sign, "program"), room = (nodes && (g === "Ra" || g === "Ke")) || (g === "Me" && v.sign.Me === 5) ? 1.06 : 0.06; if (Math.abs(p.years - t[1][i]) > room && !(room > 1 && p.round === 2)) off.push(`${n} ${SIGNS[p.sign]} ${p.years} not ${t[1][i]}`); });
      }
      if (how === "subs") t[2].forEach((x, i) => { const m = signSubSpans(id, c, s[i], o).map((p) => p.sign); if (m.join() !== of(x).join()) off.push(`${n} in ${SIGNS[s[i].sign]} ${m.join(" ")} | ${of(x).join(" ")}`); });
    });
    // Saturn and Ketu both stand in the sign the seventh run starts from. Saturn sends it onward, Ketu turns it round: we let Ketu turn what Saturn has set, PyJHora lets Saturn have the last word. Rao does not say.
    expect(off).toEqual(id === "lagna-kendradi" ? ["7 order Pi Vi Ge Aq Sc Le Ta Cp Li Ca Ar | Pi Ge Vi Ar Ca Li Cp Ta Le Sc Aq"] : []);
  });
});

describe("what must hold in every chart", () => {
  /** Ninety skies made up by a fixed rule, plus the twelve births. */
  const skies = () => [...births.map(({ c, need }) => ({ c, need })), ...Array.from({ length: 90 }, (_, i) => { const x = (k: number) => norm360((i + 1) * 137.508 * (k + 1) + k * 41.3 + i * i * 7.77), Ra = x(7); return { c: sky(x(9), { Su: x(0), Mo: x(1), Ma: x(2), Me: x(3), Ju: x(4), Ve: x(5), Sa: x(6), Ra, Ke: norm360(Ra + 180) }), need: { hora: x(8), when: (["day", "night", "twilight"] as const)[i % 3] } }; })];
  test("every school: the twelve signs once a round, no gaps, sub-periods that fill their period", () => {
    const off = new Set<string>();
    for (const { c, need } of skies()) for (const sys of SIGN_SYSTEMS) for (const school of sys.schools) {
      const o = { ...need, school: school.id }, s = sys.periods(c, o), bad = (why: string) => off.add(`${sys.id}/${school.id}: ${why}`);
      if (!s.length) { if (sys.id !== "sthira" && sys.id !== "brahma") bad("empty"); continue; }
      const year = c.settings.yearDays * DAY_MS, rounds = s.some((p) => p.round === 2) ? 2 : 1, each = s.length / rounds;
      if (sys.id === "sudarshana") { if (s.length !== 120 || s.some((p, i) => p.sign !== (s[0].sign + i) % 12)) bad("wheel"); }
      else if (sys.id === "moola") { if (new Set(s.map((p) => p.sign)).size !== s.length || s.reduce((t, p) => t + p.note!.split(" ").length, 0) !== 9) bad("signs"); }
      // From a dual lagna the 9th and the 11th see each other: both come twice, and the 8th and 12th never (see Drig's `about`).
      else if (sys.id === "drig" && s[0].sign % 3 === 1) { const n = (h: number) => s.filter((p) => p.sign === (s[0].sign + h) % 12).length; if (s.length !== 12 || n(0) !== 2 || n(2) !== 2 || n(11) || n(3)) bad("dual lagna"); }
      else for (let r = 0; r < rounds; r++) if (each !== 12 || new Set(s.slice(r * 12, r * 12 + 12).map((p) => p.sign)).size !== 12) bad("signs");
      s.forEach((p, i) => { if (p.years < 0 || Math.abs(p.end - p.start - p.years * year) > 2) bad("length"); if (i && p.start !== s[i - 1].end) bad("gap"); });
      if (s[0].start > c.ms || s[0].end < c.ms) bad("birth is outside the first period");
      const long = s.find((p) => p.years > 0); if (!long) { bad("no years at all"); continue; }
      const kids = signSubSpans(sys.id, c, long, o);
      if (kids[0]?.start !== long.start || kids.at(-1)?.end !== long.end || kids.some((k, i) => i && Math.abs(k.start - kids[i - 1].end) > 1)) bad("sub-periods do not fill it");
      if (school.sub !== "years" && new Set(kids.map((k) => k.sign)).size !== 12) bad("sub-signs");
      if (Math.abs(kids.reduce((t, k) => t + k.years, 0) - long.years) > 1e-6) bad("sub-years");
    }
    expect([...off]).toEqual([]);
  });
  test("years add up as each rule says", () => {
    const sum = (s: SignSpan[]) => +s.reduce((t, p) => t + p.years, 0).toFixed(6);
    for (const { c, need } of skies()) {
      const t = (id: string, o: SignOptions = {}) => sum(run(c, id, { ...need, ...o }));
      expect([t("shula"), t("navamsha"), t("mandooka", J), t("lagna-kendradi", J), t("karaka-kendradi", J)]).toEqual([108, 108, 108, 108, 108]);
      expect([t("niryana-shula", P), t("mandooka"), t("drig")]).toEqual([96, 96, 96]);
      expect([t("chakra"), t("sandhya"), t("panchaka"), t("chaturvidha-uttara")]).toEqual([120, 120, 120, 78]);
      // A second round gives each sign what the first left of twelve.
      expect([t("narayana"), t("chara", { school: "pvr" }), t("niryana-shula", { school: "rao" })]).toEqual([144, 144, 144]);
      expect(t("yogardha", P)).toBeCloseTo((t("chara", P) + 96) / 2, 6);
    }
  });
  test("Chara years and order by counting on the fingers", () => {
    const LORD: Graha[] = ["Ma", "Ve", "Me", "Mo", "Su", "Me", "Ve", "Ma", "Ju", "Sa", "Sa", "Ju"], direct = [0, 1, 2, 6, 7, 8], step = (s: number, d: number) => (s + d + 12) % 12;
    for (const { c } of skies()) {
      const s = run(c, "chara", { school: "rao" }), ninth = direct.includes(step(c.ascSign, 8)) ? 1 : -1;
      s.forEach((p, i) => {
        expect(p.sign).toBe(step(c.ascSign, ((ninth * i) % 12 + 12) % 12));
        if (p.sign === 7 || p.sign === 10) return;
        let n = 0, x = p.sign; const home = c.signs[LORD[p.sign]]; while (x !== home) { x = step(x, direct.includes(p.sign) ? 1 : -1); n++; }
        expect(p.years).toBe(n || 12);
        const e: Partial<Record<Graha, number>> = { Su: 0, Mo: 1, Ma: 9, Me: 5, Ju: 3, Ve: 11, Sa: 6 }, high = e[LORD[p.sign]]!;
        expect(run(c, "chara", P)[i].years).toBe(n ? n + (home === high ? 1 : home === step(high, 6) ? -1 : 0) : 12);
      });
    }
  });
  test("Varnada by BPHS 5.10-13, counted out on a list", () => {
    // The notes of the Santhanam edition: Libra rising is 7, Scorpio as Hora lagna 5, together 12, and the 12th back from Pisces is Aries.
    expect(SIGNS[varnada(at("Li"), at("Sc"), 1, "santhanam")]).toBe("Ar");
    // Mishra on 1.1.32: Cancer 9 and Scorpio 5 make 14, the 2nd back from Pisces, Aquarius.
    expect(SIGNS[varnada(at("Ca"), at("Sc"), 1, "santhanam")]).toBe("Aq");
    const on = [...SIGNS.keys()], back = [...on].reverse();
    for (let a = 0; a < 12; a++) for (let h = 0; h < 12; h++) {
      const n = (s: number) => (s % 2 === 0 ? on : back).indexOf(s) + 1, pick = (k: number, list: number[]) => list[((k - 1) % 12 + 12) % 12];
      expect(varnada(a, h, 1, "santhanam")).toBe(pick(n(a) + n(h), back));
      expect(varnada(a, h)).toBe(pick(a % 2 === h % 2 ? n(a) + n(h) : Math.abs(n(a) - n(h)), a % 2 === 0 ? on : back));
      expect(varnada(a, h, 5)).toBe(varnada((a + 4) % 12, (h + 4) % 12));
    }
  });
  test("Moola's years: Vimshottari's, less the count to the root sign, one more or less with exaltation", () => {
    // BPHS example chart: the Sun 6 less 7 (Capricorn to Leo is 8th, 7 on) taken as 1; Saturn 19 less 3 (Scorpio to Aquarius); the Moon 10 less 11 (Gemini to Taurus).
    const v = signView(BPHS()); expect([moolaYears(v, "Su"), moolaYears(v, "Sa"), moolaYears(v, "Mo")]).toEqual([1, 16, 1]);
  });
  test("the hora ascendant leaves the Sun at sunrise and gains a sign an hour; twilight is three ghatis", () => {
    const c = base, d = { sunrise: 2450000.25, sunset: 2450000.75, nextSunrise: 2450001.25 } as Parameters<typeof signNeeds>[1], need = (t: number) => signNeeds({ ...c, jdUT: 2450000 + t }, d, 100);
    expect([need(0.25).hora, need(0.25 + 1 / 24).hora]).toEqual([100, expect.closeTo(130, 6)]);
    expect([0.26, 0.74, 0.76, 0.79, 0.81, 1.19, 1.21].map((t) => need(t).when)).toEqual(["day", "day", "twilight", "twilight", "night", "night", "twilight"]);
  });
  test("the periods running at an instant hold it, level under level", () => {
    for (const { c, need } of skies().slice(0, 20)) for (const id of ["chara", "narayana", "sudasa", "panchaka", "sudarshana"]) {
      const ms = c.ms + 31.4 * 365.25 * DAY_MS, r = runningSignsAt(id, c, ms, 6, need);
      expect(r.map((x) => x.level)).toEqual([1, 2, 3, 4, 5, 6]);
      for (const [i, x] of r.entries()) { expect(x.start <= ms && ms < x.end).toBe(true); if (i) expect(x.start >= r[i - 1].start && x.end <= r[i - 1].end).toBe(true); }
    }
  });
});
