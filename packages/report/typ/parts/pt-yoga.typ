#import "../kit.typ": *
#let show-part(d, D) = two-up(d.list.map(y => (none, (block(width: 100%, stroke: (left: 2.2pt + if y.hard { kumkum } else { patta }), inset: (left: 3mm, y: 0.6mm), {
  text(font: serif, size: 14pt)[#y.name #d.word]; if y.by != "" { h(2mm); lab(size: 8pt, y.by) }
  for (v, w, m) in y.verses { verse(v, w, size: 10.4pt, means: m) }
  if y.where.len() > 0 { block(above: 2mm, { set par(leading: 0.5em); text(font: sans, size: 7.8pt, fill: if y.hard { kumkum } else { soft }, y.where.map(w => box(w)).join(", ")) }) }
}),))), gap: 4.5mm)
