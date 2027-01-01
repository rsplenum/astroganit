/**
 * The one vocabulary every book rule is written in. A rule reads a `Kit`, never the chart itself,
 * so "hemmed in", "strong" or "seen by" means the same thing whichever book is speaking.
 * Signs are 0 (Aries) to 11 (Pisces). Houses are 1 to 12, whole signs, counted from the ascendant unless `from` says otherwise.
 */
import { mod, norm360, sep } from "../angle.ts";
import { aspectsSign, benefic, byDay, waxing, type Chart } from "../chart.ts";
import { arudha, charaKarakas, karakamsa, rasiSees } from "../jaimini.ts";
import { vargaSign } from "../vargas.ts";
import { compound, EXALT, GRAHA_NAMES, GRAHAS, houseFrom, isOdd, LORDS, MOOLA, modality, element, natural, SEVEN, SIGNS, type Dignity, type Graha } from "../zodiac.ts";

/** Where to count houses from: a sign number, a planet's sign, or the ascendant. */
export type From = number | Graha | "As";
export type KarakaId = "AK" | "AmK" | "BK" | "MK" | "PK" | "GK" | "DK";
const KARAKA_ORDER: KarakaId[] = ["AK", "AmK", "BK", "MK", "PK", "GK", "DK"];
export const ORDINAL = ["", "first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth", "eleventh", "twelfth"];

/** What a chart alone cannot tell: the day's almanac and measured strength. Rules that need a missing part return null. */
export interface More {
  /** Counted the old way, sunrise to sunrise. 0 Sunday to 6 Saturday. */
  weekday?: number;
  /** 1 to 30: 1 to 15 in the bright half, 16 to 30 in the dark half (15 full Moon, 30 new Moon). */
  tithi?: number;
  /** 0 Vishkambha to 26 Vaidhriti. */
  yoga?: number;
  /** 0 Kimstughna, then Bava, Balava, Kaulava, Taitila, Gara, Vanija, Vishti as 1 to 7, and Shakuni 8, Chatushpada 9, Naga 10. */
  karana?: number;
  /** Lunar month, amanta (new Moon to new Moon): 0 Chaitra to 11 Phalguna. */
  month?: number;
  /** Year of the sixty: 0 Prabhava to 59 Kshaya (Akshaya). */
  samvatsara?: number;
  /** 0 Shishira, 1 Vasanta, 2 Grishma, 3 Varsha, 4 Sharad, 5 Hemanta. */
  season?: number;
  /** Shadbala as a share of what each planet needs: 1 is enough. */
  force?: Partial<Record<Graha, number>>;
  /** Sign held by Gulika (Mandi in some books). */
  gulika?: number;
}
/** What a rule answers when it holds: the facts of this chart that satisfy it, in plain words, and the planets concerned. */
export interface Reason { because: string[]; by: Graha[] }
export const KENDRA = [1, 4, 7, 10], TRIKONA = [1, 5, 9], PANAPHARA = [2, 5, 8, 11], APOKLIMA = [3, 6, 9, 12], DUSTHANA = [6, 8, 12], UPACHAYA = [3, 6, 10, 11];

export class Kit {
  readonly c: Chart;
  readonly more: More;
  /** Born with the Sun above the horizon. */
  readonly day: boolean;
  readonly waxing: boolean;
  /** Share of the Moon's face that is lit, 0 to 1. */
  readonly light: number;
  private memo = new Map<string, unknown>();
  constructor(c: Chart, more: More = {}) {
    this.c = c; this.more = more; this.day = byDay(c); this.waxing = waxing(c);
    this.light = (1 - Math.cos((norm360(c.p.Mo.lon - c.p.Su.lon) * Math.PI) / 180)) / 2;
  }
  private once<T>(key: string, f: () => T): T { if (!this.memo.has(key)) this.memo.set(key, f()); return this.memo.get(key) as T; }

