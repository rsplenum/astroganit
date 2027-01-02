/**
 * A question answered from the moment it is asked. Four schools, each kept to its own book and shown side by side:
 *
 * - Shatpanchashika (Shat), 56 verses by Prithuyashas, Varahamihira's son; the verse numbers are those of library/shat.json.
 * - Prashna Tantra (PT) of Nilakantha: the Tajika way, by the lord of the ascendant, the lord of the matter and the Moon.
 * - Prasna Marga (PM) of Kerala: the sign touched (Arudha), the umbrella, five threads, and the number of the eight auspicious things.
 * - Krishnamurti's 249 numbers, which live in kp-deep.ts.
 *
 * Books of this kind also answer whether an unborn child is a boy or a girl, the caste of a thief, and whom a man has lain with. The first is against
 * Indian law (PCPNDT Act 1994) and the others do harm, so none of them is here. Rules that speak of death are marked `grave` and give no verdict.
 */
import { mod, norm360, sep } from "../angle.ts";
import { aspectsSign, type Chart } from "../chart.ts";
import { shadbala, type DayFacts } from "../shadbala.ts";
import { degIn, EXALT, houseFrom, isOdd, LORDS, modality, nakOf, natural, SEVEN, signOf, type Graha } from "../zodiac.ts";
import { chartFromPlaces, type Tara } from "./strength.ts";
import { aspectKind, readPair, type PairReading, type YogaOptions } from "./tajika.ts";

export interface Matter { id: string; name: string; /** The house that holds it. */ house: number; /** Who stands for it by nature. */ karaka: Graha; /** Question of Krishnamurti's list that fits. */ kp?: string; /** Health or safety: shown, never judged. */ grave?: true }
export const MATTERS: readonly Matter[] = [
  { id: "any", name: "Will it be done?", house: 11, karaka: "Ju" },
  { id: "money", name: "Money", house: 2, karaka: "Ju", kp: "money" },
  { id: "effort", name: "My own effort, a brother or sister", house: 3, karaka: "Ma" },
  { id: "home", name: "A house or land", house: 4, karaka: "Ma", kp: "property" },
  { id: "studies", name: "Studies", house: 4, karaka: "Me", kp: "education" },
  { id: "child", name: "Having a child", house: 5, karaka: "Ju", kp: "children" },
  { id: "contest", name: "A contest or a case", house: 6, karaka: "Ma", kp: "contest" },
  { id: "loan", name: "A loan", house: 6, karaka: "Ju", kp: "loan" },
  { id: "marriage", name: "Marriage", house: 7, karaka: "Ve", kp: "marriage" },
  { id: "partner", name: "Trade or a partner", house: 7, karaka: "Me", kp: "business" },
  { id: "luck", name: "Pilgrimage, a teacher, good fortune", house: 9, karaka: "Ju" },
  { id: "work", name: "Work", house: 10, karaka: "Su", kp: "service" },
  { id: "gain", name: "Gain, or a friend's help", house: 11, karaka: "Ju", kp: "gift" },
  { id: "abroad", name: "Going far away", house: 12, karaka: "Ra", kp: "travel" },
  { id: "traveller", name: "Someone away comes back", house: 7, karaka: "Mo", kp: "return" },
  { id: "lost", name: "A thing lost or stolen", house: 2, karaka: "Me", kp: "recover-goods" },
  { id: "health", name: "Getting well", house: 1, karaka: "Mo", kp: "recovery", grave: true },
];

// ---------------------------------------------------------------- the chart of a question

/** The same sky with another ascendant, houses counted from its sign. */
export const risingFrom = (c: Chart, lon: number): Chart => { const asc = norm360(lon); return { ...chartFromPlaces(c, { asc, mc: norm360(asc + 270), middles: Array.from({ length: 12 }, (_, i) => norm360(asc + i * 30)) }), placidus: null }; };
/** A number from 1 to 108 names a navamsha, nine to a sign from Aries; its middle becomes the ascendant. */
export const navamsaNumberLon = (n: number) => { if (!Number.isInteger(n) || n < 1 || n > 108) throw new RangeError("a number from 1 to 108"); return (n - 0.5) * (10 / 3); };
export const navamsaNumberOf = (lon: number) => Math.floor(norm360(lon) / (10 / 3)) + 1;
/** The Arudha as a degree: the sign touched, with the degrees of the ascendant added (Prasna Marga 6.25, notes). */
export const arudhaLon = (sign: number, asc: number) => sign * 30 + degIn(asc);

const HEAD = [2, 4, 5, 6, 7, 10], BACK = [0, 1, 3, 8, 9], HUMAN = [2, 5, 6, 10], BEAST = [0, 1, 4, 8], WATER = [3, 9, 10, 11], NIGHT = [0, 1, 2, 3, 8, 9], ANGLES = [1, 4, 7, 10], TRINES = [5, 9];
const KIND = ["movable", "fixed", "dual"] as const, partOf = (lon: number) => Math.floor(degIn(lon) / (10 / 3)) + 1, nav = (lon: number) => (navamsaNumberOf(lon) - 1) % 12;
const GOOD: Tara[] = ["Ju", "Ve", "Me", "Mo"], BAD: Tara[] = ["Su", "Ma", "Sa"];
/** Full enough to count as a benefic: the brighter half of its round (the notes to Shat 1.4 ask for a full Moon; Varahamihira for one that is not waning thin). */
const moonLight = (c: Chart) => sep(c.p.Mo.lon, c.p.Su.lon);
const kind = (c: Chart, g: Tara): "good" | "bad" => (BAD.includes(g) ? "bad" : g === "Mo" ? (moonLight(c) >= 90 ? "good" : "bad") : g === "Me" ? (BAD.some((x) => c.signs[x] === c.signs.Me) ? "bad" : "good") : "good");
const T = SEVEN as Tara[], NAME: Record<Tara, string> = { Su: "the Sun", Mo: "the Moon", Ma: "Mars", Me: "Mercury", Ju: "Jupiter", Ve: "Venus", Sa: "Saturn" };
const list = (gs: Tara[]) => gs.map((g) => NAME[g]).join(", ").replace(/, ([^,]*)$/, " and $1"), cap = (s: string) => s[0].toUpperCase() + s.slice(1), ord = (n: number) => `${n}${["th", "st", "nd", "rd"][n > 3 ? 0 : n]}`;
const SIGN = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];

