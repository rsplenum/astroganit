// The ephemeris lives with the engine; the site serves a copy.
import { cp } from "node:fs/promises";
const from = new URL("../../../packages/engine/data/eph/", import.meta.url), to = new URL("../public/eph/", import.meta.url);
await cp(from, to, { recursive: true, filter: (f) => !f.endsWith("manifest.json") });
// Births to try a reader's own yoga on: made once, the same every time.
const births = new URL("../public/births.bin", import.meta.url);
if (!(await import("node:fs")).existsSync(births)) await import("../../../tools/births.mjs");
// The old books, one file each, for the report, the workbench and the library pages.
await cp(new URL("../../../library/", import.meta.url), new URL("../public/library/text/", import.meta.url), { recursive: true, filter: (f) => !/\.(md|txt|py)$/.test(f) });
// Births by day for each calling, and the sky of each day, for testing a saying.
await cp(new URL("../../../packages/engine/data/lives/", import.meta.url), new URL("../public/lives/", import.meta.url), { recursive: true, filter: (f) => !f.endsWith(".json") });
