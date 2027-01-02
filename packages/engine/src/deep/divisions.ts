/** Divisional charts in full: every named way of counting them, the ruling deity and name of each part, where a part begins and ends,
 * how long a point stays in it, and the old lists built on the divisions (Parijata and the rest, decanate forms, pushkara, 22nd and 64th).
 * BPHS verses are numbered as in Santhanam's edition, ch. 6. The default scheme of every chart gives the same sign as `vargaSign` in vargas.ts. */
import type { Ephemeris } from "../ephemeris.ts";
import { angles } from "../sky.ts";
import { diff, mod, norm360, sep } from "../angle.ts";
import { MORE_VARGAS, VARGAS } from "../vargas.ts";
import { compound, element, EXALT, GRAHA_NAMES, GRAHAS, houseFrom, isOdd, LORDS, modality, MOOLA, natural, signOf, degIn, type Dignity, type Graha } from "../zodiac.ts";
import { grahaLon, type Chart } from "../chart.ts";
import { wars } from "../shadbala.ts";
import { arudha } from "../jaimini.ts";

// ---------------------------------------------------------------- ways of counting

/** Sign (0-11) ruled by part k (from 0) of sign s. */
type To = (s: number, k: number) => number;
interface Rule { id: string; name: string; source: string; to: To; /** Degrees where the parts begin, when they are not equal; the last entry is 30. */ edges?: (s: number) => number[] }
export interface SchemeInfo { id: string; name: string; source: string; /** An earlier scheme of the same chart that gives the same sign for every part. */ sameAs: string | null; equalParts: boolean }
export interface DivisionInfo { n: number; name: string; about: string; /** parashara: one of the sixteen; extra: the other seven in common use; fine: 150 and 300; other: any other number. */ group: "parashara" | "extra" | "fine" | "other"; schemes: SchemeInfo[] }

const on = (start: (s: number) => number): To => (s, k) => mod(start(s) + k, 12);
const evenBack = (odd: (s: number) => number, even: (s: number) => number): To => (s, k) => mod(isOdd(s) ? odd(s) + k : even(s) - k, 12);
const byKind = (...x: number[]) => (s: number) => x[modality(s)], byElement = (...x: number[]) => (s: number) => x[element(s)], self = (s: number) => s;
const edgeList = (...to: number[]) => [0, ...to];

/** Signs strong by day: Leo to Scorpio, Aquarius, Pisces. Each of the five planets with two signs has one of each kind (P. V. R. Narasimha Rao's paper on the Kashinatha hora). */
const DAY_STRONG = [4, 5, 6, 7, 10, 11];
const solarHora = (s: number, k: number) => isOdd(s) === (k === 0);
const signByHora = (lord: Graha, solar: boolean) => { const own = LORDS.flatMap((l, i) => (l === lord ? [i] : [])); return own.find((i) => DAY_STRONG.includes(i) === solar) ?? own[0]; };

/** Navamsas of the Kalachakra: the padas of the first three stars of each six run Aries to Pisces, those of the next three
 * Scorpio, Libra, Virgo, Cancer, Leo, Gemini, Taurus, Aries, Pisces, Aquarius, Capricorn, Sagittarius (BPHS, chapter on the Kalachakra dasha). */
const KALA = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 7, 6, 5, 3, 4, 2, 1, 0, 11, 10, 9, 8];
const kalachakra: To = (s, k) => KALA[(s * 9 + k) % 24];
const again = (a: To, na: number, b: To, nb: number): To => (s, k) => b(a(s, Math.floor(k / nb)), k % nb);

const GENERIC = (n: number, base: To): Rule[] => [
  { id: "cyclic", name: "Parivritti (cyclic)", source: "parts run on through the zodiac from 0 Aries without a break", to: (s, k) => (s * n + k) % 12 },
  { id: "cyclic-reversed", name: "Parivritti, even signs reversed", source: "the cyclic parts, read from the end in even signs", to: (s, k) => (s * n + (isOdd(s) ? k : n - 1 - k)) % 12 },
  { id: "somanatha", name: "Somanatha", source: "odd signs count forward from Aries, taken one after another; even signs count backward from Pisces", to: (s, k) => mod(isOdd(s) ? (s / 2) * n + k : 11 - ((s - 1) / 2) * n - k, 12) },
  { id: "even-reversed", name: "First rule, even signs reversed", source: "the signs of the first rule in the opposite order in even signs", to: (s, k) => base(s, isOdd(s) ? k : n - 1 - k) },
  { id: "self", name: "From the sign itself", source: "every sign counts from itself", to: on(self) },
  { id: "self-even-back", name: "From the sign itself, even signs backward", source: "odd signs forward and even signs backward, both from themselves", to: evenBack(self, self) },
  { id: "aries", name: "From Aries", source: "every sign counts from Aries", to: on(() => 0) },
];

const PAR = (v: string) => "BPHS 6." + v;
const TRIM = { odd: { to: [0, 10, 8, 2, 6], edges: edgeList(5, 10, 18, 25, 30) }, even: { to: [1, 5, 11, 9, 7], edges: edgeList(5, 12, 20, 25, 30) } };
/** The 150 unequal nadiamshas: a new part begins wherever a part of any of Parashara's sixteen charts begins. Exactly 149 such points lie inside a sign. */
export const NADI_EDGES: number[] = (() => {
  const all = VARGAS.filter((v) => v.n !== 30).flatMap((v) => Array.from({ length: v.n }, (_, k) => (k * 30) / v.n)).sort((a, b) => a - b);
  return [...all.filter((x, i) => i === 0 || x - all[i - 1] > 1e-9), 30];
})();

