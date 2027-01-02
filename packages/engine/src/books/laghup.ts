/**
 * Laghu Parashari: what a planet is worth by the houses it rules, and what its periods then bring.
 * "Kind" and "harmful" here mean what this book means: by lordship, not by nature. Gentle and hard mean by nature.
 */
import { LORDS, SEVEN, yes, type Graha, type Kit } from "./kit.ts";
import type { BookRule } from "./rule.ts";

const B = "laghup", N: Graha[] = ["Ra", "Ke"], NINE: Graha[] = [...SEVEN, ...N], NAME: Record<Graha, string> = { Su: "the Sun", Mo: "the Moon", Ma: "Mars", Me: "Mercury", Ju: "Jupiter", Ve: "Venus", Sa: "Saturn", Ra: "Rahu", Ke: "Ketu" };
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const ORD = ["", "1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th", "10th", "11th", "12th"];
const any = (a: number[], b: number[]) => a.some((x) => b.includes(x));
const own = (k: Kit, g: Graha) => (N.includes(g) ? [] : k.rules(g));
const list = (h: number[]) => h.map((x) => ORD[x]).join(" and ");
/** "Saturn rules the 9th and 10th". */
const rulesText = (k: Kit, g: Graha) => `${k.name(g)} rules the ${list(own(k, g))}`;

// What lordship makes of a planet. `h` is the houses it rules.
const kindly = (h: number[]) => any(h, [1, 5, 9]) && !any(h, [3, 6, 11]);
const harmful = (h: number[], g: Graha) => any(h, [3, 6, 11]) || (h.includes(8) && !h.includes(1) && g !== "Su" && g !== "Mo");
const isKind = (k: Kit, g: Graha) => kindly(own(k, g)), isBad = (k: Kit, g: Graha) => harmful(own(k, g), g);
/** How two planets are tied, in words; null when they are not. */
const tie = (k: Kit, a: Graha, b: Graha) => (a === b ? null : k.joined(a, b) ? `${k.name(a)} and ${k.name(b)} are together in ${k.signName(k.sign(a))}` : k.exchange(a, b) ? `${k.name(a)} and ${k.name(b)} are in each other's signs` : k.bound(a, b) ? `${k.name(a)} and ${k.name(b)} look at each other` : null);
/** Verse 22 takes the yoga away when the ninth lord also rules the 8th, or the tenth lord the 11th. */
const spoiled = (k: Kit) => own(k, k.lord(9)).includes(8) || own(k, k.lord(10)).includes(11);
/** Why a planet counts as a maker of yoga (verses 14, 15, 20 and 21); null when it does not. */
function maker(k: Kit, g: Graha): string | null {
  if (N.includes(g)) {
    const hits = nodeTies(k, g);
    return hits.length ? hits[0] : null;
  }
  const h = own(k, g), a = any(h, [4, 7, 10]), t = any(h, [5, 9]);
  if (a && t) return `${rulesText(k, g)}, an angle and a trine`;
  for (const x of a ? [5, 9] : t ? [4, 7, 10] : []) {
    const o = k.lord(x), s = tie(k, g, o);
    if (s && !(spoiled(k) && [g, o].includes(k.lord(9)) && [g, o].includes(k.lord(10)))) return `${s}: lords of the ${list(h)} and of the ${list(own(k, o))}`;
  }
  return null;
}
/** A node in an angle with or under the eye of a trine's lord, or in a trine with an angle's lord. */
function nodeTies(k: Kit, n: Graha): string[] {
  const h = k.h(n), want = [5, 9].includes(h) ? [4, 7, 10] : [4, 7, 10].includes(h) ? [5, 9] : h === 1 ? [4, 5, 7, 9, 10] : [];
  return [...new Set(want.map((x) => k.lord(x)))].filter((l) => k.touch(l, n)).map((l) => `${k.put(n)}, ${k.joined(l, n) ? "with" : "seen by"} ${k.name(l)}, lord of the ${list(own(k, l))}`);
}
/** Why a planet has the power to end life (verse 24); null when it has not. */
function killer(k: Kit, g: Graha): string | null {
  const h = own(k, g), two = k.lord(2), seven = k.lord(7);
  if (h.includes(2) || h.includes(7)) return rulesText(k, g);
  if (!isBad(k, g)) return null;
  if ([2, 7].includes(k.h(g))) return `${k.put(g)}, rules the harmful ${list(h)}`;
  const l = [two, seven].find((x) => k.joined(x, g));
  return l ? `${k.name(g)}, lord of the ${list(h)}, is with ${k.name(l)}, lord of the ${list(own(k, l))}` : null;
}
const reason = (k: Kit, g: Graha) => maker(k, g) ?? (own(k, g).length ? rulesText(k, g) : k.put(g));
const nature = (k: Kit, g: Graha) => (maker(k, g) ? "maker" : isKind(k, g) ? "kind" : isBad(k, g) ? "bad" : null);

