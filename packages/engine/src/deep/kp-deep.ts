/** Krishnamurti Paddhati in full: the 249 numbers, lords to five levels below the star, cusps under the old and new KP ayanamsa, significators with the
 *  nodes as agents, question rules, ruling planets, fruitful periods and number-based horary charts.
 *  Cited as KP I (Reader I, Casting the Horoscope) and KP II (Fundamental Principles of Astrology, K.S. Krishnamurti), by printed page. */
import { cosd, norm360, RAD, sind, tand } from "../angle.ts";
import { aspects, makeChart, type Chart } from "../chart.ts";
import { subPeriods, vimshottari, type Period } from "../dashas.ts";
import { dayFacts } from "../depth.ts";
import type { Ephemeris } from "../ephemeris.ts";
import { ayanamsa, meanObliquity, nutation, placidus, precession } from "../sky.ts";
import { GRAHAS, houseFrom, LORDS, NAK, nakOf, signOf, VIM_ORDER, VIM_YEARS, type Graha } from "../zodiac.ts";

// ---------------------------------------------------------------- the 249 numbers and the chain of lords
export interface KpNumber { number: number; sign: number; signLord: Graha; star: number; starLord: Graha; sub: Graha; from: number; to: number }
/** Rule (KP II 8-17): each star is cut into nine subs in the proportion of the Vimshottari years, starting from its own lord; a sub that crosses a sign edge is counted twice.
 *  27 x 9 = 243, and 6 subs cross, so 249. */
export const KP_TABLE: readonly KpNumber[] = (() => {
  const out: KpNumber[] = [];
  for (let star = 0; star < 27; star++) {
    const lord = VIM_ORDER[star % 9]; let years = 0;
    for (let k = 0; k < 9; k++) {
      const sub = VIM_ORDER[(star + k) % 9], from = (star + years / 120) * NAK; years += VIM_YEARS[sub];
      const to = (star + years / 120) * NAK, edge = Math.round(Math.ceil((from + 1e-9) / 30) * 30);
      const add = (a: number, b: number) => { const sign = Math.floor((a + b) / 60); out.push({ number: out.length + 1, sign, signLord: LORDS[sign], star, starLord: lord, sub, from: a, to: b }); };
      if (edge > from + 1e-9 && edge < to - 1e-9) { add(from, edge); add(edge, to); } else add(from, to);
    }
  }
  return out;
})();
export interface KpFine extends KpNumber { /** The lord of the ninth part of the sub. */ subSub: Graha }
/** The same rule one level down, as later KP writers number it: each sub cut again into nine by the same years, and a piece that crosses a sign edge counted twice. 2,193 pieces. */
export const kpFine: () => readonly KpFine[] = (() => {
  let made: KpFine[] | undefined;
  return () => (made ??= (() => {
    const out: KpFine[] = [];
    for (let star = 0; star < 27; star++) for (let k = 0, before = 0; k < 9; before += VIM_YEARS[VIM_ORDER[(star + k) % 9]], k++) {
      const sub = VIM_ORDER[(star + k) % 9], wide = (NAK * VIM_YEARS[sub]) / 120, at = star * NAK + (NAK * before) / 120;
      for (let j = 0, gone = 0; j < 9; j++) {
        const subSub = VIM_ORDER[(star + k + j) % 9], from = at + (wide * gone) / 120; gone += VIM_YEARS[subSub];
        const to = at + (wide * gone) / 120, edge = Math.round(Math.ceil((from + 1e-9) / 30) * 30);
        const add = (a: number, b: number) => { const sign = Math.floor((a + b) / 60); out.push({ number: out.length + 1, sign, signLord: LORDS[sign], star, starLord: VIM_ORDER[star % 9], sub, subSub, from: a, to: b }); };
        if (edge > from + 1e-9 && edge < to - 1e-9) { add(from, edge); add(edge, to); } else add(from, to);
      }
    }
    return out;
  })());
})();
/** The KP number (1-249) that holds a longitude. A point on an edge belongs to the number that starts there. */
export function kpNumberOf(lon: number): number {
  const x = norm360(lon); let a = 0, b = KP_TABLE.length - 1;
  while (a < b) { const m = (a + b + 1) >> 1; if (KP_TABLE[m].from <= x + 1e-9) a = m; else b = m - 1; }
  return a + 1;
}
export interface KpPoint {
  lon: number; number: number; sign: number; star: number;
  signLord: Graha; starLord: Graha; /** Sub, sub-sub, and on down: five lords. */ subs: [Graha, Graha, Graha, Graha, Graha];
}
export function kpPoint(lon: number): KpPoint {
  const x = norm360(lon), star = nakOf(x).index, subs: Graha[] = [];
  let from = VIM_ORDER[star % 9], into = x - star * NAK, span = NAK;
  for (let level = 0; level < 5; level++) {
    let k = VIM_ORDER.indexOf(from);
    for (let n = 0; n < 9; n++, k++) {
      const g = VIM_ORDER[k % 9], w = (span * VIM_YEARS[g]) / 120;
      if (into < w - 1e-12 || n === 8) { subs.push(g); from = g; span = w; break; }
      into -= w;
    }
    into = Math.max(0, into);
  }
  return { lon: x, number: kpNumberOf(x), sign: signOf(x), star, signLord: LORDS[signOf(x)], starLord: VIM_ORDER[star % 9], subs: subs as KpPoint["subs"] };
}

