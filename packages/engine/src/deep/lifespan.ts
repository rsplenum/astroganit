/**
 * AYURDAYA: ARITHMETIC FROM OLD BOOKS. NOT A FORECAST, AND NEVER TO BE PRESENTED AS ONE.
 *
 * The old texts carry several sums by which years were once counted from a chart. They contradict one another, nothing supports any of them,
 * and a number from here put in front of a reader as a length of life would be false and could do harm. They are kept so that a scholar can
 * work a printed example or compare the schools. This module is left out of every ordinary report; each object it returns carries
 * `grave: "death"` so that any page, export or search can refuse it.
 *
 * Sources: Brihat Parashara Hora Shastra 43, 44 and 71 (BPHS, Santhanam's numbering), Brihat Jataka 7 (BJ) with Bhattotpala's reading,
 * Jaimini Sutra 2.1, Jataka Parijata 5, and Patel and Aiyar's "Ashtakavarga" XV. Where the books differ the reading is a named option.
 */
import { norm360, sep } from "../angle.ts";
import { aspectsSign, benefic, linked, lordOf, lordship, together, type Chart } from "../chart.ts";
import type { DayFacts } from "../shadbala.ts";
import { vargaSign } from "../vargas.ts";
import { compound, EXALT, GRAHAS, houseFrom, LORDS, modality, natural, SEVEN, signOf, VIM_ORDER, type Graha } from "../zodiac.ts";
import type { BinduSet } from "./bindus.ts";
import { bhavaBala, FULL_RAYS, shadbalaLedger, TARAS, warsOf, type Tara } from "./strength.ts";

/** The mark every object here carries, down to the smallest; only tables keyed by planet or method go without, and what they hold is marked. */
export interface GraveMark { grave: "death" }
const G: GraveMark = { grave: "death" };
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const each = <T>(f: (g: Tara) => T) => Object.fromEntries(TARAS.map((g) => [g, f(g)])) as Record<Tara, T>;
/** Years of 360 days into years of the Sun (Surya Siddhanta's, 365.258756 days). */
const SOLAR = 360 / 365.258756;

/* ------------------------------------------- pinda, nisarga, amsha --------------------------------------------- */

