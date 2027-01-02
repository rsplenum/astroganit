/** Draws the Sudarshana wheel as an SVG with its words apart, signs by number as in a drawn chart: rings from the centre out for the ascendant, the Moon and the Sun, houses running against the clock from the top. */
import type { Graha } from "../zodiac.ts";
import type { Word } from "./dome-draw.ts";
import type { SudarshanaWheel } from "./sudarshana.ts";

const f = (v: number) => v.toFixed(2), IN = [22, 48, 74], OUT = [48, 74, 100], RIM = 106;
const HUE: Record<Graha, string> = { Su: "#b81a36", Mo: "#ffffff", Ma: "#f4a2a9", Me: "#b5ddb0", Ju: "#ffd95e", Ve: "#f6dcec", Sa: "#9aa4da", Ra: "#bdb7cf", Ke: "#dcc4a3" };
export function wheelSvg(w: SudarshanaWheel, L: { tag: Record<Graha, string> }, now = 0): { inner: string; svg: string; words: Word[] } {
  const words: Word[] = [], at = (r: number, a: number): [number, number] => [-r * Math.sin((a * Math.PI) / 180), -r * Math.cos((a * Math.PI) / 180)];
  const ring = (r0: number, r1: number, a0: number, a1: number) => { const [a, b] = at(r0, a0), [c, d] = at(r1, a0), [e, g] = at(r1, a1), [h, i] = at(r0, a1); return `M${f(a)} ${f(b)}L${f(c)} ${f(d)}A${r1} ${r1} 0 0 0 ${f(e)} ${f(g)}L${f(h)} ${f(i)}A${r0} ${r0} 0 0 1 ${f(a)} ${f(b)}Z`; };
  let s = "";
  for (const h of w.houses) {
    const mid = (h.house - 1) * 30, a0 = mid - 15, a1 = mid + 15, tint = { good: "#e3f2ec", hard: "#fbe9ec", even: "#ffffff" }[h.verdict];
    for (const k of [0, 1, 2]) s += `<path d="${ring(IN[k], OUT[k], a0, a1)}" fill="${tint}" stroke="#1c1b5a" stroke-width="0.5"/>`;
    s += `<path d="${ring(OUT[2], RIM, a0, a1)}" fill="${h.verdict === "good" ? "#14614a" : h.verdict === "hard" ? "#b81a36" : "#5d5c86"}" stroke="#ffffff" stroke-width="0.6"/>`;
    const [nx, ny] = at(RIM + 6, mid); words.push({ k: h.house === now ? "now" : "house", t: String(h.house), x: nx, y: ny });
    (["As", "Mo", "Su"] as const).forEach((from, k) => {
      const r = h.rings[from], [x, y] = at(OUT[k] - 4.6, mid); words.push({ k: "sign", t: String(r.sign + 1), x, y });
      const n = r.planets.length, per = k === 0 ? 2 : k === 1 ? 3 : 4; r.planets.forEach((g, i) => { const row = Math.floor(i / per), inRow = Math.min(per, n - row * per), R = OUT[k] - 13.5 - row * 8.2, step = (8.6 / R) * (180 / Math.PI), [u, v] = at(R, mid - ((inRow - 1) / 2) * step + (i % per) * step); s += `<circle cx="${f(u)}" cy="${f(v)}" r="4.1" fill="${HUE[g]}" stroke="#1c1b5a" stroke-width="0.5"/>`; words.push({ k: g === "Su" ? "sun" : "graha", t: L.tag[g], x: u, y: v }); });
    });
    if (h.house === now) s += `<path d="${ring(IN[0], RIM, a0, a1)}" fill="none" stroke="#f5b90a" stroke-width="2.2"/>`;
  }
  s += `<circle r="${IN[0]}" fill="#1c1b5a"/>`;
  return { inner: s, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-116 -116 232 232">${s}</svg>`, words };
}
