#import "../kit.typ": *
// The astrologer's own words, or lines for his pen.
#let show-part(d, D) = if d.text != "" { set text(font: serif, size: 12.5pt); set par(leading: 0.95em, spacing: 1.5em, justify: true); for p in d.text.split("\n") { if p.trim() != "" { par(p) } } } else { for i in range(if D.from == none { 19 } else { 16 }) { block(height: 11mm, spacing: 0mm, width: 100%, stroke: (bottom: 0.5pt + line-c)) } }
