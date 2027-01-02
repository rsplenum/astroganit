/**
 * Two charts read together, beyond the thirty-six points of `match.ts` and the bare ten agreements of `porutham.ts`:
 *
 * - `southern`: the ten agreements with every exception of Kalaprakashika (N. P. Subramania Iyer, 1917, chapter 13; out of copyright), its pairs of stars that
 *   are happy or unhappy together, the sex of the stars, the seven clans, and its rule that five of the ten must agree.
 * - `pointers`: what each chart says of the sign the partner will be born in (Phaladeepika 10.11; Jataka Parijata 14.32 and 14.33), and, as no book or program does,
 *   how many of the twelve signs the rule names: a rule that names ten of them will be met by nearly anybody.
 * - `loads`: where the five hard planets fall from the ascendant, the Moon and Venus of each. Kerala weighs these against each other. The printed weights
 *   disagree, so each counts one here, and the reader sees the places.
 * - `overlay`, `sights`, `points`: one chart laid on the other.
 * - `turns`, `together`: both lives on one line of time: when the two change their great period within months of each other, and when the many period
 *   systems agree on marriage, or on a child, for both at once.
 * - `middle`, `between`: the composite and the Davison chart of Western practice. No old Indian book has them.
 *
 * Traditional tests count from the woman's star to the man's. Where a pair is not a man and a woman the symmetrical parts still hold, and the count is shown both ways.
 */
import { mod, norm360, sep } from "../angle.ts";
import { ashtakavarga } from "../ashtakavarga.ts";
import { aspectsSign, lordOf, makeChart, signOfHouse, timed, type Chart } from "../chart.ts";
import { subPeriods, vimshottari } from "../dashas.ts";
import type { Ephemeris } from "../ephemeris.ts";
import { matchStars, type StarPlace } from "../match.ts";
import { poruthams, rajjuOf, type Porutham } from "../porutham.ts";
import { DAY_MS } from "../time.ts";
import { vargaSign } from "../vargas.ts";
import { EXALT, GRAHAS, houseFrom, isOdd, LORDS, NAKSHATRAS, natural, signOf, SIGNS, type Graha } from "../zodiac.ts";
import { agreement, counts, matter, type Agreement } from "./agree.ts";

const STAR = (n: number) => NAKSHATRAS[n].en, SIGN = (s: number) => SIGNS[s].en, CORD = ["foot", "thigh", "waist", "neck", "head"];

/* ---------- The ten agreements of the South, with their exceptions ---------- */
/** Pairs the book finds happy or unhappy whatever the count says, and why, in our words. Star numbers from Ashwini = 0. */
const HAPPY: [number, number][] = [[5, 11], [10, 16], [13, 7], [6, 12]];
const UNHAPPY: [number, number][] = [[2, 8], [8, 14], [13, 19], [16, 22], [22, 1], [23, 2]];
const PAIRS: [number, number, 1 | -1, string][] = [
  [11, 4, -1, "among those it warns against"], [12, 18, -1, "for loss of money"], [3, 9, 1, "for many children"], [24, 3, 1, "for many children"], [26, 5, -1, "for ill feeling"], [17, 11, -1, "for ill feeling"],
  [15, 9, -1, "for troublesome children"], [15, 21, -1, "for quarrels"], [0, 21, -1, "for living apart"], [25, 4, -1, "among those it warns against"], [20, 26, 1, "for enjoyment"], [18, 24, 1, "for prosperity"], [19, 25, 1, "for affection on both sides"], [1, 7, 1, "for plenty"]];
/** Signs six apart that the book allows. */
const SIXTHS = [[0, 5], [8, 1], [6, 11], [10, 3], [4, 9], [2, 7]];
const pair = (list: readonly (readonly [number, number, ...unknown[]])[], a: number, b: number) => list.find(([x, y]) => (x === a && y === b) || (x === b && y === a));
/** The sex of each star in this book: 1 male, 0 neither, -1 female. */
export const STAR_SEX = [1, -1, 1, 1, 0, -1, 1, 1, -1, -1, -1, -1, 1, -1, -1, -1, 1, -1, 0, -1, -1, -1, -1, 0, 1, 1, 1];
export const CLANS = ["Marichi", "Vasishtha", "Angiras", "Atri", "Pulastya", "Pulaha", "Kratu"];
/** The clan of a star. Twenty-eight are counted, with Abhijit after Uttara Ashadha, four to a clan. */
export const clanOf = (nak: number) => Math.floor((nak > 20 ? nak + 1 : nak) / 4);

