# The engine: how it is built and how it is checked

What it holds is counted in [COVERAGE.md](COVERAGE.md). To use it, read the next section; to add to it, read the rest and then the module you touch.

## Use it
From a terminal, with Node 22 and nothing else:
```
node packages/engine/cli.ts 1990-04-14 06:25 18.52 73.86 Asia/Kolkata                        everything, as JSON
node packages/engine/cli.ts 1990-04-14 06:25 18.52 73.86 +05:30 --only chart,periods --tidy  some of it, indented
node packages/engine/cli.ts --sections                                                       what there is
```
Also `--at 2027-01-02` (periods and transits for that day), `--ayanamsa raman`, `--node true`, `--depth 4`.

From code, on a server or in a page:
```js
import { Ephemeris } from "./packages/engine/src/index.ts";
import { everything } from "./packages/engine/src/deep/everything.ts";
const eph = new Ephemeris((file) => fetch("/eph/" + file).then((r) => r.arrayBuffer()));   // or read packages/engine/data/eph from disk
const all = await everything(eph, { year: 1990, month: 4, day: 14, hour: 6, minute: 25, lat: 18.52, lon: 73.86, zone: "Asia/Kolkata" }, { only: ["chart", "periods"] });
```
The same as one plain JavaScript file, with no build step, is offered on the site's `/on-your-site` page, beside the box that shows the day on any website.

Some pieces stand alone and are not part of one birth: `deep/elect.ts` and `deep/moment.ts` (good hours), `deep/search.ts` (ask the sky), `deep/rectify.ts` (find the birth time), `deep/couple.ts`, `deep/prashna.ts`, `deep/world-year.ts` and `deep/sankranti.ts`, `deep/holidays.ts` (Easter, and the Islamic months by the crescent), `deep/lives.ts` (the count on real lives).

## Layout
- `src/*.ts` — the everyday engine the public site loads: sky, chart, panchang, festivals, matching, muhurta. Keep it small; do not import `deep/` or `books/` from it.
- `src/deep/*.ts` — the full workshop: every period system, division, strength, point, wheel, annual chart. Loaded only by the report and the workbench.
- `src/books/*.ts` — rules taken from the old books, one file per book, written against `kit.ts` in the shape of `rule.ts`. Every rule names its verse.
- `library/*.json` — the books themselves, verse by verse. Only text whose copyright has ended, or that is offered under an open licence.
- `test/` — one test file per module. `test/fixtures/` — answers from other programs and from the books.

## Conventions
- Pure functions of their inputs. No clock, no randomness, no network, no AI. The same birth gives the same bytes.
- TypeScript run as it is by Node 22 and later and by Vite: type-only syntax, `.ts` in imports, no enums, no parameter properties, no new dependencies.
- Signs 0 (Aries) to 11 (Pisces). Stars 0 (Ashwini) to 26 (Revati). Houses 1 to 12. Planets `Su Mo Ma Me Ju Ve Sa Ra Ke`. Longitudes are sidereal degrees in the chart's ayanamsa. Instants are milliseconds since 1970 UT, or UT Julian days where the name says `jd`.
- Results are plain JSON data: numbers, strings, arrays, objects. No classes, Maps or functions in what is returned.
- Names are plain-letter Sanskrit ("Shodashottari"), with an `id` in lower case. Longer text is short, plain English.
- Where books or schools differ, offer each as a named option, state the source of each in a comment, and make the default the one most Indian astrologers use. Never pick silently.
- Where something does not apply (polar day, no birth time, outside a rule's condition), return `null` or `applies: false` with the reason. Never a guess.

## Checking
- Two independent witnesses for every calculation: another program and a printed rule or worked example. Say which in the test.
- PyJHora and Swiss Ephemeris are under the AGPL. They run only on a developer's machine, as black boxes, to write answers into `test/fixtures/`. Never copy, translate or paraphrase their code, and never import them from ours.
- When another program disagrees, go to the book. If the book supports ours, keep ours and record the difference in the test with the verse. If it supports theirs, fix ours. If the books differ, offer both.
- A test that compares lists every mismatch and asserts that the list is empty. No tolerance wide enough to hide a wrong rule.

## Sources
- Quote the old Sanskrit. Describe a modern translation in our own words and never copy its sentences: most translators' copyright still runs.
- Cite by our library's chapter and verse where the book is in the library.
