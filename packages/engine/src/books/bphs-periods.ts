/**
 * Brihat Parashara Hora Shastra, the periods: chapters 47 and 48 (the main period by the condition of its lord and by the house it rules),
 * 52 to 60 (each planet's sub-periods in each main period) and 61 (the third level).
 * Read from the Sanskrit of our library edition. `at` cites the verse that sets the condition; the result often runs on into the verses after it.
 *
 * How the verses are read. Places joined by "or" are each enough by themselves; a planet's company, sight or strength named after them is asked for as well.
 * "From the lord of the period" counts signs from the main period's lord. A lord of the 2nd or 7th is one that can end life; for Rahu and Ketu, which rule
 * no sign, the text turns to standing in the 2nd or 7th, and so do we throughout. A full Moon is one within 60 degrees of the far side from the Sun, a thin one within 72 of the Sun.
 */
import { LORDS, SEVEN, type Graha } from "../zodiac.ts";
import { GRAHAS, type Kit, type Reason } from "./kit.ts";
import type { BookRule, Grave, Topic } from "./rule.ts";

const TOPIC: Record<string, Topic> = { a: "father", c: "children", e: "self", f: "fame", g: "gains", h: "home", i: "health", k: "work", l: "learning", m: "marriage", o: "mother", p: "release", q: "character", r: "rivals", s: "siblings", t: "travel", u: "fortune", w: "wealth", x: "mind", y: "family", z: "longevity" };
const TONE = { "+": "good", "-": "hard", "~": "mixed" } as const, GRAVE: Record<string, Grave> = { D: "death", I: "illness", L: "loss", C: "conduct" };
const NODES: Graha[] = ["Ra", "Ke"], ANGLES = [1, 4, 7, 10], TRINES = [5, 9], GROUP: Record<string, number[]> = { k: ANGLES, t: TRINES, up: [3, 6, 10, 11], g: [1, 4, 5, 7, 9, 10, 11] };
const TH = ["", "1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th", "10th", "11th", "12th"];
/** Planets that rule both an angle and a trine, the ascendant counting as an angle only. */
const makers = (k: Kit) => SEVEN.filter((g) => { const h = k.rules(g); return h.some((x) => [4, 7, 10].includes(x)) && h.some((x) => TRINES.includes(x)); });
const softs = (k: Kit, g: Graha) => k.softs.filter((x) => x !== g), hards = (k: Kit, g: Graha) => k.hards.filter((x) => x !== g);

/** One condition, as a short word. Returns the fact when it holds, "" when its place alone tells it, and null when it fails. */
function test(k: Kit, g: Graha, main: Graha, w: string): string | null {
  const seen = (by: Graha[]) => { const s = by.filter((x) => x !== g && k.sees(x, g)); return s.length ? `${k.names(s)} ${s.length > 1 ? "look" : "looks"} at it` : null; };
  const with_ = (by: Graha[], what = "") => { const s = k.with(g, by); return s.length ? `${k.names(s)}${what} with it` : null; };
  const lord = (h: number) => k.lord(h), is = (yes: boolean, text: string) => (yes ? text : null);
  const from = /^(d?)(\d+|k|t|up|g)$/.exec(w);
  if (from) { const h = GROUP[from[2]] ?? [+from[2]]; return from[1] ? is(h.includes(k.h(g, main)), `house ${k.h(g, main)} from ${["Su", "Mo"].includes(main) ? "the " : ""}${k.name(main)}`) : is(h.includes(k.h(g)), ""); }
  const n = /^([wlbs])(\d+)$/.exec(w);
  if (n) {
    const h = +n[2], l = lord(h);
    if (n[1] === "l") return is(l === g, `it rules the ${TH[h]}`);
    if (l === g) return null;
    return n[1] === "w" ? with_([l], `, lord of the ${TH[h]},`) : n[1] === "s" ? is(k.sees(l, g), `${k.name(l)}, lord of the ${TH[h]}, looks at it`) : is(k.bound(g, l), `tied to ${k.name(l)}, lord of the ${TH[h]}`);
  }
  if (/^z\d+$/.test(w)) return is(k.sign(g) === +w.slice(1), "");
  if (/^[jx][A-Z]/.test(w)) { const o = w.slice(1) as Graha; return o === g ? null : w[0] === "j" ? with_([o]) : is(k.sees(o, g), `${k.name(o)} looks at it`); }
  const nav = LORDS[k.nav(g)];
  switch (w) {
    case "*": return "the text says it of this period in every chart";
    case "ex": return is(k.exalted(g), "exalted");
    case "ow": return is(k.own(g) || k.root(g) || (g === "Ra" && [2, 10].includes(k.sign(g))) || (g === "Ke" && [7, 8].includes(k.sign(g))), "at home");
    case "fr": return is(k.befriended(g), "in a friend's sign");
    case "nx": return is(k.navExalted(g), "exalted in the navamsa");
    case "no": return is(k.navOwn(g), "in its own navamsa");
    case "nf": return is(nav !== g && k.bond(g, nav) > 0, `in the navamsa of a friend, ${k.name(nav)}`);
    case "gn": return is(k.soft(nav), `in the navamsa of ${k.name(nav)}, a gentle planet`);
    case "hn": return is(k.hard(nav), `in the navamsa of ${k.name(nav)}, a hard planet`);
    case "gs": return is(k.host(g) !== g && k.soft(k.host(g)), `in the sign of ${k.name(k.host(g))}, a gentle planet`);
    case "hs": return is(k.host(g) !== g && k.hard(k.host(g)), `in the sign of ${k.name(k.host(g))}, a hard planet`);
    case "fa": return is(k.fallen(g), "fallen");
    case "fo": return is(k.inFoeSign(g), "in a foe's sign");
    case "co": return is(k.combust(g), "lost in the Sun's light");
    case "na": return is(k.navFallen(g), "fallen in the navamsa");
    case "ne": return is(!k.exalted(g) && !k.fallen(g), "neither exalted nor fallen");
    case "st": return is(k.able(g), "strong");
    case "we": return is(k.unable(g), "without strength");
    case "ws": return with_(softs(k, g));
    case "ss": return seen(softs(k, g));
    case "ns": return is(!seen(softs(k, g)), "no gentle planet looks at it");
    case "wh": return with_(hards(k, g));
    case "sh": return seen(hards(k, g).filter((x) => !NODES.includes(x)));
    case "wf": return with_(SEVEN.filter((x) => x !== g && k.friend(g, x) > 0));
    case "wm": return with_([main]);
    case "jf": return with_(SEVEN.filter((x) => k.fallen(x)), ", fallen,");
    case "jc": return with_(SEVEN.filter((x) => k.combust(x)), ", lost in the Sun's light,");
    case "yk": { const m = makers(k); return with_(m, ", ruling an angle and a trine,"); }
    case "fu": return is(k.light > 0.75, "close to full");
    case "th": return is(k.hard("Mo") && k.light < 0.35, "thin");
    case "m": return NODES.includes(g) ? is([2, 7].includes(k.h(g)), "") : is(lord(2) === g || lord(7) === g, `it rules the ${TH[lord(2) === g ? 2 : 7]}`);
    default: throw new Error(`no such condition: ${w}`);
  }
}
/** Groups are joined by "&", and any one word of a group is enough. */
function holds(k: Kit, g: Graha, main: Graha, groups: string[][]): Reason | null {
  const said: string[] = [];
  for (const words of groups) { const t = words.map((w) => test(k, g, main, w)).filter((x) => x !== null); if (!t.length) return null; for (const x of t) if (x && !said.includes(x)) said.push(x); }
  return { by: main === g ? [g] : [g, main], because: [groups[0][0] === "*" ? said[0] : [k.put(g), ...said].join("; ")] };
}
const ROW = /^(\d+[a-z]?) ([+~-])([DILC]?)([a-z]+) ([^|]+) \| (.+)$/;
function read(ch: number, main: Graha, sub: Graha | null, text: string): BookRule[] {
  return text.trim().split("\n").map((line) => {
    const m = ROW.exec(line.trim());
    if (!m) throw new Error(`${ch} ${main}${sub}: ${line}`);
    const g = sub ?? main, groups = m[5].split(" & ").map((x) => x.trim().split(" ")), lords = sub ? [main, sub] : [main];
    return { id: `bphs.${ch}.${m[1]}.${lords.join("")}`, at: `${ch}.${parseInt(m[1])}`, kind: "period", topics: [...m[4]].map((t) => TOPIC[t]), tone: TONE[m[2] as "+"], ...(m[3] ? { grave: GRAVE[m[3]] } : {}), says: m[6], lords, when: (k: Kit) => holds(k, g, main, groups) } satisfies BookRule;
  });
}
const each = <T,>(x: T[], f: (x: T) => BookRule | BookRule[]) => x.flatMap(f);

