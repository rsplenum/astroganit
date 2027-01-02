#import "../kit.typ": *
#let show-part(d, D) = {
  let most = calc.max(..d.two.map(p => p.count), 1)
  for p in d.two { block(breakable: false, above: 5mm, { grid(columns: (52mm, 1fr, 12mm), column-gutter: 4mm, align: horizon, text(font: serif, size: 16pt, p.name), rect(width: p.count / most * 100%, height: 5mm, fill: kumkum), text(font: sans, weight: 800, size: 16pt, str(p.count))); v(1mm)
    chart-table((34mm, ..(1fr,) * 5, 14mm), ("Counted from", ..d.heads, "In all"), p.rows.map(r => (text(weight: 700, r.at(0)), ..r.slice(1, -1), text(weight: 700, str(r.last())))), size: 9.5pt) }) }
  v(3mm); lab(size: 8.5pt)[A place is counted when the planet stands in house 1, 2, 4, 7, 8 or 12 from the ascendant, the Moon or Venus. Printed books give these places different weights and do not agree, so each counts one here, and every place is shown.]
  v(6mm)
  [== Mars in each chart]
  chart-table((32mm, 24mm, 1fr), ("", "Weight", "Because"), d.mars.map(((a, b, c)) => (text(weight: 700, a), b, c)), size: 9pt)
  v(1mm); lab(size: 8.5pt, [#if d.balanced [The two weigh alike, which is what the tradition asks.] else [The two do not weigh alike.] #if not d.settled [Without both times of birth this cannot be settled.]])
}
