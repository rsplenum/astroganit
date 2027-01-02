/**
 * Daivajna Vallabha, a short book of questions that gives Varahamihira as its author (Sanskrit, 15 chapters). It reads the sky of the moment a question is asked, and nothing else:
 * there are no rules here for the chart of a birth. Verse numbers are those of library/dvallabha.json. Worked from the Sanskrit. Where a line is damaged, its sense was checked against the
 * two books in our library that say the same things, the Shatpanchashika and the Yoga Yatra.
 *
 * How it is read. Houses are counted from the rising sign; the book knows no touched sign. It never places Rahu or Ketu in a house, so "gentle" and "hard" planets here are always of the seven.
 * Gentle and hard signs are those of gentle and hard lords by nature. The human signs are Gemini, Virgo, Libra and Aquarius (2.24), the four-footed Aries, Taurus, Leo and Sagittarius (5.9), the watery Cancer, Capricorn and Pisces (11.3).
 *
 * Numbers that are ours. The verses say "gentle planets" and "hard planets" and name no number. Where they give them several houses, two are asked for; where one house, one, with no planet of the other sort beside it.
 * Of planets of any sort (6.1), three. A named list of planets must be whole, unless the verse says that one is enough or gives each its own effect. The full Moon is one at least 150 degrees from the Sun.
 *
 * What a question is about decides who hears a rule. Of rain, a dream, a meal, or what is in the mind, our list of matters has nothing, so those rules are under "any" and say what they speak of.
 */
import { LIMBS, MATTERS } from "../deep/prashna.ts";
import { cond, say, type Fact, type Found } from "./facts.ts";
import { Kit, LORDS, mod, ORDINAL, SEVEN, yes, type Graha, type Reason } from "./kit.ts";
import { marked } from "./marks.ts";
import type { AskRule, Question } from "./prasna.ts";
import type { Grave, Topic } from "./rule.ts";

// ---------------------------------------------------------------- how a rule is written
type Part = string | ((k: Kit, q: Question) => Found);
const HOME: Record<Grave, Topic[]> = { death: ["longevity"], illness: ["health"], loss: ["fortune"], conduct: ["character"], birth: ["children"], women: ["marriage"] };
const TONES = { "+": "good", "-": "hard", "~": "mixed" } as const;
const asked: AskRule[] = [];
function ask(at: string, about: string, topics: string, text: string, ...parts: Part[]) {
  const tests = parts.map((p) => (typeof p === "string" ? cond(p) : p));
  const when = (q: Question): Reason | null => {
    const by: Graha[] = [], because: string[] = [];
    for (const t of tests) { const r = t(q.k, q); if (!r) return null; by.push(...r.by); because.push(...("because" in r ? r.because : [r.text])); }
    return yes(by, ...new Set(because.filter(Boolean)));
  };
  for (const part of text.split("||")) {
    const m = /^\s*(death|illness|loss|conduct|birth|women)?([+\-~])(?:\[([a-z ]+)\])?\s+(.+?)\s*$/s.exec(part); if (!m) throw new Error(`dvallabha.${at}: cannot read "${part}"`);
    const grave = m[1] as Grave | undefined, t = m[3] ? (m[3].split(" ") as Topic[]) : grave ? HOME[grave] : (topics.split(" ") as Topic[]);
    asked.push(marked({ id: "", at, about: about.split(" "), tone: TONES[m[2] as "+"], ...(grave ? { grave } : {}), topics: t, says: m[4], when }));
  }
}