// ---- Chapter 47: the main period, by where and how its lord stands
const COMMON = `
5a +u ex ow fr | The results of its period are good.
5b +u 1 & ws ss | In the ascendant, in gentle company or sight: the results of its period are good.
6 -u 6 8 12 fa co fo | The results of its period are not good.`;
const MAIN: [Graha, string][] = [
  ["Su", `
7 +wfu ex ow k t 11 & w9 w10 l9 l10 st | Great happiness, gains of wealth, high honour from rulers, horses and palanquins.
9 +c w5 | A child is gained.
10a +w b2 | Wealth up to the keeping of elephants.
10b +h b4 | Gains three vehicles.
11 +wkf st | Rulers are pleased: rich, the head of an army, happy, with clothes and vehicles.
12 -Dwrya fa 6 8 12 & we wh w6 w8 w12 | Great suffering, loss of wealth, a ruler's anger, exile and fines, fever, ill name, quarrels with kin and friends, fear of the father's death.
15a ~u ws ss | Gentle planets with the Sun or looking at it: some ease in the middle of the period.
15b -u sh | Hard planets look at the Sun: its period gives hard results.`],
  ["Mo", `
17 +whc ex ow k t 11 & ws fu w9 w10 w4 | Power and fortune from start to end, wealth and grain, good works at home, vehicles, success by effort, favour of rulers, children and cattle.
21 +wul 2 & ex ow | Many kinds of wealth, rising fortune, great happiness, money left in one's keeping, honour from rulers, learning.
23a -w fa th | Loss of wealth.
23b ~w 3 & st | Happiness at times, money at times.
24 -Dixw we & wh | A heavy body and a sick mind, trouble through servants, loss of wealth, death by way of the mother's people.
25 -Lwox 6 8 12 & we & wh | Disfavour of rulers, sorrow of mind, loss of wealth and grain, the mother's suffering, a heavy body.
26 ~gi 6 8 12 & st | Gains at times, ease at times, the body heavy at times; rites of peace bring good.`],
  ["Ma", `
28 +whs ex ow k t 11 2 & st & ss gn | Gains of rule, land, wealth and grain, high honour, vehicles, clothes and ornaments, a place in another country, happiness from brothers and sisters.
31 +wrm k 3 & st | Wealth by valour, victory in battle, spouse, children and honour from rulers; happy at the start of the period, hard at its end.
33 -u fa 6 8 12 & we & wh sh | The period gives nothing that is wished for.`],
  ["Ra", `
36 +whc z1 z2 z10 z5 | Much happiness and wealth, a vehicle and a child through a friend or master, a new house, thoughts of duty, festivals, honour from rulers abroad.
38 +wu k t 11 3 gs & ws ss yk | By the favour of a great ruler all wealth and ease; honour from a foreign master, good things at home.
40 -u 8 12 | The period is a hard one.
41 -Lmcx wh w2 w7 fa | Loss of place, pain of mind, ruin to spouse and children, foul food.
42 ~iwh * | Pain of body and loss of wealth at the start, ease and gains in one's own country in the middle, hardship, loss of place and pain of mind at the end.`],
  ["Ju", `
45 +wmcp ex ow k t 11 nx no | Gains of rule, great happiness, honour and fame, elephants and horses, worship, happiness from spouse and children, sacrifices done, wishes met by a great ruler, gifts of food.
49 -Lcwx fa co wh & 8 12 | Loss of place, burning of mind, children's suffering, fear, loss of cattle and wealth, pilgrimage; hard at first, then ease and honour from rulers.`],
  ["Sa", `
53 +wfkl ex ow fr 9 nx no 3 11 | Honour from rulers, splendour, good name, wealth and learning; elephants, vehicles and ornaments by a great ruler's favour, rule, spouse and children.
57 -Lymr 6 8 12 fa co | Harm from poison and weapons, loss of place, great fear, parting from father and mother, suffering of spouse and children, trouble with rulers, bonds.
59 +wf k t 11 z11 z8 & ws ss yk | Gains of rule, great spirit, elephants, horses and clothes.`],
  ["Me", `
62 +wflmi ex ow k t 11 fr | Great happiness, wealth and grain, good name, more knowledge, liked by rulers, spouse and children, health, good food, wealth by trade.
65 +kf 9 & ws ss l10 | Strong authority, and the full results of the period.
66 -Irxt wh sh | Disfavour of rulers, a sick mind, quarrels with kin, life abroad, service to others, painful passing of urine.
67 -Iwh 6 8 12 | Loss of gains, pleasures and wealth, wind and jaundice, fear of rulers, thieves and fire, loss of farm, cattle and land.
69 ~wlkx * | Wealth, learning and happiness at the start, honour from rulers in the middle, sorrow at the end.`],
  ["Ke", `
72 +kct k t 11 & gs ss ex gn | Liked by rulers, head of a village or region, a vehicle, a child, happy journeys, spouse and children, gains of cattle.
74 +uk 3 6 11 | Happiness, a place of rule, friends, elephants and horses.
75 ~kti * | Rule at the start of the period, great fear in the middle, far travel and a tired body at the end.
76 -Lyx 2 8 12 & sh wh | Chains, loss of kin, loss of place, a sick mind, many illnesses; some gain from low company.`],
  ["Ve", `
79 +wfh ex ow k | Raised up by a ruler, vehicles, clothes and ornaments, elephants, horses and cattle, good food, honour from a great ruler, music, wealth at home.
81 +wmck t | Rule, wealth and a house, marriage and festivals, children's good, command of an army, meeting with friends and kin, lost wealth found again.
83 -Lymk 6 8 12 fa | Hated by one's own kin, suffering of the spouse, trade without fruit, loss of cattle, parting from kin.
85 +kfp 1 4 & l9 l10 | Great happiness, head of a village or region, builds temples and ponds, gives food, good name, spouse, children and wealth.
88 -Ii m | Pain of body.`],
];
/** When in its period a planet's results show, by the third of the sign it stands in; turned about for one that moves backwards. */
const WHEN: [string, string, string][] = [["3", "first", "at the start"], ["4a", "middle", "in the middle"], ["4b", "last", "towards the end"]];
const MAINS: BookRule[] = [
  ...each(GRAHAS, (g) => WHEN.map(([v, , part], i): BookRule => ({ id: `bphs.47.${v}.${g}`, at: `47.${parseInt(v)}`, kind: "period", topics: ["fortune"], tone: "mixed", says: `Its results show most ${part} of its period.`, lords: [g], when: (k) => {
    const t = k.third(g) - 1, back = k.retro(g) || NODES.includes(g);
    return (back ? 2 - t : t) === i ? { by: [g], because: [`${k.put(g)}, in the ${WHEN[t][1]} third of the sign${back && t !== 1 ? "; it moves backwards, so the order turns about" : ""}`] } : null;
  } }))),
  ...each(GRAHAS, (g) => read(47, g, null, COMMON)),
  ...each(MAIN, ([g, text]) => read(47, g, null, text)),
];

// ---- Chapter 48: the main period by the houses its lord rules and the lords it is tied to
const OWNER: [number, string, string, string][] = [
  [1, "2a", "+fi", "Good name and bodily ease in its period."], [2, "2b", "-Dz", "Distress, or fear of death, in its period."], [3, "3a", "-u", "Its period gives hard results."], [4, "3b", "+h", "House, land and comfort in its period."],
  [5, "4a", "+lc", "Learning gained, and happiness from children, in its period."], [6, "4b", "-Iir", "Pain of body and fear of foes in its period."], [7, "5a", "-Dmz", "The spouse suffers, and there is fear of death, in its period."], [8, "5b", "-Dzw", "Fear of death and loss of wealth in its period."],
  [9, "6a", "+gfu", "Large gains, fame and happiness in its period."], [10, "6b", "+kf", "Honour in the assemblies of rulers in its period."], [11, "7a", "-Ig", "Gains are hindered, and there is fear of illness, in its period."], [12, "7b", "-u", "Its period brings many hardships."],
];
const tied = (at: string, g: Graha, t: string, says: string, when: BookRule["when"], id = at): BookRule => ({ id: `bphs.48.${id}.${g}`, at: `48.${parseInt(at)}`, kind: "period", topics: [...t.replace(/^[+~-][DILC]?/, "")].map((x) => TOPIC[x]), tone: TONE[t[0] as "+"], ...(GRAVE[t[1]] ? { grave: GRAVE[t[1]] } : {}), says, lords: [g], when });
const why = (...by: Graha[]) => (...because: string[]): Reason => ({ by: [...new Set(by)], because });
const owns = (k: Kit, g: Graha, among: number[]) => k.rules(g).filter((h) => among.includes(h));
const word = (k: Kit, g: Graha) => `it rules the ${k.rules(g).map((h) => TH[h]).join(" and ")}`;
/** Planets that set a period right for whoever joins them: a trine's lord in an angle, an angle's lord in a trine. */
const keepers = (k: Kit) => SEVEN.filter((g) => (owns(k, g, TRINES).length && ANGLES.includes(k.h(g))) || (owns(k, g, ANGLES).length && TRINES.includes(k.h(g))));
const OWNERS: BookRule[] = [
  ...each(OWNER, ([h, at, t, says]) => SEVEN.map((g) => tied(at, g, t, says, (k) => (k.lord(h) === g ? why(g)(`${k.putLord(h)}`) : null)))),
  ...each(SEVEN, (g) => [
    tied("9a", g, "+kf", "The 10th lord with the 5th lord: its period is good.", (k) => (k.lord(10) === g && k.lord(5) !== g && k.joined(g, k.lord(5)) ? why(g, k.lord(5))(`${k.putLord(10)}, with ${k.name(k.lord(5))}, lord of the 5th`) : null)),
    tied("9b", g, "+kfu", "The 10th lord with the 9th lord: its period is splendid.", (k) => (k.lord(10) === g && k.lord(9) !== g && k.joined(g, k.lord(9)) ? why(g, k.lord(9))(`${k.putLord(10)}, with ${k.name(k.lord(9))}, lord of the 9th`) : null)),
    tied("11a", g, "+hu", "The 9th lord with the 4th lord: its period is good.", (k) => (k.lord(9) === g && k.lord(4) !== g && k.joined(g, k.lord(4)) ? why(g, k.lord(4))(`${k.putLord(9)}, with ${k.name(k.lord(4))}, lord of the 4th`) : null)),
    tied("11b", g, "+ku", "The 10th lord in the 5th: its period is good.", (k) => (k.lord(10) === g && k.h(g) === 5 ? why(g)(k.putLord(10)) : null)),
    tied("12a", g, "+u", "The lord of a trine in an angle: its period is good.", (k) => (owns(k, g, TRINES).length && ANGLES.includes(k.h(g)) ? why(g)(`${k.put(g)}; ${word(k, g)}`) : null)),
    tied("12b", g, "+u", "The lord of an angle in a trine: its period is good.", (k) => (owns(k, g, ANGLES).length && TRINES.includes(k.h(g)) ? why(g)(`${k.put(g)}; ${word(k, g)}`) : null)),
    tied("14", g, "+u", "The lord of the 6th, 8th or 12th, but with the lord of a trine: even its period gives good.", (k) => { const w = k.with(g, [k.lord(5), k.lord(9)]); return owns(k, g, [6, 8, 12]).length && !owns(k, g, TRINES).length && w.length ? why(g, ...w)(`${k.put(g)}; ${word(k, g)}; with ${k.names(w)}, lord of a trine`) : null; }),
    tied("16", g, "+upf", "The ascendant's lord in the 9th and the 9th lord in the ascendant: in the periods of both, happiness and duty arise.", (k) => (k.h(k.lord(1)) === 9 && k.h(k.lord(9)) === 1 && [k.lord(1), k.lord(9)].includes(g) ? why(g)(k.putLord(1), k.putLord(9)) : null)),
    tied("17", g, "+kf", "The 10th lord in the ascendant and the ascendant's lord in the 10th: in the periods of both, rule is gained for certain.", (k) => (k.h(k.lord(1)) === 10 && k.h(k.lord(10)) === 1 && [k.lord(1), k.lord(10)].includes(g) ? why(g)(k.putLord(1), k.putLord(10)) : null)),
  ]),
  ...each(GRAHAS, (g) => [
    tied("10a", g, "+u", "A planet with the 5th lord: its period is good.", (k) => (k.lord(5) !== g && k.joined(g, k.lord(5)) ? why(g, k.lord(5))(`${k.put(g)}, with ${k.name(k.lord(5))}, lord of the 5th`) : null)),
    tied("10b", g, "+u", "A planet with the 9th lord: its period is the best of all.", (k) => (k.lord(9) !== g && k.joined(g, k.lord(9)) ? why(g, k.lord(9))(`${k.put(g)}, with ${k.name(k.lord(9))}, lord of the 9th`) : null)),
    tied("15", g, "+u", "Joined or seen by a trine's lord that stands in an angle, or an angle's lord that stands in a trine: its period gives good.", (k) => { const w = k.touching(k.sign(g), keepers(k)).filter((x) => x !== g); return w.length ? why(g, ...w)(`${k.put(g)}; ${w.map((x) => `${k.put(x)}, rules the ${k.rules(x).map((h) => TH[h]).join(" and ")}`).join("; ")}`) : null; }),
    tied("18", g, "-u", "In the 3rd, 6th or 11th, or with the lord of one of them: even a gentle planet's period gives hard results.", (k) => { const w = k.with(g, [...new Set([3, 6, 11].map((h) => k.lord(h)))]); return [3, 6, 11].includes(k.h(g)) || w.length ? why(g, ...w)(`${k.put(g)}${w.length ? `, with ${k.names(w)}, lord of the 3rd, 6th or 11th` : ""}`) : null; }),
    tied("19", g, "-z", "In a house that ends life, or with the lord of one: its period gives what is not wished for.", (k) => { const w = k.with(g, [...new Set([k.lord(2), k.lord(7)])]); return [2, 7].includes(k.h(g)) || w.length ? why(g, ...w)(`${k.put(g)}${w.length ? `, with ${k.names(w)}, lord of the 2nd or 7th` : ""}`) : null; }),
    tied("20", g, "-z", "In the 8th: its period gives what is not wished for.", (k) => (k.h(g) === 8 ? why(g)(k.put(g)) : null)),
  ]),
];

