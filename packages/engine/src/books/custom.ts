/**
 * Named combinations in wide use, whoever defined them.
 * "raman.N": the condition numbered N in B. V. Raman's "Three Hundred Important Combinations" (1947; the later single-volume numbering, 1 to 300).
 * The book is in copyright: only the astrological condition, its name and the gist of its result are taken, all in our words.
 * "practice.x": combinations Indian astrologers and programs list that belong to no single book.
 * The small language for evidence and tests at the top is shared with the other files of this group (jaimini, jtattva, bhavartha, mansagari, prasna).
 */
import type { BookRule, Grave, Kind, Topic } from "./rule.ts";
import { DUSTHANA, EXALT, GRAHAS, KENDRA, type Kit, LORDS, mod, ORDINAL, type From, type Graha, type KarakaId, type Reason, SEVEN, TRIKONA, yes } from "./kit.ts";

// ---- evidence, written short
/** What a test answers: false when it fails, else this chart's facts. A string is a row of tokens (see `Teller`); in an array each item with a space in it is a finished sentence. */
export type Told = string | (string | false | null | undefined)[] | false | null | undefined;
const KARAKA_NAMES: Record<KarakaId, string> = { AK: "atmakaraka", AmK: "amatyakaraka", BK: "bhratrukaraka", MK: "matrukaraka", PK: "putrakaraka", GK: "gnatikaraka", DK: "darakaraka" };
const isGraha = (s: string): s is Graha => (GRAHAS as string[]).includes(s);
/**
 * Tokens. A planet: "Ju"; a lord: "9L", from elsewhere "9L/Mo"; a moving significator: "AK"; any of these with N after it: the lord of the navamsa it holds ("10LN").
 * Facts: the token alone says where it stands; "Ju>7L" looks at; "Ju&7L" joined or looking, whichever is so; "Ju%Ve" in each other's signs; "Ju@9" the sign it holds in that division.
 * "As" the rising sign; "h5" who is in the fifth house; "P1" the sign of the first house's image; "KK" the karakamsa; "Gu" Gulika's sign.
 */
class Teller {
  by: Graha[] = [];
  out: string[] = [];
  readonly k: Kit;
  constructor(k: Kit) { this.k = k; }
  /** "Jupiter", "the Moon". */
  name(g: Graha) { return g === "Su" || g === "Mo" ? "the " + this.k.name(g) : this.k.name(g); }
  who(t: string): [Graha, string] {
    if (t.endsWith("N") && t.length > 2) { const [g, label] = this.who(t.slice(0, -1)), n = LORDS[this.k.nav(g)]; return [n, `${this.name(n)} (lord of the navamsa held by ${label.replace(/ \(.*\)$/, "")})`]; }
    if (isGraha(t)) return [t, this.name(t)];
    if (t in KARAKA_NAMES) { const g = this.k.karaka(t as KarakaId); return [g, `the ${KARAKA_NAMES[t as KarakaId]} ${this.k.name(g)}`]; }
    const m = /^(\d+)L(?:\/(\w+))?$/.exec(t);
    if (!m) throw new Error("Unknown token " + t);
    const from = this.from(m[2]), g = this.k.lord(+m[1], from), label = from === "As" ? "" : ` from ${m[2] === "KK" ? "the karakamsa" : m[2] === "P1" ? "the arudha lagna" : m[2] === "P12" ? "the upapada" : isGraha(m[2]) ? this.k.name(m[2]) : this.k.signName(from as number)}`;
    return [g, label ? `the ${ORDINAL[+m[1]]} lord${label}, ${this.name(g)},` : `the ${ORDINAL[+m[1]]} lord ${this.k.name(g)}`];
  }
  from(t?: string): From { return t === undefined ? "As" : t === "KK" ? this.k.karakamsa : t[0] === "P" ? this.k.pada(+t.slice(1)) : isGraha(t) ? t : +t; }
  target(t: string): [Graha | "As" | number, string] {
    if (t === "As") return ["As", "the ascendant"];
    if (t[0] === "h") return [this.k.at(+t.slice(1)), `house ${t.slice(1)}`];
    if (t === "KK") return [this.k.karakamsa, "the karakamsa"];
    if (/^P\d+$/.test(t)) return [this.k.pada(+t.slice(1)), t === "P1" ? "the arudha lagna" : t === "P12" ? "the upapada" : `the image of house ${t.slice(1)}`];
    const [g, label] = this.who(t); this.by.push(g); return [g, label.replace(/,$/, "")];
  }
  add(t: string) {
    const k = this.k, m = /^(.+?)([>&%])(.+)$/.exec(t);
    if (m) {
      const [a, la] = this.who(m[1]); this.by.push(a);
      const [b, lb] = this.target(m[3]), s = typeof b === "number" ? b : k.sign(b);
      if (a === b) { this.out.push(`${la.replace(/,$/, "")} is also ${lb}`); return; }
      if (m[2] === "%") this.out.push(`${la} and ${lb} stand in each other's signs`);
      else if (m[2] === "&" && k.sign(a) === s) this.out.push(b === "As" || typeof b === "number" ? `${la} is in ${lb}, ${k.signName(s)}` : `${la} is joined with ${lb} in ${k.signName(s)}`);
      else this.out.push(`${la} looks at ${lb} in ${k.signName(s)}`);
      return;
    }
    if (t.includes("@")) { const [x, n] = t.split("@"), where = n === "9" ? "the navamsa" : `division ${n}`; if (x === "As") { this.out.push(`${k.signName(k.varga(+n, "As"))} rises in ${where}`); return; } const [g, label] = this.who(x); this.by.push(g); this.out.push(`${label} holds ${k.signName(k.varga(+n, g))} in ${where}`); return; }
    if (t === "As") { this.out.push(`${k.signName(k.sign("As"))} rising`); return; }
    if (t === "KK") { this.out.push(`The karakamsa is ${k.signName(k.karakamsa)}`); return; }
    if (t === "Gu") { this.out.push(`Gulika in ${k.signName(k.more.gulika!)}, house ${mod(k.more.gulika! - k.sign("As"), 12) + 1}`); return; }
    if (/^P\d+$/.test(t)) { const s = k.pada(+t.slice(1)); this.out.push(`${t === "P1" ? "The arudha lagna" : t === "P12" ? "The upapada" : `The image of house ${t.slice(1)}`} is ${k.signName(s)}, house ${mod(s - k.sign("As"), 12) + 1}`); return; }
    if (/^h\d+$/.test(t)) { const g = k.in(+t.slice(1)); this.by.push(...g); this.out.push(g.length ? `${k.names(g)} in house ${t.slice(1)}, ${k.signName(k.at(+t.slice(1)))}` : `House ${t.slice(1)}, ${k.signName(k.at(+t.slice(1)))}, is empty`); return; }
    const [g, label] = this.who(t); this.by.push(g); this.out.push(`${label} in ${k.signName(k.sign(g))}, house ${k.h(g)}`);
  }
}
const capital = (s: string) => s[0].toUpperCase() + s.slice(1);
/** Turn tokens into the reason a rule gives. */
export function tell(k: Kit, told: Told): Reason | null {
  if (!told) return null;
  const t = new Teller(k);
  for (const x of typeof told === "string" ? told.split(" ") : told) { if (!x) continue; if (x.includes(" ")) t.out.push(x); else t.add(x); }
  return yes(t.by, ...[...new Set(t.out)].map(capital));
}
export type Test = (k: Kit) => Told;
/** "the Moon and Mars", for finished sentences. */
export const list = (k: Kit, gs: Graha[]) => { const n = gs.map((g) => (g === "Su" || g === "Mo" ? "the " : "") + k.name(g)); return n.length < 2 ? n.join("") : n.slice(0, -1).join(", ") + " and " + n[n.length - 1]; };

// ---- a few more words than the kit has
/** Lord of the navamsa a planet holds. */
export const navLord = (k: Kit, g: Graha | "As") => LORDS[k.nav(g)];
export const TEN = [1, 2, 3, 7, 9, 10, 12, 16, 30, 60];
/** In how many of the ten divisions a planet holds its own sign or the sign of its exaltation. Two make Parijata, three Uttama, four Gopura, five Simhasana, six Paravata, seven Devaloka (Parashara 6.45-47). */
export const ranks = (k: Kit, g: Graha) => TEN.filter((n) => { const s = k.varga(n, g); return LORDS[s] === g || EXALT[g][0] === s; }).length;
/** "In Vaiseshikamsa": one of the named ranks from Uttama up (Jataka Parijata 1.44). Raman's own table asks thirteen of sixteen, which hardly any birth has. */
export const ranked = (k: Kit, g: Graha) => ranks(k, g) >= 3;
const rankWord = (k: Kit, g: Graha) => `${k.name(g)} holds its own or exaltation sign in ${ranks(k, g)} of the ten divisions`;
/** The sixtieth parts Parashara's names mark as cruel (6.34-39), counted forward in odd signs and backward in even ones. */
const CRUEL60 = new Set([1, 2, 7, 8, 9, 10, 11, 12, 15, 16, 30, 31, 32, 33, 34, 35, 36, 40, 41, 42, 43, 44, 48, 51, 52, 55, 59]);
export const sixtieth = (k: Kit, g: Graha) => { const n = Math.min(60, Math.floor(k.deg(g) * 2) + 1); return k.odd(g) ? n : 61 - n; };
export const cruel60 = (k: Kit, g: Graha) => CRUEL60.has(sixtieth(k, g));
const part60 = (k: Kit, g: Graha) => `${k.name(g)} is in a cruel sixtieth of ${k.signName(k.sign(g))}`;
/** Signs ruled by the Sun, Mars and Saturn. */
export const DARK_SIGNS = LORDS.flatMap((l, s) => (["Su", "Ma", "Sa"].includes(l) ? [s] : []));
/** Signs ruled by gentle planets. */
export const KIND_SIGNS = LORDS.flatMap((l, s) => (["Su", "Ma", "Sa"].includes(l) ? [] : [s]));
/** House of Gulika, when it was worked out. */
export const gul = (k: Kit) => (k.more.gulika === undefined ? 0 : mod(k.more.gulika - k.sign("As"), 12) + 1);
/** Gentle planets, hard planets joined with or looking at x. */
export const kind = (k: Kit, x: Graha | "As" | number) => k.touching(x, k.softs);
export const harsh = (k: Kit, x: Graha | "As" | number) => k.touching(x, k.hards.filter((g) => g !== "Ra" && g !== "Ke")).concat((["Ra", "Ke"] as Graha[]).filter((g) => g !== x && k.sign(g) === (typeof x === "number" ? x : k.sign(x))));
/** One token for each planet: each(["Ju","Ve"], "&1L") is "Ju&1L Ve&1L". */
export const each = (gs: Graha[], tail = "") => gs.map((g) => g + tail).join(" ");
const FIVE: Graha[] = ["Ma", "Me", "Ju", "Ve", "Sa"], GENTLE: Graha[] = ["Me", "Ju", "Ve"], FIERCE: Graha[] = ["Su", "Ma", "Sa"];
/** Within one navamsa of the deepest degree of exaltation. */
export const deep = (k: Kit, g: Graha) => { const d = Math.abs(k.lon(g) - (EXALT[g][0] * 30 + EXALT[g][1])); return Math.min(d, 360 - d) <= 10 / 3; };
/** In each other's angles. */
const angles = (k: Kit, a: Graha, b: Graha) => KENDRA.includes(k.h(a, b));
const angleOrTrine = (k: Kit, g: Graha, from: From = "As") => k.kendra(g, from) || k.trikona(g, from);
const housesOf = (k: Kit, gs: Graha[] = SEVEN) => [...new Set(gs.map((g) => k.h(g)))].sort((a, b) => a - b);
const same = (a: number[], b: number[]) => a.length === b.length && [...a].sort((x, y) => x - y).every((x, i) => x === [...b].sort((p, q) => p - q)[i]);
const run = (from: number, n: number) => Array.from({ length: n }, (_, i) => mod(from + i - 1, 12) + 1);
const spread = (k: Kit) => `The seven planets hold houses ${housesOf(k).join(", ")}`;
const eclipse: Graha[] = ["Ra", "Ke"];

/** For the other files of this group: a writer that adds a rule to `list`. The id is the verse with its letter; `at` is the verse alone. */
export const rulesOf = (book: string, list: BookRule[]) => (at: string, name: string | undefined, topics: string, tone: BookRule["tone"], says: string, when: Test, grave?: Grave, kind: Kind = "yoga") =>
  void list.push({ id: `${book}.${at}`, at: at.replace(/[a-z]+\d*$/, ""), kind, ...(name ? { name } : {}), topics: topics.split(" ") as Topic[], tone, ...(grave ? { grave } : {}), says, when: (k) => tell(k, when(k)) });

const BOOK: BookRule[] = [];
type Tone = BookRule["tone"];
const put = (at: string, id: string, name: string | undefined, topics: string, tone: Tone, says: string, when: Test, grave?: Grave, kind: Kind = "yoga") =>
  void BOOK.push({ id: "custom." + id, at, kind, ...(name ? { name } : {}), topics: topics.split(" ") as Topic[], tone, ...(grave ? { grave } : {}), says, when: (k) => tell(k, when(k)) });
/** Raman's number, with a letter when one number holds several conditions. */
const R = (n: string, name: string, topics: string, tone: Tone, says: string, when: Test, grave?: Grave) => put("raman." + n.replace(/[a-z]$/, ""), "raman." + n, name, topics, tone, says, when, grave);

