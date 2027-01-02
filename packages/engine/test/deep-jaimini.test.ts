/**
 * Jaimini tables against PyJHora 5.0.8.5 (black box, 12 births) and against the books' own worked charts: the standard nativity of Santhanam's BPHS, chart 5 of
 * P. V. R. Narasimha Rao's textbook (exercises 15 and 16), ten nativities with printed padas and karakas and Akbar's in Sanjay Rath's Crux, and Suresh Chandra Mishra's example.
 */
import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, test } from "vitest";
import { eph } from "./load.ts";
import * as E from "../src/index.ts";
import type { Chart } from "../src/chart.ts";
import * as J from "../src/deep/jaimini-deep.ts";
import { lagnas } from "../src/deep/points.ts";
import { GRAHAS, houseFrom, type Graha } from "../src/zodiac.ts";

const SIGNS = "Ar Ta Ge Cn Le Vi Li Sc Sg Cp Aq Pi".split(" "), sg = (s: string) => SIGNS.indexOf(s), rows: any[] = JSON.parse(readFileSync(new URL("./fixtures/deep-jaimini.json", import.meta.url), "utf8")).rows;
const SET = { node: "true", yearDays: 365.256364, sunrise: "centre" } as any;
async function chartOf([y, m, d, h, mi, lat, lon, tz]: number[]) { const ms = Date.UTC(y, m - 1, d, h, mi) - tz * 3600e3, jd = E.jdFromMs(ms); await eph.cover(jd - 3, jd + 3); const c = E.makeChart(eph, ms, lat, lon, SET); return { c, d: E.dayFacts(eph, c, tz * 3600)! }; }
/** "Li 5.5" and the like, for charts a book prints. What is not given is left out of the comparison. */
function drawn(asc: string, at: Partial<Record<Graha, string>>): Chart {
  const lon = (x: string) => { const [s, d] = x.split(" "); return sg(s) * 30 + (d ? Number(d) : 15); }, all: Record<string, string> = { ...at };
  if (at.Ra && !at.Ke) { const l = (lon(at.Ra) + 180) % 360; all.Ke = `${SIGNS[Math.floor(l / 30)]} ${l % 30}`; }
  const a = lon(asc), ascSign = Math.floor(a / 30), p = Object.fromEntries(GRAHAS.map((g) => { const l = lon(all[g] ?? "Ar 1"), sign = Math.floor(l / 30); return [g, { graha: g, lon: l, sign, deg: l % 30, house: houseFrom(sign, ascSign), retro: false }]; }));
  return { asc: a, ascSign, p, signs: Object.fromEntries(GRAHAS.map((g) => [g, (p[g] as any).sign])) } as unknown as Chart;
}
const dm = (d: number, m: number, s = 0) => d + m / 60 + s / 3600, seats = (t: J.KarakaTable) => t.seats.map((s) => `${s.id} ${s.grahas.join("/")}`).join(", ");
let charts: { c: Chart; d: any }[];
beforeAll(async () => { charts = []; for (const r of rows) charts.push(await chartOf(r.birth)); }, 60000);
const each = (f: (c: Chart, r: any, i: number) => string[]) => rows.flatMap((r, i) => f(charts[i].c, r, i).map((x) => `${i} ${x}`));
const idx = (gs: Graha[]) => gs.map((g) => GRAHAS.indexOf(g)).sort().join("/");

describe("against PyJHora 5.0.8.5", () => {
  test("moving significators: eight, seven, and seven with the father named", () => {
    const names: Record<string, J.RoleId> = { atma_karaka: "AK", amatya_karaka: "AmK", bhratri_karaka: "BK", maitri_karaka: "MK", pitri_karaka: "PiK", putra_karaka: "PK", jnaati_karaka: "GK", data_karaka: "DK" };
    expect(each((c, r) => ([["1", "eight"], ["2", "seven"], ["3", "seven-father"]] as [string, J.KarakaScheme][]).flatMap(([n, scheme]) => {
      const want: Record<string, string> = {}; for (const [g, list] of Object.entries(r.karakas[n])) for (const k of list as string[]) want[names[k]] = GRAHAS[+g];
      if (scheme === "seven-father") { expect(want.PK).toBe(want.MK); delete want.PK; }
      const got = Object.fromEntries(J.charaKarakaTable(c, { scheme }).seats.map((s) => [s.id, s.grahas.join("/")]));
      return Object.keys({ ...want, ...got }).filter((k) => want[k] !== got[k]).map((k) => `${scheme} ${k} ${got[k]} | ${want[k]}`);
    }))).toEqual([]);
  });
  test("fixed significators of father and mother", () => {
    expect(each((c, r) => { const s = J.sthiraKarakas(c, "parashara", { strength: "program", nodes: "gemini" }), got = [s[0], s[1]].map((x) => GRAHAS.indexOf(x.graha)).join(), want = r.sthira.slice(0, 2).join(); return got === want ? [] : [`${got} | ${want}`]; }))
      // Birth 8: the Sun and Venus stand alone together in Libra. PyJHora lets Venus count as its own host; BPHS 46.158-166 reaches Venus too, by degree, and that is what the default gives.
      .toEqual(["8 0,2 | 5,2"]);
    expect(J.sthiraKarakas(charts[8].c)[0]).toMatchObject({ relation: "father", graha: "Ve", by: "degree" });
  });
  test("planets that make and block argala on every house", () => {
    const strip = (x: string) => x.split("/").filter((g) => g && g !== "L").map(Number).sort().join("/");
    expect(each((c, r) => J.argalaTable(c, { reverse: "none", malefics: 99 }).houses.flatMap((h, i) => h.lines.flatMap((l) => {
      const k = [2, 4, 5, 11].indexOf(l.from), want = [strip(r.argala[0][i][k]), strip(r.argala[1][i][k])], got = [idx(l.planets), idx(l.obstructors)]; return got.join() === want.join() ? [] : [`house ${h.house} from ${l.from}: ${got} | ${want}`];
    })))).toEqual([]);
  });
  test("sight of signs", () => {
    const sorted = (x: number[]) => [...x].sort((a, b) => a - b).join();
    expect(each((c, r) => J.signSights(c).planets.flatMap((x, i) => { const got = [x.sees, x.houses, x.planets.map((g) => GRAHAS.indexOf(g))].map(sorted), want = [0, 1, 2].map((k) => sorted((r.sight[k][i] ?? []).map((n: number) => n + (k === 1 ? 1 : 0)))); return got.join("|") === want.join("|") ? [] : [`${x.graha} ${got.join("|")} <> ${want.join("|")}`]; }))).toEqual([]);
  });
  test("padas of the houses in D1, D9, D10 and D12, from the ascendant and from every planet", () => {
    expect(each((c, r) => [1, 9, 10, 12].flatMap((varga) => (["As", ...GRAHAS] as const).flatMap((from, b) => { const got = J.padaTable(c, { varga, from, strength: "program", nodes: "gemini" }).map((p) => p.sign).join(), want = r.padas[varga].bhava[b].join(); return got === want ? [] : [`D${varga} from ${from}: ${got} | ${want}`]; })))).toEqual([]);
  });
  test("padas of the planets", () => {
    expect(each((c, r) => [1, 9, 10, 12].flatMap((varga) => { const got = J.grahaPadas(c, { varga, strength: "program", nodes: "gemini" }).map((p) => p.sign).join(), want = r.padas[varga].graha.slice(1).map((x: number[]) => x[0]).join(); return got === want ? [] : [`D${varga}: ${got} | ${want}`]; }))).toEqual([]);
  });
});