// ---------------------------------------------------------------- ayanamsa
/** "old" is Krishnamurti's own printed table (KP I 140-141: 23°12' in 1960, 23°46' in 2000), the same as the engine's `kp`. "new" keeps his stated basis, that both zodiacs met
 *  in 291 CE, and carries it with today's precession: about 1.2' more. "chart" leaves the chart's own ayanamsa. */
export type KpAyanamsa = "old" | "new" | "chart";
/** March equinox of 291 CE, Julian day TT. */
const MEETING_291 = 1827424.752255678;
export const kpAyanamsa = (kind: Exclude<KpAyanamsa, "chart">, jdTT: number): number => (kind === "old" ? ayanamsa("kp", jdTT) : precession(jdTT) - precession(MEETING_291));

// ---------------------------------------------------------------- the KP chart
export interface KpPlanet extends KpPoint { house: number; /** Houses whose cusp falls in a sign it rules; none for the nodes. */ rules: number[]; retro: boolean }
export interface KpFrame {
  ms: number; lat: number; place: number; ayanamsa: KpAyanamsa; ayan: number; /** Horary number, when the ascendant was fixed by one. */ number: number | null;
  asc: number; cusps: KpPoint[]; planets: Record<Graha, KpPlanet>; /** Ascendant + Moon - Sun, which KP II reads throughout. */ fortuna: KpPoint & { house: number };
}
const houseIn = (cusps: number[], lon: number) => { for (let i = 0; i < 12; i++) if (norm360(lon - cusps[i]) < norm360(cusps[(i + 1) % 12] - cusps[i])) return i + 1; return 12; };
/** Right ascension of the meridian at which a tropical degree rises: its oblique ascension less 90. Null if it never rises there. */
export function meridianFor(asc: number, eps: number, lat: number): number | null {
  const ra = Math.atan2(sind(asc) * cosd(eps), cosd(asc)) / RAD, dec = Math.asin(sind(eps) * sind(asc)) / RAD, k = tand(lat) * tand(dec);
  return Math.abs(k) >= 1 ? null : norm360(ra - Math.asin(k) / RAD - 90);
}
/** KP view of a chart: every planet and Placidus cusp with its lords. Give `number` (1-249, or 1-2193 with `fine`) or `asc` (sidereal degree) for a horary chart, whose cusps are those of the moment
 *  that degree rises at the place while the planets stay as they are. Null where Placidus houses do not exist. */
