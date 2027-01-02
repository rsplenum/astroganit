/**
 * Bhrigu Sutras: each planet in each house, with the conditions that change the result. Chapters 1 the Sun, 2 the Moon, 3 Mars, 4 Mercury,
 * 5 Jupiter, 6 Venus, 7 Saturn, 8 Rahu and Ketu together; `at` is chapter.sutra as the Bombay edition of 1960 numbers them, and one row here is one sutra.
 *
 * How the short lines are read. "The lord strong" is the lord of the house the planet stands in. A bare result after a condition belongs to that condition
 * when the Hindi joins the two or when it would contradict what was said without condition. Lists of conditions are joined by "or" or "and" as the Hindi joins them.
 * When a sutra says that a gentle planet takes a harm away, the harm is not told for a chart that has it, and the lifting is told instead.
 */
import { cond, pen, say, type Found, type Part } from "./facts.ts";
import { type Graha, type Kit } from "./kit.ts";
import type { BookRule } from "./rule.ts";

const { w, as, done } = pen("bhrigu");
/** Sutra, topics, what follows, and the conditions beyond the house. "@" is the planet. "bad:yk" is any of several ills, "good:yd" any of several goods, "no good:yd" none of them: y joined by a hard (gentle) planet,
 *  k in a hard (gentle) planet's sign, d seen by one, f in a foe's sign, n fallen, s joined by a natural foe, u exalted or at home, a in a friend's sign. */
type Row = [sutra: number, topics: string, text: string, ...more: Part[]];
const join = (p: Part[]): ((k: Kit) => Found) => { const t = cond(...p); return (k) => { const r = t(k); return r && { text: r.because.join("; "), by: r.by }; }; };
const or = (...p: Part[][]): ((k: Kit) => Found) => { const all = p.map(join); return (k) => { for (const t of all) { const f = t(k); if (f) return f; } return null; }; };
const badHome = (g: Graha) => (k: Kit): Found => { const l = k.host(g); return say(l !== g && k.hard(l), `${k.name(g)} is in ${k.signName(k.sign(g))}, a sign of ${k.name(l)}`, g); };
const withFoe = (g: Graha) => (k: Kit): Found => { const x = k.with(g).filter((o) => k.friend(g, o) === -1); return say(x.length, `${k.name(g)} is joined by its foe ${k.names(x)}`, g, ...x); };
const ILL = (g: Graha): Record<string, Part> => ({ y: `${g} with hard`, k: badHome(g), d: `${g} seen hard`, f: `${g} foe`, n: `${g} fallen`, s: withFoe(g) });
const WELL = (g: Graha): Record<string, Part> => ({ y: `${g} with soft`, k: `${g} host soft`, d: `${g} seen soft`, u: `${g} high`, a: `${g} friend` });
const turn = (g: Graha) => (p: Part): Part => {
  const m = typeof p === "string" ? /^(no )?(bad|good):(\w+)$/.exec(p) : null;
  if (!m) return typeof p === "string" ? p.replaceAll("@", g) : p;
  const of = (m[2] === "bad" ? ILL : WELL)(g), any = or(...[...m[3]].map((x) => [of[x]]));
  return m[1] ? (k) => say(!any(k), `no ${m[2] === "bad" ? "hard" : "gentle"} planet ${m[3] === "y" ? "joins" : m[3] === "d" ? "looks at" : "joins or looks at"} ${k.name(g)}`, g) : any;
};
const on = (ch: number, g: Graha) => (h: number, rows: Row[]) => rows.forEach(([n, t, text, ...more]) => w(`${ch}.${n}`, t, text, `${g} in ${h}`, ...more.map(turn(g))));
/** Joined by the lords of these houses, itself apart. */
const lords = (g: Graha, ...h: number[]) => (k: Kit): Found => { const l = [...new Set(h.map((x) => k.lord(x)))].filter((x) => x !== g); return say(l.length && l.every((x) => k.joined(x, g)), `${k.name(g)} is joined by ${k.names(l)}, lords of houses ${h.join(" and ")}`, g, ...l); };
/** Joined by at least two gentle (or hard) planets. */
const two = (g: Graha, kind: "soft" | "hard") => (k: Kit): Found => { const x = k.with(g).filter((o) => (kind === "soft" ? k.soft(o) : k.hard(o))); return say(x.length > 1, `${k.name(g)} is joined by ${k.names(x)}`, g, ...x); };
const full = (k: Kit): Found => say(k.gap("Su", "Mo") >= 150, `the Moon is full or near it, ${Math.round(k.light * 100)} parts in 100 lit`, "Mo");
const mate = (k: Kit): Found => { const x = k.with("Mo").filter((g) => k.able(g)); return say(x.length, `the Moon is joined by ${k.names(x)}, strong`, "Mo", ...x); };
const thin = (k: Kit): Found => say(k.hard("Mo"), `the Moon is thin, ${Math.round(k.light * 100)} parts in 100 lit`, "Mo");
as("house");

