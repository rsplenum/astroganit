import { AS_TARAS, FLAGS, HOUSE, VERDICT } from "../../../../../packages/report/src/parts/year-words.ts";
import { sahams } from "@astroganit/engine/deep/sahams.ts";
import { tajikaYear } from "@astroganit/engine/deep/tajika.ts";
import { tripataki, type FlagWay } from "@astroganit/engine/deep/tripataki.ts";
import { drawFlags } from "../../../../../packages/report/src/wheel-draw.ts";
import { kundli } from "../../lib/draw.ts";
import { drawing, esc, table, type Ctx, type View } from "../view.ts";
import { words } from "./chart.ts";

const YEAR = 365.2564 * 864e5, year = (x: Ctx, age: number) => x.once("yr" + age, () => tajikaYear(x.eph, x.c, age));
export const VIEW: View = {
  id: "annual", name: "Annual chart", about: "", group: "Time", size: "l", moves: true,
  options: [{ id: "as", name: "Show", of: [["year", "The year"], ["yogas", "Sixteen yogas"], ["periods", "Periods and months"], ["points", "Sahams"], ["flags", "The three flags"]] }, { id: "way", name: "Moved by", of: (_x, o) => (o.as === "flags" ? [["", "Fours, as the verse says"], ["sixes", "Sixes for Mars and the nodes"]] : []) }],
  async draw(x, o) {
    let age = Math.max(0, Math.floor((x.now - x.c.ms) / YEAR)), t = await year(x, age);
    if (x.now >= t.year.end) t = await year(x, ++age); else if (x.now < t.year.start && age > 0) t = await year(x, --age);
    const y = t.year, k = y.chart, L = x.L, g = (q: string) => esc(q === "As" ? "Ascendant" : L.graha[q as "Su"] ?? L.rashi[+q] ?? q), day = (ms: number) => x.date(ms).split(" ").slice(0, 2).join(" ");
    const head = `<p class="cap"><b>Year ${age + 1} of life</b>, from ${x.date(y.start)}, ${x.time(y.start)}, when the Sun came back to its birth degree.</p>`;
    if (o.as === "yogas") return head + table(["House", "Its matter", "Lord", "This year", "By"], t.yogas.houses.filter((h) => h.house > 1).map((h) => { const v = h.reading ? VERDICT[h.reading.verdict] : ["ruled by the ascendant's own lord", "plain"]; return { cells: [h.house, HOUSE[h.house - 1], g(h.lord), `<span class="v ${v[1] === "hard" ? "bad" : v[1]}">${v[0]}</span>`, h.reading?.yogas.map((w) => w.name).join(", ") ?? ""] }; }))
      + table(["Yoga", "", "How it is made"], t.yogas.pairs.flatMap((p) => p.yogas).map((w) => ({ cells: [w.name, `<span class="v ${w.tone === "helps" ? "good" : w.tone === "harms" ? "bad" : ""}">${w.tone}</span>`, esc(w.evidence)] })));
    if (o.as === "periods") return head + `<div class="side">${t.periods.filter((p) => p.periods.length).map((p) => `<div><h3>${esc(p.name)}</h3>${table(["", "Until"], p.periods.map((q) => ({ mark: x.now >= q.start && x.now < q.end, cells: [g(q.lord), day(q.end)] })))}</div>`).join("")}<div><h3>Months begin</h3>${table(["", "On"], t.months.map((m, i) => ({ mark: x.now >= m.start && x.now < (t.months[i + 1]?.start ?? y.end), cells: [i + 1, `${day(m.start)}, ${x.time(m.start)}`] })))}</div></div>`;
    if (o.as === "points") return head + table(["Point", "Of", "Place", "House", "Lord", "Strength", "Ripens"], sahams(k).filter((s) => !s.grave && !["Jadya", "Paradara", "Santapa"].includes(s.name)).map((s) => ({ cells: [s.name, esc(s.about), `${esc(L.rashi[s.sign])} ${x.deg(s.deg)}`, s.house, g(s.lord), s.strength.verdict, day(y.start + s.fruitDays * 864e5)] })));
    if (o.as === "flags") {
      const f = tripataki(x.c, k.ascSign, age, (o.way || "muktavali") as FlagWay);
      return head + `<div class="two wide"><div>${drawFlags(f, { rashi: L.rashi, short: L.short })}</div><div><h4>The Moon in ${esc(L.rashi[f.at.Mo])}</h4><p>${FLAGS[f.tone]}</p>${f.strikes.length ? table(["Touches her", "", "By"], f.strikes.map((q) => ({ cells: [g(q.graha), `<span class="v ${q.kind ? "good" : "bad"}">${q.kind ? "gentle" : "hard"}</span>`, q.straight ? "the line across" : "a slanted line"] }))) : ""}${f.with.length ? `<p>With her: ${f.with.map(g).join(", ")}.</p>` : ""}
      <p class="cap">The year's rising sign, ${esc(L.rashi[k.ascSign])}, stands at the top of the middle line. The Moon moves from her birth sign by the year of life in nines, the others in ${o.way ? "fours, Mars and the nodes in sixes" : "fours"}, the nodes backward. Tajika Muktavali.</p></div></div>`;
    }
    const lord = t.lord.lord, h = k.p[lord].house, strong = [...AS_TARAS].sort((a, b) => t.pancha[b].vishva - t.pancha[a].vishva);
    return head + `<div class="two wide"><div>${kundli(drawing(k), x.style, "The year's chart", { names: words(x) })}</div><div>
      <dl class="facts"><dt>Lord of the year</dt><dd><b>${g(lord)}</b> in house ${h}, ${HOUSE[h - 1]}. ${esc(t.lord.rule)}</dd><dt>Muntha</dt><dd><b>${esc(L.rashi[y.muntha.sign])}</b>, house ${y.muntha.house}, ${HOUSE[y.muntha.house - 1]}. Its lord is ${g(y.muntha.lord)}.</dd></dl>
      ${table(["Strength", "Out of 20", "Joys", "House"], strong.map((q) => ({ mark: q === lord, cells: [g(q), `<span class="meter" style="--v:${(t.pancha[q].vishva / 20) * 100}%"></span>${t.pancha[q].vishva.toFixed(1)}`, t.harsha[q].total, k.p[q].house] })))}
      ${table(["Who was asked", "As", "Strength", "Sees the ascendant"], t.lord.candidates.map((b) => ({ mark: b.planet === lord, cells: [g(b.planet), esc(b.offices.join(", ")), b.vishva.toFixed(1), b.seesAscendant ? "yes" : "no"] })))}</div></div>`;
  },
};