// ---- Chapters 52 to 60: the sub-periods. Each table is headed by the main period's lord.
const SUB: [Graha, number, [Graha, string][]][] = [
  ["Su", 52, [
    ["Su", `
1 +w ex ow 11 k t | Gains of wealth and grain.
2a -w fa fo | The reverse of gain: wealth and grain are lost.
2b -Dz m | Fear of an untimely death.`],
    ["Mo", `
4 +mwh k t | Marriage and good works, more wealth and grain, house and land, cattle and vehicles.
5 +mcw ex ow | Happiness with the spouse, wealth, a child, meetings with rulers, wishes met by a great ruler's favour.
7 -mcrw th wh | Suffering of spouse and children, uneven fortune, disputes, loss of servants, quarrels with rulers, loss of wealth, grain and cattle.
8 -Ixiy 6 8 12 | Fear of water, a sick mind, bonds, illness, loss of place, quarrels with heirs, poor food, trouble from thieves and rulers, painful passing of urine.
11 +ucmf d11 d9 dk & ws | Pleasures and contentment, more spouse and children, a place of rule that lasts, marriage, sacred rites, clothes, ornaments and vehicles, grandchildren.
13 -it d6 d8 d12 & we | Meals at wrong hours, and moving from land to land.
14 -Dz m | An untimely death.`],
    ["Ma", `
15 +hwg ex ow 11 k t | Good works, gains of land and harvest, more wealth and grain, house and fields, red clothes.
17a +uf w1 | Happiness, and the liking of rulers.
17b +gkrs w9 w11 | Gains, command of a large army, ruin of foes, a firm mind, happiness of self and kin, more brothers.
19 -Lxyks d12 d8 & wh sh & we | A cruel mind and a sick heart, prison, loss of kin, quarrels with brothers, work brought to nothing.
21a -w fa we | Loss of wealth by way of rulers.
21b -Ix m | A heavy body and a sick mind.`],
    ["Ra", `
23 -Lwrm k t | For the first two months loss of wealth, great fear of thieves and wounds, suffering of spouse and children.
24 +ixf ws & gn | After that comes happiness: health, contentment and the liking of rulers.
25 +uk up & yk | Rulers give honour.
26 +ufc dg | Honour from rulers, rising fortune and fame, joy over a child, good things at home, though spouse and children have some suffering.
27 -Ilhr d12 d8 & we | Bonds and prison, loss of place, thieves and wounds, loss of cattle, house and land, swellings, wasting and bowel illness.
30 -Dz 2 7 & w2 w7 | Fear of an untimely death, and of snakes.`],
    ["Ju", `
32 +mwcf k t ex nf fr | Marriage, meetings with rulers, wealth and grain, a child, wishes met by a great ruler, honour from the learned, fine clothes.
34 +ku l9 l10 | Gains of rule, a palanquin, more places to live, great happiness.
35 +upl dg | Rising fortune, giving and duty, worship of gods, devotion to teachers, a mind that gets what it seeks, good works.
37 -Icixw d6 d8 fa & wh | Suffering of spouse and children, pain of body, great fear, a ruler's anger, loss of what is dear, wealth lost through wrong, a sick mind.`],
    ["Sa", `
40 +rwm k t | Ruin of foes, great happiness, small gains of grain and wealth, marriage and good works at home.
41 +hmf ex ow & wf | Good things at home, marriage, honour and good name from rulers, clothes and wealth.
43 -Iwyk d8 d12 & wh | Wind and colic, fever and bowel illness, bonds, loss of work and wealth, sudden quarrels, disputes with heirs.
45 -Lyt fa | Loss of friends at the start, some ease in the middle, distress at the end; parting from father and mother, comings and goings.
46 -Dz m | Fear of an untimely death.`],
    ["Me", `
48 +kmcf ex ow k t 11 & st | Gains of rule, great spirit, happiness from spouse and children, vehicles, clothes and ornaments, the fruit of pilgrimage, cattle at home.
50 +g w9 w11 | Gains grow.
51 +fpmwc 5 9 10 | Honour for certain, good works and a sense of duty, worship of teachers and gods, wealth and grain, marriage, a child.
52 +mpf dg & ws | Great happiness, marriage, sacrifice, giving and prayer, verses written in one's name or a second name, food, clothes and ornaments.
54 -imc d6 d8 d12 fa | Pain of body, burning of mind, suffering of spouse and children; sorrow at first, some ease in the middle, fear of rulers and travel at the end.
56 -Ii m | A heavy body, and fever.`],
    ["Ke", `
58 -ixwy * | Pain of body and mind, expense, a ruler's anger, trouble from one's own people.
59 ~Dwuy w1 | Happiness and wealth at the start, distress in the middle, news of a death.
60 -Diat d8 d12 & wh | Illness of cheek and teeth, painful passing of urine, loss of place, wealth and friends, the father's death, life abroad, trouble from foes.
62 +umcf up & yk & gn | Good works bear fruit: happiness from spouse and children, contentment, fine clothes, rising fame.
64 -Dz m | Fear of an untimely death.`],
    ["Ve", `
65 +mwfg k t ex ow nf | The company one desires, wealth, a journey, meetings with the learned and with rulers, a place of rule, good things at home, gems, clothes, cattle, fame.
69 -Lmcw d6 d8 d12 & we | A ruler's anger, distress of mind, loss of children, spouse and wealth.
70 ~gfy * | Middling at the start, gains and good in the middle; at the end fame is lost, or place, with hatred from kin.
71 -Ii l7 | A heavy body, and fear of illness.
72 -Dz 8 12 | An untimely death.`]]],
  ["Mo", 53, [
    ["Mo", `
1 +pfku ex ow t 11 & w9 w10 | Elephants, horses and clothes, devotion to gods and teachers, holy songs, gains of rule, great happiness, rising fame.
3a +ku fu | Full strength, command of an army, great happiness.
3b -Lwoxy wh fa 12 6 | Loss of wealth or place, sloth, burning of mind, quarrels with a ruler's minister, the mother's suffering, chains, loss of kin.
5 -Dz m & w8 w12 | A heavy body, a great defeat, fear of an untimely death.`],
    ["Ma", `
7 +ufkh k t | Good fortune, honour from rulers, clothes and ornaments, work that succeeds by effort, more house and land, winning in disputes.
9a +kg ex ow | Gains from work, and great happiness.
9b -ihwy 8 12 d6 d8 d12 & wh sh | Pain of body, loss of house and land, losses in dealings, quarrels with servants, opposition from rulers, parting from kin, harsh speech.`],
    ["Ra", `
13 -Lryx k t | Little fruit at first, trouble from foes, fear of thieves, snakes and rulers, suffering of cattle, loss of kin, friends and honour, pain of mind.
15 +ktw ws ss up & yk | Every task succeeds; a meeting with a master in the west or south-west, vehicles and clothes.
17 -Icmr d8 d12 & we | Loss of place, sorrow, children's distress, the spouse's suffering, fear of illness, poison, thieves, snakes and rulers.
19 +pt dk dt d3 d11 | The fruit of pilgrimage, the sight of gods, help to others, many good works.
20 -Ii m | Trouble in the body.`],
    ["Ju", `
22 +kcwh k t ow 11 ex | Gains of rule, festivals, clothes and ornaments, the liking of rulers, wealth, a child conceived by divine grace, land, elephants and horses, wishes met.
25 -Lclh 6 8 12 fa co & wh | Bad deeds, loss of teacher or child, loss of place, sorrow, sudden quarrels, loss of house, land, vehicles and clothes.
27 +wsqm dk dt d3 d11 | Food, clothes and cattle, happiness from brothers, steadiness and courage, sacrifices, vows and marriage, rule and wealth.
29 -it d6 d8 d12 & we | Poor food and life abroad; good at the start, distress at the end.
31 -Dz m | An untimely death.`],
    ["Sa", `
32 +cwkh k t ow no nx ws ss 11 & st | Children, friends and wealth by way of a humble master, larger fruit from work, more house and land, a child, favour of rulers.
35 -Ipr 6 8 12 fa 2 | Bathing at holy places at the start, then fear from many people and harm from weapons.
36 ~wmc dk dt & st | Happiness and wealth at times, with quarrels with spouse and children.
37 -Ii 2 7 8 | Trouble in the body.`],
    ["Me", `
39 +wlckf k t 11 ow no ex & st | Wealth, honour from rulers, clothes, the pleasures of learning, good company, more knowledge, children, wealth by trade, vehicles and ornaments.
42 +mpfi dk dt d11 d2 | Marriage, sacred rites, giving and duty, the liking of rulers, meetings with the learned, gems, vehicles, health and delight.
44 -Lihmc d6 d8 d12 fa | Trouble in the body, loss of farm, cattle and land, prison, suffering of spouse and children.
46 -Ii m | Fever, and great fear.`],
    ["Ke", `
47 +wmc k t 11 3 & st | Wealth, great happiness, spouse and children, rites performed; loss of wealth at the start, happiness in the middle.
49 ~wg dk d11 dt & st | Some fruit at the start, happiness, wealth and cattle; loss of wealth at the end.
50 -rk wh sh & d8 d12 | Work undone by foes, and a sudden quarrel for certain.
51 -Ii m | Ill health, and great fear.`],
    ["Ve", `
53 +kwmhi k t 11 ex ow | Gains of rule, vehicles and ornaments, cattle, spouse and children, a new house, good food, scents and flowers, pleasant company, health.
56 +ufh wm | Bodily ease, great happiness, good name, more house and land.
57 -Lhcmw fa co & wh sh | Loss of land, of children and friends, of the wife and of cattle, opposition at the ruler's gate.
58 +whc 2 & ex ow | A treasure found, great happiness, land, a child.
59 +upw w9 w11 | Rising fortune, wishes met by a great ruler, devotion to gods and the learned, pearls and coral.
61 +hw d11 dt dk | More house and land, wealth, great happiness.
62 -Dtr d6 d8 d12 & wh | Sorrow of life abroad, and harm from death, thieves and the like.
63 -Dz m | Fear of an untimely death.`],
    ["Su", `
65 +kwhci ex ow k t 11 2 3 | Lost rule and wealth regained, good things at home, villages and land by friends and rulers, a child conceived; sloth and fever at the end.
68 -Irt d8 d12 & wh | Fear of rulers, thieves and snakes, fever, and pain on a journey abroad.
69 -Ii m | Fever.`]]],
  ["Ma", 54, [
    ["Ma", `
1 +kwc k t 11 3 2 & ws w1 | Favour and splendour from rulers, signs of wealth, lost rule and wealth regained, joy over a child, cattle and milk at home.
3 +hwu ex ow no & st | More house and land, cows and buffaloes, wishes met by a great ruler.
5 -Iwr 8 12 & wh sh | Painful passing of urine, much hardship, wounds, harm from thieves, snakes and rulers, loss of wealth, grain and cattle.
6 -Iix m | A heavy body, and pain of mind.`],
    ["Ra", `
9 +khmt ex ow k t 11 & ws ss | Honour from rulers, house and land, spouse and child, larger fruit from work, bathing in the Ganges, a journey abroad.
11 -Irw 8 12 & wh sh | Fear of thieves, snakes and wounds, loss of cattle, illness of wind and bile, prison.
13a -w 2 | Loss of wealth, and great fear.
13b -Dz 7 | Great fear of an untimely death.`],
    ["Ju", `
15 +fwmc k t 11 2 nx no | Good name, honour from rulers, more wealth and grain, good things at home, spouse and children.
17 +hifwk dk dt d11 & w9 w10 w4 w1 gn | More house and land, health, great fame, cattle, larger fruit from work, happiness from spouse and children, honour from rulers.
20 -Lisr 6 8 12 fa co & wh sh we | Fear of thieves, snakes and rulers, illness of bile, harm from spirits, loss of servants and of brothers.
22 -Diz m | Fear of an untimely death, and fever.`],
    ["Sa", `
23 +kfcw ow k t nx no & w1 ws ss | The ease of rule, rising fame, grain in one's own village, children and grandchildren, cattle, honour on Saturday, a child in Saturn's month.
26 -Lwir fa fo 8 12 | Fear of foreign masters, loss of wealth and grain, chains, illness; at the end a life in the fields.
27 -Dwsc m & wh | Great fear, loss of wealth on the move, hatred of rulers, thieves and fire, loss of a brother, fear of sudden death, prison and fines.
30 -Cthrq dk d11 dt | A journey abroad, many kinds of ill name, wrong deeds and harm to living things, land sold or lost, defeat, painful passing of urine.
33 -Drz d8 d12 & wh | Death is to be known; harm from rulers and thieves, wind and colic, fear of kin and foes.`],
    ["Me", `
36 +pfkh k t | Good tales, prayer and giving, a sense of duty, great fame, sound policy, good food, vehicles, a ruler's work, success in farming.
38 -Lifymcw fa co 6 8 12 | Illness of the heart, loss of honour, chains, loss of kin, of spouse, children, wealth and cattle.
40 -Irty wm | More foes, great fear, life abroad, many illnesses, opposition at the ruler's gate, quarrels with one's own people.
41 +wfklm dk dt ex | Fitting gains, mastery of much wealth, honour, a royal yoga, music, command of an army, learning, spouse and children.
44 -Cfqr d6 d12 d8 & wh | Loss of honour, a cruel mind and cruel speech, harm from thieves, fire and rulers, robbers on the road, a sudden quarrel.
46 -Ii m | A great and frightening illness.`],
    ["Ke", `
48 +uwhck k t 3 11 & ws ss | Favour of rulers, peace, much happiness, wealth; a little at the start, then land, a child, a ruler's work and cattle.
50 +cfwk yk & st | A child, rising fame, wealth at home, servants, command of an army, friendship of rulers, clothes and ornaments.
52 -Iimcr d6 d12 d8 & wh | Quarrels, illness of the teeth, harm from thieves and wild beasts, fever, bowel and skin illness, suffering of spouse and children.
54 -Iwx m | Illness in the body, insult, burning of mind, loss of wealth and grain.`],
    ["Ve", `
55 +kwu k t 11 ex ow l1 l5 l9 | Gains of rule, great happiness, elephants, horses, clothes and ornaments.
56 +mczu b1 | More spouse and children, longer life, power, rising fortune and ease.
57 +wchu dk dt d11 d2 | Wealth, a child, great happiness, a master's kindness, villages and land by a great ruler; the fruit comes at the end, with song and dance.
60 +ph w10 | Bathing at holy places; duty and kindness, wells and ponds built.
61 -Lwimc d8 d12 d6 & wh | Many sorrows, pain of body, loss of wealth, fear of rulers and thieves, quarrels at home, suffering of spouse and children, loss of cattle.
63 -Ii m | Trouble in the body.`],
    ["Su", `
64 +fcwikt ex ow k 11 & w9 w10 | A vehicle, good name and a child, wealth and grain, health, great courage, honour from rulers, larger fruit from work, a ruler met abroad.
67 -Iixk d6 d12 & wh | Pain of body, burning of mind, failure of work, great fear, illness of the head, fever, bowel illness.
68 -Iic m | Fear of snakes, fever and poison, and of suffering for one's children.`],
    ["Mo", `
70 +khmoa ex ow k & w9 w4 w10 w1 | A wide place of rule, scents and clothes, ponds and gateways built, marriage and festivals, happiness from spouse, children and parents; a full Moon gives all of this, a thin one little.
74 -Dmchr fa fo 8 6 d6 d8 | Death of spouse or children, hardship, loss of land, cattle and grain, fear of thieves and battle.
75 -Dzx m | An untimely death, a heavy body, sorrow of mind.`]]],
  ["Ra", 55, [
    ["Ra", `
1 +fkwt z3 z7 z5 z8 | Honour from rulers, clothes, vehicles and ornaments, larger fruit from work, cattle, a journey to the west.
3 +kumc up & ws ss nf nx yk | Gains of rule, great spirit, the liking of rulers, happiness and wealth, more spouse and children.
5 -Lrymc 8 12 & wh sh | Harm from thieves and wounds, hatred at the ruler's gate, loss of friends and kin, suffering of spouse and children.
7 -Ii m | Always ill, and in great hardship.`],
    ["Ju", `
8 +hrwtpc k t ex ow nx no | A place gained, steadiness, ruin of foes, the liking of rulers, growth day by day like the bright Moon, a journey and a safe return, pilgrimage, a child.
13 -Iwkfmc fa co 6 8 12 fo & wh | Loss of wealth, work hindered, loss of honour, suffering of spouse and children, illness of the heart.
15 ~hwpsi dk dt d11 d2 d3 & st | More house and land, food, clothes and cattle, giving and prayer; at the end two months of ill health by a ruler's anger, and loss of an elder brother.
18 -wi d6 d8 d12 & wh | Loss of wealth, and pain of body.
19 -Dz m | An untimely death.`],
    ["Sa", `
21 ~kmpwt k t ex ow 3 11 | Service to a ruler who is pleased, marriage and good works, gardens and ponds, cattle, a journey west; then loss through the master, sloth, and the return home.
25 -rmcy fa fo 8 12 | Fear of low people, foes and rulers, suffering of spouse and children, distress of kin, quarrels with heirs and in dealings, a sudden ornament.
27 -Iirt d6 d12 d8 & wh | Illness of the heart, loss of honour, disputes, harm from foes, wandering abroad, swellings, poor food, fear through one's own people.
29 -Dz m | An untimely death.`],
    ["Me", `
30 +kwlmf 9 ow ex k 5 & st | A royal yoga, good things at home, wealth by trade, learning, a fine vehicle, marriage, cattle, scents and flowers, pleasant company, great fame.
34 +ixflm dk d11 d3 d9 d10 | Health, an eager heart, wishes met, good name, holy tales heard, marriage, sacred rites, giving and kindness.
36a -Cqurc 6 8 12 & jSa xSa | Speaks ill of gods and the learned, without pleasure or fortune, untruthful, of poor sense; harm from thieves, snakes and rulers, loss of teacher or child.
36b -Cqurc d6 d12 d8 & wh | Speaks ill of gods and the learned, without pleasure or fortune, untruthful, of poor sense; sudden quarrels, expense, a ruler's anger, suffering of spouse and children.
39 -Dz m | Fear of an untimely death.`],
    ["Ke", `
40 -Itiw * | Wandering, fear of rulers, wind and fever, loss of cattle.
41a -Iix w8 | A heavy body, and pain of mind.
41b +iwf ws ss | Bodily ease, wealth, honour from rulers, ornaments, good things at home.
42 +gu b1 | Wishes met, and gains for certain.
43a +w k t | Gains of cattle.
43b -Iiaos 8 12 & we | Many illnesses, harm from thieves, snakes and wounds, parting from father and mother, hatred of brothers, a sick mind.
45 -Ii m | Trouble in the body.`],
    ["Ve", `
46 +wcfk k t 11 & st | The yoga is powerful: wealth by way of the learned, cattle, joy over a child, good things at home, honour, gains of rule, great happiness.
48 +hmcwk ex ow nx no | A new house, good food, spouse and children, company of friends, gifts of food, vehicles, larger fruit from work, marriage and the sacred thread.
51 -Diyacm 6 8 12 fa fo & jSa jMa jRa | Illness, sudden quarrels, parting of father and child, loss of kin, disputes with heirs, death of the master or oneself, suffering of spouse and children, colic.
54 +uh dk dt d11 d10 | Great happiness under a good protector, scents, clothes and beds, song and music, umbrella, fans and ornaments, dear things.
56 -Iirw d6 d8 d12 & wh | Fear of poison, snakes, rulers and thieves, illness of urine and blood, poor food, pain of the head, prison, wealth lost in fines.
58 -Dmcz m | Loss of spouse or children, suffering and fear for oneself, fear of an untimely death.`],
    ["Su", `
60 +fwk ex ow k t 11 nx no & ss | The liking of rulers, wealth and grain, a little honour, rule of a small village, small gains.
62 +kftc w9 w1 & s10 | Shelter of a ruler, great fame, a journey abroad, rule over a region, elephants and horses, wishes met, good of one's children.
64 -Iirt d12 d8 d6 fa | Fever and bowel illness, quarrels, strife with rulers, journeys, more foes, harm from rulers, thieves and fire.
66 +ft dk dt d3 d11 | Honour from rulers abroad, and good things.
67 -Ii m | A great illness.`],
    ["Mo", `
68 +kwimc ow ex k t 11 fr & ws | Rule, or the honour of rulers, wealth, health, ornaments, friends, spouse and children.
70 +fhw fu | Full results: good by the liking of rulers, horses and vehicles, more house and land.
71 +uwfp d4 d9 dk d11 | Signs of wealth, good things at home, every task done, wealth and grain, good name and honour, worship of the goddess.
73 -Lhwr d6 d8 d12 & we | Harm from spirits and wild beasts, loss of house, land and wealth, thieves on the road, many wounds.
74 -Dz m | An untimely death.`],
    ["Ma", `
76 +kwhc 11 t k ex ow & ws | Lost rule and wealth regained, more house and land, children by divine grace, good food, ornaments, horses and clothes.
78 +tckws dk dt d3 d11 | Red clothes, a journey, a ruler met, good of one's children, a master's kindness, command of an army, wealth by way of brothers.
80 -Lmcsyh d8 d12 d6 & wh | Loss of spouse or children, brothers' suffering, loss of place, quarrels with kin, thieves, snakes and wounds; hard at first, then ease.
83 -Ii m | A heavy body, and great fear.`]]],
  ["Ju", 56, [
    ["Ju", `
1 +kwhfm ex ow k t | Lord over many rulers, or rich and honoured by them; cattle, vehicles, a new mansion with walls, fortune and work that bear fruit, spouse and children.
4 -Dyxmcw na fa 6 8 12 | Low company, great sorrow, quarrels with heirs, no judgment, death in the master's house, parting from children and spouse, loss of wealth and grain.
6 -Ii l7 | Trouble in the body.`],
    ["Sa", `
8 +kwmhct ex ow fr k t 11 & st | Gains of rule, clothes, wealth and grain, pleasant company, vehicles, land and place, children and friends, blue clothes, a journey to the west to meet a ruler.
12 -Iiwmch 6 8 12 fa co fo | Loss of wealth and grain, fever, a sick mind, suffering of spouse and children, wounds, ill events at home, loss of cattle, hatred of kin.
15 +hwc dk dt d11 d2 | Land, wealth, a child, happiness, cattle, wealth by way of humble people.
16 -wyi d6 d8 d12 & wh | Loss of wealth and grain, quarrels with kin and friends, effort broken, pain of body, fear from one's own people.
18 -Dz m | An untimely death.`],
    ["Me", `
20 +wikh k 11 t ex ow wm | Wealth, bodily ease, gains of rule, great happiness, wishes met by a great ruler, a house full of vehicles, clothes and cattle.
22 -Iri xMa | More foes, loss of ease, work without fruit, fever and bowel illness.
23 +woa d9 d5 dk ex | Wealth in one's own country, happiness of father and mother, elephants and horses by a ruler's friendship.
25 -Iwti d6 d8 d12 & wh & ns | Loss of wealth and grain, life abroad, thieves on the road, wounds, burns and illness of the eyes, wandering through many lands.
27 -Dywr 6 8 12 & wh | Sudden quarrels, harsh speech at home, loss of cattle and in dealings, fear of an untimely death, strife with foes.
29 ~mwi ss ws | Happiness from the spouse, and wealth; good at the start with bodily ease and vehicles, loss of wealth and ease at the end.
30 -Dz m | An untimely death.`],
    ["Ke", `
32 ~wq ws | A little ease and wealth; poor food, the food of others and of funeral rites, wealth from wrong.
33 -Lwias d6 d8 d12 & wh | A ruler's anger, wealth cut off, bonds, illness, loss of strength, hatred of father and brothers, a sick mind.
35 +kwu d5 d9 d4 d10 | A palanquin, elephants and horses, wishes met by a great ruler, larger fruit from work, cattle, wealth by way of a foreign master.
37 -Ii m | Trouble in the body.`],
    ["Ve", `
39 +wgtoap 11 5 ow & w1 w4 w7 w9 w10 ws | A palanquin, elephants and horses, large gains by a great ruler, blue and red clothes, wealth on a journey east, parents' happiness, devotion, ponds and gateways built.
43 -ymc 6 8 12 fa d6 d8 d12 | Quarrels, trouble with kin, suffering of spouse and children.
44 -ymws jSa jMa jRa | Quarrels over a woman, with the father-in-law and with a brother, fear of rulers, loss of wealth and grain.
45 +wmcl dk d2 d9 | Wealth and grain, a woman's company, a ruler met, a vehicle, a child, cattle, song and music, learned company, fine food, care of one's kin.
48 -Dwz m | Loss of wealth, and fear of an untimely death by way of a woman or a medicine.`],
    ["Su", `
51 +wfc ex ow k t 3 11 2 dk dt d3 d11 d2 & st | Wealth, honour and splendour from rulers, vehicles, clothes and ornaments, a child, success in every task by a friend or master.
54 -Iiqy 8 12 d8 d12 | Illness of the head and fever, falling away from good works, wrong deeds, hated on every side, parting from kin, sudden quarrels.
56 -Ii m | Pain of body.`],
    ["Mo", `
58 +fmcpw k 11 t ex ow & fu & st & dg | Honour and splendour from rulers, spouse and children, good food, good works and fame, grandchildren, every comfort, wealth, giving and duty.
61 -Lwytso 6 8 12 d6 d8 d12 & wh we | Loss of honour, wealth and kin, exile, harm from rulers and thieves, quarrels with heirs, parting from the mother's brother, the mother's suffering.
64 -Ii l2 l6 | Pain of body.`],
    ["Ma", `
65 +lmhk k t ex ow nx no | Learning, marriage, villages and land, power among people, every task done.
67 +wfmcp dk dt d11 d2 & ws ss | Wealth and grain, good food and gifts, the liking of rulers, happiness with women, a child, the fruit of pilgrimage.
69 -Iwhi d8 d12 fa & wh sh | Loss of grain, wealth and house, fear of many illnesses, sorrow, illness of the eyes; the first half hard, the second happy.
71 -Iix m | A heavy body, and a sick mind.`],
    ["Ra", `
72 +wktp ex ow k 9 & w1 w4 w7 w10 ws ss | The gift of the yoga: wealth and grain in the first five months, rule over villages, a foreign master met, command of an army, far journeys, bathing at the great bridge.
76 -wksyx d8 d12 & wh | Fear of thieves, snakes and wounds, trouble with rulers, cares at home, quarrels with brothers and heirs, bad dreams, sudden quarrels.
79 -Ii m | Trouble in the body.`]]],
  ["Sa", 57, [
    ["Sa", `
1 +kmwh ow ex k t 11 | Gains of rule, great happiness, more spouse and children, three vehicles, elephants and horses, command of an army by a great ruler, cattle, villages and land.
4 -Iirx 8 12 fa & wh | At the start fear of rulers, harm from poison and weapons, bleeding, swellings and bowel illness; in the middle thieves, leaving the country; good at the end.
6 -Dz m | An untimely death.`],
    ["Me", `
8 +flwtp t k | Honour and fame, learning, wealth, happiness in one's own country, vehicles, rites done, an eager heart, pilgrimage, wealth by trade, holy tales heard, good food.
12 ~kwix 6 8 12 fa co d6 d8 d12 & jSu jMa jRa | At the start honour from rulers, wealth and rule over villages; in the middle and at the end illness, all work undone, confusion, great fear.
14 -Ii m | Trouble in the body.`],
    ["Ke", `
16 -Lwmct k t & ws ss ex gs yk | Even so well placed: loss of place, great fear, poverty and bonds, loss of children and spouse, hardship for the master, life abroad.
18 +wpt w1 | Happiness and wealth at the start, bathing at the holy rivers, the sight of gods.
19 +kqf dk dt d3 d11 | Able, minded of duty, happy, and meets with rulers.
20 -Diymc 8 12 d8 d12 | Fear of an untimely death, poor food, cold fever and bowel illness, harm from wounds and thieves, parting from spouse and children.
22 -Ii m | Pain of body.`],
    ["Ve", `
24 +mcwikf ex ow k t 11 & ws | Spouse, children and wealth, health, festivals, good things at home, gains of rule, wishes met by a great ruler, honour, fine clothes.
28 -Lmxy fo fa co 6 8 12 | Loss of the wife, distress, loss of place, a sick mind, trouble among the women of the house, quarrels with people.
30 +ulptmc d9 dk d11 | The liking of rulers, the heart's wish, giving and kindness, pilgrimage, the making of poems, study of the highest teaching, spouse and children.
32 -Iixsy d12 d6 d8 | Pain of the eyes, fever, leaving the family's ways, pain of teeth, heart and private parts, danger of water and of a fall from a tree, quarrels with a brother.
35 -Ii m | Distress to oneself.`],
    ["Su", `
37 +uchw ex ow k t 11 & w9 ws ss | Great happiness from one's master, good things at home, happiness from children, a house full of vehicles, clothes, cattle and milk.
39 -Difyk 8 12 d8 d12 | Illness of the heart, loss of honour and place, parting from friends and kin, effort undone, fever, confusion and fear, death of a relative.
42 -Ii m | Trouble in the body.`],
    ["Mo", `
43 +fuoaw ex ow k t 11 & xJu jJu fu ws | Meetings with rulers who are pleased, vehicles, clothes and ornaments, good fortune, care of servants, happiness in both parents' families, cattle.
46 -Liwoact th fa hn hs & wh sh | Great hardship, a ruler's anger, loss of wealth, parting from father and mother, children's illness, trade without fruit, meals at wrong hours, medicines; some ease at the start.
49 +wsoamu dk dt d11 | Vehicles, clothes and cattle, more brothers, happiness of father and mother, a woman's company, wealth, wishes met by friends and masters.
51 -Iiry d12 d8 & we | Sleep, illness and sloth, loss of place and ease, more foes, hatred of kin.
53 -Ii m | Heaviness of body.`],
    ["Ma", `
55 +kwhs k t 11 ex ow & wm w1 | Happiness and wealth at the start, the liking of rulers, vehicles and ornaments, command of an army, farm, cattle and grain, a new place, brothers' happiness.
58 -Iwrsaty fa co 8 12 & wh sh | Loss of wealth, harm from thieves, snakes, wounds and weapons, tumours, suffering of brothers and father, quarrels with heirs, poor food, life abroad, expense.
61 -Dzr l8 l7 2 | Fear of an untimely death, many hardships, defeat.`],
    ["Ra", `
63 -Lxciywth * | Quarrels, pain of body and mind, hatred of children, fear of illness, expense, fear of rulers, opposition of one's own people, life abroad, loss of house and land.
65 ~whptc ex ow k d11 & w1 yk | At the start happiness, wealth, house and land, devotion, pilgrimage, cattle; in the middle fear of rulers and quarrels with children and friends.
68 +wfu z0 z5 z3 z1 z11 z8 z4 | Wealth up to the keeping of elephants, honour from rulers, ornaments, soft clothes.
69 -Ii w2 w7 | Trouble in the body.`],
    ["Ju", `
71 +kwfplmc k t 11 ex ow w1 | Every task done, wealth, vehicles and ornaments by a great ruler, honour, devotion to gods and teachers, learned company, spouse and children.
74 -Dywkti 6 8 12 fa & wh | Death of a relative, loss of wealth and grain, hated in the ruler's house, failure of work, life abroad, skin illness.
76 +wmkpfl dk dt d2 d11 | Splendour, a fortunate spouse, royal wealth, food and clothes, giving, holy foundations and sacrifices, great fame, study of the highest teaching.
79 -Lyxkwmc d6 d8 d12 & we | Hatred of kin, sorrow, quarrels, loss of post, poor food, failure of work, wealth spent in fines, prison, suffering of children and spouse.
81 -Dixy m | Trouble in the body, a sick mind, the death of a relative for certain.`]]],
  ["Me", 58, [
    ["Me", `
2a +wlfmcoa ex ow | Pearls and coral, knowledge, good work and ease, great learning, fame, a new master met, splendour, happiness from spouse, children and parents.
2b -Iwyik fa co 6 8 12 & wh sh | Loss of wealth, grain and cattle, quarrels with one's own kin, colic, worry over a ruler's business.
4 -Dmyi m | Distress of the spouse, death of a relative, wind and colic.`],
    ["Ke", `
6 +iywlf k t dk d11 & ws ss w1 yk | Bodily ease, a little wealth, love of kin, cattle, wealth by moving about, learning and fame, a master who is one's equal, food and clothes.
9 -Ictqx d8 d12 & wh | A fall from a vehicle, children's distress, fear of thieves and rulers, given to wrong, danger of scorpions, quarrels with low people, grief and illness.
12 -Ii m | Heaviness of body.`],
    ["Ve", `
13 +puh k 11 t | Good tales, duty and good works, wishes met by a friend or master, land, happiness.
14 +wkp dk dt d11 | Wealth at that time, royal splendour, wells and ponds given, larger fruit from work, more wealth and grain.
16 -Iiyx d6 d8 d12 & we | Illness of the heart, loss of honour, fever and bowel illness, parting from one's kin, hardship, burning of mind.
18 -Dz m | An untimely death.`],
    ["Su", `
20 +uf ex ow k t 2 11 nx no | Fortune by a ruler's favour, and happiness through friends and masters.
21 +h xMa | Gains of land at the start.
22 +whu s1 | Much happiness, wealth, villages and land, food and clothes.
23a -Iiry 8 12 & jSa jMa jRa | Harm from thieves and weapons, much bile, pain of the head, burning of mind, parting from friends and kin.
23b -Iiry d6 d8 d12 & we | Harm from thieves and weapons, much bile, pain of the head, burning of mind, parting from friends and kin.
25 -Dz m | An untimely death.`],
    ["Mo", `
26 +mchltw k t ex ow & xJu | The yoga is powerful: a wife, a child, clothes and vehicles, a new house, good food, song, study, a journey south, clothes from overseas, pearls and gems.
30 -Ii fa fo | Trouble in the body.
31 +pxtw dk dt d3 d11 | Holy places and gods seen at the start, steadiness, an eager heart, wealth from abroad.
32 -Cmrwhq d6 d8 d12 & wh | Fear of thieves, fire and rulers by way of a woman, a misdeed, loss of wealth, farm, cattle and horses.
34 -Ii m | Trouble in the body.`],
    ["Ma", `
36 +kwchm k t ex ow w1 | Favour of rulers, peace, good things at home, lost rule and wealth regained, joy over a child, cattle, house and land, happiness with women.
39 -Iixkw fa 8 12 & wh sh | Pain of body and mind, effort broken at the start, loss of grain in one's village, tumours, weapons and wounds, fever.
41 +wicfs dk dt d11 & ss | Wealth, bodily ease, a child, rising fame, brothers who are very dear.
43 -shcrw d8 d12 & wh | Great distress at the start, fear for brothers, rulers, fire and thieves, loss of place; happiness and wealth in the middle, fear of rulers at the end.
45 -Dz m | Fear of an untimely death.`],
    ["Ra", `
47 +fwpi k t 11 z3 z10 z5 z1 | Honour and good name from rulers, wealth, holy places and gods seen, great works of charity, clothes; pain of body at the start, happiness at the end.
50 -Iiw 8 12 | Loss of wealth; at the start the body fails, with wind, fever and indigestion.
51 +xf up & ws | Contentment in talk with rulers, and a new master met.
52 -Lkiyfw d12 d8 & wh | Harsh work for rulers, loss of place, great fear, bonds, illness, grief for one's kin, illness of the heart, loss of honour and wealth.
54 -Dz m | An untimely death.`],
    ["Ju", `
56 +iwmpl k t ex ow 11 2 | Bodily ease, wealth, the liking of rulers, marriage, good food, cattle, holy tales heard, devotion, giving and sacrifice.
59 -Doarwh fa co 6 8 12 & jSa jMa xSa xMa | Quarrels, strife with rulers, harm from thieves, loss of father or mother, loss of honour, fines, poison, snakes and fever, loss of farm and land.
62 +ycwfp dk dt d11 & st | Kin and children, an eager heart, good things, wealth, more cattle, rising fame, gifts of food.
63 -Iimykw d6 d8 d12 & we | Burning limbs, weakness, trouble in the body, strife with spouse and kin, a ruler's anger, loss of wealth, sudden quarrels, carelessness.
65 -Ii 2 7 | Trouble in the body.`],
    ["Sa", `
67 +hkwpt ex ow k t 11 | Good things at home, gains of rule, great spirit, cattle, the fruit of a good place, a stay at a holy place.
69 -Lrmcxkt 8 12 d8 d12 | Many sorrows from foes, suffering of spouse and children, loss of sense, loss of kin and of work, a sick mind, life abroad, bad dreams.
71 -Dz m | An untimely death.`]]],
  ["Ke", 59, [
    ["Ke", `
1 +wmchfx k t 11 & w1 b9 b10 w4 | Wealth, grain and cattle, happiness from spouse and children, the liking of rulers, villages and land, a house full of cattle, yet pain of mind.
3 -Ifwmcx jf jc 8 12 | Illness of the heart, loss of honour, of wealth, grain and cattle, suffering of spouse and children, a restless mind.
5 -Iiy b2 b7 2 7 | Ill health, great hardship, parting from one's kin.`],
    ["Ve", `
7 +fuw ex ow k t 11 & w10 | The liking of rulers, good fortune, a wealth of clothes.
8 +wktph w9 w10 | Wealth at that time, lost rule and wealth regained, a fine vehicle, bathing at the great bridge, the sight of gods, villages and land.
10 +ihw dk dt d3 d11 | Health, good things at home, food, clothes and ornaments, a chariot or palanquin.
12 -yw d6 d8 d12 & wh | Sudden quarrels, and harm to cattle and grain.
13 -Iyifwmc fa jf 6 8 | Trouble with one's own kin, pain of head and eyes, wounds, illness of the heart, loss of honour, wealth, grain and cattle, suffering of spouse and children.
15 -Iix m | A heavy body, and a sick mind.`],
    ["Su", `
16 +wfu ex ow k t 11 & ws ss | Wealth and grain, favour and splendour from rulers, many good works, wishes met.
18 -Loatrwi 8 12 & wh | Fear of rulers, parting from father and mother, life abroad, thieves, snakes and poison, wealth lost in fines, grief, illness, heat and fever.
20 +iwckx dk dt d11 d2 | Bodily ease, wealth, a child, a firm mind, every task done, rule of a small village.
22 -xw d8 d12 & wh | Food hindered, fear, loss of wealth, grain and cattle; great distress at the start and in the middle, happiness at the end.
23 -Dz m | An untimely death.`],
    ["Mo", `
25 +fhkwpmc ex ow k t 11 2 & ws fu | The liking of rulers, great spirit and happiness, house and land, larger fruit from work, horses, ornaments, temples and ponds built, spouse and children.
29 -Loaxikw th fa 6 8 12 | Burning of mind, work hindered, great fear, parting from father and mother, a heavy body, trade without fruit, loss of cattle.
31 ~whykt dk dt d11 & st | Farm, cattle and land, meeting with friends, work done; good health at the start, the ruler's liking in the middle, fear of rulers and life abroad at the end.
34 -wxys d6 d12 d8 & we | Loss of wealth and grain, a troubled mind, enmity with one's own kin, brothers' suffering.
35 -Dz l8 w2 w7 | Fear of an untimely death.`],
    ["Ma", `
37 +hwk k t ex ow & ws ss | Good at the start, villages and land, wealth, grain and cattle, house, garden and fields, favour and splendour from rulers.
39 +hu b9 b10 | Land, and happiness.
40 +fc dk dt d3 d11 | The liking of rulers, fame, happiness from children and friends.
41 -Dtiryu 8 12 d2 | Sudden death, misfortune and wandering abroad, illness of urine, harm from thieves and rulers, quarrels and pain, with some growth of ease.
43 -Dmix m | Fear of fever and poison, the spouse's suffering, distress of mind, fear of an untimely death.`],
    ["Ra", `
45 +wth ex ow fr k t 11 3 2 | Wealth at that time, moving about for certain, happiness by way of a foreign master, cattle, villages and land; hard at the start, then happy.
48 -Iiy 8 12 & wh sh | Much urine, a thin body, cold fever, fear of poison, fever each fourth day, small troubles, sudden quarrels, colic.
50 -u m | Distress, and great fear.`],
    ["Ju", `
51 +wfcpkt k t 11 ex ow & w1 w9 w10 | Wealth and grain, the liking of rulers, great spirit, horses and palanquins, a child, festivals, pilgrimage, good works, victory, talk with rulers, a new master.
55 -Lrwmc d6 d8 d12 fa | Fear of thieves, snakes and wounds, loss of wealth and grain, parting from children and spouse, extreme distress; good at the start, hard at the end.
57 ~ftyi dk dt d3 d11 & ws | The liking of rulers, fine clothes, a journey to a far land, care of one's kin; pain of body at the start, a move and a sudden quarrel at the end.
59 -Dz m | An untimely death.`],
    ["Sa", `
61 -xywkt * | Suffering, distress of kin, burning of mind, gains of cattle, wealth lost over a ruler's business, great fear, loss of place, exile, thieves on the road.
63a -xi 8 12 | Sloth, and a failing mind.
63b +kuthf z11 z3 z7 z6 ow k t 11 3 & gn ss ws | Every task done, great happiness from one's master, happy travels, ease and wealth in one's own village, a ruler met.
66 -Doaxkf d6 d12 d8 & wh | Burning of body and mind, work hindered, great fear, sloth, loss of honour, death of father or mother.
67 -Dz m | Fear of an untimely death.`],
    ["Me", `
69 +klphcmw k t 11 ex ow | Gains of rule, great happiness, good tales, giving, duty fulfilled, land, a child, fine company, wealth, marriage, good works at home, ornaments.
72 +ul w9 w10 | Rising fortune, and time passed in the talk of the learned.
73 -Lrhwmc 6 8 12 & jSa jMa jRa xSa xMa | Quarrels with a ruler's people, living in others' houses, loss of vehicles, cattle and wealth; good at the start, ease in the middle, distress at the end.
75 +igcw dk dt d11 | Health, great gains, children's good and splendour, food, clothes and cattle, larger fruit from work.
77 -mcp d6 d8 d12 & we | Great distress at the start, suffering of spouse and children, fear of rulers; a pilgrimage in the middle.
78 -Dz m | An untimely death.`]]],
  ["Ve", 60, [
    ["Ve", `
1 +wcfkh k t 11 & st | Wealth by way of the learned, cattle, joy over a child, good things at home, honour, gains of rule, great happiness.
3 +hmcwkt ex ow nx no | A new house, good food, spouse and children, meals with friends, gifts of food, vehicles and ornaments, larger fruit from work, a journey to the west.
7 +kuhmc up & ws ss nf nx w11 yk | Gains of rule, great spirit, the liking of rulers, good things at home, more spouse and children.
9 -Lrymc 6 8 12 & wh sh | Fear of thieves and wounds, trouble from people everywhere, hatred at the ruler's gate, loss of friends and kin, suffering of spouse and children.
11 -Dz m | Death can come.`],
    ["Su", `
12 -xry ne | Burning of mind, strife with rulers, quarrels with heirs.
13 +wkmyoasfc ex ow fr k t dk dt d11 d2 | Wealth, rule and a woman's company, a master's kindness, meeting with friends, happiness of parents, a brother's gain, good name, a child.
16 -Iixyarh 8 12 fo fa hn | Burning of body, a sick mind, distress among one's people, harsh speech, the father's suffering, loss of kin, wounds and snakes, many illnesses, loss of house and land.
19 -Ii l7 | Affliction by the planet.`],
    ["Mo", `
20 +wuplk k t 11 ex ow & w9 w10 ws fu | Vehicles, great happiness at home, wealth up to the keeping of elephants, bathing in great rivers, worship, song, learned company, cattle, larger fruit from work.
24 -Lwtxmcy fa co 6 8 12 d6 d8 d12 | Loss of wealth, moving about, great fear, toil, burning of mind, opposition at the ruler's gate, life abroad, pilgrimage, suffering of spouse and children, parting from kin.
27 +kfhwi dk d11 dt d3 | The liking of rulers, rule over villages, courage, fame, vehicles, wells, gardens and ponds built; bodily ease at the start, distress at the end.`],
    ["Ma", `
30 +kwhu k t ex ow 11 & st & w1 w9 w10 | The splendour of a royal yoga, clothes, ornaments and land, wishes met.
32 -Iioaxykwh 8 12 d8 d12 | Cold fever, fear for father and mother, illness, loss of place, loss of one's kin, strife with rulers, expense, trade without fruit, loss of land.
35 -Ii m | Trouble in the body.`],
    ["Ra", `
36 +wuykt k t 11 ex & ss yk | Much happiness, wealth and grain, a house full of friends and kin, success on a journey, cattle and land.
38 ~rkfitu up | Foes ruined, great spirit and a ruler's liking for five months; then fever, indigestion and hindered work, and after it fortune like a great ruler's; a journey south-west.
42 -oay d8 d12 & wh | Ill events that reach father and mother, and hatred from people everywhere.
44 -Ii m | Heaviness of body.`],
    ["Ju", `
45 +wkflcoa ex ow k dg | Wealth from a lost place of rule, clothes, honour from a friendly master, good name, horses and palanquins, hard study, joy over a child, parents' happiness.
49 -Iriyxt d6 d12 & wh | Harm from rulers and thieves, pain of body, one's own illness and hardship of kin, quarrels, loss of place, exile, many illnesses.
51 -Ii m | Trouble in the body.`],
    ["Sa", `
52 +uykcp ex ow k t nx no | Much happiness, meeting with friends and kin, honour at the ruler's gate, the birth of a child, pilgrimage, giving and good works, a post from one's master.
54 -iw fa | Distress, sloth, and spending above one's income.
55 -Loamctkw 8 12 d8 d12 | At the start many pains that reach father and mother, suffering of spouse and children, wandering abroad, work without fruit, loss of cattle.
57 -Ii m | Trouble in the body.`],
    ["Me", `
60 +fucwlyh k t 11 ex ow | The liking of rulers, good fortune, a child, wealth by right means, holy tales heard, pleasant company, a house full of friends and kin, a master's kindness, good food.
63 -whxi d6 d8 d12 & we & wh sh | Loss of cattle, living in another's house, a weak mind, loss in every trade; good at the start, middling in the middle, cold, wind and fever at the end.
66 -Ii l7 | Pain of body.`],
    ["Ke", `
67 +wkri ex ow yk & st | Good at the start, good food, larger fruit from work, cattle, wealth and grain, victory in battle; great hardship now and then in the middle, health afterwards.
70 -Iirxwmct d8 d12 & wh | Harm from thieves, snakes and wounds, loss of sense, great fear, pain of the head, quarrels, illness of urine, expense, strife with spouse and children, failure of work.
73 -Ii m | Trouble in the body.`]]],
];
const SUBS: BookRule[] = SUB.flatMap(([main, ch, rows]) => rows.flatMap(([sub, text]) => read(ch, main, sub, text)));