// ---------------------------------------------------------------- words this book uses
const ANGLE = [1, 4, 7, 10], OPEN = [1, 4, 5, 7, 9, 10], RISING = [3, 6, 11], HEAD_FIRST = [2, 4, 5, 6, 7, 10, 11], BACK_FIRST = [0, 1, 3, 8, 9], HUMAN = [2, 5, 6, 10], FOOTED = [0, 1, 4, 8], WATER = [3, 9, 11], KIND = ["a movable", "a fixed", "a dual"], GENTLE: Graha[] = ["Me", "Ju", "Ve"];
const some = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`, houses = (at: number[]) => (at.length > 1 ? `houses ${at.slice(0, -1).join(", ")} and ${at.at(-1)}` : `house ${at[0]}`);
const the = (k: Kit, g: Graha) => (g === "Su" || g === "Mo" ? `the ${k.name(g)}` : k.name(g)), all = (k: Kit, g: Graha[]) => { const n = g.map((x) => the(k, x)); return n.length > 1 ? `${n.slice(0, -1).join(", ")} and ${n.at(-1)}` : n.join(""); };
const puts = (k: Kit, g: Graha[]) => g.map((x) => k.put(x)).join("; ");
const among = (k: Kit, at: number[], ok: (g: Graha) => boolean, of: Graha[] = SEVEN) => of.filter((g) => at.includes(k.h(g)) && ok(g));
const softs = (k: Kit, at: number[], of: Graha[] = SEVEN) => among(k, at, (g) => k.soft(g), of), hards = (k: Kit, at: number[]) => among(k, at, (g) => k.hard(g));
/** So many gentle (or hard) planets in these houses. For one house: one, and none of the other sort beside it. */
const S = (at: number | number[], least?: number) => (k: Kit): Found => { const one = typeof at === "number", list = one ? [at] : at, g = softs(k, list); return say(g.length >= (least ?? (one ? 1 : 2)) && !(one && hards(k, list).length), puts(k, g), ...g); };
const H = (at: number | number[], least?: number) => (k: Kit): Found => { const one = typeof at === "number", list = one ? [at] : at, g = hards(k, list); return say(g.length >= (least ?? (one ? 1 : 2)) && !(one && softs(k, list).length), puts(k, g), ...g); };
const noS = (...at: number[]) => (k: Kit): Found => say(!softs(k, at).length, `no gentle planet in ${houses(at)}`), noH = (...at: number[]) => (k: Kit): Found => say(!hards(k, at).length, `no hard planet in ${houses(at)}`);
type Spot = Graha | "As" | number;
const label = (k: Kit, x: Spot) => (x === "As" ? `${k.signName(k.sign("As"))}, the rising sign,` : typeof x === "number" ? k.signName(x) : k.put(x));
const eyes = (k: Kit, x: Spot, soft: boolean) => k.seenBy(x).filter((g) => k.soft(g) === soft), near = (k: Kit, x: Spot, soft: boolean) => k.touching(x).filter((g) => k.soft(g) === soft);
/** Looked at, or joined or looked at, by gentle or hard planets. */
const seenSoft = (x: Graha | "As") => (k: Kit): Found => { const g = eyes(k, x, true); return say(g.length, `${label(k, x)} is seen by ${all(k, g)}`, ...g); }, seenHard = (x: Graha | "As") => (k: Kit): Found => { const g = eyes(k, x, false); return say(g.length, `${label(k, x)} is seen by ${all(k, g)}`, ...g); };
const unseenSoft = (x: Graha | "As") => (k: Kit): Found => say(!eyes(k, x, true).length, `no gentle planet looks at ${x === "As" ? "the rising sign" : the(k, x)}`), unseenHard = (x: Graha | "As") => (k: Kit): Found => say(!eyes(k, x, false).length, `no hard planet looks at ${x === "As" ? "the rising sign" : the(k, x)}`);
const metSoft = (x: Graha | "As") => (k: Kit): Found => { const g = near(k, x, true); return say(g.length, `${label(k, x)} is joined or seen by ${all(k, g)}`, ...g); }, metHard = (x: Graha | "As") => (k: Kit): Found => { const g = near(k, x, false); return say(g.length, `${label(k, x)} is joined or seen by ${all(k, g)}`, ...g); };
const freeSoft = (x: Graha | "As") => (k: Kit): Found => say(!near(k, x, true).length, `no gentle planet joins or looks at ${x === "As" ? "the rising sign" : the(k, x)}`), freeHard = (x: Graha | "As") => (k: Kit): Found => say(!near(k, x, false).length, `no hard planet joins or looks at ${x === "As" ? "the rising sign" : the(k, x)}`);
const rises = (signs: number[], what: string) => (k: Kit): Found => say(signs.includes(k.sign("As")), `${k.signName(k.sign("As"))} rises, ${what}`);
const back = rises(BACK_FIRST, "a sign that comes up back first"), human = rises(HUMAN, "a human sign");
const hardSign = (s: number) => ["Su", "Ma", "Sa"].includes(LORDS[s]);
const full = (k: Kit) => k.gap("Su", "Mo") >= 150;
const ninth = (k: Kit) => Math.min(9, Math.floor((k.deg("As") * 3) / 10) + 1);
const navKind = (kind: number) => (k: Kit): Found => say(k.nav("As") % 3 === kind, `the ninth-part of ${k.signName(k.nav("As"))} rises, ${KIND[kind]} sign`);
/** One of several readings that the verse gives with "or". */
const either = (...ways: Part[][]): Part => { const all = ways.map((w) => w.map((p) => (typeof p === "string" ? cond(p) : p))); return (k, q) => { for (const w of all) { const got = w.map((t) => t(k, q)).filter((r): r is Reason | Fact => !!r); if (got.length === w.length) return { text: got.map((r) => ("because" in r ? r.because.join("; ") : r.text)).join("; "), by: got.flatMap((r) => r.by) }; } return null; }; };
/** The house of what is asked about, by this book's own lists (2.4-16): as in our list of matters, but study is in the fifth and a journey in the ninth. */
const matter = (q: Question) => ({ studies: 5, abroad: 9 })[q.matter ?? ""] ?? MATTERS.find((m) => m.id === q.matter)?.house ?? 11;
const ofMatter = (k: Kit, q: Question) => `what is asked about is in house ${matter(q)}, ${k.signName(k.at(matter(q)))}`;

// ---------------------------------------------------------------- 2. good or bad
/** Well placed as 2.21 has it: gentle planets in angles and trines, hard ones in the third, sixth and eleventh. */
const well = (k: Kit, g: Graha) => (k.soft(g) ? OPEN : RISING).includes(k.h(g));
ask("2.1", "any", "fortune", "+ What is wished for comes.", (k) => { const g = SEVEN.filter((x) => well(k, x)); return say(g.length >= 5, `${g.length} of the seven are well placed: ${puts(k, g)}`, ...g); });
ask("2.1", "any", "fortune", "- What is not wished for comes.", (k) => { const g = SEVEN.filter((x) => !well(k, x)); return say(g.length >= 5, `${g.length} of the seven are ill placed: ${puts(k, g)}`, ...g); });
const onMatter = (good: boolean): Part => (k, q) => { const s = k.at(matter(q)), l = k.lord(matter(q)), g = k.touching(s), up = g.filter((x) => x === l || k.soft(x)), down = g.filter((x) => x !== l && k.hard(x)), on = good ? up : down; return say(on.length && !(good ? down : up).length, `${ofMatter(k, q)}; it is joined or seen by ${all(k, on)}${good && on.includes(l) ? `; its lord is ${the(k, l)}` : ""}`, ...on); };
ask("2.2", "any", "fortune", "+ What is asked about grows.", onMatter(true)); ask("2.2", "any", "fortune", "- What is asked about shrinks.", onMatter(false));
const aroundMatter = (good: boolean): Part => (k, q) => { const from = k.at(matter(q)), at = (soft: boolean) => SEVEN.filter((g) => [2, 4, 7, 10, 12].includes(k.h(g, from)) && k.soft(g) === soft); return say(at(good).length > 1 && !at(!good).length, `${ofMatter(k, q)}; from there ${at(good).map((g) => `${the(k, g)} is in the ${ORDINAL[k.h(g, from)]}`).join(", ")}`, ...at(good)); };
ask("2.2", "any", "fortune", "+ What is asked about grows.", aroundMatter(true)); ask("2.2", "any", "fortune", "- What is asked about shrinks.", aroundMatter(false));
const omens = (k: Kit) => { const s = k.sign("As"), n = k.signName(s), a = softs(k, [1]), b = hards(k, [1]); return { by: [...a, ...b], up: [HEAD_FIRST.includes(s) ? `${n} comes up head first` : "", hardSign(s) ? "" : `${n} is a gentle planet's sign`, a.length ? puts(k, a) : ""].filter(Boolean), down: [BACK_FIRST.includes(s) ? `${n} comes up back first` : "", hardSign(s) ? `${n} is a hard planet's sign` : "", b.length ? puts(k, b) : ""].filter(Boolean) }; };
ask("2.20", "any", "fortune", "+ It turns out well.", (k) => { const o = omens(k); return say(!o.down.length, o.up.join("; "), ...o.by); });
ask("2.20", "any", "fortune", "- It does not turn out well.", (k) => { const o = omens(k); return say(!o.up.length, o.down.join("; "), ...o.by); });
ask("2.20", "any", "fortune", "~ Good and bad come mixed; the stronger side gives more.", (k) => { const o = omens(k); return say(o.up.length && o.down.length, [...o.up, ...o.down].join("; "), ...o.by); });
ask("2.21", "any", "fortune", "+ Every aim is reached.", S(OPEN), H(RISING), noH(1, 4, 7, 8, 10));
ask("2.21", "any", "fortune", "- The aims are not reached.", H([1, 4, 7, 8, 10]), S([2, 3, 6, 8, 11, 12]), noH(...RISING));
// 2.22 "the lord of the first of the angles" is taken as the lord of the rising sign, whose friend may stand in an angle from it.
ask("2.22", "any", "fortune", "+ It turns out well.", (k) => { const l = k.lord(1), pals = among(k, ANGLE, (g) => g !== l && k.friend(l, g) === 1), own = k.h(l) === 1; return say(own || pals.length, own ? k.putLord(1) : `${puts(k, pals)}, ${pals.length > 1 ? "friends" : "a friend"} of the first lord, ${the(k, l)}`, l, ...pals); }, (k) => say(!hards(k, [...ANGLE, 8, 12]).filter((g) => g !== k.lord(1)).length, "no other hard planet in an angle, the eighth or the twelfth"));
ask("2.23", "any", "fortune gains", "+ Good comes, with gain and money.", human, seenSoft("As"), S(ANGLE, 1), H(RISING, 1));
ask("2.24", "any", "fortune", "+ Good is to be looked for.", human, S(1)); ask("2.24", "any", "fortune", "- No good comes of it.", H([11, 12])); ask("2.24", "any", "fortune", "- No good comes of it.", either([H(1)], ["Mo in 1"])); ask("2.24", "any", "fortune", "+ Good comes of it.", "Mo in 10");
ask("2.25", "any", "fortune", "+ What is asked about grows.", rises([...FOOTED, ...HUMAN], "a four-footed or a human sign"), seenSoft("As"), freeHard("As"));
ask("2.26", "any", "fortune", "+ It turns out well.", seenSoft("As"), seenSoft("Mo")); ask("2.26", "any", "fortune", "- It does not turn out well.", unseenSoft("As"), unseenSoft("Mo"));

// ---------------------------------------------------------------- 3. gain or no gain
const GAIN = "money gain";
ask("3.1", GAIN, "gains", "+ There is gain.", S([3, 5, 7, 11])); ask("3.1", GAIN, "gains", "- What comes is not what was wished for.", H([3, 5, 7, 11])); ask("3.1", "work money gain", "work", "+ A place or a post is gained.", S([7, 10])); ask("3.1", "money gain work", "fame wealth", "+ Honour and money come.", S([1, 2, 5]));
ask("3.2", GAIN, "gains", "+ A good thing comes through a woman, such as gain.", "Mo in 2 3 6 7 10 11", seenSoft("Mo")); ask("3.2", GAIN, "wealth", "loss- There is fear, and harm to body and money.", H([1, 3, 5, 8, 9]), noS(1, 3, 5, 8, 9)); ask("3.2", GAIN, "fame wealth", "+ Honour and plenty of money come.", S([1, 3, 5, 8, 9]), noH(1, 3, 5, 8, 9));
ask("3.3", GAIN, "gains", "+ Gain comes soon.", S(OPEN), H(RISING)); ask("3.3", GAIN, "gains", "- There is no gain.", S([2, 3, 6, 8, 11, 12]), H([1, 4, 5, 7, 9, 10]));
ask("3.4", GAIN, "wealth", "+ Money comes at once.", "Mo in 4; Su in 10", (k) => { const g = softs(k, [1, 7]); return say(g.length, puts(k, g), ...g); });
ask("3.5", "work home", "work home", "+ A place or a post is gained.", "As fixed"); ask("3.5", "work home", "work home", "- No place or post is gained.", "As movable"); ask("3.5", "work home", "work home", "~ A place or a post is gained by half.", "As dual");

// ---------------------------------------------------------------- 4. going and coming
const ROAD = "abroad traveller";
ask("4.1", ROAD, "travel", "- Nobody goes, and nobody comes.", "As fixed"); ask("4.1", ROAD, "travel", "+ The going, or the coming, is certain.", "As movable"); ask("4.1", ROAD, "travel", "~ The going, or the coming, is half done.", "As dual");
const five = (list: Graha[]) => (k: Kit) => list.filter((g) => k.h(g) === 1);
ask("4.2", "abroad", "travel", "+ The wished for journey starts soon.", "As movable", (k) => { const g = five(["Su", "Sa", "Ju", "Me", "Ve"])(k).filter((x) => !k.retro(x)); return say(g.length, puts(k, g), ...g); });
ask("4.2", "abroad", "travel", "- The journey does not start.", "As movable", (k) => { const g = five(["Sa", "Ju", "Me", "Ve"])(k); return say(g.length && k.h("Su") !== 1 && g.every((x) => k.retro(x)), `${puts(k, g)}, moving backward`, ...g); });
ask("4.3", ROAD, "travel", "- The one who sets out turns back on the road.", "As fixed", (k) => { const g = five(["Ju", "Me", "Ve", "Su"])(k); return say(g.length, puts(k, g), ...g); });
ask("4.4", "abroad", "travel", "+ The asker sets out soon.", "Su/Ju/Me/Ve in 11"); ask("4.4", "abroad", "travel", "- The asker turns back on the road.", "Su/Ju/Me/Ve in 12");
ask("4.5", "traveller", "travel", "- The one asked about does not come.", "As fixed; As seen Sa/Ju");
ask("4.7", ROAD, "travel", "- There is no going and no coming.", "Ve Ju Me in 2 12 | Ve Ju Me in 2 12 from Mo");
// 4.8 gives the months, 4.9 what the ninth-part of the same planet does to them.
([["as many months as the number of the house the strongest planet holds", 1], ["twice as many months as the number of the house the strongest planet holds", 2], ["three times as many months as the number of the house the strongest planet holds", 3]] as [string, number][]).forEach(([after, times], i) =>
  ask("4.9", "traveller", "travel", `~ The one who went away comes back after ${after}.`, (k) => { const g = k.strongest(SEVEN), n = k.h(g); return say(k.nav(g) % 3 === i, `${the(k, g)}, the strongest, is in house ${n}, in the ninth-part of ${k.signName(k.nav(g))}, ${KIND[i]} sign: ${some(n * times, "month")}`, g); }));

// ---------------------------------------------------------------- 5. will a rival come
const RIVAL = "contest";
ask("5.1", RIVAL, "rivals", "+ The other side turns back on the way.", H([5, 6])); ask("5.1", RIVAL, "rivals", "+ The other side comes close, and goes back beaten.", H(4));
ask("5.2", RIVAL, "rivals", "+ The other side is beaten.", "H4 sign Sc Pi Cn; H4 seen soft"); ask("5.2", RIVAL, "rivals", "+ The other side comes, and then runs.", (k) => say(FOOTED.includes(k.at(4)), `house 4 is ${k.signName(k.at(4))}, a four-footed sign`));
ask("5.3", "contest abroad", "rivals travel", "+ It goes very well for the one who goes out.", "As movable", S(1)); ask("5.3", "contest abroad", "rivals travel", "- It goes badly for the one who goes out.", "As movable", H(1));
ask("5.4", RIVAL, "rivals", "- The other side comes.", "Mo fixed", either(["As movable"], [navKind(0)])); ask("5.4", RIVAL, "rivals", "+ The other side goes away, or does not come.", "Mo movable", either(["As fixed"], [navKind(1)]));
ask("5.5", RIVAL, "rivals", "+ The other side comes, and turns back.", "Mo dual; As fixed"); ask("5.5", RIVAL, "rivals", "death+ The other side perishes.", "Me Ju Ve in 6");
ask("5.6", RIVAL, "rivals", "~ The other side neither goes nor comes.", "As fixed; As seen Ju/Sa"); ask("5.6", RIVAL, "rivals", "~ The two sides meet.", H([3, 5, 6]));
ask("5.7", RIVAL, "rivals", "+ The other side comes half the way and goes back.", "Mo movable; As dual"); ask("5.7", RIVAL, "rivals", "- The other side comes with double strength.", "Mo dual; As movable"); ask("5.7", RIVAL, "rivals", "+ The other side comes with double strength, and still loses.", "Mo dual; As movable", seenHard("As"));
ask("5.8", RIVAL, "rivals", "+ The other side, however fierce, does not come.", "Su Mo in 4"); ask("5.8", RIVAL, "rivals", "- The other side comes quickly.", "Ju Me Ve in 4");
ask("5.9", RIVAL, "rivals", "+ The other side does not hold its ground.", (k) => { const h = [1, 4].filter((n) => FOOTED.includes(k.at(n))); return say(h.length, h.map((n) => `house ${n} is ${k.signName(k.at(n))}`).join("; ")); });
ask("5.10", RIVAL, "rivals", "~ The other side stays in its own place and does not move.", "As fixed; Su/Ju in 1"); ask("5.10", RIVAL, "rivals", "- The two sides meet before long.", "As movable; Su/Ju in 1");
ask("5.11", RIVAL, "rivals", "- The other side comes quickly.", "Ju Ve in 2 3"); ask("5.11", RIVAL, "rivals", "+ The other side does not come.", "L1 L9 L10 Mo fixed");
ask("5.12", RIVAL, "rivals", "- The other side comes, in as many days as there are houses from the rising sign to the Moon.", (k) => { const n = k.h("Mo"); return say(n > 1 && !SEVEN.some((g) => k.h(g) > 1 && k.h(g) < n), `${k.put("Mo")}, and no planet stands between: ${n} days`, "Mo"); });

// ---------------------------------------------------------------- 6. someone away from home
const AWAY = "traveller";
ask("6.1", AWAY, "travel", "+ The one who is far away is coming.", (k) => { const g = among(k, [2, 3, 5], () => true); return say(g.length > 2, puts(k, g), ...g); }); ask("6.1", "lost traveller", "gains", "+ What was lost is found.", S([2, 3, 5])); ask("6.1", AWAY, "travel", "+ The one who is away comes soon.", "Ju Ve in 2 3 5");
ask("6.2", AWAY, "travel", "+ The one who is away comes.", "Ju in angle; Su/Mo/Ma/Me/Ve/Sa in 6 7"); ask("6.2", AWAY, "travel", "+ The one who is away comes.", "Me/Ve in 5 9");
ask("6.3", AWAY, "travel", "+ The traveller comes in comfort.", "Mo in 8", noH(...ANGLE)); ask("6.3", AWAY, "travel gains", "+ The traveller comes home well, and with gain.", S(ANGLE), noH(...ANGLE));
ask("6.4", AWAY, "travel", "death- The traveller is killed or held captive.", back, seenHard("As"), unseenSoft("As"));
// 6.4 "not so when gentle planets look" is carried over to the second half, as the Shatpanchashika has it (5.4).
ask("6.4", AWAY, "travel", "loss- The traveller is lost, has strayed, or has fallen from his place.", (k) => { const g = hards(k, [1, 3, 4, 6, 7, 10]).filter((x) => !eyes(k, x, true).length); return say(g.length > 1, `${puts(k, g)}, unseen by any gentle planet`, ...g); });
ask("6.5", AWAY, "travel", "+ The one who is away comes.", "Ju Ve in 2 3"); ask("6.5", AWAY, "travel", "+ The one who is away is sure to enter the house.", "Ju Ve in 4");
ask("6.6", AWAY, "travel", "+ The one who is far away comes, without doubt.", H(RISING), S(OPEN));
ask("6.7", AWAY, "travel", "loss- The traveller is held captive.", "Sa in 4 5 8 9", (k) => say(hardSign(k.sign("Sa")), `${k.signName(k.sign("Sa"))} is a sign of ${the(k, k.host("Sa"))}, a hard planet`, "Sa"), seenHard("Sa"));
ask("6.8", AWAY, "release", "loss- If the one asked about is held captive, he stays so.", "As fixed", S(1)); ask("6.8", AWAY, "release", "loss+ If the one asked about is held captive, he is soon free.", "As movable", H(1)); ask("6.8", AWAY, "release", "loss~ If the one asked about is held captive, he is free in the course of time.", "As dual");
ask("6.9", AWAY, "longevity", "death- The traveller dies on the road.", back, unseenSoft("As"), (k) => { const g = hards(k, [5, 7, 9]).filter((x) => k.seenBy(x).some((y) => k.friend(x, y) < 0)); return say(g.length, g.map((x) => `${k.put(x)}, seen by ${all(k, k.seenBy(x).filter((y) => k.friend(x, y) < 0))}, a foe by nature`).join("; "), ...g); });
// 6.10 "the place of the road" is the seventh in this book (15.1, 15.4).
ask("6.10", ROAD, "travel", "+ The road is free of trouble.", S(7)); ask("6.10", ROAD, "travel", "illness- There is fear, illness and hardship on the road.", H(1));
const first = (k: Kit) => { const n = Math.min(...SEVEN.map((g) => k.h(g))); return { n, g: SEVEN.filter((g) => k.h(g) === n) }; };
ask("6.11", AWAY, "travel", "~ The coming takes twelve days for each house from the rising sign to the first planet met.", (k) => { const { n, g } = first(k); return say(!g.some((x) => k.retro(x)), `${puts(k, g)}: ${12 * n} days`, ...g); });
ask("6.11", AWAY, "travel", "- The one who set out turns back.", (k) => { const { g } = first(k), r = g.filter((x) => k.retro(x)); return say(r.length, `${puts(k, r)}, the first planet met from the rising sign, moves backward`, ...r); });

// ---------------------------------------------------------------- 7. victory or defeat. The side that stays holds the third house to the eighth, the side that goes out the ninth to the second (7.2).
const STAY = [3, 4, 5, 6, 7, 8], OUT = [9, 10, 11, 12, 1, 2];
ask("7.1", RIVAL, "rivals", "~ The side that stays in its place wins.", S([1, 7, 10])); ask("7.1", RIVAL, "rivals", "- There is fear and defeat.", "Sa/Ma in 9"); ask("7.1", RIVAL, "rivals", "+ There is victory.", "Ju/Ve/Me in 9");
ask("7.2", RIVAL, "rivals", "~ The side that stays in its place wins.", S(STAY), noH(...STAY)); ask("7.2", RIVAL, "rivals", "~ The side that stays in its place is beaten.", H(STAY), noS(...STAY));
ask("7.2", RIVAL, "rivals", "~ The side that goes out wins.", S(OUT), noH(...OUT)); ask("7.2", RIVAL, "rivals", "~ The side that goes out is beaten.", H(OUT), noS(...OUT));
ask("7.3", RIVAL, "rivals", "~ It is good for the side that goes out, and bad for the place it goes against.", H([10, 11, 12]));
// 7.5 one letter decides whether gentle or hard planets stand in the angles, the eleventh and the twelfth. A treaty asks for gentle ones, and the Shatpanchashika has them (3.3).
ask("7.5", RIVAL, "rivals", "+ The two sides soon come to terms.", human, S(1), S([4, 7, 10, 11, 12], 1)); ask("7.5", RIVAL, "rivals", "- The two sides stay at odds.", (k) => { const g = SEVEN.filter((x) => k.hard(x) && k.mode(x) === 2); return say(g.length > 1, `in dual signs are ${puts(k, g)}`, ...g); });
ask("7.6", RIVAL, "rivals", "+ There is goodwill between the two.", either([S(ANGLE), noH(...ANGLE)], [human, seenSoft("As"), freeHard("As")])); ask("7.6", RIVAL, "rivals", "- There is ill will between the two.", either([H(ANGLE), noS(...ANGLE)], [human, seenHard("As"), freeSoft("As")]));
const pressed = (k: Kit) => { const g = hards(k, [1]), more = [...g, ...eyes(k, "As", false)].filter((x) => k.able(x)); return { g, more, big: g.length > 0 && more.some((x) => !g.includes(x) || g.length > 1) }; };
ask("7.7", RIVAL, "rivals", "- A great fight comes.", (k) => { const { g, more, big } = pressed(k); return say(big, `${puts(k, g)}; strong hard planets join or look at the rising sign: ${all(k, more)}`, ...g, ...more); });
ask("7.7", RIVAL, "rivals", "~ A fight comes, but a small one.", (k) => { const { g, big } = pressed(k); return say(g.length && !big, puts(k, g), ...g); }, seenSoft("As"));
// 7.9 by full sight Saturn in an angle never looks at the eighth, so for the second half his look is enough.
ask("7.9", RIVAL, "rivals", "- There is defeat.", "Su Sa in angle; Su seen Sa"); ask("7.9", RIVAL, "rivals", "death- There is death in the fight.", "Su in 8; Su seen Sa");
ask("7.10", RIVAL, "rivals", "- The asker is beaten.", either(["Su in 1; Mo in 8"], ["Su in 8; Mo in 1"]), "Su/Mo seen Ma; Su/Mo seen Sa");
ask("7.12", RIVAL, "rivals", "+ The rivals are beaten.", "Ma Sa in 1; Ju in 5; Su in 10; Ve Me in 10 11"); ask("7.13", RIVAL, "rivals", "+ There is victory.", "Ju in 1; Su in 6; Mo in 10");
ask("7.14", "contest work", "work", "+ An able helper is gained.", "Ju in 11; Sa Ma in 10"); ask("7.14", RIVAL, "rivals", "+ There is victory.", "Me in 4; Mo in 8; Ve in 7");
ask("7.15", RIVAL, "rivals", "+ There is victory.", "Ma in 10; Su in 11; Sa in 3; Mo in 6; Me Ju Ve in 1"); ask("7.16", RIVAL, "rivals", "+ Victory is clear.", "Ma Su Sa in 3", S(1)); ask("7.16", RIVAL, "rivals", "+ There is victory.", "Ju in 1", H([10, 11]));
ask("7.17", RIVAL, "rivals", "+ There is victory.", "Ma Sa in 6; Ju Mo in 1; Me Ve in 11; Su in 10");
ask("7.18", RIVAL, "rivals", "- There is defeat.", "Sa in 9; Mo in 5; Ma in 1"); ask("7.18", RIVAL, "rivals", "death- There is death in the fight.", "Mo Sa in 1; As seen Ma");
ask("7.19", RIVAL, "rivals", "death- There is death in the fight.", "Ma Sa in 8; Su in 1"); ask("7.19", RIVAL, "rivals", "death- The asker is killed in the fight.", "Mo in 3 8 11; Mo with Su");
ask("7.20", RIVAL, "rivals", "death- The one who goes out against his rivals is killed.", "Ma Me Sa in 7"); ask("7.20", RIVAL, "rivals", "death- The rivals grow in strength, and hunger kills.", "Ma Ve in 1");
ask("7.22", RIVAL, "rivals", "death-[children rivals] The asker's child is killed.", (k) => { const a = hards(k, [1]), b = hards(k, [5]); return say(a.length && b.length, puts(k, [...a, ...b]), ...a, ...b); }); ask("7.22", RIVAL, "rivals", "- There is defeat once more.", "Mo Ma in 1; As seen Sa");
ask("7.23", RIVAL, "rivals", "death- For the one who goes out to fight there is fear, defeat and death.", either(["Mo in 7 8; Su in 1"], ["Su in 7 8; Mo in 1"]));
ask("7.24", RIVAL, "rivals", "loss- The fight brings captivity, ruin and harm.", "Mo in 8", (k) => { const g = hards(k, [1, 2, 3, 4, 7, 10]).filter((x) => k.unable(x)); return say(g.length > 1, `without strength are ${puts(k, g)}`, ...g); });
ask("7.25", RIVAL, "rivals", "- One's own side splits.", "Ma Mo in 7; Me Su in 1"); ask("7.25", RIVAL, "rivals", "- There is defeat.", "Ma Sa in 7; Me Su in 1");
ask("7.27", RIVAL, "rivals", "death- The one who leads the fighters is killed.", "Su Sa in 1; As seen Ma; Mo in 7", (k) => say(GENTLE.every((g) => !k.able(g)), `not strong are ${puts(k, GENTLE)}`, ...GENTLE));
ask("7.29", "contest any", "fortune", "+ Every aim is reached.", rises(HEAD_FIRST, "a sign that comes up head first"), metSoft("As"), freeHard("As"), (k) => say(!hardSign(k.nav("As")), `the ninth-part of ${k.signName(k.nav("As"))} rises, a gentle planet's sign`), (k) => { const g = SEVEN.filter((x) => k.soft(x) && k.able(x)); return say(g.length, `${all(k, g)} ${g.length > 1 ? "are" : "is"} strong`, ...g); });
ask("7.29", "contest any", "fortune", "- What comes is not what was wished for.", back, metHard("As"), freeSoft("As"), (k) => say(hardSign(k.nav("As")), `the ninth-part of ${k.signName(k.nav("As"))} rises, a hard planet's sign`));

