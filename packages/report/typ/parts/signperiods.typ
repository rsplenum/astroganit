#import "../kit.typ": *
#let show-part(d, D) = {
  if d.run != "" { block(below: 4mm, d.run) }
  grid(columns: (1fr, 1fr), column-gutter: 9mm, ..d.open.map(s => {
    heading(level: 2, s.name); block(above: 1mm, below: 3mm, text(size: 9pt, s.about))
    let on = s.list.position(p => p.on)
    chart-table((1fr, auto, auto, auto, auto), ("Sign", "House", "Holds", "From", "Age"), s.list.map(p => (box(fill: hue.at(p.g), outset: (x: 0.8mm, y: 0.7mm), text(weight: 600, p.n)), str(p.h), p.in, p.from, str(p.a) + " to " + str(p.z))), mark: if on == none { () } else { (on,) }, size: 8.3pt)
    for p in s.list { if p.subs.len() > 0 { block(breakable: false, above: 4mm, { text(font: sans, weight: 700, size: 9.5pt, [Inside #p.n]); v(-1mm); grid(columns: (1fr, auto), row-gutter: 1.35mm, ..p.subs.map(((n, f, on)) => (box(fill: if on { haldi }, outset: (x: 0.8mm, y: 0.8mm), fig(size: 8.3pt, weight: if on { 700 } else { 400 }, n)), align(right, fig(size: 8.3pt, f)))).flatten()) }) } }
  }))
  if d.reads.len() > 0 {
    [== What these signs bring]
    block(below: 3.5mm)[Parashara reads the period of a sign from what stands in it and around it, counting the houses from that sign (Brihat Parashara Hora, chapter 50).]
    let head(p) = { line(length: 100%, stroke: 0.5pt + neel); v(0.8mm); box(width: 3.2mm, height: 3.2mm, baseline: 0.3mm, fill: hue.at(p.g), stroke: 0.5pt + neel); h(2mm); text(font: serif, size: 12.5pt, p.n); h(2.5mm); lab([#p.sys#if p.note != "" [, #p.note]. #p.when.], size: 8pt); if p.shut > 0 { h(1fr); lab([#p.shut on illness or loss left out], size: 7.2pt) } }
    spread(d.reads.map(p => (head: head(p), units: p.lines.map(says.with(size: 9.2pt)))), lead: 5mm, under: 2.6mm)
  }
  [== The other counts by sign]
  block(below: 2.5mm, [A life from birth to a hundred, as in the last part. The red line is today. Each colour is the lord of the sign.])
  for r in d.use { life-strip(r.name, r.source, r.list, d.now) }
  if d.not.len() > 0 { [== Kept for other births]; chart-table((38mm, 1fr), ("Count", "Why it is not read here"), d.not, size: 8pt, pad: 0.9mm) }
  if d.left > 0 { v(1mm); lab([The books keep #d.left more of these only for reckoning the length of life. This report leaves them out.]) }
}
