// A sheet laid out by its owner: each box at its own place on the paper, its contents set at the largest size the box holds.
#import "kit.typ": *
#let D = json("/d.json")
#let PW = if D.wide { 297mm } else { 210mm }
#let PH = if D.wide { 210mm } else { 297mm }
#let L = (..D.L, lagna: D.L.lagna)
#let SIZES = (1.3, 1.2, 1.12, 1.05, 1, 0.95, 0.9, 0.85, 0.8, 0.75, 0.7, 0.65, 0.6, 0.55, 0.5)
/// `draw(k, free)` sets the contents at k times their usual size; `free` lets a table take its natural width, to be measured.
/// The first size in the list that passes, found by halves.
#let first(ok) = { let (a, b) = (0, SIZES.len()); while a < b { let m = calc.floor((a + b) / 2); if ok(SIZES.at(m)) { b = m } else { a = m + 1 } }; a }
#let fit(w, h, draw, wide: true, found: none) = {
  let i = if found != none { found } else { first(k => measure(block(width: w, draw(k, false))).height <= h and (not wide or measure(draw(k, true)).width <= w)) }; let k = SIZES.at(i, default: none)
  if k != none { draw(k, false) } else {
    block(width: w, height: h - 3mm, clip: true, draw(0.5, false)); block(above: 0.4mm, text(font: sans, size: 6pt, fill: kumkum)[There is more. Make this box larger.])
  }
}
#let push = h(1fr)
#let heading-of(t) = block(above: 0mm, below: 0mm, height: 4.4mm, align(top, text(font: sans, size: 8.6pt, weight: 600, fill: kumkum, t)))
#let plain(head, rows, k, free, mark: (), wrap: false) = {
  // `wrap`: the last column takes the room that is left, and its words run on. A number: so many of the last columns share it.
  let last = if type(wrap) == int { wrap } else { 1 }; let wrap = wrap != false
  set text(font: sans, size: 8.6pt * k, number-width: "tabular"); set par(leading: 0.45em)
  let n = head.len()
  // What is left of the width is shared out by how wide each column is of itself.
  let own = if free or wrap { () } else { range(n).map(i => { let l = (text(size: 7.6pt * k, head.at(i)),) + rows.map(r => if r.at(i) == none { [] } else if type(r.at(i)) in (int, float) { str(r.at(i)) } else { r.at(i) }); measure({ set text(font: sans, size: 8.6pt * k, number-width: "tabular"); stack(..l) }).width.pt() + 5.6 * k }) }
  table(columns: if free or wrap { (auto,) * (n - last) + (if free { auto } else { 1fr },) * last } else { own.map(v => v * 1fr) }, inset: (x: 0.9mm * k, y: 0.95mm * k), stroke: none, align: left,
    fill: (x, y) => if (y - 1) in mark { gold-wash },
    table.hline(stroke: 0.7pt + neel), table.header(repeat: false, ..head.map(t => text(fill: soft, size: 7.6pt * k, t))), table.hline(stroke: 0.3pt + neel),
    ..rows.enumerate().map(((i, r)) => (..r.map(c => if c == none { [] } else if type(c) in (int, float) { str(c) } else { c }), ..if i < rows.len() - 1 { (table.hline(stroke: 0.25pt + line-c),) })).flatten(), table.hline(stroke: 0.7pt + neel))
}
#let dot(t) = box(width: 1.6mm, height: 1.6mm, baseline: -0.4mm, fill: if t == "good" { patta } else if t == "hard" { kumkum } else { white }, stroke: 0.5pt + if t == "good" { patta } else if t == "hard" { kumkum } else { neel })
#let road-word(t, k) = if t.k == "road" { text(font: sans, size: 5.4pt * k, weight: 700, fill: white, t.t) } else if t.k == "sign" { box(width: 15mm * k, align(right, text(font: sans, size: 6.2pt * k, t.t))) } else { text(font: sans, size: 6.4pt * k, weight: if t.k == "birth" { 700 } else { 400 }, t.t) }
#let inside(d, w, h) = {
  if d.kind == "kundli" { let s = calc.min(w, h); align(center, kundli(d.chart, L, style: D.style, size: s, degrees: d.at("degrees", default: false))) }
  else if d.kind == "pic" {
    let (x0, y0, bw, bh) = d.frame; let wide = calc.min(w, h * bw / bh); let u = wide / bw; let k = calc.clamp(wide / (if d.look == "wheel" { 122mm } else { 174mm }), 0.5, 1.3)
    let word(t) = if d.look == "wheel" {
      if t.k == "sign" { text(font: sans, size: 6.6pt * k, fill: kumkum, t.t) } else if t.k == "house" { text(font: sans, size: 8pt * k, weight: 700, t.t) } else if t.k == "now" { box(fill: haldi, outset: 1mm * k, text(font: sans, size: 8pt * k, weight: 800, t.t)) } else { text(font: sans, size: 6.6pt * k, weight: 700, fill: if t.k == "sun" { white } else { neel }, t.t) }
    } else { road-word(t, k) }
    place(dx: (w - wide) / 2, box(width: wide, height: bh * u, { if not D.screen { place(image(bytes(d.pic.svg), format: "svg", width: wide)) }; for t in d.pic.words { at((t.x - (if t.k == "sign" and d.look == "roads" { 52 } else { 0 }) - x0) * u, (t.y - y0) * u, word(t), w: 30mm, h: 8mm) } }))
  }
  else if d.kind == "table" {
    // A long table in a wide box stands in two or three runs side by side, whichever lets the type be largest.
    let wrap = d.at("wrap", default: false); let mark = d.at("mark", default: ()); let gap = 5mm
    let set-in(m) = (k, free) => if m == 1 { plain(d.head, d.rows, k, free, mark: mark, wrap: wrap) } else { let n = calc.ceil(d.rows.len() / m); grid(columns: if free { (auto,) * m } else { (1fr,) * m }, column-gutter: gap, ..range(m).map(i => plain(d.head, d.rows.slice(i * n, calc.min(d.rows.len(), (i + 1) * n)), k, free, mark: mark.filter(q => q >= i * n and q < (i + 1) * n).map(q => q - i * n)))) }
    let best = (1, 99)
    for m in (1, 2, 3) { if m == 1 or (d.rows.len() >= 8 * m and wrap == false) { let f = set-in(m); let i = first(k => measure(block(width: w, f(k, false))).height <= h and (wrap != false or measure(f(k, true)).width <= w)); if i < best.at(1) { best = (m, i) }; if i == 0 { break } } }
    fit(w, h, set-in(best.at(0)), found: best.at(1))
  }
  else if d.kind == "facts" {
    let two = w > 110mm
    let one(list, k) = grid(columns: (auto, 1fr), column-gutter: 2.4mm * k, row-gutter: 1.75mm * k, ..list.map(((a, b)) => (lab(a, size: 7.6pt * k), { set par(leading: 0.42em); fig(b, size: 8.8pt * k) })).flatten())
    fit(w, h, (k, free) => if two { let m = calc.ceil(d.list.len() / 2); grid(columns: (1fr, 1fr), column-gutter: 6mm, one(d.list.slice(0, m), k), one(d.list.slice(m), k)) } else { one(d.list, k) }, wide: false)
  } else if d.kind == "bars" {
    fit(w, h, (k, free) => grid(columns: (auto, 1fr, auto), column-gutter: 2mm, row-gutter: 1.9mm * k, align: horizon, ..d.list.map(b => (fig(b.n, size: 8.6pt * k), box(width: 100%, height: 2.6mm * k, {
      place(rect(width: 100%, height: 100%, fill: wash)); place(rect(width: calc.min(1, b.v / d.max) * 100%, height: 100%, fill: if "at" in d and b.v < d.at { kumkum } else { neel })); if "at" in d { place(dx: d.at / d.max * 100%, dy: -0.5mm, line(angle: 90deg, length: 2.6mm * k + 1mm, stroke: 0.9pt + kumkum)) } }), fig(b.t, size: 8pt * k, fill: soft))).flatten()), wide: false)
  } else if d.kind == "heat" {
    fit(w, h, (k, free) => { set text(font: sans, size: 8.4pt * k, number-width: "tabular"); let c(v, lo, hi) = table.cell(fill: if v == none { white } else { heat(v, lo, hi) }, if v == none { [] } else { str(v) })
      table(columns: (auto,) + (1fr,) * 12 + (auto,), align: (x, y) => if x == 0 { left } else { center }, inset: (x: 0.8mm * k, y: 1.05mm * k), stroke: 0.3pt + white,
        [], ..d.head.map(t => text(fill: soft, size: 7.4pt * k, t)), [],
        ..d.rows.map(r => (r.n, ..r.cells.map(v => c(v, d.lo, d.hi)), text(weight: 600, r.sum))).flatten(),
        ..if "foot" in d { (text(weight: 600, d.foot.n), ..d.foot.cells.map(v => c(v, d.foot.lo, d.foot.hi)), text(weight: 600, d.foot.sum)) }) }, wide: false)
  } else if d.kind == "spans" {
    // As many columns as stand without crowding; each period is one block of nine lines.
    let n = calc.max(1, calc.min(d.list.len(), calc.floor(w / 36mm)))
    fit(w, h, (k, free) => grid(columns: (1fr,) * n, column-gutter: 3mm, row-gutter: 2.6mm * k, ..d.list.map(m => block(breakable: false, { set text(font: sans, number-width: "tabular")
      block(width: 100%, below: 0.9mm * k, fill: hue.at(m.g), inset: (x: 1mm, y: 0.9mm * k), stroke: if m.on { 0.9pt + kumkum }, { text(size: 8.6pt * k, weight: 600, m.n); push; text(size: 7.2pt * k, m.to) })
      for s in m.subs { block(width: 100%, above: 0mm, below: 0mm, inset: (x: 1mm, y: 0.48mm * k), fill: if s.at(3) { gold-wash }, { text(size: 8pt * k, s.at(0)); push; text(size: 7.8pt * k, fill: soft, s.at(2)) }) } }))), wide: false)
  } else if d.kind == "lives" {
    let n = calc.max(1, calc.min(d.rows.len(), calc.floor((h - 4mm) / 7.6mm))); let each = calc.min(10mm, (h - 4mm) / n); let side = 31mm; let long = w - side; let x(a) = side + calc.clamp(a, 0, 100) / 100 * long
    for (t, q) in d.at("marks", default: range(0, 100, step: 10).map(q => (str(q), q))) { place(dx: x(q), dy: 0.4mm, lab(size: 6.6pt, t)) }
    for (i, r) in d.rows.slice(0, n).enumerate() {
      let y = 4mm + i * each; let tall = each - 1.4mm
      place(dy: y, block(width: side - 2mm, height: tall, clip: true, align(horizon, { set par(leading: 0.28em); text(font: sans, size: 8pt, weight: 600, r.name); if r.source != "" and measure(text(font: sans, size: 6.4pt, r.source)).width < side - 2mm { linebreak(); lab(size: 6.4pt, r.source) } })))
      for p in r.list { let wide = x(p.z) - x(p.a); if wide > 0mm { place(dx: x(p.a), dy: y, rect(width: wide, height: tall, inset: 0.6mm, stroke: 0.35pt + white, fill: hue.at(p.g, default: wash), if wide > 6.4mm { align(left + horizon, text(font: sans, size: calc.min(7.6pt, wide / (0.56 * calc.max(4, p.n.clusters().len()))), weight: if p.on { 700 } else { 400 }, p.n)) })) } }
    }
    if d.now > 0 and d.now < 100 { place(dx: x(d.now), dy: 3.4mm, line(angle: 90deg, length: n * each, stroke: 1pt + kumkum)) }
  } else if d.kind == "says" {
    let n = if w > 120mm { 2 } else { 1 }
    fit(w, h, (k, free) => if d.list.len() == 0 { fig([None.], size: 9pt * k) } else { let one(l) = stack(spacing: 1.9mm * k, ..l.map(s => grid(columns: (3.2mm, 1fr), dot(s.tone), { set par(leading: 0.48em); text(font: serif, size: 9pt * k, s.text) }))); if n == 1 { one(d.list) } else { let m = calc.ceil(d.list.len() / 2); grid(columns: (1fr, 1fr), column-gutter: 6mm, one(d.list.slice(0, m)), one(d.list.slice(m))) } }, wide: false)
  } else if d.kind == "words" { fit(w, h, (k, free) => { set par(leading: 0.58em, spacing: 0.9em); text(font: serif, size: 10.5pt * k, d.text.split("\n").join(linebreak())) }, wide: false) }
  else if d.kind == "ruled" { let gap = 8mm; for i in range(1, calc.floor(h / gap) + 1) { place(dy: i * gap, line(length: w, stroke: 0.35pt + soft)) } }
  else if d.kind == "none" { lab(d.why, size: 8pt) }
}
#set document(title: D.title, author: "AstroGanit")
#set page(width: PW, height: PH, margin: 0mm)
#set text(font: serif, size: 10pt, fill: neel, lang: "en", fallback: true)
#set par(leading: 0.6em, spacing: 0.8em)
#for (i, boxes) in D.pages.enumerate() {
  if i > 0 { pagebreak() }
  if D.border { for m in (4.5mm, 5.7mm) { place(dx: m, dy: m, rect(width: PW - 2 * m, height: PH - 2 * m, stroke: 0.5pt + kumkum)) } }
  for b in boxes {
    let (w, h) = (b.w * 1mm, b.h * 1mm); let d = b.d
    place(top + left, dx: b.x * 1mm, dy: b.y * 1mm, block(width: w, height: h, clip: d.kind != "head", context {
      if d.kind == "head" {
        let both(k) = stack(spacing: 2.5mm * k, text(font: serif, size: 20pt * k, d.name), text(font: sans, size: 8.8pt * k, fill: soft, d.sub)); both(SIZES.at(first(k => { let m = measure(both(k)); m.width <= w and m.height + 1.2mm <= h }), default: 0.5))
      } else { if d.title != "" { heading-of(d.title); inside(d, w, h - 4.6mm) } else { inside(d, w, h) } }
    }))
  }
  if boxes.len() == 0 { [] }
}