const OWN: Record<number, Rule[]> = {
  1: [{ id: "parashara", name: "Rashi", source: PAR("2-4"), to: self }],
  2: [
    { id: "parashara", name: "Parashara (Leo and Cancer only)", source: PAR("5-6"), to: (s, k) => (solarHora(s, k) ? 4 : 3) },
    { id: "kashinatha", name: "Kashinatha", source: "the day-strong sign of the sign's lord in the Sun's half, the night-strong one in the Moon's half; school of Achyuta Dasa, described by P. V. R. Narasimha Rao", to: (s, k) => signByHora(LORDS[s], solarHora(s, k)) },
    { id: "raman", name: "B. V. Raman", source: "first half to the sign's lord and second to the lord of the 11th (Brihat Jataka 1.12, the view of Garga's school), in the sign of that lord that suits the Sun's or the Moon's half", to: (s, k) => signByHora(LORDS[(s + 10 * k) % 12], solarHora(s, k)) },
    { id: "garga", name: "Garga (sign and 11th)", source: "Brihat Jataka 1.12: the two halves belong to the sign and to the 11th from it", to: (s, k) => (s + 10 * k) % 12 },
    { id: "samasaptaka", name: "Samasaptaka (sign and 7th)", source: "the sign and its 7th; later teachers also call this the Jagannatha hora. No old verse seen", to: (s, k) => (s + 6 * k) % 12 },
    { id: "manduka", name: "Manduka (sign and 3rd)", source: "the sign and its 3rd, after modern teachers. No old verse seen", to: (s, k) => (s + 2 * k) % 12 },
  ],
  3: [
    { id: "parashara", name: "Parashara", source: PAR("7-8") + ": the sign, its 5th and its 9th", to: (s, k) => (s + 4 * k) % 12 },
    { id: "jagannatha", name: "Jagannatha", source: "the movable, fixed and dual sign of the same element, always from the movable one", to: (s, k) => ([0, 9, 6, 3][element(s)] + 4 * k) % 12 },
    { id: "garga", name: "Garga (sign, 12th, 11th)", source: "Brihat Jataka 1.12, the view of Garga's school", to: (s, k) => mod(s - k, 12) },
  ],
  4: [{ id: "parashara", name: "Parashara", source: PAR("9") + ": the sign and its 4th, 7th and 10th", to: (s, k) => (s + 3 * k) % 12 }],
  5: [{ id: "parashara", name: "Traditional", source: "odd signs Aries, Aquarius, Sagittarius, Gemini, Libra; even signs Taurus, Virgo, Pisces, Capricorn, Scorpio (the lords of the trimshamsha)", to: (s, k) => (isOdd(s) ? [0, 10, 8, 2, 6] : [1, 5, 11, 9, 7])[k] }],
  6: [{ id: "parashara", name: "Traditional", source: "odd signs from Aries, even signs from Libra", to: on((s) => (isOdd(s) ? 0 : 6)) }],
  7: [
    { id: "parashara", name: "Parashara", source: PAR("10-11") + ": odd signs from themselves, even signs from their 7th", to: on((s) => (isOdd(s) ? s : s + 6)) },
    { id: "seventh-back", name: "Even signs backward from the 7th", source: "the same start, counted backward in even signs", to: evenBack(self, (s) => s + 6) },
  ],
  8: [{ id: "parashara", name: "Traditional", source: "movable signs from Aries, fixed from Sagittarius, dual from Leo", to: on(byKind(0, 8, 4)) }],
  9: [
    { id: "parashara", name: "Parashara", source: PAR("12"), to: on(byElement(0, 9, 6, 3)) },
    { id: "krishna-mishra", name: "Krishna Mishra", source: "the same nine signs, read from the last to the first in even signs", to: (s, k) => ([0, 9, 6, 3][element(s)] + (isOdd(s) ? k : 8 - k)) % 12 },
    { id: "nadi", name: "Nadi navamsha (Rangacharya, Sanjay Rath)", source: "the same starting sign, counted backward in even signs", to: evenBack(byElement(0, 9, 6, 3), byElement(0, 9, 6, 3)) },
    { id: "kalachakra", name: "Kalachakra", source: "the signs given to the star quarters for the Kalachakra dasha in BPHS", to: kalachakra },
  ],
  10: [
    { id: "parashara", name: "Parashara", source: PAR("13-14") + ": odd signs from themselves, even signs from their 9th", to: on((s) => (isOdd(s) ? s : s + 8)) },
    { id: "ninth-back", name: "Even signs backward from the 9th", source: "the same start, counted backward in even signs", to: evenBack(self, (s) => s + 8) },
    { id: "reverse-ninth-back", name: "Even signs backward from the 9th counted backward", source: "even signs start from the 9th taken in reverse (the 5th) and go backward", to: evenBack(self, (s) => s + 4) },
  ],
  11: [
    { id: "rath", name: "Sanjay Rath", source: "as many signs before Aries as the sign lies after it, then forward", to: on((s) => 12 - s) },
    { id: "raman", name: "B. V. Raman", source: "backward from the 12th of the sign", to: (s, k) => mod(s + 11 - k, 12) },
  ],
  12: [{ id: "parashara", name: "Parashara", source: PAR("15"), to: on(self) }],
  16: [{ id: "parashara", name: "Parashara", source: PAR("16"), to: on(byKind(0, 4, 8)) }],
  20: [{ id: "parashara", name: "Parashara", source: PAR("17-21"), to: on(byKind(0, 8, 4)) }],
  24: [
    { id: "parashara", name: "Parashara", source: PAR("22-23") + ": odd signs from Leo, even signs from Cancer", to: on((s) => (isOdd(s) ? 4 : 3)) },
    { id: "cancer-back", name: "Even signs backward from Cancer", source: "the same start, counted backward in even signs", to: evenBack(() => 4, () => 3) },
    { id: "leo", name: "All signs from Leo", source: "even signs reversed twice over, so that they too start from Leo", to: on(() => 4) },
  ],
  27: [{ id: "parashara", name: "Parashara", source: PAR("24-26"), to: on(byElement(0, 3, 6, 9)) }],
  30: [
    { id: "parashara", name: "Parashara (five unequal parts)", source: PAR("27-28"), to: (s, k) => (isOdd(s) ? TRIM.odd : TRIM.even).to[k], edges: (s) => (isOdd(s) ? TRIM.odd : TRIM.even).edges },
  ],
  40: [{ id: "parashara", name: "Parashara", source: PAR("29-30") + ": odd signs from Aries, even signs from Libra", to: on((s) => (isOdd(s) ? 0 : 6)) }],
  45: [{ id: "parashara", name: "Parashara", source: PAR("31-32"), to: on(byKind(0, 4, 8)) }],
  60: [{ id: "parashara", name: "Parashara", source: PAR("33-41") + ": counted from the sign itself", to: on(self) }],
  81: [
    { id: "parashara", name: "Navamsha of the navamsha", source: "the ninth part of the ninth part", to: again(on(byElement(0, 9, 6, 3)), 9, on(byElement(0, 9, 6, 3)), 9) },
    { id: "kalachakra", name: "Kalachakra navamsha of itself", source: "the Kalachakra navamsha taken twice", to: again(kalachakra, 9, kalachakra, 9) },
  ],
  108: [
    { id: "parashara", name: "Dwadashamsha of the navamsha", source: "the twelfth part of the ninth part", to: again(on(byElement(0, 9, 6, 3)), 9, on(self), 12) },
    { id: "ninth-of-twelfth", name: "Navamsha of the dwadashamsha", source: "the ninth part of the twelfth part", to: again(on(self), 12, on(byElement(0, 9, 6, 3)), 9) },
  ],
  144: [{ id: "parashara", name: "Dwadashamsha of itself", source: "the twelfth part of the twelfth part", to: again(on(self), 12, on(self), 12) }],
  150: [
    { id: "self", name: "From the sign itself", source: "every sign counts from itself", to: on(self) },
    { id: "deva-keralam", name: "Deva Keralam, equal parts", source: "Deva Keralam 5729-5730: movable signs forward from Aries, fixed signs backward from Taurus, dual signs forward from Gemini", to: (s, k) => mod(modality(s) === 1 ? 1 - k : modality(s) + k, 12) },
    { id: "deva-keralam-unequal", name: "Deva Keralam, unequal parts", source: "the same order, with the parts cut wherever a part of any of the sixteen charts begins", to: (s, k) => mod(modality(s) === 1 ? 1 - k : modality(s) + k, 12), edges: () => NADI_EDGES },
    { id: "kind", name: "From Aries, Taurus or Gemini", source: "movable, fixed and dual signs count forward from Aries, Taurus and Gemini", to: on((s) => modality(s)) },
    { id: "fixed-scorpio-back", name: "Fixed signs backward from Scorpio", source: "movable forward from Aries, fixed backward from Scorpio, dual forward from Sagittarius", to: (s, k) => mod(modality(s) === 1 ? 7 - k : byKind(0, 7, 8)(s) + k, 12) },
    { id: "fixed-leo-back", name: "Fixed signs backward from Leo", source: "movable forward from Aries, fixed backward from Leo, dual forward from Sagittarius", to: (s, k) => mod(modality(s) === 1 ? 4 - k : byKind(0, 4, 8)(s) + k, 12) },
    { id: "self-fixed-back", name: "From the sign itself, fixed signs backward", source: "every sign from itself, fixed signs going backward", to: (s, k) => mod(modality(s) === 1 ? s - k : s + k, 12) },
  ],
};
const NAMES = new Map<number, { name: string; about: string; group: DivisionInfo["group"] }>([...VARGAS, ...MORE_VARGAS].map((v) => [v.n, { name: v.name, about: v.about, group: v.extra ? "extra" : "parashara" }]));
const FINE: Record<number, [string, string]> = { 150: ["Nadiamsa", "the finest grain of the nadi books"], 300: ["Ardha-nadiamsa", "half a nadiamsa"] };
/** The 23 charts in common use, then the nadiamsha and its half. */
export const DIVISION_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 16, 20, 24, 27, 30, 40, 45, 60, 81, 108, 144, 150, 300];

