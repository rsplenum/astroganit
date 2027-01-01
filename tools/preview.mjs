// Packs the built site into one folder that works from inside a frame, so the owner can try it on a phone before it has a public address.
// Same pages and same engine: only the paths change, and the many small data files are packed into a few. The paid question is acted out in the browser: no money moves and nothing is sent. Run after the build:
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

// The server and the payment window, acted out. What is asked is kept in the outer page and is gone when it closes.
function pretend() {
  const real = fetch.bind(self), got = {}, file = (f) => (got[f] ??= real(f).then((r) => r.json())), say = (b, status = 200) => new Response(JSON.stringify(b), { status });
  let keep; try { keep = parent.asked ??= []; } catch { keep = []; }
  const act = async (path, o) => {
    const q = typeof o?.body === "string" ? JSON.parse(o.body) : o?.body, now = Date.now(), x = keep.find((a) => a.token === q?.token), due = (a) => a.paid_at + 48 * 36e5;
    if (path === "/api/open") return say({ open: true });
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
    u = String(u); if (u.startsWith("/api/")) return act(u, o); if (!/^\/(geo|eph)\//.test(u)) return real(u, o);
    const k = (await file("where.json"))[u]; if (!k) return new Response("", { status: 404 });
    const v = (await file(k + ".json"))[u]; return u.startsWith("/eph/") ? new Response(Uint8Array.from(atob(v), (c) => c.charCodeAt(0))) : new Response(JSON.stringify(v));
  };
  self.Razorpay = class { constructor(o) { this.o = o; } open() {
    const d = document.createElement("dialog"); d.className = "sheet"; d.innerHTML = '<h2>Razorpay opens here</h2><p class="mt-3">This is a trial copy, so no money moves and nothing is sent.</p><p class="mt-6 flex gap-3"><button class="btn" id="yes">Act as if ₹49 was paid</button><button class="btn-quiet" id="no">Close</button></p>';
    document.body.append(d); d.showModal(); d.querySelector("#yes").onclick = () => { d.remove(); this.o.handler({ razorpay_payment_id: "trial", razorpay_signature: "trial" }); }; d.querySelector("#no").onclick = () => { d.remove(); this.o.modal.ondismiss(); };
  } };
}
/** Most pages are festivals in 22 languages. They travel in bundles, two for each language, and pack.html writes the one asked for into itself. A link made while the page runs is turned into a file of ours as it is clicked. */
function turn() {
  addEventListener("click", (e) => { const a = e.target.closest?.("a[href^='/']"); if (!a || a.target) return; e.preventDefault(); const [p, h] = a.getAttribute("href").split("#"), f = (p === "/" ? "home" : p.slice(1).replaceAll("/", "-")) + ".html"; location.href = (/(festivals|muhurta)\/.|^\/[a-z]{2,3}(\/|$)/.test(p) && p !== "/ask" ? "pack.html?p=" : "") + f + (h ? "#" + h : ""); }, true);
}
const shim = `<script>(${pretend})();(${turn})()</script><style>#print,#copy{display:none}</style>`;

const pages = (await readdir(dist, { recursive: true })).filter((f) => f.endsWith(".html")).map((f) => "/" + f.slice(0, -5).replace(/^index$/, "")), flat = (p) => (p === "/" ? "home" : p.slice(1).replaceAll("/", "-")) + ".html", known = new Set(pages);
const bundled = (p) => /(festivals|muhurta)\/.|^\/[a-z]{2,3}(\/|$)/.test(p) && p !== "/ask", file = (p) => (bundled(p) ? "pack.html?p=" : "") + flat(p);
/** Every address of ours becomes a file beside the others, wherever it is written: in a link, in a script, before a # or alone. */
const local = (s) => s.replaceAll("/_astro/", "a/").replaceAll('href="/icon.svg"', 'href="icon.svg"').replaceAll('href="/"', 'href="home.html"').replace(/(["'`])(\/[a-z][a-z/-]*)(?=[#"'`])/g, (all, q, p) => (known.has(p) ? q + file(p) : all));
const bundles = {};
for (const p of pages) { const h = local(await get(p === "/" ? "index.html" : p.slice(1) + ".html")).replace(/<meta http-equiv="content-security-policy"[^>]*>/, "").replace(/<link rel="alternate"[^>]*>/g, "").replace(/<link rel="(apple-touch-icon|manifest)"[^>]*>|<meta (property="og:|name="twitter:)[^>]*>/g, ""); if (bundled(p)) (bundles[(p.match(/^\/([a-z]{2,3})(\/|$)/)?.[1] ?? "en") + (/(festivals|muhurta)\/./.test(p) ? "" : "-top")] ??= {})[flat(p)] = h; else await put(flat(p), h.replace(/<head>/, "<head>" + shim)); }
for (const [l, b] of Object.entries(bundles)) await put(`pack-${l}.json`, JSON.stringify(b));
await put("pack.html", `<!doctype html><meta charset="utf-8"><title>AstroGanit</title><style>html{background:#f5b90a}</style><script>{const p=new URLSearchParams(location.search).get("p")||"",l=(p.match(/^([a-z]{2,3})[-.]/)||[,"en"])[1]+(/(festivals|muhurta)-./.test(p)?"":"-top");fetch("pack-"+l+".json").then(r=>r.json()).then(b=>{if(!b[p])throw 0;document.open();document.write(b[p].replace("<head>",()=>"<head>"+${JSON.stringify(shim).replaceAll("</", "<\\/")}));document.close()}).catch(()=>{location.replace("home.html")})}</script>`);
for (const f of await readdir(new URL("_astro/", dist))) {
  if (/greek|cyrillic|vietnamese|\.woff$/.test(f)) continue;
  if (/\.(js|css)$/.test(f)) await put("a/" + f, local(await get("_astro/" + f)).replaceAll("url(a/", "url("));
  else await cp(new URL("_astro/" + f, dist), `${out}/site/a/${f}`);
}
await cp(new URL("icon.svg", dist), out + "/site/icon.svg");
await put("index.html", `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>AstroGanit preview</title>
<meta name="claude:search" content="A working trial copy of AstroGanit, a free Indian almanac and astrology site in 23 languages: today's panchang as a wheel, festivals, birth chart, dosha check, matching, good days, and a paid question acted out without money. Yellow above a deep blue night.">
<meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;height:100%;overflow:hidden;background:#1c1b5a}body{display:grid;grid-template-rows:1fr auto;height:100dvh}iframe{border:0;width:100%;height:100%;display:block}
nav{display:flex;gap:.5rem;align-items:center;justify-content:space-between;padding:.4rem 1rem;color:#fff;font:600 .9rem system-ui,sans-serif}nav span{opacity:.8;font-weight:400}button{font:inherit;color:#1c1b5a;background:#f5b90a;border:0;min-height:2.6rem;padding:0 .9rem;cursor:pointer}</style></head>
<body><iframe src="home.html" title="AstroGanit" allow="microphone"></iframe><nav><span>Trial copy: no money moves</span><button id="go">Open his desk</button></nav>
<script>const f=document.querySelector("iframe"),b=document.getElementById("go");f.addEventListener("load",()=>{let d=false;try{d=/desk/.test(f.contentWindow.location.pathname)}catch{}b.textContent=d?"Back to the site":"Open his desk"});b.addEventListener("click",()=>{f.src=b.textContent==="Open his desk"?"desk.html":"home.html"})</script></body></html>
`);
console.log((await readdir(out + "/site", { recursive: true, withFileTypes: true })).filter((x) => x.isFile()).length, "files");