export type LifeMethod = "pinda" | "nisarga" | "amsha" | "jivasarman";
/** Full years of each planet at deepest exaltation: BPHS 43.4-8 and BJ 7.1; BPHS 43.16-17; BJ 7.9, one seventh each of 120 years 5 days. */
export const FULL_YEARS: Record<Exclude<LifeMethod, "amsha">, Record<Tara, number>> = {
  pinda: { Su: 19, Mo: 25, Ma: 15, Me: 12, Ju: 15, Ve: 21, Sa: 20 }, nisarga: { Su: 20, Mo: 1, Ma: 2, Me: 9, Ju: 18, Ve: 20, Sa: 50 }, jivasarman: each(() => (120 + 5 / 360) / 7),
};
export type CutKind = "astangata" | "shatru" | "chakrapata" | "krurodaya" | "neecha";
export interface LifeOptions {
  /** Sets every reading below at once; any of them can still be given by itself. */
  school?: "parashara" | "varahamihira";
  /** Who is spared in an enemy's sign. "retrograde": a planet moving backward (BPHS 43.9 as Santhanam reads it). "mars": the word vakra is Mars (Bhattotpala on BJ 7.2). */
  vakra?: "retrograde" | "mars";
  enmity?: "natural" | "compound";
  /** Loss in the visible half: whole steps 1, 1/2 .. 1/6 from the twelfth back to the seventh (BPHS 43.10-11, BJ 7.3), or in proportion to the place inside the bhava (Santhanam's notes). Helpful planets lose half as much, and only the strongest in a house loses. */
  chakrapata?: "steps" | "proportional";
  houses?: "sign" | "bhava";
  /** A harmful planet rising. "occupant": that planet loses lagna/360 of its own years (BPHS 43.12-13). "risen": the whole loses navamsas risen in the sign/108 (BJ 7.4, Bhattotpala). "aries": the whole loses lagna/360 (others). Half if a helpful planet looks on. */
  krurodaya?: "occupant" | "risen" | "aries" | "none";
  /** What the ascendant adds. "rashi": signs from Aries; "navamsa": the same for its navamsa sign; "stronger": whichever lord is stronger (BPHS 43.14-15); "risen": navamsas risen in the sign (BJ 7.2). */
  lagna?: "rashi" | "navamsa" | "stronger" | "risen";
  /** Amshayu only. "parashara": three times in exaltation or own sign, twice in own navamsa, own drekkana or vargottama (BPHS 43.21). "satya": three times exalted or retrograde, twice in own sign, own navamsa, own drekkana or vargottama (BJ 7.11). */
  raise?: "parashara" | "satya";
  /** Amshayu only: a planet in its fall gives half (BJ 7.11 carries the first count's losses over; LJ 9.4, Saravali 39.10), or keeps its years, as BPHS 43.18-22 names no such loss. In the other counts the distance from exaltation has already taken it. */
  fall?: "half" | "kept";
  /** Is the ascendant strong? Satya then adds its signs as well (BJ 7.12). */
  lagnaStrong?: boolean;
  /** Strength of each planet, any unit, to find the strongest in a house and the stronger lord. Left out: closeness to exaltation. */
  strength?: Partial<Record<Tara, number>>;
}
export interface LifeCut extends GraveMark { kind: CutKind; share: number; years: number; why: string }
export interface LifeLine extends GraveMark {
  id: Tara; full: number | null; base: number;
  raises: (GraveMark & { why: string; by: number })[]; raised: number;
  /** Every reduction that falls on the planet; only the greatest is taken (BPHS 43 notes; BJ 7.13). */
  cuts: LifeCut[]; taken: CutKind | null; years: number;
}
export interface LifeSum extends GraveMark {
  method: LifeMethod; school: "parashara" | "varahamihira"; lines: Record<Tara, LifeLine>; planets: number;
  lagna: GraveMark & { way: string; years: number };
  /** Loss on the whole, when that reading is chosen. */
  whole: (GraveMark & { kind: "krurodaya"; share: number; years: number }) | null;
  total: number; /** The same in years of the Sun. */ solar: number;
}
const VISIBLE: Record<number, number> = { 12: 1, 11: 1 / 2, 10: 1 / 3, 9: 1 / 4, 8: 1 / 5, 7: 1 / 6 }, CRUEL: Tara[] = ["Su", "Ma", "Sa"];
const fromExaltation = (g: Tara, lon: number) => sep(lon, EXALT[g][0] * 30 + EXALT[g][1]);
/** Edges of the twelve bhavas: midway between their middles. */
const bhavaEdges = (c: Chart) => c.bhavaMiddles.map((m, i) => { const before = c.bhavaMiddles[(i + 11) % 12]; return norm360(before + norm360(m - before) / 2); });

