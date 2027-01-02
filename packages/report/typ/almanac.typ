// A wall calendar for one town and one year: a cover, twelve months, and the year at a glance. It holds only names, figures and drawings, so it is the same in every language.
#import "kit.typ": *
#import "sky.typ": roads, moves
#let D = json("/d.json")
#set document(title: D.title + " " + D.year, author: "AstroGanit")
#set page(paper: "a4", flipped: true, margin: 0mm)
#set text(font: sans, size: 8pt, fill: neel, lang: D.lang, dir: if D.rtl { rtl } else { ltr }, number-width: "tabular", fallback: true, top-edge: 0.78em, bottom-edge: -0.24em)
#set par(leading: 0.12em, spacing: 0mm)
#let cream = rgb("#fff6d8")
#let M = 8mm
#let PW = 297mm - 2 * M
/// The Moon as she stands: lit on the right while she grows, in the northern half of the earth.
#let moon(e, r, lit, dark, edge: none) = {
  let a = (if D.south { 360 - e } else { e }) * 1deg; let grows = a < 180deg; let k = calc.cos(a)
  let ys = range(0, 19).map(i => -90deg + i * 10deg)
  let limb = ys.map(y => (r + (if grows { 1 } else { -1 }) * r * calc.cos(y), r + r * calc.sin(y)))
  let inner = ys.rev().map(y => (r + (if grows { 1 } else { -1 }) * k * r * calc.cos(y), r + r * calc.sin(y)))
  box(width: 2 * r, height: 2 * r, { place(top + left, circle(radius: r, fill: dark, stroke: edge)); place(top + left, polygon(fill: lit, ..limb, ..inner)) })
}
/// Forward or back again, drawn, since not every typeface holds an arrow.
#let way(back) = box(baseline: -0.15em, width: 3.4mm, height: 1.7mm, { place(left + horizon, line(length: 3.2mm, stroke: 0.7pt + neel)); place(left + horizon, dx: if back { 0mm } else { 1.9mm }, polygon(fill: neel, ..if back { ((1.3mm, 0mm), (1.3mm, 1.7mm), (0mm, 0.85mm)) } else { ((0mm, 0mm), (0mm, 1.7mm), (1.3mm, 0.85mm)) })) })
#let plus = text(size: 0.72em, baseline: -0.25em)[+#D.one]