// ---------------------------------------------------------------- Shatpanchashika

export interface ShatNote { /** Verse in library/shat.json. */ at: string; /** What it is about: "any" holds for every question. */ about: "any" | "lost" | "traveller" | "marriage" | "health" | "contest" | "money" | "rain" | "who"; says: string; tone: "good" | "mixed" | "bad" | "plain"; because: string; grave?: true }
export interface ShatOptions { /** The strongest planet; worked out from the full Shadbala when the day's facts are given. */ strongest?: Tara }
/** Strongest of the seven against what each needs. Falls back to the dignities when the day's facts are not at hand. */
export function strongestOf(c: Chart, day: DayFacts | null): Tara {
  if (day) { const s = shadbala(c, day); return [...T].sort((a, b) => s[b].ratio - s[a].ratio)[0]; }
  const rank = (g: Tara) => ["debilitated", "great-enemy", "enemy", "neutral", "friend", "great-friend", "own", "moolatrikona", "exalted"].indexOf(c.p[g].dignity) + (ANGLES.includes(c.p[g].house) ? 2 : 0);
  return [...T].sort((a, b) => rank(b) - rank(a))[0];
}
/** Every rule of the fifty-six verses that holds at this moment. */
export function shatpanchashika(c: Chart, strongest: Tara): ShatNote[] {
  const out: ShatNote[] = [], H = (g: Tara) => c.p[g].house, goods = T.filter((g) => kind(c, g) === "good"), bads = T.filter((g) => kind(c, g) === "bad"), at = (gs: Tara[], hs: number[]) => gs.filter((g) => hs.includes(H(g)));
  const sees = (g: Tara, h: number) => aspectsSign(c, g, mod(c.ascSign + h - 1, 12)), onMoon = (g: Tara) => g !== "Mo" && aspectsSign(c, g, c.signs.Mo);
  const add = (v: string, about: ShatNote["about"], tone: ShatNote["tone"], says: string, because: string, grave?: true) => out.push({ at: v, about, says, tone, because, ...(grave ? { grave } : {}) });
  const A = c.ascSign, mod3 = KIND[modality(A)], rising = `${SIGN[A]} rises, a ${mod3} sign`, lagGood = at(goods, [1]), lagBad = at(bads, [1]), navA = nav(c.asc), goodVarga = kind(c, LORDS[navA] as Tara) === "good";
  // 1.4 three things together: company, part, and how the sign rises
  {
    const plus = [lagGood.length ? `${list(lagGood)} in the ascendant` : "", goodVarga ? `a benefic's navamsha rising` : "", HEAD.includes(A) ? `${SIGN[A]} rises head first` : ""].filter(Boolean), minus = [lagBad.length ? `${list(lagBad)} in the ascendant` : "", goodVarga ? "" : "a malefic's navamsha rising", BACK.includes(A) ? `${SIGN[A]} rises back first` : ""].filter(Boolean);
    const tone = !minus.length ? "good" : !plus.length ? "bad" : "mixed";
    add("1.4", "any", tone, tone === "good" ? "It succeeds." : tone === "bad" ? "It does not succeed." : "It succeeds after hard trying.", [...plus, ...minus].join("; "));
  }
  // 1.5 and 6.3 the thing comes back
  const moonSeen = (["Ju", "Ve"] as Tara[]).filter((g) => onMoon(g));
  if (H("Mo") === 1 && moonLight(c) >= 120 && moonSeen.length) add("1.5", "lost", "good", "What was lost is found soon.", `the full Moon in the ascendant, seen by ${list(moonSeen)}`);
  const eleven = at(goods, [11]).filter((g) => g === strongest || ["exalted", "moolatrikona", "own", "great-friend", "friend"].includes(c.p[g].dignity));
  if (eleven.length) add("1.5", "lost", "good", "What was lost is found soon.", `${list(eleven)}, strong, in the 11th`);
  if (HEAD.includes(A) && lagGood.length && goods.some((g) => !lagGood.includes(g) && sees(g, 1))) add("6.3", "lost", "good", "What was lost is found soon.", `${list(lagGood)} in a sign that rises head first, seen by a benefic`);
  // 1.6-7 what the question is about
  const n9 = partOf(c.asc), three = isOdd(A) ? ["metal, earth or stone", "something that grows", "something that lives"] : ["something that lives", "something that grows", "metal, earth or stone"];
  add("1.7", "who", "plain", `The mind is on ${three[(n9 - 1) % 3]}.`, `the ${ord(n9)} navamsha of ${SIGN[A]}, ${isOdd(A) ? "an odd" : "an even"} sign`);
  // 2.1-2 change or no change
  add(mod3 === "fixed" ? "2.1" : "2.2", "any", "plain", mod3 === "fixed" ? "Things stay as they are: no move, no loss, no return, no quick cure." : mod3 === "movable" ? "Things move: what is asked of changes." : "Half and half: the first part of it holds, the rest changes.", rising);
  const both = goods.filter((g) => sees(g, 1) && (g === "Mo" || onMoon(g)));
  if (both.length) add("2.2", "any", "good", "It turns out well.", `${list(both)} ${both.length > 1 ? "see" : "sees"} both the ascendant and the Moon`);
  // 4.1 angles and trines
  const angleBad = at(bads, [...ANGLES, 8]), angleGood = at(goods, [...ANGLES, ...TRINES]);
  if (angleGood.length && !angleBad.length) add("4.1", "any", "good", "Every wish in it is gained.", `${list(angleGood)} in angles or trines, and no malefic in an angle or the 8th`);
  else if (!angleGood.length && angleBad.length) add("4.1", "any", "bad", "The wish is not gained.", `no benefic in an angle or trine, and ${list(angleBad)} in an angle or the 8th`);
  // 4.2-4 gain and loss
  const g2 = at(goods, [3, 5, 7, 11]), b2 = at(bads, [3, 5, 7, 11]); if (g2.length) add("4.2", "money", "good", "Gain.", `${list(g2)} in the 3rd, 5th, 7th or 11th`); if (b2.length) add("4.2", "money", "bad", "Less than hoped.", `${list(b2)} in the 3rd, 5th, 7th or 11th`);
  if (HUMAN.includes(A) && lagGood.length) add("4.2", "any", "good", "It goes well.", `${list(lagGood)} in ${SIGN[A]}, a human sign`);
  const g3 = at(goods, [7, 10]), h3 = at(goods, [1, 2, 5]); if (g3.length) add("4.3", "any", "good", "The place or post is regained.", `${list(g3)} in the 7th or 10th`); if (h3.length) add("4.3", "money", "good", "Honour and money.", `${list(h3)} in the 1st, 2nd or 5th`);
  if ([2, 3, 6, 7, 10, 11].includes(H("Mo")) && onMoon("Ju")) add("4.4", "money", "good", "Good comes, and through a woman.", `the Moon in the ${ord(H("Mo"))}, seen by Jupiter`);
  const b4 = at(bads, [1, 3, 5, 8, 9]), g4 = at(goods, [1, 3, 5, 8, 9]); if (b4.length > g4.length) add("4.4", "any", "bad", "Worry, and the work or the money slips.", `${list(b4)} in the 1st, 3rd, 5th, 8th or 9th`); else if (g4.length > b4.length) add("4.4", "any", "good", "It is done.", `${list(g4)} in the 1st, 3rd, 5th, 8th or 9th`);
  // 4.5 the sick
  const g5 = at(goods.filter((g) => goods.some((x) => x !== g && aspectsSign(c, x, c.signs[g]))), [1, 5, 7, 8]); if (g5.length && [3, 6, 10, 11].includes(H("Mo"))) add("4.5", "health", "good", "The sick person gets well.", `${list(g5)}, seen by a benefic, in the 1st, 5th, 7th or 8th, and the Moon in the ${ord(H("Mo"))}`, true);
  // 3 contests: the one at home holds 3 to 8, the one who comes 9 to 2
  const home = at(goods, [1, 7, 10]), nine = at(["Me", "Ju", "Ve"], [9]), nineBad = at(["Ma", "Sa"], [9]), comer = at(bads, [10, 11, 12]);
  if (home.length) add("3.1", "contest", "good", "The one who stays in his place wins.", `${list(home)} in the 1st, 7th or 10th`); if (nine.length) add("3.1", "contest", "good", "The asker wins well.", `${list(nine)} in the 9th`); if (nineBad.length) add("3.1", "contest", "bad", "The asker loses ground.", `${list(nineBad)} in the 9th`);
  if (comer.length) add("3.2", "contest", "mixed", "It favours the one who comes against the one who stays.", `${list(comer)} in the 10th, 11th or 12th`);
  const peace = goods.filter((g) => HUMAN.includes(c.signs[g]) && (H(g) === 1 || H(g) >= 11)); if (peace.length) add("3.3", "contest", "good", "The two sides make peace.", `${list(peace)} in a human sign, rising or in the 11th or 12th`);
  const split = bads.filter((g) => modality(c.signs[g]) === 2); if (split.length) add("3.3", "contest", "bad", "They do not come to terms.", `${list(split)} in a dual sign`);
  // 2.3-13 the other side's coming, told for a case or a contest
  const b3 = at(bads, [5, 6]), b44 = at(bads, [4]); if (b3.length) add("2.3", "contest", "good", "The other side turns back half way.", `${list(b3)} in the 5th or 6th`); if (b44.length) add("2.3", "contest", "good", "The other side comes, and goes back beaten.", `${list(b44)} in the 4th`);
  const fourth = mod(A + 3, 12); if ([3, 7, 10, 11].includes(fourth)) add("2.4", "contest", "good", "The other side loses.", `${SIGN[fourth]} in the 4th`); else if (BEAST.includes(fourth)) add("2.4", "contest", "good", "The other side gives up.", `${SIGN[fourth]}, a four-footed sign, in the 4th`);
  const km = KIND[modality(c.signs.Mo)];
  if (mod3 === "movable" && km === "fixed") add("2.6", "contest", "good", "The other side does not come.", `${rising}, and the Moon stands in a fixed one`); if (mod3 === "fixed" && km === "movable") add("2.6", "contest", "plain", "The other side comes.", `${rising}, and the Moon stands in a movable one`);
  if (mod3 === "fixed" && km === "dual") add("2.7", "contest", "good", "However far it has come, the other side goes back.", `${rising}, and the Moon stands in a dual one`); if (mod3 === "dual" && km === "movable") add("2.8", "contest", "good", "The other side turns back half way.", `${rising}, and the Moon stands in a movable one`);
  if (T.every((g) => g === "Mo" || H(g) >= H("Mo")) && H("Mo") > 1) add("2.17", "contest", "plain", `The other side comes in ${H("Mo")} days.`, `the Moon in the ${ord(H("Mo"))}, with no planet between the ascendant and it`);
  // 2.14-16 when
  const far = H(strongest), times = [1, 2, 3][modality(nav(c.p[strongest].lon))];
  add("2.14", "traveller", "plain", `The one who set out is back in about ${far * times} month${far * times > 1 ? "s" : ""}.`, `${NAME[strongest]}, the strongest, in the ${ord(far)}, in a ${KIND[modality(nav(c.p[strongest].lon))]} navamsha${times > 1 ? `: ${far} counted ${times === 2 ? "twice" : "three times"}` : ""}`);
  // 5 the traveller
  const near = at(T, [2, 3, 5]), ve = at(["Ju", "Ve"], [2, 3, 5]), ng = at(goods, [2, 3, 5]);
  if (near.length === 7) add("5.1", "traveller", "good", "The one who is away is coming.", "every planet in the 2nd, 3rd or 5th"); if (ng.length) add("5.1", "lost", "good", "The lost one, or the lost thing, is found.", `${list(ng)} in the 2nd, 3rd or 5th`); if (ve.length === 2) add("5.1", "traveller", "good", "A quick return.", "Jupiter and Venus both in the 2nd, 3rd or 5th");
  if (at(T, [6, 7]).length && ANGLES.includes(H("Ju"))) add("5.2", "traveller", "good", "The one who is away comes back.", `${list(at(T, [6, 7]))} in the 6th or 7th, and Jupiter in an angle`); const tri = at(["Me", "Ve"], TRINES); if (tri.length) add("5.2", "traveller", "good", "The one who is away comes back.", `${list(tri)} in the 5th or 9th`);
  if (H("Mo") === 8 && !at(bads.filter((g) => g !== "Mo"), ANGLES).length) { const ag = at(goods, ANGLES); add("5.3", "traveller", "good", ag.length ? "The traveller comes home safe, and with gain." : "The traveller comes home safe.", `the Moon in the 8th, and no malefic in an angle${ag.length ? `; ${list(ag)} in one` : ""}`); }
  const alone = bads.filter((g) => !goods.some((x) => x !== g && aspectsSign(c, x, c.signs[g]))), a3 = at(alone, [3]), a6 = at(alone, [6]), a1 = at(alone, ANGLES), bb = bads.filter((g) => H(g) !== 1 && sees(g, 1));
  if (BACK.includes(A) && bb.length) add("5.4", "traveller", "bad", "The traveller is held up, or held.", `${SIGN[A]} rises back first, seen by ${list(bb)}`); if (a3.length) add("5.4", "traveller", "mixed", "The traveller has gone on to another place.", `${list(a3)} in the 3rd, unseen by any benefic`);
  if (a1.length) add("5.4", "traveller", "bad", "The traveller has lost things on the road.", `${list(a1)} in an angle, unseen by any benefic`); if (a6.length) add("5.4", "traveller", "bad", "The verse speaks of death. We give no verdict.", `${list(a6)} in the 6th, unseen by any benefic`, true);
  const first = Math.min(...T.map(H)), who = at(T, [first]), back = who.some((g) => c.p[g].retro); add("5.5", "traveller", "plain", `The traveller is home in about ${back ? first : first * 12} days.`, `${list(who)}, first met from the ascendant, in the ${ord(first)}${back ? ", and retrograde" : `: twelve times ${first}`}`);
  const back7 = T.filter((g) => H(g) === 8 && degIn(c.p[g].lon) < 5); if (back7.length) add("7.9", "traveller", back7.some((g) => c.p[g].retro) ? "bad" : "good", back7.some((g) => c.p[g].retro) ? "The traveller does not come back yet." : "The traveller turns for home.", `${list(back7)} has just left the 7th${back7.some((g) => c.p[g].retro) ? ", and is retrograde" : ""}`);
  if (mod3 === "movable" && KIND[modality(navA)] === "movable" && n9 >= 6) add("7.9", "who", "plain", "The mind is on someone far away.", `a movable sign and a movable navamsha rise, past the middle of the sign`);
  // 6 the thing that is gone
  const kept = mod3 === "fixed" || modality(navA) === 1 || navA === A;
  add("6.1", "lost", kept ? "good" : "plain", kept ? "It is still in the house, and someone of the house has it." : "It has left the house, and someone from outside has it.", kept ? [mod3 === "fixed" ? rising : "", modality(navA) === 1 ? "a fixed navamsha rises" : "", navA === A ? "the navamsha is of the same sign" : ""].filter(Boolean).join("; ") : `neither the sign, ${SIGN[A]}, nor the navamsha, ${SIGN[navA]}, is fixed, nor are they the same`);
  const dec = Math.floor(degIn(c.asc) / 10); add("6.2", "lost", "plain", ["Look near the door.", "Look in the middle of the house.", "Look at the back of the house."][dec], `the ${ord(dec + 1)} decanate of ${SIGN[A]} rises`);
  const ang = ANGLES.flatMap((h) => at(T, [h])), by = ang.includes(strongest) ? strongest : ang[0], DIR: Record<Tara, string> = { Su: "east", Ve: "south-east", Ma: "south", Sa: "west", Mo: "north-west", Me: "north", Ju: "north-east" };
  const way = by ? DIR[by] : ["east", "south", "west", "north"][A % 4], leagues = n9 <= 5 ? n9 - 1 : n9 - 5; add("6.4", "lost", "plain", `It went ${way}${kept ? "" : leagues ? `, about ${leagues} yojana${leagues > 1 ? "s" : ""}` : ", and not far"}.`, by ? `${NAME[by]}, ${ang.length > 1 ? "first among those in angles" : "alone in an angle"}, rules the ${way}` : `no planet is in an angle, and ${SIGN[A]} belongs to the ${way}`);
  add("6.5", "lost", "plain", `${NIGHT.includes(A) ? "It went by night." : "It went by day."} The place is ${PLACE[A]}.`, `${SIGN[A]} rises`);
  const age = AGE[LORDS[A] as Tara]; add("6.5", "lost", "plain", `The one who has it is ${age}.`, `${NAME[LORDS[A] as Tara]} rules the ascendant`);
  // 7.1-2 marriage
  if (H("Sa") % 2 === 0) add("7.1", "marriage", "good", "The marriage is made.", `Saturn in the ${ord(H("Sa"))}, an even place`); else add("7.1", "marriage", "bad", "Not with this one, or not yet.", `Saturn in the ${ord(H("Sa"))}, an odd place`);
  const three2 = (["Ju", "Su", "Me"] as Tara[]).filter(onMoon); if ([3, 5, 6, 7, 11].includes(H("Mo")) && three2.length === 3) add("7.2", "marriage", "good", "The marriage is made.", `the Moon in the ${ord(H("Mo"))}, seen by Jupiter, the Sun and Mercury`); if (angleGood.length && !at(bads, [...ANGLES, ...TRINES]).length) add("7.2", "marriage", "good", "The marriage is made.", `${list(angleGood)} in angles or trines, with no malefic there`);
  // 7.3-4 rain
  const seven = (x: Tara, y: Tara) => houseFrom(c.signs[x], c.signs[y]) === 7;
  if ((seven("Ve", "Su") && seven("Sa", "Mo")) || (seven("Sa", "Su") && seven("Ve", "Mo")) || ([4, 8].includes(H("Ve")) && [4, 8].includes(H("Sa"))) || ([2, 3].includes(H("Ve")) && [2, 3].includes(H("Sa")))) add("7.3", "rain", "good", "Rain, if it is the season.", "Venus and Saturn placed as the verse asks, from the lights or from the ascendant");
  const wet = goods.filter((g) => WATER.includes(c.signs[g]) && [1, 2, 3, 4, 7, 10].includes(H(g))); if (wet.length && norm360(c.p.Mo.lon - c.p.Su.lon) < 180) add("7.4", "rain", "good", "Rain.", `${list(wet)} in a watery sign in the 2nd, 3rd or an angle, in the bright half`); if (H("Mo") === 1 && WATER.includes(A)) add("7.4", "rain", "good", "Rain.", "the Moon rising in a watery sign");
  // 7.7-8 whom it is about
  const whom = ["", "the asker, or someone as close as oneself", "", "a brother or sister", "the mother or a sister", "a child", "a rival", "the husband or wife", "", "someone given to holy things", "a teacher", "", ""][H(strongest)]; if (whom) add("7.7", "who", "plain", `The question is about ${whom}.`, `${NAME[strongest]}, the strongest, in the ${ord(H(strongest))}`);
  return out;
}
/** Places by the rising sign, and ages by its lord (notes to Shat 6.5). */
const PLACE = ["where sheep are kept", "a cattle shed", "a place of music or play", "water, or a field by it", "a wood or a hill", "near a boat or a garden", "a market", "a hole in the ground", "where horses or arms are kept", "near water", "a workshop, or where pots are kept", "near water"];
const AGE: Record<Tara, string> = { Mo: "very young", Ma: "a youth", Me: "a student's age", Ve: "in the prime of youth", Ju: "of middle age", Su: "old", Sa: "very old" };