// ---------------------------------------------------------------- 8. will the sick recover
const SICK = "health", GROW = "Mo in 3 6 10 11";
ask("8.2", SICK, "longevity", "death- The sick one dies.", back, "Mo in 8", either([H(ANGLE)], [(k) => { const g = eyes(k, "Mo", false).filter((x) => k.able(x)); return say(g.length, `the Moon is seen by ${all(k, g)}, strong`, ...g); }]));
ask("8.3", SICK, "health", "illness- The illness is a painful one, without doubt.", either(["Mo in 1", seenHard("Mo")], ["Me in 1", seenHard("Me")]));
ask("8.4", SICK, "health", "+ It turns out well for the sick one.", GROW, (k) => { const g = among(k, [5, 7, 8], (x) => k.soft(x), GENTLE), bad = SEVEN.filter((x) => k.hard(x) && eyes(k, x, true).length); return say(g.length > 1 && bad.length, `${puts(k, g)}; seen by gentle planets are ${all(k, bad)}`, ...g, ...bad); });
ask("8.5", "traveller health", "health", "illness- The one who is away is ill.", "Sa in 9", metHard("Sa"), freeSoft("Sa")); ask("8.5", SICK, "longevity", "death- The sick one is sure to die.", "Sa in 6 8", metHard("Sa"), freeSoft("Sa"));
ask("8.6", "health traveller", "health", "+ The one who fell ill far from home gets well.", GROW, either([(k) => { const g = softs(k, [...OPEN, 8], GENTLE); return say(g.length > 1, puts(k, g), ...g); }], [seenSoft("As")]));
ask("8.7", SICK, "health", "+ The sick one is free of the illness.", either([(k) => say(k.h("Mo") === 1 && full(k), `${k.put("Mo")}, full`, "Mo"), "Mo seen Ju"], ["Ju Ve in angle"]));
ask("8.8", SICK, "health", "illness~ The illness neither kills nor goes.", "As fixed"); ask("8.8", SICK, "health", "death~ The illness comes to an end, by recovery or by death.", "As movable"); ask("8.8", SICK, "health", "illness~ The illness is half stayed and half changed.", "As dual");

