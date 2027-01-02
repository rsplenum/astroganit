/**
 * Sahams: sensitive points for one matter each, made of two places and a third to add (A - B + C).
 * The fifty of Tajika Neelakanthi (Samjna-tantra 4.1-24, cited "ST") are the default rule. The list of P. V. R. Narasimha Rao that Jagannatha Hora and
 * PyJHora use (36 points, "jhora") differs in some: where it does, its own formula is kept beside the book's.
 */
import { norm360 } from "../angle.ts";
import { benefic, byDay, lordOf, type Chart } from "../chart.ts";
import { angles } from "../sky.ts";
import { degIn, houseFrom, LORDS, NAK, signOf, type Graha } from "../zodiac.ts";
import { aspectKind, harshaBala, kutthaDurapha, panchaVargiya, TARAS, type Measure, type Tara } from "./tajika.ts";

/* Terms: a planet; As, the ascendant; H8, the middle of the 8th house; L8, its lord; Ls, lord of the ascendant; Ds and Dm, lords of the signs the Sun and Moon hold; $name, another saham; a number, a fixed degree. */
interface Rule { /** By day: "A B C" for A - B + C. */ f: string; /** By night. Left out, A and B change places; "same", they do not. */ night?: string; /** When the planet named first also rules the ascendant; the book keeps this one the same by day and night. */ ifLord?: string }
interface Def extends Partial<Rule> { id: string; name: string; also?: string[]; about: string; verse: string; grave?: true; /** Strong is bad for the person, weak is good (ST 4.36). */ adverse?: true; jhora?: Rule }
const SAME = "same";
const DEFS: Def[] = [
  { id: "punya", name: "Punya", about: "merit and good fortune; judged before the rest", verse: "ST 4.5", f: "Mo Su As", jhora: { f: "Mo Su As" } },
  { id: "vidya", name: "Vidya", also: ["Jnana"], about: "learning", verse: "ST 4.6", f: "Su Mo As", jhora: { f: "Su Mo As" } },
  { id: "guru", name: "Guru", about: "teachers and elders", verse: "ST 4.6", f: "Su Mo As" },
  { id: "yashas", name: "Yashas", about: "good name", verse: "ST 4.6", f: "Ju $punya As", jhora: { f: "Ju $punya As" } },
  { id: "mitra", name: "Mitra", about: "friends", verse: "ST 4.7", f: "$vidya $punya Ve", jhora: { f: "Ju $punya Ve" } },
  { id: "mahatmya", name: "Mahatmya", about: "greatness", verse: "ST 4.7", f: "$punya Ma As", jhora: { f: "$punya Ma As" } },
  { id: "asha", name: "Asha", about: "hopes", verse: "ST 4.8", f: "Sa Ve As", jhora: { f: "Sa Ma As" } },
  { id: "samarthya", name: "Samarthya", about: "ability", verse: "ST 4.8", f: "Ma Ls As", ifLord: "Ju Ma As", jhora: { f: "Ma Ls As", ifLord: "Ju Ma As" } },
  { id: "bhratri", name: "Bhratri", about: "brothers and sisters", verse: "ST 4.9", f: "Ju Sa As", night: SAME, jhora: { f: "Ju Sa As", night: SAME } },
  { id: "gaurava", name: "Gaurava", about: "respect", verse: "ST 4.9", f: "Ju Mo Su", night: "Ju Su Mo", jhora: { f: "Ju Mo Su", night: "Ju Su Mo" } },
  { id: "raja", name: "Raja", also: ["Rajya"], about: "the ruler, authority", verse: "ST 4.10", f: "Sa Su As", jhora: { f: "Sa Su As" } },
  { id: "pitri", name: "Pitri", also: ["Tata"], about: "the father", verse: "ST 4.10", f: "Sa Su As", jhora: { f: "Sa Su As" } },
  { id: "matri", name: "Matri", about: "the mother", verse: "ST 4.11", f: "Mo Ve As", jhora: { f: "Mo Ve As" } },
  { id: "ambu", name: "Ambu", about: "water", verse: "ST 4.11", f: "Mo Ve As" },
  { id: "putra", name: "Putra", about: "children", verse: "ST 4.11", f: "Ju Mo As", night: SAME, jhora: { f: "Ju Mo As" } },
  { id: "jivita", name: "Jivita", also: ["Jiva"], about: "livelihood and life", verse: "ST 4.11", f: "Sa Ju As", jhora: { f: "Sa Ju As" } },
  { id: "karma", name: "Karma", about: "work", verse: "ST 4.12", f: "Ma Me As", jhora: { f: "Ma Me As" } },
  { id: "roga", name: "Roga", also: ["Mandya"], about: "illness, slowness", verse: "ST 4.12", grave: true, adverse: true, f: "As Mo As", night: SAME, jhora: { f: "As Mo As", night: SAME } },
  { id: "manmatha", name: "Manmatha", about: "desire", verse: "ST 4.13", f: "Mo Ls As", ifLord: "Su Mo As" },
  { id: "kali", name: "Kali", about: "strife", verse: "ST 4.13", adverse: true, f: "Ju Ma As", jhora: { f: "Ju Ma As" } },
  { id: "kshama", name: "Kshama", about: "forbearance", verse: "ST 4.13", f: "Ju Ma As" },
  { id: "shastra", name: "Shastra", about: "study of the sciences", verse: "ST 4.13", f: "Ju Sa Me", jhora: { f: "Ju Sa Me" } },
  { id: "bandhu", name: "Bandhu", about: "kin", verse: "ST 4.14", f: "Me Mo As", night: SAME, jhora: { f: "Me Mo As" } },
  { id: "bandaka", name: "Bandaka", about: "servants and dependants", verse: "ST 4.14", f: "Mo Me As" },
  { id: "mrityu", name: "Mrityu", about: "danger to life", verse: "ST 4.14", grave: true, adverse: true, f: "H8 Mo Sa", night: SAME, jhora: { f: "H8 Mo As", night: SAME } },
  { id: "paradesha", name: "Paradesha", also: ["Deshantara"], about: "foreign places", verse: "ST 4.15", f: "H9 L9 As", night: SAME, jhora: { f: "H9 L9 As", night: SAME } },
  { id: "artha", name: "Artha", also: ["Dhana"], about: "wealth", verse: "ST 4.15", f: "H2 L2 As", night: SAME, jhora: { f: "H2 L2 As", night: SAME } },
  { id: "paradara", name: "Paradara", also: ["Anyadara"], about: "ties outside marriage", verse: "ST 4.16", f: "Ve Su As", night: SAME, jhora: { f: "Ve Su As" } },
  { id: "anyakarma", name: "Anyakarma", about: "work done for others", verse: "ST 4.16", f: "Mo Sa As" },
  { id: "vanik", name: "Vanik", about: "trade", verse: "ST 4.16", f: "Mo Me As", night: SAME, jhora: { f: "Mo Me As" } },
  { id: "karyasiddhi", name: "Karyasiddhi", about: "success in undertakings", verse: "ST 4.17", f: "Sa Su Ds", night: "Sa Mo Dm", jhora: { f: "Sa Su Ds", night: "Sa Mo Dm" } },
  { id: "vivaha", name: "Vivaha", about: "marriage", verse: "ST 4.17", f: "Ve Sa As", night: SAME, jhora: { f: "Ve Sa As" } },
  { id: "prasava", name: "Prasava", about: "childbirth", verse: "ST 4.18", f: "Ju Me As" },
  { id: "santapa", name: "Santapa", about: "distress", verse: "ST 4.18", adverse: true, f: "Sa Mo H6", night: SAME, jhora: { f: "Sa Mo H6" } },
  { id: "shraddha", name: "Shraddha", about: "faith", verse: "ST 4.19", f: "Ve Ma As", night: SAME, jhora: { f: "Ve Ma As" } },
  { id: "priti", name: "Priti", about: "affection", verse: "ST 4.19", f: "$vidya $punya As", night: SAME, jhora: { f: "$shastra $punya As" } },
  { id: "bala", name: "Bala", about: "strength", verse: "ST 4.19", f: "Ju $punya As" },
  { id: "deha", name: "Deha", also: ["Tanu"], about: "the body", verse: "ST 4.19", f: "Ju $punya As" },
  { id: "jadya", name: "Jadya", about: "dullness, long illness", verse: "ST 4.19", adverse: true, f: "Ma Sa Me", jhora: { f: "Ma Sa Me" } },
  { id: "vyapara", name: "Vyapara", about: "enterprise", verse: "ST 4.20", f: "Ma Me As", night: SAME, jhora: { f: "Ma Sa As", night: SAME } },
  { id: "paniyapata", name: "Paniyapata", about: "falling into water, rain", verse: "ST 4.20", adverse: true, f: "Sa Mo As" },
  { id: "shatru", name: "Shatru", also: ["Ripu"], about: "enemies", verse: "ST 4.21", adverse: true, f: "Ma Sa As", jhora: { f: "Ma Sa As" } },
  { id: "shaurya", name: "Shaurya", about: "courage", verse: "ST 4.21", f: "$punya Ma As" },
  { id: "upaya", name: "Upaya", about: "means and remedies", verse: "ST 4.21", f: "Sa Ju As" },
  { id: "daridra", name: "Daridra", about: "want", verse: "ST 4.22", adverse: true, f: "$punya Me Me" },
  { id: "guruta", name: "Guruta", about: "standing above others", verse: "ST 4.22", f: "10 Su As", night: "33 Mo As" },
  { id: "jalapatha", name: "Jalapatha", also: ["Jalapatana"], about: "voyages by water", verse: "ST 4.23", f: "105 Sa As", jhora: { f: "105 Sa As" } },
  { id: "bandhana", name: "Bandhana", about: "confinement", verse: "ST 4.23", grave: true, adverse: true, f: "$punya Sa As", jhora: { f: "$punya Sa As" } },
  { id: "kanya", name: "Kanya", about: "daughters", verse: "ST 4.24", f: "Ve Mo As", night: SAME },
  { id: "ashva", name: "Ashva", about: "horses, vehicles", verse: "ST 4.24", f: "$punya Su H11" },
  // Two that the later list has and Nilakantha does not.
  { id: "labha", name: "Labha", about: "gains", verse: "P. V. R. Narasimha Rao", jhora: { f: "H11 L11 As", night: SAME } },
  { id: "apamrityu", name: "Apamrityu", about: "danger of untimely death", verse: "P. V. R. Narasimha Rao", grave: true, adverse: true, jhora: { f: "H8 Ma As" } },
];

