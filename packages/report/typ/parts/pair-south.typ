#import "../kit.typ": *
#let mark(a) = if a == "yes" { good[Agrees] } else if a == "some" { text(weight: 600)[In part] } else { bad[Does not] }
#let show-part(d, D) = {
  grid(columns: (auto, 1fr), column-gutter: 8mm, align: horizon, text(font: sans, weight: 800, size: 46pt, fill: if d.passes { patta } else { kumkum }, [#d.eased#text(size: 18pt, weight: 600, fill: neel)[ of 10]]), block(width: 96mm)[His star is #d.stars.at(0), hers #d.stars.at(1). #if d.eased > d.plain [#d.plain agree outright and #(d.eased - d.plain) more by an exception.] else [No exception was needed.] #if d.passes [That meets the book's rule.] else [That does not meet the book's rule.]])
  v(3mm)
  chart-table((40mm, 18mm, 1fr, 27mm), ("", "", "From", "Speaks for"), d.rows.map(((n, a, why, about, eased)) => (text(weight: 700, n), mark(a), { why; if eased != "" { linebreak(); text(fill: patta, [Exception: ] + eased + [.]) } }, about)), size: 9pt, pad: 1.75mm)
  v(5mm)
  [== Also in the book]
  facts(d.also, cols: (34mm, 1fr), size: 9.5pt)
  v(5mm); lab(size: 8pt)[Kalaprakashika, chapter 13, after the English of N. P. Subramania Iyer, 1917. Where it speaks of a death for want of an agreement, we print that the agreement is wanting, and no more.]
}
