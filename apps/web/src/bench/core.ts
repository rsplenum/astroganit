/** The workbench: births kept on this device, boards of panes, and a rail under them that is the whole life. Moving the needle on the rail moves every pane that follows time. */
import { dayFacts, DAY_MS, GRAHA_NAMES, jdFromMs, makeChart, NAKSHATRAS, resolveCivil, SIGNS, townOffset, vimshottari, subPeriods, running, GRAHAS, type Graha, type Settings } from "@astroganit/engine";
import { eph, esc, fromHash, recall, toHash, when, wire, type Birth } from "../lib/birth.ts";
import type { Style } from "../lib/draw.ts";
import { readBirths, toJhd } from "@astroganit/engine/files.ts";
import { HUE, type Ctx, type Kept, type Names, type Opts, type View } from "./view.ts";
import { clean, msOf } from "./happened.ts";
import { matter } from "@astroganit/engine/deep/agree.ts";
import { VIEWS, type ViewId } from "./views/index.ts";

interface Pane { view: ViewId; o: Opts; wide?: 0 | 1 | 2 }
interface Board { id: string; name: string; panes: Pane[] }
interface Table { births: Kept[]; open: string | null; boards: Board[]; board: string; style: Style; lang: string; ayanamsa: string }
const BOARDS: Board[] = [
  { id: "birth", name: "Birth", panes: [{ view: "chart", o: {} }, { view: "chart", o: { n: "9" } }, { view: "running", o: {} }, { view: "positions", o: {} }, { view: "strength", o: {} }] },
  { id: "time", name: "Periods", panes: [{ view: "periods", o: {} }, { view: "periods", o: { system: "yogini" } }, { view: "agree", o: {} }] },
  { id: "books", name: "Old books", panes: [{ view: "books", o: {} }] },
  { id: "parts", name: "Divisions", panes: [{ view: "divisions", o: {} }, { view: "steady", o: {} }] },
  { id: "power", name: "Strength", panes: [{ view: "strength", o: {} }, { view: "states", o: {} }, { view: "bindus", o: {} }] },
  { id: "year", name: "Year", panes: [{ view: "annual", o: {} }, { view: "returns", o: {} }] },
  { id: "schools", name: "Other schools", panes: [{ view: "jaimini", o: {} }, { view: "jaimini", o: { as: "padas" } }, { view: "kp", o: {} }, { view: "lalkitab", o: {} }, { view: "pakshi", o: {} }] },
  { id: "sky", name: "Sky", panes: [{ view: "transit", o: {} }, { view: "ask", o: {} }] },
  { id: "fix", name: "Birth time", panes: [{ view: "rectify", o: {} }] }, { id: "yoga", name: "Yoga maker", panes: [{ view: "yoga", o: {} }, { view: "chart", o: {} }] },
];
const KEY = "ag.bench", $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const fresh = (): Table => ({ births: [], open: null, boards: structuredClone(BOARDS), board: "birth", style: "north", lang: "en", ayanamsa: "lahiri" });
function load(): Table {
  try {
    const t = { ...fresh(), ...JSON.parse(localStorage.getItem(KEY) ?? "{}") } as Table & { births: { id: string; name: string; note?: string; events?: unknown; h: string }[] };
    // Births are kept as the same checked text a link carries, so a spoiled store can only lose a birth, never break the page.
    return { ...t, births: (t.births as unknown as { id: string; name: string; note?: string; events?: unknown; h: string }[]).flatMap(({ id, name, note, events, h }) => { const b = fromHash(h ?? ""), ev = clean(events); return b ? [{ id: String(id), name: String(name).slice(0, 60), birth: b, ...(note ? { note: String(note).slice(0, 2000) } : {}), ...(ev.length ? { events: ev } : {}) }] : []; }), boards: t.boards.map((b) => ({ ...b, panes: b.panes.filter((p) => p.view in VIEWS) })).filter((b) => b.id) };
  } catch { return fresh(); }
}
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ ...T, births: T.births.map(({ id, name, note, events, birth }) => ({ id, name, note, ...(events?.length ? { events } : {}), h: toHash(birth) })) })); } catch {} };
let T = fresh(), X: Ctx | null = null, drawn = 0;
const loaded = new Map<ViewId, Promise<View>>(), view = (id: ViewId) => loaded.get(id) ?? (loaded.set(id, VIEWS[id].load()), loaded.get(id)!);
const board = () => T.boards.find((b) => b.id === T.board) ?? T.boards[0];

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], p2 = (x: number) => String(x).padStart(2, "0");
let words: Record<string, { lang: string; grahas: Record<Graha, string>; short: Record<Graha, string>; rashis: string[]; nakshatras: string[] }> = {};
function names(): Names {
  const w = T.lang === "en" ? null : words[T.lang];
  return w ? { lang: T.lang, graha: w.grahas, short: w.short, rashi: w.rashis, nak: w.nakshatras } : { lang: "en", graha: Object.fromEntries(GRAHAS.map((g) => [g, GRAHA_NAMES[g].en])) as Record<Graha, string>, short: Object.fromEntries(GRAHAS.map((g) => [g, g])) as Record<Graha, string>, rashi: SIGNS.map((s) => s.en), nak: NAKSHATRAS.map((n) => n.en) };
}
async function context(k: Kept, now: number): Promise<Ctx> {
  const b = k.birth, s: Partial<Settings> = { ayanamsa: T.ayanamsa as Settings["ayanamsa"] }, t = resolveCivil(b, b.zone, b.later, b.lon), jd = jdFromMs(t.ms);
  await eph.cover(jd - 400, jd + 400); await eph.coverSlow();
  const c = makeChart(eph, t.ms, b.lat, b.lon, { ...s, ...(b.unknown ? { lagna: "moon" as const } : {}) }), shelf = new Map<string, unknown>(), at = (ms: number) => new Date(ms + townOffset(ms, b.zone, b.lon) * 1000);
  return {
    eph, who: k, c, day: dayFacts(eph, c, t.offsetSeconds), offset: t.offsetSeconds, s, L: names(), style: T.style, now, maha: vimshottari(c), others: T.births.filter((o) => o.id !== k.id),
    cast: (ms, o) => makeChart(eph, ms, b.lat, b.lon, { ...c.settings, ...o }), open: (o) => context(o, now), show: (id) => void show(id),
    date: (ms) => { const d = at(ms); return `${d.getUTCDate()} ${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`; }, my: (ms) => { const d = at(ms); return `${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`; },
    time: (ms) => { const d = at(Math.round(ms / 60000) * 60000), h = d.getUTCHours(); return `${h % 12 || 12}:${p2(d.getUTCMinutes())} ${h < 12 ? "am" : "pm"}`; }, deg: (x) => `${Math.floor(x)}°${p2(Math.floor((x % 1) * 60))}′`,
    once: (key, f) => { if (!shelf.has(key)) shelf.set(key, f()); return shelf.get(key) as never; }, go, note: (t) => { k.note = t.slice(0, 2000); keep(); }, events: (l) => { k.events = clean(l); keep(); rail(); }, sky: async (ms) => { await eph.cover(jdFromMs(ms) - 400, jdFromMs(ms) + 400); },
  };
}