export interface TenRow {
  id: Porutham; name: string; /** What it speaks for in this book. */ about: string; answer: "yes" | "some" | "no"; why: string;
  /** An exception this book allows, in words; the answer above is before it. */
  eased?: string;
}
export interface Southern {
  rows: TenRow[]; /** Agreements out of ten, with and without the exceptions. */ plain: number; eased: number;
  /** This book's own rule: at least five, and the day star and the cord come first. */
  passes: boolean; first: { dina: boolean; rajju: boolean };
  pair?: { good: boolean; text: string }; sex: { man: number; woman: number; answer: "good" | "middling" | "poor" }; clan: { man: number; woman: number; same: boolean };
  /** For one star, or one sign: whether the man's comes first, as the book wants. */
  order?: { good: boolean; text: string };
}
const TEN: Record<Porutham, [string, string]> = {
  dina: ["Dina, the day star", "good luck"], gana: ["Gana, nature", "wealth"], mahendra: ["Mahendra", "attachment"], dirgha: ["Stri dirgha, the long count", "welfare"], yoni: ["Yoni, the creature", "the body's ease"],
  rasi: ["Rasi, the Moon sign", "growth of the family"], lords: ["The lords of the signs", "plenty"], vasya: ["Vasya, the pull", "children's good"], rajju: ["Rajju, the cord", "a long married life"], vedha: ["Vedha, the piercing", "children"] };
