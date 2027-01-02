#import "kit.typ": *
#import "parts/cover.typ" as cover
#let D = json("/d.json")
#show: book.with(title: D.title, footer: D.footer, lang: D.L.lang, from: D.from)
#cover.show-part(D)
#if D.parts.len() > 9 { import "parts/contents.typ" as c; c.show-part(D) }
#counter(page).update(1)
#let own = D.at("digits", default: none)
#for p in D.parts { import "parts/" + p.id + ".typ" as m; part(p.sa, p.title, p.lead, id: p.id); { show regex("[0-9]"): it => if own == none { it } else { own.at(int(it.text)) }; m.show-part(p.d, D) } }
#if D.from != none { signed(D.from, D.made, plain: D.at("patra", default: false)) }
