/**
 * Choosing a good time for an act (muhurta), from one book: Kalaprakashika, N. P. Subramania Iyer's English of 1917, out of copyright. Every line carries its chapter.
 *
 * - `ACTS`: one row for each act the book treats, with the lists it gives: tithis, weekdays, stars, rising signs, rising navamshas, months, time of day, houses.
 * - `FAULTS`: what spoils an hour for nearly everything (chapters 33 and 35), each with the cures of chapter 34 and the acts it does not touch.
 * - `judge`: one instant read against an act. `find`: the stretches in which the act is good, cut at exact limb, rising-sign and planet boundaries.
 *
 * Numbers are the engine's: signs and stars from 0, tithis 0-29 from the bright first, weekday 0 = Sunday, lunar months 0 = Chaitra (ending at new Moon), houses and counts from 1.
 * Three readings are ours, because the book leaves them open. (1) Chapter 34 says Jupiter, Venus or Mercury in an angle or trine ends every evil; one of the three is there
 * most of the time, so that line cures the lesser faults only, and the ones the book tells us to avoid (`bars`) need Jupiter or Venus strong in the rising sign, Jupiter strong in an
 * angle, or the fault's own cure. (2) Forenoon, noon, afternoon and evening are fifths of the day (two, one, one, one), since chapter 9 ends the Sangava at twelve ghatikas. (3) A ghatika
 * of a star or a tithi is a sixtieth of its own length; elsewhere it is 24 minutes.
 * Where the book contradicts itself the row's `note` says so. Lists that differ by caste, and effects on an unborn child, are not used.
 */
import { diff, mod, norm360, sep } from "../angle.ts";
import { aspects, grahaLon, timed, type Chart } from "../chart.ts";
import type { Ephemeris } from "../ephemeris.ts";
import { karanaName, MONTHS, tithiName, YOGAS_27 } from "../panchang.ts";
import { angles, ayanamsa, riseSet, whenReaches } from "../sky.ts";
import { DAY_MS, jdFromMs, msFromJd, offsetSeconds, ttFromUt } from "../time.ts";
import { EXALT, GRAHA_NAMES, GRAHAS, houseFrom, LORDS, NAK, NAKSHATRAS, natural, signOf, SIGNS, type Graha } from "../zodiac.ts";
import { eclipses } from "./eclipses.ts";
import { both, BURN, cells, even, openSky, passes, stations, uneven, where, type Iv, type Sky } from "./search.ts";

/* ---------- Lists in short hand ---------- */
/** What a book list says: the best, the middling, and what it bars. Anything in none of the three the book does not name. */
export interface Three { best: number[]; mid: number[]; barred: number[] }
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i), words = (s: string) => s.split(/[ ,]+/).filter(Boolean);
const codes = (names: string) => { const L = names.split(" "); return (s: string) => words(s).map((x) => { const i = L.indexOf(x); if (i < 0) throw new Error("No such name: " + x); return i; }); };
/** "*" stands for all that is left. */
const three = (all: number[], read: (s: string) => number[]) => (best: string, mid = "", barred = ""): Three => {
  const [b, m, x] = [best, mid, barred].map((s) => (s === "*" ? null : [...new Set(read(s))])), named = new Set([...(b ?? []), ...(m ?? []), ...(x ?? [])]), rest = all.filter((n) => !named.has(n));
  return { best: b ?? rest, mid: m ?? rest, barred: x ?? rest };
};
const starsOf = codes("Ash Bha Kri Roh Mri Ard Pun Pus Asl Mag PPh UPh Has Chi Swa Vis Anu Jye Mul PAs UAs Shr Dha Sha PBh UBh Rev"), signsOf = codes("Ar Ta Ge Ca Le Vi Li Sc Sa Cp Aq Pi"), daysOf = codes("Su Mo Tu We Th Fr Sa"), monthsOf = codes("Cha Vai Jye Asa Shr Bha Asv Kar Mar Pau Mag Pha");
/** "4" is the fourth of both fortnights, "b4" and "d4" of the bright and the dark, F the full Moon, N the new. */
const tithisOf = (s: string) => words(s).flatMap((x) => (x === "F" ? [14] : x === "N" ? [29] : x === "bright" ? range(0, 14) : x === "dark" ? range(15, 29) : x[0] === "b" ? [Number(x.slice(1)) - 1] : x[0] === "d" ? [Number(x.slice(1)) + 14] : [Number(x) - 1, Number(x) + 14]));
const ruledBy = (s: string) => range(0, 11).filter((n) => words(s).includes(LORDS[n])), numbers = (s: string) => words(s).map(Number);
const S = three(range(0, 26), starsOf), T = three(range(0, 29), tithisOf), D = three(range(0, 6), daysOf), R = three(range(0, 11), signsOf), N = three(range(0, 11), ruledBy), M = three(range(0, 11), monthsOf), P = three(range(0, 4), codes("forenoon noon afternoon evening night")), H = three(range(1, 12), numbers), C = three(range(1, 27), numbers), HALF = three([0, 1], codes("north south"));
const FIXED = "Ta Le Sc Aq", COMMON = "Ge Vi Sa Pi", MOVING = "Ar Ca Li Cp", SOFT = "Mo Me Ju Ve", SOFTDAYS = "Mo We Th Fr", FIXEDK = ["Shakuni", "Chatushpada", "Naga", "Kimstughna"];

/* ---------- The acts ---------- */
/** Planets in houses counted from the rising sign. "good" and "hard" are the book's benefics and malefics of the hour. */
export interface Place { who: Graha[] | "any" | "good" | "hard"; in: number[]; is: "good" | "bad" | "bar" }
export type Group = "child" | "learning" | "marriage" | "home" | "farm" | "money" | "wear" | "office" | "faith" | "travel" | "health";
export interface Act {
  id: string; name: string; group: Group; ref: string;
  tithi?: Three; day?: Three; star?: Three; sign?: Three; /** Signs of the rising navamsha. */ nav?: Three; /** Lunar months. */ month?: Three; /** Signs the Sun is in. */ sun?: Three; /** Half of the year: 0 the Sun's northern course, Capricorn to Gemini, 1 the southern. */ half?: Three;
  /** Part of the day: 0 forenoon, 1 noon, 2 afternoon, 3 evening, 4 night. */ time?: Three;
  karana?: { best: string[]; barred: string[] }; place?: Place[];
  /** Barred signs the book allows again when a benefic is in them, or also when one looks at them, or under one navamsha. */ lift?: { signs: number[]; by: "in" | "sees" | "nav"; nav?: number };
  /** Planets that must not be lost in the Sun's light, and ones that must not go backward. */ clear?: Graha[]; direct?: Graha[];
  /** Stars counted from the birth star; from the star a planet is in. */ count?: Three; from?: Partial<Record<Graha, Three>>;
  /** The rising sign counted from the birth sign, from the birth ascendant, and from the Sun's sign. */ fromSign?: Three; fromAsc?: Three; fromSun?: Three;
  /** Jupiter's sign counted from the birth sign. */ jupiter?: Three;
  /** The daylight must fall in one star and one tithi. */ steady?: true; /** Barred stars allowed once so many sixtieths of them are over. */ after?: Record<number, number>;
  /** Days barred by lunar month and tithi. */ shut?: [month: number, tithi: number][];
  /** Patterns the book praises, and ones it warns of (the third entry: it bars them). `pattern` in this file reads them. */ signsOfLuck?: [when: string, why: string][]; against?: [when: string, why: string, bars?: true][];
  age?: { unit: "days" | "months" | "years"; best: number[]; also?: number[]; text?: string }; note?: string;
}
const K = (n: number) => `Kalaprakashika ${n}`, at = (who: string, houses: number[], is: Place["is"]): Place => ({ who: ["any", "good", "hard"].includes(who) ? (who as "any") : (words(who) as Graha[]), in: houses, is });
const ANGLES = [1, 4, 7, 10], FREE = [1, 4, 5, 7, 9, 10], E8 = at("any", [8], "bar"), HARD3 = at("hard", [3, 6, 11], "good"), SOFTK = at("good", FREE, "good"), NOFIX = { best: [], barred: ["Vishti", ...FIXEDK] }, NOVISHTI = { best: [], barred: ["Vishti"] };
const softNav = N(SOFT, "", "Su Ma Sa"), softDay = D(SOFTDAYS, "", "Su Tu Sa"), HOME1 = H("1");
type Body = Omit<Act, "id" | "name" | "group" | "ref">;
const row = (id: string, name: string, group: Group, chapter: number, body: Body): Act => ({ id, name, group, ref: K(chapter), ...body });

const LUCKYVENUS: [string, string] = ["Ve:KT Ve+", "Venus stands in an angle or a trine in a sign that suits her"];
const TONSURE: Body = {
  star: S("Ash Mri Pun Pus Has Chi Shr Dha Rev", "Roh UPh Swa UAs Sha UBh", "*"), tithi: T("b2 b3 b5 b7 b10 b11 b13 d2 d3 d5", "d7", "1 4 6 8 9 14 F N d10 d11 d12 d13"), day: softDay, sign: R("Ta Ge Ca Vi Li Cp Pi", "", "Ar Le Sc Sa Aq"), lift: { signs: signsOf("Ar Le Sc Sa"), by: "sees" }, half: HALF("north", "", "south"), time: P("", "", "night"),
  place: [at("Su Ma", [7], "bar"), at("Sa Ve Ra Ke", [7], "bad"), at("Mo Me Ju", [7], "good"), at("Su Mo Ma Me Ju Sa Ra Ke", [8], "bar"), at("Ve", [8], "good")], count: C("", "", "1 10 19"), fromSign: HOME1, clear: ["Ju", "Ve"], age: { unit: "years", best: [3], also: [5, 7] },
  signsOfLuck: [["^Pi,Ar,Ta Ve|Me:1 Su:11", "Venus or Mercury rises in Pisces, Aries or Taurus with the Sun in the 11th"], ["^Ge,Ca,Le Ve|Me:1 Su:11 b", "Venus or Mercury rises in Gemini, Cancer or Leo with the Sun in the 11th, in the bright fortnight"], ["Ve:1 Su:11 Me:12 Mo/Ta,Li", "Venus rises, the Sun is 11th, Mercury 12th, and the Moon is in a navamsha of Venus"], ["hard:3,6,11 1good:KT", "the hard planets are all in the 3rd, 6th and 11th and a benefic in an angle or trine"]],
  against: [["d:Mo dark", "Monday serves only in the bright fortnight", true], ["d:We Me~hard", "on a Wednesday Mercury must not be with a hard planet", true]],
};
const STUDY: Body = {
  star: S("Mri Ard Pun Pus Has Chi Swa Shr Dha Sha", "Ash Roh UPh UAs UBh Rev", "*"), tithi: T("d1 2 3 5 6 10 11", "b1 7 12 13", "4 8 9 14 F N"), day: D("We Th Fr", "Su Mo", "Tu Sa"), nav: N("", "", "Ma Sa"), sign: R(COMMON, MOVING, FIXED), time: P("forenoon noon", "", "afternoon evening night"), place: [E8, at("any", [4], "bad"), HARD3], count: C("1 10"),
  signsOfLuck: [["d:We s:Has ^Ge,Vi Su/Ge,Vi Mo/Ge,Vi Me/Ge,Vi", "Saraswati yoga: Wednesday and Hasta under a sign of Mercury, with Sun, Moon and Mercury in his navamshas"], ["d:We am", "Wednesday morning"], ["d:Su s:Has Su:1 ^Ge,Vi", "Saraswati yoga: Sunday and Hasta, the Sun rising in a sign of Mercury"], ["d:Mo s:Has Mo:1", "Saraswati yoga: Monday and Hasta, the Moon rising"], ["d:We s:Has Me:1 ^Ge,Vi", "Saraswati yoga: Wednesday and Hasta, Mercury rising in his own sign"], ["Su@Ar Me@Ta Ve@Pi", "Saraswati yoga: the Sun in Aries, Mercury in Taurus, Venus in Pisces"], ["^Ge Ve:K Su:K Me:K Me/Sa,Pi t:13", "Saraswati yoga: Gemini rises on a 13th with Venus, Sun and Mercury in angles"], ["Me:1 Me! !d:Tu,Sa", "Saraswati yoga: Mercury rises exalted"], ["Ju:1 Ju! !d:Su,Sa", "Saraswati yoga: Jupiter rises exalted"], ["^Pi Ve:1 d:Fr", "Vidya yoga: Venus rises in Pisces on a Friday"], ["Ju! d:Th Ju:1", "Vidya yoga: Jupiter rises exalted on a Thursday"]],
  note: "Chapter 25 wants learning begun on the birth star or the 10th from it, which chapter 33 warns of for everything.",
};
const branch = (best: string): Body => ({ ...STUDY, star: S(best) });
const SOW: Body = {
  star: S("Roh Pus Mag UPh Has Swa Vis Anu Mul UAs Shr Sha UBh Rev", "Ash Mri Pun Dha", "*"), tithi: T("*", "", "1 2 4 6 7 9 11 14"), karana: { best: [], barred: ["Vishti", "Chatushpada", "Naga", "Kimstughna"] }, day: D(SOFTDAYS, "Su Tu Sa"), nav: N(SOFT), sign: R("Ta Ca Le Cp Pi", "Ge Li Aq", "*"),
  place: [HARD3, at("hard", [1, 2, 4, 5, 7, 9, 10, 12], "bad"), at("Mo", [2, 3, 4, 5, 7, 10, 11], "good"), E8, at("Ve", [7], "bad")], from: { Ve: C("7 8 9 10 11 12 13 14 15 16 17 18", "", "*") }, count: C("1 10"),
};
/** Crops the book gives a star and a weekday of their own; the general sowing stars then come second. */
const crop = (stars: string, extra: Partial<Body> = {}): Body => ({ ...SOW, star: S(stars, SOW.star!.best.filter((s) => !starsOf(stars).includes(s)).map((s) => CODE[s]).join(" "), ""), ...extra });
const CODE = "Ash Bha Kri Roh Mri Ard Pun Pus Asl Mag PPh UPh Has Chi Swa Vis Anu Jye Mul PAs UAs Shr Dha Sha PBh UBh Rev".split(" ");
const REAP: Body = {
  star: S("Bha Roh Mri Ard Pus Mag UPh Has Vis Anu UAs Shr UBh Rev"), tithi: T("*", "", "4 8 9 11 12 14 N"), karana: NOFIX, sign: R("Ta Ge Ca Vi Li Sa Pi"), day: D(SOFTDAYS), count: C("", "", "1 10 19"), time: P("", "", "night"),
  signsOfLuck: [["s:Bha ^Pi", "Pisces rises under Bharani"], ["s:Shr ^Sc", "Scorpio rises under Shravana"], ["s:Vis ^Ca", "Cancer rises under Vishakha"], ["Ju:4", "Jupiter is in the 4th, which makes every sign serve"]],
};
const HOARD: Body = {
  star: S("Mri Ard Pus UPh Has Anu UAs Shr Dha Sha UBh"), tithi: T("*", "", "4 9 14 F N"), karana: NOFIX, day: D(SOFTDAYS), nav: N(SOFT), sign: R(FIXED, COMMON), place: [HARD3, SOFTK, E8],
  signsOfLuck: [["Ju* Me:K Ve:K", "Jupiter keeps one sign in both charts, with Mercury and Venus in angles"], ["Sa:1", "Saturn rises, which the book likes for storing"], ["Ju:1", "Jupiter rises"], ["Ju:1 Ve:2 Me:11 Mo:10", "Jupiter rises, Venus 2nd, Mercury 11th, Moon 10th"]],
};
const TRADE: Body = { star: S("Ash Roh Mri Ard Pun Pus Mag PPh UPh Has Vis Jye Mul UAs Sha UBh Rev"), sign: R("Ta Ge Le Li Sc"), tithi: T("*", "", "4 6 8 9 12 14") };
const NEWFOOD: Body = {
  star: S("Ash Roh Mri Pun Pus Mag UPh Has Chi Swa Vis Anu Mul UAs Shr Dha Sha UBh Rev", "", "*"), tithi: T("*", "", "4 6 8 9 12 14 F N"), karana: NOVISHTI, day: D("We Th Fr"), nav: N("Me Ju Ve"), sign: R("Ta Ca Le Vi Li Sa Cp Aq", "Ge Pi", "Ar Sc"), month: M("*", "", "Asa Mar Mag"),
  place: [at("any", [9, 10], "bar"), at("Mo", [8, 12], "bar"), HARD3, at("hard", [1, 2, 4, 5, 7, 8, 12], "bad")], note: "The book bars Pisces, then quotes Devaratha, who calls it the best; it is read as middling.",
};
const CLOTHES: Body = {
  star: S("Ash Roh Pun Pus UPh Has Chi Swa Vis Anu UAs Dha UBh Rev", "", "*"), tithi: T("2 3 5 7 10 11 13", "*", "4 9 14 N"), day: D("We Th Fr", "Su Mo", "Tu Sa"), nav: N("Me Ju Ve"), sign: R("Ta Ge Ca Vi Li", "Cp", "*"), fromSign: HOME1, signsOfLuck: [LUCKYVENUS],
  note: "Sunday and Monday are called middling, yet the same page gives them poor effects.",
};
const HOUSE: Body = {
  star: S("Roh Mri Pun Pus UPh Chi Swa Anu Mul UAs Shr UBh Rev", "Ash Has Dha Sha", "*"), tithi: T("1 2 3 5 6 7 10 11 13", "", "9"), day: D("Mo We Th Fr Sa", "", "Su Tu"), sign: R(FIXED, "", "*"), lift: { signs: signsOf(COMMON), by: "in" }, fromSun: H("12", "2", "1"),
  place: [at("good", [1, 2, 9, 12], "good"), HARD3, E8, at("hard", [12], "bad")], clear: ["Ju", "Ve"], count: C("1 10", "", "27"), against: [["!yoga", "the book wants a day and star that make Siddha or Amrita yoga"]],
  signsOfLuck: [["Mo:10 Ju:4 Ma:11 Sa:11", "Moon 10th, Jupiter 4th, Mars and Saturn 11th: a house for eighty years"], ["Ju:1 Me:7 Sa:3 Su:6 Ve:4", "Jupiter rises, Mercury 7th, Saturn 3rd, Sun 6th, Venus 4th: a house for a hundred years"], ["Ve:1 Me:10 Ju:K Su:11", "Venus rises, Mercury 10th, Jupiter in an angle, Sun 11th: a house for a hundred years"], ["Ve:1 Ju:5 Su:3 Ma:6", "Venus rises, Jupiter 5th, Sun 3rd, Mars 6th: a house for two hundred years"], ["Mo:1 Ju:7 Me:10", "the Moon rises, Jupiter 7th, Mercury 10th: a house for six hundred years"], ["Me:1 ^Ta,Le,Sc,Aq Ju:7 Ve:10", "Mercury rises in a fixed sign, Jupiter 7th, Venus 10th: a house for six hundred years"], ["Ve:1 Ju:7 ^Ta,Le,Sc,Aq", "Venus rises with Jupiter facing her in fixed signs: a house for eight hundred years"], ["Su|Ve|Me:1 Ju:7 Mo:10", "the Sun, Venus or Mercury rises, Jupiter 7th, Moon 10th: a house for a thousand years"], ["Ju:1 ^Ta,Le,Sc,Aq Me:7 Mo:10", "Jupiter rises in a fixed sign, Mercury 7th, Moon 10th: a house for a thousand years"], ["d:Th Ju#Roh,Mri,Asl,UPh,PAs,UAs,Shr,UBh", "Raja yoga: Thursday, with Jupiter in one of his eight building stars"]],
  note: "Chitra is on both the best and the middling list. By quarter of the town: east Rohini to Pushya; south Magha, Uttara Phalguni, Hasta, Swati; west Mula, Uttara Ashadha, Shravana; north Chitra, Dhanishta, Shatabhisha, Uttara Bhadrapada; Revati anywhere. Not while the owner's wife is with child.",
};
/** A room or building with a star list of its own; everything else as for a house. */
const room = (stars: string, extra: Partial<Body> = {}): Body => { const { note: _, ...rest } = HOUSE; return { ...rest, star: S(stars), ...extra }; };
const TREAT: Body = { star: S("Ash Roh Mri Pun Pus UPh UAs UBh Has Chi Swa Anu Shr Dha Sha Rev"), signsOfLuck: [["s:Roh t:3,8,10|s:UPh t:4,8,13|s:Shr t:5|s:Mri t:6|s:Rev t:7|s:Kri t:9,11|s:Pus t:10|s:Anu t:3,12|s:Mag t:11", "tithi and star make Ugra yoga, which the book wants for treatment"]] };
const HORSE: Body = { star: S("Ash Kri Mri Pun Pus UBh Has Swa Vis Anu Dha"), sign: R("Ta Ge Ca Vi Li Sa Pi"), nav: N(SOFT) };