export function kpFrame(c: Chart, o: { ayanamsa?: KpAyanamsa; number?: number; fine?: boolean; asc?: number } = {}): KpFrame | null {
  const kind = o.ayanamsa ?? "old", ayan = kind === "chart" ? c.ayan : kpAyanamsa(kind, c.jdTT), shift = c.ayan - ayan;
  const numbers: readonly KpNumber[] = o.fine ? kpFine() : KP_TABLE;
  if (o.number !== undefined && !(Number.isInteger(o.number) && o.number >= 1 && o.number <= numbers.length)) return null;
  const wanted = o.number !== undefined ? numbers[o.number - 1].from : o.asc;
  let lons: number[];
  if (wanted === undefined) { if (!c.placidus) return null; lons = c.placidus.map((x) => norm360(x + shift)); }
  else {
    const { dpsi, deps } = nutation(c.jdTT), eps = meanObliquity(c.jdTT) + deps, turn = dpsi + ayan, asc = norm360(wanted + turn), ramc = meridianFor(asc, eps, c.lat);
    if (ramc === null) return null;
    const mc = norm360(Math.atan2(sind(ramc), cosd(ramc) * cosd(eps)) / RAD), p = placidus({ asc, mc, ramc, eps, dpsi }, c.lat);
    if (!p) return null;
    lons = p.map((x) => norm360(x - turn)); if (o.number !== undefined) { lons[0] = norm360(wanted + 1e-9); lons[6] = norm360(wanted + 180 + 1e-9); } // the number starts here: turning the sky and back must not drop it into the sign before
  }
  const cusps = lons.map(kpPoint), planets = Object.fromEntries(GRAHAS.map((g) => {
    const pt = kpPoint(c.p[g].lon + shift);
    return [g, { ...pt, house: houseIn(lons, pt.lon), rules: cusps.flatMap((k, i) => (k.signLord === g ? [i + 1] : [])), retro: c.p[g].retro }];
  })) as Record<Graha, KpPlanet>;
  const fortuna = kpPoint(lons[0] + planets.Mo.lon - planets.Su.lon);
  return { ms: c.ms, lat: c.lat, place: c.lon, ayanamsa: kind, ayan, number: o.number ?? null, asc: lons[0], cusps, planets, fortuna: { ...fortuna, house: houseIn(lons, fortuna.lon) } };
}
/** KP chart straight from an instant and a place. */
export const kpChart = (eph: Ephemeris, ms: number, lat: number, lon: number, o: { ayanamsa?: KpAyanamsa; number?: number; asc?: number } = {}) => kpFrame(makeChart(eph, ms, lat, lon, { ayanamsa: "kp" }), o);

// ---------------------------------------------------------------- nodes as agents
const sees = (f: KpFrame, g: Graha, sign: number) => aspects(g).includes(houseFrom(sign, f.planets[g].sign));
export interface Agency { node: "Ra" | "Ke"; together: Graha[]; seenBy: Graha[]; signLord: Graha; /** In order of strength, each once. */ actsFor: Graha[] }
/** A node gives the results of the planets with it, then of those that aspect it, then of the lord of its sign (KP II 231, 260, 284), and gives them more strongly than they do themselves. */
export function nodeAgency(f: KpFrame, node: "Ra" | "Ke"): Agency {
  const { sign, signLord } = f.planets[node], others = GRAHAS.filter((g) => g !== "Ra" && g !== "Ke");
  const together = others.filter((g) => f.planets[g].sign === sign), seenBy = others.filter((g) => f.planets[g].sign !== sign && sees(f, g, sign));
  return { node, together, seenBy, signLord, actsFor: [...new Set([...together, ...seenBy, signLord])] };
}
const agentsOf = (f: KpFrame, g: Graha) => (["Ra", "Ke"] as const).filter((n) => n !== g && nodeAgency(f, n).actsFor.includes(g));

