#import "../kit.typ": *
#let show-part(d, D) = {
  facts(d.facts.map(r => (r.at(0), r.at(1))), cols: (34mm, 1fr), size: 9.2pt)
  [== If the birth time is a little wrong]
  block(below: 2.5mm, [The ascendant and the signs rising in seven divisions, for births a few minutes earlier or later. Each minute moves the dates of the Moon's star periods by about #d.perMin days.])
  let base = d.moves.find(m => m.m == 0).cells
  chart-table((auto,) * 9 + (auto, 1fr), ("Birth", "Ascendant") + d.heads + ("KP sub", "Running sub-period ends"), d.moves.map(m => m.cells.enumerate().map(((i, c)) => if i > 1 and i < 10 and c != base.at(i) { red(c) } else if m.m == 0 { text(weight: 700, c) } else { c })), size: 8.3pt, mark: (d.moves.position(m => m.m == 0),))
  [== If another school's zero point is used]
  chart-table((auto, auto, auto, 1fr, auto, auto, auto), ("Ayanamsa", "", "Ascendant", "Moon's star", "Moon's navamsa", "Running", "until"), d.ayan.map(a => a.cells.map(c => if a.on { text(weight: 700, c) } else { c })), size: 8.3pt, mark: (d.ayan.position(a => a.on),))
  grid(columns: (1fr, 1fr), column-gutter: 8mm, { [== If the year is counted otherwise]; chart-table((auto, 1fr, auto), ("Days in a year", "Running", "until"), d.years, size: 8.3pt); par(text(size: 9.2pt, [Nodes: #d.node.])) }, { [== The books asked]; chart-table((1fr, auto, auto), ("Book", "", "Rules"), d.books, size: 8pt, pad: 0.85mm); lab([#d.rules rules, each with its chapter and verse.]) })
}
