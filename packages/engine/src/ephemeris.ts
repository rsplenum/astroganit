/** Planet positions from our compact NASA JPL DE440 files (tools/ephemeris/build.py makes them). */
import manifest from "../data/eph/manifest.json" with { type: "json" };
import { norm360 } from "./angle.ts";

export type Body = "sun" | "moon" | "mercury" | "venus" | "mars" | "jupiter" | "saturn" | "uranus" | "neptune" | "pluto";
interface Spec { name: string; days: number; lon: number; lat: number; dist: number }
export interface Sky { lon: number; lat: number; speed: number; latSpeed: number; dist: number }

/** Gives the bytes of "07.bin" or "slow.bin": fetch in a browser, a file read in Node. */
export type Loader = (file: string) => Promise<ArrayBuffer | Uint8Array>;

const D2 = Math.PI / 180;
export const FIRST_JD = manifest.jd0;
export const LAST_JD = manifest.jd0 + manifest.chunkDays * manifest.chunks;

function decode(bytes: Uint8Array, specs: Spec[], span: number) {
  const out: Record<string, Int32Array> = {};
  let p = 0;
  for (const s of specs) {
    const n = (span / s.days) * (s.lon + s.lat + s.dist);
    const a = new Int32Array(n);
    for (let i = 0; i < n; i++) {
      let shift = 0, z = 0, b = 0;
      do { b = bytes[p++]; z += (b & 127) * 2 ** shift; shift += 7; } while (b & 128);
      a[i] = z % 2 ? -(z + 1) / 2 : z / 2;
    }
    out[s.name] = a;
  }
  if (p !== bytes.length) throw new Error("Ephemeris file is damaged");
  return out;
}

/** Chebyshev value and derivative (per unit x). */
function cheb(c: Int32Array, at: number, n: number, x: number): [number, number] {
  let v = n > 0 ? c[at] : 0, d = 0;
  let t0 = 1, t1 = x, d0 = 0, d1 = 1;
  for (let k = 1; k < n; k++) {
    v += c[at + k] * t1; d += c[at + k] * d1;
    const t2 = 2 * x * t1 - t0, d2 = 2 * t1 + 2 * x * d1 - d0;
    t0 = t1; t1 = t2; d0 = d1; d1 = d2;
  }
  return [v, d];
}

export class Ephemeris {
  private chunks = new Map<number, Record<string, Int32Array>>();
  private slow?: Record<string, Int32Array>;
  private load: Loader;
  constructor(load: Loader) { this.load = load; }

  /** Fetch what is needed for a span of time (TT or UT Julian days). */
  async cover(from: number, to = from): Promise<this> {
    if (from < FIRST_JD + 40 || to > LAST_JD - 40) throw new RangeError("Dates from 1850 to 2149 are supported");
    const i0 = Math.floor((from - 1 - FIRST_JD) / manifest.chunkDays), i1 = Math.floor((to + 1 - FIRST_JD) / manifest.chunkDays);
    const need: number[] = [];
    for (let i = i0; i <= i1; i++) if (!this.chunks.has(i)) need.push(i);
    await Promise.all(need.map(async (i) => {
      const bytes = new Uint8Array(await this.load(String(i).padStart(2, "0") + ".bin"));
      this.chunks.set(i, decode(bytes, manifest.bodies, manifest.chunkDays));
    }));
    return this;
  }
  /** Load a stretch on either side of an instant, cut where the tables end. What needs more than is there says so itself. */
  async around(jd: number, days: number): Promise<this> { return this.cover(Math.min(jd, Math.max(jd - days, FIRST_JD + 41)), Math.max(jd, Math.min(jd + days, LAST_JD - 41))); }
  async coverSlow(): Promise<this> {
    this.slow ??= decode(new Uint8Array(await this.load("slow.bin")), manifest.slow.bodies, manifest.chunkDays * manifest.chunks);
    return this;
  }

  /** Apparent geocentric place on the mean ecliptic of date (degrees, degrees a day, km). */
  at(body: Body, jdTT: number): Sky {
    const i = Math.floor((jdTT - FIRST_JD) / manifest.chunkDays);
    const data = this.chunks.get(i);
    if (!data) throw new Error("Ephemeris not loaded for JD " + jdTT);
    const s = manifest.bodies.find((b) => b.name === body)!;
    const t = jdTT - FIRST_JD - i * manifest.chunkDays;
    const seg = Math.min(manifest.chunkDays / s.days - 1, Math.floor(t / s.days));
    const x = (2 * (t - seg * s.days)) / s.days - 1, w = s.lon + s.lat + s.dist, q = manifest.qArcsec / 3600, r = 2 / s.days;
    const [l, dl] = cheb(data[body], seg * w, s.lon, x);
    const [b, db] = cheb(data[body], seg * w + s.lon, s.lat, x);
    const [d] = cheb(data[body], seg * w + s.lon + s.lat, s.dist, x);
    return { lon: norm360(l * q), lat: b * q, speed: dl * q * r, latSpeed: db * q * r, dist: d * manifest.qKm };
  }

  /** Jupiter or Saturn anywhere in 1850-2149 from the small lifetime file (good to an arcsecond). */
  slowLon(body: "jupiter" | "saturn", jdTT: number): number {
    if (!this.slow) throw new Error("Call coverSlow() first");
    const s = manifest.slow.bodies.find((b) => b.name === body)!;
    const t = jdTT - FIRST_JD, seg = Math.floor(t / s.days);
    return norm360((cheb(this.slow[body], seg * s.lon, s.lon, (2 * (t - seg * s.days)) / s.days - 1)[0] * manifest.slow.q) / 3600);
  }

  /** Osculating ("true") ascending node: where the Moon's present orbit plane cuts the ecliptic. */
  trueNode(jdTT: number): number {
    const m = this.at("moon", jdTT);
    const l = m.lon * D2, b = m.lat * D2, dl = m.speed * D2, db = m.latSpeed * D2;
    const cl = Math.cos(l), sl = Math.sin(l), cb = Math.cos(b), sb = Math.sin(b);
    const n = [cb * cl, cb * sl, sb];
    const v = [-sb * db * cl - cb * sl * dl, -sb * db * sl + cb * cl * dl, cb * db];
    const hx = n[1] * v[2] - n[2] * v[1], hy = n[2] * v[0] - n[0] * v[2];
    return norm360(Math.atan2(hx, -hy) / D2);
  }
}
