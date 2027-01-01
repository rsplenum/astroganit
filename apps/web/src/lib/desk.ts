/** The jyotishi's desk. The engine does the sums and lays out the evidence; the answer is his alone, so nothing here writes one for him. */
import { dms, GRAHA_NAMES, GRAHAS, NAKSHATRAS, read, saturnPhases, sensitivity, makeChart, SIGNS, transits, type Chart, type Graha } from "@astroganit/engine";
import { cast, clock, eph, fromHash, placeName, when, type Birth } from "./birth.ts";
import { kundli, type Style } from "./draw.ts";
import { REFUSALS, TOPICS, type Topic } from "./terms.ts";
import { esc } from "./today.ts";

interface Question { id: string; topic: Topic; question: string; birth: string; paid_at: number; due: number }
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T, LIMIT = 300;
const post = async (path: string, body: unknown) => { const r = await fetch("/api/desk/" + path, { method: "POST", ...(body instanceof FormData ? { body } : { headers: { "content-type": "application/json" }, body: JSON.stringify(body) }) }), j: any = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error ?? "server"), { code: r.status }); return j; };
const month = (ms: number) => new Date(ms).toLocaleDateString("en-GB", { month: "short", year: "numeric" }), n = (g: Graha) => GRAHA_NAMES[g].en;
const left = (due: number) => { const h = Math.floor((due - Date.now()) / 3600e3); return h < 0 ? "Time is over" : h < 1 ? "Less than an hour left" : `${h} hours left`; };

export function start() {
  const login = $<HTMLFormElement>("login"), work = $("work");
  const enter = async () => { try { const q = await post("list", {}); login.hidden = true; work.hidden = false; list(q); } catch (e) { work.hidden = true; login.hidden = false; if ((e as any).code !== 401) $("login-error").textContent = "The desk did not load. Try again."; } };
  login.addEventListener("submit", async (e) => { e.preventDefault(); $("login-error").textContent = ""; try { await post("login", { key: $<HTMLInputElement>("key").value }); $<HTMLInputElement>("key").value = ""; await enter(); } catch (x) { $("login-error").textContent = (x as Error).message === "slow" ? "Too many tries. Wait a minute." : "That key does not open the desk."; } });
  function list(q: { waiting: Question[]; month: { answered: number; helped: number; not_helped: number } }) {
    work.innerHTML = `<h1 class="text-4xl!">${q.waiting.length ? `${q.waiting.length} waiting` : "Nothing is waiting"}</h1><p class="mt-2 text-soft">Last 30 days: ${q.month.answered} answered. ${q.month.helped} said it helped, ${q.month.not_helped} said it did not.</p>
      <ul class="mt-6">${q.waiting.map((x, i) => `<li><button class="ask-row" data-at="${i}"><b>${esc(x.question)}</b><span>${TOPICS[x.topic]}</span><span>${left(x.due)}</span></button></li>`).join("")}</ul><p class="error mt-4" id="desk-error" role="alert"></p>`;
    work.querySelectorAll<HTMLElement>("[data-at]").forEach((b) => b.addEventListener("click", () => void sheet(q.waiting[+b.dataset.at!]).catch((e) => { $("desk-error").textContent = (e as Error).message; })));
  }
  async function sheet(q: Question) {
    const b = fromHash(q.birth); if (!b) throw new Error("The birth details of this question cannot be read. Refuse it, and it is refunded.");
    const [{ chart: c, time }, town] = await Promise.all([cast(b), placeName(b), eph.coverSlow()]); const now = Date.now(); await eph.cover(now / 864e5 + 2440587.5);
    let style: Style = "north"; try { style = JSON.parse(localStorage.getItem("ag.prefs") ?? "{}").style ?? "north"; } catch {}
    work.innerHTML = `<p><button class="btn-quiet" id="back">All questions</button></p><p class="mt-6 font-semibold text-soft">${TOPICS[q.topic]}, ${left(q.due).toLowerCase()}</p><h1 class="text-3xl! mt-1">${esc(q.question)}</h1>
      <div class="two items-start"><section>${caseSheet(q, b, c, now, style, time.note === "ok", town)}</section>
      <section class="grid gap-5 reply" id="reply"><h2>Your answer</h2><div class="flex flex-wrap items-center gap-3"><button class="btn" id="rec">Record</button><span id="clock" class="text-xl tabular-nums" role="status"></span></div><audio id="heard" controls hidden class="w-full"></audio>
        <div><label class="label" for="text">Or write it</label><textarea class="field" id="text" rows="8" maxlength="6000"></textarea></div><p class="error" id="reply-error" role="alert"></p><button class="btn" id="send">Send the answer</button>
        <details class="border-t-2 border-line pt-4"><summary class="font-semibold underline">Refuse and refund</summary><div class="grid gap-3 mt-3"><label class="sr-only" for="why">Reason</label><select class="field" id="why">${Object.entries(REFUSALS).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select><button class="btn-quiet justify-self-start" id="refuse">Refuse and send the money back</button></div></details></section></div>`;
    scrollTo(0, 0);
    const voice = recorder(), error = $("reply-error"), back = () => { voice.stop(); void enter(); };
    $("back").addEventListener("click", () => { if ((voice.get() || $<HTMLTextAreaElement>("text").value.trim()) && !confirm("Leave without sending? The answer is lost.")) return; back(); });
    $("send").addEventListener("click", async () => {
      const text = $<HTMLTextAreaElement>("text").value.trim(), blob = await voice.done(), f = new FormData();
      if (!text && !blob) { error.textContent = "Record or write an answer first."; return; }
      f.set("id", q.id); f.set("text", text); if (blob) f.set("voice", blob, "answer");
      $<HTMLButtonElement>("send").disabled = true; error.textContent = "";
      try { await post("answer", f); back(); } catch (e) { $<HTMLButtonElement>("send").disabled = false; error.textContent = { gone: "This question was already answered or refunded.", voice: "The recording is too long. Keep it under five minutes." }[(e as Error).message] ?? "It was not sent. Your recording is still here; try again."; }
    });
    $("refuse").addEventListener("click", async () => { try { await post("refuse", { id: q.id, reason: $<HTMLSelectElement>("why").value }); back(); } catch { error.textContent = "The refund did not start. Try again."; } });
  }
  void enter();
}

