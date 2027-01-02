// Drives the built site in a real browser, at phone and desktop widths. Prints only what failed.
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
import { readdir, readFile } from "node:fs/promises";
import { extname, join } from "node:path";

const root = new URL("../apps/web/dist/", import.meta.url).pathname, shots = process.env.SHOTS;
const type = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".bin": "application/octet-stream", ".woff2": "font/woff2", ".woff": "font/woff", ".wasm": "application/wasm" };
// The headers each address gets in production, read from the file Cloudflare reads: every rule that fits adds its lines, and "! Name" takes one away.
const rules = (await readFile(join(root, "_headers"), "utf8")).split("\n").filter((l) => l && !l.startsWith("#")).reduce((l, x) => (x.startsWith("/") ? l.push({ at: new RegExp("^" + x.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replaceAll("*", ".*") + "$"), set: [] }) : l.at(-1).set.push(x.trim()), l), []);
const headersFor = (p) => { const h = {}; for (const r of rules) if (r.at.test(p)) for (const x of r.set) if (x.startsWith("! ")) delete h[x.slice(2)]; else h[x.slice(0, x.indexOf(":"))] = x.slice(x.indexOf(":") + 2); return h; };
const moved = Object.fromEntries((await readFile(join(root, "_redirects"), "utf8")).split("\n").filter(Boolean).map((l) => l.split(/\s+/)));
const server = createServer(async (q, r) => {
  const p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (moved[p]) { r.writeHead(302, { location: moved[p] }); return r.end(); }
  // As Cloudflare serves static files: one address for each page, and a redirect from the others.
  const one = p.replace(/(\/index)?(\.html|\/)$/, "") || "/"; if (one !== p) { r.writeHead(307, { location: one }); return r.end(); }
  for (const f of [p === "/" ? "index.html" : p, p + ".html"]) {
    if (!extname(f)) continue;
    try { const b = await readFile(join(root, f)); r.writeHead(200, { "content-type": type[extname(f)] ?? "text/plain", ...headersFor(p) }); return r.end(b); } catch {}
  }
  if (q.url === "/api/open") { r.writeHead(200, { "content-type": "application/json" }); return r.end('{"open":false,"till":false}'); } // as the worker answers before payment is switched on
  r.writeHead(404, { "content-type": "text/html" }); r.end(await readFile(join(root, "404.html")));
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const base = `http://127.0.0.1:${server.address().port}`;

const req = createRequire(import.meta.url);
let playwright;
try { playwright = req("playwright"); } catch { playwright = req(join(execSync("npm root -g").toString().trim(), "playwright")); }
const browser = await playwright.chromium.launch(), bad = [];
const ok = (name, value) => { if (!value) bad.push(name); };

// ONLY="muhurta|match" runs only the walks whose name fits, so that the suite can be run in parts.
const only = process.env.ONLY && new RegExp(process.env.ONLY);
async function person(name, options, run, allowed = null) {
  if (only && !only.test(name)) return;
  const ctx = await browser.newContext(options), page = await ctx.newPage(), asked = []; ctx.setDefaultTimeout(12_000);
  page.on("pageerror", (e) => bad.push(`${name}: script error: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error" && !allowed?.test(m.text())) bad.push(`${name}: console: ${m.text()}`); });
  page.on("request", (r) => asked.push(r.url()));
  page.on("response", (r) => { if (r.status() >= 400 && !allowed) bad.push(`${name}: ${r.status()} ${r.url()}`); });
  try { await run(page, asked); } catch (e) { bad.push(`${name}: ${e.message.split("\n").slice(0, 3).join(" ")}`); if (shots) await page.screenshot({ path: `${shots}/fail-${name}.png` }); }
  await ctx.close();
}
const fits = async (page, name) => {
  ok(`${name}: scrolls sideways at ${page.viewportSize().width}`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  const off = await page.evaluate(() => [...document.querySelectorAll("svg text")].filter((t) => { const r = t.getBoundingClientRect(); return r.width && (r.left < -1 || r.right > innerWidth + 1); }).map((t) => t.textContent)); ok(`${name}: words off the edge of a drawing: ${off.join(", ")}`, !off.length);
};
const shot = async (page, name) => { if (shots) await page.screenshot({ path: `${shots}/${name}.png`, fullPage: true }); };
async function birth(page, id, b) {
  await page.fill(`#${id}-day`, b.d); await page.selectOption(`#${id}-month`, b.m); await page.fill(`#${id}-year`, b.y);
  if (b.t) { await page.uncheck(`#${id}-unknown`); await page.fill(`#${id}-time`, b.t); } else await page.check(`#${id}-unknown`);
  await page.fill(`#${id}-place`, ""); await page.locator(`#${id}-place`).pressSequentially(b.p); await page.locator(`#${id}-list [role=option]`).first().waitFor(); await page.keyboard.press("ArrowDown"); await page.keyboard.press("Enter");
  await page.waitForFunction(([i, typed]) => { const v = document.getElementById(i).value; return v && v !== typed && document.getElementById(i).getAttribute("aria-expanded") === "false"; }, [`${id}-place`, b.p]);
}
const LANGUAGES = [...(await readFile(new URL("../apps/web/src/i18n/languages.ts", import.meta.url), "utf8")).matchAll(/^ +L\("(\w+)"/gm)].map((m) => m[1]).filter((c) => c !== "en");
ok(`22 languages besides English, not ${LANGUAGES.length}`, LANGUAGES.length === 22);
const A = { d: "15", m: "8", y: "1985", t: "06:45", p: "varanasi" }, B = { d: "2", m: "11", y: "1988", t: "21:10", p: "new york" };
const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: "reduce" }, desk = { viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" };

// What a search engine and a phone's share sheet read: a title of its own, a picture, and a menu that reaches every page of its language.
{
  const titles = new Map(), pages = (await readdir(root, { recursive: true })).filter((f) => f.endsWith(".html") && !/^(desk|answer|embed)/.test(f)), faults = [];
  await Promise.all(pages.map(async (f) => {
    const h = await readFile(join(root, f), "utf8"), t = h.match(/<title>([^<]*)/)?.[1] ?? "", img = h.match(/og:image" content="https?:\/\/[^/]+\/([^"]+)"/)?.[1], lang = f.match(/^([a-z]{2,3})\.html$/)?.[1];
    if (!t || /^ \||undefined|null/.test(t)) faults.push(`${f}: title "${t}"`); if (titles.has(t)) faults.push(`${f}: same title as ${titles.get(t)}`); titles.set(t, f);
    if (!img || !(await readFile(join(root, img)).catch(() => null))) faults.push(`${f}: no picture`);
    if (lang && LANGUAGES.includes(lang)) { const nav = h.match(/<nav.*?<\/nav>/s)[0]; for (const p of ["festivals", "kundli", "dosha", "match", "muhurta"]) if (pages.some((x) => x === `${lang}/${p}.html` || x === `${lang}/${p}/index.html`) && !nav.includes(`/${lang}/${p}"`)) faults.push(`${f}: menu does not reach ${p}`); }
  }));
  const named = new Map(); for (const f of pages.filter((f) => /festivals\/./.test(f))) { const k = f.split("/")[0] + " " + (await readFile(join(root, f), "utf8")).match(/<h1[^>]*>([\s\S]*?)<\/h1>/)[1].replace(/<[^>]+>/g, "").trim(); if (named.has(k)) faults.push(`${f}: same name as ${named.get(k)}`); named.set(k, f); }
  ok(`pages: ${faults.length} faults: ${faults.slice(0, 5).join("; ")}`, !faults.length && pages.length > 2000);
}
/** Run in the page: drawings, tables and boxes of a pane that stick out or lie over what stands next to them. */
const SPILL = () => { const out = [], scrolls = (e) => { for (let x = e.parentElement; x && !x.matches(".pane"); x = x.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(x).overflowX)) return true; return false; }; for (const e of document.querySelectorAll(".pane .body svg, .pane .body table, .pane .body img, .pane .body canvas, .pane .body input, .pane .body select, .pane .body button, .pane .body p")) { const r = e.getBoundingClientRect(), q = e.parentElement.getBoundingClientRect(); if (r.width && (r.right > q.right + 3 || r.left < q.left - 3) && !scrolls(e) && getComputedStyle(e).position !== "absolute" && !e.closest("svg svg")) out.push(`${e.tagName.toLowerCase()}.${e.getAttribute("class") ?? ""} ${Math.round(r.right - q.right)}px`); } for (const e of document.querySelectorAll(".pane .body svg, .pane .body table")) { let r = e.getBoundingClientRect(); if (!r.width || e.parentElement.closest("svg")) continue; for (let x = e.parentElement; x && !x.matches(".body"); x = x.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(x).overflow)) { const q = x.getBoundingClientRect(); r = { left: Math.max(r.left, q.left), right: Math.min(r.right, q.right), top: Math.max(r.top, q.top), bottom: Math.min(r.bottom, q.bottom), width: 1 }; } for (let x = e; x && !x.matches(".body"); x = x.parentElement) for (const y of x.parentElement.children) { if (y === x || /absolute|sticky|fixed/.test(getComputedStyle(y).position) || /absolute|sticky/.test(getComputedStyle(x).position)) continue; const q = y.getBoundingClientRect(); if (q.width && Math.min(r.right, q.right) - Math.max(r.left, q.left) > 4 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 4) out.push(`${e.tagName.toLowerCase()}.${e.getAttribute("class") ?? ""} lies over ${y.tagName.toLowerCase()}.${y.className}`); } } if (document.documentElement.scrollWidth > innerWidth) out.push("page scrolls sideways by " + (document.documentElement.scrollWidth - innerWidth)); return [...new Set(out)].slice(0, 4); };
await Promise.all([
  person("reading-phone", { ...phone, permissions: [] }, async (page, asked) => {
    await page.goto(base + "/kundli"); await page.waitForSelector("#sky svg"); await fits(page, "chart form"); await shot(page, "form-phone");
    ok("chart: more than the date, time and place are asked", (await page.locator("form input, form select").count()) === 6);
    await page.click("form button[type=submit]"); ok("empty form gives no message", (await page.textContent("#me-error")).length > 5);
    await birth(page, "me", A); await page.click("form button[type=submit]"); await page.waitForSelector("#out h1");
    const text = await page.innerText("#out"); await fits(page, "reading"); await shot(page, "reading-phone");
    ok("reading: ascendant or Moon wrong for the known birth", /Cancer|Leo/.test(await page.innerText("#out h1")));
    ok("reading: does not take focus to its heading", await page.evaluate(() => document.activeElement?.tagName === "H1"));
    ok("reading: eight life areas", (await page.locator("[data-area]").count()) === 8);
    ok("reading: current period marked", (await page.locator("[data-now]").count()) === 1);
    ok("reading: stray value on the page", !/undefined|NaN|null|\[object/.test(text));
    ok("reading: speaks of death or disease", !/\b(death|die|disease|cancerous|divorce|suicide)\b/i.test(text));
    await page.locator("#main-chart .cell").nth(6).click(); ok("tapping a house says nothing", /House 7/.test(await page.innerText("#house")));
    ok("the tapped house is not in view", await page.evaluate(() => { const r = document.getElementById("house").getBoundingClientRect(); return r.top < innerHeight - 40 && r.bottom > 0; }));
    const drawn = new Set(); for (const v of await page.locator("#varga option").evaluateAll((all) => all.map((o) => o.value))) { await page.selectOption("#varga", v); const s = await page.innerHTML("#varga-chart svg"); ok(`D${v} has no planets`, (s.match(/class="graha"/g) ?? []).length === 9); drawn.add(s); } ok(`only ${drawn.size} different divisional charts`, drawn.size >= 21);
    const lahiri = await page.innerText("#sure"); const at = await page.evaluate(() => { document.getElementById("ayan").scrollIntoView(); return scrollY; }); await page.selectOption("#ayan", "raman"); await page.waitForFunction(() => /Raman/.test(document.getElementById("said").textContent)); ok("changing the ayanamsa loses the reader's place", Math.abs((await page.evaluate(() => scrollY)) - at) < 400 && at > 1000); ok("ayanamsa did not change", lahiri !== (await page.innerText("#sure")));
    await page.locator("details.row").evaluateAll((all) => all.forEach((d) => (d.open = true))); await fits(page, "reading, all open"); await shot(page, "reading-phone-open");
    const small = await page.evaluate(() => [...document.querySelectorAll("input,select")].filter((x) => parseFloat(getComputedStyle(x).fontSize) < 16).length); ok("an input is under 16px", small === 0);
    ok(`birth details left the device: ${asked.find((u) => /1985|Varanasi/i.test(u))}`, !asked.some((u) => /1985|Varanasi/i.test(u.split("#")[0])));
    ok("something was fetched from another site", asked.every((u) => u.startsWith(base) || u.startsWith("data:")));
  }),
  person("reading-desk-dark", { ...desk, colorScheme: "dark" }, async (page) => {
    await page.goto(base + "/kundli"); await page.waitForSelector("#sky svg");
    await birth(page, "me", B); await page.click("form button[type=submit]"); await page.waitForSelector("#out h1"); await fits(page, "reading desk"); await shot(page, "reading-desk-dark");
    await page.click("[data-style=south]"); ok("south style not drawn", (await page.locator("#main-chart rect.cell").count()) === 12); await page.reload(); await page.waitForSelector("#out h1"); ok("chart style forgotten", (await page.locator("#main-chart rect.cell").count()) === 12);
    await page.locator("#main-chart").screenshot(shots ? { path: `${shots}/south.png` } : {});
  }),
  person("unknown-time", desk, async (page) => {
    await page.goto(base + "/kundli"); await birth(page, "me", { ...A, t: "" }); await page.click("form button[type=submit]"); await page.waitForSelector("#out h1");
    const text = await page.innerText("#out"); ok("no-time reading: does not say so", /No birth time/.test(text)); ok("no-time reading: names a rising sign", !/is rising|\w rising \(|Ascendant\b.*\d°/i.test(text)); ok("no-time reading: gives period dates", (await page.locator("#time").count()) === 0 && !/You are in the \w+ period/.test(text)); ok("no-time reading: stray value", !/undefined|NaN|\[object/.test(text)); await shot(page, "unknown-desk");
    const other = page.locator('a.btn-quiet[href*="m="]').first(), was = await page.innerText("#out h1"); await other.click(); await page.waitForFunction(() => /m=/.test(location.hash)); await page.waitForFunction((x) => document.querySelector("#out h1") && document.querySelector("#out h1").innerText !== x, was, { timeout: 5000 }).catch(() => ok("the other part of the day reads the same", false));
  }),
  person("links-opened", phone, async (page) => {
    const good = "#d=1985-08-15&t=06:45&p=Varanasi, India&la=25.32&lo=83.01&z=Asia/Kolkata", form = async () => { await page.waitForSelector("#ask:not([hidden])"); return page.innerText("#me-error"); };
    for (const [what, h] of [["no longitude", good.replace("&lo=83.01", "")], ["letters for latitude", good.replace("25.32", "NaN")], ["a zone that is not one", good.replace("Asia/Kolkata", "<img src=x onerror=alert(1)>")], ["a year out of range", good.replace("1985", "1500")]]) { await page.goto(base + "/kundli" + h); await page.reload(); ok(`link with ${what}: not refused`, /damaged/.test(await form())); }
    await page.goto(base + "/kundli" + good.replace("Varanasi, India", "<b>Call 98765 43210</b> to lift the curse, https://bad.example " + "x".repeat(200))); await page.reload(); await page.waitForSelector("#out h1"); const t = await page.innerText("#out"); ok("a link can put a phone number or an address on our page", !/98765|bad\.example|https|curse/.test(t) && /25\.32° N, 83\.01° E/.test(t)); await fits(page, "link with a long place");
    await page.goto(base + "/kundli#d=2024-11-03&t=01:30&p=New York, USA&la=40.71&lo=-74.01&z=America/New_York"); await page.reload(); await page.waitForSelector("#out h1"); const one = await page.innerText("#sure"); await page.click("text=Use the second"); await page.waitForFunction(() => /We used the second/.test(document.getElementById("out").innerText)); ok("the second of a repeated hour changes nothing", one !== (await page.innerText("#sure")));
    await page.click("text=Change"); await form(); ok("Change does not bring back the birth shown", (await page.inputValue("#me-year")) === "2024");
  }),
  person("offline", { ...desk }, async (page) => {
    await page.goto(base + "/match"); await page.route("**/geo/*.json", (r) => r.abort()); await page.locator("#a-place").pressSequentially("delhi"); await page.waitForFunction(() => /did not load/.test(document.getElementById("a-list").innerText)); await page.unroute("**/geo/*.json");
    await page.locator("#a-place").pressSequentially(" "); await page.locator("#a-list [role=option]").first().waitFor(); ok("towns stay missing once the network is back", /Delhi/.test(await page.innerText("#a-list")));
  }, /ERR_FAILED/),
  person("towns", desk, async (page) => {
    await page.goto(base + "/kundli");
    for (const [typed, want] of [["london", /^London, England/], ["bombay", /^Mumbai/], ["rampur, uttar", /^Rampur, Uttar Pradesh/], ["वाराणसी", /^Varanasi/], ["calcutta", /^Kolkata/], ["paris, texas", /^Paris, Texas/]]) { await page.fill("#me-place", ""); await page.locator("#me-place").pressSequentially(typed); await page.waitForTimeout(150); await page.locator("#me-list [role=option]").first().waitFor(); const first = await page.locator("#me-list [role=option]").first().innerText(); ok(`town "${typed}" gives "${first}"`, want.test(first)); }
    await page.fill("#me-place", ""); await page.locator("#me-place").pressSequentially("salem"); await page.locator("#me-list [role=option]").first().waitFor(); await page.keyboard.press("Enter"); ok("Enter picks a town that was only a guess", !(await page.inputValue("#me-place")).includes(","));
  }),
  person("match", phone, async (page) => {
    await page.goto(base + "/match"); await birth(page, "a", A); await birth(page, "b", B); await page.click("#pair button.btn"); await page.waitForSelector("[data-testid=total]"); await fits(page, "match"); await shot(page, "match-phone");
    const got = await page.locator("#result div > h3 + p").allInnerTexts(), sum = got.map((x) => parseFloat(x)).reduce((x, y) => x + y, 0); ok("match: eight tests", got.length === 8); ok("match: total is not the sum", sum === parseFloat(await page.innerText("[data-testid=total]"))); await page.reload(); await page.waitForSelector("[data-testid=total]"); ok("match: lost on reload", sum === parseFloat(await page.innerText("[data-testid=total]")));
    await birth(page, "a", { d: "8", m: "1", y: "1990", t: "04:20", p: "lucknow" }); await birth(page, "b", { d: "3", m: "5", y: "1992", t: "", p: "varanasi" }); await page.click("#pair button.btn"); await page.waitForFunction(() => / to /.test(document.querySelector("[data-testid=total]")?.innerText ?? "")); const said = await page.innerText("#result"); ok("match: a missing hour that decides the result is not said first", /It depends on the missing birth hour/.test(said) && !/It passes/.test(said)); ok("match: Mars settled without a birth time", /Do not settle this question/.test(said)); await shot(page, "match-unknown"); await fits(page, "match unknown");
  }),
  person("shared-link", desk, async (page) => {
    const one = "#d=1985-08-15&t=06:45&p=Varanasi, Uttar Pradesh, India&la=25.317&lo=83.013&z=Asia/Kolkata", two = one.replace("1985-08-15", "1950-02-03"), born = () => page.innerText("#out h1 ~ p:has(a[href='#'])");
    // The first birth's planet file comes last: the page must still show the birth in the address.
    let hold; const held = new Promise((go) => (hold = go)); await page.route("**/eph/13.bin", async (r) => { await held; await r.continue(); });
    await page.goto(base + "/kundli" + one); await page.evaluate((h) => { location.hash = h; }, two); await page.waitForSelector("#out h1"); hold(); await page.waitForTimeout(500);
    ok("a slow chart replaces the one asked for after it", /3 February 1950/.test(await born()) && /1950/.test(await page.title()));
    await page.locator("a[href='#main']").focus(); await page.keyboard.press("Enter"); await page.waitForTimeout(200); ok("skipping to the content loses the reading", (await page.isVisible("#out h1")) && /d=1950-02-03/.test(page.url()));
    await page.click("a[href='#']"); await page.waitForSelector("#me-day"); ok("Change loses a birth opened from a link", (await page.inputValue("#me-year")) === "1950");
    await page.goto(base + "/kundli" + two); await page.waitForSelector("#out h1"); await page.click("#forget"); await page.waitForSelector("#me-day"); ok("Forget leaves the birth behind", !(await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }]))).includes("1950"));
    await page.goto(base + "/kundli#d=1869-10-02&t=07:12&p=Porbandar, Gujarat, India&la=21.642&lo=69.609&z=Asia/Kolkata"); await page.waitForSelector("#out h1"); ok("a birth before standard time does not use its town's own clock", /Libra rising/.test(await page.innerText("#out h1")) && /4:38 ahead of Greenwich/.test(await page.innerText("#out")));
  }),
  person("tables-missing", desk, async (page) => {
    await page.route("**/eph/**", (r) => r.abort()); await page.goto(base + "/kundli#d=1985-08-15&t=06:45&p=Call+555+now&la=25.317&lo=83.013&z=Asia/Kolkata"); await page.waitForFunction(() => /did not load/.test(document.getElementById("me-error").textContent)); ok("words from a link reach the page", !(await page.inputValue("#me-place")).includes("555"));
  }, /ERR_FAILED/),
  person("home", phone, async (page, asked) => {
    await page.clock.setFixedTime(new Date("2026-11-08T07:00:00Z")); await page.goto(base); await page.waitForSelector("#d-wheel path[d]"); await page.waitForFunction(() => document.getElementById("d-now").innerText.trim()); await fits(page, "home"); await shot(page, "home-phone");
    ok("home: 8 November 2026 in Delhi is Chaturdashi at sunrise", /8 November 2026/.test(await page.innerText("#d-head")) && /Krishna Chaturdashi/.test(await page.innerText("#d-head")));
    ok("home: 16 choghadiya, 24 hora and 12 Moon signs", (await page.locator("#d-day li, #d-night li").count()) === 16 && (await page.locator("#d-hora-1 li, #d-hora-2 li").count()) === 24 && (await page.locator("#d-signs details").count()) === 12);
    await page.click("#day-next"); await page.waitForFunction(() => /9 November/.test(document.getElementById("d-head").innerText)); ok("home: the next day has the next tithi", /Amavasya/.test(await page.innerText("#d-head"))); ok("home: another day is not in the address", /#2026-11-09$/.test(page.url())); await page.reload(); await page.waitForFunction(() => /9 November/.test(document.getElementById("d-head").innerText));
    await page.click("#day-back"); await page.waitForFunction(() => /8 November/.test(document.getElementById("d-head").innerText)); ok("home: today still has a date in its address", !page.url().includes("#"));
    await page.click("#town-open"); await page.locator("#town-place").pressSequentially("toronto"); await page.locator("#town-list [role=option]").first().click(); await page.waitForFunction(() => /Toronto/.test(document.getElementById("town-name").innerText)); await page.waitForFunction(() => /6:5\d am|7:0\d am/.test(document.getElementById("d-rise").innerText));
    ok("home: stray value on the page", !/undefined|NaN|null|\[object/.test(await page.innerText("#main"))); await page.locator("#main details").evaluateAll((all) => all.forEach((d) => (d.open = true))); await fits(page, "home, all open");
    ok("home: something was fetched from another site", asked.every((u) => u.startsWith(base) || /^(data|blob):/.test(u)));
    const [file] = await Promise.all([page.waitForEvent("download"), page.click("#share").then(() => page.locator("#save-card, a[download]").first().click())]); ok("home: the picture to share is not a picture", /\.(png|jpe?g)$/.test(file.suggestedFilename()));
  }),
  person("today", { ...desk, timezoneId: "America/Toronto" }, async (page) => {
    // Five in the evening in Toronto, when it is already tomorrow in India.
    await page.addInitScript(() => localStorage.setItem("ag.town", JSON.stringify({ place: "Toronto, Ontario, Canada", lat: 43.7, lon: -79.416, zone: "America/Toronto" }))); await page.clock.setFixedTime(new Date("2026-12-31T22:02:00Z"));
    await page.goto(base); await page.waitForFunction(() => /31 December 2026/.test(document.getElementById("d-head").innerText)); await shot(page, "home-desk");
    await page.goto(base + "/muhurta/begin"); await page.waitForFunction(() => /Toronto/.test(document.getElementById("town-name").innerText) && document.getElementById("g-year").textContent === "2026"); ok("muhurta: does not start from the year it is in Toronto", (await page.locator("#g-list .month").count()) === 12);
  }),
  person("dosha", phone, async (page, asked) => {
    await page.goto(base + "/dosha"); await fits(page, "dosha"); await birth(page, "me", A); await page.click("#ask button[type=submit], form button[type=submit]"); await page.waitForSelector(".dosha"); await fits(page, "dosha result"); await shot(page, "dosha-phone");
    ok("dosha: six doshas and sade sati are answered", (await page.locator(".dosha").count()) === 7); ok("dosha: birth details left the device", !asked.some((u) => /1985|Varanasi/i.test(u.split("#")[0]))); ok("dosha: something is sold", !/₹|buy|gemstone for/i.test((await page.innerText("#main")).replace(/\/ask/g, "")));
  }),
  ...LANGUAGES.map((l) => person(`language ${l}`, phone, async (page) => {
    for (const p of ["", ...(["sd", "ks", "brx", "mni", "sat", "doi"].includes(l) ? [] : ["/dosha"]), "/kundli", "/calendar", ...(l === "mni" ? [] : ["/festivals", "/festivals/ekadashi"])]) {
      await page.addInitScript(() => localStorage.setItem("ag.me", "d=1985-08-15&t=06:45&p=Varanasi%2C+India&la=25.317&lo=83.013&z=Asia%2FKolkata"));
      await page.goto(`${base}/${l}${p}`); if (p === "/kundli") await page.waitForSelector("svg .frame"); if (!p) await page.waitForFunction(() => document.getElementById("d-now").innerText.trim());
      if (p === "/festivals") ok(`${l}: fewer than ten festivals in a year`, (await page.locator(".feasts a").count()) >= (["sd", "ks"].includes(l) ? 8 : 10)); if (p === "/festivals/ekadashi") ok(`${l}: no picture of why`, (await page.locator("#f-strip svg").count()) === 1);
      await fits(page, `${l}${p}`); ok(`${l}${p}: stray value`, !/undefined|NaN|\[object/.test(await page.innerText("body"))); if (!p || p === "/kundli") await shot(page, `${l}${p.replace("/", "-")}`);
    }
    const ads = (await page.content()).includes("adsbygoogle"); ok(`${l}: an advertisement beside a birth`, !ads);
  })),
  person("named times", phone, async (page) => {
    await page.clock.setFixedTime(new Date("2026-04-23T07:00:00Z")); await page.goto(base + "/named-times"); await fits(page, "named times"); await page.waitForFunction(() => /2[0-9] April|23 April/.test(document.querySelector("#n-list .soon")?.textContent ?? ""));
    ok("named times: three of each of the ten", (await page.locator("#n-list section").count()) === 10 && (await page.locator("#n-list .soon li").count()) === 30);
    await page.click("#n-list a[href='/named-times/guru-pushya']"); await page.waitForFunction(() => document.getElementById("n-year")?.textContent === "2026" && /April/.test(document.getElementById("n-list").innerText)); const t = (await page.innerText("#n-list")).replace(/\s+/g, " ");
    ok(`named times: Guru Pushya of 2026 is not as almanacs print it: ${t.slice(0, 300)}`, /April 1 23 Thu 8:5[678] pm/.test(t) && /21 Thu 5:2[678] am – 2:(49|50) am, 22 May/.test(t) && /18 Thu 5:2[234] – 11:3[123] am/.test(t)); await fits(page, "guru pushya"); await shot(page, "named-phone");
    await page.click("#year-next"); await page.waitForFunction(() => document.getElementById("n-year").textContent === "2027"); ok("named times: the spoilt date is not marked", /The 9th tithi spoils it/.test(await page.innerText("#n-list")));
    for (const l of ["hi", "te", "bn"]) { await page.goto(`${base}/${l}/named-times/panchaka`); await page.waitForSelector("#n-list li"); await fits(page, `${l} panchaka`); ok(`${l} named times: English or a stray value`, !/undefined|NaN|null|None this month/.test(await page.innerText("#main"))); }
  }),
  person("muhurta", phone, async (page) => {
    await page.clock.setFixedTime(new Date("2027-01-01T07:00:00Z")); await page.goto(base + "/muhurta"); await fits(page, "muhurta"); await shot(page, "muhurta-phone");
    ok("muhurta: three days for each of the seven purposes", (await page.locator("#g-list section").count()) === 7 && (await page.locator("#g-list .soon li").count()) === 21); ok("muhurta: something is asked before the answer", (await page.locator("#main input:visible").count()) === 0);
    await page.click("#g-list a[href='/muhurta/marriage']"); await page.waitForSelector("#g-list .month"); const months = () => page.locator("#g-list .month").allInnerTexts();
    ok("muhurta: a northern wedding in Chaturmas", /Chaturmas/.test((await months())[7]) && /^August 0/.test((await months())[7].replace(/\s+/g, " "))); await page.locator("#g-list summary").first().click(); ok("muhurta: no rising signs", /(Capricorn|Aquarius|Pisces|Aries)/.test(await page.locator("#g-list li").first().innerText())); await fits(page, "muhurta open");
    await page.selectOption("#g-custom", "kerala"); await page.waitForFunction(() => /Sun in Virgo/.test(document.querySelectorAll("#g-list .month")[9].innerText) || !/Chaturmas/.test(document.getElementById("g-list").innerText)); ok("muhurta: Kerala keeps Chaturmas", !/Chaturmas/.test(await page.innerText("#g-list")));
    await page.selectOption("#g-custom", "north"); await page.waitForFunction(() => /Chaturmas/.test(document.getElementById("g-list").innerText)); const all = await page.locator("#g-list li").count(); await page.selectOption("#g-star", "0"); await page.waitForFunction((n) => document.querySelectorAll("#g-list li").length < n, all); ok("muhurta: a birth star leaves no day", (await page.locator("#g-list li").count()) > 5);
    await page.click("#year-next"); await page.waitForFunction(() => document.getElementById("g-year").textContent === "2028"); ok("muhurta: stray value on the page", !/undefined|NaN|Invalid|null/.test(await page.innerText("#main")));
    await page.click("#town-open"); await page.locator("#town-place").pressSequentially("chennai"); await page.locator("#town-list [role=option]").first().click(); await page.waitForFunction(() => document.getElementById("g-custom").value === "tamil"); await page.click("#town-open"); await page.locator("#town-place").pressSequentially("tromso"); await page.locator("#town-list [role=option]").first().click(); await page.waitForFunction(() => /Troms/.test(document.getElementById("town-name").innerText) && (document.getElementById("g-error").innerText || document.querySelectorAll("#g-list li").length));
  }),
  person("offer", { ...phone, viewport: { width: 360, height: 740 }, locale: "ta-IN" }, async (page) => {
    await page.goto(base + "/match"); ok("offer: a Tamil phone is not offered Tamil", (await page.locator(".offer").innerText()) === "தமிழ்"); ok("offer: the top bar breaks into more lines", await page.evaluate(() => Math.abs(document.querySelector(".offer").getBoundingClientRect().top - document.getElementById("lang-open").getBoundingClientRect().top) < 4)); await fits(page, "offer"); await shot(page, "offer");
    await page.click("#lang-open"); await page.click("#lang-box a[hreflang=en]"); await page.waitForLoadState(); ok("offer: still offered after English was chosen", (await page.locator(".offer").count()) === 0);
  }),
  person("match by star", phone, async (page) => {
    // Rohini for the groom and Pushya for the bride, by hand: 0 + 1 + 1.5 + 2 + 0.5 + 5 + 7 + 8 points, and the twenty-fourth star from hers.
    await page.goto(base + "/match"); await page.click("[data-mode=star]"); await page.selectOption("#sa", "3"); await page.selectOption("#sb", "7"); await page.waitForSelector("[data-testid=total]"); ok("match by star: not 25", parseFloat(await page.innerText("[data-testid=total]")) === 25); ok("match by star: not 6, 2 and 2 of ten", (await page.innerText("[data-testid=ten]")).replace(/\D+/g, "") === "622"); await fits(page, "match by star");
    await page.goto(base + "/ta/match"); await page.click("[data-mode=star]"); await page.selectOption("#sa", "3"); await page.selectOption("#sb", "7"); await page.waitForSelector("[data-testid=ten]"); ok("ta/match: not ten answers", (await page.locator("#result .tests li").count()) === 10 && (await page.locator("[data-testid=total]").count()) === 0);
  }),
  // Matching and good days in every language that has them, a third of the languages in each window.
  ...[0, 1, 2].map((k) => person(`regional tools ${k}`, phone, async (page) => {
    for (const l of LANGUAGES.filter((x) => !["sd", "ks", "brx", "mni", "sat"].includes(x)).filter((_, i) => i % 3 === k)) {
      for (const p of ["/muhurta", "/muhurta/marriage", "/muhurta/home"]) { await page.goto(`${base}/${l}${p}`); await page.waitForSelector("#g-list li"); await fits(page, `${l}${p}`); ok(`${l}${p}: stray value or an unnamed month`, !/undefined|NaN|null|\[object/.test(await page.innerText("body")) && !(await page.locator("#g-list .none").allInnerTexts()).some((t) => !t.trim() || t.trim() === "–")); }
      await page.goto(`${base}/${l}/match`); await birth(page, "a", A); await birth(page, "b", { ...B, t: "", p: "delhi" }); await page.click("#pair button.btn");
      await page.waitForSelector("#result .tests"); await fits(page, `${l}/match`); ok(`${l}/match: stray value`, !/undefined|NaN|null|\[object/.test(await page.innerText("body"))); ok(`${l}/match: no tests`, (await page.locator("#result .tests h3").count()) === (["ta", "ml"].includes(l) ? 12 : 10)); await shot(page, `${l}-match`);
    }
  })),
  person("method", { ...desk, colorScheme: "light" }, async (page) => { await page.goto(base + "/method"); await shot(page, "method-desk"); await page.goto(base); await page.click("#theme"); await page.click("#theme"); await page.reload(); ok("theme forgotten", /dark/.test(await page.innerText("#theme"))); }),
  person("calendar", phone, async (page, asked) => {
    await page.clock.setFixedTime(new Date("2027-01-02T07:00:00Z")); await page.goto(base + "/calendar"); await fits(page, "calendar"); await shot(page, "calendar-phone");
    ok("calendar: January 2027 does not open", /January\s+2027/.test(await page.innerText("h1")) && (await page.locator(".month-grid td a").count()) === 31 && (await page.locator(".month-grid td.today b").innerText()) === "2");
    ok("calendar: a feast is missing from the list", /Makar Sankranti/.test(await page.innerText("#m-list")) && /Republic Day/.test(await page.innerText("#m-list")));
    for (let i = 0; i < 9; i++) await page.click("#month-next"); await page.waitForFunction(() => /October/.test(document.querySelector("h1").innerText) && /Diwali/.test(document.getElementById("m-list").innerText)); ok("calendar: the address forgets the month", page.url().endsWith("#2027-10"));
    await page.goBack(); await page.waitForFunction(() => /September/.test(document.querySelector("h1").innerText));
    await page.click("#town-open"); await page.locator("#town-place").pressSequentially("toronto"); await page.locator("#town-list [role=option]").first().click(); await page.waitForFunction(() => /Toronto/.test(document.getElementById("town-name").innerText)); await page.goto(base + "/calendar#2027-08"); await page.waitForFunction(() => /August/.test(document.querySelector("h1").innerText) && !/Independence/.test(document.getElementById("m-list").innerText));
    await page.click("[data-book=almanac] .make"); await page.waitForSelector("[data-book=almanac] .done:not([hidden])", { timeout: 90_000 });
    const [kept] = await Promise.all([page.waitForEvent("download"), page.click("[data-book=almanac] .keep")]), sheet = await readFile(await kept.path()); ok(`calendar: the PDF is not whole: ${sheet.length} ${kept.suggestedFilename()}`, sheet.subarray(0, 5).toString() === "%PDF-" && sheet.length > 5e5 && /2027 Toronto\.pdf$/.test(kept.suggestedFilename())); await fits(page, "calendar with its PDF");
    ok("calendar: something was fetched from another site", asked.every((u) => u.startsWith(base) || /^(data|blob):/.test(u))); ok("calendar: stray value", !/undefined|NaN|null|\[object/.test(await page.innerText("#main")));
  }),
  person("calendar in four scripts", desk, async (page) => {
    for (const l of ["ta", "bn", "ur", "sat"]) { await page.goto(`${base}/${l}/calendar`); await page.click("[data-book=almanac] .make"); await page.waitForSelector("[data-book=almanac] .done:not([hidden])", { timeout: 90_000 }); ok(`${l}/calendar: stray value`, !/undefined|NaN|null|\[object/.test(await page.innerText("#main"))); await fits(page, `${l}/calendar`); }
    await page.click("[data-book=tables] .make"); await page.waitForSelector("[data-book=tables] .done:not([hidden])", { timeout: 90_000 }); const [kept] = await Promise.all([page.waitForEvent("download"), page.click("[data-book=tables] .keep")]), sheet = await readFile(await kept.path()); ok(`tables: the PDF is not whole: ${sheet.length}`, sheet.subarray(0, 5).toString() === "%PDF-" && sheet.length > 5e5);
    await shot(page, "calendar-desk");
  }),
  person("festivals", phone, async (page, asked) => {
    await page.clock.setFixedTime(new Date("2027-01-01T07:00:00Z")); await page.goto(base + "/festivals"); await fits(page, "festivals"); await shot(page, "festivals-phone");
    const on = async (name) => page.locator(".feasts li", { has: page.locator(`.nm:text-is("${name}")`) }).first().innerText();
    // As reprints of the central government's list for 2027 have them. Janmashtami is left out: the list names the Vaishnava day, which ours gives as the second date.
    for (const [name, day] of [["Maha Shivaratri", 6], ["Holi", 23], ["Diwali", 29]]) ok(`festivals: ${name} 2027 is not on the ${day}th: ${(await on(name)).split("\n")[0]}`, (await on(name)).startsWith(String(day)));
    await page.selectOption("#state", "KL"); await page.waitForFunction(() => /Onam/.test(document.getElementById("l-list").innerText) && !/Lohri/.test(document.getElementById("l-list").innerText));
    await page.click("#year-next"); await page.waitForFunction(() => document.getElementById("l-year").textContent === "2028" && /Onam/.test(document.getElementById("l-list").innerText));
    await page.goto(base + "/festivals/diwali"); ok("diwali: no day, picture or rule", /29 October 2027/.test(await page.innerText("#f-head")) && (await page.locator("#f-strip svg .hour-box.on").count()) === 1 && /The rule/.test(await page.innerText("#f-why"))); await fits(page, "diwali"); await shot(page, "diwali-phone");
    await page.click("#town-open"); await page.locator("#town-place").pressSequentially("toronto"); await page.locator("#town-list [role=option]").first().click(); await page.waitForFunction(() => /In Toronto/.test(document.getElementById("f-why").innerText)); ok("diwali: Toronto has no day of its own", /(28|29) October 2027/.test(await page.innerText("#f-head"))); ok("festivals: stray value", !/undefined|NaN|null|\[object/.test(await page.innerText("#main")));
    for (const id of ["ekadashi", "purnima", "durga-puja-navami", "pausha-putrada-ekadashi", "kojagari-lakshmi-puja"]) { await page.goto(`${base}/festivals/${id}`); await fits(page, id); }
    await page.goto(base + "/te/festivals/diwali"); await page.click("#town-open"); await page.locator("#town-place").pressSequentially("విజయవాడ"); await page.locator("#town-list [role=option]").first().click(); await page.waitForFunction(() => document.getElementById("town-name").innerText === "విజయవాడ"); await page.goto(base + "/te"); await page.waitForFunction(() => document.getElementById("town-name").innerText === "విజయవాడ");
    ok("festivals: something was fetched from another site", asked.every((u) => u.startsWith(base) || /^(data|blob):/.test(u)));
  }),
  person("good-hour", phone, async (page, asked) => {
    await page.goto(base + "/good-hour"); ok("good-hour: 111 kinds of work", (await page.locator("#works li").count()) === 111); await page.fill("#pick", "door"); ok("good-hour: a search finds the door", (await page.locator("#works li:visible").count()) === 2); await fits(page, "good-hour");
    await page.click("text=Hang the doors"); await page.locator("#h-list .date").first().waitFor({ timeout: 30_000 }); await page.locator("#h-list summary").first().click(); ok("good-hour: each hour gives its reasons", /Kalaprakashika|For it/.test(await page.textContent("#h-list details[open]")));
    await page.click("#h-check button"); await page.locator("#h-said .said").waitFor(); await fits(page, "good-hour act"); ok("good-hour: something was fetched from another site", asked.every((u) => u.startsWith(base) || /^(data|blob):/.test(u))); await shot(page, "good-hour");
  }),
  person("on-your-site", desk, async (page) => {
    await page.goto(base + "/on-your-site"); await page.selectOption("#lang", "ta"); await page.fill("#box-place", ""); await page.locator("#box-place").pressSequentially("madurai"); await page.locator("#box-list [role=option]").first().waitFor(); await page.keyboard.press("ArrowDown"); await page.keyboard.press("Enter");
    await page.waitForFunction(() => /embed\/ta\?place=Madurai&amp;lat=9\.9/.test(document.getElementById("code").value)); ok("on-your-site: the box shows the town", await page.frameLocator("#try").locator("#d-town").innerText().then((t) => /Madurai|மதுரை/.test(t)));
    // Another site, at another address, that holds the box and loads the engine.
    const paste = await page.inputValue("#code"), far = createServer((q, r) => { r.writeHead(200, { "content-type": "text/html" }); r.end(`<!doctype html><title>x</title>${paste}<p id="out"></p><script type="module">import { open, everything } from "${base}/v1/astroganit.js"; const r = await everything(open(), { year: 1990, month: 4, day: 14, hour: 6, minute: 25, lat: 18.52, lon: 73.86, zone: "Asia/Kolkata" }, { only: ["chart", "books"] }); document.getElementById("out").textContent = r.chart.ascSign + " " + r.books.length;</script>`); });
    await new Promise((y) => far.listen(0, "localhost", y)); await page.goto(`http://localhost:${far.address().port}/`);
    await page.frameLocator("iframe").locator("#d-wheel svg").waitFor(); await page.waitForFunction(() => document.getElementById("out").textContent, null, { timeout: 30_000 }); ok("on-your-site: the engine answers on another site", /^0 \d{3,}$/.test(await page.textContent("#out"))); far.close();
  }),
  person("framed", desk, async (page) => { ok("no other page may be framed", (await page.goto(base + "/")).headers()["x-frame-options"] === "DENY"); ok("the box may be framed", !(await page.goto(base + "/embed/hi")).headers()["x-frame-options"]); }),
  person("year", phone, async (page) => { await page.goto(base + "/year"); await fits(page, "year"); ok("year: names its king", /king/i.test(await page.textContent("main"))); }),
  person("library", phone, async (page) => { await page.goto(base + "/library"); await fits(page, "library"); const n = await page.locator('main a[href^="/library/"]').count(); ok(`library: only ${n} books`, n >= 12); await page.locator('main a[href^="/library/"]').first().click(); await page.waitForLoadState(); await fits(page, "library book"); }),
  person("report", desk, async (page, asked) => {
    await page.goto(base + "/report"); await birth(page, "me", A); await page.check("[name=size][value=short]"); await page.click("button[type=submit]"); await page.locator("#done").waitFor({ timeout: 90_000 });
    ok("report: fewer than ten pages", +(await page.getAttribute("#done", "data-pages")) >= 10); ok("report: something was fetched from another site", asked.every((u) => u.startsWith(base) || /^(data|blob):/.test(u)));
  }),
  // The sheet designer: the page is drawn, a box moves by the keys and comes back with Undo, a box is added, and the paper has the page.
  person("sheet", desk, async (page, asked) => {
    await page.goto(base + "/sheet#d=1985-08-15&t=06:45&p=Varanasi&la=25.317&lo=83.01&z=Asia/Kolkata"); await page.waitForSelector("#stage[data-ready]", { timeout: 60_000 }); await fits(page, "sheet");
    const at = () => page.locator(".box").nth(3).getAttribute("aria-label"), had = await at(), drawn = () => page.evaluate(() => +document.querySelector("#stage").dataset.ready), n = await drawn(); await page.locator(".box").nth(3).focus(); await page.keyboard.press("ArrowDown"); ok("sheet: a box moves by the keys", (await at()) !== had); await page.click("#undo"); ok("sheet: Undo puts it back", (await at()) === had);
    await page.click('#shelf [data-add="sarva"]'); await page.waitForFunction((n) => +document.querySelector("#stage").dataset.ready > n + 1, n, { timeout: 20_000 }); ok("sheet: nothing is said to be wrong", !/could not|did not|Error/i.test(await page.innerText("#said")));
    await page.click("#make"); await page.waitForSelector("#done:not([hidden])", { timeout: 30_000 }); ok("sheet: nothing leaves the device", asked.every((u) => u.startsWith(base) || /^(data|blob):/.test(u)));
  }),
  // Two people from the match page stand side by side on one page, each box saying whose it is.
  person("sheet for two", phone, async (page) => {
    await page.addInitScript(() => { localStorage.setItem("ag.a", "d=1985-07-21&t=14:20&p=Mumbai&la=19.07&lo=72.88&z=Asia/Kolkata"); localStorage.setItem("ag.b", "d=1990-01-01&t=06:30&p=New+Delhi&la=28.61&lo=77.2&z=Asia/Kolkata"); });
    await page.goto(base + "/sheet#two"); await page.waitForSelector("#stage[data-ready]", { timeout: 60_000 }); ok("sheet for two: begins as a match", (await page.inputValue("#begin")) === "match" && (await page.inputValue("#mate")) === "1"); await page.locator("#over .box").nth(1).click(); ok("sheet for two: a box says whose it is", (await page.locator("#of option").count()) === 2); await fits(page, "sheet for two");
  }),
  person("engine", desk, async (page) => { await page.goto(base + "/engine"); await birth(page, "me", A); await page.click("button[type=submit]"); await page.waitForFunction(() => document.querySelector("main").innerText.length > 2000, null, { timeout: 40_000 }); await fits(page, "engine"); }),
  person("workbench", desk, async (page) => { await page.goto(base + "/workbench#d=1985-08-15&t=06:45&p=Varanasi&la=25.317&lo=83.01&z=Asia/Kolkata"); await page.locator(".pane svg, main svg").first().waitFor({ timeout: 30_000 }); await page.waitForTimeout(1500); await fits(page, "workbench"); }),
  // The old sayings against real lives: the question on the page is answered, a changed question is answered anew, and the count of sayings that stood out is given.
  person("evidence", phone, async (page) => {
    await page.goto(base + "/astrologers"); await page.waitForSelector("#look[data-ready]", { timeout: 60_000 }); const first = await page.evaluate(() => document.getElementById("look").toDataURL().length); await page.fill("#h-name", "Acharya Devdatt Joshi"); await page.check("[name=ground][value=patta]", { force: true }); await page.waitForFunction((n) => document.getElementById("look").dataset.ready > "1" && document.getElementById("look").toDataURL().length !== n, first, { timeout: 60_000 });
    await page.goto(base + "/report"); ok("astrologers: the letterhead is taken up by the report", (await page.innerText("#headed")).includes("Acharya Devdatt Joshi")); await page.evaluate(() => localStorage.removeItem("ag.letterhead"));
    await page.goto(base + "/evidence"); await page.waitForSelector("#answer .verdict"); const one = await page.innerText("#answer"); ok("evidence: the first question is answered", /Of [\d,]+ army officers/.test(one));
    await page.selectOption("#group", "poet").catch(() => page.selectOption("#group", "writer")); await page.waitForFunction((t) => document.getElementById("answer").innerText !== t && document.querySelector("#answer .verdict"), one); ok("evidence: another calling gives another answer", !/army officers/.test(await page.innerText("#answer")));
    ok("evidence: says what luck alone would give", /luck alone gives about \d/.test(await page.innerText("#sayings"))); await fits(page, "evidence");
  }),
  // What was opened once opens again with the internet gone, and works out a new answer; what was not says so.
  person("away", phone, async (page) => {
    await page.goto(base + "/kundli"); await page.waitForFunction(async () => (await caches.keys()).length && (await (await caches.open("kept-1")).match("/offline")), null, { timeout: 12000 });
    await page.goto(base + "/hi"); await page.waitForTimeout(1500); await page.goto(base + "/kundli"); await page.waitForTimeout(1500);
    await page.context().setOffline(true);
    await page.goto(base + "/hi"); ok("offline, today's page in Hindi still opens", await page.locator("#d-head h1").count() === 1);
    await page.goto(base + "/kundli#d=1990-04-14&t=06%3A25&p=Pune%2C+Maharashtra%2C+India&lat=18.5196&lon=73.8554&z=Asia%2FKolkata"); await page.waitForTimeout(1500); ok("offline, a chart is still worked out", await page.locator("svg.kundli, .kundli svg").count() > 0);
    await page.goto(base + "/dosha"); await page.waitForTimeout(600); ok("offline, a page never opened says so and lists the rest", /No internet/.test(await page.locator("h1").textContent()) && await page.locator("#here a").count() >= 2);
    await page.context().setOffline(false);
  }, /ERR_INTERNET_DISCONNECTED|Failed to load resource/),
  person("book", phone, async (page) => {
    // The front page shows real pages of the report and offers a whole one.
    await page.goto(base + "/"); const strip = page.locator(".book ul"); await strip.scrollIntoViewIfNeeded(); await strip.evaluate((e) => e.querySelectorAll("img").forEach((i) => (i.loading = "eager"))); await page.waitForFunction(() => [...document.querySelectorAll(".book img")].every((i) => i.complete && i.naturalWidth), null, { timeout: 15_000 });
    const pdf = await page.evaluate(async () => { const r = await fetch(document.querySelector('.book a[href$=".pdf"]').getAttribute("href")), b = new Uint8Array(await r.arrayBuffer()); return [r.ok, b.length, String.fromCharCode(...b.slice(0, 4))]; }); ok(`sample report: ${pdf}`, pdf[0] && pdf[1] > 1e6 && pdf[2] === "%PDF"); ok("rooms on the front page", (await page.locator(".rooms a").count()) === 9); await fits(page, "front page");
  }),
  // Every pane of the workbench, on a desk and on a phone: nothing may stick out of its box or lie over its neighbour.
  ...[["bench-desk", desk], ["bench-phone", phone]].map(([name, screen]) => person(name, screen, async (page) => {
    const ids = [...(await readFile(new URL("../apps/web/src/bench/views/index.ts", import.meta.url), "utf8")).matchAll(/^  ([a-z]+): v\(/gm)].map((m) => m[1]), found = [];
    ok("workbench: panes not found", ids.length > 30); await page.goto(base + "/workbench");
    await page.evaluate((l) => localStorage.setItem("ag.bench", JSON.stringify({ open: "a1", board: "x0", births: [{ id: "a1", name: "Meera Joshi", h: "d=1990-04-14&t=06%3A25&p=Pune%2C+Maharashtra%2C+India&la=18.51957&lo=73.85535&z=Asia%2FKolkata" }, { id: "b2", name: "Arjun Nair", h: "d=1988-11-02&t=14%3A10&p=Kochi&la=9.93988&lo=76.26022&z=Asia%2FKolkata" }], boards: l.map((id, i) => ({ id: "x" + i, name: id, panes: [{ view: id, o: {}, wide: 2 }] })) })), ids); await page.reload();
    for (let i = 0; i < ids.length; i++) {
      await page.click(`[data-board=x${i}]`); await page.waitForFunction(() => document.querySelector(".pane .body")?.children.length && !document.querySelector(".pane .wait"), null, { timeout: 40_000 }).catch(() => found.push(`${ids[i]} did not open`)); await page.waitForTimeout(200);
      for (const m of await page.evaluate(SPILL)) found.push(`${ids[i]}: ${m}`);
      if (/undefined|NaN|\[object/.test(await page.innerText(".pane .body"))) found.push(`${ids[i]}: stray value`);
    }
    ok(`${name}: ${found.slice(0, 6).join("; ")}`, !found.length);
  })),
  (async () => {
    // Every link on every built page, read from disk: a link must lead to a page that exists.
    const files = (await readdir(root, { recursive: true })).filter((f) => f.endsWith(".html")), have = new Set(files.map((f) => "/" + f.replace(/(^|\/)index\.html$|\.html$/, ""))), broken = new Map();
    for (const f of files) for (const [, h] of (await readFile(join(root, f), "utf8")).matchAll(/<a [^>]*href="(\/[^"#?]*)/g)) if (!extname(h) && !have.has(decodeURI(h)) && !moved[h]) broken.set(h, f);
    ok(`broken links: ${[...broken].slice(0, 8).map(([h, f]) => `${h} on ${f}`).join(", ")}`, !broken.size); ok(`only ${files.length} pages`, files.length > 1500);
  })(),
]);
// Once the rest is quiet, for it measures time. On a slow line nothing jumps as the type arrives, and a page fetches no script's type but its own. A fresh visitor each time: the browser itself fetches ahead what it saw on the last page.
await Promise.all(["/", "/hi", "/ta", "/ml", "/bn", "/ur", "/workbench", "/report"].map((to) => person("steady" + to, phone, async (page) => {
  const line = await page.context().newCDPSession(page), type = new Set(); await line.send("Network.enable"); await line.send("Network.emulateNetworkConditions", { offline: false, latency: 200, downloadThroughput: 4e5, uploadThroughput: 1e5 }); page.on("request", (r) => { if (/woff2/.test(r.url()) && !/latin-ext/.test(r.url())) type.add(r.url().split("/").pop().split(".")[0]); });
  await page.addInitScript(() => { window.jumped = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.jumped += e.value; }).observe({ type: "layout-shift", buffered: true }); });
  await page.goto(base + to, { waitUntil: "load" }); await page.waitForTimeout(2500); const j = await page.evaluate(() => window.jumped); ok(`${to}: the page jumps by ${j.toFixed(2)}`, j < 0.05); ok(`${to}: fetches the type ${[...type].join(", ")}`, type.size <= 2);
})));
await browser.close(); server.close();
if (bad.length) { console.log(bad.join("\n")); process.exit(1); }
console.log("pages ok");