export interface SahamOptions {
  /** neelakanthi (default): the fifty of Tajika Neelakanthi. jhora: the thirty-six of Jagannatha Hora. */
  rule?: "neelakanthi" | "jhora";
  /** Day or night; told from the Sun's height when left out. */
  day?: boolean;
  /** Add a sign when the third place does not lie on the way from the second to the first (ST 4.5). Samarasimha and the older Yavana books do not, says the commentary there: give false. */
  addSign?: boolean;
  /** Houses as Sripati's middles (default, and the book's worked example) or whole 30 degrees from the ascendant. */
  houses?: "sripati" | "equal";
}
export interface SahamStrength {
  /** Measured strength of its lord (fivefold, 0-20), and the lord's joys (0-20). */ lordVishva: number; lordMeasure: Measure; lordHarsha: number; lordWeak: string[];
  /** Planets that join the point or see it. */ withIt: Tara[]; seenBy: Tara[]; lordSees: boolean; beneficTouch: boolean; maleficTouch: boolean;
  /** The point is in the 6th, 8th or 12th. */ fallen: boolean;
  /** strong: its lord or a benefic touches it, its lord holds 5 or more out of 20, and it is out of the 6th, 8th and 12th (ST 4.25-29). weak: none of the three. mixed: otherwise. */ verdict: "strong" | "mixed" | "weak";
  /** First and second half of the year: joined by a malefic and seen by a benefic, bad and then good; the other way, good and then bad (ST 4.33). Null when all that touch it are of one kind. */ halves: ["good" | "bad", "good" | "bad"] | null;
}
export interface Saham {
  id: string; name: string; also: string[]; about: string; verse: string; grave: boolean; adverse: boolean;
  /** What was done, e.g. "Mo - Su + As"; the two change places by night unless the rule forbids it. */ formula: string; reversed: boolean; added: boolean;
  lon: number; sign: number; deg: number; house: number; nak: number; lord: Tara; lordHouse: number; strength: SahamStrength;
  /** Days from the year's start when it bears fruit (ST 4.25): degrees from its lord to it, times the rising time of its sign in vighatis, over 300. */ fruitDays: number;
}
/** Rising times of the twelve signs at the chart's place, in vighatis (24 seconds; 3600 to a day). */
function risingVighatis(c: Chart): number[] {
  const asc = (jd: number) => { const a = angles(jd, c.lat, c.lon); return norm360(a.asc - a.dpsi - c.ayan); }, out = Array.from({ length: 12 }, () => 0), step = 1 / 360;
  for (let k = 0, a = asc(c.jdUT); k < 359; k++) { // a sidereal day, in four-minute steps; a step that crosses an edge is shared in proportion
    // Beyond the polar circle the signs rise backward for part of the day, or leap to the other side of the sky.
    const b = asc(c.jdUT + (k + 1) * step), s = signOf(a), t = signOf(b), way = ((b - a + 540) % 360) - 180, here = s === t ? 1 : t === (s + 1) % 12 && way > 0 ? Math.min(1, (30 - degIn(a)) / way) : s === (t + 1) % 12 && way < 0 ? Math.min(1, degIn(a) / -way) : 0.5;
    out[s] += here * 10; out[t] += (1 - here) * 10;
    a = b;
  }
  const sum = out.reduce((t, x) => t + x, 0);
  return out.map((x) => (x * 3590.17) / sum);
}
const nameOf = (term: string) => (term.startsWith("$") ? DEFS.find((d) => d.id === term.slice(1))!.name : term);
/** Every saham of the chosen rule for a chart: a birth chart or, as the system is mostly used, a year chart. */
export function sahams(c: Chart, o: SahamOptions = {}): Saham[] {
  const rule = o.rule ?? "neelakanthi", day = o.day ?? byDay(c), add = o.addSign ?? true, power = panchaVargiya(c), joy = harshaBala(c, day), body = kutthaDurapha(c), lag = lordOf(c, 1);
  const house = (n: number) => ((o.houses ?? "sripati") === "equal" ? norm360(c.asc + (n - 1) * 30) : c.bhavaMiddles[n - 1]), lon = (g: Graha) => c.p[g].lon, rising = risingVighatis(c);
  const ruleOf = (d: Def): Rule | null => (rule === "jhora" ? d.jhora ?? null : d.f ? (d as Rule) : null);
  const value = (t: string): number => t === "As" ? c.asc : t === "Ls" ? lon(lag) : t === "Ds" ? lon(LORDS[c.signs.Su]) : t === "Dm" ? lon(LORDS[c.signs.Mo]) : t[0] === "$" ? pointOf(t.slice(1)).lon : t[0] === "H" ? house(+t.slice(1)) : t[0] === "L" ? lon(lordOf(c, +t.slice(1))) : /^\d/.test(t) ? +t : lon(t as Graha);
  function work(d: Def, r: Rule) {
    const own = r.ifLord && r.f.split(" ")[0] === lag, terms = (own ? r.ifLord! : !day && r.night && r.night !== SAME ? r.night : r.f).split(" "), swap = !day && !r.night && !(own && rule !== "jhora"), [a, b] = swap ? [terms[1], terms[0]] : terms, z = terms[2];
    const A = value(a), B = value(b), C = value(z), added = add && norm360(C - B) > norm360(A - B) + 1e-9;
    return { lon: norm360(A - B + C + (added ? 30 : 0)), formula: `${nameOf(a)} - ${nameOf(b)} + ${nameOf(z)}`, reversed: swap, added };
  }
  function pointOf(id: string) { const d = DEFS.find((x) => x.id === id)!; return work(d, ruleOf(d)!); }
  return DEFS.flatMap((d) => {
    const r = ruleOf(d);
    if (!r) return [];
    const w = work(d, r), sign = signOf(w.lon), lord = LORDS[sign] as Tara, touch = TARAS.filter((g) => aspectKind(c.signs[g], sign)), withIt = touch.filter((g) => c.signs[g] === sign), good = touch.filter((g) => benefic(c, g)), bad = touch.filter((g) => !benefic(c, g));
    const h = houseFrom(sign, c.ascSign), fallen = [6, 8, 12].includes(h), lordSees = touch.includes(lord), kind = (l: Tara[]) => (!l.length ? null : l.every((g) => good.includes(g)) ? "good" : l.every((g) => bad.includes(g)) ? "bad" : null);
    const ok = [lordSees || good.length > 0, power[lord].vishva >= 5, !fallen].filter(Boolean).length, seenBy = touch.filter((g) => !withIt.includes(g)), first = kind(withIt), then = kind(seenBy);
    const strength: SahamStrength = { lordVishva: power[lord].vishva, lordMeasure: power[lord].measure, lordHarsha: joy[lord].total, lordWeak: body[lord].weak, withIt, seenBy, lordSees, beneficTouch: good.length > 0, maleficTouch: bad.length > 0, fallen, verdict: ok === 3 ? "strong" : ok === 0 ? "weak" : "mixed", halves: first && then && first !== then ? [first, then] : null };
    return [{ id: d.id, name: d.name, also: d.also ?? [], about: d.about, verse: rule === "jhora" ? "P. V. R. Narasimha Rao's list" : d.verse, grave: !!d.grave, adverse: !!d.adverse, ...w, sign, deg: degIn(w.lon), house: h, nak: Math.floor(w.lon / NAK + 1e-12) % 27, lord, lordHouse: c.p[lord].house, strength, fruitDays: (norm360(w.lon - lon(lord)) * rising[sign]) / 300 }];
  });
}
/** The names in either rule's list, without a chart. */
export const sahamList = (rule: SahamOptions["rule"] = "neelakanthi") => DEFS.filter((d) => (rule === "jhora" ? d.jhora : d.f)).map((d) => ({ id: d.id, name: d.name, also: d.also ?? [], about: d.about, grave: !!d.grave }));
