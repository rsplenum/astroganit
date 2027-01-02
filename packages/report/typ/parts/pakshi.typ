#import "../kit.typ": *
#let act-c = (rule: rgb("#14614a"), eat: rgb("#8cc6ae"), walk: rgb("#fff1c4"), sleep: rgb("#f4b9c3"), die: rgb("#b81a36"))
#let show-part(d, D) = {
  grid(columns: (1fr, 78mm), column-gutter: 8mm, { text(size: 12pt)[The bird of this birth is the]; linebreak(); text(font: sans, weight: 800, size: 26pt, d.bird); h(3mm); text(size: 15pt, fill: kumkum, d.ta); v(-1mm); [The Moon stood in #d.star in the #d.half half of the month.] }, chart-table((1fr, auto, auto, auto), ("Other birds", "", "Bright half", "Dark half"), d.ties.map(t => (t.at(0), text(size: 8pt, t.at(1)), if t.at(2) == "friend" { green(t.at(2)) } else { red(t.at(2)) }, if t.at(3) == "friend" { green(t.at(3)) } else { red(t.at(3)) })), size: 8.3pt))
  [== A week of hours]
  { for (k, ta, en) in d.acts { box(width: 3mm, height: 3mm, fill: act-c.at(k), stroke: 0.3pt + line-c, baseline: 0.3mm); h(1mm); lab([#en (#ta)], size: 8pt); h(4mm) } }
  v(1mm)
  for r in d.days { block(breakable: false, spacing: 4mm, grid(columns: (26mm, 1fr), column-gutter: 3mm, { fig(weight: 700, size: 9.4pt, r.day); linebreak(); lab([#r.date, #r.half half]); if r.strong { linebreak(); text(font: sans, size: 7.5pt, green("its strong day")) }; if r.weak { linebreak(); text(font: sans, size: 7.5pt, red("its weak day")) } }, layout(s => { box(width: s.width, height: 7mm, { for y in r.yamas { place(dx: y.a * s.width, rect(width: (y.z - y.a) * s.width, height: 7mm, fill: act-c.at(y.act), stroke: 0.4pt + white, inset: 0.7mm, text(font: sans, size: 7pt, fill: if y.act in ("rule", "die") { white } else { neel }, y.t))) } }); v(-1.6mm); lab([Best: #r.best.join("; "). Sunrise #r.rise, sunset #r.set.], size: 7.8pt) }))) }
  lab([Times at #d.place. Inside each stretch the same five acts come again in small; the best times are where both agree.])
}
