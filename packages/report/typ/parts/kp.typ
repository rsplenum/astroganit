#import "../kit.typ": *
#let show-part(d, D) = if d.none [The houses of this system cannot be drawn so near the pole.] else {
  grid(columns: (56mm, 1fr), column-gutter: 7mm, { kundli(d.chart, D.L, style: D.style, size: 56mm); lab([Krishnamurti's ayanamsa, #d.ayan. Point of fortune: #d.fortuna.]) },
    chart-table((auto, 1fr, auto, auto, auto, auto, auto), ("Cusp", "At", "Sign", "Star", "Sub", "Sub-sub", "No."), d.cusps.map(r => r.enumerate().map(((i, c)) => if i == 4 { text(weight: 700, c) } else { c })), size: 8pt, pad: 0.85mm))
  [== What is promised]
  chart-table((1fr, auto, auto, auto, auto, auto, auto, 46mm), ("Matter", "Cusp", "Its sub lord", "For", "Against", "Verdict", "Spoken by", "Next whole spans"), d.asks.map(q => (text(weight: 600, q.n), q.cusp, q.sub, q.f, q.a, { tone(q.tone, q.v); if q.delay { lab([ late]) } }, q.who, for w in q.when { block(spacing: 1mm, text(size: 7.3pt, w)) })), size: 7.8pt, pad: 1mm)
  lab([The sub lord of the cusp decides. "For" and "against" are houses it speaks for. A whole span is a time when the three running lords between them carry every house the matter needs. This is one school's answer, and the others need not agree.])
  [== Planets]
  chart-table((auto, 1fr, auto, auto, auto, auto, auto, auto), ("", "At", "Star lord", "Sub lord", "Sub-sub", "House", "Rules", "Speaks for"), d.planets.map(r => r.enumerate().map(((i, c)) => if i in (0, 3) { text(weight: 700, c) } else { c })), size: 8pt, pad: 0.9mm)
  grid(columns: (1.25fr, 1fr), column-gutter: 8mm, { [== Who speaks for each house]; chart-table((auto, 1fr, auto, 1fr, auto, auto), ("House", "In the star of who sits there", "Sits there", "In the star of its lord", "Lord", "By the nodes"), d.houses, size: 7.8pt, pad: 0.9mm) }, { [== The four steps]; chart-table((auto, 1fr, 1fr, 1fr, 1fr), ("", "Itself", "Star lord", "Sub lord", "Its star lord"), d.steps.map(r => r.enumerate().map(((i, c)) => if i == 0 { text(weight: 700, c) } else { c })), size: 7.4pt, pad: 0.9mm); lab([In brackets: houses given only weakly.]) })
  [== How the cusps hang together]
  block(width: 130mm, below: 2.5mm)[A house works through the sub lord of its cusp, and so is tied to every house that planet speaks for.]
  chart-table((auto, auto, 1fr, 1fr, 1fr, 1fr), ("House", "Sub lord", "Ties it to", "Has the same sub lord as", "That planet is star lord of", "and sub-sub lord of"), d.links.map(r => r.enumerate().map(((i, c)) => if i == 1 { text(weight: 700, c) } else { c })), size: 8pt, pad: 0.9mm)
  if d.ruling.len() > 0 { [Ruling planets at #d.now, when this report was made: #d.ruling.map(r => r.at(1) + " (" + r.at(0) + ")").join(", ").] }
}
