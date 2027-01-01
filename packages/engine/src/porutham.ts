/**
 * The ten poruthams of Tamil Nadu and Kerala: a second, older way of comparing two birth stars, answered one by one and not added into points.
 * Counts run from the bride's star to the groom's. Each answer has three steps, because the printed lists themselves do:
 * "yes" where it agrees, "some" where it is a second choice or the lists are split, "no" where it does not.
 */
import { mod } from "./angle.ts";
import { GANA_OF, YONI_OF, yoniPoints, type StarPlace } from "./match.ts";
import { houseFrom, LORDS, natural } from "./zodiac.ts";

export type Porutham = "dina" | "gana" | "mahendra" | "dirgha" | "yoni" | "rasi" | "lords" | "vasya" | "rajju" | "vedha";
export interface Agreement { id: Porutham; answer: "yes" | "some" | "no"; /** The count from the bride, or the two groups compared. */ count?: number; of?: [number, number] }
/** Same star for both: eight agree, eleven are allowed, the other eight are not. */
const SAME_GOOD = [3, 5, 9, 12, 15, 21, 25, 26], SAME_FAIR = [0, 2, 4, 6, 7, 10, 11, 13, 16, 19, 20];
/** The cord each star is tied to: 0 foot, 1 thigh, 2 waist, 3 neck, 4 head. It climbs and comes down again, and many allow one cord when one star is on the way up and the other on the way down. */
export const rajjuOf = (n: number) => [0, 1, 2, 3, 4, 3, 2, 1, 0][n % 9];
/** Stars that pierce each other. Mrigashira, Chitra and Dhanishta pierce one another. */
const VEDHA: [number, number][] = [[0, 17], [1, 16], [2, 15], [3, 14], [5, 21], [6, 20], [7, 19], [8, 18], [9, 26], [10, 25], [11, 24], [12, 23], [4, 13], [4, 22], [13, 22]];
/** The signs each sign draws to itself. */
const DRAWS = [[4, 7], [3, 6], [5], [7, 8], [6], [2, 11], [5, 9], [3], [11], [0, 10], [0], [9]];

export function poruthams(g: StarPlace, b: StarPlace): Agreement[] {
  const n = mod(g.nak - b.nak, 27) + 1, sign = houseFrom(g.sign, b.sign), lg = LORDS[g.sign], lb = LORDS[b.sign];
  const dina = n === 1 ? (SAME_GOOD.includes(b.nak) ? "yes" : SAME_FAIR.includes(b.nak) ? "some" : "no") : n === 27 ? "no" : n % 9 % 2 === 0 ? ([17, 22].includes(n) ? "some" : "yes") : "no";
  const gg = GANA_OF[g.nak], gb = GANA_OF[b.nak];
  const gana = gg === gb ? (gg === 2 ? "some" : "yes") : gb === 1 && gg === 0 ? "yes" : gb === 0 && gg === 1 ? "some" : "no";
  const r = natural(lg, lb) + natural(lb, lg), low = Math.min(natural(lg, lb), natural(lb, lg));
  const same = g.sign === b.sign, across = sign === 7 && [3, 4, 9, 10].includes(b.sign);
  const pierced = VEDHA.some(([x, y]) => (x === g.nak && y === b.nak) || (y === g.nak && x === b.nak));
  return [
    { id: "dina", answer: dina, count: n },
    { id: "gana", answer: gana, of: [gg, gb] },
    { id: "mahendra", answer: n % 3 === 1 && n > 1 ? "yes" : "no", count: n },
    { id: "dirgha", answer: n > 13 ? "yes" : n > 7 ? "some" : "no", count: n },
    { id: "yoni", answer: yoniPoints(g.nak, b.nak) === 0 ? "no" : "yes", of: [YONI_OF[g.nak], YONI_OF[b.nak]] },
    { id: "rasi", answer: same ? "yes" : across || sign === 8 || sign === 12 ? "some" : sign >= 7 ? "yes" : "no", count: sign },
    { id: "lords", answer: lg === lb || (r > 0 && low >= 0) ? "yes" : r === 0 && low === 0 ? "some" : "no" },
    { id: "vasya", answer: DRAWS[b.sign].includes(g.sign) ? "yes" : DRAWS[g.sign].includes(b.sign) ? "some" : "no" },
    { id: "rajju", answer: rajjuOf(g.nak) !== rajjuOf(b.nak) ? "yes" : g.nak % 9 === b.nak % 9 ? "no" : "some", of: [rajjuOf(g.nak), rajjuOf(b.nak)] },
    { id: "vedha", answer: pierced ? "no" : "yes" },
  ];
}
