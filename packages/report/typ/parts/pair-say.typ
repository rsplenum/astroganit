#import "../kit.typ": *
#let show-part(d, D) = for (i, p) in d.two.enumerate() {
  if i > 0 { v(7mm) }
  text(font: serif, size: 18pt, p.name); h(4mm); lab(size: 8.5pt, [#p.count.at(0) statements for, #p.count.at(1) against])
  v(1mm)
  let col(list, head, fill) = { text(font: sans, weight: 700, size: 9.5pt, fill: fill, head); v(0.5mm); for (s, c, w, r) in list { block(breakable: false, above: 3mm, below: 0mm, { set par(leading: 0.55em); text(size: 10.5pt, s); linebreak(); text(font: sans, size: 7.8pt, fill: soft, [#w. ] + text(fill: kumkum, c) + if r != "" [. Holds in #r.]) }) } }
  grid(columns: (1.15fr, 1fr), column-gutter: 8mm, col(p.good, "For", patta), col(p.hard, "Against", kumkum))
}
