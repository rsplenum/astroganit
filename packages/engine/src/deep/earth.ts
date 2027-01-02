/**
 * The birth minute over the whole earth. At that one instant each planet was rising somewhere, setting somewhere, and standing on the meridian somewhere: four lines for each.
 * The same working, asked of the first degree of each sign, shows which sign was rising in every place. It is the chart one would have had if born that minute elsewhere.
 */
import { mod } from "../angle.ts";
import type { Chart } from "../chart.ts";
import type { Ephemeris } from "../ephemeris.ts";
import { angles } from "../sky.ts";
import { ttFromUt } from "../time.ts";
import { GRAHAS, type Graha } from "../zodiac.ts";
import { toEquator } from "./sky-deep.ts";

const RAD = Math.PI / 180, wrap = (v: number) => mod(v + 180, 360) - 180;
const BODY = { Su: "sun", Mo: "moon", Ma: "mars", Me: "mercury", Ju: "jupiter", Ve: "venus", Sa: "saturn" } as const;
export type Place = [lon: number, lat: number];
export interface EarthLines { graha: Graha; /** Longitude where it stands on the meridian above, and below. */ mc: number; ic: number; rises: Place[]; sets: Place[]; /** The place on earth it stood straight over. */ over: Place }
/** Where a point of the sky is on the eastern (-1) or western (+1) horizon, by latitude. By centre and without the lift of the air, as an ascendant is reckoned. */
function edge(ra: number, dec: number, gst: number, side: 1 | -1, top: number): Place[] {
  const out: Place[] = []; for (let lat = -top; lat <= top; lat++) { const k = -Math.tan(lat * RAD) * Math.tan(dec * RAD); if (Math.abs(k) <= 1) out.push([wrap(ra + (side * Math.acos(k)) / RAD - gst), lat]); } return out;
}
export function earthLines(eph: Ephemeris, c: Chart, top = 66): EarthLines[] {
  const a = angles(c.jdUT, 0, 0), tt = ttFromUt(c.jdUT), gst = a.ramc;
  return GRAHAS.map((graha) => { const p = graha === "Ra" || graha === "Ke" ? { lon: c.p[graha].lon + c.ayan, lat: 0 } : ((q) => ({ lon: q.lon + a.dpsi, lat: q.lat }))(eph.at(BODY[graha], tt)), { ra, dec } = toEquator(p.lon, p.lat, a.eps), mc = wrap(ra - gst); return { graha, mc, ic: wrap(mc + 180), rises: edge(ra, dec, gst, -1, top), sets: edge(ra, dec, gst, 1, top), over: [mc, dec] }; });
}
/** For each sign, the line along which its first degree was rising. East of it that sign has risen. */
export function signLines(c: Chart, top = 66): { sign: number; line: Place[] }[] {
  const a = angles(c.jdUT, 0, 0); return Array.from({ length: 12 }, (_, sign) => { const { ra, dec } = toEquator(sign * 30 + c.ayan, 0, a.eps); return { sign, line: edge(ra, dec, a.ramc, -1, top) }; });
}