// ---- the panes
/** The page's own rules refuse style written in HTML, so it is carried across and set here. */
const put = (el: HTMLElement, html: string) => { el.innerHTML = html.replaceAll(' style="', ' data-css="'); el.querySelectorAll<HTMLElement>("[data-css]").forEach((e) => { e.style.cssText = e.dataset.css!; delete e.dataset.css; }); };
async function fill(el: HTMLElement, p: Pane, quiet = false) {
  if (!X) return;
  const body = el.querySelector<HTMLElement>(".body")!, x = X, turn = String(++drawn); el.dataset.turn = turn;
  try {
    const v = await view(p.view); if (!quiet) { el.querySelector("h2")!.textContent = v.name; options(el, v, x, p); }
    const html = v.timed && x.who.birth.unknown ? `<p class="soft">This needs the time of birth. “Find the birth time” can look for it from what has happened.</p>` : await v.draw(x, p.o); if (el.dataset.turn !== turn) return;
    const top = body.querySelector(".scroll")?.scrollTop ?? 0;
    put(body, html); const s = body.querySelector(".scroll"); if (s && quiet) s.scrollTop = top;
    v.wire?.(body, x, p.o, (o) => { Object.assign(p.o, o); keep(); void fill(el, p); });
  } catch (e) { if (el.dataset.turn === turn) body.innerHTML = `<p class="care">${esc((e as Error).message || "This pane could not be worked out.")}</p>`; }
}
function options(el: HTMLElement, v: View, x: Ctx, p: Pane) {
  const row = el.querySelector(".opts")!;
  row.innerHTML = (v.options ?? []).map((o) => { const list = typeof o.of === "function" ? o.of(x, p.o) : o.of; return list.length < 2 ? "" : `<label><span class="sr-only">${o.name}</span><select data-o="${o.id}" title="${o.name}">${list.map(([k, n]) => `<option value="${esc(k)}"${(p.o[o.id] ?? list[0][0]) === k ? " selected" : ""}>${esc(n)}</option>`).join("")}</select></label>`; }).join("");
  row.querySelectorAll<HTMLSelectElement>("select").forEach((s) => s.addEventListener("change", () => { p.o[s.dataset.o!] = s.value; keep(); void fill(el, p); }));
}
const SIZE = { s: 0, m: 1, l: 2 } as const;
function layout() {
  const b = board(), here = $("board");
  $("tabs").innerHTML = T.boards.map((x) => `<button type="button" role="tab" data-board="${esc(x.id)}" aria-selected="${x.id === b.id}">${esc(x.name)}</button>`).join("");
  here.replaceChildren(...b.panes.map((p, i) => {
    const el = document.createElement("section"); el.className = "pane"; el.dataset.w = String(p.wide ?? SIZE[VIEWS[p.view].size]);
    el.innerHTML = `<header><h2>${esc(VIEWS[p.view].name)}</h2><div class="opts"></div><details class="more"><summary aria-label="Move, resize or close">⋯</summary><div><button type="button" data-do="up"${i ? "" : " disabled"}>Move earlier</button><button type="button" data-do="down"${i < b.panes.length - 1 ? "" : " disabled"}>Move later</button><button type="button" data-do="narrow">Narrower</button><button type="button" data-do="wide">Wider</button><button type="button" data-do="print">Print</button><button type="button" data-do="shut">Close</button></div></details></header><div class="body"><p class="wait">Working it out</p></div>`;
    el.querySelectorAll<HTMLButtonElement>("[data-do]").forEach((k) => k.addEventListener("click", () => {
      const w = Number(el.dataset.w), d = k.dataset.do!;
      if (d === "shut") b.panes.splice(i, 1); else if (d === "up") b.panes.splice(i - 1, 0, ...b.panes.splice(i, 1)); else if (d === "down") b.panes.splice(i + 1, 0, ...b.panes.splice(i, 1)); else if (d === "print") { el.classList.add("only"); print(); el.classList.remove("only"); return; } else { p.wide = Math.max(0, Math.min(2, w + (d === "wide" ? 1 : -1))) as 0 | 1 | 2; el.dataset.w = String(p.wide); keep(); k.closest("details")!.open = false; return; }
      keep(); layout();
    }));
    void fill(el, p); return el;
  }));
  if (!b.panes.length) here.innerHTML = `<p class="empty">This board is empty. Add a pane to begin.</p>`;
}
const redraw = () => { const b = board(); document.querySelectorAll<HTMLElement>("#board .pane").forEach((el, i) => void fill(el, b.panes[i])); };