describe("the standard nativity of Santhanam's BPHS", () => {
  const c = drawn("Sc 0.81", { Su: `Ta ${dm(7, 12, 18)}`, Mo: `Ar ${dm(27, 35, 46)}`, Ma: `Cn ${dm(6, 18, 46)}`, Me: `Ar ${dm(14, 54, 13)}`, Ju: `Cn ${dm(26, 7, 13)}`, Ve: `Ar ${dm(27, 17, 50)}`, Sa: `Ge ${dm(3, 9, 41)}`, Ra: `Cn ${dm(7, 37, 6)}` });
  test("eight karakas, as printed under 32.13-17", () => expect(seats(J.charaKarakaTable(c, { scheme: "eight" }))).toBe("AK Mo, AmK Ve, BK Ju, MK Ra, PiK Me, PK Su, GK Ma, DK Sa"));
  test("padas, as printed under 29.1-5: Pisces first; the 3rd, 5th and 11th in Scorpio; none in Sagittarius", () => {
    // His drawing counts Aquarius from Saturn. By the stronger lord of 29.7 it is Rahu, with Mars and Jupiter beside him, and the 4th house's pada moves from Libra to Sagittarius.
    const at = (o: J.PadaOptions, s: string) => J.padaTable(c, o).filter((p) => p.sign === sg(s)).map((p) => p.id), plain = { lords: "planets" } as const;
    expect([at(plain, "Pi")[0], ["A3", "A5", "A11"].filter((x) => !at(plain, "Sc").includes(x)), at(plain, "Sg")]).toEqual(["AL", [], []]); expect([at({}, "Pi")[0], at({}, "Sg")]).toEqual(["AL", ["A4"]]);
  });
  test("upapada by the kind of the rising sign takes the 2nd here", () => expect([J.upapada(c, "by-kind").house, J.upapada(c, "by-kind").sign, J.upapada(c).house]).toEqual([2, sg("Aq"), 12]));
  test("its notes on planets: the Sun in Capricorn has its pada in Pisces, without exceptions", () => expect(J.grahaPadas(drawn("Ar", { Su: "Cp 5" }), { exceptions: "none" })[0].sign).toBe(sg("Pi")));
});

describe("padas: what each school does when the image falls on the house or its 7th", () => {
  test("Santhanam's cases: the lord at home in Sagittarius gives Virgo, and the Sun in the 4th from Leo gives Scorpio", () => expect([J.padaSign(sg("Sg"), sg("Sg")), J.padaSign(sg("Le"), sg("Sc"))].map((x) => SIGNS[x.sign])).toEqual(["Vi", "Sc"]));
  // For a lord in the 7th his note says the 4th. The verse it explains (an image on the house itself goes to the 10th), Jaimini 1.1.30 and the padas printed for charts 26 and 114 of the Crux all say the 10th.
  test("lord in the 1st, 4th, 7th and 10th by the three rules", () => {
    const all = (r: J.PadaOptions["exceptions"]) => [1, 4, 7, 10].map((h) => J.padaSign(0, h - 1, r).sign + 1);
    expect([all("parashara"), all("jaimini"), all("none")]).toEqual([[10, 4, 10, 4], [1, 4, 10, 7], [1, 7, 1, 7]]);
  });
});

