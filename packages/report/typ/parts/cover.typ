#import "../kit.typ": *
// A haldi page, as the first page of a birth scroll is touched with turmeric. The wheel is this person's own sky.
#let wheel(w, size, sign: 9pt, nak: 5.6pt, graha: 9pt, ink: neel) = {
  let u = size / 210
  box(width: size, height: size, {
    place(image(bytes(w.svg), format: "svg", width: size, height: size))
    for t in w.words {
      let b = if t.k == "nak" { text(font: sans, size: nak, fill: ink, t.t) } else if t.k == "sign" { text(font: serif, size: sign, fill: kumkum, t.t) } else { text(font: sans, size: graha, weight: 600, fill: if t.k == "sun" { white } else { neel }, t.t) }
      at((t.x + 105) * u, (t.y + 105) * u, rotate(t.a * 1deg, b), w: 60mm, h: 20mm)
    }
  })
}
#let show-part(D) = page(margin: 0mm, background: rect(width: 100%, height: 100%, fill: haldi), footer: none, {
  let c = D.cover
  rails
  if c.at("pair", default: false) {
    place(top + left, dx: 18mm, dy: 26mm, block(width: 174mm, grid(columns: (1fr, 1fr), column-gutter: 8mm, ..c.two.enumerate().map(((i, p)) => align(if i == 0 { left } else { right }, { text(font: serif, size: 32pt, fill: neel, p.name); linebreak(); v(0.5mm); text(font: sans, size: 11.5pt, weight: 600, fill: neel)[#p.date, #p.time]; linebreak(); text(font: sans, size: 11pt, fill: neel, p.place); linebreak(); text(font: sans, size: 9.5pt, fill: kumkum, p.ring) })))))
  } else { place(top + center, dy: 20mm, {
    if c.invocation != none { block(text(font: serif, size: 11.5pt, fill: kumkum, c.invocation.split("\n").join(linebreak()))); v(5mm) }
    if c.name != "" { block(width: 170mm, text(font: serif, size: 34pt, fill: neel, c.name)) } else { text(font: serif, size: 34pt, fill: neel, c.heading) }
    v(2.5mm)
    text(font: sans, size: 13pt, weight: 600, fill: neel)[#c.date, #c.time]
    linebreak(); v(0.5mm)
    text(font: sans, size: 12pt, fill: neel, c.place)
  }) }
  place(top + center, dy: 79mm, wheel(c, 196mm, sign: 9.5pt, nak: 6pt, graha: 9.5pt))
  place(bottom + left, dx: 18mm, dy: -13mm, text(font: sans, size: 9pt, fill: neel, if D.from != none { [*#D.from.name* #h(1.5mm) #D.from.lines.join(", ")] } else { [AstroGanit] }))
  place(bottom + right, dx: -18mm, dy: -13mm, text(font: sans, size: 9pt, fill: neel)[Made #D.made])
})
