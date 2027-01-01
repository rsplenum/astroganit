/** Pancha Pakshi, the five birds of the Tamil Siddhas. Scheme after Pulippani (Biorhythms of Natal Moon, 1993 edition of the palm-leaf text):
 *  daylight and night are each cut into five yamas; in each yama every bird does one of five acts, and the yama is cut again among the same five acts.
 *  Instants are ms UT. Birds and acts are plain ids. */
import type { Chart } from "../chart.ts";
import { dayFacts } from "../depth.ts";
import type { Ephemeris } from "../ephemeris.ts";
import { limbsAt } from "../panchang.ts";
import { msFromJd } from "../time.ts";

export type Bird = "vulture" | "owl" | "crow" | "cock" | "peacock";
export type Act = "rule" | "eat" | "walk" | "sleep" | "die";
export type Tone = "good" | "medium" | "bad";
export const BIRDS: readonly Bird[] = ["vulture", "owl", "crow", "cock", "peacock"];
/** Strongest first. */
export const ACTS: readonly Act[] = ["rule", "eat", "walk", "sleep", "die"];
export const ACT_POWER: Record<Act, number> = { rule: 1, eat: 0.8, walk: 0.6, sleep: 0.4, die: 0.2 };
export const ACT_NAMES: Record<Act, [string, string]> = { rule: ["Arasu", "rules"], eat: ["Oon", "eats"], walk: ["Nadai", "walks"], sleep: ["Thuyil", "sleeps"], die: ["Saavu", "lies dead"] };

type Half<T> = { bright: T; dark: T };
const half = <T>(h: Half<T>, bright: boolean) => (bright ? h.bright : h.dark);
type ByBird<T> = Record<Bird, T>;
const birds = <T>(vulture: T, owl: T, crow: T, cock: T, peacock: T): ByBird<T> => ({ vulture, owl, crow, cock, peacock });

/** Last star (0-26) of each bird's group; the dark half runs the birds backwards. */
const GROUP_ENDS = [4, 10, 15, 20, 26];
export const BIRD_POWER: Half<ByBird<number>> = { bright: birds(0.75, 0.5, 1, 0.25, 0.125), dark: birds(0.75, 0.25, 1, 0.5, 0.125) };
/** Two friends each; the other two are enemies. The chapter text of the bright half misprints the cock's pair; its own mirror table gives crow and peacock. */
export const BIRD_FRIENDS: Half<ByBird<Bird[]>> = {
  bright: birds(["peacock", "owl"], ["vulture", "crow"], ["owl", "cock"], ["crow", "peacock"], ["vulture", "cock"]),
  dark: birds(["peacock", "crow"], ["crow", "cock"], ["vulture", "owl"], ["peacock", "owl"], ["vulture", "cock"]),
};
export const BIRD_DIRECTION: Half<ByBird<string>> = { bright: birds("east", "south", "west", "north", "centre"), dark: birds("east", "north", "south", "centre", "west") };
export const BIRD_ELEMENT: Half<ByBird<string>> = { bright: birds("fire", "air", "earth", "water", "ether"), dark: birds("earth", "water", "fire", "air", "ether") };
/** Weekdays (0 Sunday) on which a bird is weakest; the day it eats first is its strongest. */
const WEAK_DAYS: Half<ByBird<number[]>> = { bright: birds([4, 6], [0, 5], [1], [2], [3]), dark: birds([2], [1], [0], [4, 6], [3, 5]) };
/** First sounds of a name, when the birth star is not known. */
const SOUNDS: Half<ByBird<string[]>> = {
  bright: birds(["a", "aa", "ai", "au"], ["i", "ee"], ["u", "oo"], ["e", "ae"], ["o", "oe"]),
  dark: birds(["i", "ee"], ["u", "oo"], ["o", "oe"], ["a", "aa", "ai", "au"], ["e", "ae"]),
};