// ---------------------------------------------------------------- the Tajika way

export interface Sight { /** Which of the meetings of PT 1.3-4 and 10-12 holds. */ says: string; at: string; quick: boolean }
export interface TajikaAnswer {
  house: number; asker: Tara; matter: Tara; /** One planet rules both. */ same: boolean;
  /** The two lords with each other, and the Moon with each. */ pair: PairReading | null; moon: PairReading[];
  sights: Sight[]; /** Share of the matter that is done by PT 1.5-8: a quarter, half, three quarters, whole. */ share: 0.25 | 0.5 | 0.75 | 1; shareWhy: string;
  /** PT 2.1.3: who has just left the asker's lord, who stands with it, whom it goes to. */ past: Tara[]; now: Tara[]; coming: Tara[];
  hurt: string[]; verdict: "yes" | "with effort" | "through another" | "spoiled" | "no"; why: string; /** Degrees still to go between the two that complete it: days, weeks or months by the kind of sign. */ when: { degrees: number; unit: "days" | "weeks" | "months"; days: number | null } | null }
/** Do two signs see each other in the Tajika way (everything but 2, 6, 8 and 12)? */
const seen = (a: number, b: number) => a === b || aspectKind(a, b) !== null;
/** Prashna Tantra's general chapter, for the house of the matter. */
export function tajikaAnswer(c: Chart, house: number, o: YogaOptions = {}): TajikaAnswer {
  const A = c.ascSign, K = mod(A + house - 1, 12), asker = LORDS[A] as Tara, lordK = LORDS[K] as Tara, same = asker === lordK, a = c.signs[asker], k = c.signs[lordK], m = c.signs.Mo;
  const sights: Sight[] = [], add = (says: string, at: string, quick = false) => sights.push({ says, at, quick });
  if (house !== 1 && !same) {
    if (seen(a, A) && seen(k, K)) add("the lord of the ascendant sees the ascendant, and the lord of the matter sees its house", "PT 1.3"); if (seen(a, K) && seen(k, A)) add("each lord sees the other's house", "PT 1.3"); if (seen(a, k)) add("the two lords see each other", "PT 1.4");
    if (k === A) add("the lord of the matter has come to the ascendant", "PT 1.11", true); if (a === K) add("the lord of the ascendant has gone to the house of the matter", "PT 1.12", true);
  }
  if (asker !== "Mo" && lordK !== "Mo" && seen(m, a) && seen(m, k)) add("the Moon sees both lords", "PT 1.4");
  const good = T.filter((g) => kind(c, g) === "good"), bad = T.filter((g) => kind(c, g) === "bad"), onAsc = good.filter((g) => seen(c.signs[g], A)), onLord = good.filter((g) => g !== asker && seen(c.signs[g], a)), tenth = good.filter((g) => c.p[g].house === 10), moonFree = !bad.some((g) => g !== "Mo" && seen(c.signs[g], m));
  const [share, shareWhy] = seen(a, A) ? [1 as const, "the ascendant is seen by its own lord"] : moonFree && onAsc.length ? [1 as const, `the Moon is free of malefics, and ${list(onAsc)} sees the ascendant`] : onAsc.length || c.p[asker].house === 10 || tenth.length >= 2 ? [0.75 as const, onAsc.length ? `${list(onAsc)} sees the ascendant` : c.p[asker].house === 10 ? "the lord of the ascendant is in the 10th" : `${list(tenth)} in the 10th`] : onLord.length ? [0.5 as const, `${list(onLord)} sees the lord of the ascendant`] : [0.25 as const, "neither its lord nor a benefic sees the ascendant"];
  const pair = same || house === 1 ? null : readPair(c, asker, lordK, o), moon = [...new Set([asker, lordK])].filter((g) => g !== "Mo").map((g) => readPair(c, "Mo", g, o)), others = T.filter((g) => g !== asker).map((g) => ({ g, l: readPair(c, asker, g, o).link }));
  const past = others.filter((x) => x.l.state === "ishrafa").map((x) => x.g), now = others.filter((x) => c.signs[x.g] === a).map((x) => x.g), coming = others.filter((x) => x.l.state === "itthashala" || x.l.state === "coming").map((x) => x.g);
  const hurt = [...new Set([asker, lordK])].flatMap((g) => [c.p[g].combust ? `${NAME[g]} is lost in the Sun's light` : "", g !== "Ma" && g !== "Sa" && (["Ma", "Sa"] as Tara[]).some((x) => c.signs[x] === c.signs[g]) ? `${NAME[g]} stands with a malefic` : "", EXALT[g][0] === mod(c.signs[g] + 6, 12) ? `${NAME[g]} is debilitated` : ""]).filter(Boolean);
  const moonBoth = moon.length === 2 && moon.every((x) => x.verdict === "yes" || x.verdict === "strained" || x.verdict === "past") && moon.some((x) => x.verdict !== "past"), best = pair?.verdict;
  const [verdict, why]: [TajikaAnswer["verdict"], string] = same ? (moon[0] && ["yes", "strained"].includes(moon[0].verdict) ? ["yes", `${NAME[asker]} rules both the asker and the matter, and the Moon goes to it`] : share >= 0.75 ? ["yes", `${NAME[asker]} rules both the asker and the matter`] : ["with effort", `${NAME[asker]} rules both, but ${shareWhy}`])
    : best === "yes" ? ["yes", "the two lords are closing on each other by a friendly aspect"] : best === "strained" ? ["with effort", "the two lords are closing on each other, by a hard aspect or from a little too far"] : best === "broken" ? ["spoiled", "the two lords are closing on each other, and a malefic or a weakness comes between"] : best === "through" ? ["through another", "a third planet carries the light from one lord to the other"]
    : moonBoth ? ["through another", "the Moon carries the light from one lord to the other"] : sights.length >= 2 ? ["with effort", "the lords see each other or each other's houses, but are not closing"] : sights.some((s) => s.quick) ? ["with effort", sights.find((s) => s.quick)!.says] : ["no", sights.length ? "the lords are not closing, and only one sight joins them" : "the lord of the matter sees neither the ascendant nor its lord (PT 1.13)"];
  const act = pair && ["itthashala", "coming", "sign-end"].includes(pair.link.state) ? pair.link : moon.find((x) => x.link.state === "itthashala")?.link, when = act && verdict !== "no" ? { degrees: act.gap, unit: (["days", "months", "weeks"] as const)[modality(c.signs[act.quick])], days: act.daysByMotion } : null;
  return { house, asker, matter: lordK, same, pair, moon, sights, share, shareWhy, past, now, coming, hurt, verdict, why, when };
}

