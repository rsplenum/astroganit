// The look of the report. Every part uses these and nothing else, so the whole reads as one book.
// White paper, indigo ink, red for what a scribe wrote in red: titles, verse numbers and the double rules down both margins.
// The rules run off the top and bottom of every page, so on a screen they join from first page to last like the paper roll a birth chart was written on.
#let neel = rgb("#1c1b5a")
#let kumkum = rgb("#b81a36")
#let haldi = rgb("#f5b90a")
#let patta = rgb("#14614a")
#let soft = rgb("#5d5c86")
#let line-c = rgb("#cfcee2")
#let wash = rgb("#f3f2fa")
#let gold-wash = rgb("#fff1c4")
#let red-wash = rgb("#fbe9ec")
#let green-wash = rgb("#e3f2ec")
// Only the scripts that were loaded are named, or the typesetter warns at every word.
#import "fonts.typ": others
#let serif = ("Tiro Devanagari Sanskrit", "Anek Latin", ..others)
#let sans = ("Anek Latin", ..others)
#let W = 174mm // the width between the rules

#let rails = {
  for x in (10mm, 11.1mm) { place(top + left, dx: x, line(angle: 90deg, length: 297mm, stroke: 0.5pt + kumkum)); place(top + right, dx: -x, line(angle: 90deg, length: 297mm, stroke: 0.5pt + kumkum)) }
}
/// A whole number with its commas: 27,839 and 1,20,000.
#let big(n) = { let t = str(n); if t.len() < 4 { t } else { let head = t.slice(0, -3); let out = (t.slice(-3),); while head.len() > 2 { out.push(head.slice(-2)); head = head.slice(0, -2) }; if head != "" { out.push(head) }; out.rev().join(",") } }
#let running = state("running", "")
/// An astrologer's letterhead, small, over every page of his report.
#let head-line(from) = {
  set text(font: sans, size: 8pt, fill: neel)
  let words = { set par(leading: 0.35em); text(weight: 700, from.name); if from.title != "" and from.name.len() + from.title.len() < 64 { h(2mm); text(fill: soft, from.title) } }
  grid(columns: (auto, 1fr, auto), column-gutter: 2.5mm, align: horizon, if from.logo { image("/logo.png", height: 8mm) }, words, align(right, { set par(leading: 0.35em); box(width: 78mm, text(size: 7pt, fill: soft, from.lines.map(l => box(l)).join("  "))) }))
}
/// Where he signs: the end of the last page.
#let signed(from, made, plain: false) = block(above: 16mm, breakable: false, width: 100%, grid(columns: (1fr, 62mm), column-gutter: 8mm, align: bottom,
  { text(font: serif, size: 15pt, from.name); if from.title != "" { linebreak(); text(font: sans, size: 9pt, fill: soft, from.title) }; for l in from.lines { linebreak(); text(font: sans, size: 9pt, l) } },
  { line(length: 100%, stroke: 0.6pt + neel); v(-2mm); text(font: sans, size: 8pt, fill: soft, if plain { made } else [Signature, #made]) }))
#let book(title: "", footer: "", lang: "en", from: none, body) = {
  set document(title: title, author: if from == none { "AstroGanit" } else { from.name })
  set page(paper: "a4", margin: (x: 18mm, top: 20mm, bottom: 20mm), background: rails, header-ascent: 4mm, header: if from != none { head-line(from) }, footer-descent: 7mm, footer: context {
    set text(font: sans, size: 7.5pt, fill: soft)
    grid(columns: (1fr, auto, 1fr), footer, running.get(), align(right, text(fill: neel, weight: 600, size: 9pt, counter(page).display())))
  })
  set text(font: serif, size: 10pt, fill: neel, lang: "en", fallback: true)
  show: b => if lang == "ur" { set text(top-edge: 0.69em, bottom-edge: 0em); b } else { b } // Naskh letters stand in a taller line, which would sink them below the Latin beside them
  set par(leading: 0.68em, spacing: 0.95em)
  show heading: set text(font: sans, fill: neel, weight: 800)
  show heading.where(level: 2): it => block(above: 9mm, below: 3.2mm, sticky: true, text(size: 14pt, it.body))
  show heading.where(level: 3): it => block(above: 5mm, below: 2mm, sticky: true, text(size: 10.5pt, weight: 600, it.body))
  show link: set text(fill: neel)
  body
}
/// Opens a part: the Sanskrit name in red, the English one beside it, and a line on how to read what follows.
/// A part begins a new page. These follow on where the one before ends, if what is left of the page holds their title and this much more.
#let flows = (fears: 200mm, combinations: 62mm, houses: 176mm)
#let part(sa, en, lead, id: none) = {
  let need = flows.at(if id == none { "" } else { id }, default: none)
  let head = {
    running.update(if en == "" { sa } else { en })
    [#heading(level: 1, outlined: true, bookmarked: true, {
      set text(font: serif, weight: 400, size: 25pt)
      block(below: if en == "" { 7mm } else { 5.2mm }, text(fill: kumkum, sa)); if en != "" { block(above: 0mm, below: 4.6mm, text(font: sans, weight: 800, size: 17pt, en)) }
    }) #if id != none { label("part-" + id) }]
    if en == "" { v(4.5mm) }
    if lead != "" { block(width: 128mm, below: 7mm, text(size: 11pt, lead)) }
  }
  if need == none { pagebreak(weak: true); head } else { block(above: 14mm, breakable: false, width: 100%, { head; v(need) }); v(-need) }
}
/// Small labels and figures.
#let lab(x, fill: soft, size: 7.5pt) = text(font: sans, size: size, fill: fill, x)
#let fig(x, size: 8.5pt, weight: 400, fill: neel) = text(font: sans, size: size, weight: weight, fill: fill, number-width: "tabular", x)
#let dim(x) = text(fill: soft, x)
#let red(x) = text(fill: kumkum, x)
#let green(x) = text(fill: patta, x)
#let good(x) = text(fill: patta, weight: 600, x)
#let bad(x) = text(fill: kumkum, weight: 600, x)
#let tone(t, x) = if t == "good" { good(x) } else if t == "hard" { bad(x) } else { text(weight: 600, x) }
/// A table of figures. `cols` are widths, `head` the titles in red, `rows` lists of cells; `mark` shades rows by number.
#let chart-table(cols, head, rows, align: left, size: 8.5pt, mark: (), pad: 1.25mm, repeat: true) = {
  set text(font: sans, size: size, number-width: "tabular")
  set par(leading: 0.5em)
  let n = head.len()
  table(
    columns: cols, align: align, inset: (x: 1.1mm, y: pad), stroke: none,
    fill: (x, y) => if (y - 1) in mark { gold-wash },
    table.hline(stroke: 0.9pt + neel),
    table.header(repeat: repeat, ..head.map(h => text(fill: kumkum, weight: 600, size: size - 0.6pt, h))),
    table.hline(stroke: 0.4pt + neel),
    ..rows.enumerate().map(((i, r)) => (..r.map(c => if c == none { [] } else if type(c) in (int, float) { str(c) } else { c }), ..if i < rows.len() - 1 { (table.hline(stroke: 0.3pt + line-c),) })).flatten(),
    table.hline(stroke: 0.9pt + neel),
  )
}

