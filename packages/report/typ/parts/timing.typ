#import "../kit.typ": *
#let show-part(d, D) = {
  block(below: 4mm, [#d.of systems are asked. A row stands tall where many of them point to that matter at once. The red line is today, and gold marks the strongest stretches of the whole life. This shows agreement between ways of counting; it is no promise that a thing will happen.])
  let (lw, hh) = (36mm, 15mm)
  for r in d.rows { block(breakable: false, spacing: 1.6mm, grid(columns: (lw, 1fr, 16mm), column-gutter: 2mm, align(bottom, box(height: hh, align(bottom, fig(weight: 600, size: 9pt, r.name)))), layout(s => { let w = s.width; let n = r.line.len(); box(width: w, height: hh, clip: true, {
    for p in r.peaks { place(dx: p.at(0) / 100 * w, rect(width: calc.max(0.8mm, (p.at(1) - p.at(0)) / 100 * w), height: hh, fill: haldi)) }
    place(polygon(fill: neel.lighten(25%), (0mm, hh), ..r.line.enumerate().map(((i, v)) => ((i + 0.5) / n * w, hh - calc.max(0, v - 0.15) / 0.72 * hh)), (w, hh)))
    place(dy: hh - 0.3mm, line(length: w, stroke: 0.4pt + neel)); if d.now > 0 and d.now < 100 { place(dx: d.now / 100 * w, line(angle: 90deg, length: hh, stroke: 1pt + kumkum)) } }) }), align(bottom, box(height: hh, align(bottom, lab([now #r.here of #d.of], size: 7.5pt)))))) }
  grid(columns: (lw, 1fr, 16mm), column-gutter: 2mm, lab("age"), grid(columns: (1fr,) * 10, ..range(10).map(i => lab(size: 7pt, str(i * 10)))), [])
  [== The next fifteen years]
  let cells = d.rows.map(r => block(breakable: false, { set par(leading: 0.5em); block(above: 0mm, below: 2.2mm, text(font: sans, weight: 700, size: 10pt, r.name)); for p in r.next { block(above: 0mm, below: 2.4mm, { fig(weight: 600, [#p.from to #p.to]); h(1.6mm); fig([#p.count of #d.of]); if p.rare != "" { h(1.2mm); lab(fill: patta, p.rare) }; linebreak(); lab(p.who.join("; "), size: 7.3pt) }) } }))
  grid(columns: (1fr, 1fr), column-gutter: 8mm, row-gutter: 5mm, ..cells)
  lab([Asked: #d.names.join(", ").])
}