// ================================================================ 1. the Sun
const su = on(1, "Su");
su(1, [
  [1, "health", "+ Good health."],
  [2, "health", "illness- A nature of bile, with disease of the eyes."],
  [3, "mind character", "+ Intelligent and of good conduct."],
  [4, "health", "~ The belly runs hot."],
  [5, "mind", "conduct- Foolish. || loss-[children] Without children."],
  [6, "mind", "+ Sharp of mind."],
  [7, "character travel", "+ Speaks little, likes to live away from home, and is happy."],
  [8, "fame", "+ Exalted: famous.", "@ exalted"],
  [9, "learning", "+ Under the eye of a strong planet: learned.", (k) => { const x = k.seenBy("Su").filter((g) => k.able(g)); return say(x.length, `${k.names(x)}, strong, looks at the Sun`, "Su", ...x); }],
  [10, "fame", "+ In its fall, yet full of power.", "@ fallen"],
  [11, "learning wealth", "- In its fall: set against learning, and poor. || illness-[health] In its fall: blind or weak of sight.", "@ fallen", "no good:d"],
  [12, "learning wealth health", "+ In its fall, but the look of a gentle planet keeps the harm off.", "@ fallen", "@ seen soft"],
  [13, "work", "+ In Leo or its ninth part: master of a place.", "@ sign Le | @ nav Le"],
  [14, "learning", "+ In Cancer: wise.", "@ sign Cn"],
  [15, "health", "illness- In Cancer: sickly, with boils or swollen eyes.", "@ sign Cn"],
  [16, "health", "illness- In Capricorn: disease of the heart.", "@ sign Cp"],
  [17, "marriage", "~ In Pisces: at the service of women.", "@ sign Pi"],
  [18, "marriage", "loss- In Virgo: without a partner. || conduct- In Virgo: ungrateful.", "@ sign Vi"],
  [19, "health", "+ At home or joined by a gentle planet: healthy.", "@ own | @ with soft"],
  [20, "health", "illness- With a hard planet and in a foe's sign or in its fall: fever in the 3rd year.", "@ with hard", "bad:fn", "no good:d"],
  [21, "health", "+ With a hard planet, but seen by a gentle one: the fever of the 3rd year does not come.", "@ with hard", "bad:fn", "@ seen soft"],
]);
su(2, [
  [22, "health", "illness- Disease of the mouth."],
  [23, "wealth", "- In the 25th year money is lost by a fine from the ruler.", "not @ high"],
  [24, "wealth", "+ Exalted or at home: the loss by a fine does not come.", "@ high"],
  [25, "health", "illness- With a hard planet: disease of the eyes.", "@ with hard", "no good:d"],
  [26, "learning", "- With a hard planet: little learning. || illness-[health] With a hard planet: sickly.", "@ with hard", "no good:d"],
  [27, "wealth", "+ Seen by a gentle planet: wealthy, and the harm of this place is taken away.", "@ seen soft"],
  [28, "health", "+ Seen by a gentle planet: good eyes.", "@ seen soft"],
  [29, "wealth", "+ Exalted or at home: great wealth.", "@ high"],
  [30, "self", "illness- With Mercury: halting speech.", "@ with Me"],
  [31, "learning", "+ With the second lord exalted: eloquent.", "L2 exalted"],
  [32, "learning work", "+ With the second lord exalted: knows the sciences, is wise, has good eyes and rises like a ruler.", "L2 exalted"],
]);
su(3, [
  [33, "mind", "+ Intelligent. || loss-[siblings] No younger brothers or sisters, and the eldest is lost."],
  [34, "health", "illness- Some pain in the 4th, 5th, 8th or 12th year."],
  [35, "character", "conduct- With a hard planet: does cruel things.", "@ with hard"],
  [36, "siblings character", "+ Two brothers, and courage."],
  [37, "character", "+ Brave in battle."],
  [38, "fame wealth", "+ Famous, and enjoys wealth of own earning."],
  [39, "siblings", "+ With a gentle planet: brothers and sisters increase.", "@ with soft"],
  [40, "siblings", "death+[siblings] The third lord strong: a brother or sister lives long.", "L3 able"],
  [41, "siblings", "loss-[siblings] Joined or seen by a hard planet: a brother or sister is lost.", "bad:yd"],
  [42, "wealth", "+ Seen by a gentle planet: wealthy, happy and fond of pleasure.", "@ seen soft"],
]);
su(4, [
  [43, "mind fame", "- At odds with people, with a mind that aches. || conduct- Proud. || illness- A faulty limb and a hot body."],
  [44, "work", "+ In the 32nd year every undertaking goes well."],
  [45, "fame work learning", "+ Wide standing, power and rank, knowledge and courage."],
  [46, "wealth", "- Short of money and grain."],
  [47, "home", "+ The fourth lord strong and at home, in a trine or in an angle: gets a palanquin to ride in.", "L4 able", "L4 own | L4 in trine | L4 in angle"],
  [48, "home", "- The fourth lord in the 6th, 8th or 12th with a hard planet on it: a poor sort of vehicle.", "L4 in bad", "L4 touch hard"],
  [49, "home", "- The fourth lord in the 6th, 8th or 12th with a hard planet on it: no land.", "L4 in bad", "L4 touch hard"],
  [50, "home", "- The fourth lord in the 6th, 8th or 12th with a hard planet on it: lives in the houses of others.", "L4 in bad", "L4 touch hard"],
]);
su(5, [
  [51, "wealth self", "- Poor and stout. || death-[father] Danger to the father's life in the 7th year."],
  [52, "mind", "+ Intelligent and sensible. || -[children] Few children."],
  [53, "children", "+ The fifth lord strong: children come.", "L5 able"],
  [54, "children", "loss- With Rahu or Ketu: children are lost by a serpent's curse.", "@ with Ra/Ke", "no good:yd"],
  [55, "children", "loss- With Mars: children are lost through enemies.", "@ with Ma", "no good:yd"],
  [56, "children", "+ With Mars, Rahu or Ketu here, but a gentle planet joins or looks on: children are not lost.", "@ with Ma/Ra/Ke", "good:yd"],
  [57, "fortune", "+ Devoted to the Sun, Sharabha and like gods."],
  [58, "children", "+ Strong: many children.", "@ able"],
]);
su(6, [
  [59, "family", "- Few kin."],
  [60, "rivals", "- Enemies grow. || +[wealth] Money and grain grow."],
  [61, "health", "illness- In the 20th year the eyes go wrong.", "no good:yd"],
  [62, "health", "+ A gentle planet joins or looks on: the eyes stay sound.", "good:yd"],
  [63, "travel learning", "~ Passes through forests full of snakes, and practises mantras."],
  [64, "fame", "+ Famous. || illness-[health mind] Grief and illness, and great heat in the body."],
  [65, "health", "+ The sixth lord with a gentle planet: a healthy body.", "L6 with soft"],
  [66, "rivals family", "- Many enemies among kin."],
  [67, "rivals", "+ The sixth lord weak: enemies are destroyed.", "L6 weak"],
  [68, "father", "- The father is weak."],
]);
su(7, [
  [69, "marriage", "- Marriage comes late, and there is ill will in it. || conduct-[marriage] Goes after others' partners."],
  [69, "marriage", "~ Two marriages.", "not @ own"],
  [70, "travel", "~ In the 25th year goes to another country."],
  [71, "character", "~ Fond of amusement. || conduct- Eats what should not be eaten, and bears the partner ill will."],
  [72, "mind", "conduct- A bent of mind that ends in ruin."],
  [73, "marriage", "+ At home and strong: one marriage.", "@ own"],
  [74, "marriage", "conduct-[marriage] With a hard planet, or seen by a hard, a hostile or a fallen one: many partners.", or(["Su with hard"], ["Su seen hard"], [(k) => { const x = k.seenBy("Su").filter((g) => k.fallen(g) || k.friend("Su", g) === -1); return say(x.length, `${k.names(x)}, hostile or fallen, looks at the Sun`, "Su", ...x); }])],
]);
su(8, [
  [75, "children", "- Few children. || illness- Disease of the eyes."],
  [76, "health", "illness- In the 10th year a wound on the head.", "no good:yd"],
  [77, "health", "+ A gentle planet joins or looks on: the wound on the head does not come.", "good:yd"],
  [78, "wealth home", "- Little money, and cattle are lost."],
  [79, "health", "illness- A sickly body."],
  [80, "fame", "+ Well known."],
  [81, "home", "+ The eighth lord strong: has the land wished for.", "L8 able"],
  [82, "longevity", "death+ Exalted or at home: lives long.", "@ high"],
]);
su(9, [
  [83, "fortune", "+ Devoted to the Sun and other gods."],
  [84, "fortune marriage children", "~ Religious, with partner and children, but of small fortune. || -[father] At odds with the father."],
  [84, "father", "death+[father] Exalted or at home: the father lives long.", "@ high"],
  [85, "wealth fortune", "+ Exalted or at home: very wealthy, given to austerity and meditation, devoted to teachers and gods.", "@ high"],
  [86, "father", "loss-[father] In its fall, a foe's or a hard planet's sign, with a hard planet on it: the father is lost.", "bad:nfk", "bad:yd"],
  [87, "father", "death+[father] Joined or seen by a gentle planet: the father lives long.", "good:yd"],
]);
su(10, [
  [88, "learning wealth fame", "+ In the 18th year becomes known for learning, and is able to earn."],
  [89, "work fame", "+ Seen by three planets: dear to the ruler, given to good work, a hero of the realm and well known.", (k) => { const x = k.seenBy("Su"); return say(x.length > 2, `${k.names(x)} look at the Sun`, "Su", ...x); }],
  [90, "self", "+ Exalted or at home: very strong.", "@ high"],
  [91, "fame", "+ Exalted or at home: known for fame.", "@ high"],
  [92, "fame fortune", "+ Exalted or at home: gains a name by founding tanks, holy ground and temple gates.", "@ high"],
  [93, "work", "- With a hard planet, in its sign or under its eye: work meets obstacles.", "bad:kyd"],
  [94, "character", "conduct- With a hard planet, in its sign or under its eye: does wrong.", "bad:kyd"],
  [95, "character", "conduct- With a hard planet, in its sign or under its eye: of bad conduct and bad deeds.", "bad:kyd"],
]);
su(11, [
  [96, "wealth home", "+ Plenty of grain; in the 25th year gets a vehicle."],
  [97, "wealth work character", "+ Able to earn by money and by a web of words, and fond of those who serve."],
  [98, "wealth", "- With a hard planet: much wealth is spent.", "@ with hard"],
  [99, "home", "- With a hard planet: no vehicle.", "@ with hard"],
  [100, "gains", "+ Exalted or at home: all the stronger.", "@ high"],
  [101, "wealth home", "+ With the fourth lord: control of money in many places.", "@ with L4"],
]);
su(12, [
  [103, "health", "illness- In the 36th year a lump or swelling in the belly."],
  [104, "wealth release", "- Money is lost and is spent on the unworthy. || conduct- Falls from good conduct."],
  [105, "travel", "~ Lives in another country. || conduct- Bears the guilt of killing a cow."],
  [106, "release", "+ The twelfth lord strong: worship of a deity succeeds.", "L12 able"],
  [107, "home", "+ The twelfth lord strong: the comfort of a good bed and couch.", "L12 able"],
  [108, "wealth release", "- With a hard planet: spends on the unworthy and has no easy bed.", "@ with hard"],
  [109, "health", "illness- With the sixth lord: disease of the skin such as leprosy.", "@ with L6", "no good:yd"],
  [109, "health", "+ With the sixth lord, but a gentle planet joins or looks on: disease of the skin goes away.", "@ with L6", "good:yd"],
  [110, "health", "illness- With the sixth lord: illness grows. || conduct- With the sixth lord: does wrong.", "@ with L6", "no good:yd"],
]);

