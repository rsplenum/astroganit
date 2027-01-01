#import "../kit.typ": *
#let who(l) = l.map(((n, good)) => if good { green(n) } else { red(n) }).join(", ")
#let show-part(d, D) = {
  let names(l) = (if l.len() > 1 { "Houses " } else { "House " }) + l.join(", ", last: " and ")
  block(below: 4mm, [#names(d.best) #if d.best.len() > 1 [have] else [has] the most in favour; #names(d.worst).replace("House", "house") the least. Green names help, red ones press. The five marks at the end ask: is the lord well placed, is it strong, do helpers outnumber the others, are the points high, is the house itself strong?])
  let dot(v) = box(width: 2.6mm, height: 2.6mm, fill: if v > 0 { patta } else if v < 0 { kumkum } else { white }, stroke: 0.5pt + if v > 0 { patta } else if v < 0 { kumkum } else { soft })
  chart-table((auto, 1fr, auto, auto, auto, auto, auto, auto, auto), ("", "House", "Its lord, and where", "Holds", "Seen by", "Speaks for it", "Rupas", "Points", "Marks"), d.rows.map(r => (
    text(weight: 800, size: 12pt, fill: kumkum, r.h), { text(weight: 600, r.sign); linebreak(); lab(r.of, size: 7.4pt) }, { box(width: 2.4mm, height: 2.4mm, fill: hue.at(r.g), stroke: 0.4pt + neel); h(1mm); text(weight: 600, r.lord); [ in #r.lordAt]; if r.ratio != none { linebreak(); bar(r.ratio, 2, w: 20mm, h: 1.6mm, at: 1, fill: hue.at(r.g)) } },
    who(r.holds), who(r.seen), { r.karaka; linebreak(); lab([image in #r.image], size: 7.2pt) }, r.rupas, text(weight: 600, fill: if r.pts >= 30 { patta } else if r.pts < 25 { kumkum } else { neel }, str(r.pts)), { for m in r.marks { dot(m); h(0.7mm) } })), size: 8.3pt, pad: 1.55mm)
}