// ======================================================================== the three hundred
R("1", "Gaja Kesari", "fame character family", "good", "Courteous and generous, with many relations; builds or governs towns, and is remembered well after death.", (k) => k.kendra("Ju", "Mo") && ["Ju", "Mo", `Jupiter is house ${k.h("Ju", "Mo")} from the Moon`]);
// The three that flank the Moon are kept apart, as Varahamihira has them: both sides filled is Durudhara alone. The Sun and the nodes do not count.
const beside = (k: Kit, of: Graha, n: number) => k.in(n, of, FIVE);
R("2", "Sunapha", "wealth mind fame", "good", "Wealth of one's own making, the standing of a ruler, intelligence and a good name.", (k) => beside(k, "Mo", 2).length > 0 && !beside(k, "Mo", 12).length && "Mo " + each(beside(k, "Mo", 2)));
R("3", "Anapha", "self character release", "good", "Well formed, dignified, polite and generous; fond of dress and pleasure, turning to renunciation later in life.", (k) => beside(k, "Mo", 12).length > 0 && !beside(k, "Mo", 2).length && "Mo " + each(beside(k, "Mo", 12)));
R("4", "Durudhara", "wealth character", "good", "Open-handed, with much wealth and conveyances.", (k) => beside(k, "Mo", 2).length > 0 && beside(k, "Mo", 12).length > 0 && "Mo " + each([...beside(k, "Mo", 12), ...beside(k, "Mo", 2)]));
R("5", "Kemadruma", "wealth character", "hard", "Unkempt, sorrowful and poor, dependent on others and given to wrong acts, even when born high.", (k) => !beside(k, "Mo", 2).length && !beside(k, "Mo", 12).length && ["Mo", "None of the five planets from Mars to Saturn stands beside the Moon"], "conduct");
R("6", "Chandra Mangala", "wealth mother", "mixed", "Earns by low or unscrupulous trades and is harsh to the mother; in practice a strong support to earnings.", (k) => k.joined("Mo", "Ma") && "Ma&Mo");
R("7", "Adhi", "character rivals longevity", "good", "Polite and trustworthy, lives in comfort and plenty, defeats enemies, healthy and long-lived.", (k) => GENTLE.every((g) => [6, 7, 8].includes(k.h(g, "Mo"))) && ["Mo", ...GENTLE, "All three are 6th, 7th or 8th from the Moon"]);
R("8", "Chatussagara", "fame longevity children", "good", "A name that reaches the four seas, standing like a ruler's, long life, health and good children.", (k) => KENDRA.every((h) => k.in(h).length > 0) && "h1 h4 h7 h10");
R("9a", "Vasumati", "wealth", "good", "Never dependent on others; always has plenty.", (k) => GENTLE.every((g) => k.upachaya(g)) && "Me Ju Ve");
R("9b", "Vasumati", "wealth", "good", "Never dependent on others; always has plenty.", (k) => GENTLE.every((g) => k.upachaya(g, "Mo")) && ["Mo", ...GENTLE, "All three are 3rd, 6th, 10th or 11th from the Moon"]);
R("10", "Rajalakshana", "self character", "good", "Attractive in person, with the good qualities of people of high rank.", (k) => (["Ju", "Ve", "Me", "Mo"] as Graha[]).every((g) => k.kendra(g)) && "Ju Ve Me Mo");
R("11a", "Vanchana Chora Bheeti", "mind", "hard", "Always suspicious of those around, afraid of being cheated or robbed.", (k) => k.in(1, "As", k.hards).length > 0 && [5, 9].includes(gul(k)) && "h1 Gu");
R("11b", "Vanchana Chora Bheeti", "mind", "hard", "Always suspicious of those around, afraid of being cheated or robbed.", (k) => { const near = (h: number[]) => h.filter((n) => gul(k) > 0 && k.sign(k.lord(n)) === k.more.gulika), a = near([4, 7, 10]), t = near([5, 9]); return a.length > 0 && t.length > 0 && ["Gu", ...[...a, ...t].map((n) => n + "L")]; }); // "with the lords of the angles and trines": at least one of each
R("11c", "Vanchana Chora Bheeti", "mind", "hard", "Always suspicious of those around, afraid of being cheated or robbed.", (k) => { const g = k.with(k.lord(1), ["Ra", "Sa", "Ke"]); return g.length > 0 && each(g, "&1L"); });
R("12", "Shakata", "fortune wealth family", "hard", "Fortune is lost and may be found again; ordinary and unnoticed, short of means, stubborn and disliked by relatives.", (k) => [6, 8, 12].includes(k.h("Mo", "Ju")) && ["Ju", "Mo", `The Moon is house ${k.h("Mo", "Ju")} from Jupiter`]);
R("13a", "Amala", "fame character", "good", "Lasting fame, a spotless character and a prosperous life.", (k) => { const g = k.in(10, "As", k.softs); return g.length > 0 && each(g); });
R("13b", "Amala", "fame character", "good", "Lasting fame, a spotless character and a prosperous life.", (k) => { const g = k.in(10, "Mo", k.softs); return g.length > 0 && ["Mo", ...g, `${list(k, g)} tenth from the Moon`]; });
R("14a", "Parvata", "wealth character fame", "good", "Wealthy, liberal, good-humoured and passionate; head of a town or village.", (k) => { const g = k.softs.filter((x) => k.kendra(x)); return g.length > 1 && ![...k.in(6), ...k.in(8)].some((x) => k.hard(x)) && each(g) + " h6 h8"; }); // "gentle planets in the angles": at least two
R("14b", "Parvata", "wealth character fame", "good", "Wealthy, liberal, good-humoured and passionate; head of a town or village.", (k) => k.lord(1) !== k.lord(12) && angles(k, k.lord(1), k.lord(12)) && "1L 12L");
R("15a", "Kahala", "work character", "mixed", "Stubborn and daring, not well informed; commands a small force and a few villages.", (k) => k.lord(4) !== k.lord(9) && angles(k, k.lord(4), k.lord(9)) && k.able(k.lord(1)) && "4L 9L 1L");
R("15b", "Kahala", "work character", "mixed", "Stubborn and daring, not well informed; commands a small force and a few villages.", (k) => k.lord(4) !== k.lord(10) && (k.exalted(k.lord(4)) || k.own(k.lord(4))) && k.touch(k.lord(10), k.lord(4)) && "4L 10L&4L");
const sunSide = (n: string, name: string, house: number, good: string) => {
  const on = (k: Kit) => k.in(house, "Su", FIVE), off = (k: Kit) => k.in(14 - house, "Su", FIVE);
  R(n + "a", name, "fortune fame character", "good", good, (k) => on(k).length > 0 && !off(k).length && on(k).some((g) => k.soft(g)) && "Su " + each(on(k)));
  R(n + "b", `Papa ${name}`, "fortune fame", "hard", `The reverse of ${name}: little luck, happiness or honour, because only hard planets stand there.`, (k) => on(k).length > 0 && !off(k).length && on(k).every((g) => k.hard(g)) && "Su " + each(on(k)));
};
sunSide("16", "Veshi", 2, "Fortunate, happy, virtuous, well known and of fine manners.");
sunSide("17", "Voshi", 12, "Happy, prosperous and liberal, a favourite of those in power.");
R("18", "Ubhayachari", "fame wealth self", "good", "Speaks well, well proportioned, takes delight in everything; liked by all, wealthy and known.", (k) => beside(k, "Su", 2).length > 0 && beside(k, "Su", 12).length > 0 && "Su " + each([...beside(k, "Su", 12), ...beside(k, "Su", 2)]));
const great = (n: string, name: string, g: Graha, tone: Tone, topics: string, says: string, grave?: Grave) => R(n, name, topics, tone, says, (k) => k.kendra(g) && (k.own(g) || k.exalted(g)) && g, grave);
great("19", "Hamsa", "Ju", "good", "self character fame", "Handsome, liked by all, upright and pure in mind; the marks of conch, lotus and fish on the feet.");
great("20", "Malavya", "Ve", "good", "self marriage wealth", "Well built and strong-minded, wealthy, happy in spouse and children, with vehicles, learning and a name.");
great("21", "Shasha", "Sa", "mixed", "work character", "Commands good servants and leads a village, town or country; covets what others own and is hard in nature.");
great("22", "Ruchaka", "Ma", "good", "self work longevity", "Strong, ruddy and attractive; famous, a leader of armies, keeps old customs, wealthy and long-lived.");
great("23", "Bhadra", "Me", "good", "self character longevity", "Strong, lion-faced and broad-chested, sparing of words, helps relatives and lives long.");
R("24", "Budha Aditya", "mind fame", "good", "Very intelligent, skilled in every work, respected and surrounded by comforts.", (k) => k.joined("Su", "Me") && k.gap("Su", "Me") >= 10 && ["Me&Su", `They are ${k.gap("Su", "Me").toFixed(1)} degrees apart`]); // Raman wants Mercury ten degrees clear of the Sun
const allOdd = (k: Kit, odd: boolean) => (["Su", "Mo", "As"] as const).every((x) => k.odd(x) === odd);
R("25a", "Mahabhagya", "character fame longevity", "good", "For a man: good character, a source of joy to others, generous, famous, a ruler's standing and long life.", (k) => k.day && allOdd(k, true) && ["As", "Su", "Mo", "Born by day, with all three in odd signs"]);
R("25b", "Mahabhagya", "children wealth character", "good", "For a woman: long-lived children, wealth and good conduct.", (k) => !k.day && allOdd(k, false) && ["As", "Su", "Mo", "Born by night, with all three in even signs"]);
R("26", "Pushkala", "wealth fame", "good", "Wealthy, sweet in speech, famous and honoured by the ruler.", (k) => { const h = k.host("Mo"), up = k.in(1).filter((g) => k.able(g)); return k.joined(k.lord(1), "Mo") && (k.kendra(h) || k.dignity(h) === "great-friend") && k.sees(h, "As") && up.length > 0 && ["1L", "Mo", h + ">As", ...up]; });
R("27a", "Lakshmi", "wealth character fame", "good", "Wealthy, noble, learned and upright, handsome, a good ruler, enjoying every comfort.", (k) => k.able(k.lord(1)) && k.strong(k.lord(9)) && angleOrTrine(k, k.lord(9)) && "1L 9L");
R("27b", "Lakshmi", "wealth character fame", "good", "Wealthy, noble, learned and upright, handsome, a good ruler, enjoying every comfort.", (k) => k.bound(k.lord(1), k.lord(9)) && "1L 9L");
R("27c", "Lakshmi", "wealth character fame", "good", "Wealthy, noble, learned and upright, handsome, a good ruler, enjoying every comfort.", (k) => k.lord(9) !== "Ve" && [k.lord(9), "Ve" as Graha].every((g) => k.strong(g) && angleOrTrine(k, g)) && "9L Ve");
R("28a", "Gauri", "family home character", "good", "Of a respected family, owns land, charitable and observant; good children, praised by all.", (k) => { const n = navLord(k, k.lord(10)); return k.h(n) === 10 && k.exalted(n) && k.joined(n, k.lord(1)) && "10LN 1L"; });
R("28b", "Gauri", "family home character", "good", "Of a respected family, owns land, charitable and observant; good children, praised by all.", (k) => k.lord(9) !== "Mo" && [k.lord(9), "Mo" as Graha].every((g) => (k.own(g) || k.exalted(g)) && angleOrTrine(k, g)) && "9L Mo");
for (const [n, l] of [["29a", 2], ["29b", 5], ["29c", 11]] as const) R(n, "Bharati", "learning fame", "good", "World-famous scholar, fond of music, romantic, handsome, with bewitching eyes and religious leanings.", (k) => { const g = navLord(k, k.lord(l)); return k.exalted(g) && g !== k.lord(9) && k.joined(g, k.lord(9)) && `${l}LN 9L`; });
R("30", "Chapa", "work wealth", "good", "Sits in the ruler's council; wealthy and strong, keeper of a treasury.", (k) => k.exalted(k.lord(1)) && k.exchange(k.lord(4), k.lord(10)) && "1L 4L%10L");
R("31", "Shrinatha", "character marriage children", "good", "Marks of Vishnu on the body, pleasant speech, godly, a good wife and children, loved by all.", (k) => k.exalted(k.lord(7)) && k.h(k.lord(7)) === 10 && k.lord(10) !== k.lord(9) && k.joined(k.lord(10), k.lord(9)) && "7L 10L 9L");
([["Lagna", "work wealth", "good", "King, ruler or commander, and wealthy."], ["Dhana", "wealth character", "mixed", "Very wealthy, dutiful and resolute, but without sympathy."], ["Vikrama", "work health", "mixed", "A ruler and rich, in the company of brave men, but sickly."],
  ["Sukha", "wealth character", "good", "Charitable and wealthy."], ["Putra", "character fame", "good", "Deeply religious and famous."], ["Shatru", "wealth character", "hard", "Greedy and rather poor."],
  ["Kalatra", "marriage fame", "good", "Sought after by women, and influential."], ["Randhra", "wealth marriage", "hard", "Poor and ruled by the wife."], ["Bhagya", "fortune character", "good", "Religious, well off, strong and good."],
  ["Karma", "work character", "good", "Respected and virtuous."], ["Labha", "gains marriage", "good", "Skilful, with the company of lovely women."], ["Vraya", "character fame", "good", "Honoured, liberal and respected."]] as [string, string, Tone, string][])
  .forEach(([name, topics, tone, says], i) => R(String(32 + i), `${name} Malika`, topics, tone, says, (k) => same(housesOf(k), run(i + 1, 7)) && [...SEVEN, `One planet in each of the seven houses from the ${ORDINAL[i + 1]}`]));
R("44", "Shankha", "character family longevity", "good", "Fond of pleasure, humane, blessed with spouse, children and land; righteous, learned and long-lived.", (k) => k.lord(5) !== k.lord(6) && angles(k, k.lord(5), k.lord(6)) && k.able(k.lord(1)) && "5L 6L 1L");
R("45", "Bheri", "longevity wealth family", "good", "Long-lived and free of disease, a ruler with many sources of income, happy in family, generous and devout.", (k) => { const l = k.lord(1); return angles(k, "Ve", "Ju") && angles(k, "Ve", l) && angles(k, "Ju", l) && k.able(k.lord(9)) && "Ve 1L Ju 9L"; });
R("46", "Mridanga", "fame", "good", "Respected by rulers, famous, attractive and influential.", (k) => { const g = SEVEN.filter((x) => k.exalted(x) && ((n) => angleOrTrine(k, n) && (k.strong(n) || k.befriended(n)))(navLord(k, x))); return g.length > 0 && k.able(k.lord(1)) && each(g) + " " + each(g, "N") + " 1L"; });
// Raman adds the planet's own sign; the verse behind it (Jataka Parijata 7.156) has angle, trine or exaltation, which is kept.
const twiceHost = (k: Kit) => k.host(k.lord(1));
R("47a", "Parijata", "fortune fame", "good", "Happy in middle and later life, honoured by rulers, fond of battle, rich in animals, true to custom and generous.", (k) => { const g = k.host(twiceHost(k)); return (angleOrTrine(k, g) || k.exalted(g)) && ["1L", `Its host, ${k.name(twiceHost(k))}, stands in a sign of ${k.name(g)}`, g]; });
R("47b", "Parijata", "fortune fame", "good", "Happy in middle and later life, honoured by rulers, fond of battle, rich in animals, true to custom and generous.", (k) => { const g = navLord(k, twiceHost(k)); return (angleOrTrine(k, g) || k.exalted(g)) && ["1L", `Its host, ${k.name(twiceHost(k))}, holds a navamsa of ${k.name(g)}`, g]; });
R("48", "Gaja", "wealth fortune", "good", "Owns cattle, elephants and horses; happy and rich through life.", (k) => k.h(k.lord(7)) === 11 && k.h("Mo") === 11 && k.lord(7) !== "Mo" && k.sees(k.lord(11), k.lord(7)) && "7L Mo 11L>7L");
R("49", "Kalanidhi", "wealth fame health", "good", "Passionate and good-natured, revered by rulers, with vehicles and every mark of rank, free from disease.", (k) => [2, 5].includes(k.h("Ju")) && ((k.touch("Me", "Ju") && k.touch("Ve", "Ju")) || ["Me", "Ve"].includes(k.host("Ju"))) && ["Ju", k.touch("Me", "Ju") && "Me&Ju", k.touch("Ve", "Ju") && "Ve&Ju"]);
R("50", "Amshavatara", "fame learning character", "good", "An unsullied name, many-sided learning, passions under control, authority in philosophy, a ruler's standing.", (k) => k.kendra("Ve") && k.kendra("Ju") && k.mode("As") === 0 && k.exalted("Sa") && k.kendra("Sa") && "As Ve Ju Sa");
const TRI = "An eminent scholar of the Vedas, truthful and pleasing in speech, with every comfort; defeats enemies and helps others.";
R("51a", "Hari", "learning character rivals", "good", TRI, (k) => { const l = k.lord(2), a = k.in(8, l), b = k.in(12, l); return a.length > 0 && b.length > 0 && [...a, ...b].every((g) => k.soft(g)) && ["2L", ...a, ...b, "Only gentle planets hold the 8th and 12th from the second lord"]; });
R("51b", "Hara", "learning character rivals", "good", TRI, (k) => { const l = k.lord(7); return k.h("Ju", l) === 4 && k.h("Mo", l) === 9 && k.h("Me", l) === 8 && "7L Ju Mo Me"; });
R("51c", "Brahma", "learning character rivals", "good", TRI, (k) => { const l = k.lord(1); return k.h("Su", l) === 4 && k.h("Ve", l) === 10 && k.h("Ma", l) === 11 && "1L Su Ve Ma"; });
R("52", "Kusuma", "work family fame", "good", "A king or his equal, protector of kinsmen, founder or head of a town, with a clean name.", (k) => k.h("Ju") === 1 && k.h("Mo") === 7 && k.h("Su", "Mo") === 8 && "Ju Mo Su");
R("53", "Matsya", "character learning", "good", "Full of kindness, reads the times, strong in character, famous, religious and learned.", (k) => [1, 9, 4, 8].every((h) => k.in(h).length > 0 && k.in(h).every((g) => k.hard(g))) && k.in(5).some((g) => k.soft(g)) && k.in(5).some((g) => k.hard(g)) && "h1 h4 h5 h8 h9");
const navGood = (k: Kit, g: Graha) => k.navOwn(g) || k.navExalted(g) || k.friend(g, LORDS[k.nav(g)]) > 0;
R("54a", "Kurma", "fame character work", "good", "World-famous, lives like a prince, righteous, brave, happy and mild; a helper and leader of men.", (k) => GENTLE.every((g) => [5, 6, 7].includes(k.h(g)) && navGood(k, g)) && same(housesOf(k, GENTLE), [5, 6, 7]) && "Me Me@9 Ju Ju@9 Ve Ve@9");
R("54b", "Kurma", "fame character work", "good", "World-famous, lives like a prince, righteous, brave, happy and mild; a helper and leader of men.", (k) => GENTLE.every((g) => [1, 3, 11].includes(k.h(g)) && (k.strong(g) || k.befriended(g))) && same(housesOf(k, GENTLE), [1, 3, 11]) && "Me Ju Ve"); // older texts put hard planets here
R("55", "Devendra", "fame work longevity", "good", "Handsome and romantic, an unsullied name, builder of forts, commander of armies, long-lived.", (k) => k.mode("As") === 1 && k.exchange(k.lord(1), k.lord(11)) && k.exchange(k.lord(2), k.lord(10)) && "As 1L%11L 2L%10L");
R("56", "Makuta", "work character", "mixed", "A king or chief of forest people or hunters; powerful, a successful sportsman, evil-minded.", (k) => { const g = k.in(9, "Ju", k.softs); return k.h("Ju", k.lord(9)) === 9 && g.length > 0 && k.h("Sa") === 10 && "9L Ju " + each(g) + " Sa"; });
R("57", "Chandika", "work wealth longevity", "good", "Aggressive but charitable and wealthy; a minister or his equal, with a long, happy and famous life.", (k) => { const a = navLord(k, k.lord(6)), b = navLord(k, k.lord(9)); return k.joined(a, "Su") && k.joined(b, "Su") && k.mode("As") === 1 && k.sees(k.lord(6), "As") && "Su 6LN 9LN 6L>As"; });
R("58", "Jaya", "rivals fortune longevity", "good", "Happy, victorious over enemies, successful in every venture and long-lived.", (k) => k.fallen(k.lord(6)) && k.exalted(k.lord(10)) && deep(k, k.lord(10)) && "6L 10L");
R("59", "Vidyut", "wealth character work", "good", "Charitable and pleasure-loving, in charge of a treasury, a great king or his equal.", (k) => { const l = k.lord(11); return l !== "Ve" && k.exalted(l) && deep(k, l) && k.joined(l, "Ve") && k.kendra("Ve", k.lord(1)) && "11L Ve 1L"; });
R("60", "Gandharva", "learning fame", "good", "Unmatched in the fine arts, strong, pleasure-loving, well dressed and famous; lives to sixty-eight.", (k) => [3, 7, 11].includes(k.h(k.lord(10))) && k.lord(1) !== "Ju" && k.joined(k.lord(1), "Ju") && k.exalted("Su") && k.h("Mo") === 9 && "10L Ju&1L Su Mo");
R("61", "Shiva", "work wealth release", "good", "A great trader, conqueror and commander, with divine wisdom and a virtuous life.", (k) => k.h(k.lord(5)) === 9 && k.h(k.lord(9)) === 10 && k.h(k.lord(10)) === 5 && "5L 9L 10L");
R("62", "Vishnu", "fortune wealth longevity", "good", "An enjoyable life, fortunes from many countries, skilled in debate, devoted to Vishnu, praised by rulers, long-lived.", (k) => { const n = navLord(k, k.lord(9)); return k.h(k.lord(9)) === 2 && k.h(n) === 2 && k.h(k.lord(10)) === 2 && "9L 9LN 10L"; });
R("63", "Brahma", "learning longevity character", "good", "Rich food, the respect of priests and scholars, great learning, long life, always doing good.", (k) => k.kendra("Ju", k.lord(9)) && k.kendra("Ve", k.lord(11)) && (k.kendra("Me", k.lord(1)) || k.kendra("Me", k.lord(10))) && k.lord(9) !== "Ju" && k.lord(11) !== "Ve" && "9L Ju 11L Ve Me"); // a planet is always first from itself, which proves nothing
R("64", "Indra", "character fame", "good", "Very brave, lasting fame, king over kings, good pleasures; lives thirty-six years.", (k) => k.exchange(k.lord(5), k.lord(11)) && k.h("Mo") === 5 && "5L%11L Mo", "death");
R("65", "Ravi", "learning fame", "good", "Respected by rulers, versed in the sciences, famous after fifteen; passionate, simple in food, broad-chested.", (k) => k.h("Su") === 10 && k.lord(10) !== "Sa" && k.h(k.lord(10)) === 3 && k.h("Sa") === 3 && "Su 10L Sa");
R("66", "Garuda", "character rivals", "good", "Respected by the pious, polished in speech, feared by enemies, strong; danger from poison at thirty-four.", (k) => k.day && k.waxing && k.exalted(navLord(k, "Mo")) && ["MoN", "Born by day under a waxing Moon"]);
R("67", "Go", "family wealth work", "good", "Of a respected family, a king or his equal, wealthy and strong.", (k) => k.root("Ju") && k.joined("Ju", k.lord(2)) && k.exalted(k.lord(1)) && "Ju 2L 1L");
R("68", "Gola", "learning work longevity", "good", "Polite and learned, a magistrate or village head, long-lived, eats wholesome food.", (k) => k.light > 0.95 && ["Mo", "Ju", "Ve"].every((g) => k.h(g as Graha) === 9) && k.nav("Me") === k.nav("As") && "Mo Ju Ve Me@9 As@9");
R("69", "Trilochana", "wealth rivals longevity", "good", "Great wealth, a terror to enemies, very intelligent and long-lived.", (k) => [5, 9].includes(k.h("Mo", "Su")) && [5, 9].includes(k.h("Ma", "Su")) && !k.joined("Mo", "Ma") && "Su Mo Ma");
R("70", "Kulavardhana", "family wealth longevity", "good", "An unbroken line of descendants, wealth, health and long life.", (k) => FIVE.every((g) => [k.at(5), k.at(5, "Su"), k.at(5, "Mo")].includes(k.sign(g))) && ["Su", "Mo", ...FIVE, "Each of the five is fifth from the ascendant, the Sun or the Moon"]);