export const ACTS: Act[] = [
  // Chapter 3
  row("jewel-newborn", "Put first jewels on a newborn", "child", 3, { count: C("5"), note: "Chapter 33 counts the 5th star among the poor ones; here the book asks for it." }),
  row("naming", "Name a child", "child", 3, { star: S("Ash Roh Mri Ard Pun Pus UPh Has Swa Anu Shr Dha Sha Rev"), tithi: T("", "", "4 6 8 9 12 14 F N"), karana: { best: [], barred: ["Vishti", "Shakuni"] }, day: softDay, nav: N(SOFT), sign: R(FIXED, COMMON), time: P("forenoon", "", "*"), place: [E8, at("Ju", FREE, "good")], age: { unit: "days", best: [10, 12, 16], text: "or any fit day after the 10th" },
    signsOfLuck: [["Ju:KT 1hard:11 Me:K Me/good", "Jupiter in an angle or trine, a hard planet 11th, Mercury in an angle in a benefic's navamsha"], ["b Ve|Su|Ma|Sa|Ra|Ke:11 Ju|Mo:K", "bright fortnight, Venus or a hard planet 11th, Jupiter or the Moon in an angle"], ["^Ta,Ge,Ca,Vi,Li,Sa,Pi 1hard:3 Ve:12 Mo+", "a benefic's sign rises, a hard planet 3rd, Venus 12th, the Moon strong"]], note: "Common signs serve when a benefic is in them." }),
  row("cradle", "First lay a child in the cradle", "child", 3, { age: { unit: "days", best: [10, 12, 16, 32] } }),
  row("first-milk", "First feed a child milk", "child", 3, { star: S("Ash Roh Mri Pun Pus Mag UPh Has Chi Swa Anu Dha UAs Shr Sha UBh Rev"), tithi: T("", "", "4 6 8 9 14 N"), karana: NOFIX, sign: R("*", "", "Ar Sc Pi"), fromSun: H("", "", "1"), day: D(SOFTDAYS), place: [at("any", [10], "bar")], time: P("forenoon noon", "", "night"), count: C("10"), signsOfLuck: [["seen", "a benefic is in the rising sign or looks at it"]], age: { unit: "days", best: [31] } }),
  row("outing", "First take a child out of the house", "child", 3, { age: { unit: "months", best: [3, 4], text: "the 3rd month to see the Sun, the 4th to see the Moon" } }),
  row("first-rice", "First feed a child rice", "child", 3, { star: S("Ash Roh Mri Pun Pus UPh Has Chi Swa Anu UAs Shr Dha Sha UBh Rev", "", "Ard Kri Jye Bha Asl PPh PAs PBh"), tithi: T("", "", "4 6 8 9 14"), day: softDay, nav: softNav, sign: R("Ta Ge Ca Le Vi Li Sa Cp Aq"), count: C("2 4 6 8 10 11 13 15 17 19", "", "1"), fromSign: HOME1, place: [at("Ma", [8], "bar"), at("Ve", [7], "bar"), at("Me", [9], "bar"), at("any", [10], "bar"), at("any", [6], "bad")],
    age: { unit: "months", best: [6], also: [8, 10, 12], text: "a girl in an odd month" }, note: "The month matters most, so a hidden Jupiter or Venus is no bar. The 10th and 19th stars are wanted here and warned of in chapter 33." }),
  row("birthday", "Keep a child's birthday", "child", 3, { count: C("1"), note: "Kept each year on the birth star." }),
  // Chapters 4 and 5
  row("ears", "Pierce a child's ears", "child", 4, { star: S("Mri Ard Pun Pus Has Chi Shr Dha Rev"), tithi: T("2 3 5 6 7 10 11 12 13", "", "*"), day: softDay, nav: softNav, sign: R("Ta Ge Ca Vi Li Sa Pi", "Ar Cp", "Le Sc Aq"), steady: true, time: P("forenoon", "noon", "*"), place: [E8, at("Ve", [6], "bar")], age: { unit: "months", best: [6, 7, 8, 10], text: "or the 12th or 16th day" } }),
  row("tonsure", "First cut a child's hair (tonsure)", "child", 5, { ...TONSURE, note: "Not while the mother is with child, unless the child is past five. Some add the 6th and 7th of the dark fortnight." }),
  row("haircut", "Cut the hair or shave", "wear", 5, { star: S("Ash Mri Pun Pus Has Chi Shr Dha Rev", "Roh UPh Swa UAs Sha UBh Anu", "*"), day: D("Su Mo We Th Fr", "", "Tu Sa"), time: P("", "", "night"), count: C("", "", "1 10 19"), fromSign: HOME1, note: "Sunday, barred for the first cutting, is praised for later ones." }),
  // Chapters 6 to 12
  row("letters", "Teach a child the first letters", "learning", 6, { star: S("Ash Ard Pun Has Chi Swa Anu Shr Rev", "", "*"), tithi: T("b2 b3 b5 b7 b10 b11 b12 b13 d2 d3 d5", "", "1 4 6 8 9 14 F N"), day: D("We Th Fr", "Su Mo", "Tu Sa"), sign: R(COMMON, MOVING, FIXED), time: P("forenoon noon", "", "*"), half: HALF("north", "", "south"), sun: R("", "", "Aq"), karana: NOFIX, place: [E8, at("Me Ju Ve", [5], "good")], age: { unit: "years", best: [5] }, note: "The pupil faces west. Some reject Sunday." }),
  row("thread", "Sacred thread (Upanayana)", "learning", 7, { star: S("Ash Roh Mri Pun Pus UPh Has Chi Swa Anu UAs Shr Dha Sha UBh Rev"), tithi: T("b2 b3 b5 b6 b7 b10 b13 d1 d2 d3", "b11 b12 d5 d13", "4 8 9 14 F N"), day: D("We Th Fr", "Su Mo", "Tu Sa"), sign: R("Ta Ge Ca Le Vi Li Sa Pi", "", "*"), lift: { signs: signsOf("Ar Sc Cp Aq"), by: "sees" }, half: HALF("north", "", "south"), time: P("", "", "afternoon evening night"), clear: ["Ju", "Ve"], count: C("", "", "1 5 7 10 16 18 19 22 23 25 27"),
    place: [at("Mo", [1], "bar"), at("Su Ma Sa Ra Ke", ANGLES, "bar"), at("Me Ju Ve", [1], "good"), at("Mo Ju Ve", [2], "good"), at("Su Ma Me Sa", [2], "bad"), at("any", [3, 11], "good"), at("Mo Me Ju", [4, 7], "good"), at("Ve", [4, 7], "bad"), at("Su Mo Me Ju Ve", [5], "good"), at("Ma Sa Ra Ke", [5], "bad"), at("good", [6], "bad"), at("hard", [6], "good"), E8, at("Mo Me Ju Ve", [9, 10], "good"), at("Su Ma Sa Ra Ke", [9], "bad"), at("Su Ju Ve", [12], "good"), at("Mo Ma Sa", [12], "bad")],
    signsOfLuck: [["adhi", "Adhi yoga: a benefic 6th, 7th or 8th from the Moon"], ["Ju:KT Su|Ve:12 Me:2", "Jupiter in an angle or trine, the Sun or Venus 12th, Mercury 2nd"], ["Me:10 Su:11 Ve:1 Mo/good", "Mercury 10th, Sun 11th, Venus rising, the Moon in a benefic's navamsha"], ["^Pi Ju|Ve:1 Su:11 Me:10,12", "Jupiter or Venus rises in Pisces, Sun 11th, Mercury 10th or 12th"], ["^Ge Ma@Ar Ve@Ta Mo@Ca", "Gemini rises, Mars in Aries, Venus in Taurus, Moon in Cancer"], ["s:Shr,Pun q:4", "the Moon is in the last quarter of Shravana or Punarvasu"], ["Mo/Ta,Ge,Vi,Li,Sa,Pi", "the Moon is in a navamsha of Mercury, Jupiter or Venus"], ["Ju@Ca,Sa,Pi", "Jupiter is in Cancer, Sagittarius or Pisces"], ["Ju>1", "Jupiter looks at the rising sign"]],
    against: [["d:Mo dark", "Monday serves only in the bright fortnight", true], ["d:We Me%", "on a Wednesday Mercury must not be hidden", true], ["Ma>Mo", "Mars looks at the Moon", true], ["Mo/Ar,Le,Sc,Cp,Aq", "the Moon is in a navamsha of the Sun, Mars or Saturn"]], age: { unit: "years", best: [5], also: [6, 8] },
    note: "The months by caste: the book gives a different list by caste; not used. It praises the Sun 10th and Jupiter rising or 12th, and elsewhere bars the Sun in every angle and warns of Jupiter rising and 12th. Some call Shravana, Dhanishta and Shatabhisha middling. The Moon in her own navamsha is warned of, yet the last quarters of Shravana and Punarvasu are praised." }),
  row("study", "Begin a course of study", "learning", 8, STUDY),
  row("grammar", "Begin grammar or a language", "learning", 8, branch("Roh Mri Pun Pus Has Anu Dha Rev")),
  row("logic", "Begin logic", "learning", 8, branch("Ash Roh Pun Pus UPh Has Swa UAs Shr Sha UBh")),
  row("astrology", "Begin astrology or another limb of the Vedas", "learning", 8, branch("Ash Pun Pus Has Swa Mul Sha Rev")),
  row("arts", "Begin sacred books or the arts", "learning", 8, branch("Pus Dha Shr")),
  row("medicine-study", "Begin medicine or arms", "learning", 8, branch("Dha")),
  row("finish-study", "Finish a study", "learning", 8, { day: D("Mo"), time: P("evening") }),
  row("upakarma", "Renew the sacred thread (Upakarma)", "learning", 9, { month: M("Shr", "Bha"), tithi: T("F"), star: S("Shr Dha", "UAs Sha PBh UBh", "Mul PAs Rev"), against: [["eclipse", "no renewal on the day of an eclipse", true]], note: "This is the Yajur Veda's day. The Rig Veda keeps the star Shravana in the same month, the Sama Veda the 5th of the bright fortnight with Hasta. Uttara Ashadha is given among the right stars and among the wrong ones." }),
  row("mantra", "Be initiated in a mantra", "faith", 10, { month: M("Vai Shr Asv Kar Pha", "Mag", "Cha Jye Asa Bha Mar Pau"), star: S("Roh Ard Pun Pus Mag UPh Has Chi Swa Anu Jye Mul UAs Shr Dha UBh Rev"), tithi: T("", "", "4 8 N"), day: D("We", "", "Tu"), sign: R(MOVING, COMMON, FIXED), place: [E8], count: C("1 10 19"), signsOfLuck: [["ingress", "the Sun changes sign on this day, which the book likes here"]], note: "Magha is praised for the mind and then shut as a month of the fathers. Chaitra and Pausha are warned of, yet left among the months called good." }),
  row("veda", "Begin reciting the Vedas", "learning", 11, { star: S("Mri Ard Pun Pus Has Chi Swa Anu Shr Dha Sha", "Ash Roh UPh UAs UBh Rev", "*"), tithi: T("2 3 5 6 10 11", "7 13", "1 4 8 9 12 F N"), day: D("We Th Fr", "Su Mo", "Tu Sa"), nav: N("Me Ju Ve", "Su Mo", "Ma Sa"), sign: R(COMMON, MOVING, FIXED), place: [E8, at("any", [4], "bad")],
    shut: [[0, 2], [0, 14], [2, 14], [3, 9], [3, 10], [3, 14], [4, 22], [4, 14], [5, 2], [5, 17], [6, 8], [7, 11], [7, 14], [10, 6], [10, 21], [11, 14], [11, 29], [1, 2], [7, 8], [7, 10], [10, 29], [5, 27]], note: "The 14th is on neither list, though every other study bars it. The days shut are the beginnings of ages (Manvadi, Yugadi) and the two great elevenths." }),
  row("graduation", "Bath that ends student life (Samavartana)", "learning", 12, { star: S("Roh Mri Pun Pus Has Anu UAs Shr UBh Rev", "Swa", "*"), day: D("Su Mo We Th Fr", "", "Tu Sa"), sign: R("Ta Ge Vi Li Cp Pi", "", "*"), lift: { signs: signsOf("Ar Ca Le Sc Sa Aq"), by: "in" }, tithi: T("2 3 5 7 10 11 13", "12", "1 4 8 9 14 F N"), place: [E8] }),
  // Chapters 14 to 18
  row("marriage", "Marry", "marriage", 14, { star: S("Roh Mri Mag UPh Has Swa Anu Mul UAs UBh Rev", "", "*"), tithi: T("b2 b3 b5 b7 b10 b11 b13 d2 d3 d5 d7", "b6 b8 b12 F d1 d6 d8", "b4 b9 b14 d4 d9 d10 d11 d12 d13 d14 N"), day: softDay, nav: softNav, sign: R("Ge Vi Li", "Ta Ca Le Sa Aq", "Ar Sc Cp Pi"), half: HALF("north", "south"), month: M("Vai Jye Kar Pau Pha", "Cha Shr Asv", "Asa Bha Mar Mag"), clear: ["Ju", "Ve"], count: C("2 4 6 8 9", "", "1 3 5 7 10 19"), fromSign: HOME1, jupiter: H("", "", "1 3 4 6 8 10 12"),
    place: [at("any", [7], "bar"), at("Su Mo Ma", [1], "bar"), at("Sa Ra Ke", [1], "bad"), at("Me Ju Ve", [1], "good"), at("hard", [2], "bad"), at("good", [2], "good"), at("any", [3, 11], "good"), at("Su Mo Ma Sa Ra Ke", [4], "bad"), at("Me Ju Ve", [4], "good"), at("good", [5], "good"), at("Su Ma Sa Ra", [5], "bar"), at("Mo", [6], "bar"), at("Ra", [6], "bad"), at("Su Ma Me Ju Sa", [6], "good"), at("Su Ma Sa", [8], "good"), at("Mo Me Ju Ve Ra Ke", [8], "bad"), at("Su Mo Me Ju Ve Ke", [9], "good"), at("Ma Sa Ra", [9], "bad"), at("Su Ma Ra", [10], "bar"), at("Sa", [10], "bad"), at("Mo Me Ju Ve Ke", [10], "good"), at("Me Ju Ve", [12], "good"), at("Su Mo Ma Sa Ra Ke", [12], "bad")],
    signsOfLuck: [["Ju:1 Su:6 Ve:8 Mo:10", "Jupiter rises, Sun 6th, Venus 8th, Moon 10th"], ["Ju:1 Ve:8 Mo:4,7 Su:6 Sa:3 Ma:3", "Jupiter rises, Venus 8th, Moon 4th or 7th, Sun 6th, Saturn and Mars 3rd"], ["hard:3,6,10,11 good:KT", "the hard planets in the 3rd, 6th, 10th and 11th, the benefics in angles and trines"], ["Ju:1 1hard:6 Me:K Ve:K", "Jupiter rises, a hard planet 6th, Mercury and Venus in angles"], ["Ju:1 Me:1 hard:3,6,10,11 Mo:2", "Jupiter and Mercury rise, the hard planets 3rd, 6th, 10th and 11th, the Moon 2nd"], ["Ve:1 Ju:10 Su:11 Me:11", "Vishnupriya: Venus rises, Jupiter 10th, Sun and Mercury 11th"], ["Ve:1 Ju:11 0:8", "Ardhanari: Venus rises, Jupiter 11th, the 8th empty"], ["Ve:1 Ju:4 Me:2 Sa:11", "Samudra: Venus rises, Jupiter 4th, Mercury 2nd, Saturn 11th"], ["Ma:3 Sa:6 Ve:9 Ju:12", "Mahavishnu: Mars 3rd, Saturn 6th, Venus 9th, Jupiter 12th"], ["Sa:3 Ju:6 Su:10 Ma:11", "Pushya yoga: Saturn 3rd, Jupiter 6th, Sun 10th, Mars 11th"], ["Ju:1 Ve:1 Ju+ Ve+", "Jaya: Jupiter and Venus rise together, both strong"], ["Me:1 Ju:1 Ve:1 Me+ Ju+ Ve+", "Vijaya: Mercury, Jupiter and Venus rise together, all strong"], ["Ju:1 Ve:1 Mo@Ca Mo/Ca", "Jupiter and Venus rise with the Moon at home in Cancer"]],
    against: [["Mo~any", "the Moon shares her sign with another planet"]], note: "The northern half is called excellent, though Magha, inside it, is barred. For a pair give the man first, then the woman: Jupiter is counted from her sign. The ages the book gives for a bride are not used." }),
  row("nuptials", "First night together", "marriage", 16, { star: S("Roh UPh Has Swa Anu Mul UAs Shr Sha UBh Rev", "Ash Mri Pun Pus Chi Dha", "*"), day: softDay, nav: softNav, tithi: T("*", "", "4 8 9 12 14 F N"), count: C("", "", "1 10 19"), sign: R("Ta Ge Ca Le Vi Li Pi", "", "*"), place: [E8, at("any", [1], "bad")] }),
  row("pumsavana", "Rite of the third month (Pumsavana)", "marriage", 17, { star: S("Pus Shr"), tithi: T("*", "", "4 6 8 9 12 14 F N"), sign: R("*", "", "Ge Ca Vi"), day: D(SOFTDAYS), nav: N(SOFT), place: [E8, at("Mo", [1, 12], "good"), SOFTK, at("hard", FREE, "bad"), HARD3], signsOfLuck: [["Ve>1", "Venus looks at the rising sign"], ["Mo+", "the Moon is in a sign that suits her"]], age: { unit: "months", best: [3], also: [4, 6, 8], text: "month of pregnancy" }, note: "Usually held together with Simanta, whose rules then apply." }),
  row("simanta", "Blessing of the mother-to-be (Simanta)", "marriage", 17, { star: S("Roh Mri Pun Pus UPh UAs UBh Has Shr Rev", "Ash Anu Mul"), tithi: T("", "F", "4 6 8 9 14 N"), day: softDay, nav: softNav, sign: R("*", "", "Le Sc"), place: [E8], count: C("", "", "3 5 7 10 19 22 27"), age: { unit: "months", best: [4, 6, 8], also: [5, 7], text: "month of a first pregnancy" }, note: "The month comes first, so a hidden Jupiter or Venus is no bar. Some allow the 4th and 14th too when the Moon is strong." }),
  row("birth-room", "Make ready the birth room", "marriage", 18, { star: S("Ash Roh Mri Pun UPh Has Chi Swa Anu UAs UBh Rev"), tithi: T("*", "", "4 8 9 14 F N"), karana: NOFIX, day: softDay, nav: softNav, sign: R(FIXED, COMMON, MOVING) }),
  // Chapter 19
  row("enter-land", "Set foot on the land to begin the farming year", "farm", 19, { star: S("Bha Ard Pus Mag UPh Chi Swa Anu UAs UBh"), tithi: T("1 2 3 5 7 10 11 13", "", "4 6 8 9 12 14"), day: D("Mo Tu We Th", "Sa"), sign: R("Ta Le Vi Sc"), fromSun: H("1"), count: C("1 10"), note: "Some condemn the 2nd and 7th." }),
  row("plough", "First ploughing", "farm", 19, { star: S("Roh Pun Pus UPh Has Anu Mul UAs UBh", "Ash Mri Mag Chi Swa Vis Shr Dha Sha"), from: { Su: C("7 11 12 19 20 24 25 26", "3 4 5 6 13 14 15", "*") }, tithi: T("b1 b2 b3 b5 b7 b10 b11 b13", "", "*"), sign: R("Ta Ge Ca Cp Pi", "Vi Li Sa", "Ar Le Sc Aq"), place: [at("hard", [1], "bar")], count: C("1 10"), fromSign: HOME1,
    signsOfLuck: [["Mo@Ta,Ca,Li,Sc,Cp,Aq,Pi", "the Moon is in a watery sign"], ["Ju:1 Ve:1", "Jupiter and Venus rise"], ["s:Roh n:Mo,Me,Ju,Ve", "Rohini, with a benefic's navamsha rising"], ["^Ta s:Roh am", "Taurus rises in the forenoon under Rohini"]], note: "Plough to the east or north. Stars 3 to 6 and 13 to 15 from the Sun's are both praised and warned of, so they are middling." }),
  row("sow", "Sow grain", "farm", 19, SOW),
  row("sow-roots", "Sow root crops", "farm", 19, { ...SOW, star: S("Bha Kri Mag PPh Vis Mul PAs PBh") }),
  row("sow-flowers", "Sow flowers and fruiting creepers", "farm", 19, { ...SOW, star: S("Mri Pun Has Chi Swa Anu Jye Rev"), signsOfLuck: [["d:Fr Ve:1", "Friday with Venus rising, for flowering trees"], ["d:Mo Mo:1", "Monday with the Moon rising, for water flowers"]] }),
  row("sow-paddy", "Sow paddy", "farm", 19, crop("Swa Shr", { day: D("Su", SOFTDAYS), signsOfLuck: [["d:Su Su:1", "Sunday with the Sun rising"]] })),
  row("sow-millet", "Sow millet and mixed grains", "farm", 19, crop("Chi", { day: D("Tu", SOFTDAYS), signsOfLuck: [["d:Tu Ma:1", "Tuesday with Mars rising"]] })),
  row("sow-sugarcane", "Plant sugar cane", "farm", 19, crop("Pun")),
  row("sow-sesame", "Sow sesame", "farm", 19, crop("Anu")),
  row("sow-black-gram", "Sow black gram", "farm", 19, crop("Sha", { day: D("Sa", SOFTDAYS), time: P("noon"), signsOfLuck: [["d:Sa Sa:1", "Saturday with Saturn rising"]] })),
  row("plant-palms", "Plant palms: areca, coconut, palmyra", "farm", 19, crop("Ash", { day: D("We", "Mo Th Fr"), signsOfLuck: [["d:We Me:1", "Wednesday with Mercury rising"], ["^Aq Ve:1", "Venus rises in Aquarius, the book's hour for coconut"]] })),
  row("plant-trees", "Plant long-lived fruit trees", "farm", 19, crop("Roh", { day: D("Th", "Mo We Fr"), signsOfLuck: [["d:Th Ju:1", "Thursday with Jupiter rising"]] })),
  // Chapter 20
  row("reap", "Begin the harvest", "farm", 20, REAP),
  row("pick-fruit", "Gather fruit", "farm", 20, { ...REAP, sign: R("Ar Ca") }),
  row("store-grain", "Bring in and store grain", "farm", 20, { month: M("*", "", "Shr Bha"), star: S("Bha Roh Mri PPh Ard Pun Pus Mag UPh Has Swa Anu Mul UAs Shr UBh Rev"), tithi: T("*", "", "4 6 8 9 12 14 N"), karana: NOFIX, day: D("Mo Th Fr Sa", "We", "Su Tu"), nav: N("Mo Ju Ve Sa", "Me", "Su Ma"), sign: R(FIXED, COMMON, MOVING), place: [at("good", FREE, "good"), HARD3, at("Sa", [4], "good"), at("Su Ma Ra Ke", [1, 2, 12], "bad"), at("Sa", [2, 12], "bad")],
    signsOfLuck: [["^Ta,Le,Sc,Aq Sa>1 Ju:7", "a fixed sign rises, seen by Saturn, with Jupiter 7th"], ["^Ta m:Mag s:Mag|^Ta m:Pha s:UPh|m:Pau s:Pus|m:Shr s:Shr", "Dhanya Parvata: the month's own star"], ["Sa:1 Ju:7 t:F", "Dhanya Meru: Saturn rises, Jupiter 7th, the Moon facing the Sun"], ["Sa:1 pm", "Saturn rises after midday"], ["Ju:1 Mo:12 Su:6", "Jupiter rises, Moon 12th, Sun 6th"], ["Ju:1 Mo:4 Su:11 Sa:7", "Dhanyarnava: Jupiter rises, Moon 4th, Sun 11th, Saturn 7th"]], note: "Signs just held, or next to be held, by hard planets are to be left, yet Saturn rising is praised. Shravana is barred as a month and praised with its own star." }),
  row("use-grain", "Open the grain store", "farm", 20, { star: S("Ash Mri Pun Pus PPh UPh UAs Shr Dha PBh UBh Rev", "Asl Mag", "Bha Kri Roh Ard Chi Swa Jye Mul Sha"), tithi: T("*", "", "4 8 9 14 N"), karana: NOFIX, day: D("Mo We Th Sa", "Fr", "Su Tu"), nav: N("", "Ve", "Su Ma"), sign: R(FIXED, COMMON, MOVING), place: [HARD3, SOFTK, E8], signsOfLuck: [["d:Sa ^Sa,Pi", "Saturday under a sign of Jupiter"]], note: "Friday is barred by the book and praised by others it quotes." }),
  // Chapter 21
  row("treasure", "Lay up gold or savings", "money", 21, HOARD),
  row("metals", "Store base metals", "money", 21, { ...HOARD, signsOfLuck: [["Ve:1 Mo:10 Ju:10", "Venus rises with the Moon and Jupiter 10th"]] }),
  row("silver", "Make or store silver", "money", 21, { ...HOARD, signsOfLuck: [["d:Sa s:Roh Ve:1 ^Aq", "Saturday and Rohini, with Venus rising in Aquarius"]] }),
  row("scents", "Collect scents and fine woods", "money", 21, { ...HOARD, signsOfLuck: [["Ju:1 Mo:12", "Jupiter rises with the Moon 12th"]] }),
  row("library", "Start a library or an archive", "money", 21, { ...HOARD, signsOfLuck: [["Me!", "Mercury is exalted"], ["Me! Me:1 d:Th", "Mercury rises exalted on a Thursday"]] }),
  row("hire", "Hire people or place a deposit", "money", 21, { day: D("Th"), signsOfLuck: [["d:Th Ju:1 Su:11 Sa:6", "Thursday, Jupiter rising, Sun 11th, Saturn 6th"], ["Ju:1", "Jupiter rises"]] }),
  row("take-land", "Take possession of land", "money", 21, { star: S("Ash Roh Mri Pun Pus UPh Has Swa Anu UAs Shr Dha Sha UBh"), tithi: T("", "", "4 9 14"), karana: NOVISHTI, signsOfLuck: [["^Ca s:Bha,Ard,Vis,Has q:4", "Cancer rises in the last quarter of Bharani, Ardra, Vishakha or Hasta: for land that is disputed"], ["Su:1 Ke:1", "the Sun and Ketu rise together"]] }),
  row("buy-land", "Buy land", "money", 21, { day: D("Mo Tu We Sa"), signsOfLuck: [["d:Mo Mo:1|d:Tu Ma:1|d:We Me:1|d:Sa Sa:1", "the day's own planet is rising"]] }),
  row("buy-cattle", "Buy cattle", "money", 21, { day: D("Mo Tu We Sa"), star: S("Kri Ard Mag Asl Swa Anu Ash Pun Pus Has Vis Jye Dha Rev"), signsOfLuck: [["d:Mo Mo:1|d:Tu Ma:1|d:We Me:1|d:Sa Sa:1", "the day's own planet is rising"]] }),
  row("sell-cattle", "Sell cattle", "money", 21, { star: S("Ash Pun Pus Has Vis Jye Dha Rev", "", "Kri Ard Mag Asl Swa Anu"), note: "Swati is good for buying and selling cows on one page and bad for selling cattle on the page before." }),
  row("buy-sheep", "Buy sheep", "money", 21, { day: D("Th"), star: S("Pus", "Kri"), sign: R("Ar"), note: "Chapter 27 adds the first half of Krittika." }),
  row("trade", "Buy or sell, sign a deal", "money", 21, TRADE),
  row("lend", "Lend money or take a pledge", "money", 21, { star: S("", "", "Kri Vis Bha Mag PPh PAs PBh Ard Asl Jye Mul"), against: [["Ra:1 y:16 eclipse", "Rahu rises in Vyatipata on a day of eclipse", true]], note: "These stars are said to keep the loan from coming back." }),
  row("give-gold", "Part with gold, as a loan or a gift", "money", 21, { star: S("", "", "Kri Mag Mul Sha UPh Pun"), count: C("", "", "1") }),
  row("borrow", "Borrow money", "money", 32, { against: [["Ra:1 y:16 eclipse", "Rahu rises in Vyatipata on a day of eclipse", true]], note: "The book has one rule for borrowing; the rest is what spoils any start." }),
  row("repay", "Repay a debt", "money", 32, { star: S("Ash Anu"), place: [at("hard", [8], "good")], signsOfLuck: [["s:Ash,Anu Mo:1", "Maitra hour: the Moon rises in Ashwini or Anuradha, and even a small payment counts"], ["gulika d:Tu t:9|gulika d:Sa t:14|gulika d:Su t:4", "Gulika's hour on Tuesday the 9th, Saturday the 14th or Sunday the 4th"], ["^Ar,Ca,Li,Cp d:Sa t:13", "a moving sign on a Saturday that is also the 13th"]], against: [["vishti gulika d:Su,Tu,Sa t:4,9,14", "Vishti and Gulika's hour together on a hard weekday and an empty tithi", true]], note: "A hard planet 8th is wanted here, where other acts want the 8th empty." }),
  // Chapters 22 to 24
  row("new-grain", "First meal of the new harvest", "farm", 22, NEWFOOD),
  row("new-flowers", "First use of the season's flowers", "farm", 22, { ...NEWFOOD, sign: R("Ar") }),
  row("new-fruit", "First taste of the season's fruit", "farm", 22, { ...NEWFOOD, sign: R("Pi") }),
  row("new-greens", "First taste of the season's greens", "farm", 22, { ...NEWFOOD, sign: R("Sc") }),
  row("clothes", "Wear new clothes", "wear", 23, CLOTHES),
  row("ornament", "Wear a new ornament", "wear", 24, { star: S("Ash Roh Mri Pun Pus Mag UPh Has Chi Swa Anu UAs Shr UBh Rev"), tithi: T("1 5 6 10 11 F", "", "*"), day: softDay, nav: softNav, sign: R("Ta Ge Vi Sa Pi"), place: [SOFTK, HARD3, E8], count: C("1 10"), signsOfLuck: [LUCKYVENUS, ["yoga", "day and star make Siddha or Amrita yoga"], ["Ju:1 Ju!", "Jupiter rises exalted"], ["^Sa,Pi Su:11", "a sign of Jupiter rises with the Sun 11th"], ["Mo:1 Mo! Ju:7", "the Moon rises exalted, facing Jupiter"], ["^Ar Su@Ar", "the Sun rises in Aries, for rings"], ["^Ta Mo@Ta", "the Moon rises in Taurus, for the head"], ["Ju@Sa Ve@Li", "Jupiter and Venus are in their trine signs, for jewels with stones"]] }),
  row("new-things", "First use a vehicle, instrument, vessel or seat", "wear", 24, CLOTHES),
  // Chapter 25
  row("foundation", "Lay the foundation of a house", "home", 25, HOUSE),
  row("town", "Found a town or colony", "home", 25, room("Ash Chi Rev")),
  row("barracks", "Build barracks", "home", 25, room("UBh")),
  row("granary", "Build a granary", "home", 25, room("UPh UAs Anu Roh Shr Mag")),
  row("eating-house", "Build an eating house or hostel", "home", 25, room("Bha Ard Jye Mul Kri Vis Mag UAs PPh")),
  row("dining-room", "Build a dining room", "home", 25, room("Has")),
  row("bedroom", "Build a bedroom", "home", 25, room("Mul PPh Swa", { note: "Mula for the foundation of a bedroom; Purva Phalguni and Swati for a dormitory." })),
  row("lamp-room", "Build a place for the lamp", "home", 25, room("Kri")),
  row("oven", "Set up an oven", "home", 25, { star: S("Rev"), day: D(SOFTDAYS), sign: R("Ta Ge Ca Vi Li Sa Pi"), place: [E8] }),
  row("water-store", "Make a trough or tank for water", "home", 25, room("Anu Mul Rev", { note: "The book speaks of troughs and vessels for water; it has no rule for digging a well." })),
  row("outbuildings", "Build a kitchen, cowshed or rice mill", "home", 25, { ...HOUSE, month: M("Jye Bha Mar Pha"), note: undefined }),
  row("pillars", "Raise pillars and beams", "home", 25, { ...HOUSE, note: "As for the foundation, the book says; pillars and inner doorways should be odd in number." }),
  row("door-frame", "Set the door frame", "home", 25, { star: S("Roh Mri UPh Chi Anu UAs UBh Rev"), tithi: HOUSE.tithi, day: HOUSE.day, sign: R(FIXED, "", "*"), place: [E8] }),
  row("doors", "Hang the doors", "home", 25, { star: S("Ash Pus Has Roh UPh UAs UBh"), day: D("We Fr"), sign: R(COMMON) }),
  row("roof", "Roof a house or mend its roof", "home", 25, { sign: R(COMMON, "Ta Li"), day: D(SOFTDAYS), signsOfLuck: [["Ve:1 Ju:K", "Venus rises with Jupiter in an angle"], ["1good:1 Mo@Ta,Ca,Li,Sc,Cp,Aq,Pi", "a benefic rises and the Moon is in a watery sign"], ["d:Fr ^Ta,Li Ve:1", "Friday with Venus rising in her own sign"], ["d:Mo Mo@Ca", "Monday with the Moon in Cancer"]], against: [["d:Tu am ^Ar,Le,Sa Ma:1", "Tuesday morning with Mars rising in a fiery sign", true]] }),
  row("whitewash", "Clean and whitewash walls", "home", 25, { day: D(SOFTDAYS), tithi: T("", "", "14") }),
  row("repairs", "Repair a floor or a house", "home", 25, { against: [["Ma#moon s:Kri,Mag,Pus,PPh,Has,Mul,Rev", "Mars is in the day's star, one of seven the book names", true]] }),
  row("churn", "Set up a dairy and first churn", "farm", 25, { sign: R("Ca"), star: S("Ash Pun Pus Has Swa Shr Dha Sha"), day: D("Mo"), signsOfLuck: [["Mo:1", "the Moon is rising"]] }),
  row("milk-cow", "Begin milking a cow", "farm", 25, { signsOfLuck: [["Mo:1 Mo/good", "the Moon rises in a benefic's navamsha"]] }),
  row("lathe", "Begin work on a lathe", "home", 25, { day: D("Su"), star: S("Rev"), sign: R("Le"), nav: N("Sa Ma"), signsOfLuck: [["Su:1 ^Le", "the Sun rises in Leo"]] }),
  row("butter", "Melt butter for the first time", "farm", 25, { star: S("Kri Jye Vis"), day: D("We Mo"), signsOfLuck: [["d:We s:Kri,Jye Mo/good|d:Mo s:Vis", "Wednesday with Krittika or Jyeshtha, or Monday with Vishakha"]] }),
  // Chapter 26
  row("enter-house", "Move into a house", "home", 26, { star: S("Roh Mri Pun Pus UPh Has Anu UAs Shr Sha UBh Rev"), tithi: T("b2 b3 b5 b7 b10 b11 b13 d1 d2 d3 d5 d7 d10", "", "d11 d12 d13 d14 N"), day: D(SOFTDAYS, "Sa", "Su Tu"), nav: N(SOFT, "Sa", "Su Ma"), sign: R(FIXED, COMMON, MOVING), lift: { signs: signsOf(MOVING), by: "nav", nav: 1 }, time: P("forenoon noon"), clear: ["Ju", "Ve"], place: [E8], fromSign: H("3 6 10 11 12", "1", "2 4 5 7 8 9"),
    signsOfLuck: [["1good:1", "a benefic is in the rising sign"]], note: "The birth sign itself is good to rise when it is a fixed sign. Some allow a night entry when a benefic holds the rising sign or navamsha. The hour should suit the wife; not while she is with child." }),
  // Chapter 27
  row("office", "Take up office (coronation)", "office", 27, { tithi: T("b1 b2 b3 b5 b7 b10 b11 b13", "", "b9 dark"), star: S("Ash Roh Mri Pun Pus UPh Has Anu UAs Shr UBh Rev"), sign: R("*", "", "Vi Li Sc Cp"), place: [E8, HARD3], time: P("forenoon"), clear: ["Ju", "Ve"], count: C("1 10"), note: "The birth star and the 10th from it are wanted here (chapter 25) and warned of in chapter 33." }),
  row("audience", "Call on a ruler or an employer", "office", 27, { star: S("Ash Roh Mri Pus UPh Has Chi Anu Shr Dha Rev"), sign: R(FIXED), tithi: T("b1 b2 b3 b5 b6 b7 b8 b10 b11 b12 b13 F", "", "4 9 14"), day: D("Su We Th Fr"), nav: N("Su Me Ju Ve"), signsOfLuck: [["^Ge,Vi Ju:1 Ju*", "Jupiter rises in a sign of Mercury, in one sign in both charts"]] }),
  row("receive-dues", "Receive tribute or dues for the first time", "office", 27, { star: S("Mri Pun UPh Has Chi Swa Shr Dha Sha"), day: D("We Th Fr"), nav: N("Me Ju Ve"), sign: R("Ta Ge Vi Li Sa Pi", "", "Ar Sc Aq"), tithi: T("", "", "1 4 8 9 14 F N"), place: [E8] }),
  row("pay-dues", "Pay tribute, or meet someone in power", "office", 27, { star: S("Mri Pus UPh Anu Shr Sha"), tithi: T("*", "", "4 9 14"), sign: R(FIXED), day: D("Su We Th Sa"), note: "The list for calling on a ruler has Friday where this one has Saturday." }),
  row("ride", "First ride a horse or a vehicle", "travel", 27, { star: S("Ash Roh Mri Pun Mag UPh Has Chi Swa Anu UAs Shr UBh Rev"), tithi: T("*", "", "1 6 11 F"), day: D("*", "", "Su Tu"), fromSign: HOME1 }),
  row("weapons", "Put on or begin using weapons", "office", 27, { star: S("Ash Bha Kri Ard Asl Mag PPh Chi Jye Sha Rev"), tithi: T("4 9 14"), karana: { best: ["Vishti"], barred: [] }, day: D("Su Tu Th"), sign: R("Ar Le Sc Sa Cp Aq Pi"), nav: N("Su Ma Ju Sa") }),
  row("elephant", "Buy, train or mount an elephant", "office", 27, { star: S("Ash Mri Pun Pus Mag UPh Has Anu UAs Shr Dha UBh"), day: D(SOFTDAYS), nav: N(SOFT), sign: R("Ge Le Vi Li Sc Aq"), signsOfLuck: [["seen", "a benefic is in the rising sign or looks at it"]] }),
  row("stable", "Build a stable", "office", 27, { signsOfLuck: [["Su@Ar,Le Ju|Ve|Mo:1 Mo/good", "the Sun in Aries or Leo, a benefic rising, the Moon in a benefic's navamsha"]] }),
  row("horse", "Buy or break in a horse", "office", 27, HORSE),
  // Chapter 28
  row("deity", "Install a deity in a temple or shrine", "faith", 28, { half: HALF("north", "", "south"), month: M("*", "", "Mag"), tithi: T("b1 b2 b3 b5 b6 b7 b10 b11 b13", "", "b9 dark"), star: S("Roh Mri Pun Pus UPh Has Swa UAs UBh", "Ash Chi Anu Mul Shr Dha"), day: D(SOFTDAYS), nav: N(SOFT), sign: R(FIXED, COMMON, MOVING), clear: ["Ju", "Ve"],
    place: [at("Su Mo Ma Sa Ra", [1], "bar"), at("hard", [2, 4, 5, 9, 10], "bad"), at("good", [2, 9, 10], "good"), at("any", [3, 11], "good"), at("Me Ju Ve", [4, 5], "good"), at("Mo", [5, 6], "bad"), at("hard", [6], "good"), at("Ju Ve", [6], "bad"), at("Su", [7], "bar"), at("Ma Me Ve Sa", [7], "bad"), at("Mo Ju", [7], "good"), E8, at("Me Ju", [12], "good"), at("Su Mo Ma Ve Sa Ra Ke", [12], "bad")], signsOfLuck: [["Mo@Ta", "the Moon is exalted, which the book asks for first"]], against: [["Mo@Sc", "the Moon is in the sign of her fall"]], note: "For a goddess a common sign is as good as a fixed one." }),
  // Chapter 29
  row("travel", "Set out on a journey", "travel", 29, { sun: R("", "", "Ca Sc Pi"), month: M("", "", "Asa"), star: S("Ash Mri Pus Has Anu Shr Dha Rev", "Roh Pun UPh Chi Mul UAs Sha", "Bha Kri Ard Asl Mag PPh Swa Vis Jye PAs PBh"), after: { 2: 13, 1: 7, 9: 14, 10: 16, 19: 16, 24: 16, 14: 14, 8: 14, 15: 14, 5: 14, 17: 14 }, tithi: T("b2 b3 b5 b7 b10 b11 b13", "d2 d3 d5 d7 d10 d11 d13", "1 4 6 8 9 12 14 F N"), day: D("We Th Fr", "", "*"), nav: N("Me Ju Ve", "", "*"), sign: R("Ta Ca Le Li Sa", "", "*"),
    fromSign: H("1 2 3 6 11", "", "4 5 7 8 9 10 12"), fromAsc: H("2 3 6 10 11", "7", "1 4 5 8 9 12"), fromSun: H("12", "", "1 2"), clear: ["Ma", "Me", "Ju", "Ve"], direct: ["Ma", "Me", "Ve"], count: C("", "", "1 27"), place: [at("hard", ANGLES, "bad"), at("good", ANGLES, "good")],
    signsOfLuck: [["Mo:3,6,9,12 Ju:K", "the Moon in the 3rd, 6th, 9th or 12th and Jupiter in an angle"], ["Mo:1 Ju|Ve:K", "the Moon rises with Jupiter or Venus in an angle"], ["Ju:1 Ju+ !Mo:8", "Jupiter rises strong and the Moon is not 8th"], ["Mo:7 Ve:4 Me:4", "the Moon 7th, Venus and Mercury 4th"], ["Ve:1 Me:2 Su:3", "Venus rises, Mercury 2nd, Sun 3rd"], ["Me:4 Ju:2,5,7,9", "Mercury 4th, Jupiter 2nd, 7th or in a trine"], ["Ju|Ve|Me:KT Ju|Ve|Me+", "Jupiter, Venus or Mercury stands strong in an angle or trine"], ["good:2,11 Su:10", "the benefics 2nd and 11th, the Sun 10th"], ["Ju:1 hard:3,6,11 !Ve:7", "Jupiter rises, the hard planets 3rd, 6th and 11th, Venus not 7th"]],
    against: [["!1good:K", "no benefic is in an angle"], ["Mo~any", "the Moon shares her sign with another planet"], ["^Ca,Le p:3,4,5", "the middle third of Cancer or Leo is rising", true], ["level", "day and night are equal", true]],
    note: "The book bars the dark fortnight and then counts its tithis among the good; they are middling. Wednesday is on its best list and given a poor effect below it. Kalamrita, which it quotes, allows Aries and Pisces. Give `towards` for the rules of direction." }),
  row("return", "Come home from a journey", "travel", 29, { sign: R("Ta Ge Le Sa Aq Pi", "Ar Vi", "Ca Li Sc Cp"), lift: { signs: signsOf("Sc"), by: "in" }, note: "Not on the 8th day or in the 9th month after setting out." }),
  row("move-cow", "Take a cow to a new place", "travel", 29, { star: S("Bha Kri Roh Asl Mag PPh UPh Chi Vis Shr Sha UBh Rev", "", "Pun Swa Anu"), against: [["d:Fr s:Shr|d:We s:Roh", "Friday with Shravana and Wednesday with Rohini are barred for cattle", true]], note: "Some condemn Rohini." }),
  // Chapter 31
  row("treatment", "Begin medical treatment", "health", 31, TREAT),
  row("medicine", "Take a medicine for the first time", "health", 31, { star: S("Ash Pun Has Chi"), day: D(SOFTDAYS), sign: R(MOVING) }),
  row("surgery", "Surgery and outward remedies", "health", 31, { star: S("Ard Asl Jye Mul"), day: D("Tu Sa"), tithi: T("4 9 14"), sign: R("Ar Ta Ca Vi"), place: [E8], signsOfLuck: [["Ma+", "Mars is strong"]], note: "An urgent operation does not wait for an hour." }),
  row("treat-rheumatism", "Begin treatment of rheumatism", "health", 31, { star: S("Ash Asl Shr"), day: D("Th"), tithi: T("3 8 13") }),
  row("treat-bile", "Begin treatment of the bile", "health", 31, { star: S("Pun Pus Swa Mul Rev"), day: D("Th Fr"), tithi: T("1 2 6 11 12"), sign: R(MOVING), signsOfLuck: [["d:Th t:1,6,11 s:Swa,Mul,Pus|d:Fr t:2,6,12 s:Pun,Rev,Swa", "weekday, tithi and star are all from one of the two sets the book gives"]] }),
  row("treat-phlegm", "Begin treatment of wind and phlegm", "health", 31, { star: S("Bha Kri Ard"), day: D("Tu"), sign: R(MOVING) }),
  row("make-medicine", "Prepare medicines", "health", 31, { day: D("Su Mo We Th Fr"), nav: N("Su Mo Me Ju Ve"), tithi: T("4 6 8 9 14", "1 11", "2 12"), karana: { best: FIXEDK, barred: ["Vishti"] }, sign: R(MOVING, COMMON, FIXED), place: [at("any", [6, 7, 8], "bar")], signsOfLuck: [["Sa:K Ma:K Su:K", "Saturn, Mars and the Sun are in angles, for a remedy of many uses"]] }),
  row("recovery-bath", "First bath after an illness", "health", 31, { star: S("Ash Bha Kri Mri Ard Pus PPh Has Chi Vis Mul PAs PBh"), count: C("", "", "1 3 5 7 10 12 14 16 22"), day: D("Tu We Th", "Su Sa"), nav: N("Ma Me Ju", "Sa Su"), sign: R("Ar Ge Vi Sc Sa Pi", "Cp Aq"), tithi: T("", "", "4 8 9 14 N"), place: [SOFTK, HARD3] }),
  row("oil-bath", "Take an oil bath", "health", 31, { day: D("Mo We Sa", "", "Su Tu Th Fr"), tithi: T("2 3 5 7 10 13", "", "1 4 6 9 14 N"), star: S("", "", "Ard UPh Jye Shr"), count: C("", "", "1 10 19"), signsOfLuck: [["d:Th t:3,5 s:Swa", "Thursday the 3rd or 5th with Swati, which the book praises"]], note: "Tuesday and Friday are called good for women." }),
];
const byId = new Map(ACTS.map((a) => [a.id, a]));
export const actOf = (act: Act | string): Act => { const a = typeof act === "string" ? byId.get(act) : act; if (!a) throw new RangeError("No such act: " + act); return a; };

