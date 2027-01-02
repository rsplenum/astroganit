// The book of tables for one town and one year: every planet each morning, and the minute each sign begins to rise. Names, figures and drawings only, so it is the same in every language.
#import "kit.typ": *
#import "sky.typ": roads, moves, INK, cream
#let D = json("/d.json")
#set document(title: D.title + " " + D.year, author: "AstroGanit")
#set page(paper: "a4", margin: 0mm)
#set text(font: sans, size: 7pt, fill: neel, lang: D.lang, dir: if D.rtl { rtl } else { ltr }, number-width: "tabular", fallback: true, top-edge: 0.78em, bottom-edge: -0.24em)
#set par(leading: 0.12em, spacing: 0mm)
#let M = 10mm
#let PW = 210mm - 2 * M
#let way(back) = box(baseline: -0.15em, width: 3.4mm, height: 1.7mm, { place(left + horizon, line(length: 3.2mm, stroke: 0.7pt + neel)); place(left + horizon, dx: if back { 0mm } else { 1.9mm }, polygon(fill: neel, ..if back { ((1.3mm, 0mm), (1.3mm, 1.7mm), (0mm, 0.85mm)) } else { ((0mm, 0mm), (0mm, 1.7mm), (1.3mm, 0.85mm)) })) })
#let head(big, light, right) = place(top + left, block(width: 210mm, height: 24mm, fill: haldi, inset: (x: M, bottom: 4mm), align(bottom, grid(columns: (1fr, auto), align: (start + bottom, end + bottom), { text(size: 26pt, weight: 800, big); h(2.6mm); text(size: 26pt, weight: 400, light) }, right))))

// ---- The year's sky, then the months.
#head(D.title, D.year, text(size: 14pt, weight: 600, D.town))
#place(top + left, dx: 12mm, dy: 30mm, roads(D))
#place(top + start, dy: 205mm, pad(x: M, block(width: PW, height: 70mm, columns(5, gutter: 4mm, moves(D, way)))))

/// Ruled every fifth day, so the eye keeps its line across a wide table.
#let rows(columns, heads, body) = { set text(size: 7.1pt); table(columns: columns, rows: (9mm, ..(8.1mm,) * (body.len())), align: center + horizon, inset: 0mm,
  stroke: (x, y) => (top: if y > 0 and calc.rem(y - 1, 5) == 0 { 0.6pt + neel } else { none }), fill: (x, y) => if y == 0 { none } else if body.at(y - 1).sun { gold-wash } else if calc.odd(y) { wash } else { none },
  ..heads, ..body.map(d => d.cells).flatten()) }
#let day(d) = align(start + horizon, pad(x: 1mm, grid(columns: (5mm, auto), align: horizon, text(size: 9.4pt, weight: 700, fill: if d.sun { kumkum } else { neel }, d.n), text(size: 6.6pt, fill: if d.sun { kumkum } else { soft }, d.wd))))
#let place-of(c) = text(dir: ltr, { text(size: 7.8pt, weight: 600, fill: if c.back { kumkum } else { neel }, c.d); text(size: 7pt, fill: if c.back { kumkum } else { neel }, [°#c.m]) }) + if c.s != "" { linebreak(); text(size: 5.8pt, weight: 700, fill: patta, c.s) }
/// A name as large as its column allows.
#let fit(name, sizes, ..how) = layout(room => { let set-at = z => text(size: z, ..how, name); let z = sizes.find(z => measure(set-at(z)).width <= room.width - 0.6mm); set-at(if z == none { sizes.last() } else { z }) })
#let title-of(name, id) = fit(name, (7.2pt, 6.6pt, 6pt, 5.4pt, 4.8pt), weight: 700, fill: INK.at(id, default: neel))
/// The Sun or the Moon coming up or going down, drawn, for a column too narrow for the word.
#let rises(night, up) = box(width: 6.4mm, height: 3.4mm, { place(top + left, circle(radius: 1.7mm, fill: if night { neel } else { haldi })); if night { place(top + left, dx: 1mm, dy: -0.3mm, circle(radius: 1.6mm, fill: white)) }
  place(top + left, dx: 4.4mm, dy: 0.5mm, polygon(fill: neel, ..if up { ((0mm, 2.2mm), (2mm, 2.2mm), (1mm, 0mm)) } else { ((0mm, 0mm), (2mm, 0mm), (1mm, 2.2mm)) })) })
#for (i, s) in D.sheets.enumerate() {
  pagebreak(weak: true)
  head(s.name, D.year, { text(size: 12pt, weight: 600, D.title); linebreak(); text(size: 8pt, { D.town; h(3mm); D.ayanName; h(1mm); text(dir: ltr, D.ayan.at(i)) }) })
  place(top + start, dy: 27mm, pad(x: M, block(width: PW, rows((14mm, ..(1fr,) * 12, ..(8.6mm,) * 4),
    ([], ..D.heads.enumerate().map(((k, n)) => { title-of(n, D.ids.at(k)); text(size: 6pt, fill: soft, if k == 2 { D.when.at(1) } else { D.when.at(0) }) }), ..("up", "down", "mup", "mdn").map(k => if D.lang == "en" { text(size: 5.8pt, weight: 600, fill: soft, D.marks.at(k)) } else { rises(k.starts-with("m"), k.ends-with("up")) })),
    s.days.map(d => (sun: d.sun, cells: (day(d), ..d.cells.map(place-of), ..(d.up, d.down, d.mup, d.mdn).map(x => text(size: 6.8pt, x)))))))))
  pagebreak(weak: true)
  head(s.name, D.year, { text(size: 12pt, weight: 600, D.lagnaTitle); linebreak(); text(size: 8pt, D.town) })
  place(top + start, dy: 27mm, pad(x: M, block(width: PW, rows((14mm, ..(1fr,) * 12), ([], ..D.rashis.map(r => fit(r, (7.4pt, 6.8pt, 6.2pt, 5.6pt), weight: 700))),
    s.days.map(d => (sun: d.sun, cells: (day(d), ..d.lagna.map(x => text(size: 8.2pt, weight: if x.day { 600 } else { 400 }, fill: if x.day { neel } else { soft }, x.t)))))))))
}

// ---- The twenty-seven stars and their quarters.
#pagebreak(weak: true)
#head(D.starsTitle, "", [])
#place(top + start, dy: 30mm, pad(x: M, block(width: PW, table(columns: (8mm, 1.3fr, 1fr, 1.2fr, ..(1fr,) * 4), rows: (7mm, ..(9mm,) * 27), align: (x, y) => start + horizon, inset: (x: 1mm, y: 0mm), stroke: (x, y) => (top: if y == 1 { 0.6pt + neel } else if calc.rem(y - 1, 3) == 0 and y > 1 { 0.5pt + line-c }), fill: (x, y) => if y > 0 and calc.odd(y) { wash },
  [], [], [], [], ..D.numbers.slice(0, 4).map(n => text(size: 8.4pt, weight: 700, fill: kumkum, n)),
  ..D.stars.enumerate().map(((i, s)) => (text(size: 8pt, fill: soft, D.numbers.at(i)), text(size: 10pt, weight: 700, s.name), text(size: 9pt, weight: 600, fill: INK.at(s.id, default: neel), s.lord), text(size: 8.4pt, s.from), ..s.padas.map(p => text(size: 8.4pt, p)))).flatten()))))
