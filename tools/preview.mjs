// Packs the built site into one folder that works from inside a frame, so the owner can try it on a phone before it has a public address.
// Same pages and same engine: only the paths change, and the many small data files are packed into a few. The paid question is acted out in the browser: no money moves and nothing is sent. Run after the build:
//   node tools/preview.mjs OUTDIR
import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises"; import { build } from "esbuild";
const dist = new URL("../apps/web/dist/", import.meta.url), out = process.argv[2];
if (!out) throw new Error("Give an empty folder to write to");
await rm(out + "/site", { recursive: true, force: true }); await mkdir(out + "/site/a", { recursive: true });
const put = (f, s) => writeFile(`${out}/site/${f}`, s), get = (f) => readFile(new URL(f, dist), "utf8");

// Data: towns by first letter, the planets four files at a time.
const packs = {}, add = (k, name, v) => ((packs[k] ??= {})[name] = v);
for (const f of await readdir(new URL("geo/", dist))) add("geo-" + (/^[a-z]/.test(f) && f.length > 8 ? "x" : f[0].replace(/[^a-z]/, "x").replace(/[a-w]/, (c) => "acegikmoqsuw".split("").filter((x) => x <= c).pop())), "/geo/" + f, JSON.parse(await get("geo/" + f)));
for (const f of await readdir(new URL("eph/", dist))) add("eph-" + (f.endsWith(".bin") ? parseInt(f) >> 2 : "x"), "/eph/" + f, (await readFile(new URL("eph/" + f, dist))).toString("base64"));
// The typesetter, its letters, the lives and the old books' texts: each file by itself, or a folder in one.
for (const f of await readdir(new URL("press/", dist))) add("press-" + f.split("-")[0], "/press/" + f, (await readFile(new URL("press/" + f, dist))).toString("base64"));
for (const f of await readdir(new URL("lives/", dist))) add("lives", "/lives/" + f, (await readFile(new URL("lives/" + f, dist))).toString("base64"));
add("lives", "/births.bin", (await readFile(new URL("births.bin", dist))).toString("base64"));
const where = {};
for (const f of await readdir(new URL("library/text/", dist))) { const t = await get("library/text/" + f); add(t.length > 4e5 ? "lib-" + f.slice(0, -5) : "lib", "/library/text/" + f, JSON.parse(t)); }
for (const f of await readdir(new URL("words/", dist))) add("words", "/words/" + f, JSON.parse(await get("words/" + f)));
add("lib-find", "/library/find.json", JSON.parse(await get("library/find.json")));
for (const [k, v] of Object.entries(packs)) { for (const n of Object.keys(v)) where[n] = k; await put(k + ".json", JSON.stringify(v)); }
await put("where.json", JSON.stringify(where));

