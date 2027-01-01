import { PLANET_SYSTEMS, planetSystem, subSpans, type Span } from "@astroganit/engine/deep/periods.ts";
import { SIGN_SYSTEMS, signSubSpans, signSystem, type SignSpan } from "@astroganit/engine/deep/sign-periods.ts";
import { GRAHAS, type Graha } from "@astroganit/engine";
import { esc, HUE, type Ctx, type View } from "../view.ts";

type Any = { start: number; end: number; level: number; key: string; name: string; hue: string; raw: Span | SignSpan };
const isSign = (id: string) => SIGN_SYSTEMS.some((s) => s.id === id);
const two = (id: string) => (isSign(id) && PLANET_SYSTEMS.some((s) => s.id === id) ? "s:" + id : id), bare = (id: string) => id.replace(/^s:/, "");
function wrap(x: Ctx, s: Span | SignSpan): Any {
  if ("sign" in s) return { start: s.start, end: s.end, level: s.level, key: String(s.sign), name: x.L.rashi[s.sign], hue: `color-mix(in srgb, var(--mark) ${s.sign % 2 ? 26 : 12}%, transparent)`, raw: s };
  const g = (s.graha ?? s.lord) as Graha, planet = GRAHAS.includes(s.lord as Graha);
  return { start: s.start, end: s.end, level: s.level, key: s.lord, name: s.kind === "sign" ? x.L.rashi[+s.lord] : planet ? x.L.graha[s.lord as Graha] : s.lord === "As" ? "Ascendant" : s.kind === "star" ? x.L.nak[+s.lord] ?? s.lord : s.lord, hue: HUE[g] ?? "var(--line)", raw: s };
}
const top = (x: Ctx, id: string): Any[] => (id.startsWith("s:") || (isSign(id) && !PLANET_SYSTEMS.some((s) => s.id === id)) ? signSystem(bare(id)).periods(x.c) : planetSystem(id).periods(x.c, { eph: x.eph, day: x.day })).map((s) => wrap(x, s));
const under = (x: Ctx, id: string, a: Any): Any[] => { try { return ("sign" in a.raw ? signSubSpans(bare(id), x.c, a.raw) : subSpans(planetSystem(id), a.raw, x.c, { eph: x.eph, day: x.day })).map((s) => wrap(x, s)); } catch { return []; } };
const ALL: [string, string][] = [...PLANET_SYSTEMS.map((s) => [s.id, s.name] as [string, string]), ...SIGN_SYSTEMS.map((s) => [two(s.id), `${s.name} (signs)`] as [string, string])];
const line = (x: Ctx, a: Any, path: string, open: boolean) => `<li class="${x.now >= a.start && x.now < a.end ? "on" : ""}" style="--c:${a.hue}"><button type="button" data-path="${esc(path)}" aria-expanded="${open}"><b>${esc(a.name)}</b><time>${a.level > 3 ? `${x.date(a.start)}, ${x.time(a.start)}` : x.date(a.start)}</time><time>${x.date(a.end)}</time><span>${long(a.end - a.start)}</span></button>`;
const long = (ms: number) => { const d = ms / 864e5; return d >= 365 ? `${(d / 365.25).toFixed(1)} y` : d >= 45 ? `${(d / 30.44).toFixed(1)} mo` : d >= 2 ? `${d.toFixed(0)} d` : `${(d * 24).toFixed(0)} h`; };
export const VIEW: View = {
  id: "periods", name: "Periods", about: "", group: "Time", size: "m", moves: true,
  options: [{ id: "system", name: "System", of: ALL }],
  draw(x, o) {
    if (x.who.birth.unknown) return `<p class="soft">Periods need a time of birth.</p>`;
    const id = o.system ?? "vimshottari", sys = isSign(bare(id)) && (id.startsWith("s:") || !PLANET_SYSTEMS.some((s) => s.id === id)) ? signSystem(bare(id)) : planetSystem(id), list = x.once("per." + id, () => top(x, id)), a = (sys.applies?.(x.c, { eph: x.eph, day: x.day } as never) ?? { applies: true }) as { applies: boolean | null; why?: string; reason?: string };
    if (!list.length) return `<p class="soft">This system gives no periods for this birth. ${esc(a.why ?? a.reason ?? "")}</p>`;
    // What is open: the path the reader chose, or else the way down to the needle, two levels.
    const now = list.findIndex((p) => x.now >= p.start && x.now < p.end), open = o.open !== undefined && o.openFor === id ? o.open.split("/").filter(Boolean).map(Number) : now >= 0 ? [now] : [];
    const draw = (items: Any[], depth: number, path: string): string => `<ol>${items.map((p, i) => { const on = open[depth] === i, kids = on && p.level < 6 ? under(x, id, p) : []; return line(x, p, `${path}${i}`, on) + (kids.length ? draw(kids, depth + 1, `${path}${i}/`) : "") + "</li>"; }).join("")}</ol>`;
    return `${a.applies === false ? `<p class="care cap">The books keep this system for other births. ${esc(a.why ?? a.reason ?? "")}</p>` : ""}<div class="scroll tree">${draw(list, 0, "")}</div><p class="soft cap">${esc(sys.source.split(/(?<=\.)\s/)[0].slice(0, 180))}</p>`;
  },
  wire(el, _x, o, set) { el.querySelectorAll<HTMLElement>("[data-path]").forEach((b) => b.addEventListener("click", () => { const p = b.dataset.path!, up = p.split("/").slice(0, -1).join("/"); set({ open: b.getAttribute("aria-expanded") === "true" ? up : p, openFor: o.system ?? "vimshottari" }); })); },
};
