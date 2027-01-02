// Twenty thousand random births, packed small, so that a reader's own yoga can be tried on them in the browser at once.
// 1940-2020, 0-55 N, any longitude: the same way of choosing as tools/book-rarity.mjs. Each birth is 11 numbers of 16 bits:
// the ascendant and nine planets (65536 to the circle, Lahiri), then a bit for each planet going backward.
// Run: node tools/births.mjs [births]   (writes apps/web/public/births.bin)
import { readFile, writeFile } from "node:fs/promises";
const root = new URL("../packages/engine/", import.meta.url), E = await import(new URL("src/index.ts", root).href), N = +(process.argv[2] ?? 20000);
const eph = new E.Ephemeris((f) => readFile(new URL("data/eph/" + f, root))), a = Date.UTC(1940, 0, 1), b = Date.UTC(2020, 0, 1);
let seed = 20261231; const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647), out = new Uint16Array(N * 11), u = (x) => Math.floor((x / 360) * 65536) & 65535;
await eph.cover(E.jdFromMs(a), E.jdFromMs(b)); await eph.coverSlow();
for (let i = 0; i < N; i++) {
  const c = E.makeChart(eph, a + rnd() * (b - a), rnd() * 55, rnd() * 360 - 180); out[i * 11] = u(c.asc);
  E.GRAHAS.forEach((g, j) => { out[i * 11 + 1 + j] = u(c.p[g].lon); if (c.p[g].retro && g !== "Ra" && g !== "Ke") out[i * 11 + 10] |= 1 << j; });
}
await writeFile(new URL("../apps/web/public/births.bin", import.meta.url), Buffer.from(out.buffer)); console.log(N, "births,", out.byteLength, "bytes");
