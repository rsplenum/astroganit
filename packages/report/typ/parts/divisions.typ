#import "../kit.typ": *
#let shade = (exalted: patta, moolatrikona: rgb("#5f9f88"), own: rgb("#5f9f88"), "great-friend": rgb("#bfe0d3"), friend: rgb("#dff0e9"), neutral: white, enemy: rgb("#fbe0e5"), "great-enemy": rgb("#f3b5c0"), debilitated: kumkum)
#let card(k, D, size) = block(breakable: false, width: size, { kundli(k.chart, D.L, style: D.style, size: size, degrees: false); v(-1.4mm); set par(leading: 0.42em); fig(weight: 700, size: 8.8pt, [D#k.n #k.name]); linebreak(); lab(size: 7.2pt, k.about); if k.steady != "" { linebreak(); lab(size: 7pt, fill: if k.thin { kumkum } else { patta }, k.steady) } })
#let show-part(d, D) = {
  grid(columns: (1fr,) * 4, column-gutter: 4.5mm, row-gutter: 3.4mm, ..d.cards.map(k => card(k, D, 37.5mm)))
  pagebreak(weak: true)
  [== Where each planet stands in all sixteen]
  block(below: 3mm, d.warn)
  let w = (W - 21mm) / 16
  let cell(s, fill, ink, same) = box(width: w - 0.5mm, height: 6.2mm, fill: fill, align(center + horizon, { set text(font: sans, size: 7.8pt, fill: ink); s; if same { place(bottom + center, dy: -0.5mm, line(length: 3.4mm, stroke: 0.8pt + ink)) } }))
  grid(columns: (21mm,) + (w,) * 16, row-gutter: 0.5mm, [], ..d.heads.map(h => align(center, text(font: sans, size: 7.4pt, weight: 600, fill: kumkum, h))), align(horizon, lab(size: 8pt, "Ascendant")), ..d.asc.map(s => cell(s, wash, neel, false)),
    ..d.grid.map(r => (align(horizon, fig(weight: 600, r.name)), ..r.cells.map(((s, g, same)) => cell(s, shade.at(g), if g in ("exalted", "debilitated") { white } else { neel }, same)))).flatten())
  v(1mm)
  { let k(c, n) = { box(width: 3mm, height: 3mm, fill: c, stroke: 0.3pt + line-c, baseline: 0.3mm); h(1mm); lab(n, size: 7.8pt); h(3.2mm) }; k(patta, "exalted"); k(rgb("#5f9f88"), "own or root sign"); k(rgb("#bfe0d3"), "great friend"); k(rgb("#dff0e9"), "friend"); k(white, "neutral"); k(rgb("#fbe0e5"), "enemy"); k(rgb("#f3b5c0"), "great enemy"); k(kumkum, "fallen"); lab("underlined: the sign it had at birth", size: 7.8pt) }
  if d.many.len() > 0 { block(above: 3mm, d.many.join(". ") + ".") }
  if d.pushkara.len() > 0 { block(above: 2mm, [In a nourishing ninth (pushkara navamsha): #d.pushkara.join(", ").]) }
  grid(columns: (1fr, 1fr), column-gutter: 8mm, {
    [== Worth out of twenty]
    chart-table((1fr, auto, auto, auto, auto, auto, auto), ("Planet", "6 charts", "7", "10", "16", "Honour in ten", "High in"), d.worth, size: 8pt)
    lab([Vimshopaka: each chart carries a share of twenty, more when the planet is with a friend or at home.])
  }, {
    [== The sixtieths]
    chart-table((auto, auto, 1fr, auto), ("", "Sign", "Name of the part", "Holds for"), d.sixty, size: 8pt)
  })
  pagebreak(weak: true)
  [== Eight charts outside the sixteen]
  grid(columns: (1fr,) * 4, column-gutter: 4.5mm, row-gutter: 3.4mm, ..d.more.map(k => card(k, D, 37.5mm)))
  v(2mm)
  [== Where the schools cut differently]
  block(below: 2mm)[Most books agree on how a sign is cut. For these six charts they do not. Red marks a planet that changes sign when another school's rule is used.]
  let wide = (W - 9mm - 50mm) / 10
  grid(columns: (9mm, 50mm) + (wide,) * 10, row-gutter: 0mm, inset: (y: 0.95mm), align: horizon,
    [], [], ..d.cols.map(h => align(center, text(font: sans, size: 7.6pt, weight: 600, fill: kumkum, h))),
    ..d.schools.map(g => (grid.hline(stroke: 0.5pt + neel), ..g.rows.enumerate().map(((i, r)) => (if i == 0 { text(font: sans, size: 8.6pt, weight: 700, g.head) } else { [] }, text(font: sans, size: 8pt, weight: if i == 0 { 600 } else { 400 }, r.n),
      ..r.cells.map(((t, off)) => align(center, text(font: sans, size: 8pt, weight: if off { 700 } else { 400 }, fill: if off { kumkum } else if i == 0 { neel } else { soft }, t))))).flatten())).flatten(), grid.hline(stroke: 0.5pt + neel))
}
