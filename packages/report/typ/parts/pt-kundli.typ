#import "../kit.typ": *
// The first page a pandit turns to: the chart large, the same from the Moon, the ninth part, the almanac of the birth and the nine planets.
#let pairs(list) = grid(columns: (30mm, 1fr), row-gutter: 1.75mm, column-gutter: 2mm, ..list.map(((a, b)) => (text(font: sans, size: 9pt, fill: kumkum, a), fig(b, size: 10pt, weight: 500))).flatten())
#let show-part(d, D) = {
  let T = D.T
  grid(columns: (91mm, 1fr), column-gutter: 9mm,
    { kundli(d.rasi, D.L, style: D.style, size: 91mm); v(-1.4mm); text(font: serif, size: 13pt, T.D1 + " " + T.chart) },
    { titled(d.moon, D.L, T.moon + " " + T.chart, style: D.style, size: 41mm); v(1mm); titled(d.navamsa, D.L, T.navamsa + " " + T.chart, style: D.style, size: 41mm) })
  v(2.5mm)
  grid(columns: (1fr, 1fr), column-gutter: 8mm, pairs(d.birth), pairs(d.almanac))
  v(2mm)
  block(breakable: false, snug(d.heads.map(h => if h == none { "" } else { h }), d.rows, size: 9pt, mark: (0,), bold: (0,), red: (9,), pad: 1mm))
  v(1.5mm)
  block(breakable: false, chart-table((44mm, 30mm, 50mm, 1fr), d.dashaHeads, d.dasha.map(r => (fig(size: 9pt, weight: 600, r.at(0)), r.at(1), r.at(2), r.at(3))), size: 9pt, pad: 1mm))
}
