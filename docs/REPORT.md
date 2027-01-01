# The printed report

`packages/report` turns a birth into a book. A part is two files with the same id:
- `src/parts/<id>.ts` exports a `Part` (`src/part.ts`): title, Sanskrit title, a lead of one or two plain sentences, and `data(x)`, which returns plain JSON. All arithmetic and all wording is here. Dates, figures and names go through `x.date`, `x.my`, `x.time`, `x.n`, `x.deg` and `x.L`, never by hand.
- `typ/parts/<id>.typ` exports `show-part(d, D)`: `d` is your data, `D` the whole report (`D.L` names, `D.style` chart style). It only sets what it is given.

Add the part to `src/parts/index.ts` in its printed place. Look at it: `cd packages/report && sh look.sh <folder> <birth 0-3> <id,id> <language> <north|south|east> <dpi>`.

## The look
One book, one voice. Use `kit.typ` and nothing else: its colours, its two typefaces, `part`, `chart-table`, `facts`, `beside`, `bar`, `heat`, `verse`, `timeline`, `kundli`, `titled`, `lab`, `fig`, `good`, `bad`. If a drawing is missing, write it in your own file with the kit's colours; if two parts need it, it goes in the kit.
- White paper, indigo ink. Red is for what a scribe wrote in red: titles, table heads, verse numbers, sign numbers, and "against". Green is "for". Gold marks the one thing to look at. Nothing else is coloured, except planets in a timeline.
- No boxes round things, no shadows, no rounded corners, no icons, no capitals for labels, no dots or dashes as ornament.
- Serif (Tiro) for sentences a person reads and for Sanskrit. Sans (Anek) for tables, labels and figures. Body 10 pt, tables 8 to 8.5 pt, labels no smaller than 7 pt.
- Show before you tell. If a thing can be a drawing or a table with a clear shape, it is. A page of sentences needs a reason.
- Every table says something on this chart. Mark the two or three rows that matter and say why in one line above the table.
- Never print the same fact twice in the report. Point to the page instead: `link(label("part-<id>"))[...]`.
- Keep a block that belongs together on one page (`block(breakable: false, ...)`). No heading alone at the foot of a page. No nearly empty pages: let the next block follow on.

## The words
Plain short English. A school-leaver must understand it and an astrologer must find nothing missing or blurred. Say what a thing is the first time it appears, in a few words, then use its name. Sentences state; they do not sell, warn or console. No "may indicate", no "it is important to note", no dashes for drama, no lists of three for rhythm, no questions to the reader.
- Say what the numbers say about this person: "Saturn is the strongest planet, with 1.42 times what it needs", not "Shadbala is an important measure".
- Where the schools differ, say which is used and what the other would give.
- Never foretell death, illness, disgrace or a certain event. Such lines from the books are `grave`: left out unless `x.pick.grave`, and counted in one line.
- Sanskrit terms in plain letters with no marks, as usually spelt. Plain English first, the term after it.

## Checks
`npx tsc --noEmit -p packages/report`. The report must set for all four births in `make.ts`, in English, Hindi and Tamil names, in all three chart styles, without an error, and you must have looked at every page you made, large enough to read.
