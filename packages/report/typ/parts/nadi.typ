#import "../kit.typ": *
#let show-part(d, D) = {
  let none-of(t) = if t == "" { dim[–] } else { t }
  let chip(g) = box(width: 2.8mm, height: 2.8mm, baseline: 0.2mm, fill: hue.at(g), stroke: 0.5pt + neel)
  chart-table((34mm, 30mm, 1fr, 1fr, 1fr, 1fr), ("Matter", "Its planet", "In line with it", "In the sign after", "In the sign before", "Facing"), d.rows.map(r => (
    { strong(r.of); linebreak(); lab(size: 7.2pt, r.about) }, { chip(r.g); h(1mm); strong(r.n); linebreak(); lab(size: 7.2pt)[in #r.sign, lord #r.lord] },
    none-of({ let l = (r.with, r.trine).filter(t => t != ""); if l.len() == 0 { "" } else { l.join(", ") } }), none-of(r.next), none-of(r.before), none-of(r.across))))
  v(1mm); lab(size: 8pt)[A planet that is turned back also counts from the sign behind it. Two that hold each other's signs count from both.]; v(1mm)
  grid(columns: (1fr, 1fr), column-gutter: 8mm,
    { [== Jupiter's round]; block[A sign a year from birth. The life takes the colour of the planets he meets.]; chart-table((20mm, 22mm, 1fr, 1fr), ("From", "Sign", "Meets", "In line"), d.ju.map(r => (r.at(0), strong(r.at(1)), none-of(r.at(2)), none-of(r.at(3)))), mark: (0,)) },
    { [== Saturn's round]; block[Two and a half years to a sign: the course of work.]; chart-table((20mm, 22mm, 1fr, 1fr), ("From", "Sign", "Meets", "In line"), d.sa.map(r => (r.at(0), strong(r.at(1)), none-of(r.at(2)), none-of(r.at(3)))), mark: (0,))
      [== Bhrigu's point]; block[Midway from Rahu to the Moon. Things stir when a slow planet comes to it.]; facts((("Stands at", d.bindu.at), ("Star", [#d.bindu.star, lord #d.bindu.starLord]), ("House", [#d.bindu.house, lord #d.bindu.lord])))
      v(2mm); if d.meets.len() > 0 { chart-table((26mm, 22mm, 1fr, 1fr), ("Within a year", "", "", ""), d.meets.map(r => (r.at(0), strong(r.at(1)), r.at(2), r.at(3)))) } else { lab(size: 8pt)[No slow planet reaches it in the coming year.] } })
  if d.years.len() > 0 { block(breakable: false, width: 100%, { [== A house to each year, and the month its planets speak]; chart-table((14mm, 24mm, 14mm, 24mm, 20mm, 1fr, 1fr, 1fr), ("Year of life", "From", "House", "Sign", "Lord", "Holds", "Seen by", "Speaks in"), d.years.map(r => (strong(r.at(0)), ..r.slice(1).map(none-of))), mark: (0,)) }) }
  [== The hundred and fifty parts of a sign]
  block(width: 130mm)[Each part is twelve minutes of arc and has a name in the Deva Keralam. A birth a minute earlier or later may fall in the next part for the ascendant.]
  grid(columns: (1fr, 1fr), column-gutter: 8mm, chart-table((20mm, 1fr, 10mm, 26mm), ("", "Place", "Part", "Name"), d.parts.slice(0, 5).map(r => (strong(r.at(0)), ..r.slice(1)))), chart-table((20mm, 1fr, 10mm, 26mm), ("", "Place", "Part", "Name"), d.parts.slice(5).map(r => (strong(r.at(0)), ..r.slice(1)))))
}
