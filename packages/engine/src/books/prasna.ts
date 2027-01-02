/**
 * Prashna Marga, the Kerala book of questions (17th century, Sanskrit). Our sources hold its first part, chapters 1 to 16; the second part is in neither.
 * Verse numbers are those of the Sanskrit text. An English edition is one higher in 2.77-100, one lower in 8.22-63 and one lower in 16.53-67.
 *
 * ASK_RULES read the chart of a question, RULES the chart of a birth. The book holds that whatever is read from a birth is read from a question too (1.47). The touched sign (Arudha), the umbrella, the threads, the six signs and the
 * eight auspicious things are in deep/prashna.ts and are not repeated here. What was left out, and why, is listed at the end.
 *
 * Where houses are counted from: the rising sign for journeys and other things that move (9.31), the touched sign for a house, land and what does not
 * move (9.33), and for the rest the stronger of the two (9.29), the touched sign when they are equal (9.35). A sign is taken as strong by who joins or looks at it among its own lord, Jupiter, Mercury and Venus (14.26), and by its lord's state.
 *
 * Numbers that are ours. Where a verse speaks of several planets, or says that flaws or merits prevail, and names no number, a number was chosen here so that the rule tells one chart from another:
 * two (2.97 good days, 6.40 good, 8.6, 9.25, 9.38, 12.47, 13.28, 14.25 for a birth, 14.26, 14.29, 14.44 good, 14.106-107), three (2.97 bad days, 6.40 bad, 9.40 good, 14.30, 14.44 bad, 16.8-9 bad: three more than the gentle ones), four (9.40 bad, 12.77, 14.30 for a birth) and five (9.73, 14.99-100).
 */
import { mod, norm360 } from "../angle.ts";
import { turned } from "../chart.ts";
import { chatra, LIMBS, MATTERS } from "../deep/prashna.ts";
import { cond, pen, say, SIGN, type Found } from "./facts.ts";
import { EXALT, GRAHAS, Kit, LORDS, ORDINAL, SEVEN, yes, type Graha, type Reason } from "./kit.ts";
import { marked } from "./marks.ts";
import type { BookRule, Grave, Topic } from "./rule.ts";
import { NAKSHATRAS, VIM_ORDER } from "../zodiac.ts";

/** A question: the sky of the moment, the sign the asker touched (0 to 11), and what it is about (an id of MATTERS in deep/prashna.ts). */
export interface Question { k: Kit; arudha: number | null; matter?: string }
export interface AskRule {
  /** Unique: "prasna.ask." and the verse, with a letter where one verse holds several rules. */
  id: string;
  at: string;
  /** Ids of MATTERS, or "any" when it speaks of every question. */
  about: string[];
  tone: "good" | "hard" | "mixed";
  grave?: Grave;
  topics: Topic[];
  says: string;
  when: (q: Question) => Reason | null;
}

// ---------------------------------------------------------------- words this book uses
const HARD: Graha[] = ["Su", "Ma", "Sa", "Ra", "Ke"], FIERCE: Graha[] = ["Su", "Ma", "Sa"], FOOTED = [0, 1, 4], REPTILE = [3, 7], HUMAN = [2, 5, 6, 10], WATER = [3, 7, 9, 11];
const inLimb = (i: number) => (/^below/.test(LIMBS[i]) ? LIMBS[i] : `in the ${LIMBS[i]}`);
const HEAD_FIRST = [2, 4, 5, 6, 7, 10], BACK_FIRST = [0, 1, 3, 8, 9];
const th = (n: number) => `${n}${["th", "st", "nd", "rd"][n > 3 && n < 21 ? 0 : n % 10] ?? "th"}`, some = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
const cap = (s: string) => s[0].toUpperCase() + s.slice(1), list = (w: string[]) => (w.length > 1 ? `${w.slice(0, -1).join(", ")} and ${w.at(-1)}` : w.join(""));
const hardIn = (k: Kit, n: number, from: Graha | number | "As" = "As") => k.in(n, from).filter((g) => k.hard(g)), softIn = (k: Kit, n: number, from: Graha | number | "As" = "As") => k.in(n, from, SEVEN).filter((g) => k.soft(g));
const near = (k: Kit, x: Graha | "As" | number, ok: (g: Graha) => boolean) => [...new Set([...k.touching(x), ...(["Ra", "Ke"] as Graha[]).filter((g) => g !== x && k.sign(g) === (typeof x === "number" ? x : k.sign(x)))])].filter(ok);
const softs = (k: Kit, x: Graha | "As" | number) => near(k, x, (g) => k.soft(g)), hards = (k: Kit, x: Graha | "As" | number) => near(k, x, (g) => k.hard(g));
const puts = (k: Kit, g: Graha[]) => g.map((x) => k.put(x)).join("; ");
const all = (k: Kit, ...g: Graha[]): Found => ({ text: puts(k, g), by: g });
/** 0 up-faced, 1 down-faced, 2 side-faced: the sign the Sun has just left looks up, his own looks down, the next looks to the side, and so on round (8.26). */
const face = (k: Kit, s: number) => mod(s - k.sign("Su") + 1, 3), FACE = ["looks up", "looks down", "looks to the side"];
/** Well and ill placed (14.44): gentle planets are bad in 3, 6, 8 and 12, hard ones good only in 3, 6 and 11. The strong give their good and the weak their ill (14.37). */
const good = (k: Kit, g: Graha) => (k.soft(g) ? ![3, 6, 8, 12].includes(k.h(g)) : [3, 6, 11].includes(k.h(g)));
const well = (k: Kit, g: Graha) => good(k, g) && !k.unable(g), ill = (k: Kit, g: Graha) => !good(k, g) && !k.able(g);
/** Who sickens (12.5): weak hard planets outside 2, 3, 10 and 11, gentle ones in 6, 8 and 12. */
const sickens = (k: Kit, g: Graha) => (k.soft(g) ? k.dusthana(g) : ![2, 3, 10, 11].includes(k.h(g)) && !k.able(g));
/** Serpent thirds of signs (the English edition's three; 14.109, a verse of Brihat Jataka, adds the two others that book draws with a serpent), and the boar's and the vulture's (9.25). The boar's third of Scorpio is read two ways, so it is not used. */
const third = (k: Kit, x: Graha | "As") => `${SIGN[k.sign(x)]}${k.third(x)}`;
const SERPENT = ["Sc1", "Cn3", "Pi3"], BOAR = ["Cn1", "Cp1"], VULTURE = ["Le1", "Aq1", "Li2"];
/** Every third star from Krittika is a star of ending (16.37). */
const ending = (k: Kit, g: Graha) => k.star(g) % 3 === 2;
/** The Moon's fortnight: 1 to 15 waxing, 16 to 30 waning. */
const tithi = (k: Kit) => Math.floor(norm360(k.lon("Mo") - k.lon("Su")) / 12) + 1;
/** Ninth-part of its sign a planet or the ascendant has reached, 1 to 9. */
const ninth = (k: Kit, x: Graha | "As") => Math.min(9, Math.floor((k.deg(x) * 3) / 10) + 1);
const hidden = (k: Kit, g: Graha) => k.h(g) <= 6;

/** The merits and the flaws of the five things life hangs on (9.18-23): the ascendant, its lord, the eighth house, its lord, and the Moon. Each comes out above, below or at nought. */
function five(k: Kit): number[] {
  const place = (s: number) => +k.cradled(s) + Math.min(1, softs(k, s).length) + +k.touch(LORDS[s], s) - +k.hemmed(s) - Math.min(1, hards(k, s).filter((g) => g !== LORDS[s]).length);
  const lord = (g: Graha) => +k.cradled(g) + Math.min(1, softs(k, g).length) + +(k.strong(g) || k.befriended(g)) + +k.retro(g) - +k.hemmed(g) - Math.min(1, hards(k, g).length) - +k.combust(g) - +k.inFoeSign(g) - +k.fallen(g);
  const a = k.lord(1), e = k.lord(8), m = "Mo" as Graha;
  return [place(k.sign("As")), lord(a) + +k.kendra(a), place(k.at(8)), lord(e) - +(k.kendra(e) && e !== a),
    +k.cradled(m) + Math.min(1, softs(k, m).length) + +(k.sign(m) === 1) + +(k.light > 0.9) + +k.kendra(m, "Ju") - +[1, 6, 8, 12].includes(k.h(m)) - +k.hemmed(m) - Math.min(1, hards(k, m).length) - +!k.waxing - +k.fallen(m)];
}
const FIVE = ["the ascendant", "its lord", "the eighth house", "the eighth lord", "the Moon"];
const tally = (k: Kit, ok: (up: number, down: number) => boolean): Found => { const v = five(k), up = FIVE.filter((_, i) => v[i] > 0), down = FIVE.filter((_, i) => v[i] < 0); return say(ok(up.length, down.length), `${up.length ? `${list(up)} ${up.length > 1 ? "are" : "is"} helped` : "none of the five is helped"}; ${down.length ? `${list(down)} ${down.length > 1 ? "are" : "is"} harmed` : "none is harmed"}`, k.lord(1), k.lord(8), "Mo"); };

/** The god a planet stands for, as the book plainly states it (15.3-7). */
export function deityOf(k: Kit, g: Graha): { at: string; name: string } {
  const dual = k.mode(g) === 2, fixed = k.mode(g) === 1, t = k.third(g);
  switch (g) {
    case "Su": return { at: "15.4", name: dual && t === 1 ? "Skanda" : dual && t === 2 ? "Ganesha" : "Shiva" };
    case "Mo": return { at: "15.4", name: !k.unable("Mo") && k.soft("Mo") ? "Durga" : k.host("Mo") === "Ma" ? "Chamundi" : "Bhadrakali" };
    case "Ma": return { at: "15.5", name: k.odd("Ma") ? "Skanda or Bhairava" : "Chamundi or Bhadrakali" };
    case "Me": return { at: "15.6", name: fixed && t < 3 ? "Krishna the cowherd" : fixed ? "Vishnu" : "Rama and the other descents of Vishnu" };
    case "Ju": return { at: "15.6", name: "Vishnu, and all the great gods" };
    case "Ve": return { at: "15.7", name: k.own("Ve") ? "Annapurna" : FIERCE.includes(k.host("Ve")) ? "a Yakshi" : "Lakshmi" };
    case "Sa": return { at: "15.7", name: "Shasta" };
    default: return { at: "15.7", name: "the serpent gods" };
  }
}

// ---------------------------------------------------------------- how a question rule is written
type AskPart = string | ((k: Kit, q: Question) => Found);
/** Houses counted from: "s" the stronger of the rising and the touched sign, "a" the touched sign, "u" the rising sign. */
type Frame = "s" | "a" | "u";
const HOME: Record<Grave, Topic[]> = { death: ["longevity"], illness: ["health"], loss: ["fortune"], conduct: ["character"], birth: ["children"], women: ["marriage"] };
const TONES = { "+": "good", "-": "hard", "~": "mixed" } as const;
const views = new WeakMap<Kit, Map<number, Kit>>();
function seenFrom(k: Kit, s: number): Kit {
  if (s === k.sign("As")) return k;
  let m = views.get(k); if (!m) views.set(k, (m = new Map()));
  let v = m.get(s); if (!v) { v = Object.assign(new Kit(turned(k.c, s), k.more), { day: k.day }); m.set(s, v); }
  return v;
}
const firmness = (k: Kit, s: number) => (["Ju", "Me", "Ve", ...(["Ju", "Me", "Ve"].includes(LORDS[s]) ? [] : [LORDS[s]])] as Graha[]).filter((g) => k.touch(g, s)).length + +k.able(LORDS[s]) - +k.unable(LORDS[s]);
/** The sign the houses of a question are counted from. */
export const countedFrom = (q: Question) => (q.arudha === null || q.matter === "traveller" || q.matter === "abroad" ? q.k.sign("As") : q.matter === "home" || firmness(q.k, q.arudha) >= firmness(q.k, q.k.sign("As")) ? q.arudha : q.k.sign("As"));

const asked: AskRule[] = [];
function ask(frame: Frame, at: string, about: string, topics: string, text: string, ...parts: AskPart[]) {
  const tests = parts.map((p) => (typeof p === "string" ? cond(p) : p));
  const when = (q: Question): Reason | null => {
    const s = frame === "s" ? countedFrom(q) : frame === "a" ? q.arudha : q.k.sign("As"); if (s === null) return null;
    const k = seenFrom(q.k, s), by: Graha[] = [], because: string[] = [];
    for (const t of tests) { const r = t(k, q); if (!r) return null; by.push(...r.by); because.push(...("because" in r ? r.because : [r.text])); }
    if (s !== q.k.sign("As")) because.push(`houses are counted from the touched sign, ${k.signName(s)}`);
    return yes(by, ...new Set(because.filter(Boolean)));
  };
  for (const part of text.split("||")) {
    const m = /^\s*(death|illness|loss|conduct|birth|women)?([+\-~])(?:\[([a-z ]+)\])?\s+(.+?)\s*$/s.exec(part); if (!m) throw new Error(`prasna.${at}: cannot read "${part}"`);
    const grave = m[1] as Grave | undefined, t = m[3] ? (m[3].split(" ") as Topic[]) : grave ? HOME[grave] : (topics.split(" ") as Topic[]);
    asked.push(marked({ id: "", at, about: about.split(" "), tone: TONES[m[2] as "+"], ...(grave ? { grave } : {}), topics: t, says: m[4], when }));
  }
}
/** What is asked about: its house, that house's lord, and the planet that stands for it by nature where 14.31 names one. */
const SIGNIFIES: Record<string, Graha> = { effort: "Ma", home: "Ma", studies: "Me", child: "Ju", marriage: "Ve" };
function matter(k: Kit, q: Question) {
  const n = MATTERS.find((m) => m.id === q.matter)?.house ?? 11, l = k.lord(n), sig = SIGNIFIES[q.matter ?? ""] as Graha | undefined;
  return { n, s: k.at(n), l, both: [...new Set(sig ? [l, sig] : [l])], is: `what is asked about is in house ${n}, ${k.signName(k.at(n))}` };
}
const GIVER = (k: Kit, q: Question) => { const m = matter(k, q); return `${m.is}, whose lord is ${k.name(m.l)}`; };

// ---------------------------------------------------------------- the moment of asking (2.16-21)
const star = (k: Kit) => NAKSHATRAS[k.star("Mo")].en, lunar = (k: Kit) => tithi(k) % 15, WEEK = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
/** 0 is the first fixed half day, 1 to 7 the seven that come round, 8 to 10 the other fixed ones. */
const halfDay = (k: Kit) => { const n = Math.floor(norm360(k.lon("Mo") - k.lon("Su")) / 6); return n === 0 ? 0 : n > 56 ? n - 49 : ((n - 1) % 7) + 1; };
const SHUNNED = [1, 2, 5, 8, 9, 10, 15, 17, 18, 19, 24], DEADLY_STAR = [9, 15, 5, 18, 23, 3, 19], BURNT_DAY = [12, 11, 5, 2, 6, 8, 9];
const BAD_MOMENT: [string, string, (k: Kit) => Found][] = [
  ["2.16", "under a star that is shunned for a child's first meal", (k) => say(SHUNNED.includes(k.star("Mo")), `the Moon is in ${star(k)}`, "Mo")],
  ["2.16", "with the Moon at the knot of two stars", (k) => say((k.sign("Mo") % 4 === 3 && ninth(k, "Mo") === 9) || (k.sign("Mo") % 4 === 0 && ninth(k, "Mo") === 1), `the Moon is in the ${ninth(k, "Mo") === 1 ? "first" : "last"} ninth-part of ${k.signName(k.sign("Mo"))}`, "Mo")],
  ["2.16", "on an empty lunar day, or on the eighth", (k) => say([4, 8, 9, 14].includes(lunar(k)), `it is lunar day ${lunar(k)} of the ${tithi(k) > 15 ? "dark" : "bright"} half`, "Mo")],
  ["2.16", "in Vishti, or in a fixed half of a lunar day", (k) => say([0, 7, 8, 9, 10].includes(halfDay(k)), `the half day is ${halfDay(k) === 7 ? "Vishti" : "one of the four fixed ones"}`, "Mo")],
  ["2.18", "when day and star make the deadly pair", (k) => say(k.more.weekday !== undefined && DEADLY_STAR[k.more.weekday] === k.star("Mo"), `it is ${WEEK[k.more.weekday ?? 0]}, and the Moon is in ${star(k)}`, "Mo")],
  ["2.18", "when weekday and lunar day make the burnt pair", (k) => say(k.more.weekday !== undefined && BURNT_DAY[k.more.weekday] === lunar(k), `it is ${WEEK[k.more.weekday ?? 0]}, and lunar day ${lunar(k)}`, "Mo")],
  ["2.18", "with Mars, Saturn or a node rising, or looking at the rising sign", (k) => { const g = hards(k, "As").filter((x) => x !== "Su" && HARD.includes(x)); return say(g.length, `${k.signName(k.sign("As"))}, the rising sign, is joined or seen by ${k.names(g)}`, ...g); }],
  ["2.18", "with the Sun looking full at the rising sign", (k) => say(k.h("Su") === 7, k.put("Su"), "Su")],
  ["2.17", "at the serpent's head, a fault made by the places of the Sun and the Moon together", (k) => { const s = norm360(k.lon("Su") + k.lon("Mo")); return say(s >= 220 && s < 680 / 3, "the places of the Sun and the Moon add up to the second half of Anuradha", "Su", "Mo"); }],
  ["2.19", "while the Sun was passing from one sign to the next", (k) => say(Math.min(k.deg("Su"), 30 - k.deg("Su")) < 4 / 15, `the Sun's disc stands across the edge of ${k.signName(k.sign("Su"))}`, "Su")]];
for (const [at, how, is] of BAD_MOMENT) ask("u", at, "any", "fortune", `- It was asked ${how}: a bad moment for the matter.`, is);
ask("u", "2.21", "any", "fortune", "+ It was asked at a good moment: what is wished for comes.", (k) => { const g = softs(k, "As"); return say(g.length && !hards(k, "As").length && !BAD_MOMENT.some(([, , is]) => is(k)), `${k.signName(k.sign("As"))}, the rising sign, is joined or seen by ${k.names(g)}, and the day, its star and its half day are free of fault`, ...g); });

