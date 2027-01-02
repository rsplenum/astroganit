/** The janma-patrika with no English in it: charts, tables and periods under the names the old books give them, in the letters of the client, and the books' own verses for what they mean.
 *  No sentence here was written by a machine. A term comes from packages/words/patra.ts, where its verse is noted; a verse from the library; a figure from the engine. */
import { aspectsSign, charaKarakas, doshas, GRAHAS, karanaName, LORDS, norm360, running, subPeriods, vimshottari, type Graha } from "@astroganit/engine";
import { STAR_TABLE } from "@astroganit/engine/deep/points.ts";
import { TITLES, write, YOGAS } from "../../words/patra.ts";
import { cut } from "../../words/cut.ts";
import { divisionChart } from "../../engine/src/deep/divisions.ts";
import { bhavaBala, drishtiTable, shadbalaLedger, TARAS, vimsopakaTable } from "../../engine/src/deep/strength.ts";
import { binduSet, GIVERS } from "../../engine/src/deep/bindus.ts";
import { planetSystem, type Span } from "../../engine/src/deep/periods.ts";
import { signSystem } from "../../engine/src/deep/sign-periods.ts";
import { saturnLife, stays, transitAt } from "../../engine/src/deep/transit.ts";
import { tajikaYear } from "../../engine/src/deep/tajika.ts";
import { bookOf, everyRule, type BookRule } from "../../engine/src/books/index.ts";
import { unsaid } from "../../engine/src/books/marks.ts";
import { drawing, type Ctx, type Part } from "./part.ts";
import { dayLine } from "./parts/glance.ts";
import { GANA, KARANA_EN, patrika, YONI } from "./parts/patrika.ts";
import { ROWS } from "./parts/strength.ts";
import { spoken, type Line } from "./said.ts";

const SIXTEEN = [1, 2, 3, 4, 7, 9, 10, 12, 16, 20, 24, 27, 30, 40, 45, 60], Y = 365.25 * 864e5, RITU = ["Vasanta", "Grishma", "Varsha", "Sharad", "Hemanta", "Shishira"], NADI: Record<string, string> = { Adi: "आद्य", Madhya: "मध्य", Antya: "अन्त्य" }, KAR = ["Atma", "Amatya", "Bhratru", "Matru", "Putra", "Gnati", "Dara"];
const MONTHS = ["Chaitra", "Vaishakha", "Jyeshtha", "Ashadha", "Shravana", "Bhadrapada", "Ashwina", "Kartika", "Margashirsha", "Pausha", "Magha", "Phalguna"];
const make = (id: string, key: string, data: Part["data"]): Part => ({ id, title: "", sa: key, lead: "", data });
/** Words of the edition: the language's own lists, and a Sanskrit word carried into its letters. */
const P = (x: Ctx) => x.L.patra!, W = (x: Ctx, s: string, thing = false) => write(s, x.L.lang, thing);
const h = (x: Ctx, sign: number) => norm360((sign - x.c.ascSign) * 30) / 30 + 1, here = (x: Ctx, a: number, z: number) => x.pick.now >= a && x.pick.now < z, age = (x: Ctx, ms: number) => String(Math.floor(Math.max(0, x.age(ms)))), short = (x: Ctx, i: number) => cut(x.L.rashi[i]);

