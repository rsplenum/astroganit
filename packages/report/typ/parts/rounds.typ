#import "../kit.typ": *
#let here(l) = if l.at(2) { box(fill: haldi, outset: (x: 0.6mm, y: 0.8mm), l.at(0)) } else { l.at(0) }
#let show-part(d, D) = if d.none [The report is for a day before the birth.] else {
  grid(columns: (1fr, 1fr), column-gutter: 9mm, row-gutter: 5mm, ..d.charts.map(c => block(breakable: false, {
    text(font: sans, weight: 700, size: 11pt, c.head); v(-1.8mm); lab(c.span, size: 8pt); v(-0.6mm)
    kundli(c.chart, D.L, style: D.style, size: 54mm); v(-0.6mm); text(size: 9.4pt, c.say) })))
  let half = calc.ceil(d.months.len() / 2)
  grid(columns: (1fr, 1fr, 1fr, 1.5fr), column-gutter: 6mm,
    ..d.returns.map(r => { [== #r.n returns]; chart-table((1fr, auto), ("On", "Age"), r.list.map(l => (here(l), l.at(1))), size: 8pt) }),
    { [== Its lunar months open]; chart-table((1fr, 1fr), ("", ""), range(half).map(i => (here(d.months.at(i)), if i + half < d.months.len() { here(d.months.at(i + half)) } else [])), size: 8pt) })
}