const made = new Map<number, Rule[]>();
function rules(n: number): Rule[] {
  if (!Number.isInteger(n) || n < 1 || n > 300) throw new Error("A division is a whole number from 1 to 300, not " + n);
  let r = made.get(n);
  if (!r) {
    const own = OWN[n] ?? [], equal = own.find((x) => !x.edges);
    // Without a rule of its own, a chart takes the cyclic one: the sign that (longitude x N) falls in.
    const generic = GENERIC(n, (equal ?? { to: (s: number, k: number) => (s * n + k) % 12 }).to).filter((g) => !own.some((o) => o.id === g.id) && !(g.id === "even-reversed" && !equal) && n > 1);
    made.set(n, (r = [...own, ...generic]));
  }
  return r;
}
function ruleOf(n: number, id?: string): Rule {
  const all = rules(n), r = id === undefined ? all[0] : all.find((x) => x.id === id);
  if (!r) throw new Error(`D${n} has no scheme "${id}". It has: ${all.map((x) => x.id).join(", ")}`);
  return r;
}
const edgesOf = (r: Rule, n: number, s: number) => r.edges?.(s) ?? Array.from({ length: n + 1 }, (_, k) => (k * 30) / n);
const partsOf = (r: Rule, n: number, s: number) => (r.edges ? r.edges(s).length - 1 : n);
/** What can be asked of a division: its name, use, and every scheme with its rule in words. The first scheme is the default. */
export function divisionInfo(n: number): DivisionInfo {
  const v = NAMES.get(n), all = rules(n);
  const same = (a: Rule, b: Rule) => !a.edges && !b.edges && Array.from({ length: 12 * n }, (_, i) => a.to(Math.floor(i / n), i % n) === b.to(Math.floor(i / n), i % n)).every(Boolean);
  return {
    n, name: v?.name ?? FINE[n]?.[0] ?? "D-" + n, about: v?.about ?? FINE[n]?.[1] ?? "", group: v?.group ?? (FINE[n] ? "fine" : "other"),
    schemes: all.map((r, i) => ({ id: r.id, name: r.name, source: r.source, sameAs: all.slice(0, i).find((q) => same(q, r))?.id ?? null, equalParts: !r.edges })),
  };
}
export const divisions = (): DivisionInfo[] => DIVISION_NUMBERS.map(divisionInfo);

/** Any chart from 1 to 300 built by hand: where each sign starts (from Aries, or from itself) and how far on, by the kind of sign.
 * "1/7" means odd signs from the 1st and even signs from the 7th; "1/5/9" movable, fixed, dual; "1/4/7/10" fire, earth, air, water. */
export type BuilderStart = "1" | "1/7" | "1/9" | "1/5" | "1/11" | "1/3" | "1/5/9" | "1/9/5" | "1/4/7/10" | "1/10/7/4";
export interface Builder { base: "aries" | "sign"; start: BuilderStart; /** Even signs: forward (default), backward from the same start, or the same signs in reverse order. */ even?: "forward" | "backward" | "reversed" }
function built(n: number, b: Builder): Rule {
  const go = b.start.split("/").map((x) => +x - 1), pick = (s: number) => go[go.length === 1 ? 0 : go.length === 2 ? s % 2 : go.length === 3 ? modality(s) : element(s)];
  const start = (s: number) => (b.base === "sign" ? s : 0) + pick(s), way = b.even ?? "forward";
  return { id: "built", name: `Built: from ${b.base === "sign" ? "the sign itself" : "Aries"}, ${b.start}${way === "forward" ? "" : ", even signs " + way}`, source: "chosen by the user", to: (s, k) => mod(isOdd(s) || way === "forward" ? start(s) + k : way === "backward" ? start(s) - k : start(s) + n - 1 - k, 12) };
}

// ---------------------------------------------------------------- one point in one division

