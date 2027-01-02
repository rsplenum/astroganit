/**
 * Laghu Jataka of Varahamihira: only what his larger book (Brihat Jataka, in bj.ts) does not already say.
 * Chapter 8 is the one on dangers to life that are turned aside. A Moon within 30 degrees of full counts as full.
 */
import { pen, say, type Found } from "./facts.ts";
import { KENDRA, LORDS, ORDINAL, SEVEN, type Graha, type Kit } from "./kit.ts";
import type { BookRule, Topic } from "./rule.ts";

const { w, as, done } = pen("lj");
const SAFE = "death+ Dangers to life in childhood are turned aside.";
const full = (k: Kit): Found => say(k.gap("Su", "Mo") >= 150, `the Moon is full or near it, ${Math.round(k.light * 100)} parts in 100 lit`, "Mo");
const third = (k: Kit): Found => { const l = LORDS[k.varga(3, "Mo")]; return say(["Me", "Ju", "Ve"].includes(l), `the Moon is in a third of a sign ruled by ${k.name(l)}`, "Mo"); };
const soft7 = (k: Kit) => SEVEN.filter((g) => k.soft(g)), hard7 = (k: Kit) => SEVEN.filter((g) => k.hard(g));

// ---------------------------------------------------------------- 8: what turns danger aside
w("8.1", "longevity", SAFE, "Ju in 1; Ju strong");
w("8.2", "longevity", "death+ A threat to life passes, and life is long. || +[wealth character] Many good qualities and growing fortune.", "L1 strong", (k) => { const l = k.lord(1), s = k.seenBy(l), g = s.filter((x) => k.soft(x) && KENDRA.includes(k.h(x))); return say(g.length && s.every((x) => k.soft(x)), `${k.names(g)}, gentle and in an angle, looks at the first lord and no hard planet does`, l, ...g); });
w("8.3", "longevity", SAFE, "Mo in 8", third);
w("8.5", "longevity", SAFE, (k) => { const g = (["Me", "Ju", "Ve"] as Graha[]).filter((x) => k.kendra(x) && k.able(x)); return say(g.length, `${k.names(g)}, strong and in an angle`, ...g); });
w("8.6", "longevity", SAFE, "Mo in 6", third);
w("8.7", "longevity", SAFE, full, (k) => { const a = k.in(2, "Mo"), b = k.in(12, "Mo"); return say(k.cradled("Mo"), `the Moon stands between ${k.names(a)} and ${k.names(b)}`, "Mo", ...a, ...b); });
w("8.8", "longevity", SAFE, "Mo in 6 8", full, (k) => say(k.waxing && !k.day, "born at night in the bright half", "Mo"));
w("8.9", "longevity", SAFE, "Ju in angle; Ju able");
w("8.10", "longevity", SAFE, "Ju Mo Ve Me host Ju/Ve/Me; Ju Mo Ve Me navhost Ju/Ve/Me", (k) => say((["Ju", "Mo", "Ve", "Me"] as Graha[]).every((g) => ["Ju", "Ve", "Me"].includes(LORDS[k.varga(3, g)])), "each is in a third of a sign ruled by a gentle planet too", "Ju", "Mo", "Ve", "Me"));
w("8.11", "longevity", SAFE, (k) => { const l = k.lord(1, "Mo"), g = [...new Set([...k.in(1, "As", soft7(k)), ...(k.h(l) === 1 ? [l] : [])])]; return say(g.length, `${k.names(g)} in the ascendant${g.includes(l) ? `; ${k.name(l)} rules the Moon's sign` : ""}`, ...g); });
w("8.13", "longevity", SAFE, "Ra in 3 6 11; Ra seen soft");
w("8.14", "longevity", SAFE, (k) => say(SEVEN.every((g) => [2, 4, 5, 6, 7, 10].includes(k.sign(g))), "all seven planets are in signs that rise head first", ...SEVEN));
w("8.16", "longevity", SAFE, "Mo in 6 8", (k) => say(k.waxing !== k.day, k.day ? "born by day in the dark half" : "born at night in the bright half", "Mo"), (k) => { const g = k.seenBy("Mo"); return say(g.length, `${k.names(g)} ${g.length > 1 ? "look" : "looks"} at the Moon`, "Mo", ...g); });

// ---------------------------------------------------------------- 12: the rest
as("sign");
w("12.14", "character wealth travel", "~ Money and friends come and go; always moving, and resolves slip.", "Mo movable");
w("12.14", "character wealth", "+ Money and friends stay; patient, and slow to finish things.", "Mo fixed");
w("12.15", "character", "+ Generous, grateful, full of energy and busy with many things.", "Mo dual");
as("look");
w("12.16", "work", "+ Rises to rule.", (k) => { const l = k.host("Mo"); return say(k.sees(l, "Mo"), `${k.name(l)}, lord of the Moon's sign, looks at the Moon`, "Mo", l); });
w("12.16", "wealth", "+ Wealthy.", (k) => { const l = k.host("Mo"), g = k.seenBy("Mo").filter((x) => x !== l && k.friend(l, x) === 1); return say(g.length, `${k.names(g)}, a friend of ${k.name(l)}, lord of the Moon's sign, looks at the Moon`, "Mo", ...g); });
w("12.16", "mind fortune", "+ The Moon gives good.", (k) => { const g = k.seenBy("Mo", soft7(k)).filter((x) => x === LORDS[k.varga(3, "Mo")] || x === LORDS[k.nav("Mo")]); return say(g.length, `${k.names(g)}, a gentle planet that rules the Moon's third or ninth part, looks at the Moon`, "Mo", ...g); });
as("house");
const OF: [Topic, string][] = [["self", "the body"], ["wealth", "wealth and family"], ["siblings", "brothers and sisters"], ["home", "home and mother"], ["children", "children and learning"], ["rivals", "rivals"], ["marriage", "marriage"], ["longevity", "length of life"], ["fortune", "fortune and father"], ["work", "work and standing"], ["gains", "gains"], ["release", "spending and release"]];
OF.forEach(([t, what], i) => {
  const h = i + 1, seat = (among: (k: Kit) => Graha[]) => (k: Kit): Found => { const g = k.in(h, "As", among(k)); return say(g.length, g.map((x) => k.put(x)).join("; "), ...g); };
  if (h === 8 || h === 12) return w("12.17", t, h === 8 ? "death- A planet in the eighth house is not good for length of life." : "- A planet in the twelfth house gives little good.", seat(() => SEVEN));
  w("12.17", t, h === 6 ? "+ A gentle planet in the sixth house puts an end to rivalry." : `+ A gentle planet in the ${ORDINAL[h]} house feeds ${what}.`, seat(soft7));
  w("12.17", t, `- A hard planet in the ${ORDINAL[h]} house wears down ${what}.`, seat(hard7));
});
as(null);
w("12.19", "health", "illness- Trouble of one eye.", "Mo in 12");
w("12.25", "work", "+ Rises to rule.", (k) => { const g = SEVEN.filter((x) => k.kendra(x) && k.able(x)); return say(g.length > 2, `strong and in angles: ${g.map((x) => k.put(x)).join("; ")}`, ...g); });

export const RULES: BookRule[] = done();

/*
 * Left out, and why.
 * 8.4: "within the gentle one" is unclear. 8.12: does not say which divisions count. 8.15: needs a planetary war won by a gentle planet.
 * 12.15b: village, forest and water signs, with no list here. 12.17 on hard planets in the 3rd, 6th and 11th follows the verse as it stands; most books praise them there.
 * 7: dangers to life in childhood. 10 and 11: how to work out periods and points. 12.1 to 12.13, 12.18, 12.21 to 12.24, 12.26, 13 and 14: said in Brihat Jataka. 15 and 16: manner of death, and lost charts.
 */
