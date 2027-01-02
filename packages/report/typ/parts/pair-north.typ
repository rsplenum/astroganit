#import "../kit.typ": *
#let dots(got, max) = box({ for i in range(max) { let f = calc.clamp(got - i, 0, 1); box(width: 3.1mm, height: 3.1mm, inset: 0mm, stroke: 0.6pt + neel, if f > 0 { rect(width: 3.1mm * f, height: 3.1mm, fill: if got >= max / 2 { patta } else { kumkum }) }); h(0.7mm) } })
#let show-part(d, D) = {
  grid(columns: (auto, 1fr), column-gutter: 8mm, align: horizon, text(font: sans, weight: 800, size: 46pt, fill: if d.total >= 18 { patta } else { kumkum }, [#d.total#text(size: 18pt, weight: 600, fill: neel)[ of 36]]), block(width: 90mm, if d.flags.len() > 0 { d.flags.join(" ") } else [No standing objection in the count.]))
  v(3mm)
  chart-table((30mm, 34mm, auto, 1fr), ("", "Points", "", "From"), d.rows.map(((n, about, got, max, why, relief)) => ({ text(weight: 700, n); linebreak(); lab(about) }, dots(got, max), text(weight: 700, [#got of #max]), { why; if relief != "" { linebreak(); text(fill: patta, relief) } })), size: 9pt, pad: 1.7mm)
  v(4mm)
  [== The same count from every planet]
  block(width: 128mm, below: 3mm)[The books count from the Moon alone. Some now count from every planet and the ascendant; here it is, for those who want it.]
  grid(columns: (1fr,) * d.every.len(), column-gutter: 1.5mm, ..d.every.map(((n, t, m)) => align(center, { box(height: 22mm, width: 100%, align(bottom + center, rect(width: 9mm, height: t / 36 * 21mm, fill: if m { haldi } else { neel.lighten(35%) }))); v(-1.5mm); fig(weight: 700, str(t)); linebreak(); lab(size: 7pt, n) })))
}
