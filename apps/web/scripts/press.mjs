// What the PDF typesetter needs, served as files: Typst itself (packed, as Cloudflare takes no file over 25 MB), the part that draws its pages on a screen, and the report's typefaces.
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { gzipSync } from "node:zlib";
const req = createRequire(import.meta.url), fonts = new URL("../../../packages/report/fonts/", import.meta.url), out = new URL("../public/press/", import.meta.url), list = new URL("../src/press.json", import.meta.url);
const wasm = await readFile(req.resolve("@myriaddreamin/typst-ts-web-compiler/pkg/typst_ts_web_compiler_bg.wasm")), draw = await readFile(req.resolve("@myriaddreamin/typst-ts-renderer/wasm")), names = (await readdir(fonts)).filter((f) => f.endsWith(".ttf")).sort(), data = await Promise.all(names.map((f) => readFile(new URL(f, fonts))));
const mark = (b) => createHash("sha256").update(b).digest("hex").slice(0, 10), made = { engine: `typst-${mark(wasm)}.bin`, screen: `screen-${mark(draw)}.bin`, fonts: Object.fromEntries(names.map((f, i) => [f, `${f.slice(0, -4)}-${mark(data[i])}.bin`])) };
// Nothing to do when neither has changed.
const have = new Set(await readdir(out).catch(() => []));
if (!(await readFile(list, "utf8").catch(() => "")).includes(made.engine) || ![made.engine, made.screen, ...Object.values(made.fonts)].every((f) => have.has(f))) {
  await rm(out, { recursive: true, force: true }); await mkdir(out, { recursive: true });
  await writeFile(new URL(made.engine, out), gzipSync(wasm, { level: 9 })); await writeFile(new URL(made.screen, out), gzipSync(draw, { level: 9 }));
  await Promise.all(names.map((f, i) => writeFile(new URL(made.fonts[f], out), gzipSync(data[i], { level: 9 }))));
}
await writeFile(list, JSON.stringify(made, null, 1) + "\n");