// ---------------------------------------------------------------- Prasna Marga

export type Thread = "jiva" | "roga" | "mrityu";
export interface Sutra { id: "samanya" | "adhipati" | "amshaka" | "nakshatra" | "maha"; name: string; /** What it speaks of. */ time: "past" | "present" | "future"; element: string; lord: Graha; state: Thread | null; why: string }
/** What the three threads mean in a question about work or a wish (PM 6.17-18). In a question about the sick the last one is read as death, which we do not print. */
export const THREADS: Record<Thread, { name: string; means: string; tone: "good" | "mixed" | "bad" }> = { jiva: { name: "Jiva, the living thread", means: "the work is done; strength and means grow", tone: "good" }, roga: { name: "Roga, the ailing thread", means: "it drags, with worry and cost", tone: "mixed" }, mrityu: { name: "Mrityu, the broken thread", means: "it fails, or is given up in fear", tone: "bad" } };
/** Two signs by their kinds: both movable, or a dual and a fixed, live; both fixed, or a movable and a dual, break; both dual, or a movable and a fixed, ail (PM 6.5-9). */
export function threadOf(a: number, b: number): Thread { const k = [modality(a), modality(b)].sort().join(""); return k === "00" || k === "12" ? "jiva" : k === "11" || k === "02" ? "mrityu" : "roga"; }
/** The five threads (PM 6.1-24). `star` is the asker's birth star (0-26), needed for the fourth alone. */
export function sutras(c: Chart, arudha: number, star?: number): Sutra[] {
  const A = c.ascSign, la = LORDS[arudha], ll = LORDS[A], sum = la === ll ? 2 : natural(la, ll) + natural(ll, la), tenth = mod(arudha + 9, 12), lunar = [arudha, tenth].filter((s) => NIGHT.includes(s)).length, k = (s: number) => `${SIGN[s]}, ${KIND[modality(s)]}`, n = star === undefined ? null : mod(star - nakOf(c.asc).index, 27) + 1;
  return [
    { id: "samanya", name: "Samanya", time: "past", element: "earth", lord: "Me", state: threadOf(arudha, A), why: `the sign touched is ${k(arudha)}; the sign rising is ${k(A)}` },
    { id: "adhipati", name: "Adhipati", time: "present", element: "water", lord: "Ve", state: sum > 0 ? "jiva" : sum < 0 ? "mrityu" : "roga", why: la === ll ? `one planet, ${NAME[la as Tara]}, rules both signs` : `${NAME[la as Tara]} and ${NAME[ll as Tara]}: ${[natural(la, ll), natural(ll, la)].map((x) => ["enemy", "neutral", "friend"][x + 1]).join(" one way, ")} the other` },
    { id: "nakshatra", name: "Nakshatra", time: "present", element: "air", lord: "Sa", state: n === null ? null : (["mrityu", "jiva", "roga"] as const)[n % 3], why: n === null ? "needs the asker's birth star" : `the birth star is ${ord2(n)} from the star rising: divided by three it leaves ${n % 3}` },
    { id: "amshaka", name: "Amshaka", time: "future", element: "fire", lord: "Ma", state: threadOf(arudha, nav(c.asc)), why: `the sign touched is ${k(arudha)}; the navamsha rising is ${k(nav(c.asc))}` },
    { id: "maha", name: "Maha", time: "future", element: "ether", lord: "Ju", state: lunar === 2 ? "jiva" : lunar === 0 ? "mrityu" : "roga", why: `the sign touched and the tenth from it, ${SIGN[arudha]} and ${SIGN[tenth]}: ${lunar === 2 ? "both the Moon's" : lunar === 0 ? "both the Sun's" : "one the Moon's, one the Sun's"}` },
  ];
}
const ord2 = (n: number) => `${n}${n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th"}`;
/** Veethi, the lane of the Sun: Aries while he is in Taurus to Leo, Gemini in Scorpio to Aquarius, Taurus in the other four (PM 9.34). */
export const veethi = (sun: number) => (sun >= 1 && sun <= 4 ? 0 : sun >= 7 && sun <= 10 ? 2 : 1);
/** Chatra, the umbrella over the question: as far from the lane as the ascendant is from the sign touched. */
export const chatra = (arudha: number, asc: number, sun: number) => mod(veethi(sun) + mod(asc - arudha, 12), 12);

