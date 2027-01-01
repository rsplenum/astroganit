// Draws the pictures a phone shows when a page is shared (one for each language) and the home-screen icons, from the built site. Run after a build when the look or a language's words change: node tools/pictures.mjs
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { extname, join } from "node:path";
const root = new URL("../apps/web/dist/", import.meta.url).pathname, out = new URL("../apps/web/public/", import.meta.url).pathname, { chromium } = createRequire(import.meta.url)("playwright");
const type = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const server = createServer(async (q, r) => { const p = decodeURIComponent(q.url.split("?")[0]); for (const f of [p === "/" ? "index.html" : p, p + ".html"]) try { if (extname(f)) { const b = await readFile(join(root, f)); r.writeHead(200, { "content-type": type[extname(f)] ?? "application/octet-stream" }); return r.end(b); } } catch {} r.writeHead(404); r.end(); });
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const base = `http://127.0.0.1:${server.address().port}`, browser = await chromium.launch(), context = await browser.newContext({ viewport: { width: 1200, height: 630 }, bypassCSP: true, colorScheme: "light", timezoneId: "Asia/Kolkata" });
await mkdir(out + "share", { recursive: true });
const langs = ["en", ...(await readdir(root, { withFileTypes: true })).filter((d) => d.isDirectory() && /^[a-z]{2,3}$/.test(d.name) && !["eph", "geo"].includes(d.name)).map((d) => d.name)];
const draw = async (lang) => {
  const page = await context.newPage(); await page.clock.setFixedTime(new Date("2027-06-18T04:30:00Z")); await page.goto(base + (lang === "en" ? "/" : "/" + lang)); await page.waitForFunction(() => document.querySelector("#d-wheel svg"));
  await page.evaluate(() => {
    const svg = document.querySelector("#d-wheel svg").outerHTML, names = [...document.querySelectorAll(".top nav a")].map((a) => a.textContent).slice(0, 6), dir = document.documentElement.dir;
    document.body.innerHTML = `<div class="sky" id="pic">${svg}<div id="say"><b lang="en">AstroGanit</b><p id="one">${names[0]}</p><p id="all">${names.slice(1).join(", ")}</p></div></div>`;
    document.head.insertAdjacentHTML("beforeend", `<style>#pic{position:fixed;inset:0;display:block;background:linear-gradient(#f5b90a 50%,#1c1b5a 50%)}#pic svg{position:absolute;${dir === "rtl" ? "right" : "left"}:40px;top:40px;width:550px;height:550px}#pic svg text{display:none}#say{position:absolute;${dir === "rtl" ? "left:60px;right:640px" : "left:640px;right:60px"};top:0;bottom:0}#say b{position:absolute;bottom:350px;font-size:76px;line-height:1;color:#1c1b5a;font-weight:800;${dir === "rtl" ? "right:0" : "left:0"}}#one{position:absolute;top:340px;font-size:54px;line-height:1.3;font-weight:800;color:#f5b90a;max-width:none}#all{position:absolute;top:430px;font-size:33px;line-height:1.45;color:#f4f1dc;max-width:none;font-weight:500}html:is([lang=ur],[lang=ks]) #one{top:326px;font-size:46px;line-height:2.2}html:is([lang=ur],[lang=ks]) #all{top:446px;line-height:2}</style>`);
  });
  await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(250); await writeFile(`${out}share/${lang}.png`, await page.screenshot()); await page.close();
};
for (let i = 0; i < langs.length; i += 6) await Promise.all(langs.slice(i, i + 6).map(draw));
const icon = (await readFile(out + "icon.svg", "utf8")).replace("M4 4h24v24H4zM4 4l24 24M28 4 4 28M16 4l12 12-12 12L4 16z", "M7 7h18v18H7zM7 7l18 18M25 7 7 25M16 7l9 9-9 9-9-9z");
for (const size of [180, 192, 512]) { const page = await context.newPage(); await page.setViewportSize({ width: size, height: size }); await page.setContent(`<style>body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${icon}`); await writeFile(`${out}icon-${size}.png`, await page.screenshot()); await page.close(); }
await browser.close(); server.close(); console.log(`pictures: ${langs.length} languages, 3 icons`);