export function southern(man: StarPlace, woman: StarPlace): Southern {
  const n = mod(man.nak - woman.nak, 27) + 1, s = houseFrom(man.sign, woman.sign), back = houseFrom(woman.sign, man.sign), lm = LORDS[man.sign], lw = LORDS[woman.sign], friends = lm === lw || (natural(lm, lw) >= 0 && natural(lw, lm) >= 0 && natural(lm, lw) + natural(lw, lm) > 0);
  const waived = lm === lw ? `both Moon signs belong to one lord, so this may be set aside` : friends ? "the lords of the Moon signs are friends, so this may be set aside" : s === 7 ? "the Moon signs face each other, so this may be set aside" : undefined;
  const plain = poruthams(man, woman), at = (id: Porutham) => plain.find((p) => p.id === id)!, same = man.nak === woman.nak, sameSign = man.sign === woman.sign;
  const easy = (id: Porutham): string | undefined => {
    if (at(id).answer === "yes") return;
    if (id === "dina") {
      if (pair(HAPPY, man.nak, woman.nak)) return `${STAR(man.nak)} and ${STAR(woman.nak)} are named as a happy pair though seven apart`;
      const k = (n - 1) % 9 + 1, round = Math.ceil(n / 9), bad = ({ 3: 1, 5: 4, 7: 3 } as Record<number, number>)[k];
      if (n === 27 && sameSign) return "the twenty-seventh star, but in the same sign, which lessens it";
      if (bad && round === 2 && man.pada !== bad) return `in the second nine only quarter ${bad} of this star is refused, and his is quarter ${man.pada}`;
      if (bad && round === 3) return "in the third nine this star does no harm";
      return;
    }
    if (id === "gana" && at("gana").of![1] === 2 && mod(woman.nak - man.nak, 27) + 1 > 14) return "her star is beyond the fourteenth from his, which lessens it";
    if (id === "rasi") {
      if (s === 2 && !isOdd(man.sign)) return "his sign is second from hers, but an even sign, which the book calls good";
      if (s === 6 && SIXTHS.some(([x, y]) => (x === man.sign && y === woman.sign) || (y === man.sign && x === woman.sign))) return `${SIGN(man.sign)} and ${SIGN(woman.sign)} are named as an exception to the sixth`;
    }
    if (["rajju", "vedha", "gana", "rasi"].includes(id)) return waived;
  };
  const GANA = ["Deva", "Manushya", "Rakshasa"], why: Record<Porutham, string> = {
    dina: same ? `both are born under ${STAR(man.nak)}` : `${STAR(man.nak)} is ${ord(n)} from ${STAR(woman.nak)}`, gana: `his is ${GANA[at("gana").of![0]]}, hers ${GANA[at("gana").of![1]]}`, mahendra: `${ord(n)} star from hers; the 4th, 7th, 10th and so on by threes are wanted`,
    dirgha: `${ord(n)} star from hers; beyond the 13th is wanted, and some are content with the 7th`, yoni: at("yoni").answer === "no" ? "the two creatures are enemies" : "the two creatures are not enemies",
    rasi: sameSign ? `both Moons in ${SIGN(man.sign)}` : `his Moon sign is ${ord(s)} from hers, and hers ${ord(back)} from his`, lords: lm === lw ? "one lord for both" : `${SIGN(man.sign)} and ${SIGN(woman.sign)}: ${friends ? "their lords are friends" : natural(lm, lw) + natural(lw, lm) < 0 ? "their lords are not friends" : "their lords are neutral"}`,
    vasya: at("vasya").answer === "yes" ? `${SIGN(woman.sign)} draws ${SIGN(man.sign)}` : at("vasya").answer === "some" ? `${SIGN(man.sign)} draws ${SIGN(woman.sign)}` : "neither sign draws the other",
    rajju: rajjuOf(man.nak) === rajjuOf(woman.nak) ? `both stars are tied at the ${CORD[rajjuOf(man.nak)]}` : `his is tied at the ${CORD[rajjuOf(man.nak)]}, hers at the ${CORD[rajjuOf(woman.nak)]}`, vedha: at("vedha").answer === "no" ? "the two stars pierce each other" : "the stars do not pierce each other" };
  const rows = plain.map((p): TenRow => { const eased = easy(p.id); return { id: p.id, name: TEN[p.id][0], about: TEN[p.id][1], answer: p.answer, why: why[p.id], ...(eased ? { eased } : {}) }; });
  const good = (r: TenRow) => r.answer !== "no", okay = (r: TenRow) => good(r) || !!r.eased, first = { dina: okay(rows[0]), rajju: okay(rows[8]) }, eased = rows.filter(okay).length;
  const un = pair(UNHAPPY, man.nak, woman.nak), named = pair(PAIRS, man.nak, woman.nak) as (typeof PAIRS)[number] | undefined, sm = STAR_SEX[man.nak], sw = STAR_SEX[woman.nak];
  const order = same && man.sign !== woman.sign ? { good: man.pada < woman.pada, text: `one star across two signs: ${man.pada < woman.pada ? "his quarter comes first, as the book wants" : "her quarter comes first, which it does not want"}` }
    : sameSign && !same ? ([[1, 2], [22, 23], [7, 8]].some(([x, y]) => [man.nak, woman.nak].sort((a, b) => a - b).join() === `${x},${y}`) ? undefined : { good: man.nak < woman.nak, text: `one sign: ${man.nak < woman.nak ? "his star comes first, as the book wants" : "her star comes first, which it does not want"}` }) : undefined;
  return { rows, plain: rows.filter(good).length, eased, passes: eased >= 5 && first.dina && first.rajju, first,
    ...(un ? { pair: { good: false, text: `${STAR(un[0])} and ${STAR(un[1])} are named as an unhappy pair` } } : named ? { pair: { good: named[2] > 0, text: `${STAR(named[0])} and ${STAR(named[1])} are named ${named[3]}` } } : {}),
    sex: { man: sm, woman: sw, answer: sm === 1 && sw === -1 ? "good" : sm === -1 && sw === 1 ? "poor" : "middling" }, clan: { man: clanOf(man.nak), woman: clanOf(woman.nak), same: clanOf(man.nak) === clanOf(woman.nak) }, ...(order ? { order } : {}) };
}
const ord = (n: number) => `${n}${n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th"}`;