// ================================================================ 2. the Moon
const mo = on(2, "Mo");
mo(1, [
  [1, "self", "+ Handsome and charming, and never still. || illness- Trouble from disease and from water."],
  [2, "travel", "~ In the 15th year many journeys."],
  [3, "learning", "+ In Aries, Taurus or Cancer: given to the sciences.", "@ sign Ar Ta Cn"],
  [4, "wealth work self", "+ In Aries, Taurus or Cancer: rich, happy, a guardian of people, soft in speech and body, and strong. || conduct-[mind] In Aries, Taurus or Cancer: short of good sense.", "@ sign Ar Ta Cn"],
  [5, "self", "+ Seen by a gentle planet: strong.", "@ seen soft"],
  [6, "mind health wealth", "+ Seen by a gentle planet: intelligent, healthy, clever with words and rich.", "@ seen soft"],
  [7, "health", "illness- The first lord weak: sickly.", "L1 weak", "L1 unseen soft"],
  [8, "health", "+ The first lord seen by a gentle planet: healthy.", "L1 seen soft"],
]);
mo(2, [
  [9, "wealth fame self", "+ Good-looking, of great power and wealthy, but not easily content."],
  [10, "work", "+ In the 18th year command of an army through the ruler's door."],
  [11, "learning", "- With a hard planet: without learning.", "@ with hard"],
  [12, "learning wealth", "+ With a gentle planet: much learning and money.", "@ with soft"],
  [13, "wealth", "+ The Moon full: that alone makes for complete wealth.", full],
  [14, "learning", "+ The Moon full: many kinds of learning.", full],
]);
mo(3, [
  [15, "siblings wealth fortune", "- No more than common good from sisters, short of food, and of small fortune. || illness- A body troubled by wind."],
  [16, "wealth", "- In the 24th year money is lost by a fine from the ruler."],
  [17, "home", "- No cattle."],
  [18, "mind siblings", "+ Intelligent, and brothers and sisters increase. || conduct- A tale-bearer."],
]);
mo(4, [
  [19, "work home wealth", "+ Raised to rule, with horses, plenty of milk, money and grain. || illness-[mother] The mother is ill."],
  [20, "mother", "birth~[mother] Nursed by a woman other than the mother."],
  [21, "home", "+ Well supplied with sweet food, and happy. || conduct-[marriage] Goes after others' partners."],
  [22, "self", "+ Full and at home: strong. || death+[mother] Full and at home: the mother lives long.", full, "@ own"],
  [22, "mother", "loss-[mother] Thin and with a hard planet: the mother is lost.", thin, "@ with hard"],
  [23, "home", "- Thin and with a hard planet: no vehicle.", thin, "@ with hard"],
  [23, "home", "+ Strong: gets vehicles.", "@ able"],
  [24, "home", "+ The fourth lord exalted: many horses and other vehicles.", "L4 exalted"],
]);
mo(5, [
  [25, "fortune marriage", "+ Worship of a goddess succeeds, and the partner is beautiful."],
  [26, "marriage", "- The partner is angry at times."],
  [27, "marriage", "~ The partner has a mark on the chest."],
  [28, "home character", "+ Gains of cattle and much milk; true. || ~[marriage mind] Two marriages, much toil and worry."],
  [29, "fortune", "+ Worships a goddess."],
  [30, "character", "+ Joined or seen by a gentle planet: has the power to bless.", "good:yd"],
  [31, "character", "~ Joined or seen by a hard planet: has the power to punish.", "bad:yd"],
  [32, "fortune work learning", "+ The Moon full: strong, glad to give food, rich by the favour of many wise people, doing good works; great fortune, royal rank and wisdom.", full],
]);
mo(6, [[33, "wealth", "- Very poor."]]);
mo(9, [
  [47, "fortune learning children", "+ Widely read and religious, founds tanks, villages and other good works, and is fortunate in children."],
  [50, "fortune", "+ The Moon full and beside a strong planet: great fortune.", full, mate],
  [51, "father", "death+[father] The Moon full and beside a strong planet: the father lives long.", full, mate],
  [52, "fortune", "- With a hard planet or in its sign: without fortune.", "bad:yk"],
  [53, "father mother", "loss-[father mother] With a hard planet or in its sign: father and mother are lost.", "bad:yk"],
]);
mo(10, [
  [54, "learning", "+ Learned."],
  [55, "fame", "conduct-[marriage fame] With a hard planet: in the 27th year an affair turns people against this person.", "@ with hard"],
  [56, "mind", "+ Very intelligent."],
  [57, "character fame", "+ Given to good work, famous and kind."],
  [58, "work", "+ The tenth lord strong: good works succeed beyond the common.", "L10 able"],
  [59, "character", "conduct- Joined or seen by a hard planet: does wrong.", "bad:yd"],
  [60, "work", "- Joined or seen by a hard planet: work meets obstacles.", "bad:yd"],
]);
mo(11, [
  [61, "learning children character", "+ Widely read, has children, and is helpful to others."],
  [62, "children", "+ In the 50th year great strength through a child."],
  [63, "character", "+ Rich in good qualities."],
  [64, "wealth", "- The eleventh lord weak: much money is spent.", "L11 weak"],
  [65, "gains", "+ The eleventh lord strong: gains.", "L11 able"],
  [66, "gains", "+ Gains what was laid up or buried."],
  [67, "home", "+ With Venus: is carried by bearers.", "@ with Ve"],
  [68, "learning", "+ With Venus: many kinds of learning.", "@ with Ve"],
  [69, "home fortune", "+ With Venus: has land and the good fortune to protect many people.", "@ with Ve"],
]);
mo(12, [
  [70, "wealth release", "- Eats poorly, spends on the unworthy and runs short of food. || conduct- Brings on trouble by own anger."],
  [71, "learning character", "+ With a gentle planet: learned and kind. || death+[release] With a gentle planet: reaches a good world after this life.", "@ with soft"],
  [71, "release", "death-[release] With a hard planet: goes to a bad world after this life.", "@ with hard"],
]);

