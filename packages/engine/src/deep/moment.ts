/**
 * Whether the moment is fit for a question: the faults and blessings of Prasna Marga 2.16-21 (Kerala, 1649), each worked out for one instant.
 * What the verses only name is filled in from the old Sanskrit commentary printed with them. Stars and tithis are counted as sixty ghatis, whatever their true length, as it asks.
 */
import { mod, norm360 } from "../angle.ts";
import { angles, ayanamsa, whenReaches } from "../sky.ts";
import { ttFromUt } from "../time.ts";
import { aspectsSign, grahaLon, type Chart } from "../chart.ts";
import { karanaName, tithiName } from "../panchang.ts";
import type { Ephemeris } from "../ephemeris.ts";
import type { DayFacts } from "../shadbala.ts";
import { GRAHA_NAMES, NAKSHATRAS, SIGNS, type Graha } from "../zodiac.ts";
import { DAY_YOGAS, VISHA } from "./elect.ts";
import { eclipses } from "./eclipses.ts";

export interface Mark { id: string; name: string; /** What is so now, in plain words. */ says: string; at: string }
export interface Moment { faults: Mark[]; blessings: Mark[]; /** How many of each were looked for. */ of: { faults: number; blessings: number } }
/** Ghatis of each star that are called hot, and where its four ghatis of nectar begin. From Ashvini. */
export const HOT: readonly [number, number][] = [[7.5, 15], [55, 60], [21, 30], [7.5, 15], [55, 60], [21, 30], [7.5, 15], [55, 60], [21, 30], [7.5, 15], [55, 60], [21, 30], [7.5, 15], [55, 60], [21, 30], [0, 8], [52, 60], [20, 30], [0, 8], [52, 60], [20, 30], [0, 8], [52, 60], [20, 30], [0, 8], [52, 60], [20, 30]];
export const NECTAR: readonly number[] = [42, 48, 54, 52, 38, 35, 54, 44, 56, 54, 44, 42, 45, 44, 38, 38, 34, 38, 44, 48, 44, 34, 34, 42, 40, 48, 54];
/** Where its four poisoned ghatis begin. Ardra's are at the 11th here and the 21st in other books; her nectar at the 35th agrees with the 11th. */
export const POISON: readonly number[] = VISHA.map((v, i) => (i === 5 ? 11 : v));
/** Stars not taken for a child's first rice. */
const POOR = [1, 2, 5, 8, 9, 10, 15, 17, 18, 19, 24];
/** The ghati at which Gulika rises by day, Sunday first; by night it is that of the fifth day on. */
const GULIKA = [26, 22, 18, 14, 10, 6, 2];
const DEATH = [9, 15, 5, 18, 23, 3, 19], BURNT = [12, 11, 5, 2, 6, 8, 9], ROUGH = [1, 13, 20, 22, 17, 19, 26], DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
/** Names of the fifteen parts of the day and of the night that are not chosen. */
const HARD_DAY = [1, 2, 4, 10, 11, 12, 15], HARD_NIGHT = [1, 2, 6, 7];
const nth = (n: number) => `${n}${["th", "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] ?? "th"}`, en = (g: Graha) => (["Su", "Mo"].includes(g) ? `the ${GRAHA_NAMES[g].en}` : GRAHA_NAMES[g].en), list = (l: string[]) => (l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} and ${l[l.length - 1]}`);
/** Full sight on a sign. */
const sees = aspectsSign;

/** `c` is the chart of the question, `day` its sunrise and sunset, `who` the asker's own star, Moon sign and rising sign where known. */
export function moment(eph: Ephemeris, c: Chart, day: DayFacts, who: { star?: number; moon?: number; asc?: number } = {}): Moment {
  const jd = c.jdUT, faults: Mark[] = [], blessings: Mark[] = [], f = (id: string, at: string, name: string, says: string | false | undefined) => { if (says) faults.push({ id, name, says, at: `2.${at}` }); }, b = (id: string, name: string, says: string | false | undefined) => { if (says) blessings.push({ id, name, says, at: "2.21" }); };
  const mo = (t: number) => grahaLon(eph, "Mo", t, c.settings), su = (t: number) => grahaLon(eph, "Su", t, c.settings), star = Math.floor(c.p.Mo.lon / (40 / 3)), name = NAKSHATRAS[star].en, apart = norm360(c.p.Mo.lon - c.p.Su.lon), tithi = Math.floor(apart / 12), t15 = (tithi % 15) + 1, NAK = 40 / 3;
  const from = whenReaches(mo, star * NAK, jd - 1.3, 13.1764), to = whenReaches(mo, norm360((star + 1) * NAK), jd, 13.1764), tf = whenReaches((t) => norm360(mo(t) - su(t)), tithi * 12, jd - 1.25, 12.1908), tt = whenReaches((t) => norm360(mo(t) - su(t)), norm360((tithi + 1) * 12), jd, 12.1908), g = (60 * (jd - from)) / (to - from), gt = (60 * (jd - tf)) / (tt - tf);
  const light = jd >= day.sunrise && jd < day.sunset, begin = light ? day.sunrise : jd >= day.sunset ? day.sunset : day.previousSunset, end = light ? day.sunset : jd >= day.sunset ? day.nextSunrise : day.sunrise, part = (jd - begin) / (end - begin), ghati = part * 30, w = day.weekday, sayDay = `${name} on a ${DAYS[w]}`;
  f("star", "16", "Star not taken for a first rice", POOR.includes(star) && `The Moon is in ${name}.`);
  f("gandanta", "16", "Knot of two stars", ([0, 9, 18].includes(star) ? g < 15 && `The Moon is in the first quarter of ${name}.` : [8, 17, 26].includes(star) && g >= 45 && `The Moon is in the last quarter of ${name}.`));
  f("hot", "16", "Hot part of the star", g >= HOT[star][0] && g < HOT[star][1] && `${g.toFixed(1)} of ${name}'s 60 ghatis are gone. From ${HOT[star][0]} to ${HOT[star][1]} they are hot.`);
  f("visha", "16", "Poisoned part of the star", g >= POISON[star] && g < POISON[star] + 4 && `${g.toFixed(1)} of ${name}'s 60 ghatis are gone. The four from ${POISON[star]} are spoilt.`);
  f("rikta", "16", "Empty lunar day", [4, 8, 9, 14].includes(t15) && `It is ${tithiName(tithi)}.`);
  const k = Math.floor(apart / 6);
  f("karana", "16", "Vishti, or a fixed half of a lunar day", (k === 0 || k > 56 || (k - 1) % 7 === 6) && `The half-tithi is ${karanaName(k)}.`);
  const ay = ayanamsa(c.settings.ayanamsa, ttFromUt(jd)), asc = (t: number) => { const a = angles(t, c.lat, c.lon); return norm360(a.asc - a.dpsi - ay); }, sign0 = Math.floor(asc(jd) / 30), nav0 = Math.floor(asc(jd) / (10 / 3)), V = 24 / 86400, near = (n: number, width: number, was: number) => Math.floor(asc(jd - n) / width) !== was || Math.floor(asc(jd + n) / width) !== was;
  f("joint", "17", "Joint between two", list([...(gt < 1 || gt > 59 ? ["tithis"] : []), ...(g < 1 || g > 59 ? ["stars"] : []), ...(near(5 * V, 30, sign0) ? ["rising signs"] : near(V, 10 / 3, nav0) ? ["rising ninths"] : [])]).replace(/^(.)/, "The moment falls where two $1").replace(/$/, (_, i) => (i ? " meet." : "")) || false);
  const gul = light ? GULIKA[w] : GULIKA[(w + 4) % 7];
  f("gulika", "17", "Gulika rises", ghati >= gul && ghati < gul + 1 && `Gulika rises at the ${nth(gul)} ghati of this ${light ? "day" : "night"}, and that ghati is running.`);
  const sum = (t: number) => norm360(su(t) + mo(t) + 2 * ay), crossed = norm360(sum(to) - sum(from)), half = norm360(180 - sum(from)) < crossed, whole = norm360(-sum(from)) < crossed;
  f("half-circle", "17", "Sun and Moon balance across the equator", (half || whole) && `While the Moon is in ${name}, the Sun and she come to equal distances on either side of ${half ? "a solstice" : "an equinox"}: ${half ? "Vyatipata" : "Vaidhriti"} of the astronomers.`);
  const yoga = norm360(c.p.Su.lon + c.p.Mo.lon) / NAK;
  f("serpent", "17", "The serpent's head", yoga >= 16.5 && yoga < 17 && "The latter half of the yoga Vyatipata is running.");
  const dark = eclipses(eph, jd - 3.5, jd + 0.5).filter((e) => e.type !== "penumbral").map((e) => (e.kind === "solar" ? e.begins : e.u1 ?? e.jdUT)).filter((t) => t <= jd && jd < t + 3);
  f("eclipse", "17", "Within three days of an eclipse", dark.length > 0 && "An eclipse of the Sun or the Moon fell in the last three days.");
  const from1 = Math.floor(norm360(360 - c.p.Su.lon) / NAK), away = mod(star - from1, 27) + 1;
  f("ekargala", "17", "One bolt (Ekargala)", light && [1, 2, 7, 10, 11, 14, 16, 18, 20].includes(away) && `By day, ${name} is ${away === 1 ? "the star that mirrors" : `the ${nth(away)} from the star that mirrors`} the Sun's.`);
  f("pair", "18", "Weekday at odds with the star or tithi", light && part < 1 / 8 && (star === DEATH[w] || star === ROUGH[w] ? `${sayDay}, in the first eighth of the day.` : t15 === BURNT[w] && `${tithiName(tithi)} on a ${DAYS[w]}, in the first eighth of the day.`));
  const A = c.ascSign, hard = (["Ma", "Sa", "Ra"] as Graha[]).filter((x) => c.signs[x] === A), look = (["Ma", "Sa"] as Graha[]).filter((x) => c.signs[x] !== A && sees(c, x, A));
  f("hard", "18", "A hard planet rises or looks at the rising sign", hard.length || look.length ? `${[hard.length ? `${list(hard.map(en))} ${hard.length > 1 ? "stand" : "stands"} in ${SIGNS[A].en}` : "", look.length ? `${list(look.map(en))} ${look.length > 1 ? "look" : "looks"} at ${hard.length ? "it" : SIGNS[A].en}` : ""].filter(Boolean).join("; ").replace(/^t/, "T")}.` : false);
  f("thirteenth", "18", "Thirteenth lunar day", t15 === 13 && `It is ${tithiName(tithi)}.`);
  f("dusk", "18", "Dusk", Math.abs(jd - (jd > begin && !light ? begin : day.sunset)) < 1 / 24 && "The Sun is setting, or has just set.");
  f("midnight", "18", "Midnight", !light && Math.abs(part - 0.5) < 1 / 30 && "It is the middle of the night.");
  f("sun-look", "18", "The Sun looks at the rising sign", c.signs.Su === (A + 6) % 12 && `The Sun is opposite, in ${SIGNS[c.signs.Su].en}.`);
  const into = Math.min(Math.abs(jd - whenReaches(su, Math.floor(c.p.Su.lon / 30) * 30, jd - 33, 0.9856)), Math.abs(whenReaches(su, norm360((Math.floor(c.p.Su.lon / 30) + 1) * 30), jd, 0.9856) - jd));
  f("entry", "19", "The Sun changes sign", into < 16 / 60 && `The Sun enters a sign within sixteen ghatis, ${(into * 24).toFixed(1)} hours from now.`);
  if (who.star !== undefined) { const n = (mod(star - who.star, 27) % 9) + 1; f("own-star", "19", "Third, fifth or seventh star of the asker", [3, 5, 7].includes(n) && `${name} is the ${nth(n)} in its round from the birth star.`); }
  if (who.asc !== undefined) f("own-rising", "20", "Eighth from the asker's rising sign", mod(A - who.asc, 12) === 7 && `${SIGNS[A].en} rises, the 8th from the rising sign at birth.`);
  if (who.moon !== undefined) f("own-moon", "20", "Moon eighth from the asker's Moon", mod(c.signs.Mo - who.moon, 12) === 7 && `The Moon is in ${SIGNS[c.signs.Mo].en}, the 8th from her sign at birth.`);

  b("nectar", "Nectar part of the star", g >= NECTAR[star] && g < NECTAR[star] + 4 && `${g.toFixed(1)} of ${name}'s 60 ghatis are gone. The four from ${NECTAR[star]} are nectar.`);
  const waxing = apart > 120 && apart < 240, kind = (["Ju", "Ve", "Me", ...(waxing ? ["Mo"] : [])] as Graha[]), up = kind.filter((x) => c.signs[x] === A), at = kind.filter((x) => c.signs[x] !== A && sees(c, x, A));
  b("kind", "A kind planet rises or looks at the rising sign", up.length || at.length ? `${[up.length ? `${list(up.map(en))} ${up.length > 1 ? "stand" : "stands"} in ${SIGNS[A].en}` : "", at.length ? `${list(at.map(en))} ${at.length > 1 ? "look" : "looks"} at ${up.length ? "it" : SIGNS[A].en}` : ""].filter(Boolean).join("; ").replace(/^t/, "T")}.` : false);
  const m = Math.floor(part * 15) + 1; b("muhurta", "A good part of the day", !(light ? HARD_DAY : HARD_NIGHT).includes(m) && `The ${nth(m)} of the fifteen parts of the ${light ? "day" : "night"} is not among those set aside.`);
  b("yoga", "Weekday and star agree", DAY_YOGAS.siddhaStar[w].includes(star) && `${sayDay} makes a good yoga.`);
  return { faults, blessings, of: { faults: 19 + [who.star, who.asc, who.moon].filter((x) => x !== undefined).length, blessings: 4 } };
}