describe("chart 5 of P. V. R. Narasimha Rao's textbook", () => {
  const c = drawn("Sc", { Su: "Ta", Mo: "Ar", Ma: "Sc", Me: "Sg", Ju: "Vi", Ve: "Cp", Sa: "Sc", Ra: "Le" }), short = (x: string) => x.split(" ").filter((g) => g !== "-").sort().join();
  test("exercise 15: sight of signs", () => {
    const want: Record<string, string> = { Su: "Cn Li Cp; 9 12 3; Ve", Mo: "Le Sc Aq; 10 1 4; Ra Ma Sa Ke", Ma: "Cp Ar Cn; 3 6 9; Ve Mo", Me: "Pi Ge Vi; 5 8 11; Ju", Ju: "Sg Pi Ge; 2 5 8; Me", Ve: "Ta Le Sc; 7 10 1; Su Ra Ma Sa", Sa: "Cp Ar Cn; 3 6 9; Ve Mo", Ra: "Li Cp Ar; 12 3 6; Ve Mo", Ke: "Ar Cn Li; 6 9 12; Mo" };
    const got = J.signSights(c).planets; expect(got.flatMap((x) => { const a = [x.sees.map((s) => SIGNS[s]).join(" "), x.houses.join(" "), x.planets.join(" ")].map(short).join("; "), b = want[x.graha].split("; ").map(short).join("; "); return a === b ? [] : [`${x.graha} ${a} | ${b}`]; })).toEqual([]);
  });
  test("exercise 16: argala and its obstruction on twelve houses, counted backward from Ketu's sign", () => {
    // 2nd, 4th, 5th, 11th; 12th, 10th, 9th, 3rd
    const want = ["Me;Ke;-;Ju;-;Ra;-;Ve", "Ve;-;Mo;-;Ma Sa;Ju;Ra;Ke", "Ke;Mo;Su;Ma Sa;Me;-;Ju;-", "Ve;Ma Sa;-;Mo;-;Su;-;Me", "Mo;-;-;Ve;Ke;Me;Ma Sa;Su", "Su;-;Ra;Ke;-;Ve;Me;-", "-;Ra;Ju;-;Mo;Ke;Ve;-", "-;Ju;-;Mo;Su;-;Ke;Ra", "Ra;-;Ma Sa;Su;-;Mo;-;Ju", "Ju;Ma Sa;Me;-;-;Su;Mo;-", "-;Me;Ve;-;Ra;-;Su;Ma Sa", "Ma Sa;Ve;Ke;Ra;Ju;-;-;Me"];
    const t = J.argalaTable(c, { reverse: "ketu-sign" }).houses; expect(t[3].reversed).toBe(true);
    expect(t.flatMap((h, i) => { const by = (k: number) => h.lines.find((l) => l.from === k)!, got = [...[2, 4, 5, 11].map((k) => by(k).planets), ...[2, 4, 5, 11].map((k) => by(k).obstructors)].map((x) => short(x.join(" ") || "-")).join(";"), w = want[i].split(";").map(short).join(";"); return got === w ? [] : [`${i + 1} ${got} | ${w}`]; })).toEqual([]);
  });
});

describe("argala: who wins", () => {
  const on = (at: Partial<Record<Graha, string>>, o: J.ArgalaOptions = {}) => J.argalaOn(drawn("Ar", at), 0, o), rest = { Su: "Vi 1", Mo: "Vi 1", Ma: "Vi 1", Me: "Vi 1", Ju: "Vi 1", Ve: "Vi 1", Sa: "Vi 1", Ra: "Vi 1" } as const;
  test("Santhanam's example: Mars in the 4th against Saturn in the 10th, two in the 2nd against Venus in the 12th, Jupiter in the 11th against the Moon and Rahu", () => {
    const a = on({ Ma: "Cn 5", Su: "Ta 5", Me: "Ta 9", Ju: "Aq 5", Sa: "Cp 5", Ve: "Pi 5", Mo: "Ge 5", Ra: "Ge 9" }), l = (n: number) => a.lines.find((x) => x.from === n)!;
    expect([l(4), l(2), l(11)].map((x) => [x.planets.join(), x.obstructors.join()])).toEqual([["Ma", "Sa"], ["Su,Me", "Ve"], ["Ju", "Mo,Ra"]]);
    expect([l(2).stands, l(2).by, l(2).grade]).toEqual([true, "more planets", "medium"]);
  });
  test("from Rahu the 2nd is counted backward, so those two stand in its 2nd and Mars in its 12th (notes to 31.2-9)", () => {
    const a = J.argalaOn(drawn("Ar", { Ma: "Cn 5", Su: "Ta 5", Me: "Ta 9", Ju: "Aq 5", Sa: "Cp 5", Ve: "Pi 5", Mo: "Ge 5", Ra: "Ge 9" }), "Ra"), l = a.lines[0]; expect([a.reversed, l.planets, l.obstructors]).toEqual([true, ["Su", "Me"], ["Ma"]]);
  });
  test("three malefics in the 3rd make an argala and no longer block the 11th; two do not", () => {
    const three = on({ ...rest, Ma: "Ge 2", Sa: "Ge 3", Su: "Ge 4", Ju: "Aq 5" }), two = on({ ...rest, Ma: "Ge 2", Sa: "Ge 3", Ju: "Aq 5" }), l = (a: J.Argala) => a.lines.find((x) => x.from === 11)!;
    expect([three.third.argala, l(three).stands, l(three).obstructors.length, two.third.argala, l(two).stands]).toEqual([true, true, 0, false, false]);
  });
  test("a stronger planet carries it against greater numbers in Parashara, not in the textbook's rule", () => {
    const at = { ...rest, Su: "Le 20", Ju: "Cn 5", Sa: "Cp 3", Ma: "Ar 9" } as const, a = on(at).lines.find((x) => x.from === 4)!; expect([a.planets, a.obstructors, a.stands !== null]).toEqual([["Ju"], ["Sa"], true]);
    const few = { ...rest, Ju: "Cn 5", Sa: "Cp 3", Me: "Cp 4" } as const, p = on(few).lines.find((x) => x.from === 4)!, n = on(few, { win: "number" }).lines.find((x) => x.from === 4)!; expect(n.stands).toBe(false); expect(p.stands).toBe(p.by === "stronger planet");
  });
  test("quarters: the first is met by the fourth, the second by the third (31.10)", () => {
    const q = (a: string, b: string) => on({ ...rest, Ju: `Cn ${a}`, Sa: `Cp ${b}` }).lines.find((x) => x.from === 4)!.quarterMet; expect([q("3", "25"), q("3", "18"), q("10", "18"), q("10", "3"), q("29", "1")]).toEqual([true, false, true, false, true]);
  });
});

