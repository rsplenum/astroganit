#import "../kit.typ": *
#let show-part(d, D) = timeline(d.cols.map(c => (title: c.title, w: c.w * 1mm, weight: c.at("weight", default: 400), size: c.size * 1pt, bands: c.bands)), 0, d.to, 200mm, years: d.years, now: d.now, now-label: d.now_label)
