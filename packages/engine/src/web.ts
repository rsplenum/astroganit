/** The engine as one module for a browser, Node, Deno or Bun: everything in index.ts, `everything`, and `open`, which reads the planet tables from the site this file came from. */
import { Ephemeris } from "./ephemeris.ts";
export * from "./index.ts";
export { everything, SECTIONS, type Birth, type EverythingOptions } from "./deep/everything.ts";
/** The sky. `from` is a folder holding the planet tables, if you keep your own copy. Tables are fetched as they are needed, about 90 KB for each few years. */
export function open(from: string | URL = new URL("/eph/", import.meta.url)): Ephemeris {
  return new Ephemeris(async (f) => { const r = await fetch(new URL(f, from)); if (!r.ok) throw new Error(`Planet table ${f} did not load (${r.status}).`); return r.arrayBuffer(); });
}