describe("Sanjay Rath's Crux of Vedic Astrology", () => {
  const akbar = drawn("Li 23.87", { Su: `Sc ${dm(23, 45)}`, Mo: `Ge ${dm(8, 51)}`, Ma: `Cp ${dm(23, 4)}`, Me: `Sg ${dm(10, 8)}`, Ju: `Li ${dm(5, 41)}`, Ve: `Li ${dm(28, 8)}`, Sa: `Li ${dm(27, 27)}`, Ra: `Aq ${dm(6, 59)}` }), HL = sg("Le") * 30 + 28.75, GL = 21.25;
  test("chart 114, Akbar: karakas with Rahu counted from the end of his sign, and four padas", () => {
    expect(seats(J.charaKarakaTable(akbar, { scheme: "eight" }))).toBe("AK Ve, AmK Sa, BK Su, MK Ma, PiK Ra, PK Me, GK Mo, DK Ju");
    const t = J.padaTable(akbar), at = (id: string) => SIGNS[t.find((p) => p.id === id)!.sign]; expect(["AL", "A5", "A7", "A10"].map(at)).toEqual(["Cn", "Ge", "Cn", "Ta"]);
  });
  test("chart 114: five clear yogadas and Mars, with the sevenths counted", () => {
    const y = J.yogadas(akbar, { hora: HL, ghati: GL }, { sevenths: true }), full = y.filter((x) => x.grade === "maha").map((x) => x.graha); expect(["Sa", "Ve", "Ju", "Ra", "Ke", "Ma"].filter((g) => !full.includes(g as Graha))).toEqual([]);
  });
  test("chart 114: lords of 1 and 5 together, Atmakaraka and Pitrukaraka facing, one planet each in 2nd and 4th", () => {
    const f = J.rajaFacts(akbar, { scheme: "eight", hora: HL, ghati: GL }), met = (id: string) => f.find((x) => x.id === id)!; expect(["l1-l5", "ak-pik", "equal-2-4"].map((id) => met(id).met)).toEqual([true, true, true]); expect([met("l1-l5").evidence.bond, met("ak-pik").evidence.bond]).toEqual(["together", "facing"]);
  });
  // Chart 117 is left out: the degrees printed with it are not those of the birth given. Chart number, birth, and the padas and karakas printed under it. Degrees agree with ours to a few minutes for all but the nodes.
  const printed: [number, number[], string, string][] = [
    [26, [1923, 5, 28, 16, 43, 16.42, 81, 5.5], "AL Cn, A2 Cp, HL Ar, GL Vi", "AK Sa, AmK Mo, BK Ju, MK Ve, PiK Me, PK Su, GK Ma, DK Ra"],
    [76, [1926, 12, 25, 5, 2, 26.22, 78.17, 5.5], "AL Vi, A7 Cn, UL Aq", "AK Me, AmK Ve, BK Ra, MK Mo, PiK Ma, PK Sa, GK Su, DK Ju"],
    [88, [1944, 5, 21, 20, 20, 13.65, 79.4, 5.5], "AL Aq, A8 Li, HL Cn", "AK Mo"],
    [98, [1931, 12, 11, 17, 49, 22.95, 78.2, 5.5], "AL Pi, A7 Aq", "AK Ju, DK Ma"],
    [110, [1942, 1, 17, 18, 30, 38.25, -85.77, -6], "AL Ar, A6 Li, A7 Ar, A10 Cp", ""],
    [112, [1933, 5, 14, 3, 30, 10.77, 76.7, 5.5], "AL Cp, A7 Sc, A10 Ar", "AK Su, AmK Mo, BK Sa, MK Ju, PiK Ra, PK Me, GK Ma, DK Ve"],
    [113, [1934, 1, 5, 10, 17, 28.67, 77.22, 5.5], "AL Sg, A10 Pi, HL Pi, GL Le", "AK Ve, AmK Ju, BK Sa, MK Su, PiK Ma, PK Me, GK Mo, DK Ra"],
    [118, [1973, 11, 1, 4, 5, 12.9, 74.85, 5.5], "AL Cp, A7 Sc, A10 Ar", "AK Ra, AmK Mo, BK Su, MK Sa, PiK Ju, PK Ma, GK Me, DK Ve"],
    [121, [1867, 11, 7, 20, 9, 52.25, 21, 1.4], "AL Ar, A10 Cp", "AK Mo, AmK Su, BK Me, MK Ra, PiK Ma, PK Ju, GK Ve, DK Sa"],
    [130, [1959, 7, 29, 14, 45, 18.97, 72.83, 5.5], "AL Aq, A10 Ge, UL Ge", "AK Ju, AmK Me, BK Ve, MK Ra, PiK Ma, PK Su, GK Sa, DK Mo"],
  ];
  test("ten nativities worked from the birth: padas, Hora and Ghati Lagna, karakas", async () => {
    const off: string[] = [];
    for (const [n, birth, padas, karakas] of printed) {
      const { c, d } = await chartOf(birth), t = J.padaTable(c), ls = lagnas(eph, c, d), k = seats(J.charaKarakaTable(c, { scheme: "eight" })).split(", ");
      const at = (id: string) => (id === "HL" || id === "GL" ? Math.floor(ls.find((x) => x.id === (id === "HL" ? "hora" : "ghati"))!.lon / 30) : t.find((p) => p.id === id)!.sign);
      for (const x of padas.split(", ")) { const [id, s] = x.split(" "); if (at(id) !== sg(s)) off.push(`${n} ${id} ${SIGNS[at(id)]} | ${s}`); }
      for (const x of karakas.split(", ").filter(Boolean)) if (!k.includes(x)) off.push(`${n} ${x}`);
    }
    // Chart 76 counts Scorpio from Mars, at home in Aries; BPHS 46.161 prefers Ketu, who has the Sun and Venus with him while Mars stands alone.
    expect(off).toEqual(["76 AL Cp | Vi"]);
  }, 60000);
});

