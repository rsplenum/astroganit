#import "../kit.typ": *
#let show-part(d, D) = {
  grid(columns: (1fr,) * 3, column-gutter: 6mm, row-gutter: 5.5mm, ..d.maha.map(m => block(breakable: false, {
    box(width: 100%, fill: hue.at(m.g), stroke: if m.on { 1.2pt + kumkum } else { none }, inset: (x: 1.6mm, y: 1.3mm), { text(font: sans, weight: 800, size: 11pt, m.name); h(1fr); lab(fill: neel, [age #m.age to #m.toAge]) })
    v(-2.4mm); lab([#m.from to #m.to]); v(-1.6mm)
    grid(columns: (1fr, auto), row-gutter: 1.35mm, lab([part], size: 7pt), align(right, lab([until], size: 7pt)), ..m.subs.map(((n, t, on, gone)) => { let c = if gone { line-c } else { neel }; (box(fill: if on { haldi }, outset: (x: 0.8mm, y: 0.8mm), fig(size: 8.6pt, weight: if on { 700 } else { 400 }, fill: c, n)), align(right, box(fill: if on { haldi }, outset: (x: 0.8mm, y: 0.8mm), fig(size: 8.6pt, weight: if on { 700 } else { 400 }, fill: c, t)))) }).flatten())
  })))
  if d.not.len() > 0 { [== Counts kept for other births]; block(below: 2mm)[Vimshottari is read for everyone. Some others the books allow only when a condition is met, and for this birth it is not.]; chart-table((38mm, 1fr), ("Count", "Why it is not read here"), d.not, size: 8pt, pad: 0.9mm) }
  for t in d.third {
    pagebreak(weak: true)
    [== The period of #t.name, to the third level]
    block(below: 3mm, lab([#t.from to #t.to. Each date is when that part begins.], size: 8.5pt))
    grid(columns: (1fr,) * 3, column-gutter: 6mm, row-gutter: 4.6mm, ..t.subs.map(a => block(breakable: false, {
      box(width: 100%, stroke: (bottom: 1.6pt + hue.at(a.g)), fill: if a.on { gold-wash }, inset: (x: 1mm, y: 1mm), { fig(weight: 700, size: 9.5pt, [#t.name, #a.name]) }); v(-2mm)
      grid(columns: (1fr, auto), row-gutter: 1.3mm, ..a.subs.map(((n, f, on)) => (box(fill: if on { haldi }, outset: (x: 0.8mm, y: 0.8mm), fig(size: 8.3pt, weight: if on { 700 } else { 400 }, n)), align(right, box(fill: if on { haldi }, outset: (x: 0.8mm, y: 0.8mm), fig(size: 8.3pt, f))))).flatten())
    })))
  }
  let told(l) = if l.len() == 0 { lab(size: 7.6pt)[left out here] } else { for (i, (t, tn, at)) in l.enumerate() { if i > 0 { linebreak() }; box(width: 1.5mm, height: 1.5mm, baseline: -0.5mm, fill: if tn == "good" { patta } else if tn == "hard" { kumkum } else { white }, stroke: 0.5pt + if tn == "good" { patta } else if tn == "hard" { kumkum } else { neel }); h(1.3mm); text(font: serif, size: 9.2pt, t); h(1mm); lab(at, size: 6.8pt) } }
  let sign(p) = box(fill: hue.at(p.g), outset: (x: 0.8mm, y: 0.7mm), text(weight: 600, p.n))
  [== The wheel of time]
  block(below: 3mm)[Kalachakra, the count Parashara honours most. The quarter of the Moon's star belongs to one sign, here #d.kala.part, #if d.kala.right [a star of the right hand] else [a star of the left hand, where the wheel turns back]. Nine signs rule in a crooked order of their own, and the same sign gives different results in each of the twelve parts (Brihat Parashara Hora 49 and 65).]
  let on = d.kala.rows.position(p => p.on)
  chart-table((auto, auto, auto, 1fr), ("Sign", "From", "Age", "What it brings"), d.kala.rows.map(p => ([#sign(p)#if p.leap != "" { linebreak(); lab(size: 6.8pt, p.leap.split(",").at(0)) }], p.from, p.age, told(p.says))), mark: if on == none { () } else { (on,) })
  if d.kala.left > 0 { v(0.5mm); lab(size: 7.6pt)[#d.kala.left lines on illness, death or loss are left out.] }
  if d.kala.subs.len() > 0 {
    block(breakable: false, { [== Inside #d.kala.name]
    if d.kala.lord.says.len() > 0 { block(below: 2.5mm, [Its lord, #d.kala.lord.n, gives any period of its own: #told(d.kala.lord.says)]) }
    let s = d.kala.subs.position(p => p.on)
    chart-table((auto, auto, 1fr), ("Part", "From", "What it brings, Brihat Parashara Hora 64"), d.kala.subs.map(p => (sign(p), p.from, told(p.says))), mark: if s == none { () } else { (s,) }) })
  }
  [== Other counts by star, day and planet]
  block(below: 2.5mm, [Each strip is a life from birth to a hundred, read by another rule. The red line is today. Counts that the books keep for other births are named on the first page of this part, with the reason.])
  for r in d.use { life-strip(r.name, r.source, r.list, d.now) }
}