type Body = Omit<BookRule, "id" | "at" | "when" | "lords">;
const one = (v: string, x: string, b: Body, when: BookRule["when"]): BookRule => ({ id: `${B}.${v}${x}`, at: v, ...b, when });
/** One rule for each planet. */
const each = (v: string, x: string, among: Graha[], b: (g: Graha) => Body, test: (k: Kit, g: Graha) => string[] | null, period = false): BookRule[] =>
  among.map((g) => ({ id: `${B}.${v}${x}.${g}`, at: v, ...b(g), ...(period ? { lords: [g] } : {}), when: (k: Kit) => { const r = test(k, g); return r ? yes([g], ...r) : null; } }));
/** Is there any rising sign at all in which these two can hold these houses? Pairs that never can are not written. */
const can = (m: Graha, a: Graha, f: (m: number[], a: number[]) => boolean) => Array.from({ length: 12 }, (_, asc) => (g: Graha) => LORDS.flatMap((l, s) => (l === g ? [((s - asc + 12) % 12) + 1] : []))).some((h) => f(h(m), h(a)));
/** One rule for each pair of a period and a sub-period within it. */
const pairs = (v: string, x: string, M: Graha[], A: Graha[], b: (m: string, a: string) => Body, test: (k: Kit, m: Graha, a: Graha) => string[] | null, possible: (m: Graha, a: Graha) => boolean = () => true): BookRule[] =>
  M.flatMap((m) => A.filter((a) => a !== m && possible(m, a)).map((a): BookRule => ({ id: `${B}.${v}${x}.${m}${a}`, at: v, ...b(NAME[m], NAME[a]), lords: [m, a], when: (k) => { const r = test(k, m, a); return r ? yes([m, a], ...r) : null; } })));
const during = (m: string, a: string) => `In the period of ${m}, the sub-period of ${a}`;
const P: Pick<Body, "kind" | "topics"> = { kind: "period", topics: ["fortune"] };
const apart = (k: Kit, a: Graha, b: Graha) => `${k.name(a)} and ${k.name(b)} have no tie`;