/** What the limb touched in asking stands for, head to feet (Brihat Jataka 1.4, as PM 8.1 uses it). */
export const LIMBS = ["head", "face", "chest and arms", "heart", "belly", "hip", "below the navel", "private parts", "thighs", "knees", "shins", "feet"];
export interface SixSign { id: "arudha" | "udaya" | "navamsha" | "chatra" | "touched" | "birth"; name: string; sign: number; good: Graha[]; bad: Graha[]; lordStrong: boolean; tone: "good" | "mixed" | "bad" }
/** The six signs to be weighed together (PM 8.1-6): by who stands in them or sees them, and how their lord stands. */
export function sixSigns(c: Chart, arudha: number, o: { touched?: number; birth?: number } = {}): SixSign[] {
  const rows: [SixSign["id"], string, number | undefined][] = [["arudha", "The sign touched", arudha], ["udaya", "The sign rising", c.ascSign], ["navamsha", "Its navamsha", nav(c.asc)], ["chatra", "The umbrella", chatra(arudha, c.ascSign, c.signs.Su)], ["touched", "The limb touched", o.touched], ["birth", "The asker's birth sign", o.birth]];
  return rows.flatMap(([id, name, sign]) => {
    if (sign === undefined) return [];
    const near = T.filter((g) => c.signs[g] === sign || aspectsSign(c, g, sign)), good: Graha[] = near.filter((g) => kind(c, g) === "good"), bad: Graha[] = [...near.filter((g) => kind(c, g) === "bad"), ...(["Ra", "Ke"] as Graha[]).filter((g) => c.signs[g] === sign)], d = c.p[LORDS[sign]].dignity, lordStrong = ["exalted", "moolatrikona", "own", "great-friend", "friend"].includes(d);
    const s = good.length - bad.length + (lordStrong ? 1 : d === "debilitated" || d === "great-enemy" ? -1 : 0);
    return [{ id, name, sign, good, bad, lordStrong, tone: s > 0 ? "good" as const : s < 0 ? "bad" as const : "mixed" as const }];
  });
}