  // ---- where things stand
  sign(x: Graha | "As"): number { return x === "As" ? this.c.ascSign : this.c.signs[x]; }
  deg(x: Graha | "As"): number { return x === "As" ? this.c.asc % 30 : this.c.p[x].deg; }
  lon(x: Graha | "As"): number { return x === "As" ? this.c.asc : this.c.p[x].lon; }
  private base(from: From): number { return typeof from === "number" ? from : this.sign(from); }
  /** House a planet (or the ascendant) holds. */
  h(g: Graha | "As", from: From = "As"): number { return houseFrom(this.sign(g), this.base(from)); }
  /** Sign that is the nth house. */
  at(house: number, from: From = "As"): number { return mod(this.base(from) + house - 1, 12); }
  /** Lord of the nth house. */
  lord(house: number, from: From = "As"): Graha { return LORDS[this.at(house, from)]; }
  /** Lord of the sign a planet stands in. */
  host(g: Graha | "As"): Graha { return LORDS[this.sign(g)]; }
  /** Planets in the nth house, in the usual order. `among` limits who counts. */
  in(house: number, from: From = "As", among: Graha[] = GRAHAS): Graha[] { const s = this.at(house, from); return among.filter((g) => this.sign(g) === s); }
  /** Planets in a sign. */
  inSign(s: number, among: Graha[] = GRAHAS): Graha[] { return among.filter((g) => this.sign(g) === s); }
  /** Houses a planet rules, smallest first. */
  rules(g: Graha, from: From = "As"): number[] { return LORDS.flatMap((l, s) => (l === g ? [houseFrom(s, this.base(from))] : [])).sort((a, b) => a - b); }
  /** Others in the same sign as g. */
  with(g: Graha, among: Graha[] = GRAHAS): Graha[] { return among.filter((x) => x !== g && this.sign(x) === this.sign(g)); }
  /** All of these in one sign. */
  joined(...g: Graha[]): boolean { return g.every((x) => this.sign(x) === this.sign(g[0])); }
  /** Exactly these of the seven (nodes do not count) share the sign, and no other of the seven does. */
  only(...g: Graha[]): boolean { return this.joined(...g) && this.inSign(this.sign(g[0]), SEVEN).length === g.length; }
  kendra(g: Graha, from: From = "As") { return KENDRA.includes(this.h(g, from)); }
  trikona(g: Graha, from: From = "As") { return TRIKONA.includes(this.h(g, from)); }
  dusthana(g: Graha, from: From = "As") { return DUSTHANA.includes(this.h(g, from)); }
  upachaya(g: Graha, from: From = "As") { return UPACHAYA.includes(this.h(g, from)); }
  /** Movable 0, fixed 1, dual 2. */
  mode(x: Graha | "As") { return modality(this.sign(x)); }
  /** Fire 0, earth 1, air 2, water 3. */
  stuff(x: Graha | "As") { return element(this.sign(x)); }
  odd(x: Graha | "As") { return isOdd(this.sign(x)); }

  // ---- who looks at whom (full Parashari aspects: 7th for all; 4, 8 Mars; 5, 9 Jupiter; 3, 10 Saturn)
  /** Does g look fully at a planet, the ascendant or a sign? */
  sees(g: Graha, x: Graha | "As" | number): boolean { return aspectsSign(this.c, g, typeof x === "number" ? x : this.sign(x)); }
  /** Planets that look at x. Nodes are left out unless `among` includes them: the old books give them no sight. */
  seenBy(x: Graha | "As" | number, among: Graha[] = SEVEN): Graha[] { return among.filter((g) => g !== x && this.sees(g, x)); }
  /** Joined with x or looking at it. */
  touch(g: Graha, x: Graha | "As" | number): boolean { const s = typeof x === "number" ? x : this.sign(x); return g !== x && (this.sign(g) === s || this.sees(g, s)); }
  /** Everyone joined with x or looking at it. */
  touching(x: Graha | "As" | number, among: Graha[] = SEVEN): Graha[] { return among.filter((g) => this.touch(g, x)); }
  /** Each in the other's sign. */
  exchange(a: Graha, b: Graha): boolean { return a !== b && LORDS[this.sign(a)] === b && LORDS[this.sign(b)] === a; }
  /** The bond Parashara calls sambandha: joined, in each other's signs, or looking at each other. */
  bound(a: Graha, b: Graha): boolean { return a !== b && (this.joined(a, b) || this.exchange(a, b) || (this.sees(a, b) && this.sees(b, a))); }
  /** Jaimini's sign sight. */
  signSees(a: number, b: number): boolean { return rasiSees(a, b); }

