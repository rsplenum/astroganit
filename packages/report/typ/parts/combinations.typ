#import "../kit.typ": *
#let show-part(d, D) = {
  [Of #d.rules rules drawn from the books, #(d.list.len() + d.quiet.len()) combinations hold here. #if d.left > 0 [#d.left statements about death, illness or disgrace are not printed. An astrologer may ask for them.]]
  v(4mm)
  for y in d.list {
    block(breakable: false, above: 6.5mm, {
      grid(columns: (1fr, 50mm), column-gutter: 7mm, {
        text(font: sans, weight: 800, size: 12.5pt, y.name); if y.how != "" { h(3mm); lab(y.how, size: 8.5pt) }
        v(-1mm)
        for s in y.says { par({ if s.tone == "hard" { box(width: 1.8mm, height: 1.8mm, fill: kumkum) } else if s.tone == "good" { box(width: 1.8mm, height: 1.8mm, fill: patta) } else { box(width: 1.8mm, height: 1.8mm, stroke: 0.7pt + neel) }; h(1.8mm); s.text; h(1.5mm); lab(s.where) }) }
        if y.verse != none { block(above: 2.6mm, text(size: 10.5pt, fill: soft, y.verse.split("\n").join(linebreak()))) }
      }, { set text(font: sans, size: 8pt); set par(leading: 0.5em, spacing: 0.65em); for b in y.because { par(b) }; if y.hold != "" { par(text(fill: kumkum, y.hold)) } })
    })
  }
  if d.quiet.len() > 0 {
    [== Combinations the books leave without a name]
    chart-table((1fr, 62mm, 33mm), ("What follows", "Because", "Where, and how rare"), d.quiet.map(q => (tone(q.tone, text(weight: 400, q.text)), q.because, [#q.where #if q.how != "" { linebreak(); dim(q.how) }])), size: 8.2pt)
  }
}
