// How many births does each rule from the old books hold for, and how well do the books speak of each matter?
// Casts random births (1940-2020, 0-55 N, any longitude) in several processes and counts.
// Run: node tools/book-rarity.mjs [births] [processes]   (writes packages/engine/src/books/rarity.json)
import { fork } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
const root = new URL("../packages/engine/", import.meta.url), part = process.env.PART, N = +(process.argv[2] ?? 20000), P = +(process.argv[3] ?? 4);
if (part === undefined) {
  const t = Date.now(), all = await Promise.all(Array.from({ length: P }, (_, i) => new Promise((ok, no) => { const k = fork(fileURLToPath(import.meta.url), [String(Math.ceil(N / P))], { env: { ...process.env, PART: String(i) }, execArgv: [] }); k.once("message", ok); k.once("exit", (c) => c && no(new Error(`part ${i} stopped with ${c}`))); })));
  const births = all.reduce((s, x) => s + x.births, 0), ids = Object.keys(all[0].rules), topics = Object.keys(all[0].topics);
  // For each matter, 101 marks: the net of kind over hard statements that 0, 1, 2 ... 100 in a hundred births stay below.
  const out = { births, rules: Object.fromEntries(ids.map((id) => [id, +(all.reduce((s, x) => s + x.rules[id], 0) / births).toPrecision(3)])), topics: Object.fromEntries(topics.map((k) => { const v = all.flatMap((x) => x.topics[k]).sort((a, b) => a - b); return [k, Array.from({ length: 101 }, (_, i) => v[Math.min(v.length - 1, Math.round((i / 100) * (v.length - 1)))])]; })) };
  await writeFile(new URL("src/books/rarity.json", root), JSON.stringify(out).replace('"topics"', '\n"topics"').replaceAll(',"', ',\n"') + "\n");
  const never = ids.filter((id) => !out.rules[id]), always = ids.filter((id) => out.rules[id] > 0.97);
  console.log(`${births} births, ${ids.length} rules, ${Math.round((Date.now() - t) / 1000)} s. Never: ${never.length}. Nearly always: ${always.length} ${always.slice(0, 20).join(" ")}`);
  console.log("never:", never.join(" "));
} else {
  const E = await import(new URL("src/index.ts", root).href), { everyRule, Kit, TOPICS } = await import(new URL("src/books/index.ts", root).href), { moreOf } = await import(new URL("src/books/more.ts", root).href);
  const eph = new E.Ephemeris((f) => readFile(new URL("data/eph/" + f, root))), a = Date.UTC(1940, 0, 1), b = Date.UTC(2020, 0, 1);
  let seed = 20261231 + 7919 * +part;
  const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
  await eph.cover(E.jdFromMs(a), E.jdFromMs(b)); await eph.coverSlow();
  const rules = await everyRule(), count = Object.fromEntries(rules.map((r) => [r.id, 0])), topics = Object.fromEntries(TOPICS.map((t) => [t, []]));
  for (let i = 0; i < N; i++) {
    const at = [a + rnd() * (b - a), rnd() * 55, rnd() * 360 - 180], c = E.makeChart(eph, ...at), off = Math.round(at[2] * 240), k = new Kit(c, moreOf(eph, c, E.dayFacts(eph, c, off), off)), net = Object.fromEntries(TOPICS.map((t) => [t, 0]));
    for (const r of rules) { if (!r.when(k)) continue; count[r.id]++; if (r.kind !== "period" && !r.grave) for (const t of r.topics) net[t] += r.tone === "good" ? 1 : r.tone === "hard" ? -1 : 0; }
    for (const t of TOPICS) topics[t].push(net[t]);
  }
  process.send({ births: N, rules: count, topics }, () => process.exit(0));
}