// ---------------------------------------------------------------- drawing
import type { Word } from "./dome-draw.ts";
import { LAND } from "./land.ts";
import { INK } from "./paths.ts";
const f = (v: number) => v.toFixed(1), TOP = 66, TINT = ["#fff6dc", "#e6f3ea", "#eceafb", "#fdebe4"];
const cut = (l: Place[]) => l.map(([x, y], i) => `${!i || Math.abs(x - l[i - 1][0]) > 180 ? "M" : "L"}${f(x * 10)} ${f(-y * 10)}`).join("");
/** The world with its sides the same scale in both directions, from 66 south to 66 north. Full lines rise, dashed ones set, upright ones stand overhead; the thin dotted upright is under foot. */
export function earthSvg(lines: EarthLines[], c: Chart, L: { rashi: string[]; tag: Record<Graha, string> }, show: { signs?: boolean; planets?: Graha[]; at?: Place } = {}): { inner: string; svg: string; words: Word[]; box: [number, number, number, number] } {
  const words: Word[] = []; let s = `<clipPath id="earth"><rect x="-1800" y="${-TOP * 10}" width="3600" height="${TOP * 20}"/></clipPath><g clip-path="url(#earth)"><rect x="-1800" y="${-TOP * 10}" width="3600" height="${TOP * 20}" fill="#eef1f8"/>`;
  if (show.signs !== false) {
    // Each band is laid from one sign's line to the next, in three copies so that it joins across the edge of the map.
    const sl = signLines(c, TOP);
    for (const [i, a] of sl.entries()) {
      const b = sl[(i + 1) % 12], lats = a.line.map((p) => p[1]).filter((v) => b.line.some((q) => q[1] === v)), A = new Map(a.line.map(([x, y]) => [y, x])), B = new Map(b.line.map(([x, y]) => [y, x]));
      let p0 = A.get(lats[0])!; const west: Place[] = [], east: Place[] = [];
      for (const v of lats) { const x0 = A.get(v)!; p0 += wrap(x0 - p0); const w = mod(B.get(v)! - x0, 360); west.push([p0, v]); east.push([p0 + w, v]); }
      const shape = [...west, ...east.reverse()]; for (const o of [-360, 0, 360]) s += `<path d="M${shape.map(([x, y]) => `${f((x + o) * 10)} ${f(-y * 10)}`).join("L")}Z" fill="${TINT[i % 4]}"/>`;
      for (const v of [-58, 58]) { const x0 = A.get(v), x1 = B.get(v); if (x0 === undefined || x1 === undefined) continue; const w = mod(x1 - x0, 360); if (w > 14) words.push({ k: "sign", t: (L.rashi[i] ?? "").split(" ")[0], x: wrap(x0 + w / 2) * 10, y: -v * 10 }); }
    }
  }
  s += `<path d="${LAND}" fill="#1c1b5a" fill-opacity="0.13" stroke="#1c1b5a" stroke-opacity="0.55" stroke-width="2.4"/>`;
  const used: [number, number][] = [], name = (g: Graha, x: number, y: number) => { let t = y; for (let n = 0; n < 9 && used.some(([a, b]) => Math.abs(a - x) < 62 && Math.abs(b - t) < 46); n++) t += 48; used.push([x, t]); s += `<rect x="${f(x - 30)}" y="${f(t - 20)}" width="60" height="40" rx="6" fill="${INK[g]}"/>`; words.push({ k: "road", t: L.tag[g], x, y: t }); };
  for (const l of lines) {
    if (show.planets && !show.planets.includes(l.graha)) continue;
    const k = INK[l.graha], w = show.planets?.length === 1 ? 9 : 5;
    s += `<path d="${cut(l.rises)}" fill="none" stroke="${k}" stroke-width="${w}"/><path d="${cut(l.sets)}" fill="none" stroke="${k}" stroke-width="${w}" stroke-dasharray="22 12"/><path d="M${f(l.mc * 10)} ${-TOP * 10}V${TOP * 10}" stroke="${k}" stroke-width="${w}"/><path d="M${f(l.ic * 10)} ${-TOP * 10}V${TOP * 10}" stroke="${k}" stroke-width="${w * 0.7}" stroke-dasharray="3 12"/>`;
    name(l.graha, l.mc * 10, -470); const r = l.rises.find((p) => p[1] === -30) ?? l.rises[0]; if (r) name(l.graha, r[0] * 10, -r[1] * 10);
  }
  const [x, y] = [c.lon * 10, -c.lat * 10]; s += `<circle cx="${f(x)}" cy="${f(y)}" r="17" fill="#f5b90a" stroke="#1c1b5a" stroke-width="6"/>`;
  if (show.at) s += `<circle cx="${f(show.at[0] * 10)}" cy="${f(-show.at[1] * 10)}" r="17" fill="#ffffff" stroke="#b81a36" stroke-width="7"/>`;
  s += `</g><rect x="-1800" y="${-TOP * 10}" width="3600" height="${TOP * 20}" fill="none" stroke="#1c1b5a" stroke-width="6"/>`;
  const box: [number, number, number, number] = [-1810, -TOP * 10 - 10, 3620, TOP * 20 + 20]; return { inner: s, words, box, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.join(" ")}">${s}</svg>` };
}
