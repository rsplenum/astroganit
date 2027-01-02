# Handoff

Short and current. History is in git; decisions are in [DECISIONS.md](DECISIONS.md); the plan in force is [PLATFORM.md](PLATFORM.md); everything the code holds is counted in [COVERAGE.md](COVERAGE.md).

## State, 2 January 2027
- **The free site** in English and the 22 scheduled languages: the living day, a calendar by the month, the year as a PDF for the wall and another in tables for those who cast by hand, festivals, birth chart, dosha check, matching, good days, and when each named time next comes (Guru Pushya, Panchak and the like). About 3,000 pages. Nothing is on a public address.
- **For astrologers, who come first:** `/astrologers` (the report on his own letterhead and cover, ₹99 for 30 in a month, free until payment opens). In English: `/report` (a printed book of 34 parts and about 96 pages, made in the browser, opening with the Sanskrit page a pandit writes), `/sheet` (an astrologer lays out a page of his own from 58 kinds of box, for one person or for two being matched, sees it as it will print, and makes it for one client or all), `/workbench` (46 panes round one chart, with a time needle; it reads and saves Jagannatha Hora's .jhd files), `/library` (sixteen books, with the rules drawn from them), `/good-hour`, `/year` (the king of the year, and the year's sky read for rain, crops and prices), `/evidence` (62 old sayings tested on real lives).
- **The engine** answers from a terminal or as one file: [ENGINE.md](ENGINE.md). Independent readers rebuilt its modules from the verses and compared; the faults they found are fixed and held in `packages/engine/test/checked.test.ts`.
- **The old books' rules** are being read a second time, whole, against the Sanskrit. What was wrong is counted on `/method`. Still to read: Bhrigu Sutra, Prasna Marga, Uttara Kalamrita, Bhavartha Ratnakara, Jaimini, the yearly books and the small ones; Jataka Parijata chapter 8 (118 verses) has no rules yet; Mansagari 3.43 to 3.48 and 5.10 to 5.19; Jataka Tattva 3.13, 4, 5, and its Sanskrit where only the English was read.
- **Hindi and English meanings of every verse we quote** ([READERS.md](READERS.md)): kept in `packages/words/meaning/`, one file a book, taken in and checked by `node tools/meaning.mjs`. First the verses a client's report can print (about 1,800), then the other verses with a rule, then the whole library. Other languages wait.
- It works without the internet once opened, and can be installed on a phone's home screen.
- The paid question (₹49) and the astrologer's month (₹99) work from end to end against a stand-in for Razorpay (`tools/ask.mjs`). It stays closed until its keys are set. Advertisements are wired and off until an AdSense id is set.
- To try it on a phone: `node tools/preview.mjs FOLDER` packs a copy that opens inside a private artifact.

## Waiting on the owner
1. Make the repository private, or say which licence the engine's code should carry. It has none today, so nobody else may use it.
2. Say yes to a Cloudflare address; buy a domain.
3. Razorpay account, its written yes, and the keys. AdSense application once the site is live.
4. Name, address and email for Terms and Privacy.
5. The Jyotishi: his sheet ([JYOTISHI.md](JYOTISHI.md)), his share, his languages.
6. The refund wording for the astrologer's month (`/terms`), and the GST question for both prices.
7. A native reader for each language ([how, without knowing it yourself](READERS.md)). Until one signs, a language shows words and numbers, never sentences.

## Next, one per session
| | Deliverable | Budget | Effort |
|---|---|---|---|
| 0 | The first ten astrologers on `/astrologers`: what they change, what they ask for, and whether their own software gives the same figures | M, 120 steps | high |
| 1 | What the owner finds on a phone and a computer, fixed as classes | M, 120 steps | high |
| 2 | Live on Cloudflare, with keys, a daily rebuild and the first real ₹49 | M, 120 steps | high |
| 3 | The report and workbench read by a working Jyotishi; his corrections, each against its book | M, 120 steps | Extra |
| 4 | Hindi signed: festival explanations, dosha answers and the report's sentences | L, 200 steps | Extra |
| 5 | Android app: the same engine offline, the day as a widget, a notice at sunrise | L, 200 steps | high |

## Traps
**Words and looks**
- `packages/words/almanac.json` outranks harvested names. A word goes in only if an almanac or a dictionary of that language uses it.
- Inside an SVG, left stays left even in Urdu (`svg text` in `global.css`).
- Inline scripts and `<style>` are refused by the content policy on built pages.
- Pictures of pages go stale when a look changes: `tools/pictures.mjs` (share pictures, icons), `tools/book-pictures.mjs` (the report on the front page), `tools/calendar-pictures.mjs` (the calendar, one for each language).

- `npm run slop` stops on a machine's phrase or on a word without a source. Add phrases in `packages/words/slop.json`.

**Engine**
- A rule joining two planets in one Sanskrit word means both. This was the commonest fault in every book read again. In the clause language `Su Ma` is both, `Su/Ma` either, and `A; B | C; D` is A, and B or C, and D.
- The everyday pages must not import `deep/` or `books/` in the browser, or every phone pays for the workshop. At build time it is fine. The calendar and the good hour load a part of it on their own.
- After adding a rule or a pane, run `node tools/coverage.mjs`. After adding a box to the sheet, `node packages/report/boxes.ts`.
- The same thing must be counted by one rule everywhere. Where books differ, the everyday pages, the report and the workbench's first choice must be the same (`checked.test.ts` holds padas, Chara and Mudda).
- `packages/engine/src/rarity.json` goes stale when a yoga, a dosha or the weighing of a part of life changes: `node tools/rarity.mjs`. The books' counts: `node tools/book-rarity.mjs 20000 4`, then `node tools/book-examples.mjs 30000`.
- `tools/lives/sayings.json` was fixed before the counting. Adding or dropping a saying afterwards would make the evidence page a lie.
- Births before standard time (1906 in India) use the town's own time: pass the longitude to `resolveCivil`.
- With no birth time nothing may rest on the ascendant or the Moon's exact degree. `timed(chart)` tells you; a test holds it.
- PyJHora and Swiss Ephemeris only answer questions from outside (`tools/oracle`). Their code is never read.

**Site**
- The home page is drawn for the day it was built and redrawn in the browser. A search engine sees the built day, so the live site needs a rebuild each night.
- Anything in the address is untrusted, and the reading's address holds the birth details: section links must not change it.
- Cloudflare builds from the top folder: `npm run build`, then `npx wrangler deploy`. `wrangler.jsonc` there is the public site; `apps/web/wrangler.paid.jsonc` adds the database and the hourly job for paid questions.
- The site's address is `SITE_URL` at build time. Without it, links for search engines point to an example address.
- The money tables are written by `node tools/money.mjs` and `node tools/platform.mjs`.
- `ONLY="^match" node tools/pages.mjs` runs part of the browser walk.

## Starter prompt
> Read docs/HANDOFF.md and docs/PLATFORM.md. I tried the site on my phone and computer; my notes are attached. Fix each as a class across every page and language, show me before and after, and keep every check passing.