/* ---------- The sky at one instant ---------- */
/** A person for whom the hour is chosen: birth star and birth sign of the Moon, and if known the rising sign at birth. `towards`: the way the journey goes, 0 east, then clockwise by eighths. */
export interface Who { star?: number; sign?: number; asc?: number; towards?: number }
export const WAYS = ["east", "south-east", "south", "south-west", "west", "north-west", "north", "north-east"];
type Lot<X> = Record<Graha, X>;
/** What every rule reads. All of it stands still between two of the edges that `find` cuts at. */
export interface Facts {
  jd: number; sign: Lot<number>; nav: Lot<number>; star: Lot<number>; house: Lot<number>; back: Lot<boolean>; hidden: Lot<boolean>;
  asc: number; ascNav: number; /** Which ninth of the rising sign, 0-8. */ ninth: number;
  tithi: number; karana: string; yoga: number; quarter: number; /** How far the Moon is through her star and the tithi through itself, 0-1. */ starPart: number; tithiPart: number;
  weekday: number; day: boolean; /** Share of the day, or of the night, gone by. */ part: number; /** Ghatikas since sunrise. */ ghati: number; time: number; /** A star or tithi begins and ends between two sunrises; one of them changes in daylight. */ crowded: boolean; changes: boolean; level: boolean;
  month: number; extra: boolean; lost: boolean; /** Full Moons in the Sun's month. */ fulls: number; newStar: number; /** Days since the Sun entered his sign, days until he leaves it. */ since: number; until: number; sixty: boolean;
  eclipse: boolean; near: boolean; guide: Record<"Ju" | "Ve", "hidden" | "old" | "young" | null>; good: Graha[]; hard: Graha[];
}
interface Stretch { from: number; to: number; n: number }
interface Clock { eph: Ephemeris; sky: Sky; lat: number; lon: number; stars: Stretch[]; tithis: Stretch[]; suns: Stretch[]; moons: (Stretch & { extra: boolean; lost: boolean; star: number })[]; days: Map<number, { rise: number; set: number; next: number } | null>; level: Map<number, boolean>; dark: Map<number, number[]> }
const clocks = new WeakMap<Ephemeris, Map<string, Clock>>();
function clockOf(eph: Ephemeris, lat: number, lon: number): Clock {
  if (Math.abs(lat) > 66) throw new RangeError("The rising sign cannot be followed beyond the polar circles");
  let m = clocks.get(eph); if (!m) clocks.set(eph, (m = new Map())); if (m.size > 20) m.clear();
  const k = `${lat},${lon}`; let c = m.get(k);
  if (!c || c.stars.length > 4000) m.set(k, (c = { eph, sky: openSky(eph), lat, lon, stars: [], tithis: [], suns: [], moons: [], days: new Map(), level: new Map(), dark: new Map() }));
  return c;
}
const MO_SU = 12.1908, lonAt = (c: Clock, g: Graha) => (t: number) => grahaLon(c.eph, g, t), apart = (c: Clock) => (t: number) => norm360(grahaLon(c.eph, "Mo", t) - grahaLon(c.eph, "Su", t));
/** The stretch of a list that holds an instant, worked out once. The last one used is tried first. */
function held<X extends Stretch>(list: X[], jd: number, make: () => X): X { for (let i = list.length - 1; i >= 0; i--) if (jd >= list[i].from && jd < list[i].to) return list[i]; const x = make(); list.push(x); return x; }
/** The step of a growing angle that holds an instant: steps `width` degrees wide, `rate` degrees a day. */
function step(f: (t: number) => number, width: number, rate: number, jd: number): Stretch { const n = Math.floor(f(jd) / width), from = whenReaches(f, n * width, jd - (1.35 * width) / rate - 0.3 * (width / rate), rate); return { n, from, to: whenReaches(f, norm360((n + 1) * width), from + (0.4 * width) / rate, rate) }; }
const starAt = (c: Clock, jd: number) => held(c.stars, jd, () => step(lonAt(c, "Mo"), NAK, 13.1764, jd)), tithiAt = (c: Clock, jd: number) => held(c.tithis, jd, () => step(apart(c), 12, MO_SU, jd)), sunAt = (c: Clock, jd: number) => held(c.suns, jd, () => step(lonAt(c, "Su"), 30, 0.98565, jd));
const moonAt = (c: Clock, jd: number) => held(c.moons, jd, () => {
  const e = apart(c); let from = jd - e(jd) / MO_SU; for (let i = 0; i < 9; i++) from -= diff(e(from), 0) / MO_SU;
  const to = whenReaches(e, 0, from + 20, MO_SU), a = signOf(lonAt(c, "Su")(from)), b = signOf(lonAt(c, "Su")(to)), gone = mod(b - a, 12);
  return { from, to, n: (a + 1) % 12, extra: gone === 0, lost: gone > 1, star: Math.floor(lonAt(c, "Mo")(from) / NAK) % 27 };
});
function dayAt(c: Clock, jd: number) {
  const on = (d: number) => { let x = c.days.get(d); if (x === undefined) { const mid = d - 0.5 - c.lon / 360, up = (t: number) => riseSet(c.eph, "sun", t, c.lat, c.lon, "rise"), rise = up(mid), set = rise === null ? null : riseSet(c.eph, "sun", rise + 0.01, c.lat, c.lon, "set"), next = up(mid + 1); x = rise === null || set === null || next === null || rise > mid + 1 || set >= next ? null : { rise, set, next }; c.days.set(d, x); } return x; };
  const d = Math.floor(jd + 0.5 + c.lon / 360), x = on(d), y = x && jd >= x.rise ? x : on(d - 1);
  if (!y || jd < y.rise || jd >= y.next) throw new RangeError("The Sun does not rise here on this day");
  return y;
}
/** Is a guide lost in the Sun's light? Chapter 7 gives Jupiter 11 degrees and Venus 10, either way. */
const DIM = { Ju: 11, Ve: 10 } as const, OLD = { Ju: 14, Ve: 10 } as const, YOUNG = { Ju: 8, Ve: 10 } as const;
const dim = (c: Clock, g: "Ju" | "Ve", jd: number) => sep(grahaLon(c.eph, g, jd), grahaLon(c.eph, "Su", jd)) < DIM[g];
/** Greatest moments of the eclipses within a week, penumbral ones left out. */
const darkNear = (c: Clock, jd: number) => { const k = Math.floor(jd); let x = c.dark.get(k); if (!x) c.dark.set(k, (x = eclipses(c.eph, k - 8, k + 9).filter((e) => e.type !== "penumbral").map((e) => e.jdUT))); return x; };
const SAID_MALE: Graha[] = ["Su", "Ma", "Sa", "Ra", "Ke"], MOVERS = ["Ma", "Me", "Ju", "Ve", "Sa"] as const, BODY = { Ma: "mars", Me: "mercury", Ju: "jupiter", Ve: "venus", Sa: "saturn" } as const;
const SIXTY_AT = [4, 6, 8]; // the fifth navamsha of a moving sign, the seventh of a fixed one, the ninth of a common one

