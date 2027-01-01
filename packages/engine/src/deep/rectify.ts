/**
 * Birth time from the events of a life. Every minute of the doubtful stretch gets its own chart, and each chart is asked how well the lords running on the dates given fit what happened then,
 * in every period system at once, three levels deep, with the two slow planets' sight of the house on that day. Then the same question is asked of made-up dates,
 * which says how often chance alone finds as good a fit. Without that figure a birth time "corrected" from events proves nothing; the books and the programs leave it out.
 */
import { aspects, grahaLon, makeChart, type Chart, type Settings } from "../chart.ts";
import type { Ephemeris } from "../ephemeris.ts";
import { jdFromMs, DAY_MS } from "../time.ts";
import { houseFrom, LORDS, signOf, type Graha } from "../zodiac.ts";
import { dayFacts } from "../depth.ts";
import { counts, matter, ranked, ties, type Cell, type Count, type Lord, type Tie } from "./agree.ts";

export interface LifeEvent { matter: string; ms: number; /** Days the date may be out by. */ blur?: number; note?: string }
export interface RectifyOptions {
  /** Minutes either side of the time given; 60 if left out. */ window?: number;
  /** Seconds between the charts tried; 60 if left out. */ step?: number;
  /** Made-up sets of dates used to judge chance; 300 if left out. */ trials?: number;
  settings?: Partial<Settings>; offsetSeconds?: number;
}
export interface Fit { ms: number; /** Minutes from the time given. */ off: number; /** Mean place of the events' lords in their own lives: 0.5 is what chance gives, 1 the best there is. */ score: number; ascSign: number }
export interface Stretch { from: number; to: number; best: number; score: number; ascSign: number }
export interface EventFit { event: LifeEvent; score: number; /** The systems that fit best, with the lords running and why they belong to the matter. */ by: { system: string; name: string; rank: number; lords: Lord[]; why: string[] }[]; transit: string }
export interface Rectified {
  fits: Fit[]; /** Best stretches, best first. */ stretches: Stretch[]; events: EventFit[]; given: Fit;
  /** How often made-up dates fit some time in the stretch as well as the real ones do. Under 0.05 the events speak; above 0.2 they say nothing. */ chance: number;
  /** The best score chance gives, in the middle case. */ usual: number; systems: string[];
}
const SLOW: [Graha, string][] = [["Ju", "Jupiter"], ["Sa", "Saturn"]];
interface Row { starts: Float64Array; ranks: Float32Array; cells: Cell[]; count: Count; weight: number }