export interface PartPlace {
  sign: number;
  /** Which part of the sign, from 1, and how many there are. */
  part: number; parts: number;
  /** Zodiac degrees where the part begins and ends. */
  from: number; to: number;
  /** Degrees into the part when it is stretched to a whole sign of 30. */
  deg: number;
  /** True when parts run backward through the zodiac here; some programs then count `deg` from the far end, as 30 - deg. */
  backward: boolean;
  /** The other divisional longitude: the whole longitude multiplied by N. Its sign is that of the cyclic scheme. */
  byN: number;
}
const EPS = 1e-10;
function place(r: Rule, n: number, lon: number): PartPlace {
  const s = signOf(lon), d = degIn(lon), e = r.edges?.(s);
  const parts = partsOf(r, n, s), k = e ? e.findLastIndex((x, i) => i < parts && d + EPS >= x) : Math.min(n - 1, Math.floor((d * n) / 30 + EPS));
  const a = e ? e[k] : (k * 30) / n, b = e ? e[k + 1] : ((k + 1) * 30) / n, sign = r.to(s, k), j = k > 0 ? k - 1 : Math.min(1, parts - 1);
  const step = mod(j < k ? sign - r.to(s, j) : r.to(s, j) - sign, 12);
  return { sign, part: k + 1, parts, from: s * 30 + a, to: s * 30 + b, deg: Math.min(Math.max(0, ((d - a) / (b - a)) * 30), 30 - 1e-9), backward: step === 11, byN: norm360(lon * n) };
}
export interface DivisionChoice { scheme?: string; builder?: Builder; /** Read this division inside another one: D-m of D-n. */ of?: { n: number; scheme?: string; builder?: Builder } }
function locate(n: number, lon: number, o: DivisionChoice): PartPlace {
  const r = o.builder ? built(n, o.builder) : ruleOf(n, o.scheme);
  if (!o.of) return place(r, n, lon);
  const outer = place(o.of.builder ? built(o.of.n, o.of.builder) : ruleOf(o.of.n, o.of.scheme), o.of.n, lon), inner = place(r, n, outer.sign * 30 + outer.deg);
  const width = (outer.to - outer.from) / 30, at = (x: number) => outer.from + (x - outer.sign * 30) * width;
  return { ...inner, from: at(inner.from), to: at(inner.to), byN: norm360(lon * n * o.of.n) };
}
/** Where one longitude falls in D-n. */
export const divisionOf = (n: number, lon: number, choice: DivisionChoice = {}): PartPlace => locate(n, norm360(lon), choice);

// ---------------------------------------------------------------- names and deities of the parts

const W = (s: string) => s.split(" ");
const DIKPALA = W("Indra Agni Yama Nirriti Varuna Vayu Kubera Ishana Brahma Ananta"), SEVEN_SEAS = ["Kshara (salt)", "Kshira (milk)", "Dadhi (curd)", "Ghrita (ghee)", "Ikshurasa (cane juice)", "Madya (wine)", "Shuddha-jala (pure water)"];
const D20_ODD = W("Kali Gauri Jaya Lakshmi Vijaya Vimala Sati Tara Jvalamukhi Shveta Lalita Bagalamukhi Pratyangira Shachi Raudri Bhavani Varada Jaya Tripura Sumukhi");
const D20_EVEN = W("Daya Medha Chhinnashirsha Pishachini Dhumavati Matangi Bala Bhadra Aruna Anala Pingala Chhuchchhuka Ghora Varahi Vaishnavi Sita Bhuvaneshi Bhairavi Mangala Aparajita");
const D24 = W("Skanda Parshudhara Anala Vishvakarma Bhaga Mitra Maya Antaka Vrishadhvaja Govinda Madana Bhima");
const D27 = ["Ashvini Kumaras", "Yama", "Agni", "Brahma", "Chandra", "Rudra", "Aditi", "Brihaspati", "Sarpa", "Pitris", "Bhaga", "Aryama", "Surya", "Tvashta", "Vayu", "Indra and Agni", "Mitra", "Indra", "Nirriti", "Apas (water)", "Vishvedevas", "Govinda", "Vasus", "Varuna", "Ajapada", "Ahirbudhnya", "Pusha"];
const D40 = W("Vishnu Chandra Marichi Tvashta Dhata Shiva Ravi Yama Yaksha Gandharva Kala Varuna"), TRIMURTI = W("Brahma Shiva Vishnu"), D30 = W("Agni Vayu Indra Kubera Varuna");
/** The sixty shashtiamshas as they run in odd signs (BPHS 6.33-41); even signs take them from the sixtieth back. */
export const SHASHTIAMSHAS = W("Ghora Rakshasa Deva Kubera Yaksha Kinnara Bhrashta Kulaghna Garala Agni Maya Purishaka Apampati Marutvan Kala Sarpa Amrita Indu Mridu Komala Heramba Brahma Vishnu Maheshvara Deva Ardra Kalinasha Kshitisha Kamalakara Gulika Mrityu Kala Davagni Ghora Yama Kantaka Sudha Amrita Purnachandra Vishadagdha Kulanasha Vamshakshaya Utpata Kala Saumya Komala Shitala Karaladamshtra Chandramukhi Pravina Kalapavaka Dandayudha Nirmala Saumya Krura Atishitala Amrita Payodhi Bhramana Chandrarekha");
const BAD60 = new Set([1, 2, 7, 8, 9, 10, 11, 12, 15, 16, 30, 31, 32, 33, 34, 35, 36, 40, 41, 42, 43, 44, 48, 51, 52, 55, 59]);
// Phaladeepika 3.5 counts by place, not by name, in a letter code: "dhuli" is 39, which Deva Keralam 5769 names Visha (poison). PyJHora's list lacks it.
const BAD60_PHALA = new Set([1, 2, 8, 9, 10, 11, 12, 15, 16, 30, 31, 32, 33, 34, 35, 39, 40, 42, 43, 44, 48, 51, 52, 59]);
/** The 150 nadiamshas, from the verses of the Chandra Kala Nadi manuscript at the Adyar Library (printed by C. S. Patel). */
export const NADIAMSHAS = W("Vasudha Vaishnavi Brahmi Kalakuta Shankari Sudhakari Sama Saumya Sura Maya Manohara Madhvi Manjusvana Ghora Kumbhini Kutila Prabha Para Payasvini Mala Jagati Jarjhara Dhruva Musala Mudgara Pasha Champaka Damaka Mahi Kalusha Kamala Kanta Kala Karikara Kshama Durdhara Durbhaga Vishva Vishirna Vikata Avila Viprabha Sukhada Snigdha Sodara Surasundari Amritaplavini Kala Kamadhuk Karavirani Gahvara Kundini Raudra Vishakhya Vishanashini Nirmada Shitala Nimna Prita Priyavardhini Managhna Durbhaga Chitra Chitrini Chiranjivini Bhupa Gadahara Nala Nalini Nirmala Nadi Sudhamritamshu Kalushankura Trailokyamohanakari Mahamari Sushitala Sukhada Suprabha Shobha Shobhana Shivada Shiva Bala Jvala Gada Gadha Nutana Sumanohara Somavalli Somalata Mangala Mudrika Kshudha Mokshapavarga Valaya Navanita Nishakari Nivritti Nigada Sara Sangita Samada Sabha Vishvambhara Kumari Kokila Kunjarakriti Aindra Svaha Svara Brahmi Prita Rakshajalaplava Varuni Madira Maitri Harini Harini Marut Dhananjaya Dhanakari Dhanada Kachchhapa Ambuja Mamshani Shulini Raudri Shiva Shivakari Kala Kunda Mukunda Bharata Hasita Kadali Smara Kandala Kokila Papa Kamini Kalashodbhava Viraprasu Sangara Shatayajna Shatavari Prahvi Patalini Naga Pankaja Parameshvari");
/** The same 150 as printed in Santhanam's Deva Keralam (verses 5729-5730), which splits some names and joins others, so that many numbers differ by one or two.
 * Numbers 44-50 and 82-94 are illegible in our copy and are filled from the verses, where the count of missing names fits exactly. */