// ---------------------------------------------------------------- the road, and the week (2.79-100)
/** A weekday for each planet; the nodes share those of Saturn and Mars (2.92-94). */
const DAY: Record<Graha, string> = { Su: "Sunday", Mo: "Monday", Ma: "Tuesday", Me: "Wednesday", Ju: "Thursday", Ve: "Friday", Sa: "Saturday", Ra: "Saturday", Ke: "Tuesday" };
const onDays = (k: Kit, g: Graha[], lead = "") => `${lead}${g.map((x) => `${k.put(x)}: ${DAY[x]}`).join("; ")}`;
for (const [g, who] of [["Su", "a person of rank"], ["Mo", "a woman"], ["Ve", "a woman"]] as [Graha, string][]) ask("a", "2.79", "any", "travel", `~ On the road the asker met ${who}.`, `${g} in 1 5 8`);
const LAST_WEEK: [Graha, string, string][] = [["Su", "2.81", "- Last Sunday there was trouble from many people, or from the ruler's men."], ["Mo", "2.82", "- Last Monday the asker went without a meal, or had only thin gruel."], ["Ma", "2.83", "illness- Last Tuesday the asker had a fall, or his foot slipped."],
  ["Me", "2.85", "- Last Wednesday a work the asker had at heart was hindered."], ["Ju", "2.87", "- Last Thursday the daily worship was delayed, or goods were lost."], ["Ve", "2.88", "- Last Friday the asker was parted from his beloved, or a garment was spoilt or lost."],
  ["Sa", "2.91", "- Last Saturday the meal came very late, or a great danger passed near."], ["Ra", "2.92", "illness- Last Saturday the asker's foot was hurt on the road."], ["Ke", "2.93", "illness- Last Tuesday the asker's foot struck a stone."]];
for (const [g, at, text] of LAST_WEEK) ask("a", at, "any", "fortune", text, `${g} in 8`);
const withGulika = (k: Kit, g: Graha) => k.more.gulika !== undefined && k.more.gulika === k.sign(g);
ask("a", "2.83", "any", "health", "illness- Last Tuesday the asker was wounded.", "Ma in 8", (k) => say(withGulika(k, "Ma"), "Gulika is there too", "Ma"));
ask("a", "2.84", "any", "health", "illness- Last Tuesday a creeping thing bit the asker.", "Ma in 8", (k) => say([3, 7, 11].includes(k.nav("Ma")), `Mars is in the ninth-part of ${k.signName(k.nav("Ma"))}, a creeping sign`, "Ma"));
ask("a", "2.89", "any", "fortune", "- Last Friday a garment was gnawed by ants, mice or the like.", "Ve in 8", (k) => say([3, 7, 11].includes(k.nav("Ve")), `Venus is in the ninth-part of ${k.signName(k.nav("Ve"))}, a creeping sign`, "Ve"));
ask("a", "2.94", "any", "health", "illness- Last Tuesday the asker's foot was badly hurt.", "Ke in 8", (k) => say(withGulika(k, "Ke"), "Gulika is there too", "Ke"));
ask("a", "2.95", "any", "health", "~ The asker has lately kept a fast, on the weekday of the planet that stands third.", (k) => { const h = hardIn(k, 3); return say(h.length, onDays(k, h), ...h); });
const badDays = (lead: string) => (k: Kit): Found => { const g = [8, 12, 6, 3].flatMap((n) => k.in(n, "As", SEVEN)); return say(g.length > 2, onDays(k, g, lead), ...g); }, goodDays = (lead: string) => (k: Kit): Found => { const g = SEVEN.filter((x) => k.soft(x) && well(k, x)); return say(g.length > 1, onDays(k, g, lead), ...g); };
ask("a", "2.96", "any", "fortune", "- The week just past brought something unwelcome, on the weekdays of these planets.", badDays(""));
ask("a", "2.97", "any", "fortune", "+ The week just past brought something good, on the weekdays of these planets.", goodDays(""));
ask("u", "2.97", "any", "fortune", "+ The coming week brings something good, on the weekdays of these planets.", goodDays("from the rising sign, "));
ask("u", "2.97", "any", "fortune", "- The coming week brings something unwelcome, on the weekdays of these planets.", badDays("from the rising sign, "));
ask("a", "2.98", "any", "travel", "- The signs met on the road here were bad ones.", (k) => { const g = [1, 4, 7, 10].flatMap((n) => hardIn(k, n)).filter((x) => k.able(x)); return say(g.length && !(softIn(k, 7).length), `${puts(k, g)}, strong`, ...g); });
ask("a", "2.98", "any", "travel", "+ The signs met on the road here were good ones.", (k) => { const g = [1, 4, 7, 10].flatMap((n) => softIn(k, n)).filter((x) => k.able(x)); return say(g.length && !(hardIn(k, 7).length), `${puts(k, g)}, strong`, ...g); });
for (const [who, at, met] of [["Su/Ma", "2.99", "a four-footed beast"], ["Me/Sa", "2.99", "birds"], ["Mo", "2.99", "a snake or another creeping thing"], ["Ra", "2.99", "a spider or another eight-legged creature"], ["Mo/Ve", "2.100", "a woman"], ["Me", "2.100", "a learned person"], ["Ju", "2.100", "a holy man"], ["Ma", "2.100", "someone armed"], ["Su", "2.100", "a leading man"]])
  ask("a", at, "any", "travel", `~ On the road the asker met ${met}.`, `${who} in angle`);

// ---------------------------------------------------------------- past, present and future (6.24, 16.8-10, 8.42, 8.57)
for (const [a, b, when] of [[1, 4, "the present"], [5, 8, "the future"], [9, 12, "the past"]] as [number, number, string][])
  ask("s", "6.24", "any", "fortune", `~ What is asked about belongs to ${when}.`, (k, q) => { const m = matter(k, q), h = k.h(m.l); return say(h >= a && h <= b, `${GIVER(k, q)}; ${k.put(m.l)}`, m.l); });
/** Planets between the middle of the fourth house and the middle of the tenth, and the rest. They speak of what is to come when Libra to Pisces rises, of what is gone when Aries to Virgo does. */
const half = (k: Kit, g: Graha) => { const d = norm360(k.lon(g) - k.sign("As") * 30), low = d >= 105 && d < 285; return low === k.sign("As") >= 6 ? "future" : "past"; };
for (const [time, good_, bad_] of [["future", "+ Good fortune lies ahead.", "- Trouble lies ahead."], ["past", "+ Good fortune has already been had.", "- The trouble is already behind."]] as const) {
  const count = (k: Kit) => { const g = GRAHAS.filter((x) => half(k, x) === time); return [g.filter((x) => k.soft(x)), g.filter((x) => k.hard(x))]; }, words = (k: Kit, g: Graha[]) => `${k.signName(k.sign("As"))} is the sign counted from, and ${k.names(g)} ${g.length > 1 ? "stand" : "stands"} in the half that speaks of the ${time}`;
  ask("s", time === "future" ? "16.8" : "16.9", "any", "fortune", good_, (k) => { const [s, h] = count(k); return say(s.length > h.length, words(k, s), ...s); });
  ask("s", time === "future" ? "16.8" : "16.9", "any", "fortune", bad_, (k) => { const [s, h] = count(k); return say(h.length > s.length + 2, words(k, h), ...h); });
}
const inNinth = (k: Kit, x: Graha | "As", soft: boolean): Found => { const s = k.nav(x), g = k.inSign(s).filter((y) => y !== x && k.soft(y) === soft); return say(g.length && !k.inSign(s).some((y) => y !== x && k.soft(y) !== soft), `${x === "As" ? "the ascendant" : "the Moon"} is in the ninth-part of ${k.signName(s)}, where ${k.names(g)} ${g.length > 1 ? "stand" : "stands"}`, ...g); };
ask("u", "8.42", "any", "fortune", "+ The time gone by was good.", (k) => inNinth(k, "As", true));
ask("u", "8.42", "any", "fortune", "- The time gone by was bad.", (k) => inNinth(k, "As", false));
ask("u", "8.57", "any", "fortune", "+ The time to come is good.", (k) => inNinth(k, "Mo", true));
ask("u", "8.57", "any", "fortune", "- The time to come is unhappy.", (k) => inNinth(k, "Mo", false));
const inMoons = (g: Graha) => (k: Kit): Found => say(g !== "Mo" && k.sign(g) === k.nav("Mo"), `the Moon is in the ${th(ninth(k, "Mo"))} ninth-part of her sign, that of ${k.signName(k.nav("Mo"))}, where ${k.name(g)} stands; it comes within ${some(ninth(k, "Mo"), "month")}`, "Mo", g);
ask("u", "8.58", "child any", "children", "+ A child is given.", inMoons("Ju"), "not Ju fallen");
ask("u", "8.58", "any", "rivals", "- A quarrel with a learned or holy person.", inMoons("Ju"), "Ju fallen");
ask("u", "8.58", "any", "gains", "+ Clothes come, and joy.", inMoons("Ve"));
ask("u", "8.58", "contest any", "rivals", "+ The dispute is won.", inMoons("Me"), "Me lone hard");
ask("u", "8.62", "contest any", "rivals", "- The dispute is lost.", inMoons("Me"), "Me with hard");
ask("u", "8.59", "any", "gains", "+ Things that please the heart come.", (k) => say(k.vargottama("Mo") && k.light > 0.9, `the full Moon stands in the sign of her own ninth-part, ${k.signName(k.sign("Mo"))}`, "Mo"));
ask("u", "8.62", "any", "mind", "- The mind is troubled.", (k) => say(k.vargottama("Mo") && k.light < 0.3, `the thin Moon stands in the sign of her own ninth-part, ${k.signName(k.sign("Mo"))}`, "Mo"));
ask("u", "8.59", "any", "work", "- The ruler is displeased, and heaven too.", inMoons("Su"));
ask("u", "8.60", "home contest any", "rivals home", "- A needless quarrel, and a dispute over land.", inMoons("Ma"));
ask("u", "8.60", "home any", "work", "loss- Crops, servants and cattle come to harm.", inMoons("Sa"));
ask("u", "8.61", "health any", "health", "illness- Illness of the head; fear of poison and snakes.", inMoons("Ra"));
ask("u", "8.63", "any", "fortune", "~ What the Moon's ninth-part tells comes within as many months as the ninth-parts she has passed in her sign.", (k) => say(k.inSign(k.nav("Mo")).some((g) => g !== "Mo"), `the Moon is in the ${th(ninth(k, "Mo"))} ninth-part of ${k.signName(k.sign("Mo"))}: ${some(ninth(k, "Mo"), "month")}`, "Mo"));

// ---------------------------------------------------------------- the touched sign and its lord (6.40, chapter 8, 16.2-6)
ask("a", "6.40", "any", "fortune", "+ Those who stand round the touched sign give good.", (k) => { const g = SEVEN.filter((x) => k.soft(x) && [1, 2, 4, 5, 7, 9, 10].includes(k.h(x)) && !k.combust(x) && !k.fallen(x)); return say(g.length > 1 && !GRAHAS.some((x) => k.hard(x) && [1, 2, 4, 7].includes(k.h(x))), puts(k, g), ...g); });
ask("a", "6.40", "any", "fortune", "- Those who stand round the touched sign give trouble.", (k) => { const g = GRAHAS.filter((x) => k.hard(x) && [1, 2, 4, 5, 7, 9, 10].includes(k.h(x))), s = SEVEN.some((x) => k.soft(x) && [1, 2, 4, 7].includes(k.h(x))); return say(g.length > 2 && !s, puts(k, g), ...g); });
ask("a", "6.40", "any", "fortune", "+ The lords of the ninth and the eleventh from the touched sign both give good.", "L9 L11 able");
const limb = (frame: Frame, name: string) => ask(frame, "8.3", "health", "health", "illness- Illness or a wound in the part of the body that this sign rules.", (k) => { const s = k.sign("As"), g = k.inSign(s).filter((x) => k.hard(x)); return say(g.length, `the ${name} sign, ${k.signName(s)}, holds ${k.names(g)}; it rules the ${LIMBS[s]}`, ...g); });
limb("a", "touched"); limb("u", "rising");
const four = (k: Kit, q: Question): Graha[] => [...new Set<Graha>([k.lord(1), LORDS[q.arudha!], "Su", "Mo"])];
ask("u", "8.4", "any", "fortune", "+ The asker is in full good fortune, with wealth and children.", (k, q) => q.arudha !== null && say(four(k, q).every((g) => k.able(g) || k.navExalted(g)), `strong are ${puts(k, four(k, q))}`, ...four(k, q)));
ask("u", "8.5", "any", "fortune", "loss- The asker is in want: his fortune is empty and troubles press him.", (k, q) => q.arudha !== null && say(four(k, q).every((g) => k.unable(g) || k.navFallen(g)), `weak are ${puts(k, four(k, q))}`, ...four(k, q)));
ask("a", "8.6", "any", "fortune", "- Trouble from every side falls on him.", "L1 weak; L8 able");
ask("a", "8.6", "any", "fortune", "+ All good fortune comes.", "L1 L9 able", (k) => { const g = [6, 8, 12].map((n) => k.lord(n)).filter((x) => k.unable(x)); return say(g.length > 1, puts(k, g), ...g); });
/** 8.8-13: the strongest of the lords of the rising, the touched and the umbrella sign tells the asker's state by where it stands. */
const STATES: [string, string, (k: Kit, g: Graha) => boolean, string][] = [
  ["a king", "+ He is as a king: many follow and serve him.", (k, g) => k.exalted(g), "exalted"], ["young", "~ He is as one in the prime of youth, given to love and pleasure.", (k, g) => !k.exalted(g) && k.root(g), "in its root sign"],
  ["a pupil", "+ He is as a pupil at his lessons: keen to learn and full of trust.", (k, g) => k.own(g) && !k.root(g) && !k.exalted(g), "at home"], ["a child", "~ He is as a child: play takes him up.", (k, g) => !k.strong(g) && k.befriended(g), "in a friend's sign"],
  ["an infant", "~ He is as an infant: he can do little, and can hardly say what he needs.", (k, g) => !k.strong(g) && !k.fallen(g) && k.dignity(g) === "neutral", "in a neutral sign"],
  ["old", "- He is as one grown old: he cannot do the work.", (k, g) => !k.strong(g) && !k.fallen(g) && k.inFoeSign(g), "in a foe's sign"], ["gone", "- He is as one in a faint: nothing stirs.", (k, g) => k.fallen(g), "in its fall"]];
for (const [, text, is, where] of STATES) ask("u", "8.13", "any", "self", text, (k, q) => { if (q.arudha === null) return null; const g = k.strongest([k.lord(1), LORDS[q.arudha], LORDS[chatra(q.arudha, k.sign("As"), k.sign("Su"))]]); return say(is(k, g), `${k.name(g)}, the strongest of the lords of the rising, the touched and the umbrella sign, is ${where}`, g); });
const dayLord = (k: Kit): Graha | null => (k.more.weekday === undefined ? null : SEVEN[k.more.weekday]);
ask("a", "8.14", "health any", "health longevity", "+ Good health and a long life.", (k) => { const g = dayLord(k); return g && say(k.sign("As") === EXALT[g][0] || k.exalted(g) || k.navExalted(g), `the day is ruled by ${k.name(g)}, exalted in ${k.signName(EXALT[g][0])}; the touched sign is ${k.signName(k.sign("As"))}`, g); });
ask("a", "8.14", "health", "longevity", "death- Life is in danger.", (k) => { const g = dayLord(k); return g && say(k.sign("As") === (EXALT[g][0] + 6) % 12 || k.fallen(g) || k.navFallen(g), `the day is ruled by ${k.name(g)}, whose fall is in ${k.signName(EXALT[g][0] + 6)}; the touched sign is ${k.signName(k.sign("As"))}`, g); });
for (const [at, signs, text] of [["8.15", "Le", "Illness of the belly and the eyes, lack of appetite, and heat."], ["8.15", "Cn", "Illness of the breast, tongue and face, lack of taste, and illness from water."], ["8.16", "Ar Sc", "Illness of the head and eyes, fever, wounds and itch."],
  ["8.16", "Ge Vi", "Breathing trouble, and illness of the nose and skin."], ["8.17", "Sg Pi", "A wandering mind, and illness of the ears."], ["8.17", "Ta Li", "Illness of the private parts, no appetite, and illness from water."], ["8.18", "Cp Aq", "A wandering mind, weak limbs, poor digestion, and trouble in walking."]])
  ask("a", at, "health", "health", `illness- ${text}`, (k) => { const s = k.sign("As"), g = k.inSign(s).filter((x) => k.hard(x)); return say(g.length && signs.split(" ").includes(SIGN[s]), `the touched sign is ${k.signName(s)}, and it holds ${k.names(g)}`, ...g); });
