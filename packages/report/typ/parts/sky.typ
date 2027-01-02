#import "../kit.typ": *
#let disc(w, size, title) = {
  let u = size / 236
  box(width: size, height: size * 224 / 236, {
    place(image(bytes(w.svg), format: "svg", width: size))
    for t in w.words {
      let b = if t.k == "sign" { text(font: serif, size: 7pt, fill: if w.day { kumkum } else { rgb("#f5b90a") }, t.t) } else if t.k == "star" { text(font: sans, size: 5.4pt, fill: if w.day { soft } else { rgb("#cfcee2") }, t.t) } else if t.k == "wind" { text(font: sans, size: 8pt, weight: 700, t.t) } else if t.k == "asc" { text(font: sans, size: 6.5pt, weight: 600, fill: kumkum, t.t) } else { text(font: sans, size: 7.4pt, weight: 700, fill: if t.k == "sun" { white } else { neel }, t.t) }
      at((t.x + 118) * u, (t.y + 112) * u, b, w: 40mm, h: 10mm)
    }
  })
}
#let show-part(d, D) = {
  grid(columns: (1fr, 1fr), column-gutter: 4mm, row-gutter: 2mm, align: center, disc(d.above, 86mm, ""), disc(d.below, 86mm, ""), lab(size: 8.5pt)[above the horizon at #d.place], lab(size: 8.5pt)[under the earth])
  v(3mm); d.said; v(2.5mm)
  chart-table((1fr, 20mm, 24mm, 24mm, 24mm, 46mm), ("", "Height", "Towards", "Last rose", "Next set", "To the eye"), d.rows.map(r => (strong(r.at(0)), ..r.slice(1))))
  if d.near.len() > 0 { [== Stars beside the planets]; chart-table((34mm, 1fr, 22mm, 48mm), ("", "Star", "Along the zodiac", ""), d.near.map(r => (strong(r.at(0)), ..r.slice(1)))) }
  [== Eclipses nearest the birth]
  chart-table((28mm, 26mm, 20mm, 22mm, 1fr, 34mm), ("", "Date", "From birth", "Kind", "Place", "Within 3° of"), d.ecl.map(r => (strong(r.at(0)), ..r.slice(1))))
  block(breakable: false, width: 100%, { [== The same minute over the earth]
    block(width: 150mm)[Born at this instant anywhere else, the signs and the star would be the same; only the houses would move. Each pale band is where one sign was rising. A full line is where a planet was rising, an upright one where it stood overhead, a dashed one where it was setting.]
    worded(d.earth, 174mm, t => if t.k == "road" { text(font: sans, size: 5pt, weight: 700, fill: white, t.t) } else { text(font: sans, size: 6.2pt, fill: kumkum, t.t) }) })
  [== The same sky by other measures]
  block(width: 130mm)[The ayanamsa is where the zodiac is taken to begin. Schools differ by up to two degrees. What each would change is in red.]
  let m((t, moved)) = if moved { bad(t) } else { t }
  chart-table((28mm, 18mm, 28mm, 28mm, 1fr, 42mm), ("Ayanamsa", "Degrees", "Ascendant", "Moon sign", "Birth star", "Planets in another sign"), d.ay.map(r => (if r.own { [*#r.n*, used here] } else { strong(r.n) }, r.ay, m(r.asc), m(r.moon), m(r.star), if r.moved == "" { dim[none] } else { bad(r.moved) })))
  [== By the Surya Siddhanta]
  block(width: 130mm)[The old sums of whole turns in an age, as temple almanacs still use them, beside where the planets truly stood.]
  chart-table((28mm, 1fr, 1fr, 20mm, 34mm), ("", "By the old sums", "In the sky", "Apart", ""), d.ss.map(r => (strong(r.at(0)), r.at(1), r.at(2), r.at(3), if r.at(4) == "the same" { dim(r.at(4)) } else { bad(r.at(4)) })))
}
