#import "../kit.typ": *
#let show-part(d, D) = {
  grid(columns: (74mm, 1fr), column-gutter: 8mm, titled(d.chart, D.L, d.chartName, style: D.style, size: 74mm),
    { chart-table((22mm, 1fr, 1fr, 1fr), d.pindaHeads, d.pinda.map(r => (fig(size: 9pt, weight: 600, r.at(0)), ..r.slice(1, 3).map(c => str(c)), fig(size: 9pt, weight: 700, str(r.at(3))))), size: 9pt, pad: 1.9mm) })
  v(4mm)
  let wide = (19mm,) + (1fr,) * 12 + (11mm,)
  let line(name, pts, total, lo, hi, at: none) = (fig(size: 8.8pt, weight: 600, name), ..pts.enumerate().map(((i, p)) => box(width: 100%, inset: (y: 1.3mm), fill: heat(p, lo, hi), stroke: if i == at { 0.9pt + kumkum }, align(center, fig(size: 9pt, str(p))))), align(center, fig(size: 9pt, weight: 700, str(total))))
  chart-table(wide, (d.graha, ..d.signs, d.sum).map(h => box(inset: (y: 1mm), h)), d.rows.map(r => line(r.name, r.points, r.total, 1, 7, at: r.at)) + (line(d.chartName, d.sarva, d.whole, 20, 36),), size: 8pt, pad: 0.35mm, align: horizon)
  v(5mm)
  block(breakable: false, { heading(level: 2, d.leftName); chart-table(wide, (d.graha, ..d.signs, d.sum).map(h => box(inset: (y: 1mm), h)), d.left.map(r => line(r.name, r.points, r.total, 0, 5)), size: 8pt, pad: 0.35mm, align: horizon) })
  pagebreak()
  grid(columns: (1fr,) * 3, column-gutter: 6mm, row-gutter: 8mm, ..d.each.map(c => titled(c.chart, D.L, c.name, style: D.style, size: 53.5mm)))
}