// ---------------------------------------------------------------- 9. will a lost thing be found
const LOST = "lost", home = (k: Kit) => k.mode("As") === 1 || k.nav("As") % 3 === 1 || k.vargottama("As"), navWord = (k: Kit) => `the ninth-part of ${k.signName(k.nav("As"))} in ${k.signName(k.sign("As"))} rises`;
ask("9.1", LOST, "fortune", "~ The thing is still there, and one of the asker's own people took it.", (k) => say(home(k), navWord(k))); ask("9.1", LOST, "fortune", "- Someone from outside took it.", "As movable", (k) => say(!home(k), navWord(k)));
ask("9.2", LOST, "fortune", "~ A neighbour took it.", "As dual"); ask("9.2", LOST, "fortune", "- It has been moved elsewhere.", "As movable"); ask("9.3", LOST, "fortune", "- It has been taken out of the house.", "As dual");
const men: Graha[] = ["Su", "Ma", "Ju"], oddSeen = (is: boolean) => (k: Kit): Found => { const g = men.filter((x) => k.sees(x, "As")); return say(is ? k.odd("As") && g.length : !k.odd("As") && !g.length, `${k.signName(k.sign("As"))}, ${k.odd("As") ? "an odd" : "an even"} sign, rises, ${g.length ? `seen by ${all(k, g)}` : "seen by none of the Sun, Mars and Jupiter"}`, ...g); };
ask("9.3", LOST, "fortune", "~ The thief is a man.", oddSeen(true)); ask("9.3", LOST, "fortune", "~ The thief is a woman.", oddSeen(false));
for (const [g, age] of [["Mo", "hardly more than an infant"], ["Ma", "a young child"], ["Me", "of school age"], ["Ve", "in early youth"], ["Ju", "of middle age"], ["Su", "old"], ["Sa", "very old"]] as [Graha, string][])
  ask("9.5", LOST, "fortune", `~ The thief is ${age}.`, (k) => { const on = k.in(7, "As", SEVEN).filter((x) => !k.unable(x)); return say(on.length && k.strongest(on) === g, `${k.put(g)}${on.length > 1 ? ", the strongest there" : ""}`, g); });
