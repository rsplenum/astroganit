/**
 * Where many ways of counting time point the same way. Every period system is asked one question for each matter of life: how closely are the lords now running tied to it?
 * Each answer is ranked against the rest of the same life in the same system, so no system shouts louder than another; then we count how many stand in their own top third.
 * Not from any book: the ties are the books' (rulership, place, company, aspect, significator, the matter's own division), the counting is ours.
 */
import { aspects, lordOf, timed, type Chart } from "../chart.ts";
import { arudha, rasiSees } from "../jaimini.ts";
import { vargaSign } from "../vargas.ts";
import { DAY_MS } from "../time.ts";
import { GRAHA_NAMES, GRAHAS, houseFrom, LORDS, type Graha } from "../zodiac.ts";
import { PLANET_SYSTEMS, subSpans, type PeriodContext, type Span } from "./periods.ts";
import { signSubSpans, signSystem, type SignSpan } from "./sign-periods.ts";

export interface Matter { id: string; name: string; /** What a person would call it happening. */ event: string; houses: number[]; karaka: Graha[]; varga: number; /** Used only for what has already happened, in checking a birth time; never for what is to come. */ past?: true }
export const MATTERS: Matter[] = [
  { id: "work", name: "Work and standing", event: "A new post, a promotion or a first job", houses: [10], karaka: ["Su", "Sa"], varga: 10 },
  { id: "money", name: "Money", event: "A large gain", houses: [2, 11], karaka: ["Ju"], varga: 2 },
  { id: "marriage", name: "Marriage and partnership", event: "Marriage", houses: [7], karaka: ["Ve"], varga: 9 },
  { id: "children", name: "Children and creation", event: "Birth of a child", houses: [5], karaka: ["Ju"], varga: 7 },
  { id: "home", name: "Home and land", event: "A house or land bought, or a move of home", houses: [4], karaka: ["Mo", "Ma"], varga: 4 },
  { id: "learning", name: "Learning", event: "A degree, or an examination passed", houses: [5, 4], karaka: ["Me", "Ju"], varga: 24 },
  { id: "fortune", name: "Fortune, faith and teachers", event: "A pilgrimage, or meeting a teacher", houses: [9], karaka: ["Ju"], varga: 9 },
  { id: "travel", name: "Life abroad", event: "Going to live in another country", houses: [12, 9], karaka: ["Ra"], varga: 4 },
  { id: "strain", name: "Strain and recovery", event: "A long illness, an operation or an accident", houses: [6, 8], karaka: ["Sa", "Ma"], varga: 30, past: true },
  { id: "parting", name: "Partings", event: "A separation or a divorce", houses: [6, 12], karaka: ["Ra", "Sa"], varga: 9, past: true },
  { id: "mother", name: "Mother", event: "Loss of the mother", houses: [4, 11], karaka: ["Mo"], varga: 12, past: true },
  { id: "father", name: "Father", event: "Loss of the father", houses: [9, 4], karaka: ["Su"], varga: 12, past: true },
  { id: "sibling", name: "Brothers and sisters", event: "Birth of a younger brother or sister", houses: [3], karaka: ["Ma"], varga: 3, past: true },
];
export const matter = (id: string) => { const m = MATTERS.find((x) => x.id === id); if (!m) throw new Error(`no matter "${id}"`); return m; };
const th = (n: number) => `${n}${n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th"}`;

