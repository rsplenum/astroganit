# Handoff

Short and current. History is in git; decisions are in [DECISIONS.md](DECISIONS.md); the plan in force is [PLATFORM.md](PLATFORM.md).

## State, 1 January 2027
- A free site in English and the 22 scheduled languages: the living day, festivals, birth chart, dosha check, matching, good days. 2,248 pages. Nothing is on a public address.
- Matching and good days are in 17 of the 22; Sindhi, Kashmiri, Bodo, Manipuri and Santali lack the words, and with Dogri have no dosha page. Where a menu word is missing the link is in English.
- The paid question (₹49, Razorpay) works from end to end against a stand-in for Razorpay. It stays closed until its keys are set.
- Advertisements are wired and switched off until an AdSense id is set. The build stops if one is put beside birth details.
- To try it on a phone: `node tools/preview.mjs FOLDER` packs a copy that opens inside a private artifact.

## Waiting on the owner
1. Make the repository private.
2. Say yes to a Cloudflare address; buy a domain.
3. Razorpay account, its written yes, and the keys. AdSense application once the site is live.
4. Name, address and email for Terms and Privacy.
5. The Jyotishi: his sheet ([JYOTISHI.md](JYOTISHI.md)), his share, his languages.
6. A native reader for each language. Until one signs, a language shows words and numbers, never sentences.

## Next, one per session
| | Deliverable | Budget | Effort |
|---|---|---|---|
| 1 | What the owner finds on a phone and a computer, fixed as classes | M, 120 steps | high |
| 2 | Live on Cloudflare, with keys, a daily rebuild and the first real ₹49 | M, 120 steps | high |
| 3 | Hindi signed: festival explanations and dosha answers in full sentences | M, 120 steps | Extra |
| 4 | Android app: the same engine offline, the day as a widget, a notice at sunrise | L, 200 steps | high |

## Traps
- `packages/words/almanac.json` outranks harvested names. A word goes in only if an almanac or a dictionary of that language uses it.
- Wedding months differ by region (`Custom` in `muhurta.ts`); each language has its own in `languages.ts`, and a reader in English gets it from the town.
- The home page is drawn for the day it was built and redrawn in the browser. A search engine sees the built day, so the live site needs a rebuild each night.
- `packages/engine/src/rarity.json` goes stale when a yoga, a dosha or the weighing of a part of life changes: run `node tools/rarity.mjs`.
- The tables in the reports are written by `node tools/money.mjs` and `node tools/platform.mjs`; do not edit them by hand.
- Anything in the address is untrusted, and the reading's address holds the birth details: section links must not change it.
- Births before standard time (1906 in India) use the town's own time: pass the longitude to `resolveCivil`.
- With no birth time nothing may rest on the ascendant or the Moon's exact degree. `timed(chart)` tells you; a test holds it.
- Share pictures and home-screen icons are drawn by `node tools/pictures.mjs` after a build; run it when the look or a menu word changes, then build again.
- Cloudflare builds from the top folder: `npm run build`, then `npx wrangler deploy`. `wrangler.jsonc` there is the public site; `apps/web/wrangler.paid.jsonc` adds the database and the hourly job for paid questions.
- The site's address is `SITE_URL` at build time. Without it, links for search engines point to an example address.
- Inside an SVG, left stays left even in Urdu (`svg text` in `global.css`).
- Inline `style=` in generated HTML is refused by the content policy. Draw bars as SVG.
- `ONLY="^match" node tools/pages.mjs` runs part of the browser walk.

## Starter prompt
> Read docs/HANDOFF.md and docs/PLATFORM.md. I tried the site on my phone and computer; my notes are attached. Fix each as a class across every page and language, show me before and after, and keep every check passing.
