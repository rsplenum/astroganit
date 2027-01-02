// The sky of a year, shared by the wall calendar and the book of tables: the planets' roads through the signs, the hours of light, and what turns or is hidden each month.
#import "kit.typ": *
#let INK = (Su: rgb("#b81a36"), Me: rgb("#1a8a5a"), Ve: rgb("#c23f95"), Ma: rgb("#dd5a2b"), Ju: rgb("#c98a00"), Sa: rgb("#3347b5"), Ra: rgb("#6f5b9c"), Ke: rgb("#8c6a3a"))
#let cream = rgb("#fff6d8")
/// The roads, 186 mm by 124 mm, and the hours of light under them.
#let roads(D) = {
  let GW = 186mm; let GH = 118mm; let L0 = 24mm
  let x = f => L0 + f * (GW - L0); let y = lon => GH * (1 - lon / 360)
  box(width: GW, height: GH + 6mm, {
    for i in range(0, 12) { place(top + left, dy: y(30 * (i + 1)), rect(width: GW, height: GH / 12, fill: if calc.even(i) { wash } else { white })); place(top + left, dy: y(30 * (i + 1)) + GH / 24 - 1.6mm, dx: 1mm, block(width: L0 - 2mm, text(size: 7.6pt, weight: 600, D.rashis.at(i)))) }
    for (m, n) in D.monthsShort.enumerate() { place(top + left, dx: x(m / 12), line(angle: 90deg, length: GH, stroke: 0.4pt + line-c)); place(top + left, dx: x(m / 12) + 0.8mm, dy: GH + 1.2mm, text(size: 7.4pt, fill: kumkum, weight: 600, n)) }
    for r in D.road {
      // A road that leaves the top of the chart comes in at the foot.
      let runs = ((),); for p in r.pts { if runs.last().len() > 0 and calc.abs(runs.last().last().at(1) - p.at(1)) > 180 { runs.push(()) }; runs.last().push(p) }
      for run in runs { if run.len() > 1 { place(top + left, curve(stroke: (paint: INK.at(r.g), thickness: 1.1pt, cap: "round", join: "round"), curve.move((x(run.at(0).at(0)), y(run.at(0).at(1)))), ..run.slice(1).map(p => curve.line((x(p.at(0)), y(p.at(1))))))) } }
      for p in r.tags { place(top + left, dx: x(p.at(0)) + 0.6mm, dy: y(p.at(1)) - 3.3mm, box(fill: white.transparentize(15%), outset: (x: 0.3mm), text(size: 7.4pt, weight: 700, fill: INK.at(r.g), r.name))) }
    }
  })
  v(3mm)
  let LH = 42mm; let ly = h => LH * (h - 4) / 16
  box(width: GW, height: LH, {
    place(top + left, dx: L0, rect(width: GW - L0, height: LH, fill: neel))
    if D.light.len() > 1 { let q = (..D.light, (1, D.light.at(0).at(1), D.light.at(0).at(2))); place(top + left, polygon(fill: haldi, ..q.map(p => (x(p.at(0)), ly(p.at(1)))), ..q.rev().map(p => (x(p.at(0)), ly(p.at(2)))))) }
    for (i, n) in D.hours.enumerate() { place(top + left, dx: L0 - 8mm, dy: ly(4 + 2 * i) - 1.3mm, block(width: 7mm, align(right, text(size: 6.8pt, n)))); if i > 0 and i < 8 { place(top + left, dx: L0, dy: ly(4 + 2 * i), line(length: GW - L0, stroke: 0.3pt + line-c)) } }
    for m in range(1, 12) { place(top + left, dx: x(m / 12), line(angle: 90deg, length: LH, stroke: 0.3pt + line-c)) }
  })
}
/// Eclipses, changes of sign and turns, month by month.
#let moves(D, way) = {
  for e in D.dark { block(below: 1.5mm, fill: neel, inset: 1.6mm, width: 100%, { set text(fill: cream, size: 9pt); box(baseline: 0.6mm, { circle(radius: 1.5mm, fill: if e.sun { haldi } else { cream }); place(top + left, dx: 0.9mm, circle(radius: 1.5mm, fill: rgb("#55240f"))) }); h(1.6mm); text(weight: 700)[#e.d #D.months.at(e.m - 1)]; linebreak(); text(dir: ltr)[#e.t–#e.to] }) }
  for m in range(1, 13) { let l = D.moves.filter(f => f.m == m); if l.len() > 0 {
    block(above: 1.7mm, below: 0.3mm, sticky: true, text(size: 10pt, weight: 800, D.months.at(m - 1)))
    for f in l { block(below: 0.1mm, breakable: false, grid(columns: (5.4mm, 1fr), text(size: 8.4pt, weight: 700, f.d), text(size: 8.4pt, { text(weight: 600, fill: INK.at(f.id), f.g); [ ]; if f.sign != "" { f.sign } else { way(f.back) } }))) }
  } }
}
