/** The engine at build time, reading its tables from disk. */
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { Ephemeris } from "@astroganit/engine";
export const eph = new Ephemeris(async (f) => { const b = await readFile(resolve(process.cwd(), "../../packages/engine/data/eph", f)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; });