export const NADIAMSHAS_SANTHANAM = W("Vasudha Vaishnavi Brahmi Kalakuta Shankari Sudhakarasama Saumya Sura Maya Manohara Madhavi Manjusvana Ghora Kumbhini Kutila Prabha Para Payasvini Mala Jagati Jarjari Dhruva Musala Mudgara Pasha Champaka Damini Mahi Kalusha Kamala Kantha Kala Karikara Kshama Durdhara Durbhaga Vishva Vishirna Vihvala Anila Bhima Sukhaprada Snigdha Sodara Surasundari Amritaplavini Karala Kamadhuk-karavirani Gahvara Kundini Kantha Vishakhya Vishanashini Nirmada Shitala Nimna Prita Priyavardhani Managhna Durbhaga Chitra Vichitra Chiranjivini Bhupa Gadahara Nala Galavi Nirmala Nadi Sudha Amritamshuga Kali Kalika Kalushankura Trailokyamohanakari Mahamaya Sushitala Sukhada Suprabha Shobha Shobhana Shivada Shiva Bala Jvala Gada Gadha Nutana Sumanohara Somavalli Somalata Mangala Mudrika Kshudha Mela Apavarga Pashyatha Navanita Nishachari Nivritti Nirgatha Sara Samaga Samada Sama Vishvambhara Kumari Kokila Kunjarakriti Indra Svaha Svadha Vahni Pita Yaksha Achalaprabha Sarini Madhura Maitri Harini Harini Maruta Dhananjaya Dhanakari Dhanada Kachchhapa Ambuja Ishani Shulini Raudri Shivashivakari Kala Kunda Mukunda Bharata Kadali Smara Hasita Kandala Kokila Kamini Kalashodbhava Viraprasu Sangara Shatayajna Shatavari Sragvi Patalini Nagapankaja Parameshvari");

export interface PartName { name: string; /** What the name is: a deity, the sixtieth's own name, or the nadi's. */ kind: "deity" | "name"; /** Number of the name in the odd-sign (or movable-sign) order, from 1. */ order: number;
  /** Shashtiamshas only: gentle or harsh by the sense of the name (BPHS), and by Phaladeepika 3.5, which goes by place and turns the list round in even signs. */
  nature?: "gentle" | "harsh"; phaladeepika?: "gentle" | "harsh"; /** Nadiamshas only: the name in Santhanam's printed list. */ other?: string }
/** Name or deity of part k (from 1) of sign s. They go with the place of the part in the sign, whatever scheme gives its sign. Null where the old books name none. */
export function partName(n: number, s: number, k: number): PartName | null {
  const odd = isOdd(s), back = (len: number) => (odd ? k - 1 : n - k) % len, deity = (list: string[], i: number): PartName => ({ name: list[i], kind: "deity", order: i + 1 });
  switch (n) {
    case 2: return deity(["Devas (the Sun's half)", "Pitris (the Moon's half)"], solarHora(s, k - 1) ? 0 : 1);
    // "carādayaḥ": by whether the decanate's own sign (the sign, its 5th or 9th) is movable, fixed or dual. Santhanam's English gives them simply in order.
    case 3: return deity(W("Narada Agastya Durvasa"), modality(s + 4 * (k - 1)));
    case 4: return deity(W("Sanaka Sananda Kumara Sanatana"), k - 1);
    case 7: return { ...deity(SEVEN_SEAS, back(7)), kind: "name" };
    case 9: return deity(W("Deva Manushya Rakshasa"), (k - 1 + modality(s)) % 3);
    case 10: return deity(DIKPALA, back(10));
    case 12: return deity(["Ganesha", "Ashvini Kumaras", "Yama", "Sarpa"], (k - 1) % 4);
    case 16: return deity(W("Brahma Vishnu Shiva Surya"), back(4));
    case 20: return deity(odd ? D20_ODD : D20_EVEN, k - 1);
    case 24: return deity(D24, back(12));
    // Santhanam's English reverses these in even signs; the Sanskrit of all three editions (Santhanam, Sharma, Khemaraj 3.74-76) has no such word, so they run straight.
    case 27: return deity(D27, k - 1);
    case 40: return deity(D40, (k - 1) % 12);
    case 45: return deity(TRIMURTI, (k - 1 + modality(s)) % 3);
    case 60: { const i = odd ? k : 61 - k, harsh = BAD60_PHALA.has(k) === odd; return { name: SHASHTIAMSHAS[i - 1], kind: "name", order: i, nature: BAD60.has(i) ? "harsh" : "gentle", phaladeepika: harsh ? "harsh" : "gentle" }; }
    case 150: { const i = [k, 151 - k, ((k + 74) % 150) + 1][modality(s)]; return { name: NADIAMSHAS[i - 1], kind: "name", order: i, other: NADIAMSHAS_SANTHANAM[i - 1] }; }
    default: return null;
  }
}
/** The five unequal trimshamshas carry their own deities, reversed in even signs (BPHS 6.27-28). */
const trimName = (s: number, k: number): PartName => { const i = isOdd(s) ? k - 1 : 5 - k; return { name: D30[i], kind: "deity", order: i + 1 }; };
const nameFor = (n: number, x: { scheme: string; lon: number; part: number; of?: unknown }): PartName | null => (x.of || x.scheme === "built" && n === 30 ? null : n === 30 ? (x.scheme === "parashara" ? trimName(signOf(x.lon), x.part) : null) : partName(n, signOf(x.lon), x.part));

// ---------------------------------------------------------------- a whole divisional chart