ask("9.6", LOST, "fortune", "illness~ The thief is blind.", "As sign Le; Su Mo in 1; As seen Sa Ma"); ask("9.6", LOST, "fortune", "illness~ The thief does not see with the left eye.", "Mo in 12"); ask("9.6", LOST, "fortune", "illness~ The thief does not see with the right eye.", "Su in 12");
const limb = (k: Kit) => LIMBS[k.at(6)], onLimb = (k: Kit) => `the sixth house, ${k.signName(k.at(6))}, is the sign of the ${limb(k).replace(/^below the /, "part below the ")}`;
ask("9.7", LOST, "fortune", "illness~ The thief has the mark of a wound on the part of the body that the sixth sign rules.", H(6), (k) => say(hardSign(k.at(6)), onLimb(k)));
(["~ It was stolen, and is at the front of the house.", "~ It was dropped, and is inside the house.", "~ It was forgotten, and is at the back of the house."]).forEach((text, i) => ask("9.8", LOST, "fortune", text, (k) => say(k.third("As") === i + 1, `the ${["first", "middle", "last"][i]} third of ${k.signName(k.sign("As"))} rises`)));
const QUARTER: Partial<Record<Graha, string>> = { Su: "east", Ve: "south-east", Ma: "south", Sa: "west", Mo: "north-west", Me: "north", Ju: "north-east" };
const way = (k: Kit): { to: string; why: string; by: Graha[] } => { const on = among(k, ANGLE, () => true); if (!on.length) { const s = k.sign("As"); return { to: ["east", "south", "west", "north"][s % 4], why: `no planet is in an angle, and ${k.signName(s)} rises`, by: [] }; } const g = k.strongest(on); return { to: QUARTER[g]!, why: `${k.put(g)}${on.length > 1 ? ", the strongest in the angles" : ""}`, by: [g] }; };
for (const to of ["east", "south-east", "south", "west", "north-west", "north", "north-east"]) ask("9.9", LOST, "fortune", `~ It went to the ${to}.`, (k) => { const w = way(k); return say(w.to === to, w.why, ...w.by); });
const FOUND = "+ What was lost is got back.", SOON = "+ What was lost is soon got back.", fullRises = (k: Kit): Found => say(k.h("Mo") === 1 && full(k), `${k.put("Mo")}, full`, "Mo");
ask("9.10", LOST, "gains", FOUND, "Ve in 2; Ju in 12");
ask("9.11", LOST, "gains", SOON, either([fullRises], [rises(HEAD_FIRST, "a sign that comes up head first"), S(1), seenSoft("As")], [(k) => { const g = softs(k, [11]).filter((x) => k.able(x)); return say(g.length, `${puts(k, g)}, strong`, ...g); }]));
ask("9.12", LOST, "gains", "+ The stolen thing is got back, without doubt.", either([S([2, 3, 4], 1), noH(2, 3, 4)], [S([4, 7, 10])]));
ask("9.13", LOST, "gains", FOUND, fullRises, "Mo seen Ju/Ve");
ask("9.14", LOST, "gains", "+ The stolen thing is got back.", either([fullRises], ["Ju/Ve/Me in 1"], [S(7)]));
ask("9.15", LOST, "gains", "+ The lost thing is sure to be got back.", S([2, 3, 5, 6], 1), noH(2, 3, 5, 6));
ask("9.16", LOST, "gains", "- What is lost is gone for good.", (k) => say(hardSign(k.sign("As")), `${k.signName(k.sign("As"))} rises, a hard planet's sign`), seenHard("As"), unseenSoft("As")); ask("9.16", LOST, "gains", FOUND, (k) => say(!hardSign(k.sign("As")), `${k.signName(k.sign("As"))} rises, a gentle planet's sign`), seenSoft("As"), unseenHard("As"));
ask("9.17", LOST, "gains", "- What is lost is gone for good.", either([(k) => { const s = k.at(7), g = near(k, s, false); return say([4, 7, 10].includes(s) && k.vargottama("As") && g.length, `${k.signName(s)}, in its own ninth-part, is the seventh, joined or seen by ${all(k, g)}`, ...g); }], ["Ma in 8; Ma able; Ma navown"]));

// ---------------------------------------------------------------- 10. what is in the mind or in the closed hand
const MIND = "any", THING = "lost any";
const thinks = (of: string) => `~ The asker has ${of} in mind.`;
ask("10.1", MIND, "mind", thinks("someone young and unmarried"), either(["Mo in 1; Mo seen Me"], ["Me in 1; Me seen Mo"])); ask("10.1", MIND, "mind", thinks("an old person"), "Sa in 1"); ask("10.1", MIND, "mind", thinks("a grown person with children"), "Su/Ju in 1"); ask("10.1", MIND, "mind", thinks("a person in the prime of youth"), "Ve/Ma in 1");
for (const [n, at, whom] of [[1, "10.3", "someone just like himself"], [3, "10.3", "a brother or sister"], [5, "10.3", "a child"], [4, "10.3", "the mother or a sister"], [6, "10.3", "a rival"], [7, "10.4", "a wife or husband"], [9, "10.4", "a person who lives by duty and faith"], [10, "10.4", "a teacher"]] as [number, string, string][])
  ask(at, MIND, "mind", thinks(whom), (k) => { const g = k.strongest(SEVEN); return say(k.h(g) === n, `${k.put(g)}, the strongest planet`, g); });