const kundali = make("pt-kundli", "chart", (x) => {
  const { c, L } = x, w = P(x), T = w.T, d = dayLine(x), p = d.p, l = d.limbs, star = STAR_TABLE[c.p.Mo.nak], kar = Object.fromEntries(charaKarakas(c).map((k, i) => [k.graha, T[KAR[i]]])), month = (m: string) => w.lunarMonths[MONTHS.indexOf(m)], run = running(vimshottari(c), Math.max(x.pick.now, c.ms), 5);
  const navSigns = Object.fromEntries(GRAHAS.map((g) => [g, c.p[g].navamsa])), nak = Math.floor(c.asc / (40 / 3)), quarter = Math.floor((c.asc % (40 / 3)) / (10 / 3)) + 1, ayan = x.s.ayanamsa in T ? `${T[x.s.ayanamsa]}, ` : "";
  return {
    rasi: drawing(c.ascSign, c.signs, c), moon: drawing(c.signs.Mo, c.signs), navamsa: drawing(Math.floor((c.asc * 9) / 30) % 12, navSigns),
    birth: [[T.born, `${w.weekdays[x.day?.weekday ?? p.weekday]}, ${x.date(c.ms)}`], [T.bornTime, x.time(c.ms, !!x.who.second)], [T.bornPlace, x.who.place], ["", `${Math.abs(x.who.lat).toFixed(3)}° ${x.who.lat < 0 ? T.south : T.north}, ${Math.abs(x.who.lon).toFixed(3)}° ${x.who.lon < 0 ? T.west : T.east}`], [T.ayanamsa, ayan + x.deg(c.ayan)], ...(x.sunless ? [] : [[T.sunrise, x.time(p.sunrise)], [T.sunset, x.time(p.sunset)]]),
      [T.gana, W(x, GANA[star.gana!][0])], [T.yoni, W(x, YONI[star.yoni!.animal])], [T.nadi, W(x, NADI[star.nadi!] ?? "")]],
    almanac: [[`${T.vikram} ${T.samvat}`, String(p.vikram)], [T.shaka, String(p.shaka)], [T.season, w.ritus[Math.max(0, RITU.indexOf(p.ritu.split(" ")[0]))]], [T.month, `${p.month.extra ? T.extra + " " : ""}${month(p.month.amanta)}${p.month.purnimanta !== p.month.amanta ? ` (${month(p.month.purnimanta)})` : ""}`], [T.paksha, w.pakshas[l.tithi < 15 ? 0 : 1]], [T.tithi, w.tithis[l.tithi === 29 ? 15 : l.tithi % 15]], [T.nakshatra, `${L.nak[c.p.Mo.nak]}, ${T.pada} ${c.p.Mo.pada}`], [T.yoga, w.yogas[l.yoga]], [T.karana, w.karanas[KARANA_EN.indexOf(karanaName(l.karana))] ?? ""], [T.rashi, `${L.rashi[c.p.Mo.sign]}, ${T.lord} ${L.graha[LORDS[c.p.Mo.sign]]}`]],
    heads: [T.graha, T.rashi, T.amsha, T.nakshatra, T.pada, T.lord, T.bhava, T.state, T.karaka, ""],
    rows: [[T.lagna, L.rashi[c.ascSign], x.deg(c.asc % 30), L.nak[nak], String(quarter), L.graha[(["Ke", "Ve", "Su", "Mo", "Ma", "Ra", "Ju", "Sa", "Me"] as Graha[])[nak % 9]], "1", "", "", ""], ...GRAHAS.map((g) => { const q = c.p[g]; return [L.graha[g], L.rashi[q.sign], x.deg(q.deg), L.nak[q.nak], String(q.pada), L.graha[q.nakLord], String(q.house), T[q.dignity] ?? "", kar[g] ?? "", [q.retro && g !== "Ra" && g !== "Ke" ? T.retro : "", q.combust ? T.combust : "", q.vargottama ? T.vargottama : ""].filter(Boolean).join(", ")]; })],
    dasha: run.map((r, i) => [[T.maha, T.antar, T.pratyantar, T.sukshma, T.prana][i], L.graha[r.lord], x.date(r.start), x.date(r.end)]), dashaHeads: [T.vimshottari, T.lord, T.start, T.end],
  };
});

const vargas = make("pt-varga", "vargas", (x) => {
  const { c, L } = x, T = P(x).T, all = SIXTEEN.map((n) => divisionChart(c, n, { eph: x.eph })), vim = vimsopakaTable(c) as unknown as Record<Graha, Record<string, { points: number }>>, SETS = ["shadvarga", "saptavarga", "dashavarga", "shodashavarga"];
  return { cards: all.map((d) => ({ name: T["D" + d.n], chart: { asc: d.ascSign, signs: d.signs } })), heads: [T.graha, ...SIXTEEN.map((n) => T["D" + n])], asc: [T.lagna, ...all.map((d) => short(x, d.ascSign))], grid: GRAHAS.map((g) => ({ name: L.graha[g], cells: all.map((d) => { const p = d.points.find((q) => q.id === g)!; return [short(x, p.sign), p.dignity, d.n > 1 && p.vargottama]; }) })), worthName: T.vimsopaka, worthHeads: [T.graha, ...SETS.map((k) => T[k])], worth: GRAHAS.filter((g) => vim[g]).map((g) => [L.graha[g], ...SETS.map((k) => vim[g][k].points.toFixed(1))]), key: [[T.exalted, "exalted"], [T.own, "own"], [T.vargottama, "varg"], [T.debilitated, "debilitated"]] };
});

