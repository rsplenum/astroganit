// Draws the pages of a sample report shown on the front page and the report page, and saves them in apps/web/public/book. Run when the report's look changes: node tools/book-pictures.mjs (needs pdftoppm)
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
const sharp = createRequire(import.meta.url)("sharp"), out = new URL("../apps/web/public/book/", import.meta.url).pathname, report = new URL("../packages/report/", import.meta.url).pathname, dir = await mkdtemp(join(tmpdir(), "book-"));
/** The part, and which of its pages. The cover comes with every report. */
const PAGES = [["glance", 1], ["patrika", 1], ["life", 1], ["sky", 1], ["ties", 1], ["divisions", 1], ["signperiods", 2], ["transits", 2], ["wheels", 1]];
await mkdir(out, { recursive: true }); let size = 0;
for (const [id, page] of PAGES) {
  const pdf = join(dir, id + ".pdf"); execFileSync("node", ["make.ts", pdf, "0", id], { cwd: report });
  for (const [n, name] of id === "glance" ? [[1, "cover"], [2, id]] : [[page + 1, id]]) {
    execFileSync("pdftoppm", ["-r", "150", "-f", String(n), "-l", String(n), "-singlefile", "-png", pdf, join(dir, name)]);
    const b = await sharp(join(dir, name + ".png")).resize({ width: 600 }).webp({ quality: 82 }).toBuffer(); size += b.length; await writeFile(join(out, name + ".webp"), b);
  }
}
// Three covers on an astrologer's letterhead, with a made-up mark, for the astrologers' band.
const petals = Array.from({ length: 8 }, (_, i) => `<path d="M100 100C70 60 78 22 100 6c22 16 30 54 0 94z" transform="rotate(${i * 45} 100 100)" fill="${i % 2 ? "#f5b90a" : "#b81a36"}"/>`).join(""), mark = join(dir, "mark.png");
await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="400" height="400">${petals}<circle cx="100" cy="100" r="20" fill="#fff"/></svg>`)).png().toFile(mark);
for (const ground of ["white", "patta", "kumkum"]) {
  const pdf = join(dir, ground + ".pdf"); execFileSync("node", ["make.ts", pdf, "1", "working", "en", "north", "2027-01-02", ground], { cwd: report, env: { ...process.env, LOGO: mark } });
  for (const [n, name] of ground === "white" ? [[1, "head-white"], [2, "working"]] : [[1, "head-" + ground]]) { execFileSync("pdftoppm", ["-r", "150", "-f", String(n), "-l", String(n), "-singlefile", "-png", pdf, join(dir, name)]); const b = await sharp(join(dir, name + ".png")).resize({ width: 600 }).webp({ quality: 84 }).toBuffer(); size += b.length; await writeFile(join(out, name + ".webp"), b); }
}
await rm(dir, { recursive: true }); console.log(`${PAGES.length + 1} pages, ${(size / 1024).toFixed(0)} KB`);