// ---- the rail: a life from birth to a hundred, with the great periods as its colours
const LIFE = 100 * 365.25 * DAY_MS;
function rail() {
  if (!X) return;
  const x = X, t0 = x.c.ms, W = 1000, at = (ms: number) => ((ms - t0) / LIFE) * W, timed = !x.who.birth.unknown, bands = timed ? x.maha.filter((m) => m.end > t0 && m.start < t0 + LIFE) : [];
  put($("rail"), `<svg viewBox="0 0 ${W} 46" preserveAspectRatio="none" aria-hidden="true">${bands.map((m) => { const a = Math.max(0, at(m.start)), z = Math.min(W, at(m.end)); return `<rect x="${a}" y="14" width="${z - a}" height="22" fill="${HUE[m.lord]}"/>` + subPeriods(m).filter((s) => s.start > t0 && s.start < t0 + LIFE && s.start > m.start).map((s) => `<path d="M${at(s.start)} 29V36" class="sub"/>`).join(""); }).join("")}${Array.from({ length: 21 }, (_, i) => `<path d="M${i * 50} 36V40" class="tick"/>`).join("")}</svg>
    ${bands.map((m) => { const a = Math.max(0, at(m.start)), z = Math.min(W, at(m.end)); return z - a > 38 ? `<span class="lord" data-g="${m.lord}" style="left:${a / 10}%;width:${(z - a) / 10}%">${esc(x.L.graha[m.lord])}</span>` : ""; }).join("")}${[0, 20, 40, 60, 80, 100].map((y) => `<span class="age" style="left:${y}%">${y ? y : "birth"}</span>`).join("")}${(x.who.events ?? []).filter((e) => e.d && msOf(e) > t0 && msOf(e) < t0 + LIFE).map((e) => `<i class="pin" style="left:${at(msOf(e)) / 10}%" title="${esc(`${matter(e.m).event}, ${x.date(msOf(e))}`)}"></i>`).join("")}<i id="needle"></i>`);
  // A name too long for its stretch is cut to its short form.
  $("rail").querySelectorAll<HTMLElement>(".lord").forEach((e) => { if (e.scrollWidth > e.clientWidth) e.textContent = x.L.short[e.dataset.g as Graha]; });
  needle();
}
function needle() {
  if (!X) return;
  const x = X, f = Math.max(0, Math.min(1, (x.now - x.c.ms) / LIFE)); $("needle").style.left = `${f * 100}%`;
  const age = (x.now - x.c.ms) / (365.2425 * DAY_MS), r = $("rail"), run = x.who.birth.unknown ? [] : running(x.maha, x.now, 3), d = new Date(x.now + townOffset(x.now, x.who.birth.zone, x.who.birth.lon) * 1000);
  r.setAttribute("aria-valuenow", age.toFixed(2)); r.setAttribute("aria-valuetext", `${x.date(x.now)}, age ${Math.floor(age)}`);
  ($("moment") as HTMLInputElement).value = d.toISOString().slice(0, 16);
  $("said").innerHTML = `<b>Age ${Math.floor(Math.max(0, age))}</b> ${run.map((p) => esc(x.L.graha[p.lord])).join(", ")}`;
}
let waiting = 0;
function go(ms: number) {
  if (!X) return;
  X.now = Math.max(X.c.ms - 2 * 365 * DAY_MS, Math.min(X.c.ms + 120 * 365.25 * DAY_MS, ms)); needle();
  if (waiting) return;
  waiting = requestAnimationFrame(async () => { waiting = 0; const x = X!, b = board(); await x.sky(x.now).catch(() => {}); for (const [i, el] of [...document.querySelectorAll<HTMLElement>("#board .pane")].entries()) { const v = await view(b.panes[i].view); if (v.moves) void fill(el, b.panes[i], true); } });
}

