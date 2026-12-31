// Packs the built site into one folder that works from inside a frame, so the owner can try it on a phone before it has a public address.
// Same pages and same engine: only the paths change, and the many small data files are packed into a few. Run after the build:
//   node tools/preview.mjs OUTDIR
import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
const dist = new URL("../apps/web/dist/", import.meta.url), out = process.argv[2];
if (!out) throw new Error("Give an empty folder to write to");
await rm(out + "/site", { recursive: true, force: true }); await mkdir(out + "/site/a", { recursive: true });
const put = (f, s) => writeFile(`${out}/site/${f}`, s), get = (f) => readFile(new URL(f, dist), "utf8");

// Data: towns by first letter, the planets four files at a time.
const packs = {}, add = (k, name, v) => ((packs[k] ??= {})[name] = v);
for (const f of await readdir(new URL("geo/", dist))) add("geo-" + (/^[a-z]/.test(f) && f.length > 8 ? "x" : f[0].replace(/[^a-z]/, "x")), "/geo/" + f, JSON.parse(await get("geo/" + f)));
for (const f of await readdir(new URL("eph/", dist))) add("eph-" + (f.endsWith(".bin") ? parseInt(f) >> 2 : "x"), "/eph/" + f, (await readFile(new URL("eph/" + f, dist))).toString("base64"));
const where = {};
for (const [k, v] of Object.entries(packs)) { for (const n of Object.keys(v)) where[n] = k; await put(k + ".json", JSON.stringify(v)); }
await put("where.json", JSON.stringify(where));

const shim = `<script>{const real=fetch.bind(self),got={},file=(f)=>got[f]??=real(f).then((r)=>r.json());
self.fetch=async(u,o)=>{u=String(u);if(!/^\\/(geo|eph)\\//.test(u))return real(u,o);const k=(await file("where.json"))[u];if(!k)return new Response("",{status:404});
const v=(await file(k+".json"))[u];return u.startsWith("/eph/")?new Response(Uint8Array.from(atob(v),(c)=>c.charCodeAt(0))):new Response(JSON.stringify(v))}}</script><style>#print,#copy{display:none}</style>`;
const page = (p) => (p === "/" ? "home.html" : p.slice(1) + ".html"), local = (s) => s.replaceAll("/_astro/", "a/").replace(/(["'`])\/(kundli|match|panchang|muhurta|method)(?=[#"'`])/g, "$1$2.html").replaceAll('href="/icon.svg"', 'href="icon.svg"').replaceAll('href="/"', 'href="home.html"');
for (const p of ["/", "/kundli", "/match", "/panchang", "/muhurta", "/method"]) await put(page(p), local(await get(p === "/" ? "index.html" : p.slice(1) + "/index.html")).replace(/<meta http-equiv="content-security-policy"[^>]*>/, "").replace(/<head>/, "<head>" + shim));
for (const f of await readdir(new URL("_astro/", dist))) {
  if (/greek|\.woff$/.test(f)) continue;
  if (/\.(js|css)$/.test(f)) await put("a/" + f, local(await get("_astro/" + f)).replaceAll("url(a/", "url("));
  else await cp(new URL("_astro/" + f, dist), `${out}/site/a/${f}`);
}
await cp(new URL("icon.svg", dist), out + "/site/icon.svg");
await put("index.html", `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>AstroGanit preview</title>
<meta name="claude:search" content="A working preview of a Vedic astrology site. Type a birth date, time and place to cast a chart and read it, match two charts, see the day's panchang, or find good days. Yellow and deep blue, with a diamond-shaped North Indian chart.">
<meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;height:100%;overflow:hidden}iframe{border:0;width:100%;height:100dvh;display:block}</style></head><body><iframe src="home.html" title="AstroGanit"></iframe></body></html>
`);
console.log((await readdir(out + "/site", { recursive: true, withFileTypes: true })).filter((x) => x.isFile()).length, "files");
