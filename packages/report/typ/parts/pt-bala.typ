#import "../kit.typ": *
#let show-part(d, D) = if d.at("none", default: false) { } else {
  for b in d.bars { block(spacing: 2.6mm, grid(columns: (22mm, 1fr, 36mm), column-gutter: 3mm, align: horizon, text(font: serif, size: 12pt, b.name), bar(b.ratio, d.most, w: 112mm, h: 5mm, fill: hue.at(b.id), at: 1), fig(size: 9.5pt, weight: 600)[#b.rupas / #b.need])) }
  lab(size: 8.5pt)[#d.barHeads.at(0) / #d.barHeads.at(1)]
  v(5mm)
  let sums = d.rows.enumerate().filter(((i, r)) => r.sum).map(((i, r)) => i)
  chart-table((42mm,) + (1fr,) * 7, d.heads, d.rows.map(r => (if r.sum { fig(size: 9pt, weight: 700, r.name) } else { h(3mm); fig(size: 9pt, r.name) }, ..r.cells.map(c => fig(size: 9pt, weight: if r.sum { 700 } else { 400 }, c)))) + d.foot.map(r => r.enumerate().map(((i, c)) => fig(size: 9.4pt, weight: 700, fill: if i == 0 { kumkum } else { neel }, c))), size: 9pt, mark: sums, pad: 1.35mm)
}
