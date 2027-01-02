#import "../kit.typ": *
#let shade = (exalted: patta, moolatrikona: rgb("#5f9f88"), own: rgb("#5f9f88"), "great-friend": rgb("#bfe0d3"), friend: rgb("#dff0e9"), neutral: white, enemy: rgb("#fbe0e5"), "great-enemy": rgb("#f3b5c0"), debilitated: kumkum)
#let strip(cells) = { let w = (W - 7 * 0.8mm) / 8; grid(columns: (w,) * 8, gutter: 0.8mm, ..cells.map(((n, sign, dg)) => { let ink = if dg in ("exalted", "debilitated") { white } else { neel }; box(width: w, height: 5mm, fill: shade.at(dg), stroke: 0.35pt + line-c, inset: (x: 1.2mm), align(horizon, { set text(font: sans, fill: ink, size: 7.6pt); text(weight: 600, "D" + str(n)); h(1fr); sign })) })) }
#let says(s, size: 9.2pt) = block(breakable: false, spacing: 2.3mm, grid(columns: (3.4mm, 1fr), box(width: 1.7mm, height: 1.7mm, baseline: -0.5mm, fill: if s.tone == "good" { patta } else if s.tone == "hard" { kumkum } else { white }, stroke: 0.6pt + if s.tone == "good" { patta } else if s.tone == "hard" { kumkum } else { neel }), { set par(leading: 0.5em); text(size: size, s.text); h(1.2mm); lab(s.where, size: 7pt); if s.because.len() > 0 { linebreak(); lab(s.because.join("; "), size: 7.2pt) }; if s.hold != "" { h(1mm); lab(s.hold, fill: kumkum, size: 7.2pt) } }))
#let show-part(d, D) = {
  if d.rise != "" { d.rise; v(7mm) }
  spread(d.list.map(p => (
    head: {
      place(top + right, dy: -2mm, box(width: 52mm, { set align(right); if p.strength != none { lab([needs 1, has], size: 8pt); h(1.5mm); text(font: sans, weight: 800, size: 20pt, fill: if p.strength.strong { patta } else { kumkum }, str(p.strength.ratio)); linebreak(); lab([#{("Strongest", "Second", "Third", "Fourth", "Fifth", "Sixth", "Weakest").at(p.strength.rank - 1)} of the seven by shadbala], size: 8pt) } else { lab([Shadbala is not counted for the nodes], size: 8pt) } }))
      [#heading(level: 2, { box(width: 4mm, height: 4mm, fill: hue.at(p.id), stroke: 0.5pt + neel, baseline: 0.1mm); h(2.2mm); p.name; h(3mm); text(font: serif, weight: 400, fill: kumkum, p.sa) }) #label("planet-" + p.id)]
      text(size: 12.5pt, p.place)
      v(1.5mm)
      { set par(leading: 0.5em); facts(p.facts.map(((a, b)) => (a, b)), cols: (25mm, 1fr), size: 8.8pt) }
      v(1mm); strip(p.strip); v(-1mm)
      lab([Its sign in the sixteen charts: #p.twenty of 20 by vimshopaka#if p.honour != none [; #p.honour among the ten chief ones]. Full green is exalted, full red fallen; paler shades run from own sign through friend to foe.])
    },
    units: p.said.map(h => h.lines.enumerate().map(((i, s)) => if i == 0 { stack(spacing: 2.2mm, v(1mm), text(font: sans, weight: 700, size: 9pt, fill: kumkum, h.head), says(s)) } else { says(s) })).flatten(),
  )))
}