export interface Leaves { /** Minutes of clock time since the point entered this part, and until it leaves it. Null: not found within the search. */ earlier: number | null; later: number | null;
  /** Sign of the division on either side. */ before: number; after: number }
export interface DivisionPoint extends PartPlace { id: string; name: string; lon: number; house: number; partName: PartName | null; /** Null for the ascendant and points that are not planets. */ dignity: Dignity | null; vargottama: boolean; /** Null for the outer planets and passed-in points, and for the ascendant of a Moon chart. */ leaves: Leaves | null }
export interface DivisionChart { n: number; name: string; about: string; scheme: { id: string; name: string; source: string }; of: { n: number; name: string; scheme: string } | null; ascSign: number; points: DivisionPoint[]; /** Ids of the points in houses 1 to 12. */ houses: string[][]; signs: Record<Graha, number>; vargottama: string[] }
export interface DivisionOptions extends DivisionChoice {
  /** More points to place, such as upagrahas or special ascendants. */ points?: { id: string; name: string; lon: number }[];
  /** Friendship for the dignity: natural and temporary together (default) or natural alone; the temporary part from the birth chart (default) or from the division itself. */
  relations?: "compound" | "natural"; relationsFrom?: "rashi" | "division";
  /** Work out entering and leaving times (default true). With an ephemeris that covers the days around, planets are traced; without it their speed at birth is used. */
  times?: boolean; eph?: Ephemeris;
}
/** Dignity by sign alone, as divisions are judged: exalted, moolatrikona sign, own, fallen, else the tie with the sign's lord. */
export function signDignity(g: Graha, sign: number, signs: Record<Graha, number>, relations: "compound" | "natural" = "compound"): Dignity {
  if (sign === EXALT[g][0]) return "exalted";
  if (sign === (EXALT[g][0] + 6) % 12) return "debilitated";
  if (MOOLA[g]?.[0] === sign) return "moolatrikona";
  const lord = LORDS[sign];
  if (lord === g || (g === "Ra" && sign === 10) || (g === "Ke" && sign === 7)) return "own";
  return relations === "natural" ? (["enemy", "neutral", "friend"] as const)[natural(g, lord) + 1] : (["great-enemy", "enemy", "neutral", "friend", "great-friend"] as const)[compound(g, lord, signs) + 2];
}
/** Time from `jd` to the edge of a part, walking in steps of `dt` days until the point is outside it. */
/** The most each planet covers in a day, in degrees: the steps of the walk are fitted to it. */
const FASTEST: Partial<Record<Graha, number>> = { Su: 1.02, Ma: 0.8, Me: 2.2, Ju: 0.25, Ve: 1.27, Sa: 0.14, Ra: 0.25, Ke: 0.25 };
function walk(lonAt: (jd: number) => number, jd: number, x: PartPlace, dt: number, steps: number): { min: number; side: 1 | -1 } | null {
  const mid = (x.from + x.to) / 2, half = (x.to - x.from) / 2, inside = (t: number) => sep(lonAt(t), mid) <= half + 1e-9;
  for (let i = 1; i <= steps; i++) if (!inside(jd + i * dt)) {
    let a = jd + (i - 1) * dt, b = jd + i * dt;
    for (let j = 0; j < 40 && Math.abs(b - a) > 1e-8; j++) { const m = (a + b) / 2; if (inside(m)) a = m; else b = m; }
    return { min: Math.abs((a + b) / 2 - jd) * 1440, side: diff(lonAt(b), mid) > 0 ? 1 : -1 };
  }
  return null;
}
const neighbour = (n: number, x: PartPlace, o: DivisionChoice, side: 1 | -1) => locate(n, norm360(side > 0 ? x.to + 1e-7 : x.from - 1e-7), o).sign;
function leaves(c: Chart, id: string, lon: number, n: number, x: PartPlace, o: DivisionOptions): Leaves | null {
  const width = x.to - x.from;
  if (id === "As") {
    if (c.settings.lagna === "moon") return null;
    const asc = (jd: number) => { const a = angles(jd, c.lat, c.lon); return norm360(a.asc - a.dpsi - c.ayan); }, dt = width / 1440;
    return { earlier: walk(asc, c.jdUT, x, -dt, 4000)?.min ?? null, later: walk(asc, c.jdUT, x, dt, 4000)?.min ?? null, before: neighbour(n, x, o, -1), after: neighbour(n, x, o, 1) };
  }
  const p = c.p[id as Graha];
  if (!p) return null;
  const back = p.speed < 0, rate = Math.abs(p.speed), ahead = back ? lon - x.from : x.to - lon, behind = width - ahead;
  const line = (gap: number) => (rate < 1e-6 ? null : (gap / rate) * 1440);
  let earlier = line(behind), later = line(ahead), from: 1 | -1 = back ? 1 : -1, to: 1 | -1 = back ? -1 : 1;
  if (o.eph) {
    const at = (jd: number) => grahaLon(o.eph!, id as Graha, jd, c.settings), dt = Math.min(width / (id === "Mo" ? 60 : 8 * (FASTEST[id as Graha] ?? 1)), 5);
    // Outside the days loaded the ephemeris throws; the straight-line answer then stands.
    const traced = (d: number) => { try { return walk(at, c.jdUT, x, d, 1000); } catch { return null; } }, a = traced(-dt), b = traced(dt);
    // A planet that turns within the part leaves by the side it came in.
    if (a) { earlier = a.min; from = a.side; } if (b) { later = b.min; to = b.side; }
  }
  return { earlier, later, before: neighbour(n, x, o, from), after: neighbour(n, x, o, to) };
}
/** The whole chart of a division: ascendant ("As"), nine planets, the three outer ones, and any points passed in. */
export function divisionChart(c: Chart, n: number, o: DivisionOptions = {}): DivisionChart {
  const info = divisionInfo(n), r = o.builder ? built(n, o.builder) : ruleOf(n, o.scheme), at = (lon: number) => locate(n, norm360(lon), o);
  const all = [{ id: "As", name: "Ascendant", lon: c.asc }, ...GRAHAS.map((g) => ({ id: g as string, name: GRAHA_NAMES[g].en, lon: c.p[g].lon })), ...c.outer.map((x) => ({ id: x.name as string, name: x.name as string, lon: x.lon })), ...(o.points ?? [])];
  const signs = Object.fromEntries(GRAHAS.map((g) => [g, at(c.p[g].lon).sign])) as Record<Graha, number>, ascSign = at(c.asc).sign;
  const points = all.map(({ id, name, lon }): DivisionPoint => {
    const x = at(lon), g = id in c.p ? (id as Graha) : null;
    return { id, name, lon: norm360(lon), ...x, house: houseFrom(x.sign, ascSign), partName: nameFor(n, { scheme: r.id, lon, part: x.part, of: o.of }),
      dignity: g && signDignity(g, x.sign, o.relationsFrom === "division" ? signs : c.signs, o.relations), vargottama: x.sign === signOf(lon), leaves: o.times === false ? null : leaves(c, id, lon, n, x, o) };
  });
  const houses = Array.from({ length: 12 }, (_, i) => points.filter((p) => p.house === i + 1).map((p) => p.id));
  return { n, name: o.of ? `${info.name} of ${divisionInfo(o.of.n).name}` : info.name, about: info.about, scheme: { id: r.id, name: r.name, source: r.source },
    of: o.of ? { n: o.of.n, name: divisionInfo(o.of.n).name, scheme: o.of.builder ? "built" : ruleOf(o.of.n, o.of.scheme).id } : null, ascSign, points, houses, signs, vargottama: n === 1 && !o.of ? [] : points.filter((p) => p.vargottama).map((p) => p.id) };
}
/** For every point, the divisions in which it keeps its birth sign. The ninth is the one meant when no number is given. */
export const vargottamas = (c: Chart, ns: number[] = DIVISION_NUMBERS.filter((n) => n > 1 && n <= 60)): { id: string; divisions: number[]; ninth: boolean }[] =>
  [["As", c.asc] as const, ...GRAHAS.map((g) => [g, c.p[g].lon] as const)].map(([id, lon]) => { const d = ns.filter((n) => divisionOf(n, lon).sign === signOf(lon)); return { id, divisions: d, ninth: divisionOf(9, lon).sign === signOf(lon) }; });