const V: Bird = "vulture", O: Bird = "owl", R: Bird = "crow", C: Bird = "cock", P: Bird = "peacock";
interface Scheme { first: Bird[]; eaters: Bird[]; acts: [Act, number][] }
/** `first` eater by weekday, the round in which the eating bird changes, and the order of acts with their minutes out of 144. */
const SCHEMES: Record<"brightDay" | "brightNight" | "darkDay" | "darkNight", Scheme> = {
  brightDay: { first: [V, O, V, O, R, C, P], eaters: [V, P, C, R, O], acts: [["eat", 30], ["walk", 36], ["rule", 48], ["sleep", 18], ["die", 12]] },
  brightNight: { first: [R, C, R, C, P, V, O], eaters: [V, O, R, C, P], acts: [["eat", 30], ["rule", 24], ["die", 36], ["walk", 30], ["sleep", 24]] },
  darkDay: { first: [C, P, C, R, O, V, P], eaters: [C, V, R, P, O], acts: [["eat", 48], ["die", 30], ["sleep", 12], ["rule", 18], ["walk", 36]] },
  darkNight: { first: [V, C, V, O, R, P, C], eaters: [V, O, R, C, P], acts: [["eat", 42], ["sleep", 18], ["walk", 42], ["die", 24], ["rule", 18]] },
};
const schemeOf = (bright: boolean, night: boolean) => SCHEMES[`${bright ? "bright" : "dark"}${night ? "Night" : "Day"}`];

/** The bird of a birth star (0-26) in the bright or dark half. It stays the same for life. */
export function birthBird(star: number, bright: boolean): Bird {
  const k = GROUP_ENDS.findIndex((end) => star <= end);
  return BIRDS[bright ? k : 4 - k];
}
/** The bird by the first vowel of a name, for someone who does not know the birth star. */
export const birdBySound = (sound: string, bright: boolean): Bird | null => BIRDS.find((b) => half(SOUNDS, bright)[b].includes(sound.toLowerCase())) ?? null;
export const relation = (from: Bird, to: Bird, bright: boolean): "self" | "friend" | "enemy" => (from === to ? "self" : half(BIRD_FRIENDS, bright)[from].includes(to) ? "friend" : "enemy");

/** What every bird does in each of the five yamas of a day or a night. Each bird steps through the acts in the scheme's order, one per yama. */
export function yamaActs(weekday: number, bright: boolean, night: boolean): ByBird<Act>[] {
  const s = schemeOf(bright, night), start = s.eaters.indexOf(s.first[weekday]);
  return [0, 1, 2, 3, 4].map((y) => Object.fromEntries(BIRDS.map((b) => {
    const eatsAt = (s.eaters.indexOf(b) - start + 5) % 5;
    return [b, s.acts[(y - eatsAt + 5) % 5][0]];
  })) as ByBird<Act>);
}

export interface SubSpan { start: number; end: number; bird: Bird; act: Act; relation: "self" | "friend" | "enemy"; /** Act of the yama times act of the part times strength of the bird doing it, 0-1. */ power: number; tone: Tone }
export interface YamaSpan { yama: number; night: boolean; start: number; end: number; act: Act; subs: SubSpan[] }

/** How a part is read, by the text's stated rules. Its printed tables waver (an enemy eating under a walking bird is "bad" in the bright tables and "medium" in the dark ones). */
export function toneOf(main: Act, sub: Act, friendly: boolean): Tone {
  if (sub === "sleep" || sub === "die") return "bad";
  // Inside sleep or death even ruling is only faintly good.
  if (main === "sleep" || main === "die") return friendly && sub === "rule" ? "medium" : "bad";
  if (sub === "walk") return friendly ? "medium" : "bad";
  if (main === "walk") return !friendly ? "bad" : sub === "rule" ? "good" : "medium";
  return friendly ? "good" : "medium";
}
/** One yama of one bird, cut into its five parts. The parts start with the bird's own act and follow the scheme's order; each part belongs to the bird whose yama act it is. */
export function yamaParts(bird: Bird, yama: number, weekday: number, bright: boolean, night: boolean, start: number, end: number): SubSpan[] {
  const s = schemeOf(bright, night), all = yamaActs(weekday, bright, night)[yama], main = all[bird], k0 = s.acts.findIndex(([a]) => a === main);
  let used = 0;
  return [0, 1, 2, 3, 4].map((i) => {
    const [act, minutes] = s.acts[(k0 + i) % 5], doer = BIRDS.find((b) => all[b] === act)!, rel = relation(bird, doer, bright);
    const from = start + ((end - start) * used) / 144; used += minutes;
    return { start: Math.round(from), end: Math.round(start + ((end - start) * used) / 144), bird: doer, act, relation: rel,
      power: Math.round(ACT_POWER[main] * ACT_POWER[act] * half(BIRD_POWER, bright)[doer] * 1e4) / 1e4, tone: toneOf(main, act, rel !== "enemy") };
  });
}

