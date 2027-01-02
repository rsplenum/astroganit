#import "../kit.typ": *
#let show-part(d, D) = {
  grid(columns: (1fr,) * 4, column-gutter: 5mm, row-gutter: 9mm, ..d.cards.map(c => titled(c.chart, D.L, c.name, style: D.style, size: 39.5mm)))
  pagebreak()
  let shade(s) = if s == "exalted" { rgb("#a9d8c5") } else if s in ("own", "moolatrikona") { green-wash } else if s == "debilitated" { rgb("#f4b9c3") } else { none }
  let cell(c) = box(width: 100%, inset: (y: 1.6mm), fill: shade(c.at(1)), align(center, { set par(leading: 0.3em); text(font: sans, size: 7.6pt, weight: if c.at(2) { 700 } else { 400 }, fill: if c.at(2) { kumkum } else { neel }, c.at(0)) }))
  // Sixteen columns are too many for upright heads, so the divisions run down and the planets across.
  let names = d.grid.map(r => r.name)
  chart-table((29mm,) + (1fr,) * 10, (d.heads.at(0), d.asc.at(0), ..names), range(16).map(i => (fig(weight: 600, size: 9pt, d.heads.at(i + 1)), align(center, fig(size: 7.6pt, d.asc.at(i + 1))), ..d.grid.map(r => cell(r.cells.at(i))))), size: 8.6pt, pad: 0.5mm, align: horizon)
  v(1mm); for (name, k) in d.key { box(width: 3.4mm, height: 3.4mm, baseline: 0.6mm, fill: if k == "varg" { white } else { shade(k) }, if k == "varg" { align(center + horizon, text(font: sans, size: 8pt, weight: 700, fill: kumkum, "•")) }); h(1.2mm); fig(size: 8.5pt, name); h(6mm) }
  v(5mm)
  block(breakable: false, { heading(level: 2, d.worthName); chart-table((40mm, 1fr, 1fr, 1fr, 1fr), d.worthHeads, d.worth.map(r => (fig(size: 9.5pt, weight: 600, r.at(0)), ..r.slice(1))), size: 9.5pt) })
}