export function ayurdayaSum(c: Chart, method: LifeMethod, options: LifeOptions = {}): LifeSum {
  const school = options.school ?? "parashara", old = school === "varahamihira";
  const o = { vakra: options.vakra ?? (old ? "mars" : "retrograde"), enmity: options.enmity ?? "natural", chakrapata: options.chakrapata ?? "steps", houses: options.houses ?? "sign", krurodaya: options.krurodaya ?? (old ? "risen" : "occupant"), lagna: options.lagna ?? (old ? "risen" : "stronger"), raise: options.raise ?? (old ? "satya" : "parashara"), fall: options.fall ?? (old ? "half" : "kept") };
  const force = (g: Tara) => options.strength?.[g] ?? 180 - fromExaltation(g, c.p[g].lon), edges = bhavaEdges(c);
  const spot = (lon: number): [number, number] => { const i = edges.findIndex((e, k) => norm360(lon - e) < norm360(edges[(k + 1) % 12] - e)); return [i + 1, norm360(lon - edges[i]) / norm360(edges[(i + 1) % 12] - edges[i])]; };
  const seat = (g: Tara) => (o.houses === "bhava" || o.chakrapata === "proportional" ? spot(c.p[g].lon)[0] : c.p[g].house);
  const helpful = (g: Tara) => !CRUEL.includes(g); // the Moon and Mercury count with the helpful here (Santhanam's notes)
  const rising = CRUEL.filter((g) => c.p[g].house === 1), watched = (["Ju", "Ve", "Me"] as Tara[]).some((g) => aspectsSign(c, g, c.ascSign)), half = watched ? 0.5 : 1;

  const lines = each((id): LifeLine => {
    const p = c.p[id], full = method === "amsha" ? null : FULL_YEARS[method][id], base = full === null ? (p.lon / (10 / 3)) % 12 : (full * (360 - fromExaltation(id, p.lon))) / 360, lord = LORDS[p.sign];
    const raises: LifeLine["raises"] = [], cuts: LifeCut[] = [], cut = (kind: CutKind, share: number, why: string) => cuts.push({ ...G, kind, share, years: 0, why });
    if (method === "amsha") {
      const up = p.sign === EXALT[id][0], own = lord === id, nine = LORDS[p.navamsa] === id, third = LORDS[vargaSign(3, p.lon)] === id;
      if (up) raises.push({ ...G, why: "exalted", by: 3 });
      if (own) raises.push({ ...G, why: "own sign", by: o.raise === "parashara" ? 3 : 2 });
      if (p.retro && o.raise === "satya") raises.push({ ...G, why: "retrograde", by: 3 });
      if (nine) raises.push({ ...G, why: "own navamsa", by: 2 });
      if (third) raises.push({ ...G, why: "own drekkana", by: 2 });
      if (p.vargottama) raises.push({ ...G, why: "vargottama", by: 2 });
    }
    const raised = base * Math.max(1, ...raises.map((r) => r.by));
    if (p.combust && id !== "Ve" && id !== "Sa") cut("astangata", 1 / 2, "lost in the Sun's light");
    if (method === "amsha" && o.fall === "half" && p.sign === (EXALT[id][0] + 6) % 12) cut("neecha", 1 / 2, "in its fall");
    const hostile = lord !== id && (o.enmity === "natural" ? natural(id, lord) : compound(id, lord, c.signs)) < 0, spared = o.vakra === "mars" ? id === "Ma" : p.retro;
    if (hostile && !spared) cut("shatru", 1 / 3, `in the sign of ${lord}, an enemy`);
    const house = seat(id), rivals = TARAS.filter((g) => seat(g) === house);
    if (VISIBLE[house] && rivals.every((g) => force(g) <= force(id))) {
      const share = o.chakrapata === "steps" ? VISIBLE[house] : 1 / (14 - house - spot(p.lon)[1]);
      cut("chakrapata", share * (helpful(id) ? 0.5 : 1), `in house ${house}`);
    }
    if (o.krurodaya === "occupant" && rising.includes(id)) cut("krurodaya", (c.asc / 360) * half, "a harmful planet rising");
    for (const x of cuts) x.years = raised * x.share;
    const worst = cuts.length ? cuts.reduce((a, b) => (b.share > a.share ? b : a)) : null;
    return { ...G, id, full, base, raises, raised, cuts, taken: worst?.kind ?? null, years: raised - (worst?.years ?? 0) };
  });

  const planets = sum(TARAS.map((g) => lines[g].years)), risen = (c.asc % 30) / (10 / 3), share = o.krurodaya === "risen" ? risen / 108 : c.asc / 360;
  const whole = (o.krurodaya === "risen" || o.krurodaya === "aries") && rising.length && !(old && method === "amsha") ? { ...G, kind: "krurodaya" as const, share: share * half, years: planets * share * half } : null; // BJ 7.12: none in Satya's count
  const nine = (c.asc / (10 / 3)) % 12, lords = [LORDS[c.ascSign], LORDS[Math.floor(nine)]] as [Tara, Tara];
  const way = o.lagna === "stronger" ? (force(lords[1]) >= force(lords[0]) ? "navamsa" : "rashi") : o.lagna;
  const satya = method === "amsha" && old, lagna = satya ? { ...G, way: options.lagnaStrong ? "navamsas and signs" : "navamsas", years: nine + (options.lagnaStrong ? c.asc / 30 : 0) } : { ...G, way, years: way === "navamsa" ? nine : way === "rashi" ? c.asc / 30 : risen };
  const total = planets - (whole?.years ?? 0) + lagna.years;
  return { ...G, method, school, lines, planets, lagna, whole, total, solar: total * SOLAR };
}

