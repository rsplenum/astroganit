/** The picture of the year's calendar beside its button, one for each language: the cover with a month over it. Run again when the look of packages/report/typ/almanac.typ changes. Needs pdftoppm and the site's own packages.
 *  node tools/calendar-pictures.mjs [language …] */
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
const root = new URL("..", import.meta.url).pathname, web = join(root, "apps/web"), need = createRequire(join(web, "package.json")); process.chdir(web);
const { createServer } = await import(need.resolve("vite").replace(/index\.cjs$/, "dist/node/index.js")), sharp = need("sharp");
const v = await createServer({ configFile: false, root: web, server: { middlewareMode: true, hmr: false, ws: false }, appType: "custom", logLevel: "error", optimizeDeps: { noDiscovery: true }, ssr: { external: ["@myriaddreamin/typst-ts-web-compiler"] } });
const { make, LANGS } = await v.ssrLoadModule("/src/lib/almanac-node.ts"), tmp = await mkdtemp(join(tmpdir(), "cal-")), out = join(web, "public/book"); await mkdir(out, { recursive: true });
for (const lang of process.argv.length > 2 ? process.argv.slice(2) : LANGS) {
  await writeFile(join(tmp, "a.pdf"), await make(lang, 2027));
  const page = (n) => { execFileSync("pdftoppm", ["-r", "70", "-png", "-f", String(n), "-l", String(n), "-singlefile", join(tmp, "a.pdf"), join(tmp, "p" + n)], { stdio: ["ignore", "ignore", "ignore"] }); return join(tmp, `p${n}.png`); };
  const back = await sharp(page(1)).resize(760).toBuffer(), front = await sharp(page(11)).resize(760).toBuffer(), { height } = await sharp(front).metadata();
  const info = await sharp({ create: { width: 900, height: height + 150, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([{ input: back, left: 140, top: 0 }, { input: front, left: 0, top: 150 }]).webp({ quality: 82 }).toFile(join(out, `calendar-${lang}.webp`));
  console.log(lang, Math.round(info.size / 1024), "KB", info.width, info.height);
}
await rm(tmp, { recursive: true }); await v.close(); process.exit(0);
