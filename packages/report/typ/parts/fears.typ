#import "../kit.typ": *
#let crowd(n, here) = grid(columns: (1.9mm,) * 20, gutter: 0.55mm, ..range(100).map(i => box(width: 1.9mm, height: 1.9mm, fill: if i < n { if here and i == 0 { kumkum } else { neel.lighten(45%) } } else { wash })))
#let show-part(d, D) = {
  for r in d.rows { block(breakable: false, above: 5mm, below: 5mm, grid(columns: (1fr, 50mm), column-gutter: 8mm, {
    text(font: sans, weight: 800, size: 13pt, r.name); h(3mm); if r.here == "none" { good(r.word) } else if r.here == "full" { bad(r.word) } else { text(weight: 600, r.word) }; v(-1mm)
    if r.because.len() > 0 { par([#r.because.join(". ").]) }
    if r.relief.len() > 0 { par([#text(fill: patta, weight: 600)[Lifted by:] #r.relief.join("; ").]) }
    if r.open != "" { par(r.open) }
    par(text(size: 9.2pt, fill: soft, r.note))
  }, if r.pc != none { crowd(r.pc, r.here in ("mild", "full")); v(-1mm); lab([#r.pc in 100 births carry it#if r.all > r.pc [; #r.all in 100 if what lifts it is not told].], size: 7.8pt) })) }
  lab([Counted on #d.births births spread over eighty years and all latitudes up to 55° N, with the same tests. No dosha is a sentence, and no rite is needed to live with one.])
}