describe("yogada, Brahma and Maheshwara in the books", () => {
  test("textbook chart 92: Venus owns Hora Lagna, holds Ghati Lagna and sees the ascendant by sign", () => {
    const v = J.yogadas(drawn("Pi", { Ve: "Sg" }), { hora: sg("Ta") * 30 + 5, ghati: sg("Sg") * 30 + 5 }).find((x) => x.graha === "Ve")!; expect(v.grade).toBe("maha"); expect([v.ties.base, v.ties.hora, v.ties.ghati]).toEqual([["sign sight"], ["owns"], ["in"]]);
  });
  test("Crux chart 20: the Sun, Moon and Jupiter with all three ascendants in Taurus", () => {
    const y = J.yogadas(drawn("Ta", { Su: "Ta", Mo: "Ta", Ju: "Cp" }), { hora: 40, ghati: 50 }); expect((["Su", "Mo", "Ju"] as Graha[]).map((g) => y.find((x) => x.graha === g)!.grade)).toEqual(["maha", "maha", "maha"]);
  });
  const mishra = drawn(`Cn ${dm(5, 48)}`, { Su: `Cp ${dm(11, 15)}`, Mo: `Ge ${dm(11, 30)}`, Ma: `Sc ${dm(14, 42)}`, Me: `Cp ${dm(15, 54)}`, Ju: `Le ${dm(6, 25)}`, Ve: `Aq ${dm(16, 25)}`, Sa: `Sc ${dm(7, 45)}`, Ra: `Sc ${dm(23, 20)}` });
  test("Mishra's example: Venus the soul's planet, Mercury Maheshwara and, by the rule of the 8th from the karaka, Brahma", () => {
    const all = J.jaiminiDeep(mishra); expect([all.karakas.seats[0].grahas, all.maheshwara.graha, J.brahmaOfKaraka(mishra).graha]).toEqual([["Ve"], "Me", "Me"]);
  });
});

