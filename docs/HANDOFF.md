# Handoff

Short and current. History is in git; decisions are in [DECISIONS.md](DECISIONS.md).

## State, 31 December 2026
- Engine and site work and pass `npm run verify`. Not deployed.
- Report, plan and the Jyotishi's sheet are written.
- Waiting on the owner: accept or change MONEY-1 to 3; talk to the Jyotishi; ask Razorpay or Cashfree for written approval; choose a domain.

## Next, one per session
| | Deliverable | Budget | Effort |
|---|---|---|---|
| 1 | His corrections from ten charts, as named rules with tests | M, 120 steps | Extra |
| 2 | Page about him, with booking and payment in test mode | L, 200 steps | high |
| 3 | The first paid report as a PDF | L, 200 steps | Extra |

## Traps
- `packages/engine/src/rarity.json` goes stale when a yoga rule changes: run `node tools/rarity.mjs`.
- The money tables in the report are written by `node tools/money.mjs`; do not edit them by hand.
- Section links on the reading page must not change the address: it holds the birth details.
- The oracles in `tools/oracle` need a Python environment and are not part of `verify`; their results are saved as fixtures.

## Starter prompt
> Read docs/HANDOFF.md and docs/JYOTISHI.md. The Jyotishi has marked ten charts; his notes are attached. Turn each correction into a rule with his name, a test and a line in DECISIONS.md. Keep the default form at date, time and place. Show me one chart before and after.
