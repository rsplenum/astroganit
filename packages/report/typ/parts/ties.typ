#import "../kit.typ": *
#let show-part(d, D) = {
  let size = 122mm; let u = size / 232
  grid(columns: (size, 1fr), column-gutter: 5mm, align: horizon, box(width: size, height: size, {
    place(image(bytes(d.wheel.svg), format: "svg", width: size))
    for t in d.wheel.words {
      let b = if t.k == "sign" { text(font: sans, size: 6.6pt, fill: kumkum, t.t) } else if t.k == "house" { text(font: sans, size: 8pt, weight: 700, t.t) } else if t.k == "now" { box(fill: haldi, outset: 1mm, text(font: sans, size: 8pt, weight: 800, t.t)) } else { text(font: sans, size: 6.6pt, weight: 700, fill: if t.k == "sun" { white } else { neel }, t.t) }
      at((t.x + 116) * u, (t.y + 116) * u, b, w: 30mm, h: 8mm)
    }
  }), {
    set text(size: 9.5pt); set par(leading: 0.6em)
    d.why; v(3mm)
    text(font: sans, size: 8.5pt, fill: soft)[From the centre out: counted from the ascendant, the Moon, the Sun. Green houses have more for them than against, red the other way. The gold frame is the house of this year of life. Small red figures are the signs, 1 for Aries.]
    v(3mm); if d.good.len() > 0 { green[*Well placed*]; linebreak(); d.good.join(", "); [.] }
    v(2mm); if d.hard.len() > 0 { red[*Pressed*]; linebreak(); d.hard.join(", "); [.] }
  })
  [== A house to each year]
  block(width: 130mm)[The wheel turns one house a year from birth. The house reached is read as that year's ascendant, by all three counts.]
  chart-table((16mm, 30mm, 16mm, 1fr, 62mm), ("Age", "From", "House", "Of", "For and against"), d.years.map(r => (strong(r.at(0)), r.at(1), r.at(2), r.at(3), { let n = calc.max(1, r.at(4) + r.at(5)); box(width: 38mm, height: 2.2mm, baseline: -0.1mm, { place(rect(width: 38mm * r.at(4) / n, height: 2.2mm, fill: patta)); place(dx: 38mm * r.at(4) / n, rect(width: 38mm * r.at(5) / n, height: 2.2mm, fill: kumkum)) }); h(2mm); lab(size: 7.6pt)[#r.at(4) : #r.at(5)] })), mark: (0,))
  pagebreak(weak: true)
  [== Friend and foe]
  block(width: 130mm)[Above, the friendship a planet is born with. Below it in colour, what that becomes in this chart, once the places of the two are added.]
  let word = ("bitter foe", "foe", "even", "friend", "great friend"); let tint = (rgb("#f4b9c3"), red-wash, white, green-wash, rgb("#a9dcc6"))
  table(columns: (26mm, ..(1fr,) * 7), stroke: 0.4pt + line-c, inset: (x: 1mm, y: 1.5mm), align: center + horizon,
    [], ..d.tags.map(t => text(font: sans, size: 8pt, weight: 700, fill: kumkum, t)),
    ..d.friends.map(r => (align(left, text(font: sans, size: 8.5pt, weight: 700, r.n)), ..r.row.map(v => if v == none { table.cell(fill: wash)[] } else { table.cell(fill: tint.at(v.at(1) + 2), { set par(leading: 0.35em); lab(size: 6.6pt, ("foe", "even", "friend").at(v.at(0) + 1)); linebreak(); text(font: sans, size: 7.6pt, weight: 600, word.at(v.at(1) + 2)) }) }))).flatten())
  lab(size: 8pt)[Read along a row: how that planet regards each of the others.]
  let shade(v) = { let t = calc.min(1, v / 60); color.mix((haldi, t * 75%), (white, 100% - t * 75%)) }
  let grid-of(heads, rows, net) = table(columns: (26mm, ..(1fr,) * heads.len()), stroke: 0.4pt + line-c, inset: (x: 1mm, y: 1.3mm), align: center + horizon,
    [], ..heads.map(t => text(font: sans, size: 8pt, weight: 700, fill: kumkum, t)),
    ..rows.map(((n, r)) => (align(left, text(font: sans, size: 8.5pt, weight: 700, n)), ..r.map(v => if v == none { table.cell(fill: wash)[] } else { table.cell(fill: shade(v), fig(size: 8pt, if v == 0 { dim[0] } else { str(v) })) }))).flatten(),
    align(left, lab(size: 8pt)[Help less harm]), ..net.map(v => text(font: sans, size: 8pt, weight: 700, fill: if v > 0 { patta } else if v < 0 { kumkum } else { soft }, if v > 0 [+#v] else [#v])))
  v(3mm); [== How strongly each looks at the others]
  block(width: 130mm)[Out of sixty, by the true angle between them. The planet at the left looks; the one above is looked at.]
  grid-of(d.tags, d.looks.planets, d.looks.net)
  v(3mm); [== And at the houses]
  grid-of(range(1, 13).map(str), d.looks.houses, d.looks.nets)
  grid(columns: (1fr, 62mm), column-gutter: 7mm, { [== Stars each planet looks at]
    chart-table((auto, auto, 1fr), ("", "In", "Looks at"), d.stars.map(r => (text(weight: 600, r.at(0)), r.at(1), r.at(2).map(q => if q.at(1) == "" { q.at(0) } else { strong(q.at(0) + " (" + q.at(1) + ")") }).join(", "))), size: 7.8pt, pad: 0.7mm) }, { [== Stars they kick]
    chart-table((auto, 1fr, auto), ("", "Star", "Who stands there"), d.kicks.map(r => (text(weight: 600, r.at(0)), r.at(1), r.at(2))), size: 7.8pt, pad: 0.7mm) })
}
