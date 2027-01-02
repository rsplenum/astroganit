/** Does every sum in the part called "The working" again from the numbers as printed, and checks that it meets what the engine holds. Run: node hand.ts */
import { readFile } from "node:fs/promises";
import { Ephemeris } from "@astroganit/engine";
import { context } from "./src/index.ts";
import { names } from "./src/names.ts";
import { work } from "./src/parts/working.ts";
const here = new URL(".", import.meta.url), eph = new Ephemeris((f) => readFile(new URL("../engine/data/eph/" + f, here))), bad: string[] = []; let n = 0, seed = 77; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const PLACES: [string, number, number, string][] = [["Ujjain", 23.179, 75.785, "Asia/Kolkata"], ["Suva", -18.142, 178.442, "Pacific/Fiji"], ["Lima", -12.046, -77.043, "America/Lima"], ["Tromso", 69.65, 18.96, "Europe/Oslo"], ["Quito", -0.19, -78.5, "America/Guayaquil"], ["Kolkata", 22.57, 88.36, "Asia/Kolkata"]];
for (let i = 0; i < 90; i++) {
  const [place, lat, lon, zone] = PLACES[i % PLACES.length], who = { year: 1860 + Math.floor(rnd() * 230), month: 1 + Math.floor(rnd() * 12), day: 1 + Math.floor(rnd() * 28), hour: Math.floor(rnd() * 24), minute: Math.floor(rnd() * 60), place, lat, lon, zone };
  const x = await context(eph, who, { style: "north", parts: [], now: Date.UTC(2027, 0, 2) }, names("en"), { ayanamsa: (["lahiri", "raman", "kp"] as const)[i % 3], node: i % 2 ? "true" : "mean" }, async () => null), w = work(x);
  for (const l of [...w.clock, ...w.rising, ...w.checks, ...w.star, ...w.day]) if (l.hand !== undefined) { n++; const d = Math.abs(l.hand - l.true_!), e = Math.min(d, Math.abs(360 - d)); if (!(e <= l.within!)) bad.push(`${who.day}/${who.month}/${who.year} ${place}, ${l.what}: by hand ${l.hand}, engine ${l.true_}`); }
}
console.log(`${n} sums done again from the printed numbers, ${bad.length} that do not meet`); for (const b of bad.slice(0, 12)) console.log("  " + b); process.exit(bad.length ? 1 : 0);