// ================================================================ 3. Mars
const ma = on(3, "Ma");
ma(1, [
  [1, "health", "illness- A wound on the body."],
  [2, "self character wealth", "+ Firm of body with a large navel and red hands; brave, strong, wealthy and restless. || -[fame] Courage fails before an assembly. || conduct- Drawn to theft, foolish, quick to anger and ill-natured. || illness- Strange diseases."],
  [3, "health self fame", "+ Exalted or at home: healthy and firm of body, with honour from the ruler and fame.", "@ high"],
  [4, "longevity", "death+ Exalted or at home: lives long.", "@ high"],
  [5, "longevity", "death- With a hard planet or a foe: a short life.", "bad:ys"],
  [6, "children self", "- With a hard planet or a foe: few children and an unpleasing face. || illness- With a hard planet or a foe: pains from wind.", "bad:ys"],
  [7, "wealth", "+ Exalted in the ascendant: wealthy.", "@ exalted"],
  [8, "learning self", "+ Exalted in the ascendant: learned, with fine eyes.", "@ exalted"],
  [9, "health", "illness- With a hard planet, in its sign or under its eye: disease of the eyes.", "bad:ykd"],
]);
ma(2, [
  [10, "learning gains", "~ Without learning, yet makes gains."],
  [11, "health", "illness- With the sixth lord: the eyes go wrong.", "@ with L6", "no good:d"],
  [12, "health", "+ With the sixth lord, but seen by a gentle planet: the eyes stay sound.", "@ with L6", "@ seen soft"],
  [13, "learning", "+ Exalted or at home: learned.", "@ high"],
  [14, "self", "+ Exalted or at home: fine eyes.", "@ high"],
  [15, "health", "illness- With a hard planet, in its sign or under its eye: disease of the eyes.", "bad:ykd"],
]);
ma(3, [
  [17, "siblings", "loss-[siblings] No younger brothers or sisters."],
  [18, "wealth", "- Money does not come."],
  [19, "character", "conduct- With Rahu or Ketu: goes to prostitutes.", "@ with Ra/Ke"],
  [20, "siblings mind", "- At odds with brothers and sisters, and in distress. || +[self] Good to look at."],
  [21, "siblings", "- Few brothers and sisters."],
  [22, "siblings", "loss-[siblings] Joined or seen by a hard planet: a brother or sister is lost.", "bad:yd"],
  [23, "character", "+ Exalted, at home or with a gentle planet: steady and bold. || death+[siblings] Exalted, at home or with a gentle planet: a brother or sister lives long.", "good:uy"],
  [24, "character", "+ Brave in battle."],
  [25, "character", "+ With a hard planet or in a friend's sign: steadfast.", or(["Ma with hard"], ["Ma friend"])],
]);
ma(4, [
  [26, "home", "- Rifts in the home."],
  [27, "father", "death-[father] Danger to the father's life in the 8th year. || illness-[mother] The mother is ill."],
  [28, "home", "- With a gentle planet: lives in another's house.", "@ with soft"],
  [29, "health", "+ A body free of illness. || -[home wealth] No land, short of money and grain, and lives in an old house."],
  [30, "home", "+ Exalted, at home, in a friend's sign or with a gentle planet: vehicles and land. || death+[mother] Exalted, at home, in a friend's sign or with a gentle planet: the mother lives long.", "good:uya"],
  [31, "mother", "loss-[mother] In its fall, or with a hard planet or the eighth lord: the mother is lost.", "@ fallen | @ with hard | @ with L8"],
  [32, "home", "+ With a gentle planet: keen on vehicles.", "@ with soft"],
  [33, "family travel", "- At odds with kin, leaves the home country, and is short of clothes."],
]);
ma(5, [
  [34, "wealth work", "- Poor, and under the ruler's anger. || loss-[children] No children. || conduct- Takes to bad ways."],
  [35, "health", "illness- In the 6th year some hurt from a weapon."],
  [36, "character learning", "conduct~ Of bad leanings, yet with knowledge."],
  [37, "character", "conduct- Deceitful in speech."],
  [38, "mind", "+ Sharp of mind."],
  [39, "children character", "+ Exalted or at home: many children, and glad to give food.", "@ high"],
  [40, "work", "+ Exalted or at home: holds office under the ruler. || -[rivals] Exalted or at home: trouble from enemies.", "@ high"],
  [41, "children", "loss-[children] With a hard planet or in its sign: children are lost.", "bad:yk"],
  [42, "health mind", "illness-[health mind] With a hard planet or in its sign: disorder of the mind and like illness.", "bad:yk"],
  [43, "character", "conduct- The eighth lord with a hard planet: does wrong.", "L8 with hard"],
  [44, "character", "+ Brave."],
  [45, "children", "~ Adopts a child."],
]);
ma(6, [
  [46, "fame", "+ Well known."],
  [47, "work", "+ Able in work."],
  [48, "rivals children home", "+ Destroys enemies and has children; in the 27th year has horses to ride."],
  [49, "rivals", "+ Enemies come to an end."],
  [50, "rivals fame", "+ With a hard planet, in its sign or under its eye: the good of this place comes in full.", "bad:kyd"],
  [51, "health", "illness- With a hard planet, in its sign or under its eye: pains from wind.", "bad:kyd"],
  [52, "health", "illness- In a sign of Mercury: disease of the skin such as leprosy.", "@ sign Ge Vi", "no good:d"],
  [53, "health", "+ In a sign of Mercury, but seen by a gentle planet: disease of the skin does not come.", "@ sign Ge Vi", "@ seen soft"],
]);
ma(7, [
  [54, "marriage", "- The partner suffers.", "no good:d"],
  [55, "marriage", "loss-[marriage] With a hard planet or in its sign: the partner is lost.", "bad:ky", "no good:d"],
  [56, "marriage", "loss-[marriage] With a gentle planet: the partner goes first.", "@ with soft"],
  [57, "travel", "~ Much abroad."],
  [59, "marriage", "conduct-[marriage] Takes another partner through theft or an affair, and keeps bad company in love.", "no good:d"],
  [64, "marriage", "loss-[marriage] With a foe: more than one partner is lost.", "bad:s", "no good:d"],
  [65, "character", "conduct- Proud, and without courage.", "no good:d"],
  [65, "marriage", "+ Seen by a gentle planet: the harm of this place is taken away.", "@ seen soft"],
]);
ma(8, [
  [66, "health", "illness- Disease of the eyes and difficulty in passing water. || death- Half the full span of life. || death-[father] Danger to the father's life."],
  [67, "marriage", "+ Happiness through marriage. || -[children] Few children. || illness- Pains from wind."],
  [68, "health family", "+ With a gentle planet: a healthy body, and the household grows. || death+ With a gentle planet: lives long.", "@ with soft"],
  [69, "health", "illness- With a hard planet, in its sign or under its eye: wind, wasting and trouble in passing water.", "bad:kyd"],
  [70, "longevity", "death~ With a hard planet, in its sign or under its eye: a middling span of life.", "bad:kyd"],
  [71, "longevity", "death+ The eighth lord strong: the full span of life.", "L8 able"],
]);
ma(9, [
  [72, "father", "death-[father] Danger to the father's life."],
  [73, "fortune", "- Without fortune."],
  [74, "character", "conduct- Exalted or at home: an affair with a teacher's partner.", "@ high"],
]);
ma(10, [
  [75, "fame", "+ Dear to people."],
  [76, "siblings", "death+[siblings] The tenth lord strong: a brother or sister lives long.", "L10 able"],
  [77, "fortune", "+ The tenth lord strong: rare good fortune, given to meditation and devoted to teachers.", "L10 able"],
  [78, "work", "- With a hard planet: work meets obstacles.", "@ with hard"],
  [79, "work", "+ With a gentle planet or in its sign: work succeeds.", "good:yk"],
  [80, "fame wealth", "+ Fame and standing; able to earn from the 18th year."],
  [81, "work self", "+ Able in everything, and firm of body. || conduct- With the mind of a thief."],
  [81, "work", "- In a hard planet's sign: work meets obstacles.", "bad:k"],
  [82, "character", "conduct- With a hard planet or in its sign: does wrong.", "bad:yk"],
  [83, "work", "+ With the lords of the ninth and tenth: anointed as ruler or heir.", lords("Ma", 9, 10)],
  [84, "wealth", "+ With Jupiter: wealth that runs to elephants.", "@ with Ju"],
  [85, "home", "+ With Jupiter: rich in land.", "@ with Ju"],
]);
ma(11, [
  [86, "work wealth gains", "+ Busy with many things, wealthy, and quick to gain by own merit."],
  [87, "work", "+ With the eleventh lord: has power over a realm.", "@ with L11"],
  [88, "work", "+ With two gentle planets: has power over a great realm.", two("Ma", "soft")],
  [89, "siblings wealth", "+ Has the wealth of a brother or sister."],
]);
ma(12, [
  [90, "wealth", "- Money is wanting. || illness- A body of wind and bile."],
  [91, "character", "conduct- With a hard planet: a hypocrite.", "@ with hard"],
]);

