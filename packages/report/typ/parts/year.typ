#import "../kit.typ": *
#let show-part(d, D) = if d.none [The report is for a day before the birth.] else {
  grid(columns: (62mm, 1fr), column-gutter: 8mm, { kundli(d.chart, D.L, style: D.style, size: 62mm); lab([Year #d.n of life: #d.from to #d.to.]) }, {
    text(font: sans, size: 8pt, fill: soft)[Lord of the year]; v(-2.6mm); text(font: sans, weight: 800, size: 20pt, d.lord); v(-2.6mm)
    [It stands in house #d.lordHouse of the year, #d.lordOf, with #d.lordStrength out of 20, which is #d.grade. #upper(d.rule.first())#d.rule.slice(1).]
    v(1mm); text(font: sans, size: 8pt, fill: soft)[Muntha]; v(-2.6mm); text(font: sans, weight: 800, size: 15pt, [#d.muntha.sign, house #d.muntha.house]); v(-2.6mm)
    [The birth ascendant moves one sign a year and has reached #d.muntha.of. Its lord is #d.muntha.lord. #if d.muntha.good [This is one of its good houses.] else [The books count this house hard for it.]]
  })
  [== Who was asked to rule the year]
  chart-table((auto, 1fr, auto, auto, auto), ("Planet", "Office", "Strength", "House", ""), d.bearers, size: 8.3pt)
  grid(columns: (1fr, 74mm), column-gutter: 8mm, { [== What the year brings, house by house]
    chart-table((auto, 1fr, auto, auto), ("", "House", "Lord", "Tied to the ascendant's lord"), d.houses.map(h => (str(h.h), h.of, h.lord, tone(h.tone, h.v))), size: 8.2pt) }, { [== Strength in the year]
    chart-table((auto, 1fr, auto, auto, auto), ("", "out of 20", "", "Joys", "Good of 12"), d.strong.map(s => (text(weight: 600, s.n), bar(s.v, 20, w: 22mm, fill: hue.at(s.id)), str(calc.round(s.v, digits: 1)), s.joy, str(s.good))), size: 8.2pt) })
  if d.pairs.len() > 0 { [== Yogas between planets this year]
    let ps = if d.whole != none { (d.whole,) + d.pairs } else { d.pairs }
    chart-table((30mm, 14mm, 1fr), ("Yoga", "", "How it is made"), ps.map(p => (text(weight: 600, p.at(0)), if p.at(1) == "helps" { green(p.at(1)) } else { red(p.at(1)) }, p.at(2))), size: 7.9pt) }
  if d.says.len() > 0 {
    [== What the book says of this year]
    block(below: 3.5mm)[Tajika Nilakanthi holds #big(d.rules) statements about a year of life. These are the ones this year's chart meets.]
    let head(p) = { line(length: 100%, stroke: 0.5pt + neel); v(0.8mm); text(font: serif, size: 12.5pt, p.n); h(1fr); if p.good + p.hard > 0 { weigh((p.good, p.hard)) } }
    spread(d.says.map(p => (head: head(p), units: p.lines.map(says.with(size: 9.2pt)))), lead: 5mm, under: 2.6mm)
    if d.shut > 0 { v(2mm); lab([#d.shut lines on illness, death or disgrace are left out.]) }
    v(3mm)
  }
  [== Periods inside the year]
  grid(columns: (1fr,) * d.periods.len(), column-gutter: 5mm, ..d.periods.map(p => { fig(weight: 700, size: 8.6pt, p.name); v(-1.4mm); grid(columns: (1fr, auto), row-gutter: 1.3mm, ..p.list.map(((n, f, on)) => (box(fill: if on { haldi }, outset: (x: 0.6mm, y: 0.8mm), fig(size: 8pt, weight: if on { 700 } else { 400 }, n)), fig(size: 8pt, f))).flatten()) }))
  grid(columns: (1fr, 1.25fr), column-gutter: 8mm, { [== When each month of the year begins]; chart-table((auto, 1fr, auto), ("Month", "Date", "Time"), d.months, size: 8pt, pad: 0.85mm) }, { [== The three years after]; chart-table((auto, auto, auto, 1fr, auto), ("Year", "From", "Lord", "Muntha", "Rising"), d.next, size: 8pt) })
  [== Points of the year]
  block(below: 2.5mm, [Sahams: one sensitive degree for each matter, made from three places in the year's chart. The date is when the books expect it to bear.])
  let half = calc.ceil(d.sahams.len() / 2)
  grid(columns: (1fr, 1fr), column-gutter: 6mm, ..(d.sahams.slice(0, half), d.sahams.slice(half)).map(l => chart-table((1fr, auto, auto, auto, auto), ("Point", "Place", "House", "State", "Date"), l.map(s => ({ text(weight: 600, s.at(0)); linebreak(); lab(s.at(1), size: 7pt) }, s.at(2), s.at(3), if s.at(5) == "strong" { green(s.at(5)) } else if s.at(5) == "weak" { red(s.at(5)) } else { s.at(5) }, s.at(6))), size: 7.8pt, pad: 0.8mm)))
  v(3mm); block(breakable: false, { [== The wheel of three flags]
    grid(columns: (98mm, 1fr), column-gutter: 7mm, pic(d.flags.pic, 98mm), {
      block(below: 3mm, [Three lines up, three across, joined at the corners. The year's rising sign, #d.asc, stands at the top of the middle line. The Moon moves from her birth sign by the year of life counted in nines, the others in fours, the nodes backward. Whoever shares a line with her touches the year.])
      text(font: serif, size: 12pt, d.flags.say); v(1mm)
      if d.flags.who.len() > 0 { chart-table((auto, auto, 1fr), ("Touches her", "", "By"), d.flags.who.map(w => (text(weight: 600, w.at(0)), if w.at(1) { green("gentle") } else { red("hard") }, w.at(2))), size: 8.3pt) }
      if d.flags.with != "" [With her: #d.flags.with.]
      lab[Tajika Muktavali, in the verses printed with Tajika Nilakanthi.]
    }) })
}