export const RULES: BookRule[] = [
  // ---- Chapter 2: worth by lordship
  ...each("2.6", "a", SEVEN, (g) => ({ kind: "lord", topics: ["fortune"], tone: "good", says: `${cap(NAME[g])} rules a trine and gives good results.` }), (k, g) => (isKind(k, g) ? [rulesText(k, g)] : null)),
  ...each("2.6", "b", SEVEN, (g) => ({ kind: "lord", topics: ["fortune"], tone: "hard", says: `${cap(NAME[g])} rules the 3rd, 6th or 11th and gives harmful results, even if it rules a trine besides.` }), (k, g) => (any(own(k, g), [3, 6, 11]) ? [rulesText(k, g)] : null)),
  ...each("2.7", "a", ["Mo", "Me", "Ju", "Ve"], (g) => ({ kind: "lord", topics: ["fortune"], tone: "hard", says: `${cap(NAME[g])} is gentle but rules an angle, so it does not give its good; the lord of the 7th is stronger in this than that of the 4th, and of the 10th stronger still.` }), (k, g) => (any(own(k, g), [4, 7, 10]) && k.soft(g) ? [rulesText(k, g)] : null)),
  ...each("2.7", "b", ["Su", "Mo", "Ma", "Me", "Sa"], (g) => ({ kind: "lord", topics: ["fortune"], tone: "good", says: `${cap(NAME[g])} is hard but rules an angle, so it does not do its harm; the lord of the 7th is stronger in this than that of the 4th, and of the 10th stronger still.` }), (k, g) => (any(own(k, g), [4, 7, 10]) && k.hard(g) ? [rulesText(k, g)] : null)),
  ...[2, 12].map((h, i) => one("2.8", "ab"[i], { kind: "lord", topics: [h === 2 ? "wealth" : "release"], tone: "mixed", says: `The ${ORD[h]} lord has no colour of its own: it gives the results of the planets it stands with and of the other house it rules.` }, (k) => { const g = k.lord(h), w = k.with(g); return w.length ? yes([g, ...w], `${k.putLord(h)}, is with ${k.names(w)}`, rulesText(k, g)) : null; })),
  one("2.9", "a", { kind: "lord", topics: ["fortune"], tone: "hard", says: "The 8th lord gives no good, since the 8th is the house of loss to the 9th, the house of fortune." }, (k) => { const g = k.lord(8); return g !== k.lord(1) && g !== "Su" && g !== "Mo" ? yes([g], rulesText(k, g)) : null; }),
  one("2.9", "b", { kind: "lord", topics: ["fortune", "self"], tone: "good", says: "The 8th lord is also lord of the ascendant, and so brings good." }, (k) => { const g = k.lord(8); return g === k.lord(1) ? yes([g], rulesText(k, g)) : null; }),
  ...(["Ju", "Ve"] as Graha[]).map((g, i) => one("2.10", "ab"[i], { kind: "lord", topics: ["fortune"], tone: "hard", says: `The fault of ruling an angle is at its strongest in ${NAME[g]}.` }, (k) => (any(own(k, g), [4, 7, 10]) ? yes([g], rulesText(k, g)) : null))),
  ...(["Ju", "Ve"] as Graha[]).map((g, i) => one("2.10", "cd"[i], { kind: "lord", topics: ["longevity"], tone: "hard", grave: "death", says: `${cap(NAME[g])}, lord of a house that can end life, stands in such a house and is strong to kill.` }, (k) => (any(own(k, g), [2, 7]) && [2, 7].includes(k.h(g)) ? yes([g], rulesText(k, g), k.put(g)) : null))),
  ...(["Me", "Mo"] as Graha[]).map((g, i) => one("2.11", "ab"[i], { kind: "lord", topics: ["fortune"], tone: "hard", says: g === "Me" ? "Mercury has the fault of ruling an angle, in a lesser degree than Jupiter and Venus." : "The Moon has the fault of ruling an angle, in the least degree of the four gentle planets." }, (k) => (any(own(k, g), [4, 7, 10]) ? yes([g], rulesText(k, g)) : null))),
  ...(["Su", "Mo"] as Graha[]).map((g, i) => one("2.11", "cd"[i], { kind: "lord", topics: ["fortune"], tone: "good", says: `${cap(NAME[g])} rules the 8th and carries no fault for it.` }, (k) => (k.lord(8) === g ? yes([g], rulesText(k, g)) : null))),
  one("2.12", "a", { kind: "lord", topics: ["work", "fortune"], tone: "good", says: "Mars does good as lord of the 10th, because it rules a trine as well." }, (k) => (k.lord(10) === "Ma" && any(own(k, "Ma"), [5, 9]) ? yes(["Ma"], rulesText(k, "Ma")) : null)),
  one("2.12", "b", { kind: "lord", topics: ["work", "fortune"], tone: "hard", says: "Mars does no good merely by ruling the 10th, since it rules no trine." }, (k) => (k.lord(10) === "Ma" && !any(own(k, "Ma"), [5, 9]) ? yes(["Ma"], rulesText(k, "Ma")) : null)),
  ...N.flatMap((g) => Array.from({ length: 12 }, (_, i) => one("2.13", `a.${g}${i + 1}`, { kind: "house", topics: ["fortune"], tone: "mixed", says: `${NAME[g]} gives strongly the results of the ${ORD[i + 1]} house, where it stands.` }, (k) => (k.h(g) === i + 1 ? yes([g], k.put(g)) : null)))),
  ...N.map((g) => one("2.13", `b.${g}`, { kind: "pair", topics: ["fortune"], tone: "mixed", says: `${NAME[g]} gives strongly the results of the houses ruled by the planet it stands with.` }, (k) => { const w = k.with(g, SEVEN); return w.length ? yes([g, ...w], ...w.map((x) => `${NAME[g]} is with ${rulesText(k, x).replace(" rules ", ", lord of ")}`)) : null; })),

  // ---- Chapter 3: yogas of angle and trine
  one("3.14", "", { kind: "yoga", topics: ["work", "fortune"], tone: "good", says: "Lords of an angle and a trine are tied to each other and to no lord of another kind: they give results beyond the ordinary." }, (k) => {
    const out: string[] = [], by: Graha[] = [], mixed = (x: Graha, y: Graha) => SEVEN.some((z) => z !== x && z !== y && !any(own(k, z), [1, 4, 5, 7, 9, 10]) && k.bound(x, z));
    for (const a of [4, 7, 10]) for (const t of [5, 9]) { const x = k.lord(a), y = k.lord(t), s = tie(k, x, y); if (s && !mixed(x, y) && !out.includes(`${s}: lords of the ${ORD[a]} and ${ORD[t]}`)) { out.push(`${s}: lords of the ${ORD[a]} and ${ORD[t]}`); by.push(x, y); } }
    return out.length ? yes(by, ...out) : null;
  }),
  one("3.15", "", { kind: "yoga", topics: ["work", "fortune"], tone: "good", says: "Lords of an angle and a trine who carry a fault of their own still make a strong yoga, simply by being tied." }, (k) => {
    const out: string[] = [], by: Graha[] = [], flaw = (g: Graha) => any(own(k, g), [3, 6, 8, 11]);
    for (const a of [4, 7, 10]) for (const t of [5, 9]) { const x = k.lord(a), y = k.lord(t), s = tie(k, x, y); if (s && (flaw(x) || flaw(y)) && !(a === 10 && t === 9 && spoiled(k))) { out.push(`${s}: ${rulesText(k, x)}, ${rulesText(k, y)}`); by.push(x, y); } }
    return out.length ? yes(by, ...new Set(out)) : null;
  }),
  one("3.16", "a", { kind: "yoga", topics: ["work", "fortune"], tone: "good", says: "The 9th and 10th lords stand in each other's houses and make a yoga." }, (k) => (k.lord(9) !== k.lord(10) && k.h(k.lord(9)) === 10 && k.h(k.lord(10)) === 9 ? yes([k.lord(9), k.lord(10)], k.putLord(9), k.putLord(10)) : null)),
  one("3.16", "b", { kind: "yoga", topics: ["work", "fortune"], tone: "good", says: "The 9th and 10th lords stand together in the 9th or the 10th and make a yoga." }, (k) => { const a = k.lord(9), b = k.lord(10); return a !== b && k.joined(a, b) && [9, 10].includes(k.h(a)) ? yes([a, b], k.putLord(9), k.putLord(10)) : null; }),
  one("3.16", "c", { kind: "yoga", topics: ["work", "fortune"], tone: "good", says: "One of the 9th and 10th lords stands in the house of the other and makes a yoga." }, (k) => { const a = k.lord(9), b = k.lord(10), x = k.h(a) === 10, y = k.h(b) === 9; return a !== b && x !== y ? yes([a, b], k.putLord(x ? 9 : 10)) : null; }),
  one("3.17", "", { kind: "yoga", topics: ["work", "fortune"], tone: "good", says: "A strong lord of an angle is tied to the 5th or the 9th lord: a fine yoga." }, (k) => {
    const out: string[] = [], by: Graha[] = [];
    for (const a of [4, 7, 10]) for (const t of [5, 9]) { const x = k.lord(a), y = k.lord(t), s = tie(k, x, y); if (s && k.able(x)) { out.push(`${s}: lords of the ${ORD[a]} and ${ORD[t]}, and ${k.name(x)} is strong`); by.push(x, y); } }
    return out.length ? yes(by, ...out) : null;
  }),
  ...pairs("3.18", "", NINE, NINE, (m, a) => ({ ...P, topics: ["work", "fortune"], tone: "good", says: `The yoga comes about in these periods, since ${m} and ${a} both make one; the kindly planets tied to neither bring it out when their turn falls between them.` }), (k, m, a) => { const x = maker(k, m), y = maker(k, a); return x && y ? [...new Set([x, y])] : null; }, (m, a) => !(N.includes(m) && N.includes(a))),
  ...pairs("3.19", "", NINE, SEVEN, (m, a) => ({ ...P, topics: ["work", "fortune"], tone: "good", says: `Though harmful in itself, ${a} is tied to ${m}, which makes a yoga, and gives that yoga's fruit in its own sub-period.` }), (k, m, a) => { const x = maker(k, m), t = tie(k, m, a) ?? (N.includes(m) && k.touch(a, m) ? `${k.name(a)} ${k.joined(a, m) ? "is with" : "looks at"} ${k.name(m)}` : null); return x && t && isBad(k, a) && !maker(k, a) ? [x, t, rulesText(k, a)] : null; }, (m, a) => can(m, a, (_, h) => harmful(h, a))),
  ...(["Ma", "Ve", "Sa"] as Graha[]).map((g, i) => one("3.20", "abc"[i], { kind: "lord", topics: ["work", "fortune"], tone: "good", says: `${cap(NAME[g])} alone rules an angle and a trine and makes a yoga by itself.` }, (k) => (any(own(k, g), [4, 7, 10]) && any(own(k, g), [5, 9]) ? yes([g], rulesText(k, g)) : null))),
  one("3.20", "d", { kind: "yoga", topics: ["work", "fortune"], tone: "good", says: "The planet that rules an angle and a trine is tied to the lord of the other trine; nothing is better than this." }, (k) => { for (const t of [5, 9]) { const g = k.lord(t), o = k.lord(14 - t), s = tie(k, g, o); if (any(own(k, g), [4, 7, 10]) && s) return yes([g, o], rulesText(k, g), `${s}; ${rulesText(k, o)}`); } return null; }),
  ...N.map((g, i) => one("3.21", "ab"[i], { kind: "yoga", topics: ["work", "fortune"], tone: "good", says: `${NAME[g]} stands in an angle or a trine, tied to the lord of the other kind of house, and makes a yoga.` }, (k) => { const t = nodeTies(k, g); return t.length ? yes([g, ...SEVEN.filter((l) => k.touch(l, g) && any(own(k, l), [4, 5, 7, 9, 10]))], ...t) : null; })),
  one("3.22", "", { kind: "yoga", topics: ["work", "fortune"], tone: "hard", says: "The 9th lord also rules the 8th, or the 10th lord the 11th: their mere tie brings no yoga." }, (k) => { const a = k.lord(9), b = k.lord(10), s = tie(k, a, b); return s && spoiled(k) ? yes([a, b], s, rulesText(k, a), rulesText(k, b)) : null; }),

  // ---- Chapter 4: planets that can end life
  ...each("4.25", "a", SEVEN, (g) => ({ kind: "period", topics: ["longevity"], tone: "hard", grave: "death", says: `Death is possible in the period of ${NAME[g]}, lord of the 2nd, the stronger of the two houses that end life.` }), (k, g) => (k.lord(2) === g ? [rulesText(k, g)] : null), true),
  ...each("4.25", "b", SEVEN, (g) => ({ kind: "period", topics: ["longevity"], tone: "hard", grave: "death", says: `Death is possible in the period of ${NAME[g]}, lord of the 7th, a house that ends life.` }), (k, g) => (k.lord(7) === g ? [rulesText(k, g)] : null), true),
  ...each("4.25", "c", SEVEN, (g) => ({ kind: "period", topics: ["longevity"], tone: "hard", grave: "death", says: `Death is possible in the period of ${NAME[g]}, a harmful planet standing in the 2nd or 7th.` }), (k, g) => (isBad(k, g) && [2, 7].includes(k.h(g)) ? [rulesText(k, g), k.put(g)] : null), true),
  ...each("4.25", "d", SEVEN, (g) => ({ kind: "period", topics: ["longevity"], tone: "hard", grave: "death", says: `Death is possible in the period of ${NAME[g]}, a harmful planet joined with the lord of the 2nd or 7th.` }), (k, g) => { const l = [k.lord(2), k.lord(7)].find((x) => x !== g && k.joined(x, g)); return isBad(k, g) && l ? [rulesText(k, g), `${k.name(g)} is with ${k.name(l)}, lord of the ${list(own(k, l))}`] : null; }, true),
  ...each("4.25", "e", SEVEN, (g) => ({ kind: "period", topics: ["longevity"], tone: "hard", grave: "death", says: `When death cannot fall in the periods of the 2nd and 7th, it falls in that of ${NAME[g]}, lord of the 12th.` }), (k, g) => (k.lord(12) === g ? [rulesText(k, g)] : null), true),
  ...each("4.26", "a", SEVEN, (g) => ({ kind: "period", topics: ["longevity"], tone: "hard", grave: "death", says: `When the usual killers do not act, death sometimes comes in the period of ${NAME[g]}, a kindly planet tied to the 12th lord.` }), (k, g) => { const l = k.lord(12), t = tie(k, g, l); return t && isKind(k, g) ? [t, `${rulesText(k, g)}; ${rulesText(k, l)}`] : null; }, true),
  ...each("4.26", "b", SEVEN, (g) => ({ kind: "period", topics: ["longevity"], tone: "hard", grave: "death", says: `When the usual killers do not act, death comes in the period of ${NAME[g]}, lord of the 8th.` }), (k, g) => (k.lord(8) === g ? [rulesText(k, g)] : null), true),
  ...each("4.27", "", SEVEN, (g) => ({ kind: "period", topics: ["longevity"], tone: "hard", grave: "death", says: `When no killer is to be found, death sometimes comes in the period of ${NAME[g]}, a planet that is simply harmful.` }), (k, g) => (isBad(k, g) && !killer(k, g) ? [rulesText(k, g)] : null), true),
  { ...one("4.28", "", { kind: "period", topics: ["longevity"], tone: "hard", grave: "death", says: "Saturn, harmful and tied to a planet that can end life, outdoes all the others and is itself the one that kills." }, (k) => { const m = SEVEN.filter((g) => g !== "Sa" && killer(k, g) && k.bound("Sa", g)); return isBad(k, "Sa") && m.length ? yes(["Sa", ...m], rulesText(k, "Sa"), ...m.map((g) => tie(k, "Sa", g)!)) : null; }), lords: ["Sa"] },

  // ---- Chapter 5: periods within periods
  ...NINE.map((g): BookRule => ({ id: `${B}.5.29.${g}`, at: "5.29", ...P, tone: "mixed", lords: [g, g], says: `In its own sub-period within its own period, ${NAME[g]} does not yet give the good or ill that belongs to it.`, when: (k) => yes([g], own(k, g).length ? rulesText(k, g) : k.put(g)) })),
  ...pairs("5.30", "a", NINE, SEVEN, (m, a) => ({ ...P, tone: "mixed", says: `${during(m, a)} gives the results proper to ${m}, because the two are tied.` }), (k, m, a) => { const t = tie(k, m, a); return t ? [t, reason(k, m)] : null; }),
  ...pairs("5.30", "b", SEVEN, SEVEN, (m, a) => ({ ...P, tone: "mixed", says: `${during(m, a)} gives the results proper to ${m}, because the two are of one kind by lordship.` }), (k, m, a) => { const x = nature(k, m); return x && x === nature(k, a) && !k.bound(m, a) ? [reason(k, m), reason(k, a)] : null; }),
  ...pairs("5.31", "", SEVEN, SEVEN, (m, a) => ({ ...P, tone: "mixed", says: `${during(m, a)} blends opposite results: the two are not tied and pull different ways.` }), (k, m, a) => (!k.bound(m, a) && ((isKind(k, m) && isBad(k, a)) || (isBad(k, m) && isKind(k, a))) ? [rulesText(k, m), rulesText(k, a), apart(k, m, a)] : null), (m, a) => can(m, a, (x, y) => (kindly(x) && harmful(y, a)) || (harmful(x, m) && kindly(y)))),
  ...pairs("5.32", "a", SEVEN, SEVEN, (m, a) => ({ ...P, tone: "good", says: `${during(m, a)} brings good: one rules an angle, the other a trine, and they are tied.` }), (k, m, a) => { const t = tie(k, m, a); return t && crossed(own(k, m), own(k, a)) ? [rulesText(k, m), rulesText(k, a), t] : null; }, (m, a) => can(m, a, crossed)),
  ...pairs("5.32", "b", SEVEN, SEVEN, (m, a) => ({ ...P, tone: "hard", says: `${during(m, a)} does harm: one rules an angle, the other a trine, but they are not tied.` }), (k, m, a) => (!k.bound(m, a) && crossed(own(k, m), own(k, a)) ? [rulesText(k, m), rulesText(k, a), apart(k, m, a)] : null), (m, a) => can(m, a, crossed)),
  ...pairs("5.33", "a", NINE, SEVEN, (m, a) => ({ ...P, topics: ["work", "fame"], tone: "good", says: `${during(m, a)}, a planet tied to the second or seventh house, is when the rise promised by the yoga begins.` }), (k, m, a) => { const x = maker(k, m), y = killer(k, a); return x && y ? [x, y] : null; }),
  ...pairs("5.33", "b", NINE, SEVEN, (m, a) => ({ ...P, topics: ["work", "fame"], tone: "mixed", says: `${during(m, a)}, a harmful planet, spreads the name of a rise already begun, step by step.` }), (k, m, a) => { const x = maker(k, m); return x && isBad(k, a) && !killer(k, a) ? [x, rulesText(k, a)] : null; }, (m, a) => can(m, a, (_, y) => harmful(y, a))),
  ...pairs("5.34", "a", NINE, SEVEN, (m, a) => ({ ...P, topics: ["work", "fame"], tone: "good", says: `${during(m, a)}, a kindly planet tied to it, also furthers the rise.` }), (k, m, a) => { const x = maker(k, m), t = tie(k, m, a) ?? (N.includes(m) && k.touch(a, m) ? `${k.name(a)} ${k.joined(a, m) ? "is with" : "looks at"} ${k.name(m)}` : null); return x && t && isKind(k, a) ? [x, t] : null; }, (m, a) => can(m, a, (_, y) => kindly(y))),
  ...pairs("5.34", "b", NINE, SEVEN, (m, a) => ({ ...P, topics: ["work", "fame"], tone: "mixed", says: `${during(m, a)}, a kindly planet with no tie to it, gives even results, neither more nor less.` }), (k, m, a) => { const x = maker(k, m); return x && isKind(k, a) && !k.bound(m, a) && !k.touch(a, m) ? [x, rulesText(k, a), apart(k, m, a)] : null; }, (m, a) => can(m, a, (_, y) => kindly(y))),
  ...pairs("5.35", "", SEVEN, SEVEN, (m, a) => ({ ...P, topics: ["work", "fame"], tone: "good", says: `${during(m, a)}, which makes a yoga, sometimes gives the yoga's fruit, since the kindly ${m.replace("the ", "")} is tied to it.` }), (k, m, a) => { const x = maker(k, a), t = tie(k, m, a); return x && t && isKind(k, m) ? [x, t] : null; }, (m, a) => can(m, a, (x) => kindly(x))),
  ...pairs("5.36", "", SEVEN, N, (m, a) => ({ ...P, topics: ["work", "fortune"], tone: "good", says: `${during(m, a)} brings the yoga's fruit: ${a} stands in a good house with no tie to anyone.` }), (k, m, a) => { const x = maker(k, m); return x && [1, 4, 5, 7, 9, 10].includes(k.h(a)) && !k.touching(a).length ? [x, `${k.put(a)}, alone and unseen`] : null; }),
  ...pairs("5.37", "a", SEVEN, SEVEN, (m, a) => ({ ...P, tone: "hard", says: `${during(m, a)} gives ill results: ${m} is harmful and the kindly ${a.replace("the ", "")} is not tied to it.` }), (k, m, a) => (isBad(k, m) && isKind(k, a) && !maker(k, a) && !k.bound(m, a) ? [rulesText(k, m), rulesText(k, a), apart(k, m, a)] : null), (m, a) => can(m, a, (x, y) => harmful(x, m) && kindly(y) && !(any(y, [4, 7, 10]) && any(y, [5, 9])))),
  ...pairs("5.37", "b", SEVEN, SEVEN, (m, a) => ({ ...P, tone: "mixed", says: `${during(m, a)} gives mixed results: ${m} is harmful and the kindly ${a.replace("the ", "")} is tied to it.` }), (k, m, a) => { const t = tie(k, m, a); return t && isBad(k, m) && isKind(k, a) ? [rulesText(k, m), rulesText(k, a), t] : null; }, (m, a) => can(m, a, (x, y) => harmful(x, m) && kindly(y))),
  ...pairs("5.38", "", SEVEN, NINE, (m, a) => ({ ...P, tone: "hard", says: `${during(m, a)} gives very bad results: ${m} is harmful, and ${a}, which makes a yoga, is not tied to it.` }), (k, m, a) => { const x = maker(k, a); return x && isBad(k, m) && !k.bound(m, a) && !k.touch(m, a) ? [rulesText(k, m), x, apart(k, m, a)] : null; }, (m, a) => can(m, a, (x) => harmful(x, m))),
  ...pairs("5.39", "a", SEVEN, SEVEN, (m, a) => ({ kind: "period", topics: ["longevity"], tone: "good", grave: "death", says: `${during(m, a)} does not kill: ${m} can end life and is tied to ${a}, but ${a} is kindly.` }), (k, m, a) => { const x = killer(k, m), t = tie(k, m, a); return x && t && isKind(k, a) ? [x, t, rulesText(k, a)] : null; }, (m, a) => can(m, a, (x, y) => (any(x, [2, 7]) || harmful(x, m)) && kindly(y))),
  ...pairs("5.39", "b", SEVEN, SEVEN, (m, a) => ({ kind: "period", topics: ["longevity"], tone: "hard", grave: "death", says: `${during(m, a)} can kill: ${m} can end life and ${a} is harmful, though the two are not tied.` }), (k, m, a) => { const x = killer(k, m); return x && isBad(k, a) && !k.bound(m, a) ? [x, rulesText(k, a), apart(k, m, a)] : null; }, (m, a) => can(m, a, (_, y) => harmful(y, a))),
  ...([["Sa", "Ve"], ["Ve", "Sa"]] as [Graha, Graha][]).map(([m, a], i): BookRule => ({ id: `${B}.5.40${"ab"[i]}`, at: "5.40", ...P, tone: "mixed", lords: [m, a], says: `${during(NAME[m], NAME[a])} gives above all the good and ill of ${NAME[m]}: these two trade results.`, when: (k) => yes([m, a], rulesText(k, m), rulesText(k, a)) })),
  one("5.41", "", { kind: "yoga", name: "Raja", topics: ["work", "fame"], tone: "good", says: "The lords of the ascendant and the 10th stand in each other's houses: a royal combination that brings fame and victory." }, (k) => { const a = k.lord(1), b = k.lord(10); return a !== b && k.h(a) === 10 && k.h(b) === 1 ? yes([a, b], k.putLord(1), k.putLord(10)) : null; }),
  one("5.42", "", { kind: "yoga", name: "Raja", topics: ["work", "fame"], tone: "good", says: "The lords of the 9th and the 10th stand in each other's houses: a royal combination that brings fame and victory." }, (k) => { const a = k.lord(9), b = k.lord(10); return a !== b && k.h(a) === 10 && k.h(b) === 9 ? yes([a, b], k.putLord(9), k.putLord(10)) : null; }),
];
/** One rules an angle and the other a trine, whichever way round. */
function crossed(m: number[], a: number[]) { return (any(m, [4, 7, 10]) && any(a, [5, 9])) || (any(m, [5, 9]) && any(a, [4, 7, 10])); }

/*
 * Left out: 1.1 and 1.2 (praise and the book's name); 1.3 (says to use Vimshottari, not Ashtottari); 1.4 (where the terms come from);
 * 1.5 (defines the full aspects, already in the kit); 4.23 and 4.24 (define which houses and planets can end life; used by every rule of 4.25 to 5.39).
 */