function facts(c: Clock, jd: number, offset: number): Facts {
  const lon = {} as Lot<number>, sign = {} as Lot<number>, nav = {} as Lot<number>, star = {} as Lot<number>, house = {} as Lot<number>, back = {} as Lot<boolean>, hidden = {} as Lot<boolean>, tt = ttFromUt(jd), a = angles(jd, c.lat, c.lon), ascLon = norm360(a.asc - a.dpsi - ayanamsa("lahiri", tt)), asc = signOf(ascLon), ninth = (x: number) => Math.floor((x * 108) / 360) % 108;
  for (const g of GRAHAS) { const x = (lon[g] = grahaLon(c.eph, g, jd)); sign[g] = signOf(x); nav[g] = ninth(x) % 12; star[g] = Math.floor(x / NAK) % 27; house[g] = houseFrom(sign[g], asc); back[g] = g === "Ra" || g === "Ke"; hidden[g] = false; }
  for (const g of MOVERS) { back[g] = c.eph.at(BODY[g], tt).speed < 0; hidden[g] = sep(lon[g], lon.Su) < (g === "Ve" ? DIM.Ve : BURN[g]![back[g] ? 1 : 0]); }
  const gap = norm360(lon.Mo - lon.Su), s = starAt(c, jd), t = tithiAt(c, jd), d = dayAt(c, jd), sun = sunAt(c, jd), moon = moonAt(c, jd), day = jd < d.set, part = day ? (jd - d.rise) / (d.set - d.rise) : (jd - d.set) / (d.next - d.set), tithi = Math.floor(gap / 12), into = lon.Su - sun.n * 30 - SIXTY_AT[sun.n % 3] * (10 / 3);
  let level = c.level.get(d.rise); if (level === undefined) { const half = (x: number) => Math.floor(c.eph.at("sun", ttFromUt(x)).lon / 180); c.level.set(d.rise, (level = half(d.rise) !== half(d.next))); }
  const s0 = starAt(c, d.rise), s1 = starAt(c, s0.to + 0.1), t0 = tithiAt(c, d.rise), t1 = tithiAt(c, t0.to + 0.1);
  let fulls = 0; for (let x = sun.from + mod(180 - apart(c)(sun.from), 360) / MO_SU; ; x += 29.53) { let y = x; for (let i = 0; i < 9; i++) y -= diff(apart(c)(y), 180) / MO_SU; if (y >= sun.to) break; if (y >= sun.from) fulls++; x = y; }
  const dark = darkNear(c, jd), guide = (g: "Ju" | "Ve") => (dim(c, g, jd) ? "hidden" : dim(c, g, jd + OLD[g]) ? "old" : dim(c, g, jd - YOUNG[g]) ? "young" : null);
  const hard = [...SAID_MALE, ...(tithi >= 15 ? (["Mo"] as Graha[]) : []), ...(SAID_MALE.some((g) => sign[g] === sign.Me) ? (["Me"] as Graha[]) : [])];
  return {
    jd, sign, nav, star, house, back, hidden, asc, ascNav: ninth(ascLon) % 12, ninth: ninth(ascLon) % 9, tithi, karana: karanaName(Math.floor(gap / 6)), yoga: Math.floor(norm360(lon.Mo + lon.Su) / NAK) % 27, quarter: (ninth(lon.Mo) % 4) + 1, starPart: (jd - s.from) / (s.to - s.from), tithiPart: (jd - t.from) / (t.to - t.from),
    weekday: new Date(msFromJd(d.rise) + offset * 1000).getUTCDay(), day, part, ghati: (jd - d.rise) * 60, time: !day ? 4 : part < 0.4 ? 0 : part < 0.6 ? 1 : part < 0.8 ? 2 : 3, crowded: s1.to < d.next || t1.to < d.next, changes: s0.to < d.set || t0.to < d.set, level,
    month: moon.n, extra: moon.extra, lost: moon.lost, fulls, newStar: moon.star, since: jd - sun.from, until: sun.to - jd, sixty: into >= 0 && lon.Su - lonAt(c, "Su")(jd - 1) > into,
    eclipse: dark.some((x) => x >= d.rise && x < d.next), near: dark.some((x) => Math.abs(x - jd) < 7), guide: { Ju: guide("Ju"), Ve: guide("Ve") }, good: GRAHAS.filter((g) => !hard.includes(g)), hard,
  };
}

