// How common is each yoga, dosha and life-area score? Casts many random births (1940-2020, 0-55 N, any longitude) and counts.
// Run: node tools/rarity.mjs   (writes packages/engine/src/rarity.json)
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
const root = new URL("../packages/engine/", import.meta.url);
const { Ephemeris, makeChart, yogas, doshas, areaScores, RULES, jdFromMs } = await import(new URL("src/index.ts", root).href);
const eph = new Ephemeris((f) => readFile(new URL("data/eph/" + f, root)));
let seed = 20261231;
const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
const a = Date.UTC(1940, 0, 1), b = Date.UTC(2020, 0, 1), N = 20000, count = Object.fromEntries(RULES.map((r) => [r.id, 0])), dosha = {}, areas = {};
await eph.cover(jdFromMs(a), jdFromMs(b));
for (let i = 0; i < N; i++) {
  const c = makeChart(eph, a + rnd() * (b - a), rnd() * 55, rnd() * 360 - 180);
  for (const y of yogas(c)) count[y.id]++;
  for (const [k, v] of Object.entries(areaScores(c))) { areas[k] ??= {}; areas[k][v] = (areas[k][v] ?? 0) + 1; }
  for (const d of doshas(c)) { const k = d.id; dosha[k] ??= { raised: 0, stands: 0 }; if (d.strength !== "none") dosha[k].raised++; if (d.present) dosha[k].stands++; }
}
const share = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, +(v / N).toFixed(4)]));
const out = { births: N, share: share(count), dosha: Object.fromEntries(Object.entries(dosha).map(([k, v]) => [k, share(v)])), areas: Object.fromEntries(Object.entries(areas).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).sort((x, y) => x[0] - y[0]).map(([s, n]) => [s, n / N]))])) };
await writeFile(fileURLToPath(new URL("src/rarity.json", root)), JSON.stringify(out, null, 1) + "\n");
console.log(out.dosha, Object.entries(out.share).sort((x, y) => y[1] - x[1]).map((x) => x.join(" ")).join(", "));
