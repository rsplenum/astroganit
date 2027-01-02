#import "../kit.typ": *
#let show-part(d, D) = if d.at("none", default: false) { } else {
  grid(columns: (80mm, 1fr), column-gutter: 9mm, { kundli(d.chart, D.L, style: D.style, size: 80mm); v(-1mm); text(font: serif, size: 13pt, d.names.at(0)) },
    { grid(columns: (28mm, 1fr), row-gutter: 3mm, column-gutter: 2mm, ..d.facts.map(((a, b)) => (text(font: sans, size: 9.4pt, fill: kumkum, a), fig(size: 10.4pt, weight: 500, b))).flatten()); v(4mm); titled(d.birth, D.L, d.names.at(1), style: D.style, size: 42mm) })
  v(5mm)
  snug(d.heads.map(h => if h == none { "" } else { h }), d.rows, size: 9.2pt, bold: (0,), red: (5,))
  v(4mm)
  grid(columns: (74mm, 1fr), column-gutter: 8mm,
    block(breakable: false, { block(below: 2.5mm, text(font: sans, weight: 800, size: 12pt, d.mudda)); snug(d.mdHeads, d.md.map(r => r.slice(0, 3)), on: d.md.enumerate().filter(((i, r)) => r.at(3)).map(((i, r)) => i), size: 9pt) }),
    block(breakable: false, { block(below: 2.5mm, text(font: sans, weight: 800, size: 12pt, d.nextHeads.at(0))); snug(("", ..d.nextHeads.slice(1)), d.next, size: 8.8pt, bold: (0,), mark: (0,)) }))
}