// ---------------------------------------------------------------- significators
export interface HouseSignificators {
  house: number; /** A in the star of an occupant, B occupants, C in the star of the lord, D the lord, E with or aspecting any of these. */ grades: [Graha[], Graha[], Graha[], Graha[], Graha[]];
  /** Nodes standing for a planet of grades A to D. */ agents: Graha[]; /** Everyone once, strongest first, a node ahead of the planet it stands for; last, the planets in the star of such a node. Whoever `signifies` gives the house to is always here; a node that stands for a planet of grade A or C is here besides. */ order: Graha[];
}
/** Significators of each house in the book's order (KP II 14, 236-237, 274). */
export function houseSignificators(f: KpFrame): HouseSignificators[] {
  return f.cusps.map((cusp, i) => {
    const house = i + 1, P = f.planets, B = GRAHAS.filter((g) => P[g].house === house), A = GRAHAS.filter((g) => B.includes(P[g].starLord)), lord = cusp.signLord;
    const C = GRAHAS.filter((g) => P[g].starLord === lord), core = [...new Set([...A, ...B, ...C, lord])];
    const E = GRAHAS.filter((g) => !core.includes(g) && core.some((x) => P[x].sign === P[g].sign || sees(f, g, P[x].sign)));
    const agents = [...new Set(core.flatMap((g) => agentsOf(f, g)))], order = new Set<Graha>();
    for (const g of core) { for (const n of agentsOf(f, g)) order.add(n); order.add(g); }
    for (const n of [...new Set([...B, lord].flatMap((g) => agentsOf(f, g)))]) for (const g of GRAHAS) if (P[g].starLord === n) order.add(g);
    return { house, grades: [A, B, C, [lord], E], agents, order: [...order] };
  });
}
export type Via = "star-occupies" | "occupies" | "star-rules" | "rules";
export const VIA_RANK: readonly Via[] = ["star-occupies", "occupies", "star-rules", "rules"];
export interface Signified { house: number; via: Via; /** The planet whose place or sign gives the house. */ through: Graha }
/** Houses a planet stands for: through its star lord first, then itself. A node, whether as the planet or as its star lord, also brings the houses of the planets it acts for. */
export function signifies(f: KpFrame, g: Graha): Signified[] {
  const P = f.planets, out: Signified[] = [], add = (x: Graha, where: Via, owns: Via) => {
    out.push({ house: P[x].house, via: where, through: x });
    for (const h of P[x].rules) out.push({ house: h, via: owns, through: x });
    if (x === "Ra" || x === "Ke") for (const y of nodeAgency(f, x).actsFor) { out.push({ house: P[y].house, via: where, through: y }); for (const h of P[y].rules) out.push({ house: h, via: owns, through: y }); }
  };
  add(P[g].starLord, "star-occupies", "star-rules"); add(g, "occupies", "rules");
  const best = new Map<number, Signified>();
  for (const s of out.sort((a, b) => VIA_RANK.indexOf(a.via) - VIA_RANK.indexOf(b.via))) if (!best.has(s.house)) best.set(s.house, s);
  return [...best.values()];
}
export const housesOf = (f: KpFrame, g: Graha) => [...new Set(signifies(f, g).map((s) => s.house))].sort((a, b) => a - b);

export interface Step { planet: Graha; /** Houses it gives in full, and those it gives only weakly. */ full: number[]; weak: number[] }
/** The later four-step reading (S. Gondhalekar): planet, its star lord, its sub lord, and the star lord of that sub lord, the last being the outcome.
 *  Steps 1 and 3 give in full only when no planet sits in their stars, or they sit in their own star; an owned house counts in full only when it is empty. */
export function fourStep(f: KpFrame, g: Graha): [Step, Step, Step, Step] {
  const P = f.planets, empty = (h: number) => GRAHAS.every((x) => P[x].house !== h);
  const step = (x: Graha, always: boolean): Step => {
    const strong = always || P[x].starLord === x || GRAHAS.every((y) => P[y].starLord !== x), lent: Graha[] = x === "Ra" || x === "Ke" ? [P[x].signLord] : [];
    const owned = [x, ...lent].flatMap((y) => P[y].rules), stays = [P[x].house, ...lent.map((y) => P[y].house)], full = new Set(strong ? [...stays, ...owned.filter(empty)] : []);
    return { planet: x, full: [...full].sort((a, b) => a - b), weak: [...new Set([...stays, ...owned])].filter((h) => !full.has(h)).sort((a, b) => a - b) };
  };
  const sub = P[g].subs[0];
  return [step(g, false), step(P[g].starLord, true), step(sub, false), step(P[sub].starLord, true)];
}