/** Which count the books would use: by the strongest of the ascendant (amsha), the Sun (pinda) and the Moon (nisarga), by full Shadbala. BPHS 43.31 weighs the ascendant by its lord; Saravali 39.2, and the school of Varahamihira here, by the ascendant itself (Bhava bala). */
export function ayurdayaSums(c: Chart, day: DayFacts, options: LifeOptions = {}): GraveMark & { strength: Record<"lagna" | Tara, number>; chosen: LifeMethod; counts: Record<LifeMethod, LifeSum> } {
  const led = shadbalaLedger(c, day), lagna = bhavaBala(c, day, led)[0].total, strength = { lagna, ...each((g) => led.planets[g].total) }, first = options.school === "varahamihira" ? lagna : strength[LORDS[c.ascSign] as Tara], top = Math.max(first, strength.Su, strength.Mo), chosen: LifeMethod = top === first ? "amsha" : top === strength.Su ? "pinda" : "nisarga";
  const o: LifeOptions = { strength, lagnaStrong: lagna >= Math.max(...TARAS.map((g) => strength[g])), ...options };
  return { ...G, strength, chosen, counts: { pinda: ayurdayaSum(c, "pinda", o), nisarga: ayurdayaSum(c, "nisarga", o), amsha: ayurdayaSum(c, "amsha", o), jivasarman: ayurdayaSum(c, "jivasarman", o) } };
}

/** Years by rays (Jataka Parijata 5.23-25): its full rays x (360 - distance from exaltation) / 360, doubled in own, exalted or great friend's sign or retreat, a twelfth off in an enemy's sign, half if lost in the Sun's light. The eighth taken off just after a retreat ends is not worked: a chart does not hold when that was. */
export function rashmyayu(c: Chart): GraveMark & { lines: Record<Tara, GraveMark & { base: number; factors: (GraveMark & { why: string; by: number })[]; years: number }>; total: number } {
  const lines = each((g) => {
    const p = c.p[g], lord = LORDS[p.sign], tie = compound(g, lord, c.signs), base = ((360 - fromExaltation(g, p.lon)) * FULL_RAYS[g]) / 360, factors: (GraveMark & { why: string; by: number })[] = [];
    if (lord === g || p.sign === EXALT[g][0] || tie === 2 || (p.retro && g !== "Su" && g !== "Mo")) factors.push({ ...G, why: lord === g ? "own sign" : p.sign === EXALT[g][0] ? "exalted" : tie === 2 ? "great friend's sign" : "retrograde", by: 2 });
    else if (tie < 0) factors.push({ ...G, why: "enemy's sign", by: 11 / 12 });
    if (p.combust && g !== "Ve" && g !== "Sa") factors.push({ ...G, why: "combust", by: 1 / 2 });
    return { ...G, base, factors, years: factors.reduce((v, f) => v * f.by, base) };
  });
  return { ...G, lines, total: sum(TARAS.map((g) => lines[g].years)) };
}

/* ------------------------------------------------ by ashtakavarga ----------------------------------------------- */

/** Days and years for a sign with 0 to 8 points (BPHS 71.2-5). */
const BY_POINTS = [2 / 360, 1.5 / 360, 1 / 360, 0.5 / 360, 7.5 / 360, 2, 4, 6, 8];
export interface CycleYears extends GraveMark { raw: number; folded: number; cuts: (GraveMark & { why: string; share: number })[]; years: number }
export interface BinduYears extends GraveMark {
  /** Half the sum over the twelve signs (BPHS 71.2-6). */
  byTable: number;
  /** pinda / 30, twelves cast out (Aiyar XV.9-10), and the planet's points in its own place (XV.13): half at debility, double at exaltation, halved when lost in the Sun, doubled for a retrograde Mars. */
  byPinda: number; byPoints: number;
  /** pinda x 7 / 27, folded back at every 27, then the greatest of the reductions, then 324/365 (XV.14-23). */
  byCycle: CycleYears;
}
/** Folding at 27 (XV.14-17): kept below 27, 54 less it below 54, it less 54 below 81, 108 less it below 108. */
const foldCycle = (raw: number) => { const turn = Math.floor(raw / 27); return turn % 2 ? 27 * (turn + 1) - raw : raw - 27 * turn; };
/**
 * `chakrapata`: the loss in the visible half by whole steps as XV.19 states it, or "proportional" as the book's own example works Saturn: one part in (ascendant less planet) / 30.
 * Not worked: XV.11, which asks for changes by friendly and hostile vargas and aspects but gives no amounts. The Sun or Moon is taken as joined to a node in the same sign; the verse leaves the degrees open.
 */
