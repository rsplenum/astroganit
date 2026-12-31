# Handoff

Short and current. History is in git; decisions are in [DECISIONS.md](DECISIONS.md); what critics found is in [REVIEWS.md](REVIEWS.md).

## State, 31 December 2026
- The engine and the site work and pass `npm run verify`: chart and reading, matching, panchang, good days, method. Nothing is on a public address.
- The report, the plan and the Jyotishi's sheet are written, and have been through two rounds of criticism.
- The words of the reading are a draft until he signs them.
- To let the owner try it on a phone: `node tools/preview.mjs FOLDER` packs a copy that opens inside a private artifact.

## Waiting on the owner
- Accept or change MONEY-1, 2, 3, 4, 6 and 7 in [DECISIONS.md](DECISIONS.md).
- Talk to him. Ask thirty people to pay for an hour ([stage 0](PLAN.md)).
- Ask an accountant whose name the business should be in. Write to one payment gateway.

## Next, one per session
**No building session until the ten readings are done.** Then:

| | Deliverable | Budget | Effort |
|---|---|---|---|
| 1 | His corrections from ten charts, as named rules with tests (agreement signed first) | M, 120 steps | Extra |
| 2 | Page about him, with booking and payment in test mode | L, 200 steps | high |
| 3 | The first paid report as a PDF, made on our server | L, 200 steps | Extra |

## Traps
- `packages/engine/src/rarity.json` goes stale when a yoga, a dosha or the weighing of a part of life changes: run `node tools/rarity.mjs`.
- The money tables in the report are written by `node tools/money.mjs`; do not edit them by hand.
- Section links on the reading page must not change the address: it holds the birth details. Anything in the address is untrusted.
- Births before standard time (1906 in India) use the town's own time: pass the longitude to `resolveCivil`.
- With no birth time nothing may rest on the ascendant or the Moon's exact degree. `timed(chart)` tells you; a test holds it.
- The site may load only its own files (content policy in `astro.config.mjs`). Inline `style=` in generated HTML is refused.
- The oracles in `tools/oracle` need a Python environment and are not part of `verify`; their results are saved as fixtures.

## Starter prompt
> Read docs/HANDOFF.md and docs/JYOTISHI.md. The Jyotishi has marked ten charts; his notes are attached. Turn each correction into a rule with his name, a test and a line in DECISIONS.md. Keep the default form at date, time and place. Show me one chart before and after.
