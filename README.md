# AstroGanit

Jyotish, worked out exactly and explained plainly. A visitor gives a date, a time and a place; their own device casts the chart and reads it, with the reason under every line. It also matches two charts, gives the day's panchang and finds good days, for any town in the world.

- **Is it worth building?** [docs/FEASIBILITY.md](docs/FEASIBILITY.md)
- **How to build it:** [docs/PLAN.md](docs/PLAN.md)
- **For the Jyotishi:** [docs/JYOTISHI.md](docs/JYOTISHI.md)
- **What critics found, and what changed:** [docs/REVIEWS.md](docs/REVIEWS.md)
- **Where we are:** [docs/HANDOFF.md](docs/HANDOFF.md)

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
| `apps/web` | The site: Astro, Tailwind, no server code |
| `tools` | Builds the planet and town tables, counts how rare each yoga is, works the money model, runs the checks |
| `docs` | Report, plan, decisions, sources |

## Credits

Planet positions: JPL DE440, NASA/JPL-Caltech. Towns and time zones: [GeoNames](https://www.geonames.org/), CC BY 4.0. Typefaces: Eczar and Mukta, SIL Open Font License. Results were compared with Swiss Ephemeris and PyJHora; neither is included.