// 10.5 "fallen from the tenth", or the seventh, is a planet that has just passed on into the house after it: in its first third, by our measure.
const past = (k: Kit, house: number) => among(k, [house], (g) => k.third(g) === 1);
ask("10.5", MIND, "mind travel", "~ The asker has a journey to a far place in mind.", "As movable", navKind(0), (k) => { const g = past(k, 11); return say(g.length, `${puts(k, g)}, just past the tenth`, ...g); });
ask("10.5", "traveller any", "mind travel", "~ The asker has someone's return in mind, and he is on his way back.", "As movable", navKind(0), (k) => { const g = past(k, 8).filter((x) => !k.retro(x)); return say(g.length, `${puts(k, g)}, just past the seventh and not moving backward`, ...g); });
([["long", [4, 5, 6, 7]], ["of middle size", [2, 3, 8, 9]], ["short or small", [0, 1, 10, 11]]] as [string, number[]][]).forEach(([size, signs]) => ask("10.6", LOST, "fortune", `~ The thing asked about is ${size}.`, (k) => say(signs.includes(k.sign("As")), `${k.signName(k.sign("As"))} rises`)));
for (const [g, at, look] of [["Su", "10.7", "red and square"], ["Ma", "10.7", "red and round, with a hole in it"], ["Mo", "10.7", "white, long and good to look at"], ["Me", "10.7", "green and long"], ["Ju", "10.8", "yellow and round"], ["Ve", "10.8", "white and very thin"], ["Sa", "10.8", "dark and long, with a hole in the middle"]] as [Graha, string, string][])
  ask(at, LOST, "fortune", `~ The thing asked about is ${look}.`, (k) => say(k.strongest(SEVEN) === g, `${k.put(g)}, the strongest planet`, g));
const STUFF = ["~ It is a thing of metal, stone or earth that is in mind.", "~ It is a thing that grows from a root that is in mind.", "~ It is a living thing that is in mind."];
/** 10.9: the same ninth-part rises in the first, the fifth and the ninth. Does its lord look there, and from where? */
const lookers = (k: Kit) => { const l = LORDS[k.nav("As")], sees = [1, 5, 9].some((n) => k.touch(l, k.at(n))), other = SEVEN.filter((g) => g !== l && !k.navOwn(g) && k.touch(g, "As")); return { l, sees, other, rise: `the ninth-part of ${k.signName(k.nav("As"))} rises` }; };
ask("10.9", THING, "mind", STUFF[0], (k) => { const x = lookers(k); return say(x.sees && k.navOwn(x.l), `${x.rise}; its lord, ${the(k, x.l)}, looks there from its own ninth-part`, x.l); });
ask("10.9", THING, "mind", STUFF[2], (k) => { const x = lookers(k); return say(x.sees && !k.navOwn(x.l), `${x.rise}; its lord, ${the(k, x.l)}, looks there from another's ninth-part`, x.l); });
ask("10.9", THING, "mind", STUFF[1], (k) => { const x = lookers(k); return say(!x.sees && x.other.length, `${x.rise}; its lord, ${the(k, x.l)}, does not look there, but ${all(k, x.other)} ${x.other.length > 1 ? "do" : "does"}, from others' ninth-parts`, ...x.other); });
STUFF.forEach((text, i) => ask("10.10", THING, "mind", text, (k) => { const n = (ninth(k) - 1) % 3; return say((k.odd("As") ? n : 2 - n) === i, `the ${ORDINAL[ninth(k)]} ninth-part of ${k.signName(k.sign("As"))}, ${k.odd("As") ? "an odd" : "an even"} sign, rises`); }));
([["Su", "Ma"], ["Sa", "Me"], ["Mo", "Ju", "Ve"]] as Graha[][]).forEach((set, i) => ask("10.11", THING, "mind", STUFF[i], (k) => { const g = k.strongest(SEVEN); return say(set.includes(g), `${k.put(g)}, the strongest planet`, g); }));
const meets = (signs: number[], set: Graha[]) => (k: Kit): Found => { const g = set.filter((x) => k.touch(x, "As")); return say(signs.includes(k.sign("As")) && g.length, `${label(k, "As")} is joined or seen by ${all(k, g)}`, ...g); };
ask("10.12", THING, "mind", STUFF[0], meets([0, 4, 7], ["Ma", "Su"])); ask("10.12", THING, "mind", STUFF[1], meets([2, 10, 5, 9], ["Sa", "Me"])); ask("10.13", THING, "mind", STUFF[2], meets([11, 3, 1, 8, 6], ["Mo", "Ve", "Ju"]));

// ---------------------------------------------------------------- 11. will it rain
const RAIN = "+ Asked of rain in its season: it rains before long.", wet = (k: Kit, of: Graha[]) => of.filter((g) => k.h(g) === 1 && WATER.includes(k.sign(g)));
// 11.1 Venus is never seven signs from the Sun, so of the two only Saturn can stand there, and Venus so from the Moon.
ask("11.1", "any", "fortune", RAIN, either(["Sa in 7 from Su; Ve in 7 from Mo"], ["Sa Ve in 4 8"], ["Sa Ve in 2 3"]));
ask("11.2", "any", "fortune", "+ Asked of rain: it is sure to rain.", (k) => say(k.waxing, "the Moon is waxing", "Mo"), either([(k) => { const g = softs(k, [...ANGLE, 2, 3]).filter((x) => WATER.includes(k.sign(x))); return say(g.length > 1, `in watery signs are ${puts(k, g)}`, ...g); }], [(k) => { const g = wet(k, ["Mo"]); return say(g.length, `${k.put("Mo")}, a watery sign`, "Mo"); }]));
ask("11.3", "any", "fortune", "+ Asked of rain: it rains.", either([(k) => { const g = wet(k, ["Mo", "Ve"]); return say(g.length, `${puts(k, g)}, a watery sign`, ...g); }], ["Mo Ve in angle", seenSoft("Mo"), seenSoft("Ve")]));
ask("11.4", "any", "fortune", "+ Asked of rain: it rains hard.", (k) => { const [a, b] = wet(k, ["Mo"]).length ? (["Mo", "Ve"] as Graha[]) : (["Ve", "Mo"] as Graha[]); return say(wet(k, [a]).length && k.sees(b, a) && k.able(b), `${k.put(a)}, a watery sign, seen by ${the(k, b)}, strong`, a, b); });

// ---------------------------------------------------------------- 12. marriage
const WED = "marriage", MOON_GIVES = "Mo in 3 5 6 7 11", KIND_EYES = "Mo seen Su/Ju/Me";
ask("12.1", WED, "marriage", "+ The marriage takes place.", either([MOON_GIVES, KIND_EYES], [S(OPEN), noH(...OPEN)])); ask("12.2", WED, "marriage", "+ A good partner is found.", MOON_GIVES, KIND_EYES, S(7));
ask("12.3", WED, "marriage", "+ The match asked about is made.", (k) => say(k.h("Sa") % 2 === 0, `${k.put("Sa")}, an even house`, "Sa")); ask("12.3", WED, "marriage", "- The match asked about is not made.", (k) => say(k.h("Sa") % 2 === 1, `${k.put("Sa")}, an odd house`, "Sa"));
const WINS = "Mo in 2 3 6 7 10 11"; ask("12.4", WED, "marriage", "+ The match is made.", WINS, "Mo seen Ju", freeHard("Mo")); ask("12.4", WED, "marriage", "- The match is lost.", WINS, metHard("Mo"));
ask("12.5", WED, "longevity", "death- The man dies in the eighth year after the wedding.", "Mo in 6 8"); ask("12.6", WED, "longevity", "death- The man dies within seven years.", (k) => { const a = hards(k, [1]), b = hards(k, [7]); return say(a.length && b.length, puts(k, [...a, ...b]), ...a, ...b); }); ask("12.7", WED, "longevity", "death- After the wedding the man lives eight months.", "Mo in 1; Ma in 7");
ask("12.8", WED, "longevity", "death- The husband dies before his wife.", "Ve/Me in 8"); ask("12.8", WED, "longevity", "death- The wife dies.", "Ma in 7"); ask("12.9", WED, "children", "death-[children] The children of the marriage die.", "Su in 7");
ask("12.11", WED, "marriage", "+ The marriage takes place soon.", MOON_GIVES, "Mo seen Ju/Su/Me; Mo unseen Ma Ve Sa"); ask("12.11", WED, "marriage", "- The marriage comes late, and with hindrances.", MOON_GIVES, "Mo seen Ma/Sa");
// 12.12 also gives Mercury rising, but Venus can never look at him.
ask("12.12", WED, "marriage", "+ The match is made before long.", "Mo in 1; Mo seen Ve; Ve able", freeHard("Mo")); ask("12.12", WED, "marriage", "- The match is not made.", "Mo in 1; Mo seen Ve; Ve able", metHard("Mo"));

