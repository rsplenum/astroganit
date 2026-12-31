// Drives the built site in a real browser, at phone and desktop widths. Prints only what failed.
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";

const root = new URL("../apps/web/dist/", import.meta.url).pathname, shots = process.env.SHOTS;
const type = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".bin": "application/octet-stream", ".woff2": "font/woff2", ".woff": "font/woff" };
const server = createServer(async (q, r) => {
  const p = decodeURIComponent(new URL(q.url, "http://x").pathname);
  for (const f of [p, join(p, "index.html"), p + ".html"]) {
    if (!extname(f)) continue;
    try { const b = await readFile(join(root, f)); r.writeHead(200, { "content-type": type[extname(f)] ?? "text/plain" }); return r.end(b); } catch {}
  }
  r.writeHead(404, { "content-type": "text/html" }); r.end(await readFile(join(root, "404.html")));
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const base = `http://127.0.0.1:${server.address().port}`;

const req = createRequire(import.meta.url);
let playwright;
try { playwright = req("playwright"); } catch { playwright = req(join(execSync("npm root -g").toString().trim(), "playwright")); }
const browser = await playwright.chromium.launch(), bad = [];
const ok = (name, value) => { if (!value) bad.push(name); };

async function person(name, options, run) {
  const ctx = await browser.newContext(options), page = await ctx.newPage(), asked = [];
  page.on("pageerror", (e) => bad.push(`${name}: script error: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error") bad.push(`${name}: console: ${m.text()}`); });
  page.on("request", (r) => asked.push(r.url()));
  try { await run(page, asked); } catch (e) { bad.push(`${name}: ${e.message.split("\n").slice(0, 3).join(" ")}`); if (shots) await page.screenshot({ path: `${shots}/fail-${name}.png` }); }
  await ctx.close();
}
const fits = async (page, name) => ok(`${name}: scrolls sideways at ${page.viewportSize().width}`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
const shot = async (page, name) => { if (shots) await page.screenshot({ path: `${shots}/${name}.png`, fullPage: true }); };
async function birth(page, id, b) {
  await page.fill(`#${id}-day`, b.d); await page.selectOption(`#${id}-month`, b.m); await page.fill(`#${id}-year`, b.y);
  if (b.t) await page.fill(`#${id}-time`, b.t); else await page.check(`#${id}-unknown`);
  await page.locator(`#${id}-place`).pressSequentially(b.p); await page.locator(`#${id}-list [role=option]`).first().waitFor(); await page.keyboard.press("ArrowDown"); await page.keyboard.press("Enter");
  await page.waitForFunction((i) => document.getElementById(i).value.includes(","), `${id}-place`);
}
const A = { d: "15", m: "8", y: "1985", t: "06:45", p: "varana" }, B = { d: "2", m: "11", y: "1988", t: "21:10", p: "new york" };
const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: "reduce" }, desk = { viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" };

await Promise.all([
  person("reading-phone", { ...phone, permissions: [] }, async (page, asked) => {
    await page.goto(base); await page.waitForSelector("#now svg"); await fits(page, "home"); await shot(page, "home-phone");
    ok("home: more than the date, time and place are asked", (await page.locator("form input, form select").count()) === 6);
    await page.click("form button[type=submit]"); ok("empty form gives no message", (await page.textContent("#me-error")).length > 5);
    await birth(page, "me", A); await page.click("form button[type=submit]"); await page.waitForSelector("#out h1");
    const text = await page.innerText("#out"); await fits(page, "reading"); await shot(page, "reading-phone");
    ok("reading: ascendant or Moon wrong for the known birth", /Cancer|Leo/.test(await page.innerText("#out h1")));
    ok("reading: eight life areas", (await page.locator("[data-area]").count()) === 8);
    ok("reading: current period marked", (await page.locator("[data-now]").count()) === 1);
    ok("reading: stray value on the page", !/undefined|NaN|null|\[object/.test(text));
    ok("reading: speaks of death or disease", !/\b(death|die|disease|cancerous|divorce|suicide)\b/i.test(text));
    await page.locator("#main-chart .cell").nth(6).click(); ok("tapping a house says nothing", /House 7/.test(await page.innerText("#house")));
    const before = await page.innerHTML("#varga-chart"); await page.selectOption("#varga", "10"); ok("divisional chart does not change", before !== (await page.innerHTML("#varga-chart")));
    const lahiri = await page.innerText("#sure"); await page.selectOption("#ayan", "raman"); await page.waitForFunction((x) => document.getElementById("sure").innerText !== x, lahiri);
    await page.locator("details.row").evaluateAll((all) => all.forEach((d) => (d.open = true))); await fits(page, "reading, all open"); await shot(page, "reading-phone-open");
    const small = await page.evaluate(() => [...document.querySelectorAll("input,select")].filter((x) => parseFloat(getComputedStyle(x).fontSize) < 16).length); ok("an input is under 16px", small === 0);
    ok(`birth details left the device: ${asked.find((u) => /1985|Varanasi/i.test(u))}`, !asked.some((u) => /1985|Varanasi/i.test(u.split("#")[0])));
    ok("something was fetched from another site", asked.every((u) => u.startsWith(base) || u.startsWith("data:")));
  }),
  person("reading-desk-dark", { ...desk, colorScheme: "dark" }, async (page) => {
    await page.goto(base); await page.waitForSelector("#now svg"); await shot(page, "home-desk-dark");
    await birth(page, "me", B); await page.click("form button[type=submit]"); await page.waitForSelector("#out h1"); await fits(page, "reading desk"); await shot(page, "reading-desk-dark");
    await page.click("[data-style=south]"); ok("south style not drawn", (await page.locator("#main-chart rect.cell").count()) === 12); await page.reload(); await page.waitForSelector("#out h1"); ok("chart style forgotten", (await page.locator("#main-chart rect.cell").count()) === 12);
    await page.locator("#main-chart").screenshot(shots ? { path: `${shots}/south.png` } : {});
  }),
  person("unknown-time", desk, async (page) => {
    await page.goto(base + "/kundli"); await birth(page, "me", { ...A, t: "" }); await page.click("form button[type=submit]"); await page.waitForSelector("#out h1");
    const text = await page.innerText("#out"); ok("no-time reading: does not say so", /Without a birth time/.test(text)); ok("no-time reading: names a rising sign", !/is rising|Ascendant\b.*\d°/i.test(text)); await shot(page, "unknown-desk");
  }),
  person("match", phone, async (page) => {
    await page.goto(base + "/match"); await birth(page, "a", A); await birth(page, "b", B); await page.click("#pair button.btn"); await page.waitForSelector("[data-testid=total]"); await fits(page, "match"); await shot(page, "match-phone");
    const got = await page.locator("#result h3 + p").allInnerTexts(), sum = got.map((x) => parseFloat(x)).reduce((x, y) => x + y, 0); ok("match: eight tests", got.length === 8); ok("match: total is not the sum", sum === parseFloat(await page.innerText("[data-testid=total]")));
  }),
  person("panchang", phone, async (page) => {
    await page.goto(base + "/panchang"); await page.waitForSelector("#day h2"); await fits(page, "panchang"); await shot(page, "panchang-phone");
    await page.fill("#p-date", "2026-11-08"); await page.waitForFunction(() => /Amavasya/.test(document.getElementById("day").innerText));
    ok("panchang: 16 choghadiya and 24 hora", (await page.locator("#day li").count()) >= 40);
    await page.fill("#p-place", ""); await page.locator("#p-place").pressSequentially("toronto"); await page.locator("#p-list [role=option]").first().click(); await page.waitForFunction(() => /Toronto/.test(document.getElementById("p-place").value));
  }),
  person("muhurta", phone, async (page) => {
    await page.goto(base + "/muhurta"); await page.waitForSelector("[data-testid=first] h2"); await fits(page, "muhurta"); ok("muhurta: more than purpose and town asked", (await page.locator("#ask input, #ask select").count()) === 2);
    await page.selectOption("#purpose", "marriage"); await page.waitForFunction(() => /right sign rising/.test(document.getElementById("days").innerText)); await page.locator("#days details").evaluateAll((all) => all.forEach((d) => (d.open = true))); await fits(page, "muhurta open"); await shot(page, "muhurta-phone");
    ok("muhurta: stray value on the page", !/undefined|NaN|Invalid/.test(await page.innerText("#days")));
    await page.fill("#m-place", ""); await page.locator("#m-place").pressSequentially("tromso"); await page.locator("#m-list [role=option]").first().click(); await page.waitForFunction(() => /Troms/.test(document.getElementById("days").innerText) || /pole/.test(document.getElementById("days").innerText));
  }),
  person("method", { ...desk, colorScheme: "light" }, async (page) => { await page.goto(base + "/method"); await shot(page, "method-desk"); await page.goto(base); await page.waitForSelector("#now svg"); await shot(page, "home-desk"); await page.click("#theme"); await page.click("#theme"); await page.reload(); ok("theme forgotten", /dark/.test(await page.innerText("#theme"))); }),
  person("links", desk, async (page) => {
    const seen = new Set(), todo = ["/"];
    while (todo.length) { const at = todo.pop(); if (seen.has(at)) continue; seen.add(at); const res = await page.request.get(base + at); ok(`broken link ${at}`, res.ok()); for (const [, h] of (await res.text()).matchAll(/href="(\/[^"#]*)/g)) if (!extname(h)) todo.push(h); }
    ok("site has fewer than five pages", seen.size >= 5);
  }),
]);
await browser.close(); server.close();
if (bad.length) { console.log(bad.join("\n")); process.exit(1); }
console.log("pages ok");