// A table that measures its own words and sets its columns by them, smaller only if they would not fit: names run short in Hindi and long in Malayalam.
// `rows` are words, not content; `on` are the rows that hold today; `paint(row, col, body)` may colour a cell; `first` is room kept before the first word.
#let snug(head, rows, size: 8.5pt, on: (), mark: (), bold: (), red: (), pad: 1.25mm, first: 0mm, before: none) = layout(space => {
  let n = head.len()
  let wide(sz) = range(n).map(i => calc.max(measure(text(font: sans, size: sz - 0.6pt, weight: 600, head.at(i))).width, ..rows.enumerate().map(((k, r)) => measure(text(font: sans, size: sz, weight: if k in on { 700 } else if i in bold { 600 } else { 400 }, number-width: "tabular", r.at(i))).width)) + 2.4mm + if i == 0 { first } else { 0mm })
  let sz = size; let w = wide(sz)
  while w.sum() > space.width and sz > 5.4pt { sz -= 0.2pt; w = wide(sz) }
  let more = calc.max(0pt, space.width - w.sum()) / n
  chart-table(w.map(x => x + more), head, rows.enumerate().map(((k, r)) => r.enumerate().map(((i, c)) => { if i == 0 and before != none { before(k) }; text(weight: if k in on { 700 } else if i in bold { 600 } else { 400 }, fill: if k in on or i in red { kumkum } else { neel }, c) })), size: sz, pad: pad, mark: mark)
})