  // ---- nature
  /** Gentle in this chart: Jupiter, Venus, a Moon at least 72 degrees from the Sun, and Mercury free of bad company. */
  soft(g: Graha): boolean { return this.once("soft" + g, () => benefic(this.c, g)); }
  hard(g: Graha): boolean { return !this.soft(g); }
  get softs(): Graha[] { return this.once("softs", () => SEVEN.filter((g) => this.soft(g))); }
  get hards(): Graha[] { return this.once("hards", () => GRAHAS.filter((g) => this.hard(g))); }
  /** Only gentle planets beside a sign, at least one on each side (the two sides are the 2nd and 12th). */
  cradled(x: Graha | "As" | number): boolean { return this.sides(x, (g) => this.soft(g)); }
  /** Only hard planets beside it, at least one on each side. */
  hemmed(x: Graha | "As" | number): boolean { return this.sides(x, (g) => this.hard(g)); }
  private sides(x: Graha | "As" | number, ok: (g: Graha) => boolean) { const s = typeof x === "number" ? x : this.sign(x), a = this.inSign(mod(s + 1, 12)), b = this.inSign(mod(s - 1, 12)); return a.length > 0 && b.length > 0 && [...a, ...b].every(ok); }

  // ---- condition
  dignity(g: Graha): Dignity { return this.c.p[g].dignity; }
  exalted(g: Graha) { return this.sign(g) === EXALT[g][0]; }
  fallen(g: Graha) { return this.sign(g) === (EXALT[g][0] + 6) % 12; }
  own(g: Graha) { return LORDS[this.sign(g)] === g; }
  root(g: Graha) { const m = MOOLA[g]; return !!m && m[0] === this.sign(g) && this.deg(g) >= m[1] && this.deg(g) < m[2]; }
  /** Exalted, in its moolatrikona, or in its own sign. */
  strong(g: Graha) { return this.exalted(g) || this.own(g) || this.root(g); }
  /** In a friend's sign by nature and place together. */
  befriended(g: Graha) { return ["great-friend", "friend"].includes(this.dignity(g)); }
  inFoeSign(g: Graha) { return ["great-enemy", "enemy"].includes(this.dignity(g)); }
  /** The plain reading of "possessed of strength" where a book does not say which: strong or befriended, and neither fallen nor lost in the Sun's light. */
  able(g: Graha) { return (this.strong(g) || this.befriended(g)) && !this.combust(g); }
  /** The plain reading of "without strength": fallen, in a foe's sign, or lost in the Sun's light. */
  unable(g: Graha) { return this.fallen(g) || this.inFoeSign(g) || this.combust(g); }
  /** Measured strength: true when Shadbala reaches what the planet needs; falls back to `able` when strength was not measured. */
  mighty(g: Graha) { const f = this.more.force?.[g]; return f === undefined ? this.able(g) : f >= 1; }
  /** The strongest of some planets by measured strength, or by dignity when it was not measured. */
  strongest(among: Graha[]): Graha { const f = this.more.force, v = (g: Graha) => f?.[g] ?? (this.exalted(g) ? 5 : this.root(g) ? 4 : this.own(g) ? 3 : this.befriended(g) ? 2 : this.fallen(g) ? 0 : 1); return [...among].sort((a, b) => v(b) - v(a))[0]; }
  combust(g: Graha) { return this.c.p[g].combust; }
  retro(g: Graha) { return g !== "Ra" && g !== "Ke" && this.c.p[g].retro; }
  /** Natural friendship of a toward b: 1, 0, -1. */
  friend(a: Graha, b: Graha) { return natural(a, b); }
  /** Natural and momentary friendship together, -2 to 2. */
  bond(a: Graha, b: Graha) { return compound(a, b, this.c.signs); }
  /** Degrees between two planets, 0 to 180. */
  gap(a: Graha, b: Graha) { return sep(this.lon(a), this.lon(b)); }

