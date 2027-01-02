#import "../kit.typ": *
#let show-part(d, D) = {
  if d.ill.len() > 0 { block(width: 150mm)[In this chart #d.ill.join(", ", last: " and ") #if d.ill.len() > 1 [stand] else [stands] in the sixth, eighth or twelfth house, the plain sense of the verse. They are marked.] } else { block(width: 150mm)[In this chart no planet stands in the sixth, eighth or twelfth house, the plain sense of the verse.] }
  v(2mm)
  let fact(a, b) = (lab(size: 7.4pt, a), text(font: sans, size: 8.4pt, b))
  let item(r) = {
    box(width: 3mm, height: 3mm, baseline: 0.3mm, fill: hue.at(r.g), stroke: 0.5pt + neel); h(1.5mm); text(font: sans, weight: 700, size: 10.5pt, r.n); if r.ill { h(1fr); lab(size: 7.5pt)[in house #r.house] }
    block(above: 2.4mm, below: 1.6mm, text(font: serif, size: 12.5pt, fill: kumkum, r.mantra)); lab(size: 7.4pt)[#r.veda, said #r.count times]
    v(-0.8mm); grid(columns: (13mm, 1fr), row-gutter: 1.5mm, ..fact("Pictured", r.form), ..fact("Image", r.image), ..fact("Flowers", r.colour), ..fact("Wood", r.wood), ..fact("Food", r.food), ..fact("Gift", r.gift), ..fact("Stone", r.stone))
  }
  table(columns: (1fr,) * 3, stroke: (x, y) => (top: 0.6pt + neel, left: if x > 0 { 0.4pt + line-c } else { none }), inset: (x: 2.2mm, y: 2.4mm), fill: (x, y) => if d.rows.at(y * 3 + x).ill { rgb("#fff4d6") } else { none }, ..d.rows.map(item))
  v(1mm); verse(d.gift.sa, d.gift.at, means: d.gift.en)
  block(width: 160mm)[The stone is the planet's own as its metal and grain are (Phaladeepika 2.29). That verse does not tell anyone to buy or wear one.]
  [== The nine mantras in full]
  block(sticky: true)[Parashara gives the opening words. Here is each one whole, as the Vedas have it, with what it says.]
  two-up(d.whole.map(r => (none, (block(width: 100%, stroke: (left: 2.2pt + hue.at(r.g)), inset: (left: 3mm, y: 0.4mm), { text(font: sans, weight: 700, size: 9.5pt, r.n); if r.ill { h(2mm); lab(size: 7.5pt)[stands ill here] }; verse(r.sa, r.at, size: 11pt, means: r.en) }),))), gap: 3.4mm)
  [== Births for which Parashara keeps a rite]
  for b in d.here { block(breakable: false, below: 2.4mm, width: 165mm, { text(font: sans, weight: 700, size: 9.5pt, b.name); [. #b.rite ]; lab(size: 7.6pt)[#b.source. Tested: #b.test.] }) }
  block(width: 165mm, below: 0mm, { if d.here.len() == 0 [Tested, and this birth is none of them: ] else [Tested, and it is none of the others: ]; text(font: sans, size: 8.6pt, d.not.map(r => lower(r.at(0).first()) + r.at(0).slice(1)).join(", ")); [.] })
}