// ---------------------------------------------------------------- 14. various matters
ask("14.2", "any", "fortune", "+ It turns out well.", S([2, 7, 8]), H([3, 6], 1)); ask("14.2", "work", "work", "- Master and servant part, and quarrel.", H([2, 7, 8]), S([3, 6], 1));
ask("14.3", SICK, "longevity", "death+ The asker lives long.", S([2, 8])); ask("14.3", SICK, "longevity", "death- The asker does not live long.", H([2, 8]));
ask("14.4", "any", "fortune", "+ Comfort and plenty come.", S([4, 10])); ask("14.4", "any", "fortune", "loss- Comfort and plenty are lost.", H([4, 10])); ask("14.4", GAIN, "wealth", "+ Money is gained.", S([2, 11]));
ask("14.5", "any", "health", "illness- There is pain of the body, and quarrels.", H(1)); ask("14.5", "home", "home family", "- Comfort goes, the house is divided, and kin quarrel.", H(4));
ask("14.6", "abroad", "travel", "- Something stops the journey.", H(7)); ask("14.6", "work", "work", "loss- The work is ruined.", H(10));
ask("14.6", "any", "fortune", "~ It is done, but with hardship.", (k, q) => { const n = matter(q), s = k.at(n); return say(!eyes(k, s, true).length && hards(k, [n]).length, `${ofMatter(k, q)}; ${puts(k, hards(k, [n]))}; no gentle planet looks there`, ...hards(k, [n])); });
ask("14.7", "home marriage", "family", "- There is a quarrel with women.", either([metHard("Mo"), freeSoft("Mo")], [H([4, 7])]));
ask("14.8", AWAY, "father travel", "~ The asker's father has gone on from that land to another.", "Su in 8", metSoft("Su"));
const TASTE: Partial<Record<Graha, string>> = { Su: "hot and sharp", Mo: "salty", Ma: "bitter", Me: "of mixed taste", Ju: "sweet", Ve: "sour", Sa: "harsh and dry in the mouth" }, MEAL = "Asked of a meal:";
/** 14.9-10: the strongest of the planets in angles, and where no angle is held, of those that look at the rising sign. */
const cook = (k: Kit) => { const on = among(k, ANGLE, () => true), list = on.length ? on : k.seenBy("As"); return list.length ? k.strongest(list) : null; }, cooked = (k: Kit, g: Graha) => `${k.put(g)}, strongest ${k.kendra(g) ? "in the angles" : "of those that look at the rising sign"}`;
for (const g of SEVEN) ask("14.9", "any", "home", `~ ${MEAL} it was ${TASTE[g]}.`, (k) => say(cook(k) === g, cooked(k, g), g));
const dish = (ok: (k: Kit, g: Graha) => boolean, why: (k: Kit, g: Graha) => string) => (k: Kit): Found => { const g = cook(k); return say(g && ok(k, g), g ? `${cooked(k, g)}, ${why(k, g)}` : "", ...(g ? [g] : [])); };
ask("14.11", "any", "home", `+ ${MEAL} it tasted good.`, dish((k, g) => !k.retro(g) && !hardSign(k.sign(g)), () => "in a gentle planet's sign")); ask("14.11", "any", "home", `- ${MEAL} it had no taste.`, dish((k, g) => !k.retro(g) && hardSign(k.sign(g)), () => "in a hard planet's sign")); ask("14.11", "any", "home", `- ${MEAL} it was served and not eaten.`, dish((k, g) => k.retro(g), () => "moving backward"));
ask("14.12", "money", "wealth", "+ The money is not lost.", "As fixed"); ask("14.12", "money", "wealth", "loss- The money is lost.", "As movable"); ask("14.12", RIVAL, "rivals", "+ There is no defeat.", "As fixed"); ask("14.12", RIVAL, "rivals", "- There is defeat.", "As movable");
ask("14.12", LOST, "fortune", "+ The thing is not gone for good.", "As fixed"); ask("14.12", LOST, "fortune", "- The thing is gone.", "As movable"); ask("14.12", AWAY, "longevity", "death+ The one who is away is not dead.", "As fixed"); ask("14.12", AWAY, "longevity", "death- The one who is away is dead.", "As movable");
// 14.15 gives the cause of a wound by the planet, 14.16 says that a hard planet in the sixth makes one.
for (const [g, from] of [["Sa", "a stone, or an illness of wind"], ["Ma", "fire, a weapon or poison"], ["Su", "wood or a four-footed beast"]] as [Graha, string][]) ask("14.15", SICK, "health", `illness- The body bears a wound, from ${from}.`, `${g} in 6`, (k) => say(!near(k, k.at(6), true).length, onLimb(k)));
ask("14.16", SICK, "health", "illness~ The body bears a mole or a mark.", H(6), (k) => { const g = eyes(k, k.at(6), true); return say(g.length, `${onLimb(k)}; it is seen by ${all(k, g)}`, ...g); });
const DREAM = "Asked of a dream: it was of";
for (const [g, at, what] of [["Su", "14.24", "fire, a lamp, red cloth, or a meeting with the ruler"], ["Mo", "14.24", "white cloth, white flowers, sweet scents, or a woman"], ["Ma", "14.25", "coral, gold, blood, or the raw flesh of deer"], ["Me", "14.25", "going through the sky"], ["Ju", "14.25", "being with the gods, or with one's own people"], ["Ve", "14.26", "crossing water"], ["Sa", "14.26", "climbing a height"]] as [Graha, string, string][]) ask(at, "any", "mind", `~ ${DREAM} ${what}.`, `${g} in 1`);
ask("14.27", "any", "mind", "- Asked of a dream: it was a bad one.", (k) => { const g = among(k, [1], (x) => k.fallen(x) || k.inFoeSign(x)); return say(g.length, `${puts(k, g)}, fallen or in a foe's sign`, ...g); }); ask("14.27", "any", "mind", "- Asked of a dream: the asker was beaten in it.", (k) => { const g = among(k, [1], (x) => k.combust(x)); return say(g.length, `${puts(k, g)}, lost in the Sun's light`, ...g); });

// ---------------------------------------------------------------- 15. planets in the houses of a question. The book has a march in view; each house is given to the matter it rules.
/** The houses each planet does not harm, or does not help (15.2): the Sun and Mars do no harm in the tenth, the Moon gives nothing in the first and the eighth (the Yoga Yatra, 4.2, clears the line), Venus nothing in the seventh. */
const HELPS: [number, string, string, string, string, Graha[]][] = [
  [1, "15.3", "any", "health wealth", "+ There is health, money and comfort.", ["Mo"]], [2, "15.3", "money", "wealth", "+ Money gathers.", []], [3, "15.3", "contest effort", "rivals siblings", "+ The ones who fight for him grow in number.", []], [4, "15.4", "home", "home", "+ Vehicles and friends increase.", []],
  [5, "15.4", "studies", "learning mind", "+ His counsel grows strong.", []], [6, "15.4", "contest loan", "rivals", "+ The rivals are destroyed.", []], [7, "15.4", "abroad partner", "travel", "+ It is good for the road.", ["Ve"]], [8, "15.5", "health", "longevity", "death+ Life is kept safe.", ["Mo"]],
  [9, "15.5", "luck", "fame fortune", "+ There is fame and plenty.", []], [10, "15.5", "work", "work", "+ The work succeeds.", []], [11, "15.5", "gain", "gains", "+ There is gain.", []], [12, "15.5", "contest", "rivals", "+ Strength is gathered together.", []]];
for (const [n, at, about, topics, text, not] of HELPS) ask(at, about, topics, text, (k) => { const g = softs(k, [n]).filter((x) => !not.includes(x)); return say(g.length && !hards(k, [n]).length, puts(k, g), ...g); });
const HARMS: [number, string, string, string, string, Graha[]?][] = [
  [1, "15.6", "any", "longevity", "death- There is fear of being killed, held captive or dying."], [2, "15.6", "money", "wealth", "loss- Money is lost."], [3, "15.6", "contest effort", "fame", "+ There is bright fame."], [4, "15.7", "home", "home", "- He is parted from vehicles and friends."],
  [5, "15.7", "studies", "mind", "- His counsel leaks out."], [6, "15.7", "contest loan", "rivals", "+ The rivals are destroyed."], [7, "15.7", "abroad home", "home", "loss- He loses his own land."], [8, "15.8", "health", "longevity", "death- There is death."],
  [9, "15.8", "luck contest", "rivals", "- A great trouble falls on those who fight for him."], [10, "15.8", "work contest", "work", "+ There is victory.", ["Su", "Ma"]], [10, "15.8", "work contest", "work", "- There is defeat.", ["Sa"]], [11, "15.9", "gain contest", "gains", "+ There is victory."], [12, "15.9", "contest", "rivals", "- His own side splits."]];