export interface CuspLink { house: number; subLord: Graha; /** Star and sub-sub lord of the cusp. */ starLord: Graha; subSubLord: Graha; /** Houses the sub lord stands for: what this house is tied to. */ tiedTo: number[]; /** Other cusps with the same sub lord, and cusps where that planet is star or sub-sub lord. */ sameSub: number[]; asStar: number[]; asSubSub: number[] }
/** How the twelve cusps hang together through their sub lords. */
export const cuspLinks = (f: KpFrame): CuspLink[] => f.cusps.map((c, i) => {
  const s = c.subs[0], where = (test: (k: KpPoint) => boolean) => f.cusps.flatMap((k, j) => (j !== i && test(k) ? [j + 1] : []));
  return { house: i + 1, subLord: s, starLord: c.starLord, subSubLord: c.subs[1], tiedTo: housesOf(f, s), sameSub: where((k) => k.subs[0] === s), asStar: where((k) => k.starLord === s), asSubSub: where((k) => k.subs[1] === s) };
});

// ---------------------------------------------------------------- questions
export interface KpQuestion { id: string; name: string; /** The cusp whose sub lord decides. */ cusp: number; want: number[]; against: number[]; karaka: Graha | null; source: string; /** Health or safety: houses are shown, no verdict is given. */ grave?: true }
const Q = (id: string, name: string, cusp: number, want: number[], against: number[], karaka: Graha | null, source: string, grave?: true): KpQuestion => ({ id, name, cusp, want, against, karaka, source, ...(grave ? { grave } : {}) });
/** Houses per question. `against` holds the houses twelfth from the wanted ones unless the book names its own. */
export const KP_QUESTIONS: readonly KpQuestion[] = [
  Q("marriage", "Marriage", 7, [2, 7, 11], [1, 6, 10], "Ve", "KP II 231, 236"),
  Q("reunion", "Living together again", 7, [2, 7, 11], [1, 6, 10], "Ve", "KP II 244"),
  Q("children", "A child", 5, [2, 5, 11], [1, 4, 10], "Ju", "KP II 256, 274"),
  Q("service", "A job", 10, [2, 6, 10, 11], [1, 5, 9], "Su", "KP II 308-311; houses that end it, 87"),
  Q("promotion", "Promotion", 10, [2, 6, 10, 11], [5, 8, 12], "Su", "KP II 308-311"),
  Q("retirement", "Leaving service", 10, [1, 3, 5, 9], [2, 6, 10], "Sa", "KP II 87"),
  Q("transfer", "Transfer", 10, [3, 10, 12], [4], "Mo", "KP II 318-320"),
  Q("business", "Own business or partnership", 7, [2, 7, 10, 11], [8, 12], "Me", "KP II 316"),
  Q("money", "Money coming in", 2, [2, 6, 10, 11], [4, 5, 8, 12], "Ju", "KP II 14, 99"),
  Q("loan", "Getting a loan", 6, [2, 6, 11], [5, 8, 12], "Ju", "KP II 113"),
  Q("repay", "Clearing a debt", 12, [4, 5, 8, 12], [6], "Ju", "KP II 99, 107, 114"),
  Q("gift", "Receiving a gift", 11, [2, 3, 6, 11], [5, 8, 9, 12], null, "KP II 333"),
  Q("property", "Buying a house or land", 4, [4, 11, 12], [3, 5, 10], "Ma", "KP II 144"),
  Q("sale", "Selling property", 10, [3, 5, 10], [4, 11, 12], "Ma", "KP II 146"),
  Q("vehicle", "A vehicle", 4, [4, 11], [3, 10], "Ve", "KP II 144-146 by extension of property"),
  Q("education", "Studies", 4, [4, 9, 11], [3, 5, 8], "Me", "KP II 166"),
  Q("scholarship", "Scholarship", 11, [4, 6, 11], [3, 5, 8], "Ju", "KP II 166-168"),
  Q("travel", "Going abroad", 12, [3, 9, 12], [2, 4, 11], "Ra", "KP II 276-284"),
  Q("return", "Someone away comes back", 2, [2, 8, 11], [3, 9, 12], "Mo", "KP II 331"),
  Q("contest", "Lawsuit, election or contest", 6, [1, 2, 6, 11], [5, 7, 8, 12], "Ma", "KP II 330"),
  Q("recover-goods", "Lost or stolen goods come back", 2, [1, 2, 6, 11], [5, 8, 12], "Me", "KP II 120-121"),
  Q("recovery", "Getting well", 1, [1, 5, 11], [6, 8, 12], null, "KP II 399 (topic); common KP practice", true),
];
export interface KpVerdict {
  question: string; cusp: number; subLord: Graha; signifies: Signified[]; for: number[]; against: number[];
  /** "promised" when the sub lord stands for a wanted house at least as strongly as for any opposed one; "mixed" when the opposed one is stronger; "denied" when only opposed; "silent" when neither. Null for grave matters. */
  verdict: "promised" | "mixed" | "denied" | "silent" | null; /** The sub lord is retrograde, or in the star of a retrograde planet: expect delay. */ delay: boolean; grave: boolean;
}
/** The rule of the cuspal sub lord: the house says what is asked, the sub lord of its cusp says yes or no. */
export function kpVerdict(f: KpFrame, q: KpQuestion): KpVerdict {
  const s = f.cusps[q.cusp - 1].subs[0], all = signifies(f, s), rank = (hs: number[]) => Math.min(...all.filter((x) => hs.includes(x.house)).map((x) => VIA_RANK.indexOf(x.via)));
  const yes = rank(q.want), no = rank(q.against), P = f.planets, back = (g: Graha) => g !== "Ra" && g !== "Ke" && P[g].retro, pick = (hs: number[]) => hs.filter((h) => all.some((x) => x.house === h));
  return { question: q.id, cusp: q.cusp, subLord: s, signifies: all, for: pick(q.want), against: pick(q.against), grave: !!q.grave, delay: back(s) || back(P[s].starLord),
    verdict: q.grave ? null : yes === Infinity ? (no === Infinity ? "silent" : "denied") : yes <= no ? "promised" : "mixed" };
}

