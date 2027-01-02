/** The cover: the sky at the birth, drawn true. The level line is the horizon, the rising degree at the left; what was up is above it. */
import quoted from "../../../words/meaning/quoted.json" with { type: "json" };
import { tongue } from "../said.ts";
import { GRAHAS, NAK, norm360 } from "@astroganit/engine";
import type { Ctx } from "../part.ts";

const f = (x: number) => x.toFixed(2), pt = (lon: number, asc: number, r: number): [number, number] => { const a = ((180 + lon - asc) * Math.PI) / 180; return [r * Math.cos(a), -r * Math.sin(a)]; };
/** Turn for words set round a ring, kept the right way up. */
const turn = (lon: number, asc: number) => { const a = norm360(180 + lon - asc); return a > 180 ? 270 - a : 90 - a; };
/** The lit face of the Moon for an elongation in degrees, seen from the north. */
function lit(e: number, r: number) { const grow = e < 180, c = Math.cos((e * Math.PI) / 180), rx = Math.abs(c) * r, side = grow ? 1 : 0, bulge = c < 0 ? side : 1 - side; return `M0 ${-r}A${r} ${r} 0 0 ${side} 0 ${r}A${f(rx)} ${r} 0 0 ${bulge} 0 ${-r}Z`; }

interface Ink { light: string; dark: string; line: string; red: string; /** The rings that stand on the cover itself. */ ring: string; /** The mark at the rising degree. */ mark: string }
const INK: Ink = { light: "#ffd65a", dark: "#1c1b5a", line: "#1c1b5a", red: "#b81a36", ring: "#1c1b5a", mark: "#b81a36" };
/** On a dark cover the rings are white and the marks yellow; what stands inside the wheel keeps its colours. */
const ON_DARK: Ink = { ...INK, ring: "#ffffff", mark: "#ffd65a" };
export const inkOn = (x: Ctx) => (["neel", "patta", "kumkum"].includes(x.pick.from?.ground ?? "") ? ON_DARK : INK);
/** The wheel as a drawing and the words that go on it. `ink` on the light half, `pale` on the dark. Radius 100. */
export function skyWheel(x: Ctx, o: Ink = INK) {
  const c = x.c, asc = c.asc, R = [100, 92.5, 80, 24], out: string[] = [], words: { x: number; y: number; a: number; t: string; k: string }[] = [];
  const line = (lon: number, a: number, b: number, w: number, col = o.line) => { const [x1, y1] = pt(lon, asc, a), [x2, y2] = pt(lon, asc, b); out.push(`<path d="M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}" stroke="${col}" stroke-width="${w}" fill="none"/>`); };
  out.push(`<path d="M-80 0A80 80 0 0 1 80 0Z" fill="${o.light}"/><path d="M-80 0A80 80 0 0 0 80 0Z" fill="${o.dark}"/>`);
  for (const r of R.slice(0, 3)) out.push(`<circle r="${r}" fill="none" stroke="${o.ring}" stroke-width="${r === 80 ? 0.5 : 0.35}"/>`);
  for (let i = 0; i < 108; i++) line((i * 10) / 3, i % 4 ? 98.6 : 92.5, 100, i % 4 ? 0.14 : 0.3, o.ring);
  for (let i = 0; i < 27; i++) { const m = (i + 0.5) * NAK, [a, b] = pt(m, asc, 96.1); words.push({ x: a, y: b, a: turn(m, asc), t: x.L.nak[i], k: "nak" }); }
  for (let i = 0; i < 12; i++) { line(i * 30, 80, 92.5, 0.35, o.ring); const m = i * 30 + 15, [a, b] = pt(m, asc, 86.2); words.push({ x: a, y: b, a: turn(m, asc), t: x.L.rashi[i], k: "sign" }); }
  for (let i = 0; i < 360; i += 5) line(i, 80, i % 30 ? (i % 10 ? 79 : 78) : 80, 0.14, norm360(i - asc) < 180 ? "#ffffff" : o.line);
  // Planets stand on their own degree; those close together step inward so that none hides another.
  const order = [...GRAHAS].sort((a, b) => c.p[a].lon - c.p[b].lon), lane: Record<string, number> = {};
  const clash = (g: string, k: number) => order.some((h) => h !== g && lane[h] === k && Math.abs(((c.p[h].lon - c.p[g as "Su"].lon + 540) % 360) - 180) < 13 + k * 3.4);
  for (const g of order) { let k = 0; while (k < 3 && clash(g, k)) k++; lane[g] = k; }
  for (const g of order) {
    const p = c.p[g], up = norm360(p.lon - asc) >= 180, r = 69 - lane[g] * 13.5, [a, b] = pt(p.lon, asc, r), ink = up ? o.line : "#ffffff";
    line(p.lon, 80, r + 5.4, 0.3, ink);
    out.push(`<circle cx="${f(a)}" cy="${f(b)}" r="5.4" fill="${g === "Su" ? o.red : up ? "#ffffff" : o.light}" stroke="${ink}" stroke-width="0.3"/>`);
    words.push({ x: a, y: b, a: 0, t: x.L.tag[g], k: g === "Su" ? "sun" : "graha" });
  }
  const e = norm360(c.p.Mo.lon - c.p.Su.lon);
  out.push(`<circle r="24" fill="${o.dark}"/><circle r="17" fill="#33327a"/><path d="${lit(e, 17)}" fill="#fffdf2"/>`);
  line(asc, 24, 80, 0.6, o.red); line(asc, 100, 104, 0.6, o.mark); line(asc + 180, 24, 80, 0.6, o.red);
  const mc = pt(c.mc, asc, 80), m2 = pt(c.mc, asc, 24); out.push(`<path d="M${f(m2[0])} ${f(m2[1])}L${f(mc[0])} ${f(mc[1])}" stroke="${o.red}" stroke-width="0.3" stroke-dasharray="1.2 1.2"/>`);
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-105 -105 210 210" width="210" height="210">${out.join("")}</svg>`, words };
}
export function cover(x: Ctx) {
  const c = x.c, w = x.who, say = tongue(x);
  return { ...skyWheel(x, inkOn(x)), name: w.name ?? "", date: x.date(c.ms), time: x.time(c.ms, !!w.second), place: w.place.split(",").slice(0, 2).join(","), invocation: x.pick.invocation !== false ? x.L.verse(quoted.cover.sa) : null, means: say ? quoted.cover[say] : "", heading: x.L.verse("जन्मपत्रिका") };
}