for (const [n, at, about, topics, text, only] of HARMS) ask(at, about, topics, text, (k) => { const g = among(k, [n], (x) => (only ? only.includes(x) : k.hard(x) || (n === 1 && x === "Mo") || (n === 7 && x === "Ve"))); return say(g.length && !softs(k, [n]).some((x) => !g.includes(x)), puts(k, g), ...g); });
const MARCH = "abroad";
ask("15.10", MARCH, "travel", "- It is not a good time to set out.", (k) => { const g = among(k, ANGLE, (x) => k.retro(x)); return say(g.length, `${puts(k, g)}, moving backward in an angle`, ...g); });
const PARTS: [Graha, string, string][] = [["Su", "15.19", "loss- On the journey a vehicle is lost."], ["Mo", "15.19", "- He comes home with hardship, and his courage softens."], ["Ma", "15.20", "- There is danger from fire on the journey."], ["Me", "15.20", "+ The journey brings a friend."], ["Ju", "15.20", "+ The journey brings money."], ["Ve", "15.20", "+ The journey brings more comfort and pleasure."], ["Sa", "15.20", "loss- On the journey servants are lost."]];
for (const [g, at, text] of PARTS) ask(at, MARCH, "travel", text, (k) => say(LORDS[k.nav("As")] === g, `the ninth-part of ${k.signName(k.nav("As"))} rises, a sign of ${the(k, g)}`));
ask("15.22", "contest abroad", "rivals", "+ Someone of weight from the other side comes over to help.", (k) => say(!hardSign(k.sign("As")) && !hardSign(k.nav("As")), `${k.signName(k.sign("As"))} rises, and the ninth-part of ${k.signName(k.nav("As"))}, both signs of gentle planets`));
const SIGNS_OF: [Graha, string, string][] = [["Su", "15.26", "illness- On the journey there is hunger and thirst, a lost way, trouble of the eyes, and hardship."], ["Mo", "15.26", "+ It is a good time to go on the gods' errand, or within one's own country."], ["Ma", "15.26", "illness- On the journey there is harm from bile, snakes, weapons and fire."],
  ["Me", "15.27", "+ The journey brings content, fame, and what was wished for."], ["Ju", "15.27", "+ The journey brings money and a place, and the rivals are destroyed."], ["Ve", "15.27", "+ The work the journey is for succeeds. || women+ On the journey he wins a fine wife."], ["Sa", "15.27", "illness- On the journey there is fire, illness, and insult from low people."]];
for (const [g, at, text] of SIGNS_OF) ask(at, MARCH, "travel", text, (k) => say(LORDS[k.sign("As")] === g, `${k.signName(k.sign("As"))} rises, a sign of ${the(k, g)}`));
ask("15.28", MARCH, "travel", "- It is not good to go.", (k) => { const n = [1, 12].find((x) => [1, 7, 3].includes(k.at(x))); return say(n, n === 1 ? `${k.signName(k.at(1))} rises` : `house 12 is ${k.signName(k.at(12))}`); });
ask("15.29", MARCH, "travel", "- The road turns out crooked.", (k) => say(k.sign("As") === 11 || k.nav("As") === 11, k.sign("As") === 11 ? "Pisces rises" : "the ninth-part of Pisces rises")); ask("15.29", MARCH, "travel", "- This is no time to set out.", (k) => { const s = [k.sign("As"), k.nav("As")].findIndex((x) => WATER.includes(x)); return say(s >= 0, s ? `the ninth-part of ${k.signName(k.nav("As"))} rises, a watery sign` : `${k.signName(k.sign("As"))} rises, a watery sign`); });
/** 15.34 names also the rising sign and the weekday of a hard planet, which would make it hold for most questions; only the three bad moments are used. Vyatipata and Vaidhriti from the places of the Sun and the Moon together, Vishti from the Moon's distance from the Sun. */
const foul = (k: Kit) => { const sum = Math.floor(mod(k.lon("Su") + k.lon("Mo"), 360) / (40 / 3)), n = Math.floor(mod(k.lon("Mo") - k.lon("Su"), 360) / 6); return sum === 16 ? "Vyatipata" : sum === 26 ? "Vaidhriti" : n > 0 && n < 57 && n % 7 === 0 ? "the half day Vishti" : ""; };
ask("15.34", RIVAL, "character", "conduct~ Theft, raids, lies and fights succeed now.", (k) => say(foul(k), `it is ${foul(k)}`, "Su", "Mo"));
ask("15.38", MARCH, "travel", "- The traveller does not reach the place he set out for.", (k) => { const g = (["Ju", "Me", "Ve", "Sa"] as Graha[]).filter((x) => [5, 9].includes(k.h(x, "Ma"))), m = [5, 9].includes(k.h("Mo", "Su")); return say(g.length || m, [...g.map((x) => `${the(k, x)} is in the ${ORDINAL[k.h(x, "Ma")]} from Mars`), m ? `the Moon is in the ${ORDINAL[k.h("Mo", "Su")]} from the Sun` : ""].filter(Boolean).join("; "), ...(g.length ? ["Ma" as Graha, ...g] : []), ...(m ? (["Su", "Mo"] as Graha[]) : [])); });

const letter = (i: number) => (i < 26 ? "" : String.fromCharCode(96 + Math.floor(i / 26))) + String.fromCharCode(97 + (i % 26));
/** The book's rules for a question, in the order of its verses. Read them with `consultQuestion(q, about, ASK_RULES)` of prasna.ts. */
export const ASK_RULES: AskRule[] = (() => { const n = new Map<string, number>(), seen = new Map<string, number>(); for (const r of asked) n.set(r.at, (n.get(r.at) ?? 0) + 1); return asked.map((r) => { const i = seen.get(r.at) ?? 0; seen.set(r.at, i + 1); return { ...r, id: `dvallabha.ask.${r.at}${n.get(r.at)! > 1 ? letter(i) : ""}` }; }); })();

/*
 * Left out, and why.
 *
 * Chapter 1, and 2.3-19, 14.14, 14.17, 14.23, 14.32, 15.1, 15.2, 15.41-43: how a question is put, the ten states of a planet, what each house and sign rules, and the close of the book. They define, or are used above.
 * 2.25, first half: it names a hard planet in a four-footed or a two-footed sign, and does not say what follows.
 * 4.6: four beats are missing from the first half, and the second half says the opposite of the verses round it.
 * 4.8: its months are given with 4.9. 4.10: needs the day on which the seventh lord next turns backward, which is the sky of another day.
 * 5.6, last part: the same as 5.1. 7.3, first half: a part with both sorts of planet gives both.
 * 7.4: it says that any of five signs with a hard planet in it gives victory to the one who goes out, but not where that sign must stand. Read as it is, it holds for eight questions in ten.
 * 7.8: which way to face in a fight, not a matter of the chart.
 * 7.11: the word "loka" for the house of one of its seven planets is not clear. 7.21: whose counsellor is killed is not clear. 7.26: which planets "all these" are is not clear.
 * 7.13, second half: Venus in the sixth and the Sun in the tenth cannot be. 7.28: Mercury in the third and the Sun in the first cannot be.
 * 8.1: needs the birth sign of the sick one.
 * 9.4: what the thief is by birth, and lists that say only which part of the chart to read. 9.9, last line: the distance, counted from a point of the rising sign that is not clear. 9.10, second half, and 9.13, second half: unclear.
 * 10.2: other men's wives, women who are paid, and low birth. 10.4, second half: the same list again by ninth-parts, without saying whose.
 * 12.2, second half, 12.9, second half, 12.10 and 12.13: they judge a bride by her looks or her conduct.
 * Chapter 13: the sex of children, which by law is not told.
 * 14.1: the four angles, by which the verses above already read. 14.13: what 2.26 says. 14.16, first half: needs the thirds of signs laid on the limbs, as Brihat Jataka 5.24-26 does for a birth.
 * 14.18-22: needs the length of a shadow. 14.28: the sentence does not hold together. 14.29-31: need the letters of the asker's words.
 * 15.11-18: thirty-six thirds of signs given to the offices of a kingdom; the list is damaged at its start. 15.21: damaged; 15.22 says what is left of it. 15.23: twelfth and thirtieth parts are to be read as the sign and the ninth-part are.
 * 15.24-25: need the birth signs of the asker and of the rival. 15.30-31: how the halves of signs face, without the order in which they follow. 15.32-33: the hours of the day. 15.35-37, 15.39-40: need the quarter of the sky he goes to.
 */