export interface Tie { /** 0 none to 1 as close as can be. */ weight: number; why: string[] }
type Ties = { planet: Record<Graha, Tie>; sign: Tie[] };
const join = (list: [number, string][]): Tie => ({ weight: 1 - list.reduce((p, [w]) => p * (1 - w), 1), why: list.sort((a, b) => b[0] - a[0]).map(([, t]) => t) });
/** How closely every planet and every sign is tied to a matter in this chart. */
export function ties(c: Chart, m: Matter): Ties {
  const lords = m.houses.map((h) => lordOf(c, h)), signs = m.houses.map((h) => (c.ascSign + h - 1) % 12), vAsc = vargaSign(m.varga, c.asc), vSign = Object.fromEntries(GRAHAS.map((g) => [g, vargaSign(m.varga, c.p[g].lon)])) as Record<Graha, number>, own = m.varga > 1;
  const one = (g: Graha): [number, string][] => {
    const out: [number, string][] = [];
    m.houses.forEach((h, i) => {
      if (lords[i] === g) out.push([0.9, `rules the ${th(h)}`]);
      if (c.p[g].house === h) out.push([0.75, `sits in the ${th(h)}`]);
      else if (aspects(g).includes(houseFrom(signs[i], c.signs[g]))) out.push([0.3, `looks at the ${th(h)}`]);
      if (lords[i] !== g && c.signs[lords[i]] === c.signs[g]) out.push([0.4, `is with the lord of the ${th(h)}`]);
      if (own) { if (LORDS[(vAsc + h - 1) % 12] === g) out.push([0.4, `rules the ${th(h)} in D${m.varga}`]); if (houseFrom(vSign[g], vAsc) === h) out.push([0.35, `sits in the ${th(h)} in D${m.varga}`]); }
    });
    if (m.karaka.includes(g)) out.push([0.45, "is its natural planet"]);
    return out;
  };
  const base = Object.fromEntries(GRAHAS.map((g) => [g, one(g)])) as Record<Graha, [number, string][]>;
  // The nodes give what the lord of their sign gives, a little less.
  for (const n of ["Ra", "Ke"] as Graha[]) { const host = LORDS[c.signs[n]], t = join([...base[host]]); if (t.weight > 0.3) base[n].push([t.weight * 0.6, `stands in a sign of the planet that ${t.why[0]}`]); }
  const pada = m.houses.map((h) => arudha(c, h));
  const sign = Array.from({ length: 12 }, (_, s) => join(m.houses.flatMap((h, i): [number, string][] => [
    ...(signs[i] === s ? [[0.9, `is the ${th(h)}`] as [number, string]] : rasiSees(s, signs[i]) ? [[0.3, `looks at the ${th(h)}`] as [number, string]] : []), ...(c.signs[lords[i]] === s ? [[0.7, `holds the lord of the ${th(h)}`] as [number, string]] : []),
    ...(pada[i] === s ? [[0.5, `holds the pada of the ${th(h)}`] as [number, string]] : []), ...(own && (vAsc + h - 1) % 12 === s ? [[0.35, `is the ${th(h)} in D${m.varga}`] as [number, string]] : []),
  ]).concat(m.karaka.filter((g) => c.signs[g] === s).map((g): [number, string] => [0.35, `holds ${GRAHA_NAMES[g].en}`]))));
  return { planet: Object.fromEntries(GRAHAS.map((g) => [g, join(base[g])])) as Record<Graha, Tie>, sign };
}

/** Ways of counting that the books give for the events of life at any birth, and the conditional ones, used only where their condition holds. */
const STARS = ["vimshottari", "ashtottari", "yogini", "kalachakra"], CONDITIONAL = ["shodashottari", "dwadashottari", "panchottari", "shatabdika", "chaturashiti", "dwisaptati", "shattrimsha", "shashtihayani"], SIGNS = ["chara", "narayana", "sudasa", "lagna-kendradi", "trikona", "yogardha", "sudarshana"];
export interface Lord { kind: "planet" | "sign"; id: string }
export interface Cell { start: number; end: number; lords: Lord[] }
export interface Count { id: string; name: string; /** The smallest periods asked for, end to end through the life. */ cells: Cell[] }
/** The periods of every system that counts for this chart, `depth` levels down. */
export function counts(c: Chart, ctx: PeriodContext = {}, depth: 2 | 3 = 2, years = 100): Count[] {
  if (!timed(c)) return [];
  const until = c.ms + years * 365.25 * DAY_MS, keep = (s: { start: number; end: number }) => s.end > c.ms && s.start < until, out: Count[] = [];
  for (const id of [...STARS, ...CONDITIONAL]) {
    const sys = PLANET_SYSTEMS.find((s) => s.id === id)!;
    if (id !== "vimshottari" && id !== "yogini" && id !== "kalachakra" && sys.applies(c, ctx).applies !== true) continue;
    const lord = (s: Span): Lord => (s.kind === "sign" ? { kind: "sign", id: s.lord } : { kind: "planet", id: s.graha ?? s.lord }), cells: Cell[] = [];
    const walk = (s: Span, above: Lord[]) => { const l = [...above, lord(s)]; if (l.length === depth) cells.push({ start: Math.max(s.start, c.ms), end: s.end, lords: l }); else for (const k of subSpans(sys, s, c, ctx)) if (keep(k)) walk(k, l); };
    for (const s of sys.periods(c, ctx)) if (keep(s)) walk(s, []);
    if (cells.length) out.push({ id, name: sys.name, cells });
  }
  for (const id of SIGNS) {
    const sys = signSystem(id), cells: Cell[] = [], walk = (s: SignSpan, above: Lord[]) => { const l: Lord[] = [...above, { kind: "sign", id: String(s.sign) }]; if (l.length === depth) cells.push({ start: Math.max(s.start, c.ms), end: s.end, lords: l }); else for (const k of signSubSpans(id, c, s)) if (keep(k)) walk(k, l); };
    for (const s of sys.periods(c)) if (keep(s)) walk(s, []);
    if (cells.length) out.push({ id, name: sys.name, cells });
  }
  return out;
}
const LEVEL = { 2: [0.5, 0.5], 3: [0.35, 0.4, 0.25] } as const;
export const pull = (t: Ties, lords: Lord[]) => lords.reduce((s, l, i) => s + LEVEL[lords.length as 2 | 3][i] * (l.kind === "sign" ? t.sign[+l.id] : t.planet[l.id as Graha]).weight, 0);
/** Ranks each cell of a system by its tie to the matter, by time: 0.8 means the life spends 80% of its years under lords less closely tied. */
export function ranked(count: Count, t: Ties): { cell: Cell; pull: number; rank: number }[] {
  const all = count.cells.map((cell) => ({ cell, pull: pull(t, cell.lords), rank: 0 })), by = [...all].sort((a, b) => a.pull - b.pull), total = all.reduce((s, x) => s + x.cell.end - x.cell.start, 0);
  for (let i = 0, done = 0; i < by.length;) { let j = i, same = 0; while (j < by.length && by[j].pull - by[i].pull < 1e-9) same += by[j].cell.end - by[j++].cell.start; for (; i < j; i++) by[i].rank = (done + same / 2) / total; done += same; }
  return all;
}

