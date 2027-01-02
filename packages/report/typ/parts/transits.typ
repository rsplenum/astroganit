#import "../kit.typ": *
#let show-part(d, D) = {
  grid(columns: (56mm, 1fr), column-gutter: 7mm, { kundli(d.sky, D.L, style: D.style, size: 56mm); lab([The sky on #d.on, in this chart's houses.]) }, {
    text(font: sans, weight: 700, size: 10pt)[On #d.on]; v(-1mm)
    grid(columns: (17mm, 1fr), row-gutter: 2mm, column-gutter: 2mm, ..d.rows.filter(r => r.text != "").map(r => (fig(weight: 600, r.n), { text(size: 9.2pt, [#r.text. ]); tone(r.tone, text(font: sans, size: 8pt, r.v)); if r.by != "" { lab([ by #r.by]) } })).flatten())
    if d.left > 0 { v(1mm); lab([#d.left more lines speak of the body and are left out.]) }
  })
  v(2mm)
  chart-table((auto, 1fr, auto, auto, auto, auto, auto, auto, auto, auto), ("", "Now at", "Star", "From Moon", "From asc.", "Star count", "Points", "All", "Metal", "Until"), d.rows.map(r => (text(weight: 600, r.n), r.at, r.nak, str(r.moon), str(r.asc), if r.good { r.tara } else { red(r.tara) }, r.pts, r.sarva, r.metal, r.until)), size: 8pt)
  if d.asks.len() > 0 {
    [== What else the book asks of each]
    block(below: 3.5mm)[Phaladeepika weighs each passing planet by more than its house: its points, who looks at it, the limb it touches, the stars it strikes, and what it does when its own period is running. Slowest first.]
    let head(p) = { line(length: 100%, stroke: 0.5pt + neel); v(0.8mm); box(width: 3.2mm, height: 3.2mm, baseline: 0.3mm, fill: hue.at(p.g), stroke: 0.5pt + neel); h(2mm); text(font: serif, size: 12pt, p.n); h(2.5mm); lab(p.sub, size: 8pt); if p.lord { h(2.5mm); text(font: sans, size: 8pt, weight: 700, fill: kumkum)[its period runs] } }
    spread(d.asks.map(p => (head: head(p), units: p.lines.map(says.with(size: 9.2pt)))), lead: 5mm, under: 2.6mm)
    if d.shut > 0 { v(2mm); lab([#d.shut lines on illness, death or disgrace are left out.]) }
    v(3mm)
  }
  [== Saturn and the Moon, through life]
  let kinds = (("Sade sati", "sade-sati"), ("Fourth", "ardhashtama"), ("Eighth", "ashtama"), ("Seventh, tenth", "kantaka"))
  age-scale(0)
  for (n, k) in kinds { life-strip(n, "", d.saturn.filter(s => s.id == k).map(s => (n: "", a: calc.max(0, s.a), z: calc.min(100, s.z), g: if k == "sade-sati" { "Sa" } else if k == "kantaka" { "Ra" } else { "Ma" }, on: false)), d.now, h: 4.6mm) }
  let ss = d.saturn.filter(s => s.id == "sade-sati")
  grid(columns: (1fr,) * calc.max(1, calc.min(3, ss.len())), column-gutter: 6mm, row-gutter: 4mm, ..ss.slice(0, calc.min(3, ss.len())).map(s => block(breakable: false, { fig(weight: 700, size: 9.5pt, [Sade sati, round #s.round]); linebreak(); lab([#s.from to #s.to, age #calc.floor(s.a) to #calc.floor(s.z)]); v(-1mm)
    grid(columns: (auto, 1fr, auto), column-gutter: 2mm, row-gutter: 1.3mm, ..s.parts.map(p => (fig(size: 7.8pt, p.at(1)), lab(size: 7.5pt, p.at(2)), lab(size: 7.5pt, p.at(3)))).flatten()) })))
  block(breakable: false, { [== Jupiter and Saturn on the same house]
  block(below: 3mm, [When both of them hold or look at a house, its matters are held to be ready to move. Twenty years from #d.year.])
  layout(s => { let w = s.width - 9mm; block(width: s.width, height: 12 * 4.4mm + 5mm, { for y in range(0, 21, step: 2) { place(dx: 9mm + y / 20 * w, dy: 4mm, line(angle: 90deg, length: 12 * 4.4mm, stroke: 0.3pt + line-c)); if y < 20 { place(dx: 9.5mm + y / 20 * w, lab(size: 7pt, str(d.year + y))) } }; for h in range(12) { place(dy: 4.4mm + h * 4.4mm, fig(size: 8pt, weight: 600, str(h + 1))); place(dx: 9mm, dy: 4mm + (h + 1) * 4.4mm, line(length: w, stroke: 0.25pt + line-c)) }
    for t in d.two { place(dx: 9mm + calc.max(0, t.a) * w, dy: 4.5mm + (t.h - 1) * 4.4mm, rect(width: (calc.min(1, t.z) - calc.max(0, t.a)) * w, height: 3.5mm, fill: if t.both { haldi } else { rgb("#a9d8c5") })) } }) })
  lab([Gold: one of the two stands in the house. Green: both look at it.]) })
  let sign-of(t) = if t.k == "road" { text(font: sans, size: 5.4pt, weight: 700, fill: white, t.t) } else if t.k == "sign" { box(width: 15mm, align(right, text(font: sans, size: 6.2pt, t.t))) } else if t.k == "birth" { text(font: sans, size: 6.4pt, weight: 700, t.t) } else { text(font: sans, size: 6.4pt, t.t) }
  let shifted(r) = { let q = r; q.words = r.words.map(w => if w.k == "sign" { w.x = w.x - 52; w } else { w }); q }
  block(breakable: false, width: 100%, { [== The roads of the planets, a year]
    block(below: 2mm, width: 150mm)[Dashed lines are the birth planets. A dot is a planet coming to one of them; a ring, two planets meeting; a small bar, a turning.]
    worded(shifted(d.roads.at(0)), 174mm, sign-of) })
  // A year with many events leaves less room for the drawing above them.
  let lines = calc.max(..d.months.map(c => c.map(m => m.list.len() + 1.7).sum(default: 0)))
  block(breakable: false, width: 100%, { [== And twelve years, for the slow ones]; worded(shifted(d.roads.at(1)), calc.clamp(148 - (lines - 26) * 4.5, 104, 148) * 1mm, sign-of) })
  [== The year ahead]
  grid(columns: (1fr,) * 3, column-gutter: 6mm, ..d.months.map(c => for m in c { block(breakable: false, below: 3mm, { text(font: sans, weight: 700, size: 9pt, fill: kumkum, m.m); v(-1.6mm); grid(columns: (11mm, 1fr), row-gutter: 1.35mm, ..m.list.map(e => (lab(size: 7.8pt, e.d), fig(size: 8pt, weight: if e.k == "contact" { 600 } else { 400 }, e.t))).flatten()) }) }))
  grid(columns: (1.9fr, 1fr), column-gutter: 7mm, { [== The next eclipses]; chart-table((auto, auto, auto, 1fr, auto, auto, auto), ("Date", "Of", "Sign", "Star", "Moon", "Asc.", "Near"), d.eclipses.slice(0, calc.min(7, d.eclipses.len())), size: 8pt) }, { [== Going backward]; chart-table((1fr, auto, auto), ("", "From", "To"), d.back.slice(0, calc.min(7, d.back.len())), size: 8pt) })
}