ask("a", "8.18", "health", "health", "illness- Itch and sores.", (k) => say(k.sign("Ra") === k.sign("As"), `the touched sign, ${k.signName(k.sign("As"))}, holds Rahu`, "Ra"));
const gulikaHits = (k: Kit, q: Question) => (k.more.gulika === undefined ? [] : ([["the touched sign", q.arudha], ["the rising sign", k.sign("As")], ["the rising ninth-part", k.nav("As")]] as [string, number | null][]).filter(([, s]) => s === k.more.gulika).map(([t]) => t));
ask("u", "8.20", "health", "health", "illness- Illness is upon him.", (k, q) => { const h = gulikaHits(k, q); return say(h.length === 1, `Gulika is in ${k.signName(k.more.gulika ?? 0)}, ${h[0]}`); });
ask("u", "8.20", "health", "longevity", "death- Life is in danger.", (k, q) => { const h = gulikaHits(k, q); return say(h.length > 1, `Gulika is in ${k.signName(k.more.gulika ?? 0)}, which is ${h.join(" and ")}`); });
const knot = (k: Kit) => { const s = k.sign("As"); return (s % 4 === 3 && ninth(k, "As") === 9) || (s % 4 === 0 && ninth(k, "As") === 1); };
ask("u", "8.22", "health", "longevity", "death- Life is in danger.", (k) => say(knot(k) && hards(k, "As").length, `the ascendant is at the knot where a water sign meets a fire sign, touched by ${k.names(hards(k, "As"))}`, ...hards(k, "As")));
const touchedSeen = (signs: string) => (k: Kit): Found => { const s = k.sign("As"), g = k.seenBy(s).filter((x) => k.hard(x)); return say(signs.split(" ").includes(SIGN[s]) && g.length, `the touched sign is ${k.signName(s)}, seen by ${k.names(g)}`, ...g); };
ask("a", "8.23", "health any", "health", "illness- The asker is lame, or his legs are weak.", touchedSeen("Pi"));
ask("a", "8.23", "health any", "health", "illness- A fall into a well or other water.", touchedSeen("Sc Cn"));
/** 8.24-25: the touched sign is the east, and a strong planet in an angle shows its tree on that side. The Sanskrit names seven trees for the seven planets; the English edition shifts four of them. */
const TREE: [Graha, string][] = [["Su", "Hill trees"], ["Mo", "Plantains"], ["Ma", "Thorn trees"], ["Me", "Bamboos"], ["Ju", "Areca palms"], ["Ve", "Coconut palms"], ["Sa", "Palmyra palms"]];
for (const [g, tree] of TREE) ask("a", "8.25", "home", "home", `~ ${tree} stand near the place.`, `${g} able`, (k) => say(k.kendra(g), `${k.put(g)}: on the ${["east", "south", "west", "north"][(k.h(g) - 1) / 3]} side`, g));
const faces = (f: number, which: string) => (k: Kit): Found => say(face(k, k.sign("As")) === f, `the ${which} sign, ${k.signName(k.sign("As"))}, ${FACE[f]}: the Sun is in ${k.signName(k.sign("Su"))}`, "Su");
ask("a", "8.26", "any", "fortune", "+ The asker rises and prospers.", faces(0, "touched"));
ask("a", "8.26", "any", "fortune", "- The asker's fortune wastes away.", faces(1, "touched"));
ask("u", "8.27", "any", "fortune", "+ What is asked for succeeds.", faces(0, "rising"));
ask("u", "8.27", "any", "fortune", "- What is asked for bears no fruit.", (k) => face(k, k.sign("As")) === 0 ? null : faces(face(k, k.sign("As")), "rising")(k), (k) => say(!softs(k, "As").length, "no gentle planet joins or looks at the rising sign"));
ask("u", "8.27", "any", "fortune", "+ Though the rising sign does not look up, gentle planets make it bear fruit.", (k) => face(k, k.sign("As")) === 0 ? null : faces(face(k, k.sign("As")), "rising")(k), "As touch soft", "As untouch hard");
const bothFace = (f: number) => (k: Kit, q: Question): Found => q.arudha !== null && say(face(k, k.sign("As")) === f && face(k, q.arudha) === f, `both the rising sign, ${k.signName(k.sign("As"))}, and the touched sign, ${k.signName(q.arudha)}, ${f ? "look down" : "look up"}`, "Su");
ask("u", "8.28", "traveller work money any", "fortune", "+ Birth goes well, the one who left does well, and work begun brings wealth, courage, fame and place.", bothFace(0));
ask("u", "8.28", "money home any", "fortune", "loss- Wealth goes, even his own people leave him, and he may fall from what he rides.", bothFace(1));
ask("a", "8.29", "home any", "home", "+ He stays in a fine place, such as a palace or a temple.", "L1 host soft");
ask("a", "8.29", "home any", "home", "- He stays in a rough or foreign place.", "L1 host hard");
ask("a", "8.29", "home any", "home", "+ There he keeps good company.", (k) => { const l = k.lord(1), g = softs(k, l); return say(g.length && !hards(k, l).length, `${k.name(l)}, lord of the touched sign, is joined or seen by ${k.names(g)}`, l, ...g); });
ask("a", "8.29", "home any", "home", "- There he keeps bad company.", (k) => { const l = k.lord(1), g = hards(k, l); return say(g.length && !softs(k, l).length, `${k.name(l)}, lord of the touched sign, is joined or seen by ${k.names(g)}`, l, ...g); });
const GENTLE: Graha[] = ["Ju", "Ve", "Me"], PARTS = [1, 2, 3, 7, 9, 12, 30];
const parts = (k: Kit, who: Graha[], text: string, least: number): Found => { const n = PARTS.filter((v) => who.includes(LORDS[k.varga(v, "As")])).length; return say(n >= least, `${n} of the seven divisions of the ascendant belong to ${text}`); };
const kindly = (k: Kit): Graha[] => (k.light > 0.5 ? [...GENTLE, "Mo"] : GENTLE);
ask("u", "8.30", "any", "fortune travel", "+ The wish is granted, and a new place is gained.", (k) => parts(k, kindly(k), "gentle planets", 5) || null, "As with soft");
for (const [signs, who, kind] of [[HUMAN, "the people about him", "two-footed"], [FOOTED, "his cattle and animals", "four-footed"]] as [number[], string, string][]) {
  ask("u", "8.31", "any", "home", `loss- Harm comes to ${who}.`, (k) => say(signs.includes(k.sign("As")) && hardIn(k, 1).length, `${k.signName(k.sign("As"))} rises, a ${kind} sign, and holds ${k.names(hardIn(k, 1))}`, ...hardIn(k, 1)));
  ask("u", "8.31", "any", "home", `+ Increase for ${who}.`, (k) => say(signs.includes(k.sign("As")) && softIn(k, 1).length, `${k.signName(k.sign("As"))} rises, a ${kind} sign, and holds ${k.names(softIn(k, 1))}`, ...softIn(k, 1)));
}
ask("u", "8.40", "health any", "fortune", "death- Life, health and money are in danger.", (k) => parts(k, k.light > 0.5 ? FIERCE : [...FIERCE, "Mo"], "the Sun, Mars, Saturn or the waning Moon", 5));
ask("u", "8.40", "studies any", "mind", "+ Wit and skill grow.", (k) => parts(k, ["Me"], "Mercury", 3));
ask("u", "8.40", "any", "fortune", "+ Long life, health, money, a child, and the wish granted.", (k) => parts(k, k.light > 0.9 ? ["Mo", "Ve", "Ju"] : ["Ve", "Ju"], "Jupiter, Venus or the full Moon", 4));
for (const [m, far, moves] of [[0, "+ The asker is far from his home, or has gone out from it.", "~ He is on the move."], [1, "~ The asker is near his home.", "~ He is settled where he is."], [2, "~ The asker is neither far from home nor near it.", "~ He moves for a time and stays for a time."]] as [number, string, string][]) {
  ask("a", "16.2", "traveller abroad any", "travel home", far.replace("+ ", "~ "), (k) => say(k.sign("As") % 3 === m, `the touched sign is ${k.signName(k.sign("As"))}, a ${["movable", "fixed", "dual"][m]} sign`));
  ask("a", "16.4", "traveller abroad", "travel home", moves, (k) => { const l = k.lord(1); return say(k.nav(l) % 3 === m && k.sign(l) % 3 === m, `${k.name(l)}, lord of the touched sign, is in a ${["movable", "fixed", "dual"][m]} sign and ninth-part`, l); });
}
const WAY: Record<Graha, string> = { Su: "east", Ve: "south-east", Ma: "south", Ra: "south-west", Sa: "west", Mo: "north-west", Me: "north", Ju: "north-east", Ke: "" };
for (const g of SEVEN) ask("u", "16.5", "any work contest lost abroad", "work rivals", `+ What he undertakes succeeds to the ${WAY[g]}, and there he beats his foes.`, (k) => say(k.lord(1) === g, `${k.signName(k.sign("As"))} rises, and ${k.name(g)}, its lord, holds the ${WAY[g]}`, g));

// ---------------------------------------------------------------- what each planet gives and takes (14.90-97), in a question and in its periods
const GIVES: Record<Graha, [string, string, string]> = {
  Su: ["14.90", "- The ruler, the father and Shiva are displeased, and courage fails. || illness- Illness of the heart, belly, eyes, bones and bile. || loss- Copper is lost; harm by fire and four-footed beasts.", "+ An even temper, and the favour of Shiva, the father and the ruler; gain by travel, copper, gold, wool, grass and medicine."],
  Mo: ["14.91", "- The queen, the mother and Durga are displeased; a feud with his own stronger people. || illness- Illness from phlegm, wind and blood; the mother is ill. || loss- Crops, money and fame are lost.", "+ The favour of the queen, the mother and Durga; gain by sesame, sugar, cloth, ghee, pearls and water; crops, money and fame grow."],
  Ma: ["14.92", "- Brothers turn hostile, and Skanda and the commander are displeased. || illness- Fever, illness of the eyes and blood, and cuts by weapons. || loss- Land and gold are lost; fire, thieves and foes do harm.", "+ Land, gold and arms; the commander's favour; gain from brothers, from the ruler and from the fall of foes."],
  Me: ["14.93", "- Vishnu and the prince are displeased; harsh words are heard. || loss- Thieves take what he has.", "+ Horses, gold, land and friends; money from the learned, from envoy's work, craft, writing and counting; praise, good works and Vishnu's favour."],
  Ju: ["14.94", "- The gods and holy men are displeased; a feud with the lawless. || illness- Illness of the ear; a child is ill.", "+ Wisdom grows; money from rites, study and rulers; gold, cloth and horses; the favour of the gods and the good."],
  Ve: ["14.95", "- Sorrow from love; a feud with the ruler's officers. || illness-[marriage health] The wife or other women of the house are ill. || loss- Clothes, silver, cattle and fortune are lost.", "+ Silver, fine clothes, ornaments, gems, a hoard, marriage, money, song, cattle and rich food."],
  Sa: ["14.96", "- Sloth, toil and envy; he is scolded by wife, children and servants. || illness- Illness from wind and phlegm, and harm to a limb. || loss- Mishaps through ignorance, anger or theft.", "+ Sorrow ends; servants, iron, grain and buffaloes come, and the headship of a town."],
  Ra: ["14.97", "- It troubles as Saturn does, with sloth, toil and envy, and as the lord of its sign does. || illness- Illness from wind and phlegm.", "+ It gives as Saturn does, servants, iron and grain, and as the lord of its sign does."],
  Ke: ["14.97", "- It troubles as Mars does, with the enmity of brothers, and as the lord of its sign does. || illness- Fever, and cuts by weapons.", "+ It gives as Mars does, land, gold and arms, and as the lord of its sign does."],
};
const placed = (g: Graha, is: (k: Kit, g: Graha) => boolean, word: string) => (k: Kit): Found => say(is(k, g), `${k.put(g)}, is ${word}${k.able(g) ? " and strong" : k.unable(g) ? " and weak" : ""}`, g);
for (const g of GRAHAS) { const [at, bad, fine] = GIVES[g]; ask("s", at, "any", "fortune", bad, placed(g, ill, "ill placed")); ask("s", at, "any", "fortune", fine, placed(g, well, "well placed")); }
ask("s", "14.99", "any", "fortune", "loss- Flaws alone are met: loss of place and money, a ruler's anger, theft, dishonour, and harm to his own people.", (k) => { const g = GRAHAS.filter((x) => ill(k, x)); return say(g.length > 4 && !GRAHAS.some((x) => well(k, x) && k.strong(x)), `ill placed are ${puts(k, g)}`, ...g); });
ask("s", "14.100", "any", "fortune", "+ Merits outweigh flaws: health, the ruler's honour, money, friends, success, a glad mind, rank, fame and children.", (k) => { const g = GRAHAS.filter((x) => well(k, x)), b = GRAHAS.filter((x) => ill(k, x)); return say(g.length > 4 && b.length < 2, `well placed are ${puts(k, g)}`, ...g); });
for (const [n, by] of [[5, "thought"], [2, "word"], [10, "deed"]] as [number, string][]) ask("s", "14.104", "any", "character", `conduct- What he meets comes of past wrong in ${by}.`, (k) => { const g = hardIn(k, n); return say(g.length && [2, 5, 10].every((x) => x === n || !hardIn(k, x).length), `of the second, fifth and tenth, only house ${n} holds hard planets: ${puts(k, g)}`, ...g); });
ask("s", "14.104", "any", "character", "conduct- What he meets comes of past wrong in thought, word and deed alike.", (k) => { const g = [2, 5, 10].flatMap((n) => hardIn(k, n)); return say([2, 5, 10].every((n) => hardIn(k, n).length), puts(k, g), ...g); });
const mixedDeed = (hard: number[], soft: number[]) => (k: Kit): Found => { const g = [...hard.flatMap((n) => hardIn(k, n)), ...soft.flatMap((n) => softIn(k, n))]; return say(hard.every((n) => hardIn(k, n).length && !softIn(k, n).length) && soft.every((n) => softIn(k, n).length && !hardIn(k, n).length), puts(k, g), ...g); };
ask("s", "14.104", "any", "character", "conduct- A good work was done, but grudgingly and with hard words.", mixedDeed([2, 5], [10]));
ask("s", "14.105", "any child", "character", "conduct- A good work was done without faith; a child is the cost.", mixedDeed([5], [2, 10]));
ask("s", "14.105", "any money", "character", "conduct- The fault was in his words; money is the cost.", mixedDeed([2], [5, 10]));

// ---------------------------------------------------------------- the twelve houses (14.34-64)
const HOUSES: [number, string, string, string, string, string][] = [
  [1, "14.51", "any health", "self", "- Defeat, sorrow and no ease. || illness- Pain in the head. || loss- Loss of name, place and money.", "+ Ease, victory, health, money, fame and rank."],
  [2, "14.52", "money lost", "wealth family", "conduct- He speaks harshly. || illness- Trouble of the mouth or the right eye; someone of the family is ill. || loss- Inherited or stored wealth goes, and vessels are lost.", "+ Old wealth grows, vessels come, and the family is glad."],
  [3, "14.53", "effort", "siblings", "- Helpers fall away, thoughts turn bad, and courage fails. || illness- A brother is ill; pain in the chest, neck or right ear.", "+ Brothers and helpers thrive; health, good sense and courage."],
  [4, "14.54", "home studies", "home mother", "- No comfort of bed or seat, and the water is bad. || illness- Pain in the heart. || loss- Harm to mother, uncle, friends, cattle, house, land or vehicle.", "+ A vehicle, a house, cattle, bed and seats, and ease."],
  [5, "14.55", "child studies", "children mind", "- Past merit runs out; the mind is dull and quick to anger. || illness-[children health] A child is ill, and so are those who advise him.", "+ A child is gained or does well; good sense, a glad mind and merit."],
  [6, "14.56", "contest loan health", "rivals health", "- Thieves and foes trouble him, and work is hindered. || illness- A wound on the limb of that sign, trouble of navel or hip, or an illness of that planet's humour.", "+ No wounds; illness ends, and no new illness comes."],
  [7, "14.57", "marriage partner traveller", "marriage travel", "- The journey is hindered. || illness- Urinary trouble. || death-[marriage] The partner is ill, goes away or dies. || loss- Fire breaks out at the wife's house.", "+ Marriage, and its joys; what was lost is found, and friends come back from abroad."],
  [8, "14.59", "health", "longevity", "- Work is blocked; he quarrels with everyone and is blamed. || illness- Hidden illness, no appetite; servants are ill. || loss- Thieves, rulers or foes take his goods. || death- Death is to be feared.", "+ No illness, a long life and a firm mind; a house or rest-house is gained."],
  [9, "14.61", "luck", "fortune father", "- Luck, merit and heaven's favour wane, and the heart hardens. || illness- Father, teachers or grandchildren are ill.", "+ The favour of father, teachers and heaven; luck, duty and mercy grow, and grandchildren bring joy."],
  [10, "14.62", "work", "work fame", "- Work is blocked. || illness- Trouble of the knees. || loss- A bad name; servants and support are lost, and he lives away from home.", "+ Work succeeds; roads, halls and temples are built; servants, fame and command."],
  [11, "14.63", "gain any", "gains", "+ Copper and other goods of that planet are gained. || illness- Children or an elder brother are ill; pain in the shins or the left ear.", "+ Grief ends, wishes are met, and the goods of that planet come."],
  [12, "14.64", "abroad money", "fortune", "illness- Pain in the feet or the left eye. || conduct- Wrong deeds grow. || loss- Money is badly spent; place is lost, and he falls.", "+ He spends on gifts; no new wrong is done, and the old is ended."],
];
/** Hard planets that hurt a house: not its own lord (14.25-26), nor the lord of the ninth (14.34). */
const hurts = (k: Kit, n: number) => hardIn(k, n).filter((g) => g !== k.lord(n) && g !== k.lord(9));
for (const [n, at, about, topics, hard, soft] of HOUSES) {
  ask("s", at, about, topics, hard, (k) => say(hurts(k, n).length, puts(k, hurts(k, n)), ...hurts(k, n)));
  ask("s", n === 8 ? "14.60" : at, about, topics, soft, (k) => say(softIn(k, n).length, puts(k, softIn(k, n)), ...softIn(k, n)));
}
ask("s", "14.55", "child", "children", "death- A child's life is in danger.", (k) => { const g = hurts(k, 5).filter((x) => k.unable(x)); return say(g.length, `${puts(k, g)}, without strength`, ...g); });
ask("s", "14.58", "home marriage", "home", "+ A new house is built.", (k) => { const g = softIn(k, 7).filter((x) => k.able(x)); return say(g.length, `${puts(k, g)}, strong`, ...g); });
ask("s", "14.36", "child", "children", "loss- Children are lost.", (k) => { const g = hardIn(k, 5).filter((x) => k.unable(x) && x !== k.lord(5)); return say(g.length && !softs(k, k.at(5)).length, `${puts(k, g)}, without strength, and no gentle planet helps the house`, ...g); });
ask("s", "14.36", "child", "children", "+ A child is gained.", (k) => { const g = softIn(k, 5).filter((x) => k.able(x) && x !== k.lord(8)); return say(g.length, `${puts(k, g)}, strong`, ...g); });
const TURNS: [Graha, string, string, string, string][] = [["Su", "work", "work father", "+ The father thrives, and his own power is great.", "- The father has little strength, and his own power is small."], ["Mo", "any", "mother mind", "+ The mother and the mind are well.", "- The mother and the mind are low."],
  ["Ma", "effort home", "siblings home", "+ Brothers, land and courage in plenty.", "- Brothers, land and courage are scant."], ["Me", "studies", "learning", "+ Speech and knowledge in plenty.", "- Speech and knowledge are scant."], ["Ju", "child", "children mind", "+ Children, wisdom and bodily ease in plenty.", "- Children, wisdom and bodily ease are scant."],
  ["Ve", "marriage", "marriage", "+ Marriage, comforts and vehicles in plenty.", "- Marriage, comforts and vehicles are scant."], ["Sa", "health any", "health", "+ Sorrow and toil are light.", "illness- Illness and sorrow in plenty."]];