export function binduYears(c: Chart, set: BinduSet, options: { chakrapata?: "steps" | "proportional" } = {}): GraveMark & { planets: Record<Tara, BinduYears>; lagna: GraveMark & { byPinda: number; byCycle: CycleYears & { /** Signs from Aries, added after the rest (XV.21-23). */ signs: number } }; totals: GraveMark & { byTable: number; byPinda: number; byPoints: number; byCycle: number } } {
  const beaten = new Set(warsOf(c).map((w) => w.loser));
  const planets = each((g): BinduYears => {
    const row = set.rows[g], sign = set.signs[g]!, p = c.p[g], rise = (180 - fromExaltation(g, p.lon)) / 180, weigh = (y: number) => (y / 2 + 1.5 * y * rise) * (p.combust ? 0.5 : 1) * (g === "Ma" && p.retro ? 2 : 1);
    const plain = row.pinda.sum / 30, raw = (row.pinda.sum * 7) / 27, folded = foldCycle(raw), cuts: CycleYears["cuts"] = [], cut = (why: string, share: number) => cuts.push({ ...G, why, share }), house = houseFrom(sign, set.ascSign);
    if (SEVEN.some((x) => x !== g && set.signs[x] === sign)) cut("with another planet", 1 / 2);
    if (p.combust) cut("combust", 1 / 2);
    if (sign === (EXALT[g][0] + 6) % 12) cut("debilitated", 1 / 2);
    if (LORDS[sign] !== g && natural(g, LORDS[sign]) < 0) cut("enemy's sign", 1 / 3);
    if (VISIBLE[house]) cut(`visible half, house ${house}`, (options.chakrapata === "proportional" ? 1 / Math.max(1, norm360(c.asc - p.lon) / 30) : VISIBLE[house]) * (CRUEL.includes(g) ? 1 : 0.5));
    if (beaten.has(g)) cut("beaten in war", 1 / 3);
    if ((g === "Su" || g === "Mo") && [set.signs.Ra, set.signs.Ke].includes(sign)) cut("with a node", 1 / 3);
    return { ...G, byTable: sum(row.points.map((n) => BY_POINTS[n])) / 2, byPinda: weigh(plain > 12 ? plain % 12 || 12 : plain), byPoints: weigh(row.points[sign]), byCycle: { ...G, raw, folded, cuts, years: folded * (1 - Math.max(0, ...cuts.map((x) => x.share))) * (324 / 365) } };
  });
  const own = set.rows.As.pinda.sum, raw = (own * 7) / 27, folded = foldCycle(raw), signs = c.asc / 30, lagna = { ...G, byPinda: own / 30, byCycle: { ...G, raw, folded, cuts: [], signs, years: folded * (324 / 365) + signs } }, add = (f: (x: BinduYears) => number) => sum(TARAS.map((g) => f(planets[g])));
  return { ...G, planets, lagna, totals: { ...G, byTable: add((x) => x.byTable), byPinda: add((x) => x.byPinda) + lagna.byPinda, byPoints: add((x) => x.byPoints), byCycle: add((x) => x.byCycle.years) + lagna.byCycle.years } };
}

/* -------------------------------------------- Jaimini's three pairs --------------------------------------------- */