// ---- 71 to 102: the shapes of the sky. Every house named must hold a planet and no planet may stand outside them.
const SHAPES: [string, string, string, Tone, string, number[][]][] = [
  ["71", "Yupa", "character", "good", "Liberal, self-possessed and known for charity.", [run(1, 4)]],
  ["72", "Ishu", "work", "mixed", "Succeeds as head of a prison or place of confinement.", [run(4, 4)]],
  ["73", "Shakti", "character wealth", "hard", "Lazy, slothful, without riches and generally disliked.", [run(7, 4)]],
  ["74", "Danda", "family", "hard", "Without happiness from spouse and children.", [run(10, 4)]],
  ["75", "Nauka", "fame character", "mixed", "Happy now and then, famous, and miserly.", [run(1, 7)]],
  ["76", "Kuta", "character work", "hard", "Untruthful, and a keeper of prisoners.", [run(4, 7)]],
  ["77", "Chhatra", "fortune", "good", "A happy person.", [run(7, 7)]],
  ["78", "Chapa", "character fortune", "good", "Brave, and happy in the first and last parts of life.", [run(10, 7)]],
  ["79", "Ardha Chandra", "self fortune", "good", "Fair in feature and happy throughout life.", [2, 3, 5, 6, 8, 9, 11, 12].map((h) => run(h, 7))],
  ["80", "Chakra", "fame work", "good", "A king or his equal, obeyed and respected, earning and spending well.", [[1, 3, 5, 7, 9, 11]]],
  ["81", "Gada", "character wealth", "good", "Very religious and wealthy.", [[1, 4], [4, 7], [7, 10], [1, 10]]],
  ["82", "Shakata", "wealth family", "hard", "Poor, and unhappy at home.", [[1, 7]]],
  ["83", "Vihaga", "travel character", "hard", "A wanderer, quarrelsome and mean.", [[4, 10]]],
  ["86", "Shringataka", "fortune", "good", "Happy in later life.", [[1, 5, 9]]],
  ["87", "Hala", "work", "mixed", "Lives by farming.", [[2, 6, 10], [3, 7, 11], [4, 8, 12]]],
  ["88", "Kamala", "fame character", "good", "Not very rich, but of high prestige, wide fame and countless virtues.", [[1, 4, 7, 10]]],
  ["89", "Vapi", "wealth", "mixed", "A hoarder of money.", [[2, 5, 8, 11], [3, 6, 9, 12]]],
  ["90", "Samudra", "work", "good", "A ruler, or one who lives like a ruler, free from care.", [[2, 4, 6, 8, 10, 12]]],
];
const shaped = (k: Kit) => SHAPES.some((s) => s[5].some((h) => same(housesOf(k), h)));
for (const [n, name, topics, tone, says, sets] of SHAPES) R(n, name, topics, tone, says, (k) => sets.some((h) => same(housesOf(k), h)) && [...SEVEN, spread(k)], name === "Kuta" ? "conduct" : undefined);
// Strictly these two cannot happen (Mercury and Venus keep near the Sun, as Varahamihira himself says): read here as gentle planets alone on one axis and hard planets alone on the other.
const axis = (k: Kit, h: number[], ok: (g: Graha) => boolean) => h.every((x) => { const g = k.in(x, "As", SEVEN); return g.length > 0 && g.every(ok); });
R("84", "Vajra", "self fortune", "good", "Happy and handsome.", (k) => axis(k, [1, 7], (g) => k.soft(g)) && axis(k, [4, 10], (g) => k.hard(g)) && "h1 h7 h4 h10");
R("85", "Yava", "fortune", "good", "Happy in the middle of life.", (k) => axis(k, [1, 7], (g) => k.hard(g)) && axis(k, [4, 10], (g) => k.soft(g)) && "h1 h7 h4 h10");
// The count of signs speaks only where no shape above and none of 98 to 100 does.
const oneMode = (k: Kit) => [0, 1, 2].find((m) => SEVEN.every((g) => k.mode(g) === m));
([["91", "Vallaki", 7, "learning fame", "good", "Many friends, fond of music and the arts, learned, happy and famous."], ["92", "Damini", 6, "character", "good", "Very charitable, always helping others, a protector of cattle."],
  ["93", "Pasha", 5, "wealth family", "good", "Gains wealth by right means and is always among friends, servants and relatives."], ["94", "Kedara", 4, "work character", "good", "Lives by farming and is of great help to others."],
  ["95", "Shula", 3, "wealth character", "hard", "Without wealth, brave and cruel, scarred from battle."], ["96", "Yuga", 2, "wealth character", "hard", "Poor, cast out by society, a heretic and a drunkard."],
  ["97", "Gola", 1, "wealth learning", "hard", "Poor, unkempt, unknown, ignorant and lazy."]] as [string, string, number, string, Tone, string][])
  .forEach(([n, name, count, topics, tone, says]) => R(n, name, topics, tone, says, (k) => new Set(SEVEN.map((g) => k.sign(g))).size === count && !shaped(k) && oneMode(k) === undefined && [...SEVEN, `The seven planets hold ${count} ${count === 1 ? "sign" : "signs"}`], n === "96" ? "conduct" : undefined));
([["98", "Rajju", "travel wealth", "mixed", "Fond of travel, handsome, seeks wealth abroad; somewhat cruel and envious.", "movable"], ["99", "Musala", "character wealth", "good", "Self-respecting, wealthy, learned and steady, busy with many works, famous and proud.", "fixed"],
  ["100", "Nala", "self", "mixed", "Irregular in build, shrewd, and often thwarted.", "dual"]] as [string, string, string, Tone, string, string][])
  .forEach(([n, name, topics, tone, says, word], i) => R(n, name, topics, tone, says, (k) => oneMode(k) === i && [...SEVEN, `All seven planets are in ${word} signs`]));
R("101", "Mala", "wealth", "good", "Lives in comfort, with conveyances and many enjoyments.", (k) => GENTLE.every((g) => k.kendra(g)) && !FIERCE.some((g) => k.kendra(g)) && "Me Ju Ve");
R("102", "Sarpa", "fortune character", "hard", "Miserable in many ways, cruel and dull.", (k) => FIERCE.every((g) => k.kendra(g)) && !GENTLE.some((g) => k.kendra(g)) && "Su Ma Sa");

