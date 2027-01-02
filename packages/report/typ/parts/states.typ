#import "../kit.typ": *
#let show-part(d, D) = {
  chart-table((auto, 42mm, 30mm, 1fr, 1fr), ("", "Age: what it can give", "Wakefulness", "Moods from its place", "Moods from its company"), d.rows.map(r => (
    { box(width: 3mm, height: 3mm, fill: hue.at(r.g), stroke: 0.4pt + neel); h(1.5mm); text(weight: 700, r.n) },
    { text(weight: 600, r.age.at(0)); [, #r.age.at(1)]; linebreak(); bar(r.share, 1, w: 22mm, h: 1.8mm, fill: hue.at(r.g)); h(1.5mm); lab(r.age.at(2), size: 7.4pt) },
    { text(weight: 600, r.wake.at(0)); linebreak(); lab([#r.wake.at(1), gives #r.wake.at(2)], size: 7.4pt) },
    for m in r.moods { par({ text(weight: 600, m.n); [, #m.s]; linebreak(); lab(m.why, size: 7.4pt) }) },
    for m in r.lajjita { par({ text(weight: 600, m.n); [, #m.s]; linebreak(); lab(m.why, size: 7.4pt) }) })), size: 8pt, pad: 0.55mm)
  block(above: 5mm, below: 3mm, grid(columns: (auto, 1fr), align: (left + bottom, right + bottom), heading(level: 2, [What these states do]), if d.left > 0 { lab([#d.left lines on illness, loss or death are left out.]) }))
  let one((who, n, e)) = block(breakable: false, below: 1.9mm, { set par(leading: 0.5em); fig(weight: 700, size: 8.6pt, n); h(1.2mm); lab(who, size: 7.6pt); h(1.6mm); text(size: 8.9pt, e) })
  let half = calc.ceil(d.does.len() / 2)
  grid(columns: (1fr, 1fr), column-gutter: 7mm, d.does.slice(0, half).map(one).join(), d.does.slice(half).map(one).join())
  block(breakable: false, { [== The Moon inside #d.star]
  text(size: 9.2pt, [The star is cut into 60 doings, 12 states and 36 hours. The Moon stood in these.]); v(0.5mm); grid(columns: (1fr,) * 3, column-gutter: 6mm, ..d.moon.map(r => { lab(r.at(0), size: 7.6pt); linebreak(); text(size: 9.6pt, r.at(1)) })) })
}
