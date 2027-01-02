/** The running year of life from its own chart: lord of the year, Muntha, sixteen yogas, points, periods and months. */
import { sahams } from "../../../engine/src/deep/sahams.ts";
import { AS_TARAS, FLAGS, HOUSE, VERDICT, type TajikaYoga } from "./year-words.ts";
import { ascendantPeriod, tajikaYear } from "../../../engine/src/deep/tajika.ts";
import { tripataki } from "../../../engine/src/deep/tripataki.ts";
import { consultYear, YEAR_RULES, yearOf, type YearSaid } from "../../../engine/src/books/tajika-year.ts";
import { apart, drawFlags } from "../wheel-draw.ts";
import { GRAHAS, type Graha } from "@astroganit/engine";
import { drawing, type Part } from "../part.ts";

export const year: Part = {
  id: "year", title: "The running year", sa: "वर्षफलम्",
  lead: "Each year, when the Sun comes back to the very degree of birth, a new chart is cast. The Tajika books read that year from it alone.",
  async data(x) {
    const { c, L } = x, age = Math.floor(x.age(x.pick.now)); if (age < 0) return { none: true };
    const run = async (a: number) => { const t = await tajikaYear(x.eph, c, a); return t; }, t0 = await run(age), t = x.pick.now < t0.year.start ? await run(age - 1) : x.pick.now >= t0.year.end ? await run(age + 1) : t0, y = t.year, k = y.chart, g = (q: string) => q === "As" ? L.w.lagna ?? "Ascendant" : L.graha[q as Graha] ?? L.rashi[+q] ?? q;
    const points = sahams(k).filter((s) => x.pick.grave || (!s.grave && !["Jadya", "Paradara", "Santapa"].includes(s.name))), strong = AS_TARAS.map((q) => ({ n: L.graha[q], v: t.pancha[q].vishva, grade: t.pancha[q].grade, parts: [t.pancha[q].kshetra, t.pancha[q].uchcha, t.pancha[q].hadda, t.pancha[q].drekkana, t.pancha[q].navamsha].map((p) => x.n(p.points.toFixed(1))), joy: x.n(t.harsha[q].total), good: t.dwadasha[q].good, id: q })).sort((a, b) => b.v - a.v);
    const say = (w: TajikaYoga) => [w.name, w.tone === "helps" ? "helps" : w.tone === "harms" ? "harms" : "", w.evidence];
    const lot = t.lord, next = await Promise.all([1, 2, 3].map((i) => run(y.age + i)));
    const f = tripataki(c, k.ascSign, y.age);
    // What Tajika Nilakanthi says of this year: of its lord, the Muntha, each house, the points, and the month and day the report is made for.
    const told = consultYear(await yearOf(x.eph, c, t, x.pick.now)), grim = (s: YearSaid) => !x.pick.grave && (!!s.rule.grave || s.rule.topics.every((q) => q === "longevity")), open = told.filter((s) => !grim(s)), tell = (s: YearSaid) => ({ tone: s.rule.tone, text: s.rule.says, where: s.rule.at.replace(/^(\w)(\w+)\./, (_m, a: string, b: string) => `${a.toUpperCase()}${b} `), because: [...new Set(s.reason.because)].slice(0, 3), hold: "" });
    const KINDS: [string, (s: YearSaid) => boolean][] = [["The lord of the year", (s) => s.rule.kind === "lord" && !s.rule.span], ["The Muntha", (s) => s.rule.kind === "muntha" && !s.rule.span], ["The houses of the year", (s) => s.rule.kind === "house" && !s.rule.span], ["Planets tied together", (s) => s.rule.kind === "yoga" && !s.rule.span], ["The points of the year", (s) => s.rule.kind === "saham" && !s.rule.span], ["The period that runs now", (s) => s.rule.kind === "period" && !s.rule.span], ["This month and this day", (s) => !!s.rule.span]];
    const says = KINDS.map(([n, fits]) => { const l = open.filter(fits); return { n, good: l.filter((s) => s.rule.tone === "good").length, hard: l.filter((s) => s.rule.tone === "hard").length, lines: l.map(tell) }; }).filter((q) => q.lines.length);
    return {
      says, shut: told.length - open.length, rules: YEAR_RULES.length,
      flags: { pic: apart(drawFlags(f, { rashi: L.rashi, short: L.tag })), moon: L.rashi[f.at.Mo], say: FLAGS[f.tone], who: f.strikes.map((q) => [L.graha[q.graha], q.kind, q.straight ? "the line across" : "a slanted line"]), with: f.with.map((q) => L.graha[q]).join(", ") },
      none: false, n: x.n(y.age + 1), from: `${x.date(y.start)}, ${x.time(y.start)}`, to: x.date(y.end), chart: drawing(k.ascSign, k.signs, k), birth: drawing(c.ascSign, c.signs, c),
      lord: L.graha[lot.lord], rule: lot.rule, lordHouse: k.p[lot.lord].house, lordOf: HOUSE[k.p[lot.lord].house - 1], lordStrength: x.n(t.pancha[lot.lord].vishva.toFixed(1)), grade: t.pancha[lot.lord].grade,
      muntha: { sign: L.rashi[y.muntha.sign], house: y.muntha.house, of: HOUSE[y.muntha.house - 1], lord: L.graha[y.muntha.lord], good: [9, 10, 11, 1, 2, 3, 5].includes(y.muntha.house) }, third: ascendantPeriod(k), asc: L.rashi[k.ascSign],
      bearers: lot.candidates.map((b) => [L.graha[b.planet], b.offices.join(", "), x.n(b.vishva.toFixed(1)), x.n(b.house), b.seesAscendant ? "sees the ascendant" : "does not see it"]), strong,
      whole: t.yogas.whole ? say(t.yogas.whole) : null,
      houses: t.yogas.houses.filter((h) => h.house > 1).map((h) => ({ h: h.house, of: HOUSE[h.house - 1], lord: L.graha[h.lord], v: h.reading ? VERDICT[h.reading.verdict][0] : "ruled by the same planet as the ascendant", tone: h.reading ? VERDICT[h.reading.verdict][1] : "plain", y: h.reading ? h.reading.yogas.map((w) => w.name).join(", ") : "" })),
      pairs: t.yogas.pairs.flatMap((p) => p.yogas.map(say)).slice(0, 16),
      sahams: points.map((s) => [s.name, s.about, `${L.rashi[s.sign]} ${x.deg(s.deg, false)}`, x.n(s.house), L.graha[s.lord], s.strength.verdict, x.date(y.start + s.fruitDays * 864e5).split(" ").slice(0, 2).join(" ")]),
      periods: t.periods.filter((p) => p.periods.length).map((p) => ({ id: p.id, name: p.name, list: p.periods.map((q) => [g(q.lord), x.date(q.start).split(" ").slice(0, 2).join(" "), x.pick.now >= q.start && x.pick.now < q.end]) })),
      months: t.months.map((m, i) => [x.n(i + 1), x.date(m.start), x.time(m.start)]), next: next.map((n) => [x.n(n.year.age + 1), `${x.my(n.year.start)}`, L.graha[n.lord.lord], `${L.rashi[n.year.muntha.sign]}, house ${x.n(n.year.muntha.house)}`, L.rashi[n.year.chart.ascSign]]), all: GRAHAS.length,
    };
  },
};
