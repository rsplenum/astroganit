/** Writes docs/COVERAGE.md: everything the engine, the library, the report and the workbench hold, counted from the code itself. Run it after adding a rule, a system, a part or a pane.
 *  node tools/coverage.mjs [--check]   with --check it only says whether the page is up to date. */
import { readdir, readFile, writeFile } from "node:fs/promises";
const root = new URL("..", import.meta.url), at = (p) => new URL(p, root), load = (p) => import(at("packages/engine/src/" + p)), n = (x) => x.toLocaleString("en-IN");
const [B, P, S, K, D, V, E, parts] = await Promise.all([load("books/index.ts"), load("deep/periods.ts"), load("deep/sign-periods.ts"), load("deep/sky-deep.ts"), load("deep/divisions.ts"), load("vargas.ts"), load("deep/everything.ts"), import(at("packages/report/src/parts/index.ts"))]);
const [W, Y, Q, DV] = await Promise.all([load("books/samhita.ts"), load("books/tajika-year.ts"), load("books/prasna.ts"), load("books/dvallabha.ts").catch(() => null)]), asks = [["Prashna Marga", "a Kerala astrologer, 1649", Q.ASK_RULES], ...(DV?.ASK_RULES ? [["Daivajna Vallabha", "names Varahamihira", DV.ASK_RULES]] : [])], other = W.EVERY.length + Y.YEAR_RULES.length + asks.reduce((a, [, , l]) => a + l.length, 0);
const rules = await B.everyRule(), per = new Map(); for (const r of rules) { const k = B.bookOf(r), c = per.get(k) ?? { rules: 0, grave: 0, verses: new Set() }; c.rules++; if (r.grave) c.grave++; c.verses.add(r.at); per.set(k, c); }
const library = []; for (const f of (await readdir(at("library"))).filter((x) => x.endsWith(".json")).sort()) { const b = JSON.parse(await readFile(at("library/" + f), "utf8")); library.push([b.title, b.author ?? "", (b.chapters ?? []).length, (b.chapters ?? []).reduce((s, c) => s + (c.verses?.length ?? 0), 0), b.translator ? "Sanskrit and English" : "Sanskrit"]); }
const panes = [...(await readFile(at("apps/web/src/bench/views/index.ts"), "utf8")).matchAll(/v\("([^"]+)", "([^"]+)", "([^"]+)"/g)].map((m) => m.slice(1));
const table = (heads, rows) => `| ${heads.join(" | ")} |\n|${heads.map((_, i) => (rows.length && rows.every((r) => typeof r[i] === "number") ? "---:" : "---")).join("|")}|\n${rows.map((r) => `| ${r.map((x) => (typeof x === "number" ? n(x) : x)).join(" | ")} |`).join("\n")}`;
const names = (l) => l.map((x) => x.name ?? x.id).join(", ");
const text = `# What is inside

Written by \`node tools/coverage.mjs\` from the code. Do not edit by hand.

**${n(rules.length + other)} rules: ${n(rules.length)} for a birth from ${per.size - (per.has("custom") ? 1 : 0)} books, ${P.PLANET_SYSTEMS.length + S.SIGN_SYSTEMS.length} period systems, ${K.AYANAMSAS.length} ayanamsas, ${K.HOUSE_SYSTEMS.length} house systems, ${panes.length} workbench panes, a report of ${parts.PARTS.length} parts.**

## Rules from the books
Each rule names its chapter and verse. "Left out" counts rules on death, illness, ruin and slurs: written down, and shown only to an astrologer who switches them on.

${table(["Book", "Author", "Rules", "Verses used", "Left out of an ordinary reading"], [...per].sort((a, b) => b[1].rules - a[1].rules).map(([k, c]) => [...B.BOOKS[k], c.rules, c.verses.size, c.grave]))}

Besides these, read from other charts than the birth:

${table(["Book", "Author", "Chart", "Rules", "Left out of an ordinary reading"], [["Tajika Neelakanthi", "Neelakantha", "the year", Y.YEAR_RULES.length, Y.YEAR_RULES.filter((r) => r.grave).length], ...asks.map(([t, a, l]) => [t, a, "the question", l.length, l.filter((r) => r.grave).length]), ["Brihat Samhita", "Varahamihira", "the world's sky", W.EVERY.length, "told apart, line by line"]])}

## The library
${table(["Book", "Author", "Chapters", "Verses", "Text"], library)}

## Periods
By star or planet (${P.PLANET_SYSTEMS.length}): ${names(P.PLANET_SYSTEMS)}.

By sign (${S.SIGN_SYSTEMS.length}): ${names(S.SIGN_SYSTEMS)}.

Each opens to ${P.LEVELS.length} levels: ${P.LEVELS.join(", ")}.

## Divisions
Named: ${[...V.VARGAS, ...(V.MORE_VARGAS ?? [])].map((v) => `${v.name} (D${v.n})`).join(", ")}. Any other division from 1 to 300 can be drawn.

## Sky
- **Ayanamsas:** ${names(K.AYANAMSAS)}.
- **Houses:** ${names(K.HOUSE_SYSTEMS)}.

## What the engine gives for one birth
${table(["Section", "What it holds"], E.SECTIONS.map((s) => [`\`${s.id}\``, s.about + (s.shy ? ". Given only when asked for by name" : "")]))}

## The report
${table(["Part", "What it says"], parts.PARTS.map((p) => [p.title, typeof p.lead === "string" ? p.lead : ""]))}

## The workbench
${table(["Pane", "What it shows", "Shelf"], panes)}

## Not here
- **Tatwa, Disha and Bhubana charts** and a few other names found in program menus: no old book in reach says how they are made, so they are not guessed at.
- **Unborn children:** nothing on a child's sex. The law forbids it (PCPNDT Act, 1994).
- **Caste, chastity and acts of love** in the old books: left out, each place noted at the foot of the book's file.
- **Modern translations under copyright** (Santhanam, Raman, Subrahmanya Sastri, Sharma, Ojha): read for their rules, never copied. The library has the Sanskrit in their place.
`;
const file = at("docs/COVERAGE.md");
if (process.argv.includes("--check")) { const same = (await readFile(file, "utf8").catch(() => "")) === text; console.log(same ? "coverage page is up to date" : "docs/COVERAGE.md is stale: run node tools/coverage.mjs"); process.exit(0); }
await writeFile(file, text); console.log(text.split("\n")[4], "\n", text.length, "letters");