// ================================================================ 4. Mercury
const me = on(4, "Me");
me(1, [
  [1, "learning", "+ Learned, and well read in matters such as the rites of marriage."],
  [2, "learning character travel", "+ At home in many lands, versed in mantras and able to drive off evil spirits; gentle in speech, patient and kind."],
  [3, "travel gains learning", "+ In the 27th year a pilgrimage, much gain and much learning."],
  [4, "health", "illness- With a hard planet or in its sign: bile, pallor and illness of the body.", "bad:yk"],
  [5, "health", "+ With a gentle planet or in its sign: a healthy body.", "good:yk"],
  [6, "self learning", "+ A body that shines like gold; has studied the stars. || illness- A faulty limb and disease of the eyes. || conduct- Set against good people."],
  [7, "siblings", "- In the 17th year brothers and sisters quarrel."],
  [8, "character", "conduct- Cheats others."],
  [9, "siblings", "+ Exalted or at home: happiness from brothers and sisters.", "@ high"],
  [10, "release", "death+[release] Exalted or at home: reaches the best of worlds after this life.", "@ high"],
  [11, "release", "death-[release] With a hard planet, under its eye or in its fall: goes to a bad world after this life.", "bad:ydn"],
  [12, "home", "- With a hard planet, under its eye or in its fall: no ease in bed, and worships small gods.", "bad:ydn"],
  [13, "health", "illness- With Saturn or another hard planet: harm to the left eye.", "@ with hard", (k) => say(!k.with("Me").includes("Ju") && !k.with("Me").includes(k.lord(6)), "neither Jupiter nor the sixth lord is with it", "Me")],
  [14, "wealth", "- Spends on the unworthy."],
  [15, "character", "+ Puts an end to wrong."],
  [16, "wealth character", "+ With a gentle planet: money and grain for certain, and a religious mind.", "@ with soft"],
  [17, "learning self", "+ Knows weapons, mathematics and logic; happy, and firm of body."],
]);
me(2, [
  [18, "children learning wealth", "+ Many children, talkative, well versed in the Vedas, carries out what is resolved, rich and virtuous; much learning in the 15th year."],
  [19, "gains", "+ Brings much gain."],
  [20, "learning", "- With a hard planet, in its sign, a foe's sign or its fall: without learning.", "bad:ykfn"],
  [21, "character", "conduct- With a hard planet, in its sign, a foe's sign or its fall: harsh. || illness- With a hard planet, in its sign, a foe's sign or its fall: disease of wind.", "bad:ykfn"],
  [22, "wealth", "+ Joined or seen by a gentle planet: wealthy.", "good:yd"],
  [23, "learning", "+ Joined or seen by a gentle planet: learned.", "good:yd"],
  [24, "learning", "+ Joined or seen by Jupiter: a master of mathematics.", "@ touch Ju"],
]);
me(3, [
  [25, "siblings", "+ Has brothers and sisters, and much happiness."],
  [26, "home children", "+ In the 15th year land and children."],
  [27, "wealth", "+ Money comes."],
  [28, "character", "+ Of good qualities."],
  [29, "character", "+ The third lord strong: patient and steady. || death+ The third lord strong: lives long.", "L3 able"],
  [30, "siblings mind", "- The third lord weak: brothers and sisters suffer, and there is fear.", "L3 weak"],
  [31, "siblings", "death+[siblings] The third lord strong: a brother or sister lives long.", "L3 able"],
]);
me(4, [
  [32, "self mother father", "+ Quick of hand, steady, large-eyed, and happy in father and mother."],
  [33, "learning mind", "+ Wise and happy."],
  [34, "home", "conduct~[home wealth] In the 16th year has many vehicles by taking what is others'."],
  [35, "home", "+ The fourth lord strong: gets a palanquin to ride in.", "L4 able"],
  [36, "home", "- With Rahu, Ketu or Saturn: harm through vehicles.", "@ with Ra/Ke/Sa"],
  [37, "home family", "- With Rahu, Ketu or Saturn: no joy of land, and at odds with kin. || conduct- With Rahu, Ketu or Saturn: deceitful.", "@ with Ra/Ke/Sa"],
]);
me(5, [
  [38, "mother mind", "+ Happiness from the mother; intelligent and sweet in speech. || -[children] Obstacles over children. || death-[mother] Danger to the life of the mother's brother."],
  [39, "children", "loss-[children] The fifth lord weak or with a hard planet: children are lost.", "L5 weak | L5 with hard"],
  [40, "children", "~ The fifth lord weak or with a hard planet: adopts a child.", "L5 weak | L5 with hard"],
  [40, "learning", "~ Versed in mantras. || conduct- Does wrong."],
]);
me(6, [
  [41, "work", "+ Honoured by the ruler. || -[learning] Obstacles in study. || conduct- Showy, and a hero in quarrels."],
  [42, "work", "+ In the 30th year much friendship with the ruler."],
  [43, "work", "~ Writes letters and papers."],
  [44, "health", "illness- In a sign of Mars: dark patches of the skin and like diseases.", "@ sign Ar Sc"],
  [45, "rivals family", "- With Saturn, Rahu or Ketu: quarrels with kin and enemies. || illness- With Saturn, Rahu or Ketu: pains from wind.", "@ with Sa/Ra/Ke"],
  [46, "family", "+ The sixth lord strong: the strong one among kin.", "L6 able"],
  [47, "family", "loss- In a foe's sign or its fall: kin are lost.", "bad:fn"],
]);
me(7, [
  [48, "mother character", "+ Happiness from the mother; rides horses, knows what is right and is large-minded."],
  [49, "fame work", "+ Fame that reaches the ends of the land, and honour from the ruler."],
  [50, "home", "+ With a gentle planet: in the 24th year gets a palanquin to ride in.", "@ with soft"],
  [51, "marriage", "~ Thinks as the partner does."],
  [52, "character", "conduct- Eats what should not be eaten."],
  [53, "marriage", "+ The seventh lord strong: one marriage.", "L7 able"],
  [54, "marriage", "loss-[marriage] The seventh lord weak and with a hard planet: the partner is lost.", "L7 weak", "L7 with hard"],
]);
me(8, [
  [57, "home", "+ Much land. || death+ Mercury here makes for long life."],
  [58, "children", "+ Seven children."],
  [59, "fame", "+ In the 25th year wins standing of many kinds."],
  [60, "fame", "+ Known for fame."],
  [61, "longevity", "death+ The eighth lord strong: the full span of life.", "L8 able"],
  [62, "longevity", "death- The eighth lord in a foe's sign, in its fall or with a hard planet: a short life.", "L8 foe | L8 fallen | L8 with hard"],
  [63, "longevity", "death+ Exalted, at home or with a gentle planet: the full span of life.", "good:uy"],
]);
me(9, [
  [64, "children", "+ Many children."],
  [65, "learning fortune gains", "+ A master of the Vedas, trained in music, skilful, religious, powerful and with much gain. || death+[father] The father lives long."],
  [66, "fortune", "+ Given to austerity and meditation."],
]);
me(10, [
  [67, "work fame", "+ Good works succeed; steady, widely famed and of many interests."],
  [68, "health", "illness- In the 28th year disease of the eyes."],
  [69, "work fortune", "+ Exalted, at home or with Jupiter: performs great rites and many works.", "@ high | @ with Ju"],
  [70, "work", "- In a foe's sign or with a hard planet: foolish undertakings and obstacles. || conduct- In a foe's sign or with a hard planet: does wrong and keeps no good custom.", "bad:fy"],
]);
me(11, [
  [71, "fortune home", "+ Brings many happy events."],
  [72, "wealth", "+ Wealthy in many ways."],
  [73, "home children wealth", "+ After the 19th year land, children and money; kind."],
  [74, "wealth", "- With a hard planet or in its sign: money is lost through low dealings.", "bad:ky"],
  [75, "wealth", "+ Exalted or at home: wealthy by good means.", "@ high"],
]);
me(12, [
  [76, "learning", "+ Wise."],
  [77, "character", "+ Generous."],
  [78, "mind", "- With a hard planet: of an unsteady mind.", "@ with hard"],
  [79, "fame", "- With a hard planet: at odds with the ruler and with people.", "@ with hard"],
  [80, "release", "+ With a gentle planet: money goes to good causes.", "@ with soft"],
  [81, "learning", "- Without schooling."],
]);

