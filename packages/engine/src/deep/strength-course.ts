/** The seven planets' own strength in the sky, day after day: Shadbala of the chart of each sunrise over one place. It says when a planet is fit to carry a matter begun under it. */
import { DEFAULTS, type Settings } from "../chart.ts";
import { dayFacts } from "../depth.ts";
import type { Ephemeris } from "../ephemeris.ts";
import { jdFromMs } from "../time.ts";
import type { Graha } from "../zodiac.ts";
import { INK } from "./paths.ts";
import { sunriseChart } from "./returns.ts";
import { shadbalaLedger, TARAS } from "./strength.ts";

type Tara = (typeof TARAS)[number];
export interface CourseDay { ms: number; /** Strength as a share of what Parashara asks: 1 is enough. */ ratio: Record<Tara, number>; back: Tara[]; burnt: Tara[] }
export interface Course { days: CourseDay[]; /** The day each planet stands highest and lowest in the stretch. */ best: Record<Tara, number>; worst: Record<Tara, number> }
export async function strengthCourse(eph: Ephemeris, from: number, to: number, place: { lat: number; lon: number }, o: { settings?: Settings; step?: number; offsetSeconds?: number } = {}): Promise<Course> {
  const s = o.settings ?? DEFAULTS, step = (o.step ?? 1) * 864e5, days: CourseDay[] = []; await eph.cover(jdFromMs(from) - 40, jdFromMs(to) + 40);
  for (let t = from; t <= to; t += step) {
    const c = await sunriseChart(eph, t, place, s), day = c && dayFacts(eph, c.chart, o.offsetSeconds ?? Math.round(place.lon * 240)); if (!c || !day) continue;
    const led = shadbalaLedger(c.chart, day); days.push({ ms: c.at, ratio: Object.fromEntries(TARAS.map((g) => [g, led.planets[g].ratio])) as Record<Tara, number>, back: TARAS.filter((g) => g !== "Su" && g !== "Mo" && c.chart.p[g].retro), burnt: TARAS.filter((g) => c.chart.p[g].combust) });
  }
  const end = (f: (a: number, b: number) => boolean) => Object.fromEntries(TARAS.map((g) => [g, days.reduce((w, d) => (w === null || f(d.ratio[g], w.ratio[g]) ? d : w), null as CourseDay | null)?.ms ?? from])) as Record<Tara, number>;
  return { days, best: end((a, b) => a > b), worst: end((a, b) => a < b) };
}

// ---------------------------------------------------------------- drawing
const W = 900, H = 74, f = (v: number) => v.toFixed(1);
/** Seven strips, one under another. The level line is enough strength; colour stands above it. Under each strip a thick line marks days turned back, a hatched one days lost in the Sun. */
export function courseSvg(r: Course, L: { graha: Record<Graha, string>; when: (ms: number) => string }): { inner: string; words: { k: string; t: string; x: number; y: number }[]; box: [number, number, number, number] } {
  const a = r.days[0].ms, z = r.days.at(-1)!.ms, x = (ms: number) => ((ms - a) / (z - a || 1)) * W, words: { k: string; t: string; x: number; y: number }[] = []; let s = "";
  const all = r.days.flatMap((d) => TARAS.map((g) => d.ratio[g])), top = Math.max(1.3, ...all), low = Math.min(0.7, ...all), y = (v: number) => ((top - v) / (top - low)) * (H - 14);
  TARAS.forEach((g, i) => {
    const o = i * (H + 8), one = y(1), pts = r.days.map((d) => [x(d.ms), y(d.ratio[g])]), line = pts.map((p, k) => `${k ? "L" : "M"}${f(p[0])} ${f(p[1])}`).join(""), id = `up-${g}`;
    s += `<g transform="translate(0 ${o})"><clipPath id="${id}"><rect width="${W}" height="${f(one)}"/></clipPath><path d="${line}V${f(one)}H0Z" fill="${INK[g]}" fill-opacity="0.85" clip-path="url(#${id})"/><path d="${line}" fill="none" stroke="${INK[g]}" stroke-width="2"/><path d="M0 ${f(one)}H${W}" stroke="currentColor" stroke-width="1" stroke-dasharray="4 4" stroke-opacity="0.6"/>`;
    const span = (has: (d: CourseDay) => boolean, draw: (p: number, q: number) => string) => { let b = -1; r.days.forEach((d, k) => { if (has(d)) { if (b < 0) b = k; } if (b >= 0 && (!has(d) || k === r.days.length - 1)) { s += draw(x(r.days[b].ms), x(d.ms)); b = -1; } }); };
    span((d) => d.back.includes(g), (p, q) => `<path d="M${f(p)} ${H - 9}H${f(Math.max(q, p + 2))}" stroke="${INK[g]}" stroke-width="4"/>`); span((d) => d.burnt.includes(g), (p, q) => `<path d="M${f(p)} ${H - 3}H${f(Math.max(q, p + 2))}" stroke="${INK.Su}" stroke-width="4" stroke-dasharray="2 3"/>`);
    s += "</g>"; words.push({ k: "name", t: L.graha[g], x: -10, y: o + one });
  });
  const h = TARAS.length * (H + 8); let last = ""; for (const d of r.days) { const w = L.when(d.ms); if (w !== last) { if (last || d === r.days[0]) { const p = x(d.ms); if (last) s += `<path d="M${f(p)} 0V${h - 8}" stroke="currentColor" stroke-opacity="0.18"/>`; if (p < W - 30) words.push({ k: "when", t: w, x: p + 4, y: h + 6 }); } last = w; } }
  return { inner: s, words, box: [-110, -6, W + 120, h + 24] };
}