for (const [g, about, topics, strong, weak] of TURNS) { ask("s", "14.32", about, topics, strong, `${g} strong`); ask("s", "14.32", about, topics, weak, `${g} weak`); }
ask("s", "14.25", "any", "fortune", "+ What is asked about grows.", (k, q) => { const m = matter(k, q), g = near(k, m.s, (x) => x === m.l || k.soft(x)); return say(g.length && !hards(k, m.s).some((x) => x !== m.l), `${m.is}, joined or seen by ${k.names(g)} and by no hard planet`, ...g); });
ask("s", "14.25", "any", "fortune", "loss- What is asked about wastes away.", (k, q) => { const m = matter(k, q), g = hards(k, m.s).filter((x) => x !== m.l); return say(g.length && !near(k, m.s, (x) => x === m.l || k.soft(x)).length, `${m.is}, joined or seen by ${k.names(g)}, and by neither its lord nor a gentle planet`, ...g); });
ask("s", "14.26", "any", "fortune", "+ Good is told of what is asked about.", (k, q) => { const m = matter(k, q), g = k.touching(m.s).filter((x) => x === m.l || GENTLE.includes(x)); return say(g.length > 1, `${m.is}, joined or seen by ${k.names(g)}`, ...g); });
ask("s", "14.27", "any", "fortune", "+ What is asked about has gentle planets set round it, and does well.", (k, q) => { const m = matter(k, q), g = (h: number) => softIn(k, h, m.s), ring = [2, 7, 12].every((h) => g(h).length) ? [2, 7, 12] : g(4).length && g(10).length ? [4, 10] : null; return ring && say(true, `${m.is}; counted from there, ${ring.map((h) => `${k.names(g(h))} in the ${th(h)}`).join(", ")}`, ...ring.flatMap(g)); });
ask("s", "14.29", "any", "fortune", "loss- What is asked about is spoilt, or comes marred and bears no fruit.", (k, q) => { const m = matter(k, q), bad = [6, 8, 12].map((n) => k.lord(n)).filter((g) => g !== m.l), a = bad.filter((g) => k.touch(g, m.s)), b = bad.filter((g) => k.touch(g, m.l)), c = k.dusthana(m.l); return say(+!!a.length + +!!b.length + +c > 1, [m.is, a.length ? `it is joined or seen by ${k.names([...new Set(a)])}, lord of the sixth, eighth or twelfth` : "", b.length ? `its lord ${k.name(m.l)} is joined or seen by ${k.names([...new Set(b)])}, lord of the sixth, eighth or twelfth` : "", c ? `its lord is ill placed: ${k.put(m.l)}` : ""].filter(Boolean).join("; "), m.l, ...a, ...b); });
/** 14.30: the house, its lord or its significator weak, hemmed in, with hard planets and without gentle ones, or hard planets in 4, 8, 12 or 5, 9 from it. */
function ruin(k: Kit, n: number, both: Graha[]): string[] {
  const s = k.at(n), l = k.lord(n), foul = (x: Graha | number) => hards(k, x).some((g) => g !== l) && !softs(k, x).length, from = (...h: number[]) => h.every((x) => hardIn(k, x, s).length), out: string[] = [];
  for (const g of both) { if (k.unable(g)) out.push(`${k.name(g)} is without strength`); if (k.hemmed(g)) out.push(`${k.name(g)} is hemmed in`); if (foul(g)) out.push(`${k.name(g)} is with or seen by hard planets alone`); }
  if (k.hemmed(s)) out.push("the house is hemmed in"); if (foul(s)) out.push("hard planets alone touch the house"); if (from(4, 8, 12)) out.push("hard planets are in the 4th, 8th and 12th from it"); if (from(5, 9)) out.push("hard planets are in the 5th and 9th from it");
  return out;
}
ask("s", "14.30", "any", "fortune", "loss- What is asked about is lost.", (k, q) => { const m = matter(k, q), r = ruin(k, m.n, m.both); return say(r.length > 2, `${m.is}; ${r.join("; ")}`, ...m.both); });
ask("s", "14.34", "any", "fortune", "+ Hard as it is, the lord of the ninth does no harm to what is asked about.", (k, q) => { const m = matter(k, q), g = k.lord(9); return say(k.hard(g) && k.touch(g, m.s), `${m.is}, joined or seen by ${k.name(g)}, lord of the ninth`, g); });
const NINTHS: [string, (k: Kit, g: Graha) => boolean, string][] = [["+ The good it gives comes in full.", (k, g) => k.vargottama(g), "its own sign again"], ["~ The good it gives is middling.", (k, g) => !k.vargottama(g) && (k.navOwn(g) || k.friend(g, LORDS[k.nav(g)]) > 0), "its own or a friend's ninth-part"], ["- The good it gives is small.", (k, g) => !k.vargottama(g) && !k.navOwn(g) && k.friend(g, LORDS[k.nav(g)]) < 0, "a foe's ninth-part"]];
for (const [text, is, where] of NINTHS) ask("s", "14.38", "any", "fortune", text, (k, q) => { const m = matter(k, q); return say(!k.dusthana(m.l) && is(k, m.l), `${GIVER(k, q)}; it is well placed, in ${where}`, m.l); });
const firm = (k: Kit, g: Graha[]) => g.every((x) => k.able(x)), frail = (k: Kit, g: Graha[]) => g.every((x) => k.unable(x)), sunk = (k: Kit, g: Graha[]) => g.every((x) => k.dusthana(x));
const standing = (is: (k: Kit, g: Graha[]) => boolean) => (k: Kit, q: Question): Found => { const m = matter(k, q); return say(is(k, m.both), `${m.is}; ${puts(k, m.both)}`, ...m.both); };
ask("s", "14.39", "any", "fortune", "+ What is asked about comes in full, and is enjoyed.", standing((k, g) => firm(k, g) && !g.some((x) => k.dusthana(x))));
ask("s", "14.39", "any", "fortune", "- What is asked about does not come.", standing((k, g) => frail(k, g) && sunk(k, g)));
ask("s", "14.40", "any", "fortune", "~ It is there, but the asker does not enjoy it.", standing((k, g) => firm(k, g) && sunk(k, g)));
ask("s", "14.40", "any", "fortune", "~ It is weak or flawed, but the asker enjoys it.", standing((k, g) => frail(k, g) && !g.some((x) => k.dusthana(x))));
ask("s", "14.41", "effort home studies child marriage", "fortune", "~ The answer is mixed.", standing((k, g) => g.length > 1 && g.some((x) => k.able(x)) && g.some((x) => k.unable(x))));
ask("s", "14.42", "any", "fortune", "+ It is whole in itself, and the asker has the use of it.", (k, q) => { const m = matter(k, q), h = k.h(m.l, m.s); return say(![6, 8, 12].includes(h) && !k.dusthana(m.l) && m.n !== 1, `${GIVER(k, q)}; it is in the ${th(h)} from there, and in house ${k.h(m.l)}`, m.l); });
ask("s", "14.42", "any", "fortune", "~ It is whole in itself, but the asker has no use of it.", (k, q) => { const m = matter(k, q), h = k.h(m.l, m.s); return say(![6, 8, 12].includes(h) && k.dusthana(m.l), `${GIVER(k, q)}; it is in the ${th(h)} from there, but in house ${k.h(m.l)}`, m.l); });
ask("s", "14.43", "any", "fortune", "+ What is asked about truly comes to him.", (k, q) => { const m = matter(k, q), a = k.lord(1); return say(m.l !== a && (k.bound(m.l, a) || (k.touch(a, m.s) && k.touch(m.l, "As"))), `${GIVER(k, q)}; it is tied to ${k.name(a)}, lord of the first`, m.l, a); });
ask("s", "14.44", "any", "fortune", "+ The best of signs: gentle planets hold the first, fifth and ninth houses.", (k) => { const g = [1, 5, 9].flatMap((n) => softIn(k, n)); return say(g.length > 1 && ![1, 5, 9].some((n) => hardIn(k, n).length), puts(k, g), ...g); });
ask("s", "14.44", "any", "fortune", "loss- The worst of signs: hard planets hold the first, fifth and ninth houses.", (k) => { const g = [1, 5, 9].flatMap((n) => hardIn(k, n)); return say(g.length > 2 && ![1, 5, 9].some((n) => softIn(k, n).length), puts(k, g), ...g); });
ask("s", "14.45", "health", "health", "illness- In a question of illness a hard planet in the sixth is bad.", "H6 with hard");
ask("s", "14.46", "contest loan", "rivals", "+ Foes come to an end.", "H6 with soft");

// ---------------------------------------------------------------- who and where: an absent person, kin, bonds (14.2, 14.106-121)
const first = (k: Kit) => { const g = k.in(1); return g.length ? k.strongest(g) : k.lord(1); };
const aged = (is: (k: Kit, g: Graha) => boolean) => (k: Kit): Found => { const g = first(k); return say(is(k, g), `${k.in(1).length ? `${k.name(g)} is in the rising sign` : `no planet rises; the lord of the rising sign is ${k.name(g)}`}${g === "Mo" ? `, on lunar day ${tithi(k)}` : ""}`, g); };
for (const [years, is] of [["a child under five", (k, g) => g === "Ma" || (g === "Mo" && tithi(k) <= 5)], ["a child under eight", (_, g) => g === "Me"], ["under sixteen", (_, g) => g === "Ve"], ["under thirty", (_, g) => g === "Ju"], ["about seventy", (k, g) => g === "Su" || (g === "Mo" && tithi(k) > 23)], ["over seventy", (_, g) => g === "Sa" || g === "Ra"]] as [string, (k: Kit, g: Graha) => boolean][])
  ask("u", "14.2", "traveller lost", "travel", `~ The person asked about is ${years}.`, aged(is));
const jailed = (k: Kit, from: Graha | "As") => { const g = [5, 7, 9].filter((n) => FIERCE.includes(LORDS[k.at(n, from)])).flatMap((n) => hardIn(k, n, from)).filter((x) => x !== from); return g; };
const AWAY = ["far away", "near by", "on the way"];
const KIN: [Graha, string, string, string][] = [["Su", "father", "father", "luck contest"], ["Mo", "mother", "mother", "home contest"], ["Ma", "brother", "siblings", "effort contest"], ["Ju", "child", "children", "child contest"]];
for (const [x, kin, on, about] of KIN) for (const [strong, why] of [[true, "some act the ruler disliked"], [false, "a debt"]] as [boolean, string][])
  ask("u", "14.106", about, on, `loss- The asker's ${kin} is held in prison, over ${why}.`, (k) => { const g = jailed(k, x), n = cap(k.name(x)); return say(g.length > 1 && k.able(x) === strong, `${k.names(g)} are in the 5th, 7th or 9th from ${n}, in signs of hard planets; ${n} is ${strong ? "strong" : "not strong"}, and the place is ${AWAY[k.mode(x)]}`, x, ...g); });
ask("u", "14.107", "contest", "rivals", "loss- The asker is held, or will be.", (k) => { const g = jailed(k, "As"); return say(g.length > 1, `${puts(k, g)}, in signs of hard planets; the place is ${AWAY[k.mode("As")]}`, ...g); });
ask("u", "14.109", "contest", "rivals", "loss- Prison, or bonds.", (k) => { const pair = [[2, 12], [5, 9]].find((p) => p.every((n) => hardIn(k, n).length)); return pair && say(true, pair.map((n) => puts(k, hardIn(k, n))).join("; "), ...pair.flatMap((n) => hardIn(k, n))); });
ask("u", "14.109", "contest", "rivals", "loss- Prison, or bonds.", (k) => { const g = FIERCE.filter((x) => k.sees(x, "As") && k.able(x)); return say([...SERPENT, "Cn2", "Sc2", "Cp1"].includes(third(k, "As")) && g.length, `the ${th(k.third("As"))} third of ${k.signName(k.sign("As"))} rises, a serpent's or a fetter's, seen by ${k.names(g)}`, ...g); });
for (const [n, why] of [[12, "debt, or a dancer"], [2, "the ruler's charge"], [5, "a child"], [9, "the father"]] as [number, string][]) ask("u", "14.110", "contest", "rivals", `loss- If he is held, the cause is ${why}.`, (k) => { const on = [2, 5, 9, 12].filter((x) => hardIn(k, x).length); return say(on.length > 1 && on.includes(n), puts(k, hardIn(k, n)), ...hardIn(k, n)); });
ask("u", "14.111", "contest", "rivals", "loss- Prison, or bonds.", (k) => say((LORDS[k.varga(3, "As")] === "Sa" || SERPENT.includes(third(k, "As"))) && k.sees("Mo", "As") && k.sees("Sa", "As"), `the ${th(k.third("As"))} third of ${k.signName(k.sign("As"))} rises, seen by the Moon and Saturn`, "Mo", "Sa"));
const saturnBinds = (k: Kit) => [4, 5, 7, 8, 9].includes(k.h("Sa")) && FIERCE.includes(k.host("Sa")) && k.seenBy("Sa").some((g) => k.hard(g));
ask("u", "14.112", "contest", "rivals", "loss- Saturn so placed brings bonds.", (k) => say(saturnBinds(k), `${k.put("Sa")}, in a hard planet's sign and seen by ${k.names(k.seenBy("Sa").filter((g) => k.hard(g)))}`, "Sa"));
for (const [m, t] of [[0, "+ Whoever is held is soon free."], [1, "- Whoever is held stays so for long."], [2, "~ Whoever is held is freed in a middling time."]] as [number, string][]) ask("u", "14.113", "contest", "rivals", t, (k) => say(k.mode("Sa") === m, `Saturn is in ${k.signName(k.sign("Sa"))}, a ${["movable", "fixed", "dual"][m]} sign`, "Sa"));
ask("s", "14.116", "health", "health", "illness- Illness.", "Ma Sa in 7");
ask("s", "14.116", "health", "longevity", "death- Life is in danger.", (k) => { const w = (a: number, b: number) => (k.h("Ma") === a && k.h("Sa") === b) || (k.h("Sa") === a && k.h("Ma") === b); return say(w(1, 7) || w(2, 12), puts(k, ["Ma", "Sa"]), "Ma", "Sa"); });
ask("s", "14.116", "health", "longevity", "death- Hard planets in the fourth and the eighth: life is in danger.", "H4 with hard; H8 with hard");
ask("s", "14.117", "marriage home", "marriage", "women- He quarrels with women.", (k) => { const g = (["Mo", "Ve"] as Graha[]).filter((x) => [4, 7].includes(k.h(x)) && k.with(x).some((y) => k.hard(y))); return say(g.length, g.map((x) => `${k.put(x)}, with ${k.names(k.with(x).filter((y) => k.hard(y)))}`).join("; "), ...g); });
ask("s", "14.117", "home", "family", "- He quarrels with his kin.", (k) => say(hurts(k, 4).length && !softIn(k, 4).length, puts(k, hurts(k, 4)), ...hurts(k, 4)));
ask("s", "14.117", "home marriage", "mother", "loss- His mother suffers.", "H4 with hard; H7 with hard");
ask("s", "14.117", "home marriage", "mother marriage", "women- His mother is ill treated for the wife's sake.", "H7 with soft; H4 with hard; H7 lone hard");
ask("u", "14.118", "home any", "home", "~ He lives in the midst of people.", (k) => say(!hidden(k, k.lord(1)), `${k.putLord(1)}, in the half of the sky that is seen`, k.lord(1)));
ask("u", "14.118", "home any", "home", "~ He lives in a lonely place.", (k) => say(hidden(k, k.lord(1)), `${k.putLord(1)}, in the half of the sky that is hidden`, k.lord(1)));
ask("u", "14.120", "marriage", "marriage", "~ The wish for the partner is kept hidden.", (k) => say(hidden(k, k.lord(7)), `${k.putLord(7)}, in the half of the sky that is hidden`, k.lord(7)));
ask("u", "14.120", "marriage", "marriage", "~ The wish for the partner is open to all.", (k) => say(!hidden(k, k.lord(7)), `${k.putLord(7)}, in the half of the sky that is seen`, k.lord(7)));
ask("s", "14.121", "marriage", "marriage", "+ The partner is refined and well mannered.", "H7 touch soft; H7 host soft");

