/** The roads of the planets through the zodiac over a stretch of time, with the moments they meet the birth chart and one another. */
import type { Chart } from "../chart.ts";
import type { Ephemeris } from "../ephemeris.ts";
import { jdFromMs } from "../time.ts";
import { GRAHAS, type Graha } from "../zodiac.ts";
import { openSky } from "./search.ts";
import { events, type SkyEvent } from "./transit.ts";

export interface Road { graha: Graha; /** Instants and sidereal places, in order. */ points: [ms: number, lon: number][] }
export interface Roads { from: number; to: number; roads: Road[]; /** Meetings with birth planets, meetings of two moving planets, and turnings. */ marks: SkyEvent[] }
const FAST: Graha[] = ["Su", "Me", "Ve", "Ma"];
/** Without `planets`, the quick ones are left out of anything longer than three years, where they would only be scribble, and the Moon always. */
export async function roads(eph: Ephemeris, c: Chart, from: number, to: number, planets?: Graha[]): Promise<Roads> {
  const long = to - from > 3.1 * 365.25 * 864e5, who = planets ?? GRAHAS.filter((g) => g !== "Mo" && !(long && FAST.includes(g))), sky = openSky(eph, c.settings), marks = await events(eph, c, from, to, { planets: who, kinds: ["contact", "meet", "station"], angles: [0], sky }), steps = 480;
  return { from, to, marks, roads: who.map((graha) => { const line = sky.lon(graha); return { graha, points: Array.from({ length: steps + 1 }, (_, i): [number, number] => { const ms = from + ((to - from) * i) / steps; return [ms, line.at(jdFromMs(ms))[0]]; }) }; }) };
}

// ---------------------------------------------------------------- drawing
import type { Word } from "./dome-draw.ts";
export const INK: Record<Graha, string> = { Su: "#b81a36", Mo: "#5f7fae", Ma: "#dd5a2b", Me: "#1a8a5a", Ju: "#c98a00", Ve: "#c23f95", Sa: "#3347b5", Ra: "#6f5b9c", Ke: "#8c6a3a" };
const f = (v: number) => v.toFixed(1), W = 1000, H = 600;
/** Time runs to the right, the zodiac upward from Aries. Birth planets are level lines; a full dot is a planet coming to one, a ring is two planets meeting, a small bar a turning. */
export function roadsSvg(r: Roads, c: Chart, L: { rashi: string[]; tag: Record<Graha, string>; /** Short name of a month or a year. */ when: (ms: number, year: boolean) => string }, now?: number): { inner: string; svg: string; words: Word[]; box: [number, number, number, number] } {
  const x = (ms: number) => ((ms - r.from) / (r.to - r.from)) * W, y = (lon: number) => H - (lon / 360) * H, words: Word[] = [], long = r.to - r.from > 2.2 * 365.25 * 864e5, far = r.to - r.from > 9 * 365.25 * 864e5; let s = `<rect width="${W}" height="${H}" fill="#ffffff"/>`;
  for (let k = 0; k < 12; k++) { if (k % 2) s += `<rect y="${f(y(k * 30 + 30))}" width="${W}" height="${H / 12}" fill="#f3f3fa"/>`; words.push({ k: "sign", t: (L.rashi[k] ?? "").split(" ")[0], x: -8, y: y(k * 30 + 15) }); }
  const d = new Date(r.from), tick = new Date(Date.UTC(d.getUTCFullYear(), long ? 0 : d.getUTCMonth(), 1));
  while (tick.getTime() < r.to) { const t = tick.getTime(), a = x(t), step = long ? 12 : 1; tick.setUTCMonth(tick.getUTCMonth() + step); if (t >= r.from) s += `<path d="M${f(a)} 0V${H}" stroke="#c9cbe0" stroke-width="1"/>`; const b = x(tick.getTime()), mid = (Math.max(0, a) + Math.min(W, b)) / 2; if (Math.min(W, b) - Math.max(0, a) > 34 && !(far && new Date(t).getUTCFullYear() % 2)) words.push({ k: "when", t: L.when(Math.max(t, r.from) + 864e5, long), x: mid, y: H + 14 }); }
  // Birth planets at the right, pushed apart where they would sit on one another.
  const birth = [...GRAHAS].map((g) => ({ g, y: y(c.p[g].lon), t: y(c.p[g].lon) })).sort((p, q) => p.y - q.y);
  for (let n = 0; n < 40; n++) for (let i = 1; i < birth.length; i++) { const gap = birth[i].t - birth[i - 1].t; if (gap < 19) { birth[i].t += (19 - gap) / 2; birth[i - 1].t -= (19 - gap) / 2; } }
  for (const b of birth) { s += `<path d="M0 ${f(b.y)}H${W}L${W + 12} ${f(b.t)}" fill="none" stroke="${INK[b.g]}" stroke-opacity="0.55" stroke-width="1" stroke-dasharray="5 4"/>`; words.push({ k: "birth", t: L.tag[b.g], x: W + 25, y: b.t }); }
  for (const q of r.roads) {
    let path = "", last = -1; for (const [ms, lon] of q.points) { const jump = last >= 0 && Math.abs(lon - last) > 180; path += `${last < 0 || jump ? "M" : "L"}${f(x(ms))} ${f(y(lon))}`; last = lon; }
    s += `<path d="${path}" fill="none" stroke="#ffffff" stroke-width="6" stroke-linejoin="round"/><path d="${path}" fill="none" stroke="${INK[q.graha]}" stroke-width="${["Ju", "Sa", "Ra", "Ke"].includes(q.graha) ? 4 : 2.4}" stroke-linejoin="round"/>`;
  }
  for (const m of r.marks) {
    const a = x(m.ms); if (m.kind === "contact" && m.point && m.point !== "As" && m.point !== "Mc") s += `<circle cx="${f(a)}" cy="${f(y(c.p[m.point].lon))}" r="5" fill="${INK[m.graha]}" stroke="#ffffff" stroke-width="1.4"/>`;
    else if (m.kind === "meet" && m.lon !== undefined) s += `<circle cx="${f(a)}" cy="${f(y(m.lon))}" r="7" fill="none" stroke="#1c1b5a" stroke-width="1.6"/>`;
    else if (m.kind === "station" && m.lon !== undefined) s += `<path d="M${f(a)} ${f(y(m.lon) - 9)}V${f(y(m.lon) + 9)}" stroke="${INK[m.graha]}" stroke-width="2"/>`;
  }
  // Each road is named near its start, and again where it has come round to Aries.
  const put: { x: number; y: number }[] = [];
  for (const q of r.roads) for (const at of [0.012, 0.3, 0.62, 0.9]) { const p = q.points[Math.round(at * (q.points.length - 1))], a = x(p[0]), b = y(p[1]) - 12; if (b < 10 || put.some((o) => Math.abs(o.x - a) < 36 && Math.abs(o.y - b) < 17)) continue; put.push({ x: a, y: b }); s += `<rect x="${f(a - 13)}" y="${f(b - 8)}" width="26" height="16" rx="3" fill="${INK[q.graha]}"/>`; words.push({ k: "road", t: L.tag[q.graha], x: a, y: b }); }
  if (now !== undefined && now > r.from && now < r.to) s += `<path d="M${f(x(now))} -4V${H}" stroke="#b81a36" stroke-width="2"/>`;
  s += `<rect width="${W}" height="${H}" fill="none" stroke="#1c1b5a" stroke-width="1.6"/>`;
  const box: [number, number, number, number] = [-95, -8, W + 140, H + 36]; return { inner: s, words, box, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.join(" ")}">${s}</svg>` };
}
