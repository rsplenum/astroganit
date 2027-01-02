#import "../kit.typ": *
#let show-part(d, D) = if d.at("out", default: false) [The day chosen stands outside the 120 years.] else {
  let shut(n) = if n > 0 { lab(size: 8pt)[#n #if n == 1 [line] else [lines] on illness, death or disgrace left out.] }
  let col(list, head, fill, n) = { text(font: sans, weight: 700, size: 9pt, fill: fill, head); v(1.4mm); if list.len() == 0 { lab(size: 8pt)[Nothing else.] } else { stack(spacing: 2.3mm, ..list.map(says.with(size: 9.8pt))) }; if n > 0 { v(1mm); shut(n) } }
  let chip(g) = box(width: 3.2mm, height: 3.2mm, baseline: 0.3mm, fill: hue.at(g), stroke: 0.5pt + neel)
  let head(p) = { line(length: 100%, stroke: if p.here { 1.2pt + neel } else { 0.4pt + line-c }); v(1mm)
    chip(p.m); h(0.8mm); chip(p.p); h(2mm); text(font: serif, size: if p.here { 14pt } else { 12pt }, p.name); h(3mm); fig(size: 9pt, weight: 600)[#p.from to #p.to]; if p.here { h(3mm); text(font: sans, size: 8.5pt, weight: 700, fill: kumkum)[now] }; h(1fr); if p.n.sum() > 0 { weigh(p.n) } else { lab(size: 7.8pt, if p.shut > 0 [Only lines on illness or death, left out here] else [No line fits this chart]) } }
  block(width: 100%, fill: gold-wash, inset: 5mm, {
    chip(d.big.g); h(2mm); text(font: serif, size: 17pt)[#d.big.name]; h(3mm); fig(size: 10pt, weight: 600)[#d.big.from to #d.big.to]; h(1fr); weigh(d.big.n)
    v(2mm); grid(columns: (1fr, 1fr), column-gutter: 8mm, col(d.big.good, "It gives", patta, 0), col(d.big.hard, "It asks", kumkum, d.big.shut))
  })
  v(5mm)
  let group(p) = (head: head(p), units: (p.good + p.hard + p.mixed).map(says.with(size: 9.2pt)) + if p.here and p.shut > 0 { (shut(p.shut),) } else { () })
  spread((group(d.list.at(0)),), under: 2.8mm)
  if d.thirds.len() > 0 { v(3.5mm); chart-table((26mm, 48mm, 1fr), ("Its parts", "From and to", "Parashara, chapter 61"), d.thirds.map(((a, b, c, t)) => (strong(a), b, tone(t, c)))) }
  v(5mm)
  spread(d.list.slice(1).map(group), lead: 5mm, under: 2.8mm)
  v(5mm); lab(size: 8pt)[A great period sets the ground and its part sets the turn of events; the books ask that both be read with the strength of the planet and with the other systems in this report.#if not d.grave [ Lines on death and illness are left out here.]]
}