// ---- births
async function show(id: string | null) {
  const k = T.births.find((b) => b.id === id) ?? null; T.open = k?.id ?? null; keep(); list();
  $("start").hidden = !!k; $("desk").hidden = !k; if (!k) return;
  X = await context(k, Date.now()); await X.sky(X.now).catch(() => {}); $("who").textContent = k.name; const b = k.birth;
  $("line").textContent = `${X.date(X.c.ms)}, ${b.unknown ? "time not known" : X.time(X.c.ms)}, ${b.place}`; $<HTMLAnchorElement>("to-report").href = `/report#${toHash(b)}`; $<HTMLAnchorElement>("to-sheet").href = `/sheet#${toHash(b)}`; rail(); layout();
}
function list() {
  const html = T.births.map((k) => `<li><button type="button" data-id="${esc(k.id)}" aria-current="${k.id === T.open}"><b>${esc(k.name)}</b><span>${esc(`${k.birth.day} ${MON[k.birth.month - 1]} ${k.birth.year}, ${k.birth.place.split(",")[0]}`)}</span></button><button type="button" class="off" data-off="${esc(k.id)}" aria-label="Remove ${esc(k.name)}">✕</button></li>`).join("") || `<li class="none">No births yet.</li>`;
  document.querySelectorAll("[data-people]").forEach((u) => { u.innerHTML = html; });
}
export const add = (name: string, birth: Birth, note?: string): Kept => { const h = toHash(birth), had = T.births.find((k) => toHash(k.birth) === h && k.name === name); if (had) return had; const k = { id: crypto.randomUUID().slice(0, 8), name: name.trim().slice(0, 60) || "No name", birth, ...(note ? { note } : {}) }; T.births.push(k); keep(); return k; };

