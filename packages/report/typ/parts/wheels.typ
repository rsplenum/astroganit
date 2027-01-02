#import "../kit.typ": *
#let name(dev, b, rest) = { text(font: serif, size: 14pt, dev); linebreak(); [*#b*#rest] }
#let tint(v) = if v == none { line-c } else if v { patta } else { kumkum }
#let show-part(d, D) = {
  name([सर्वतोभद्र], "Sarvatobhadra", [, auspicious on every side]); v(1mm)
  align(center, pic(d.sbc, 134mm)); v(1mm)
  grid(columns: (62mm, 1fr), column-gutter: 7mm,
    { [Each planet on the rim looks across the board: a fast one to its left, a backward one to its right, a middling one straight ahead. What its line meets, it strikes.]; parbreak(); lab([North is at the top. Gold: the birth star, sign and tithi. Red lines are harsh planets, green ones kind.], size: 8pt) },
    { strong(d.said); v(1.5mm)
      for r in d.strikes { block(spacing: 2.2mm, grid(columns: (19mm, 1fr), text(font: sans, size: 9pt, weight: 700, fill: tint(not r.at(4)), r.at(0)), { text(size: 9.4pt, r.at(3)); lab([ (#r.at(1), strikes the #r.at(2))], size: 8pt) })) } })
  pagebreak(weak: true)
  grid(columns: (1fr, 88mm), column-gutter: 7mm,
    { name([कोटचक्र], "The fort", [, from the birth star]); parbreak()
      [Three walls and four pillars. At each corner the stars walk in, stand at a pillar and walk out again. Kind planets inside guard it; harsh planets inside open its gates.]; v(2mm)
      text(font: sans, weight: 800, size: 22pt, fill: if d.verdict in ("Safe", "Holds") { patta } else if d.verdict == "Undecided" { neel } else { kumkum }, d.verdict); linebreak(); d.fort },
    pic(d.wall, 88mm, least: 5.4pt))
  v(3mm)
  grid(columns: (1fr, 1fr), column-gutter: 6mm, align: bottom, pic(d.sun, 84mm, least: 5.4pt), pic(d.moon, 78mm, least: 5.4pt))
  grid(columns: (1fr, 1fr), column-gutter: 6mm, name([सूर्यकालानल], "Surya Kalanala", [: the Sun's star at the foot of the middle staff]), name([चन्द्रकालानल], "Chandra Kalanala", [: the day's star on the eastern trident]))
  v(3mm)
  text(font: sans, weight: 700, size: 11pt)[Where #d.star falls]
  v(1mm)
  grid(columns: (1fr, 1fr), column-gutter: 6mm, row-gutter: 2.6mm, ..d.small.map(r => grid(columns: (3mm, 1fr), column-gutter: 2mm, box(width: 2.4mm, height: 2.4mm, fill: tint(r.at(5)), baseline: -0.6mm), { text(font: sans, size: 9pt, weight: 700, r.at(0)); if r.at(2) != "" { lab([ star #r.at(2)], size: 8pt) }; lab([, #r.at(1)], size: 8pt); linebreak(); text(size: 9.4pt)[#r.at(3): #r.at(4)] })))
  v(1fr)
  lab([Drawn from Narapati Jayacharya with Harivansha's Jayalakshmi. The sky is that of #d.date. These wheels turn with the sky; the workbench draws them for any day.], size: 8pt)
  pagebreak(weak: true)
  grid(columns: (1fr, 1fr), column-gutter: 7mm, row-gutter: 8mm, ..d.lines.map(w => block(breakable: false, {
    box(height: 82mm, align(center + horizon, pic(w.svg, 82mm, least: 5.6pt))); v(1mm)
    grid(columns: (3mm, 1fr), column-gutter: 2mm, box(width: 2.4mm, height: 2.4mm, fill: tint(w.tone), baseline: -0.6mm), { name(w.sa, w.n, [, #w.use]); linebreak(); text(size: 9.8pt, w.says) }) })))
  v(1fr)
  lab([Two stars on one line strike each other. Green: the line is clear. Red: a harsh planet stands on it. Grey: only kind planets, or not about you. Narapati Jayacharya; the sky is that of #d.date.], size: 8pt)
  pagebreak(weak: true)
  name([पुरुषाकारचक्र], "Nine men of stars", []); parbreak()
  [For each planet a man is drawn and the 27 stars are laid on him in order, beginning with the star that planet holds. Where your birth star, #d.star, falls is what that planet lays on you. The limb is lit and the star is gold.]
  v(4mm)
  grid(columns: (1fr,) * 3, column-gutter: 5mm, row-gutter: 5mm, ..d.men.map(m => align(center, block(breakable: false, {
    image(bytes(m.svg), format: "svg", width: 31.5mm); v(-1.5mm)
    text(font: sans, weight: 700, size: 11.5pt, m.n); text(font: sans, weight: 600, size: 9.5pt, fill: if m.tone == "good" { patta } else if m.tone == "hard" { kumkum } else { neel })[#h(1.6mm)#m.limb]; linebreak()
    text(size: 10pt, m.says); linebreak(); lab([star #m.at from #m.from], size: 7.8pt) }))))
  v(1fr)
  lab([Manasagari, chapter 4. The Moon's man begins from the star of the full moon nearest the birth, #d.full. He faces you, so his right hand is on your left. The Sun's man is the Dimbha wheel of Jatakabharana.], size: 8pt)
}