// ---------------------------------------------------------------- when it comes about (14.81-88)
/** Verses whose rules tell a time. They answer for nearly every question, so set them apart from the rest. */
export const TIMES = ["8.63", "13.9", "13.10", "13.12", "13.15", "14.81", "14.82", "14.83", "14.85", "14.86", "14.88"];
const UNIT: Record<Graha, string> = { Su: "half-years", Mo: "spans of forty-eight minutes", Ma: "days", Me: "spans of two months", Ju: "months", Ve: "fortnights", Sa: "years", Ra: "", Ke: "" };
const span = (g: Graha, n: number) => ({ Su: some(n, "half-year"), Mo: `${n * 48} minutes`, Ma: some(n, "day"), Me: `${2 * n} months`, Ju: some(n, "month"), Ve: some(n, "fortnight"), Sa: some(n, "year"), Ra: "", Ke: "" })[g];
const SEASON: Record<string, string> = { Su: "summer", Ma: "summer", Mo: "the rains", Me: "autumn", Ju: "early winter", Sa: "late winter", Ve: "spring" };
for (const g of SEVEN) {
  ask("s", "14.81", "any", "fortune", `~ It comes in as many ${UNIT[g]} as the ninth-parts its giver has reached in its sign.`, (k, q) => { const m = matter(k, q); return say(m.l === g, `${GIVER(k, q)}, in the ${th(ninth(k, g))} ninth-part of ${k.signName(k.sign(g))}: ${span(g, ninth(k, g))}`, g); });
  ask("u", "14.82", "any", "fortune", `~ By the ninth-part that rises, it comes in as many ${UNIT[g]} as that part's number.`, (k) => say(LORDS[k.nav("As")] === g, `the ${th(ninth(k, "As"))} ninth-part of ${k.signName(k.sign("As"))} rises, ruled by ${k.name(g)}: ${span(g, ninth(k, "As"))}`, g));
  ask("s", "14.88", "any", "fortune", `~ Look for it on a ${DAY[g]}, in ${SEASON[g]}, or when the Sun, the Moon or Jupiter passes the giver's sign.`, (k, q) => { const m = matter(k, q); return say(m.l === g, `${GIVER(k, q)}, in ${k.signName(k.sign(g))}`, g); });
}
const comes = (soft: boolean) => (k: Kit): Found => { const l = k.lord(1), g = GRAHAS.filter((x) => k.soft(x) === soft && x !== l).sort((a, b) => k.h(a) - k.h(b))[0]; return say(g, `${k.name(l)} rules the sign counted from, and ${k.name(g)} is in the ${th(k.h(g))} from it: ${span(l, k.h(g))}`, l, g); };
ask("s", "14.83", "any", "fortune", "- Trouble comes after as many of the first lord's spans as the signs to a hard planet.", comes(false));
ask("s", "14.83", "any", "fortune", "+ Good comes after as many of the first lord's spans as the signs to a gentle planet.", comes(true));
const farOff = (soon: boolean) => (k: Kit, q: Question): Found => { const m = matter(k, q), n = k.h(m.l, m.s); return say(hidden(q.k, m.l) !== soon, `${GIVER(k, q)}, in the half of the sky that is ${soon ? "seen" : "hidden"}; it is in the ${th(n)} sign from there: ${some(n, "day")} or ${some(n, "month")}`, m.l); };
ask("s", "14.85", "any", "fortune", "~ It comes soon: days or months by the count from the house to its lord, or when the Moon reaches that lord's sign.", farOff(true));
ask("s", "14.85", "any", "fortune", "~ It comes late: days or months by the count from the house to its lord, or when the Moon reaches that lord's sign.", farOff(false));
ask("s", "14.86", "any", "fortune", "~ It comes when the Moon, the Sun or the giver passes the first sign, the giver's place, or the giver's sign of exaltation.", (k, q) => { const m = matter(k, q); return say(!k.dusthana(m.l) && !k.unable(m.l), `${GIVER(k, q)}; the signs are ${[...new Set([k.sign("As"), k.sign(m.l), EXALT[m.l][0]])].map((s) => k.signName(s)).join(", ")}`, m.l); });

// ---------------------------------------------------------------- life and health (chapters 9, 11, 12 and 13)
// The verse names a movable sign and a movable ninth-part; the English edition takes either, and so do we.
ask("s", "9.7", "any health", "health", "+ The question is not one of illness: friends, wealth and children are in view.", (k) => { const l = k.lord(1); return say(k.kendra(l) && k.able(l) && (k.mode(l) === 0 || k.nav(l) % 3 === 0), `${k.putLord(1)}, strong, in an angle, and in a movable sign or ninth-part`, l); });
ask("s", "9.7", "any health", "health", "illness- The question is one of serious illness.", (k) => { const l = k.lord(1); return say([6, 12].includes(k.h(l)) && !k.able(l) && k.mode(l) === 1, `${k.putLord(1)}, not strong, in a fixed sign`, l); });
for (const [at, text, is, where] of [["9.8", "+ Wealth, strength and a good name; he leads, and beats his foes.", (k, g) => k.exalted(g), "exalted"], ["9.8", "+ Clothes, ornaments and great ease.", (k, g) => k.root(g) && !k.exalted(g), "in its root sign"],
  ["9.9", "+ Joy with wife, children, kin and money, and his foes are ended.", (k, g) => !k.exalted(g) && !k.root(g) && (k.own(g) || k.befriended(g)), "in its own or a friend's sign"], ["9.9", "illness- Long illness. || loss- Loss of children, friends or wife, and trouble from ruler, fire or thieves.", (k, g) => !k.fallen(g) && k.inFoeSign(g), "in a foe's sign"],
  ["9.10", "loss- Foes drive him to another country; he falls from his place, and is poor.", (k, g) => k.fallen(g), "in its fall"], ["9.10", "death- Through a ruler or a foe he is maimed, lives in another country, or loses his life.", (k, g) => k.combust(g) && (withGulika(k, g) || k.with(g).some((x) => x !== "Su" && k.hard(x))), "lost in the Sun's light, with Gulika or a hard planet besides the Sun"]] as [string, string, (k: Kit, g: Graha) => boolean, string][])
  ask("s", at, "any", "fortune", text, (k) => { const l = k.lord(1); return say(is(k, l), `${k.name(l)}, lord of the first, is ${where}`, l); });
ask("s", "9.11", "health any", "longevity", "death- A broken mind, a body always in pain, and a short life; he leaves his own place.", (k) => { const a = k.lord(1), e = k.lord(8); return say((k.fallen(a) && k.fallen(e)) || (k.combust(a) && k.combust(e)), a === e ? `${k.name(a)} rules both the first and the eighth, and is ${k.fallen(a) ? "fallen" : "lost in the Sun's light"}` : `${k.name(a)} and ${k.name(e)}, lords of the first and eighth, are both ${k.fallen(a) ? "fallen" : "lost in the Sun's light"}`, a, e); });
ask("s", "9.12", "health any", "longevity", "+ A long life.", (k) => { const a = k.lord(1), e = k.lord(8); return say(a !== e && (k.joined(a, e) || [a, e].every((g) => k.strong(g) || k.befriended(g))), `${puts(k, [a, e])}: the lords of the first and eighth, ${k.joined(a, e) ? "together" : "both in good signs"}`, a, e); });
ask("s", "9.12", "health any", "longevity", "+ A long life.", "L1 Ju Ve in 1 2 4 5 7 9 10");
ask("s", "9.24", "health any", "longevity", "+ A long life.", (k) => { const s = [k.sign("As"), k.at(8)]; return say(s.every((x) => HEAD_FIRST.includes(x) || (near(k, x, (g) => k.soft(g) || g === LORDS[x]).length > 0 && !hards(k, x).some((g) => g !== LORDS[x]))) && five(k)[1] >= 0, `${s.map((x) => k.signName(x)).join(" and ")}, the first and the eighth, rise head first or are touched by gentle planets or their own lords`, k.lord(1), k.lord(8)); });
ask("u", "9.25", "health", "longevity", "death- Life is in danger.", (k) => { const t = third(k, "As"), g = hardIn(k, 1); return say([...SERPENT, ...BOAR, ...VULTURE].includes(t) && g.length, `a ${SERPENT.includes(t) ? "serpent's" : BOAR.includes(t) ? "boar's" : "vulture's"} third of ${k.signName(k.sign("As"))} rises, with ${k.names(g)}`, ...g); });
ask("s", "9.25", "health", "longevity", "death- One who is ill does not recover.", (k) => say(k.h("Mo") === 8 && BACK_FIRST.includes(k.sign("As")), `${k.put("Mo")}, and ${k.signName(k.sign("As"))} rises back first`, "Mo"));
ask("s", "9.25", "health", "longevity", "death- One who is ill does not recover.", (k) => { const g = [1, 4, 7, 10].flatMap((n) => hardIn(k, n)); return say(g.length > 1 && hardIn(k, 8).length, puts(k, [...g, ...hardIn(k, 8)]), ...g, ...hardIn(k, 8)); });
ask("s", "9.36", "health", "longevity", "+ No illness, ease and a long life.", (k) => tally(k, (up, down) => up > 2 && down === 0));
ask("s", "9.36", "health", "longevity", "death- Life is in danger.", (k) => tally(k, (up, down) => down > 2 && up === 0));
ask("s", "9.36", "health", "health", "illness- The illness drags on.", (k) => tally(k, (up, down) => up > 1 && down > 1));
ask("s", "9.37", "health", "longevity", "+ A long life.", (k) => { const a = k.lord(1), e = k.lord(8); return say(a !== e && k.able(a) && k.able(e) && (k.joined(a, e) || k.sees(a, e) || k.sees(e, a)), `${puts(k, [a, e])}: strong, and joined or looking at one another`, a, e); });
ask("a", "9.38", "health any", "longevity", "+ A long life.", (k, q) => { const g = ([...new Set([q.k.lord(1), "Ju", "Ve"])] as Graha[]).filter((x) => k.kendra(x)); return say(g.length > 1, puts(k, g), ...g); });
ask("s", "9.39", "health", "longevity", "+ A long life.", (k) => { const a = k.lord(1); return say(a !== "Ju" && a !== "Ve" && k.kendra("Ju", a) && k.kendra("Ve", a) && k.kendra("Ju", "Ve"), `${puts(k, [a, "Ju", "Ve"])}: each in an angle from the others`, a, "Ju", "Ve"); });
ask("s", "9.40", "health any", "longevity", "+ A long life.", (k) => { const s = SEVEN.filter((g) => k.soft(g)), h = HARD.filter((g) => [3, 6, 11].includes(k.h(g))); return say(s.every((g) => ![3, 6, 12].includes(k.h(g))) && h.length > 2, `${puts(k, s)}; ${puts(k, h)}`, ...s, ...h); });
ask("s", "9.40", "health", "longevity", "death- Life and health are in danger.", (k) => { const s = SEVEN.filter((g) => k.soft(g)), h = HARD.filter((g) => ![3, 6, 11].includes(k.h(g))); return say(s.every((g) => [3, 6, 12].includes(k.h(g))) && h.length > 3, `${puts(k, s)}; ${puts(k, h)}`, ...s, ...h); });
ask("s", "9.40", "health", "longevity", "death- Life is in danger, whatever good there is.", (k) => say(k.more.gulika === k.at(8), `Gulika is in ${k.signName(k.at(8))}, house 8`));

const ENDS: [Graha, string, string][] = [["Su", "11.21", "burning heat and inner fever"], ["Mo", "11.21", "swelling, loose bowels and thirst, or vomiting"], ["Ma", "11.22", "heat, thirst, bad blood and sores"], ["Me", "11.23", "a cold fever, a wandering mind, and fever from all three humours"], ["Ju", "11.23", "dullness of the mind"], ["Ve", "11.24", "swelling, burning, water trouble and fainting"], ["Sa", "11.24", "thirst, no appetite, and pain in every limb"], ["Ra", "11.25", "wind and trouble in breathing"]];
/** 11.20: the planet that looks at the eighth, then the one in it, then its lord. */
const ender = (k: Kit): [Graha, string] => { const a = k.seenBy(k.at(8)), b = k.in(8); return a.length ? [k.strongest(a), "looks at the eighth"] : b.length ? [k.strongest(b), "is in the eighth"] : [k.lord(8), "rules the eighth"]; };
for (const [g, at, what] of ENDS) ask("s", at, "health", "longevity", `death- If this illness ends badly, it is by ${what}.`, (k) => { const [x, how] = ender(k); return say(x === g, `${k.name(g)} ${how}`, g); });

ask("s", "12.3", "health any", "health", "+ The body is sound.", (k) => say(HARD.filter((g) => g !== "Ke").every((g) => [3, 11].includes(k.h(g)) || k.able(g)) && SEVEN.filter((g) => k.soft(g)).every((g) => ![3, 6, 8, 12].includes(k.h(g))) && ![1, 4, 5, 7, 8, 9, 10].includes(mod((k.more.gulika ?? k.at(2)) - k.sign("As"), 12) + 1), "hard planets are in the 3rd or 11th or are strong, and gentle ones are out of the 3rd, 6th, 8th and 12th", ...SEVEN));
for (const [m, text] of [[0, "above the neck"], [1, "between the neck and the waist"], [2, "below the waist"]] as [number, string][]) ask("u", "12.6", "health", "health", `illness- The illness is ${text}.`, (k) => { const s = k.sign("As"), f = [0, 2, 1][m]; return say(s % 3 === m && face(k, s) === f, `${k.signName(s)} rises, a ${["movable", "fixed", "dual"][m]} sign that ${FACE[f]}`, "Su"); });
const PARTS_OF: Record<string, string> = { Su: "belly", Mo: "heart", Ma: "head", Me: "chest", Ju: "thighs", Ve: "face", Sa: "knees", Ra: "feet" }, HUMOUR: Record<string, string> = { Su: "bile, with wind", Mo: "wind and phlegm", Ma: "bile", Me: "all three humours", Ju: "phlegm, with wind", Ve: "wind and phlegm", Sa: "wind, with bile" };
const ELEMENT: Record<string, [string, string]> = { Su: ["12.13", "from heat"], Ma: ["12.13", "from heat"], Mo: ["12.13", "from water"], Ve: ["12.13", "from water"], Sa: ["12.13", "from wind"], Ju: ["12.14", "from the ether, such as deafness"] };
const SIGNS_OF: [Graha, string, string][] = [
  ["Su", "12.67", "illness- Bile, hot fever, burning, falls and fits; trouble of the heart, belly, eyes, skin and bones; harm by fire, weapon or poison. || loss- Fear of foes, thieves, rulers and beasts; mishap to wife or child."],
  ["Mo", "12.68", "illness- Sleepiness and sloth, phlegm, loose bowels, boils and cold fever; poor digestion, thinness, jaundice, a tired mind and bad blood. || illness- Harm by horned or water animals, and fear of water."],
  ["Ma", "12.69", "illness- Thirst, bad blood, bile and fever; harm by fire, poison or weapon; trouble of the skin, eyes and marrow; fits, and a broken limb. || - Fights with brother, child, friend or foe, and trouble from rulers and thieves."],
  ["Me", "12.70", "illness- A wandering mind; trouble of the eyes, throat and nose; fever, itch, pallor and poison; a fall. || - Harsh words, bad dreams and toil. || loss- Bonds are to be feared."],
  ["Ju", "12.71", "illness- A lump in the belly, fever of the bowels, grief, fainting and ear trouble. || - Trouble over a temple or a hoard, and the displeasure of teachers and holy men."],
  ["Ve", "12.72", "illness- Pallor, phlegm and wind; trouble of the eyes, mouth, private parts and urine; weariness and swelling. || loss- Clothes, crops and good looks suffer; a break with dear friends."],
  ["Sa", "12.73", "illness- Wind and phlegm, harm to the legs, drowsiness, weariness, inner heat and pain in the heart; a wound from wood or stone. || loss- Servants and cattle are lost; mishap to wife or child."],
  ["Ra", "12.74", "illness- Heat of the body, skin disease, an illness hard to cure, poison, trouble of the feet, and snakes. || loss- Mishap to wife or child; quarrels with the learned and the powerful."]];
for (const [g, at, text] of SIGNS_OF) {
  const is = (k: Kit): Found => say(sickens(k, g), `${k.put(g)}, is ill placed`, g);
  ask("s", "12.7", "health", "health", `illness- The illness is in the ${PARTS_OF[g]}.`, is);
  if (HUMOUR[g]) ask("s", "12.11", "health", "health", `illness- The illness comes of ${HUMOUR[g]}.`, is);
  if (ELEMENT[g]) ask("s", ELEMENT[g][0], "health", "health", `illness- The illness is one born ${ELEMENT[g][1]}.`, is);
  ask("s", at, "health", "health", text, is);
}
/** The seven tissues (11.3). */
const TISSUE: Record<string, string> = { Su: "bones", Mo: "blood", Ma: "marrow", Me: "skin", Ju: "fat", Ve: "seed", Sa: "sinews" };
for (const g of SEVEN) ask("s", "12.16", "health", "health", `illness- The illness is in the ${TISSUE[g]}.`, (k) => say(sickens(k, g), `${k.put(g)}, is ill placed`, g));
ask("s", "12.5", "health", "health", "illness- Of those that bring illness, a great foe of the first lord is the fiercest.", (k) => { const l = k.lord(1), g = SEVEN.filter((x) => x !== l && sickens(k, x) && k.bond(l, x) === -2); return say(g.length, `${puts(k, g)}, ill placed, and bitter to ${k.name(l)}, lord of the first`, l, ...g); });
for (let n = 1; n <= 12; n++) ask("s", "12.8", "health", "health", `illness- The illness is ${inLimb(n - 1)}.`, (k) => { const g = hurts(k, n); return say(g.length && !softs(k, k.at(n)).length, `${puts(k, g)}, and no gentle planet helps house ${n}`, ...g); });
ask("s", "12.22", "health", "mind", "illness- The illness is of the mind, from anger, fear or grief.", (k) => { const a = k.lord(5), b = k.lord(8); return say(a !== b && (k.bound(a, b) || k.sees(a, b) || k.sees(b, a)) && (hards(k, a).length > 0 || k.unable(a)), `the lords of the fifth and eighth, ${k.name(a)} and ${k.name(b)}, are tied`, a, b); });
ask("s", "12.23", "health", "health", "illness- The illness came from an outward cause, such as a blow or a fall, and is strong.", (k) => { const a = k.lord(6), b = k.lord(8); return say(a !== b && k.bound(a, b), `the lords of the sixth and eighth, ${k.name(a)} and ${k.name(b)}, are tied`, a, b); });
const MAD = "illness- Madness is to be feared.";
ask("s", "12.31", "health", "mind", MAD, "Ju in 1; Sa/Ma in 7");
ask("s", "12.31", "health", "mind", MAD, "Sa in 1; Ma in 5 7 9");
ask("s", "12.31", "health", "mind", MAD, "Mo Me in 1; Mo combust; Me combust");
ask("s", "12.31", "health", "mind", MAD, "Mo Sa in 12", (k) => say(k.light < 0.5, "the Moon is less than half lit", "Mo"));
ask("s", "12.31", "health", "mind", MAD, "Mo in 1 5 8 9; Mo with hard", (k) => say(k.light < 0.3, "the Moon is thin", "Mo"));
ask("s", "12.32", "health", "mind", MAD, (k) => { const g = hardIn(k, 7); return say(k.more.gulika === k.at(7) && g.length, `Gulika is in house 7 with ${k.names(g)}`, ...g); });
ask("s", "12.32", "health", "mind", MAD, "Me in 3 6 8 12; Me with hard");
const WHY = "illness- If the mind is ill, it comes of";
ask("s", "12.46", "health", "mind", `${WHY} fasting, or of meals too large, too small or at wrong hours.`, (k) => { const g = [...new Set<Graha>(["Mo", "Ve", k.lord(8)])]; return say(g.every((x) => !good(k, x)), `${puts(k, g)}: all ill placed`, ...g); });
ask("s", "12.47", "health", "mind", `${WHY} unclean food.`, (k) => { const g = [...new Set<Graha>(["Mo", "Ve", k.lord(8)])].filter((x) => k.joined(x, "Ra") || k.joined(x, "Ke") || withGulika(k, x)); return say(g.length > 1, `with Rahu, Ketu or Gulika are ${puts(k, g)}`, ...g); });
ask("s", "12.47", "health", "mind", `${WHY} fear, or of a longing denied.`, (k) => { const g = hardIn(k, 5); return say(g.length && !g.includes("Ma"), puts(k, g), ...g); });
ask("s", "12.47", "health", "mind", `${WHY} anger.`, "Ma in 5");
ask("s", "12.50", "health", "health", "illness- The falling sickness.", "Sa Ra in 8", (k) => { const g = [5, 9].flatMap((n) => hardIn(k, n)).filter((x) => k.able(x)); return say(g.length, `${puts(k, g)}, strong`, ...g); });
ask("s", "12.63", "health", "health", "illness- He cannot take food.", "As seen hard; H8 seen Sa; L8 weak");
ask("s", "12.64", "health", "health", "illness- Diabetes.", "As seen hard; L1 fallen | L1 foe; H8 touch Ve");
ask("s", "12.75", "health", "health", "illness- Trouble in the belly.", "H6 with hard");
ask("s", "12.75", "health", "health", "illness- Fever.", "Ma in 8");
ask("s", "12.75", "health", "health", "illness- Food does not digest, and illness comes of it.", "Ma in 1 7");
ask("s", "12.75", "health contest", "rivals", "- Foes trouble him.", "Mo in 6");
// The verse itself gives Rahu a look here, so the look at the seventh that every planet has is used.
ask("s", "12.75", "health", "health", "illness- Poison taken by sight or smell.", (k) => { const s = k.more.gulika, n = s === k.sign("As") ? 1 : s === k.at(8) ? 8 : 0; return say(s !== undefined && n && k.sign("Ra") === mod(s + 6, 12), `Gulika is in ${k.signName(s ?? 0)}, house ${n}, with Rahu facing it`, "Ra"); });
ask("s", "12.77", "health", "health", "illness- He is surely ill, by the humours of the hard planets outside the third and the eleventh.", (k) => { const g = GRAHAS.filter((x) => k.hard(x) && ![3, 11].includes(k.h(x)) && !k.able(x)); return say(g.length > 3, puts(k, g), ...g); });

