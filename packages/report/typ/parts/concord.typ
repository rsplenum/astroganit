#import "../kit.typ": *
#let dots(c, w, k: 1.25mm) = box(width: w, { set align(left); for (n, f) in ((c.at(0), patta), (c.at(1), rgb("#b9b8d6")), (c.at(2), kumkum)) { for i in range(n) { box(width: k, height: k, fill: f); h(k * 0.28, weak: false) } } })
#let show-part(d, D) = {
  if d.say != "" { block(width: 140mm, text(size: 14pt, { set par(leading: 0.6em); d.say })) }
  [#big(d.total) statements from #d.books.len() sources hold in this chart. They are printed in full on the pages of the planets and the combinations.]
  if d.split != "" { v(1mm); d.split }
  v(2mm)
  lab[The bar sets the whole row against twenty thousand other births, because some books praise nearly everyone. The red line is the middle.]
  v(1mm)
  let nb = d.books.len(); let first = 30mm; let last = 26mm; let w = (W - first - last) / calc.max(1, nb)
  set text(font: sans, size: 8.4pt); set par(leading: 0.35em)
  let whole(k) = grid(columns: (first, ..(w,) * nb, last), align: (x, y) => if y == 0 { bottom + left } else { horizon + left }, inset: (x, y) => if y == 0 { (x: 0.6mm, bottom: 1.2mm) } else { (x: 0.6mm, y: 0.95mm) }, stroke: (x, y) => (bottom: if y == 0 { 0.8pt + neel } else { 0.3pt + line-c }),
    [], ..d.books.map(b => if nb > 6 { box(height: 25mm, width: w, align(bottom, rotate(-90deg, reflow: true, text(size: 7.6pt, weight: 600, fill: kumkum, b.name)))) } else { text(size: 7.6pt, weight: 600, fill: kumkum, b.name) }), align(right, text(size: 7.6pt, weight: 600, fill: kumkum)[better spoken of than in]),
    ..d.rows.map(r => (text(weight: 600, r.topic), ..r.cells.map(c => dots(c, w - 1.4mm, k: k)), align(right, if r.rank == none { [] } else { bar(r.rank, 100, w: 12mm, fill: if r.rank >= 78 { patta } else if r.rank <= 22 { kumkum } else { neel }, at: 50); h(1.5mm); box(width: 9mm, [#r.rank%]) }))).flatten())
  // The largest squares that still leave the whole table on this page.
  context { let sizes = (1.25mm, 1.1mm, 1.0mm, 0.9mm, 0.8mm, 0.7mm, 0.6mm); let k = sizes.find(k => measure(block(width: W, whole(k))).height <= 170mm); whole(if k == none { 0.5mm } else { k }) }
}
