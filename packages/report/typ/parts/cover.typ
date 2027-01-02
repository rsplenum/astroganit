#import "../kit.typ": *
// A haldi page, as the first page of a birth scroll is touched with turmeric. The wheel is this person's own sky.
#let wheel(w, size, sign: 9pt, nak: 5.6pt, graha: 9pt, ink: neel, sign-ink: kumkum) = {
  let u = size / 210
  box(width: size, height: size, {
    place(image(bytes(w.svg), format: "svg", width: size, height: size))
    for t in w.words {
      let b = if t.k == "nak" { text(font: sans, size: nak, fill: ink, t.t) } else if t.k == "sign" { text(font: serif, size: sign, fill: sign-ink, t.t) } else { text(font: sans, size: graha, weight: 600, fill: if t.k == "sun" { white } else { neel }, t.t) }
      at((t.x + 105) * u, (t.y + 105) * u, rotate(t.a * 1deg, b), w: 60mm, h: 20mm)
    }
  })
}
/// The largest size at which the words fit the height given.
#let fit(sizes, width, height, make) = context { let n = sizes.len() - 1; for (i, z) in sizes.enumerate() { if measure(block(width: width, make(z))).height <= height { n = i; break } }; block(width: width, make(sizes.at(n))) }
#let grounds = (haldi: haldi, white: white, neel: neel, patta: patta, kumkum: kumkum)
/// The astrologer's own letterhead at the head of the cover.
#let letterhead(from, ink, soft-ink) = grid(columns: (auto, 1fr, auto), column-gutter: 5mm, align: horizon,
  if from.logo { image("/logo.png", height: 20mm, width: 34mm, fit: "contain") },
  fit((21pt, 18pt, 15.5pt, 13.5pt, 12pt), 84mm, 21mm, z => { set par(leading: 0.42em); stack(spacing: 2.8mm, text(font: serif, size: z, fill: ink, from.name), ..if from.title != "" { (text(font: sans, size: 10.5pt, fill: soft-ink, from.title),) }) }),
  align(right, { set par(leading: 0.55em); text(font: sans, size: 9.5pt, fill: ink, from.lines.join(linebreak())) }))
#let born(c, ink, mark, size: 34pt) = {
  if c.name != "" { fit((size, 30pt, 26pt, 22pt), 170mm, 15mm, z => text(font: serif, size: z, fill: ink, c.name)) } else { text(font: serif, size: size, fill: ink, c.heading) }
  v(2.5mm)
  text(font: sans, size: 13pt, weight: 600, fill: ink)[#c.date, #c.time]
  linebreak(); v(0.5mm)
  text(font: sans, size: 12pt, fill: ink, c.place)
}
#let two(c, ink, mark) = grid(columns: (1fr, 1fr), column-gutter: 8mm, ..c.two.enumerate().map(((i, p)) => align(if i == 0 { left } else { right }, { fit((32pt, 27pt, 23pt, 19pt, 16pt), 83mm, 24mm, z => { set par(leading: 0.4em); text(font: serif, size: z, fill: ink, p.name) }); v(1.5mm); text(font: sans, size: 11.5pt, weight: 600, fill: ink)[#p.date, #p.time]; linebreak(); text(font: sans, size: 11pt, fill: ink, p.place); linebreak(); text(font: sans, size: 9.5pt, fill: mark, p.ring) })))
#let show-part(D) = {
  let c = D.cover
  let F = D.from
  let pair = c.at("pair", default: false)
  let ground = if F == none { "haldi" } else { F.ground }
  let dark = ground in ("neel", "patta", "kumkum")
  let (ink, mark) = if dark { (white, rgb("#ffd65a")) } else { (neel, kumkum) }
  if F != none and F.art != none {
    // His own cover, edge to edge, with the client's name on it where he wants it.
    let (ink, mark) = if F.art.ink == "light" { (white, rgb("#ffd65a")) } else { (neel, kumkum) }
    let up = (top: 34mm, middle: 128mm, foot: 226mm).at(F.art.at)
    return page(margin: 0mm, header: none, footer: none, background: image("/art.jpg", width: 210mm, height: 297mm, fit: "cover"), if pair { place(top + left, dx: 18mm, dy: up, block(width: 174mm, two(c, ink, mark))) } else { place(top + center, dy: up, born(c, ink, mark)) })
  }
  page(margin: 0mm, background: rect(width: 100%, height: 100%, fill: grounds.at(ground)), header: none, footer: none, {
    if not dark { rails }
    let lower = if F == none { 0mm } else { 30mm }
    if F != none { place(top + left, dx: 18mm, dy: 13mm, block(width: 174mm, { letterhead(F, ink, if dark { white } else { soft.darken(25%) }); v(3mm); line(length: 100%, stroke: 0.8pt + mark) })) }
    if pair { place(top + left, dx: 18mm, dy: 26mm + lower * 0.8, block(width: 174mm, two(c, ink, mark))) } else { place(top + center, dy: 20mm + lower, {
      if c.invocation != none { block(text(font: serif, size: 11.5pt, fill: mark, c.invocation.split("\n").join(linebreak()))); if c.means != "" { block(above: 2.2mm, width: 120mm, { set par(leading: 0.5em); text(font: serif, size: 9pt, fill: ink, c.means) }) }; v(if c.means != "" { 2.5mm } else { 5mm }) }
      born(c, ink, mark)
    }) }
    place(top + center, dy: 79mm + lower, wheel(c, 196mm - lower, sign: if F == none { 9.5pt } else { 8.2pt }, nak: if F == none { 6pt } else { 5.2pt }, graha: if F == none { 9.5pt } else { 8.4pt }, ink: ink, sign-ink: mark))
    if F == none { place(bottom + left, dx: 18mm, dy: -13mm, text(font: sans, size: 9pt, fill: ink)[AstroGanit]) }
    place(bottom + right, dx: -18mm, dy: -13mm, text(font: sans, size: 9pt, fill: ink, if D.at("patra", default: false) { D.made } else [Made #D.made]))
  })
}