export const LIFE_CLASSES = ["very short", "short", "medium", "long", "very long"] as const;
export type LifeClass = (typeof LIFE_CLASSES)[number];
/** Two signs by kind (Jaimini 2.1.2-4; BPHS 43.33-36): 0 movable, 1 fixed, 2 dual. */
const byKinds = (a: number, b: number): "short" | "medium" | "long" => { const k = [a, b].sort().join(""); return k === "00" || k === "12" ? "long" : k === "01" || k === "22" ? "medium" : "short"; };
export interface LifePair extends GraveMark { id: "lords" | "saturn-moon" | "lagna-hora"; members: (GraveMark & { id: string; lon: number; kind: "movable" | "fixed" | "dual" })[]; span: "short" | "medium" | "long" }
export interface KakshyaChange extends GraveMark { by: -1 | 1; why: string; source: string; /** Counted in `after`; the rest are listed only. */ applied: boolean }
export interface ThreePairs extends GraveMark {
  pairs: LifePair[]; span: "short" | "medium" | "long"; agreeing: number; decidedBy: "majority" | "lagna-hora" | "saturn-moon";
  /** Greatest years of the span for that many agreeing pairs, and the third of it that one class is worth. */
  limit: number; unit: number;
  /** Share lost: the mean distance already passed in their signs by the pairs that decided (BPHS 43.45-46): nothing at the start of a sign, the whole unit at its end. */
  passed: number; years: number;
  changes: KakshyaChange[]; after: LifeClass; /** Same working within the changed span; null for the two outer spans. */ yearsAfter: number | null;
}
/**
 * `horaLagna`: longitude of the Hora lagna (see `specialAscendants`).
 * `saturn`, when he is spared from lowering the class: "either" in his own or exalted sign, or touched by harmful planets only (BPHS 43.47); "both" needs the two together (S. Mishra on Jaimini 2.1.12-13).
 * `short`: greatest years of a short span with three, two or one pair agreeing:
 * "karika" 40, 36, 32 (Vriddha Karika, as Jaimini's commentators) or "parashara" 32, 36, 40 (BPHS 43.41-44 as Santhanam reads it).
 * Santhanam's own example multiplies the mean by the limit instead of taking it off, which turns 43.45-46 round; the verse is followed here.
 */
