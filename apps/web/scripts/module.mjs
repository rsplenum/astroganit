// The engine as a module other sites and programs may load: /v1/astroganit.js, with its larger parts in pieces that load only when asked for.
import { rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
const out = fileURLToPath(new URL("../public/v1/", import.meta.url));
await rm(out, { recursive: true, force: true });
const r = await build({ entryPoints: { astroganit: fileURLToPath(new URL("../../../packages/engine/src/web.ts", import.meta.url)) }, outdir: out, bundle: true, splitting: true, format: "esm", target: "es2022", minify: true, legalComments: "none", chunkNames: "part-[hash]", metafile: true, logLevel: "warning", external: ["node:*"] });
const size = Object.entries(r.metafile.outputs).map(([f, o]) => [f.split("/").at(-1), o.bytes]).sort((a, b) => b[1] - a[1]);
console.log(`The engine for other sites: ${size.length} files, ${Math.round(size.reduce((a, s) => a + s[1], 0) / 1024)} KB, first load ${Math.round(r.metafile.outputs[Object.keys(r.metafile.outputs).find((f) => f.endsWith("astroganit.js"))].bytes / 1024)} KB`);