  // ---- divisions
  /** Sign held in the nth divisional chart. */
  varga(n: number, x: Graha | "As"): number { return vargaSign(n, this.lon(x)); }
  nav(x: Graha | "As"): number { return this.varga(9, x); }
  /** House in the nth divisional chart, from that chart's own ascendant. */
  vh(n: number, g: Graha, from: Graha | "As" = "As"): number { return houseFrom(this.varga(n, g), this.varga(n, from)); }
  vargottama(x: Graha | "As") { return this.nav(x) === this.sign(x); }
  navExalted(g: Graha) { return this.nav(g) === EXALT[g][0]; }
  navFallen(g: Graha) { return this.nav(g) === (EXALT[g][0] + 6) % 12; }
  navOwn(g: Graha) { return LORDS[this.nav(g)] === g; }
  /** Which third of its sign: 1, 2 or 3. */
  third(x: Graha | "As") { return Math.min(3, Math.floor(this.deg(x) / 10) + 1); }
  /** Birth star 0 (Ashwini) to 26 (Revati), and its quarter 1 to 4. */
  star(x: Graha | "As") { return Math.floor((this.lon(x) * 27) / 360 + 1e-12) % 27; }
  quarter(x: Graha | "As") { return (Math.floor((this.lon(x) * 108) / 360 + 1e-12) % 4) + 1; }
  /** Which hora: the Sun's or the Moon's. */
  hora(x: Graha | "As"): "Su" | "Mo" { return this.varga(2, x) === 4 ? "Su" : "Mo"; }

  // ---- Jaimini
  karaka(id: KarakaId): Graha { return this.once("karakas", () => charaKarakas(this.c).map((k) => k.graha))[KARAKA_ORDER.indexOf(id)]; }
  /** Navamsa sign of the planet furthest along its sign. */
  get karakamsa(): number { return this.once("kk", () => karakamsa(this.c)); }
  /** Sign of a house's image (pada). 1 is the arudha lagna, 12 the upapada. */
  pada(house: number): number { return this.once("pada" + house, () => arudha(this.c, house)); }

  // ---- words for the evidence
  name(g: Graha) { return GRAHA_NAMES[g].en; }
  names(g: Graha[]) { const n = g.map((x) => this.name(x)); return n.length < 2 ? n.join("") : n.slice(0, -1).join(", ") + " and " + n[n.length - 1]; }
  signName(s: number) { return SIGNS[mod(s, 12)].en; }
  /** "Mars in Cancer, house 4". */
  put(g: Graha) { return `${this.name(g)} in ${this.signName(this.sign(g))}, house ${this.h(g)}`; }
  /** "the ninth lord, Jupiter, in Pisces, house 9". */
  putLord(house: number, from: From = "As") { const g = this.lord(house, from); return `the ${ORDINAL[house]} lord${from === "As" ? "" : ` from ${typeof from === "number" ? this.signName(from) : this.name(from as Graha)}`}, ${this.name(g)}, in ${this.signName(this.sign(g))}, house ${this.h(g)}`; }
}
/** A rule holds. Give the planets concerned, then the facts of this chart in plain words. */
export const yes = (by: Graha[], ...because: string[]): Reason => ({ by: [...new Set(by)], because });
export { GRAHAS, SEVEN, SIGNS, LORDS, EXALT, mod, type Graha };
