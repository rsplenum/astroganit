import { GRAHAS, NAKSHATRAS, running, timed, TITHIS, vimshottari, YOGAS_27, type Chart, type Graha } from "@astroganit/engine";
import { lunarReturn, planetReturns, shared, pravesha, progression, type PraveshaKind } from "@astroganit/engine/deep/returns.ts";
import { kundli } from "../../lib/draw.ts";
import { drawing, esc, HUE, table, th, type Ctx, type View } from "../view.ts";
import { words } from "./chart.ts";
const YEAR = 365.2564 * 864e5;
interface Round { title: string; why: string; start: number; end: number; chart: Chart; /** Later and earlier ones to step to. */ more?: [string, number][] }
/** The year of life at the needle, by a count whose years do not begin on the Sun's own birthday. */
async function yearly(x: Ctx, kind: PraveshaKind): Promise<Round> {
  let age = Math.max(0, Math.floor((x.now - x.c.ms) / YEAR)), t = await pravesha(x.eph, x.c, kind, age);
  if (x.now >= t.end) t = await pravesha(x.eph, x.c, kind, ++age); else if (x.now < t.start && age > 0) t = await pravesha(x.eph, x.c, kind, --age);
  const k = Math.floor(t.angle / (kind === "tithi" ? 12 : 360 / 27)), name = kind === "tithi" ? (k === 29 ? "Amavasya" : k === 14 ? "Purnima" : `${k < 15 ? "Shukla" : "Krishna"} ${TITHIS[k % 15]}`) : kind === "yoga" ? YOGAS_27[k] : x.L.nak[k] ?? NAKSHATRAS[k];
  return { title: `Year ${age + 1} of life`, why: `It opens when the ${kind === "tithi" ? "Moon stands as far from the Sun" : kind === "yoga" ? "Sun and Moon add to the same sum" : "Moon stands in the same place"} as at birth, in ${esc(name)}, nearest the Sun's own return.${t.sameSign ? "" : " This year that never happened while the Sun was in its birth sign, so the nearest time is taken."}`, start: t.start, end: t.end, chart: t.chart, more: t.months.map((m, i) => [`Month ${i + 1}`, m]) };
}
const planet = (g: Graha) => async (x: Ctx): Promise<Round | string> => {
  const r = await planetReturns(x.eph, x.c, g, x.now - 1, x.now + 1), name = esc(x.L.graha[g]), all = await planetReturns(x.eph, x.c, g, x.c.ms, x.c.ms + 100 * YEAR), more = all.map((q) => [th(q.cycle), q.start] as [string, number]);
  if (!r.length) return !all.length || x.now >= all[0].start ? `<p>The return of ${name} that runs now, or the one after it, lies past 2149, where our tables end.</p>${steps(more, x)}` : `<p>${name} has not yet come back to its birth place. It first does on ${x.date(all[0].start)}.</p>${steps(more, x)}`;
  const q = r[0]; return { title: `The ${th(q.cycle)} return of ${name}`, why: `${name} stands where it stood at birth.${q.passes.length > 1 ? ` It turned back and crossed the place ${q.passes.length} times: ${q.passes.map((p) => x.date(p.at)).join(", ")}. The first is used.` : ""}`, start: q.start, end: q.end, chart: x.cast(q.start), more };
};
const KINDS: Record<string, [string, (x: Ctx) => Promise<Round | string>]> = {
  "": ["Birth tithi, each year", (x) => yearly(x, "tithi")], star: ["Birth star, each year", (x) => yearly(x, "nakshatra")], yoga: ["Birth yoga, each year", (x) => yearly(x, "yoga")],
  moon: ["The Moon, each month", async (x) => { const r = await lunarReturn(x.eph, x.c, x.now); return { title: "The Moon's return", why: "The Moon stands on her birth degree. The chart speaks of the month that follows.", start: r.at, end: r.end, chart: r.chart }; }],
  Ju: ["Jupiter, every 12 years", planet("Ju")], Sa: ["Saturn, every 29 years", planet("Sa")], Ra: ["Rahu, every 18 years", planet("Ra")],
  great: ["Opening of the great period", (x) => opening(x, 0)], sub: ["Opening of the sub-period", (x) => opening(x, 1)], third: ["Opening of the third period", (x) => opening(x, 2)],
  grown: ["A degree of the Sun for a year", async (x) => { const age = Math.max(0, Math.floor((x.now - x.c.ms) / YEAR)), p = await progression(x.eph, x.c, age); return { title: `Age ${age}, grown from birth`, why: `The sky of ${x.date(p.at)}, when the Sun had gone ${age} degrees from its birth place: one for each year lived.`, start: x.c.ms + age * YEAR, end: x.c.ms + (age + 1) * YEAR, chart: p.chart }; }],
};
/** The sky at the minute a period begins. Vimshottari, from the Moon. */
async function opening(x: Ctx, level: number): Promise<Round | string> {
  const r = running(x.maha, x.now, 3); if (!timed(x.c) || x.who.birth.unknown) return "<p>Periods need a time of birth.</p>"; if (!r[level]) return "<p>The needle stands outside the 120 years.</p>";
  const p = r[level]; if (p.start < x.c.ms) return `<p>The period of ${esc(x.L.graha[p.lord])} was already running at birth, so it has no opening chart.</p>`;
  await x.sky(p.start); return { title: r.slice(0, level + 1).map((q) => esc(x.L.graha[q.lord])).join(", "), why: "The sky over the birthplace at the minute this period began. Its lord's place here colours the whole period.", start: p.start, end: p.end, chart: x.cast(p.start) };
}
const steps = (l: [string, number][], x: Ctx) => `<div class="steps">${l.map(([n, ms]) => `<button type="button" class="btn-quiet" data-go="${ms + 6e4}">${n}<small>${x.date(ms)}</small></button>`).join("")}</div>`;
export const VIEW: View = {
  id: "returns", name: "Charts that come round", about: "", group: "Time", size: "l", moves: true, timed: true,
  options: [{ id: "as", name: "Chart", of: Object.entries(KINDS).map(([k, [n]]) => [k, n]) }],
  async draw(x, o) {
    const r = await (KINDS[o.as ?? ""] ?? KINDS[""])[1](x); if (typeof r === "string") return r;
    const c = r.chart, name = (g: string) => esc(x.L.graha[g as "Su"]), span = shared(vimshottari(c), c.ms, r.start, r.end), house = (s: number) => ((s - x.c.ascSign + 12) % 12) + 1;
    return `<p class="cap"><b>${r.title}</b>, from ${x.date(r.start)}, ${x.time(r.start)}, to ${x.date(r.end)}. ${r.why}</p>
<div class="two wide"><div>${kundli(drawing(c), x.style, r.title.replace(/<[^>]+>/g, ""), { names: words(x) })}</div><div>
${table(["", "Place", "House here", "House at birth"], [{ cells: ["Ascendant", `${esc(x.L.rashi[c.ascSign])} ${x.deg(c.asc % 30)}`, 1, house(c.ascSign)] }, ...GRAHAS.map((g) => ({ cells: [name(g), `${esc(x.L.rashi[c.p[g].sign])} ${x.deg(c.p[g].deg)}${c.p[g].retro && g !== "Ra" && g !== "Ke" ? " R" : ""}`, c.p[g].house, house(c.p[g].sign)] }))])}</div></div>
<h4>Its span, shared out by Vimshottari</h4>${table(["From", "Planet", "House it holds here"], span.map((p) => ({ mark: x.now >= p.start && x.now < p.end, cells: [`${x.date(p.start)}`, `<i class="dot" style="background:${HUE[p.lord]}"></i>${name(p.lord)}`, c.p[p.lord as "Su"].house] })))}
${r.more?.length ? `<h4>${/^Month/.test(r.more[0][0]) ? "Its months begin" : "In this life"}</h4>${steps(r.more, x)}` : ""}`;
  },
  wire(el, x) { el.querySelectorAll<HTMLElement>("[data-go]").forEach((b) => b.addEventListener("click", () => x.go(Number(b.dataset.go)))); },
};