R("103", "Duryoga", "work character travel", "hard", "Gets no fruit from own labour, looked down on, selfish and given to deceiving others; lives away from home.", (k) => k.dusthana(k.lord(10)) && "10L");
R("104", "Daridra", "wealth health", "hard", "Heavy debts and poverty, trouble with the ears, mean, drawn into wrongdoing.", (k) => k.dusthana(k.lord(11)) && "11L");
R("105", "Harsha", "fortune rivals health", "good", "Fortunate, happy, unbeaten, strong, wealthy and famous; shrinks from wrong.", (k) => k.dusthana(k.lord(6)) && "6L");
R("106", "Sarala", "longevity learning rivals", "good", "Long-lived, fearless, learned, feared by enemies, celebrated and prosperous.", (k) => k.dusthana(k.lord(8)) && "8L");
R("107", "Vimala", "character wealth", "good", "Frugal, happy, independent and of noble qualities.", (k) => k.dusthana(k.lord(12)) && "12L");
R("108", "Sharira Saukhya", "longevity wealth", "good", "Long life, wealth and favours from those in power.", (k) => { const g = [...new Set([k.lord(1), "Ju" as Graha, "Ve" as Graha])].filter((x) => k.kendra(x)); return g.length > 0 && g.map((x) => (x === k.lord(1) ? "1L" : x)); });
R("109", "Deha Pushti", "health wealth", "good", "Happy, well developed in body, rich, and enjoys life.", (k) => { const g = k.seenBy(k.lord(1), k.softs); return k.mode(k.lord(1)) === 0 && g.length > 0 && "1L " + each(g, ">1L"); });
R("110", "Deha Kashta", "health", "hard", "Without bodily comfort.", (k) => { const l = k.lord(1), g = k.with(l, k.hards); return (g.length > 0 || k.h(l) === 8) && !k.seenBy(l, k.softs).length && "1L " + each(g); }, "illness"); // a gentle planet's look undoes it
R("111a", "Roga Grasta", "health", "hard", "A weak constitution; often ill.", (k) => k.h(k.lord(1)) === 1 && [6, 8, 12].some((h) => k.lord(h) !== k.lord(1) && k.h(k.lord(h)) === 1) && "1L h1", "illness");
R("111b", "Roga Grasta", "health", "hard", "A weak constitution; often ill.", (k) => k.unable(k.lord(1)) && angleOrTrine(k, k.lord(1)) && "1L", "illness");
const DRY = [0, 1, 2, 4, 5, 8], WET = [3, 6, 7, 9, 10, 11]; // as Raman sorts the signs
R("112a", "Krishanga", "health self", "hard", "A lean or wasted body with bodily pains.", (k) => DRY.includes(k.sign(k.lord(1))) && ["1L", "That is a dry sign"]);
R("112b", "Krishanga", "health self", "hard", "A lean or wasted body with bodily pains.", (k) => FIERCE.includes(k.host(k.lord(1))) && ["1L", "That sign belongs to a dry planet"]);
R("113", "Krishanga", "health self", "hard", "A lean or wasted body with bodily pains.", (k) => FIERCE.includes(navLord(k, "As")) && k.in(1, "As", k.hards).length > 0 && "As@9 h1");
R("114", "Deha Sthaulya", "self health", "mixed", "A stout body.", (k) => WET.includes(k.sign(k.lord(1))) && WET.includes(k.sign(navLord(k, k.lord(1)))) && ["1L", "1LN", "Both signs are watery"]);
R("115", "Deha Sthaulya", "self health", "mixed", "A stout body.", (k) => (k.h("Ju") === 1 || (k.sees("Ju", "As") && WET.includes(k.sign("Ju")))) && "Ju&As");
R("116", "Deha Sthaulya", "self health", "mixed", "A stout body.", (k) => { const g = k.in(1, "As", k.softs), wet = WET.includes(k.sign("As")) && g.length > 0; return (wet || ["Mo", "Ve"].includes(k.lord(1))) && ["As", ...(wet ? g : []), !wet && `Its lord, ${k.name(k.lord(1))}, is a watery planet`]; });
R("117", "Sada Sanchara", "travel", "mixed", "Almost always on the move.", (k) => { const l = k.lord(1); return (k.mode(l) === 0 || k.mode(k.host(l)) === 0) && ["1L", k.mode(l) !== 0 && k.host(l)]; });
const RICH = "Gains much wealth.";
const dhana5 = (n: string, lord: Graha, inFifth: Graha, eleventh: Graha[]) => R(n, "Dhana", "wealth", "good", RICH, (k) => k.lord(5) === lord && k.h(inFifth) === 5 && eleventh.every((g) => k.h(g) === 11) && ["As", inFifth, ...eleventh]);
dhana5("118", "Ve", "Ve", ["Sa"]); dhana5("119", "Me", "Me", ["Mo", "Ma"]); dhana5("120", "Sa", "Sa", ["Me", "Ma"]); dhana5("121", "Su", "Su", ["Ju", "Mo"]); dhana5("122", "Ju", "Ju", ["Ma", "Mo"]);
const dhana1 = (n: string, g: Graha, others: Graha[]) => R(n, "Dhana", "wealth", "good", "Gains immense wealth.", (k) => k.h(g) === 1 && k.own(g) && others.every((x) => k.touch(x, g)) && g + " " + each(others, "&" + g));
dhana1("123", "Su", ["Ma", "Ju"]); dhana1("124", "Mo", ["Ju", "Ma"]); dhana1("125", "Ma", ["Mo", "Ve", "Sa"]); dhana1("126", "Me", ["Sa", "Ve"]); dhana1("127", "Ju", ["Me", "Ma"]); dhana1("128", "Ve", ["Sa", "Me"]);
R("129", "Bahudravyarjana", "wealth gains", "good", "Earns a great deal and builds a large fortune.", (k) => k.h(k.lord(1)) === 2 && k.h(k.lord(2)) === 11 && k.h(k.lord(11)) === 1 && "1L 2L 11L");
const OWN = "Earns money by own effort.";
R("130", "Swaveeryad Dhana", "wealth", "good", OWN, (k) => { const l = k.lord(1); return k.strongest(SEVEN) === l && k.kendra(l) && l !== "Ju" && k.joined(l, "Ju") && ranked(k, k.lord(2)) && ["1L", "Ju&1L", "2L", rankWord(k, k.lord(2))]; });
R("131", "Swaveeryad Dhana", "wealth", "good", OWN, (k) => { const g = k.host(navLord(k, k.lord(1))); return k.able(g) && g !== k.lord(2) && (angleOrTrine(k, g, k.lord(2)) || k.own(g) || k.exalted(g)) && ["1LN", `That is a sign of ${k.name(g)}`, g, "2L"]; });
R("132a", "Swaveeryad Dhana", "wealth", "good", OWN, (k) => angleOrTrine(k, k.lord(2), k.lord(1)) && k.lord(1) !== k.lord(2) && ["1L", "2L", `The second lord is house ${k.h(k.lord(2), k.lord(1))} from the first lord`]);
R("132b", "Swaveeryad Dhana", "wealth", "good", OWN, (k) => { const l = k.lord(2), g = k.with(l, SEVEN).filter((x) => k.exalted(x)); return k.soft(l) && (k.exalted(l) && deep(k, l) || g.length > 0) && "2L " + each(g); });
R("133", "Madhya Vayasi Dhana", "wealth", "good", "Gains money by own effort towards the middle of life.", (k) => { const l = k.lord(2), g = kind(k, l).filter((x) => k.sees(x, l)), timely = l === "Me" || (["Su", "Ju", "Ve"].includes(l) === k.day); return timely && k.joined(l, k.lord(1), k.lord(11)) && angleOrTrine(k, l) && g.length > 0 && ["2L", "1L", "11L", ...g.map((x) => x + ">2L"), `Born by ${k.day ? "day" : "night"}, when ${k.name(l)} is strong`]; });
R("134", "Antya Vayasi Dhana", "wealth", "good", "Gains money from many sources in the last part of life.", (k) => { const l = k.lord(2), h = k.host(l), g = k.with(l, GENTLE); return k.joined(l, k.lord(1)) && g.some((x) => x !== k.lord(1)) && k.h(h) === 1 && k.able(h) && ["2L", "1L", ...g, h]; });
R("135", "Balya Dhana", "wealth", "good", "Gains immense riches early in life.", (k) => { const l = k.lord(2); return l !== k.lord(10) && k.joined(l, k.lord(10)) && k.kendra(l) && k.sees(navLord(k, k.lord(1)), l) && "2L 10L 1LN>2L"; });
R("136", "Bhratru Mooladdhana", "wealth siblings", "good", "Gets money through brothers and relatives.", (k) => { const s = k.at(3), g = k.seenBy(s, k.softs); return k.h(k.lord(1)) === 3 && k.h(k.lord(2)) === 3 && g.length > 0 && "1L 2L " + each(g, ">h3"); });
R("137", "Bhratru Mooladdhana", "wealth siblings", "good", "Gets money through brothers and relatives.", (k) => { const l = k.lord(3), a = k.lord(1); return k.h(l) === 2 && k.h("Ju") === 2 && l !== "Ju" && (a === l || k.touch(a, l)) && ranked(k, a) && ["3L", "Ju", "1L", rankWord(k, a)]; });
R("138", "Matru Mooladdhana", "wealth mother", "good", "Earns with the help of the mother.", (k) => k.touch(k.lord(4), k.lord(2)) && "4L&2L");
R("139", "Putra Mooladdhana", "wealth children", "good", "Gets wealth through children.", (k) => { const l = k.lord(2), g = [...new Set([k.lord(5), "Ju" as Graha])].filter((x) => x !== l && k.joined(x, l)); return k.able(l) && g.length > 0 && ranked(k, k.lord(1)) && ["2L", ...g, rankWord(k, k.lord(1))]; });
R("140", "Shatru Mooladdhana", "wealth rivals", "good", "Earns money through enemies.", (k) => { const l = k.lord(2), a = k.lord(1), g = [...new Set([k.lord(6), "Ma" as Graha])].filter((x) => x !== l && k.joined(x, l)); return k.able(l) && g.length > 0 && k.able(a) && ranked(k, a) && ["2L", ...g, rankWord(k, a)]; });
R("141", "Kalatra Mooladdhana", "wealth marriage", "good", "Earns money through the spouse.", (k) => { const l = k.lord(2), ok = (x: Graha) => x === l || k.touch(x, l); return k.able(l) && !(k.lord(7) === l && l === "Ve") && ok(k.lord(7)) && ok("Ve") && k.able(k.lord(1)) && "2L 7L&2L Ve&2L 1L"; });
R("142", "Amarananta Dhana", "wealth", "good", "Enjoys wealth throughout life.", (k) => k.in(2, "As", SEVEN).length > 2 && k.able(k.lord(2)) && k.able("Ju") && "h2 2L Ju"); // "a number of planets": three or more; "the givers of wealth": the second lord and Jupiter
R("143", "Ayatna Dhana Labha", "wealth fortune", "good", "Earns wealth without much effort.", (k) => k.exchange(k.lord(1), k.lord(2)) && "1L%2L");
const POOR = "Dire poverty, want and misery.";
const maraka = (k: Kit, x: Graha) => [2, 7].filter((h) => k.lord(h) !== x && k.touch(k.lord(h), x)).map((h) => `${h}L&`);
const Poor = (n: string, when: Test) => R(n, "Daridra", "wealth", "hard", POOR, when, "loss");
Poor("144", (k) => k.exchange(k.lord(1), k.lord(12)) && [1, 12].some((h) => k.touch(k.lord(7), k.lord(h))) && ["1L%12L", ...[1, 12].filter((h) => k.touch(k.lord(7), k.lord(h))).map((h) => `7L&${h}L`)]);
Poor("145", (k) => { const g = [2, 7].filter((h) => k.sees(k.lord(h), "Mo")); return k.exchange(k.lord(1), k.lord(6)) && g.length > 0 && ["1L%6L", ...g.map((h) => `${h}L>Mo`)]; });
Poor("146", (k) => k.h("Ke") === 1 && k.h("Mo") === 1 && "Ke Mo");
Poor("147", (k) => { const l = k.lord(1), g = maraka(k, l); return k.h(l) === 8 && g.length > 0 && ["1L", ...g.map((x) => x + "1L")]; });
Poor("148", (k) => { const l = k.lord(1), g = maraka(k, l), m = k.with(l, k.hards); return k.dusthana(l) && m.length > 0 && g.length > 0 && ["1L", ...m, ...g.map((x) => x + "1L")]; });
Poor("149", (k) => { const l = k.lord(1), w = [6, 8, 12].filter((h) => k.lord(h) !== l && k.joined(l, k.lord(h))), s = k.seenBy(l, k.hards.filter((x) => !eclipse.includes(x))); return w.length > 0 && s.length > 0 && ["1L", ...w.map((h) => h + "L"), ...s.map((x) => x + ">1L")]; });
Poor("150", (k) => { const l = k.lord(5), w = [6, 8, 12].filter((h) => k.lord(h) !== l && k.joined(l, k.lord(h))); return w.length > 0 && !kind(k, l).length && ["5L", ...w.map((h) => h + "L"), "No gentle planet joins or looks at the fifth lord"]; });
Poor("151", (k) => { const l = k.lord(5), g = [2, 6, 7, 8, 12].filter((h) => k.lord(h) !== l && k.sees(k.lord(h), l)); return [6, 10].includes(k.h(l)) && g.length > 1 && ["5L", ...g.map((h) => `${h}L>5L`)]; }); // "by the lords": two or more of them
Poor("152", (k) => { const m = k.in(1, "As", FIERCE).filter((g) => ![9, 10].some((h) => k.lord(h) === g)).filter((g) => maraka(k, g).length > 0); return m.length > 0 && [...m, ...m.flatMap((g) => maraka(k, g).map((x) => x + g))]; });
Poor("153", (k) => { const a = k.lord(1), b = navLord(k, "As"), ok = (x: Graha) => k.dusthana(x) && maraka(k, x).length > 0; return ok(a) && ok(b) && ["1L", "As@9", b, ...maraka(k, a).map((x) => x + "1L"), ...maraka(k, b).map((x) => x + b)]; });
const SPEAKS = "An eloquent and skilled speaker.";
R("154a", "Yukti Samanvita Vagmi", "learning mind", "good", SPEAKS, (k) => { const l = k.lord(2), g = k.with(l, k.softs); return g.length > 0 && angleOrTrine(k, l) && "2L " + each(g); });
R("154b", "Yukti Samanvita Vagmi", "learning mind", "good", SPEAKS, (k) => k.lord(2) !== "Ju" && k.exalted(k.lord(2)) && k.joined(k.lord(2), "Ju") && "2L Ju");
R("155", "Yukti Samanvita Vagmi", "learning mind", "good", SPEAKS, (k) => { const l = k.lord(2), g = (["Ju", "Ve"] as Graha[]).filter((x) => x !== l && ranks(k, x) >= 5); return k.kendra(l) && k.exalted(l) && deep(k, l) && ranks(k, l) >= 6 && g.length > 0 && ["2L", rankWord(k, l), ...g.map((x) => rankWord(k, x))]; });
R("156", "Parihasaka", "mind", "good", "A humorous and witty speaker.", (k) => { const g = navLord(k, "Su"); return k.h(g) === 2 && ranked(k, g) && ["SuN", rankWord(k, g)]; });
const roughCorners = (k: Kit) => k.hards.some((g) => [4, 7, 10].includes(k.h(g))) && k.hards.some((g) => [5, 9].includes(k.h(g)));
const inCorners = (k: Kit) => `Hard planets in angles and trines: ${list(k, k.hards.filter((g) => [4, 5, 7, 9, 10].includes(k.h(g))))}`;
R("157a", "Asatyavadi", "character", "hard", "Does not tell the truth.", (k) => ["Sa", "Ma"].includes(k.host(k.lord(2))) && roughCorners(k) && ["2L", inCorners(k)], "conduct");
R("157b", "Asatyavadi", "character", "hard", "Does not tell the truth.", (k) => { const n = navLord(k, k.lord(2)); return (["Sa", "Ma"] as Graha[]).includes(n) && roughCorners(k) && ["2L@9", inCorners(k)]; }, "conduct");
R("158a", "Jada", "mind", "hard", "Nervous before an assembly.", (k) => { const l = k.lord(2), g = k.with(l, k.hards); return k.h(l) === 10 && g.length > 0 && "2L " + each(g); });
R("158b", "Jada", "mind", "hard", "Nervous before an assembly.", (k) => k.h("Su") === 2 && gul(k) === 2 && "Su Gu");
R("159", "Bhaskara", "wealth learning character", "good", "Wealthy, valiant, of fine bearing, learned in the sciences, astrology and music.", (k) => k.h("Me", "Su") === 2 && k.h("Mo", "Me") === 11 && [5, 9].includes(k.h("Ju", "Mo")) && "Su Me Mo Ju");
R("160", "Marut", "wealth learning character", "good", "A good talker, large-hearted, rich and learned, successful in business, a king's equal, with a large belly.", (k) => [5, 9].includes(k.h("Ju", "Ve")) && k.h("Mo", "Ju") === 5 && k.kendra("Su", "Mo") && "Ve Ju Mo Su");
R("161", "Saraswati", "learning fame family", "good", "A poet, famous, learned in every science, skilled and rich, praised by all, with a good spouse and children.", (k) => GENTLE.every((g) => [1, 2, 4, 5, 7, 9, 10].includes(k.h(g))) && (k.strong("Ju") || k.befriended("Ju")) && "Ju Ve Me");
R("162", "Budha", "fame learning rivals", "good", "Kingly comforts, power and fame, learned in the sciences, intelligent and without enemies.", (k) => k.h("Ju") === 1 && k.kendra("Mo") && k.h("Ra", "Mo") === 2 && k.h("Su", "Ra") === 3 && k.h("Ma", "Ra") === 3 && "Ju Mo Ra Su Ma");
R("163", "Mooka", "health", "hard", "Loses the power of speech.", (k) => k.lord(2) !== "Ju" && k.h(k.lord(2)) === 8 && k.h("Ju") === 8 && !k.own("Ju") && !k.exalted("Ju") && "2L Ju", "illness");
R("164a", "Netra Nasha", "health", "hard", "Loses eyesight through the anger of rulers.", (k) => [10, 6, 2].every((h) => k.h(k.lord(h)) === 1) && "10L 6L 2L", "illness");
R("164b", "Netra Nasha", "health", "hard", "Loses eyesight through the anger of rulers.", (k) => [10, 6].every((h) => k.navFallen(k.lord(h))) && "10L@9 6L@9", "illness");
R("165a", "Andha", "health", "hard", "Poor sight at night.", (k) => k.h("Me") === 2 && k.h("Mo") === 2 && "Me Mo", "illness");
R("165b", "Andha", "health", "hard", "Blind from birth.", (k) => k.h(k.lord(1)) === 2 && k.h(k.lord(2)) === 2 && k.h("Su") === 2 && "1L 2L Su", "illness");
R("166a", "Sumukha", "self", "good", "An attractive, smiling face.", (k) => { const l = k.lord(2), g = k.seenBy(l, k.softs); return k.kendra(l) && g.length > 0 && "2L " + each(g, ">2L"); });
R("166b", "Sumukha", "self", "good", "An attractive, smiling face.", (k) => { const g = k.in(2, "As", k.softs); return g.length > 0 && each(g); });
R("167", "Sumukha", "self", "good", "An attractive, smiling face.", (k) => { const l = k.lord(2), h = k.host(l); return k.kendra(l) && (k.strong(l) || k.befriended(l)) && ranks(k, h) >= 4 && ["2L", rankWord(k, h)]; });
R("168", "Durmukha", "self character", "hard", "A face that repels; quick to anger.", (k) => { const l = k.lord(2), m = k.in(2, "As", k.hards), w = k.with(l, k.hards); return m.length > 0 && (w.length > 0 || k.fallen(l)) && "h2 2L " + each(w); });
R("169a", "Durmukha", "self character", "hard", "A face that repels; quick to anger.", (k) => k.hard(k.lord(2)) && k.more.gulika === k.sign(k.lord(2)) && "2L Gu");
R("169b", "Durmukha", "self character", "hard", "A face that repels; quick to anger.", (k) => { const l = k.lord(2), w = k.with(l, k.hards); return k.hard(l) && (k.navFallen(l) || k.friend(l, navLord(k, l)) < 0) && w.length > 0 && "2L 2L@9 " + each(w); });
R("170", "Bhojana Saukhya", "wealth home", "good", "Becomes rich and always has good food.", (k) => { const l = k.lord(2), g = (["Ju", "Ve"] as Graha[]).filter((x) => x !== l && k.sees(x, l)); return k.able(l) && ranked(k, l) && g.length > 0 && ["2L", rankWord(k, l), ...g.map((x) => x + ">2L")]; });
R("171", "Annadana", "character", "good", "Hospitable, and feeds many people.", (k) => { const l = k.lord(2), g = (["Ju", "Me"] as Graha[]).filter((x) => x !== l); return ranked(k, l) && g.every((x) => k.touch(x, l)) && ["2L", rankWord(k, l), ...g.map((x) => x + "&2L")]; });
R("172", "Parannabhojana", "wealth home", "hard", "Lives on food given by others, or as a dependant.", (k) => { const l = k.lord(2), g = k.seenBy(l).filter((x) => k.fallen(x)); return (k.navFallen(l) || k.friend(l, navLord(k, l)) < 0) && g.length > 0 && "2L@9 " + each(g, ">2L"); });
R("173", "Shraddhanna Bhukta", "home", "hard", "Eats food prepared for funeral rites.", (k) => { const l = k.lord(2); return (l === "Sa" || k.joined(l, "Sa") || (k.fallen("Sa") && k.sees("Sa", k.at(2)))) && ["2L", l !== "Sa" && "Sa"]; });
R("174", "Sarpaganda", "health", "hard", "Bitten by a snake.", (k) => k.h("Ra") === 2 && gul(k) === 2 && "Ra Gu", "illness");
R("175", "Vak Chalana", "health", "hard", "Stammers.", (k) => { const l = k.lord(2); return k.hard(l) && DARK_SIGNS.includes(k.nav(l)) && !kind(k, k.at(2)).length && ["2L", "2L@9", "No gentle planet joins or looks at the second house"]; }, "illness");
R("176", "Visha Prayoga", "health rivals", "hard", "Is poisoned by others.", (k) => { const s = k.at(2), a = k.in(2, "As", k.hards), b = k.seenBy(s, k.hards.filter((g) => !eclipse.includes(g))), l = k.lord(2), c = k.seenBy(l, k.hards.filter((g) => !eclipse.includes(g))); return a.length > 0 && b.length > 0 && DARK_SIGNS.includes(k.nav(l)) && c.length > 0 && ["h2", ...b.map((g) => g + ">h2"), "2L@9", ...c.map((g) => g + ">2L")]; }, "death");
R("177", "Bhratru Vriddhi", "siblings", "good", "Happy in brothers and sisters, who prosper greatly.", (k) => { const g = [...new Set([k.lord(3), "Ma" as Graha])].filter((x) => k.able(x) && kind(k, x).length > 0), s = k.able(k.lord(3)) ? kind(k, k.at(3)) : []; return (g.length > 0 || s.length > 0) && [...g.flatMap((x) => [x, ...kind(k, x).map((y) => `${y}&${x}`)]), ...(s.length ? ["3L", ...s.map((x) => x + "&h3")] : [])]; });
R("178", "Sodara Nasha", "siblings", "hard", "Loses almost all brothers and sisters.", (k) => { const s = k.seenBy("Ma", k.hards.filter((g) => !eclipse.includes(g))); return [3, 5, 7, 8].includes(k.h("Ma")) && [3, 5, 7, 8].includes(k.h(k.lord(3))) && s.length > 0 && "Ma 3L " + each(s, ">Ma"); }, "death");
R("179", "Eka Bhagini", "siblings", "mixed", "Has one sister only.", (k) => k.h("Me") === 3 && k.lord(3) !== "Mo" && k.joined(k.lord(3), "Mo") && k.joined("Ma", "Sa") && "Me 3L Mo Ma Sa");
R("180", "Dwadasha Sahodara", "siblings", "good", "The third of twelve brothers and sisters.", (k) => k.kendra(k.lord(3)) && k.exalted("Ma") && k.joined("Ma", "Ju") && k.trikona("Ma", k.lord(3)) && k.lord(3) !== "Ma" && "3L Ma Ju");
R("181", "Sapta Sankhya Sahodara", "siblings", "good", "Has seven brothers.", (k) => k.lord(12) !== "Ma" && k.joined(k.lord(12), "Ma") && k.h("Mo") === 3 && k.h("Ju") === 3 && !k.touch("Ve", "Mo") && "12L Ma Mo Ju");
R("182", "Parakrama", "character", "good", "Much courage.", (k) => { const l = k.lord(3), g = kind(k, l); return KIND_SIGNS.includes(k.nav(l)) && g.length > 0 && KIND_SIGNS.includes(k.sign("Ma")) && "3L@9 Ma " + each(g, "&3L"); });
R("183", "Yuddha Praveena", "work character", "good", "An able strategist, expert in war.", (k) => { const a = navLord(k, k.lord(3)), b = navLord(k, a); return ranked(k, b) && ["3LN", "3LNN", rankWord(k, b)]; });
R("184", "Yuddhat Poorva Dridha Chitta", "character", "mixed", "Brave only until the battle begins.", (k) => { const l = k.lord(3), g = k.with(l, k.hards); return k.exalted(l) && g.length > 0 && (k.mode(l) === 0 || k.nav(l) % 3 === 0) && "3L 3L@9 " + each(g); });
R("185", "Yuddhat Paschad Dridha", "character", "mixed", "Finds courage once the battle has begun.", (k) => { const l = k.lord(3); return k.mode(l) === 1 && k.nav(l) % 3 === 1 && cruel60(k, l) && k.fallen(k.host(l)) && ["3L", "3L@9", part60(k, l), k.host(l)]; });
R("186", "Satkathadi Shravana", "learning", "good", "Loves good books and religious talk.", (k) => { const l = k.lord(3), g = k.seenBy(k.at(3), k.softs); return KIND_SIGNS.includes(k.at(3)) && g.length > 0 && KIND_SIGNS.includes(k.nav(l)) && "3L@9 " + each(g, ">h3"); });
R("187", "Uttama Griha", "home", "good", "Owns good houses.", (k) => { const l = k.lord(4), g = k.with(l, k.softs); return g.length > 0 && angleOrTrine(k, l) && "4L " + each(g); });
R("188", "Vichitra Saudha Prakara", "home", "good", "Acquires mansions past counting.", (k) => k.lord(4) !== k.lord(10) && k.joined(k.lord(4), k.lord(10), "Sa", "Ma") && "4L 10L Sa Ma");
R("189", "Ayatna Griha Prapta", "home", "good", "Comes into substantial property with hardly any effort.", (k) => { const a = k.lord(1), b = k.lord(7), g = k.seenBy(a, k.softs); return [1, 4].includes(k.h(a)) && k.joined(a, b) && g.length > 0 && "1L 7L " + each(g, ">1L"); });
R("190", "Ayatna Griha Prapta", "home", "good", "Comes into substantial property with hardly any effort.", (k) => k.kendra(k.lord(9)) && k.strong(k.lord(4)) && "9L 4L");
R("191", "Griha Nasha", "home", "hard", "Loses house and property.", (k) => { const l = k.lord(4), g = k.seenBy(l, k.hards.filter((x) => !eclipse.includes(x))); return k.h(l) === 12 && g.length > 0 && "4L " + each(g, ">4L"); }, "loss");
R("192", "Griha Nasha", "home", "hard", "Loses house and property.", (k) => k.h(navLord(k, k.lord(4))) === 12 && "4LN", "loss");
R("193", "Bandhu Pujya", "family", "good", "Respected by relatives and friends.", (k) => { const l = k.lord(4), g = k.seenBy(l, k.softs); return k.soft(l) && g.length > 0 && k.h("Me") === 1 && "4L " + each(g, ">4L") + " Me"; });
R("194", "Bandhu Pujya", "family", "good", "Loved by relatives.", (k) => (k.touch("Ju", k.at(4)) || k.touch("Ju", k.lord(4))) && [k.touch("Ju", k.at(4)) && "Ju&h4", k.touch("Ju", k.lord(4)) && "Ju&4L"]);
R("195", "Bandhubhis Tyakta", "family", "hard", "Deserted by relatives.", (k) => { const l = k.lord(4), g = k.with(l, k.hards); return g.length > 0 && cruel60(k, l) && (k.inFoeSign(l) || k.fallen(l)) && ["4L", ...g, part60(k, l)]; }); // all three afflictions together, as his remarks take it
R("196", "Matru Dirghayu", "mother", "good", "The mother lives long.", (k) => { const g = k.in(4, "As", k.softs); return g.length > 0 && k.exalted(k.lord(4)) && k.able("Mo") && "4L Mo " + each(g); }, "death");
R("197", "Matru Dirghayu", "mother", "good", "The mother lives long.", (k) => { const n = navLord(k, k.lord(4)); return k.able(n) && k.kendra(n) && k.kendra(n, "Mo") && n !== "Mo" && "4LN Mo"; }, "death");
R("198", "Matru Nasha", "mother", "hard", "The mother dies very early.", (k) => (k.hemmed("Mo") || harsh(k, "Mo").length > 0) && !kind(k, "Mo").length && ["Mo", ...harsh(k, "Mo").map((g) => g + "&Mo"), k.hemmed("Mo") && "The Moon is hemmed in by hard planets", "No gentle planet joins or looks at her"], "death"); // a gentle look or company undoes it, as his remarks say
R("199", "Matru Nasha", "mother", "hard", "The mother dies very early.", (k) => k.dusthana(navLord(k, navLord(k, k.lord(4)))) && "4LN 4LNN", "death");
R("200", "Matru Gami", "character", "hard", "Sins with the mother or one who stands as a mother.", (k) => { const g = (["Mo", "Ve"] as Graha[]).filter((x) => k.kendra(x) && harsh(k, x).length > 0), m = k.in(4, "As", k.hards); return g.length > 0 && m.length > 0 && [...g.flatMap((x) => harsh(k, x).map((y) => `${y}&${x}`)), "h4"]; }, "conduct");
R("201", "Sahodari Sangama", "character", "hard", "Sins with own sisters.", (k) => { const l = k.lord(7), a = harsh(k, "Ve").filter((x) => x !== l), c = cruel60(k, l) && cruel60(k, "Ve"); return l !== "Ve" && k.h(l) === 4 && k.h("Ve") === 4 && (a.length > 0 || c) && ["7L", "Ve", ...a.map((x) => x + "&Ve"), c && part60(k, "Ve")]; }, "conduct");
R("202", "Kapata", "character", "hard", "A hypocrite.", (k) => { const l = k.lord(4), m = k.in(4, "As", k.hards), a = harsh(k, l); return m.length > 0 && (a.length > 0 || k.hemmed(l)) && ["h4", "4L", ...a.map((x) => x + "&4L")]; }, "conduct");
R("203", "Kapata", "character", "hard", "A hypocrite.", (k) => { const l = k.lord(10), s = k.seenBy(l, k.hards.filter((x) => !eclipse.includes(x))); return ["Sa", "Ma", "Ra"].every((g) => k.h(g as Graha) === 4) && k.h(l) === 4 && k.hard(l) && s.length > 0 && ["h4", "10L", ...s.map((x) => x + ">10L")]; }, "conduct");
R("204", "Kapata", "character", "hard", "A hypocrite.", (k) => { const l = k.lord(4), s = k.seenBy(l, k.hards.filter((x) => !eclipse.includes(x))); return l !== "Sa" && k.joined(l, "Sa", "Ra") && k.more.gulika === k.sign(l) && s.length > 0 && ["4L", "Sa", "Ra", "Gu", ...s.map((x) => x + ">4L")]; }, "conduct");
R("205a", "Nishkapata", "character", "good", "Pure of heart; hates secrecy and pretence.", (k) => { const g = k.in(4).filter((x) => k.soft(x) || k.strong(x) || k.befriended(x)); return g.length > 0 && each(g); });
R("205b", "Nishkapata", "character", "good", "Pure of heart; hates secrecy and pretence.", (k) => KIND_SIGNS.includes(k.at(4)) && !k.in(4).length && !harsh(k, k.at(4)).length && ["h4", `${k.signName(k.at(4))} is a gentle sign and no hard planet looks at it`]); // a gentle sign alone would take in most births, so it is taken where nothing spoils it
R("206", "Nishkapata", "character", "good", "Pure of heart; hates secrecy and pretence.", (k) => { const l = k.lord(1), g = kind(k, l), r = ranks(k, l); return k.h(l) === 4 && (g.length > 0 || r === 3 || r === 6) && ["1L", ...g.map((x) => x + "&1L"), (r === 3 || r === 6) && rankWord(k, l)]; });
R("207", "Matru Shatrutva", "mother", "hard", "Hates the mother.", (k) => { const g = harsh(k, "Me"); return k.lord(1) === "Me" && k.lord(4) === "Me" && g.length > 0 && "As " + each(g, "&Me"); });
R("208", "Matru Sneha", "mother", "good", "Affection between mother and child.", (k) => { const a = k.lord(1), b = k.lord(4); return (a === b || (k.bond(a, b) > 0 && k.bond(b, a) > 0)) && ["1L", "4L", a === b ? "One planet rules both houses" : "They are friends of each other"]; });
R("209", "Vahana", "home wealth", "good", "Material comforts and conveyances.", (k) => [4, 9, 11].includes(k.h(k.lord(1))) && "1L");
R("210", "Vahana", "home wealth", "good", "Material comforts and conveyances.", (k) => k.exalted(k.lord(4)) && angleOrTrine(k, k.host(k.lord(4))) && ["4L", k.host(k.lord(4))]);
const NOSON = "No children.", DIES = "Children die, through";
R("211", "Anapatya", "children", "hard", NOSON, (k) => { const g = [...new Set([k.lord(1), k.lord(7), k.lord(5), "Ju" as Graha])]; return g.every((x) => k.unable(x)) && ["1L", "5L", "7L", "Ju"]; }, "loss");
R("212", "Sarpa Shapa", "children", "hard", DIES + " the curse of serpents.", (k) => k.h("Ra") === 5 && (k.lord(5) === "Ma" || k.sees("Ma", "Ra")) && ["Ra", k.sees("Ma", "Ra") && "Ma>Ra", k.lord(5) === "Ma" && "5L"], "death");
R("213", "Sarpa Shapa", "children", "hard", DIES + " the curse of serpents.", (k) => k.joined(k.lord(5), "Ra") && k.h("Sa") === 5 && k.touch("Mo", "Sa") && "5L Ra Mo&Sa", "death");
R("214", "Sarpa Shapa", "children", "hard", DIES + " the curse of serpents.", (k) => k.joined("Ju", "Ma") && k.h("Ra") === 1 && k.dusthana(k.lord(5)) && "Ju Ma Ra 5L", "death");
R("215", "Sarpa Shapa", "children", "hard", DIES + " the curse of serpents.", (k) => k.h("Ra") === 5 && k.lord(5) === "Ma" && k.touch("Me", "Ra") && "Ra Me&Ra", "death");
R("216", "Pitru Shapa Suta Kshaya", "children father", "hard", DIES + " the father's anger.", (k) => k.h("Su") === 5 && (k.fallen("Su") || [9, 10].includes(k.nav("Su")) || k.hemmed("Su")) && ["Su", "Su@9", k.hemmed("Su") && "The Sun is hemmed in by hard planets"], "death");
R("217", "Matru Shapa Suta Kshaya", "children mother", "hard", DIES + " the mother's curse.", (k) => k.h(k.lord(8)) === 5 && k.h(k.lord(5)) === 8 && k.h("Mo") === 6 && k.h(k.lord(4)) === 6 && "5L%8L Mo 4L", "death");
R("218", "Bhratru Shapa Suta Kshaya", "children siblings", "hard", DIES + " a brother's curse.", (k) => k.h(k.lord(1)) === 8 && k.h(k.lord(5)) === 8 && ["Ma", "Ra", k.lord(3)].every((g) => k.h(g as Graha) === 5) && "1L 5L 3L Ma Ra", "death");
R("219", "Preta Shapa", "children", "hard", DIES + " the curse of the unquiet dead.", (k) => k.h("Su") === 5 && k.h("Sa") === 5 && k.h("Mo") === 7 && (k.unable("Mo") || !k.waxing) && k.h("Ra") === 1 && k.h("Ju") === 12 && "Su Sa Mo Ra Ju", "death");
R("220", "Bahu Putra", "children", "good", "Many children.", (k) => k.h("Ra") === 5 && navLord(k, "Ra") !== "Sa" && "Ra Ra@9");
R("221", "Bahu Putra", "children", "good", "Many children.", (k) => { const g = k.with(k.lord(7)).filter((x) => [1, 2, 5].includes(k.h(navLord(k, x)))); return g.length > 0 && ["7L", ...g, ...g.map((x) => x + "N")]; });
R("222", "Datta Putra", "children", "mixed", "Adopts a child.", (k) => k.h("Ma") === 5 && k.h("Sa") === 5 && k.lord(1) !== "Me" && k.host(k.lord(1)) === "Me" && k.touch("Me", k.lord(1)) && "Ma Sa Me&1L");
R("223", "Datta Putra", "children", "mixed", "Adopts a child.", (k) => { const g = k.with(k.lord(5), k.softs), m = k.in(5, "As", ["Ma", "Sa"]); return k.h(k.lord(7)) === 11 && g.length > 0 && m.length > 0 && "7L 5L " + each(g) + " " + each(m); });
R("224", "Aputra", "children", "hard", NOSON, (k) => k.dusthana(k.lord(5)) && "5L", "loss");
R("225", "Eka Putra", "children", "good", "One child.", (k) => angleOrTrine(k, k.lord(5)) && "5L");
R("226", "Satputra", "children", "good", "A worthy child.", (k) => k.lord(5) === "Ju" && !k.dusthana("Su") && !k.unable("Su") && "5L Su");
R("227", "Kalanirdeshat Putra", "children", "good", "A child is born in the thirty-second or thirty-third year.", (k) => k.h("Ju") === 5 && k.lord(5) !== "Ve" && k.joined(k.lord(5), "Ve") && "Ju 5L Ve");
R("228", "Kalanirdeshat Putra", "children", "good", "A child is born in the fortieth year.", (k) => k.h("Ju") === 9 && k.h("Ve") === 5 && k.h(k.lord(1)) === 5 && k.lord(1) !== "Ve" && "Ju Ve 1L");
R("229", "Kalanirdeshat Putra Nasha", "children", "hard", "Loses a child in the thirty-second year.", (k) => { const g = k.with(k.lord(5), k.hards); return k.h("Ra") === 5 && g.length > 0 && k.fallen("Ju") && "Ra Ju 5L " + each(g); }, "death");
R("230", "Kalanirdeshat Putra Nasha", "children", "hard", "Loses a child in the fortieth year.", (k) => { const a = k.in(5, "As", k.hards), b = k.in(5, "Ju", k.hards); return a.length > 0 && b.length > 0 && ["Ju", ...a, ...b, `${list(k, b)} fifth from Jupiter`]; }, "death");
R("231", "Buddhi Maturya", "mind character", "good", "Great intelligence and character.", (k) => { const l = k.lord(5), g = k.seenBy(l, k.softs); return k.soft(l) && (g.length > 0 || KIND_SIGNS.includes(k.sign(l))) && "5L " + each(g, ">5L"); });
R("232", "Tivra Buddhi", "mind learning", "good", "Brilliant from an early age.", (k) => { const l = k.lord(5), n = navLord(k, l), g = k.seenBy(n, k.softs); return k.soft(l) && g.length > 0 && "5L 5LN " + each(g, ">5LN"); });
R("233", "Buddhi Jada", "mind", "hard", "Dull of understanding.", (k) => { const l = k.lord(1); return k.h("Sa") === 5 && l !== "Sa" && harsh(k, l).length > 0 && k.sees("Sa", l) && "Sa>1L " + each(harsh(k, l), "&1L"); });
R("234a", "Trikala Jnana", "learning release", "good", "Can read past, present and future.", (k) => k.navOwn("Ju") && sixtieth(k, "Ju") === 19 && ["Ju@9", "Jupiter is in the sixtieth called Mridu"]);
R("234b", "Trikala Jnana", "learning release", "good", "Can read past, present and future.", (k) => { const g = k.seenBy("Ju", k.softs); return ranks(k, "Ju") >= 4 && g.length > 0 && [rankWord(k, "Ju"), ...g.map((x) => x + ">Ju")]; });
R("235", "Putra Sukha", "children", "good", "Happiness from children.", (k) => { const g = k.in(5, "As", k.softs); return ((k.h("Ju") === 5 && k.h("Ve") === 5) || k.h("Me") === 5 || (KIND_SIGNS.includes(k.at(5)) && g.length > 0)) && "h5"; });
R("236", "Jara", "marriage character", "hard", "Affairs with several women.", (k) => [10, 2, 7].every((h) => k.h(k.lord(h)) === 10) && "10L 2L 7L", "conduct");
R("237", "Jaraja Putra", "children marriage", "hard", "Cannot father a child; the wife bears another man's child.", (k) => { const a = k.lord(5), b = k.lord(7), g = k.seenBy(a, k.softs); return k.able(a) && k.able(b) && k.joined(a, b, k.lord(6)) && g.length > 0 && "5L 7L 6L " + each(g, ">5L"); }, "birth");
R("238", "Bahu Stri", "marriage", "mixed", "Many wives or partners.", (k) => { const a = k.lord(1), b = k.lord(7); return (k.joined(a, b) || (k.sees(a, b) && k.sees(b, a))) && "1L&7L"; }, "conduct");
R("239", "Sat Kalatra", "marriage", "good", "A noble and virtuous wife.", (k) => { const g = (x: Graha) => (["Ju", "Me"] as Graha[]).filter((y) => y !== x && k.touch(y, x)), a = g(k.lord(7)), b = k.lord(7) === "Ve" ? [] : g("Ve"); return (a.length > 0 || b.length > 0) && [...a.map((x) => x + "&7L"), ...b.map((x) => x + "&Ve")]; });
R("240", "Bhaga Chumbana", "marriage", "mixed", "Strongly sensual in love.", (k) => k.lord(7) !== "Ve" && k.h(k.lord(7)) === 4 && k.h("Ve") === 4 && "7L Ve", "conduct");
R("241", "Bhagya", "fortune wealth", "good", "Extremely fortunate, pleasure-loving and rich.", (k) => { const g = k.softs.filter((x) => [1, 3, 5].includes(k.h(x)) && k.able(x) && k.sees(x, k.at(9))); return g.length > 0 && each(g) + " " + each(g, ">h9"); });
R("242", "Jananat Purvam Pitru Marana", "father", "hard", "The father dies before the birth.", (k) => k.dusthana("Su") && k.h(k.lord(8)) === 9 && k.h(k.lord(12)) === 1 && k.h(k.lord(6)) === 5 && "Su 8L 12L 6L", "death");
R("243", "Dhatrutva", "character", "good", "Generosity itself.", (k) => { const l = k.lord(9), g = k.seenBy(l, k.softs), b = k.in(9, "As", k.softs); return k.exalted(l) && g.length > 0 && b.length > 0 && "9L " + each(g, ">9L") + " " + each(b); });
R("244", "Apakirti", "fame", "hard", "A bad name.", (k) => { const s = k.seenBy("Sa", k.hards.filter((x) => !eclipse.includes(x))), n = DARK_SIGNS.includes(k.nav("Su")) && DARK_SIGNS.includes(k.nav("Sa")); return k.h("Su") === 10 && k.h("Sa") === 10 && (n || s.length > 0) && ["Su", "Sa", n && "Su@9", n && "Sa@9", ...s.map((x) => x + ">Sa")]; });
const KING = "Becomes a ruler, or a ruler's equal.";
R("245", "Raja", "work fame", "good", "Becomes a famous king.", (k) => { const g = SEVEN.filter((x) => k.kendra(x) && (k.own(x) || k.exalted(x))); return g.length > 2 && each(g); });
R("246", "Raja", "work fame", "good", "Rises to a ruler's position with all its marks.", (k) => { const g = SEVEN.filter((x) => k.fallen(x) && k.retro(x) && !k.combust(x) && (angleOrTrine(k, x) || k.h(x) === 11)); return g.length > 0 && [...g, `${list(k, g)} fallen but retrograde and bright`]; }); // "a favourable place": an angle, a trine or the eleventh
const DIG: Partial<Record<Graha, number>> = { Me: 1, Ju: 1, Mo: 4, Ve: 4, Sa: 7, Su: 10, Ma: 10 };
R("247", "Raja", "work fame", "good", "Becomes a ruler though born in an ordinary family.", (k) => { const g = SEVEN.filter((x) => k.h(x) === DIG[x]); return g.length > 1 && [...g, "Each has the strength of its direction"]; });
R("248", "Raja", "work fame", "good", KING, (k) => { const g = SEVEN.filter((x) => k.exalted(x)); return k.sign("As") === 10 && k.h("Ve") === 1 && g.length > 3 && !g.some((x) => k.navFallen(x) || cruel60(k, x)) && "As Ve " + each(g); });
R("249", "Raja", "work fame", "good", KING, (k) => k.h("Mo") === 1 && k.h("Ju") === 4 && k.h("Ve") === 10 && (k.exalted("Sa") || k.own("Sa")) && "Mo Ju Ve Sa");
R("250", "Neecha Bhanga Raja", "work fame", "good", KING, (k) => { const out: string[] = []; for (const x of SEVEN.filter((g) => k.fallen(g))) for (const y of [...new Set([k.host(x), ...SEVEN.filter((g) => EXALT[g][0] === k.sign(x))])]) if (y !== x && (k.kendra(y) || (y !== "Mo" && k.kendra(y, "Mo")))) out.push(x, y, `${k.name(y)}, which ${k.host(x) === y ? "rules" : "is exalted in"} ${k.signName(k.sign(x))}, is in an angle from the ${k.kendra(y) ? "ascendant" : "Moon"}`); return out.length > 0 && out; });
R("251", "Raja", "work wealth fame", "good", KING, (k) => [4, 7, 10].includes(k.h("Mo")) && k.sees("Ju", "Mo") && k.able("Mo") && k.soft("Mo") && "Mo Ju>Mo");
R("252", "Raja", "work wealth fame", "good", KING, (k) => { const g = SEVEN.filter((x) => k.fallen(x) && k.navExalted(x)); return g.length > 0 && each(g) + " " + each(g, "@9"); });
R("253", "Raja", "work wealth fame", "good", KING, (k) => k.h("Ju") === 1 && k.kendra("Me") && k.sees(k.lord(9), "Ju") && k.sees(k.lord(11), "Me") && "9L>Ju 11L>Me");
R("254", "Raja", "work fame", "good", KING, (k) => (k.exalted("Sa") || k.root("Sa")) && angleOrTrine(k, "Sa") && k.sees(k.lord(10), "Sa") && "Sa 10L>Sa");
R("255", "Raja", "work fame", "good", KING, (k) => k.joined("Mo", "Ma") && [2, 3].includes(k.h("Mo")) && k.h("Ra") === 5 && "Mo Ma Ra");
R("256", "Raja", "work fame", "good", KING, (k) => { const l = k.lord(10); return k.h(l) === 9 && (k.navExalted(l) || k.friend(l, navLord(k, l)) > 0) && ranks(k, l) >= 3 && ["10L", "10L@9", rankWord(k, l)]; });
R("257", "Raja", "work fame", "good", KING, (k) => k.h("Ju") === 5 && k.kendra("Ju", "Mo") && k.mode("As") === 1 && k.h(k.lord(1)) === 10 && "As Ju Mo 1L");
R("258", "Raja", "work fame", "good", KING, (k) => { const n = navLord(k, "Mo"); return angleOrTrine(k, n) && n !== "Me" && angleOrTrine(k, n, "Me") && ["MoN", "Me", `${k.name(n)} is in an angle or trine from both the ascendant and Mercury`]; }); // either alone would take in most births, so both are asked
R("259", "Raja", "work fame", "good", "A commander, or a ruler's equal.", (k) => k.sign("As") === 1 && k.h("Mo") === 1 && k.h("Sa") === 10 && k.h("Su") === 4 && k.h("Ju") === 7 && "As Mo Sa Su Ju");
R("260", "Raja", "work fame", "good", KING, (k) => { const g = SEVEN.filter((x) => k.fallen(x) && angleOrTrine(k, navLord(k, x))); return g.length > 0 && k.mode("As") === 0 && k.mode(k.lord(1)) === 0 && "As 1L " + each(g) + " " + each(g, "N"); });
R("261", "Raja", "work fame", "good", KING, (k) => { const g = k.with(k.lord(1), SEVEN).filter((x) => k.fallen(x)); return g.length > 0 && k.h("Ra") === 10 && k.h("Sa") === 10 && k.sees(k.lord(9), k.at(10)) && "1L " + each(g) + " Ra Sa 9L>h10"; });
R("262", "Akhanda Samrajya", "work fame", "good", "Becomes a great person or a respected ruler.", (k) => { const g = [11, 9, 2].filter((h) => k.lord(h) !== "Mo" && k.kendra(k.lord(h), "Mo")); return g.length > 0 && [2, 5, 11].some((h) => k.lord(h) === "Ju") && ["Mo", ...g.map((h) => h + "L"), `Jupiter rules house ${k.rules("Ju").filter((h) => [2, 5, 11].includes(h)).join(" and ")}`]; });
R("263", "Raja", "work fame", "good", "Becomes a great person or a respected ruler.", (k) => { const g = (["Ju", "Me", "Ve", "Mo"] as Graha[]).filter((x) => k.h(x) === 9 && !k.combust(x) && k.touching(x).some((y) => k.friend(x, y) > 0)); return g.length > 0 && [...g, ...g.flatMap((x) => k.touching(x).filter((y) => k.friend(x, y) > 0).map((y) => `${y}&${x}`))]; });
R("264a", "Galakarna", "health", "hard", "Trouble with the ears.", (k) => k.h("Ra") === 3 && gul(k) === 3 && "Ra Gu", "illness");
R("264b", "Galakarna", "health", "hard", "Trouble with the ears.", (k) => k.h("Ma") === 3 && sixtieth(k, "Ma") === 12 && ["Ma", "Mars is in the sixtieth called Purisha"], "illness");
R("265", "Vrana", "health", "hard", "A dreadful growth or cancer.", (k) => k.hard(k.lord(6)) && [1, 8, 10].includes(k.h(k.lord(6))) && "6L", "illness");
R("266", "Shishna Vyadhi", "health", "hard", "Diseases of the sexual organs that do not heal.", (k) => k.h("Me") === 1 && [6, 8].every((h) => k.h(k.lord(h)) === 1) && !(k.lord(6) === "Me" && k.lord(8) === "Me") && "Me 6L 8L", "illness");
R("267", "Kalatra Shanda", "marriage", "hard", "The wife is without desire.", (k) => k.lord(7) !== "Ve" && k.h(k.lord(7)) === 6 && k.h("Ve") === 6 && "7L Ve", "women");
R("268", "Kushta Roga", "health", "hard", "Leprosy.", (k) => [4, 12].includes(k.h(k.lord(1))) && (["Ma", "Me"] as Graha[]).every((g) => k.joined(g, k.lord(1))) && "1L Ma Me", "illness");
R("269", "Kushta Roga", "health", "hard", "Leprosy.", (k) => (["Ju", "Sa", "Mo"] as Graha[]).every((g) => k.h(g) === 6) && "Ju Sa Mo", "illness");
R("270", "Kshaya Roga", "health", "hard", "Consumption.", (k) => k.h("Ra") === 6 && KENDRA.includes(gul(k)) && k.h(k.lord(1)) === 8 && "Ra Gu 1L", "illness");
R("271", "Bandhana", "rivals", "hard", "Is imprisoned.", (k) => { const a = k.lord(1), b = k.lord(6), g = (["Sa", "Ra", "Ke"] as Graha[]).filter((x) => x !== a && x !== b && k.joined(x, a)); return k.joined(a, b) && angleOrTrine(k, a) && g.length > 0 && "1L 6L " + each(g); }, "loss");
R("272a", "Karachheda", "health", "hard", "Loses a hand.", (k) => k.h("Sa") === 9 && k.h("Ju") === 3 && "Sa Ju", "illness");
R("272b", "Karachheda", "health", "hard", "Loses a hand.", (k) => k.h("Sa") === 8 && k.h("Ju") === 12 && "Sa Ju", "illness");
R("272c", "Karachheda", "health", "hard", "Loses a hand.", (k) => k.joined("Mo", "Ma") && [7, 8].includes(k.h("Mo")) && "Mo Ma", "illness");
R("272d", "Karachheda", "health", "hard", "Loses a hand.", (k) => (["Ra", "Sa", "Me"] as Graha[]).every((g) => k.h(g) === 10) && "Ra Sa Me", "illness");
R("273", "Shirachheda", "longevity", "hard", "Dies by the head being cut off.", (k) => { const g = (["Su", "Sa"] as Graha[]).filter((x) => k.joined(x, "Ra") && cruel60(k, x)); return k.lord(6) !== "Ve" && k.joined(k.lord(6), "Ve") && g.length > 0 && ["6L", "Ve", ...g.map((x) => x + "&Ra"), ...g.map((x) => part60(k, x))]; }, "death");
R("274", "Durmarana", "longevity", "hard", "An unnatural death.", (k) => { const g = k.with("Mo", ["Sa", "Ra"]), m = k.more.gulika === k.sign("Mo"); return k.dusthana("Mo") && k.sees(k.lord(1), "Mo") && (g.length > 0 || m) && ["Mo", "1L>Mo", ...g, m && "Gu"]; }, "death");
R("275", "Yuddhe Marana", "longevity", "hard", "Is killed in battle.", (k) => { const g = k.with("Ma", ["Ra", "Sa"]), m = k.more.gulika === k.sign("Ma"); return (k.lord(6) === "Ma" || k.lord(8) === "Ma") && k.lord(3) !== "Ma" && k.joined("Ma", k.lord(3)) && (g.length > 0 || m) && (cruel60(k, "Ma") || DARK_SIGNS.includes(k.nav("Ma"))) && ["Ma", "3L", ...g, m && "Gu", "Ma@9"]; }, "death");
R("276", "Sanghataka Marana", "longevity", "hard", "Dies together with many others.", (k) => { const g = k.in(8, "As", k.hards), mars = g.filter((x) => k.host(x) === "Ma" || navLord(k, x) === "Ma"); return g.length > 1 && mars.length === g.length && g.some((x) => cruel60(k, x)) && ["h8", ...g.map((x) => x + "@9"), ...g.filter((x) => cruel60(k, x)).map((x) => part60(k, x))]; }, "death");
R("277", "Sanghataka Marana", "longevity", "hard", "Dies together with many others.", (k) => { const g: Graha[] = ["Su", "Ra", "Sa"], l = k.lord(8); return g.every((x) => x === l || k.sees(l, x)) && g.every((x) => cruel60(k, x) || DARK_SIGNS.includes(k.nav(x))) && ["8L", ...g.filter((x) => x !== l).map((x) => "8L>" + x), ...g.map((x) => x + "@9")]; }, "death");
R("278", "Peenasa Roga", "health", "hard", "Disease of the nose.", (k) => { const m = k.in(12, "As", k.hards); return k.h("Mo") === 6 && k.h("Sa") === 8 && m.length > 0 && DARK_SIGNS.includes(k.nav(k.lord(1))) && "Mo Sa 1L@9 " + each(m); }, "illness");
R("279", "Pitta Roga", "health", "hard", "Bilious complaints.", (k) => { const a = k.with("Su", k.hards), b = k.seenBy("Su", k.hards.filter((x) => !eclipse.includes(x))); return k.h("Su") === 6 && a.length > 0 && b.length > 0 && "Su " + each(a) + " " + each(b, ">Su"); }, "illness");
R("280", "Vikalanga Patni", "marriage", "hard", "The wife has a deformed limb.", (k) => k.joined("Su", "Ve") && [5, 7, 9].includes(k.h("Ve")) && "Ve Su", "women");
R("281", "Putra Kalatra Heena", "children marriage", "hard", "Loses wife and children.", (k) => !k.waxing && k.h("Mo") === 5 && [12, 7, 1].every((h) => k.in(h, "As", k.hards).length > 0) && "Mo h12 h7 h1", "loss");
R("282", "Bharya Saha Vyabhichara", "marriage", "hard", "Husband and wife are both unfaithful.", (k) => (["Ve", "Sa", "Ma", "Mo"] as Graha[]).every((g) => k.h(g) === 7) && "Ve Sa Ma Mo", "conduct");
R("283", "Vamshachheda", "family children", "hard", "The family line ends with this person.", (k) => { const m = k.in(4, "As", k.hards); return k.h("Mo") === 10 && k.h("Ve") === 7 && m.length > 0 && "Mo Ve " + each(m); }, "loss");
R("284", "Guhya Roga", "health", "hard", "Diseases of the private parts.", (k) => { const g = k.with("Mo", k.hards); return [3, 7].includes(k.nav("Mo")) && g.length > 0 && "Mo@9 " + each(g, "&Mo"); }, "illness");
R("285", "Angaheena", "health", "hard", "Loses a limb.", (k) => k.h("Mo") === 10 && k.h("Ma") === 7 && k.h("Sa", "Su") === 2 && "Mo Ma Su Sa", "illness");
R("286", "Shveta Kushta", "health", "hard", "White patches of the skin.", (k) => ((k.h("Ma") === 2 && k.h("Sa") === 12) || (k.h("Ma") === 12 && k.h("Sa") === 2)) && k.h("Mo") === 1 && k.h("Su") === 7 && "Ma Sa Mo Su", "illness");
R("287", "Pishacha Grasta", "mind health", "hard", "Troubled by spirits.", (k) => { const m = k.hards.filter((g) => [5, 9].includes(k.h(g))); return k.h("Ra") === 1 && k.h("Mo") === 1 && m.length > 1 && "Ra Mo " + each(m); }, "illness");
R("288", "Andha", "health", "hard", "Born blind.", (k) => { const m = k.hards.filter((g) => [5, 9].includes(k.h(g))); return k.h("Ra") === 1 && k.h("Su") === 1 && m.length > 1 && "Ra Su " + each(m); }, "illness");
R("289", "Andha", "health", "hard", "Born blind.", (k) => k.h("Ma") === 2 && k.h("Mo") === 6 && k.h("Sa") === 12 && k.h("Su") === 8 && "Ma Mo Sa Su", "illness");
R("290", "Vata Roga", "health", "hard", "Complaints of wind.", (k) => k.h("Ju") === 1 && k.h("Sa") === 7 && "Ju Sa", "illness");
const MAD = "Loses the balance of the mind.";
R("291", "Mati Bhramana", "mind health", "hard", MAD, (k) => k.h("Ju") === 1 && k.h("Ma") === 7 && "Ju Ma", "illness");
R("292", "Mati Bhramana", "mind health", "hard", MAD, (k) => k.h("Sa") === 1 && [5, 7, 9].includes(k.h("Ma")) && "Sa Ma", "illness");
R("293", "Mati Bhramana", "mind health", "hard", MAD, (k) => k.h("Sa") === 12 && k.h("Mo") === 12 && !k.waxing && "Sa Mo", "illness");
R("294", "Mati Bhramana", "mind health", "hard", MAD, (k) => { const g = k.touching("Mo").filter((x) => x !== "Me"); return k.joined("Mo", "Me") && k.kendra("Mo") && g.length > 0 && "Mo Me " + each(g, "&Mo"); }, "illness");
R("295", "Khalvata", "self", "hard", "Becomes bald.", (k) => { const g = k.seenBy("As", k.hards.filter((x) => !eclipse.includes(x))); return [...DARK_SIGNS, 8, 1].includes(k.sign("As")) && g.length > 0 && "As " + each(g, ">As"); });
R("296", "Nishthura Bhashi", "character", "hard", "Harsh in speech.", (k) => k.joined("Mo", "Sa") && !k.touch("Ju", "Mo") && "Sa&Mo");
R("297", "Raja Bhrashta", "work fame", "hard", "Falls from a high position.", (k) => { const a = LORDS[k.pada(1)], b = LORDS[k.pada(12)]; return a !== b && k.joined(a, b) && ["P1", "P12", a, b]; }, "loss");
R("298", "Raja Yoga Bhanga", "fortune fame", "hard", "Though born royal, loses fortune and position.", (k) => { const g = k.seenBy("Sa", k.softs); return k.sign("As") === 4 && k.exalted("Sa") && (k.navFallen("Sa") || g.length > 0) && "As Sa Sa@9 " + each(g, ">Sa"); }, "loss");
R("299", "Raja Yoga Bhanga", "fortune fame", "hard", "Though born royal, loses fortune and position.", (k) => k.sign("Su") === 6 && Math.abs(k.deg("Su") - 10) < 1 && ["Su", `The Sun is at ${k.deg("Su").toFixed(1)} degrees of Libra, its lowest point`], "loss");
R("300", "Gohanta", "work", "hard", "Becomes a butcher.", (k) => { const g = k.hards.filter((x) => k.kendra(x) && !kind(k, x).length); return k.h("Ju") === 8 && g.length > 0 && "Ju " + each(g); }, "conduct");

