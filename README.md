# AstroGanit

India's almanac, exact and free, in English and the 22 scheduled languages. The day for any town in the world, festivals with the reason for each date, a birth chart read in plain words, a check for feared doshas, matching and good days. Every figure is worked out on the reader's own device. A question to a real Jyotishi is the one thing that is paid.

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
```

## What is where

| | |
|---|---|
| `packages/engine` | The calculation and the reading. Plain TypeScript, no dependencies |
| `packages/words` | Names and words in 23 languages, with where each came from |
| `apps/web` | The site: Astro and Tailwind, all static. `worker` holds the one server part, the paid question |
| `tools` | Builds the planet and town tables, counts how rare each yoga is, works the money model, runs the checks |
| `docs` | Report, plan, decisions, sources |

## Credits

Planet positions: JPL DE440, NASA/JPL-Caltech. Towns and time zones: [GeoNames](https://www.geonames.org/), CC BY 4.0. Town names in Indian languages: Wikidata, CC0. Dates, months and hours: Unicode CLDR. A few single interface words were checked against the GNOME, Ubuntu and Django catalogues. Typefaces: the Anek family and Noto, SIL Open Font License. Results were compared with Swiss Ephemeris and PyJHora; neither is included.