ask("s", "13.7", "health", "health", "+ Most of the illness is past; it ends soon.", (k) => { const l = k.lord(6); return say(k.deg(l) > 15, `${k.name(l)}, lord of the sixth, has gone ${Math.floor(k.deg(l))} degrees of ${k.signName(k.sign(l))}`, l); });
ask("s", "13.7", "health", "health", "illness- Most of the illness is still to come; it lingers.", (k) => { const l = k.lord(6); return say(k.deg(l) <= 15, `${k.name(l)}, lord of the sixth, has gone ${Math.floor(k.deg(l))} degrees of ${k.signName(k.sign(l))}`, l); });
const clock = (who: Graha[]) => (k: Kit): Found => { const g = k.in(6, "As", SEVEN), x = g.length ? k.strongest(g) : k.lord(6); return say(who.includes(x), `${k.name(x)} ${g.length ? "is in" : "rules"} the sixth`, x); };
ask("s", "13.8", "health", "health", "illness- The illness began by day, and is worse by day.", clock(["Su", "Ju", "Ve"]));
ask("s", "13.8", "health", "health", "illness- The illness began by night, and is worse by night.", clock(["Mo", "Ma", "Sa"]));
ask("a", "13.9", "health", "health", "illness- It began as many months ago as the signs from the touched sign to the lord of the sixth.", (k) => { const l = k.lord(6); return say(true, `${k.name(l)}, lord of the sixth, is in the ${th(k.h(l))} sign: ${some(k.h(l), "month")}`, l); });
ask("s", "13.10", "health", "health", "illness- It began when the Moon passed the sixth lord's sign, and eases when she passes the fourth lord's.", (k) => { const a = k.lord(6), b = k.lord(4); return say(a !== b, `the sixth lord, ${k.name(a)}, is in ${k.signName(k.sign(a))}; the fourth lord, ${k.name(b)}, in ${k.signName(k.sign(b))}`, a, b); });
ask("s", "13.11", "health", "health", "+ The illness begins to ease.", (k) => { const a = k.lord(1); return say([["As"], [a], ["Mo"]].every(([x]) => softs(k, x as Graha).length) , `gentle planets join or look at the first house, its lord ${k.name(a)}, and the Moon`, a, "Mo"); });
ask("s", "13.11", "health", "health", "illness- The illness took hold when hard planets joined or looked at the first house, its lord or the Moon, as they do now.", (k) => { const a = k.lord(1); return say([["As"], [a], ["Mo"]].every(([x]) => hards(k, x as Graha).length && !softs(k, x as Graha).length), `hard planets alone join or look at the first house, its lord ${k.name(a)}, and the Moon`, a, "Mo"); });
ask("u", "13.12", "health", "health", "+ It eases when the Moon reaches the rising sign, or that of its ninth-part or twelfth-part, or has passed the sign of Gulika.", (k) => say(true, `these are ${list([...new Set([k.sign("As"), k.nav("As"), k.varga(12, "As")])].map((s) => k.signName(s)))}${k.more.gulika === undefined ? "" : `; Gulika is in ${k.signName(k.more.gulika)}`}`, "Mo"));
for (const g of GRAHAS.filter((x) => x !== "Ke")) ask("s", "13.14", "health", "health release", `+ For healing, turn to the god ${g === "Su" || g === "Mo" ? "the " : ""}${{ Su: "Sun", Mo: "Moon", Ma: "Mars", Me: "Mercury", Ju: "Jupiter", Ve: "Venus", Sa: "Saturn", Ra: "Rahu" }[g as "Su"]} stands for; it is the best placed.`, (k) => { const w = GRAHAS.filter((x) => x !== "Ke" && well(k, x)); return say(w.length && k.strongest(w) === g, `${k.put(g)}, is the best placed; it stands for ${deityOf(k, g).name} (${deityOf(k, g).at})`, g); });
const extreme = (k: Kit, is: (k: Kit, g: Graha) => boolean) => { const g = GRAHAS.filter((x) => x !== "Ke" && is(k, x)); return g.length ? k.strongest(g) : null; };
ask("s", "13.15", "health", "health", "+ It eases when the Moon, the Sun or Jupiter comes to the sign of the best placed planet.", (k) => { const g = extreme(k, well); return g && say(true, `${k.put(g)}, is the best placed`, g); });
ask("s", "13.15", "health", "health", "illness- It began when the Moon, the Sun or Jupiter was in the sign of the worst placed planet.", (k) => { const g = GRAHAS.filter((x) => x !== "Ke" && sickens(k, x)), w = g.filter((x) => k.unable(x)), x = (w.length ? w : g)[0]; return x && say(true, `${k.put(x)}, is the worst placed`, x); });
ask("s", "13.23", "health", "health", "illness- The illness is slow to leave.", (k) => { const l = k.lord(6); return say((l === "Ju" || l === "Sa") && k.mode(l) !== 0 || k.mode(l) === 1, `${k.putLord(6)}, ${k.mode(l) === 1 ? "in a fixed sign" : "a slow planet"}`, l); });
ask("s", "13.23", "health", "health", "+ The illness soon leaves.", (k) => { const l = k.lord(6); return say(!["Ju", "Sa"].includes(l) && k.mode(l) === 0, `${k.putLord(6)}, a quick planet in a movable sign`, l); });
ask("s", "13.24", "health", "health", "illness- The illness is long.", (k) => { const l = k.lord(1), a = [hardIn(k, 1).length && "a hard planet is in the first house", k.hemmed("As") && "the first house is hemmed in", k.unable(l) && `${k.name(l)}, its lord, is without strength`, hards(k, l).length && !softs(k, l).length && "hard planets alone touch that lord", hards(k, "Mo").length && !softs(k, "Mo").length && "hard planets alone touch the Moon", k.light < 0.5 && k.dusthana("Mo") && "the waning Moon is ill placed", [6, 8, 12].filter((n) => hardIn(k, n).length).length > 1 && "hard planets are in the sixth, eighth or twelfth"].filter(Boolean) as string[]; return say(a.length > 2, a.join("; "), l, "Mo"); });
ask("s", "13.27", "health", "health", "+ The sick one is soon well.", (k) => say(k.light > 0.9 && k.h("Mo") === 1 && k.sees("Ju", "Mo"), `the full Moon is in ${k.signName(k.sign("Mo"))}, house 1, seen by Jupiter`, "Mo", "Ju"));
ask("s", "13.27", "health", "health", "+ The sick one is soon well.", "Ju Ve in angle");
ask("s", "13.28", "health", "health", "+ The sick one is well again.", "Mo in rise", (k) => { const g = (["Me", "Ju", "Ve"] as Graha[]).filter((x) => k.soft(x)); return say(g.every((x) => [1, 2, 4, 5, 7, 8, 9, 10].includes(k.h(x))), puts(k, g), ...g); });
ask("s", "13.28", "health", "health", "+ The sick one is well again.", (k) => { const s = k.sign("As"), g = k.seenBy(s).filter((x) => k.soft(x)); return say(g.length > 1, `${k.names(g)} look at ${k.signName(s)}, the first house`, ...g); });

// ---------------------------------------------------------------- chapter 16: wealth, means, visitors, kin
ask("a", "16.6", "money gain", "wealth", "+ He has the wealth that this planet stands for.", (k) => { const g = GRAHAS.filter((x) => [1, 7].includes(k.h(x)) && k.exalted(x)), T: Record<string, string> = { Su: "gold, copper and grain", Mo: "pearls, silver and what comes from water", Ma: "land, gold and arms", Me: "books, trade and craft", Ju: "gold, cloth and horses", Ve: "silver, gems and fine clothes", Sa: "iron, buffaloes and servants", Ra: "what Saturn gives", Ke: "what Mars gives" }; return say(g.length, g.map((x) => `${k.put(x)}, exalted: ${T[x]}`).join("; "), ...g); });
const MEANS: [Graha[], string][] = [[["Ju", "Ve"], "kind words"], [["Mo"], "a gift"], [["Me", "Sa", "Ra", "Ke"], "parting those who stand against him"], [["Su", "Ma"], "force"]];
for (const [who, way] of MEANS) ask("s", "16.12", "contest partner work any", "rivals work", `~ The way to get it done is by ${way}, best on that planet's own day.`, (k) => { const g = GRAHAS.filter((x) => [1, 3, 4, 6, 7, 10, 11].includes(k.h(x))), x = g.length ? k.strongest(g) : null; return x && say(who.includes(x) && !k.unable(x), `${k.put(x)}, is the strongest in an angle or a house of increase`, x); });
ask("s", "16.14", "money lost home", "wealth home", "+ There is hidden wealth in the house.", (k) => { const g = SEVEN.filter((x) => k.soft(x)); return say(g.every((x) => k.kendra(x)) || g.every((x) => [4, 11].includes(k.h(x))), `${puts(k, g)}; the side is that of ${g.map((x) => WAY[x]).join(", ")}`, ...g); });
ask("s", "16.15", "money lost home", "wealth home", "+ What is hidden in the house is much.", (k) => { const g = SEVEN.filter((x) => k.soft(x) && [1, 4, 7, 10, 11].includes(k.h(x)) && k.strong(x)); return say(g.length, g.map((x) => `${k.put(x)}, ${k.exalted(x) ? "exalted" : "at home"}; it holds the ${WAY[x]}`).join("; "), ...g); });
ask("s", "16.15", "money lost home", "wealth home", "- What is hidden in the house is little.", (k) => { const g = SEVEN.filter((x) => k.soft(x) && [1, 4, 7, 10, 11].includes(k.h(x))); return say(g.length && g.every((x) => k.fallen(x) || k.inFoeSign(x)), `${puts(k, g)}, in a foe's sign or its fall`, ...g); });
const DRESS: Record<string, string> = { Su: "red", Mo: "white", Ma: "deep red", Me: "green", Ju: "yellow", Ve: "many colours", Sa: "black or dark blue" };
for (const g of SEVEN) ask("s", "16.16", "traveller any", "travel", `~ Someone dressed in ${DRESS[g]} comes while the question is asked.`, `${g} in 1 4 7 10 11; ${g} able`);
for (const g of SEVEN) ask("u", "16.17", "abroad traveller", "travel", `~ On the way someone dressed in ${DRESS[g]} is met.`, `${g} in angle; ${g} able`);
const MARK: Record<string, string> = { Su: "scars", Mo: "moles and small spots", Ma: "scars", Me: "veins that show", Ju: "eyes as clear as glass", Ve: "a mole on the side of the body", Sa: "a mark on the left foot" };
for (const g of SEVEN) ask("s", "16.18", "any", "self", `~ The asker has ${MARK[g]}.`, (k) => say(k.lord(1) === g, `${k.name(g)} rules ${k.signName(k.sign("As"))}`, g));
ask("a", "16.19", "marriage", "marriage", "~ The bridegroom's marks are those of the lord of the seventh from the touched sign.", (k) => { const l = k.lord(7); return say(true, `the lord is ${k.name(l)}: ${MARK[l]}`, l); });
ask("a", "16.19", "marriage", "marriage", "~ The bride's marks are those of the lord of the touched sign.", (k) => { const l = k.lord(1); return say(true, `the lord is ${k.name(l)}: ${MARK[l]}`, l); });
for (const [signs, text, kind] of [[HUMAN, "- Trouble comes from people.", "a human sign"], [FOOTED, "illness- Harm by a horned or fanged beast.", "a four-footed sign"], [REPTILE, "illness- Harm by a snake or other creeping thing.", "a creeping sign"], [WATER, "illness- A fall into water, or harm by water creatures.", "a water sign"]] as [number[], string, string][])
  ask("u", "16.36", "health any", "health", text, (k) => { const l = k.lord(1), g = k.with(l).filter((x) => k.hard(x)); return say(g.length && signs.includes(k.sign(l)), `${k.name(l)}, lord of the first, is with ${k.names(g)} in ${k.signName(k.sign(l))}, ${kind}`, l, ...g); });
ask("u", "16.37", "home any", "home", "loss- Fire in the asker's house.", (k) => { const g = (["Ma", "Ke"] as Graha[]).filter((x) => k.touch(x, "Sa")); return say(ending(k, "Sa") && g.length, `Saturn is in a star of ending, joined or seen by ${k.names(g)}`, "Sa", ...g); });
ask("u", "16.37", "health any", "health", "illness- A disease of the skin.", (k) => { const l = k.lord(1), g = hards(k, l).filter((x) => x !== "Ra"); return say(ending(k, l) && g.length && !softs(k, l).length, `${k.name(l)}, lord of the first, is in a star of ending, joined or seen by ${k.names(g)}`, l, ...g); });
ask("u", "16.37", "health any", "health", "illness- A snake bites him.", (k) => { const l = k.lord(1); return say(ending(k, l) && k.joined(l, "Ra"), `${k.name(l)}, lord of the first, is in a star of ending with Rahu`, l, "Ra"); });
for (const [at, a, b, h, text] of [["16.38", "Su", "Ve", 2, "+ Gold comes."], ["16.38", "Ve", "Su", 12, "loss- Gold is lost."], ["16.38", "Sa", "Me", 2, "+ Iron comes."], ["16.38", "Me", "Sa", 12, "loss- Iron goods are lost."], ["16.39", "Ve", "Ma", 2, "+ Copper comes."], ["16.39", "Ma", "Ve", 12, "loss- Copper is lost."], ["16.39", "Ma", "Sa", 2, "+ Wealth comes."], ["16.39", "Sa", "Ma", 12, "loss- Wealth is lost."]] as [string, Graha, Graha, number, string][])
  ask("s", at, "money gain lost", "wealth", text, `${a} in 1; ${b} in ${h}`);
for (const [g, text] of [["Su", "loss- Cattle, horses and other animals are lost."], ["Me", "- Vermin do damage, and kin or children are in trouble."], ["Ma", "death- There is fear of death."]] as [Graha, string][]) ask("s", "16.40", g === "Ma" ? "health" : "home any", "home", text, `${g} in 1; ${g} fallen | ${g} foe`);
ask("s", "16.41", "any gain", "fame gains", "+ All are pleased with him, heaven first; within fifteen days he gains cattle.", "Ju/Ve in 1; Mo in 1", (k) => { const g = (["Ju", "Ve"] as Graha[]).filter((x) => k.h(x) === 1 && (k.exalted(x) || k.own(x))); return say(g.length, `${k.names(g)} exalted or at home`, ...g); });
ask("s", "16.53", "gain any", "gains", "+ An elephant, or some other great gain of cattle.", (k) => { const l = k.lord(11); return say([1, 5, 7, 9].includes(k.h("Ju")) && (k.sign("Ju") === 5 || k.nav("Ju") === 5) && FOOTED.includes(k.sign(l)) && (k.kendra(l) || k.trikona(l)), `${k.put("Ju")}, in Virgo or its ninth-part; ${k.putLord(11)}, in a four-footed sign`, "Ju", l); });
ask("s", "16.53", "gain work any", "gains work", "+ The gain comes soon and with ease.", (k) => { const a = k.lord(9), b = k.lord(10); return say(a !== b && k.kendra(a) && k.kendra(b), `${k.putLord(9)}; ${k.putLord(10)}`, a, b); });
const WITH_GULIKA: [Graha, string, string][] = [["Su", "16.55", "- The ruler is angry, or his officer comes without cause. || illness- Someone in the house is ill."], ["Mo", "16.55", "- A quarrel in the house, or news of one from afar."], ["Ma", "16.56", "- A quarrel breaks out near the house."], ["Me", "16.56", "~ New pots or metal things come to the house, or a person of note."], ["Ju", "16.57", "~ A tree by the house falls or loses a branch, someone comes with a heavy heart, or ripe fruit is brought."],
  ["Ve", "16.58", "~ Mice spoil a cloth, a vessel breaks, or milk is brought."], ["Sa", "16.58", "- A holy man comes and leaves in anger, or iron things are brought."], ["Ra", "16.59", "~ Animals fight near the house, or milk is brought. || illness- A snake bites someone."]];
