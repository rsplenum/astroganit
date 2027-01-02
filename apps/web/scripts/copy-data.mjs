// The ephemeris lives with the engine; the site serves a copy.
import { cp } from "node:fs/promises";
const from = new URL("../../../packages/engine/data/eph/", import.meta.url), to = new URL("../public/eph/", import.meta.url);
await cp(from, to, { recursive: true, filter: (f) => !f.endsWith("manifest.json") });
// Births to try a reader's own yoga on: made once, the same every time.
const births = new URL("../public/births.bin", import.meta.url);
if (!(await import("node:fs")).existsSync(births)) await import("../../../tools/births.mjs");
// The old books, one file each, for the report, the workbench and the library pages.
await cp(new URL("../../../library/", import.meta.url), new URL("../public/library/text/", import.meta.url), { recursive: true, filter: (f) => !/\.(md|txt|py)$/.test(f) });
// Births by day for each calling, and the sky of each day, for testing a saying. Squeezed here, since a server leaves such files as they are.
{
  const { gzipSync } = await import("node:zlib"), { mkdir, readdir, readFile, writeFile, rm } = await import("node:fs/promises"), src = new URL("../../../packages/engine/data/lives/", import.meta.url), out = new URL("../public/lives/", import.meta.url);
  await rm(out, { recursive: true, force: true }); await mkdir(out, { recursive: true });
  for (const f of await readdir(src)) if (f.endsWith(".bin")) await writeFile(new URL(f.replace(".bin", ".gz"), out), gzipSync(await readFile(new URL(f, src)), { level: 9 }));
}