// ---- Chapter 61: the third level, in verse order from 61.2: each sub-period's nine parts, beginning with its own, whatever the main period. Said of every chart.
const ORDER: Graha[] = ["Su", "Mo", "Ma", "Ra", "Ju", "Sa", "Me", "Ke", "Ve"];
const PARTS = `
-wmi Disputes, loss of wealth, the spouse's suffering, pain in the head.
-xw Worry, quarrels, loss of wealth, pain of mind.
-Lr Fear of rulers and weapons, bonds, many dangers, harm from foes and fire.
-Iwk Illness of phlegm, fear of weapons, loss of wealth, great fear, a fall from a ruler's favour.
+rwf Ruin of foes, victory and growth, clothes, gold and ornaments, horses and carriages.
-Iwx Loss of wealth, suffering of cattle, great worry, great illness, everything ill.
+lywpf Learning, the company of kin, good food, wealth, duty, honour from rulers.
-Dwr Danger to life, great loss, fear of rulers, strife, great disputes with foes.
~gu Even days, small gains, a little happiness and wealth.
+hwf Land, food and wealth, honour from rulers, great happiness.
+xfyw More wisdom, high honour, happiness with kin, wealth; some fear of foes.
~Dwu Good things and wealth from rulers; if hard planets bear on it, danger of death.
+wpl Clothes, great lustre, knowledge of the absolute from a good teacher, the marks of rule.
-Iwfi On a bad day suffering from wind and bile; loss of wealth, grain and good name.
+clfw Birth of a child, a horse, learning, a great rise, white clothes and food.
-Dru Strife with the learned, an untimely death, loss of happiness, distress everywhere.
+wcf Wealth, great happiness, the birth of a child, good food, the love of all.
+wru Food, clothes, loss to foes, happiness, victory everywhere.
-Dri Fear of foes, terrible strife, flow of blood, fear of death.
-Lwr Bonds, a fall from a ruler's favour, loss of wealth, poor food, constant quarrels with foes.
-xu Loss of sense, sorrow, burning of mind, quarrels; all that was planned comes to nothing.
-Lwx Ruin of the master, suffering, loss of wealth, great fear, weakness, quarrels.
-Iwiy Loss of sense on every side, loss of wealth, fever, loss of clothes, food and friends.
-Dikr Sloth, pain in the head, an evil illness that may bring an untimely death, fear of rulers, a wound from a weapon.
-Iir Danger from low people, fear of rulers and weapons, bowel illness and vomiting.
+hwyu Land, wealth, contentment, the company of friends, happiness everywhere.
+gwk Gains in the south, white clothes and ornaments, success in every task.
-Iiy Bonds, many illnesses, many injuries, fear for friends.
+fw Honour everywhere, elephants and horses, wealth.
-Lixu Terrible bonds, loss of happiness, great fear, wind illness day after day.
+gmt Many gains everywhere, above all through a woman; success in another country.
-xwr Loss of sense, fear, hindrance, loss of wealth, quarrels and worry everywhere.
-Lmyx Fear of spirits, loss of a horse, poor food, loss of a wife, grief in the family.
-Dic Fever, great fear, suffering of children and grandchildren, danger of death, carelessness.
-Ixfa Worry and quarrels, loss of honour, great fear, the father's ill health.
-Iiwx Suffering from fistula and from blood and bile, loss of wealth, great worry.
+wu Gold, more grain, good things, good results arising.
+whu Cattle, land and horses, the means of happiness everywhere, stores of food and drink.
+lwy Learning, clothes, knowledge and pearls, the meeting of friends, affection.
-Drx Fear of water, theft, bonds, quarrels, a terrible danger of untimely death.
+lwu Learning and wealth of many kinds, gold, clothes and ornaments, safety and contentment.
+gyaof Gains by way of a ruler, a friend, the father or the mother; honour everywhere.
+uwk Freedom from every sorrow, pearls and a horse, success in every task.
-Iir Fear of weapons, pain from illness, poor digestion, much harm from foes.
-wr Opposition from low people, fear of them, loss of wealth, hardship.
-Ixr Pain of body, fear of strife, fear of low people, many sorrows.
-xwr Loss of sense, fear of strife, loss of food and drink, loss of wealth, fear of foes.
-Lxi Bonds in a foe's house, loss of standing, great hunger, worry, fear.
+uyg What was planned bears fruit, good to one's own people always, gains by human effort.
~Ikfi The lustre of rule and a place of authority; quarrels in one's own house, fever and illness.
~wmk A wide mind and great undertakings, little lustre, much expense, the company of many women.
-Dcir Loss of lustre, a child's injury, fear of fire and foes, suffering from wind and bile.
-Dwht Loss of wealth, clothes and land, fear, life abroad, death.
-hxr A weakness in the household, unable to look after it; quarrels or worry.
+lwu Wisdom, learning or wealth, clothes, great happiness.
-Ii Coarse food, illness of the belly, jaundice, illness of blood and bile.
~gkf Gains in the north, loss through cattle, authority in a ruler's house.
-Iix Loss of lustre, illness, pain of body now and then, an unsettled mind.
+mwcu A wife, wealth, a child, great riches, happiness on every side.
~wpr Duty, wisdom and wealth; harm from thieves and fire, red clothes, a wound from a weapon.
-mr Quarrels with women, sudden fear, danger from rulers and weapons.
+kfl Rule, or authority under a ruler, honour that comes from rulers, more learning and wisdom.
-Iiw Great suffering from wind and bile after an injury, loss of wealth.
-wt Sudden misfortune, a move to another country, loss of wealth.
-Iwi Fear of foreign people, loss of wealth, illness of the eyes, pain in the head, loss of cattle.
-Dyrx Quarrels with friends, danger of death, defeat, a wandering mind, disputes.
-Iwfi Loss of food and good name, pain of body, confusion of mind, more illness of digestion and wind.
-Iir Harm from a weapon, a fall or fire, fear of low people, doubt of foes.
-mr Fear by way of women, foes arising, fear even from small people.
-Lwy Loss of wealth, great upheaval, ruin by weapons and loss of friends, distress everywhere.
-Lwiy Death of cattle, pain of body, a friend's death, the smallest of gains.
-xlk Loss of sense, great worry, loss of learning, great fear, no success in work.
+wm White horses, clothes and pearls, happiness with lovely women.
-Iirg Wind fever, pain in the head, trouble from rulers and foes, and small gains.
+cwk Birth of a child, gains by a ruler, clothes and ornaments, a place of authority.
-Iir Illness of blood and bile, quarrels, blows, great distress.
-mr Quarrels with women, sudden fear, trouble from rulers and foes.
+wkf Great wealth, wide rule, clothes, pearls and ornaments, elephants, horses and rank.
~wi Asses, camels and goats, iron, beans and sesame, with a little suffering.
+wlk Great gains of wealth and knowledge, a ruler's authority, gains from money left in one's keeping.
~Dztg Fear of an untimely death, moves from country to country, and some gain in between.`.trim().split("\n");
const THIRD: BookRule[] = PARTS.flatMap((line, n) => {
  const m = /^([+~-])([DILC]?)([a-z]+) (.+)$/.exec(line)!, sub = ORDER[Math.floor(n / 9)], part = ORDER[(Math.floor(n / 9) + (n % 9)) % 9];
  const reason: Reason = { by: [sub, part], because: ["the text says it of these periods in every chart"] }, same = { at: `61.${n + 2}`, kind: "period" as const, topics: [...m[3]].map((t) => TOPIC[t]), tone: TONE[m[1] as "+"], ...(m[2] ? { grave: GRAVE[m[2]] } : {}), says: m[4], when: () => reason };
  return ORDER.map((main): BookRule => ({ id: `bphs.61.${n + 2}.${main}${sub}${part}`, lords: [main, sub, part], ...same }));
});

/*
 * Left out. 47.1-2, 16, 27, 34-35, 44, 52, 61, 71, 78 (openings, and Rahu's and Ketu's own signs, which the conditions use); 47.89 and the closing verse of every
 * sub-period in 52 to 60 (rites and gifts). 48.1, 8 (the sky at the start of the period, not the birth chart). 49, 50, 64, 65 (periods of signs, which no planet
 * heads; 50 waits for a rule that can name a sign). 51 (how long each part lasts). 53.12 (names the condition, not the result). 57.27-28 (transits of Jupiter and
 * Saturn). 62 and 63 (the fourth and fifth levels, below the three a rule can name).
 */
export const RULES: BookRule[] = [...MAINS, ...OWNERS, ...SUBS, ...THIRD];