/** One chart of the stretch, ready to be asked about any date. */
function ready(c: Chart, list: Count[], ids: string[]) {
  const of = new Map<string, { rows: Row[]; tie: ReturnType<typeof ties>; signs: number[]; lords: number[] }>();
  for (const id of ids) {
    const m = matter(id), t = ties(c, m);
    of.set(id, { tie: t, signs: m.houses.map((h) => (c.ascSign + h - 1) % 12), lords: m.houses.map((h) => c.signs[LORDS[(c.ascSign + h - 1) % 12]]), rows: list.map((count) => { const r = ranked(count, t); return { count, cells: count.cells, starts: Float64Array.from(r, (x) => x.cell.start), ranks: Float32Array.from(r, (x) => x.rank), weight: count.id === "vimshottari" ? 2 : 1 }; }) });
  }
  return of;
}
const cellAt = (r: Row, ms: number) => { let lo = 0, hi = r.starts.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (r.starts[mid] <= ms) lo = mid; else hi = mid - 1; } return lo; };
type Ready = ReturnType<typeof ready>;
/** Share of a planet's round in which it stands on, or looks at, the house or its lord; and whether it does on this day. */
function slow(g: Graha, sky: number, signs: number[], lords: number[]): [boolean, number] {
  const hits = (s: number) => signs.some((h) => h === s || aspects(g).includes(houseFrom(h, s))) || lords.some((l) => l === s || aspects(g).includes(houseFrom(l, s)));
  let n = 0; for (let s = 0; s < 12; s++) if (hits(s)) n++;
  return [hits(sky), n / 12];
}
function weigh(x: Ready, id: string, ms: number, sky: [number, number]): number {
  const { rows, signs, lords } = x.get(id)!; let sum = 0, w = 0;
  for (const r of rows) { sum += r.weight * r.ranks[cellAt(r, ms)]; w += r.weight; }
  // The two slow planets count as one system each. Seeing the house is worth more the rarer it is.
  for (const [i, [g]] of SLOW.entries()) { const [hit, often] = slow(g, sky[i], signs, lords); sum += hit ? 1 - often / 2 : (1 - often) / 2; w += 1; }
  return sum / w;
}
export async function rectify(eph: Ephemeris, at: { ms: number; lat: number; lon: number }, events: LifeEvent[], o: RectifyOptions = {}, tell?: (done: number) => void | Promise<void>): Promise<Rectified> {
  const window = o.window ?? 60, step = o.step ?? 60, trials = o.trials ?? 200, n = Math.floor((window * 60) / step), ids = [...new Set(events.map((e) => e.matter))];
  if (!events.length) throw new Error("needs at least one event");
  const jds = events.map((e) => jdFromMs(e.ms)), last = Math.max(...events.map((e) => e.ms)), span = Math.max(20 * 365.25 * DAY_MS, last - at.ms + 365 * DAY_MS);
  await eph.cover(jdFromMs(at.ms) - 30, Math.max(...jds) + 400); await eph.coverSlow();
  const s0 = makeChart(eph, at.ms, at.lat, at.lon, o.settings).settings;
  const skyAt = (ms: number) => SLOW.map(([g]) => signOf(grahaLon(eph, g, jdFromMs(ms), s0))) as [number, number];
  const sky = events.map((e) => skyAt(e.ms));
  // Made-up lives: the same events, each on another day of the same person's life so far.
  let seed = 19770613; const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
  const until = Math.max(last, at.ms + 20 * 365.25 * DAY_MS), early = at.ms + 3 * 365.25 * DAY_MS, sets = Array.from({ length: trials }, () => events.map((e) => { const near = e.ms + (rnd() - 0.5) * 16 * 365.25 * DAY_MS, ms = near > early && near < until ? near : early + rnd() * (until - early); return { ms, sky: skyAt(ms) }; }));
  const best = new Float64Array(trials).fill(0), fits: Fit[] = []; let top: { score: number; x: Ready; list: Count[] } | null = null, given: Fit | null = null;
  const score = (x: Ready, when: { ms: number; sky: [number, number] }[]) => when.reduce((s, w, i) => { const b = (events[i].blur ?? 0) * DAY_MS; return s + (b > 20 * DAY_MS ? [-b, 0, b].reduce((q, d) => q + weigh(x, events[i].matter, w.ms + d, w.sky) / 3, 0) : weigh(x, events[i].matter, w.ms, w.sky)); }, 0) / when.length;
  const real = events.map((e, i) => ({ ms: e.ms, sky: sky[i] }));
  for (let i = -n; i <= n; i++) {
    const ms = at.ms + i * step * 1000, c = makeChart(eph, ms, at.lat, at.lon, o.settings), list = counts(c, { eph, day: dayFacts(eph, c, o.offsetSeconds ?? 0) }, 3, (span / DAY_MS) / 365.25), x = ready(c, list, ids), v = score(x, real), f = { ms, off: (i * step) / 60, score: v, ascSign: c.ascSign };
    fits.push(f); if (i === 0) given = f; if (!top || v > top.score) top = { score: v, x, list };
    for (let k = 0; k < trials; k++) { const t = score(x, sets[k]); if (t > best[k]) best[k] = t; }
    if (tell && (i + n) % 8 === 0) await tell((i + n + 1) / (2 * n + 1));
  }
  // Stretches: runs of times whose score is within a tenth of the way down from the best to the middle.
  const sorted = [...fits].map((f) => f.score).sort((a, b) => b - a), mid = sorted[Math.floor(sorted.length / 2)], floor = sorted[0] - (sorted[0] - mid) * 0.35, stretches: Stretch[] = [];
  for (let i = 0; i < fits.length; i++) if (fits[i].score >= floor) { let j = i; while (j + 1 < fits.length && fits[j + 1].score >= floor && fits[j + 1].ascSign === fits[i].ascSign) j++; const b = fits.slice(i, j + 1).reduce((a, f) => (f.score > a.score ? f : a)); stretches.push({ from: fits[i].ms, to: fits[j].ms, best: b.ms, score: b.score, ascSign: b.ascSign }); i = j; }
  const told = events.map((e, i): EventFit => {
    const m = top!.x.get(e.matter)!, by = m.rows.map((r) => { const k = cellAt(r, e.ms), lords = r.cells[k].lords; return { system: r.count.id, name: r.count.name, rank: r.ranks[k], lords, why: lords.map((l) => tie(m.tie, l).why[0] ?? "") }; }).sort((a, b) => b.rank - a.rank);
    const seen = SLOW.filter(([g], q) => slow(g, sky[i][q], m.signs, m.lords)[0]).map(([, w]) => w);
    return { event: e, score: weigh(top!.x, e.matter, e.ms, sky[i]), by: by.slice(0, 5), transit: seen.length ? `${seen.join(" and ")} stood on or looked at the house or its lord` : "neither Jupiter nor Saturn touched the house" };
  });
  const real0 = top!.score, chance = (best.filter((b) => b >= real0).length + 1) / (trials + 1), usual = [...best].sort((a, b) => a - b)[Math.floor(trials / 2)];
  return { fits, stretches: stretches.sort((a, b) => b.score - a.score).slice(0, 5), events: told, given: given!, chance, usual, systems: top!.list.map((k) => k.name) };
}
const tie = (t: ReturnType<typeof ties>, l: Lord): Tie => (l.kind === "sign" ? t.sign[+l.id] : t.planet[l.id as Graha]);