// ======================================================================== common practice
/** A combination astrologers use that belongs to no one book. The id is a word, so it can be found again. */
const P = (id: string, name: string | undefined, topics: string, tone: Tone, says: string, when: Test, grave?: Grave, kind: Kind = "yoga") => put("practice." + id.replace(/_.*$/, ""), "practice." + id, name, topics, tone, says, when, grave, kind);
const together = (id: string, name: string, a: Graha, b: Graha[], topics: string, tone: Tone, says: string) => P(id, name, topics, tone, says, (k) => { const g = b.filter((x) => k.joined(a, x)); return g.length > 0 && each(g, "&" + a); });
together("guru-chandala", "Guru Chandala", "Ju", eclipse, "character learning fortune", "hard", "Judgement strays from custom; quarrels with teachers and elders, unusual beliefs, and respect lost and won back.");
together("angaraka", "Angaraka", "Ma", eclipse, "character health siblings", "hard", "A fierce temper and rash acts; accidents, quarrels with brothers, and great drive when it is mastered.");
together("shrapit", "Shrapit", "Sa", ["Ra"], "fortune work", "hard", "A sense of an old debt: delay, obstruction and effort that bears fruit late.");
together("vish", "Vish", "Mo", ["Sa"], "mind mother", "hard", "A heavy, anxious mind; loneliness, slow help, and distance from the mother.");
P("punarphoo", "Punarphoo", "marriage mind", "hard", "Matters near completion fall back and must be begun again, marriage above all; patience completes them.", (k) => k.bound("Mo", "Sa") && (k.exchange("Mo", "Sa") ? "Sa%Mo" : "Sa&Mo"));
together("surya-grahan", "Surya Grahan", "Su", eclipse, "father fame health", "hard", "The Sun eclipsed: trouble for the father, standing that is questioned, and weak confidence.");
together("chandra-grahan", "Chandra Grahan", "Mo", eclipse, "mind mother", "hard", "The Moon eclipsed: fears, changing moods and worry over the mother.");
together("jadatva", "Jadatva", "Me", ["Ra"], "mind learning", "hard", "Confused speech or judgement in some matters, cleverness in others.");
together("shani-mangala", "Shani Mangala", "Ma", ["Sa"], "work character", "hard", "Force held back by delay: friction, injury or hard physical work; skill with machines and endurance.");
together("shani-surya", "Shani Surya", "Su", ["Sa"], "father work", "hard", "Father and child do not agree; rise in work comes late and by own labour.");
P("guru-mangala", "Guru Mangala", "character work wealth", "good", "Energy guided by principle: property, command and success in just causes.", (k) => (k.joined("Ju", "Ma") || k.h("Ju", "Ma") === 7) && "Ju&Ma");
P("pitru-dosha", "Pitru Dosha", "father family fortune", "hard", "An unpaid debt to the ancestors: checks to fortune and to the family line until they are honoured.", (k) => { const a = k.with("Su", ["Sa", "Ra", "Ke"]), b = k.in(9, "As", eclipse); return (a.length > 0 || b.length > 0) && each(a, "&Su") + " " + each(b); });
P("shukra-chandala", "Shukra Chandala", "marriage character", "hard", "Strong and unusual attractions; partners from outside the circle, and scandal if unchecked.", (k) => k.joined("Ve", "Ra") && "Ra&Ve", "conduct");

