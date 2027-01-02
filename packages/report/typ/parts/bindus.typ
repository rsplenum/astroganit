#import "../kit.typ": *
#let show-part(d, D) = {
  text(size: 11.5pt, d.say); v(2mm)
  grid(columns: (66mm, 1fr), column-gutter: 8mm, kundli(d.chart, D.L, style: D.style, size: 66mm, degrees: false), { lab([The small figure in each house is its points.]); v(1mm); facts(d.uses, cols: (27mm, 1fr), size: 8.8pt) })
  let cw = (W - 34mm) / 12
  let grid-of(rows, lo, hi, last) = grid(columns: (22mm,) + (cw,) * 12 + (12mm,), row-gutter: 0.6mm, [], ..d.signs.enumerate().map(((i, s)) => align(center, { text(font: sans, size: 7.6pt, weight: 600, fill: kumkum, s); linebreak(); v(-2.4mm); lab(size: 7pt, str(d.houses.at(i))) })), align(right, lab("sum")),
    ..rows.map(r => (align(horizon, fig(weight: 600, r.name)), ..r.points.enumerate().map(((i, v)) => box(width: cw - 0.6mm, height: 6.4mm, fill: heat(v, lo, hi), stroke: if r.at("at", default: -1) == i { 1pt + neel } else { none }, align(center + horizon, fig(size: 9pt, str(v))))), align(right + horizon, fig(weight: 700, str(r.total))))).flatten(),
    ..if last != none { (align(horizon, fig(weight: 800, "All seven")), ..last.enumerate().map(((i, v)) => box(width: cw - 0.6mm, height: 8.5mm, fill: heat(v, 18, 38), align(center + horizon, text(font: sans, weight: 800, size: 11pt, str(v))))), align(right + horizon, fig(weight: 800, str(last.sum())))) })
  [== Points by sign]
  grid-of(d.rows, 0, 8, d.sarva)
  lab([Under each sign is its house. A frame marks where that planet stood at birth.])
  block(breakable: false, { [== What is left after both reductions]
  grid-of(d.left, -4, 5, none)
  v(1mm); chart-table((1fr,) + (19mm,) * 7, ("Product for timing",) + d.left.map(r => r.name), (("By sign",) + d.left.map(r => str(r.rasi)), ("By planet",) + d.left.map(r => str(r.graha)), ("Together",) + d.left.map(r => text(weight: 700, str(r.pinda)))), align: (x, y) => if x == 0 { left } else { right }, size: 8.3pt) })
  grid(columns: (1fr, 1fr), column-gutter: 8mm, ..d.walk.map(w => block(breakable: false, { [== #w.name to come]; chart-table((auto, auto, 1fr, auto, auto), ("From", "To", "Sign", "Own", "All"), w.stays.map(s => (s.from, s.to, s.sign, text(weight: 700, fill: if s.own >= 5 { patta } else if s.own <= 2 { kumkum } else { neel }, str(s.own)), str(s.all))), size: 8.2pt, pad: 0.85mm) })))
  pagebreak(weak: true)
  [== Who gave each point]
  let g = ((W - 8mm) / 2 - 12mm) / 12
  grid(columns: (1fr, 1fr), column-gutter: 8mm, row-gutter: 5mm, ..d.givers.map(t => block(breakable: false, { text(font: sans, weight: 700, size: 9.5pt, [Points for #t.name]); v(-1.4mm)
    grid(columns: (11mm,) + (g,) * 12, row-gutter: 0mm, [], ..d.signs.map(s => align(center, lab(size: 7pt, s))), ..t.short.enumerate().map(((i, n)) => (box(height: 4.6mm, align(horizon, lab(size: 7.5pt, n))), ..t.grid.at(i).enumerate().map(((j, on)) => box(width: g, height: 4.6mm, stroke: 0.25pt + line-c, fill: if t.at.at(i) == j { gold-wash }, align(center + horizon, if on { circle(radius: 0.95mm, fill: neel) }))))).flatten()) })))
  v(2mm); lab([Each row is a giver; the gold cell is where it stood.])
}