/** The eight that a digit stands for, one to eight (PM 7.3-6). Odd ones are kindly, even ones are not. */
export const EIGHT: readonly { planet: Graha; yoni: string; yoniEn: string; creature: string; element: string }[] = [
  { planet: "Su", yoni: "Dhvaja", yoniEn: "flag", creature: "Garuda", element: "earth" }, { planet: "Ma", yoni: "Dhuma", yoniEn: "smoke", creature: "cat", element: "fire" }, { planet: "Ju", yoni: "Simha", yoniEn: "lion", creature: "lion", element: "earth" }, { planet: "Me", yoni: "Shvan", yoniEn: "dog", creature: "dog", element: "ether" },
  { planet: "Ve", yoni: "Vrishabha", yoniEn: "bull", creature: "serpent", element: "water" }, { planet: "Sa", yoni: "Khara", yoniEn: "donkey", creature: "mouse", element: "air" }, { planet: "Mo", yoni: "Gaja", yoniEn: "elephant", creature: "elephant", element: "water" }, { planet: "Ra", yoni: "Kaka", yoniEn: "crow", creature: "hare", element: "ether" },
];
const ELEMENTS = ["earth", "water", "fire", "air", "ether"], PREY: Record<number, number> = { 5: 1, 6: 2, 7: 3, 8: 4 };
export interface Ashtamangala { number: number; digits: { value: number; time: "past" | "present" | "future"; good: boolean; planet: Graha; yoni: string; yoniEn: string; creature: string; element: string }[];
  /** What is left after dividing by 30, 27, 7, 12, 9 and 5, counted from the first bright day, Ashvini, Sunday, Aries, the Sun and earth (PM 7.32-34). */ tithi: number; star: number; weekday: number; sign: number; planet: Graha; element: string;
  /** Present and future digits are of planets that are enemies, or both harsh (PM 7.29). */ clash: boolean; /** The middle creature is the prey of the last one (PM 7.23): the book reads death, we give no verdict. */ grave: boolean }
