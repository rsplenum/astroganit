/** The question at the head of the evidence page, asked and answered in the browser. */
import { DaySky } from "@astroganit/engine/deep/lives.ts";
import { answer, ask, SUBJECTS, ways, type Clause, type Group } from "./lives.ts";
import { esc } from "./today.ts";
export function start() {
  const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T, groups = JSON.parse($("words").textContent!) as Group[], who = $<HTMLSelectElement>("group"), list = $("clauses"), more = $<HTMLButtonElement>("more"), out = $("answer"), kept = new Map<string, Promise<Uint8Array>>();
  const get = (f: string) => { let p = kept.get(f); if (!p) { p = fetch(`/lives/${f}.gz`).then(async (r) => { if (!r.ok) throw new Error("The births did not load. Check your connection and try again."); return new Uint8Array(await new Response(r.body!.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()); }); p.catch(() => kept.delete(f)); kept.set(f, p); } return p; };
  let clauses: Clause[] = [{ who: "Ma", how: "sign", what: "own" }], turn = 0;
  const from = new URLSearchParams(location.hash.slice(1)), g0 = from.get("g"), c0 = from.getAll("c").map((x) => x.split(".")).map(([who, how, what]) => ({ who, how, what })).filter((c) => SUBJECTS.some(([s]) => s === c.who) && ways(c.who).some((w) => w.id === c.how && w.of.some(([v]) => v === c.what))).slice(0, 3);
  if (g0 && groups.some((g) => g.id === g0)) who.value = g0; if (c0.length) clauses = c0;
  const opts = (l: [string, string][], now: string) => l.map(([v, n]) => `<option value="${v}"${v === now ? " selected" : ""}>${esc(n)}</option>`).join("");
  const draw = () => {
    list.innerHTML = clauses.map((c, i) => { const w = ways(c.who), h = w.find((x) => x.id === c.how)!; return `<span class="clause" data-i="${i}">${i ? "and " : ""}<select class="word" data-k="who" aria-label="Planet or day">${opts(SUBJECTS, c.who)}</select> ${w.length > 1 ? `<select class="word" data-k="how" aria-label="How it stands">${opts(w.map((x) => [x.id, x.name]), c.how)}</select>` : w[0].name} <select class="word" data-k="what" aria-label="Where">${opts(h.of, c.what)}</select>${i ? `<button type="button" class="drop" aria-label="Take this away">✕</button>` : ""}</span>`; }).join(" ");
    more.hidden = clauses.length > 2;
  };
  async function work() {
    const my = ++turn, g = groups.find((x) => x.id === who.value)!; history.replaceState(null, "", `#${new URLSearchParams([["g", g.id], ...clauses.map((c) => ["c", `${c.who}.${c.how}.${c.what}`])])}`);
    try { const sun = clauses.every((c) => c.who === "Su"), [sky, mine, ...rest] = await Promise.all([get("sky"), get(g.id), ...(sun ? groups.filter((x) => x.id !== g.id && x.id !== "india" && x.n > 5000).map((x) => get(x.id)) : [])]); if (my === turn) out.innerHTML = answer(ask(new DaySky(sky), clauses, mine, rest), g, clauses); } catch (e) { if (my === turn) out.textContent = e instanceof Error ? e.message : String(e); }
  }
  list.addEventListener("change", (e) => { const s = e.target as HTMLSelectElement, i = Number(s.closest<HTMLElement>(".clause")!.dataset.i), k = s.dataset.k as keyof Clause, c = clauses[i]; c[k] = s.value; const w = ways(c.who); let h = w.find((x) => x.id === c.how); if (!h) { h = w[0]; c.how = h.id; } if (!h.of.some(([v]) => v === c.what)) c.what = h.of[0][0]; draw(); list.querySelector<HTMLElement>(`[data-i="${i}"] [data-k="${k}"]`)?.focus(); void work(); });
  list.addEventListener("click", (e) => { const b = (e.target as HTMLElement).closest(".drop"); if (b) { clauses.splice(Number(b.closest<HTMLElement>(".clause")!.dataset.i), 1); draw(); void work(); } });
  more.addEventListener("click", () => { clauses.push({ who: "Ju", how: "with", what: "Mo" }); draw(); void work(); }); who.addEventListener("change", () => void work());
  draw(); void work();
}