// ================================================================ 5. Jupiter
const ju = on(5, "Ju");
ju(1, [
  [1, "learning", "+ At home: a master of grammar.", "@ own"],
  [2, "learning children", "+ At home: knows three Vedas, has many children, and is happy and wise. || death+ At home: lives long.", "@ own"],
  [3, "fortune learning", "+ Exalted: learning, children, happiness and long life come in full.", "@ exalted"],
  [4, "work", "+ Exalted: in the 16th year rises like a great ruler.", "@ exalted"],
  [5, "character", "conduct- In a foe's or a hard planet's sign, in its fall, or with a hard planet: does low things.", "bad:fnky"],
  [6, "mind family travel", "- In a foe's or a hard planet's sign, in its fall, or with a hard planet: an unsteady mind, leaves own people, wanders, and is disliked by many. || loss-[children] Without strength or with a hard planet: no children. || conduct- Without strength or with a hard planet: ungrateful and proud. || death~ Without strength or with a hard planet: a middling span of life.", "bad:fnky"],
]);
ju(2, [
  [7, "wealth mind", "+ Wealthy, intelligent, pleasing in speech and powerful; in the 16th year money and grain increase."],
  [7, "wealth", "+ Exalted or at home: rich.", "@ high"],
  [8, "learning", "- With a hard planet: obstacles in study.", "@ with hard"],
  [9, "character", "conduct- With a hard planet: steals and cheats, speaks ill and is fond of lies.", "@ with hard"],
  [10, "character", "conduct- In its fall and with a hard planet: drinks, and falls from good conduct.", "@ fallen", "@ with hard"],
  [11, "family", "loss- In its fall and with a hard planet: brings the family to ruin.", "@ fallen", "@ with hard"],
  [12, "marriage", "loss-[children] In its fall and with a hard planet: no children. || conduct~[marriage] In its fall and with a hard planet: takes another partner.", "@ fallen", "@ with hard"],
]);
ju(3, [
  [13, "siblings work", "+ Brothers and sisters increase; skilful, and carries out what is resolved. || conduct- Very greedy."],
  [14, "family", "- Brings blame upon kin."],
  [16, "siblings", "death+[siblings] The third lord strong: brothers and sisters live long.", "L3 able"],
  [17, "siblings", "loss-[siblings] The third lord with a hard planet: brothers and sisters are lost.", "L3 with hard"],
  [18, "wealth mind", "- The third lord with a hard planet: impatient, slow of mind and poor.", "L3 with hard"],
]);
ju(4, [
  [19, "home mind", "+ Happy, with land and plenty of milk; intelligent and good of heart."],
  [20, "home", "+ The fourth lord strong and with Venus or the Moon: is carried by bearers.", "L4 able", "L4 with Ve/Mo"],
  [21, "home", "+ The fourth lord strong and with Venus or the Moon: much land, horses and a large house.", "L4 able", "L4 with Ve/Mo"],
  [22, "home", "- The fourth lord joined or seen by a hard planet: without land or vehicle.", "L4 touch hard"],
  [23, "home family", "- The fourth lord joined or seen by a hard planet: lives in another's house, at odds with kin. || loss-[mother] The fourth lord joined or seen by a hard planet: the mother is lost.", "L4 touch hard"],
]);
ju(5, [
  [24, "mind fame family work", "+ Clever, large-eyed, eloquent and powerful, glad to give food, dear to the family; in the 18th year command of an army through the ruler's door."],
  [25, "children", "+ Many children."],
  [26, "children", "loss-[children] The fifth lord in a hard planet's or a foe's sign or in its fall: children are lost.", "L5 foe | L5 fallen | L5 host hard"],
  [27, "children", "~ The fifth lord in a hard planet's or a foe's sign or in its fall: one child.", "L5 foe | L5 fallen | L5 host hard"],
  [28, "wealth", "+ Wealthy."],
  [29, "wealth", "- Money is spent at the ruler's door, on the ruler's account."],
  [30, "children", "loss-[children] Jupiter or the fifth lord with Rahu or Ketu: children are lost by a serpent's curse.", "@ with Ra/Ke | L5 with Ra/Ke", "no good:d"],
  [31, "children", "+ Jupiter or the fifth lord with Rahu or Ketu, but a gentle planet looks on: children are not lost.", "@ with Ra/Ke | L5 with Ra/Ke", "@ seen soft"],
]);
ju(6, [
  [32, "rivals family children", "+ Enemies come to an end, kin increase, and grandchildren are seen. || illness- Marks of wounds on the body."],
  [32, "health", "+ With a gentle planet: free of illness.", "@ with soft"],
  [33, "health", "illness- With a hard planet or in its sign: wind and chills.", "bad:yk"],
  [34, "health", "illness- In a sign of Saturn with Rahu: a great disease.", "@ sign Cp Aq", "@ with Ra"],
]);
ju(7, [
  [35, "learning wealth marriage", "+ Master of learning and wealth, with much gain and a devoted partner, though full of worry."],
  [36, "marriage", "conduct~[marriage] The seventh lord weak, under a hard planet's eye, or with Mars, Saturn, Rahu or Ketu: another partner.", "L7 weak | L7 with Ra/Ke/Sa/Ma | L7 seen hard"],
  [37, "marriage wealth", "+ Exalted, at home or with a gentle planet: one marriage, much wealth through the partner, and happiness.", "good:uy"],
  [37, "fame", "+ In the 34th year wins standing."],
]);
ju(8, [
  [38, "longevity", "death- A short life. || conduct- Does low things.", "not @ high"],
  [39, "character", "conduct- With a hard planet: falls from good conduct.", "@ with hard"],
  [40, "longevity", "death+ The eighth lord in the eighth with a gentle planet: lives long.", "L8 in 8", "L8 with soft"],
  [41, "longevity", "death- The eighth lord weak: a short life.", "L8 weak"],
  [42, "marriage", "conduct-[marriage] With a hard planet: an affair after the 17th year.", "@ with hard"],
  [43, "learning health", "+ Exalted or at home: free of illness, enterprising, learned and well versed in the Vedas, though not strong. || death+ Exalted or at home: lives long.", "@ high"],
]);
ju(9, [
  [44, "fortune", "+ Religious."],
  [45, "fortune wealth fame", "+ Austere, good and wealthy; good works succeed, standing is wide, and many are looked after; performs a great rite in the 35th year. || death+[father] The father lives long."],
]);
ju(10, [
  [46, "work fame", "+ Religious, does good works, reads the Gita aloud, able and of full-grown fame, honoured by many."],
  [47, "work fortune", "+ The tenth lord strong: great rites are completed.", "L10 able"],
  [48, "work", "- With a hard planet or in its sign: work meets obstacles.", "bad:yk"],
  [49, "travel", "- With a hard planet or in its sign: no gain from journeys. || conduct- With a hard planet or in its sign: does wrong.", "bad:yk"],
]);
ju(11, [
  [50, "learning wealth gains", "+ Learned, wealthy and with much gain; rides a horse in the 32nd year."],
  [51, "fame", "+ Wins standing of many kinds."],
  [52, "gains", "+ With both a gentle and a hard planet: gains elephants.", "@ with soft", "@ with hard"],
  [53, "fortune", "+ Fortune grows."],
  [53, "gains", "+ With the Moon: gains what was laid up or buried.", "@ with Mo"],
]);
ju(12, [
  [54, "learning", "~ Well read, knows mathematics and enjoys pleasures, but is poor and has few children."],
  [55, "health", "illness- Knots and wounds. || conduct- Not worthy."],
  [56, "release", "death+[release] Exalted, at home or with a gentle planet: reaches heaven after this life.", "good:uy"],
  [57, "release", "death-[release] With a hard planet: goes to a bad world after this life.", "@ with hard"],
  [58, "release", "+ Money goes to religious causes."],
]);

