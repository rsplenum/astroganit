/**
 * Testing a saying on real lives. Counts of births by day for people of one calling, the sky of each day, and a fair comparison.
 *
 * Each group is set against itself: how often the sign was there on their birthdays, and how often it would have been, had each been born on the same date one to
 * twelve years off. Those 24 shifted groups keep the season of birth and nearly the same generation, so a real link must stand outside them.
 * The Sun is back in the same place on the same date, so a saying about the Sun's sign is set against everyone else born in the same years instead.
 * Nothing here needs the hour of birth: no rising sign, no house. The sky is that of noon at Greenwich, so the Moon's sign is right for about three births in four.
 */
import { mod } from "../angle.ts";

/** Day 0 is 1 January 1852, twelve years before the first birth counted; births run from 1864 to 2007, the sky to the end of 2019. */
export const DAY0 = Date.UTC(1852, 0, 1), BORN0 = (Date.UTC(1864, 0, 1) - DAY0) / 864e5, BORN = (Date.UTC(2008, 0, 1) - Date.UTC(1864, 0, 1)) / 864e5, DAYS = (Date.UTC(2020, 0, 1) - DAY0) / 864e5;
export const SHIFTS = [...Array(12)].flatMap((_, i) => [-(i + 1), i + 1]).sort((a, b) => a - b);
export const BODIES = ["Su", "Mo", "Ma", "Me", "Ju", "Ve", "Sa", "Ra"] as const;
export type Body = (typeof BODIES)[number] | "Ke";
/** The sky of each day at noon: for each planet the navamsha from 0 (the first of Aries) to 107, then the tithi 0 to 29, then a bit for each planet moving backward. */
export class DaySky {
  private b: Uint8Array;
  constructor(b: Uint8Array) { if (b.length !== DAYS * 10) throw new Error("The table of the sky is not whole."); this.b = b; }
  /** Navamsha from the first of Aries, 0 to 107. */
  pada(g: Body, day: number): number { return g === "Ke" ? (this.b[7 * DAYS + day] + 54) % 108 : this.b[BODIES.indexOf(g) * DAYS + day]; }
  sign(g: Body, day: number): number { return Math.floor(this.pada(g, day) / 9); }
  star(g: Body, day: number): number { return Math.floor(this.pada(g, day) / 4); }
  navamsha(g: Body, day: number): number { return this.pada(g, day) % 12; }
  tithi(day: number): number { return this.b[8 * DAYS + day]; }
  back(g: Body, day: number): boolean { const i = BODIES.indexOf(g as "Su"); return i > 1 && i < 7 && (this.b[9 * DAYS + day] & (1 << i)) > 0; }
  /** Houses from one planet to another, 1 when they are together. */
  from(a: Body, b: Body, day: number): number { return mod(this.sign(a, day) - this.sign(b, day), 12) + 1; }
  weekday(day: number): number { return new Date(DAY0 + day * 864e5).getUTCDay(); }
}
export type Has = (day: number) => boolean | number;
export interface Result {
  /** People counted, and how many of them had it, as a share. */
  n: number; share: number;
  /** The same share for each comparison group: the people themselves moved by 1 to 12 years, or the other callings. */
  others: number[]; mean: number;
  /** How far the true share stands from the others, in their own spread. */
  z: number; /** How often luck alone would put it at least this far off: 0.05 is one time in twenty. */ luck: number;
}
/** How often luck gives a value this many spreads off, for a comparison with `dof` + 1 groups (Student's t, both sides). */
export function luckOf(t: number, dof = 23): number {
  const x = Math.abs(t), f = (u: number) => (1 + (u * u) / dof) ** (-(dof + 1) / 2), total = (a: number, b: number, n: number) => { const h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2); return (s * h) / 3; };
  const half = total(0, 60, 6000); return Math.min(1, Math.max(0, 1 - total(0, Math.min(x, 60), 2000) / half));
}
const share = (c: Uint8Array, has: (i: number) => boolean | number, a = 0, b = BORN) => { let n = 0, k = 0; for (let i = a; i < b; i++) if (c[i]) { n += c[i]; if (has(i)) k += c[i]; } return { n, k }; };
const weigh = (n: number, p: number, others: number[]): Result => {
  const m = others.reduce((a, x) => a + x, 0) / others.length, sd = Math.sqrt(others.reduce((a, x) => a + (x - m) ** 2, 0) / (others.length - 1)), s = Math.max(sd, Math.sqrt(Math.max(m * (1 - m), 1e-9) / Math.max(1, n))) * Math.sqrt(1 + 1 / others.length), z = n ? (p - m) / s : 0;
  return { n, share: p, others, mean: m, z, luck: luckOf(z, others.length - 1) };
};
/** A group against itself, moved by whole years. `from` and `to` are days of the counts, for looking at only some of the years. */
export function test(c: Uint8Array, has: Has, from = 0, to = BORN): Result {
  const { n, k } = share(c, (i) => has(i + BORN0), from, to);
  return weigh(n, n ? k / n : 0, SHIFTS.map((y) => { const d = BORN0 + Math.round(y * 365.2425); return n ? share(c, (i) => has(i + d), from, to).k / n : 0; }));
}
/** A group against the other callings, each given the same spread of birth years. For what returns every year on the same date. */
export function testSun(c: Uint8Array, rest: Uint8Array[], has: Has): Result {
  const at = (i: number) => has(i + BORN0), W = 3653, weight: number[] = []; for (let a = 0; a < BORN; a += W) weight.push(share(c, at, a, Math.min(BORN, a + W)).n);
  const { n, k } = share(c, at), others = rest.map((r) => { let s = 0, w = 0; weight.forEach((x, j) => { const q = share(r, at, j * W, Math.min(BORN, (j + 1) * W)); if (q.n >= 200) { s += (x * q.k) / q.n; w += x; } }); return w ? s / w : NaN; }).filter((x) => !Number.isNaN(x));
  return weigh(n, n ? k / n : 0, others);
}
