#import "../kit.typ": *
#let show-part(d, D) = {
  let H = d.heads
  let head(a) = block(sticky: true, above: 0mm, below: 3mm, width: 100%, grid(columns: (1fr, auto), align: bottom, text(font: sans, weight: 800, size: 13pt, a), lab(size: 9pt, H.end)))
  head(H.maha + ", " + H.antar)
  grid(columns: (1fr,) * 3, column-gutter: 5mm, row-gutter: 5mm, ..d.maha.map(m => block(breakable: false, width: 100%, stroke: if m.on { 1.1pt + kumkum } else { 0.5pt + line-c }, inset: 0mm, {
    block(width: 100%, fill: hue.at(m.g), inset: (x: 2.5mm, y: 2mm), spacing: 0mm, { grid(columns: (1fr, auto), align: horizon, text(font: serif, size: 14pt, m.name), fig(size: 8.5pt)[#H.age #m.a–#m.z]); v(-1.2mm); fig(size: 8.3pt)[#m.from – #m.to] })
    block(width: 100%, inset: (x: 2.5mm, top: 2mm, bottom: 2mm), spacing: 0mm, { set par(leading: 0.5em); grid(columns: (1fr, auto), row-gutter: 1.75mm, ..m.subs.map(s => { let c = if s.at(3) { rgb("#9a99b8") } else if s.at(2) { kumkum } else { neel }; (fig(size: 8.8pt, weight: if s.at(2) { 700 } else { 500 }, fill: c, s.at(0)), fig(size: 8.8pt, weight: if s.at(2) { 700 } else { 400 }, fill: c, s.at(1))) }).flatten()) })
  })))
  v(6mm); head(H.pratyantar)
  grid(columns: (1fr,) * 3, column-gutter: 5mm, row-gutter: 4.5mm, ..d.next.map(a => block(breakable: false, width: 100%, {
    block(width: 100%, stroke: (bottom: 1.4pt + hue.at(a.g)), inset: (bottom: 1.2mm), spacing: 1.6mm, { fig(size: 10pt, weight: 700, fill: if a.on { kumkum } else { neel })[#a.maha, #a.name]; linebreak(); lab(size: 8pt)[#a.from – #a.to] })
    grid(columns: (1fr, auto), row-gutter: 1.5mm, ..a.subs.map(s => (fig(size: 8.5pt, weight: if s.at(2) { 700 } else { 400 }, fill: if s.at(2) { kumkum } else { neel }, s.at(0)), fig(size: 8.5pt, weight: if s.at(2) { 700 } else { 400 }, fill: if s.at(2) { kumkum } else { neel }, s.at(1)))).flatten())
  })))
  v(5mm)
  for m in d.more { block(breakable: false, { heading(level: 2, m.name); let half = calc.ceil(m.list.len() / 2)
    let col(l) = snug(("", "", H.start, H.end), l.map(r => (r.n, if r.by == none { "" } else { r.by }, r.from, r.to)), on: l.enumerate().filter(((i, r)) => r.on).map(((i, r)) => i), bold: (0,), size: 8.6pt, pad: 1mm, first: 3.8mm, before: k => { box(baseline: 0.3mm, width: 2.4mm, height: 2.4mm, fill: hue.at(l.at(k).g, default: wash)); h(1.2mm) })
    grid(columns: (1fr, 1fr), column-gutter: 6mm, col(m.list.slice(0, half)), col(m.list.slice(half))) }) }
}