export function threePairs(c: Chart, horaLagna: number, options: { short?: "karika" | "parashara"; saturn?: "either" | "both" } = {}): ThreePairs {
  const { short = "karika", saturn = "either" } = options;
  const first = LORDS[c.ascSign] as Tara, eighth = lordOf(c, 8) as Tara, kind = (lon: number) => modality(signOf(lon)), words = ["movable", "fixed", "dual"] as const;
  const pair = (id: LifePair["id"], a: [string, number], b: [string, number]): LifePair => ({ ...G, id, members: [a, b].map(([name, lon]) => ({ ...G, id: name, lon, kind: words[kind(lon)] })), span: byKinds(kind(a[1]), kind(b[1])) });
  const at = (g: Tara): [string, number] => [g, c.p[g].lon], pairs = [pair("lords", at(first), at(eighth)), pair("saturn-moon", at("Sa"), at("Mo")), pair("lagna-hora", ["lagna", c.asc], ["hora lagna", norm360(horaLagna)])];
  const votes = (s: string) => pairs.filter((p) => p.span === s).length, most = pairs.find((p) => votes(p.span) > 1), moon = c.p.Mo.house === 1 || c.p.Mo.house === 7;
  const decidedBy = most ? "majority" as const : moon ? "saturn-moon" as const : "lagna-hora" as const, span = most ? most.span : pairs.find((p) => p.id === decidedBy)!.span, agreeing = votes(span);
  const unitOf = (s: LifeClass, n: number) => (s === "short" && short === "parashara" ? [0, 40, 36, 32] : [0, 32, 36, 40])[n], rank = { short: 0, medium: 1, long: 2 } as Record<string, number>;
  const deciding = pairs.filter((p) => p.span === span), passed = sum(deciding.flatMap((p) => p.members.map((m) => (m.lon % 30) / 30))) / (2 * deciding.length), worked = (s: LifeClass) => unitOf(s, agreeing) * (rank[s] + 1 - passed);

  // BPHS 43.47 adds that some raise the class for Saturn instead of lowering it; the first reading is the one worked.
  const changes: KakshyaChange[] = [], note = (by: -1 | 1, applied: boolean, why: string, source: string) => changes.push({ ...G, by, applied, why, source });
  const met = (g: Graha) => GRAHAS.filter((x) => x !== g && (together(c, x, g) || aspectsSign(c, x, c.signs[g]))), sa = c.p.Sa, ju = c.p.Ju;
  if (deciding.some((p) => p.members.some((m) => m.id === "Sa"))) {
    const near = met("Sa"), high = LORDS[sa.sign] === "Sa" || sa.sign === EXALT.Sa[0], rough = near.length > 0 && near.every((g) => !benefic(c, g)), why = [high ? "in his own or exalted sign" : "", rough ? "with or seen by harmful planets only" : ""].filter(Boolean);
    const spared = saturn === "both" ? high && rough : high || rough;
    note(-1, !spared, `Saturn is one of the deciding pair${why.length ? `, ${why.join(" and ")}` : ""}${spared ? ": spared" : ""}`, "Jaimini 2.1.10-13; BPHS 43.47");
  }
  if (ju.house === 1 || ju.house === 7) { const near = met("Ju"), pure = near.every((g) => benefic(c, g)); note(1, pure, pure ? "Jupiter in the first or seventh, touched by helpful planets only" : "Jupiter in the first or seventh, but touched by harmful planets", "Jaimini 2.1.14; BPHS 43.48"); }
  // Jaimini 2.1.23-27 adds seats hemmed or held in trine by harmful (down) or helpful (up) planets. Commentators do not agree on how far these go, so they are shown and not applied.
  const soul = TARAS.reduce((a, b) => (c.p[b].deg > c.p[a].deg ? b : a));
  for (const [name, seat] of [["lagna", c.ascSign], ["seventh", (c.ascSign + 6) % 12], ["atmakaraka", c.p[soul].sign], ["Jupiter", ju.sign]] as [string, number][]) for (const [where, houses] of [["second and twelfth", [2, 12]], ["trines", [5, 9]]] as [string, number[]][]) {
    const held = houses.map((h) => GRAHAS.filter((g) => houseFrom(c.signs[g], seat) === h));
    if (held.every((x) => x.length && x.every((g) => !benefic(c, g)))) note(-1, false, `harmful planets in the ${where} from ${name}`, "Jaimini 2.1.23-27");
    if (held.every((x) => x.length && x.every((g) => benefic(c, g)))) note(1, false, `helpful planets in the ${where} from ${name}`, "Jaimini 2.1.23-27");
  }
  const after = LIFE_CLASSES[Math.max(0, Math.min(4, LIFE_CLASSES.indexOf(span) + sum(changes.filter((x) => x.applied).map((x) => x.by))))];
  return { ...G, pairs, span, agreeing, decidedBy, limit: unitOf(span, agreeing) * (rank[span] + 1), unit: unitOf(span, agreeing), passed, years: worked(span), changes, after, yearsAfter: after in rank ? worked(after) : null };
}
/** BPHS 43.71: the stronger of the lords of the first and eighth, in an angle long, in the next house medium, in the last short. */
export function spanByLords(c: Chart, strength: Record<Tara, number>): GraveMark & { lord: Tara; house: number; span: "short" | "medium" | "long" } {
  const a = LORDS[c.ascSign] as Tara, b = lordOf(c, 8) as Tara, lord = strength[b] > strength[a] ? b : a, house = c.p[lord].house;
  return { ...G, lord, house, span: (["long", "medium", "short"] as const)[(house - 1) % 3] };
}

/* --------------------------------------------------- marakas ---------------------------------------------------- */