const bhavas = make("pt-bhava", "houses", (x) => {
  const { c, L } = x, T = P(x).T, mid = c.bhavaMiddles, led = x.day ? shadbalaLedger(c, x.day) : null, power = led && x.day ? bhavaBala(c, x.day, led) : null, place = (lon: number) => `${short(x, Math.floor(lon / 30))} ${x.deg(lon % 30, false)}`, join = (i: number) => norm360(mid[i] + norm360(mid[(i + 1) % 12] - mid[i]) / 2), seers = [...TARAS] as Graha[];
  const byBhava = Object.fromEntries(GRAHAS.map((g) => [g, (c.ascSign + c.p[g].bhava - 1) % 12]));
  return {
    chart: { asc: c.ascSign, signs: byBhava }, name: `${T.bhava} ${T.chart}`, most: power ? Math.max(...power.map((b) => b.rupas)) * 1.02 : 1,
    heads: [T.bhava, "", T.rashi, T.middle, T.junction, T.lord, T.graha, T.sight, T.bala],
    rows: mid.map((m, i) => { const s = (c.ascSign + i) % 12, lord = LORDS[s]; return { n: i + 1, name: T["b" + (i + 1)], sign: L.rashi[s], mid: place(m), end: place(join(i)), lord: `${L.graha[lord]} ${c.p[lord].house}`, in: GRAHAS.filter((g) => c.p[g].house === i + 1).map((g) => L.graha[g]).join(", "), sight: GRAHAS.filter((g) => c.p[g].house !== i + 1 && aspectsSign(c, g, s)).map((g) => L.graha[g]).join(", "), power: power ? +power[i].rupas.toFixed(2) : null, rank: power ? power[i].rank : 0 }; }),
    sightName: `${T.graha} ${T.sight}`, sightHeads: [`${T.seen} / ${T.seer}`, ...seers.map((g) => L.graha[g])], sight: sightRows(x, seers),
  };
});
/** Who looks at whom and how fully, in sixtieths. */
function sightRows(x: Ctx, seers: Graha[]) { const t = drishtiTable(x.c).planets; return GRAHAS.map((to) => [x.L.graha[to], ...seers.map((from) => (from === to ? "" : String(Math.round(t[from][to]))))]); }

const bala = make("pt-bala", "strength", (x) => {
  if (!x.day) return { none: true };
  const { c, L } = x, T = P(x).T, led = shadbalaLedger(c, x.day), q = led.planets, n1 = (v: number) => v.toFixed(1);
  return {
    bars: led.order.map((g) => ({ id: g, name: L.graha[g], ratio: +q[g].ratio.toFixed(3), rupas: q[g].rupas.toFixed(2), need: (q[g].required / 60).toFixed(1) })), most: Math.max(1.5, q[led.order[0]].ratio) * 1.02, barHeads: [T.rupa, T.need],
    heads: ["", ...TARAS.map((g) => L.graha[g])], rows: ROWS.map(([, key, f, sum]) => ({ name: T[key] ?? "", sum: !!sum, cells: TARAS.map((g) => n1(f(q[g]))) })),
    foot: [[T.sum, ...TARAS.map((g) => n1(q[g].total))], [T.rupa, ...TARAS.map((g) => q[g].rupas.toFixed(2))], [T.need, ...TARAS.map((g) => (q[g].required / 60).toFixed(1))], [T.ishta, ...TARAS.map((g) => n1(q[g].ishta.sripati.ishta))], [T.kashta, ...TARAS.map((g) => n1(q[g].ishta.sripati.kashta))]],
  };
});

const bindu = make("pt-bindu", "bindus", (x) => {
  const { c, L } = x, T = P(x).T, set = binduSet(c), name = (g: string) => (g === "As" ? T.lagna : L.graha[g as Graha]), signs = L.rashi.map(cut), own = GIVERS.filter((g) => g !== "As");
  return {
    chart: { asc: c.ascSign, signs: c.signs, extra: Object.fromEntries(set.sarva.map((v, i) => [i, [String(v)]])) }, chartName: T.sarva, signs, sum: T.sum, graha: T.graha,
    rows: GIVERS.map((g) => ({ name: name(g), points: set.rows[g].points, total: set.rows[g].total, at: g === "As" ? c.ascSign : c.signs[g] })), sarva: set.sarva, whole: set.sarva.reduce((a, b) => a + b, 0),
    leftName: `${T.trine}, ${T.pair}`, left: own.map((g) => ({ name: name(g), points: set.rows[g].reduced, total: set.rows[g].left })), pindaHeads: [T.graha, T.rashiPinda, T.grahaPinda, T.pinda], pinda: own.map((g) => [name(g), set.rows[g].pinda.rasi, set.rows[g].pinda.graha, set.rows[g].pinda.sum]),
    each: [...GIVERS.map((g) => ({ name: name(g), points: set.rows[g].points })), { name: T.sarva, points: set.sarva }].map((q) => ({ name: q.name, chart: { asc: c.ascSign, signs: {}, big: true, extra: Object.fromEntries(q.points.map((v, i) => [i, [String(v)]])) } })),
  };
});