// The server and the payment window, acted out. What is asked is kept in the outer page and is gone when it closes.
function pretend() {
  const real = fetch.bind(self), root = new URL(self.document ? "./" : "../", location.href), got = {}, file = (f) => (got[f] ??= real(new URL(f, root)).then((r) => r.json())), say = (b, status = 200) => new Response(JSON.stringify(b), { status });
  let keep; try { keep = parent.asked ??= []; } catch { keep = []; }
  const act = async (path, o) => {
    const q = typeof o?.body === "string" ? JSON.parse(o.body) : o?.body, now = Date.now(), x = keep.find((a) => a.token === q?.token), due = (a) => a.paid_at + 48 * 36e5;
    if (path === "/api/open") return say({ open: true, till: true });
    if (path.startsWith("/api/pass/")) {
      let months; try { months = parent.months ??= {}; } catch { months = self.months ??= {}; } const m = months[q?.token], what = path.slice(10);
      if (what === "buy") { const token = [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, "0")).join(""); months[token] = { left: 0, ends: 0 }; return say({ token, order: "trial", key: "trial", paise: 9900 }); }
      if (!m) return say({ error: "unknown" }, 404);
      if (what === "paid") { Object.assign(m, { left: 30, ends: now + 30 * 864e5 }); return say({ ok: true }); }
      if (what === "see") return m.ends ? say(m) : say({ error: "unpaid" }, 402);
      if (what === "use") return m.left > 0 ? (m.left--, say(m)) : say({ error: "used" }, 402);
    }
    if (path === "/api/ask") { const token = [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, "0")).join(""); keep.push({ token, id: token, status: "new", topic: q.topic, question: q.question, birth: q.birth, helped: null }); return say({ token, order: "trial", key: "trial", paise: 4900 }); }
    if (path === "/api/paid") { Object.assign(x, { status: "paid", paid_at: now }); return say({ ok: true }); }
    if (path === "/api/desk/login") return say({ ok: true });
    if (path === "/api/desk/list") return say({ waiting: keep.filter((a) => a.status === "paid").map((a) => ({ ...a, due: due(a) })), month: { answered: keep.filter((a) => a.status === "answered").length, helped: keep.filter((a) => a.helped === true).length, not_helped: keep.filter((a) => a.helped === false).length } });
    if (path === "/api/desk/answer") { const v = q.get("voice"); Object.assign(keep.find((a) => a.id === q.get("id")), { status: "answered", answer: q.get("text") || null, voice: v || null }); return say({ ok: true }); }
    if (path === "/api/desk/refuse") { Object.assign(keep.find((a) => a.id === q.id), { status: "refunded", refusal: q.reason }); return say({ ok: true }); }
    if (!x || x.status === "new") return say({ error: "unknown" }, 404);
    if (path === "/api/answer") return say({ ...x, voice: !!x.voice, helped: x.helped === null ? null : +x.helped, due: due(x), paise: 4900 });
    if (path === "/api/voice") return new Response(x.voice, { headers: { "content-type": x.voice.type } });
    if (path === "/api/helped") { x.helped = q.helped; return say({ ok: true }); }
    return say({ error: "unknown" }, 404);
  };
  self.fetch = async (u, o) => {
    u = String(u); if (u.startsWith("/api/")) return act(u, o); if (!/^\/(geo|eph|press|lives|births|library)[/.]/.test(u)) return real(u, o);
    const k = (await file("where.json"))[u]; if (!k) return new Response("", { status: 404 });
    const v = (await file(k + ".json"))[u]; if (k.startsWith("press")) delete got[k + ".json"]; return typeof v === "string" ? new Response(Uint8Array.from(atob(v), (c) => c.charCodeAt(0))) : new Response(JSON.stringify(v));
  };
  self.Razorpay = class { constructor(o) { this.o = o; } open() {
    const d = document.createElement("dialog"); d.className = "sheet"; d.innerHTML = '<h2>Razorpay opens here</h2><p class="mt-3">This is a trial copy, so no money moves and nothing is sent.</p><p class="mt-6 flex gap-3"><button class="btn" id="yes">Act as if ₹' + this.o.amount / 100 + ' was paid</button><button class="btn-quiet" id="no">Close</button></p>';
    document.body.append(d); d.showModal(); d.querySelector("#yes").onclick = () => { d.remove(); this.o.handler({ razorpay_payment_id: "trial", razorpay_signature: "trial" }); }; d.querySelector("#no").onclick = () => { d.remove(); this.o.modal.ondismiss(); };
  } };
}
/** Which bundle a page travels in, or "" when it is a file by itself. */
function packOf(p) {
  const l = p.match(/^\/([a-z]{2,3})(\/|$)/)?.[1], m = p.match(/^\/library\/([a-z]+)\/./), many = /\/(festivals|muhurta|good-hour|named-times)\/./.test(p);
  return p === "/ask" ? "" : /^\/embed\//.test(p) ? "embed" : m ? "lib-" + m[1] : l ? (many ? l : "top-" + l[0]) : many ? "en" : /^\/library/.test(p) ? "lib" : "";
}
/** There are some three thousand pages. They travel in bundles, and pack.html writes the one asked for into itself. A link made while the page runs is turned into a file of ours as it is clicked, and a file made here is handed to the viewer to save. */
function turn() {
  const made = new Map(), make = URL.createObjectURL.bind(URL); URL.createObjectURL = (b) => { const u = make(b); made.set(u, b); return u; };
  const hand = (a) => { const b = made.get(a.getAttribute("href")), ok = !!b; if (b) try { parent.keep(a.download || b.name || "astroganit", b); } catch {} return ok; }, press = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.isConnected || !hand(this)) press.call(this); };
  addEventListener("click", (e) => {
    const a = e.target.closest?.("a[href]"); if (!a) return; const to = a.getAttribute("href");
    if (hand(a)) { e.preventDefault(); return; }
    if (to[0] !== "/" || a.target) return; e.preventDefault(); const [p, h] = to.split("#");
    location.href = (packOf(p) ? "pack.html?p=" + p : (p === "/" ? "home" : p.slice(1).replaceAll("/", "-")) + ".html") + (h ? "#" + h : "");
  }, true);
}
const shim = `<script>(${pretend})();{${packOf};(${turn})()}</script><style>#print,#copy,#share{display:none!important}</style>`;