/** One heap of cowries: what is left when the eights are taken out, eight when nothing is. */
export const heap = (n: number) => mod(n - 1, 8) + 1;
/** The number of the eight auspicious things, from the three heaps of cowries: left the past, before you the present, right the future (PM 4.54-55, 7.1). */
export function ashtamangala(left: number, front: number, right: number): Ashtamangala {
  const d = [heap(left), heap(front), heap(right)], n = d[0] * 100 + d[1] * 10 + d[2], left0 = (by: number) => mod(n - 1, by), [, p, q] = d.map((x) => EIGHT[x - 1].planet), harsh = (g: Graha) => ["Su", "Ma", "Sa", "Ra"].includes(g), tie = p === q ? 1 : natural(p, q) + natural(q, p);
  return { number: n, digits: d.map((v, i) => ({ value: v, time: (["past", "present", "future"] as const)[i], good: v % 2 === 1, ...EIGHT[v - 1] })), tithi: left0(30) + 1, star: left0(27), weekday: left0(7), sign: left0(12), planet: (["Su", "Mo", "Ma", "Me", "Ju", "Ve", "Sa", "Ra", "Ke"] as Graha[])[left0(9)], element: ELEMENTS[left0(5)],
    clash: tie < 0 || (harsh(p) && harsh(q) && tie <= 0), grave: PREY[d[1]] === d[2] };
}

