#import "../kit.typ": *
#let show-part(d, D) = if d.at("none", default: false) [Beyond the polar circles whole signs fail to rise for weeks, so these rules cannot be followed there. Make the report again with the town where the person lives now, if it lies nearer the equator.] else {
  let strip = 126mm
  block(width: 168mm)[Worked out for *#d.place*#if not d.home [, the place of birth]. Sunrise and the rising sign move with the town, so hours for another town are different. Each row shows the days that hold a good hour between six in the morning and nine at night, then the three that meet most of what the book asks.]
  v(3.5mm)
  let axis = box(width: strip, height: 4mm, for (i, m, n) in d.months { place(dx: i / d.span * strip, text(font: sans, size: 7pt, fill: kumkum, weight: 600, if i == 0 { n + " " + m } else { m })) })
  let days(l) = box(width: strip, height: 4mm, { place(dy: 0.7mm, rect(width: strip, height: 2.6mm, fill: wash)); for (i, m, n) in d.months { if i > 0 { place(dx: i / d.span * strip, line(angle: 90deg, length: 4mm, stroke: 0.3pt + line-c)) } }; for i in l { place(dx: i / d.span * strip, rect(width: strip / d.span, height: 4mm, fill: patta, stroke: 0.15pt + white)) } })
  let one(b) = { text(font: sans, size: 9pt, weight: 700, b.day + " " + b.mon); h(0.8mm); lab(size: 7.2pt, b.wd); h(1.2mm); text(font: sans, size: 8pt, number-width: "tabular", b.hour); linebreak(); lab(size: 7pt, b.why) }
  for (k, r) in d.rows.enumerate() {
    block(breakable: false, width: 100%, above: 0mm, below: 0mm, inset: (top: 1.8mm, bottom: 1.6mm), stroke: (top: 0.5pt + if k == 0 { neel } else { line-c }), {
      set par(leading: 0.42em, spacing: 0mm)
      grid(columns: (44mm, strip), column-gutter: 4mm, { text(font: sans, weight: 700, size: 10pt, r.name); linebreak(); lab(size: 7.2pt)[#r.days.len() days, chapter #r.ref] }, {
        if k == 0 { axis; v(-0.5mm) }
        days(r.days); v(1.5mm)
        if r.best.len() > 0 { grid(columns: (1fr,) * 3, column-gutter: 3mm, ..r.best.map(one)) } else { lab(size: 8pt)[No hour in these ninety days passes every test of the book.] }
      })
    })
  }
  v(2.5mm)
  set text(size: 9pt); set par(leading: 0.5em)
  block(width: 170mm)[The book asks for the right star, lunar day, weekday and rising sign for each work, then tests some ninety faults and their cures. What it bars is left out here. Emergencies, above all illness, wait for no hour. The reasons for each hour and a hundred more kinds of work are on the site under _A good hour_.]
}
