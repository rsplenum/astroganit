# AstroGanit

India's almanac, exact and free, in English and the 22 scheduled languages, and behind it the fullest Jyotish engine we know of.

- **For a household:** the day for any town in the world, a wall calendar to print, festivals with the reason for each date, a birth chart read in plain words, a check for feared doshas, matching and good days.
- **For an astrologer:** a workbench of 46 panes, a printed report of about 96 pages in which every statement names the book and verse it comes from, and a page designer whose page on the screen is the printed page itself. Almost thirty thousand rules, read from 21 books.
- **For a scholar:** sixteen old books verse by verse, the rules taken from them, and a count of how many births each rule fits. Births, years, questions, and what the sky was held to say for rain, crops and prices.
- **For a programmer:** the whole engine as one JSON answer, from a terminal or a single file.

Every figure is worked out on the reader's own device. Nothing about a birth is sent anywhere. A question to a real Jyotishi is the one thing that is paid.

- **Everything that is inside, counted by the code:** [docs/COVERAGE.md](docs/COVERAGE.md)

- **The plan in force:** [docs/PLATFORM.md](docs/PLATFORM.md)
- **For the Jyotishi:** [docs/JYOTISHI.md](docs/JYOTISHI.md)
- **What critics found, and what changed:** [docs/REVIEWS.md](docs/REVIEWS.md)
- **Where we are:** [docs/HANDOFF.md](docs/HANDOFF.md)
- **The earlier report and plan, for a paid practice:** [docs/FEASIBILITY.md](docs/FEASIBILITY.md), [docs/PLAN.md](docs/PLAN.md)

## Run it

Needs Node 22 or newer.

```
npm install
npm run dev       # the site, at http://localhost:4321
npm run verify    # every check
node packages/engine/cli.ts 1990-04-14 06:25 18.52 73.86 Asia/Kolkata   # one birth, everything, as JSON
```

## What is where

| | |
|---|---|
| `packages/engine` | The calculation, the reading and the rules of the old books. Plain TypeScript, no dependencies |
| `packages/report` | The printed report and the wall calendar: what they say, and how they are set (Typst) |
| `library` | The old books, verse by verse. Only text that is free of copyright |
| `packages/words` | Names and words in 23 languages, with where each came from |
| `apps/web` | The site: Astro and Tailwind, all static. `worker` holds the one server part, the paid question |
| `tools` | Builds the planet and town tables, counts how rare each yoga is, works the money model, runs the checks |
| `docs` | Report, plan, decisions, sources |

## Credits

Planet positions: JPL DE440, NASA/JPL-Caltech. Towns and time zones: [GeoNames](https://www.geonames.org/), CC BY 4.0. Town names in Indian languages: Wikidata, CC0. Dates, months and hours: Unicode CLDR. A few single interface words were checked against the GNOME, Ubuntu and Django catalogues. Coastlines: Natural Earth, public domain. Lives of known people, for the test of old sayings: Wikidata, CC0. Names of national and other holidays: Wikidata, CC0. Verses from Wikisource: CC BY-SA 4.0, credited in each file. Typesetting: Typst, Apache 2.0. Typefaces: the Anek family, Noto and Tiro, SIL Open Font License. Results were compared with Swiss Ephemeris and PyJHora; neither is included.