// Kala Sarpa: all seven on one side of the line from Rahu to Ketu. The twelve names go by the house of Rahu and are printed for either side.
const arc = (k: Kit) => { const d = SEVEN.map((g) => mod(k.lon(g) - k.lon("Ra"), 360)); return d.every((x) => x < 180) ? 1 : d.every((x) => x > 180) ? -1 : 0; };
([["Ananta", "self mind", "Struggle to find one's own way; plots by others, and success late by one's own courage."], ["Kulika", "wealth health", "Money and health go through strain; words cause trouble in the family."], ["Vasuki", "siblings work", "Worry through brothers and friends; effort brings reward after delay."],
  ["Shankhapala", "home mother", "Unrest at home, over property and the mother; learning is interrupted."], ["Padma", "children learning", "Delay or worry over children and study; secret rivals."], ["Mahapadma", "rivals health", "Illness, debts and enemies, and victory over them at last."],
  ["Takshaka", "marriage", "Trouble in marriage and partnership; gains that are lost through others."], ["Karkotaka", "longevity wealth", "Sudden reverses, inheritance withheld, few true friends."], ["Shankhachuda", "fortune father", "Fortune is checked; faith and the father cause trouble, and wishes come true late."],
  ["Ghataka", "work mother", "Quarrels in work and with authority; high position after hard tests."], ["Vishadhara", "gains siblings", "Gains are irregular, life is lived far from home, and elder relatives disagree."], ["Sheshanaga", "travel rivals", "Hidden enemies, costs and defeats in life; a name after death."]] as [string, string, string][])
  .forEach(([name, topics, says], i) => P(`kala-sarpa_${i + 1}`, `${name} Kala Sarpa`, topics, "hard", says, (k) => arc(k) !== 0 && k.h("Ra") === i + 1 && ["Ra", "Ke", `All seven planets stand on the side running from ${arc(k) > 0 ? "Rahu to Ketu" : "Ketu to Rahu"}`]));