// ---------------------------------------------------------------- ruling planets
export interface Ruling { role: string; planet: Graha }
export interface RulingPlanets { ms: number; /** Strongest first. */ list: Ruling[]; /** Each planet once, in that order. */ planets: Graha[]; /** Nodes that stand for one of them. */ nodes: Graha[]; /** Rulers in the star of a retrograde planet, usually set aside. */ weak: Graha[] }
/** Planets ruling an instant at a place: day, Moon and ascendant by sign, star and sub (KP II 119, 237, 262, 273). The book gives no order; this one, ascendant before Moon before day, is the later practice.
 *  The KP day runs from sunrise. */
export function rulingPlanets(eph: Ephemeris, ms: number, lat: number, lon: number, offsetSeconds: number, kind: KpAyanamsa = "old"): RulingPlanets | null {
  const c = makeChart(eph, ms, lat, lon, { ayanamsa: "kp" }), f = kpFrame(c, { ayanamsa: kind }), d = dayFacts(eph, c, offsetSeconds); if (!f || !d) return null;
  const a = f.cusps[0], m = f.planets.Mo, day = (["Su", "Mo", "Ma", "Me", "Ju", "Ve", "Sa"] as Graha[])[d.weekday];
  const list: Ruling[] = [["ascendant star", a.starLord], ["ascendant sign", a.signLord], ["Moon star", m.starLord], ["Moon sign", m.signLord], ["day", day], ["ascendant sub", a.subs[0]], ["Moon sub", m.subs[0]]].map(([role, planet]) => ({ role, planet: planet as Graha }));
  const planets = [...new Set(list.map((r) => r.planet))], back = (g: Graha) => g !== "Ra" && g !== "Ke" && f.planets[g].retro;
  return { ms, list, planets, nodes: (["Ra", "Ke"] as const).filter((n) => !planets.includes(n) && planets.some((g) => agentsOf(f, g).includes(n))), weak: planets.filter((g) => back(f.planets[g].starLord)) };
}

