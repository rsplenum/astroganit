// One chart in which each rule from the old books holds, in the rule's own words: the library prints it beside the verse, so that a reader sees what the verse needs.
// Run: node tools/book-examples.mjs [births]   (writes packages/engine/src/books/examples.json)
import { readFile, writeFile } from "node:fs/promises";
const root = new URL("../packages/engine/", import.meta.url), N = +(process.argv[2] ?? 3000), at = (p) => import(new URL("src/" + p, root).href);
const E = await at("index.ts"), { everyRule, Kit } = await at("books/index.ts"), { moreOf } = await at("books/more.ts"), eph = new E.Ephemeris((f) => readFile(new URL("data/eph/" + f, root)));
const a = Date.UTC(1940, 0, 1), b = Date.UTC(2020, 0, 1); let seed = 777; const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
await eph.cover(E.jdFromMs(a), E.jdFromMs(b)); await eph.coverSlow();
// Three examples of each are enough to choose the shortest from.
const rules = await everyRule(), got = new Map(), need = new Map(rules.map((r) => [r.id, 3])); let open = rules, n = 0;
for (; n < N && open.length; n++) {
  const w = [a + rnd() * (b - a), rnd() * 55, rnd() * 360 - 180], c = E.makeChart(eph, ...w), off = Math.round(w[2] * 240), k = new Kit(c, moreOf(eph, c, E.dayFacts(eph, c, off), off)), done = new Set();
  for (const r of open) { const why = r.when(k); if (!why) continue; const t = why.because.join("; "), had = got.get(r.id); if (had === undefined || t.length < had.length) got.set(r.id, t); const left = need.get(r.id) - 1; need.set(r.id, left); if (!left) done.add(r); }
  if (done.size) open = open.filter((r) => !done.has(r));
}
await writeFile(new URL("src/books/examples.json", root), JSON.stringify(Object.fromEntries(rules.filter((r) => got.get(r.id)).map((r) => [r.id, got.get(r.id)])), null, 0).replaceAll('","', '",\n"') + "\n");
console.log(`${n} births, ${rules.length} rules, ${rules.length - got.size} without an example`, rules.filter((r) => !got.has(r.id)).slice(0, 20).map((r) => r.id).join(" "));