P("kala-amrita", "Kala Amrita", "fortune release", "mixed", "The gentler form of Kala Sarpa: a hard first half of life, then understanding and release.", (k) => arc(k) === -1 && ["Ra", "Ke", "All seven planets stand on the side running from Ketu to Rahu"]);

const MARS = [1, 2, 4, 7, 8, 12];
P("mangal-dosha_lagna", "Mangal Dosha", "marriage", "hard", "Strain or delay in marriage; best matched with a partner who has the same placing.", (k) => MARS.includes(k.h("Ma")) && "Ma");
P("mangal-dosha_moon", "Mangal Dosha", "marriage", "hard", "Strain or delay in marriage; best matched with a partner who has the same placing.", (k) => MARS.includes(k.h("Ma", "Mo")) && ["Ma", "Mo", `Mars is house ${k.h("Ma", "Mo")} from the Moon`]);
P("mangal-dosha_venus", "Mangal Dosha", "marriage", "hard", "Strain or delay in marriage; best matched with a partner who has the same placing.", (k) => MARS.includes(k.h("Ma", "Ve")) && ["Ma", "Ve", `Mars is house ${k.h("Ma", "Ve")} from Venus`]);
P("ganda-moola", "Ganda Moola", "health family", "hard", "Born in one of the six junction stars of Mercury and Ketu; the first years ask care, and a rite is customary.", (k) => [0, 8, 9, 17, 18, 26].includes(k.star("Mo")) && ["Mo", `The Moon is in quarter ${k.quarter("Mo")} of ${["Ashwini", "Ashlesha", "Magha", "Jyeshtha", "Mula", "Revati"][[0, 8, 9, 17, 18, 26].indexOf(k.star("Mo"))]}`], undefined, "star");
const knot = (k: Kit, x: Graha | "As") => { const d = mod(k.lon(x), 120); return d < 10 / 3 || d > 120 - 10 / 3; };
for (const [x, w] of [["Mo", "the Moon"], ["As", "the ascendant"]] as const) P("gandanta_" + x.toLowerCase(), "Gandanta", "health mind", "hard", "Born on the knot between a water sign and a fire sign: a hard beginning and a deep change to work through.", (k) => knot(k, x) && [x, `${capital(w)} is at ${k.deg(x).toFixed(1)} degrees of ${k.signName(k.sign(x))}, on the knot`], "illness", "star");
P("amavasya", "Amavasya Dosha", "mind wealth", "hard", "Born at the dark Moon: strength of mind and means have to be built up.", (k) => k.gap("Su", "Mo") < 12 && ["Mo&Su", `They are ${k.gap("Su", "Mo").toFixed(1)} degrees apart`], undefined, "day");
P("kemadruma-bhanga", "Kemadruma Bhanga", "fortune mind", "good", "The lonely Moon is relieved: support arrives and the poverty of Kemadruma is lifted.", (k) => { const lone = !beside(k, "Mo", 2).length && !beside(k, "Mo", 12).length, a = SEVEN.filter((g) => g !== "Mo" && g !== "Su" && k.kendra(g, "Mo")), j = k.touch("Ju", "Mo"); return lone && (a.length > 0 || j || (k.kendra("Mo") && k.soft("Mo"))) && ["Mo", ...a.map((g) => g as string), a.length > 0 && `${list(k, a)} in an angle from the Moon`, j && "Ju&Mo"]; });

// Kartari: the scissors. Only gentle planets, or only hard ones, on both sides of a house.
([["body, name and health", "self health"], ["wealth, speech and family", "wealth family"], ["brothers, courage and effort", "siblings"], ["home, mother and comfort", "home mother"], ["children, learning and good sense", "children learning"], ["contests, service and health", "rivals health"],
  ["marriage and partnership", "marriage"], ["length of life and hidden matters", "longevity"], ["fortune, father and faith", "fortune father"], ["work and public standing", "work fame"], ["gains and elder friends", "gains"], ["sleep, spending and release", "release travel"]] as [string, string][])
  .forEach(([matter, topics], i) => {
    const h = i + 1, sides = (k: Kit) => [...k.in(mod(h - 2, 12) + 1), ...k.in((h % 12) + 1)];
    P(`shubha-kartari_${h}`, "Shubha Kartari", topics, "good", `Guarded on both sides, the matters of house ${h} thrive: ${matter}.`, (k) => k.cradled(k.at(h)) && ["As", ...sides(k), `Only gentle planets stand on either side of house ${h}`]);
    P(`papa-kartari_${h}`, "Papa Kartari", topics, h === 6 || h === 8 || h === 12 ? "mixed" : "hard", `Pressed on both sides, the matters of house ${h} are cramped: ${matter}.`, (k) => k.hemmed(k.at(h)) && ["As", ...sides(k), `Only hard planets stand on either side of house ${h}`]);
  });

// Kendra and trikona lords bound together (joined, in exchange, or looking at each other).
([[1, 5, "Self and intelligence join: rank, good children and right judgement."], [1, 9, "Self and fortune join: a lucky, principled life with help from elders."], [4, 5, "Home and mind join: property, learning and the favour of rulers."], [4, 9, "Home and fortune join: inherited good, land, vehicles and peace."],
  [7, 5, "Partner and mind join: a gifted spouse and rise through alliances."], [7, 9, "Partner and fortune join: luck after marriage and through travel."], [10, 5, "Work and mind join: authority gained by counsel and intellect."]] as [number, number, string][])
  .forEach(([a, t, says]) => P(`raja_${a}-${t}`, "Raja", "work fame fortune", "good", says, (k) => k.lord(a) !== k.lord(t) && k.bound(k.lord(a), k.lord(t)) && (k.exchange(k.lord(a), k.lord(t)) ? `${a}L%${t}L` : `${a}L&${t}L`)));
P("dharma-karmadhipati", "Dharma Karmadhipati", "work fortune fame", "good", "The best of the raja yogas: right conduct and work go together; high office, a good name and lasting achievement.", (k) => k.lord(9) !== k.lord(10) && k.bound(k.lord(9), k.lord(10)) && (k.exchange(k.lord(9), k.lord(10)) ? "9L%10L" : "9L&10L"));
P("yogakaraka", "Yogakaraka", "fortune work", "good", "One planet rules both an angle and a trine and stands well: it lifts the whole life in its periods.", (k) => { const g = SEVEN.filter((x) => { const r = k.rules(x); return r.some((h) => [4, 7, 10].includes(h)) && r.some((h) => [5, 9].includes(h)); })[0]; return !!g && (angleOrTrine(k, g) || k.strong(g)) && !k.unable(g) && ["As", g, `${k.name(g)} rules houses ${k.rules(g).join(" and ")}`]; }, undefined, "lord");
([[1, 2, "Earns by own effort and keeps it."], [1, 11, "Steady gains and helpful friends."], [1, 5, "Money through intelligence, children or ventures."], [1, 9, "Money through luck, elders or faith."], [2, 11, "Income and savings feed each other: real wealth."], [2, 5, "Wealth through counsel, children or speculation."], [2, 9, "Inherited or fortunate wealth."],
  [5, 9, "Wealth earned by past merit; children and teachers help."], [5, 11, "Gains through ideas, children or investment."], [9, 11, "Gains through fortune, travel and good causes."]] as [number, number, string][])
  .forEach(([a, b, says]) => P(`dhana_${a}-${b}`, "Dhana", "wealth gains", "good", says, (k) => k.lord(a) !== k.lord(b) && k.bound(k.lord(a), k.lord(b)) && (k.exchange(k.lord(a), k.lord(b)) ? `${a}L%${b}L` : `${a}L&${b}L`)));

// Neecha Bhanga: each ground on which a fallen planet is held to recover, counted apart so the number of them can be weighed.
const lifts: [string, string, (k: Kit, g: Graha) => (string | false)[] | false][] = [
  ["a", "the lord of its sign is in an angle from the ascendant", (k, g) => k.kendra(k.host(g)) && [k.host(g)]], ["b", "the lord of its sign is in an angle from the Moon", (k, g) => k.host(g) !== "Mo" && k.kendra(k.host(g), "Mo") && [k.host(g), "Mo"]],
  ["c", "the lord of its exaltation sign is in an angle from the ascendant", (k, g) => { const x = LORDS[EXALT[g][0]]; return x !== g && k.kendra(x) && [x]; }], ["d", "the lord of its exaltation sign is in an angle from the Moon", (k, g) => { const x = LORDS[EXALT[g][0]]; return x !== g && x !== "Mo" && k.kendra(x, "Mo") && [x, "Mo"]; }],
  ["e", "the planet exalted in its sign is in an angle from the ascendant or the Moon", (k, g) => { const x = SEVEN.find((y) => EXALT[y][0] === k.sign(g)); return !!x && (k.kendra(x) || (x !== "Mo" && k.kendra(x, "Mo"))) && [x]; }], ["f", "the lord of its sign looks at it", (k, g) => k.sees(k.host(g), g) && [k.host(g) + ">" + g]],
  ["g", "it is joined with the lord of its sign or with the planet exalted there", (k, g) => { const w = k.with(g, SEVEN).filter((y) => y === k.host(g) || EXALT[y][0] === k.sign(g)); return w.length > 0 && w.map((y) => y + "&" + g); }], ["h", "it is exalted in the navamsa", (k, g) => k.navExalted(g) && [g + "@9"]],
  ["i", "it exchanges signs with its host", (k, g) => k.exchange(g, k.host(g)) && [g + "%" + k.host(g)]], ["j", "the lords of its fall and of its exaltation are in each other's angles", (k, g) => { const a = k.host(g), b = LORDS[EXALT[g][0]]; return a !== b && angles(k, a, b) && [a, b]; }],
];
for (const [x, why, f] of lifts) P("neecha-bhanga_" + x, "Neecha Bhanga", "fortune work", "good", `A fallen planet recovers because ${why}: a weak start turns into a rise.`, (k) => { const g = SEVEN.filter((y) => k.fallen(y) && f(k, y)); return g.length > 0 && g.flatMap((y) => [y, ...(f(k, y) as string[])]); });

// Viparita in the strict sense: the lord of one hard house in another hard house, with no lord of a good house beside it.
([["Harsha", 6, "Enemies and debts undo themselves; health and happiness follow a crisis."], ["Sarala", 8, "Danger passes over; fearless, long-lived and learned after trials."], ["Vimala", 12, "Losses turn to savings; independent, upright and content."]] as [string, number, string][])
  .forEach(([name, h, says]) => P(`viparita_${h}`, name, "rivals fortune", "good", says, (k) => { const l = k.lord(h); return [6, 8, 12].includes(k.h(l)) && k.h(l) !== h && !k.with(l, SEVEN).some((x) => !k.rules(x).some((r) => DUSTHANA.includes(r))) && `${h}L`; }));
P("viparita_raja", "Viparita Raja", "rivals work fortune", "good", "Rises by the fall of others: the lords of two hard houses bind only each other.", (k) => { for (const [a, b] of [[6, 8], [6, 12], [8, 12]]) { const x = k.lord(a), y = k.lord(b); if (x !== y && k.bound(x, y) && k.dusthana(x) && k.dusthana(y)) return k.exchange(x, y) ? `${a}L%${b}L` : `${a}L ${b}L`; } return false; });