function save(name: string, text: string, type: string) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
/** Births and boards as one file, and back. A file is read as data only: every birth passes the same check as a link. */
function saveAll() {
  save(`astroganit-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify({ astroganit: 1, births: T.births.map(({ name, note, events, birth }) => ({ name, ...(note ? { note } : {}), ...(events?.length ? { events } : {}), ...birth })), boards: T.boards }, null, 1), "application/json");
}
/** Our own file, a table, or a .jhd. What could not be read is said, line by line. */
async function bring(files: File[]): Promise<string> {
  let n = 0; const bad: string[] = [], checks = new Set<string>();
  for (const f of files) {
    if (f.size > 4e6) { bad.push(`${f.name}: too large to hold births`); continue; }
    const t = await f.text(), r = readBirths(t, f.name); if (r.check) checks.add(r.check);
    for (const b of r.births) { const kept = fromHash(new URLSearchParams({ d: `${b.year}-${p2(b.month)}-${p2(b.day)}`, t: b.hour === null ? "" : `${p2(b.hour)}:${p2(b.minute!)}`, p: b.place, la: String(b.lat), lo: String(b.lon), z: b.zone }).toString()); if (kept) { add(b.name, kept, b.note); n++; } else bad.push(`${b.name || "A birth"}: outside 1851 to 2148`); }
    bad.push(...r.bad.map((q) => `${files.length > 1 ? f.name + ", " : ""}line ${q.line}: ${q.why}`));
    if (/^\s*\{/.test(t)) try { const j = JSON.parse(t) as { boards?: Board[]; births?: { name?: string; year?: number; month?: number; day?: number; events?: unknown }[] }; for (const q of Array.isArray(j.births) ? j.births : []) { const ev = clean(q?.events), k = ev.length && T.births.find((b) => b.name === String(q.name ?? "").trim().slice(0, 60) && b.birth.year === q.year && b.birth.month === q.month && b.birth.day === q.day); if (k && !k.events?.length) k.events = ev; } T.boards.push(...(Array.isArray(j.boards) ? j.boards : []).filter((b) => b && typeof b.id === "string" && typeof b.name === "string" && Array.isArray(b.panes) && !T.boards.some((x) => x.id === b.id)).map((b) => ({ id: b.id.slice(0, 20), name: b.name.slice(0, 24), panes: b.panes.filter((p) => p && p.view in VIEWS).map((p) => ({ view: p.view, o: Object.fromEntries(Object.entries(p.o ?? {}).filter(([, v]) => typeof v === "string")), ...(p.wide !== undefined ? { wide: p.wide } : {}) })) }))); } catch { /* said above */ }
  }
  keep(); list();
  return [`${n} ${n === 1 ? "birth" : "births"} brought in.`, ...checks, ...(bad.length ? [`Not read: ${bad.slice(0, 5).join("; ")}${bad.length > 5 ? `; and ${bad.length - 5} more` : ""}.`] : []), ...(n ? [] : ["A file can be one saved here, a .jhd from Jagannatha Hora, or a table: name, 1990-04-14, 06:25, latitude, longitude, Asia/Kolkata, place."])].join(" ");
}

export function start() {
  words = JSON.parse($("words").textContent!); T = load();
  const input = wire("me"), name = $<HTMLInputElement>("name"), first = recall("me"); if (first && !T.births.length) input.fill(first);
  document.querySelector("[data-birth=me]")!.addEventListener("submit", async (e) => { e.preventDefault(); const b = await input.read(); if (!b) return; const k = add(name.value, b); name.value = ""; try { await show(k.id); } catch (x) { $("me-error").textContent = (x as Error).message; } });
  document.querySelectorAll("[data-people]").forEach((u) => u.addEventListener("click", (e) => { const t = (e.target as Element).closest<HTMLElement>("button"); if (!t) return; if (t.dataset.off) { const k = T.births.find((b) => b.id === t.dataset.off)!; if (!confirm(`Remove ${k.name} from this device?`)) return; T.births = T.births.filter((b) => b !== k); void show(T.open === k.id ? null : T.open); } else { $<HTMLDialogElement>("book").close(); void show(t.dataset.id!); } }));
  $("change").addEventListener("click", () => { list(); $<HTMLDialogElement>("book").showModal(); }); $("new").addEventListener("click", () => { $<HTMLDialogElement>("book").close(); void show(null); });
  $("tabs").addEventListener("click", (e) => { const b = (e.target as Element).closest<HTMLElement>("[data-board]"); if (b) { T.board = b.dataset.board!; keep(); layout(); } });
  const groups = [...new Set(Object.values(VIEWS).map((v) => v.group))];
  $("shelf").innerHTML = groups.map((g) => `<h3>${esc(g)}</h3><ul>${Object.entries(VIEWS).filter(([, v]) => v.group === g).map(([id, v]) => `<li><button type="button" data-view="${id}"><b>${esc(v.name)}</b><span>${esc(v.about)}</span></button></li>`).join("")}</ul>`).join("");
  $("add").addEventListener("click", () => $<HTMLDialogElement>("panes").showModal());
  $("shelf").addEventListener("click", (e) => { const b = (e.target as Element).closest<HTMLElement>("[data-view]"); if (!b) return; board().panes.push({ view: b.dataset.view as ViewId, o: {} }); keep(); $<HTMLDialogElement>("panes").close(); layout(); $("board").lastElementChild?.scrollIntoView({ behavior: "smooth", block: "center" }); });
  $("board-new").addEventListener("click", () => { const n = prompt("Name of the new board"); if (!n?.trim()) return; const id = crypto.randomUUID().slice(0, 8); T.boards.push({ id, name: n.trim().slice(0, 24), panes: [] }); T.board = id; keep(); layout(); $<HTMLDialogElement>("panes").showModal(); });
  $("board-reset").addEventListener("click", () => { if (!confirm("Put the boards back as they came? Your births stay.")) return; T.boards = structuredClone(BOARDS); T.board = "birth"; keep(); $<HTMLDialogElement>("panes").close(); layout(); });
  for (const [id, key] of [["style", "style"], ["lang", "lang"], ["ayan", "ayanamsa"]] as const) { const s = $<HTMLSelectElement>(id); s.value = T[key]; s.addEventListener("change", async () => { (T as unknown as Record<string, string>)[key] = s.value; keep(); if (X) { const now = X.now; X = await context(X.who, now); rail(); redraw(); } }); }
  const r = $("rail"), from = (e: PointerEvent) => { const q = r.getBoundingClientRect(); go(X!.c.ms + Math.max(0, Math.min(1, (e.clientX - q.left) / q.width)) * LIFE); };
  r.addEventListener("pointerdown", (e) => { r.setPointerCapture(e.pointerId); from(e); r.addEventListener("pointermove", from); }); for (const k of ["pointerup", "pointercancel"] as const) r.addEventListener(k, () => r.removeEventListener("pointermove", from));
  r.addEventListener("keydown", (e) => { const by = { ArrowLeft: -1, ArrowRight: 1, PageDown: -365.25, PageUp: 365.25 }[e.key]; if (!by || !X) return; e.preventDefault(); go(X.now + by * (e.shiftKey ? 30.44 : 1) * DAY_MS); });
  $("moment").addEventListener("change", () => { const v = $<HTMLInputElement>("moment").value, m = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)/.exec(v); if (m && X) go(resolveCivil({ year: +m[1], month: +m[2], day: +m[3], hour: +m[4], minute: +m[5] }, X.who.birth.zone, false, X.who.birth.lon).ms); });
  document.querySelector("[data-save]")!.addEventListener("click", saveAll);
  document.querySelector("[data-jhd]")!.addEventListener("click", () => { if (X) save(`${X.who.name.replace(/[^\p{L}\p{N} ]/gu, "") || "birth"}.jhd`, toJhd({ ...X.who.birth, name: X.who.name }, X.offset), "text/plain"); });
  document.querySelectorAll<HTMLInputElement>("[data-bring]").forEach((i) => i.addEventListener("change", async () => { const f = [...(i.files ?? [])], said = i.closest(".keep-io")!.nextElementSibling!; if (f.length) said.textContent = await bring(f); i.value = ""; }));
  $("today").addEventListener("click", () => go(Date.now()));
  document.addEventListener("click", (e) => { for (const d of document.querySelectorAll<HTMLDetailsElement>(".more[open]")) if (!d.contains(e.target as Node)) d.open = false; });
  // A birth handed over by another page opens here; the same one is never kept twice.
  const given = fromHash(location.hash); if (given) history.replaceState(null, "", location.pathname);
  void show(given ? (T.births.find((k) => toHash(k.birth) === toHash(given)) ?? add(when(given), given)).id : T.open);
}