// ================================================================ 6. Venus
const ve = on(6, "Ve"), faint = (k: Kit): Found => { const h = k.rules("Ve").filter((x) => x === 8 || x === 12); return say(h.length && k.unable("Ve"), `Venus rules house ${h.join(" and ")} and is without strength`, "Ve"); };
ve(1, [
  [1, "learning", "+ Knows mathematics."],
  [2, "marriage self", "+ Loves the partner, fine clothes, ornaments and beauty; virtuous. || death+ Lives long."],
  [3, "marriage wealth learning", "+ Dear to the other sex, wealthy and learned."],
  [4, "wealth", "+ With a gentle planet: many ornaments.", "@ with soft"],
  [5, "self", "+ A body that shines like gold."],
  [6, "character", "conduct- Joined or seen by a hard planet, and fallen or lost in the Sun's light: steals and cheats.", "bad:yd", "@ fallen | @ combust"],
  [7, "health", "illness- Joined or seen by a hard planet, and fallen or lost in the Sun's light: wind and phlegm.", "bad:yd", "@ fallen | @ combust"],
  [8, "health", "illness- The first lord with Rahu: swelling of the private parts.", "L1 with Ra"],
  [9, "wealth home", "+ A gentle planet in the fourth house: wealth that runs to elephants.", "H4 with soft"],
  [10, "work", "+ At home: rises like a great ruler.", "@ own"],
  [11, "marriage", "~ As lord of the 8th or 12th and weak: two marriages.", faint],
  [12, "fortune", "- As lord of the 8th or 12th and weak: fortune is unsteady.", faint],
  [13, "character", "conduct- As lord of the 8th or 12th and weak: a cruel mind.", faint],
]);
ve(2, [
  [14, "wealth family", "+ Wealthy, with a family, good food and modest manners."],
  [15, "self wealth", "+ Fine eyes, a fine face and money."],
  [16, "character", "+ Kind, and helpful to others."],
  [17, "marriage", "+ In the 32nd year finds an excellent partner."],
  [18, "health", "illness- The second lord weak and in the 6th, 8th or 12th: the eyes go wrong.", "L2 weak", "L2 in bad"],
  [19, "family", "loss-[family wealth] With the Moon: without family, and money is destroyed. || illness- With the Moon: blind at night, with disease of the eyes.", "@ with Mo"],
]);
ve(3, [
  [20, "siblings work", "+ Skilful; brothers and sisters increase, and what is resolved is done. || conduct- Very greedy. || loss-[siblings] Later on, no brothers or sisters are left."],
  [21, "siblings wealth", "+ In time comes to care for brothers and sisters, and enjoys money."],
  [22, "siblings", "+ The third lord strong, exalted or at home: brothers and sisters increase.", "L3 able | L3 high"],
  [22, "siblings", "loss-[siblings] The third lord in the 6th, 8th or 12th and with a hard planet: brothers and sisters are lost.", "L3 in bad", "L3 with hard"],
]);
ve(4, [
  [23, "self mind siblings", "+ Good-looking, intelligent, happy, patient, and glad in brothers and sisters."],
  [24, "home", "+ In the 30th year gets a horse or vehicle."],
  [25, "home", "+ Plenty of milk."],
  [25, "home wealth", "+ The fourth lord strong: horses, palanquins, gold and a full retinue increase.", "L4 able"],
  [26, "home", "- Weak, and with a hard planet or in its sign, a foe's sign or its fall: without land or vehicle.", "@ weak", "bad:ykfn"],
  [27, "mother", "- Weak, and in hard company or a bad sign: the mother has trouble.", "@ weak", "bad:ykfn"],
  [28, "marriage", "conduct~[marriage] Weak, and in hard company or a bad sign: takes another partner.", "@ weak", "bad:ykfn"],
]);
ve(5, [
  [29, "mind work", "+ Intelligent; a minister or the head of an army."],
  [30, "family marriage children", "+ Lives to know a grandmother, and has partner and children while young."],
  [31, "work marriage", "+ Honoured by the ruler, a minister, wise, and more and more glad in marriage."],
  [32, "mind", "- With a hard planet or in its sign, in a foe's sign or its fall: a dull mind. || loss-[children] With a hard planet or in its sign, in a foe's sign or its fall: children are lost.", "bad:ykfn"],
  [33, "mind children home", "+ With a gentle planet: intelligent, with well-guided children and a vehicle.", "@ with soft"],
]);
ve(6, [
  [34, "family rivals children", "+ Kin and children come, enemies end, and there are grandchildren."],
  [35, "children", "+ Noble children. || -[wealth] Spends on the unworthy. || conduct- Deceitful in speech. || illness- Sickly."],
  [36, "rivals family", "~ The sixth lord strong: enemies and kin both increase.", "L6 able"],
  [36, "rivals family", "~ In its fall, with a hard planet or a foe, or with the sixth lord joined by the Moon: enemies and kin are both lost.", or(["Ve with hard"], [withFoe("Ve")], ["Ve fallen"], ["L6 with Mo"])],
]);
ve(7, [
  [37, "marriage", "conduct~[marriage] Strong in desire, and fond of kisses."],
  [38, "wealth home work family", "+ Wealthy, with vehicles, skilled in all work, with leading people, kin and partner around. || conduct-[marriage] Goes after others' partners, and bears the partner ill will."],
  [39, "marriage", "loss-[marriage] With a hard planet, in a foe's sign or in its fall: the partner is lost.", "bad:yfn"],
  [40, "marriage", "~ With a hard planet, in a foe's sign or in its fall: two marriages.", "bad:yfn"],
  [41, "marriage", "conduct~[marriage] With two hard planets or more: several partners one after another.", two("Ve", "hard")],
  [42, "children", "loss-[children] With two hard planets or more: no children.", two("Ve", "hard")],
  [43, "wealth marriage", "+ Exalted, at home or with a gentle planet: great wealth in the partner's country.", "good:uy"],
  [44, "marriage", "+ Exalted, at home or with a gentle planet: great strength through the partner, and the company of women.", "good:uy"],
]);
ve(8, [
  [45, "self", "+ Happy. || death-[mother] Danger to the mother's life in the 4th year."],
  [46, "marriage", "+ A partner who means well. || -[mind] Never content. || death- Half the full span of life. || illness- Sickly."],
  [47, "longevity", "death+ In a gentle planet's sign: the full span of life.", "@ host soft"],
  [48, "longevity", "death- With a hard planet: a short life.", "@ with hard"],
]);
ve(9, [
  [49, "fortune", "+ Religious, austere and regular in rites."],
  [50, "fortune marriage children", "+ Fine marks on the feet; righteous, with growing pleasures, a partner and children."],
  [51, "father", "death+[father] The father lives long.", "not @ with hard"],
  [52, "father", "death-[father] With a hard planet: danger to the father's life.", "@ with hard"],
  [53, "wealth", "- With a hard planet or in its sign, in a foe's sign or its fall: money is lost.", "bad:ykfn"],
  [54, "character", "conduct- With a hard planet or in its sign, in a foe's sign or its fall: an affair with a teacher's partner.", "bad:ykfn"],
  [55, "fortune", "+ With a gentle planet: fortune grows.", "@ with soft"],
  [56, "work", "+ With a gentle planet: rises like a great ruler.", "@ with soft"],
  [57, "fortune home", "+ With the lords of the fourth and seventh: great fortune, with horses, palanquins and other vehicles.", lords("Ve", 4, 7)],
  [58, "self", "+ Fond of clothes and ornaments."],
]);
ve(10, [
  [59, "fame", "+ Of great power."],
  [59, "work", "- With a hard planet: work meets obstacles.", "@ with hard"],
  [59, "home", "+ With Jupiter, Mercury or the Moon: rides in many vehicles.", "@ with Ju/Me/Mo"],
  [60, "fortune work", "+ With Jupiter, Mercury or the Moon: completes many great rites.", "@ with Ju/Me/Mo"],
  [61, "fame work fortune", "+ With Jupiter, Mercury or the Moon: fame to the ends of the land, royal rank in many ways, great fortune and ready speech.", "@ with Ju/Me/Mo"],
]);
ve(11, [
  [62, "learning wealth home", "+ Learned, very wealthy, kind, and gains land."],
  [62, "home", "+ With a gentle planet: many vehicles.", "@ with soft"],
  [63, "gains", "conduct~[gains] With a hard planet: money comes by wrongdoing.", "@ with hard"],
  [64, "gains", "+ With a gentle planet: money comes by good means.", "@ with soft"],
  [64, "gains", "- In its fall, or with the eighth lord and a hard planet: no gains.", or(["Ve fallen"], ["Ve with L8", "Ve with hard"])],
]);
ve(12, [
  [65, "wealth", "- Very poor.", "no good:y"],
  [66, "character", "conduct- With a hard planet: greedy for pleasure.", "@ with hard"],
  [67, "wealth", "+ With a gentle planet: great wealth.", "@ with soft"],
  [68, "home", "+ With a gentle planet: the comfort of a good bed and couch. || death+[release] With a gentle planet: reaches a good world after this life.", "@ with soft"],
  [68, "release", "death-[release] With a hard planet: goes to hell after this life.", "@ with hard"],
]);