const dasha = make("pt-dasha", "vimshottari", (x) => {
  const { c, L } = x, T = P(x).T, maha = vimshottari(c).filter((m) => m.end > c.ms).slice(0, 9), at = Math.max(0, maha.findIndex((m) => here(x, m.start, m.end))), now = subPeriods(maha[at]), k = Math.max(0, now.findIndex((a) => here(x, a.start, a.end)));
  const next = [...now.slice(k), ...(maha[at + 1] ? subPeriods(maha[at + 1]) : [])].slice(0, 9).map((a, i) => ({ maha: L.graha[i < now.length - k ? maha[at].lord : maha[at + 1].lord], name: L.graha[a.lord], g: a.lord, from: x.date(a.start), to: x.date(a.end), on: here(x, a.start, a.end), subs: subPeriods(a).map((p) => [L.graha[p.lord], x.date(p.end), here(x, p.start, p.end)]) }));
  const ctx = { eph: x.eph, day: x.day }, line = (list: { start: number; end: number; n: string; g: string; by: string }[]) => list.filter((p) => p.end > c.ms && x.age(p.start) < 100).slice(0, 26).map((p) => ({ n: p.n, by: p.by, g: p.g, from: x.date(Math.max(p.start, c.ms)), to: x.date(p.end), age: age(x, p.start), on: here(x, p.start, p.end) }));
  const star = (id: string, n: (s: Span) => string) => line(planetSystem(id).periods(c, ctx).map((s) => ({ ...s, n: n(s), g: (s.graha ?? s.lord) as string, by: s.graha ? L.graha[s.graha] : "" }))), eight = planetSystem("ashtottari");
  return {
    maha: maha.map((m) => ({ name: L.graha[m.lord], g: m.lord, from: x.date(Math.max(m.start, c.ms)), to: x.date(m.end), a: age(x, m.start), z: age(x, m.end), on: here(x, m.start, m.end), subs: subPeriods(m).map((a) => [L.graha[a.lord], x.date(a.end), here(x, a.start, a.end), a.end < c.ms]) })), next,
    heads: { maha: T.maha, antar: T.antar, pratyantar: T.pratyantar, end: T.end, start: T.start, age: T.age },
    more: [{ name: `${T.yogini} ${T.dasha}`, list: star("yogini", (s) => T[s.lord] ?? s.lord) }, ...(eight.applies(c, ctx).applies !== false ? [{ name: `${T.ashtottari} ${T.dasha}`, list: star("ashtottari", (s) => L.graha[s.lord as Graha]) }] : []), { name: T.chara, list: line(signSystem("chara").periods(c).map((s) => ({ start: s.start, end: s.end, n: L.rashi[s.sign], g: LORDS[s.sign], by: L.graha[LORDS[s.sign]] }))) }],
  };
});