/* ---------- Does each chart point at the other? ---------- */
export interface Pointer { at: string; says: string; signs: number[]; /** The partner's sign that was tried. */ sign: number; hit: boolean; /** The share of the twelve signs the rule names: how often a stranger would meet it. */ chance: number }
/** What a chart says of the partner's Moon sign, and whether this partner's is among them. */
export function pointers(c: Chart, partner: Chart): Pointer[] {
  const moon = partner.p.Mo.sign, set = (a: number[]) => [...new Set(a)].sort((x, y) => x - y), trine = (s: number) => [s, (s + 4) % 12, (s + 8) % 12], out: Pointer[] = [];
  const add = (at: string, says: string, a: number[]) => { const signs = set(a); if (signs.length) out.push({ at, says, signs, sign: moon, hit: signs.includes(moon), chance: signs.length / 12 }); };
  const mo = ashtakavarga(c).bav.Mo, most = Math.max(...mo), seat = (g: Graha) => c.signs[g], part = (g: Graha) => c.p[g].navamsa;
  if (timed(c)) {
    const a = lordOf(c, 1), d = lordOf(c, 7), lords = a === d ? [a] : [a, d];
    add("jparijata.14.32", "a sign, or a ninth part, where the lord of the first or of the seventh stands", lords.flatMap((g) => [seat(g), part(g)]));
    add("phala.10.11", "the same signs and those five and nine from them, and where those lords are exalted or fallen", lords.flatMap((g) => [...trine(seat(g)), ...trine(part(g)), signOf(EXALT[g][0] * 30), (signOf(EXALT[g][0] * 30) + 6) % 12]));
  }
  add("phala.10.11", "the sign richest in points for the Moon", mo.flatMap((v: number, s: number) => (v === most ? [s] : [])));
  const seven = (c.p.Mo.sign + 6) % 12;
  add("jparijata.14.33", "the sign of a planet that sits in the seventh from the Moon, or looks at it", GRAHAS.filter((g) => g !== "Mo" && g !== "Ra" && g !== "Ke" && (seat(g) === seven || aspectsSign(c, g, seven))).map(seat));
  return out;
}

/* ---------- The hard planets in each chart, weighed against each other ---------- */
export const HARD: readonly Graha[] = ["Ma", "Sa", "Su", "Ra", "Ke"];
const HEAVY = [1, 2, 4, 7, 8, 12];
export interface Load { graha: Graha; from: "As" | "Mo" | "Ve"; house: number }
export function loads(c: Chart): { at: Load[]; count: number; from: Record<"As" | "Mo" | "Ve", number>; open: boolean } {
  const from = { As: c.ascSign, Mo: c.p.Mo.sign, Ve: c.p.Ve.sign }, open = !timed(c), at: Load[] = [];
  for (const f of ["As", "Mo", "Ve"] as const) if (f !== "As" || !open) for (const graha of HARD) { const house = houseFrom(c.signs[graha], from[f]); if (HEAVY.includes(house)) at.push({ graha, from: f, house }); }
  const n = (f: string) => at.filter((x) => x.from === f).length;
  return { at, count: at.length, from: { As: n("As"), Mo: n("Mo"), Ve: n("Ve") }, open };
}

