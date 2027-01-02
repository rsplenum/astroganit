#import "../kit.typ": *
#let show-part(d, D) = {
  chart-table((auto, auto, auto, 1fr, auto, auto, auto, auto, auto, auto, auto, auto), ("", "Sign", "Degree", "Star", "Qr.", "Star lord", "Sub lord", "A day", "Lat.", "Decl.", "House", ""), d.planets.map(r => (text(weight: 600, r.at(0)),) + r.slice(1)), size: 7.9pt)
  lab([Ayanamsa #d.ayan. Julian day #d.jd. #d.outer.])
  [== Houses by their middles]
  block(below: 2.5mm, d.moved)
  chart-table((auto, 1fr, 1fr, 1fr, auto), ("House", "Begins", "Middle (Sripati)", "Cusp (Placidus, KP)", "Holds"), d.houses, size: 8.2pt, pad: 0.95mm)
  block(breakable: false, { [== The birth star, #d.star.name]
  grid(columns: (1fr, 1fr), column-gutter: 8mm, facts(d.star.facts, cols: (34mm, 1fr)), { facts((("Moon entered it", d.star.from), ("Moon left it", d.star.to), ("Passed at birth", d.star.gone)) + d.hour.map(r => (r.at(0), r.at(1))), cols: (30mm, 1fr)); v(2mm); set text(size: 9.2pt); for n in d.notes { par(n) } }) })
  block(breakable: false, { [== The nine groups of stars from the birth star]
  chart-table((auto, auto, 1fr, auto, auto), ("Group", "Brings", "Stars", "Lord", "Holds at birth"), d.tara.map(t => (if t.good { green(text(weight: 600, t.n)) } else { red(text(weight: 600, t.n)) }, t.about, t.stars.join(", "), t.lord, t.who)), size: 8.2pt) })
  [== Special points]
  for g in d.groups { block(breakable: false, { text(font: sans, weight: 700, size: 9.5pt, g.name); v(-1mm); chart-table((36mm, 20mm, 18mm, 10mm, 27mm, 1fr), ("", "Sign", "Degree", "House", "Star", ""), g.list, size: 8pt, pad: 0.85mm) }) }
  if d.varnada.len() > 0 { block(breakable: false, { text(font: sans, weight: 700, size: 9.5pt, "Varnada, by house"); v(-1mm); chart-table((1fr,) * d.varnada.len(), d.varnada.enumerate().map(((i, _)) => str(i + 1)), (d.varnada,), size: 7.6pt); lab([Read for standing and work in the matters of each house.]) }) }
  grid(columns: (1fr, 1fr), column-gutter: 8mm, { [== Stars with a name of their own]; chart-table((auto, 1fr, auto), ("", "", "Star"), d.named.map(r => (r.at(0), r.at(1) + if r.at(3) != "" { " (" + r.at(3) + ")" } else { "" }, r.at(2))), size: 8pt, pad: 0.9mm) }, { [== A lunar day for each house]; chart-table((auto, auto, 1fr), ("House", "", "Lunar day"), d.tithis.map(r => (r.at(0), r.at(1), r.at(3))), size: 8pt, pad: 0.9mm) })
}
