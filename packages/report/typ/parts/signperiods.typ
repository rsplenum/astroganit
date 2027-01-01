#import "../kit.typ": *
#let show-part(d, D) = {
  if d.run != "" { block(below: 4mm, d.run) }
  grid(columns: (1fr, 1fr), column-gutter: 9mm, ..d.open.map(s => {
    heading(level: 2, s.name); block(above: 1mm, below: 3mm, text(size: 9pt, s.about))
    let on = s.list.position(p => p.on)
    chart-table((1fr, auto, auto, auto, auto), ("Sign", "House", "Holds", "From", "Age"), s.list.map(p => (box(fill: hue.at(p.g), outset: (x: 0.8mm, y: 0.7mm), text(weight: 600, p.n)), str(p.h), p.in, p.from, str(p.a) + " to " + str(p.z))), mark: if on == none { () } else { (on,) }, size: 8.3pt)
    for p in s.list { if p.subs.len() > 0 { block(breakable: false, above: 4mm, { text(font: sans, weight: 700, size: 9.5pt, [Inside #p.n]); v(-1mm); grid(columns: (1fr, auto), row-gutter: 1.35mm, ..p.subs.map(((n, f, on)) => (box(fill: if on { haldi }, outset: (x: 0.8mm, y: 0.8mm), fig(size: 8.3pt, weight: if on { 700 } else { 400 }, n)), align(right, fig(size: 8.3pt, f)))).flatten()) }) } }
  }))
  pagebreak(weak: true)
  [== The other counts by sign]
  block(below: 2.5mm, [A life from birth to a hundred, as in the last part. The red line is today. Each colour is the lord of the sign.])
  for r in d.use { life-strip(r.name, r.source, r.list, d.now) }
  if d.not.len() > 0 { [== Kept for other births]; chart-table((38mm, 1fr), ("Count", "Why it is not read here"), d.not, size: 8pt, pad: 0.9mm) }
  if d.left > 0 { v(1mm); lab([The books keep #d.left more of these only for reckoning the length of life. This report leaves them out.]) }
}
