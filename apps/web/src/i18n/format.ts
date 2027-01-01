/** Numbers, clock times and dates in the reader's own figures. Written out here, not left to the browser, so every phone shows the same. */
import type { Words } from "./words.ts";
import { townOffset } from "@astroganit/engine";
const ZERO: Record<string, number> = { deva: 0x966, beng: 0x9e6, guru: 0xa66, gujr: 0xae6, orya: 0xb66, tamldec: 0xbe6, telu: 0xc66, knda: 0xce6, mlym: 0xd66, arab: 0x660, arabext: 0x6f0, olck: 0x1c50, mtei: 0xabf0 };
export const num = (x: number | string, w: Words) => { const z = ZERO[w.digits]; return z ? String(x).replace(/\d/g, (d) => String.fromCodePoint(z + Number(d))) : String(x); };
/** Civil parts of an instant in a town. */
export const local = (ms: number, zone: string, lon: number) => { const d = new Date(Math.round(ms / 60000) * 60000 + townOffset(ms, zone, lon) * 1000); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate(), hour: d.getUTCHours(), minute: d.getUTCMinutes(), weekday: d.getUTCDay() }; };
export interface Here { zone: string; lon: number }
/** 7:08, with the half of the day only when asked. */
export const clock = (ms: number, h: Here, w: Words, half = true) => { const d = local(ms, h.zone, h.lon); return num(`${d.hour % 12 || 12}:${String(d.minute).padStart(2, "0")}`, w) + (half ? " " + (d.hour < 12 ? w.am : w.pm) : ""); };
export const span = (s: { start: number; end: number }, h: Here, w: Words) => { const a = local(s.start, h.zone, h.lon), b = local(s.end, h.zone, h.lon); return `${clock(s.start, h, w, a.hour < 12 !== b.hour < 12)} – ${clock(s.end, h, w)}`; };
export const day = (d: { year: number; month: number; day: number }, w: Words, year = true) => `${num(d.day, w)} ${w.months[d.month - 1]}${year ? " " + num(d.year, w) : ""}`;
export const weekday = (d: { year: number; month: number; day: number }) => new Date(Date.UTC(d.year, d.month - 1, d.day)).getUTCDay();
export const iso = (d: { year: number; month: number; day: number }) => `${d.year}-${String(d.month).padStart(2, "0")}-${String(d.day).padStart(2, "0")}`;
export const today = (h: Here, ms = Date.now()) => { const d = local(ms, h.zone, h.lon); return { year: d.year, month: d.month, day: d.day }; };
export const shift = (d: { year: number; month: number; day: number }, by: number) => { const x = new Date(Date.UTC(d.year, d.month - 1, d.day + by)); return { year: x.getUTCFullYear(), month: x.getUTCMonth() + 1, day: x.getUTCDate() }; };
