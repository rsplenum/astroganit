#import "../kit.typ": *
#let show-part(d, D) = {
  let s = 82mm
  grid(columns: (s, s), column-gutter: 1fr, ..d.two.map(p => { text(font: serif, size: 17pt, p.name); v(-1mm); kundli(p.chart, D.L, style: D.style, size: s); v(1mm); facts(p.born, cols: (19mm, 1fr), size: 9pt) }))
  v(7mm)
  let c-of(ok) = if ok == true { patta } else if ok == false { kumkum } else { neel }
  table(columns: (48mm, 34mm, 1fr), stroke: none, inset: (x: 0mm, y: 2.1mm), align: horizon, table.hline(stroke: 0.9pt + neel), ..d.rows.map(((a, b, c, ok)) => (text(font: sans, size: 10pt, a), text(font: sans, weight: 800, size: 15pt, fill: c-of(ok), b), { set par(leading: 0.5em); text(font: sans, size: 9pt, fill: soft, c) }, table.hline(stroke: 0.3pt + line-c))).flatten())
}