const gochara = make("pt-gochara", "transit", async (x) => {
  const { c, L, eph } = x, T = P(x).T, now = x.pick.now, t = await transitAt(eph, c, now), sat = (await saturnLife(eph, c, { from: c.ms, to: c.ms + 100 * Y })).filter((s) => s.kind === "sade-sati");
  return {
    on: x.date(now), sky: { asc: c.ascSign, signs: Object.fromEntries(t.rows.map((r) => [r.graha, r.sign])), retro: Object.fromEntries(t.rows.map((r) => [r.graha, r.retro && !["Ra", "Ke"].includes(r.graha)])), deg: Object.fromEntries(t.rows.map((r) => [r.graha, Math.floor(r.lon % 30)])) },
    heads: [T.graha, T.rashi, T.amsha, T.nakshatra, T.moon, T.lagna, T.bindus, T.end], rows: t.rows.map((r) => [L.graha[r.graha], L.rashi[r.sign], x.deg(r.lon % 30, false), L.nak[r.star], String(r.from.moon), String(r.from.asc), r.points === null ? "" : String(r.points), x.date(r.leaves)]),
    satName: T.sadeSati, satHeads: [T.rashi, T.enter, T.end], sat: sat.map((s) => ({ from: x.my(s.start), to: x.my(s.end), a: age(x, s.start), z: age(x, s.end), on: here(x, s.start, s.end), parts: s.passes.map((p) => [L.rashi[p.sign], x.date(p.start), x.date(p.end), here(x, p.start, p.end)]) })), age: T.age,
    walk: await Promise.all((["Sa", "Ju", "Ra"] as Graha[]).map(async (g) => ({ name: L.graha[g], list: (await stays(eph, c, g, now - (g === "Ju" ? 1.2 : 2.6) * Y, now + (g === "Ju" ? 7 : 13) * Y)).filter((s) => s.end > now && s.end - s.start > 20 * 864e5).slice(0, 8).map((s) => [L.rashi[s.sign], x.date(s.start), x.date(s.end), String(h(x, s.sign)), here(x, s.start, s.end)]) }))), walkHeads: [T.rashi, T.enter, T.end, T.bhava],
  };
});

const varsha = make("pt-varsha", "year", async (x) => {
  const { c, L } = x, T = P(x).T, old = Math.floor(x.age(x.pick.now)); if (old < 0) return { none: true };
  const run = (a: number) => tajikaYear(x.eph, c, a), t0 = await run(old), t = x.pick.now < t0.year.start ? await run(old - 1) : x.pick.now >= t0.year.end ? await run(old + 1) : t0, y = t.year, k = y.chart, md = t.periods.find((p) => p.id === "mudda"), next = await Promise.all([1, 2, 3, 4].map((i) => run(y.age + i)));
  const year = (q: typeof t) => [String(q.year.age + 1), `${x.date(q.year.start)}, ${x.time(q.year.start)}`, L.rashi[q.year.chart.ascSign], L.graha[q.lord.lord], `${L.rashi[q.year.muntha.sign]} ${q.year.muntha.house}`];
  return {
    chart: drawing(k.ascSign, k.signs, k), birth: drawing(c.ascSign, c.signs, c), names: [`${T.year} ${y.age + 1}`, `${T.D1} ${T.chart}`],
    facts: [[T.enter, `${x.date(y.start)}, ${x.time(y.start)}`], [T.end, x.date(y.end)], [T.lagna, L.rashi[k.ascSign]], [T.yearlord, `${L.graha[t.lord.lord]}, ${T.bhava} ${k.p[t.lord.lord].house}`], [T.muntha, `${L.rashi[y.muntha.sign]}, ${T.bhava} ${y.muntha.house}`], [`${T.muntha} ${T.lord}`, L.graha[y.muntha.lord]]],
    heads: [T.graha, T.rashi, T.amsha, T.nakshatra, T.bhava, ""], rows: GRAHAS.map((g) => { const q = k.p[g]; return [L.graha[g], L.rashi[q.sign], x.deg(q.deg, false), L.nak[q.nak], String(q.house), [q.retro && g !== "Ra" && g !== "Ke" ? T.retro : "", q.combust ? T.combust : ""].filter(Boolean).join(", ")]; }),
    mudda: T.mudda, mdHeads: [T.lord, T.start, T.end], md: (md?.periods ?? []).map((p) => [L.graha[p.lord as Graha] ?? T.lagna, x.date(p.start), x.date(p.end), here(x, p.start, p.end)]), nextHeads: [T.years, T.enter, T.lagna, T.yearlord, T.muntha], next: [t, ...next].map(year),
  };
});

/** A verse is printed for the client when what holds here is good and nothing else in the same verse is hard, or speaks of death, illness or disgrace: he may read all of it. The rest are given to the astrologer by number, the hard ones in red. */
let closed: Promise<Set<string>> | null = null;
let barred: Promise<Set<string>> | null = null;
/** Verses whose lines are said to nobody, even when the astrologer has asked for the grave ones. */
const never = () => (barred ??= everyRule().then((all) => new Set(all.filter(unsaid).map(spot))));
const shut = () => (closed ??= everyRule().then((all) => new Set(all.filter((r) => r.grave || r.tone === "hard" || (r.topics.length && r.topics.every((t) => t === "longevity"))).map(spot))));
const spot = (r: BookRule) => `${bookOf(r)} ${r.at}`;
async function verse(x: Ctx, r: BookRule): Promise<string | null> {
  if ((await (x.pick.grave ? never() : shut())).has(spot(r))) return null;
  const b = await x.lib(bookOf(r)), cutAt = r.at.lastIndexOf("."), hit = b?.chapters.find((c) => String(c.n) === r.at.slice(0, cutAt))?.verses.find((q) => q.n === r.at.slice(cutAt + 1));
  return hit?.sa ? x.L.verse(hit.sa.trim().replace(/[।॥\s]+$/, "")) + " ॥" : null;
}
const at = (x: Ctx, r: BookRule) => { const t = TITLES[bookOf(r)]; return t ? `${W(x, t)} ${r.at}` : ""; };