// One line of words, set smaller only if it would not fit.
#let one-line(size, set-at) = layout(space => { let sz = size; while measure(set-at(sz)).width > space.width and sz > 5pt { sz -= 0.2pt }; set-at(sz) })
/// Label and value pairs in a column.
#let facts(list, cols: (26mm, 1fr), size: 9pt) = grid(columns: cols, row-gutter: 2mm, column-gutter: 2mm, ..list.map(((a, b)) => (lab(a, size: size - 1.2pt), fig(b, size: size))).flatten())
/// A Sanskrit verse as the old books set it, with its place in red and what it says under it.
#let verse(sa, where, size: 11pt, means: "") = block(breakable: false, above: 2.5mm, below: if means == "" { 2.5mm } else { 3.6mm }, {
  text(font: serif, size: size, sa.split("\n").join(linebreak())); h(2mm); box(text(fill: kumkum, font: sans, size: 7.5pt, where))
  if means != "" { block(above: 1.9mm, below: 0mm, { set par(leading: 0.56em); text(font: serif, size: size - 1.6pt, fill: soft, means) }) }
})
/// Text with its reasons beside it in a narrow column.
#let beside(main, side, w: 52mm) = grid(columns: (1fr, w), column-gutter: 7mm, main, { set text(font: sans, size: 8pt, fill: soft); set par(leading: 0.55em, spacing: 0.7em); side })
/// A bar from 0 to `max`, with an optional mark.
#let bar(v, max, w: 30mm, h: 2.2mm, fill: neel, at: none) = box(width: w, height: h, baseline: -0.1mm, {
  place(rect(width: 100%, height: 100%, fill: wash)); place(rect(width: calc.min(1, calc.max(0, v / max)) * 100%, height: 100%, fill: fill))
  if at != none { place(dx: at / max * w, line(angle: 90deg, length: h + 1mm, stroke: 0.8pt + kumkum), dy: -0.5mm) }
})
/// Shade for a count between lo and hi: red wash when low, white in the middle, green wash when high.
#let heat(v, lo, hi) = { let t = (v - lo) / calc.max(0.0001, hi - lo); if t < 0.5 { color.mix((rgb("#f4b9c3"), (0.5 - t) * 2 * 100%), (white, t * 2 * 100%)) } else { color.mix((rgb("#a9d8c5"), (t - 0.5) * 2 * 100%), (white, (1 - t) * 2 * 100%)) } }

/// Puts something at a point, whatever its size.
#let at(x, y, body, w: 30mm, h: 10mm, to: center + horizon) = place(top + left, dx: x - if to.x == center { w / 2 } else if to.x == right { w } else { 0mm }, dy: y - h / 2, box(width: w, height: h, align(to, body)))
/// Each planet keeps one colour all through: the ones tradition gives them, thinned so that ink reads on top.
#let hue = (Su: rgb("#ffc2a1"), Mo: rgb("#dbe5f4"), Ma: rgb("#f4a2a9"), Me: rgb("#b5ddb0"), Ju: rgb("#ffd95e"), Ve: rgb("#f6dcec"), Sa: rgb("#9aa4da"), Ra: rgb("#bdb7cc"), Ke: rgb("#dcc4a4"))
/// Years down the page, one column for each way of counting. `cols`: (title, w, bands: ((a, b, label, colour key), ...)); `from`, `to` in years of age.
#let timeline(cols, from, to, height, years: (), now: none, now-label: "now", gutter: 1.6mm, scale-w: 17mm) = {
  let y(a) = (calc.clamp(a, from, to) - from) / (to - from) * height
  let total = cols.map(c => c.w).sum() + gutter * cols.len() + scale-w
  block(width: total, height: height + 9mm, breakable: false, {
    for (a, label) in years { place(dx: 0mm, dy: 9mm + y(a), line(length: total, stroke: 0.3pt + line-c)); at(0mm, 9mm + y(a), box(fill: white, outset: (right: 1mm), text(font: sans, size: 7.5pt, fill: soft, label)), w: scale-w, h: 5mm, to: left + horizon) }
    let x = scale-w
    for c in cols {
      place(dx: x, dy: 0mm, box(width: c.w, height: 8mm, align(left + bottom, { set par(leading: 0.35em); text(font: sans, size: 7.5pt, weight: 600, fill: kumkum, c.title) })))
      for b in c.bands { let (a0, a1, label, key) = (b.at(0), b.at(1), b.at(2), b.at(3)); if a1 > from and a0 < to {
        let h = y(a1) - y(a0); let col = hue.at(key, default: if key == "red" { rgb("#f4b9c3") } else if key == "green" { rgb("#a9d8c5") } else { wash })
        place(dx: x, dy: 9mm + y(a0), rect(width: c.w, height: h, fill: col, stroke: 0.35pt + white))
        if h > 1.75mm { let sz = calc.min(c.at("size", default: 8pt), h * 0.78); at(x + 1mm, 9mm + y(a0) + h / 2, text(font: sans, size: sz, weight: c.at("weight", default: 400), label), w: c.w - 1.2mm, h: 4mm, to: left + horizon) }
      } }
      x += c.w + gutter
    }
    if now != none and now > from and now < to { place(dx: 0mm, dy: 9mm + y(now), line(length: total, stroke: 1pt + kumkum)); at(0mm, 9mm + y(now), box(fill: kumkum, inset: (x: 1mm, y: 0.6mm), text(font: sans, size: 7.5pt, weight: 600, fill: white, now-label)), w: scale-w, h: 5mm, to: left + horizon) }
  })
}

