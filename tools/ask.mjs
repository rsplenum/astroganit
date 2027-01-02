// The paid question from end to end, against a stand-in for Razorpay: ask, pay, read the chart, answer by voice, listen, and every way money must go back.
// Run: node tools/ask.mjs   (after the site is built)
import { spawn, execSync } from "node:child_process";
import { createHmac } from "node:crypto";
import http from "node:http";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const web = new URL("../apps/web/", import.meta.url).pathname, dir = mkdtempSync(tmpdir() + "/ask-"), PORT = 8788, base = `http://localhost:${PORT}`;
const KEY = { RAZORPAY_KEY_ID: "rzp_test_standin", RAZORPAY_KEY_SECRET: "secret-of-the-key", RAZORPAY_WEBHOOK_SECRET: "secret-of-the-hook", DESK_KEY: "a-long-key-for-the-desk-only", PERSON_SALT: "salt" };
const sign = (k, s) => createHmac("sha256", k).update(s).digest("hex"), bad = [], ok = (what, yes) => { if (!yes) bad.push(what); };
const calls = []; let n = 0, down = false, caller = 0;
const razor = http.createServer((q, r) => { let b = ""; q.on("data", (d) => (b += d)).on("end", () => { const j = JSON.parse(b || "{}"); calls.push({ path: q.url, body: j, key: q.headers["x-refund-idempotency"], auth: q.headers.authorization }); if (down) { r.writeHead(500); return r.end("{}"); } r.writeHead(200, { "content-type": "application/json" }); r.end(JSON.stringify(q.url === "/v1/orders" ? { id: "order_" + ++n } : q.url.endsWith("/payments") ? { items: [{ id: "pay_quiet", status: "captured", created_at: Math.floor(Date.now() / 1000) - 3600 }] } : { id: "rfnd_" + ++n })); }); }).listen(0);
await new Promise((d) => razor.once("listening", d));
const vars = Object.entries({ ...KEY, RAZORPAY_API: `http://127.0.0.1:${razor.address().port}` }).flatMap(([k, v]) => ["--var", `${k}:${v}`]), env = { ...process.env, WRANGLER_SEND_METRICS: "false", CI: "1" };
execSync(`npx wrangler d1 migrations apply astroganit -c wrangler.paid.jsonc --local --persist-to ${dir}`, { cwd: web, env, stdio: "pipe" });
const sql = (s) => JSON.parse(execSync(`npx wrangler d1 execute astroganit -c wrangler.paid.jsonc --local --json --persist-to ${dir} --command "${s}"`, { cwd: web, env, stdio: ["pipe", "pipe", "pipe"] }).toString())[0].results;
const dev = spawn("npx", ["wrangler", "dev", "-c", "wrangler.paid.jsonc", "--port", PORT, "--persist-to", dir, "--test-scheduled", ...vars], { cwd: web, env, detached: true }); let log = ""; dev.stdout.on("data", (d) => (log += d)); dev.stderr.on("data", (d) => (log += d));
const stop = () => { try { process.kill(-dev.pid); } catch {} razor.close(); rmSync(dir, { recursive: true, force: true }); };
try {
  for (let i = 0; i < 80; i++) { try { if ((await fetch(base + "/api/open")).ok) break; } catch {} await new Promise((d) => setTimeout(d, 500)); }
  ok("the desk and payment are open", (await (await fetch(base + "/api/open")).json()).open);
  const post = async (path, body, more = {}) => { const r = await fetch(base + path, { method: "POST", headers: { origin: base, "content-type": "application/json", "cf-connecting-ip": `10.0.0.${++caller % 250}`, ...more }, body: typeof body === "string" ? body : JSON.stringify(body) }); return { code: r.status, body: await r.json().catch(() => ({})), head: r.headers }; };
  const birth = (d, t = "10:30") => `d=${d}&t=${t}&p=Pune&la=18.52&lo=73.855&z=Asia%2FKolkata`;

  // 1. In a browser, as the asker and then as the jyotishi.
  const b = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] }), asker = await b.newContext({ viewport: { width: 390, height: 844 } }), p = await asker.newPage(), errors = [];
  for (const q of [p]) { q.on("pageerror", (e) => errors.push(e.message)); q.on("console", (m) => m.type() === "error" && errors.push(m.text())); }
  await asker.route("https://checkout.razorpay.com/**", (r) => r.fulfill({ contentType: "text/javascript", body: `window.Razorpay = class { constructor(o) { this.o = o; } open() { window.__order = this.o; } };` }));
  await p.goto(base + "/ask");
  await p.click("#pay"); ok("an empty form is caught", (await p.textContent("#ask-error")).includes("Choose what"));
  await p.selectOption("#topic", "work"); await p.fill("#question", "Will I find steadier work in the next two years? <b>x</b>");
  await p.fill("#me-day", "15"); await p.selectOption("#me-month", "8"); await p.fill("#me-year", "1990"); await p.fill("#me-time", "10:30"); await p.fill("#me-place", "Pune"); await p.click("#me-list [role=option]"); await p.click("#pay");
  await p.waitForFunction(() => window.__order, null, { timeout: 10_000 });
  const o = await p.evaluate(() => ({ id: window.__order.order_id, amount: window.__order.amount }));
  ok("the order takes the money by itself", calls[0].body.payment?.capture === "automatic");
  ok("the sum is ours, in paise", o.amount === 4900 && calls[0].body.amount === 4900);
  ok("Razorpay is told nothing of the question or the birth", !/1990|steadier|Pune/.test(JSON.stringify(calls)));
  await p.evaluate(({ id, s }) => window.__order.handler({ razorpay_payment_id: "pay_1", razorpay_signature: s }), { id: o.id, s: sign(KEY.RAZORPAY_KEY_SECRET, `${o.id}|pay_1`) });
  await p.waitForURL("**/answer#*"); await p.waitForSelector("text=He has your question");
  const link = p.url(), token = link.split("#")[1];
  ok("the secret is not in the database", !JSON.stringify(sql("SELECT * FROM questions")).includes(token));
  const room = await b.newContext({ viewport: { width: 1280, height: 900 }, permissions: ["microphone"] }), d = await room.newPage(); d.on("pageerror", (e) => errors.push(e.message)); d.on("console", (m) => m.type() === "error" && !/401|403/.test(m.text()) && errors.push("desk: " + m.text()));
  await d.goto(base + "/desk"); await d.fill("#key", "wrong key wrong key wrong"); await d.click("#login .btn"); await d.waitForFunction(() => document.getElementById("login-error").textContent);
  await d.fill("#key", KEY.DESK_KEY); await d.click("#login .btn"); await d.waitForSelector(".ask-row");
  ok("a question is shown as text, never run as HTML", (await d.textContent(".ask-row b")).includes("<b>x</b>"));
  await d.click(".ask-row"); await d.waitForSelector("#rec"); const sheet = await d.textContent("#work");
  for (const t of ["Virgo rising", "Rohini", "Work and standing", "Period running", "Sky now"]) ok(`the case sheet has ${t}`, sheet.includes(t));
  if (process.env.SHOT) await d.screenshot({ path: process.env.SHOT + "/desk.png", fullPage: true });
  await d.click("#rec"); await d.waitForTimeout(2500); await d.click("#rec"); await d.waitForSelector("#heard:not([hidden])"); await d.fill("#text", "Yes, steadier from next year.\nKeep at it."); await d.click("#send"); await d.waitForSelector("text=Nothing is waiting");
  await p.goto(base + "/answer"); await p.click("main a[href^='#']"); await p.waitForSelector("#voice"); await p.waitForFunction(() => document.getElementById("voice").src.startsWith("blob:"));
  const length = await p.evaluate(() => new Promise((done) => { const a = document.getElementById("voice"); a.preload = "auto"; a.onplaying = () => done("plays"); a.onerror = () => done("error " + a.error?.message); a.muted = true; a.play().catch((e) => done(e.message)); setTimeout(() => done("silent"), 5000); }));
  ok(`the voice plays (${length})`, length === "plays"); ok("both lines of the answer", (await p.textContent("#answer")).includes("Keep at it."));
  await p.click("[data-helped='1']"); await p.waitForSelector("text=Thank you"); if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT + "/answer.png", fullPage: true });
  ok("no error in either browser: " + errors.join(" / "), !errors.length); await b.close();

  // 2. What must be refused.
  const ask = (x, more) => post("/api/ask", { topic: "work", question: "Will this be a good year for me?", birth: birth(x) }, more);
  const pay = async (r, id) => { const order = sql("SELECT order_id FROM questions ORDER BY created DESC LIMIT 1")[0].order_id; const raw = JSON.stringify({ event: "order.paid", payload: { payment: { entity: { id, amount: 4900 } }, order: { entity: { id: order, notes: { site: "astroganit" } } } } }); return post("/api/razorpay", raw, { "x-razorpay-signature": sign(KEY.RAZORPAY_WEBHOOK_SECRET, raw) }); };
  ok("another site cannot post here", (await ask("1991-01-01", { origin: "https://elsewhere.example" })).code === 403);
  ok("a topic off the list", (await post("/api/ask", { topic: "constructor", question: "Will this be a good year?", birth: birth("1991-01-01") })).code === 400);
  ok("the desk without its key", (await post("/api/desk/list", {})).code === 401);
  ok("a made-up cookie", (await post("/api/desk/list", {}, { cookie: `__Host-desk=${Date.now() + 9e9}.${"0".repeat(64)}` })).code === 401);
  const r1 = await ask("1992-02-02"); ok("a new question", r1.code === 200);
  ok("a forged payment", (await post("/api/paid", { token: r1.body.token, payment: "pay_x", signature: "0".repeat(64) })).code === 403);
  ok("a question not paid for is not shown", (await post("/api/answer", { token: r1.body.token })).code === 404);
  ok("a forged webhook", (await post("/api/razorpay", "{}", { "x-razorpay-signature": "0".repeat(64) })).code === 403);
  ok("the webhook alone is enough", (await pay(r1, "pay_2")).code === 200 && (await post("/api/answer", { token: r1.body.token })).body.status === "paid");
  const tries = await Promise.all(Array.from({ length: 9 }, () => post("/api/desk/login", { key: "guess" }, { "cf-connecting-ip": "10.9.9.9" }))); ok("guessing the key is slowed", tries.some((x) => x.code === 429) && tries.every((x) => x.code !== 200));
  ok("one question at a time", (await ask("1992-02-02")).body.error === "waiting");

  // 3. Money back: refused, late, Razorpay down and then up, and paid for a question already forgotten.
  const cookie = (await post("/api/desk/login", { key: KEY.DESK_KEY })).head.get("set-cookie").split(";")[0], first = sql("SELECT id FROM questions WHERE status = 'paid'")[0].id;
  ok("refuse", (await post("/api/desk/refuse", { id: first, reason: "health" }, { cookie })).code === 200);
  ok("refused means refunded, in full", calls.at(-1).path === "/v1/payments/pay_2/refund" && calls.at(-1).body.amount === 4900 && calls.at(-1).key === first && (await post("/api/answer", { token: r1.body.token })).body.status === "refunded");
  const f = new FormData(); f.set("id", first); f.set("text", "too late"); ok("no answer after a refund", (await fetch(base + "/api/desk/answer", { method: "POST", headers: { origin: base, cookie }, body: f })).status === 409);
  const r2 = await ask("1993-03-03"); await pay(r2, "pay_3"); sql(`UPDATE questions SET paid_at = ${Date.now() - 49 * 3600e3} WHERE payment_id = 'pay_3'`);
  const hour = () => fetch(base + "/cdn-cgi/handler/scheduled?cron=17+*+*+*+*"), state = async () => (await post("/api/answer", { token: r2.body.token })).body.status;
  down = true; await hour(); ok("Razorpay down: the refund waits", (await state()) === "refunding"); down = false; await hour(); ok("and goes through the next hour", (await state()) === "refunded");
  const keys = calls.filter((x) => x.path === "/v1/payments/pay_3/refund").map((x) => x.key); ok("with the same key, so it can never be paid twice", keys.length === 2 && keys[0] === keys[1]);
  const lost = JSON.stringify({ event: "order.paid", payload: { payment: { entity: { id: "pay_lost", amount: 4900 } }, order: { entity: { id: "order_unknown", notes: { site: "astroganit" } } } } }); await post("/api/razorpay", lost, { "x-razorpay-signature": sign(KEY.RAZORPAY_WEBHOOK_SECRET, lost) }); ok("paid for a forgotten question: money back", calls.at(-1).path.includes("pay_lost"));
  const r3 = await ask("1995-05-05"); sql(`UPDATE questions SET created = ${Date.now() - 3600e3} WHERE status = 'new' AND order_id = (SELECT order_id FROM questions ORDER BY created DESC LIMIT 1)`); await hour(); ok("a payment nobody told us about is found", (await post("/api/answer", { token: r3.body.token })).body.status === "paid");
  for (const k of [4, 5, 6]) { await ask("1994-04-04"); await pay(null, "pay_" + k); sql(`UPDATE questions SET status = 'answered', closed_at = ${Date.now()} WHERE payment_id = 'pay_${k}'`); }
  ok("after three in a month we stop selling", (await ask("1994-04-04")).body.error === "enough");
  sql(`UPDATE questions SET closed_at = ${Date.now() - 181 * 864e5}`); await hour(); ok("old questions are forgotten, with their voices", sql("SELECT (SELECT count(*) FROM questions WHERE status <> 'new') + (SELECT count(*) FROM voices) AS n")[0].n === 0);

  // 4. The astrologer's month: bought in a browser, spent on real reports, and never more than was paid for.
  const b2 = await chromium.launch(), room2 = await b2.newContext({ viewport: { width: 1200, height: 900 } }), g = await room2.newPage(), wrong = []; g.on("pageerror", (e) => wrong.push(e.message)); g.on("console", (m) => m.type() === "error" && wrong.push(m.text().slice(0, 200)));
  await room2.route("https://checkout.razorpay.com/**", (r) => r.fulfill({ contentType: "text/javascript", body: `window.Razorpay = class { constructor(o) { this.o = o; } open() { window.__order = this.o; } };` }));
  await g.goto(base + "/astrologers"); await g.waitForSelector("#look[data-ready]", { timeout: 60_000 }); await g.fill("#h-name", "Acharya Devdatt Joshi"); await g.click("#buy"); await g.waitForFunction(() => window.__order, null, { timeout: 15_000 });
  const mo = await g.evaluate(() => ({ id: window.__order.order_id, amount: window.__order.amount })); ok("a month is 99 rupees", mo.amount === 9900 && calls.at(-1).body.amount === 9900);
  await g.evaluate(({ id, s }) => window.__order.handler({ razorpay_payment_id: "pay_m1", razorpay_signature: s }), { id: mo.id, s: sign(KEY.RAZORPAY_KEY_SECRET, `${mo.id}|pay_m1`) }); await g.waitForFunction(() => /^30 left/.test(document.getElementById("left").textContent));
  const make = async (day) => { await g.goto(base + "/report"); await g.fill("#me-day", day); await g.selectOption("#me-month", "8"); await g.fill("#me-year", "1990"); await g.fill("#me-time", "10:30"); await g.fill("#me-place", "Pune"); await g.click("#me-list [role=option]"); await g.check("[name=size][value=short]"); await g.click("[data-birth=me] button[type=submit]"); await g.locator("#done").waitFor({ timeout: 90_000 }); return sql("SELECT left_ FROM passes WHERE payment_id = 'pay_m1'")[0].left_; };
  ok("a report takes one", (await make("15")) === 29); ok("the same client again takes none", (await make("15")) === 29); ok("another client takes one", (await make("16")) === 28);
  const secret = await g.evaluate(() => JSON.parse(localStorage.getItem("ag.pass"))[0]); ok("the month's secret is not in the database, nor anything of a client", !new RegExp(`${secret}|Devdatt|1990|Pune`).test(JSON.stringify(sql("SELECT * FROM passes"))));
  ok("no error while buying and printing: " + wrong.join(" / "), !wrong.length); await b2.close();
  const m2 = await post("/api/pass/buy", {}), T = m2.body.token; ok("an unpaid month prints nothing", (await post("/api/pass/use", { token: T })).code === 402 && (await post("/api/pass/see", { token: T })).code === 402);
  ok("a forged payment buys nothing", (await post("/api/pass/paid", { token: T, payment: "pay_x", signature: "0".repeat(64) })).code === 403);
  const hook = (id, order) => { const raw = JSON.stringify({ event: "order.paid", payload: { payment: { entity: { id, amount: 9900 } }, order: { entity: { id: order, notes: { site: "astroganit" } } } } }); return post("/api/razorpay", raw, { "x-razorpay-signature": sign(KEY.RAZORPAY_WEBHOOK_SECRET, raw) }); };
  await hook("pay_m2", m2.body.order); const at = calls.length; await post("/api/pass/use", { token: T }); await hook("pay_m2", m2.body.order); ok("told twice, it begins once and nothing is sent back", (await post("/api/pass/see", { token: T })).body.left === 29 && calls.length === at);
  const rush = await Promise.all(Array.from({ length: 40 }, () => post("/api/pass/use", { token: T }))); ok("forty at once take only what is left", rush.filter((x) => x.code === 200).length === 29 && (await post("/api/pass/see", { token: T })).body.left === 0);
  const m3 = await post("/api/pass/buy", {}); await hook("pay_m3", m3.body.order); sql("UPDATE passes SET ends = 1000 WHERE payment_id = 'pay_m3'"); ok("a month that has ended prints nothing", (await post("/api/pass/use", { token: m3.body.token })).code === 402);
} catch (e) { bad.push(e.stack); if (process.env.LOG) console.log(log.slice(-3000)); } finally { stop(); }
if (bad.length) { console.log("Failed:\n" + bad.map((x) => "- " + x).join("\n")); process.exit(1); }
console.log("the paid question and the astrologer's month work from end to end");
