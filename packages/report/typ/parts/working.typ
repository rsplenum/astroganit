#import "../kit.typ": *
#let lines(rows) = chart-table((42mm, 1fr, auto), ("", "Sum", "Gives"), rows.map(r => (r.at(0), text(fill: soft, r.at(1)), text(weight: 600, r.at(2)))), size: 8.3pt, pad: 1.1mm)
#let show-part(d, D) = {
  [== The clock]
  lines(d.clock)
  [== The rising degree]
  lines(d.rising)
  [== The planets]
  lab([First column from the equinox, second less the ayanamsa. Divide that by 30 for the sign, by 13.3333 for the star, and by 3.3333 for the ninth part.]); v(1mm)
  chart-table((auto, auto, auto, 1fr, auto, auto, auto, auto), ("", "Equinox", "Sidereal", "Sign", "÷ 13.3333", "Star", "Ninth part", "Navamsa"), d.planets, size: 8.3pt, pad: 1.1mm)
  [== The Moon's star and the first period]
  lines(d.star)
  v(3mm)
  grid(columns: (1.25fr, 1fr), column-gutter: 8mm, {
    chart-table((1fr, auto, auto, auto, auto), ("Period", "Years", "From", "To", "Age then"), d.table, size: 8.3pt, pad: 1.1mm, mark: if d.mark >= 0 and d.mark < 9 { (d.mark,) } else { () })
  }, { par(text(size: 9.6pt)[Each period begins where the one before ends. Inside a period, a planet's share is the period's years times its own years, divided by 120.]); par(text(size: 9.6pt)[Running on #d.when: #d.chain.]) })
  [== The day]
  lines(d.day)
}
