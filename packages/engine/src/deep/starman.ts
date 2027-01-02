/**
 * The nine figures (purushakara chakra, Manasagari ch 4): a man is drawn for each planet and the 27 stars are laid over him in order, from the star that planet holds.
 * What the birth star falls on is the reading. Numbers read from the page pictures of the Bombay print, where every figure adds up to 27; for Venus the verse does and its Hindi gloss does not.
 * Left out: the verse's lengths of life under the Sun, and a second order for a Saturn moving back, which adds up to 26 in print.
 */
import { diff } from "../angle.ts";
import type { Chart } from "../chart.ts";
import type { Ephemeris } from "../ephemeris.ts";
import { ttFromUt } from "../time.ts";
import { GRAHAS, type Graha } from "../zodiac.ts";

export type Limb = "head" | "eyes" | "ears" | "mouth" | "throat" | "shoulders" | "arms" | "right arm" | "hands" | "right hand" | "left hand" | "heart" | "belly" | "navel" | "loins" | "knees" | "shanks" | "feet" | "right foot" | "left foot";
export interface Laid { limb: Limb; stars: number; says: string; tone: "good" | "hard" | "even"; /** Death, illness, bondage or shame: shown only when asked for. */ grave?: true }
const L = (limb: Limb, stars: number, says: string, tone: Laid["tone"] = "good", grave?: true): Laid => ({ limb, stars, says, tone, ...(grave ? { grave } : {}) });
export const FIGURES: Record<Graha, readonly Laid[]> = {
  Su: [L("head", 3, "raised to rank, with a turban of honour"), L("mouth", 3, "good things to eat"), L("shoulders", 2, "carried in state"), L("arms", 2, "loses a post", "hard"), L("hands", 2, "takes what belongs to others", "hard", true), L("heart", 5, "a master among people"), L("navel", 1, "content with little", "even"), L("loins", 1, "strays from home", "hard", true), L("knees", 2, "goes to live abroad", "even"), L("feet", 6, "short of money", "hard")],
  Mo: [L("head", 3, "aims are met"), L("mouth", 3, "wealth"), L("arms", 6, "all is well"), L("heart", 3, "good beyond hope"), L("belly", 3, "death on the road", "hard", true), L("loins", 3, "fortune"), L("feet", 6, "safety")],
  Ma: [L("head", 3, "power to rule"), L("mouth", 3, "illness", "hard", true), L("eyes", 3, "ease"), L("throat", 2, "a sickly body", "hard", true), L("hands", 4, "pain", "hard", true), L("belly", 5, "money"), L("loins", 3, "enjoys life"), L("feet", 4, "wanders", "even")],
  Me: [L("head", 4, "power to rule"), L("mouth", 3, "the food he likes"), L("left hand", 4, "trouble", "hard"), L("right hand", 4, "ease"), L("heart", 6, "ease"), L("loins", 4, "illness", "hard", true), L("feet", 2, "wanders", "even")],
  Ju: [L("head", 4, "power to rule"), L("shoulders", 4, "wealth"), L("throat", 1, "splendour"), L("heart", 5, "affection"), L("feet", 6, "pain", "hard"), L("left hand", 4, "death", "hard", true), L("eyes", 3, "the ease of a king")],
  Ve: [L("head", 4, "power to rule"), L("throat", 5, "money"), L("heart", 5, "ease"), L("loins", 3, "fear of rivals", "hard"), L("shanks", 5, "good things to eat"), L("feet", 5, "ease arrives")],
  Sa: [L("head", 1, "illness", "hard", true), L("mouth", 3, "gain"), L("loins", 2, "loss", "hard"), L("eyes", 2, "money arrives"), L("heart", 5, "ease"), L("left hand", 4, "bondage", "hard", true), L("left foot", 3, "pain", "hard"), L("right foot", 3, "a good journey"), L("right hand", 4, "gain")],
  Ra: [L("feet", 7, "money is lost", "hard"), L("right arm", 5, "anguish", "hard"), L("head", 3, "fear of rivals", "hard"), L("heart", 2, "liked by bad people", "hard"), L("mouth", 1, "bad people come to nothing"), L("left hand", 5, "death", "hard", true), L("navel", 1, "the loss of everything", "hard", true), L("loins", 3, "death", "hard", true)],
  Ke: [L("head", 5, "victory"), L("mouth", 2, "fear", "hard"), L("ears", 5, "fear", "hard"), L("heart", 2, "grief", "hard"), L("hands", 4, "ease"), L("feet", 5, "ease"), L("loins", 4, "wandering and sorrow", "hard")],
};
export interface Figure { graha: Graha; /** The star the count begins from. */ from: number; /** The birth star's place in the count, 1 to 27. */ n: number; laid: Laid; /** Which entry of FIGURES it is, and the birth star's place within that limb, from 0. */ at: number; within: number }
/** `full`: the Moon's star at the full moon nearest the birth, from which the Moon's own figure is counted. */
export function figures(c: Chart, full: number): Figure[] {
  return GRAHAS.map((graha) => {
    const from = graha === "Mo" ? full : c.p[graha].nak, n = ((c.p.Mo.nak - from + 27) % 27) + 1; let at = 0, within = n - 1;
    while (within >= FIGURES[graha][at].stars) within -= FIGURES[graha][at++].stars;
    return { graha, from, n, laid: FIGURES[graha][at], at, within };
  });
}
/** The full moon nearest an instant, Julian day UT. */
export function fullMoonNear(eph: Pick<Ephemeris, "at">, jdUT: number): number {
  let t = jdUT;
  for (let i = 0; i < 20; i++) { const tt = ttFromUt(t), m = eph.at("moon", tt), s = eph.at("sun", tt), e = -diff(m.lon - s.lon, 180) / (m.speed - s.speed); t += e; if (Math.abs(e) < 1e-7) break; }
  return t;
}