/// Blocks in two columns of even height when they fit on a page together, else running on from column to column. `items`: ((head or none, (block, ...)), ...)
#let two-up(items, gutter: 7mm, gap: 2.3mm) = layout(size => {
  let w = (size.width - gutter) / 2; let flat = ()
  for (head, list) in items { for (i, b) in list.enumerate() { flat.push((if i == 0 { head } else { none }, b)) } }
  let one((h, b)) = block(breakable: false, spacing: gap, width: w, { if h != none { block(above: 3.6mm, below: 2.2mm, text(font: sans, size: 9.2pt, weight: 600, fill: kumkum, h)) }; b })
  let hs = flat.map(x => measure(one(x)).height + gap.to-absolute()); let total = hs.sum(default: 0mm)
  if total / 2 < 190mm { let (k, acc) = (0, 0mm); while k < flat.len() and acc + hs.at(k) / 2 < total / 2 { acc += hs.at(k); k += 1 }; grid(columns: (w, w), column-gutter: gutter, for x in flat.slice(0, k) { one(x) }, for x in flat.slice(k) { one(x) }) }
  else { columns(2, gutter: gutter, for x in flat { one(x) }) }
})

// ---- The birth chart, drawn in the three ways of India ----
#let G = ("Su", "Mo", "Ma", "Me", "Ju", "Ve", "Sa", "Ra", "Ke")
#let n-mid = ((200, 92), (100, 34), (34, 102), (100, 192), (34, 302), (100, 372), (200, 292), (300, 372), (366, 302), (300, 192), (366, 102), (300, 34))
#let n-num = ((200, 178), (100, 80), (81, 100), (181, 200), (81, 300), (100, 320), (200, 223), (300, 320), (319, 300), (219, 200), (319, 100), (300, 80))
#let n-kind = ("open", "down", "left", "open", "left", "up", "open", "up", "right", "open", "right", "down")
#let s-at = ((0, 1), (0, 2), (0, 3), (1, 3), (2, 3), (3, 3), (3, 2), (3, 1), (3, 0), (2, 0), (1, 0), (0, 0))
#let e-mid = ((200, 72), (92, 32), (30, 92), (66, 206), (30, 306), (92, 372), (200, 340), (308, 372), (370, 306), (334, 206), (370, 92), (308, 32))
#let e-num = ((200, 14), (26, 12), (16, 125), (66, 146), (16, 279), (26, 390), (200, 281), (374, 390), (383, 279), (334, 146), (383, 125), (374, 12))
#let south-sizes = (17, 17, 16, 14, 13, 12, 10.5, 9.5, 9)
/// `ch`: (asc, signs, deg?, retro?, extra?); `L`: names. `extra` is a dictionary from sign to a list of short marks (special points).
// Names one under another in a corner triangle of the eastern chart, each on a line wide enough for it and clear of the sign's number (`num`).
// `cell` and `num` are in four-hundredths of the chart, `u` is one of them on paper, `items` make a name at a given size.
#let tuck(cell, num, items, most, u) = context {
  let span(y) = { let xs = (); for i in range(3) { let (x1, y1) = cell.at(i); let (x2, y2) = cell.at(calc.rem(i + 1, 3)); if y1 != y2 and y >= calc.min(y1, y2) and y <= calc.max(y1, y2) { xs.push(x1 + (y - y1) * (x2 - x1) / (y2 - y1)) } }; if xs.len() < 2 { (999, -999) } else { (calc.min(..xs), calc.max(..xs)) } }
  let room(y, h) = { let (a, b) = span(y - h / 2); let (c, d) = span(y + h / 2); let (lo, hi) = (calc.max(a, c), calc.min(b, d)); if hi > lo and calc.abs(y - num.at(1)) < h / 2 + 7 { if num.at(0) - 11 - lo > hi - num.at(0) - 11 { (lo, num.at(0) - 11) } else { (num.at(0) + 11, hi) } } else { (lo, hi) } }
  let low = calc.min(..cell.map(p => p.at(1))); let high = calc.max(..cell.map(p => p.at(1))); let heart = cell.map(p => p.at(1)).sum() / 3; let sz = most; let k = items.len()
  while true {
    let ws = items.map(f => measure(f(sz)).width / u); let h = sz * 1.15; let step = sz * 1.1; let best = (-999, 0)
    for i in range(34) { let y = low + i * 4; let free = calc.min(..ws.enumerate().map(((j, w)) => { let (lo, hi) = room(y + j * step, h); hi - lo - w - 5 })); let off = calc.abs(y + (k - 1) * step / 2 - heart); let good = if free < 0 { free } else { calc.min(free, 12) + (high - low - off) * 0.3 }; if good > best.at(0) { best = (good, y) } }
    if best.at(0) >= 0 or sz <= 7 { for (j, f) in items.enumerate() { let y = best.at(1) + j * step; let (lo, hi) = room(y, h); at((lo + hi) / 2 * u, y * u, f(sz), w: 120 * u, h: 20 * u) }; break }
    sz -= 0.5
  }
}
#let kundli(ch, L, style: "north", size: 62mm, degrees: true, rubric: none) = {
  let u = size / 400; let most = if size < 46mm and not degrees { 25 } else { 19 }
  let here(s) = G.filter(g => ch.signs.at(g, default: -1) == s)
  let marks(s) = ch.at("extra", default: (:)).at(str(s), default: ())
  let deg = ch.at("deg", default: none)
  let tag(g, sz) = { set text(font: sans, size: sz * u, weight: 600); L.tag.at(g); if degrees and deg != none and g in deg { text(weight: 400, size: 0.72em, baseline: -0.18em, str(deg.at(g))) }; if ch.at("retro", default: (:)).at(g, default: false) { text(fill: kumkum, size: 0.62em, baseline: -0.3em, L.at("back", default: "R")) } }
  let big-marks = ch.at("big", default: false) // a chart of figures alone
  let put(list, ms, x, y, kind) = {
    let items = list.map(g => (sz) => tag(g, sz)) + ms.map(m => (sz) => if big-marks { text(font: sans, size: 27 * u, weight: 600, fill: neel, m) } else { text(font: sans, size: sz * 0.72 * u, fill: soft, m) })
    let k = items.len(); if k == 0 { return }
    let one = kind in ("left", "right"); let wide = kind in ("down", "up"); let two = not one and k > (if wide { 1 } else { 3 }); let rows = if two { calc.ceil(k / 2) } else { k }; let odd = two and calc.odd(k)
    let size = calc.min(most, if one { 186 / (1.08 * k + 7.0) } else if wide { if two { 190 / (2.16 * (rows - if odd { 1 } else { 0 }) + 7.6) } else { most } } else if two { 16 } else { most })
    let step = size * 1.12; let gap = size * 1.75
    let top = if kind == "down" and two { 10 + size / 2 + (if k == 2 { 9 } else { 0 }) } else if kind == "up" and two { 390 - size / 2 - (if k == 2 { 9 } else { 0 }) - (rows - 1) * step } else { y - (rows - 1) * step / 2 }
    for (i, f) in items.enumerate() {
      let j = if odd and kind == "up" { i + 1 } else { i }; let alone = odd and (if kind == "up" { i == 0 } else { i == k - 1 }); let row = if two { calc.floor(j / 2) } else { i }
      let cx = if one and k > 1 { if kind == "left" { 9 } else { 391 } } else if two and not alone { x + (if calc.odd(j) { gap } else { -gap }) } else { x }
      at(cx * u, (top + row * step) * u, f(size), w: 200 * u, h: 30 * u, to: (if one and k > 1 { if kind == "left" { left } else { right } } else { center }) + horizon)
    }
  }
  let L1 = 0.75pt + neel; let L2 = 0.45pt + neel
  box(width: size, height: size, {
    if style == "north" {
      place(polygon(fill: gold-wash, (200 * u, 0mm), (300 * u, 100 * u), (200 * u, 200 * u), (100 * u, 100 * u)))
      place(rect(width: size, height: size, stroke: L1)); place(line(end: (size, size), stroke: L2)); place(line(start: (size, 0mm), end: (0mm, size), stroke: L2))
      place(polygon(stroke: L2, (200 * u, 0mm), (size, 200 * u), (200 * u, size), (0mm, 200 * u)))
      for h in range(12) { let s = calc.rem(ch.asc + h, 12); let (x, y) = n-mid.at(h); let (a, b) = n-num.at(h); at(a * u, b * u, text(font: sans, size: if most > 19 { 15 * u } else { 11.5 * u }, fill: kumkum, str(s + 1)), w: 40 * u, h: 20 * u); put(here(s), marks(s), x, y, n-kind.at(h)) }
    } else if style == "south" {
      let (r0, c0) = s-at.at(ch.asc); place(dx: c0 * 100 * u, dy: r0 * 100 * u, rect(width: 100 * u, height: 100 * u, fill: gold-wash))
      place(rect(width: size, height: size, stroke: L1)); place(dx: 100 * u, dy: 100 * u, rect(width: 200 * u, height: 200 * u, stroke: L2))
      for k in (100, 300) { for a in (0, 300) { place(line(start: (k * u, a * u), end: (k * u, (a + 100) * u), stroke: L2)); place(line(start: (a * u, k * u), end: ((a + 100) * u, k * u), stroke: L2)) } }
      for a in (0, 300) { place(line(start: (200 * u, a * u), end: (200 * u, (a + 100) * u), stroke: L2)); place(line(start: (a * u, 200 * u), end: ((a + 100) * u, 200 * u), stroke: L2)) }
      for s in range(12) {
        let (r, c) = s-at.at(s); let list = here(s); let ms = marks(s); let k = list.len() + ms.len()
        at((c * 100 + 6) * u, (r * 100 + 11) * u, text(font: sans, size: if most > 19 { 15 * u } else { 10 * u }, fill: kumkum, if s == ch.asc { L.lagna } else { str(s + 1) }), w: 88 * u, h: 18 * u, to: left + horizon)
        let two = k > 3; let rows = if two { calc.ceil(k / 2) } else { k }; let small = most > 19; let step = calc.min(if small { 30 } else { 20 }, 76 / calc.max(1, rows)); let sz = if small { calc.min(if two { 23 } else { 28 }, step * 0.95) } else { south-sizes.at(calc.min(8, k)) }
        for (i, g) in (list + ms).enumerate() { let row = if two { calc.floor(i / 2) } else { i }; at((c * 100 + 50 + (if two { if calc.odd(i) { 24 } else { -24 } } else { 0 })) * u, (r * 100 + 58 + (row - (rows - 1) / 2) * step) * u, if i < list.len() { tag(g, sz) } else { text(font: sans, size: if big-marks { 27 * u } else { sz * 0.72 * u }, fill: if big-marks { neel } else { soft }, weight: if big-marks { 600 } else { 400 }, g) }, w: 100 * u, h: 20 * u) }
      }
    } else {
      let cell = (((133, 0), (267, 0), (267, 133), (133, 133)), ((0, 0), (133, 0), (133, 133)), ((0, 0), (133, 133), (0, 133)), ((0, 133), (133, 133), (133, 267), (0, 267)), ((0, 267), (133, 267), (0, 400)), ((133, 267), (133, 400), (0, 400)), ((133, 267), (267, 267), (267, 400), (133, 400)), ((267, 267), (400, 400), (267, 400)), ((267, 267), (400, 267), (400, 400)), ((267, 133), (400, 133), (400, 267), (267, 267)), ((267, 133), (400, 0), (400, 133)), ((267, 0), (400, 0), (267, 133)))
      place(polygon(fill: gold-wash, ..cell.at(ch.asc).map(((x, y)) => (x * u, y * u))))
      place(rect(width: size, height: size, stroke: L1))
      for k in (133, 267) { place(line(start: (k * u, 0mm), end: (k * u, size), stroke: L2)); place(line(start: (0mm, k * u), end: (size, k * u), stroke: L2)) }
      for (a, b) in (((0, 0), (133, 133)), ((400, 0), (267, 133)), ((0, 400), (133, 267)), ((400, 400), (267, 267))) { place(line(start: (a.at(0) * u, a.at(1) * u), end: (b.at(0) * u, b.at(1) * u), stroke: L2)) }
      for s in range(12) {
        let list = here(s); let ms = marks(s); let k = list.len() + ms.len(); let (x, y) = e-mid.at(s); let (a, b) = e-num.at(s); let corner = calc.rem(s, 3) != 0; let two = corner and k > 1 or k > 4; let rows = if two { calc.ceil(k / 2) } else { k }
        at(a * u, b * u, text(font: sans, size: if most > 19 { 14 * u } else { 10.5 * u }, fill: kumkum, str(s + 1)), w: 30 * u, h: 16 * u)
        let small = most > 19; let sz = if corner { calc.min(if small { 19 } else { 14 }, 64 / calc.max(1, rows)) } else { calc.min(if small { 25 } else { 17 }, 96 / calc.max(1, rows)) }; let step = sz * 1.1; let latin = L.at("lang", default: "en") == "en"; let gap = if corner { if small and latin { 16 } else { 21 } } else { 28 }
        if corner and not latin and not big-marks and k > 0 { tuck(cell.at(s), e-num.at(s), list.map(g => sz => tag(g, sz)) + ms.map(m => sz => text(font: sans, size: sz * 0.72 * u, fill: soft, m)), if small { 21 } else { 18 }, u) }
        else { for (i, g) in (list + ms).enumerate() { let row = if two { calc.floor(i / 2) } else { i }; at((x + (if two { if calc.odd(i) { gap } else { -gap } } else { 0 })) * u, (y + (row - (rows - 1) / 2) * step) * u, if i < list.len() { tag(g, if two { calc.min(sz, if corner and small and latin { 15.5 } else if small and not corner { 18 } else { 12.5 }) } else { sz }) } else { text(font: sans, size: if big-marks { 27 * u } else { sz * 0.72 * u }, fill: if big-marks { neel } else { soft }, weight: if big-marks { 600 } else { 400 }, g) }, w: 90 * u, h: 20 * u) } }
      }
    }
  })
}
/// A chart with its name under it.
#let titled(ch, L, name, note: none, style: "north", size: 54mm, degrees: false) = block(breakable: false, { kundli(ch, L, style: style, size: size, degrees: degrees); v(-1.2mm); text(font: sans, size: 9pt, weight: 600, name); if note != none { linebreak(); lab(note) } })
/// A life from birth to a hundred as one strip. `list`: (n: label, a, z: ages, g: colour key, on: running now).
#let life-strip(name, source, list, now, h: 6.2mm) = block(breakable: false, spacing: 1.5mm, grid(columns: (33mm, 1fr), column-gutter: 3mm, { set par(leading: 0.4em); fig(weight: 600, size: 8.6pt, name); linebreak(); lab(size: 7pt, source) },
  layout(s => box(width: s.width, height: h, clip: true, {
    for p in list { let w = (p.z - p.a) / 100 * s.width; place(dx: p.a / 100 * s.width, rect(width: w, height: h, fill: hue.at(p.g, default: wash), stroke: 0.35pt + white, inset: 0.6mm, if w > 7mm { align(left + horizon, text(font: sans, size: calc.min(7.6pt, w / (0.56 * calc.max(4, p.n.clusters().len()))), weight: if p.on { 700 } else { 400 }, p.n)) })) }
    if now > 0 and now < 100 { place(dx: now / 100 * s.width, line(angle: 90deg, length: h, stroke: 1pt + kumkum)) }
  }))))
