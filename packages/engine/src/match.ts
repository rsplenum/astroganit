/** Ashtakoota: the eight-fold, 36-point comparison of two Moons, with the exceptions tradition allows. */
import { mod } from "./angle.ts";
import type { Chart } from "./chart.ts";
import { mangalDosha, type Dosha } from "./doshas.ts";
import { element, LORDS, natural, houseFrom, type Graha } from "./zodiac.ts";

export const YONIS = ["Horse", "Elephant", "Sheep", "Serpent", "Dog", "Cat", "Rat", "Cow", "Buffalo", "Tiger", "Deer", "Monkey", "Mongoose", "Lion"];
export const YONI_OF = [0, 1, 2, 3, 3, 4, 5, 2, 5, 6, 6, 7, 8, 9, 8, 9, 10, 10, 4, 11, 12, 11, 13, 0, 13, 7, 1];
/** Symmetric table; the seven sworn enemies score nothing. */
const YONI = `4 2 2 3 2 2 2 1 0 1 3 3 2 1
2 4 3 3 2 2 2 2 3 1 2 3 2 0
2 3 4 2 1 2 1 3 3 1 2 0 3 1
3 3 2 4 2 1 1 1 1 2 2 2 0 2
2 2 1 2 4 2 1 2 2 1 0 2 1 1
2 2 2 1 2 4 0 2 2 1 3 3 2 1
2 2 1 1 1 0 4 2 2 2 2 2 1 2
1 2 3 1 2 2 2 4 3 0 3 2 2 1
0 3 3 1 2 2 2 3 4 1 2 2 2 1
1 1 1 2 1 1 2 0 1 4 1 1 2 1
3 2 2 2 0 3 2 3 2 1 4 2 2 1
3 3 0 2 2 3 2 2 2 1 2 4 3 2
2 2 3 0 1 2 1 2 2 2 2 3 4 2
1 0 1 2 1 1 2 1 1 1 1 2 2 4`.split("\n").map((r) => r.split(" ").map(Number));
/** 0 Deva, 1 Manushya, 2 Rakshasa */
export const GANA_OF = [0, 1, 2, 1, 0, 1, 0, 0, 2, 2, 1, 1, 0, 2, 0, 2, 0, 2, 2, 1, 1, 0, 2, 2, 1, 1, 0];
export const yoniPoints = (a: number, b: number) => YONI[YONI_OF[a]][YONI_OF[b]];
export const GANAS = ["Deva", "Manushya", "Rakshasa"];
/** [groom][bride] */
const GANA = [[6, 6, 1], [5, 6, 0], [1, 0, 6]];
/** 0 Adi, 1 Madhya, 2 Antya: runs up, down, up through the nakshatras. */
const nadiOf = (n: number) => [0, 1, 2, 2, 1, 0][n % 6];
export const NADIS = ["Adi", "Madhya", "Antya"];
const VARNA = [3, 2, 1, 4]; // by element: fire Kshatriya, earth Vaishya, air Shudra, water Brahmin
export const VARNAS: Record<number, string> = { 4: "Brahmin", 3: "Kshatriya", 2: "Vaishya", 1: "Shudra" };
export const VASHYAS = ["Four-footed", "Human", "Water", "Lion", "Insect"];
function vashyaOf(sign: number, deg: number): number {
  if (sign === 8) return deg < 15 ? 1 : 0;
  if (sign === 9) return deg < 15 ? 0 : 2;
  return [0, 0, 1, 2, 3, 1, 1, 4, 0, 0, 1, 2][sign];
}
/** [groom][bride] */
const VASHYA = [[2, 1, 1, 0, 1], [1, 2, 0.5, 0, 1], [1, 0.5, 2, 1, 1], [0, 0, 1, 2, 0], [1, 1, 1, 0, 2]];

