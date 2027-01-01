#import "../kit.typ": *
#let show-part(d, D) = {
  chart-table((auto, 42mm, 30mm, 1fr, 1fr), ("", "Age: what it can give", "Wakefulness", "Moods from its place", "Moods from its company"), d.rows.map(r => (
    { box(width: 3mm, height: 3mm, fill: hue.at(r.g), stroke: 0.4pt + neel); h(1.5mm); text(weight: 700, r.n) },
    { text(weight: 600, r.age.at(0)); [, #r.age.at(1)]; linebreak(); bar(r.share, 1, w: 22mm, h: 1.8mm, fill: hue.at(r.g)); h(1.5mm); lab(r.age.at(2), size: 7.4pt) },
    { text(weight: 600, r.wake.at(0)); linebreak(); lab([#r.wake.at(1), gives #r.wake.at(2)], size: 7.4pt) },
    for m in r.moods { par({ text(weight: 600, m.n); [, #m.s]; linebreak(); lab(m.why, size: 7.4pt) }) },
    for m in r.lajjita { par({ text(weight: 600, m.n); [, #m.s]; linebreak(); lab(m.why, size: 7.4pt) }) })), size: 8.4pt, pad: 1.5mm)
  [== What these states do]
  let say(m, by) = text(size: 9.2pt, [*#m.n*#text(fill: soft, by). #m.e])
  two-up(d.rows.filter(r => (r.moods + r.lajjita).any(m => m.e != "") or (r.lie != none and r.lie.e != "")).map(r => (r.n, r.moods.filter(m => m.e != "").map(m => say(m, " by place")) + r.lajjita.filter(m => m.e != "").map(m => say(m, " by company")) + if r.lie != none and r.lie.e != "" { (text(size: 9.2pt, [*#r.lie.n*, #r.lie.s. #upper(r.lie.e.first())#r.lie.e.slice(1)#if not r.lie.e.ends-with(".") { [.] }]),) } else { () })))
  block(breakable: false, { [== The Moon inside #d.star]
  text(size: 9.6pt, [The star is cut into 60 doings, 12 states and 36 hours. The Moon stood in these.]); v(1mm); facts(d.moon.map(r => (r.at(0), r.at(1))), cols: (34mm, 1fr)) })
  if d.left > 0 { v(2mm); lab([#d.left lines in the books speak of illness, loss or death and are left out.]) }
}