// ---------------------------------------------------------------- Parijata, Uttama and the rest

export type DignityScheme = "shad" | "sapta" | "dasha" | "shodasha";
const SETS: Record<DignityScheme, number[]> = { shad: [1, 2, 3, 9, 12, 30], sapta: [1, 2, 3, 7, 9, 12, 30], dasha: [1, 2, 3, 7, 9, 10, 12, 16, 30, 60], shodasha: VARGAS.map((v) => v.n) };
/** Names for 2, 3, 4 ... good divisions (BPHS 6.42-53). Above six of ten the books differ: Phaladeepika 3.6-9 has Devaloka, Suraloka, Airavata for 7, 8, 9; Jataka Parijata 1.44-46 has Devaloka for 7 and 8 and Airavata for 9. */
const TITLES: Record<DignityScheme, string[]> = {
  shad: W("Kimshuka Vyanjana Chamara Chhatra Kundala"), sapta: W("Kimshuka Vyanjana Chamara Chhatra Kundala Mukuta"),
  dasha: W("Parijata Uttama Gopura Simhasana Paravata Devaloka Brahmaloka Shakravahana Shridhama"),
  shodasha: W("Bhedaka Kusuma Nagapushpa Kanduka Kerala Kalpavriksha Chandanavana Purnachandra Uchchaihshrava Dhanvantari Suryakanta Vidruma Shakrasimhasana Goloka Shrivallabha"),
};
/** What counts as a good division. "own-exalted": exaltation, moolatrikona or own sign, the common practice. "parashara": those, and the signs of the lords of the angles
 * from the arudha of the ascendant (BPHS 6.52). "phaladeepika": those of the first, and a friend's sign (Phaladeepika 3.6). */
export type GoodRule = "own-exalted" | "parashara" | "phaladeepika";
export interface DivisionalDignity { id: Graha; schemes: Record<DignityScheme, { count: number; of: number; name: string | null; good: number[] }>; /** Why the promise is spoiled (BPHS 6.53): "combust", "defeated in war", "debilitated". The same verse adds a planet lying in a bad state such as Shayana; see states.ts. */ spoiled: string[] }
export function divisionalDignities(c: Chart, rule: GoodRule = "own-exalted", schemes: Record<number, string> = {}): DivisionalDignity[] {
  const al = arudha(c, 1), angleLords = [0, 3, 6, 9].map((k) => LORDS[(al + k) % 12]), lost = wars(c).map((w) => w.loser);
  return GRAHAS.map((g) => {
    const good = new Set(SETS.shodasha.filter((n) => {
      const sign = divisionOf(n, c.p[g].lon, { scheme: schemes[n] }).sign, d = signDignity(g, sign, c.signs, "natural");
      return ["exalted", "moolatrikona", "own"].includes(d) || (rule === "phaladeepika" && d === "friend") || (rule === "parashara" && d !== "debilitated" && angleLords.includes(LORDS[sign]));
    }));
    const one = (k: DignityScheme) => { const list = SETS[k].filter((n) => good.has(n)); return { count: list.length, of: SETS[k].length, name: list.length > 1 ? TITLES[k][list.length - 2] : null, good: list }; };
    return { id: g, schemes: { shad: one("shad"), sapta: one("sapta"), dasha: one("dasha"), shodasha: one("shodasha") }, spoiled: [...(c.p[g].combust ? ["combust"] : []), ...(lost.includes(g) ? ["defeated in war"] : []), ...(c.p[g].dignity === "debilitated" ? ["debilitated"] : [])] };
  });
}

// ---------------------------------------------------------------- the 36 decanate forms

