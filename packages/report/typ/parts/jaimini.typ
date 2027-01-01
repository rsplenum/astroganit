#import "../kit.typ": *
#let show-part(d, D) = {
  grid(columns: (64mm, 1fr), column-gutter: 7mm, { kundli(d.chart, D.L, style: D.style, size: 64mm, degrees: false); lab([AL and UL are the images of the first and twelfth houses, A2 to A11 of the rest.]) },
    chart-table((auto, 1fr, auto), ("Moving significator", "", "Planet"), d.seats.map(s => (text(weight: 600, s.at(0)), { s.at(1); linebreak(); lab([#s.at(3), #s.at(4); navamsa #s.at(5)], size: 7.2pt) }, text(weight: 700, s.at(2)))), size: 8.3pt, pad: 1mm))
  [== The soul's own sign]
  block(below: 2.5mm, [#d.soul.g is the planet of the self. Its sign in the navamsa, #d.soul.sign, is the karakamsha, and it is house #d.soul.house of the birth chart. The houses below are counted from it.])
  chart-table((auto, auto, 1fr, 1fr, 1fr), ("House", "Sign", "Holds in the birth chart", "Seen by", "Holds in the navamsa"), d.soul.birth.enumerate().map(((i, r)) => r + (d.soul.nav.at(i),)), size: 8pt, pad: 0.85mm)
  [== The image of every house]
  block(below: 2.5mm, d.upa)
  chart-table((auto, 1fr, auto, auto, auto, auto), ("Image", "of", "Sign", "House", "Holds", ""), d.padas, size: 8pt, pad: 0.85mm)
  block(breakable: false, { [== What backs each house, and what stands in the way]
  block(below: 2.5mm, text(size: 9.4pt)[Argala: planets in the second, fourth, eleventh and fifth from a house push its matters on. Those in the twelfth, tenth, third and ninth hold them back. Green: the push stands. Red: it is stopped.])
  let cell(l) = if l.at(0) == "" { [] } else { let t = [#l.at(0)#if l.at(1) != "" { [ against #l.at(1)] }]; if l.at(2) == true { green(t) } else if l.at(2) == false { red(t) } else { t } }
  chart-table((auto, 1fr, 1fr, 1fr, 1fr, auto), ("House", "from the 2nd", "from the 4th", "from the 11th", "from the 5th", ""), d.argala.map(r => (r.at(0), cell(r.at(1)), cell(r.at(2)), cell(r.at(3)), cell(r.at(4)), r.at(5))), size: 8pt, pad: 0.85mm) })
  grid(columns: (1.1fr, 1fr), column-gutter: 8mm, { [== How signs look at signs]; chart-table((auto, auto, 1fr, auto), ("Sign", "House", "Looks at", "Seen by"), d.sights, size: 7.7pt, pad: 0.85mm) }, {
    [== Signs of rise]; [Of #d.asked tests that Parashara and Jaimini give for office, command and wealth, #d.met.len() are met here.]; v(1mm)
    if d.met.len() > 0 { chart-table((1fr, auto, 20mm), ("", "Gives", "From"), d.met, size: 7.8pt, pad: 0.9mm) }
    if d.yogada.len() > 0 { v(1mm); [Planets tied to the ascendant and to the ascendants of wealth and power: #d.yogada.map(y => y.at(0) + " (" + y.at(1) + ")").join(", ").] }
    v(1mm); [Signs from strongest to weakest: #d.order.join(", ").] })
}