export interface PakshiDay {
  bird: Bird; weekday: number; bright: boolean; sunrise: number; sunset: number; nextSunrise: number;
  /** The day the bird eats first by day or by night, and the day it is at its weakest. */
  strongDay: boolean; weakDay: boolean; direction: string; element: string;
  yamas: YamaSpan[];
  /** Good parts, strongest first. `peak` marks the bird ruling inside its own rule: the best moment of that day or night. */
  best: (SubSpan & { yama: number; night: boolean; main: Act; peak: boolean })[];
}
/** The whole day and night of one bird around the chart's moment, from sunrise to sunrise at the chart's place. Null where the Sun does not rise and set. */
export function pakshiDay(eph: Ephemeris, c: Chart, offsetSeconds: number, bird: Bird): PakshiDay | null {
  const d = dayFacts(eph, c, offsetSeconds); if (!d) return null;
  // The lunar day at sunrise names the half for the whole day, so a new-Moon day stays dark and a full-Moon day bright.
  const bright = limbsAt(eph, d.sunrise, c.settings).tithi < 15, [rise, set, next] = [d.sunrise, d.sunset, d.nextSunrise].map(msFromJd);
  const yamas: YamaSpan[] = [false, true].flatMap((night) => yamaActs(d.weekday, bright, night).map((acts, y) => {
    const a = night ? set : rise, len = ((night ? next : set) - a) / 5, start = Math.round(a + y * len), end = Math.round(a + (y + 1) * len);
    return { yama: y + 1, night, start, end, act: acts[bird], subs: yamaParts(bird, y, d.weekday, bright, night, start, end) };
  }));
  const first = [schemeOf(bright, false).first[d.weekday], schemeOf(bright, true).first[d.weekday]];
  return { bird, weekday: d.weekday, bright, sunrise: rise, sunset: set, nextSunrise: next, strongDay: first.includes(bird), weakDay: half(WEAK_DAYS, bright)[bird].includes(d.weekday),
    direction: half(BIRD_DIRECTION, bright)[bird], element: half(BIRD_ELEMENT, bright)[bird], yamas,
    best: yamas.flatMap((y) => y.subs.filter((s) => s.tone === "good").map((s) => ({ ...s, yama: y.yama, night: y.night, main: y.act, peak: y.act === "rule" && s.act === "rule" })))
      .sort((a, b) => Number(b.peak) - Number(a.peak) || b.power - a.power || a.start - b.start) };
}
/** The birth bird of a chart. */
export function birdOf(eph: Ephemeris, c: Chart): { bird: Bird; star: number; bright: boolean } {
  const l = limbsAt(eph, c.jdUT, c.settings), bright = l.tithi < 15;
  return { bird: birthBird(c.p.Mo.nak, bright), star: c.p.Mo.nak, bright };
}
/** The yama and part running at an instant. */
export function pakshiAt(day: PakshiDay, ms: number): { yama: YamaSpan; part: SubSpan } | null {
  const yama = day.yamas.find((y) => ms >= y.start && ms < y.end), part = yama?.subs.find((s) => ms >= s.start && ms < s.end);
  return yama && part ? { yama, part } : null;
}
/** Two birds at one instant, as the texts use it for meetings and contests: the larger share of act strength leads. */
export function pakshiContest(a: PakshiDay, b: PakshiDay, ms: number): { first: number; second: number; leads: "first" | "second" | "even" } | null {
  const x = pakshiAt(a, ms), y = pakshiAt(b, ms); if (!x || !y) return null;
  const score = (d: PakshiDay, s: { yama: YamaSpan; part: SubSpan }) => Math.round(ACT_POWER[s.yama.act] * ACT_POWER[s.part.act] * half(BIRD_POWER, d.bright)[d.bird] * 1e4) / 1e4;
  const first = score(a, x), second = score(b, y);
  return { first, second, leads: first > second ? "first" : second > first ? "second" : "even" };
}