// ---------------------------------------------------------------- the schools side by side

export interface SchoolAnswer { school: string; answer: "yes" | "mixed" | "no" | "silent"; why: string }
export interface Asked { chart: Chart; matter: Matter; strongest: Tara; shat: ShatNote[]; tajika: TajikaAnswer; arudha: number | null; sutras: Sutra[] | null; six: SixSign[] | null; chatra: number | null; schools: SchoolAnswer[] }
export interface AskOptions { /** 1 to 108: the asker's number, which names the navamsha that is made to rise. */ number?: number; /** Sign touched, 0-11. */ arudha?: number; /** Asker's birth star and sign. */ star?: number; birth?: number; touched?: number; day?: DayFacts | null; tajika?: YogaOptions }
/** One question, every school but Krishnamurti's (for which see kpHorary). */
export function ask(now: Chart, matter: Matter, o: AskOptions = {}): Asked {
  const c = o.number ? risingFrom(now, navamsaNumberLon(o.number)) : now, strongest = strongestOf(c, o.day ?? null), all = shatpanchashika(c, strongest), about: ShatNote["about"][] = ({ lost: ["lost"], traveller: ["traveller"], marriage: ["marriage"], health: ["health"], contest: ["contest"], money: ["money"], loan: ["money"], gain: ["money"], partner: ["money"] } as Record<string, ShatNote["about"][]>)[matter.id] ?? [];
  const shat = all.filter((n) => n.about === "any" || n.about === "who" || about.includes(n.about)), t = tajikaAnswer(c, matter.house, o.tajika), su = o.arudha === undefined ? null : sutras(c, o.arudha, o.star), six = o.arudha === undefined ? null : sixSigns(c, o.arudha, o), schools: SchoolAnswer[] = [];
  const good = shat.filter((n) => n.tone === "good" && !n.grave).length, bad = shat.filter((n) => n.tone === "bad" && !n.grave).length;
  if (!matter.grave) {
    schools.push({ school: "Shatpanchashika", answer: good > bad * 2 ? "yes" : bad > good ? "no" : good || bad ? "mixed" : "silent", why: `${good} ${good === 1 ? "rule" : "rules"} that hold${good === 1 ? "s" : ""} now ${good === 1 ? "is" : "are"} for it, ${bad} against` });
    schools.push({ school: "Tajika", answer: t.verdict === "yes" || t.verdict === "through another" ? "yes" : t.verdict === "no" ? "no" : "mixed", why: t.why });
    if (su) { const f = su.filter((s) => s.time !== "past" && s.state), j = f.filter((s) => s.state === "jiva").length, m = f.filter((s) => s.state === "mrityu").length; schools.push({ school: "Prasna Marga", answer: j > m + (f.length - j - m) / 2 ? "yes" : m > j ? "no" : "mixed", why: `of its ${f.length} threads for the present and the future, ${j} live, ${f.length - j - m} ail and ${m} break` }); }
  }
  return { chart: c, matter, strongest, shat, tajika: t, arudha: o.arudha ?? null, sutras: su, six, chatra: o.arudha === undefined ? null : chatra(o.arudha, c.ascSign, c.signs.Su), schools };
}
export { cap as sentence };
