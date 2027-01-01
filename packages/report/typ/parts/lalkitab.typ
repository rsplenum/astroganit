#import "../kit.typ": *
#let show-part(d, D) = {
  grid(columns: (60mm, 1fr), column-gutter: 7mm, kundli(d.chart, D.L, style: D.style, size: 60mm, degrees: false),
    chart-table((auto, auto, auto, 1fr), ("", "House", "", "Enemies"), d.rows.map(r => (text(weight: 600, r.n), r.h, { r.s; if r.asleep { if r.s != "" [, ]; red("asleep") } }, r.e)), size: 8.3pt))
  v(2mm)
  facts(((if d.kinds.len() > 0 { ("Kind of chart", d.kinds.join(". ")) } else { ("Kind of chart", "plain: neither blind, righteous nor minor") }), ("Sleeping houses", if d.sleep == "" { "none" } else { d.sleep }), ("Time of", d.round)) + if d.pairs.len() > 0 { (("Pairs", d.pairs.join(" ")),) } else { () }, cols: (30mm, 1fr), size: 9pt)
  grid(columns: (1fr, 1fr), column-gutter: 8mm, { [== Debts carried]; if d.debts.len() == 0 [None of the #d.owed debts of the book holds here.] else { chart-table((1fr, auto, 1fr), ("Debt", "Of", "Shown by"), d.debts, size: 8.2pt); lab([#d.debts.len() of the #d.owed in the book.]) } }, { [== What the book asks of this person]; if d.acts.len() == 0 [Nothing for these places.] else { set text(size: 9.4pt); for a in d.acts { par(a) } } })
  [== The year charts]
  grid(columns: (1fr,) * 4, column-gutter: 5mm, ..d.years.map(y => titled(y.chart, D.L, [Year #y.n of life], style: D.style, size: 38mm)))
  block(breakable: false, above: 5mm, { block(below: 2.5mm, [Each birthday the planets change houses by a fixed table. A gold cell is a planet back in its own birth house: that year it does what it promised at birth.])
  chart-table((18mm,) + (1fr,) * 9, ("Year",) + d.heads, d.table.map(r => (text(weight: if r.on { 800 } else { 500 }, if r.on { red(r.n) } else { r.n }),) + r.at.enumerate().map(((i, h)) => if h == d.same.at(i) { box(fill: haldi, outset: (x: 2mm, y: 0.8mm), text(weight: 700, str(h))) } else { str(h) })), size: 8.2pt, pad: 0.85mm) })
}