for (const [g, at, text] of WITH_GULIKA) ask("u", at, "any", "home", text, (k) => { const s = k.more.gulika; return say(s !== undefined && (k.sign(g) === s || k.seenBy(s).includes(g)), `Gulika is in ${k.signName(s ?? 0)}, joined or seen by ${k.name(g)}`, g); });
/** 16.61: the planet of the parent and the lord of the parent's house, both in their own or a movable sign or ninth-part, or both in or looking at the twelfth, or both in angles. */
const SERVES: [(k: Kit, g: Graha) => boolean, string][] = [[(k, g) => k.own(g) || k.navOwn(g) || k.mode(g) === 0 || k.nav(g) % 3 === 0, "in their own or a movable sign or ninth-part"], [(k, g) => k.h(g) === 12 || k.sees(g, k.at(12)), "in the twelfth or looking at it"], [(k, g) => k.kendra(g), "in angles"]];
for (const [n, g, who] of [[9, "Su", "father"], [4, "Mo", "mother"]] as [number, Graha, string][]) {
  const two = (k: Kit) => [...new Set([g, k.lord(n)])], at = (v: string) => (n === 9 ? v : "16.63"), foes = (k: Kit) => hards(k, k.at(n)).filter((x) => x !== k.lord(n));
  ask("s", at("16.61"), "luck", who, `death+ He will be able to do the last rites for his ${who}.`, (k) => { const t = two(k), how = SERVES.find(([is]) => t.every((x) => is(k, x))); return say(how && !foes(k).length, `${puts(k, t)}: ${how?.[1]}`, ...t); });
  ask("s", at("16.61"), "luck", who, `death- He will not be able to do the last rites for his ${who}: illness or other trouble stands in the way.`, (k) => { const t = two(k); return say(t.every((x) => !SERVES.some(([is]) => is(k, x))), puts(k, t), ...t); });
  ask("s", at("16.62"), "luck", who, `death- The last rites for his ${who} are spoilt.`, (k) => say(foes(k).length && !softs(k, k.at(n)).length, `house ${n}, ${k.signName(k.at(n))}, is joined or seen by ${k.names(foes(k))}`, ...foes(k)));
  const order = (ahead: boolean) => (k: Kit): Found => { const s = softIn(k, n), h = hardIn(k, n), top = (x: Graha[]) => Math.max(...x.map((y) => k.deg(y))); return say(s.length && h.length && top(s) > top(h) === ahead, `house ${n} holds ${k.names([...s, ...h])}, and the ${ahead ? "gentle" : "hard"} planet is further on in the sign`, ...s, ...h); };
  ask("s", at("16.62"), "luck", who, `death- The last rites for his ${who} are begun, and broken off midway.`, order(true));
  ask("s", at("16.62"), "luck", who, `death~ The last rites for his ${who} are begun by another, and he takes them up later.`, order(false));
}
const AGES: [number[], string, string][] = [[[0, 4, 8], "+ Money comes unasked: others bring it as if sent by heaven.", "the first age"], [[1, 5, 9], "+ Money comes when he goes out and asks for it.", "the second age"], [[2, 6, 10], "~ Money comes by trade with what he already has.", "the third age"], [[3, 7, 11], "- Money does not come, by asking or by trade.", "the fourth age"]];
AGES.forEach(([signs, text, age], i) => ask("s", ["16.123", "16.124", "16.125", "16.125"][i], "money", "wealth", text, (k) => say(signs.includes(k.sign("As")), `the sign counted from, ${k.signName(k.sign("As"))}, is one of ${age}`)));

// ---------------------------------------------------------------- the five shadow points made from the Sun (14.72-79), the same in a question and in a birth (14.72). A blank is a house whose line could not be read with confidence, or on which our two sources disagree.
const SHADES: [string, (house: number) => number, (sun: number) => number, string[]][] = [
  ["Dhuma", (h) => (h < 9 ? 73 : 74), (s) => s + 400 / 3, ["illness- Falls into a well.", "- Halting in speech.", "illness-[siblings] Has a lame brother.", "~ His mother's brother keeps a temple's goods.", "- Quick to anger.", "illness- Hurt by a tiger.", "loss- Falls from his station.", "illness- Wounded by a weapon.", "conduct- Little given to penance and worship.", "death- Lightning strikes him.", "+ Gains another house.", "- Lives away from his home."]],
  ["Vyatipata", (h) => (h < 8 ? 74 : 75), (s) => -s - 400 / 3, ["illness- Spots on the skin.", "+ Skilled in speech.", "+ A singer.", "+ Has horses.", "- Sorrow through a child.", "- Quarrels in the family.", "loss- Poor.", "+ Knows many arts.", "- Without luck.", "illness- In danger from fire.", "+ Honoured by the ruler.", "conduct- Falls from right ways."]],
  ["Parivesha", (h) => (h < 7 ? 75 : 76), (s) => 180 - s - 400 / 3, ["death- Killed by a snake.", "+ Finds a hoard.", "- Confused in mind.", "- Does not live in his own house.", "loss- Held in bonds.", "conduct- Thieves.", "illness- Loses an eye.", "illness- In danger from weapons.", "conduct- Shows no respect to elders and teachers.", "+ Open-handed.", "- Slow of speech.", "illness- A long illness."]],
  ["Chapa", (h) => (h < 4 ? 76 : h < 11 ? 77 : 78), (s) => 180 + s + 400 / 3, ["illness- An illness of wind.", "illness- Deaf.", "", "conduct- Wastes what belongs to all.", "", "- Lives in fear of foes.", "illness- Has a limb that is marred. || women- Little joy of his wife.", "- Goes about in want, bound by great hopes.", "death- Dies in bonds, or through a child.", "conduct- Few clothes, and fond of drink.", "+ Of great courage, and a hunter.", "loss- Sent from his home by the ruler."]],
  ["Upaketu", (h) => (h < 6 ? 78 : 79), (s) => 180 + s + 150, ["~ Bald in front.", "- Weak of speech, which comes through the nose.", "- Speaks through the nose.", "+ Fond of sweet scents.", "illness- A shooting pain in the belly.", "illness- Poor of sight. || death- Dies in another's house.", "death- Dies while stealing.", "death- Dies of poisoned food.", "+ Brave. || death- A bad death.", "death- Dies by a fall, or struck by a tree.", "+ Finds a hoard.", "- Sleepless, and sorrowful; he spends much."]]];
const SHADE_ON = ["health", "learning", "siblings", "home", "children", "rivals", "marriage wealth", "longevity", "fortune", "work", "gains", "release"];
const shade = ([name, , where]: (typeof SHADES)[number], i: number) => (k: Kit): Found => { const s = Math.floor(norm360(where(k.lon("Su"))) / 30); return say(s === k.at(i + 1), `${name}, a point made from the Sun's place, is in ${k.signName(s)}, house ${i + 1}`, "Su"); };
SHADES.forEach((x) => x[3].forEach((t, i) => { if (t) ask("u", `14.${x[1](i + 1)}`, "any", SHADE_ON[i], t, shade(x, i)); }));

const letter = (i: number) => (i < 26 ? "" : String.fromCharCode(96 + Math.floor(i / 26))) + String.fromCharCode(97 + (i % 26));
/** The book's rules for a question, in the order of its subjects. */
export const ASK_RULES: AskRule[] = (() => { const n = new Map<string, number>(), seen = new Map<string, number>(); for (const r of asked) n.set(r.at, (n.get(r.at) ?? 0) + 1); return asked.map((r) => { const i = seen.get(r.at) ?? 0; seen.set(r.at, i + 1); return { ...r, id: `prasna.ask.${r.at}${n.get(r.at)! > 1 ? letter(i) : ""}` }; }); })();
/** What a book says of a question: this one, or the one whose `rules` are given. `about` is a matter's id: the rules that name it come first, then those that speak of every question. Without it, or a matter in the question itself, every rule that holds is given. */
export function consultQuestion(q: Question, about?: string, rules: AskRule[] = ASK_RULES): { rule: AskRule; reason: Reason }[] {
  const m = about ?? q.matter, at: Question = m === q.matter ? q : { ...q, matter: m }, out: { rule: AskRule; reason: Reason }[] = [];
  for (const rule of rules) { if (m && !rule.about.includes("any") && !rule.about.includes(m)) continue; const reason = rule.when(at); if (reason) out.push({ rule, reason }); }
  return m ? [...out.filter((x) => x.rule.about.includes(m)), ...out.filter((x) => !x.rule.about.includes(m))] : out;
}

// ---------------------------------------------------------------- the chart of a birth
const { w, period, as, done } = pen("prasna");

// Length of life (9.60-74)
const TIES: [string, string, string, (k: Kit) => [Graha, Graha]][] = [
  ["9.60", "the lord of the first", "the lord of the eighth", (k) => [k.lord(1), k.lord(8)]], ["9.60", "the lord of the Moon's sign", "the lord of the eighth from the Moon", (k) => [k.host("Mo"), k.lord(8, "Mo")]],
  ["9.61", "the lord of the Moon's ninth-part", "the lord of the sixty-fourth ninth-part from it", (k) => [LORDS[k.nav("Mo")], LORDS[mod(k.nav("Mo") + 3, 12)]]], ["9.61", "the Sun", "the lord of the first", (k) => ["Su", k.lord(1)]]];
for (const [at, one, other, get] of TIES) {
  // The friendship is that of nature, as the first of the two holds the second.
  const tie = (want: number) => (k: Kit): Found => { const [a, b] = get(k); return say((a === b ? 1 : k.friend(a, b)) === want, a === b ? `${one} and ${other} are one, ${k.name(a)}` : `${other}, ${k.name(b)}, is ${want > 0 ? "a friend of" : want ? "a foe of" : "neither friend nor foe to"} ${k.name(a)}${one === "the Sun" ? "" : `, ${one}`}`, a, b); };
  w(at, "longevity", `+ ${cap(other)} is a friend of ${one}: a long life.`, tie(1)); w(at, "longevity", `death~ ${cap(other)} is neither friend nor foe to ${one}: a life of middle length.`, tie(0)); w(at, "longevity", `death- ${cap(other)} is a foe of ${one}: a short life.`, tie(-1));
}
w("9.62", "longevity", "+ It adds to length of life.", (k) => say((["As", "Mo"] as const).every((x) => softs(k, x).length && !hards(k, x).length), "gentle planets alone join or look at both the ascendant and the Moon", "Mo"));
w("9.62", "longevity", "+ It adds to length of life.", "L1 Mo able; As touch soft; Mo touch soft");
const ringed = (from: "As" | "Mo") => (k: Kit): Found => { const s = SEVEN.filter((g) => g !== from && k.soft(g)), h = HARD.filter((g) => [3, 6, 11].includes(k.h(g, from))); return say(s.every((g) => [1, 4, 5, 7, 8, 9, 10].includes(k.h(g, from))) && h.length > 1, `from the ${from === "As" ? "ascendant" : "Moon"}, ${s.map((g) => `${k.name(g)} in the ${th(k.h(g, from))}`).join(", ")}; ${h.map((g) => `${k.name(g)} in the ${th(k.h(g, from))}`).join(", ")}`, ...s, ...h); };
w("9.63", "longevity", "+ It adds to length of life.", ringed("As")); w("9.63", "longevity", "+ It adds to length of life.", ringed("Mo"));
w("9.63", "longevity", "+ Jupiter rising above all adds to length of life.", "Ju in 1");
w("9.64", "longevity", "+ It adds to length of life.", "Mo with Ju");
w("9.64", "longevity", "+ It adds to length of life.", "L1 in angle; L1 able");
const moonLord = (houses: number[], able: boolean) => (k: Kit): Found => { const l = k.host("Mo"); return say(l !== "Mo" && houses.includes(k.h(l, "Mo")) && (!able || k.able(l)), `${k.name(l)}, lord of the Moon's sign, is in the ${th(k.h(l, "Mo"))} from her${able ? ", strong" : ""}`, l, "Mo"); };
w("9.64", "longevity", "+ It adds to length of life.", moonLord([1, 4, 7, 10], true));
w("9.65", "longevity", "+ It adds to length of life.", "L1 in 11"); w("9.65", "longevity", "+ It adds to length of life.", moonLord([11], false));
const SHORT = "death- It takes from length of life.";
w("9.66", "longevity", SHORT, (k) => say((["As", "Mo"] as const).every((x) => hards(k, x).length && !softs(k, x).length), "hard planets alone join or look at both the ascendant and the Moon", "Mo"));
w("9.67", "longevity", SHORT, (k) => { const a = k.lord(1), b = k.host("Mo"); return say(a !== b && k.unable(a) && k.unable(b), `${k.name(a)}, lord of the first, and ${k.name(b)}, lord of the Moon's sign, are both without strength`, a, b); });
w("9.67", "longevity", SHORT, (k) => { const a = k.lord(1), b = k.host("Mo"); return say(a !== b && k.dusthana(a) && [6, 8, 12].includes(k.h(b, "Mo")), `${k.putLord(1)}; ${k.name(b)}, lord of the Moon's sign, is in the ${th(k.h(b, "Mo"))} from her`, a, b); });
w("9.68", "longevity", "death- Birth at the knot where a water sign meets a fire sign takes from length of life.", (k) => say(knot(k), `the ascendant is at ${Math.floor(k.deg("As"))} degrees of ${k.signName(k.sign("As"))}`));
/** 9.69 and 9.71 give the deadly degrees in letter numbers. The Moon's for Capricorn is 25: the verse is Phaladeepika's, which has 25 there, as the English edition has; the 21 our copy of the Sanskrit seems to show is one letter misread. */
const RISE_ENDS = [1, 9, 22, 22, 25, 2, 4, 23, 18, 20, 24, 10], MOON_ENDS = [26, 12, 13, 25, 24, 11, 26, 14, 13, 25, 5, 12];
w("9.69", "longevity", SHORT, (k) => { const n = Math.floor(k.deg("As")) + 1; return say(n === RISE_ENDS[k.sign("As")], `the ${th(n)} degree of ${k.signName(k.sign("As"))} rises, the deadly one of that sign`); });
w("9.70", "longevity", SHORT, (k) => { const n = Math.floor(k.deg("Mo")) + 1; return say(n === MOON_ENDS[k.sign("Mo")] && [1, 4, 7, 8, 10].includes(k.h("Mo")), `the Moon is in the ${th(n)} degree of ${k.signName(k.sign("Mo"))}, the deadly one for her, in house ${k.h("Mo")}`, "Mo"); });
w("9.72", "longevity", SHORT, (k) => { const g = k.seenBy("Mo").filter((x) => k.hard(x)); return say([6, 8].includes(k.h("Mo")) && g.length && !k.seenBy("Mo").some((x) => k.soft(x)), `${k.put("Mo")}, seen by ${k.names(g)}`, "Mo", ...g); });
w("9.72", "longevity", SHORT, (k) => { const s = SEVEN.filter((g) => k.soft(g) && [6, 8].includes(k.h(g)) && k.seenBy(g).some((x) => k.hard(x) && k.retro(x))), b = s.flatMap((g) => k.seenBy(g).filter((x) => k.hard(x) && k.retro(x))); return say(s.length, `${puts(k, s)}, seen by ${k.names([...new Set(b)])} moving backward`, ...s, ...b); });
w("9.73", "longevity", SHORT, (k) => { const g = HARD.filter((x) => [1, 4, 5, 7, 8, 9, 10].includes(k.h(x))); return say(g.length > 4, puts(k, g), ...g); });
w("9.74", "longevity", "+ The merits outweigh the flaws: a long life.", (k) => tally(k, (up, down) => up > 2 && down === 0));
w("9.74", "longevity", "death- Flaws without a merit: a short life.", (k) => tally(k, (up, down) => down > 2 && up === 0));

// Periods that threaten life (10.4-7). A period rule asks only of the chart; the report speaks it when that planet's period runs.
const ender22 = (k: Kit) => LORDS[mod(k.sign("As") + [7, 11, 3][k.third("As") - 1], 12)];
/** The ruler of the third of a sign that is the twenty-second from the rising one: the same third of the eighth sign. */
const MENACE = (k: Kit, g: Graha): string => (g === k.lord(8) ? "it rules the eighth" : g === k.lord(8, "Mo") ? "it rules the eighth from the Moon" : k.h(g) === 8 ? "it is in the eighth" : k.h(g, "Mo") === 8 ? "it is in the eighth from the Moon" : k.more.gulika !== undefined && LORDS[k.more.gulika] === g ? "it rules the sign that holds Gulika" : g === ender22(k) ? "it rules the twenty-second third of a sign" : k.sees(g, k.at(8)) ? "it looks at the eighth" : g === "Sa" || g === "Ra" ? "it is of those that end life" : "");
// 10.4: the verse can be read as asking for a bad house and hard company both; the English edition takes either, and so do we.
for (const g of GRAHAS.filter((x) => x !== "Ke")) period(g, "10.4", "longevity", "death- In its period, or its share of another's, life is in danger.", (k) => { const why = MENACE(k, g), b = near(k, g, (x) => k.hard(x)); return say(why && k.unable(g) && (k.dusthana(g) || b.length), `${k.put(g)}, without strength; ${why}`, g); });
for (const g of VIM_ORDER) period(g, "10.5", "longevity", "death- Its period, as lord of the third, fifth or seventh star from the birth star, is to be feared.", (k) => { const n = [3, 5, 7].find((x) => VIM_ORDER[(k.star("Mo") + x - 1) % 9] === g); return say(n, `${k.name(g)} rules the ${th(n ?? 0)} star from the birth star`, g, "Mo"); });
for (const g of GRAHAS) period(g, "10.7", "longevity", "death- The period of a planet in its fall, or lost in the Sun's light, is deadly.", (k) => say(k.fallen(g) || (g !== "Su" && SEVEN.includes(g) && k.combust(g)), `${k.put(g)}, ${k.fallen(g) ? "in its fall" : "lost in the Sun's light"}`, g));