const pages = (await readdir(dist, { recursive: true })).filter((f) => f.endsWith(".html")).map((f) => "/" + f.slice(0, -5).replace(/^index$/, "")), flat = (p) => (p === "/" ? "home" : p.slice(1).replaceAll("/", "-")) + ".html", known = new Set(pages);
const file = (p) => (packOf(p) ? "pack.html?p=" + p : flat(p));
/** Scripts keep the same name from one copy to the next, so a later copy only sends what changed. */
const scripts = new Set(), short = {}, taken = new Set(); for (const p of pages.toSorted()) for (const [, f] of (await get(p === "/" ? "index.html" : p.slice(1) + ".html")).matchAll(/"\/_astro\/([^"]+\.js)"/g)) scripts.add(f);
for (const f of [...scripts, ...(await readdir(new URL("_astro/", dist))).filter((f) => /\.worker.*js$/.test(f))]) { const b = f.replace(/[.-][\w-]+\.js$|\.astro_.*$/g, "").replace(/\.astro_.*$/, "").toLowerCase(); let n = b, i = 2; while (taken.has(n)) n = b + i++; taken.add(n); short[f] = n + ".js"; }
const plain = (s) => s.replace(/[\w.-]+\.js/g, (f) => short[f] ?? f);
/** Every address of ours becomes a file beside the others, wherever it is written: in a link, in a script, before a # or alone. */
const local = (s) => plain(s).replaceAll("/_astro/", "a/").replaceAll('href="/icon.svg"', 'href="icon.svg"').replaceAll('href="/"', 'href="home.html"').replaceAll('href="/book/sample.pdf"', 'href="report.html"').replace(/"\/book\/([\w-]+\.webp)"/g, (_, f) => `"${pictures[f]}"`).replace(/(["'`])(\/[a-z][a-z0-9/-]*)(?=[#"'`])/g, (all, q, p) => (known.has(p) ? q + file(p) : all));
const pictures = {}; for (const f of await readdir(new URL("book/", dist))) if (f.endsWith(".webp")) pictures[f] = "data:image/webp;base64," + (await readFile(new URL("book/" + f, dist))).toString("base64");
const bundles = {};
for (const p of pages) { const h = local(await get(p === "/" ? "index.html" : p.slice(1) + ".html")).replace(/<meta http-equiv="content-security-policy"[^>]*>/, "").replace(/<link rel="alternate"[^>]*>/g, "").replace(/<link rel="(apple-touch-icon|manifest)"[^>]*>|<meta (property="og:|name="twitter:)[^>]*>/g, ""); if (packOf(p)) (bundles[packOf(p)] ??= {})[p] = h; else await put(flat(p), h.replace(/<head>/, "<head>" + shim)); }
for (const [l, b] of Object.entries(bundles)) await put(`pack-${l}.json`, JSON.stringify(b));
await put("pack.html", `<!doctype html><meta charset="utf-8"><title>AstroGanit</title><style>html{background:#f5b90a}</style><script>{${packOf};const p=new URLSearchParams(location.search).get("p")||"/hi";fetch("pack-"+packOf(p)+".json").then(r=>r.json()).then(b=>{if(!b[p])throw 0;document.open();document.write(b[p].replace("<head>",()=>"<head>"+${JSON.stringify(shim).replaceAll("</", "<\\/")}));document.close();const h=location.hash.slice(1);if(h)setTimeout(()=>document.getElementById(h)?.scrollIntoView(),400)}).catch(()=>{location.replace("home.html")})}</script>`);
// Each page's script becomes one file with all it needs inside, so that the copy is a couple of hundred files and not five hundred.
const made = (await readdir(new URL("_astro/", dist))).filter((f) => !/greek|cyrillic|vietnamese|\.woff$/.test(f)), fixed = (t) => local(t.replace(/\/_astro\/(?=[\w-]+\.worker)/g, "./").replaceAll('"_astro/', '"a/').replace("return`/`+e", "return e").replace(/`\/embed\/(\$\{[^}]*\}\$\{\w+\?`)\?/, "`pack.html?p=/embed/$1&")).replaceAll("url(a/", "url(");
const own = { name: "own", setup: (b) => b.onLoad({ filter: /_astro\/.*\.js$/ }, async ({ path }) => ({ contents: fixed(await readFile(path, "utf8")), loader: "js" })) };
await build({ entryPoints: [...scripts, ...made.filter((f) => f.includes(".worker"))].map((f) => ({ in: new URL("_astro/" + f, dist).pathname, out: short[f].slice(0, -3) })), outdir: out + "/site/a", bundle: true, format: "esm", minify: true, plugins: [own], logLevel: "error", define: {} });
for (const f of made.filter((f) => f.includes(".worker")).map((f) => short[f])) await put("a/" + f, `(${pretend})();\n` + (await readFile(`${out}/site/a/${f}`, "utf8")));
for (const f of made) if (f.endsWith(".css")) await put("a/" + f, fixed(await get("_astro/" + f))); else if (!f.endsWith(".js")) await cp(new URL("_astro/" + f, dist), `${out}/site/a/${f}`);
await cp(new URL("icon.svg", dist), out + "/site/icon.svg");
await put("index.html", `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>AstroGanit preview</title>
<meta name="claude:search" content="A working trial copy of AstroGanit, a free Indian almanac and astrology site in 23 languages: today's panchang as a wheel, festivals, calendar, birth chart, dosha check, matching, good days, an astrologer's workbench, a full PDF report, old books verse by verse, and a paid question acted out without money. Yellow above a deep blue night.">
<meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;height:100%;overflow:hidden;background:#1c1b5a}body{display:grid;grid-template-rows:1fr auto;height:100dvh}iframe{border:0;width:100%;height:100%;display:block}
nav{display:flex;gap:.5rem;align-items:center;justify-content:space-between;padding:.4rem 1rem;color:#fff;font:600 .9rem system-ui,sans-serif}nav span{opacity:.8;font-weight:400}button{font:inherit;color:#1c1b5a;background:#f5b90a;border:0;min-height:2.6rem;padding:0 .9rem;cursor:pointer}</style></head>
<body><iframe src="home.html" title="AstroGanit" allow="microphone"></iframe><nav><span>Trial copy: no money moves</span><button id="go">Open the desk</button></nav>
<script>/* A file made by the site, such as the report, goes to the viewer to save. */
let saver;try{claude.use("downloads").then(d=>{saver=d}).catch(()=>{})}catch{}
window.keep=async(filename,data)=>{const s=document.querySelector("nav span");if(!saver){s.textContent="Saving is not possible in this view";return}try{s.textContent="Saving "+filename;await saver.save({filename,data});s.textContent="Saved"}catch{s.textContent="Not saved"}};
const f=document.querySelector("iframe"),b=document.getElementById("go");f.addEventListener("load",()=>{let d=false;try{d=/desk/.test(f.contentWindow.location.pathname)}catch{}b.textContent=d?"Back to the site":"Open the desk"});b.addEventListener("click",()=>{f.src=b.textContent==="Open the desk"?"desk.html":"home.html"})</script></body></html>
`);
console.log((await readdir(out + "/site", { recursive: true, withFileTypes: true })).filter((x) => x.isFile()).length, "files");
