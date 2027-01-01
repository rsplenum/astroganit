#import "../kit.typ": *
#let show-part(d, D) = if d.none [The Sun neither rose nor set that day, so strength by time cannot be counted.] else {
  text(size: 11.5pt, d.say); v(2mm)
  grid(columns: (17mm, 1fr, 30mm, 20mm, 42mm), column-gutter: 3mm, row-gutter: 1.5mm, [], lab([times what it needs; the red line is the mark]), lab([falls short in]), align(right, lab([rupas, needed])), lab([gives #h(12mm) takes]),
    ..d.bars.map(b => (align(horizon, fig(weight: 600, size: 9.5pt, b.name)), layout(s => box(width: s.width, height: 5.6mm, { place(rect(width: 100%, height: 100%, fill: wash)); place(rect(width: b.ratio / d.most * 100%, height: 100%, fill: hue.at(b.id), stroke: 0.4pt + neel)); place(dx: 1 / d.most * 100%, line(start: (0mm, -0.6mm), end: (0mm, 6.2mm), stroke: 1pt + kumkum)); place(left + horizon, dx: 1.5mm, fig(size: 8pt, weight: 600, str(b.ratio))) })), align(horizon, lab(b.miss.join(", "), size: 7.8pt)), align(right + horizon, fig[#b.rupas, #b.need]),
      align(horizon, box(width: 42mm, height: 4mm, { place(dx: 21mm - b.ishta / 60 * 20mm, rect(width: b.ishta / 60 * 20mm, height: 4mm, fill: rgb("#a9d8c5"))); place(dx: 21mm, rect(width: b.kashta / 60 * 20mm, height: 4mm, fill: rgb("#f4b9c3"))); place(dx: 21mm, line(angle: 90deg, length: 4mm, stroke: 0.5pt + neel)) })))).flatten())
  lab([Gives and takes are ishta and kashta: the good and the hard a planet is able to do, each out of 60.])
  [== Where the strength comes from, in virupas]
  let bold = d.rows.enumerate().filter(((i, r)) => r.sum).map(((i, r)) => i)
  chart-table((1fr, 23mm) + (16mm,) * 7, ("", "") + d.heads, d.rows.map(r => { let t(c) = if r.sum { text(weight: 700, c) } else { c }; (if r.sum { text(weight: 700, r.name) } else { h(2mm) + r.name }, text(fill: soft, r.sa), ..r.cells.enumerate().map(((i, c)) => if i == r.best and r.sum { text(weight: 700, fill: patta, c) } else { t(c) })) }) + d.foot.map(f => (text(weight: 700, f.at(0)), [], ..f.slice(1).map(c => text(weight: 700, c)))), align: (x, y) => if x < 2 { left } else { right }, size: 8.2pt, pad: 0.74mm, mark: bold)
  if d.wars.len() > 0 { d.wars.join(" ") }
  lab(d.rule)
  block(breakable: false, { [== The twelve houses]
  d.houseSay; v(1mm)
  grid(columns: (1fr,) * 12, column-gutter: 1.4mm, ..d.houses.map(h => align(center, { box(height: 17mm, width: 100%, align(bottom, rect(width: 100%, height: h.rupas / d.houseMost * 17mm, fill: if h.rank <= 3 { rgb("#a9d8c5") } else if h.rank >= 10 { rgb("#f4b9c3") } else { wash }, stroke: 0.4pt + neel, align(center + top, fig(size: 7.6pt, str(h.rupas)))))); v(-2mm); text(font: sans, weight: 700, size: 9pt, fill: kumkum, str(h.h)); linebreak(); lab(size: 7pt, h.sign); linebreak(); lab(size: 7pt, h.lord) }))) })
}
