#import "../kit.typ": *
#let show-part(d, D) = {
  chart-table((6mm, 16mm, 18mm, 23mm, 23mm, 19mm, 1fr, 27mm, 20mm), (d.heads.at(0), none, ..d.heads.slice(2)).enumerate().map(((i, h)) => if i == 0 { none } else if i == 1 { d.heads.at(0) } else { h }), d.rows.map(r => (fig(weight: 700, str(r.n)), fig(weight: 600, r.name), r.sign, r.mid, r.end, r.lord, fig(weight: 600, r.in), r.sight, if r.power != none { bar(r.power, d.most, w: 11mm, fill: if r.rank <= 3 { patta } else if r.rank >= 10 { kumkum } else { neel }); h(1mm); fig(size: 8pt, str(r.power)) })), size: 8.8pt, pad: 1.9mm)
  v(6mm)
  grid(columns: (66mm, 1fr), column-gutter: 8mm,
    titled(d.chart, D.L, d.name, style: D.style, size: 66mm),
    { block(below: 2.5mm, text(font: sans, weight: 800, size: 12pt, d.sightName)); chart-table((22mm,) + (1fr,) * 7, d.sightHeads, d.sight.map(r => r.enumerate().map(((i, c)) => if i == 0 { fig(weight: 600, c) } else if c == "" or c == "0" { text(fill: line-c, "–") } else { let v = int(c); box(width: 100%, inset: (y: 0.7mm), fill: if v >= 45 { gold-wash }, fig(weight: if v >= 45 { 700 } else { 400 }, c)) })), size: 8.4pt, pad: 0.9mm, align: horizon) })
}
