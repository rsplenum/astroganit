#import "../kit.typ": *
#let show-part(d, D) = {
  for p in d.two { block(breakable: false, above: 6mm, { text(font: serif, size: 16pt, [#p.name's chart]); h(3mm); lab(size: 9pt, [on a partner. #p.of's Moon is in #p.moon.]); v(1mm)
    for r in p.rows { block(breakable: false, above: 2.6mm, below: 0mm, { line(length: 100%, stroke: 0.3pt + line-c); v(-1.6mm); grid(columns: (1fr, 16mm), column-gutter: 4mm, align: (left, right), { set par(leading: 0.5em); text(font: sans, size: 9.4pt, r.says); h(2mm); text(font: sans, size: 7.5pt, fill: kumkum, r.at) }, text(font: sans, weight: 800, size: 12pt, fill: if r.hit { patta } else { soft }, if r.hit [Yes] else [No]))
      v(-1mm); grid(columns: (..(1fr,) * 12, 32mm), column-gutter: 0.8mm, align: horizon, ..r.signs.enumerate().map(((i, q)) => box(width: 100%, height: 5mm, fill: if q.at(0) and q.at(1) { patta } else if q.at(0) { haldi } else { wash }, stroke: if q.at(1) { 1.1pt + neel } else { none }, align(center + horizon, text(font: sans, size: 6.8pt, fill: if q.at(0) and q.at(1) { white } else { neel }, d.short.at(i))))), align(right, lab(size: 8pt, [names #r.n of 12]))) }) } }) }
  v(4mm); lab(size: 8pt)[Gold: a sign the rule names. Outlined: where the partner's Moon is. Green: both.]
  v(3mm); for (s, w, m) in d.verses { verse(s, w, means: m) }
}
