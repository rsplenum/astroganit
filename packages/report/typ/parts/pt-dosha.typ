#import "../kit.typ": *
#let show-part(d, D) = for r in d.rows { block(width: 100%, spacing: 0mm, stroke: (bottom: 0.5pt + line-c), inset: (y: 3.6mm), grid(columns: (1fr, 40mm), align: horizon, text(font: serif, size: 15pt, r.name), text(font: serif, size: 15pt, fill: if r.tone == "hard" { kumkum } else if r.tone == "good" { patta } else { neel }, r.say))) }