describe("rules with no chart of their own", () => {
  test("a shared seat: both hold it, the rest move up, and the fixed significator takes the empty one (BPHS 32.17)", () => {
    const at = { Su: "Ar 28", Mo: "Ta 20.5", Ma: "Ge 20.5", Me: "Cn 15", Ju: "Le 12", Ve: "Vi 8", Sa: "Li 3", Ra: "Sc 4" } as const, c = drawn("Ar", at);
    expect(seats(J.charaKarakaTable(c))).toBe("AK Su, AmK Mo/Ma, BK Me, MK Ju, PK Ve, GK Sa, DK Ve"); expect(J.charaKarakaTable(c).seats[6].by).toBe("fixed");
    const next = J.charaKarakaTable(c, { gap: "next" }); expect(seats(next)).toBe("AK Su, AmK Mo/Ma, BK Ma, MK Me, PK Ju, GK Ve, DK Sa"); expect(next.seats[2].by).toBe("fixed");
  });
  test("on a tie Rahu is called in, and only then (BPHS 32.2)", () => {
    const at = { Su: "Ar 28", Mo: "Ta 20.5", Ma: "Ge 20.5", Me: "Cn 15", Ju: "Le 12", Ve: "Vi 8", Sa: "Li 3", Ra: "Sc 4" } as const, t = J.charaKarakaTable(drawn("Ar", at), { scheme: "on-tie" }); expect([t.rahu, seats(t)]).toEqual([true, "AK Su, AmK Ra, BK Mo/Ma, MK Me, PK Ju, GK Ve, DK Sa"]);
    expect(J.charaKarakaTable(drawn("Ar", { ...at, Ma: "Ge 21" }), { scheme: "on-tie" }).rahu).toBe(false);
  });
  test("Surya and Chandra padas start from the Sun and the Moon", () => { const c = charts[0].c; expect([J.padaTable(c, { from: "Su" })[0].of, J.padaTable(c, { from: "Mo" })[0].of]).toEqual([c.signs.Su, c.signs.Mo]); });
  test("padas and karakamsha agree with the engine's first tables", () => expect(charts.flatMap(({ c }, i) => { const a = J.padaTable(c).map((p) => p.sign).join(), b = E.arudhas(c).join(), k = J.karakamshaOf(c); return a === b && k.sign === E.karakamsa(c) ? [] : [i]; }))
    // jaiminiLord in dashas.ts has no "longer period" step (BPHS 46.165), puts company before exaltation (46.166) and reads Rahu's degrees forward, so Aquarius changes lord in these three.
    .toEqual([5, 6, 9]));
  test("special ascendants: the facts that need them say so without them", () => {
    const bare = J.rajaFacts(charts[0].c), not = bare.filter((x) => !x.applies); expect(not.map((x) => x.id).sort()).toEqual(["exalted-see-lagnas", "high-three-lagnas", "noon-midnight", "one-sees-their-parts", "one-sees-three", "one-sees-two"]); expect(not.filter((x) => x.met || !x.reason)).toEqual([]);
    const { c, d } = charts[0], ls = lagnas(eph, c, d), l = (id: string) => ls.find((x) => x.id === id)!.lon, full = J.rajaFacts(c, { bhava: l("bhava"), hora: l("hora"), ghati: l("ghati"), day: d }); expect(full.filter((x) => !x.applies)).toEqual([]); expect(new Set(full.map((x) => x.id)).size).toBe(full.length);
  });
  test("every fact is met by some sky and failed by some other", () => {
    let seed = 7; const roll = () => (seed = (seed * 48271) % 2147483647) / 2147483647, met: Record<string, number> = {}, missed: Record<string, number> = {}, day = { sunrise: 0, sunset: 0.5, nextSunrise: 1 } as any;
    for (let n = 0; n < 12000; n++) {
      const at = () => `${SIGNS[Math.floor(roll() * 12)]} ${roll() * 30}`, c = { ...drawn(at(), { Su: at(), Mo: at(), Ma: at(), Me: at(), Ju: at(), Ve: at(), Sa: at(), Ra: at() }), jdUT: roll() };
      for (const f of J.rajaFacts(c, { scheme: "eight", bhava: roll() * 360, hora: roll() * 360, ghati: roll() * 360, day })) { const t = f.met ? met : missed; t[f.id] = (t[f.id] ?? 0) + 1; }
    }
    const ids = [...new Set([...Object.keys(met), ...Object.keys(missed)])]; expect(ids.length).toBe(45); expect(ids.filter((x) => !missed[x])).toEqual([]); expect(ids.filter((x) => !met[x])).toEqual([]);
  });
  test("made-up charts that meet the rarer ones", () => {
    const met = (c: Chart, id: string, o: J.RajaOptions = {}) => J.rajaFacts(c, o).find((x) => x.id === id)!.met, far = { Su: "Ta 3", Mo: "Ta 4", Ma: "Ta 5", Me: "Ta 6", Ju: "Ta 7", Ve: "Ta 8", Sa: "Ta 9", Ra: "Ta 10" } as const;
    expect(met(drawn("Ar", { ...far, Ma: "Le 5", Su: "Ar 5" }), "l1-l5-exchange")).toBe(true);
    expect(met(drawn("Ar", { ...far, Ma: "Cp 5", Sa: "Ar 5" }), "l1-l10-exchange")).toBe(true);
    expect(met(drawn("Ar", { ...far, Su: "Ar 5" }), "high-three-lagnas", { hora: 5, ghati: 9 })).toBe(true);
    expect(met(drawn("Ar", { ...far, Ma: "Li 5", Mo: "Ar 3", Ve: "Cn 2" }), "al-crowned")).toBe(false);
    expect(met(drawn("Sc", { ...far, Mo: "Sc 5", Ma: "Ta 2" }), "fallen-sees-lagna", { sight: "either" })).toBe(false);
    expect(met(drawn("Le", { ...far, Ma: "Cn 5" }), "fallen-sees-lagna", { sight: "either" })).toBe(false);
    expect(met(drawn("Ar", { ...far, Mo: "Sc 5" }), "fallen-sees-lagna")).toBe(true);
  });
  test("plain data, the same twice, and nothing lost on the way through JSON", () => { const { c, d } = charts[4], o = { hora: 100, ghati: 200, bhava: 50, day: d }, a = J.jaiminiDeep(c, o); expect(JSON.parse(JSON.stringify(a))).toEqual(J.jaiminiDeep(c, o)); });
});

/** Made-up skies, the same ones each run. */
function skies(n: number, seed = 11) { const roll = () => (seed = (seed * 48271) % 2147483647) / 2147483647, at = () => `${SIGNS[Math.floor(roll() * 12)]} ${roll() * 30}`; return Array.from({ length: n }, () => ({ ...drawn(at(), { Su: at(), Mo: at(), Ma: at(), Me: at(), Ju: at(), Ve: at(), Sa: at(), Ra: at() }), jdUT: roll() })); }
const LORD: Graha[] = ["Ma", "Ve", "Me", "Mo", "Su", "Me", "Ve", "Ma", "Ju", "Sa", "Sa", "Ju"], SOFT = ["Mo", "Me", "Ju", "Ve"], on = (c: Chart, s: number) => GRAHAS.filter((g) => c.signs[g] === ((s % 12) + 12) % 12);
/** Births unlike the fixture's: before 1900, before sunrise, near midnight, far south and far north. */
const WIDE = [[1863, 1, 12, 6, 33, 22.57, 88.36, 5.89], [1879, 3, 14, 11, 30, 48.4, 10, 0.667], [1901, 6, 21, 2, 10, 64.15, -21.94, -1.46], [1950, 12, 21, 23, 50, -54.8, -68.3, -4], [2001, 9, 11, 4, 44, -41.29, 174.78, 12], [2099, 7, 4, 15, 15, -33.9, 18.4, 2]];