export interface MarakaLine extends GraveMark { id: Graha; /** 1 first, 2 second, 3 by other counts. */ grade: 1 | 2 | 3; reasons: (GraveMark & { why: string; verse: string })[] }
/** Planets the texts name as marakas, by lordship and place. Lists only: no periods are attached. */
export function marakas(c: Chart): GraveMark & { order: MarakaLine[]; houses: (GraveMark & { house: 2 | 7; sign: number; lord: Graha })[]; stars: (GraveMark & { from: 3 | 5 | 7; star: number; lord: Graha; span: "short" | "medium" | "long" })[]; drekkana22: GraveMark & { sign: number; lord: Graha } } {
  const found = new Map<Graha, MarakaLine>(), add = (id: Graha, grade: 1 | 2 | 3, why: string, verse: string) => { const x = found.get(id) ?? { ...G, id, grade, reasons: [] }; x.grade = Math.min(x.grade, grade) as 1 | 2 | 3; x.reasons.push({ ...G, why, verse }); found.set(id, x); };
  const good = (g: Graha) => benefic(c, g), two = lordOf(c, 2), seven = lordOf(c, 7), twelve = lordOf(c, 12);
  add(two, 1, "lord of the 2nd", "44.3-5"); add(seven, 1, "lord of the 7th", "44.3-5");
  for (const g of GRAHAS) {
    if (!good(g) && SEVEN.includes(g) && [2, 7].includes(c.p[g].house)) add(g, 1, `harmful planet in the ${c.p[g].house === 2 ? "2nd" : "7th"}`, "44.3-5");
    for (const l of new Set([two, seven])) if (!good(g) && SEVEN.includes(g) && g !== l && together(c, g, l)) add(g, 1, `harmful planet with ${l}`, "44.3-5");
    if (good(g) && g !== twelve && linked(c, g, twelve)) add(g, 2, "helpful planet tied to the lord of the 12th", "44.6-7");
    if (SEVEN.includes(g) && !good(g) && lordship(c, g) === "bad") add(g, 2, "harmful by nature and by lordship", "44.6-7");
  }
  add(lordOf(c, 8), 2, "lord of the 8th", "44.6-7");
  const birth = c.p.Mo.nak, stars = ([[3, "short"], [5, "medium"], [7, "long"]] as const).map(([from, span]) => { const star = (birth + from - 1) % 27; return { ...G, from, star, lord: VIM_ORDER[star % 9], span }; });
  const far = norm360(c.asc + 210), d3 = vargaSign(3, far), drekkana22 = { ...G, sign: d3, lord: LORDS[d3] };
  add(drekkana22.lord, 3, "lord of the 22nd drekkana", "44.15-21");
  for (const h of [2, 12]) { const l = LORDS[(c.signs.Mo + h - 1) % 12]; if (!good(l)) add(l, 3, `harmful lord of the ${h === 2 ? "2nd" : "12th"} from the Moon`, "44.15-21"); }
  add(lordOf(c, 6), 3, "lord of the 6th", "44.15-21");
  const prime = [...found.values()].filter((x) => x.grade === 1).map((x) => x.id), sa = c.p.Sa;
  const ill = [6, 8, 12].includes(sa.house) || ["debilitated", "enemy", "great-enemy"].includes(sa.dignity), bound = prime.find((g) => g !== "Sa" && linked(c, "Sa", g));
  if (ill && bound) add("Sa", 1, `ill placed and tied to ${bound}: he goes before the rest`, "44.9");
  for (const n of ["Ra", "Ke"] as Graha[]) {
    const h = c.p[n].house, from = prime.find((g) => SEVEN.includes(g) && [1, 7].includes(houseFrom(c.signs[n], c.signs[g])));
    if ([1, 7, 8, 12].includes(h)) add(n, 2, `in house ${h}`, "44.22-24"); else if (from && ![3, 5, 9, 11].includes(h)) add(n, 2, `with or opposite ${from}`, "44.22-24");
    if (n === "Ra" && (c.ascSign === 9 || c.ascSign === 7)) add(n, 2, "ascendant Capricorn or Scorpio", "44.22-24");
  }
  const lead = (x: MarakaLine) => (x.reasons.some((r) => r.verse === "44.9") ? 0 : x.grade), order = [...found.values()].sort((a, b) => lead(a) - lead(b) || b.reasons.length - a.reasons.length);
  return { ...G, order, houses: [{ ...G, house: 2, sign: (c.ascSign + 1) % 12, lord: two }, { ...G, house: 7, sign: (c.ascSign + 6) % 12, lord: seven }], stars, drekkana22 };
}
