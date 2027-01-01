#import "../kit.typ": *
#let show-part(d, D) = {
  grid(columns: (1fr,) * 4, column-gutter: 5mm, ..d.signs.map(((a, b, c)) => { lab(a); linebreak(); text(font: serif, size: 17pt, b); linebreak(); fig(c, fill: soft) }))
  v(5mm)
  let s = 84mm
  grid(columns: (s, s), column-gutter: 6mm,
    { kundli(d.rasi, D.L, style: D.style, size: s); v(-1mm); text(font: sans, weight: 600, size: 9.5pt)[Rashi chart] },
    { kundli(d.navamsa, D.L, style: D.style, size: s, degrees: false); v(-1mm); text(font: sans, weight: 600, size: 9.5pt)[Navamsha chart] })
  v(3mm)
  chart-table((auto, auto, auto, auto, auto, auto, auto, auto, auto, 1fr), ("Planet", "Sign", "Degree", "Nakshatra", "Qtr", "Star lord", "House", "Standing", "Karaka", "Condition"), d.rows, size: 8.2pt, pad: 1.02mm)
  v(2mm)
  grid(columns: (1fr, 1fr, 1.08fr), column-gutter: 7mm, facts(d.birth, cols: (15mm, 1fr), size: 8.4pt), facts(d.almanac, cols: (19mm, 1fr), size: 8.4pt), {
    lab("Periods running on " + d.made); v(1.2mm)
    set text(font: sans, size: 8.4pt, number-width: "tabular")
    grid(columns: (auto, auto, 1fr), column-gutter: 2.5mm, row-gutter: 2mm, ..d.dasha.map(((n, g, a, b)) => (lab(n, size: 7.2pt), text(weight: 600, g), [to #b])).flatten())
    v(1mm); lab(d.saturn, fill: neel, size: 8pt)
  })
}