/* ---------- Words the rules are written in ---------- */
const sees = (f: Facts, g: Graha, sign: number) => aspects(g).includes(houseFrom(sign, f.sign[g])), touches = (f: Facts, g: Graha, sign: number) => f.sign[g] === sign || sees(f, g, sign);
const own = (g: Graha, sign: number) => LORDS[sign] === g, high = (g: Graha, sign: number) => EXALT[g][0] === sign;
/** In its own or exaltation sign or a friend's. */
const suits = (f: Facts, g: Graha) => own(g, f.sign[g]) || high(g, f.sign[g]) || natural(g, LORDS[f.sign[g]]) > 0;
const strong = (f: Facts, g: Graha) => suits(f, g) && !f.hidden[g];
const friends = (a: Graha, b: Graha) => a === b || (natural(a, b) >= 0 && natural(b, a) >= 0 && natural(a, b) + natural(b, a) > 0), KIND: Graha[] = ["Ju", "Ve", "Me"];
const lit = (f: Facts) => f.good.some((g) => touches(f, g, f.asc)), moonLit = (f: Facts) => f.good.some((g) => g !== "Mo" && touches(f, g, f.sign.Mo));
const eighth = (f: Facts) => Math.min(7, Math.floor(f.part * 8));
/** The planet whose eighth of the day or the night it is: the day's own planet has the first, the night begins four further on. The last eighth has no lord among the seven. */
const eighthLord = (f: Facts): number | null => (eighth(f) === 7 ? null : (f.weekday + (f.day ? 0 : 4) + eighth(f)) % 7);
/** Lord of the hour: twelve to the day and twelve to the night, the day's own planet first, then each time the sixth from the last. */
const hourLord = (f: Facts): Graha => GRAHAS7[(f.weekday + 5 * (Math.min(11, Math.floor(f.part * 12)) + (f.day ? 0 : 12))) % 7];
const isGulika = (f: Facts) => eighthLord(f) === 6;
const houseList = (s: string) => (s === "K" ? ANGLES : s === "T" ? [1, 5, 9] : s === "KT" ? FREE : numbers(s));
const WORDS: Record<string, (f: Facts) => boolean> = {
  b: (f) => f.tithi < 15, dark: (f) => f.tithi >= 15, am: (f) => f.time === 0, pm: (f) => !f.day || f.part >= 0.5, gulika: isGulika, vishti: (f) => f.karana === "Vishti", seen: lit, eclipse: (f) => f.eclipse, level: (f) => f.level, ingress: (f) => Math.min(f.since, f.until) < 0.5,
  adhi: (f) => KIND.some((g) => [6, 7, 8].includes(houseFrom(f.sign[g], f.sign.Mo))), yoga: (f) => ["amrita", "siddha"].includes(dayStar(f.weekday, f.star.Mo) ?? ""),
};
const made = new Map<string, (f: Facts) => boolean>();
/**
 * Reads a pattern: words parted by spaces must all hold, "|" between groups offers another way.
 *   ^Ta,Ge a sign rises    d: weekday  s: star  q: its quarter  t: tithi  m: month  y: yoga  n: lord of the rising navamsha  p: ninth of the rising sign  0:8 the 8th is empty
 *   Ju:1 planet in a house (K angles, T trines)   Ve|Me:1 either   good: hard: all of them   1good: 1hard: one of them
 *   Ju@Ca in a sign   Ju/Ca in a navamsha   Ju#Roh in a star   Ju+ strong   Ju! exalted   Ju* one sign in both charts   Ju% hidden   Me~hard shares a sign with   Ju>1 looks at the rising sign   Ma>Mo at the Moon   ! before a word: not
 */
export function pattern(text: string): (f: Facts) => boolean {
  const had = made.get(text); if (had) return had;
  const word = (w: string): ((f: Facts) => boolean) => {
    if (w[0] === "!") { const x = word(w.slice(1)); return (f) => !x(f); }
    if (WORDS[w]) return WORDS[w];
    if (w[0] === "^") { const L = signsOf(w.slice(1)); return (f) => L.includes(f.asc); }
    const k = w.match(/^([0dsqtmynp]):(.+)$/);
    if (k) {
      const v = k[2], L = k[1] === "d" ? daysOf(v) : k[1] === "s" ? starsOf(v) : k[1] === "t" ? tithisOf(v) : k[1] === "m" ? monthsOf(v) : k[1] === "n" ? ruledBy(v) : numbers(v);
      return { d: (f: Facts) => L.includes(f.weekday), s: (f: Facts) => L.includes(f.star.Mo), t: (f: Facts) => L.includes(f.tithi), m: (f: Facts) => L.includes(f.month), n: (f: Facts) => L.includes(f.ascNav), q: (f: Facts) => L.includes(f.quarter), y: (f: Facts) => L.includes(f.yoga), p: (f: Facts) => L.includes(f.ninth), 0: (f: Facts) => !GRAHAS.some((g) => L.includes(f.house[g])) }[k[1]]!;
    }
    const p = w.match(/^([A-Za-z0-9|]+)([:@/#~>+!*%])(.*)$/); if (!p) throw new Error("Cannot read the pattern word " + w);
    const [, who, how, what] = p, sort = ({ good: "good", "1good": "good", hard: "hard", "1hard": "hard" } as const)[who as "good"], every = who === "good" || who === "hard", G = sort ? [] : (who.split("|") as Graha[]);
    if (G.some((g) => !GRAHAS.includes(g))) throw new Error("Cannot read the pattern word " + w);
    const houses = how === ":" ? houseList(what) : [], signs = how === "@" || (how === "/" && what !== "good") ? signsOf(what) : [], stars = how === "#" && what !== "moon" ? starsOf(what) : [];
    const one = (f: Facts, g: Graha): boolean => how === ":" ? houses.includes(f.house[g]) : how === "@" ? signs.includes(f.sign[g]) : how === "/" ? (what === "good" ? words(SOFT).includes(LORDS[f.nav[g]]) : signs.includes(f.nav[g])) : how === "#" ? (what === "moon" ? f.star[g] === f.star.Mo : stars.includes(f.star[g])) : how === "+" ? strong(f, g) : how === "!" ? high(g, f.sign[g]) : how === "*" ? f.nav[g] === f.sign[g] : how === "%" ? f.hidden[g]
      : how === "~" ? (what === "hard" ? SAID_MALE : GRAHAS).some((x) => x !== g && f.sign[x] === f.sign[g]) : sees(f, g, what === "1" ? f.asc : f.sign[what as Graha]);
    return (f) => { const L = sort ? f[sort] : G; return every ? L.every((g) => one(f, g)) : L.some((g) => one(f, g)); };
  };
  // "|" also parts planets inside one word, so groups are parted only where the next piece opens a new word.
  const ways = text.split(/\|(?=\^|[dsqtmynp0]:|[a-z]+ )/).map((w) => w.split(" ").filter(Boolean).map(word)), out = (f: Facts) => ways.some((w) => w.every((x) => x(f)));
  made.set(text, out); return out;
}

/* ---------- Weekday, star and tithi together (chapters 35 and 36) ---------- */
export type DayStar = "amrita" | "siddha" | "subha" | "middling" | "nasa";
/** The five lists of each weekday, Sunday first. Stars missing from a day are missing in the book. */
export const DAY_STARS: Record<DayStar, number[]>[] = [
  { amrita: "", siddha: "UPh UAs UBh Has Rev Shr Mul", subha: "", middling: "Roh Mri Sha Swa Chi Pun Bha Ard Asl Kri Dha PPh PAs PBh", nasa: "Ash Mag Vis Anu Jye" },
  { amrita: "Roh Mri Swa Shr Pun", siddha: "", subha: "Ash Bha Kri Ard Pus Asl Mag PPh PBh Dha Sha Has Rev Anu Jye Mul", middling: "", nasa: "UPh UAs UBh Vis Chi PAs" },
  { amrita: "Pun Pus Asl Mag PPh Mri Has Chi Swa", siddha: "Ash UPh UBh Rev", subha: "", middling: "Jye Mul PAs Roh Shr Bha Kri", nasa: "Dha Sha PBh Ard UAs Vis" },
  { amrita: "Ard Pun Pus Asl Mag Has Chi Swa Vis Shr", siddha: "Anu Kri UPh UAs PPh PAs PBh", subha: "Roh Sha Jye UBh", middling: "", nasa: "Dha Mul Bha Rev Ash" },
  { amrita: "Ash Pun Pus Mag Swa", siddha: "", subha: "Bha Asl Vis Anu Jye Mul PAs UAs Shr Dha", middling: "Has Chi PBh UBh", nasa: "Kri Roh Mri Ard UPh Sha" },
  { amrita: "Ash Bha PPh Rev", siddha: "Anu UPh Has Chi Swa PAs UAs Shr Dha Sha PBh UBh", subha: "Mri Ard Pun Kri", middling: "", nasa: "Roh Pus Asl Mag Vis Jye" },
  { amrita: "Kri Roh Sha Swa", siddha: "", subha: "Ash Bha Mri Ard Pus Mag Vis Anu Jye Mul UPh Dha Shr PBh UBh", middling: "", nasa: "Pun Asl PPh Has Chi PAs UAs Rev" },
].map((d) => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, starsOf(v)])) as Record<DayStar, number[]>);
const dayStar = (w: number, s: number) => (Object.keys(DAY_STARS[w]) as DayStar[]).find((k) => DAY_STARS[w][k].includes(s)) ?? null;
const week = (...d: string[]) => d.map(starsOf), pairs = (...d: [string, string][]) => d.map(([t, s]) => ({ tithi: tithisOf(t), star: starsOf(s) })), NANDA = "1 6 11", BHADRA = "2 7 12", JAYA = "3 8 13", RIKTA = "4 9 14", PURNA = "5 10 F N";
/** Lists for each weekday, Sunday first: stars that end every evil; three-fold meetings of weekday, tithi and star, good and bad; single stars and tithis that spoil a weekday. */
export const DAY_YOGAS = {
  powerful: week("Rev UPh Bha Mul Shr UAs", "Roh Mri Pun Swa Shr", "Ash Roh UPh Has Anu UBh", "Kri UPh UAs Mri Anu PPh PAs PBh", "Ash Pun Pus Mag Swa", "Ash Bha Mul Rev", "Kri Roh Swa Sha"),
  sutha: pairs(["5 7", "Pus Has Mul"], ["5 7", "Mri Swa Shr"], ["5 7", "Ash Roh UPh UAs PBh UBh"], ["5 7", "PPh PAs Ash PBh"], ["13", "Pun PAs Rev"], [NANDA, "UPh Swa Sha"], [BHADRA, "Roh Swa Dha"]),
  siddha: pairs(["1 4 6 7 12", "Pus Has UPh UAs Mul Shr UBh"], [BHADRA, "Roh Mri Pun Chi Shr Sha Dha PBh"], [`${NANDA} ${JAYA}`, "Mri Ash Chi Anu Mul UPh Dha PBh"], [`${BHADRA} ${JAYA}`, "Roh Mri Ard UPh UAs Anu"], ["4 5 7 9 13 14", "Mag Pus Pun Swa PAs PBh Rev Ash"], [`${NANDA} ${BHADRA}`, "Ash Bha Ard UPh Chi Swa PAs Rev"], [`${BHADRA} ${RIKTA}`, "Roh Swa Vis Anu Dha Sha"]),
  vinasa: pairs(["3 4 8 9 13 14", "Bha Mri Asl Vis Anu Jye Dha"], ["6 7 11", "Kri Bha Mag Anu PAs UAs UBh"], ["1 2 7 8 10 F", "Ard Pun PAs UAs Shr Dha Sha Jye"], ["2 3 8 9", "Ash Bha Pus Asl Mag Mul Dha PBh"], ["6 8 9 12 13", "Kri Roh Mri Ard UPh Anu Vis Sha"], ["2 3 6 8 10 11", "Jye Pun Shr Vis Dha Mag Anu Roh"], ["3 7 9 11", "Bha Pun PPh PAs Has Pus Shr UPh UAs"]),
  visha: pairs(["5", "Kri"], ["2", "Chi"], ["F", "Roh"], ["7", "Bha"], ["13", "Anu"], ["6", "Shr"], ["8", "Rev"]),
  poor: week("Ash", "Chi", "UAs", "Dha", "UPh", "Jye", "Rev"), nasa: week("Vis", "Kri", "Mri", "Dha", "UPh", "Pus", "Rev"), mrityu: week("Vis", "PAs", "Dha", "Anu", "Mri", "Swa Roh", "Shr"), siddhaStar: week("Has", "Mri", "Ash", "Anu", "Pus", "Rev", "Roh"),
  burntTithi: ["12 F", "11", "5", "2", "6", "8", "9"].map(tithisOf), vishaTithi: ["", "6", "2", "7", "8", "9", ""].map(tithisOf), siddhaTithi: ["", "", JAYA, BHADRA, PURNA, NANDA, RIKTA].map(tithisOf),
  /** Tithi and star that quarrel on any weekday. */ tithiStar: pairs(["2", "Anu"], ["3", "UPh UAs UBh"], ["5", "Mag Has"], ["13", "Chi Swa"], ["8", "Roh"]),
};
const meets = (p: { tithi: number[]; star: number[] }, f: Facts) => p.tithi.includes(f.tithi) && p.star.includes(f.star.Mo);

/* ---------- Other tables of chapter 33 ---------- */
/** Where the spoilt four sixtieths of each star begin. Purva Bhadrapada is printed 6, a lost figure: every other list, and the engine's own, has 16. */
export const VISHA = [50, 24, 30, 40, 14, 21, 30, 20, 32, 30, 20, 18, 21, 20, 14, 14, 10, 14, 20, 24, 20, 10, 10, 18, 16, 24, 30];
/** The same for weekdays, in ghatikas from sunrise. */
export const VISHA_DAY = [30, 42, 41, 31, 2, 22, 20];
/** Tithis, stars and rising sign left empty in each lunar month. */
export const EMPTY: { tithi: number[]; star: number[]; sign: number }[] = ([["8 11", "Roh Ash", "Aq"], ["12", "Chi Swa UAs", "Pi"], ["13", "Pun", "Ta"], ["6", "PPh Dha", "Ge"], ["F", "PAs", "Ar"], ["7", "Rev Sha", "Vi"], ["9", "PBh", "Sc"], ["5", "Mag Pus Mri Kri", "Li"], ["2", "Anu UBh Vis", "Sa"], ["1", "Has Ard Asl", "Ca"], ["4 10", "Shr Mul", "Cp"], ["14", "Jye Bha", "Le"]] as const).map(([t, s, r]) => ({ tithi: tithisOf(t), star: starsOf(s), sign: signsOf(r)[0] }));
/** Rising signs left empty by each tithi, the 1st to the 13th of either fortnight. */
export const EMPTY_SIGNS = ["Li Cp", "Sa Pi", "Le Cp", "Ta Aq", "Ge Vi", "Ar Le", "Ca Sa", "Ge Vi", "Le Sc", "Le Sc", "Sa Pi", "Li Cp", "Ta Le"].map(signsOf);
/** Stars spoilt by their count from the star a planet is in. */
export const SPOILS: Partial<Lot<number[]>> = { Su: [5, 7, 8, 10, 14, 15, 21], Ma: [5, 7, 10, 14, 16, 24, 25], Me: [8, 18, 24], Ju: [9], Ve: [10, 15], Sa: [6, 10, 11, 20], Ra: [5, 11, 13] };
/** The star each of the nine hard yogas is tied to, for Ekargala. */
export const EKARGALA: Record<number, number> = { 0: 0, 16: 8, 8: 4, 18: 9, 9: 18, 5: 16, 14: 7, 12: 6, 26: 13 };
const DINA_MRITYU = week("Dha Has", "Vis Ard", "UBh Asl", "Bha Mul"), DINA_ROGA = week("Asl UBh", "Bha Mul", "UPh Shr", "Swa Mri"), SNAKE = [2, 6, 9, 11, 13, 18, 27], NINE = Object.keys(EKARGALA).map(Number);
const SNAKE_FREE = starsOf("Roh Shr Has Mri Anu Pus UPh UAs UBh"), BAR_FREE = starsOf("Ash Mri Pun Pus Dha Chi Has Rev"), VISHA_FREE = starsOf("Ard Shr Mri Swa UAs Roh Anu"), BACK_SIGNS = signsOf("Ar Ta Ca Sa Cp"), HEAD_SIGNS = signsOf("Ge Le Vi Li Sc Aq"), BLIND = [...range(25, 29), ...range(0, 3)];
const inVisha = (f: Facts) => (f.starPart * 60 >= VISHA[f.star.Mo] && f.starPart * 60 < VISHA[f.star.Mo] + 4) || (f.star.Mo === 18 && f.starPart * 60 >= 56), countStar = (from: number, to: number) => mod(to - from, 27) + 1;

