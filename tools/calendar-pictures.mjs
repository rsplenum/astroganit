/** The pictures of the year's two books beside their buttons, for each language: the calendar's cover with a month over it, and two facing pages of the tables. Run again when the look of packages/report/typ/almanac.typ or tables.typ changes. Needs pdftoppm and the site's own packages.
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
// The typesetter's memory does not hold all the languages in one go, so they are done eight at a time.
if (process.argv.length < 3) { for (let i = 0; i < LANGS.length; i += 8) execFileSync(process.execPath, [new URL(import.meta.url).pathname, ...LANGS.slice(i, i + 8)], { stdio: "inherit" }); await v.close(); process.exit(0); }
for (const lang of process.argv.slice(2)) {
  const page = (n, dpi) => { execFileSync("pdftoppm", ["-r", String(dpi), "-png", "-f", String(n), "-l", String(n), "-singlefile", join(tmp, "a.pdf"), join(tmp, "p" + n)], { stdio: ["ignore", "ignore", "ignore"] }); return sharp(join(tmp, `p${n}.png`)); }, clear = { r: 0, g: 0, b: 0, alpha: 0 }, kb = [];
  await writeFile(join(tmp, "a.pdf"), await make(lang, 2027));
  const back = await page(1, 70).resize(760).toBuffer(), front = await page(11, 70).resize(760).toBuffer(), { height } = await sharp(front).metadata();
  kb.push((await sharp({ create: { width: 900, height: height + 150, channels: 4, background: clear } }).composite([{ input: back, left: 140, top: 0 }, { input: front, left: 0, top: 150 }]).webp({ quality: 82 }).toFile(join(out, `calendar-${lang}.webp`))).size);
  await writeFile(join(tmp, "a.pdf"), await make(lang, 2027, "tables")); const [a, b] = lang === "ur" || lang === "sd" || lang === "ks" ? [3, 2] : [2, 3];
  const one = await page(a, 110).resize(449, 636).toBuffer(), two = await page(b, 110).resize(449, 636).toBuffer();
  kb.push((await sharp({ create: { width: 900, height: 636, channels: 3, background: "#1c1b5a" } }).composite([{ input: one, left: 0, top: 0 }, { input: two, left: 451, top: 0 }]).webp({ quality: 84 }).toFile(join(out, `tables-${lang}.webp`))).size);
  console.log(lang, kb.map((x) => Math.round(x / 1024) + " KB").join(", "));
}
await rm(tmp, { recursive: true }); await v.close(); process.exit(0);