export type DecanateKind = "ayudha" | "pasha" | "nigada" | "pakshi" | "sarpa" | "chatushpada" | "kola";
export const DECANATE_KINDS: Record<DecanateKind, string> = { ayudha: "armed", pasha: "a noose", nigada: "fetters", pakshi: "a bird, or bird-faced", sarpa: "a serpent", chatushpada: "four-footed", kola: "boar-faced" };
export interface DecanateForm { sign: number; part: 1 | 2 | 3; figure: string; /** By Phaladeepika 3.13-14. */ kinds: DecanateKind[]; /** What the picture in Brihat Jataka 27 adds. */ also: DecanateKind[]; /** Phaladeepika 3.14: of the kinds named there. */ grade: "good" | "middling" | "poor"; lord: Graha }
const FIG: [string, string, string?][] = [
  ["a dark man in a white waist-cloth, red-eyed, guarding with a raised axe", "ayudha"], ["a woman in ornaments, pot-bellied and horse-faced, thirsty, on one foot", "chatushpada", "pakshi"], ["a hot-tempered, skilful man in red, staff raised, always busy", "ayudha"],
  ["a curly-haired woman with a round belly and a singed dress, hungry and thirsty", ""], ["a man of fields, cattle, carts and the arts, with a bull's neck", "chatushpada"], ["a man built like an elephant, with large teeth and a camel's feet", "pakshi", "chatushpada"],
  ["a beautiful woman fond of needlework and ornaments, arms raised", ""], ["an archer in armour in a garden, eagle-faced, fond of play", "ayudha", "pakshi"], ["a learned man with jewels, armour, quiver and bow", "ayudha"],
  ["a forest dweller with roots and fruit, elephant's body, boar's face, horse's neck", "kola", "chatushpada"], ["a stern young woman crowned with lotuses, a snake with her, in a forest", "", "sarpa"], ["a man wound about by a snake, crossing the sea in a boat for his wife's ornaments", "sarpa"],
  ["a vulture and a jackal on a silk-cotton tree, a dog, and a man in soiled clothes", "pakshi chatushpada"], ["a horse-shaped man garlanded in white, lion-like, in deerskin, with a bow", "", "ayudha"], ["a bear-faced man with a monkey's ways, bearded, holding a club, fruit and meat", "ayudha", "chatushpada"],
  ["a girl with a pot of flowers, in soiled clothes, going to her teacher's house", ""], ["a dark man with a pen and a great bow, adding up income and spending", "ayudha"], ["a fair woman in white silk with pot and ladle, going to a temple", ""],
  ["a man with scales in the market, weighing and pricing goods", ""], ["a vulture-faced man with a pot, hungry and thirsty, thinking of wife and children", "pakshi"], ["a horse-faced, jewelled man in golden armour with a bow, scaring forest animals", "ayudha", "chatushpada"],
  ["a beautiful woman without ornaments coming ashore, a snake about her feet", "sarpa"], ["a woman with a tortoise-like body and a snake about her, wanting a home for her husband's sake", "pasha", "sarpa"], ["a broad-faced lion guarding a sandalwood country, frightening dogs and deer", "chatushpada"],
  ["a man with a horse's body and a long bow, guarding a hermitage", "ayudha", "chatushpada"], ["a golden woman on a fine seat, sorting the jewels of the sea", ""], ["a bearded golden man on a throne, staff in hand, in silk and deerskin", "ayudha"],
  ["a hairy man with a crocodile's teeth and a boar's body, carrying yoke, net and fetters", "nigada"], ["a dark, lotus-eyed woman skilled in the arts, with iron ear-rings", ""], ["a kinnara-like man with blanket, quiver, bow and armour, a jewelled pot on his shoulder", "", "ayudha"],
  ["a vulture-faced man after oil, drink and food, in wool, silk and deerskin", "pakshi"], ["a woman in soiled clothes in a burnt cart, gathering iron in a forest", ""], ["a dark, hairy-eared, crowned man moving iron pots, bark, leaves and resin about", ""],
  ["a man crossing the sea with sacrificial vessels, pearls and shells for his wife", ""], ["a bright-faced woman in a boat with a tall flag, crossing with her friends", ""], ["a naked man by a pit in a forest, a snake about him, troubled by thieves, fire and hunger", "sarpa"],
];
/** The 36 decanates, Aries first. Each is one third of a sign; its lord is Parashara's. */
export const DECANATES: DecanateForm[] = FIG.map(([figure, kinds, also], i) => { const sign = Math.floor(i / 3), k = i % 3, split = (x?: string) => (x ? W(x) : []) as DecanateKind[];
  return { sign, part: (k + 1) as 1, figure, kinds: split(kinds), also: split(also), grade: ([["good", "middling", "poor"], ["poor", "good", "middling"], ["poor", "middling", "good"]] as const)[modality(sign)][k], lord: LORDS[(sign + 4 * k) % 12] }; });
export const decanateOf = (lon: number): DecanateForm => DECANATES[signOf(lon) * 3 + Math.min(2, Math.floor(degIn(lon) / 10 + EPS))];

// ---------------------------------------------------------------- the 22nd decanate and the 64th navamsha

export interface Critical { from: string; /** These two places are read for danger. */ grave: true; navamsha64: { sign: number; lord: Graha }; decanate22: { scheme: string; name: string; sign: number; lord: Graha; /** The 8th from the decanate's own sign: a short cut that is right only for Parashara's definition; kept because other programs print it for all four. */ eighth: number }[] }
/** The 64th navamsha is the same ninth of the 8th sign, 4th from the navamsha held. The 22nd decanate (khara) is the same third of the 8th sign, read by each of the four definitions. */
export function criticalParts(c: Chart, points: { id: string; lon: number }[] = [{ id: "As", lon: c.asc }, { id: "Mo", lon: c.p.Mo.lon }], schemes: string[] = ["parashara", "cyclic", "somanatha", "jagannatha"]): Critical[] {
  return points.map(({ id, lon }) => { const n9 = divisionOf(9, lon + 210).sign;
    return { from: id, grave: true as const, navamsha64: { sign: n9, lord: LORDS[n9] }, decanate22: schemes.map((scheme) => { const sign = divisionOf(3, lon + 210, { scheme }).sign; return { scheme, name: ruleOf(3, scheme).name, sign, lord: LORDS[sign], eighth: (divisionOf(3, lon, { scheme }).sign + 7) % 12 }; }) }; });
}

// ---------------------------------------------------------------- pushkara

/** Pushkara navamshas: 7th and 9th in fiery signs, 3rd and 5th in earthy, 6th and 8th in airy, 1st and 3rd in watery. All eight fall in signs of Venus, Jupiter, Mercury or the Moon. */
const PUSHKARA_PART = [[7, 9], [3, 5], [6, 8], [1, 3]];
/** Pushkara degree of each sign: Jataka Parijata 1.58 (Uttara Kalamrita's notes give the same), or one degree for each element as many programs do. */
export const PUSHKARA_DEGREES = { jatakaParijata: [21, 14, 18, 8, 19, 9, 24, 11, 23, 14, 19, 9], byElement: [21, 14, 24, 7, 21, 14, 24, 7, 21, 14, 24, 7] };
export interface Pushkara { id: string; navamsha: boolean; /** The pushkara degree here by each list, and whether the point is in that running degree (the 21st degree is 20 to 21). */ jatakaParijata: { degree: number; here: boolean }; byElement: { degree: number; here: boolean } }
export function pushkaraOf(id: string, lon: number): Pushkara {
  const s = signOf(lon), d = degIn(lon), one = (list: number[]) => ({ degree: list[s], here: Math.floor(d) + 1 === list[s] });
  return { id, navamsha: PUSHKARA_PART[element(s)].includes(divisionOf(9, lon).part), jatakaParijata: one(PUSHKARA_DEGREES.jatakaParijata), byElement: one(PUSHKARA_DEGREES.byElement) };
}
export const pushkara = (c: Chart): Pushkara[] => [pushkaraOf("As", c.asc), ...GRAHAS.map((g) => pushkaraOf(g, c.p[g].lon))];