// The sixty-six exchanges of house lords. Maha: both houses good. Khala: the third with a good house. Dainya: the sixth, eighth or twelfth with any.
const EXCHANGES: [number, number, Tone, string][] = [
  [1, 2, "good", "Wealth by own effort; speech and family support the person."], [1, 4, "good", "Comfort, property, learning and a devoted mother."], [1, 5, "good", "Intelligence, rank and children to be proud of."], [1, 7, "good", "Life is bound to the partner; rise through marriage, trade and travel."],
  [1, 9, "good", "Fortune follows the person; father, teachers and faith help."], [1, 10, "good", "A self-made career, fame and authority."], [1, 11, "good", "Steady gains, loyal friends and wishes fulfilled."], [2, 4, "good", "Wealth from land, vehicles and the mother's side."], [2, 5, "good", "Money through intellect, children or investment."],
  [2, 7, "good", "Wealth through the spouse, trade or partnership."], [2, 9, "good", "Inherited good fortune and a wealthy father."], [2, 10, "good", "The profession pays well and the family's name rises with it."], [2, 11, "good", "Large income and large savings."], [4, 5, "good", "Learning, happy children, property and favour from above."],
  [4, 7, "good", "Home and property come with marriage; a happy household."], [4, 9, "good", "Ancestral property, fortunate parents and peace of mind."], [4, 10, "good", "High position, land and public honour."], [4, 11, "good", "Gains from property, vehicles and education."], [5, 7, "good", "Love leads to marriage; a gifted partner."],
  [5, 9, "good", "Great merit: learning, devotion and worthy children."], [5, 10, "good", "Authority through intellect; fame for work of the mind."], [5, 11, "good", "Gains through children, ideas and ventures."], [7, 9, "good", "Fortune opens after marriage; journeys with the partner."], [7, 10, "good", "The partner helps the career; success in trade and public life."],
  [7, 11, "good", "Gains from partnership, trade and marriage."], [9, 10, "good", "Right conduct and work become one: the highest rise and a lasting name."], [9, 11, "good", "Rich rewards from fortune, elders and far places."], [10, 11, "good", "Work brings large and regular gains."],
  [1, 3, "mixed", "Lives by own nerve; restless, sometimes proud, with brothers near."], [2, 3, "mixed", "Money rises and falls with own efforts and with brothers."], [3, 4, "mixed", "Changes of home; property shared or disputed with brothers."], [3, 5, "mixed", "Quick, creative and bold; children and courage come in waves."],
  [3, 7, "mixed", "Passion and argument in marriage; gain through short journeys."], [3, 9, "mixed", "Writes or travels for belief; luck comes by effort, and brothers and father differ."], [3, 10, "mixed", "Success by enterprise, media or arms, won again and again."], [3, 11, "mixed", "Gains by courage and communication, with ups and downs."],
  [1, 6, "hard", "Health, debts or enemies take up the life; strength is found in service."], [2, 6, "hard", "Money lost through debts, disease or disputes, and earned through them."], [3, 6, "hard", "Quarrels with brothers; victory by persistence."], [4, 6, "hard", "Unrest at home, trouble for the mother, disputed property."], [5, 6, "hard", "Worry over children, or contests of intellect and law."],
  [6, 7, "hard", "Conflict or illness in marriage; partners turn rivals."], [6, 9, "hard", "Fortune checked by disputes; father or teacher opposes."], [6, 10, "hard", "Work among rivals, service, law or medicine; position is contested."], [6, 11, "hard", "Gains are fought for, and friends may turn into debtors."],
  [1, 8, "hard", "Danger, sudden change and hidden matters mark the life; long inner struggle."], [2, 8, "hard", "Sudden loss or inheritance; quarrels over family wealth."], [3, 8, "hard", "Courage is tested; loss or separation through brothers."], [4, 8, "hard", "Loss of home or vehicles; worry for the mother."], [5, 8, "hard", "Anxiety over children; a mind drawn to hidden things."],
  [7, 8, "hard", "Marriage passes through crisis; the partner's health or wealth is uncertain."], [8, 9, "hard", "Fortune breaks and returns; loss through father or faith."], [8, 10, "hard", "Breaks in career and hidden opponents in work."], [8, 11, "hard", "Gains come suddenly and go suddenly."],
  [1, 12, "hard", "Energy and means drain away; life abroad or in retreat."], [2, 12, "hard", "What is earned is spent; savings are hard to hold."], [3, 12, "hard", "Effort is wasted or spent far away; distance from brothers."], [4, 12, "hard", "Leaves the home land; property is sold or lost."], [5, 12, "hard", "Cost or distance through children; turns to worship."],
  [7, 12, "hard", "Distance or expense in marriage; a partner from far away."], [9, 12, "hard", "Fortune is found abroad or spent on pilgrimage; father is distant."], [10, 12, "hard", "Work abroad or behind the scenes; losses in position."], [11, 12, "hard", "Gains are spent as fast as they come."],
  [6, 8, "mixed", "Two evils exchange: after illness or danger, sudden victory over enemies."], [6, 12, "mixed", "Two evils exchange: debts and rivals are spent out, and relief follows loss."], [8, 12, "mixed", "Two evils exchange: crisis ends in release, and hidden matters profit."],
];
for (const [a, b, tone, says] of EXCHANGES) {
  const name = [a, b].some((h) => DUSTHANA.includes(h)) ? "Dainya Parivartana" : a === 3 || b === 3 ? "Khala Parivartana" : "Maha Parivartana", topic = ["", "self", "wealth", "siblings", "home", "children", "rivals", "marriage", "longevity", "fortune", "work", "gains", "release"];
  P(`parivartana_${a}-${b}`, name, `${topic[a]} ${topic[b]}`, tone, says, (k) => k.exchange(k.lord(a), k.lord(b)) && `${a}L%${b}L`, undefined, "lord");
}

// Renunciation: four or more of the seven in one sign, named by the strongest of them.
([["Su", "Vanaprastha", "a hermit of the hills and rivers who worships the Sun and fire"], ["Mo", "Vriddha Shravaka", "a skull-bearing or Shaiva ascetic bound by vows"], ["Ma", "Shakya", "a red-robed monk, severe and skilled"], ["Me", "Ajivika", "a one-staff wanderer, learned and eloquent"], ["Ju", "Bhikshu", "a begging monk given to study and sacrifice"],
  ["Ve", "Charaka", "a wandering ascetic who carries the wheel"], ["Sa", "Nirgrantha", "a naked ascetic of harsh discipline"]] as [Graha, string, string][])
  .forEach(([g, name, who]) => P("pravrajya_" + g.toLowerCase(), "Pravrajya", "release", "mixed", `Turns from the world: ${who} (${name}).`, (k) => { const w = k.inSign(k.sign(g), SEVEN); return w.length > 3 && k.strongest(w) === g && [...w, `${list(k, w)} share ${k.signName(k.sign(g))}, ${k.name(g)} the strongest`]; }));

P("lagnadhi", "Lagnadhi", "fame learning work", "good", "Great, learned and happy, with authority over others.", (k) => GENTLE.every((g) => [6, 7, 8].includes(k.h(g))) && "Me Ju Ve");
P("papadhi", "Papadhi", "rivals work", "mixed", "Power won by force and held against enemies; unease behind it.", (k) => FIERCE.every((g) => [6, 7, 8].includes(k.h(g, "Mo"))) && ["Mo", ...FIERCE, "All three are 6th, 7th or 8th from the Moon"]);
P("ekavali", "Ekavali", "fame work", "good", "The planets run in one unbroken chain: a great person, or head of a people.", (k) => { const s = housesOf(k), from = s.find((h) => !s.includes(mod(h - 2, 12) + 1)); return s.length > 4 && from !== undefined && same(s, run(from, s.length)) && [...SEVEN, `They fill ${s.length} houses in a row`]; });
P("chamara_a", "Chamara", "fame longevity learning", "good", "Of royal standing, eloquent, learned and long-lived.", (k) => k.exalted(k.lord(1)) && k.kendra(k.lord(1)) && k.lord(1) !== "Ju" && k.sees("Ju", k.lord(1)) && "1L Ju>1L");
P("chamara_b", "Chamara", "fame longevity learning", "good", "Of royal standing, eloquent, learned and long-lived.", (k) => { const h = [1, 7, 9, 10].find((n) => k.in(n, "As", k.softs).length > 1); return h !== undefined && each(k.in(h, "As", k.softs)); });
P("khadga", "Khadga", "wealth learning", "good", "Wealthy, fortunate, learned in the sciences, skilful and grateful.", (k) => k.exchange(k.lord(2), k.lord(9)) && angleOrTrine(k, k.lord(1)) && "2L%9L 1L");
P("kalpadruma", "Kalpadruma", "fortune wealth fame", "good", "Every comfort and every wish, rule, piety and kindness.", (k) => { const a = k.lord(1), b = k.host(a), c = k.host(b), d = navLord(k, c); return [a, b, c, d].every((g) => angleOrTrine(k, g) || k.exalted(g)) && new Set([a, b, c, d]).size > 2 && ["1L", b, c, `${k.name(c)} holds a navamsa of ${k.name(d)}`, d]; });
P("kesari", "Arishta Bhanga", "fortune health", "good", "Jupiter in an angle guards the birth: many troubles are turned aside.", (k) => k.kendra("Ju") && !k.unable("Ju") && "Ju");
P("moksha", "Moksha", "release", "good", "Ketu in the last house: a pull towards release and a quiet end to desire.", (k) => k.h("Ke") === 12 && "Ke", undefined, "house");
P("balarishta", "Balarishta", "longevity", "hard", "Danger to life in early childhood.", (k) => { const s = k.seenBy("Mo", FIERCE); return k.dusthana("Mo") && s.length > 0 && !kind(k, "Mo").length && ["Mo", ...s.map((g) => g + ">Mo"), "No gentle planet joins or looks at the Moon"]; }, "death");
P("graha-yuddha", "Graha Yuddha", "rivals", "hard", "Two planets at war within one degree: what they stand for is contested in the life.", (k) => { for (const a of FIVE) for (const b of FIVE) if (a < b && k.gap(a, b) < 1 && k.joined(a, b)) return [a, b, `They are ${k.gap(a, b).toFixed(2)} degrees apart`]; return false; });
P("vargottama_lagna", "Vargottama Lagna", "self fame", "good", "The ascendant holds one sign in birth chart and navamsa: a firm constitution and character.", (k) => k.vargottama("As") && "As As@9", undefined, "division");
P("vargottama_chandra", "Vargottama Chandra", "mind fame", "good", "The Moon holds one sign in birth chart and navamsa: a steady mind and lasting support.", (k) => k.vargottama("Mo") && "Mo Mo@9", undefined, "division");
// The two blessed navamsas of each element: fire Libra and Sagittarius, earth Pisces and Taurus, air Pisces and Taurus, water Cancer and Virgo.
const blessed = (k: Kit, x: Graha | "As") => [[6, 8], [11, 1], [11, 1], [3, 5]][k.stuff(x)].includes(k.nav(x));
for (const [x, t] of [["As", "self fortune"], ["Mo", "mind fortune"]] as const) P("pushkara_" + x.toLowerCase(), "Pushkara Navamsa", t, "good", `${x === "As" ? "The ascendant" : "The Moon"} is in a nourishing navamsa: what it stands for is fed and healed.`, (k) => blessed(k, x) && `${x} ${x}@9`, undefined, "division");
P("sangha_4", "Chatur Graha", "mind fortune", "mixed", "Four planets share one house: one field of life draws all the strength and all the strain.", (k) => { const g = SEVEN.find((x) => k.inSign(k.sign(x), SEVEN).length === 4); return !!g && each(k.inSign(k.sign(g), SEVEN)); });
P("sangha_5", "Pancha Graha", "mind fortune release", "mixed", "Five or more planets share one house: a life given to one thing, with hardship or renunciation.", (k) => { const g = SEVEN.find((x) => k.inSign(k.sign(x), SEVEN).length > 4); return !!g && each(k.inSign(k.sign(g), SEVEN)); });
P("prema-vivaha", "Prema Vivaha", "marriage", "good", "Marriage by own choice: the houses of love and of marriage are bound.", (k) => k.lord(5) !== k.lord(7) && k.bound(k.lord(5), k.lord(7)) && (k.exchange(k.lord(5), k.lord(7)) ? "5L%7L" : "5L&7L"));
P("videsha", "Videsha", "travel", "mixed", "Lives or earns in a foreign country.", (k) => { const g = [9, 7, 1].filter((h) => k.lord(h) !== k.lord(12) && (k.bound(k.lord(h), k.lord(12)) || k.h(k.lord(h)) === 12)); return k.h(k.lord(1)) === 12 || k.exchange(k.lord(9), k.lord(12)) || g.length > 1 ? ["12L", ...[...new Set([...g, ...(k.h(k.lord(1)) === 12 ? [1] : [])])].map((h) => h + "L")] : false; });

// Nadi readings: two planets in one sign or in signs a trine apart are taken as joined; the houses do not matter.
const NADI: [Graha, Graha, string, Tone, string][] = [
  ["Su", "Mo", "father mother travel", "good", "Father and mother both shape the life; standing comes through the public, and homes change."], ["Su", "Ma", "father character", "mixed", "A bold, stubborn father or child; authority through land, arms or engineering."], ["Su", "Me", "learning father", "good", "Educated, with a clever father; gains from writing, accounts or official papers."],
  ["Su", "Ju", "fame children", "good", "Respected and upright; favour of elders and government, and a child of note."], ["Su", "Ve", "marriage wealth", "mixed", "A spouse of respected family and money with honour; pride strains the bond."], ["Su", "Sa", "father work", "mixed", "Work tied to government or the father's line; father and child differ."],
  ["Su", "Ra", "father fame", "hard", "The father meets setbacks; honour is clouded, with foreign or political links."], ["Su", "Ke", "father release", "mixed", "A father inclined to religion; fame through healing or faith, and disputes with authority."], ["Mo", "Ma", "mother wealth", "mixed", "A strong-willed mother and a quick temper; money from property, liquids or machines."],
  ["Mo", "Me", "mind learning", "mixed", "Love of learning and fancy; a changeable mind, and blame that is not deserved."], ["Mo", "Ju", "travel fame", "good", "Kind and well travelled; respected away from the birthplace."], ["Mo", "Ve", "home wealth", "mixed", "Comfort and art; money flows in and out, and two women in the home disagree."],
  ["Mo", "Sa", "work travel", "mixed", "Work that moves from place to place; worry, and a job away from home."], ["Mo", "Ra", "mind mother", "hard", "Fears and deception; care for the mother's health, and journeys abroad."], ["Mo", "Ke", "mind release", "mixed", "A troubled mind that turns to devotion; a devout mother."],
  ["Ma", "Me", "learning rivals", "mixed", "Technical study; disputes with friends or over land and papers."], ["Ma", "Ju", "character home", "good", "Energetic and respected in own circle; property and leadership."], ["Ma", "Ve", "marriage", "mixed", "Strong attraction and passion; property through the partner."],
  ["Ma", "Sa", "work", "mixed", "Technical or mechanical work, with friction and heavy labour."], ["Ma", "Ra", "health siblings", "hard", "Accidents, trouble for brothers, and work with great machines."], ["Ma", "Ke", "siblings health", "mixed", "A religious or distant brother; injuries, and a gift for healing or electricity."],
  ["Me", "Ju", "learning mind", "good", "Intelligent, a teacher, writer or adviser."], ["Me", "Ve", "wealth learning", "good", "Money from art, trade and education; pleasant company and land."], ["Me", "Sa", "work", "good", "Trade, agency or accounts as a livelihood."],
  ["Me", "Ra", "mind learning", "mixed", "Shrewd, with foreign tongues and hidden motives; trouble of the nerves or skin."], ["Me", "Ke", "learning release", "mixed", "Astrology, research and secret knowledge; a break in schooling."], ["Ju", "Ve", "marriage wealth", "good", "Wealth, a good marriage and comfort, with two kinds of advice to choose between."],
  ["Ju", "Sa", "work fame", "good", "Honoured in the profession; good guidance and right conduct in work."], ["Ju", "Ra", "character health", "mixed", "Large ambitions and unusual beliefs; trouble with breathing."], ["Ju", "Ke", "release wealth", "good", "Scriptural learning and inner growth; great wealth held lightly."],
  ["Ve", "Sa", "marriage wealth work", "good", "Wealth grows after marriage; work in art, finance, vehicles or luxury."], ["Ve", "Ra", "marriage", "mixed", "An unusual or foreign partner, luxury, and talk about it."], ["Ve", "Ke", "marriage release", "hard", "Delay or distance in marriage; money goes to religious ends."],
  ["Sa", "Ra", "work travel", "hard", "Heavy and irregular work, foreign employers or machines."], ["Sa", "Ke", "work release", "mixed", "Work in law, healing or religion; breaks in employment and discontent."],
];
for (const [a, b, topics, tone, says] of NADI) P(`nadi_${a.toLowerCase()}-${b.toLowerCase()}`, undefined, topics, tone, says, (k) => [1, 5, 9].includes(k.h(b, a)) && [a, b, k.joined(a, b) ? "They share one sign" : "They are in signs a trine apart, which the Nadi readers count as joined"], undefined, "pair");

export const RULES: BookRule[] = BOOK;