/* ---------- One chart laid on the other ---------- */
export interface Laid { graha: Graha; sign: number; /** The house it falls in, from the other's ascendant and the other's Moon. */ house: number | null; fromMoon: number; /** Points the other's chart holds in that sign. */ sarva: number }
export function overlay(c: Chart, on: Chart): Laid[] {
  const sav = ashtakavarga(on).sav, ok = timed(on);
  return GRAHAS.map((graha) => { const sign = c.signs[graha]; return { graha, sign, house: ok ? houseFrom(sign, on.ascSign) : null, fromMoon: houseFrom(sign, on.p.Mo.sign), sarva: sav[sign] }; });
}
export type Spot = Graha | "As";
export interface Close { of: Spot; to: Spot; kind: "with" | "facing"; off: number }
/** Bodies and ascendants of the two charts that stand together or opposite, to within `orb` degrees, closest first. */
export function closeness(c: Chart, d: Chart, orb = 5): Close[] {
  const spots = (x: Chart): Spot[] => [...(timed(x) ? ["As" as const] : []), ...GRAHAS], lon = (x: Chart, s: Spot) => (s === "As" ? x.asc : x.p[s].lon), out: Close[] = [];
  for (const of of spots(c)) for (const to of spots(d)) { const a = sep(lon(c, of), lon(d, to)); if (a <= orb) out.push({ of, to, kind: "with", off: a }); else if (180 - a <= orb) out.push({ of, to, kind: "facing", off: 180 - a }); }
  return out.sort((p, q) => p.off - q.off);
}
export interface Sight { graha: Graha; to: "As" | "Mo" | "Ve" | "7"; /** "sits" when in the same sign. */ how: "sits" | "looks" }
/** One person's planets that sit in or look at the other's ascendant, Moon, Venus and seventh house. */
export function sights(c: Chart, on: Chart): Sight[] {
  const at: [Sight["to"], number][] = [...(timed(on) ? [["As", on.ascSign], ["7", signOfHouse(on, 7)]] as [Sight["to"], number][] : []), ["Mo", on.p.Mo.sign], ["Ve", on.p.Ve.sign]], out: Sight[] = [];
  for (const [to, s] of at) for (const graha of GRAHAS) if (c.signs[graha] === s) out.push({ graha, to, how: "sits" }); else if (graha !== "Ra" && graha !== "Ke" && aspectsSign(c, graha, s)) out.push({ graha, to, how: "looks" });
  return out;
}
export interface Ruler { of: string; a: Graha; b: Graha; tie: "one" | "friends" | "mixed" | "neutral" | "enemies" }
/** The lords that matter in marriage, one of each chart, and how they stand to each other by nature. */
export function rulers(c: Chart, d: Chart): Ruler[] {
  const tie = (a: Graha, b: Graha): Ruler["tie"] => { if (a === b) return "one"; const x = natural(a, b), y = natural(b, a); return x + y > 0 && Math.min(x, y) >= 0 ? "friends" : x + y < 0 && Math.max(x, y) <= 0 ? "enemies" : x === 0 && y === 0 ? "neutral" : "mixed"; };
  const row = (of: string, a: Graha, b: Graha): Ruler => ({ of, a, b, tie: tie(a, b) }), n9 = (x: Chart) => LORDS[vargaSign(9, x.asc)];
  return [row("The Moon signs", LORDS[c.p.Mo.sign], LORDS[d.p.Mo.sign]), ...(timed(c) && timed(d) ? [row("The ascendants", lordOf(c, 1), lordOf(d, 1)), row("The seventh houses", lordOf(c, 7), lordOf(d, 7)), row("The ninth-part ascendants", n9(c), n9(d))] : [])];
}
/** The thirty-six points counted from every planet and the ascendant, not the Moon alone. The Moon's is the one the books use; the rest is a modern idea (Kala). */
export const everyPoint = (man: Chart, woman: Chart): { of: Spot; total: number }[] => {
  const place = (c: Chart, s: Spot): StarPlace => { if (s !== "As") return c.p[s]; const q = c.asc / (360 / 108); return { nak: Math.floor(q / 4), pada: (Math.floor(q) % 4) + 1, sign: c.ascSign, deg: c.asc % 30 }; };
  return (["As", ...GRAHAS] as Spot[]).filter((s) => s !== "As" || (timed(man) && timed(woman))).map((of) => ({ of, total: matchStars(place(man, of), place(woman, of)).total }));
};

