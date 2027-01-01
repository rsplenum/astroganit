/** Numbers, clock times and dates in the reader's own figures. Written out here, not left to the browser, so every phone shows the same. */
import type { Words } from "./words.ts";
import { townOffset } from "@astroganit/engine";
/** The reader's figures: ten of them in a row, as Unicode lists them for the language. */
export const num = (x: number | string, w: Words) => (w.digits ? String(x).replace(/\d/g, (d) => w.digits!.at(Number(d))!) : String(x));
/** Civil parts of an instant in a town. */
export const local = (ms: number, zone: string, lon: number) => { const d = new Date(Math.round(ms / 60000) * 60000 + townOffset(ms, zone, lon) * 1000); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate(), hour: d.getUTCHours(), minute: d.getUTCMinutes(), weekday: d.getUTCDay() }; };
export interface Here { zone: string; lon: number }
/** The part of the day an hour belongs to, as the language names it: सुबह, দুপুর, மாலை. */
const part = (hour: number, w: Words) => w.periods!.findLast(([from]) => from <= hour)![1];
/** 7:08 am in English, सुबह 7:08 where the language has words for the parts of a day, and a 24-hour clock where no source gives them. */
export const clock = (ms: number, h: Here, w: Words, half = true) => {
  const d = local(ms, h.zone, h.lon), min = String(d.minute).padStart(2, "0"), t = num(w.lang !== "en" && !w.periods ? `${d.hour}:${min}` : `${d.hour % 12 || 12}:${min}`, w);
  return !half ? t : w.lang === "en" ? `${t} ${d.hour < 12 ? "am" : "pm"}` : w.periods ? `${part(d.hour, w)} ${t}` : t;
};
export const span = (s: { start: number; end: number }, h: Here, w: Words) => {
  const a = local(s.start, h.zone, h.lon).hour, b = local(s.end, h.zone, h.lon).hour;
  return w.lang === "en" ? `${clock(s.start, h, w, a < 12 !== b < 12)} – ${clock(s.end, h, w)}` : `${clock(s.start, h, w)} – ${clock(s.end, h, w, !!w.periods && part(a, w) !== part(b, w))}`;
};
export const day = (d: { year: number; month: number; day: number }, w: Words, year = true) => `${num(d.day, w)} ${w.months[d.month - 1]}${year ? " " + num(d.year, w) : ""}`;
export const weekday = (d: { year: number; month: number; day: number }) => new Date(Date.UTC(d.year, d.month - 1, d.day)).getUTCDay();
export const iso = (d: { year: number; month: number; day: number }) => `${d.year}-${String(d.month).padStart(2, "0")}-${String(d.day).padStart(2, "0")}`;
export const today = (h: Here, ms = Date.now()) => { const d = local(ms, h.zone, h.lon); return { year: d.year, month: d.month, day: d.day }; };
export const shift = (d: { year: number; month: number; day: number }, by: number) => { const x = new Date(Date.UTC(d.year, d.month - 1, d.day + by)); return { year: x.getUTCFullYear(), month: x.getUTCMonth() + 1, day: x.getUTCDate() }; };
