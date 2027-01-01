#import "../kit.typ": *
#let pic(s, w) = {
  let u = w / s.w
  block(width: w, height: s.h * u, {
    place(image(bytes(s.svg), format: "svg", width: w, height: s.h * u))
    for t in s.words {
      let b = text(font: sans, size: t.size * u, fill: rgb(t.fill), weight: if t.bold { 700 } else { 400 }, top-edge: "baseline", bottom-edge: "baseline", t.t)
      let side = if t.anchor == "middle" { center } else if t.anchor == "end" { right } else { left }
      let x = t.x * u - if side == center { 40mm } else if side == right { 80mm } else { 0mm }
      place(dx: x, dy: t.y * u, if t.turn == 0 { box(width: 80mm, height: 0mm, align(side, b)) } else { rotate(t.turn * 1deg, origin: left + top, box(width: 80mm, height: 0mm, align(left, b))) })
    }
  })
}
#let name(dev, b, rest) = { text(font: serif, size: 14pt, dev); linebreak(); [*#b*#rest] }
#let tint(v) = if v == none { line-c } else if v { patta } else { kumkum }
#let show-part(d, D) = {
  name([सर्वतोभद्र], "Sarvatobhadra", [, auspicious on every side]); v(1mm)
  align(center, pic(d.sbc, 134mm)); v(1mm)
  grid(columns: (62mm, 1fr), column-gutter: 7mm,
    { [Each planet on the rim looks across the board: a fast one to its left, a backward one to its right, a middling one straight ahead. What its line meets, it strikes.]; parbreak(); lab([North is at the top. Gold: the birth star, sign and tithi. Red lines are harsh planets, green ones kind.], size: 8pt) },
    { strong(d.said); v(1.5mm)
      for r in d.strikes { block(spacing: 2.2mm, grid(columns: (19mm, 1fr), text(font: sans, size: 9pt, weight: 700, fill: tint(not r.at(4)), r.at(0)), { text(size: 9.4pt, r.at(3)); lab([ (#r.at(1), strikes the #r.at(2))], size: 8pt) })) } })
  pagebreak(weak: true)
  grid(columns: (1fr, 88mm), column-gutter: 7mm,
    { name([कोटचक्र], "The fort", [, from the birth star]); parbreak()
      [Three walls and four pillars. At each corner the stars walk in, stand at a pillar and walk out again. Kind planets inside guard it; harsh planets inside open its gates.]; v(2mm)
      text(font: sans, weight: 800, size: 22pt, fill: if d.verdict in ("Safe", "Holds") { patta } else if d.verdict == "Undecided" { neel } else { kumkum }, d.verdict); linebreak(); d.fort },
    pic(d.wall, 88mm))
  v(3mm)
  grid(columns: (1fr, 1fr), column-gutter: 6mm, align: bottom, pic(d.sun, 84mm), pic(d.moon, 78mm))
  grid(columns: (1fr, 1fr), column-gutter: 6mm, name([सूर्यकालानल], "Surya Kalanala", [: the Sun's star at the foot of the middle staff]), name([चन्द्रकालानल], "Chandra Kalanala", [: the day's star on the eastern trident]))
  v(3mm)
  text(font: sans, weight: 700, size: 11pt)[Where #d.star falls]
  v(1mm)
  grid(columns: (1fr, 1fr), column-gutter: 6mm, row-gutter: 2.6mm, ..d.small.map(r => grid(columns: (3mm, 1fr), column-gutter: 2mm, box(width: 2.4mm, height: 2.4mm, fill: tint(r.at(5)), baseline: -0.6mm), { text(font: sans, size: 9pt, weight: 700, r.at(0)); if r.at(2) != "" { lab([ star #r.at(2)], size: 8pt) }; lab([, #r.at(1)], size: 8pt); linebreak(); text(size: 9.4pt)[#r.at(3): #r.at(4)] })))
  v(1fr)
  lab([Drawn from Narapati Jayacharya with Harivansha's Jayalakshmi. The sky is that of #d.date. These wheels turn with the sky; the workbench draws them for any day.], size: 8pt)
}
