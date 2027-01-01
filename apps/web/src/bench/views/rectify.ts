import { MATTERS, matter } from "@astroganit/engine/deep/agree.ts";
import type { LifeEvent, Rectified } from "@astroganit/engine/deep/rectify.ts";
import type { Job, Told } from "../rectify.worker.ts";
import { esc, type Ctx, type View } from "../view.ts";

interface Row { m: string; d: string; b: string }
const rowsOf = (s?: string): Row[] => { try { const r = JSON.parse(s ?? "") as Row[]; if (Array.isArray(r) && r.length) return r.slice(0, 20); } catch {} return [{ m: "marriage", d: "", b: "10" }, { m: "work", d: "", b: "10" }, { m: "children", d: "", b: "10" }]; };
const BLUR: [string, string][] = [["3", "to the day"], ["10", "within a few days"], ["30", "to the month"], ["120", "to the season"]];
const found = new Map<string, Rectified>(); let busy: Worker | null = null;
const keyOf = (x: Ctx, rows: Row[], w: string) => `${x.c.ms}|${w}|${JSON.stringify(rows.filter((r) => r.d))}`;
function picture(x: Ctx, r: Rectified): string {
  const W = 1000, H = 150, a = r.fits[0].ms, z = r.fits[r.fits.length - 1].ms, lo = Math.min(...r.fits.map((f) => f.score)), hi = Math.max(...r.fits.map((f) => f.score)), at = (ms: number) => ((ms - a) / (z - a)) * W, y = (s: number) => H - 8 - ((s - lo) / (hi - lo || 1)) * (H - 24), turns = r.fits.filter((f, i) => i && f.ascSign !== r.fits[i - 1].ascSign);
  return `<div class="fitplot"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="How well each minute fits the dates given">${r.stretches.slice(0, 3).map((s, i) => `<rect x="${at(s.from)}" width="${Math.max(4, at(s.to) - at(s.from))}" y="0" height="${H}" class="best b${i}"/>`).join("")}${turns.map((t) => `<path d="M${at(t.ms)} 0V${H}" class="turn"/>`).join("")}<path d="M0 ${y(Math.max(lo, Math.min(hi, r.usual)))}H${W}" class="usual"/><path d="M${r.fits.map((f) => `${at(f.ms).toFixed(1)} ${y(f.score).toFixed(1)}`).join("L")}" class="line"/><path d="M${at(x.c.ms)} 0V${H}" class="now"/></svg><p class="ends"><span>${x.time(a)}</span><span>time given ${x.time(x.c.ms)}</span><span>${x.time(z)}</span></p></div>`;
}
function answer(x: Ctx, r: Rectified): string {
  const say = r.chance < 0.05 ? "These dates point to a time." : r.chance < 0.2 ? "These dates lean toward a time, but not firmly." : "These dates do not single out a time. More dates, or surer ones, may.", b = r.stretches[0];
  return `<div class="verdict ${r.chance < 0.05 ? "yes" : ""}"><p><b>${say}</b></p><p>Made-up dates fit some minute this well ${r.chance < 0.01 ? "less than 1 time" : `${Math.round(r.chance * 100)} times`} in 100.</p>${r.chance < 0.2 ? `<p class="big">${x.time(b.from)} to ${x.time(b.to)}</p><p>${esc(x.L.rashi[b.ascSign])} rising, best at ${x.time(b.best)}. The time given was ${x.time(x.c.ms)}.</p>` : ""}</div>${picture(x, r)}<p class="soft cap">Height is how well the lords running on your dates belong to what happened, over ${r.systems.length} ways of counting. The dashed line is what chance gives. Upright lines are where the rising sign changes.</p>
    <h3>${"At the best minute, date by date"}</h3><ul class="backers plain">${r.events.map((e) => `<li><h4>${esc(matter(e.event.matter).event)}, ${x.date(e.event.ms)}: ${Math.round(e.score * 100)} of 100</h4><p>${e.by.slice(0, 3).map((k) => `<b>${esc(k.name)}</b> ${k.lords.map((l, i) => `${esc(l.kind === "sign" ? x.L.rashi[+l.id] : x.L.graha[l.id as never] ?? l.id)}${k.why[i] ? ` (${esc(k.why[i])})` : ""}`).join(", ")}`).join("<br>")}${e.transit ? `<br>${esc(e.transit)}` : ""}</p></li>`).join("")}</ul>`;
}
export const VIEW: View = {
  id: "rectify", name: "Find the birth time", about: "", group: "Finding", size: "l",
  options: [{ id: "w", name: "How far to look", of: [["60", "An hour either side"], ["30", "Half an hour either side"], ["120", "Two hours either side"], ["15", "A quarter of an hour either side"]] }],
  draw(x, o) {
    if (x.who.birth.unknown) return `<p class="soft">Give the time you have, even a rough one, and this will search round it.</p>`;
    const rows = rowsOf(o.events), r = found.get(keyOf(x, rows, o.w ?? "60"));
    return `<div class="two wide"><div><p>Give dates of things that have already happened. Each minute round the birth time is made into a chart, and asked whether its periods belong to what came.</p><div class="dates">${rows.map((e, i) => `<div data-i="${i}"><select aria-label="What happened" data-k="m">${MATTERS.map((m) => `<option value="${m.id}"${m.id === e.m ? " selected" : ""}>${esc(m.event)}</option>`).join("")}</select><input type="date" aria-label="When" data-k="d" value="${esc(e.d)}"><select aria-label="How sure" data-k="b">${BLUR.map(([k, n]) => `<option value="${k}"${k === e.b ? " selected" : ""}>${n}</option>`).join("")}</select><button type="button" data-k="off" aria-label="Remove">✕</button></div>`).join("")}</div><p class="join"><button type="button" class="btn-quiet tiny" data-more>Add a date</button><button type="button" class="btn tiny" data-run>Search</button></p><p class="bar" hidden></p><p class="soft cap">Four or more dates of different kinds work best. Nothing leaves this device.</p></div><div>${r ? answer(x, r) : ""}</div></div>`;
  },
  wire(el, x, o, set) {
    const rows = rowsOf(o.events), put = () => { o.events = JSON.stringify(rows); set({ events: o.events }); };
    el.querySelector(".dates")?.addEventListener("change", (e) => { const t = e.target as HTMLInputElement, i = Number(t.closest<HTMLElement>("[data-i]")!.dataset.i); rows[i][t.dataset.k as keyof Row] = t.value; if (t.type !== "date" || t.value.length === 10) put(); });
    el.querySelector(".dates")?.addEventListener("click", (e) => { const t = e.target as HTMLElement; if (t.dataset.k !== "off") return; rows.splice(Number(t.closest<HTMLElement>("[data-i]")!.dataset.i), 1); put(); });
    el.querySelector("[data-more]")?.addEventListener("click", () => { rows.push({ m: "home", d: "", b: "10" }); put(); });
    el.querySelector("[data-run]")?.addEventListener("click", () => {
      const bar = el.querySelector<HTMLElement>(".bar")!, events: LifeEvent[] = rows.filter((r) => /^\d{4}-\d\d-\d\d$/.test(r.d)).map((r) => ({ matter: r.m, ms: Date.parse(r.d + "T06:30:00Z"), blur: Number(r.b) })); bar.hidden = false;
      if (events.length < 2) { bar.textContent = "Add at least two dates."; return; }
      if (events.some((e) => e.ms <= x.c.ms)) { bar.textContent = "One of the dates is before the birth."; return; }
      busy?.terminate(); busy = new Worker(new URL("../rectify.worker.ts", import.meta.url), { type: "module" }); bar.textContent = "Trying each minute";
      busy.onmessage = ({ data }: MessageEvent<Told>) => { if ("done" in data) { bar.style.setProperty("--at", `${Math.round(data.done * 100)}%`); return; } busy?.terminate(); busy = null; if ("error" in data) { bar.textContent = data.error; return; } found.set(keyOf(x, rows, o.w ?? "60"), data.result); set({}); };
      busy.postMessage({ at: { ms: x.c.ms, lat: x.c.lat, lon: x.c.lon }, events, options: { window: Number(o.w ?? 60), step: 60, trials: 200, settings: x.s, offsetSeconds: x.offset } } satisfies Job);
    });
  },
};
