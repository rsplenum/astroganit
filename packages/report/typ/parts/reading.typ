#import "../kit.typ": *
#let strip(rank, w: 52mm) = box(width: w, height: 7mm, {
  place(dy: 3mm, line(length: w, stroke: 0.5pt + neel))
  for t in (0, 15, 78, 100) { place(dx: t / 100 * w, dy: 1.9mm, line(angle: 90deg, length: 2.2mm, stroke: 0.5pt + neel)) }
  place(dx: rank / 100 * w - 1.7mm, dy: 1.3mm, rotate(45deg, rect(width: 3.4mm, height: 3.4mm, fill: haldi, stroke: 0.7pt + neel)))
})
#let word(v) = if v == "flows" { good[Flows] } else if v == "steady" { text(weight: 600)[Steady] } else { bad[Asks for care] }
#let points(list, mark) = { set text(font: sans, size: 8.6pt); set par(leading: 0.5em, spacing: 0.62em); for e in list { grid(columns: (4mm, 1fr), box(height: 2mm, baseline: -0.15mm, for i in range(calc.min(3, calc.abs(e.weight))) { box(width: 1.25mm, height: 1.25mm, fill: if mark == "up" { patta } else if mark == "down" { kumkum } else { line-c }); h(0.3mm) }), e.text); v(-0.7mm) } }
#let show-part(d, D) = {
  block(width: 140mm, text(size: 15pt, { set par(leading: 0.6em); d.headline }))
  v(4mm)
  // All eight at a glance.
  grid(columns: (52mm, 52mm, 1fr, auto), row-gutter: 2.4mm, column-gutter: 5mm, align: horizon,
    ..d.areas.sorted(key: a => -a.rank).map(a => (link(label("area-" + a.id), text(font: sans, size: 10pt, weight: 600, a.title)), strip(a.rank), text(font: sans, size: 9pt, word(a.verdict)), lab[stronger than in #a.rank of 100 births])).flatten())
  v(3mm)
  [== Who this is]
  for s in d.nature { beside({ text(font: sans, weight: 600, size: 10.5pt, s.title); linebreak(); s.text }, s.because.join(linebreak())); v(1.5mm) }
  [== What is running now]
  for t in d.now { par(t) }
  for a in d.areas {
    v(5mm, weak: true)
    block(breakable: false, above: 7mm, {
      [#heading(level: 2, a.title) #label("area-" + a.id)]
      grid(columns: (auto, auto, 1fr), column-gutter: 5mm, align: horizon, text(font: sans, size: 10pt, word(a.verdict)), strip(a.rank), lab[Stronger than in #a.rank of 100 births. #if a.hold.at(0) > 30 and a.hold.at(1) > 30 [Holds if the birth time is half an hour out.] else [Would change if the birth was #{ let p = (); if a.hold.at(0) <= 30 { p.push(str(a.hold.at(0)) + " minutes earlier") }; if a.hold.at(1) <= 30 { p.push(str(a.hold.at(1)) + " minutes later") }; p.join(" or ") }.]])
      v(1mm); block(width: 130mm, text(size: 11.5pt, a.lead)); v(1.5mm)
      grid(columns: (1fr, 1fr), column-gutter: 7mm, { if a.up.len() > 0 { lab("For", fill: patta, size: 8.5pt); v(0.8mm); points(a.up, "up") } }, { if a.down.len() > 0 { lab("Against", fill: kumkum, size: 8.5pt); v(0.8mm); points(a.down, "down") }; if a.level.len() > 0 { v(1mm); lab("Neither", size: 8.5pt); v(0.8mm); points(a.level, "level") } })
      if a.throughout != "" or a.windows.len() > 0 or a.lighter.len() > 0 {
        v(1.8mm); block(fill: wash, inset: (x: 3mm, y: 2.4mm), width: 100%, { set text(font: sans, size: 8.6pt); set par(leading: 0.55em, spacing: 0.6em)
          text(weight: 600)[When it comes to the front]; h(2mm); a.throughout
          for w in a.windows { parbreak(); text(weight: 600, w.when); h(2mm); w.lords; h(2mm); text(fill: soft, w.why) }
          if a.windows.len() == 0 and a.lighter.len() > 0 { parbreak(); [Lighter stretches: #a.lighter.join("; ").] } })
      }
    })
  }
  [== Practice]
  for p in d.practice { beside({ text(font: sans, weight: 600, size: 10.5pt, p.name); linebreak(); p.text }, p.why); v(1.5mm) }
}
