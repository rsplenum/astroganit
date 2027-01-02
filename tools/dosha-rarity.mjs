// How common each feared dosha is, among the same 20,000 random births as tools/births.mjs. Writes packages/report/src/fears.json.
// Run: node tools/dosha-rarity.mjs [births]
import { readFile, writeFile } from "node:fs/promises";
const root = new URL("../packages/engine/", import.meta.url), E = await import(new URL("src/index.ts", root).href), N = +(process.argv[2] ?? 20000);
const eph = new E.Ephemeris((f) => readFile(new URL("data/eph/" + f, root))), a = Date.UTC(1940, 0, 1), b = Date.UTC(2020, 0, 1);
let seed = 20261231; const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647), out = {};
await eph.cover(E.jdFromMs(a), E.jdFromMs(b)); await eph.coverSlow();
for (let i = 0; i < N; i++) for (const d of E.doshas(E.makeChart(eph, a + rnd() * (b - a), rnd() * 55, rnd() * 360 - 180))) { const o = (out[d.id] ??= { named: 0, mild: 0, full: 0 }); if (d.strength !== "none") o.named++; if (d.strength === "mild" || d.strength === "full") o[d.strength]++; }
const share = Object.fromEntries(Object.entries(out).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).map(([q, n]) => [q, +(n / N).toFixed(3)]))]));
await writeFile(new URL("../packages/report/src/fears.json", import.meta.url), JSON.stringify({ births: N, share }, null, 1) + "\n"); console.log(JSON.stringify(share));