export interface Backer { system: string; name: string; lords: Lord[]; why: string[] }
export interface Peak { start: number; end: number; /** Systems in agreement at the height, of all asked. */ share: number; count: number; of: number; /** Share of the life with agreement at least this strong. */ rare: number; backers: Backer[] }
export interface Agreement { matter: Matter; from: number; step: number; /** For each step of time, the share of systems in their own top third. */ share: Float32Array; systems: { id: string; name: string }[]; peaks: Peak[] }
const TOP = 2 / 3;
/** The agreement of all systems on one matter, through the life, and the stretches between `from` and `to` where it is strongest. */
export function agreement(c: Chart, m: Matter, list: Count[], from = c.ms, to = c.ms + 100 * 365.25 * DAY_MS, most = 4): Agreement {
  const t = ties(c, m), rows = list.map((k) => ({ k, r: ranked(k, t) })), step = 15 * DAY_MS, end = Math.max(...list.flatMap((k) => k.cells[k.cells.length - 1].end)), n = Math.ceil(Math.min(100 * 365.25 * DAY_MS, end - c.ms) / step), share = new Float32Array(n), asked = new Uint8Array(n);
  for (const { r } of rows) for (const x of r) { const a = Math.max(0, Math.ceil((x.cell.start - c.ms) / step)), b = Math.min(n, Math.ceil((x.cell.end - c.ms) / step)); for (let i = a; i < b; i++) { asked[i]++; if (x.rank >= TOP) share[i]++; } }
  for (let i = 0; i < n; i++) share[i] = asked[i] ? share[i] / asked[i] : 0;
  const sorted = Float32Array.from(share).sort(), rare = (v: number) => { let lo = 0, hi = n; while (lo < hi) { const mid = (lo + hi) >> 1; if (sorted[mid] < v - 1e-6) lo = mid + 1; else hi = mid; } return (n - lo) / n; };
  // Peaks: take the highest step, spread while within one system of it, mask it with a margin, go again.
  const a = Math.max(0, Math.floor((from - c.ms) / step)), b = Math.min(n, Math.ceil((to - c.ms) / step)), free = new Uint8Array(n).fill(1), peaks: Peak[] = [];
  while (peaks.length < most) {
    let best = -1; for (let i = a; i < b; i++) if (free[i] && (best < 0 || share[i] > share[best])) best = i;
    if (best < 0 || rare(share[best]) > 0.25) break;
    const least = share[best] - 1.01 / asked[best]; let i = best, j = best; while (i > a && free[i - 1] && share[i - 1] >= least) i--; while (j < b - 1 && free[j + 1] && share[j + 1] >= least) j++;
    const at = c.ms + best * step, backers = rows.flatMap(({ k, r }) => { const x = r.find((y) => at >= y.cell.start && at < y.cell.end); return x && x.rank >= TOP ? [{ system: k.id, name: k.name, lords: x.cell.lords, why: x.cell.lords.map((l) => (l.kind === "sign" ? t.sign[+l.id] : t.planet[l.id as Graha]).why[0] ?? "") }] : []; });
    peaks.push({ start: c.ms + i * step, end: c.ms + (j + 1) * step, share: share[best], count: backers.length, of: asked[best], rare: rare(share[best]), backers });
    for (let q = Math.max(0, i - 12); q < Math.min(n, j + 13); q++) free[q] = 0;
  }
  return { matter: m, from: c.ms, step, share, systems: list.map(({ id, name }) => ({ id, name })), peaks: peaks.sort((x, y) => x.start - y.start) };
}
export const agreements = (c: Chart, ctx: PeriodContext = {}, from?: number, to?: number) => { const list = counts(c, ctx); return MATTERS.filter((m) => !m.past).map((m) => agreement(c, m, list, from, to)); };
