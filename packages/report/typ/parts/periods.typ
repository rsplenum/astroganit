#import "../kit.typ": *
#let show-part(d, D) = {
  grid(columns: (1fr,) * 3, column-gutter: 6mm, row-gutter: 5.5mm, ..d.maha.map(m => block(breakable: false, {
    box(width: 100%, fill: hue.at(m.g), stroke: if m.on { 1.2pt + kumkum } else { none }, inset: (x: 1.6mm, y: 1.3mm), { text(font: sans, weight: 800, size: 11pt, m.name); h(1fr); lab(fill: neel, [age #m.age to #m.toAge]) })
    v(-2.4mm); lab([#m.from to #m.to]); v(-1.6mm)
    grid(columns: (1fr, auto), row-gutter: 1.35mm, lab([part], size: 7pt), align(right, lab([until], size: 7pt)), ..m.subs.map(((n, t, on, gone)) => { let c = if gone { line-c } else { neel }; (box(fill: if on { haldi }, outset: (x: 0.8mm, y: 0.8mm), fig(size: 8.6pt, weight: if on { 700 } else { 400 }, fill: c, n)), align(right, box(fill: if on { haldi }, outset: (x: 0.8mm, y: 0.8mm), fig(size: 8.6pt, weight: if on { 700 } else { 400 }, fill: c, t)))) }).flatten())
  })))
  for t in d.third {
    pagebreak(weak: true)
    [== The period of #t.name, to the third level]
    block(below: 3mm, lab([#t.from to #t.to. Each date is when that part begins.], size: 8.5pt))
    grid(columns: (1fr,) * 3, column-gutter: 6mm, row-gutter: 4.6mm, ..t.subs.map(a => block(breakable: false, {
      box(width: 100%, stroke: (bottom: 1.6pt + hue.at(a.g)), fill: if a.on { gold-wash }, inset: (x: 1mm, y: 1mm), { fig(weight: 700, size: 9.5pt, [#t.name, #a.name]) }); v(-2mm)
      grid(columns: (1fr, auto), row-gutter: 1.3mm, ..a.subs.map(((n, f, on)) => (box(fill: if on { haldi }, outset: (x: 0.8mm, y: 0.8mm), fig(size: 8.3pt, weight: if on { 700 } else { 400 }, n)), align(right, box(fill: if on { haldi }, outset: (x: 0.8mm, y: 0.8mm), fig(size: 8.3pt, f))))).flatten())
    })))
  }
  pagebreak(weak: true)
  [== Other counts by star, day and planet]
  block(below: 2.5mm, [Each strip is a life from birth to a hundred, read by another rule. The red line is today. Counts that the books keep for other births are named at the end, with the reason.])
  for r in d.use { life-strip(r.name, r.source, r.list, d.now) }
  if d.not.len() > 0 { [== Kept for other births]; chart-table((38mm, 1fr), ("Count", "Why it is not read here"), d.not, size: 8pt, pad: 0.9mm) }
}
