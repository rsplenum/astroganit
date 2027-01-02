// Keeps what has been opened, so that it opens again without the internet. Nothing here decides what a page says: the network is always asked first for a page,
// and the copy is used only when it does not answer. To be rid of it, delete this file: browsers then drop the worker by themselves.
const KEEP = "kept-1", DAY = 864e5;
/** Never kept: what belongs to one person or to the server, and what is made to stand in other sites. */
const SKIP = /^\/(api|desk|answer|embed|v1)(\/|$|\.)|^\/sw\.js$/;
/** Files whose name changes when they change, and the planet tables, which never do. */
const FIXED = /^\/(_astro|press|eph|geo)\//;
const age = (r) => Date.now() - Date.parse(r.headers.get("date") || 0);
const put = async (key, r) => { if (r.ok && r.type === "basic" && !r.redirected) await (await caches.open(KEEP)).put(key, r.clone()).catch(() => {}); return r; };
const kept = (key) => caches.open(KEEP).then((c) => c.match(key));
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== KEEP) await caches.delete(k);
  // Files no page has asked for in two months go.
  const c = await caches.open(KEEP); for (const q of await c.keys()) { const r = await c.match(q); if (r && age(r) > 60 * DAY) await c.delete(q); }
  await self.clients.claim();
})()));
/** Fetches what is not here yet. The page for no internet brings the files it names, since nobody opens it while the line is good. */
const keep = async (u) => {
  if (SKIP.test(new URL(u, location.origin).pathname) || (await kept(u))) return; const r = await put(u, await fetch(u));
  if (u === "/offline" && r.ok) await Promise.allSettled([...new Set((await r.text()).match(/\/_astro\/[\w.-]+\.(?:js|css|woff2)/g))].map(keep));
};
// The page for no internet is fetched as the worker arrives, so that it is here even for someone who leaves the first page at once.
self.addEventListener("install", (e) => { self.skipWaiting(); e.waitUntil(keep("/offline").catch(() => {})); });
self.addEventListener("message", (e) => { if (e.data?.keep) e.waitUntil(Promise.allSettled(e.data.keep.map(keep))); });
self.addEventListener("fetch", (e) => {
  const q = e.request, u = new URL(q.url);
  if (q.method !== "GET" || u.origin !== location.origin || SKIP.test(u.pathname) || q.headers.has("range")) return;
  const key = u.origin + u.pathname;
  if (FIXED.test(u.pathname)) return e.respondWith((async () => { const k = await kept(key); if (!k) return put(key, await fetch(q)); if (age(k) > 30 * DAY) e.waitUntil(fetch(q).then((r) => put(key, r)).catch(() => {})); return k; })());
  const ask = fetch(q).then((r) => put(key, r));
  // A page waits four seconds for a weak line, then takes the copy; the line goes on filling the copy for next time.
  e.respondWith((async () => {
    const k = await kept(key); if (!k) return ask.catch(async (x) => { if (q.mode !== "navigate") throw x; return (await kept(u.origin + "/offline")) ?? Response.error(); });
    e.waitUntil(ask.catch(() => {})); return Promise.race([ask.catch(() => k), new Promise((ok) => setTimeout(ok, 4000, k))]);
  })());
});
