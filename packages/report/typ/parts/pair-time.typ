#import "../kit.typ": *
#let show-part(d, D) = {
  let hh = 12mm
  block(breakable: false, { layout(s => box(width: s.width, height: hh * 2 + 9mm, {
    for (k, list) in (d.a, d.b).enumerate() { for p in list { place(dx: p.a / 100 * s.width, dy: k * (hh + 2mm), rect(width: (p.z - p.a) / 100 * s.width, height: hh, fill: hue.at(p.g), stroke: 0.6pt + white, inset: 1.5mm, if (p.z - p.a) > 5 { align(left + horizon, text(font: sans, size: 9pt, weight: 600, p.n)) })) } }
    for m in d.marks { place(dx: m.at(0) / 100 * s.width - 1mm, dy: -1.2mm, rect(width: (m.at(1) - m.at(0)) / 100 * s.width + 2mm, height: hh * 2 + 4.4mm, stroke: 1.3pt + kumkum)) }
    for (t, a) in d.years { place(dx: a / 100 * s.width, dy: hh * 2 + 2mm, line(angle: 90deg, length: 1.6mm, stroke: 0.5pt + neel)); place(dx: a / 100 * s.width - 4mm, dy: hh * 2 + 4.4mm, lab(size: 7.5pt, t)) }
  })); lab(size: 8.5pt, [Above #d.M, below #d.W.]) })
  [== Changes within a year of each other]
  if d.turns.len() > 0 { chart-table((1fr, 1fr, auto), (d.M, d.W, "Apart"), d.turns, size: 9pt) } else [None in these thirty years.]
  for j in d.joint { block(breakable: false, above: 7mm, { [== #j.title: where the systems agree for both]
    if j.line.len() > 0 { layout(s => box(width: s.width, height: 21mm, { let w = s.width; let n = j.line.len()
      for p in j.peaks { place(dx: p.at(0) / 100 * w, rect(width: calc.max(0.8mm, (p.at(1) - p.at(0)) / 100 * w), height: 16mm, fill: haldi)) }
      place(polygon(fill: neel.lighten(25%), (0mm, 16mm), ..j.line.enumerate().map(((i, v)) => ((i + 0.5) / n * w, 16mm - calc.max(0, v - 0.1) / 0.6 * 16mm)), (w, 16mm)))
      for (t, a) in d.years20 { place(dx: a / 100 * w - 4mm, dy: 17.2mm, lab(size: 7.5pt, t)) } }))
      if j.rows.len() > 0 { chart-table((1fr, 1fr, 1fr), ("Gold stretches", d.M, d.W), j.rows, size: 9pt) } else [No stretch in twenty years stands out for both at once.] } else [This needs the time of birth of both.] }) }
  v(3mm); lab(size: 8.5pt)[The height is the share of period systems that bring the matter forward in both charts at once: the lower of the two. It is agreement between ways of counting, and no promise that a thing will happen.]
}