export type KootaId = "varna" | "vashya" | "tara" | "yoni" | "maitri" | "gana" | "bhakoot" | "nadi";
/** `of` holds the two groups compared, groom first, as places in the lists above; for bhakoot, the two counts. `eased` says an exception in the tradition softens a low score. */
export interface Koota { id: KootaId; of: [number, number] | [Graha, Graha]; eased: boolean; name: string; about: string; got: number; max: number; why: string; relief?: string }
export interface Match {
  kootas: Koota[]; total: number;
  mangal: { a: Dosha; b: Dosha; balanced: boolean; /** 0 when Mars weighs alike in both, 1 when nearly so, 2 when fully in one and not at all in the other: the one word every page gives. */ gap: number; /** False when a birth time is missing, so Mars from the ascendant is not known. */ settled: boolean };
  /** A plain reading of the score; the number alone never decides. */
  band: "below the usual line" | "passes" | "good" | "very good";
  flags: string[];
}
/** All the eight tests need of a birth: the Moon's star, its quarter and its sign, with its degree in the sign. */
export interface StarPlace { nak: number; pada: number; sign: number; deg: number }
/** The Moon in the middle of a quarter, for people who know the star and not the birth. */
export const starPlace = (nak: number, pada: number): StarPlace => { const q = nak * 4 + pada - 1; return { nak, pada, sign: Math.floor(q / 9), deg: ((q % 9) + 0.5) * (10 / 3) }; };
export type StarMatch = Pick<Match, "kootas" | "total" | "band" | "flags">;
export function matchStars(a: StarPlace, b: StarPlace): StarMatch {
  const la = LORDS[a.sign], lb = LORDS[b.sign], kootas: Koota[] = [], flags: string[] = [];
  const IDS: KootaId[] = ["varna", "vashya", "tara", "yoni", "maitri", "gana", "bhakoot", "nadi"];
  const add = (name: string, about: string, max: number, got: number, why: string, relief: string | undefined, of: Koota["of"]) => kootas.push({ id: IDS[kootas.length], of, eased: !!relief, name, about, max, got, why, relief });
  const va = VARNA[element(a.sign)], vb = VARNA[element(b.sign)];
  add("Varna", "outlook and temperament at work", 1, va >= vb ? 1 : 0, `${VARNAS[va]} and ${VARNAS[vb]}, old names for temperaments given by the Moon's sign, not for a family's caste`, undefined, [va, vb]);
  const wa = vashyaOf(a.sign, a.deg), wb = vashyaOf(b.sign, b.deg);
  add("Vashya", "mutual pull", 2, VASHYA[wa][wb], `${VASHYAS[wa]} and ${VASHYAS[wb]}`, undefined, [wa, wb]);
  const t1 = mod(a.nak - b.nak, 27) % 9 + 1, t2 = mod(b.nak - a.nak, 27) % 9 + 1, ok = (t: number) => ![3, 5, 7].includes(t);
  add("Tara", "health and fortune together", 3, (ok(t1) ? 1.5 : 0) + (ok(t2) ? 1.5 : 0), ok(t1) && ok(t2) ? "each star falls well when counted from the other" : ok(t1) || ok(t2) ? "one star falls well when counted from the other, and one does not" : "neither star falls well when counted from the other", undefined, [t1, t2]);
  const ya = YONI_OF[a.nak], yb = YONI_OF[b.nak];
  add("Yoni", "physical ease", 4, YONI[ya][yb], `${YONIS[ya]} and ${YONIS[yb]}`, undefined, [ya, yb]);
  const r = [natural(la, lb), natural(lb, la)].sort((x, y) => y - x);
  const gm = la === lb || r[0] + r[1] === 2 ? 5 : r[0] === 1 && r[1] === 0 ? 4 : r[0] === 0 && r[1] === 0 ? 3 : r[0] === 1 && r[1] === -1 ? 1 : r[0] === 0 ? 0.5 : 0;
  const friendly = gm >= 4;
  add("Graha maitri", "friendship of mind", 5, gm, `Moon-sign lords ${la} and ${lb}`, undefined, [la, lb]);
  const ga = GANA_OF[a.nak], gb = GANA_OF[b.nak];
  add("Gana", "nature", 6, GANA[ga][gb], `${GANAS[ga]} and ${GANAS[gb]}`, GANA[ga][gb] < 5 && friendly ? "The Moon-sign lords are friends, which softens this." : undefined, [ga, gb]);
  const d = houseFrom(a.sign, b.sign), bad = [2, 12, 5, 9, 6, 8].includes(d), na = nadiOf(a.nak), nb = nadiOf(b.nak), same = na === nb;
  // Muhurta Chintamani 6.32: one lord over both signs excuses it outright; friendship between two lords does so only when the nadi is clean.
  const excused = bad && (la === lb || (friendly && !same));
  add("Bhakoot", "family life and prosperity", 7, bad ? 0 : 7, `Moon signs ${d} and ${houseFrom(b.sign, a.sign)} apart`, excused ? (la === lb ? "One planet rules both Moon signs, a recognised exception." : "The Moon-sign lords are friends and the nadis differ, a recognised exception.") : undefined, [d, houseFrom(b.sign, a.sign)]);
  const relief = !same ? undefined : a.nak === b.nak && a.pada !== b.pada ? "Same star but different quarters, a recognised exception."
    : a.sign === b.sign && a.nak !== b.nak ? "Same Moon sign but different stars, a recognised exception." : undefined;
  add("Nadi", "constitution and children", 8, same ? 0 : 8, `${NADIS[na]} and ${NADIS[nb]}`, relief, [na, nb]);
  const total = kootas.reduce((s, k) => s + k.got, 0);
  if (same && !relief) flags.push("Nadi is the same and no exception applies.");
  if (bad && !excused) flags.push(`Bhakoot is ${d === 2 || d === 12 ? "2/12" : d === 5 || d === 9 ? "5/9" : "6/8"} and no exception applies.`);
  return { kootas, total, band: total < 18 ? "below the usual line" : total < 25 ? "passes" : total < 33 ? "good" : "very good", flags };
}
export function match(groom: Chart, bride: Chart): Match {
  const stars = matchStars(groom.p.Mo, bride.p.Mo);
  const ma = mangalDosha(groom), mb = mangalDosha(bride), weigh = (d: typeof ma) => ({ none: 0, cancelled: 0, mild: 1, full: 2 })[d.strength], gapM = Math.abs(weigh(ma) - weigh(mb)), balanced = gapM === 0, settled = !ma.open && !mb.open;
  if (settled && gapM === 2) stars.flags.push("Mars weighs fully in one chart and not at all in the other.");
  return { ...stars, mangal: { a: ma, b: mb, balanced, gap: gapM, settled } };
}
export type { Graha };

/** Mars in both charts, said in one way wherever it is shown. */
export const MARS_WORD = ["Balanced", "Nearly balanced", "Not balanced"] as const;
export const MARS_SAYS = ["It weighs the same in both, which tradition accepts.", "The difference is small and is not usually held against a match.", "An astrologer would look at how strong it is before objecting."] as const;
