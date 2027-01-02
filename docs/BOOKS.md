# Writing rules from the books

One file per book (or per part of a big book) in `packages/engine/src/books/`, exporting `RULES: BookRule[]`. The shape is in `rule.ts`, the vocabulary in `kit.ts`. Use the kit's words; if a word is missing, write a small helper at the top of your own file.

## What one rule is
```ts
{ id: "bj.13.2", at: "13.2", kind: "yoga", name: "Adhi", topics: ["work", "fame"], tone: "good",
  says: "Leads an army, serves as minister or rules, according to how strong the three are.",
  when: (k) => { const g = (["Me", "Ju", "Ve"] as Graha[]).filter((x) => [6, 7, 8].includes(k.h(x, "Mo"))); return g.length === 3 ? yes(g, `${k.names(g)} hold the 6th, 7th and 8th from the Moon`) : null; } }
```
- `at` is chapter.verse in `library/<book>.json`. The id is `<book>.<chapter>.<verse>` and a letter when one verse holds several rules.
- Go verse by verse through the chapters you own. Every verse that says "when the chart is so, this follows" becomes a rule or several. Skip praise, definitions and arithmetic.
- Bulk statements (a planet in each of twelve houses, a lord in each house, the Moon in a sign seen by each planet) are written as compact tables with a small generator, one line per statement, each with its verse.
- `says` is ours: what the verse says follows, in plain English of at most about 30 words, faithful, no softening and no colouring, no "may" the verse does not have. Turn old stock phrases into what they mean ("lord of elephants" is a person of great means). Never copy a translator's sentence.
- `because` states this chart's own facts ("Jupiter in Cancer, house 4"), not the rule.
- A child is a child: putra and suta are "child", and a verse that turns on whether children are boys or girls is not written down at all (PCPNDT Act, 1994). `test/book-marks.test.ts` reads every sentence of every file for this.
- `name` only when the text names the combination. Plain letters, no marks, words as they are usually spelt in English books: "Gaja Kesari", "Veshi", "Neecha Bhanga Raja", "Shasha", "Kemadruma". Drop the word "yoga".
- `tone`: good, hard or mixed, by what the verse says.
- `grave` marks what an ordinary report leaves out: `death` (length or manner of anyone's life), `illness`, `loss` (ruin, prison, loss of family), `conduct` (slurs on character, sex or caste), `birth` (judgements on birth or parentage), `women` (verses that judge women as property or by chastity). Still write the rule: the library shows it and a scholar can switch it on. Mark the rule, never skip it, never soften it. `marks.ts` then looks over every rule and marks `illness` on any line about illness or harm to the body that a hand missed; a line about taking one's own life stays in the library and is never told to anyone of themselves, whatever is switched on.
- Where the text is unclear or corrupt, compare the printed editions; if it stays unclear, leave the verse out and list it at the end of the file in a comment with the reason.
- "Strong" and "weak" without a measure: use `k.able` and `k.unable`. Where the text asks for real strength among several planets: `k.strongest`, `k.mighty`.
- Nodes: the old books give Rahu and Ketu no aspect. `k.seenBy` leaves them out unless asked.

## Checks each file must pass (write the test beside it)
1. Every `at` exists in the library edition; ids are unique; `says` is not empty and has no diacritics or Devanagari.
2. Over 3,000 random births from `test/load.ts`'s ephemeris, every rule fires at least once, or is listed by id in the test with the reason it is rare. A rule that fires for more than 70 of 100 births is suspect: look again.
3. At least a dozen rules checked by hand against a chart built for the purpose, and the worked charts in the books where they name one.
4. No rule throws for any of those births, with and without `more`.