/** What bears on the question, and no more: the part of life asked about, the period running, Saturn, the sky now, and how far the birth time can be trusted. */
function caseSheet(q: Question, b: Birth, c: Chart, now: number, style: Style, plain: boolean, town: string): string {
  const r = read(c, now), timed = !b.unknown, a = r.areas.find((x) => x.id === q.topic), s = timed ? sensitivity((ms) => makeChart(eph, ms, c.lat, c.lon, c.settings), c.ms, 4) : null;
  const sade = saturnPhases(eph, c.signs.Mo, now, now + 12 * 365.25 * 864e5), here = sade.find((x) => now >= x.start && now < x.end), sky = transits(eph, c, now), each = <T,>(f: (g: Graha) => T) => Object.fromEntries(GRAHAS.map((g) => [g, f(g)])) as Record<Graha, T>;
  const li = (x: string, cls = "") => `<li class="${cls}">${esc(x)}</li>`, part = (t: string, h: string) => `<div class="mt-7"><h3>${t}</h3>${h}</div>`;
  const shaky = s ? [["rising sign", s.ascendant], ["Moon's star", s.moonNakshatra], ["navamsa ascendant", s.navamsaAscendant]].filter((x) => !x[1]).map((x) => x[0]) : [];
  return `<div class="max-w-sm">${kundli({ asc: c.ascSign, signs: c.signs, deg: each((g) => c.p[g].deg), retro: each((g) => c.p[g].retro && g !== "Ra" && g !== "Ke") }, style, "Birth chart")}</div>
    <p class="mt-3 font-semibold">Born ${esc(when(b))}, ${esc(clock(b))}, ${esc(town)}</p>
    <p>${timed ? `${SIGNS[c.ascSign].en} rising ${dms(c.asc % 30)}. ` : "No birth time: houses are counted from the Moon. "}Moon in ${SIGNS[c.signs.Mo].en}, ${NAKSHATRAS[c.p.Mo.nak].en} ${c.p.Mo.pada}.</p>
    ${shaky.length ? `<p class="text-care font-semibold">If the clock was 4 minutes out, the ${shaky.join(" and the ")} would change.</p>` : ""}${plain ? "" : `<p class="text-care font-semibold">The clock at that place and date was unusual; check the time.</p>`}
    ${part("Period running", `<p class="text-lg">${r.now.chain.map((x) => `${n(x.lord)} to ${month(x.end)}`).join(", ")}</p>${r.now.next ? `<p>Next: ${n(r.now.next.lord)} from ${month(r.now.next.start)}</p>` : ""}`)}
    ${a ? part(`${esc(a.title)}: ${a.verdict}`, `<ul class="why mt-2">${a.evidence.map((e) => li(e.text, e.weight > 0 ? "up" : e.weight < 0 ? "down" : "")).join("")}</ul>${a.windows.length ? `<p class="font-semibold">Stretches that favour it</p><ul>${a.windows.slice(0, 5).map((w) => `<li>${month(w.start)} to ${month(w.end)}: ${w.lords.map(n).join(", ")}</li>`).join("")}</ul>` : "<p>No stretch in the years ahead has both lords.</p>"}`) : part("Parts of life", `<ul>${r.areas.map((x) => `<li>${esc(x.title)}: ${x.verdict}</li>`).join("")}</ul>`)}
    ${part("Saturn and the Moon", `<p>${here ? `${here.kind === "sade-sati" ? "Sade sati" : "Dhaiya"} now, this part to ${month(here.end)}.` : "No sade sati or dhaiya now."} ${sade.filter((x) => x.start > now).slice(0, 1).map((x) => `Next: ${x.kind === "sade-sati" ? "sade sati" : "dhaiya"} from ${month(x.start)}.`).join("")}</p>`)}
    ${part("Sky now, from the birth Moon", `<table class="planets"><tbody>${sky.map((t) => `<tr><th>${n(t.graha)}</th><td>${SIGNS[t.sign].en}</td><td>house ${t.fromMoon}</td><td>${t.good ? "helps" : t.blockedBy ? `blocked by ${n(t.blockedBy)}` : "does not help"}</td></tr>`).join("")}</tbody></table>`)}`;
}