/* ---------- Two lives on one line of time ---------- */
export interface Turn { /** When each one's great period changes, and to whom. */ a: { ms: number; from: Graha; to: Graha }; b: { ms: number; from: Graha; to: Graha }; days: number }
/** Changes of the great period that fall within `months` of each other. Kerala calls this dasha sandhi and asks for care at such times. */
export function turns(c: Chart, d: Chart, months = 12, from = Math.max(c.ms, d.ms), to = from + 80 * 365.25 * DAY_MS): Turn[] {
  const edges = (x: Chart) => { const l = vimshottari(x); return l.slice(1).map((p, i) => ({ ms: p.start, from: l[i].lord, to: p.lord })).filter((e) => e.ms > from && e.ms < to); }, most = months * 30.4375, out: Turn[] = [];
  for (const a of edges(c)) for (const b of edges(d)) { const days = Math.abs(a.ms - b.ms) / DAY_MS; if (days <= most) out.push({ a, b, days }); }
  return out;
}
/** The great and lesser period each is in at a moment. */
export const runningBoth = (c: Chart, d: Chart, ms: number) => [c, d].map((x) => { const m = vimshottari(x).find((p) => ms >= p.start && ms < p.end), s = m && subPeriods(m).find((p) => ms >= p.start && ms < p.end); return m && s ? { maha: m.lord, antara: s.lord, until: s.end } : null; });
export interface Joint { start: number; end: number; /** The weaker of the two shares at the height: both must be high. */ share: number; a: number; b: number; /** Share of the stretch asked about that is at least this good for both. */ rare: number }
/** When the many period systems agree on one matter in both charts at once. */
export function together(c: Chart, d: Chart, what: string, from: number, to: number, most = 4): { joint: Joint[]; a: Agreement; b: Agreement; step: number; share: Float32Array } | null {
  if (!timed(c) || !timed(d)) return null;
  const m = matter(what), a = agreement(c, m, counts(c), from, to), b = agreement(d, m, counts(d), from, to), step = a.step, n = Math.floor((to - from) / step), share = new Float32Array(n), at = (x: Agreement, i: number) => x.share[Math.floor((from + i * step - x.from) / x.step)] ?? 0;
  for (let i = 0; i < n; i++) share[i] = Math.min(at(a, i), at(b, i));
  const free = new Uint8Array(n).fill(1), joint: Joint[] = [], margin = Math.round((180 * DAY_MS) / step);
  while (joint.length < most) {
    let best = -1; for (let i = 0; i < n; i++) if (free[i] && (best < 0 || share[i] > share[best])) best = i;
    if (best < 0 || share[best] <= 0) break;
    const rare = share.reduce((s, v) => s + (v >= share[best] - 1e-6 ? 1 : 0), 0) / n; if (rare > 0.25) break;
    const least = share[best] * 0.85; let i = best, j = best; while (i > 0 && free[i - 1] && share[i - 1] >= least) i--; while (j < n - 1 && free[j + 1] && share[j + 1] >= least) j++;
    joint.push({ start: from + i * step, end: from + (j + 1) * step, share: share[best], a: at(a, best), b: at(b, best), rare });
    free.fill(0, Math.max(0, i - margin), Math.min(n, j + margin + 1));
  }
  return { joint: joint.sort((x, y) => x.start - y.start), a, b, step, share };
}

/* ---------- One chart made of two: Western practice ---------- */
/** Composite: the near middle of each pair of places. */
export function middle(c: Chart, d: Chart): { asc: number | null; p: Record<Graha, number> } {
  const half = (x: number, y: number) => { const a = norm360(y - x); return norm360(x + (a <= 180 ? a / 2 : a / 2 + 180)); };
  return { asc: timed(c) && timed(d) ? half(c.asc, d.asc) : null, p: Object.fromEntries(GRAHAS.map((g) => [g, half(c.p[g].lon, d.p[g].lon)])) as Record<Graha, number> };
}
/** Davison: the sky at the middle of the two times, seen from the middle of the two places. The ephemeris must cover that date. */
export function between(eph: Ephemeris, c: Chart, d: Chart): Chart {
  const v = (x: Chart) => { const r = Math.PI / 180, k = Math.cos(x.lat * r); return [k * Math.cos(x.lon * r), k * Math.sin(x.lon * r), Math.sin(x.lat * r)]; }, a = v(c), b = v(d), m = a.map((q, i) => q + b[i]), far = Math.hypot(m[0], m[1]);
  return makeChart(eph, (c.ms + d.ms) / 2, (Math.atan2(m[2], far) * 180) / Math.PI, (Math.atan2(m[1], m[0]) * 180) / Math.PI, c.settings);
}