// ---- The cover: every Moon of the year, a row to a month.
#page(background: { rect(width: 100%, height: 100%, fill: neel); place(top + left, rect(width: 297mm, height: 62mm, fill: haldi)) }, {
  place(top + start, dx: 0mm, dy: 0mm, pad(x: 14mm, top: 27mm, block(width: 269mm, grid(columns: (1fr, auto), align: (start + bottom, end + bottom),
    { text(size: 64pt, weight: 800, D.title); h(5mm); text(size: 64pt, weight: 400, D.year) },
    { set text(size: 11pt); text(size: 20pt, weight: 600, D.town); for e in D.eras { linebreak(); [#e.at(0) #e.at(1)] } }))))
  let cell = 7.55mm
  place(top + start, pad(x: 14mm, top: 70mm, {
    set text(fill: cream)
    grid(columns: (34mm, ..(cell,) * 31), row-gutter: 3.05mm, align: center + horizon,
      [], ..D.numbers.map(n => text(size: 6.2pt, fill: rgb("#a9a8d6"), n)),
      ..D.sheets.map(s => (align(start + horizon, text(size: 11pt, weight: 600, s.name)), ..s.days.map(d => stack(spacing: 0.8mm, moon(d.e, 3.1mm, if d.wd == 0 { rgb("#ffd34d") } else { cream }, rgb("#2f2e78")), if d.feasts.any(f => not f.small) { circle(radius: 0.55mm, fill: haldi) } else { box(height: 1.1mm) })), ..range(s.days.len(), 31).map(_ => []))).flatten())
  }))
})

// ---- The months.
#let feast(f, size) = if f.small { block(below: 0.2mm, text(size: size, weight: 600, f.name)) } else { block(below: 0.5mm, box(fill: haldi, inset: (x: 0.9mm, y: 0mm), text(size: size, weight: 600, { f.name; if f.at("note", default: "") != "" { h(0.9mm); text(size: 0.8em, weight: 400, f.note) } }))) }
#let square(d, w, tall) = block(width: w, height: tall, clip: true, inset: (x: 1.5mm, top: 1.3mm, bottom: 0.8mm), {
  let sunday = d.wd == 0
  block(width: 100%, height: 8.2mm, {
    place(top + start, { text(size: 23pt, weight: 700, fill: if sunday { kumkum } else { neel }, top-edge: 0.69em, bottom-edge: 0em, d.n); h(1.3mm)
      box(baseline: 0mm, { set text(size: 7pt, fill: patta, weight: 600); if d.solar != none { [#d.solar.n#if d.solar.month != none [ #d.solar.month]] } else if d.opens != none { d.opens } }) })
    place(top + end, stack(dir: if D.rtl { rtl } else { ltr }, spacing: 1.2mm, align(end, { set text(size: 6.3pt, fill: soft); d.up; linebreak(); d.down }), if d.up != "" { moon(d.e, 2.7mm, haldi, neel) }))
  })
  let row(u, weight, size) = block(width: 100%, below: 0.25mm, grid(columns: (1fr, auto), align: (start + bottom, end + bottom), text(size: size, weight: weight, u.name), text(size: 7.6pt, { u.till; if u.late { plus } })))
  for t in d.tithi { row(t, 600, 8.8pt) }
  for t in d.star { row(t, 400, 8.2pt) }
  if d.rahu != "" { block(width: 100%, below: 0.5mm, grid(columns: (1fr, auto), align: (start + bottom, end + bottom), text(size: 7.6pt, fill: kumkum, D.rahu), text(size: 7.6pt, fill: kumkum, text(dir: ltr, d.rahu)))) }
  if d.feasts.len() > 0 { layout(room => {
    let lines = 8.2mm + d.tithi.len() * 3.42mm + d.star.len() * 3.2mm + 3.3mm; let free = tall - 2.1mm - lines; let make = s => block(width: room.width, for f in d.feasts { feast(f, s) })
    let fits = (9pt, 8.3pt, 7.6pt, 6.9pt, 6.2pt, 5.6pt, 5pt).find(s => measure(make(s)).height <= free)
    make(if fits == none { 4.6pt } else { fits })
  }) }
})
#let head(big, light, right) = place(top + left, block(width: 297mm, height: 26mm, fill: haldi, inset: (x: M + 1.5mm, bottom: 4.5mm), align(bottom, grid(columns: (1fr, auto), align: (start + bottom, end + bottom), { text(size: 32pt, weight: 800, big); h(3mm); text(size: 32pt, weight: 400, light) }, right))))
#for s in D.sheets {
  pagebreak(weak: true)
  head(s.name, s.year, { text(size: 14pt, weight: 600, s.lunar); set text(size: 9pt); linebreak(); D.town; for e in s.eras { h(3mm); [#e.at(0) #e.at(1)] } })
  place(top + left, dy: 26mm, block(width: 297mm, height: 7.5mm, fill: neel, inset: (x: M), align(horizon, grid(columns: (1fr,) * 7, ..D.weekdays.enumerate().map(((i, x)) => pad(x: 1.5mm, text(size: 10pt, weight: 600, fill: if i == 0 { haldi } else { white }, x)))))))
  let first = s.days.at(0).wd; let rows = calc.ceil((first + s.days.len()) / 7); let w = PW / 7; let h = (210mm - 33.5mm - 7mm) / rows
  place(top + start, dy: 33.5mm, pad(x: M, grid(columns: (w,) * 7, rows: (h,) * rows, stroke: (x, y) => (top: if y > 0 { 0.5pt + line-c }, left: if x > 0 { 0.5pt + line-c }),
    ..range(0, first).map(_ => []), ..s.days.map(d => square(d, w, h)))))
}

// ---- The year's feasts: twelve boxes, and the type as large as the fullest month allows.
#if D.feasts.len() > 0 {
  pagebreak(weak: true); head(D.feastsTitle, D.year, text(size: 14pt, weight: 600, D.town))
  let box-of(m, size) = { let l = D.feasts.filter(f => f.m == m); block(width: 100%, { text(size: size * 1.45, weight: 800, D.months.at(m - 1)); v(size * 0.15)
    for f in l { block(below: size * 0.18, grid(columns: (size * 1.7, size * 2.9, 1fr), align: start + top, text(size: size, weight: 700, f.d), text(size: size * 0.88, fill: soft, f.wd), text(size: size, f.name))) } }) }
  let room = (x: (PW - 3mm - 3 * 6mm) / 4, y: 170mm); let sheet(size) = grid(columns: (room.x,) * 4, column-gutter: 6mm, row-gutter: size * 1, ..range(1, 13).map(m => box-of(m, size)))
  place(top + start, dy: 31mm, pad(x: M + 1.5mm, context { let size = (12pt, 11.2pt, 10.4pt, 9.6pt, 8.8pt, 8pt, 7.2pt, 6.4pt).find(z => measure(width: PW - 3mm, sheet(z)).height <= room.y); sheet(if size == none { 5.8pt } else { size }) }))
}

// ---- Good days, and the eighths of each weekday.
#pagebreak(weak: true)
#head(if D.good.len() > 0 { D.goodTitle } else { D.eighths.title }, D.year, text(size: 14pt, weight: 600, D.town))
#place(top + start, dy: 32mm, pad(x: M + 1.5mm, block(width: PW - 3mm, {
  if D.good.len() > 0 {
    table(columns: (34mm, ..(1fr,) * 12), stroke: (x, y) => (top: if y > 0 { 0.5pt + line-c }), inset: (x: 0.8mm, y: if D.good.len() > 7 { 1.05mm } else { 1.6mm }), align: start + top,
      [], ..D.monthsShort.map(m => text(size: 10pt, weight: 700, fill: kumkum, m)),
      ..D.good.map(g => (text(size: 9.6pt, weight: 700, g.name), ..g.months.map(x => if x == "" { text(fill: soft)[–] } else { text(size: 9pt, x) }))).flatten())
    v(if D.good.len() > 7 { 3mm } else { 6mm }); text(size: if D.good.len() > 7 { 15pt } else { 18pt }, weight: 800, D.eighths.title); v(if D.good.len() > 7 { 1mm } else { 3mm })
  }
  if D.eighths.days != none {
    let part(from, name, ground, ink) = block(fill: ground, inset: if D.good.len() > 7 { 3.2mm } else { 4mm }, width: 100%, { set text(fill: ink); text(size: 12pt, weight: 700, name); v(if D.good.len() > 7 { 1mm } else { 2.4mm })
      grid(columns: (1fr,) * 7, row-gutter: if D.good.len() > 7 { 1.2mm } else { 1.5mm }, column-gutter: 1mm, ..D.short.enumerate().map(((i, x)) => text(size: 9.4pt, weight: 700, x)),
        ..range(0, 8).map(r => D.eighths.days.map(d => { let s = d.at(from + r); text(size: 9.4pt, weight: if s.good { 700 } else { 400 }, fill: if s.good { if ink == neel { patta } else { rgb("#8fe0c0") } } else { ink }, s.name) })).flatten()) })
    grid(columns: (1fr, 1fr), column-gutter: 5mm, part(0, D.eighths.day, gold-wash, neel), part(8, D.eighths.night, neel, cream))
  }
})))

// ---- The sky of the year: light, roads, moves.
#pagebreak(weak: true)
#head(D.skyTitle, D.year, text(size: 14pt, weight: 600, D.town))
#place(top + left, dx: M, dy: 32mm, roads(D))
#place(top + left, dx: M + 192mm, dy: 32mm, block(width: PW - 192mm, height: 171mm, columns(2, gutter: 4mm, moves(D, way))))
