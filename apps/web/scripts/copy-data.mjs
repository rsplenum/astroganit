// The ephemeris lives with the engine; the site serves a copy.
import { cp } from "node:fs/promises";
const from = new URL("../../../packages/engine/data/eph/", import.meta.url), to = new URL("../public/eph/", import.meta.url);
await cp(from, to, { recursive: true, filter: (f) => !f.endsWith("manifest.json") });