// ================================================================ 7. Saturn
const sa = on(7, "Sa");
sa(1, [
  [1, "health", "illness- A body of wind and bile."],
  [2, "work wealth", "+ Exalted: master of a town or village, with plenty of money and grain.", "@ exalted"],
  [3, "father wealth", "+ At home: has the father's wealth.", "@ own"],
  [4, "fortune", "+ In a sign of the fourth or tenth lord: great fortune.", "@ host L4/L10"],
  [5, "work", "+ In a sign of the fourth or tenth lord: rises like a great ruler.", "@ host L4/L10"],
  [6, "wealth", "- Seen by the Moon: lives by asking for alms.", "@ seen Mo", (k) => say(!k.seenBy("Sa").some((g) => g !== "Mo" && k.soft(g)), "no other gentle planet looks at it", "Sa")],
  [7, "wealth", "+ Seen by the Moon and by another gentle planet: does not come to ask for alms.", "@ seen Mo", (k) => { const x = k.seenBy("Sa").filter((g) => g !== "Mo" && k.soft(g)); return say(x.length, `${k.names(x)} looks at Saturn too`, "Sa", ...x); }],
]);
sa(2, [
  [8, "wealth", "- Money is wanting. || ~[marriage] Two marriages."],
  [9, "home", "- With a hard planet: little land. || conduct-[character marriage] With a hard planet: deceives in love, and heads a religious house. || illness- With a hard planet: disease of the eyes.", "@ with hard"],
]);
sa(3, [
  [10, "siblings", "loss-[siblings] Harm to brothers and sisters.", "not @ high"],
  [11, "character", "conduct- Of bad ways."],
  [12, "siblings", "+ Exalted or at home: brothers and sisters increase.", "@ high"],
  [13, "siblings", "- With a hard planet: at odds with brothers and sisters.", "@ with hard"],
]);
sa(4, [
  [14, "mother", "loss-[mother] The mother is lost, and there is a second mother.", "not @ high"],
  [15, "home wealth", "- Comfort is lost, and money is wanting.", "not @ high"],
  [16, "home mother", "+ Exalted or at home: the harm of this place does not come.", "@ high"],
  [17, "home", "+ Exalted or at home: rides horses and palanquins.", "@ high"],
  [18, "mother", "death+[mother] As lord of the ascendant: the mother lives long.", "L1 in 4", (k) => say(k.lord(1) === "Sa", "Saturn rules the ascendant", "Sa")],
  [19, "home", "+ As lord of the ascendant: happy.", (k) => say(k.lord(1) === "Sa", "Saturn rules the ascendant", "Sa")],
  [20, "mother", "death-[mother] With the eighth lord: danger to the mother's life.", "@ with L8"],
  [21, "home", "- With the eighth lord: comfort is lost.", "@ with L8"],
]);
sa(5, [
  [22, "wealth", "- Very poor. || ~[children] Adopts a child. || loss-[children] No child of own. || conduct- Of bad ways."],
  [24, "marriage", "~ Seen by Jupiter: two marriages.", "@ seen Ju"],
  [25, "children", "~ Seen by Jupiter: no children by the first marriage, children by the second.", "@ seen Ju"],
  [26, "marriage", "conduct~[marriage] Strong: several partners.", "@ able"],
]);
sa(6, [
  [27, "rivals", "+ Enemies come to an end. || -[family] Few kin."],
  [28, "wealth", "+ Rich in money and grain."],
  [28, "travel", "~ With Mars: moves about in other lands.", "@ with Ma"],
  [29, "work", "+ With Mars: a small share of royal rank.", "@ with Ma"],
  [30, "fortune", "~ With Mars: happiness at times, and at times the good of the place is broken.", "@ with Ma"],
  [31, "health", "illness- As lord of the eighth: danger, disease of wind, sharp pains and wounds.", (k) => say(k.lord(8) === "Sa", "Saturn rules the eighth house", "Sa")],
]);
sa(7, [
  [32, "marriage mind", "- A thin partner, and great sorrow. || illness- Faults of the body. || conduct- Goes to prostitutes."],
  [32, "marriage", "conduct~[marriage] Exalted or at home: many partners.", "@ high"],
  [33, "marriage", "conduct~[marriage] With Ketu: given to the pleasures of love.", "@ with Ke"],
  [36, "marriage", "conduct-[marriage] With Venus: an affair with another's partner.", "@ with Ve"],
]);
sa(8, [
  [37, "wealth work", "- Poor, and serves others. || death~ Three quarters of the full span of life."],
  [38, "longevity", "death+ Exalted or at home: lives long.", "@ high"],
  [39, "longevity", "death- The eighth lord in a foe's sign or its fall: a short life.", "L8 foe | L8 fallen"],
  [40, "wealth", "- Food comes hard."],
]);
sa(9, [
  [41, "fortune", "+ Restores old buildings; in the 39th year founds tanks and temple gates. || conduct- Falls from good conduct."],
  [42, "father", "death+[father] Exalted or at home: the father lives long.", "@ high"],
  [43, "father", "death-[father] Weak and with a hard planet: danger to the father's life.", "@ weak", "@ with hard"],
]);
sa(10, [
  [44, "fortune travel", "+ In the 25th year bathes in the Ganges. || conduct- Very greedy. || illness- A body of bile."],
  [45, "work", "- With a hard planet: work meets obstacles.", "@ with hard"],
  [45, "work", "+ With a gentle planet: work succeeds.", "@ with soft"],
]);
sa(11, [
  [46, "wealth home work", "+ Very wealthy, gains land and serves the ruler. || -[gains] Puts obstacles in the way."],
  [47, "learning", "+ Exalted or at home: learned.", "@ high"],
  [48, "fortune wealth home", "+ Exalted or at home: great fortune, much wealth and a vehicle.", "@ high"],
]);
sa(12, [
  [49, "character", "conduct- Falls from good conduct. || illness- A faulty limb."],
  [50, "health", "illness- With a hard planet: harm to an eye.", "@ with hard"],
  [51, "self", "+ With a gentle planet: happy, with good eyes. || death+[release] With a gentle planet: reaches a good world after this life.", "@ with soft"],
  [52, "release", "death-[release] With a hard planet: goes to hell after this life.", "@ with hard"],
  [53, "wealth", "- Poor, and spends on the unworthy."],
]);

// ================================================================ 8. Rahu and Ketu, whichever of the two holds the house
const no = (h: number, rows: Row[]) => rows.forEach(([n, t, text, ...more]) => w(`8.${n}`, t, text, or(...(["Ra", "Ke"] as Graha[]).map((g) => [`${g} in ${h}`, ...more.map(turn(g))]))));
no(1, [
  [1, "children", "loss-[children] A child is born dead."],
  [2, "character", "+ In Aries, Taurus or Cancer: kind.", "@ sign Ar Ta Cn"],
  [3, "self", "+ In Aries, Taurus or Cancer: has many pleasures.", "@ sign Ar Ta Cn"],
  [4, "self", "~ Seen by any planet: a mark on the face.", "@ seen soft | @ seen hard"],
]);
no(2, [
  [5, "wealth", "- Poor. || ~[self] Dark of skin. || illness- Illness of the body. || loss-[children] Grief over a child."],
  [6, "self", "~ With a hard planet: a mark on the chin.", "@ with hard"],
]);
no(3, [
  [7, "wealth", "+ Plenty of sesame, beans and other grain."],
  [8, "self", "~ With a gentle planet: a mark on the throat.", "@ with soft"],
]);
no(4, [
  [9, "wealth", "+ Many ornaments. || ~[marriage work] Two marriages, and serves others."],
  [9, "mother", "- With a hard planet: trouble to the mother for certain.", "@ with hard", "no good:yd"],
  [10, "mother", "+ Joined or seen by a gentle planet: the mother is not troubled.", "good:yd"],
]);
no(5, [
  [11, "children", "loss-[children] Children are wanting, or are lost by a serpent's curse."],
  [12, "children", "~ Setting up a serpent shrine brings a child."],
  [13, "work home", "- Under the ruler's anger, and lives in a bad place. || illness- Disease of wind. || conduct- Takes to bad ways."],
]);
no(6, [
  [14, "character", "+ Steady, and very happy."],
  [15, "marriage", "conduct-[marriage] With the Moon: an affair with a ruler's partner.", "@ with Mo"],
  [16, "wealth", "- With the Moon: poor. || conduct- With the Moon: a thief.", "@ with Mo"],
]);
no(7, [
  [17, "marriage", "loss-[marriage] Two marriages; the first partner is lost, and the second has a swelling in the belly.", "no good:y"],
  [18, "health", "illness- With a hard planet: swellings in the neck.", "@ with hard"],
  [19, "health", "+ With a gentle planet: swellings in the neck go away.", "@ with soft"],
  [20, "marriage", "~ As a rule, two marriages.", "no good:y"],
  [21, "marriage", "+ With a gentle planet: one marriage only.", "@ with soft"],
]);
no(8, [
  [22, "longevity", "death- Lives to 32. || illness- Very sickly.", "no good:y"],
  [23, "longevity", "death- With a gentle planet: lives to 45.", "@ with soft"],
  [23, "longevity", "death~ The eighth lord strong or exalted: lives to 60.", "L8 able | L8 exalted"],
]);
no(9, [[24, "work fortune", "- Serves others, and lets religious duty go. || loss-[children] No children."]]);
no(10, [
  [26, "home", "- Lives in a bad place.", "no good:y"],
  [27, "home", "+ With a gentle planet: lives in a good place.", "@ with soft"],
  [28, "learning", "+ Devoted to poetry."],
]);
no(11, [[29, "children", "+ Rich in children."], [30, "wealth", "+ Rich in money and grain."]]);
no(12, [[31, "children", "- Few children."], [32, "health", "illness- Disease of the eyes. || death-[release] Goes a bad way after this life."]]);

export const RULES: BookRule[] = done();

/*
 * Left out, and why.
 * 2.34 to 2.46: the rest of the Moon in the 6th, and the Moon in the 7th and 8th. Two pages (20 and 21) are missing from the scan. 2.47 to 2.49 stand there too; their sense is taken from the Hindi on the next page and given at 2.47.
 * 1.102: one reading gives great fortune and the other little. 3.58: a list of good and bad places with one result that does not fit. 5.15: the year of the journey cannot be read.
 * 3.16: judges a wife's conduct. 3.63, 4.55, 4.56, 8.25 and the second half of 5.58: of women, in a way that is not repeated here. Words within 7.37 and 8.24: caste.
 * 7.23, and words within 1.18 and 2.28: the sex of children.
 * 3.55: the Hindi counts Mars at home among the bad places; the sutra can also be read as "and not at home", which is followed.
 * 4.13: the text clears the harm when the sixth lord or the lord of Mercury's sign of fall (Jupiter) is present, as the Hindi has it. 4.54: strung conditions are read as the seventh lord weak and in hard company.
 * 3.60 to 3.62, 7.34 and 7.35: acts of love, which are nobody's business here.
 */