/* ---------- Cures (chapter 34) ---------- */
type Seat = { act: Act; who: Who };
export interface Cure { why: string; test: (f: Facts, s: Seat) => boolean }
const cure = (why: string, test: Cure["test"]): Cure => ({ why, test });
export const CURES = {
  // for everything
  rises: cure("Jupiter or Venus rises in strength", (f) => (["Ju", "Ve"] as const).some((g) => f.house[g] === 1 && strong(f, g))),
  jupiter: cure("Jupiter is strong in an angle", (f) => ANGLES.includes(f.house.Ju) && strong(f, "Ju")),
  kind: cure("Jupiter, Venus or Mercury is in an angle or a trine", (f) => KIND.some((g) => FREE.includes(f.house[g]))),
  // for the limbs of the day
  looks: cure("Jupiter or Venus is in the rising sign or looks at it", (f) => touches(f, "Ju", f.asc) || touches(f, "Ve", f.asc)),
  eleventh: cure("the Sun or the Moon is in the 11th", (f) => f.house.Su === 11 || f.house.Mo === 11),
  moon11: cure("the Moon is in the 11th", (f) => f.house.Mo === 11),
  angles: cure("two benefics are in the angles", (f) => f.good.filter((g) => ANGLES.includes(f.house[g])).length > 1),
  sixth: cure("Jupiter is in an angle, which clears the 6th, the 8th and the last dark days", (f) => ([5, 7].includes(f.tithi % 15) || f.tithi > 24) && ANGLES.includes(f.house.Ju)),
  venus: cure("Venus is strong in an angle", (f) => ANGLES.includes(f.house.Ve) && strong(f, "Ve")),
  noon: cure("it is past midday", (f) => !f.day || f.part >= 0.5),
  night: cure("night has fallen", (f) => !f.day),
  tuesday: cure("Tuesday is clear after midday", (f) => f.weekday === 2 && (!f.day || f.part >= 0.5)),
  lord: cure("the day's own planet is strong", (f) => strong(f, GRAHAS7[f.weekday])),
  lordRises: cure("the day's own planet is rising", (f) => f.house[GRAHAS7[f.weekday]] === 1),
  lordPlaced: cure("the day's own planet is rising, or 6th, 11th or 12th", (f) => [1, 6, 11, 12].includes(f.house[GRAHAS7[f.weekday]])),
  navamsha: cure("a strong benefic is in an angle or a trine", (f) => f.good.some((g) => FREE.includes(f.house[g]) && strong(f, g))),
  // for the spoilt hours
  vishaFree: cure("the book frees this star", (f) => VISHA_FREE.includes(f.star.Mo)),
  vishaMoon: cure("the Moon stands well", (f) => (f.house.Mo === 1 && strong(f, "Mo")) || (f.tithi < 15 && (high("Mo", f.sign.Mo) || f.nav.Mo === 3 || f.house.Mo === 1)) || ([9, 10].includes(f.house.Mo) && touches(f, "Ju", f.sign.Mo))),
  vishaJupiter: cure("Jupiter is in an angle", (f) => ANGLES.includes(f.house.Ju)),
  lit: cure("a benefic is in the rising sign or looks at it", lit),
  junction: cure("the Moon is at home, with a friend, or joined or seen by a benefic", (f) => suits(f, "Mo") || f.nav.Mo === 3 || moonLit(f)),
  // for the stars
  barFree: cure("the book frees this star", (f) => BAR_FREE.includes(f.star.Mo)),
  barSky: cure("benefics in angles and trines, hard planets in the 3rd, 6th and 11th", (f) => f.good.every((g) => FREE.includes(f.house[g])) && f.hard.every((g) => [3, 6, 11].includes(f.house[g]))),
  snakeFree: cure("the book frees this star", (f) => SNAKE_FREE.includes(f.star.Mo)),
  snakeMoon: cure("the Moon is in a friendly navamsha, or Jupiter sees her from his own", (f) => ([8, 11].includes(f.nav.Mo) && touches(f, "Ju", f.sign.Mo)) || (f.star.Mo === 8 && touches(f, "Ju", f.sign.Mo)) || [2, 5].includes(f.nav.Mo) || (f.tithi < 15 && natural("Mo", LORDS[f.nav.Mo]) > 0)),
  cleansed: cure("Jupiter, Venus or Mercury looks at the hard planet", (f) => SAID_MALE.filter((g) => [0, 1, 26].includes(mod(f.star[g] - f.star.Mo, 27))).every((g) => KIND.some((k) => touches(f, k, f.sign[g]) && (k === "Ve" || strong(f, k))))),
  cart: cure("the Moon is in Taurus, Cancer, or a sign of Jupiter or Mercury", (f) => [1, 2, 3, 5, 8, 11].includes(f.sign.Mo)),
  filled: cure("the rising sign's lord is at home with Jupiter, Jupiter is in the star, or a strong benefic is in an angle or trine", (f) => { const l = LORDS[f.asc]; return (own(l, f.sign[l]) && touches(f, "Ju", f.sign[l])) || f.star.Ju === f.star.Mo || f.good.some((g) => FREE.includes(f.house[g]) && strong(f, g)); }),
  sighted: cure("Jupiter, Venus, Mercury or the Moon is in the 4th, 7th or 10th, or a benefic looks at the rising sign", (f) => (["Ju", "Ve", "Me", "Mo"] as const).some((g) => [4, 7, 10].includes(f.house[g])) || f.house.Mo === 9 || lit(f)),
  // for months and the two guides
  bright: cure("the Sun is in a sign that suits him and Jupiter in his own sign or navamsha", (f) => suits(f, "Su") && ([8, 11].includes(f.sign.Ju) || [8, 11].includes(f.nav.Ju))),
  exalted: cure("a planet is exalted", (f) => GRAHAS.slice(0, 7).some((g) => high(g, f.sign[g]))),
  other: cure("the other guide is clear and in a sign that suits it", (f) => (["Ju", "Ve"] as const).some((g) => f.guide[g] !== "hidden" && suits(f, g)) && !(f.guide.Ju === "hidden" && f.guide.Ve === "hidden")),
  forVenus: cure("Jupiter rises, and the hard planets are in the 3rd, 6th and 11th", (f) => f.house.Ju === 1 && f.guide.Ju !== "hidden" && f.hard.every((g) => [3, 6, 11].includes(f.house[g]))),
  forJupiter: cure("Venus is in the rising sign", (f) => f.house.Ve === 1 && f.guide.Ve !== "hidden"),
  beside: cure("Venus is in the navamsha next to Jupiter's", (f) => [1, 11].includes(mod(f.nav.Ve - f.nav.Ju, 12))),
  moonHome: cure("the Moon is exalted and in her own navamsha", (f) => f.sign.Mo === 1 && f.nav.Mo === 3),
  // for the person
  taraMoon: cure("the Moon is well housed from the rising sign", (f) => ![2, 8, 12].includes(f.house.Mo)),
  taraSun: cure("the Sun, Jupiter or Venus is in the 3rd, 6th, 10th or 11th", (f) => (["Su", "Ju", "Ve"] as const).some((g) => [3, 6, 10, 11].includes(f.house[g]))),
  lords: cure("the lords of the rising sign and of the 10th are friends", (f) => friends(LORDS[f.asc], LORDS[(f.asc + 9) % 12])),
  waxing: cure("the Moon is waxing, in a benefic's sign and navamsha", (f) => f.tithi < 15 && [f.sign.Mo, f.nav.Mo].every((s) => ["Me", "Ju", "Ve", "Mo"].includes(LORDS[s]))),
  eighthLords: cure("the lords of the birth sign and of its 8th are friends", (_, s) => s.who.sign !== undefined && friends(LORDS[s.who.sign], LORDS[(s.who.sign + 7) % 12])),
  amala: cure("the star is the 15th, 17th or 18th from the birth star", (f, s) => s.who.star !== undefined && [15, 17, 18].includes(countStar(s.who.star, f.star.Mo))),
  eighthLord: cure("the lord of the 8th is in an angle, seen by a benefic", (f) => { const l = LORDS[(f.asc + 7) % 12]; return ANGLES.includes(f.house[l]) && f.good.some((g) => g !== l && touches(f, g, f.sign[l])); }),
} satisfies Record<string, Cure>;
const GRAHAS7 = GRAHAS.slice(0, 7);
export type CureId = keyof typeof CURES;