const yogas = make("pt-yoga", "yogas", async (x) => {
  const s = await spoken(x), T = P(x).T, found = s.lines.filter((l) => l.rule.kind === "yoga" && l.rule.name && YOGAS[l.rule.name]), groups = new Map<string, Line[]>();
  for (const l of found) { const k = YOGAS[l.rule.name!]; groups.set(k, [...(groups.get(k) ?? []), l]); }
  const list = [];
  for (const [name, g] of [...groups].sort((a, b) => Math.max(...a[1].map((l) => l.rare ?? 1)) - Math.max(...b[1].map((l) => l.rare ?? 1)))) {
    const hard = g.every((l) => l.rule.tone === "hard"), verses = new Map<string, string>();
    for (const l of g) if (l.rule.tone === "good" || x.pick.grave) { const v = await verse(x, l.rule); if (v && !verses.has(v) && verses.size < 2) verses.set(v, at(x, l.rule)); }
    list.push({ name: W(x, name), hard, by: [...new Set(g.flatMap((l) => l.by))].map((q) => x.L.graha[q]).join(", "), verses: [...verses], where: [...new Set(g.map((l) => at(x, l.rule)).filter((w) => w && ![...verses.values()].includes(w)))] });
  }
  return { list: list.filter((q) => q.verses.length || q.where.length), word: T.yoga };
});

const phala = make("pt-phala", "planets", async (x) => {
  const s = await spoken(x), { c, L } = x, T = P(x).T, KINDS = ["house", "sign", "star", "pair", "look", "lord", "division"], taken = new Set<string>(), out = [];
  for (const g of GRAHAS) {
    const mine = s.lines.filter((l) => KINDS.includes(l.rule.kind) && l.by[0] === g && !taken.has(spot(l.rule))).sort((a, b) => KINDS.indexOf(a.rule.kind) - KINDS.indexOf(b.rule.kind)), verses = [], where = new Map<string, boolean>();
    for (const l of mine) { const key = spot(l.rule); if (taken.has(key)) continue; const v = l.rule.tone === "good" || x.pick.grave ? await verse(x, l.rule) : null; if (v && verses.length < 9) { taken.add(key); verses.push([v, at(x, l.rule)]); } else if (!l.rule.grave && at(x, l.rule)) where.set(at(x, l.rule), l.rule.tone === "hard"); }
    const q = c.p[g]; out.push({ name: L.graha[g], g, facts: [L.rashi[q.sign], `${T.bhava} ${q.house}`, T[q.dignity] ?? "", `${L.nak[q.nak]} ${q.pada}`].filter(Boolean), verses, where: [...where].slice(0, 24) });
  }
  return { list: out };
});

const dosha = make("pt-dosha", "doshas", (x) => {
  const w = P(x), T = w.T, all = doshas(x.c), key: Record<string, string> = { mangal: "mangalDosha", kaalsarp: "kaalSarp", pitra: "pitra", grahan: "grahan", moola: "moola", gandanta: "gandanta" };
  return { rows: all.filter((d) => key[d.id]).map((d) => ({ name: T[key[d.id]], say: w.has[d.present ? 2 : d.strength === "cancelled" ? 1 : 0], tone: d.present ? "hard" : d.strength === "cancelled" ? "mid" : "good" })) };
});

/** The astrologer's own words, as typed; or ruled lines for his pen. */
const lekha = make("pt-lekha", "words", (x) => ({ text: (x.pick.words ?? "").trim() }));

/** The parts in order. Titles are worked out for the language when the report is made. */
export const PATRA_PARTS: Part[] = [{ ...patrika, title: "", lead: "", sa: "patrika" }, kundali, vargas, bhavas, bala, bindu, dasha, gochara, varsha, yogas, phala, dosha, lekha];
