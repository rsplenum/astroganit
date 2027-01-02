#import "../kit.typ": *
// The form is the book's, in indigo; what this birth fills in is in red, as a scribe would change his pen.
#let runs(list, strong: 400) = for r in list { if r.len() > 1 { text(fill: kumkum, weight: strong, r.at(0)) } else { r.at(0) } }
#let show-part(d, D) = if d.at("none", default: false) [The book's form counts from sunrise, and the Sun did not cross the horizon at the birthplace that day.] else {
  {
    set text(font: serif, size: 13.2pt); set par(leading: 0.86em, spacing: 1.15em, justify: true)
    if d.bless != none { align(center, text(fill: kumkum, D.at("ganesha", default: "॥ श्रीगणेशाय नमः ॥"))); v(1mm) }
    for p in d.sanskrit { par(runs(p)) }
  }
  let plain = D.at("patra", default: false)
  let said = d.english != none
  if said { v(4mm); line(length: 100%, stroke: 0.5pt + kumkum); v(2mm) }
  if said { set text(font: serif, size: 9.6pt); set par(leading: 0.62em, spacing: 0.85em); grid(columns: (1fr, 1fr), column-gutter: 7mm, par(runs(d.english.at(0))), for p in d.english.slice(1) { par(runs(p)) }) }
  if d.bless != none { v(4mm); align(center, { text(font: serif, size: 13pt, d.bless.sa.split("\n").join(linebreak())); if said { v(1mm); text(font: serif, size: 9.6pt, d.bless.en); h(2mm); if not plain { text(font: sans, size: 7.5pt, fill: kumkum, d.bless.at) } } }) }
  if not plain { v(3mm); lab([The form is that of Manasagari, chapter 1. A ghati is 24 minutes and a pala 24 seconds; ends are counted from sunrise. The book goes on to the father, the clan and the caste, which this report does not ask.]) }
}