// ---------------------------------------------------------------- fruitful significators and periods
export interface Fruitful { planet: Graha; /** 0 for grade A to 4 for E; the best over the wanted houses. */ grade: number; houses: number[]; /** Among the ruling planets given. */ ruling: boolean; /** Its sub lord stands for a wanted house and not more strongly for an opposed one. */ subAgrees: boolean; fruitful: boolean }
/** Significators of a question, sifted: a planet is fruitful when its sub lord agrees and, if ruling planets are given, it is one of them (KP II 145, 237). */
export function fruitfulSignificators(f: KpFrame, q: KpQuestion, ruling?: RulingPlanets | null): Fruitful[] {
  const rows = houseSignificators(f).filter((h) => q.want.includes(h.house)), rulers = ruling ? [...ruling.planets, ...ruling.nodes] : null;
  return GRAHAS.flatMap((g): Fruitful[] => {
    const hits = rows.flatMap((r) => { const k = r.grades.findIndex((x) => x.includes(g)); return k >= 0 ? [{ house: r.house, k }] : r.agents.includes(g) ? [{ house: r.house, k: 3 }] : []; });
    if (!hits.length) return [];
    const own = signifies(f, f.planets[g].subs[0]), rank = (hs: number[]) => Math.min(...own.filter((x) => hs.includes(x.house)).map((x) => VIA_RANK.indexOf(x.via))), subAgrees = rank(q.want) < Infinity && rank(q.want) <= rank(q.against);
    const isRuling = rulers?.includes(g) ?? false;
    return [{ planet: g, grade: Math.min(...hits.map((h) => h.k)), houses: hits.map((h) => h.house), ruling: isRuling, subAgrees, fruitful: subAgrees && (rulers === null || isRuling) }];
  }).sort((a, b) => Number(b.fruitful) - Number(a.fruitful) || a.grade - b.grade || b.houses.length - a.houses.length);
}
export interface KpWindow { start: number; end: number; lords: [Graha, Graha, Graha]; /** Wanted houses the three carry between them. */ houses: number[]; /** All wanted houses are carried. */ whole: boolean }
/** Vimshottari stretches, to the third level, in which every running lord stands for a wanted house and none is a pure opposer. Counted from the Moon of this KP frame. */
export function kpWindows(f: KpFrame, c: Chart, q: KpQuestion, fromMs: number, toMs: number): KpWindow[] {
  const carry = Object.fromEntries(GRAHAS.map((g) => [g, housesOf(f, g).filter((h) => q.want.includes(h))])) as Record<Graha, number[]>, out: KpWindow[] = [];
  const live = (p: Period) => p.end > fromMs && p.start < toMs && carry[p.lord].length > 0;
  for (const maha of vimshottari(c, f.planets.Mo.lon).filter(live)) for (const sub of subPeriods(maha).filter(live)) for (const third of subPeriods(sub).filter(live)) {
    const houses = [...new Set([maha, sub, third].flatMap((p) => carry[p.lord]))].sort((a, b) => a - b);
    out.push({ start: Math.max(fromMs, third.start), end: Math.min(toMs, third.end), lords: [maha.lord, sub.lord, third.lord], houses, whole: houses.length === q.want.length });
  }
  return out;
}
/** Everything KP says on one question at a moment: the chart by number, the verdict, the significators, and the periods counted from the question's own Moon. */
export function kpHorary(eph: Ephemeris, ms: number, lat: number, lon: number, offsetSeconds: number, number: number, q: KpQuestion, o: { ayanamsa?: KpAyanamsa; years?: number; fine?: boolean } = {}) {
  const c = makeChart(eph, ms, lat, lon, { ayanamsa: "kp" }), f = kpFrame(c, { ayanamsa: o.ayanamsa, number, fine: o.fine }); if (!f) return null;
  const ruling = rulingPlanets(eph, ms, lat, lon, offsetSeconds, o.ayanamsa);
  return { frame: f, verdict: kpVerdict(f, q), eleventh: kpVerdict(f, { ...q, cusp: 11 }), ruling, significators: fruitfulSignificators(f, q, ruling), windows: kpWindows(f, c, q, ms, ms + (o.years ?? 3) * 365.25 * 864e5) };
}
