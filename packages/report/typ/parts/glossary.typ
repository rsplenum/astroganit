#import "../kit.typ": *
#let show-part(d, D) = columns(3, gutter: 6mm, { set par(leading: 0.5em); for (w, t) in d { block(breakable: false, above: 0mm, below: 2.5mm, { text(font: sans, weight: 700, size: 8.6pt, w); h(1.2mm); text(font: sans, size: 8.4pt, t) }) } })