/** Record, listen, record again. One take at a time, five minutes at most. */
function recorder() {
  let rec: MediaRecorder | null = null, parts: Blob[] = [], blob: Blob | null = null, url = "", from = 0, tick = 0, ended: Promise<void> = Promise.resolve();
  const button = $<HTMLButtonElement>("rec"), clock = $("clock"), heard = $<HTMLAudioElement>("heard"), error = $("reply-error");
  // The mp4 kind plays on every phone; the other is for browsers that cannot make it.
  const type = ["audio/mp4;codecs=mp4a.40.2", "audio/mp4", "audio/webm;codecs=opus", "audio/ogg;codecs=opus"].find((t) => window.MediaRecorder?.isTypeSupported(t));
  const stop = () => { if (rec?.state === "recording") rec.stop(); clearInterval(tick); };
  const show = () => { const s = Math.floor((Date.now() - from) / 1000); clock.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; if (s >= LIMIT) stop(); };
  button.addEventListener("click", async () => {
    if (rec?.state === "recording") return stop();
    if (blob && !confirm("Record again? The first take is lost.")) return;
    try {
      if (!type) throw new Error("This browser cannot record. Write the answer, or use Chrome or Safari.");
      const mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 } });
      parts = []; blob = null; heard.hidden = true; error.textContent = ""; rec = new MediaRecorder(mic, { mimeType: type, audioBitsPerSecond: 32_000 });
      rec.addEventListener("dataavailable", (e) => { if (e.data.size) parts.push(e.data); });
      ended = new Promise((ok) => rec!.addEventListener("stop", () => { mic.getTracks().forEach((t) => t.stop()); blob = new Blob(parts, { type: type.split(";")[0] }); if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(blob); heard.src = url; heard.hidden = false; button.textContent = "Record again"; ok(); }, { once: true }));
      rec.start(1000); from = Date.now(); tick = window.setInterval(show, 250); show(); button.textContent = "Stop";
    } catch (e) { error.textContent = (e as Error).name === "NotAllowedError" ? "The microphone is switched off for this page. Allow it in the browser's settings, or write the answer." : (e as Error).message; }
  });
  return { get: () => blob ?? (rec?.state === "recording" ? true : null), stop, done: async () => { stop(); await ended; return blob; } };
}
