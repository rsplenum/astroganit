#import "../kit.typ": *
#let show-part(d, D) = if d.at("out", default: false) [The day chosen stands outside the 120 years.] else {
  let say((says, at, why), s: 9.8pt) = block(breakable: false, above: 2.6mm, below: 0mm, { set par(leading: 0.52em); text(size: s, says); linebreak(); text(font: sans, size: 7.4pt, fill: soft, [#why. ] + text(fill: kumkum, at)) })
  let col(list, head, fill, s: 9.8pt, shut: 0) = { text(font: sans, weight: 700, size: 9pt, fill: fill, head); if list.len() == 0 { block(above: 2.6mm, lab(size: 8pt)[Nothing else.]) }; for l in list { say(l, s: s) }; if shut > 0 { block(above: 2.6mm, lab(size: 8pt)[#shut #if shut == 1 [line] else [lines] on illness, death or disgrace left out.]) } }
  let weigh(n) = { let t = calc.max(1, n.at(0) + n.at(1)); box(width: 34mm, height: 2mm, baseline: -0.2mm, { place(rect(width: 34mm * n.at(0) / t, height: 2mm, fill: patta)); place(dx: 34mm * n.at(0) / t, rect(width: 34mm * n.at(1) / t, height: 2mm, fill: kumkum)) }); h(2mm); lab(size: 7.8pt)[#n.at(0) for, #n.at(1) against] }
  let chip(g) = box(width: 3.2mm, height: 3.2mm, baseline: 0.3mm, fill: hue.at(g), stroke: 0.5pt + neel)
  block(width: 100%, fill: gold-wash, inset: 5mm, {
    chip(d.big.g); h(2mm); text(font: serif, size: 17pt)[#d.big.name]; h(3mm); fig(size: 10pt, weight: 600)[#d.big.from to #d.big.to]; h(1fr); weigh(d.big.n)
    v(2mm); grid(columns: (1fr, 1fr), column-gutter: 8mm, col(d.big.good, "It gives", patta), col(d.big.hard, "It asks", kumkum, shut: d.big.shut))
  })
  v(5mm)
  for (i, p) in d.list.enumerate() {
    block(breakable: false, width: 100%, above: 4.5mm, below: 0mm, {
      line(length: 100%, stroke: if p.here { 1.2pt + neel } else { 0.4pt + line-c })
    })
    block(breakable: i == 0, width: 100%, above: 2.4mm, below: 0mm, {
      chip(p.m); h(0.8mm); chip(p.p); h(2mm); text(font: serif, size: if p.here { 14pt } else { 12pt }, p.name); h(3mm); fig(size: 9pt, weight: 600)[#p.from to #p.to]; if p.here { h(3mm); text(font: sans, size: 8.5pt, weight: 700, fill: kumkum)[now] }; h(1fr); if p.n.sum() > 0 { weigh(p.n) } else { lab(size: 7.8pt, if p.shut > 0 [Only lines on illness or death, left out here] else [No line fits this chart]) }
      if p.n.sum() > 0 { v(0.6mm) }; grid(columns: (1fr, 1fr), column-gutter: 8mm, ..if p.here { (col(p.good, "For", patta), col(p.hard, "Against", kumkum, shut: p.shut)) } else { (p.good.map(say.with(s: 9.2pt)).join(), p.hard.map(say.with(s: 9.2pt)).join()) })
      if p.here and d.thirds.len() > 0 { v(3.5mm); chart-table((26mm, 48mm, 1fr), ("Its parts", "From and to", "Parashara, chapter 61"), d.thirds.map(((a, b, c, t)) => (strong(a), b, tone(t, c)))) }
    })
  }
  v(5mm); lab(size: 8pt)[Left is good, right is hard. A great period sets the ground and its part sets the turn of events; the books ask that both be read with the strength of the planet and with the other systems in this report.#if not d.grave [ Lines on death and illness are left out here.]]
}
