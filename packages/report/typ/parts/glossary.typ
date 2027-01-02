#import "../kit.typ": *
// Three columns of even height.
#let show-part(d, D) = context {
  let w = (W - 12mm) / 3
  let one((a, t)) = block(width: w, breakable: false, spacing: 0mm, { set par(leading: 0.5em); text(font: sans, weight: 700, size: 8.6pt, a); h(1.2mm); text(font: sans, size: 8.4pt, t) })
  let us = d.map(one); let hs = us.map(u => measure(u).height + 2.5mm); let third = hs.sum() / 3; let cols = ((), (), ()); let acc = 0mm
  for (i, u) in us.enumerate() { let k = calc.min(2, int((acc + hs.at(i) / 2) / third)); cols.at(k).push(u); acc += hs.at(i) }
  grid(columns: (w,) * 3, column-gutter: 6mm, ..cols.map(c => stack(spacing: 2.5mm, ..c)))
}