/* ---------- The faults ---------- */
export interface Fault {
  id: string; name: string; ref: string; /** The book says to avoid it, or sets it among its twenty-one; otherwise it only calls it poor. */ bars: boolean;
  /** A rule about this part of the day yields to the act's own list of the same. */ limb?: "tithi" | "day" | "star" | "sign" | "nav"; /** Yields to the act's own rule for this planet in the house it is in. */ planet?: Graha;
  /** Kinds of act it is for, acts it is for, and acts it does not touch. */ groups?: Group[]; only?: (a: Act) => boolean; spares?: string[];
  cures: CureId[]; /** The book allows no general cure. */ stubborn?: true; test: (f: Facts, s: Seat) => boolean; say: string | ((f: Facts, s: Seat) => string); note?: string;
}
const SOLEMN: Group[] = ["child", "learning", "marriage", "home", "office", "faith"], GULIKA_LIKES = ["reap", "pick-fruit", "store-grain", "oil-bath", "trade", "buy-land", "buy-cattle", "sell-cattle", "buy-sheep", "ornament", "repay", "enter-house", "treatment", "elephant", "ride", "horse", "mantra", "deity", "veda"];
const named = (g: Graha) => (g === "Su" || g === "Mo" ? "the " : "") + GRAHA_NAMES[g].en, ORD = (n: number) => n + (n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th"), starName = (n: number) => NAKSHATRAS[n].en, DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const list = (x: string[]) => (x.length < 2 ? x.join("") : x.slice(0, -1).join(", ") + " and " + x.at(-1)), tithiSays = (t: number) => (t === 14 ? "the full Moon" : t === 29 ? "the new Moon" : `${tithiName(t)} of the ${t < 15 ? "bright" : "dark"} fortnight`), dayAnd = (f: Facts) => `${DAYS[f.weekday]} with ${starName(f.star.Mo)}`;
const count = (f: Facts, s: Seat) => (s.who.star === undefined ? 0 : countStar(s.who.star, f.star.Mo)), nearHard = (f: Facts, d: number[]) => SAID_MALE.filter((g) => d.includes(mod(f.star[g] - f.star.Mo, 27)));
const fault = (id: string, name: string, chapter: number, bars: boolean, cures: CureId[], say: Fault["say"], test: Fault["test"], more: Partial<Fault> = {}): Fault => ({ id, name, ref: K(chapter), bars, cures, say, test, ...more });
const needs = (g: Graha) => (a: Act) => !!a.clear?.includes(g);

export const FAULTS: Fault[] = [
  // the limbs, for acts on which the book gives no list of its own
  fault("rikta", "Empty tithi (Rikta)", 33, true, ["angles"], (f) => `${tithiSays(f.tithi)} is an empty tithi`, (f) => [3, 8, 13].includes(f.tithi % 15), { limb: "tithi" }),
  fault("chidra", "Broken tithi (Paksha Chidra)", 33, true, ["sixth"], (f) => `${tithiSays(f.tithi)} is a broken tithi`, (f) => [5, 7, 11].includes(f.tithi % 15), { limb: "tithi" }),
  fault("poor-tithi", "Poor tithi", 33, true, ["sixth"], (f) => `${tithiSays(f.tithi)} is one of the poor tithis`, (f) => [0, 14, 25, 27, 29].includes(f.tithi), { limb: "tithi" }),
  fault("faint-moon", "Old or newborn Moon", 33, false, ["sixth"], "the Moon is in her last seven days or her first", (f) => f.tithi >= 23 || f.tithi === 0, { limb: "tithi" }),
  fault("poor-star", "Poor star", 33, true, [], (f) => `${starName(f.star.Mo)} is one of the nine poor stars`, (f) => starsOf("Bha Kri Ard Asl Mag PPh Jye PAs PBh").includes(f.star.Mo), { limb: "star" }),
  fault("hard-day", "Hard weekday", 33, true, ["night", "tuesday", "lord", "lordPlaced"], (f) => `${DAYS[f.weekday]} is a hard day while the Sun is up`, (f) => f.day && [0, 2, 6].includes(f.weekday), { limb: "day" }),
  fault("back-sign", "Sign that rises backward", 33, false, [], (f) => `${SIGNS[f.asc].en} rises feet first`, (f) => BACK_SIGNS.includes(f.asc), { limb: "sign" }),
  fault("hard-navamsha", "Hard planet's navamsha", 33, true, ["navamsha", "moon11"], (f) => `a navamsha of ${named(LORDS[f.ascNav])} is rising`, (f) => ["Su", "Ma", "Sa"].includes(LORDS[f.ascNav]), { limb: "nav" }),
  // half-tithis and yogas
  fault("vishti", "Vishti (Bhadra)", 33, true, ["noon", "angles", "venus"], "the half-tithi is Vishti", (f, s) => f.karana === "Vishti" && !s.act.karana?.best.includes("Vishti") && !s.act.karana?.barred.includes("Vishti")),
  fault("fixed-karana", "Fixed half-tithi", 33, true, [], (f) => `the half-tithi is ${f.karana}, one of the four fixed ones`, (f, s) => FIXEDK.includes(f.karana) && !s.act.karana?.best.includes(f.karana) && !s.act.karana?.barred.includes(f.karana)),
  fault("hard-yoga", "One of the nine hard yogas", 33, true, ["eleventh"], (f) => `the yoga is ${YOGAS_27[f.yoga]}`, (f) => NINE.includes(f.yoga) && f.yoga !== 16 && f.yoga !== 26),
  fault("vyatipata", "Vyatipata", 33, true, ["noon", "eleventh"], "the yoga is Vyatipata", (f) => f.yoga === 16),
  fault("vaidhriti", "Vaidhriti", 33, true, ["noon", "eleventh"], "the yoga is Vaidhriti", (f) => f.yoga === 26),
  // weekday, star and tithi
  fault("nasa", "Weekday and star that spoil each other", 35, true, ["eleventh"], (f) => `${dayAnd(f)} makes Nasa yoga`, (f) => dayStar(f.weekday, f.star.Mo) === "nasa"),
  fault("vinasa", "Weekday, tithi and star that spoil each other", 35, true, ["eleventh"], (f) => `${dayAnd(f)} on ${tithiSays(f.tithi)} makes Vinasa yoga`, (f) => meets(DAY_YOGAS.vinasa[f.weekday], f)),
  fault("visha-three", "Visha yoga of three", 35, true, ["eleventh"], (f) => `${dayAnd(f)} on ${tithiSays(f.tithi)} makes Visha yoga`, (f) => meets(DAY_YOGAS.visha[f.weekday], f)),
  fault("poor-pair", "Weekday's poor star", 35, true, ["eleventh"], (f) => `${dayAnd(f)} is on the book's list of poor pairs`, (f) => DAY_YOGAS.poor[f.weekday].includes(f.star.Mo)),
  fault("nasa-star", "Weekday's Nasa star", 35, false, ["eleventh"], (f) => `${dayAnd(f)} is on a second Nasa list`, (f) => DAY_YOGAS.nasa[f.weekday].includes(f.star.Mo), { note: "Krittika on Monday and Mrigashira on Tuesday are good on the first list and bad here." }),
  fault("mrityu", "Weekday's Mrityu star", 35, false, ["eleventh"], (f) => `${dayAnd(f)} makes Mrityu yoga`, (f) => DAY_YOGAS.mrityu[f.weekday].includes(f.star.Mo), { note: "Anuradha on Wednesday, Swati on Friday and Shravana on Saturday are good on the first list and bad here." }),
  fault("burnt-tithi", "Weekday's burnt tithi", 35, true, ["eleventh"], (f) => `${DAYS[f.weekday]} on ${tithiSays(f.tithi)} makes Dagdha yoga`, (f) => DAY_YOGAS.burntTithi[f.weekday].includes(f.tithi)),
  fault("visha-tithi", "Weekday's Visha tithi", 35, true, ["eleventh"], (f) => `${DAYS[f.weekday]} on ${tithiSays(f.tithi)} makes Visha yoga`, (f) => DAY_YOGAS.vishaTithi[f.weekday].includes(f.tithi)),
  fault("tithi-star", "Tithi and star that quarrel", 35, true, ["eleventh"], (f) => `${starName(f.star.Mo)} on ${tithiSays(f.tithi)} is an unlucky pair`, (f) => DAY_YOGAS.tithiStar.some((p) => meets(p, f))),
  // spoilt hours
  fault("visha", "Spoilt part of the star (Visha Ghati, Tyajya)", 33, true, ["vishaFree", "vishaMoon", "vishaJupiter", "lit"], (f) => `the spoilt four sixtieths of ${starName(f.star.Mo)}`, inVisha, { note: "Some give Mula a second one in its last four sixtieths; both are used." }),
  fault("visha-day", "Spoilt part of the weekday", 33, true, ["vishaMoon", "vishaJupiter", "lit"], (f) => `the spoilt four ghatikas of ${DAYS[f.weekday]}`, (f) => f.ghati >= VISHA_DAY[f.weekday] && f.ghati < VISHA_DAY[f.weekday] + 4),
  fault("visha-sign", "Spoilt ninth of the rising sign", 33, true, ["vishaMoon", "vishaJupiter", "lit"], "the spoilt ninth of the rising sign, on its own weekday", (f) => ([0, 1, 5, 8].includes(f.asc) ? f.ninth === 0 && [3, 6].includes(f.weekday) : [2, 4, 6, 10].includes(f.asc) ? f.ninth === 4 && [1, 5].includes(f.weekday) : f.ninth === 8 && [0, 2, 4].includes(f.weekday))),
  fault("gandanta-star", "Junction of stars (Gandanta)", 33, true, ["junction"], "the Moon is at the joint of two stars where a water sign meets a fire sign", (f) => ([8, 17, 26].includes(f.star.Mo) && f.starPart >= 58 / 60) || ([0, 9, 18].includes(f.star.Mo) && f.starPart < 2 / 60), { note: "The measure, two sixtieths either side, is in the book's introduction." }),
  fault("gandanta-tithi", "End of a full tithi (Gandanta)", 33, true, ["junction"], (f) => `the last two sixtieths of ${tithiSays(f.tithi)}`, (f) => [4, 9, 14].includes(f.tithi % 15) && f.tithiPart >= 58 / 60),
  fault("gandanta-sign", "Junction of rising signs (Gandanta)", 33, true, ["junction"], "the ninth at the joint of a water and a fire sign is rising", (f) => ([3, 7, 11].includes(f.asc) && f.ninth === 8) || ([0, 4, 8].includes(f.asc) && f.ninth === 0)),
  fault("star-end", "End of a star", 33, true, [], "the last two sixtieths of a star", (f) => f.starPart >= 58 / 60 && ![8, 17, 26].includes(f.star.Mo)),
  fault("rahu", "Rahu Kalam", 33, true, ["moon11"], "Rahu Kalam", (f) => f.day && eighth(f) === [7, 1, 6, 4, 5, 3, 2][f.weekday]),
  fault("yamaganda", "Yamaganda", 33, true, ["moon11"], "Yamaganda, Jupiter's eighth", (f) => eighthLord(f) === 4),
  fault("ardhaprahara", "Ardhaprahara", 33, true, ["moon11"], "Ardhaprahara, Mercury's eighth", (f) => eighthLord(f) === 3),
  fault("kala", "Kala", 33, true, ["moon11"], "Kala, the Sun's eighth", (f) => eighthLord(f) === 0),
  fault("gulika", "Gulika", 33, false, ["lord", "lordRises"], "Gulika, Saturn's eighth", isGulika, { spares: GULIKA_LIKES, note: "The book counts it poor, adds that it is not really so, and lists the acts it helps." }),
  fault("hard-hour", "Hour of a hard planet (Hora)", 33, false, [], (f) => `the hour belongs to ${named(hourLord(f))}`, (f) => ["Su", "Ma", "Sa"].includes(hourLord(f))),
  fault("crowded", "Three stars or three tithis in a day", 33, true, [], "a whole star or tithi begins and ends within the day", (f) => f.crowded, { stubborn: true }),
  // the Sun's turning points
  fault("sankranti", "The Sun changes sign", 33, true, [], (f) => `the Sun's entry into ${SIGNS[(f.sign.Su + (f.until < f.since ? 1 : 0)) % 12].en} is too near`, (f) => { const wait = (sign: number) => (sign === 6 ? 1 : sign % 3 === 0 ? 3 : 0.5); return f.since < wait(f.sign.Su) || f.until < wait((f.sign.Su + 1) % 12); }, { spares: ["mantra"], note: "Twelve hours either side; a day for Libra; three days for Aries, Cancer and Capricorn." }),
  fault("month-end", "End of the Sun's month", 33, true, [], "the last three days of the Sun's month", (f) => f.until < 3, { groups: [...SOLEMN, "travel"] }),
  fault("year-end", "End of the Sun's year", 33, true, [], "the last fortnight of the Sun's year", (f) => f.sign.Su === 11 && f.until < 14, { groups: [...SOLEMN, "travel"] }),
  fault("shadashiti", "Shadashiti Mukha", 33, true, ["moonHome"], "the first day of the Sun in a navamsha the book names", (f) => f.sixty),
  fault("eclipse", "Day of an eclipse", 33, true, [], "there is an eclipse on this day", (f) => f.eclipse, { stubborn: true }),
  fault("eclipse-week", "Week around an eclipse", 33, false, [], "an eclipse is less than seven days away", (f) => f.near && !f.eclipse),
  // months
  fault("extra-month", "Extra month (Adhika)", 33, true, ["bright", "exalted"], "the lunar month is an extra one", (f) => f.extra, { groups: SOLEMN }),
  fault("lost-month", "Month with two solar entries", 33, true, ["bright", "exalted"], "the Sun changes sign twice in this lunar month", (f) => f.lost, { groups: SOLEMN }),
  fault("odd-month", "Month of no full Moon, or two", 33, true, ["exalted"], (f) => `the Sun's month has ${f.fulls ? "two full Moons" : "no full Moon"}`, (f) => f.fulls !== 1, { groups: SOLEMN }),
  fault("vishnu-sleep", "Vishnu's rest", 33, false, [], "it is the season of Vishnu's rest", (f) => (f.month === 3 && f.tithi >= 10) || [4, 5].includes(f.month) || (f.month === 6 && f.tithi < 10), { groups: SOLEMN, note: "Chapter 33 prints Jyeshtha to Ashvina; chapter 11 puts the two elevenths in Ashadha and Karttika, as others do. Only the stretch inside both is used." }),
  fault("empty-month", "Left empty by the month (Shunya)", 33, true, ["filled"], (f) => { const e = EMPTY[f.month]; return `${list([...(e.tithi.includes(f.tithi) ? [tithiSays(f.tithi)] : []), ...(e.star.includes(f.star.Mo) ? [starName(f.star.Mo)] : []), ...(e.sign === f.asc ? [SIGNS[f.asc].en + " rising"] : [])])} is left empty in ${MONTHS[f.month]}`; }, (f) => { const e = EMPTY[f.month]; return e.tithi.includes(f.tithi) || e.star.includes(f.star.Mo) || e.sign === f.asc; }),
  fault("empty-sign", "Left empty by the tithi (Shunya Rashi)", 33, false, ["filled"], (f) => `${SIGNS[f.asc].en} rising is left empty by this tithi`, (f) => f.tithi !== 29 && !!EMPTY_SIGNS[f.tithi % 15]?.includes(f.asc)),
  // stars
  fault("dina-mrityu", "Spoilt quarter of the star by day (Dina Mrityu)", 33, true, [], (f) => `quarter ${f.quarter} of ${starName(f.star.Mo)}, spoilt by day`, (f) => f.day && DINA_MRITYU[f.quarter - 1].includes(f.star.Mo)),
  fault("dina-roga", "Spoilt quarter of the star by day (Dina Roga)", 33, true, [], (f) => `quarter ${f.quarter} of ${starName(f.star.Mo)}, spoilt by day`, (f) => f.day && DINA_ROGA[f.quarter - 1].includes(f.star.Mo)),
  fault("snake", "Ashivisha", 33, false, ["snakeFree", "snakeMoon"], (f) => `the star is the ${ORD(countStar(f.newStar, f.star.Mo))} from the star of the new Moon`, (f) => SNAKE.includes(countStar(f.newStar, f.star.Mo)), { stubborn: true, spares: ["marriage", "nuptials", "pumsavana", "simanta"] }),
  fault("ekargala", "Ekargala", 33, true, ["barFree", "barSky"], (f) => `the Sun and the Moon stand on one bar under ${YOGAS_27[f.yoga]}`, (f) => { const t = EKARGALA[f.yoga]; return f.day && t !== undefined && f.star.Mo !== t && mod(f.star.Su + f.star.Mo - 2 * t, 27) === 0; }, { note: "The book keeps it to the country north of the river Sone; the place is not tested." }),
  fault("lifeless", "Lifeless star", 33, false, [], "the star has no life, by its count from the Sun's", (f) => [1, 2, 10, 19, 27].includes(countStar(f.star.Su, f.star.Mo))),
  fault("sthula", "Sthula", 33, false, [], "the star is as far past Mula as Mula is from the Sun's", (f) => f.star.Mo === mod(36 - f.star.Su, 27)),
  fault("kantaka", "Kantaka", 33, false, [], "the star is as far past Mula as Mula is from that of Mars", (f) => f.star.Mo === mod(36 - f.star.Ma, 27)),
  fault("kantaka-sthula", "Kantaka Sthula", 33, true, [], "the star is as far past Mula as Mula is from the Sun's and that of Mars together", (f) => f.star.Mo === mod(18 + countStar(f.star.Su, 18) + countStar(f.star.Ma, 18) - 1, 27), { stubborn: true }),
  fault("hard-star", "Star held by a hard planet", 33, true, ["cleansed"], (f) => `${list(nearHard(f, [0]).map(named))} ${nearHard(f, [0]).length > 1 ? "are" : "is"} in the Moon's star`, (f) => nearHard(f, [0]).length > 0),
  fault("beside-hard", "Star beside a hard planet", 33, false, ["cleansed"], (f) => `${list(nearHard(f, [1, 26]).map(named))} ${nearHard(f, [1, 26]).length > 1 ? "are" : "is"} in the next star or the last`, (f) => !nearHard(f, [0]).length && nearHard(f, [1, 26]).length > 0),
  ...(Object.keys(SPOILS) as Graha[]).map((g) => fault(`from-${g}`, `Star counted from ${named(g)}`, 33, false, [], (f) => `the star is the ${ORD(countStar(f.star[g], f.star.Mo))} from that of ${named(g)}`, (f) => SPOILS[g]!.includes(countStar(f.star[g], f.star.Mo)))),
  fault("blind-tithi", "Blind tithi", 33, false, ["sighted"], (f) => `${tithiSays(f.tithi)} is a blind tithi`, (f) => BLIND.includes(f.tithi)),
  fault("blind-sign", "Blind rising sign", 33, false, ["sighted"], (f) => `${SIGNS[f.asc].en} is blind by ${f.day ? "day" : "night"}`, (f) => (f.day ? [0, 1, 4] : [2, 3, 5]).includes(f.asc)),
  fault("deaf-sign", "Deaf rising sign", 33, false, ["sighted"], (f) => `${SIGNS[f.asc].en} is deaf at this time of day`, (f) => (f.time === 0 ? [6, 7] : f.time === 1 ? [3, 5] : f.time === 3 ? [8, 9] : []).includes(f.asc)),
  // the chart of the hour
  fault("moon-placed", "Moon in the 6th, 8th or 12th", 33, true, [], (f) => `the Moon is in the ${ORD(f.house.Mo)}`, (f) => [6, 8, 12].includes(f.house.Mo), { planet: "Mo" }),
  fault("venus-sixth", "Venus in the 6th", 33, true, [], "Venus is in the 6th", (f) => f.house.Ve === 6, { planet: "Ve" }),
  fault("mars-eighth", "Mars in the 8th", 33, true, [], "Mars is in the 8th", (f) => f.house.Ma === 8, { planet: "Ma" }),
  fault("kartari", "Kartari", 33, true, [], "hard planets going backward hold both sides of the rising sign", (f) => [2, 12].every((h) => SAID_MALE.some((g) => f.back[g] && f.house[g] === h))),
  fault("shakata", "Shakata", 33, false, ["cart"], (f) => `the Moon is ${ORD(houseFrom(f.sign.Mo, f.sign.Ju))} from Jupiter`, (f) => [6, 8, 12].includes(houseFrom(f.sign.Mo, f.sign.Ju))),
  fault("pressed", "Hard planet rising or setting", 33, false, [], (f) => `${list(SAID_MALE.filter((g) => [1, 7].includes(f.house[g])).map(named))} in the rising sign or the 7th`, (f, s) => SAID_MALE.some((g) => [1, 7].includes(f.house[g])) && !s.act.place?.some((p) => p.in.includes(1) || p.in.includes(7))),
  // the two guides
  fault("jupiter-hidden", "Jupiter hidden by the Sun", 33, true, ["forJupiter", "other"], "Jupiter is lost in the Sun's light", (f) => f.guide.Ju === "hidden", { only: needs("Ju") }),
  fault("venus-hidden", "Venus hidden by the Sun", 33, true, ["forVenus", "other"], "Venus is lost in the Sun's light", (f) => f.guide.Ve === "hidden", { only: needs("Ve") }),
  fault("jupiter-faint", "Jupiter old or young", 33, true, ["other"], (f) => (f.guide.Ju === "old" ? "Jupiter is within a fortnight of being hidden" : "Jupiter came back less than eight days ago"), (f) => f.guide.Ju === "old" || f.guide.Ju === "young", { only: needs("Ju"), note: "Chapter 14 gives fifteen days before, and eight after." }),
  fault("venus-faint", "Venus old or young", 33, true, ["other"], (f) => (f.guide.Ve === "old" ? "Venus is within ten days of being hidden" : "Venus came back less than ten days ago"), (f) => f.guide.Ve === "old" || f.guide.Ve === "young", { only: needs("Ve"), note: "Chapter 14 gives a week after her return." }),
  fault("guides-weak", "Jupiter or Venus in a poor sign", 33, true, ["other"], (f) => `${list((["Ju", "Ve"] as const).filter((g) => poorSign(g, f.sign[g])).map(named))} in the sign of a fall or of an enemy`, (f) => (["Ju", "Ve"] as const).some((g) => poorSign(g, f.sign[g])), { only: (a) => needs("Ju")(a) && needs("Ve")(a) }),
  fault("guides-facing", "Jupiter and Venus face to face, or both going back", 33, true, ["beside"], "Jupiter and Venus face each other alone, or both go backward", (f) => (f.back.Ju && f.back.Ve) || (houseFrom(f.sign.Ve, f.sign.Ju) === 7 && !GRAHAS.some((g) => g !== "Ju" && g !== "Ve" && [f.sign.Ju, f.sign.Ve].includes(f.sign[g]))), { only: (a) => needs("Ju")(a) && needs("Ve")(a), note: "The book keeps the facing pair to the country north of the Narmada; the place is not tested." }),
  // the person
  fault("tara", "Birth star, or 3rd, 5th or 7th from it", 33, true, ["taraMoon", "taraSun"], (f, s) => (count(f, s) === 1 ? "it is the birth star" : `the star is the ${ORD(count(f, s))} from the birth star`), (f, s) => [1, 3, 5, 7].includes(count(f, s))),
  fault("tara-second", "10th or 19th from the birth star, or a poor quarter of the second nine", 33, false, ["taraMoon", "taraSun"], (f, s) => `the star is the ${ORD(count(f, s))} from the birth star${[10, 19].includes(count(f, s)) ? "" : ", in its poor quarter"}`, (f, s) => { const n = count(f, s); return n === 10 || n === 19 || (n === 12 && f.quarter === 1) || (n === 14 && f.quarter === 4) || (n === 16 && f.quarter === 3); }),
  fault("vainashika", "22nd from the birth star", 33, true, ["lords"], "the star is the 22nd from the birth star", (f, s) => count(f, s) === 22),
  fault("last-star", "27th from the birth star", 33, true, [], "the star is the 27th from the birth star", (f, s) => count(f, s) === 27 && (["haircut", "tonsure", "thread", "marriage", "travel", "foundation"].includes(s.act.id) || f.quarter > 2), { note: "For most acts chapter 34 clears its first half." }),
  fault("moon-eighth", "Moon in the 8th from the birth sign (Chandrashtama)", 33, true, ["waxing", "eighthLords", "amala"], "the Moon is in the 8th sign from the birth sign", (f, s) => s.who.sign !== undefined && houseFrom(f.sign.Mo, s.who.sign) === 8),
  fault("rising-eighth", "Rising sign 8th from the birth sign", 33, true, [], "the rising sign is the 8th from the birth sign", (f, s) => s.who.sign !== undefined && houseFrom(f.asc, s.who.sign) === 8 && !s.act.fromSign?.barred.includes(8)),
  // sums for a journey
  fault("panchaka", "Panchaka", 29, false, [], "the sum of tithi, weekday, star and rising sign leaves a poor remainder by nine", (f) => f.tithi < 15 && [1, 2, 4, 6, 8].includes((f.tithi + 1 + f.weekday + 1 + f.star.Mo + 1 + f.asc + 1) % 9), { only: (a) => a.id === "travel", note: "Used in the bright fortnight only, since the book does not say how the dark one is numbered." }),
  fault("sun-moon-sum", "Sun's star to Moon's star by seven", 29, false, [], "the count from the Sun's star to the Moon's leaves a poor remainder by seven", (f) => [0, 2, 3, 6].includes(countStar(f.star.Su, f.star.Mo) % 7), { only: (a) => a.id === "travel" }),
  fault("three-products", "Products of tithi, weekday and star", 29, false, [], "the tithi, weekday or star, multiplied as the book says, divides evenly", (f) => f.tithi < 15 && ((f.tithi + 1) * 2 % 6 === 0 || (f.weekday + 1) * 3 % 8 === 0 || (f.star.Mo + 1) * 4 % 6 === 0), { only: (a) => a.id === "travel", note: "It condemns tithis and stars the same chapter calls best." }),
];
function poorSign(g: "Ju" | "Ve", sign: number) { return sign === (EXALT[g][0] + 6) % 12 || natural(g, LORDS[sign]) < 0; }

/* ---------- Directions for a journey (chapter 29) ---------- */
/** Each list runs by way, 0 east and on clockwise. A week of tithis and weekdays that stand in the way; the weekday ones pass after so many ghatikas. */
export const ROADS = {
  tithi: ["1 9", "3 11", "5 13", "4 12", "6 14", "7 F", "2 10", "8 N"].map(tithisOf), kind: [NANDA, "", BHADRA, "", JAYA, "", PURNA, ""].map(tithisOf), day: ["Mo Sa", "", "Th", "", "Su Fr", "", "Tu We", ""].map(daysOf), dayUntil: [8, 0, 22, 0, 15, 0, 12, 0], thorn: ["", "Tu", "", "We", "", "Sa", "", ""].map(daysOf), star: ["", "Jye", "Mag Ash", "PBh", "Roh Pus", "Roh", "Has UPh", "UPh"].map(starsOf),
  goodStar: ["Pus Mri", "", "Has Chi", "", "Shr Anu", "", "Dha Ash Shr", ""].map(starsOf), goodDay: ["Tu", "", "Mo Sa", "", "We Th", "", "Fr", ""].map(daysOf), sign: [0, null, 3, null, 6, null, 9, null], /** The Moon rising in these signs. */ moon: ["Ge Li Aq", "", "Ca Sc Pi", "", "Ar Le Sa", "", "Ta Vi Cp", ""].map(signsOf),
  face: [["Su", [1]], ["Ve", [11, 12]], ["Ma", [10]], ["Ra", [8, 9]], null, ["Mo", [5, 6]], ["Me", [4]], ["Ju", [2]]] as ([Graha, number[]] | null)[], ruler: ["Su", "Ve", "Ma", "Ra", "Sa", "Mo", "Me", "Ju"] as Graha[],
  /** Where the Yogini stands on each tithi: 0-7, 8 overhead, 9 underfoot. */ yogini: [0, 6, 1, 3, 2, 4, 5, 7, 8, 9, 0, 6, 1, 3, 2, 4, 5, 7, 8, 9, 0, 6, 1, 3, 2, 4, 5, 7, 8, 9],
};
for (const [t, w] of [[20, 0], [22, 1], [24, 2], [23, 3], [15, 4], [25, 4], [16, 5], [26, 5], [21, 6], [17, 7], [27, 7], [18, 8], [28, 8], [19, 9], [29, 9]]) ROADS.yogini[t] = w;
/** Lord of each eighth of the daylight on the traveller's wheel: the day's planet first, then backward through this ring. */
const RING: Graha[] = ["Su", "Ma", "Ju", "Me", "Ve", "Sa", "Mo", "Ra"];
export const wheelLord = (weekday: number, n: number): Graha => RING[mod(RING.indexOf(GRAHAS7[weekday]) - n, 8)];
function road(f: Facts, w: number, good: Line[], bad: Against[]) {
  const ref = K(29), to = `for going ${WAYS[w]}`, no = (why: string) => bad.push({ why: `${why} ${to}`, ref, bars: false }), yes = (why: string) => good.push({ why: `${why} ${to}`, ref });
  if (ROADS.day[w].includes(f.weekday) && f.ghati < ROADS.dayUntil[w]) no(`${DAYS[f.weekday]} stands in the way until ghatika ${ROADS.dayUntil[w]}`);
  if (ROADS.thorn[w].includes(f.weekday)) no(`${DAYS[f.weekday]} is a thorn`);
  if (ROADS.tithi[w].includes(f.tithi) || ROADS.kind[w].includes(f.tithi)) no(`${tithiSays(f.tithi)} stands in the way`);
  if (ROADS.star[w].includes(f.star.Mo)) no(`${starName(f.star.Mo)} stands in the way`);
  if (f.house.Mo === 1 && ROADS.moon[w].includes(f.asc)) no("the Moon rising here is a thorn");
  const face = ROADS.face[w]; if (face && face[1].includes(f.house[face[0]])) no(`${named(face[0])} faces the traveller`);
  const y = ROADS.yogini[f.tithi]; if (y < 8) { const turn = mod(y - w, 8); if (turn === 4 || turn === 2) yes(`the Yogini is ${turn === 4 ? "behind" : "on the right"}`); if (turn === 0 || turn === 6) no(`the Yogini is ${turn ? "on the left" : "in front"}`); }
  if (ROADS.goodStar[w].includes(f.star.Mo)) yes(`${starName(f.star.Mo)} is the star`);
  if (ROADS.goodDay[w].includes(f.weekday)) yes(`${DAYS[f.weekday]} is the day`);
  if (ROADS.sign[w] === f.asc) yes(`${SIGNS[f.asc].en} is the rising sign`);
  if (f.day && wheelLord(f.weekday, eighth(f)) === ROADS.ruler[w]) yes(`the eighth of the day belongs to ${named(ROADS.ruler[w])}, who rules that way`);
}

/* ---------- Judging an hour ---------- */
export interface Line { why: string; ref: string }
/** `bars`: the book says to avoid it. `cancelled`: the cure that lifts it, in words. */
export interface Against extends Line { bars: boolean; cancelled?: string }
/** Plain counts: of the limbs the book lists for the act, how many are at their best; marks in favour beyond those; what stands against it; what stands but is cured. */
export interface Score { best: number; of: number; helps: number; stands: number; cured: number }
export type Verdict = "good" | "middling" | "barred";
/** good: nothing the book says against the hour is left standing, no limb is off the act's lists, and the star and the rising sign are on its best. barred: something it bars stands uncured. middling: the rest. */
export interface Judged { score: Score; good: Line[]; bad: Against[]; verdict: Verdict }
type Worth = "best" | "mid" | "barred" | null;
const worth = (t: Three | undefined, n: number): Worth => (!t ? null : t.best.includes(n) ? "best" : t.mid.includes(n) ? "mid" : t.barred.includes(n) ? "barred" : null);
const LIMBS: [key: "sign" | "star" | "day" | "tithi" | "nav" | "time" | "month" | "sun" | "half", at: (f: Facts) => number, say: (n: number) => string, what: string, cures: CureId[]][] = [
  ["sign", (f) => f.asc, (n) => `${SIGNS[n].en} rising`, "rising signs", ["looks"]], ["star", (f) => f.star.Mo, starName, "stars", ["looks", "eleventh"]], ["day", (f) => f.weekday, (n) => DAYS[n], "weekdays", ["looks", "tuesday", "lord", "lordPlaced"]], ["tithi", (f) => f.tithi, tithiSays, "tithis", ["looks", "eleventh", "sixth"]], ["nav", (f) => f.ascNav, (n) => `the rising navamsha of ${named(LORDS[n])}`, "navamshas", ["navamsha", "moon11"]],
  ["time", (f) => f.time, (n) => ["the forenoon", "noon", "the afternoon", "the evening", "night"][n], "times of day", []], ["month", (f) => f.month, (n) => `the month of ${MONTHS[n]}`, "months", []], ["sun", (f) => f.sign.Su, (n) => `the Sun in ${SIGNS[n].en}`, "signs for the Sun", []], ["half", (f) => ([9, 10, 11, 0, 1, 2].includes(f.sign.Su) ? 0 : 1), (n) => `the Sun's ${n ? "southern" : "northern"} half of the year`, "halves of the year", []],
];
const GENERAL: CureId[] = ["rises", "jupiter"];

function read(f: Facts, act: Act, people: Who[]): Judged {
  const good: Line[] = [], bad: Against[] = [], ref = act.ref, seats = (people.length ? people : [{}]).map((who): Seat => ({ act, who }));
  let best = 0, of = 0, full = true;
  const cured = (ids: CureId[], s: Seat = seats[0]) => { const id = ids.find((i) => CURES[i].test(f, s)); return id && CURES[id].why; };
  const no = (why: string, from: string, bars: boolean, ids: CureId[] = [], s?: Seat) => { const c = cured([...ids, ...GENERAL, ...(bars ? [] : (["kind"] as const))], s); bad.push({ why, ref: from, bars, ...(c ? { cancelled: c } : {}) }); };
  // The act's own lists. A limb it bars is never "good" again, even when a cure lifts the bar.
  for (const [key, at, say, what, cures] of LIMBS) {
    const t = act[key]; if (!t) continue;
    const n = at(f), w = worth(t, n), name = say(n); of++;
    if (w === "best") { best++; good.push({ why: `${name}: among its best ${what}`, ref }); continue; }
    const later = key === "star" && act.after?.[n] !== undefined && f.starPart * 60 >= act.after[n], lift = act.lift, raised = key === "sign" && lift?.signs.includes(n) && (lift.by === "nav" ? f.ascNav === lift.nav : f.good.some((g) => (lift.by === "in" ? f.sign[g] === n : touches(f, g, n))));
    if (w === "mid") { good.push({ why: `${name}: middling among its ${what}`, ref }); if (key === "sign" || key === "star") full = false; }
    else if (w === "barred" && (later || raised)) { full = false; bad.push({ why: `${name}: among the ${what} the book bars`, ref, bars: true, cancelled: later ? `ghatika ${act.after![n]} of the star is over` : lift!.by === "nav" ? "a navamsha of Taurus is rising" : "a benefic holds the sign" + (lift!.by === "in" ? "" : " or looks at it") }); }
    else if (w === "barred") { full = false; const empty = key === "tithi" && [3, 8, 13].includes(n % 15); no(`${name}: among the ${what} the book bars`, ref, true, [...cures, ...(empty ? (["angles"] as const) : []), ...(key === "day" && [0, 2, 6].includes(n) ? (["night"] as const) : [])]); }
    // A list of bars alone leaves the rest open; a list of the best leaves the rest unnamed.
    else if (t.best.length && key !== "time") full = false;
  }
  if (act.karana?.best.includes(f.karana)) good.push({ why: `${f.karana}: a half-tithi it wants`, ref });
  if (act.karana?.barred.includes(f.karana)) no(`the half-tithi is ${f.karana}`, ref, true, f.karana === "Vishti" ? ["noon", "angles", "venus"] : []);
  for (const p of act.place ?? []) {
    const there = (p.who === "any" ? GRAHAS : p.who === "good" ? f.good : p.who === "hard" ? f.hard : p.who).filter((g) => p.in.includes(f.house[g])); if (!there.length) continue;
    for (const h of new Set(there.map((g) => f.house[g]))) {
      const names = list(there.filter((g) => f.house[g] === h).map(named));
      if (p.is === "good") good.push({ why: `${names} in the ${ORD(h)} from the rising sign`, ref }); else no(p.who === "any" ? `${names} in the ${ORD(h)}, which should be empty` : `${names} in the ${ORD(h)} from the rising sign${p.is === "bar" ? ": the book bars it" : ""}`, ref, p.is === "bar", act.id === "simanta" ? ["eighthLord"] : []);
    }
  }
  for (const [g, t] of Object.entries(act.from ?? {}) as [Graha, Three][]) { const n = countStar(f.star[g], f.star.Mo), w = worth(t, n); if (w === "best") good.push({ why: `the star is the ${ORD(n)} from that of ${named(g)}, a count it wants`, ref }); if (w === "barred") no(`the star is the ${ORD(n)} from that of ${named(g)}`, ref, true); }
  { const n = houseFrom(f.asc, f.sign.Su), w = worth(act.fromSun, n); if (w === "best") good.push({ why: n === 12 ? "the rising sign is the one the Sun has just left" : "the rising sign is the Sun's", ref }); if (w === "barred") no(n === 1 ? "the rising sign is the Sun's" : "the rising sign is the one the Sun goes to next", ref, true); }
  for (const g of act.clear ?? []) if (g !== "Ju" && g !== "Ve" && f.hidden[g]) no(`${named(g)} is hidden by the Sun`, ref, true);
  for (const g of act.direct ?? []) if (f.back[g]) no(`${named(g)} goes backward`, ref, true);
  if (act.steady && f.changes) no("the star or the tithi changes during the day", ref, true);
  if (act.shut?.some(([m, t]) => m === f.month && t === f.tithi)) no(`${tithiSays(f.tithi)} in ${MONTHS[f.month]} is a day the book shuts for this`, ref, true);
  for (const [when, why] of act.signsOfLuck ?? []) if (pattern(when)(f)) good.push({ why, ref });
  for (const [when, why, bars] of act.against ?? []) if (pattern(when)(f)) no(why, ref, !!bars);
  // The person's own counts. For two people the line says whose it is.
  seats.forEach((s, i) => {
    const w = s.who, whose = seats.length > 1 ? ` (${i ? "the second" : "the first"} person)` : "";
    if (w.star !== undefined) { const n = countStar(w.star, f.star.Mo), v = worth(act.count, n); if (v === "best") good.push({ why: `the star is ${n === 1 ? "the birth star" : `the ${ORD(n)} from the birth star`}, which it wants${whose}`, ref }); else if (v === "barred") { full = false; no(`the star is ${n === 1 ? "the birth star" : `the ${ORD(n)} from the birth star`}, which it bars${whose}`, ref, true, ["taraMoon", "taraSun"], s); } else if ([2, 4, 6, 8, 9].includes(n)) good.push({ why: `the star is the ${ORD(n)} from the birth star, a good count${whose}`, ref: K(33) }); }
    for (const [from, t, what] of [[w.sign, act.fromSign, "birth sign"], [w.asc, act.fromAsc, "birth ascendant"]] as [number | undefined, Three | undefined, string][]) { if (from === undefined || !t) continue; const n = houseFrom(f.asc, from), v = worth(t, n), why = `the rising sign is ${n === 1 ? `the ${what}` : `the ${ORD(n)} from the ${what}`}${whose}`; if (v === "best") good.push({ why, ref }); if (v === "barred") no(why, ref, true); }
    if (w.sign !== undefined && act.jupiter && i === seats.length - 1) { const n = houseFrom(f.sign.Ju, w.sign); if (act.jupiter.barred.includes(n)) no(`Jupiter is ${ORD(n)} from the birth sign: the book bars it${whose}`, ref, true, ["jupiter"]); else good.push({ why: `Jupiter is ${ORD(n)} from the birth sign${whose}`, ref }); }
    if (w.towards !== undefined && act.group === "travel" && !i) { const more: Against[] = []; road(f, w.towards, good, more); for (const x of more) no(x.why, x.ref, false); }
  });
  // What spoils nearly any act.
  const great = DAY_YOGAS.powerful[f.weekday].includes(f.star.Mo), kindDay = dayStar(f.weekday, f.star.Mo), nectar = kindDay === "amrita" || kindDay === "siddha" || great;
  for (const x of FAULTS) {
    if ((x.limb && act[x.limb]) || (x.groups && !x.groups.includes(act.group)) || x.only?.(act) === false || x.spares?.includes(act.id)) continue;
    if (x.planet && act.place?.some((p) => p.in.includes(f.house[x.planet!]) && (p.who === "any" || (Array.isArray(p.who) && p.who.includes(x.planet!))))) continue;
    for (const [i, s] of seats.entries()) {
      const own = x.id.startsWith("tara") || x.id === "vainashika" || x.id === "last-star", mine = own || x.id === "moon-eighth" || x.id === "rising-eighth";
      if (!mine && i) break;
      if (own && s.who.star !== undefined && worth(act.count, count(f, s))) continue;
      if (!x.test(f, s)) continue;
      const why = (typeof x.say === "string" ? x.say : x.say(f, s)) + (mine && seats.length > 1 ? ` (${i ? "the second" : "the first"} person)` : "");
      const limb = x.limb ? (["looks", ...(x.limb === "tithi" || x.limb === "star" ? ["eleventh"] : [])] as CureId[]) : [], midday = x.id === "tara" && [1, 5].includes(count(f, s)) ? (["noon"] as CureId[]) : [];
      const c = cured([...x.cures, ...midday, ...(x.stubborn ? [] : [...limb, ...GENERAL, ...(x.bars ? [] : (["kind"] as const))])], s) ?? (!x.bars && !x.stubborn && nectar && x.ref === K(35) ? "the same weekday and star are good on the book's other list" : undefined);
      bad.push({ why, ref: x.ref, bars: x.bars, ...(c ? { cancelled: c } : {}) });
    }
  }
  // What helps nearly any act.
  const help = (is: boolean, why: string, chapter: number) => { if (is) good.push({ why, ref: K(chapter) }); };
  help(great, `${dayAnd(f)} makes one of the powerful yogas`, 35);
  help(kindDay === "amrita", `${dayAnd(f)} makes Amrita yoga`, 35); help(kindDay === "siddha" || DAY_YOGAS.siddhaStar[f.weekday].includes(f.star.Mo) || meets(DAY_YOGAS.siddha[f.weekday], f), `${dayAnd(f)} makes Siddha yoga`, 35); help(kindDay === "subha", `${dayAnd(f)} is a good pair`, 35);
  help(meets(DAY_YOGAS.sutha[f.weekday], f), `${dayAnd(f)} on ${tithiSays(f.tithi)} makes Sudha yoga`, 35); help(DAY_YOGAS.siddhaTithi[f.weekday].includes(f.tithi), `${DAYS[f.weekday]} on ${tithiSays(f.tithi)} makes Siddha yoga`, 35);
  help(!["Su", "Ma", "Sa"].includes(hourLord(f)), `the hour belongs to ${named(hourLord(f))}`, 33);
  for (const g of KIND) help(f.house[g] === 1 && strong(f, g), `${named(g)} rises in strength`, 34);
  help(f.day ? f.house.Su === 11 : f.house.Mo === 11, `the ${f.day ? "Sun by day" : "Moon by night"} is in the 11th`, 34);
  help(nearJupiter(f), "the star is Jupiter's, or next to it", 34); help(countStar(f.star.Su, f.star.Mo) > 10 && countStar(f.star.Su, f.star.Mo) < 19, "the star is full of life, by its count from the Sun's", 33); help(f.ascNav === f.asc, "the rising sign and navamsha are the same", 34); help(!act.sign && HEAD_SIGNS.includes(f.asc), `${SIGNS[f.asc].en} rises head first`, 33);
  const standing = bad.filter((b) => !b.cancelled), score = { best, of, helps: good.length - best, stands: standing.length, cured: bad.length - standing.length };
  return { score, good, bad, verdict: standing.some((b) => b.bars) ? "barred" : full && !standing.length ? "good" : "middling" };
}
const nearJupiter = (f: Facts) => [0, 1, 26].includes(mod(f.star.Ju - f.star.Mo, 27));
const people = (who?: Who | Who[]) => (who ? (Array.isArray(who) ? who : [who]) : []);

/**
 * Reads one instant against an act, or its id. The ephemeris must cover 45 days on both sides. `offsetSeconds` is the clock's offset from Greenwich, used only for the weekday.
 * For a wedding give two people, the man first.
 */
export function judge(eph: Ephemeris, act: Act | string, ms: number, lat: number, lon: number, offsetSeconds: number, who?: Who | Who[]): Judged {
  return read(facts(clockOf(eph, lat, lon), jdFromMs(ms), offsetSeconds), actOf(act), people(who));
}

/** The asker as these rules want them. The hours are always reckoned by Lahiri, as the almanacs are, so the birth star is too, whatever the chart was cast by. */
export function whoOf(c: Chart): { star: number; sign: number; asc: number } {
  const turn = c.ayan - ayanamsa("lahiri", c.jdTT), moon = norm360(c.p.Mo.lon + turn), sign = signOf(moon);
  return { star: Math.floor(moon / NAK) % 27, sign, asc: timed(c) ? signOf(norm360(c.asc + turn)) : sign };
}

/* ---------- Finding good hours ---------- */
export interface Choice extends Judged { start: number; end: number; weekday: number; tithi: number; star: number; /** The rising sign. */ sign: number }
export interface Search { /** How many to give back, best first. */ most?: number; /** Leave out stretches shorter than this many minutes. */ least?: number; /** Give middling hours too, after the good ones. */ middling?: boolean }
/** Better first: the verdict, then less standing against it, more limbs at their best, more in favour, longer, sooner. */
const RANK: Record<Verdict, number> = { good: 0, middling: 1, barred: 2 };
const before = (a: Choice, b: Choice) => RANK[a.verdict] - RANK[b.verdict] || a.score.stands - b.score.stands || b.score.best - a.score.best || b.score.helps - a.score.helps || b.end - b.start - (a.end - a.start) || a.start - b.start;

/** Every instant in a window at which anything a rule reads can change. */
function edges(c: Clock, w: Iv, act: Act, who: Who[]): number[] {
  const out: number[] = [], a = w[0], b = w.at(-1)!, sky = c.sky, put = (...t: number[]) => { for (const x of t) if (x > a && x < b) out.push(x); };
  put(...passes(sky.gap("Mo", "Su"), even(6), a, b).map((p) => p.at), ...passes(sky.sum(), even(NAK), a, b).map((p) => p.at));
  for (const g of GRAHAS) if (g !== "Ke") put(...passes(sky.lon(g), even(10 / 3), a, b).map((p) => p.at));
  for (const g of MOVERS) { put(...stations(sky, g, a, b).map((p) => p.at)); for (const o of new Set(g === "Ve" ? [DIM.Ve] : BURN[g]!)) put(...passes(sky.gap(g, "Su"), uneven([o, 360 - o]), a - 15, b + 15).flatMap((p) => (g === "Ju" || g === "Ve" ? [p.at, p.at - OLD[g], p.at + YOUNG[g]] : [p.at]))); }
  for (const s of cells(sky.lon("Mo"), even(NAK), a - 1.5, b + 1.5)) if (s.start > a - 1.5 && s.end < b + 1.5) { const L = (s.end - s.start) / 60, at = (...n: number[]) => put(...n.map((x) => s.start + L * x)); at(VISHA[s.cell], VISHA[s.cell] + 4, 2, 58, ...(s.cell === 18 ? [56] : []), ...(act.after?.[s.cell] ? [act.after[s.cell]] : [])); }
  for (const t of cells(sky.gap("Mo", "Su"), even(12), a - 1.5, b + 1.5)) if (t.start > a - 1.5 && t.end < b + 1.5) put(t.end - (t.end - t.start) / 30);
  for (const p of passes(sky.lon("Su"), even(10 / 3), a - 15, b + 15)) { put(p.at + 1); if (p.to % 9 === 0) put(p.at - 0.5, p.at + 0.5, p.at - 1, p.at - 3, p.at + 3, p.at - 14); }
  for (const e of eclipses(c.eph, a - 8, b + 8)) put(e.jdUT - 7, e.jdUT + 7);
  for (let t = a; ; ) {
    const d = dayAt(c, t), D = d.set - d.rise, L = d.next - d.set;
    put(d.rise, d.set, d.rise + D * 0.4, d.rise + D * 0.5, d.rise + D * 0.6, d.rise + D * 0.8); for (let k = 1; k < 8; k++) put(d.rise + (D * k) / 8, d.set + (L * k) / 8); for (let k = 1; k < 12; k++) put(d.rise + (D * k) / 12, d.set + (L * k) / 12);
    for (const g of [...VISHA_DAY, ...VISHA_DAY.map((x) => x + 4), ...(who[0]?.towards !== undefined ? ROADS.dayUntil : [])]) put(d.rise + g / 60);
    if (d.next >= b) break; t = d.next + 1e-6;
  }
  return out;
}

/**
 * The stretches between two instants (milliseconds) in which an act is good, best first. The act's own lists of tithis, stars, weekdays, times and months first cut the span down; what is left is cut again at every
 * exact edge of the limbs, the rising ninths, the planets and the spoilt hours, so nothing is sampled, and each piece is read once. Pieces with the same weekday, tithi, star and rising sign are joined: the reasons kept
 * are those that hold all through, and the score is that of the weakest piece. Ends are drawn in to whole seconds.
 */
export async function find(eph: Ephemeris, act: Act | string, from: number, to: number, lat: number, lon: number, zone: string, who?: Who | Who[], o: Search = {}): Promise<Choice[]> {
  const { most = 20, least = 10, middling = false } = o, rule = actOf(act), a = jdFromMs(from), b = jdFromMs(to), persons = people(who);
  if (!(b > a)) return [];
  await eph.cover(a - 60, b + 60);
  const c = clockOf(eph, lat, lon), sky = c.sky, hour = new Map<number, number>(), offset = (jd: number) => { const r = dayAt(c, jd).rise; let x = hour.get(r); if (x === undefined) hour.set(r, (x = offsetSeconds(msFromJd(r), zone))); return x; };
  // A bar on the act's own list keeps an hour from ever being good, so those hours are dropped before the sky is cut fine.
  let w: Iv = [a, b];
  if (!middling) {
    const ok = (t: Three | undefined, n: number) => !t || !t.barred.includes(n);
    if (rule.half || rule.sun) w = where(sky.lon("Su"), even(30), (n) => ok(rule.sun, n) && ok(rule.half, [9, 10, 11, 0, 1, 2].includes(n) ? 0 : 1), w);
    if (rule.tithi) w = where(sky.gap("Mo", "Su"), even(12), (n) => ok(rule.tithi, n), w);
    if (rule.star) w = where(sky.lon("Mo"), even(NAK), (n) => ok(rule.star, n) && (!rule.star!.best.length || rule.star!.best.includes(n)), w);
    const days: Iv = []; for (let t = a; t < b; ) { const d = dayAt(c, t), wd = new Date(msFromJd(d.rise) + offset(t) * 1000).getUTCDay(); if (ok(rule.day, wd)) { if (!rule.time) days.push(d.rise, d.next); else [0, 0.4, 0.6, 0.8].forEach((s, i, L) => { if (ok(rule.time, i)) days.push(d.rise + (d.set - d.rise) * s, d.rise + (d.set - d.rise) * (L[i + 1] ?? 1)); }); if (rule.time && ok(rule.time, 4)) days.push(d.set, d.next); } t = d.next + 1e-6; }
    w = both(w, days);
  }
  if (!w.length) return [];
  const up = sky.rising(lat, lon), cuts = edges(c, w, rule, persons).sort((x, y) => x - y), out: Choice[] = [];
  let last: Choice | null = null;
  const close = () => { if (last) out.push(last); last = null; };
  for (let i = 0, k = 0; i < w.length; i += 2) {
    const s = w[i], e = w[i + 1], rise = middling || !rule.sign ? cells(up, even(10 / 3), s, e) : both([s, e], where(up, even(30), (n) => rule.sign!.best.includes(n) || !rule.sign!.best.length, [s, e])).flatMap((_, j, L) => (j % 2 ? [] : cells(up, even(10 / 3), L[j], L[j + 1])));
    while (k > 0 && cuts[k - 1] > s) k--;
    for (const r of rise) {
      while (k < cuts.length && cuts[k] <= r.start) k++;
      for (let x = r.start, j = k; x < r.end; j++) {
        const y = Math.min(r.end, cuts[j] ?? Infinity), mid = (x + y) / 2;
        if (y - x > 2e-7) {
          const f = facts(c, mid, offset(mid)), v = read(f, rule, persons), start = Math.ceil(msFromJd(x) / 1000 + 0.1) * 1000, end = Math.floor(msFromJd(y) / 1000 - 0.1) * 1000;
          if (v.verdict !== "good" && !(middling && v.verdict === "middling")) close();
          else {
            const p: Choice | null = last;
            if (p && p.verdict === v.verdict && start - p.end <= 2000 && p.sign === f.asc && p.star === f.star.Mo && p.tithi === f.tithi && p.weekday === f.weekday) {
              const keep = new Set(v.good.map((l) => l.why)), had = new Map(p.bad.map((l) => [l.why, l]));
              p.end = Math.max(p.end, end); p.good = p.good.filter((l) => keep.has(l.why)); for (const l of v.bad) if (!had.has(l.why)) p.bad.push(l);
              p.score = { best: Math.min(p.score.best, v.score.best), of: p.score.of, helps: Math.min(p.score.helps, v.score.helps), stands: Math.max(p.score.stands, v.score.stands), cured: Math.max(p.score.cured, v.score.cured) };
            } else { close(); last = { ...v, start, end, weekday: f.weekday, tithi: f.tithi, star: f.star.Mo, sign: f.asc }; }
          }
        }
        x = y;
      }
    }
  }
  close();
  // `least` is asked of the whole good stretch, which may be in several pieces where the tithi, the star or the rising sign turns.
  const whole = new Set<Choice>(); out.sort((p, q) => p.start - q.start);
  for (let i = 0, j = 0; i < out.length; i = j) { for (j = i + 1; j < out.length && out[j].start - out[j - 1].end <= 2000; ) j++; if (out[j - 1].end - out[i].start >= least * 60_000) for (const p of out.slice(i, j)) whole.add(p); }
  return [...whole].sort(before).slice(0, most);
}
