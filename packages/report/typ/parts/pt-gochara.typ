#import "../kit.typ": *
#let show-part(d, D) = {
  grid(columns: (52mm, 1fr), column-gutter: 6mm, { kundli(d.sky, D.L, style: D.style, size: 52mm); v(-1mm); text(font: serif, size: 12pt, d.on) },
    snug(d.heads, d.rows, size: 8.4pt, bold: (0,), pad: 1.6mm))
  v(4mm)
  grid(columns: (1fr,) * 3, column-gutter: 6mm, ..d.walk.map(w => block(breakable: false, { block(below: 2mm, text(font: serif, size: 13pt, w.name)); snug((d.walkHeads.at(0), d.walkHeads.at(1), d.walkHeads.at(3)), w.list.map(r => (r.at(0), r.at(1), r.at(3))), on: w.list.enumerate().filter(((i, r)) => r.at(4)).map(((i, r)) => i), size: 8.4pt, pad: 1.2mm) })))
  heading(level: 2, d.satName)
  grid(columns: (1fr,) * 3, column-gutter: 6mm, row-gutter: 5mm, ..d.sat.map(s => block(breakable: false, width: 100%, { block(width: 100%, fill: if s.on { gold-wash } else { wash }, inset: 2mm, spacing: 1.5mm, { one-line(9.4pt, z => fig(size: z, weight: 700)[#s.from – #s.to]); v(-1.4mm); lab(size: 8pt)[#d.age #s.a–#s.z] }); snug(d.satHeads, s.parts.map(r => r.slice(0, 3)), on: s.parts.enumerate().filter(((i, r)) => r.at(3)).map(((i, r)) => i), size: 7.8pt, pad: 1mm) })))
}
