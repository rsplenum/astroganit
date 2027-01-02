#import "../kit.typ": *
// What is inside, with the page each part begins on. A long report opens with it; every line is a link.
#let show-part(D) = page(footer: none, {
  text(font: serif, size: 25pt, fill: kumkum, "विषयानुक्रमणी"); v(5.2mm, weak: true); text(font: sans, weight: 800, size: 17pt, "What is inside"); v(7mm, weak: true)
  let step = calc.min(7.4, 218 / D.parts.len()) * 1mm
  for p in D.parts {
    let to = label("part-" + p.id)
    link(to, block(width: 100%, height: step, spacing: 0mm, stroke: (bottom: 0.3pt + line-c), align(horizon, grid(columns: (52mm, 1fr, 12mm), column-gutter: 4mm,
      text(font: serif, size: 11pt, fill: kumkum, p.sa), fig(size: 10.5pt, weight: 600, p.title), align(right, context fig(size: 10.5pt, str(counter(page).at(to).first())))))))
  }
  if D.left != "" { v(4mm); text(size: 9.6pt, fill: soft, D.left) }
})
