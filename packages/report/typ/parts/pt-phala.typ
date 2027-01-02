#import "../kit.typ": *
// What the books say of each planet where it stands. A verse that speaks hard is given by its number, in red, for the astrologer to look up.
#let show-part(d, D) = for (i, p) in d.list.enumerate() {
  block(sticky: true, above: if i == 0 { 0mm } else { 7mm }, below: 3mm, width: 100%, stroke: (bottom: 1.6pt + hue.at(p.g)), inset: (bottom: 1.6mm), { text(font: serif, size: 16pt, p.name); h(4mm); fig(size: 9.5pt, p.facts.join(", ")) })
  two-up(p.verses.map(((v, w, m)) => (none, (verse(v, w, size: 10.4pt, means: m),))), gap: 3.4mm)
  if p.where.len() > 0 { block(above: 2.5mm, { set par(leading: 0.55em); for (w, hard) in p.where { box(text(font: sans, size: 7.8pt, fill: if hard { kumkum } else { soft }, w)); h(2.4mm) } }) }
}