#let age-scale(from, every: 10) = grid(columns: (33mm, 1fr), column-gutter: 3mm, [], grid(columns: (1fr,) * 10, ..range(10).map(i => lab(size: 7pt, str(from + i * 10)))))
/// A drawing whose words come apart from it: `d` has svg, words and box (x, y, width, height), `look` turns a word into text.
#let worded(d, width, look, w: 30mm, h: 8mm) = {
  let (x0, y0, bw, bh) = d.box; let u = width / bw
  box(width: width, height: u * bh, { place(image(bytes(d.svg), format: "svg", width: width)); for t in d.words { at((t.x - x0) * u, (t.y - y0) * u, look(t), w: w, h: h) } })
}

/// Groups of short statements under full-width heads, in two columns of even height, each group straight after the last. Everything is measured first, so that no column is left
/// half empty and no head stands alone at the foot of a page. `groups` is a list of (head: content, units: list of content); `tail` is kept free at the foot.
#let spread(groups, gap: 8mm, between: 2.3mm, lead: 11mm, under: 3.5mm, tail: 2mm) = context {
  let w = (W - gap) / 2
  let full = 257mm - tail
  let room = 277mm - here().position().y - tail
  let tall(hs) = if hs.len() == 0 { 0mm } else { hs.sum() + between * (hs.len() - 1) }
  let halves(hs) = { let best = (calc.max(tall(hs), 0mm), hs.len()); for k in range(1, hs.len()) { let m = calc.max(tall(hs.slice(0, k)), tall(hs.slice(k))); if m < best.at(0) { best = (m, k) } }; best }
  let fill(hs, room) = { let k = 0; while k < hs.len() and tall(hs.slice(0, k + 1)) <= room { k += 1 }; k }
  let put(a, b) = block(spacing: 0mm, grid(columns: (w, w), column-gutter: gap, stack(spacing: between, ..a), stack(spacing: between, ..b)))
  for (n, g) in groups.enumerate() {
    let head = block(width: W, spacing: 0mm, breakable: false, g.head)
    let us = g.units.map(u => block(width: w, spacing: 0mm, breakable: false, u))
    let hs = us.map(u => measure(u).height)
    let top = if n == 0 { 0mm } else { lead }
    let size = measure(head).height + under
    if n > 0 and room < top + size + calc.min(halves(hs).at(0), 40mm) { pagebreak(); room = full; top = 0mm }
    if top > 0mm { v(top) }
    head; v(under); room -= top + size
    let i = 0
    while i < us.len() {
      let rest = hs.slice(i)
      let (m, k) = halves(rest)
      if m <= room { put(us.slice(i, i + k), us.slice(i + k)); room -= m; i = us.len() }
      else {
        let a = fill(rest, room); let b = if a > 0 { fill(rest.slice(a), room) } else { 0 }
        // A statement taller than the page would never end: it is set as it comes.
        if a == 0 and room >= full { us.at(i); i += 1 } else { if a > 0 { put(us.slice(i, i + a), us.slice(i + a, i + a + b)) }; i += a + b }
        pagebreak(); room = full
      }
    }
  }
}
/// A drawing from wheel-draw.ts: lines as one picture, words set in the report's own type.
#let pic(s, w, least: 0pt) = {
  let u = w / s.w
  block(width: w, height: s.h * u, {
    place(image(bytes(s.svg), format: "svg", width: w, height: s.h * u))
    for t in s.words {
      let b = text(font: sans, size: calc.max(t.size * u, least), fill: rgb(t.fill), weight: if t.bold { 700 } else { 400 }, top-edge: "baseline", bottom-edge: "baseline", t.t)
      let side = if t.anchor == "middle" { center } else if t.anchor == "end" { right } else { left }
      let x = t.x * u - if side == center { 40mm } else if side == right { 80mm } else { 0mm }
      place(dx: x, dy: t.y * u, if t.turn == 0 { box(width: 80mm, height: 0mm, align(side, b)) } else { rotate(t.turn * 1deg, origin: side + top, box(width: 80mm, height: 0mm, align(side, b))) })
    }
  })
}
/// One statement of a book: for, against or neither; where it is written; the facts of this chart that make it hold.
#let says(s, size: 9.2pt) = block(breakable: false, spacing: 2.3mm, grid(columns: (3.4mm, 1fr), box(width: 1.7mm, height: 1.7mm, baseline: -0.5mm, fill: if s.tone == "good" { patta } else if s.tone == "hard" { kumkum } else { white }, stroke: 0.6pt + if s.tone == "good" { patta } else if s.tone == "hard" { kumkum } else { neel }), { set par(leading: 0.5em); text(size: size, s.text); h(1.2mm); lab(s.where, size: 7pt); if s.at("how", default: "") != "" { lab([, #s.how], size: 7pt) }; if s.because.len() > 0 { linebreak(); lab(s.because.join("; "), size: 7.2pt) }; if s.hold != "" { h(1mm); lab(s.hold, fill: kumkum, size: 7.2pt) } }))
/// How many statements speak for and how many against, as a bar and in figures.
#let weigh(n, width: 34mm) = { let t = calc.max(1, n.at(0) + n.at(1)); box(width: width, height: 2mm, baseline: -0.2mm, { place(rect(width: width * n.at(0) / t, height: 2mm, fill: patta)); place(dx: width * n.at(0) / t, rect(width: width * n.at(1) / t, height: 2mm, fill: kumkum)) }); h(2mm); lab(size: 7.8pt)[#n.at(0) for, #n.at(1) against] }
