# Testing the old sayings on real lives

1. `python3 tools/lives/fetch.py <folder>` asks Wikidata (public domain, CC0) for the birth dates of people by calling, born 1864 to 2007, where the day is known. Only the item number and the date are fetched, to tell one person from another; neither is kept.
2. `node tools/lives/count.mjs <folder>` turns them into counts by day and writes `packages/engine/data/lives/`: one file for each calling, the sky of each day at noon, and the result for each saying in `sayings.json`.

**How a saying is judged.** Each group is set against itself. How many of these people were born under the sign the saying asks for? Then how many would have been, had each been born on the same date one to twelve years earlier or later? That makes 24 other groups with the same season of birth and nearly the same generation. If the true figure lies among the 24, the sky of that day has shown nothing.

**Why not the Sun's sign.** The Sun returns to the same place on the same date, so those 24 groups can say nothing of it. It is set against everyone else in the file instead, and what it shows is the season of birth.

**What it cannot test.** The hour of birth is not known, so nothing that needs the rising sign or a house is tested, and the Moon's sign is right for about three births in four. 1 January is left out, since it is often written when the day is not known.

The sayings were chosen and committed before any was counted.
