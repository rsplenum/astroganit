/**
 * The day as one wheel. The level line is the horizon: sunrise on the left, noon above, sunset on the right, midnight below. Day and night
 * each fill half the circle however long they are, which is how the tradition itself divides them, so every eighth is the same width.
 * It gives plain shapes, so the page (SVG) and the picture for WhatsApp (canvas) are drawn from one source.
 */
import type { Panchang, Span } from "@astroganit/engine";
export interface Shape { d: string; cls: string; /** Which choghadiya this is, for tapping. */ at?: number }
const C = 200, f2 = (x: number) => x.toFixed(2);
/** Angle of an instant, in radians, clockwise from the sunset point. */
export function angleAt(p: Panchang, ms: number): number {
  return ms < p.sunset ? Math.PI * (1 + (ms - p.sunrise) / (p.sunset - p.sunrise)) : (Math.PI * (ms - p.sunset)) / (p.nextSunrise - p.sunset);
}
export const spot = (a: number, r: number): [number, number] => [C + r * Math.cos(a), C + r * Math.sin(a)];
const band = (a: number, b: number, r1: number, r2: number) => {
  const [x1, y1] = spot(a, r2), [x2, y2] = spot(b, r2), [x3, y3] = spot(b, r1), [x4, y4] = spot(a, r1), big = b - a > Math.PI ? 1 : 0;
  return `M${f2(x1)} ${f2(y1)}A${r2} ${r2} 0 ${big} 1 ${f2(x2)} ${f2(y2)}L${f2(x3)} ${f2(y3)}A${r1} ${r1} 0 ${big} 0 ${f2(x4)} ${f2(y4)}Z`;
};
const disc = (x: number, y: number, r: number) => `M${f2(x - r)} ${f2(y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
/** The lit part of the Moon for an elongation in degrees, 180 being full; the lit side is the right one while it grows, seen from the north. */
export function moonLit(e: number, x: number, y: number, r: number, south = false): string {
  const grow = e < 180 !== south, c = Math.cos((e * Math.PI) / 180), rx = Math.abs(c) * r, side = grow ? 1 : 0, bulge = c < 0 ? side : 1 - side;
  return `M${f2(x)} ${f2(y - r)}A${r} ${r} 0 0 ${side} ${f2(x)} ${f2(y + r)}A${f2(rx)} ${r} 0 0 ${bulge} ${f2(x)} ${f2(y - r)}Z`;
}
export function wheel(p: Panchang, e: number, now: number | null, south = false): Shape[] {
  const out: Shape[] = [], gap = 0.011, night = (ms: number) => (ms >= p.sunset ? " n" : "");
  const arc = (s: { start: number; end: number }, r1: number, r2: number, cls: string, at?: number) => {
    const a = angleAt(p, s.start), w = (Math.PI * (s.end - s.start)) / (s.start >= p.sunset ? p.nextSunrise - p.sunset : p.sunset - p.sunrise);
    out.push({ d: band(a + gap, a + w - gap, r1, r2), cls: cls + night(s.start), at });
  };
  p.choghadiya.forEach((s, i) => { const on = now !== null && now >= s.start && now < s.end; arc(s, 124, on ? 160 : 149, `slot ${s.good ? "good" : "poor"}${on ? " on" : ""}`, i); });
  const named = (name: string) => [...p.avoid, ...p.good].find((s) => s.name === name);
  for (const [name, cls] of [["Abhijit muhurta", "fair"], ["Yamaganda", "lesser"], ["Gulika Kalam", "lesser"], ["Rahu Kalam", "rahu"]] as const) { const s = named(name); if (s) arc(s, cls === "lesser" ? 114 : 108, 120, cls); }
  // Brahma muhurta belongs to the night before, so it is drawn at the same hour of the coming one.
  const b = named("Brahma muhurta") as Span | undefined;
  if (b) { const n = (p.nextSunrise - p.sunset) / 15; arc({ start: p.nextSunrise - 2 * n, end: p.nextSunrise - n }, 108, 120, "fair"); }
  out.push({ d: disc(C, C, 46), cls: "moon" }, { d: moonLit(e, C, C, 46, south), cls: "lit" });
  if (now !== null && now >= p.sunrise && now < p.nextSunrise) {
    const a = angleAt(p, now), [x, y] = spot(a, 137), [x1, y1] = spot(a, 62), [x2, y2] = spot(a, 122);
    out.push({ d: `M${f2(x1)} ${f2(y1)}L${f2(x2)} ${f2(y2)}`, cls: "hand" + night(now) }, { d: disc(x, y, 12), cls: "here" + night(now) });
  }
  return out;
}
/** Where the four clock times stand: sunrise, midday, sunset, midnight. */
export const quarters = (p: Panchang) => [
  { ms: p.sunrise, x: 3, y: 193, side: "start" }, { ms: (p.sunrise + p.sunset) / 2, x: 200, y: 32, side: "middle" },
  { ms: p.sunset, x: 397, y: 193, side: "end" }, { ms: (p.sunset + p.nextSunrise) / 2, x: 200, y: 378, side: "middle" },
] as const;
