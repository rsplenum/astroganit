/** Draws one half of the sky as an SVG, with the words apart so that each place can set them in its own type. Used by the report and the workbench. */
import type { Graha } from "../zodiac.ts";
import type { Aloft, Dome } from "./dome.ts";

const R = 100, f = (v: number) => v.toFixed(2), FILL: Record<string, string> = { Su: "#b81a36", Mo: "#ffffff", Ma: "#f4a2a9", Me: "#b5ddb0", Ju: "#ffd95e", Ve: "#f6dcec", Sa: "#9aa4da", Ra: "#bdb7cf", Ke: "#dcc4a3" };
export interface Word { /** sign, star, graha, sun, wind or asc */ k: string; t: string; x: number; y: number }
export interface Half { svg: string; /** The same without its wrapper. */ inner: string; words: Word[]; day: boolean }
/** Looking up, east lies to the left of north. The lower half is drawn as seen through the ground, so its horizon meets the upper one edge to edge. */
export function half(d: Dome, up: boolean, L: { rashi: string[]; tag: Record<Graha, string> }): Half {
  const night = !up || d.sun < -6, ground = !up ? "#14133f" : d.sun > -0.3 ? "#e9f1fb" : d.sun > -6 ? "#f5b90a" : "#1c1b5a", ink = night ? "#ffffff" : "#1c1b5a", words: Word[] = [], bright: (Word & { m: number })[] = [];
  const xy = (p: Aloft): [number, number] => { const r = (R * (90 - Math.abs(p.alt))) / 90, a = (p.az * Math.PI) / 180; return [-r * Math.sin(a), -r * Math.cos(a)]; }, here = (p: Aloft) => (up ? p.alt >= 0 : p.alt < 0);
  let s = `<circle r="${R}" fill="${ground}"/>`;
  for (const h of [30, 60]) s += `<circle r="${f((R * (90 - h)) / 90)}" fill="none" stroke="${ink}" stroke-opacity="0.18" stroke-width="0.4"/>`;
  // The Sun's road, a band 16 degrees wide as the books give the zodiac, and its middle line.
  const run: string[] = []; let pen = false; for (let i = 0; i <= d.road.length; i++) { const p = d.road[i % d.road.length]; if (!here(p)) { pen = false; continue; } const [a, b] = xy(p); run.push(`${pen ? "L" : "M"}${f(a)} ${f(b)}`); pen = true; }
  s += `<clipPath id="dome-${up ? "up" : "under"}"><circle r="${R}"/></clipPath><g clip-path="url(#dome-${up ? "up" : "under"})"><path d="${run.join("")}" fill="none" stroke="#f5b90a" stroke-opacity="${up && !night && d.sun <= -0.3 ? 0 : 0.28}" stroke-width="17"/><path d="${run.join("")}" fill="none" stroke="${up && !night ? "#b81a36" : "#f5b90a"}" stroke-width="0.9"/></g>`;
  for (let k = 0; k < 12; k++) { const e = d.road[k * 15], m = d.road[(k * 15 + 7) % 180], n = d.road[(k * 15 + 1) % 180]; if (here(e)) { const [a, b] = xy(e), [q, r] = xy(n), l = Math.hypot(q - a, r - b) || 1, u = (-(r - b) / l) * 8.5, v = ((q - a) / l) * 8.5; s += `<path d="M${f(a - u)} ${f(b - v)}L${f(a + u)} ${f(b + v)}" stroke="${ink}" stroke-opacity="0.7" stroke-width="0.5"/>`; } if (here(m) && Math.abs(m.alt) > 5) { const [a, b] = xy(m), [q, r] = xy(d.road[(k * 15 + 8) % 180]), l = Math.hypot(q - a, r - b) || 1, u = (-(r - b) / l) * 13.5, v = ((q - a) / l) * 13.5, out = Math.hypot(a + u, b + v) < Math.hypot(a - u, b - v) ? 1 : -1; words.push({ k: "sign", t: (L.rashi[k] ?? "").split(" ")[0], x: a + u * out, y: b + v * out }); } }
  for (const t of d.stars) if (here(t) && (t.star.mag < 3.4 || t.star.nak !== null)) { const [a, b] = xy(t); s += `<circle cx="${f(a)}" cy="${f(b)}" r="${f(Math.max(0.45, 1.75 - 0.36 * t.star.mag))}" fill="${ink}" fill-opacity="${up && d.sun > -6 ? 0.45 : 1}"/>`; if (t.star.mag < 0.9 && Math.abs(t.alt) > 8) bright.push({ k: "star", t: t.star.name.replace(/ \(.*$/, ""), x: a, y: b + 4.2, m: t.star.mag }); }
  // Planets that stand close are moved apart along the line between them, and tied to their true place.
  const g = d.planets.filter(here).map((p) => { const [a, b] = xy(p); return { p, a, b, x: a, y: b }; });
  for (let n = 0; n < 60; n++) for (const q of g) for (const r of g) if (q !== r) { let u = r.x - q.x, v = r.y - q.y, l = Math.hypot(u, v); if (l < 11.5) { if (l < 0.01) { u = 1; v = 0.3; l = 1; } const m = (11.5 - l) / 2 + 0.05; q.x -= (u / l) * m; q.y -= (v / l) * m; r.x += (u / l) * m; r.y += (v / l) * m; } }
  for (const q of g) { const l = Math.hypot(q.x, q.y); if (l > R - 5) { q.x *= (R - 5) / l; q.y *= (R - 5) / l; } if (Math.hypot(q.x - q.a, q.y - q.b) > 3) s += `<path d="M${f(q.a)} ${f(q.b)}L${f(q.x)} ${f(q.y)}" stroke="${ink}" stroke-width="0.5"/><circle cx="${f(q.a)}" cy="${f(q.b)}" r="0.9" fill="${ink}"/>`; s += `<circle cx="${f(q.x)}" cy="${f(q.y)}" r="5.2" fill="${FILL[q.p.graha]}" stroke="#1c1b5a" stroke-width="0.6"/>`; words.push({ k: q.p.graha === "Su" ? "sun" : "graha", t: L.tag[q.p.graha], x: q.x, y: q.y }); }
  // A star is named only where its name has room.
  for (const t of bright.sort((a, b) => a.m - b.m)) if (!words.some((w) => Math.abs(w.x - t.x) < (w.k === "star" ? 24 : 15) && Math.abs(w.y - t.y) < 7)) words.push({ k: t.k, t: t.t, x: t.x, y: t.y });
  s += `<circle r="${R}" fill="none" stroke="#1c1b5a" stroke-width="1.2"/>`; for (let a = 0; a < 360; a += 10) { const u = Math.sin((a * Math.PI) / 180), v = Math.cos((a * Math.PI) / 180), l = a % 90 ? 2 : 4; s += `<path d="M${f(u * R)} ${f(v * R)}L${f(u * (R + l))} ${f(v * (R + l))}" stroke="#1c1b5a" stroke-width="0.6"/>`; }
  for (const [a, t] of [[0, "N"], [90, "E"], [180, "S"], [270, "W"]] as const) words.push({ k: "wind", t, x: -(R + 8) * Math.sin((a * Math.PI) / 180), y: -(R + 8) * Math.cos((a * Math.PI) / 180) });
  const [ax, ay] = xy({ alt: 0, az: d.asc.az }); s += `<path d="M${f(ax * 0.94)} ${f(ay * 0.94)}L${f(ax * 1.05)} ${f(ay * 1.05)}" stroke="#b81a36" stroke-width="1.8"/>`; words.push({ k: "asc", t: up ? "rising" : "", x: ax * 1.13, y: ay * 1.13 });
  return { inner: s, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-118 -112 236 224">${s}</svg>`, words: words.filter((w) => w.t), day: !night };
}