describe("counted again by hand on many skies", () => {
  const many = skies(400), real: Chart[] = [];
  beforeAll(async () => { for (const b of WIDE) real.push((await chartOf(b)).c); });
  const each = (f: (c: Chart) => string[]) => [...many, ...real].flatMap((c, i) => f(c).map((x) => `${i} ${x}`)).slice(0, 5);
  test("moving significators: all different, in falling order, and the first is furthest through its sign", () => {
    expect(each((c) => (["seven", "eight"] as const).flatMap((scheme) => {
      const gone = (g: Graha) => (g === "Ra" ? 30 - (c.p.Ra.lon % 30) : c.p[g].lon % 30), t = J.charaKarakaTable(c, { scheme }), got = t.seats.map((s) => s.grahas[0]), want = [...GRAHAS].slice(0, scheme === "eight" ? 8 : 7).sort((a, b) => gone(b) - gone(a));
      return t.tied.length || (got.join() === want.join() && new Set(got).size === want.length && t.seats.every((s) => s.by === "moving")) ? [] : [`${scheme} ${got} | ${want}`];
    }))).toEqual([]);
  });
  test("padas: walk from the house to its lord and as far again; on the house or its 7th, ten houses on (BPHS 29.1-5)", () => {
    expect(each((c) => J.padaTable(c).flatMap((p, i) => {
      const house = (c.ascSign + i) % 12, owners = house === 7 ? ["Ma", "Ke"] : house === 10 ? ["Sa", "Ra"] : [LORD[house]]; let steps = 0; while ((house + steps) % 12 !== c.signs[p.lord]) steps++;
      let at = (house + 2 * steps) % 12; const back = (at - house + 12) % 12, moved = back === 0 || back === 6; if (moved) at = (at + 9) % 12;
      const ok = p.of === house && owners.includes(p.lord) && p.count === steps + 1 && p.sign === at && (p.movedFrom !== null) === moved && p.sign !== house && p.sign !== (house + 6) % 12; return ok ? [] : [`${p.id} ${p.sign} | ${at}`];
    }))).toEqual([]);
  });
  test("argala: seen from the other side it is the obstruction, and the nodes count the other way round", () => {
    expect(each((c) => {
      const t = J.argalaTable(c, { malefics: 99 }), line = (s: number, from: number) => t.houses[(s - c.ascSign + 12) % 12].lines.find((l) => l.from === from)!, bad: string[] = [];
      // What stands in the 2nd from a sign stands in the 12th from the sign two further on; likewise 4th and 10th, 11th and 3rd, 5th and 9th.
      for (let s = 0; s < 12; s++) for (const [from, on2] of [[2, 2], [4, 6], [11, 8], [5, 8]]) if (line(s, from).planets.join() !== line((s + on2) % 12, from).obstructors.join()) bad.push(`mirror ${s} ${from}`);
      for (const g of GRAHAS) { const way = g === "Ra" || g === "Ke" ? -1 : 1, a = t.planets.find((x) => x.target === g)!; for (const [from, against] of [[2, 12], [4, 10], [11, 3], [5, 9]]) { const l = a.lines.find((x) => x.from === from)!; if (l.planets.join() !== on(c, c.signs[g] + way * (from - 1)).join() || l.obstructors.join() !== on(c, c.signs[g] + way * (against - 1)).join()) bad.push(`${g} ${from}`); } }
      for (const a of [...t.houses, ...t.planets]) for (const l of a.lines) {
        const n = l.planets.length, m = l.obstructors.length; if (l.against !== 14 - l.from && !(l.from === 11 && l.against === 3) && !(l.from === 5 && l.against === 9)) bad.push("pair");
        if ((l.stands === null) !== (n === 0) || (n > 0 && m === 0 && !l.stands) || (n > m && !l.stands) || (l.stands && n <= m && l.by !== "stronger planet")) bad.push(`win ${n} ${m} ${l.stands}`);
      }
      return bad;
    })).toEqual([]);
  });
  test("sight of signs: each sees three, is seen by the three it sees, never itself or the sign beside it", () => {
    expect(each((c) => J.signSights(c).signs.flatMap((x, s) => { const all = J.signSights(c).signs, far = x.sees.map((t) => (t - s + 12) % 12).sort((a, b) => a - b).join(), want = [["4,7,10"], ["2,5,8"], ["3,6,9"]][s % 3][0]; return far === want && x.sees.every((t) => all[t].sees.includes(s)) && x.sees[0] === x.facing && x.facing === (s + [7, 5, 6][s % 3]) % 12 ? [] : [`${s} ${far}`]; }))).toEqual([]);
  });
  test("raja yogas of BPHS 39-40, each asked a second time from the verse", () => {
    const sees = (a: number, b: number) => ([[4, 7, 10], [2, 5, 8], [3, 6, 9]][a % 3]).includes((b - a + 12) % 12), low: Partial<Record<Graha, number>> = { Su: 6, Mo: 7, Ma: 3, Me: 11, Ju: 9, Ve: 5, Sa: 0, Ra: 7, Ke: 1 }, day = { sunrise: 0, sunset: 0.5, nextSunrise: 1 } as any, count: Record<string, number> = {};
    const wrong = each((c) => {
      const f = J.rajaFacts(c, { day }), H = (g: Graha) => ((c.signs[g] - c.ascSign + 12) % 12) + 1, lord = (h: number) => LORD[(c.ascSign + h - 1) % 12], ord = GRAHAS.slice(0, 7).sort((a, b) => (c.p[b].lon % 30) - (c.p[a].lon % 30)), [AK, AmK] = ord, PK = ord[4], sign = (g: Graha) => c.signs[g], from = (s: number, h: number) => on(c, s + h - 1), soft = (gs: Graha[], not?: Graha) => gs.filter((g) => SOFT.includes(g) && g !== not), harsh = (gs: Graha[]) => gs.filter((g) => !SOFT.includes(g));
      const pada = (h: number) => J.padaTable(c)[h - 1].sign, AL = pada(1), part = Math.floor((c.p[AK].lon * 9) / 30) % 12, meets = (a: Graha, b: Graha) => sign(a) === sign(b) || sees(sign(a), sign(b)), rise = c.ascSign, l1 = lord(1), l5 = lord(5), l9 = lord(9), l10 = lord(10);
      const bond = (a: Graha, b: Graha) => a !== b && (meets(a, b) || ([LORD[sign(a)], ...(sign(a) === 7 ? ["Ke"] : sign(a) === 10 ? ["Ra"] : [])].includes(b) && [LORD[sign(b)], ...(sign(b) === 7 ? ["Ke"] : sign(b) === 10 ? ["Ra"] : [])].includes(a)));
      const fallen = GRAHAS.filter((g) => sign(g) === low[g] && sees(sign(g), rise)), moon = (sign("Mo") - sign("Ve") + 12) % 12, after = [0.25, 0.75].map((x) => (c.jdUT! - x) * 60);
      const want: Record<string, boolean> = {
        "ak-pk": bond(AK, PK), "l1-l5": bond(l1, l5), "l1-l5-exchange": l1 !== l5 && LORD[sign(l1)] === l5 && LORD[sign(l5)] === l1, "l1-l10-exchange": l1 !== l10 && LORD[sign(l1)] === l10 && LORD[sign(l10)] === l1,
        "l1-ak": [l1, AK].every((g) => [1, 5, 7].includes(H(g)) && SOFT.some((x) => x !== g && meets(x as Graha, g))), "benefics-245-ak": [2, 4, 5].every((h) => soft(from(sign(AK), h)).length > 0), "benefics-245-l1": [2, 4, 5].every((h) => soft(from(sign(l1), h)).length > 0), "malefics-36-ak": [3, 6].every((h) => harsh(from(sign(AK), h)).length > 0),
        "malefics-36": [sign(AK), AL, rise].some((s) => [3, 6].every((h) => harsh(from(s, h)).length > 0)), "venus-royal": [part, part + 4, rise, AL].some((s) => s % 12 === sign("Ve")) && (meets("Ju", "Ve") || meets("Mo", "Ve")), "ak-benefic-sign": SOFT.includes(LORD[sign(AK)]) || SOFT.includes(LORD[part]),
        "benefics-karakamsha-angles": [1, 4, 7, 10].every((h) => soft(from(part, h)).length > 0), "al-a7-friendly": [0, 3, 6, 9, 4, 8, 2, 10].includes((pada(7) - AL + 12) % 12), "al-a7-hostile": [1, 11, 5, 7].includes((pada(7) - AL + 12) % 12), "al-benefic-moon-jupiter": SOFT.includes(LORD[AL]) && sign("Mo") === AL && sign("Ju") === (AL + 1) % 12,
        "fallen-sees-lagna": fallen.some((g) => [3, 6, 8, 11].includes(H(g)) || [6, 8, 12].some((h) => lord(h) === g)), "moon-venus": moon === 2 || moon === 10 || sees(sign("Mo"), sign("Ve")), "noon-midnight": after.some((x) => x >= 0 && x <= 2.5), "amk-trine": [1, 5, 9].includes(H(AmK)), "ak-amk-angle-trine": [AK, AmK].some((g) => [1, 4, 7, 10, 5, 9].includes(H(g))),
        "amk-ak-host": sign(AmK) === sign(LORD[sign(AK)]), "l10-amk": [AmK, LORD[sign(AmK)]].some((g) => g === l10 || meets(g, l10)), "moon-lord-ak": LORD[sign("Mo")] === AK && H(AK) === 1 && soft(on(c, rise), AK).length > 0, "ak-5-7-9-10": [5, 7, 9, 10].includes(H(AK)) && soft(on(c, sign(AK)), AK).length > 0, "a9-lagna": pada(9) === rise || H(AK) === 9,
        "l11-home": sign(lord(11)) === (rise + 10) % 12 && !harsh(GRAHAS).some((g) => g !== lord(11) && sees(sign(g), (rise + 10) % 12)) && soft(on(c, sign(AK)), AK).length > 0, "venus-moon-4-karakamsha": sign("Ve") === (part + 3) % 12 && sign("Mo") === (part + 3) % 12, "with-l5": [l1, AK].some((g) => g !== l5 && sign(g) === sign(l5) && [1, 4, 7, 10, 5, 9].includes(H(g))),
        "venus-11-al": [2, 4, 10, 11].some((h) => sees(sign(lord(h)), rise)) && sees(sign("Ve"), (AL + 10) % 12) && soft(on(c, AL)).length > 0,
      };
      for (const [k, v] of Object.entries(want)) if (v) count[k] = (count[k] ?? 0) + 1;
      return Object.entries(want).filter(([k, v]) => f.find((x) => x.id === k)!.met !== v).map(([k, v]) => `${k} ${v}`);
    });
    expect(wrong).toEqual([]); expect(Object.keys(count).length).toBeGreaterThan(22);
  });
});

test("fixed significators by the sutras (1.1.19-23): Jupiter for husband and children, Venus for the wife and her people; BPHS 32.18-21 has Venus, Saturn and Ketu there", () => {
  const c = skies(1)[0], of = (s: "parashara" | "jaimini") => J.sthiraKarakas(c, s), who = (s: "parashara" | "jaimini", r: string) => of(s).filter((x) => x.relation.includes(r)).map((x) => x.graha).join();
  expect(["husband", "children", "wife"].map((r) => who("jaimini", r))).toEqual(["Ju", "Ju", "Ve"]); expect(["husband", "sons", "wife"].map((r) => who("parashara", r))).toEqual(["Ve", "Sa", "Ke"]);
  for (const s of ["parashara", "jaimini"] as const) { expect(of(s)[0].of).toEqual(["Su", "Ve"]); expect(of(s)[1].of).toEqual(["Mo", "Ma"]); expect(of(s).slice(0, 2).every((x) => x.of.includes(x.graha))).toBe(true); }
});