// How and where life ends (chapter 11)
for (const [g, how] of [["Su", "fire"], ["Mo", "water"], ["Ma", "a weapon"], ["Me", "fever"], ["Ju", "an illness no one can name"], ["Ve", "thirst"], ["Sa", "hunger"]] as [Graha, string][]) w("11.1", "longevity", `death- Life ends by ${how}.`, `${g} in 8`);
const BY: Record<string, string> = { Su: "bile, in the bones", Mo: "wind and phlegm, in the blood", Ma: "bile, in the marrow", Me: "all three humours, in the skin", Ju: "phlegm, in the fat", Ve: "phlegm and wind, in the seed", Sa: "wind, in the sinews" };
for (const g of SEVEN) w("11.2", "longevity", `death- Life ends by an illness of ${BY[g]}.`, (k) => say(k.sees(g, k.at(8)) && k.strongest(k.seenBy(k.at(8))) === g, `${k.name(g)} looks at the eighth`, g));
for (const g of SEVEN) w("11.6", "longevity", `death- Life ends by an illness of ${BY[g]}.`, (k) => say(!k.seenBy(k.at(8)).length && !k.in(8).length && k.lord(8) === g, `no planet is in the eighth or looks at it; ${k.name(g)} rules it`, g));
for (const g of SEVEN.filter((x) => x !== "Sa")) w("11.8", "longevity", `death- Life ends by an illness of ${BY[g]}.`, `Sa with ${g}`);
for (const [who, at, how] of [["Su/Ma", "11.9", "a sore from bad blood on the right side"], ["Mo", "11.9", "loose bowels"], ["Me", "11.9", "trembling"], ["Ju", "11.10", "swelling of the feet and pain on the right side"], ["Ve", "11.10", "wasting and swelling"]]) w(at, "longevity", `death- Life ends by ${how}.`, `Sa seen ${who}`);
w("11.10", "longevity", "death- Life ends by cough and hard breathing, after a long illness.", "Sa unseen Su Mo Ma Me Ju Ve");
w("11.11", "longevity", "death- Life ends by pain and weakness in the joints.", "Sa with Ra");
w("11.11", "longevity", "death- Life ends with the mind astray.", (k) => say(withGulika(k, "Sa"), `Gulika is with Saturn in ${k.signName(k.sign("Sa"))}`, "Sa"));
for (let s = 0; s < 12; s++) w("11.5", "longevity", `death- The last illness settles ${inLimb(s)}.`, `H8 sign ${SIGN[s]}`);
for (const [g, how] of [["Su", "fever"], ["Mo", "an illness of water, such as swelling"], ["Ma", "boils and heat"], ["Me", "wind"], ["Ju", "a lump in the belly and pain in the limbs"], ["Ve", "swelling, water trouble and wasting"], ["Sa", "cough and hard breathing"]] as [Graha, string][]) w("11.14", "longevity", `death- Life ends by ${how}.`, (k) => say(LORDS[k.varga(3, "Sa")] === g, `Saturn is in the ${th(k.third("Sa"))} third of ${k.signName(k.sign("Sa"))}, ruled by ${k.name(g)}`, "Sa", g));
w("11.14", "longevity", "death- Life ends by poison.", (k) => { const g = LORDS[k.varga(3, "Sa")]; return say(k.joined(g, "Ra"), `${k.name(g)}, lord of the third of a sign that holds Saturn, is with Rahu`, "Sa", g, "Ra"); });
w("11.15", "longevity", "death+ The end is peaceful, with children, friends and kin near.", (k) => say((k.strong("Sa") || k.host("Sa") === "Ju" || GENTLE.includes(LORDS[k.nav("Sa")])) && !k.fallen("Sa") && !k.inFoeSign("Sa"), `${k.put("Sa")}, ${k.strong("Sa") ? "in a place of its own strength" : k.host("Sa") === "Ju" ? "in Jupiter's sign" : "in a gentle planet's ninth-part"}`, "Sa"));
w("11.15", "longevity", "death- The end comes in sorrow, away from kin.", "Sa fallen | Sa foe; Sa host Su/Mo/Ma/Me/Ve/Sa");
w("11.15", "longevity", "death- Life ends by the bite of a snake.", (k) => say(SERPENT.includes(third(k, "Sa")) && (k.joined("Sa", "Ra") || k.more.gulika === k.sign("Sa")), `Saturn is in a serpent's third, in ${k.signName(k.sign("Sa"))}, with ${k.joined("Sa", "Ra") ? "Rahu" : "Gulika"}`, "Sa"));
const dark = (k: Kit) => k.joined("Sa", "Ra") || (k.more.gulika !== undefined && (k.more.gulika === k.sign("Sa") || k.sees("Sa", k.more.gulika)));
w("11.16", "longevity", "death- Life ends in fire.", "Sa with Ma/Su; Sa sign Ar Le Sc", (k) => say(dark(k), `Saturn is tied to ${k.joined("Sa", "Ra") ? "Rahu" : "Gulika"}`, "Sa"));
w("11.16", "longevity", "death- Life ends by scalding water.", "Sa with Mo/Ve", (k) => say(dark(k), `Saturn is tied to ${k.joined("Sa", "Ra") ? "Rahu" : "Gulika"}`, "Sa"));
w("11.16", "longevity", "death- Life ends in water.", "Sa sign Ta Cn Li", (k) => say(dark(k), `Saturn is tied to ${k.joined("Sa", "Ra") ? "Rahu" : "Gulika"}`, "Sa"));
w("11.17", "longevity", "death- Life ends by wild beasts.", "Sa weak", (k) => say(BOAR.includes(third(k, "Sa")), `Saturn is in the boar's third of ${k.signName(k.sign("Sa"))}`, "Sa"));
w("11.17", "longevity", "death- Life ends by birds.", "Sa weak", (k) => say(VULTURE.includes(third(k, "Sa")), `Saturn is in the vulture's third of ${k.signName(k.sign("Sa"))}`, "Sa"));
for (const [g, kin] of [["Su", "father"], ["Mo", "mother"], ["Ma", "brother or sister"], ["Me", "kin"], ["Ju", "child"], ["Ve", "wife"]] as [Graha, string][]) w("11.17", "longevity", `death- The cause of the end is the ${kin}.`, `${g} in bad; ${g} weak`, (k) => say(k.more.gulika !== undefined && LORDS[k.more.gulika] === g, `${k.name(g)} rules ${k.signName(k.more.gulika ?? 0)}, the sign that holds Gulika`, g));
for (const [m, where] of [["movable", "in another country"], ["fixed", "in his own country"], ["dual", "on the road"]]) {
  w("11.34", "longevity travel", `death~ The end comes ${where}.`, `H8 ${m}`);
  w("11.35", "longevity travel", `death~ The end comes ${where}.`, (k) => { const g = k.strongest([k.lord(1), LORDS[k.nav("As")]]); return say(k.mode(g) === ["movable", "fixed", "dual"].indexOf(m), `${k.name(g)}, the stronger of the lords of the ascendant and of its ninth-part, is in ${k.signName(k.sign(g))}, a ${m} sign`, g); });
}

// The houses of a birth, by the strength of their lords (14.25-40)
const HOLDS = ["", "health, fame and success", "money, family, speech and learning", "brothers, courage and helpers", "mother, friends, land, home and vehicles", "children, good sense, merit and a glad mind", "the means to face foes, debts and wounds", "marriage and the partner", "long life and servants", "luck, duty, father and teachers", "work, command and support", "gains, wishes and elder brothers", "spending, and rest"];
const ABOUT = ["", "health fame", "wealth family learning", "siblings", "home mother", "children mind", "rivals", "marriage", "longevity", "fortune father", "work", "gains siblings", "release"];
as("lord");
for (let n = 1; n <= 12; n++) {
  const it = cap(HOLDS[n]), loss = (t: string) => (n === 8 ? "death-" : "loss-") + `[${ABOUT[n]}] ${t}`, l = (k: Kit) => k.lord(n), mine = (is: (k: Kit, g: Graha) => boolean) => (k: Kit): Found => say(is(k, l(k)), `${k.putLord(n)}${k.able(l(k)) ? ", strong" : k.unable(l(k)) ? ", without strength" : ""}`, l(k));
  if (n !== 6 && n !== 12) w("14.25", ABOUT[n], `+ ${it}: all grow.`, (k) => { const s = k.at(n), g = near(k, s, (x) => x === l(k) || k.soft(x)); return say(g.length > 1 && !hards(k, s).some((x) => x !== l(k)), `house ${n}, ${k.signName(s)}, is joined or seen by ${k.names(g)}, and by no hard planet`, ...g); });
  if (![6, 8, 12].includes(n)) {
    w("14.39", ABOUT[n], `+ ${it}: had in full, and enjoyed.`, mine((k, g) => k.able(g) && !k.dusthana(g) && ![6, 8, 12].includes(k.h(g, k.at(n)))));
    w("14.39", ABOUT[n], loss(`${it}: little or none of it comes.`), mine((k, g) => k.unable(g) && k.dusthana(g)));
    w("14.40", ABOUT[n], `~ ${it}: they are there, but he does not enjoy them.`, mine((k, g) => k.able(g) && k.dusthana(g)));
    w("14.40", ABOUT[n], `~ ${it}: weak or flawed, but enjoyed.`, mine((k, g) => k.unable(g) && !k.dusthana(g)));
    w("14.30", ABOUT[n], loss(`${it}: this house is brought to ruin.`), (k) => { const r = ruin(k, n, [l(k)]); return say(r.length > 3, `house ${n}, ${k.signName(k.at(n))}: ${r.join("; ")}`, l(k)); });
  }
}
as(null);

// Gulika in the twelve houses (14.67-70)
const GULIKA = ["illness- Sickly, and marked by wounds.", "conduct- Foul of speech and badly dressed.", "~ Hates his brothers, and is bold.", "- Has no comfort, and fears foes.", "conduct- Speaks ill of his elders. || birth- Has no children.", "- Hates his own people.", "women- Brings harm to the wife. || conduct- Lust rules him.", "+ Sharp of wit. || illness- Many illnesses. || death- A short life, ended by poison, fire or a weapon.", "conduct- Without duty, penance or teachers.", "+ Of good name, and busy in the service of others.", "+ Brave, rich and lordly, with vehicles and many servants.", "- Troubled by bad dreams. || illness- Bad nails, and a maimed limb."];
const GULIKA_ON = ["health", "character", "siblings", "home", "children", "rivals", "marriage", "longevity", "fortune", "work fame", "gains wealth", "mind"];
as("house");
GULIKA.forEach((t, i) => w(["14.67", "14.67", "14.67", "14.68", "14.68", "14.68", "14.69", "14.69", "14.69", "14.70", "14.70", "14.70"][i], GULIKA_ON[i], t, (k) => say(k.more.gulika === k.at(i + 1), `Gulika is in ${k.signName(k.at(i + 1))}, house ${i + 1}`)));

// The five shadow points again, for a birth (14.72-79)
SHADES.forEach((x) => x[3].forEach((t, i) => { if (t) w(`14.${x[1](i + 1)}`, SHADE_ON[i], t, shade(x, i)); }));
as(null);

// What a planet gives in its period, by where it stands at birth (14.89-97), and the four ages of the signs (16.123-126)
for (const g of GRAHAS) { const [at, bad, fine] = GIVES[g]; period(g, at, "fortune", bad.replace(/It troubles/, "Its period troubles"), placed(g, ill, "ill placed")); period(g, at, "fortune", fine.replace(/It gives/, "Its period gives"), placed(g, well, "well placed")); }
AGES.forEach(([signs, text, age], i) => {
  w(["16.123", "16.124", "16.125", "16.125"][i], "wealth", text, (k) => say(signs.includes(k.sign("As")), `${k.signName(k.sign("As"))} rises, a sign of ${age}`));
  for (const g of GRAHAS) period(g, "16.126", "wealth", text.replace(/^(.) Money/, "$1 In its period money"), (k) => say(signs.includes(k.sign(g)), `${k.put(g)}, a sign of ${age}`, g));
});

// A child and the father (16.66-68), and rank (16.78)
w("16.66", "father", "+ Serves his father with love.", "L9 in 11", (k) => { const l = k.lord(9, "Mo"); return say(k.h(l, "Mo") === 11, `${k.name(l)}, lord of the ninth from the Moon, is in the eleventh from her`, l, "Mo"); });
w("16.66", "father", "+ Is like his father in work, learning and ways.", "L1 in 9 | L1 with Su/L9");
w("16.68", "father", "death- Is not near his father at the end.", (k) => { const l = k.lord(9), g = ([l, "Su"] as Graha[]).filter((x) => [8, 12].includes(k.h(x))); return say((k.at(9) % 3 === 0 || k.mode(l) === 0) && g.length, `the ninth house is ${k.signName(k.at(9))}; ${puts(k, [...new Set([l, ...g])])}`, l, ...g); });
w("16.68", "father", "death- Hears on the road of his father's end.", (k) => { const l = k.lord(9), g = ([l, "Su"] as Graha[]).filter((x) => [8, 12].includes(k.h(x))); return say(k.at(9) % 3 === 2 && k.mode(l) !== 0 && g.length, `the ninth house is ${k.signName(k.at(9))}; ${puts(k, [...new Set([l, ...g])])}`, l, ...g); });
w("16.68", "father", "death+ Is at his father's side at the end.", "H9 fixed; H9 touch soft | H9 touch L9");
const firstQuarters = (k: Kit) => [...new Set((["Su", "Mo", "Ma", k.lord(1), k.lord(10)] as Graha[]).map((g) => (["Ma", "Su", "Ju"] as Graha[])[k.star(g) % 3]))];
const rank = (houses: number[]) => (k: Kit): Found => { const g = firstQuarters(k); return say(g.every((x) => houses.includes(k.h(x))), `the first quarters of the stars that hold the Sun, the Moon, Mars and the lords of the first and tenth are ruled by ${k.names(g)}: ${puts(k, g)}`, ...g); };
w("16.78", "work fame", "+ Headship, or a high place, comes early.", rank([1, 5, 9, 11])); w("16.78", "work fame", "- Headship does not come.", rank([6, 8, 12])); w("16.78", "work fame", "~ Headship comes, but late.", rank([2, 3, 4, 7, 10]));

export const RULES: BookRule[] = done();

/*
 * Left out, and why.
 *
 * Not in our sources: chapters 17 to 32, the second part. It holds the fuller treatment of the houses, of marriage and matching, children, kings and contests, rain and crops, lost charts of birth,
 * and the periods read from Ashtakavarga. Nothing is supplied from memory: where a question of marriage, a child, a journey, a contest or a loss is answered above, it is by what chapters 2 to 16 say.
 * Of rain, and of Pataki (the flag wheel), these chapters have nothing to read from a chart.
 *
 * Not for a chart: chapters 1, 3, 4, 5 and 7 (the astrologer's training, how the sign is touched, omens, how the points are reckoned); 2.1-15 and 2.22-75 (place, breath, touch), 2.101-114 (letters, standing and seat);
 * 6.1-23 and 6.25-27 (the threads: see deep/prashna.ts); 8.32-36 (the gold piece); 12.24-30, 12.33-45 and 12.51-62 (signs and treatment of madness and fits); 13.1-6, 13.25-26; 16.20-35 and 16.42-51 (breath, letters, betel leaves).
 *
 * Needs the degree, star or ninth-part of Gulika, or the hour, which a Kit does not carry: most of 2.16-20 (joints of days, stars and signs, eclipses, Gulika rising, the hot and the poison hours), 6.28-39 and 6.41-60 (the three, four and five longitudes added), 8.37-39, 8.41, 8.43-56, 8.64-66, 9.13-17, 9.41, 10.37-52,
 * 11.12-13, 11.26-33, 11.36-39, 16.25-28, 16.80-122 (the wheels of Yogini and Mrityu, and the blemishes reckoned from stars).
 *
 * Needs a second chart, a star of onset, or the sky of another day: 2.19 (the asker's own stars), 9.43-44, 10.8-36, 10.53-58, 13.13, 13.16-22, 14.49, 16.64-65, 16.67, 16.69-77.
 *
 * Left out by rule: spirits, curses, spells, caste, and the rites against them (2.77-78, 11.18, 12.48-49, 13.29-39, 14.76 in part, 14.101-103, 15.8 to the end); what tells the sex or the making of an unborn child (2.57-58, 14.78 in part);
 * lines that shame women (2.79 in part). Of chapter 15 only the gods the planets stand for are kept (deityOf).
 *
 * Read only in part, for the text is unclear or our two sources differ: 2.84-90 (which ninth-parts are mineral, root and living: by the sign, or counted in threes; only the creeping signs are plain), 9.25 (the boar's third of Scorpio),
 * 12.50 (the gloss lets the Sun or Mars alone, ill placed, bring the falling sickness, which would be said of far too many), 14.77 (Chapa in the fifth), 16.79 (the star groups of rank).
 *
 * Definitions, used in the rules above but not rules themselves: 9.18-23, 9.26-35, 9.42-59, 11.3-4, 12.1-4, 12.9-12, 12.17-21, 12.78-86, 14.3-24, 14.31, 14.33, 14.35, 14.37, 14.47-48, 14.50, 14.65-66, 14.98, 14.115, 14.119.
 *
 * Read together with a neighbour and cited under it, or only leading up to it: 2.80, 2.86, 8.1-2, 8.7-12, 8.19, 8.21, 9.1-6, 9.75, 10.1-3, 10.6, 11.7, 11.19-20, 12.15, 12.65-66, 12.76, 14.1, 14.28, 14.71-72, 14.80, 14.84, 14.87, 14.89, 14.108, 14.114,
 * 16.1, 16.3, 16.7, 16.10-11, 16.13, 16.52, 16.54, 16.60.
 */
