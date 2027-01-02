/** The one part of the site that runs on a server: paid questions, and the astrologer's month. Everything else is files. */
import { HOURS, KEEP_DAYS, MAX_WORDS, PAISE, PASS, PER_MONTH, QUEUE, REFUSALS, TOPICS } from "../src/lib/terms.ts";

interface Env {
  ASSETS: Fetcher; DB: D1Database; ASKING?: RateLimit;
  RAZORPAY_KEY_ID?: string; RAZORPAY_KEY_SECRET?: string; RAZORPAY_WEBHOOK_SECRET?: string; DESK_KEY?: string; PERSON_SALT?: string;
  /** Only for tests: a stand-in for api.razorpay.com. */
  RAZORPAY_API?: string;
}
interface Row { id: string; status: "new" | "paid" | "answered" | "refunding" | "refunded"; created: number; paid_at: number | null; closed_at: number | null; topic: string; question: string; birth: string; order_id: string; payment_id: string | null; paise: number; answer: string | null; refusal: string | null; helped: number | null; voice?: number }
const HOUR = 3600e3, DAY = 24 * HOUR, utf = new TextEncoder();
const json = (body: unknown, status = 200, more: Record<string, string> = {}) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store", "x-content-type-options": "nosniff", ...more } });
const no = (error: string, status = 400) => json({ error }, status);
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const sha = async (s: string) => hex(await crypto.subtle.digest("SHA-256", utf.encode(s)));
const hmac = async (key: string, s: string) => hex(await crypto.subtle.sign("HMAC", await crypto.subtle.importKey("raw", utf.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]), utf.encode(s)));
/** Compares two hashes in the same time whether or not they match. */
const same = (a: string, b: string) => { const x = utf.encode(a), y = utf.encode(b); return x.length === y.length && crypto.subtle.timingSafeEqual(x, y); };
const token = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(18)))).replace(/\+/g, "-").replace(/\//g, "_");
/** The public site has no database until paid questions open. */
const open = (e: Env) => !!(e.DB && e.RAZORPAY_KEY_ID && e.RAZORPAY_KEY_SECRET && e.RAZORPAY_WEBHOOK_SECRET && e.PERSON_SALT && deskOpen(e));
/** The astrologer's month needs no desk, only a till. */
const till = (e: Env) => !!(e.DB && e.RAZORPAY_KEY_ID && e.RAZORPAY_KEY_SECRET && e.RAZORPAY_WEBHOOK_SECRET);
/** A short key could be guessed, so the desk stays shut until a long one is set. */
const deskOpen = (e: Env) => (e.DESK_KEY?.length ?? 0) >= 24;

/** A POST when there is something to send, a GET when not. */
async function razorpay(e: Env, path: string, body?: unknown, more: Record<string, string> = {}): Promise<any> {
  const r = await fetch((e.RAZORPAY_API ?? "https://api.razorpay.com") + path, { method: body ? "POST" : "GET", headers: { authorization: "Basic " + btoa(`${e.RAZORPAY_KEY_ID}:${e.RAZORPAY_KEY_SECRET}`), "content-type": "application/json", ...more }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(15_000) });
  if (!r.ok) throw new Error(`Razorpay ${path} answered ${r.status}`);
  return r.json();
}
/** A birth is three numbers a stranger could not use without the page; only its shape is checked, and the browser works out the rest. */
function readBirth(s: unknown): string | null {
  if (typeof s !== "string" || s.length > 300) return null;
  const q = new URLSearchParams(s), lat = Number(q.get("la") || NaN), lon = Number(q.get("lo") || NaN);
  return /^\d{4}-\d\d-\d\d$/.test(q.get("d") ?? "") && /^(\d\d:\d\d)?$/.test(q.get("t") ?? "x") && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && /^[\w/+-]{2,40}$/.test(q.get("z") ?? "") ? q.toString() : null;
}
const body = async (r: Request): Promise<any> => { try { const t = await r.text(); return t.length < 5000 ? JSON.parse(t) : {}; } catch { return {}; } };
const byToken = async (e: Env, t: unknown) => (typeof t === "string" && t.length === 24 ? e.DB.prepare("SELECT q.*, v.id IS NOT NULL AS voice FROM questions q LEFT JOIN voices v ON v.id = q.id WHERE q.id = ?").bind(await sha(t)).first<Row>() : null);
const paid = (e: Env, order: string, payment: string, now: number) => e.DB.prepare("UPDATE questions SET status = 'paid', payment_id = ?, paid_at = ? WHERE order_id = ? AND status = 'new'").bind(payment, now, order).run();

/** Money back. The state is moved first and only from 'paid', so an answer and a refund can never both happen; Razorpay's own key makes a repeat harmless. */
async function refund(e: Env, id: string, refusal: string | null, now: number): Promise<boolean> {
  const row = await e.DB.prepare("UPDATE questions SET status = 'refunding', refusal = coalesce(refusal, ?) WHERE id = ? AND status IN ('paid', 'refunding') RETURNING *").bind(refusal, id).first<Row>();
  if (!row?.payment_id) return false;
  const done = (refundId: string | null) => e.DB.prepare("UPDATE questions SET status = 'refunded', refund_id = ?, closed_at = ? WHERE id = ? AND status = 'refunding'").bind(refundId, now, id).run();
  try { await done((await razorpay(e, `/v1/payments/${row.payment_id}/refund`, { amount: row.paise, speed: "normal" }, { "X-Refund-Idempotency": row.id })).id ?? null); }
  catch (x) {
    console.error("refund will be tried again", id.slice(0, 8), (x as Error).message);
    // It may have gone back already, by Razorpay itself or by hand from its dashboard.
    try { if ((await razorpay(e, `/v1/payments/${row.payment_id}`)).status === "refunded") await done(null); } catch {}
  }
  return true;
}
async function ask(e: Env, r: Request, now: number) {
  if (!open(e)) return no("closed", 503);
  if (e.ASKING && !(await e.ASKING.limit({ key: r.headers.get("cf-connecting-ip") ?? "?" })).success) return no("slow", 429);
  const q = await body(r), birth = readBirth(q.birth), text = typeof q.question === "string" ? q.question.replace(/\s+/g, " ").trim() : "";
  if (!Object.hasOwn(TOPICS, q.topic ?? "") || !birth || text.length < 10 || text.length > MAX_WORDS) return no("incomplete");
  const b = new URLSearchParams(birth), person = await hmac(e.PERSON_SALT!, ["d", "t", "la", "lo"].map((k) => b.get(k)).join("|"));
  const [mine, all] = await e.DB.batch<{ n: number; waiting: number }>([
    e.DB.prepare("SELECT count(*) AS n, coalesce(sum(status = 'paid'), 0) AS waiting FROM questions WHERE person = ? AND status IN ('paid', 'answered') AND paid_at > ?").bind(person, now - 30 * DAY),
    e.DB.prepare("SELECT count(*) AS n FROM questions WHERE status = 'paid'"),
  ]);
  if (mine.results[0].waiting) return no("waiting", 409);
  if (mine.results[0].n >= PER_MONTH) return no("enough", 409);
  if (all.results[0].n >= QUEUE) return no("full", 409);
  const t = token(), id = await sha(t);
  // Razorpay is told the sum and a number, and nothing about the question or the birth.
  const order = await razorpay(e, "/v1/orders", { amount: PAISE, currency: "INR", receipt: id.slice(0, 32), notes: { site: "astroganit" }, payment: { capture: "automatic", capture_options: { automatic_expiry_period: 12, refund_speed: "normal" } } });
  await e.DB.prepare("INSERT INTO questions (id, status, created, topic, question, birth, person, order_id, paise) VALUES (?, 'new', ?, ?, ?, ?, ?, ?, ?)").bind(id, now, q.topic, text, birth, person, order.id, PAISE).run();
  return json({ token: t, order: order.id, key: e.RAZORPAY_KEY_ID, paise: PAISE });
}
/** Starts his month when the money is in: once, however many times we are told. */
const begin = (e: Env, order: string, payment: string, now: number) => e.DB.prepare("UPDATE passes SET payment_id = ?, paid_at = ?, ends = ?, left_ = ? WHERE order_id = ? AND paid_at IS NULL").bind(payment, now, now + PASS.days * DAY, PASS.reports, order).run();
async function pass(e: Env, r: Request, path: string, now: number) {
  if (!till(e)) return no("closed", 503);
  const q = await body(r);
  if (path === "buy") {
    if (e.ASKING && !(await e.ASKING.limit({ key: "pass" + (r.headers.get("cf-connecting-ip") ?? "?") })).success) return no("slow", 429);
    const t = token(), id = await sha(t);
    const order = await razorpay(e, "/v1/orders", { amount: PASS.paise, currency: "INR", receipt: id.slice(0, 32), notes: { site: "astroganit", what: "letterhead" }, payment: { capture: "automatic", capture_options: { automatic_expiry_period: 12, refund_speed: "normal" } } });
    await e.DB.prepare("INSERT INTO passes (id, created, order_id, paise) VALUES (?, ?, ?, ?)").bind(id, now, order.id, PASS.paise).run();
    return json({ token: t, order: order.id, key: e.RAZORPAY_KEY_ID, paise: PASS.paise });
  }
  if (typeof q.token !== "string" || q.token.length !== 24) return no("unknown", 404);
  const row = await e.DB.prepare("SELECT order_id, left_, ends FROM passes WHERE id = ?").bind(await sha(q.token)).first<{ order_id: string; left_: number; ends: number | null }>();
  if (!row) return no("unknown", 404);
  if (path === "paid") {
    if (typeof q.payment !== "string" || typeof q.signature !== "string" || !same(await hmac(e.RAZORPAY_KEY_SECRET!, `${row.order_id}|${q.payment}`), q.signature)) return no("signature", 403);
    await begin(e, row.order_id, q.payment, now); return json({ ok: true });
  }
  if (path === "see") return row.ends ? json({ left: row.ends > now ? row.left_ : 0, ends: row.ends }) : no("unpaid", 402);
  // One report off the month. The count falls in the same step that checks it, so two at once cannot both take the last.
  if (path === "use") { const u = await e.DB.prepare("UPDATE passes SET left_ = left_ - 1 WHERE order_id = ? AND left_ > 0 AND ends > ? RETURNING left_, ends").bind(row.order_id, now).first<{ left_: number; ends: number }>(); return u ? json({ left: u.left_, ends: u.ends }) : no("used", 402); }
  return no("unknown", 404);
}
async function confirm(e: Env, r: Request, now: number) {
  const q = await body(r), row = await byToken(e, q.token);
  if (!row || !e.RAZORPAY_KEY_SECRET || typeof q.payment !== "string" || typeof q.signature !== "string") return no("unknown", 404);
  if (!same(await hmac(e.RAZORPAY_KEY_SECRET, `${row.order_id}|${q.payment}`), q.signature)) return no("signature", 403);
  await paid(e, row.order_id, q.payment, now);
  return json({ ok: true });
}
async function webhook(e: Env, r: Request, now: number) {
  const raw = await r.text();
  if (!e.RAZORPAY_WEBHOOK_SECRET || !same(await hmac(e.RAZORPAY_WEBHOOK_SECRET, raw), r.headers.get("x-razorpay-signature") ?? "")) return no("signature", 403);
  const m = JSON.parse(raw), payment = m.payload?.payment?.entity, order = m.payload?.order?.entity;
  if (m.event === "order.paid" && payment?.id && order?.id) {
    if ((await begin(e, order.id, payment.id, now)).meta.changes || (await e.DB.prepare("SELECT 1 FROM passes WHERE order_id = ?").bind(order.id).first())) return json({ ok: true });
    const done = await paid(e, order.id, payment.id, now);
    // Paid for a question we no longer hold: the money goes straight back.
    if (!done.meta.changes && order.notes?.site === "astroganit" && !(await e.DB.prepare("SELECT 1 FROM questions WHERE order_id = ?").bind(order.id).first())) await razorpay(e, `/v1/payments/${payment.id}/refund`, { amount: payment.amount, speed: "normal" }, { "X-Refund-Idempotency": "lost-" + payment.id });
  }
  return json({ ok: true });
}
const view = (q: Row) => ({ status: q.status, topic: q.topic, question: q.question, birth: q.birth, answer: q.answer, refusal: q.refusal, voice: !!q.voice, helped: q.helped, due: q.paid_at ? q.paid_at + HOURS * HOUR : null, paise: q.paise });
const sound = async (e: Env, id: string) => { const v = await e.DB.prepare("SELECT type, bytes FROM voices WHERE id = ?").bind(id).first<{ type: string; bytes: ArrayBuffer | number[] }>(); return v ? new Response(new Uint8Array(v.bytes), { headers: { "content-type": v.type, "cache-control": "no-store", "x-content-type-options": "nosniff" } }) : no("unknown", 404); };

const COOKIE = "__Host-desk";
async function atDesk(e: Env, r: Request, now: number): Promise<boolean> {
  const c = new RegExp(`(?:^|; )${COOKIE}=(\\d+)\\.([0-9a-f]{64})`).exec(r.headers.get("cookie") ?? "");
  return deskOpen(e) && !!c && Number(c[1]) > now && same(await hmac(e.DESK_KEY!, "desk|" + c[1]), c[2]);
}
async function desk(e: Env, r: Request, path: string, now: number) {
  if (path === "login") {
    if (e.ASKING && !(await e.ASKING.limit({ key: "desk" + (r.headers.get("cf-connecting-ip") ?? "?") })).success) return no("slow", 429);
    const q = await body(r);
    if (!deskOpen(e) || typeof q.key !== "string" || !same(await sha(q.key), await sha(e.DESK_KEY!))) return no("key", 403);
    const until = now + 30 * DAY;
    return json({ ok: true }, 200, { "set-cookie": `${COOKIE}=${until}.${await hmac(e.DESK_KEY!, "desk|" + until)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${30 * 86400}` });
  }
  if (!(await atDesk(e, r, now))) return no("login", 401);
  if (path === "list") {
    const [waiting, month] = await e.DB.batch<any>([e.DB.prepare("SELECT id, topic, question, birth, paid_at FROM questions WHERE status = 'paid' ORDER BY paid_at LIMIT 60"), e.DB.prepare("SELECT count(*) AS answered, coalesce(sum(helped = 1), 0) AS helped, coalesce(sum(helped = 0), 0) AS not_helped FROM questions WHERE status = 'answered' AND closed_at > ?").bind(now - 30 * DAY)]);
    return json({ waiting: waiting.results.map((q: Row) => ({ ...q, due: q.paid_at! + HOURS * HOUR })), month: month.results[0] });
  }
  if (path === "answer") {
    const f = await r.formData(), id = String(f.get("id")), text = String(f.get("text") ?? "").trim().slice(0, 6000), voice = f.get("voice") as unknown as File | string | null, bytes = voice && typeof voice !== "string" ? await voice.arrayBuffer() : null;
    if (!text && !bytes) return no("empty");
    if (bytes && (bytes.byteLength > 1_800_000 || !/^audio\/(mp4|webm|ogg)/.test((voice as File).type))) return no("voice", 413);
    const own = "SELECT 1 FROM questions WHERE id = ?1 AND status = 'paid'";
    const done = await e.DB.batch([
      ...(bytes ? [e.DB.prepare(`INSERT INTO voices (id, type, bytes) SELECT ?1, ?2, ?3 WHERE EXISTS (${own})`).bind(id, (voice as File).type.split(";")[0], bytes)] : []),
      e.DB.prepare("UPDATE questions SET status = 'answered', answer = ?2, closed_at = ?3 WHERE id = ?1 AND status = 'paid'").bind(id, text || null, now),
    ]);
    return done[done.length - 1].meta.changes ? json({ ok: true }) : no("gone", 409);
  }
  if (path === "refuse") { const q = await body(r); return Object.hasOwn(REFUSALS, q.reason ?? "") && (await refund(e, String(q.id), q.reason, now)) ? json({ ok: true }) : no("gone", 409); }
  return no("unknown", 404);
}

export default {
  async fetch(r, e) {
    const url = new URL(r.url), path = url.pathname, now = Date.now();
    if (!path.startsWith("/api/")) return e.ASSETS.fetch(r);
    try {
      if (path === "/api/open" && r.method === "GET") return json({ open: open(e), till: till(e) });
      if (!e.DB) return no("closed", 503);
      if (path === "/api/razorpay" && r.method === "POST") return await webhook(e, r, now);
      // Every other call comes from our own pages.
      if (r.method !== "POST" || r.headers.get("origin") !== url.origin) return no("origin", 403);
      if (path === "/api/ask") return await ask(e, r, now);
      if (path === "/api/paid") return await confirm(e, r, now);
      if (path.startsWith("/api/pass/")) return await pass(e, r, path.slice(10), now);
      if (path.startsWith("/api/desk/")) return await desk(e, r, path.slice(10), now);
      const q = await body(r), row = await byToken(e, q.token);
      if (!row || row.status === "new") return no("unknown", 404);
      if (path === "/api/answer") return json(view(row));
      if (path === "/api/voice") return await sound(e, row.id);
      if (path === "/api/helped" && row.status === "answered" && typeof q.helped === "boolean") { await e.DB.prepare("UPDATE questions SET helped = ? WHERE id = ?").bind(q.helped ? 1 : 0, row.id).run(); return json({ ok: true }); }
      return no("unknown", 404);
    } catch (x) { console.error(path, (x as Error).message); return no("server", 502); }
  },
  /** Each hour: refund what was not answered in time, retry a refund that failed, and forget what is old. */
  async scheduled(_, e) {
    if (!e.DB) return;
    const now = Date.now(), late = await e.DB.prepare("SELECT id FROM questions WHERE status = 'refunding' OR (status = 'paid' AND paid_at < ?) LIMIT 50").bind(now - HOURS * HOUR).all<{ id: string }>();
    for (const q of late.results) await refund(e, q.id, null, now);
    // A payment whose notice never reached us: ask Razorpay, soon after the order and again a day later.
    const quiet = await e.DB.prepare("SELECT order_id FROM questions WHERE status = 'new' AND (created BETWEEN ? AND ? OR created BETWEEN ? AND ?) LIMIT 40").bind(now - 3 * HOUR, now - HOUR / 3, now - 26 * HOUR, now - 24 * HOUR).all<{ order_id: string }>();
    for (const q of quiet.results) try { const got = (await razorpay(e, `/v1/orders/${q.order_id}/payments`)).items?.find((p: any) => p.status === "captured"); if (got) await paid(e, q.order_id, got.id, got.created_at * 1000); } catch (x) { console.error("could not ask about an order", (x as Error).message); }
    const still = await e.DB.prepare("SELECT order_id FROM passes WHERE paid_at IS NULL AND (created BETWEEN ? AND ? OR created BETWEEN ? AND ?) LIMIT 40").bind(now - 3 * HOUR, now - HOUR / 3, now - 26 * HOUR, now - 24 * HOUR).all<{ order_id: string }>();
    for (const q of still.results) try { const got = (await razorpay(e, `/v1/orders/${q.order_id}/payments`)).items?.find((p: any) => p.status === "captured"); if (got) await begin(e, q.order_id, got.id, now); } catch (x) { console.error("could not ask about an order", (x as Error).message); }
    await e.DB.batch([
      e.DB.prepare("DELETE FROM passes WHERE ends < ? OR (paid_at IS NULL AND created < ?)").bind(now - KEEP_DAYS * DAY, now - 7 * DAY),
      e.DB.prepare("DELETE FROM voices WHERE id IN (SELECT id FROM questions WHERE closed_at < ?)").bind(now - KEEP_DAYS * DAY),
      e.DB.prepare("DELETE FROM questions WHERE closed_at < ? OR (status = 'new' AND created < ?)").bind(now - KEEP_DAYS * DAY, now - 7 * DAY),
    ]);
  },
} satisfies ExportedHandler<Env>;
