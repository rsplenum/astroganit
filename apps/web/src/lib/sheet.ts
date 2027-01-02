/** The sheet designer: a page on the screen, set by the same typesetter that prints it, with each box free to be moved and sized. */
import type { Graha } from "@astroganit/engine";
import { BOXES, boxOf, PLANS, type Box, type Laid, type SheetPlan } from "@astroganit/report/sheet.ts";
import type { Words } from "../i18n/words.ts";
import { esc, fromHash, recall, save, when, wire, type Birth } from "./birth.ts";
import type { Ask, Told } from "./sheet.worker.ts";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T, KEY = "ag.sheet", STEP = 2, EDGE = 6;
interface Kept { plan: SheetPlan; from: string; lines: string; style: string; lang: string; ayan: string; mine: Record<string, SheetPlan>; began: string }
const SAMPLE: Birth = { year: 1990, month: 4, day: 14, hour: 6, minute: 25, unknown: false, place: "Pune, Maharashtra, India", lat: 18.5196, lon: 73.8554, zone: "Asia/Kolkata" } as Birth;
const copy = <T>(x: T): T => JSON.parse(JSON.stringify(x));

export function start() {
  const all = JSON.parse($("words").textContent!) as Record<string, Pick<Words, "lang" | "digits" | "grahas" | "short" | "rashis" | "nakshatras">>;
  const fresh = (): Kept => ({ plan: copy(PLANS[0]), from: "", lines: "", style: "north", lang: "en", ayan: "lahiri", mine: {}, began: "one" });
  let K = fresh(); try { K = { ...K, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch {} if (!K.plan?.pages?.length) K = fresh();
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(K)); } catch {} };
  // Whose chart: the last birth typed on the site, those on the workbench, or a sample.
  const bench = (() => { try { return (JSON.parse(localStorage.getItem("ag.bench") ?? "{}").births ?? []) as { name: string; h: string }[]; } catch { return []; } })().map((b) => ({ name: b.name, birth: fromHash(b.h)! })).filter((b) => b.birth && !b.birth.unknown);
  const pair = location.hash === "#two" && recall("a") && recall("b") ? [recall("a")!, recall("b")!].filter((b) => !b.unknown) : [];
  const last = pair.length === 2 ? null : fromHash(location.hash) ?? recall("me"), called = (b: Birth) => bench.find((q) => JSON.stringify(q.birth) === JSON.stringify(b))?.name ?? "", people: { name: string; birth: Birth }[] = [...(pair.length === 2 ? pair.map((birth) => ({ name: called(birth), birth })) : last && !last.unknown ? [{ name: called(last), birth: last }] : []), ...bench.filter((b) => ![last, ...pair].some((q) => JSON.stringify(b.birth) === JSON.stringify(q)))];
  const sample = !people.length; if (sample) people.push({ name: "Meera Joshi", birth: SAMPLE });
  /** The second person of a sheet for two, and which of them the first is. */
  let mate = pair.length === 2 ? 1 : -1, first: "groom" | "bride" = "groom", adding: "whose" | "mate" = "whose";
  let at = 0, page = 0, pick = -1; const past: string[] = [], now = Date.now();
  const stage = $("stage"), canvas = $<HTMLCanvasElement>("paper"), over = $("over"), said = $("said"), P = () => K.plan, W = () => (P().wide ? 297 : 210), H = () => (P().wide ? 210 : 297), boxes = () => P().pages[page];

  // ---- The typesetter, asked again whenever the last answer is in ----
  let worker: Worker | null = null, relief: Worker | null = null, tries = 0, rest_ = 0, n = 0, busy = false, again = false, url = "", paper: ((t: Told) => void) | null = null;
  const person = ({ name, birth: b }: { name: string; birth: Birth }) => ({ ...(name.trim() ? { name: name.trim() } : {}), year: b.year, month: b.month, day: b.day, hour: b.hour, minute: b.minute, later: b.later, place: b.place, lat: b.lat, lon: b.lon, zone: b.zone });
  const ask = (want: "look" | "pdf", who: { name: string; birth: Birth }[]): Ask => { const w = all[K.lang]; return { n: ++n, want, page, wide: Math.round(Math.min(2400, stage.clientWidth * Math.min(3, devicePixelRatio || 1))), plan: P(), settings: { ayanamsa: K.ayan as "lahiri" },
    people: who.map(person),
    pick: { style: K.style as "north", parts: "full", now, ...(mate >= 0 ? { with: { who: person(people[mate]), first } } : {}), ...(K.from ? { from: { name: K.from, lines: K.lines ? [K.lines] : [] } } : {}) }, names: { lang: K.lang, digits: null, graha: w.grahas, tag: w.short as Record<Graha, string>, rashi: w.rashis, nak: w.nakshatras, w: { lagna: "Ascendant" } } }; };
  /** Drawings are laid over the page, seen through, so that the words under them show. */
  const drawings = (l: Laid[]) => { const at = $("pics"), had = [...at.children] as HTMLImageElement[]; l.forEach((d, i) => { const el = had[i] ?? at.appendChild(new Image()); if (el.dataset.svg !== d.svg) { el.dataset.svg = d.svg; if (el.src) URL.revokeObjectURL(el.src); el.src = URL.createObjectURL(new Blob([d.svg], { type: "image/svg+xml" })); el.alt = ""; } place(el, d); }); had.slice(l.length).forEach((el) => { URL.revokeObjectURL(el.src); el.remove(); }); };
  const hear = (m: Told) => {
    busy = false;
    if ("error" in m) { paper = null; $("make").removeAttribute("aria-busy"); if (/unreachable|unsafe aliasing|memory/i.test(m.error) && tries++ < 2) { worker?.terminate(); worker = null; again = false; look(); return; } said.textContent = m.error; }
    else if ("look" in m) { tries = 0; canvas.width = m.look.width; canvas.height = m.look.height; canvas.getContext("bitmaprenderer")!.transferFromImageBitmap(m.look); drawings(m.over); said.textContent = ""; stage.dataset.ready = String(m.n); if (!drag) over.querySelectorAll(".ghost, .hole").forEach((e) => e.remove()); if (m.tired) relieve(); }
    else paper?.(m);
    if (again) { again = false; look(); }
  };
  const hire = (on: (m: Told) => void) => { const w = new Worker(new URL("./sheet.worker.ts", import.meta.url), { type: "module" }); w.onmessage = ({ data }: MessageEvent<Told>) => on(data); w.onerror = () => { said.textContent = "This browser could not run the typesetter. A newer one will."; busy = false; }; return w; };
  /** A fresh worker learns the page while the old one still answers, then takes its place. */
  const relieve = () => { if (relief) return; const w = (relief = hire((m) => { relief = null; if ("error" in m) { w.terminate(); return; } const swap = () => { if (busy) { setTimeout(swap, 50); return; } worker?.terminate(); worker = w; w.onmessage = ({ data }: MessageEvent<Told>) => hear(data); }; swap(); })); w.postMessage(ask("look", [people[at]])); };
  const look = () => {
    if (busy) { again = true; return; }
    worker ??= hire(hear);
    busy = true; worker.postMessage(ask("look", [people[at]]));
  };

  // ---- The boxes over the page ----
  const name = (b: Box) => boxOf(b.id)?.of?.find(([v]) => v === b.o)?.[1] ?? boxOf(b.id)?.name ?? b.id, pc = (v: number, of: number) => `${(v / of) * 100}%`;
  const place = (el: HTMLElement, b: { x: number; y: number; w: number; h: number }) => { el.style.left = pc(b.x, W()); el.style.top = pc(b.y, H()); el.style.width = pc(b.w, W()); el.style.height = pc(b.h, H()); };
  function draw(ask_ = true) {
    stage.style.aspectRatio = `${W()} / ${H()}`; over.replaceChildren(...boxes().map((b, i) => { const el = document.createElement("button"); el.type = "button"; el.className = "box"; el.dataset.i = String(i); el.setAttribute("aria-pressed", String(i === pick)); el.setAttribute("aria-label", `${name(b)}, ${b.x} mm from the left, ${b.y} mm from the top, ${b.w} by ${b.h} mm`); place(el, b); if (i === pick) el.insertAdjacentHTML("beforeend", '<i class="grip"></i>'); return el; }));
    tools(); tabs(); keep(); if (ask_) look();
  }
  const mark = () => { const s = JSON.stringify(P()); if (past.at(-1) !== s) past.push(s); if (past.length > 60) past.shift(); $<HTMLButtonElement>("undo").disabled = false; };
  const change = (f: () => void) => { mark(); f(); draw(); };
  const held = (b: Box) => { const k = boxOf(b.id)!; b.w = Math.max(k.square ? 24 : 20, Math.min(b.w, W() - EDGE)); if (k.square) b.h = b.w + 5; b.h = Math.max(8, Math.min(b.h, H() - EDGE)); b.x = Math.max(EDGE, Math.min(b.x, W() - EDGE - b.w)); b.y = Math.max(EDGE, Math.min(b.y, H() - EDGE - b.h)); };

  /** A free place for a box of this size: the first from the top left, a little smaller if the page is nearly full. */
  function room(w: number, h: number): { x: number; y: number } | null {
    const hit = (x: number, y: number) => boxes().some((b) => x < b.x + b.w + 2 && x + w + 2 > b.x && y < b.y + b.h + 2 && y + h + 2 > b.y);
    for (let y = 10; y + h <= H() - 9; y += 2) for (let x = 10; x + w <= W() - 9; x += 2) if (!hit(x, y)) return { x, y }; return null;
  }
  const wants = () => { said.textContent = "Choose the second person, under “And with”."; };
  function add(id: string) {
    const k = boxOf(id)!; change(() => {
      let s = 1, r = room(k.w, k.h); while (!r && s > 0.6) { s -= 0.1; r = room(Math.round(k.w * s), Math.round(k.h * s)); }
      if (!r) { P().pages.splice(page + 1, 0, []); page++; s = 1; r = { x: 10, y: 10 }; said.textContent = "The page was full, so this box begins a new one."; }
      if (k.two && mate < 0) wants(); const b: Box = { id, ...r, w: Math.round(k.w * s), h: Math.round(k.h * s), ...(k.of ? { o: k.of[0][0] } : {}) }; held(b); boxes().push(b); pick = boxes().length - 1;
    }); stage.scrollIntoView({ block: "nearest" });
  }
  /** Lets the chosen box grow right and down until it meets another or the margin. */
  const grow = (b: Box) => { const rest = boxes().filter((q) => q !== b), free = () => b.x + b.w <= W() - 10 && b.y + b.h <= H() - 10 && !rest.some((q) => b.x < q.x + q.w + 3 && b.x + b.w + 3 > q.x && b.y < q.y + q.h + 3 && b.y + b.h + 3 > q.y); let more = true; while (more) { more = false; b.w += 2; if (boxOf(b.id)!.square) b.h += 2; if (free()) more = true; else { b.w -= 2; if (boxOf(b.id)!.square) b.h -= 2; } if (!boxOf(b.id)!.square) { b.h += 2; if (free()) more = true; else b.h -= 2; } } };

  function tools() {
    const el = $("chosen"), b = boxes()[pick], k = b && boxOf(b.id); el.hidden = !b; if (!b || !k) return;
    el.innerHTML = `<h3>${esc(k.name)}</h3><button type="button" class="shut" data-do="done">Done</button>${k.of ? `<select id="what" aria-label="What it shows" class="field">${k.of.map(([v, t]) => `<option value="${esc(v)}"${v === b.o ? " selected" : ""}>${esc(t)}</option>`).join("")}</select>` : ""}${mate >= 0 && !k.two && !["words", "ruled", "from"].includes(k.id) ? `<select id="of" aria-label="Whose" class="field">${(["m", "w"] as const).map((v) => { const i = (v === "m") === (first === "groom") ? at : mate; return `<option value="${v}"${(b.p ?? (first === "groom" ? "m" : "w")) === v ? " selected" : ""}>${esc(people[i].name || (v === "m" ? "The groom" : "The bride"))}</option>`; }).join("")}</select>` : ""}${k.own ? `<textarea id="own" class="field" rows="4" maxlength="2000" aria-label="Your words">${esc(b.o ?? "")}</textarea>` : ""}
      <div class="nudge"><span><button type="button" data-do="left" aria-label="Move left">←</button><button type="button" data-do="right" aria-label="Move right">→</button><button type="button" data-do="up" aria-label="Move up">↑</button><button type="button" data-do="down" aria-label="Move down">↓</button></span><span><button type="button" data-do="small">Smaller</button><button type="button" data-do="large">Larger</button><button type="button" data-do="grow">Fill the space</button></span><span><button type="button" data-do="twin">Copy</button><button type="button" data-do="out">Remove</button></span></div>`;
  }
  function tabs() { $("pages").innerHTML = (P().pages.length > 1 ? P().pages.map((_, i) => `<button type="button" data-page="${i}" aria-current="${i === page}">${i + 1}</button>`).join("") : "") + `<button type="button" data-page="new">Add a page</button>${P().pages.length > 1 ? '<button type="button" data-page="off">Remove this page</button>' : ""}`; }
  const act = (d: string) => { const b = boxes()[pick]; if (!b) return; if (d === "done") { pick = -1; draw(false); return; } change(() => {
    if (d === "left") b.x -= STEP; else if (d === "right") b.x += STEP; else if (d === "up") b.y -= STEP; else if (d === "down") b.y += STEP; else if (d === "small") { b.w -= 4; b.h -= 4; } else if (d === "large") { b.w += 4; b.h += 4; } else if (d === "wider") b.w += STEP; else if (d === "narrower") b.w -= STEP; else if (d === "taller") b.h += STEP; else if (d === "shorter") b.h -= STEP;
    else if (d === "grow") grow(b); else if (d === "out") { boxes().splice(pick, 1); pick = -1; return; } else if (d === "twin") { const r = room(b.w, b.h), t = { ...b, ...(r ?? { x: b.x + 4, y: b.y + 4 }) }; held(t); boxes().push(t); pick = boxes().length - 1; return; }
    held(b); }); };

  // ---- Hand, finger and keys ----
  /** The box comes off the page under the finger: its own picture goes with it, and its old place is left white until the page is set again. */
  const lift = (el: HTMLElement, b: Box, size: boolean) => {
    if (size) return; const u = canvas.width / W(), g = document.createElement("canvas"), x = g.getContext("2d")!; g.className = "ghost"; g.width = Math.max(1, Math.round(b.w * u)); g.height = Math.max(1, Math.round(b.h * u)); x.drawImage(canvas, -b.x * u, -b.y * u);
    for (const i of $("pics").children as unknown as Iterable<HTMLImageElement>) { const r = i.getBoundingClientRect(), s = over.getBoundingClientRect(), k = canvas.width / s.width; x.globalCompositeOperation = "multiply"; x.drawImage(i, (r.left - s.left) * k - b.x * u, (r.top - s.top) * k - b.y * u, r.width * k, r.height * k); }
    const hole = document.createElement("i"); hole.className = "hole"; place(hole, b); over.prepend(hole); el.prepend(g);
  };
  let drag: { i: number; size: boolean; x: number; y: number; from: Box; moved: boolean } | null = null;
  /** The nearest edge of another box, or the margin, within two millimetres. */
  const snap = (v: number, edges: number[]) => { let best = Math.round(v / STEP) * STEP, d = 2.1; for (const e of edges) if (Math.abs(e - v) < d) { d = Math.abs(e - v); best = e; } return best; };
  over.addEventListener("pointerdown", (e) => {
    const el = (e.target as Element).closest<HTMLElement>(".box"); if (!el) { if (pick >= 0) { pick = -1; draw(false); } return; }
    const i = +el.dataset.i!; if (i !== pick) { pick = i; if (e.pointerType !== "mouse") { draw(false); over.querySelector<HTMLElement>(`[data-i="${i}"]`)?.focus({ preventScroll: true }); return; } draw(false); }
    drag = { i, size: !!(e.target as Element).closest(".grip"), x: e.clientX, y: e.clientY, from: { ...boxes()[i] }, moved: false }; over.setPointerCapture(e.pointerId); e.preventDefault(); over.querySelector<HTMLElement>(`[data-i="${i}"]`)?.focus({ preventScroll: true });
  });
  over.addEventListener("pointermove", (e) => {
    if (!drag) return; const u = W() / over.clientWidth, dx = (e.clientX - drag.x) * u, dy = (e.clientY - drag.y) * u; if (!drag.moved) { if (Math.hypot(dx, dy) < 1) return; drag.moved = true; mark(); lift(over.querySelector<HTMLElement>(`[data-i="${drag.i}"]`)!, drag.from, drag.size); }
    const b = boxes()[drag.i], f = drag.from, rest = boxes().filter((q) => q !== b), L = [10, W() - 10, ...rest.flatMap((q) => [q.x, q.x + q.w])], T = [10, H() - 10, ...rest.flatMap((q) => [q.y, q.y + q.h])];
    if (drag.size) { b.w = snap(f.x + f.w + dx, [...L, ...rest.map((q) => q.x - 4)]) - f.x; b.h = snap(f.y + f.h + dy, [...T, ...rest.map((q) => q.y - 4)]) - f.y; }
    else { b.x = snap(f.x + dx, [...L, ...rest.map((q) => q.x + q.w + 4)]); const r = snap(f.x + dx + f.w, [W() - 10, ...rest.map((q) => q.x + q.w)]) - f.w; if (Math.abs(r - (f.x + dx)) < Math.abs(b.x - (f.x + dx))) b.x = r; b.y = snap(f.y + dy, [...T, ...rest.map((q) => q.y + q.h + 4)]); }
    held(b); place(over.querySelector<HTMLElement>(`[data-i="${drag.i}"]`)!, b); clearTimeout(rest_); if (drag.size) rest_ = setTimeout(look, 90) as unknown as number;
  });
  /** After a move: the marks are put right at once, and the picture stays under the finger till the page comes. */
  const settle = () => { const kept = [...over.querySelectorAll(".ghost, .hole")], i = pick; draw(); for (const k of kept) if (k.className === "hole") over.prepend(k); else over.querySelector(`[data-i="${i}"]`)?.prepend(k); };
  const drop = () => { if (!drag) return; const m = drag.moved; drag = null; clearTimeout(rest_); if (m) settle(); };
  over.addEventListener("pointerup", drop); over.addEventListener("pointercancel", drop);
  over.addEventListener("focusin", (e) => { const i = +((e.target as HTMLElement).dataset.i ?? -1); if (i >= 0 && i !== pick && !drag) { pick = i; for (const el of over.querySelectorAll<HTMLElement>(".box")) { el.setAttribute("aria-pressed", String(+el.dataset.i! === i)); el.querySelector(".grip")?.remove(); } over.querySelector(`[data-i="${i}"]`)?.insertAdjacentHTML("beforeend", '<i class="grip"></i>'); tools(); } });
  over.addEventListener("keydown", (e) => {
    const d = e.key === "Delete" || e.key === "Backspace" ? "out" : ({ ArrowLeft: e.shiftKey ? "narrower" : "left", ArrowRight: e.shiftKey ? "wider" : "right", ArrowUp: e.shiftKey ? "shorter" : "up", ArrowDown: e.shiftKey ? "taller" : "down" } as Record<string, string>)[e.key]; if (!d || pick < 0) return; e.preventDefault(); const i = pick; act(d); over.querySelector<HTMLElement>(`[data-i="${Math.min(i, boxes().length - 1)}"]`)?.focus({ preventScroll: true });
  });
  $("chosen").addEventListener("click", (e) => { const d = (e.target as HTMLElement).dataset.do; if (d) { act(d); $("chosen").querySelector<HTMLElement>(`[data-do="${d}"]`)?.focus({ preventScroll: true }); } });
  $("chosen").addEventListener("input", (e) => { const t = e.target as HTMLInputElement, b = boxes()[pick]; if (!b) return; if (t.id === "own") { b.o = t.value; keep(); look(); } if (t.id === "of") { mark(); b.p = t.value as "m"; draw(); $("of").focus(); } if (t.id === "what") { mark(); b.o = t.value; draw(); $("what").focus(); } });
  $("pages").addEventListener("click", (e) => { const v = (e.target as HTMLElement).dataset.page; if (!v) return; pick = -1; if (v === "new") change(() => { P().pages.splice(page + 1, 0, []); page++; }); else if (v === "off") change(() => { P().pages.splice(page, 1); page = Math.max(0, page - 1); }); else { page = +v; draw(); } });
  $("undo").addEventListener("click", () => { const s = past.pop(); if (!s) return; K.plan = JSON.parse(s); page = Math.min(page, P().pages.length - 1); pick = -1; $<HTMLButtonElement>("undo").disabled = !past.length; settings(); draw(); });

  // ---- What to begin from, and what to add ----
  const begin = $<HTMLSelectElement>("begin"), starts = () => { begin.innerHTML = `<optgroup label="Ready to use">${PLANS.map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join("")}<option value="empty">An empty page</option></optgroup>${Object.keys(K.mine).length ? `<optgroup label="Yours">${Object.keys(K.mine).map((k) => `<option value="my:${esc(k)}">${esc(k)}</option>`).join("")}</optgroup>` : ""}`; begin.value = K.began; if (begin.selectedIndex < 0) begin.value = "one"; $("forget").hidden = !K.began.startsWith("my:"); };
  begin.addEventListener("change", () => { const v = begin.value; change(() => { K.began = v; K.plan = v === "empty" ? { pages: [[]] } : v.startsWith("my:") ? copy(K.mine[v.slice(3)]) : copy(PLANS.find((p) => p.id === v)!); page = 0; pick = -1; }); settings(); starts(); if (mate < 0 && P().pages.flat().some((b) => boxOf(b.id)?.two)) wants(); });
  $("keep").addEventListener("click", () => { const t = $<HTMLInputElement>("called").value.trim().slice(0, 40); if (!t) { $("called").focus(); return; } K.mine[t] = copy(P()); K.began = "my:" + t; keep(); starts(); said.textContent = `Kept on this device as “${t}”.`; });
  $("forget").addEventListener("click", () => { delete K.mine[K.began.slice(3)]; K.began = "one"; keep(); starts(); said.textContent = "Removed from this device."; });
  const groups = [...new Set(BOXES.map((b) => b.group))]; $("shelf").innerHTML = groups.map((g, i) => `<details${i === 1 ? " open" : ""}><summary>${esc(g)}</summary><div>${BOXES.filter((b) => b.group === g).map((b) => `<button type="button" data-add="${b.id}">${esc(b.name)}</button>`).join("")}</div></details>`).join("");
  $("shelf").addEventListener("click", (e) => { const id = (e.target as HTMLElement).dataset.add; if (id) add(id); });

  // ---- The paper and the names ----
  const wide = $<HTMLInputElement>("wide"), border = $<HTMLInputElement>("border"), style = $<HTMLSelectElement>("style"), lang = $<HTMLSelectElement>("names"), ayan = $<HTMLSelectElement>("ayan"), from = $<HTMLInputElement>("from"), lines = $<HTMLInputElement>("from-lines");
  const settings = () => { wide.checked = !!P().wide; border.checked = !!P().border; style.value = K.style; lang.value = K.lang; ayan.value = K.ayan; from.value = K.from; lines.value = K.lines; };
  wide.addEventListener("change", () => change(() => { P().wide = wide.checked; P().pages.forEach((l) => l.forEach(held)); })); border.addEventListener("change", () => change(() => { P().border = border.checked; }));
  style.addEventListener("change", () => { K.style = style.value; draw(); }); lang.addEventListener("change", () => { K.lang = lang.value; said.textContent = "Fetching the letters of this language"; draw(); }); ayan.addEventListener("change", () => { K.ayan = ayan.value; draw(); });
  from.addEventListener("input", () => { K.from = from.value.trim().slice(0, 60); keep(); look(); }); lines.addEventListener("input", () => { K.lines = lines.value.trim().slice(0, 120); keep(); look(); });

  // ---- Whose sheet ----
  const whose = $<HTMLSelectElement>("whose"), with_ = $<HTMLSelectElement>("mate"), input = wire("me"), other = $("other"), list = () => { whose.innerHTML = people.map((p, i) => `<option value="${i}">${esc(p.name || "The last birth you gave")}, ${esc(when(p.birth))}${sample && i === 0 ? " (a sample)" : ""}</option>`).join("") + '<option value="new">Another birth</option>'; whose.value = String(at); with_.innerHTML = `<option value="-1">No one else</option>${people.map((p, i) => (i === at ? "" : `<option value="${i}">${esc(p.name || (i === 0 ? "The last birth you gave" : "A birth you gave"))}, ${esc(when(p.birth))}</option>`)).join("")}<option value="new">Another birth</option>`; if (mate === at) mate = -1; with_.value = String(mate); $("role").hidden = $("mate-name").hidden = mate < 0; $<HTMLInputElement>("whose-name").value = people[at].name; $<HTMLInputElement>("mate-name").value = people[mate]?.name ?? ""; (["groom", "bride"] as const).forEach((r) => { $<HTMLInputElement>(`first-${r}`).checked = first === r; }); $("first-name").textContent = people[at].name || "The first"; $("every").hidden = people.length < 2 || mate >= 0; $("every-n").textContent = String(people.length); };
  whose.addEventListener("change", () => { other.hidden = whose.value !== "new"; adding = "whose"; if (whose.value !== "new") { at = +whose.value; list(); tools(); look(); } else other.querySelector<HTMLElement>("input,select")?.focus(); });
  with_.addEventListener("change", () => { other.hidden = with_.value !== "new"; adding = "mate"; if (with_.value !== "new") { mate = +with_.value; said.textContent = ""; list(); tools(); look(); } else other.querySelector<HTMLElement>("input,select")?.focus(); });
  for (const id of ["whose", "mate"] as const) { const el = $<HTMLInputElement>(`${id}-name`); el.addEventListener("input", () => { people[id === "whose" ? at : mate].name = el.value.trimStart().slice(0, 60); $("first-name").textContent = people[at].name || "The first"; look(); }); el.addEventListener("change", () => { list(); tools(); }); }
  $("role").addEventListener("change", () => { first = $<HTMLInputElement>("first-bride").checked ? "bride" : "groom"; tools(); look(); });
  other.addEventListener("submit", async (e) => { e.preventDefault(); const b = await input.read(); if (!b) return; if (b.unknown) { $("me-error").textContent = "A sheet needs the time of birth."; return; } save(adding === "mate" ? "b" : "me", b); people.push({ name: $<HTMLInputElement>("name").value.trim().slice(0, 60), birth: b }); if (adding === "mate") mate = people.length - 1; else at = people.length - 1; $<HTMLInputElement>("name").value = ""; said.textContent = ""; tools(); other.hidden = true; list(); look(); });

  // ---- Paper ----
  $("make").addEventListener("click", () => {
    if ($("make").hasAttribute("aria-busy")) return; const every = $<HTMLInputElement>("all").checked && people.length > 1 && mate < 0, who = every ? people : [people[at]]; $("make").setAttribute("aria-busy", "true"); said.textContent = every ? `Setting ${people.length} sheets` : "Setting the page"; $("done").hidden = true;
    paper = (m) => { paper = null; $("make").removeAttribute("aria-busy"); if (!("pdf" in m)) return; const file = new File([m.pdf as BlobPart], `${(every ? "sheets" : [people[at].name, mate >= 0 ? people[mate].name : ""].map((t) => t.trim()).filter(Boolean).join(" and ") || (mate >= 0 ? "two charts" : "sheet")).replace(/[^\p{L}\p{N} ]/gu, "")} ${every ? "" : when(people[at].birth)}.pdf`.replace(/\s+\./, "."), { type: "application/pdf" }); if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(file); said.textContent = ""; $("done").hidden = false;
      $<HTMLAnchorElement>("open").href = $<HTMLAnchorElement>("save").href = url; $<HTMLAnchorElement>("save").download = file.name; const s = $<HTMLButtonElement>("share"); s.hidden = !navigator.canShare?.({ files: [file] }); s.onclick = () => void navigator.share({ files: [file], title: file.name }).catch(() => {}); $("open").focus({ preventScroll: true }); };
    const send = () => { if (busy) { setTimeout(send, 60); return; } busy = true; worker!.postMessage(ask("pdf", who)); }; send();
  });
  let sized = 0; new ResizeObserver(() => { if (Math.abs(stage.clientWidth - sized) > 40) { sized = stage.clientWidth; look(); } }).observe(stage);
  if (mate >= 0 && !P().pages.flat().some((b) => boxOf(b.id)?.two)) { mark(); K.plan = copy(PLANS.find((p) => p.id === "match")!); K.began = "match"; }
  said.textContent = "Fetching the typesetter, once"; settings(); starts(); list(); draw(false);
}
