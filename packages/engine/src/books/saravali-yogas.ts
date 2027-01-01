/**
 * Saravali of Kalyana Varma: every chapter that states a condition of the chart, except the planets in the signs (chapters 22 to 29).
 * Verses are those of library/saravali.json. Ids are given letters automatically, in the order the rules stand here, when a verse holds several.
 *
 * How the book's words are read (its own definitions are in chapters 3 to 5):
 * - "bad" planets: Sun, Mars, Saturn, the thin Moon, and Mercury in bad company (4.9). The nodes count only where the verse names them or a planet is hemmed in.
 * - "thin" (kshina) Moon: within 72 degrees of the Sun. "Full": at least nineteen parts in twenty lit.
 * - "angles" are counted from the ascendant unless the verse says from the Moon or another planet.
 * - Conception verses (chapter 8) are read on the chart of birth too, as 8.62 tells us to, and say so.
 */
import { APOKLIMA, DUSTHANA, EXALT, GRAHAS, KENDRA, LORDS, mod, PANAPHARA, SEVEN, TRIKONA, UPACHAYA, yes, type From, type Graha, type Kit, type Reason } from "./kit.ts";
import { vargaSign } from "../vargas.ts";
import type { BookRule, Grave, Kind, Topic } from "./rule.ts";

type X = Graha | "As";
type Hit = Reason | null;
interface Extra { kind?: Kind; name?: string; lords?: Graha[] }
const list: (BookRule & { id: string })[] = [];
/** One rule. `tone` may carry the reason for keeping it back: "hard death". */
function add(at: string, topics: string, tone: string, says: string, when: (k: Kit) => Hit, o: Extra = {}) {
  const [t, grave] = tone.split(" ") as [BookRule["tone"], Grave | undefined];
  list.push({ id: at, at, kind: o.kind ?? "yoga", ...(o.name ? { name: o.name } : {}), topics: topics.split(" ") as Topic[], tone: t, ...(grave ? { grave } : {}), says, ...(o.lords ? { lords: o.lords } : {}), when });
}

// ---- words this book needs beyond the kit
const BODIES: Graha[] = ["Ma", "Me", "Ju", "Ve", "Sa"];
/** Gentle and hard planets of the seven. */
const fair = (k: Kit) => k.softs;
const bad = (k: Kit) => SEVEN.filter((g) => k.hard(g));
const but = (gs: Graha[], ...out: Graha[]) => gs.filter((g) => !out.includes(g));
/** Gentle or hard planets that look at x. */
const fairOn = (k: Kit, x: X | number) => k.seenBy(x, fair(k));
const badOn = (k: Kit, x: X | number) => k.seenBy(x, bad(k));
const thin = (k: Kit) => k.hard("Mo");
const full = (k: Kit) => k.light >= 0.95;
/** Holds when `ok`; the planets named are the evidence, then any further facts. */
const hit = (k: Kit, ok: unknown, by: Graha[] = [], ...facts: string[]): Hit => (ok ? yes(by, ...[...new Set(by)].map((g) => k.put(g)), ...facts) : null);
/** All of some planets that pass, or null when fewer than `least` do. */
const those = (k: Kit, test: (g: Graha) => boolean, word = "", from: Graha[] = SEVEN, least = 1): Hit => { const g = from.filter(test); return g.length >= least ? yes(g, ...g.map((x) => k.put(x) + (word && ", " + word))) : null; };
const every = (k: Kit, gs: Graha[], houses: number[], from: From = "As") => gs.every((g) => houses.includes(k.h(g, from)));
const some = (k: Kit, gs: Graha[], houses: number[], from: From = "As") => gs.filter((g) => houses.includes(k.h(g, from)));
/** Each of these houses holds at least one of the planets. */
const filled = (k: Kit, gs: Graha[], houses: number[], from: From = "As") => houses.every((h) => k.in(h, from, gs).length > 0);
const rising = (k: Kit) => `${k.signName(k.sign("As"))} rising`;
const first = (...hits: Hit[]): Hit => hits.find((x) => x) ?? null;
const both = (...hits: Hit[]): Hit => (hits.every((x) => x) ? yes(hits.flatMap((x) => x!.by), ...new Set(hits.flatMap((x) => x!.because))) : null);
/** Beaten in a planetary war: within a degree of another of the five, and south of it. */
const beaten = (k: Kit, g: Graha) => BODIES.includes(g) && BODIES.some((x) => x !== g && k.gap(x, g) < 1 && k.c.p[x].lat > k.c.p[g].lat);
/** At its brightest: the outer three when they turn back, Mercury and Venus far out from the Sun, the Moon near full. */
const bright = (k: Kit, g: Graha) => (g === "Mo" ? full(k) : g === "Me" ? k.gap("Me", "Su") >= 18 : g === "Ve" ? k.gap("Ve", "Su") >= 40 : g !== "Su" && k.retro(g));
const third = (k: Kit, x: X) => k.varga(3, x);
const FAIR_LORDS: Graha[] = ["Mo", "Me", "Ju", "Ve"];
/** In a division ruled by a planet gentle by nature, in both sign and navamsa: the "good vargas" of the book. */
const goodVarga = (k: Kit, x: X) => FAIR_LORDS.includes(LORDS[k.sign(x)]) && FAIR_LORDS.includes(LORDS[k.nav(x)]);
const WATER = [3, 9, 11], HUMAN = [2, 5, 6, 10], BEAST = [0, 1, 4, 8], HEADFIRST = [2, 4, 5, 6, 7, 10];
const DUAL = [2, 5, 8, 11];
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
/**
 * Bulk results, one verse a line: `verse | key | topics | tone | what follows`, and where the verse also says what an ordinary
 * report leaves out, `| grave | what follows` (or `| grave topics | what follows`) as a second rule on the same condition.
 */
function table(text: string, test: (key: string) => (k: Kit) => Hit, o: Extra = {}) {
  for (const line of text.trim().split("\n")) {
    const [at, key, topics, tone, says, more, graver] = line.split("|").map((x) => x.trim()), when = test(key);
    add(at, topics, tone, says, when, o);
    if (more) { const [grave, ...on] = more.split(" "); add(at, on.length ? on.join(" ") : topics, `hard ${grave}`, graver, when, o); }
  }
}
const planets = (key: string) => key.split(" ") as Graha[];
/** Exactly these of the seven share a sign. */
const alone = (key: string) => (k: Kit) => hit(k, k.only(...planets(key)), planets(key));

// ======== Chapters 3 to 5: signs, planets and their strength, where the definitions state results
add("3.10", "character", "good", "Brave, fiery and daring: most of the planets stand in the Sun's half of their signs.", (k) => those(k, (g) => k.hora(g) === "Su", "in the Sun's hora", SEVEN, 5), { kind: "division" });
add("3.10", "character fortune", "good", "Gentle, mild and blessed with good fortune: most of the planets stand in the Moon's half of their signs.", (k) => those(k, (g) => k.hora(g) === "Mo", "in the Moon's hora", SEVEN, 5), { kind: "division" });
add("3.13", "family fame", "good", "Becomes the first person of the family.", (k) => hit(k, k.vargottama("As"), [], `${rising(k)}, in its own navamsa`), { kind: "division", name: "Vargottama" });
/** The last navamsa of Cancer, Scorpio and Pisces and the first of the sign after each. */
const gandanta = (k: Kit, x: X) => (k.stuff(x) === 3 && k.deg(x) >= 80 / 3) || (k.stuff(x) === 0 && k.deg(x) < 10 / 3);
add("3.21", "longevity mother family", "mixed death", "Does not live, harms the mother and destroys the family; but one who does live becomes a ruler with many elephants and horses.",
  (k) => { const a = gandanta(k, "As"), m = gandanta(k, "Mo"); return hit(k, a || m, m ? ["Mo"] : [], ...(a ? [`${rising(k)} at ${k.deg("As").toFixed(1)} degrees, on the knot between two signs`] : []), ...(m ? ["Moon on the knot between two signs"] : [])); }, { name: "Gandanta" });
const SOUL: [Graha, Topic, string, string][] = [
  ["Su", "self", "The self is strong", "The self is weak"], ["Mo", "mind", "The mind is strong", "The mind is weak"], ["Ma", "character", "Courage is strong", "Courage is weak"],
  ["Me", "learning", "Speech is strong", "Speech is weak"], ["Ju", "learning", "Knowledge and happiness are strong", "Knowledge and happiness are weak"], ["Ve", "marriage", "Desire is strong", "Desire is weak"],
];
for (const [g, t, up, down] of SOUL) {
  add("4.2", t, "good", `${up}: the planet that stands for it in the body of Time is strong.`, (k) => hit(k, k.able(g), [g], `${k.name(g)} is strong`));
  add("4.2", t, "hard", `${down}: the planet that stands for it in the body of Time has no strength.`, (k) => hit(k, k.unable(g), [g], `${k.name(g)} is weak`));
}
add("4.2", "character", "good", "Sorrow is small, for Saturn works the other way round: strong, it lightens grief.", (k) => hit(k, k.able("Sa"), ["Sa"], "Saturn is strong"));
add("4.2", "character", "hard", "Sorrow is great, for Saturn works the other way round: weak, it deepens grief.", (k) => hit(k, k.unable("Sa"), ["Sa"], "Saturn is weak"));
// 4.3 to 4.6: limbs by the third of the sign that rises. Houses 1 to 7 and back again on the other side.
const LIMBS = [["head", "eye", "ear", "nostril", "cheek", "jaw", "mouth"], ["throat", "shoulder", "arm", "side", "heart", "chest", "navel"], ["lower belly", "sex organ or anus", "testicle", "thigh", "knee", "calf", "foot"]];
const limb = (k: Kit, g: Graha) => { const h = k.h(g), i = h <= 7 ? h - 1 : 13 - h; return `${i === 0 || i === 6 ? "" : h <= 7 ? "right " : "left "}${LIMBS[k.third("As") - 1][i]}`; };
const inborn = (k: Kit, g: Graha) => k.own(g) || k.navOwn(g) || k.mode(g) === 1;
for (const g of SEVEN) {
  add("4.6", "health self", "mixed", "Born with a mark on the limb this planet governs: a scar if the planet is hard, a mole or spot if it is gentle.", (k) => hit(k, inborn(k, g), [g], `its limb is the ${limb(k, g)}`, `it is ${k.hard(g) ? "hard" : "gentle"} and firmly placed`), { kind: "house" });
  add("4.6", "health self", "mixed", "A mark comes later in life on the limb this planet governs: a wound if the planet is hard, a mole or spot if it is gentle.", (k) => hit(k, !inborn(k, g), [g], `its limb is the ${limb(k, g)}`, `it is ${k.hard(g) ? "hard" : "gentle"}`), { kind: "house" });
}
const COURT: [Graha, string][] = [["Su", "a king"], ["Mo", "a king"], ["Ma", "a commander"], ["Me", "a prince"], ["Ju", "a minister"], ["Ve", "a minister"], ["Sa", "a servant"]];
const strongestIs = (g: Graha) => (k: Kit) => hit(k, k.strongest(SEVEN) === g, [g], `${k.name(g)} is the strongest of the seven`);
for (const [g, who] of COURT) add("4.7", "character work", g === "Sa" ? "hard" : "good", `Has the temper and bearing of ${who}, for the strongest planet lends its own nature.`, strongestIs(g));
const LOOK: [Graha, string][] = [
  ["Su", "Short curling hair, sharp mind, fine looks and voice, not very tall, honey-brown eyes, brave, fierce and steady, dark red skin, hidden feet, strong bones, bilious, grave, square-built and broad-handed."],
  ["Mo", "Gentle, lovely eyes, sweet speech, fair and slender, youthful, tall, fine curling hair, wise, soft, good; given to wind and phlegm, fond of friends, kind, fickle, charming, drawn to older women."],
  ["Ma", "Short, tawny-eyed, firm body, burning brightness, restless, strong marrow, skilful, brave, ready of speech, short curling shining hair, young, bilious, passionate, fierce, daring, a skilled striker, reddish fair."],
  ["Me", "Long reddish eyes, sweet voice, dark as grass, good skin, passionate, clear in speech, full-bodied, of mixed humours, cheerful, of middling looks, very clever, veined, copies everyone's dress and words."],
  ["Ju", "Slightly tawny eyes, learned, a lion's voice, steady, full of goodness, skin like pure gold, broad high chest, short, loves right conduct, courteous, able, patient, phlegmatic, fleshy."],
  ["Ve", "Handsome, long arms, broad thighs and face, bright, dark curling fine long hair, dark as grass, loving, of wind and phlegm, very charming, colourful dress, playful, wise, large eyes, strong shoulders."],
  ["Sa", "Tawny sunken eyes, thin and tall, veined, lazy, dark, windy, a tale-bearer, all sinew, pitiless, foolish, thick nails and teeth, very dirty, rough, unclean, given to anger, aged, dressed in black."],
];
LOOK.forEach(([g, says], i) => add(`4.${21 + i}`, "self character", g === "Sa" ? "hard" : "good", says, strongestIs(g)));

const STATES: [string, string, string, string, string, string, (k: Kit, g: Graha) => boolean][] = [
  ["5.5", "Dipta", "fame wealth rivals", "good", "Goes about with the host of enemies burnt up by the fire of prowess, embraced by fortune, the ground wet by rutting elephants.", "exalted", (k, g) => k.exalted(g)],
  ["5.6", "Svastha", "wealth home family work", "good", "Has jewels, comforts, gold and attendants, command in the king's army, and growth of house, grain and family.", "in its own sign", (k, g) => k.own(g)],
  ["5.7", "Mudita", "wealth rivals marriage fame", "good", "Lives in delight, full of women, gold and jewels, with every foe beaten and every comfort enjoyed.", "in a friend's sign", (k, g) => k.befriended(g) && !k.own(g)],
  ["5.8", "Shanta", "mind wealth work learning", "good", "Calm at heart, comfortable and rich, a king's minister, learned, helpful to others, devoted to right conduct.", "in good divisions", (k, g) => goodVarga(k, g) && FAIR_LORDS.includes(LORDS[third(k, g)])],
  ["5.9", "Shakta", "fame marriage wealth", "good", "Enjoys women, clothes, garlands and scents, spreads a wide fame and is dear to everyone.", "at its brightest", bright],
  ["5.10", "Nipidita", "travel family rivals health", "hard", "Harassed by sorrows, sickness and enemies, wanders from land to land, burning with separation from kin.", "beaten in a planetary war", beaten],
  ["5.11", "Bhita", "rivals work fame", "hard", "Though a ruler with great means, loses strength, is crushed and beaten by the foe and comes to utter wretchedness.", "fallen", (k, g) => k.fallen(g)],
  ["5.12", "Vikala", "travel rivals work", "hard", "Driven from home and position, distressed and unclean, goes to foreign lands, strength broken and heart afraid of the enemy.", "lost in the Sun's light", (k, g) => k.combust(g)],
  ["5.13", "Khala", "marriage wealth mind", "hard", "Burns with grief over a wife carried off, mind clouded by loss of all money, and never puts down the load of sorrow.", "among hard planets", (k, g) => k.with(g, SEVEN).filter((x) => k.hard(x)).length >= 2],
];
for (const [at, name, topics, tone, says, word, test] of STATES) add(at, topics, tone, says, (k) => those(k, (g) => test(k, g), word), { name });
add("5.17", "fame work", "good", "Holds a king's power that none can check: the Moon is full, with all its digits and a clear disc.", (k) => hit(k, full(k), ["Mo"], "the Moon is full"));
add("5.18", "fortune", "good", "Happy in the middle of life: the lord of the Moon's sign, the lord of the ascendant, or Jupiter stands in an angle.", (k) => those(k, (g) => k.kendra(g), "in an angle", [...new Set<Graha>([k.host("Mo"), k.lord(1), "Ju"])]));
const powers: [string, string, string, string, (k: Kit, g: Graha) => boolean, Kind?][] = [
  ["5.28", "fame wealth", "Reaches the height of splendour: a planet has the strength of exaltation.", "exalted", (k, g) => k.exalted(g)],
  ["5.28", "work", "Becomes a minister or commands an army: a planet has the strength of its root sign.", "in its moolatrikona", (k, g) => k.root(g)],
  ["5.29", "wealth home", "Filled with joy, money, grain and plenty: a planet has the strength of its own sign.", "in its own sign", (k, g) => k.own(g) && !k.root(g)],
  ["5.29", "fame wealth", "Famous, brilliant, most fortunate, lasting in wealth and paid by the king: a planet has the strength of a friend's sign.", "in a friend's sign", (k, g) => k.befriended(g) && !k.own(g)],
  ["5.30", "character", "Valiant: a planet has the strength of its own hora.", "in its own hora", (k, g) => (g === "Su" || g === "Mo") && k.hora(g) === g, "division"],
  ["5.31", "character", "A vessel of good qualities: a planet has the strength of its own drekkana.", "in its own drekkana", (k, g) => LORDS[third(k, g)] === g, "division"],
  ["5.31", "fame", "Well known: a planet has the strength of its own navamsa.", "in its own navamsa", (k, g) => k.navOwn(g), "division"],
  ["5.32", "character wealth fame", "Daring, with wealth and a name: a planet has the strength of its own saptamsa.", "in its own saptamsa", (k, g) => LORDS[k.varga(7, g)] === g, "division"],
  ["5.32", "work character", "Devoted to work and helpful to others: a planet has the strength of its own dvadashamsa.", "in its own dvadashamsa", (k, g) => LORDS[k.varga(12, g)] === g, "division"],
  ["5.33", "fortune character", "Blooms with happiness and good qualities: a planet has the strength of its own trimshamsa.", "in its own trimshamsa", (k, g) => LORDS[k.varga(30, g)] === g, "division"],
  ["5.33", "wealth fame self", "Rich, famous, fortunate, a leader, handsome and very happy: a planet has the strength of a good look from the gentle planets.", "seen by two gentle planets", (k, g) => fairOn(k, g).length >= 2, "look"],
  ["5.36", "travel wealth", "The planet takes this person to its own quarter and there gives clothes, ornaments, vehicles and comfort.", "strong by direction", (k, g) => k.h(g) === ({ Su: 10, Ma: 10, Ju: 1, Me: 1, Sa: 7, Mo: 4, Ve: 4 } as Record<Graha, number>)[g]],
  ["5.39", "work fortune", "Given a kingdom: a gentle planet has turned back and so has great strength.", "turning back", (k, g) => k.retro(g) && k.soft(g)],
];
for (const [at, topics, says, word, test, kind] of powers) add(at, topics, "good", says, (k) => those(k, (g) => test(k, g), word), { kind });
add("5.39", "character travel", "hard", "Brought to vice and trouble and to wandering without purpose: a hard planet has turned back.", (k) => those(k, (g) => k.retro(g) && k.hard(g), "turning back"));
add("5.34", "fame learning character", "good", "Honoured by people, skilled in the arts, cheerful, healthy and mindful of the next world: male planets in male signs, female in female.", (k) => those(k, (g) => k.odd(g) === (g !== "Mo" && g !== "Ve"), "in a sign of its own sex", ["Su", "Mo", "Ma", "Ju", "Ve"], 4));
add("5.35", "character fortune", "good", "Steady, comfortable and blessed with friends; firm, unmoved at heart and free to act as he likes: planets strong by place.", (k) => those(k, (g) => k.strong(g) || k.befriended(g), "strong by place", SEVEN, 5));
add("5.43", "rivals wealth marriage", "good", "Foes destroyed; jewels, clothes, elephants, women, gold and land gained, and fame as white as moonlight: the fortnight gives its strength.", (k) => hit(k, k.waxing && !thin(k) && fair(k).length >= 4, fair(k), "the bright half of the month"));
add("5.45", "character fame", "good", "Well behaved, truthful, clean, good-looking, brilliant, learned in what is done, devoted to gods and Brahmins, fond of garlands, scents, water and ornaments.",
  (k) => { const g = fair(k).filter((x) => k.able(x)); return hit(k, g.length >= 2 && g.length > bad(k).filter((x) => k.able(x)).length, g, "the gentle planets are the strong ones"); });
add("5.46", "character", "hard conduct", "Greedy, set on evil deeds and own ends, hostile to the good, quarrelsome, lost in darkness, cruel, murderous, dirty, ungrateful, a tale-bearer and ugly.",
  (k) => { const g = bad(k).filter((x) => k.able(x)); return hit(k, g.length >= 2 && g.length > fair(k).filter((x) => k.able(x)).length, g, "the hard planets are the strong ones"); });
// 5.47 to 5.50: the five ages of a planet by its sign, which colour its period.
const AGES: [string, string, string, string, string, (k: Kit, g: Graha) => boolean][] = [
  ["5.47", "Bala", "good", "fortune character", "a friend's sign: its period is a child, and brings happiness and good nature", (k, g) => k.befriended(g) && !k.own(g)],
  ["5.47", "Kumari", "good", "fortune character", "its root sign: its period is a girl, and brings happiness and good nature", (k, g) => k.root(g)],
  ["5.48", "Yuvaraja", "good", "work fame", "exaltation: its period is a crown prince in his youth, and makes one a lord of land", (k, g) => k.exalted(g) && !k.root(g)],
  ["5.48", "Vriddha", "hard", "health wealth", "a foe's sign: its period is old, and brings sickness and growing debt", (k, g) => k.inFoeSign(g)],
  ["5.49", "Marana", "hard death", "longevity wealth", "its fall: its period is called death, and brings death or ruinous spending", (k, g) => k.fallen(g)],
];
for (const [at, name, tone, topics, says, test] of AGES) for (const g of SEVEN) add(at, topics, tone, `The planet stands in ${says}.`, (k) => hit(k, test(k, g), [g]), { kind: "period", name, lords: [g] });
add("5.51", "character rivals", "good", "Steady, strong and eager for battle: strong gentle planets in male signs.", (k) => those(k, (g) => k.soft(g) && k.odd(g) && k.able(g), "strong in a male sign", SEVEN, 2));
add("5.51", "character", "hard", "Very harsh, cruel and foolish: the planets in male signs have no strength.", (k) => those(k, (g) => k.odd(g) && k.unable(g), "weak in a male sign", SEVEN, 3));
add("5.52", "character marriage", "good", "Gentle, shy of battle, fond of water, flowers and clothes, mild, healthy and a joy to kin: planets in female signs.", (k) => those(k, (g) => !k.odd(g), "in a female sign", SEVEN, 5));

// ======== Chapter 6: planets that work for one another
const placed = (k: Kit, g: Graha) => k.strong(g);
add("6.5", "fame fortune", "good", "Born in a low family, rises to the front; born in a king's line, becomes king without doubt.", (k) => those(k, (g) => k.kendra(g) && placed(k, g), "strong in an angle", SEVEN, 2), { name: "Karaka" });
add("6.2", "fame fortune", "good", "These planets make one another work: the family's low birth is no bar, and a prince becomes king.",
  (k) => hit(k, k.sign("As") === 3 && k.joined("Ju", "Mo") && k.h("Ju") === 1 && k.sign("Sa") === 6 && k.sign("Ma") === 0 && (k.sign("Su") === 0 || k.sign("Ve") === 1), ["Ju", "Mo", "Sa", "Ma"], rising(k)), { name: "Karaka" });
add("6.3", "fame work", "good", "The Sun works for the others above all when it stands in the tenth and is well placed: the person comes to the front.", (k) => hit(k, k.h("Su") === 10 && (k.strong("Su") || k.befriended("Su")), ["Su"]), { name: "Karaka" });
add("6.4", "fame fortune", "good", "Planets in the first, fourth and tenth all work for one another: the person comes to the front.", (k) => hit(k, filled(k, SEVEN, [1, 4, 10]), some(k, SEVEN, [1, 4, 10])), { name: "Karaka" });

// ======== Chapter 8: conception. 8.62 sends these to the chart of birth as well, "so far as they fit"
const AT = "Read for conception: ";
const oddAs = (k: Kit) => k.odd("As");
add("8.9", "marriage", "hard conduct", AT + "the union was coarse, with anger and quarrel.", (k) => { const g = [...new Set([...k.in(7, "As", bad(k)), ...badOn(k, k.at(7))])]; return hit(k, g.length >= 2 && !k.in(7, "As", fair(k)).length && !fairOn(k, k.at(7)).length, g, "no gentle planet touches the seventh"); });
add("8.9", "marriage", "good birth", AT + "the union was tender, as the science of love teaches.", (k) => { const g = [...new Set([...k.in(7, "As", fair(k)), ...fairOn(k, k.at(7))])]; return hit(k, g.length >= 2 && !k.in(7, "As", bad(k)).length && !badOn(k, k.at(7)).length, g, "no hard planet touches the seventh"); });
add("8.12", "children", "good birth", AT + "the child forms, for Venus, the Sun, Mars and the Moon hold their own navamsas in growing houses.", (k) => hit(k, (["Ve", "Su", "Ma", "Mo"] as Graha[]).every((g) => k.navOwn(g) && k.upachaya(g)), ["Ve", "Su", "Ma", "Mo"]));
add("8.12", "children", "good birth", AT + "the child forms, for a strong Jupiter stands in the first, fifth or ninth.", (k) => hit(k, k.able("Ju") && k.trikona("Ju"), ["Ju"]));
const SEX: [string, string, (k: Kit) => Hit][] = [
  ["8.14", "a male child", (k) => hit(k, (["As", "Mo", "Ju", "Su"] as X[]).every((x) => k.odd(x) && k.nav(x) % 2 === 0), ["Mo", "Ju", "Su"], `${rising(k)}`, "all in odd signs and odd navamsas")],
  ["8.14", "a female child", (k) => hit(k, (["As", "Mo", "Ju", "Su"] as X[]).every((x) => !k.odd(x) && k.nav(x) % 2 === 1), ["Mo", "Ju", "Su"], `${rising(k)}`, "all in even signs and even navamsas")],
  ["8.15", "a male child, from a strong Jupiter and Sun in odd signs", (k) => hit(k, (["Ju", "Su"] as Graha[]).every((g) => k.odd(g) && k.able(g)), ["Ju", "Su"])],
  ["8.15", "a female child, from a strong Venus, Moon and Mars in even signs", (k) => hit(k, (["Ve", "Mo", "Ma"] as Graha[]).every((g) => !k.odd(g) && !k.unable(g)), ["Ve", "Mo", "Ma"])],
  ["8.16", "twin boys", (k) => hit(k, (["Su", "Ju"] as Graha[]).every((g) => [2, 8].includes(k.sign(g)) && k.touch("Me", g)), ["Su", "Ju", "Me"])],
  ["8.16", "twin girls", (k) => hit(k, (["Ve", "Mo", "Ma"] as Graha[]).every((g) => [5, 11].includes(k.sign(g)) && k.touch("Me", g)), ["Ve", "Mo", "Ma", "Me"])],
  ["8.17", "a male child, from Saturn in an odd house other than the first", (k) => hit(k, [3, 5, 7, 9, 11].includes(k.h("Sa")), ["Sa"])],
];
for (const [at, who, when] of SEX) add(at, "self", "mixed birth", `${AT}${who}.`, when);
const NEUTER: [string, string, (k: Kit) => Hit][] = [
  ["8.18", "Sun and Moon face each other from odd signs", (k) => hit(k, k.odd("Su") && k.h("Mo", "Su") === 7, ["Su", "Mo"])],
  ["8.18", "strong Mercury and Saturn look at each other from odd signs", (k) => hit(k, k.odd("Me") && k.odd("Sa") && k.sees("Me", "Sa") && k.sees("Sa", "Me"), ["Me", "Sa"])],
  ["8.19", "Mars looks at the Sun in an even sign", (k) => hit(k, !k.odd("Su") && k.sees("Ma", "Su"), ["Ma", "Su"])],
  ["8.19", "Mars looks at the Moon rising in an odd sign", (k) => hit(k, oddAs(k) && k.h("Mo") === 1 && k.sees("Ma", "Mo"), ["Ma", "Mo"])],
  ["8.20", "Mars looks at Mercury in an odd sign and the Moon in an even one", (k) => hit(k, k.odd("Me") && !k.odd("Mo") && k.sees("Ma", "Me") && k.sees("Ma", "Mo"), ["Ma", "Me", "Mo"])],
  ["8.20", "ascendant, Moon and Mercury hold odd signs and odd navamsas, seen by Venus and Saturn", (k) => hit(k, (["As", "Mo", "Me"] as X[]).every((x) => k.odd(x) && k.nav(x) % 2 === 0) && (["Ve", "Sa"] as Graha[]).every((g) => (["As", "Mo", "Me"] as X[]).some((x) => k.sees(g, x))), ["Mo", "Me", "Ve", "Sa"], rising(k))],
];
for (const [at, why, when] of NEUTER) add(at, "self health", "hard birth", `${AT}the child is neither man nor woman, for ${why}.`, when);
add("8.21", "siblings", "mixed birth", AT + "twins, a boy and a girl: ascendant and Moon in even signs, seen by a strong planet.", (k) => { const g = SEVEN.filter((x) => k.able(x) && x !== "Mo" && k.sees(x, "As") && k.sees(x, "Mo")); return hit(k, !oddAs(k) && !k.odd("Mo") && g.length, ["Mo", ...g], rising(k)); });
add("8.22", "siblings", "mixed birth", AT + "twins, a boy and a girl: Moon and Venus in even signs; Jupiter, Mars, Mercury and the ascendant in odd ones.", (k) => hit(k, !k.odd("Mo") && !k.odd("Ve") && oddAs(k) && (["Ju", "Ma", "Me"] as Graha[]).every((g) => k.odd(g)), ["Mo", "Ve", "Ju", "Ma", "Me"], rising(k)));
add("8.22", "siblings", "mixed birth", AT + "twins, a boy and a girl: Jupiter, Mars and Mercury strong in dual signs.", (k) => hit(k, (["Ju", "Ma", "Me"] as Graha[]).every((g) => k.mode(g) === 2 && !k.unable(g)), ["Ju", "Ma", "Me"]));
/** Mercury in one navamsa looks at the ascendant and at two or more planets, all of them in the given navamsas. */
const triplet = (own: number, others: number[]) => (k: Kit) => { const g = but(SEVEN, "Me").filter((x) => others.includes(k.nav(x)) && k.touch("Me", x)); return hit(k, k.nav("Me") === own && others.includes(k.nav("As")) && k.sees("Me", "As") && g.length >= 1, ["Me", ...g], `the ascendant in the navamsa of ${k.signName(k.nav("As"))}`, `Mercury in the navamsa of ${k.signName(own)}`); };
add("8.23", "siblings", "mixed birth", AT + "three children, two boys and a girl.", triplet(2, DUAL));
add("8.24", "siblings", "mixed birth", AT + "three children, two girls and a boy.", triplet(5, DUAL));
add("8.25", "siblings", "mixed birth", AT + "three boys.", triplet(2, [2, 8]));
add("8.26", "siblings", "mixed birth", AT + "three girls.", triplet(5, [5, 11]));
// 8.27 and 8.28: who stands for the parents, and where they fare well
const KIN: [Graha, boolean, boolean, Topic, string][] = [["Su", true, true, "father", "father"], ["Sa", false, true, "father", "father"], ["Ve", true, false, "mother", "mother"], ["Mo", false, false, "mother", "mother"],
  ["Sa", true, true, "family", "father's brother"], ["Su", false, true, "family", "father's brother"], ["Mo", true, false, "family", "mother's sister"], ["Ve", false, false, "family", "mother's sister"]];
for (const [g, day, odd, t, who] of KIN) add("8.28", t, "good", `Good for the ${who}: the planet that stands for that person in a birth by ${day ? "day" : "night"} holds an ${odd ? "odd" : "even"} house.`, (k) => hit(k, k.day === day && (k.h(g) % 2 === 1) === odd, [g], `born by ${day ? "day" : "night"}`), { kind: "house" });
add("8.33", "children longevity", "hard death", AT + "the child is lost: Mars and Saturn rise together.", (k) => hit(k, k.h("Ma") === 1 && k.h("Sa") === 1, ["Ma", "Sa"]));
add("8.33", "children longevity", "hard death", AT + "the child is lost: the Moon is in a sign of Mars or Saturn and seen by them.", (k) => hit(k, ["Ma", "Sa"].includes(k.host("Mo")) && k.sees("Ma", "Mo") && k.sees("Sa", "Mo"), ["Mo", "Ma", "Sa"]));
add("8.34", "mother children", "good birth", AT + "the child in the womb is well.", (k) => hit(k, fair(k).every((g) => [1, 2, 4, 5, 7, 9, 10].includes(k.h(g)) || k.joined(g, "Mo")) && every(k, ["Ma", "Sa"], [3, 11]) && (k.touch("Su", "As") || k.touch("Su", "Mo")), [...fair(k), "Ma", "Sa", "Su"]));
add("8.35", "mother longevity", "hard death", AT + "the mother dies with the child: the Sun or the Moon is shut between hard planets and no gentle one looks.", (k) => those(k, (g) => k.hemmed(g) && !fairOn(k, g).length, "shut in", ["Su", "Mo"]));
add("8.36", "mother longevity", "hard death", AT + "the mother dies: hard planets rise and set, unseen by gentle ones.", (k) => hit(k, filled(k, bad(k), [1, 7]) && !fairOn(k, "As").length && !fairOn(k, k.at(7)).length, some(k, bad(k), [1, 7])));
add("8.36", "mother longevity", "hard death", AT + "the mother dies: Saturn rises, seen by the thin Moon and Mars.", (k) => hit(k, k.h("Sa") === 1 && thin(k) && k.sees("Mo", "As") && k.sees("Ma", "As"), ["Sa", "Mo", "Ma"]));
add("8.37", "mother longevity", "hard death", AT + "the mother dies with the child: the Sun in the twelfth, the Moon thin, Mars in the fourth.", (k) => hit(k, k.h("Su") === 12 && thin(k) && k.h("Ma") === 4, ["Su", "Mo", "Ma"]));
add("8.37", "mother longevity", "hard death", AT + "the mother dies with the child: Venus in the fourth, shut between hard planets.", (k) => hit(k, k.h("Ve") === 4 && k.hemmed("Ve"), ["Ve"]));
add("8.38", "children longevity", "hard death", AT + "the child is lost: hard planets stand in the fourth from the Moon or from the ascendant.", (k) => hit(k, k.in(4, "Mo", bad(k)).length >= 2 || k.in(4, "As", bad(k)).length >= 2, [...k.in(4, "Mo", bad(k)), ...k.in(4, "As", bad(k))]));
add("8.38", "mother longevity", "hard death", AT + "the child dies with the mother: Mars in the seventh.", (k) => hit(k, k.h("Ma") === 7, ["Ma"]));
add("8.39", "mother longevity", "hard death", AT + "the mother dies with the child: Mars in the fourth, the Sun in the twelfth and the Moon thin, under a hard look.", (k) => hit(k, k.h("Ma") === 4 && k.h("Su") === 12 && thin(k) && badOn(k, "Mo").length, ["Ma", "Su", "Mo"]));
add("8.40", "mother longevity", "hard death", AT + "the mother dies: the Sun, the thin Moon or Mars rises and no gentle planet looks.", (k) => { const g = k.in(1, "As", thin(k) ? ["Su", "Mo", "Ma"] : ["Su", "Ma"]); return hit(k, g.length && !fairOn(k, "As").length && !k.in(1, "As", fair(k)).length, g); });
add("8.40", "mother longevity", "hard death", AT + "the mother dies: hard planets in the twelfth and second, unseen by gentle ones.", (k) => { const g = some(k, bad(k), [2, 12]); return hit(k, filled(k, bad(k), [2, 12]) && !g.some((x) => fairOn(k, x).length), g); });
add("8.41", "mother longevity", "hard death", AT + "the child dies with the mother, under the knife: the Sun in the seventh and Mars rising.", (k) => hit(k, k.h("Su") === 7 && k.h("Ma") === 1, ["Su", "Ma"]));
add("8.42", "children mother", "good birth", AT + "the child grows well: strong Mercury, Jupiter and Venus, or the Sun, look at the ascendant.", (k) => hit(k, (["Me", "Ju", "Ve", "Su"] as Graha[]).filter((g) => k.sees(g, "As") && !k.unable(g)).length >= 2, (["Me", "Ju", "Ve", "Su"] as Graha[]).filter((g) => k.sees(g, "As"))));
add("8.49", "mother", "hard birth", AT + "the birth comes after three years: a navamsa of Saturn rises with Saturn in the seventh.", (k) => hit(k, LORDS[k.nav("As")] === "Sa" && k.h("Sa") === 7, ["Sa"], `the navamsa of ${k.signName(k.nav("As"))} rises`));
add("8.49", "mother", "hard birth", AT + "the birth comes after twelve years: the navamsa of Cancer rises with the Moon in the seventh.", (k) => hit(k, k.nav("As") === 3 && k.h("Mo") === 7, ["Mo"], "the navamsa of Cancer rises"));
const BODY: [string, string, (k: Kit) => Hit][] = [
  ["8.53", "Blind from birth.", (k) => hit(k, k.sign("As") === 4 && k.h("Su") === 1 && k.h("Mo") === 1 && k.sees("Ma", "As") && k.sees("Sa", "As"), ["Su", "Mo", "Ma", "Sa"], "Leo rising")],
  ["8.54", "A film or bubble on the eye.", (k) => hit(k, k.sign("As") === 4 && k.h("Su") === 1 && k.h("Mo") === 1 && badOn(k, "As").some((g) => g === "Ma" || g === "Sa") && fairOn(k, "As").length, ["Su", "Mo", ...k.seenBy("As")], "Leo rising, looked at by hard and gentle planets")],
  ["8.55", "The left eye is lost.", (k) => hit(k, k.h("Mo") === 12 && thin(k) && !fairOn(k, "Mo").length, ["Mo"])],
  ["8.55", "The right eye is lost.", (k) => hit(k, k.h("Su") === 12 && !fairOn(k, "Su").length, ["Su"])],
  ["8.55", "The eyes are troubled but can be helped.", (k) => hit(k, (k.h("Mo") === 12 && thin(k) && fairOn(k, "Mo").length) || (k.h("Su") === 12 && fairOn(k, "Su").length), k.in(12, "As", ["Su", "Mo"]), "a gentle planet looks")],
  ["8.56", "Dumb.", (k) => hit(k, knots(k).length >= 2 && k.sign("Mo") === 1 && k.sees("Ma", "Mo") && k.sees("Sa", "Mo") && !fairOn(k, "Mo").length, ["Mo", ...knots(k)], "hard planets at the joints of signs")],
  ["8.56", "Dumb at first, speaks late.", (k) => hit(k, knots(k).length >= 1 && k.sign("Mo") === 1 && badOn(k, "Mo").length && fairOn(k, "Mo").length, ["Mo", ...knots(k)], "a gentle planet looks at the Moon")],
  ["8.57", "Dull of mind.", (k) => hit(k, knots(k).length >= 2 && !fairOn(k, "Mo").length, ["Mo", ...knots(k)], "hard planets at the joints of signs, the Moon unseen by gentle ones")],
  ["8.57", "Born with teeth.", (k) => hit(k, LORDS[k.nav("Sa")] === "Me" && LORDS[k.nav("Ma")] === "Me", ["Sa", "Ma"], "both in navamsas of Mercury")],
  ["8.58", "Born with a doubled face, feet and hands.", (k) => hit(k, [5, 9].includes(k.h("Me")) && but(SEVEN, "Me").every((g) => !k.strong(g) && !k.befriended(g)), ["Me"], "the other planets are without strength")],
  ["8.59", "A dwarf.", (k) => hit(k, k.sign("As") === 9 && k.deg("As") >= 80 / 3 && (["Su", "Mo", "Sa"] as Graha[]).every((g) => k.sees(g, "As")), ["Su", "Mo", "Sa"], "the end of Capricorn rising")],
  ["8.59", "Hunchbacked.", (k) => hit(k, k.sign("As") === 3 && k.h("Mo") === 1 && k.sees("Ma", "As") && k.sees("Sa", "As"), ["Mo", "Ma", "Sa"], "Cancer rising")],
  ["8.60", "Lame.", (k) => hit(k, k.sign("As") === 11 && (["Ma", "Sa", "Mo"] as Graha[]).every((g) => k.sees(g, "As")), ["Ma", "Sa", "Mo"], "Pisces rising")],
  ["8.61", "Born without hands, feet or head.", (k) => hit(k, k.trikona("Ma") && k.third("Ma") === k.third("As") && (["Sa", "Su", "Mo"] as Graha[]).every((g) => k.sees(g, "Ma")), ["Ma", "Sa", "Su", "Mo"])],
];
/** Hard planets in the first or last navamsa of a sign: the joints. */
function knots(k: Kit) { return bad(k).filter((g) => g !== "Mo" && (k.deg(g) < 10 / 3 || k.deg(g) >= 80 / 3)); }
for (const [at, says, when] of BODY) add(at, "health", "hard illness", says, when);

// ======== Chapter 9: how and where the birth takes place
add("9.2", "self", "mixed", "Born head first: a sign that rises by the head is on the horizon.", (k) => hit(k, HEADFIRST.includes(k.sign("As")), [], rising(k)), { kind: "sign" });
add("9.2", "self", "mixed", "Born feet first: a sign that rises by the back is on the horizon.", (k) => hit(k, !HEADFIRST.includes(k.sign("As")) && k.sign("As") !== 11, [], rising(k)), { kind: "sign" });
add("9.2", "self", "mixed", "Born hands first: Pisces, which rises both ways, is on the horizon.", (k) => hit(k, k.sign("As") === 11, [], rising(k)), { kind: "sign" });
add("9.2", "mother", "good", "An easy birth: a gentle planet looks at the ascendant.", (k) => hit(k, fairOn(k, "As").length && !badOn(k, "As").length, fairOn(k, "As")), { kind: "look" });
add("9.2", "mother", "hard", "A painful birth: no gentle planet looks at the ascendant.", (k) => hit(k, !fairOn(k, "As").length && badOn(k, "As").length, badOn(k, "As")), { kind: "look" });
const PLACE: [string, string, (k: Kit) => Hit][] = [
  ["9.3", "Born on the road.", (k) => hit(k, k.mode("As") === 2 && k.nav("As") % 3 === 2, [], `${rising(k)}, in the navamsa of ${k.signName(k.nav("As"))}: both dual`)],
  ["9.3", "Born at home.", (k) => hit(k, k.mode("As") === 1 && k.nav("As") % 3 === 1, [], `${rising(k)}, in the navamsa of ${k.signName(k.nav("As"))}: both fixed`)],
  ["9.4", "Born in the family's own house.", (k) => hit(k, k.vargottama("As"), [], `${rising(k)}, in its own navamsa`)],
  ["9.4", "Born in the house of the father's people.", (k) => hit(k, ["Su", "Sa"].includes(k.strongest(["Su", "Sa", "Mo", "Ve"])), [k.strongest(["Su", "Sa", "Mo", "Ve"])], "the father's planet is the stronger")],
  ["9.4", "Born in the house of the mother's people.", (k) => hit(k, ["Mo", "Ve"].includes(k.strongest(["Su", "Sa", "Mo", "Ve"])), [k.strongest(["Su", "Sa", "Mo", "Ve"])], "the mother's planet is the stronger")],
  ["9.5", "Born by a wall, under a tree or on a river bank.", (k) => those(k, (g) => k.soft(g) && k.fallen(g), "fallen", SEVEN, 2)],
  ["9.5", "Born in a great forest.", (k) => { const s = [...Array(12).keys()].find((x) => k.inSign(x, but(SEVEN, "Mo")).length >= 5); return s === undefined ? null : hit(k, !k.inSign(s, SEVEN).some((g) => k.sees(g, "As") || k.sees(g, "Mo")), k.inSign(s, SEVEN), "massed in one sign, with no eye on ascendant or Moon"); }],
  ["9.6", "Born in or by water.", (k) => hit(k, WATER.includes(k.sign("As")) && (WATER.includes(k.sign("Mo")) || (full(k) && k.sees("Mo", "As"))), ["Mo"], rising(k))],
  ["9.6", "Born in or by water.", (k) => hit(k, WATER.includes(k.sign("Mo")) && [1, 4, 10].includes(k.h("Mo")), ["Mo"])],
  ["9.7", "Born in or by water.", (k) => hit(k, full(k) && k.sign("Mo") === 3 && k.in(1, "As", fair(k)).length, ["Mo", ...k.in(1, "As", fair(k))])],
  ["9.7", "Born in or by water.", (k) => hit(k, WATER.includes(k.sign("As")) && k.h("Mo") === 7 && k.in(4, "As", fair(k)).length, ["Mo", ...k.in(4, "As", fair(k))], rising(k))],
  ["9.8", "Born in a pit or low place.", (k) => hit(k, [3, 7].includes(k.sign("As")) && k.h("Sa") === 1 && k.sees("Mo", "As"), ["Sa", "Mo"], rising(k))],
  ["9.9", "Born in a pleasure garden.", (k) => hit(k, WATER.includes(k.sign("As")) && k.h("Sa") === 1 && k.sees("Me", "As"), ["Sa", "Me"], rising(k))],
  ["9.9", "Born in a temple.", (k) => hit(k, WATER.includes(k.sign("As")) && k.h("Sa") === 1 && k.sees("Su", "As"), ["Sa", "Su"], rising(k))],
  ["9.9", "Born on barren salt ground.", (k) => hit(k, WATER.includes(k.sign("As")) && k.h("Sa") === 1 && k.sees("Mo", "As"), ["Sa", "Mo"], rising(k))],
  ["9.10", "Born on a hill, in a forest or in a stronghold.", (k) => hit(k, [0, 1, 4].includes(k.sign("As")) || (k.sign("As") === 9 && k.deg("As") < 15) || (k.sign("As") === 8 && k.deg("As") >= 15), [], `${rising(k)}, a sign of the wild`)],
  ["9.10", "Born at a burning ground.", (k) => hit(k, HUMAN.includes(k.sign("As")) && k.sees("Ma", "As"), ["Ma"], rising(k))],
  ["9.10", "Born in a house of craftsmen.", (k) => hit(k, HUMAN.includes(k.sign("As")) && k.sees("Me", "As"), ["Me"], rising(k))],
  ["9.11", "Born in a cowpen, a king's house or a temple.", (k) => hit(k, HUMAN.includes(k.sign("As")) && k.sees("Su", "As"), ["Su"], rising(k))],
  ["9.11", "Born in a lovely place.", (k) => hit(k, HUMAN.includes(k.sign("As")) && (k.sees("Ve", "As") || k.sees("Mo", "As")), (["Ve", "Mo"] as Graha[]).filter((g) => k.sees(g, "As")), rising(k))],
  ["9.11", "Born where a Brahmin tends the sacred fire.", (k) => hit(k, HUMAN.includes(k.sign("As")) && k.sees("Ju", "As"), ["Ju"], rising(k))],
  ["9.12", "Born in a house of two, three or four storeys.", (k) => hit(k, k.h("Ju") === 10 && k.exalted("Ju"), ["Ju"])],
  ["9.12", "Born in a veranda or open hall.", (k) => { const g = some(k, fair(k), [4, 10]).filter((x) => LORDS[k.sign(x)] === "Sa" || LORDS[k.nav(x)] === "Sa"); return hit(k, g.length, g, "in a sign or navamsa of Saturn"); }],
  ["9.21", "Born lying on the ground.", (k) => hit(k, k.fallen("Mo"), ["Mo"])],
  ["9.26", "Born with many lamps alight.", (k) => hit(k, k.able("Su") && k.sees("Ma", "Su"), ["Su", "Ma"])],
  ["9.26", "Born by the light of burning grass.", (k) => hit(k, but(SEVEN, "Su").filter((g) => k.unable(g)).length >= 4 && !k.able("Su"), but(SEVEN, "Su").filter((g) => k.unable(g)), "without strength")],
  ["9.27", "Born in the dark.", (k) => hit(k, k.touch("Sa", "Mo") && (LORDS[k.nav("Mo")] === "Sa" || WATER.includes(k.nav("Mo")) || k.h("Mo") === 4), ["Mo", "Sa"], `the Moon in the navamsa of ${k.signName(k.nav("Mo"))}`)],
];
for (const [at, says, when] of PLACE) add(at, "home self", "mixed", says, when);
const HOUSE: [Graha, string][] = [["Ve", "painted and new"], ["Ju", "firmly built"], ["Ma", "burnt"], ["Su", "full of timber"], ["Mo", "new"], ["Me", "the work of many craftsmen"], ["Sa", "old and worn"]];
for (const [g, how] of HOUSE) add("9.15", "home", "mixed", `The house of birth is ${how}.`, strongestIs(g));
add("9.28", "father", "mixed", "Born while the father is away: the Moon does not look at the ascendant.", (k) => hit(k, k.h("Mo") !== 1 && !k.sees("Mo", "As"), ["Mo"]), { kind: "look" });
add("9.28", "father travel", "mixed", "Born while the father is in another country: the Sun has left the tenth, in a movable sign.", (k) => hit(k, [8, 9, 11, 12].includes(k.h("Su")) && k.mode("Su") === 0 && !k.sees("Mo", "As"), ["Su", "Mo"]));
const sire = (k: Kit): Graha => (k.day ? "Su" : "Sa");
add("9.29", "father", "mixed", "The father is elsewhere at the birth: Mars looks at his planet, the Sun by day or Saturn by night.", (k) => hit(k, k.sees("Ma", sire(k)), ["Ma", sire(k)], `born by ${k.day ? "day" : "night"}`), { kind: "look" });
add("9.29", "father travel", "hard death", "The father is dead in a far country: his planet, the Sun by day or Saturn by night, is in a movable sign, joined with Mars or seen by it.", (k) => hit(k, k.mode(sire(k)) === 0 && k.touch("Ma", sire(k)), ["Ma", sire(k)], `born by ${k.day ? "day" : "night"}`));
const WHERE = ["in another country", "in his own country", "on the road"];
for (const m of [0, 1, 2]) add("9.30", "father", "hard loss", `The father is in bonds ${WHERE[m]}: hard planets stand fifth, ninth or seventh from the Sun under hard eyes.`, (k) => { const g = some(k, but(bad(k), "Su"), [5, 7, 9], "Su").filter((x) => badOn(k, x).length); return hit(k, k.mode("Su") === m && g.length >= 1, ["Su", ...g]); });
add("9.31", "self family", "hard", "A birth without joy: hard planets stand in the seventh, fifth and ninth.", (k) => hit(k, filled(k, bad(k), [5, 7]) || filled(k, bad(k), [7, 9]) || filled(k, bad(k), [5, 9]), some(k, bad(k), [5, 7, 9])));
add("9.31", "wealth fortune", "good", "Great wealth at the birth: gentle planets stand in the tenth and fourth.", (k) => hit(k, filled(k, fair(k), [4, 10]), some(k, fair(k), [4, 10])));
const OTHER: [string, string, (k: Kit) => Hit][] = [
  ["9.32", "Jupiter looks at neither the Moon nor the ascendant, and the Sun stands with the Moon", (k) => hit(k, !k.touch("Ju", "Mo") && !k.touch("Ju", "As") && k.joined("Su", "Mo"), ["Ju", "Mo", "Su"])],
  ["9.32", "the Moon is with the Sun and a hard planet, unseen by Jupiter", (k) => hit(k, k.joined("Su", "Mo") && !k.sees("Ju", "Mo") && (k.joined("Mo", "Ma") || k.joined("Mo", "Sa")), ["Su", "Mo", ...k.with("Mo", ["Ma", "Sa"])])],
  ["9.33", "Jupiter, Moon and Sun are fallen and Saturn rises", (k) => hit(k, (["Ju", "Mo", "Su"] as Graha[]).filter((g) => k.fallen(g)).length >= 2 && k.h("Sa") === 1, [...(["Ju", "Mo", "Su"] as Graha[]).filter((g) => k.fallen(g)), "Sa"])],
  ["9.33", "ascendant, Moon and Venus are all unseen by gentle planets", (k) => hit(k, !fairOn(k, "As").length && !fairOn(k, "Mo").length && !fairOn(k, "Ve").length && !k.in(1, "As", fair(k)).length, ["Mo", "Ve"])],
];
for (const [at, why, when] of OTHER) add(at, "father", "hard birth", `Born of a man other than the mother's husband: ${why}.`, when);
const MOTHER: [string, string, string, (k: Kit) => Hit][] = [
  ["9.34", "hard", "The mother suffers.", (k) => { const g = some(k, bad(k), [4, 7]), w = k.with("Mo", bad(k)); return hit(k, filled(k, bad(k), [4, 7]) || w.length >= 2, [...g, ...w]); }],
  ["9.34", "hard death", "The mother dies: hard planets stand seventh from the Moon and Mars looks at them.", (k) => { const g = k.in(7, "Mo", bad(k)); return hit(k, g.some((x) => k.sees("Ma", x)) || (g.includes("Ma") && g.length >= 2), ["Mo", ...g, "Ma"]); }],
  ["9.35", "hard death", "The mother dies: the Sun is tenth from the Moon with a hard planet.", (k) => hit(k, k.h("Su", "Mo") === 10 && k.with("Su", bad(k)).length, ["Su", "Mo", ...k.with("Su", bad(k))])],
  ["9.35", "hard death", "The mother dies: the Sun is fifth or ninth from Venus, with Saturn or seen by it.", (k) => hit(k, [5, 9].includes(k.h("Su", "Ve")) && k.touch("Sa", "Su"), ["Su", "Ve", "Sa"])],
  ["9.36", "hard death", "The mother dies: born by night, with Saturn fifth or ninth from the Moon under a hard look.", (k) => hit(k, !k.day && [5, 9].includes(k.h("Sa", "Mo")) && badOn(k, "Sa").length, ["Sa", "Mo"], "born by night")],
  ["9.36", "hard death", "The mother dies: born by day, with Mars fifth or ninth from Venus under a hard look.", (k) => hit(k, k.day && [5, 9].includes(k.h("Ma", "Ve")) && badOn(k, "Ma").length, ["Ma", "Ve"], "born by day")],
  ["9.37", "hard loss", "Parted from the mother: Mars and Saturn stand in a trine and the Moon is in the seventh.", (k) => hit(k, k.h("Mo") === 7 && every(k, ["Ma", "Sa"], TRIKONA) && !k.sees("Ju", "Mo"), ["Ma", "Sa", "Mo"])],
  ["9.37", "mixed", "Parted from the mother, yet happy and long-lived, for Jupiter looks on.", (k) => hit(k, k.h("Mo") === 7 && every(k, ["Ma", "Sa"], TRIKONA) && k.sees("Ju", "Mo"), ["Ma", "Sa", "Mo", "Ju"])],
  ["9.38", "hard death", "Left by the mother, the child dies: the Moon rises under a hard look with Mars in the seventh.", (k) => hit(k, k.h("Mo") === 1 && k.h("Ma") === 7 && badOn(k, "Mo").length >= 1, ["Mo", "Ma", ...badOn(k, "Mo")])],
  ["9.38", "hard death", "Left by the mother, the child dies: Mars and Saturn are both eleventh from the ascendant.", (k) => hit(k, every(k, ["Ma", "Sa"], [11]), ["Ma", "Sa"])],
  ["9.39", "mixed loss", "Left by the mother, the child is taken up by people like the gentle planet that looks on.", (k) => hit(k, ((k.h("Mo") === 1 && k.h("Ma") === 7) || every(k, ["Ma", "Sa"], [11])) && fairOn(k, "As").length + fairOn(k, k.at(11)).length, ["Ma", ...fairOn(k, "As"), ...fairOn(k, k.at(11))])],
  ["9.40", "hard loss", "Left by the mother: Saturn and Mars stand in one navamsa.", (k) => hit(k, k.nav("Ma") === k.nav("Sa") && k.joined("Ma", "Sa"), ["Ma", "Sa"], `both in the navamsa of ${k.signName(k.nav("Ma"))}`)],
  ["9.40", "hard loss", "Left by the mother: Mars in the seventh is seen by Saturn.", (k) => hit(k, k.h("Ma") === 7 && k.sees("Sa", "Ma"), ["Ma", "Sa"])],
  ["9.49", "hard death", "The mother dies: the thin Moon stands with hard planets.", (k) => hit(k, thin(k) && k.with("Mo", bad(k)).length && !fairOn(k, "Mo").length && !k.with("Mo", fair(k)).length, ["Mo", ...k.with("Mo", bad(k))])],
  ["9.49", "hard illness", "The mother falls sick: hard planets stand with the thin Moon and gentle and hard ones both look.", (k) => hit(k, thin(k) && k.with("Mo", bad(k)).length && fairOn(k, "Mo").length && badOn(k, "Mo").length, ["Mo", ...k.with("Mo", bad(k))])],
  ["9.50", "good", "Exceedingly good for the mother: the Moon is exalted or in its own sign with Jupiter and Venus, or stands in the fifth, and Mercury looks.", (k) => hit(k, (k.exalted("Mo") || k.own("Mo") || k.h("Mo") === 5) && (k.with("Mo", ["Ju", "Ve"]).length || k.sees("Me", "Mo")) && !k.with("Mo", ["Ma", "Sa"]).length, ["Mo", ...k.with("Mo", ["Ju", "Ve"])])],
];
for (const [at, tone, says, when] of MOTHER) add(at, "mother", tone, says, when);
add("9.49", "father", "hard death", "The father dies: the Sun stands with hard planets, unseen by gentle ones.", (k) => hit(k, k.with("Su", bad(k)).filter((g) => g !== "Me").length && !k.with("Su", fair(k)).length && !fairOn(k, "Su").length, ["Su", ...k.with("Su", bad(k))]));
add("9.49", "father", "hard illness", "The father falls sick: hard planets stand with the Sun and gentle and hard ones both look.", (k) => hit(k, k.with("Su", bad(k)).filter((g) => g !== "Me").length && fairOn(k, "Su").length && badOn(k, "Su").length, ["Su", ...k.with("Su", bad(k))]));
add("9.50", "father", "good", "Exceedingly good for the father: the Sun is exalted or in its own sign, or in the fifth, with Jupiter or Venus.", (k) => hit(k, (k.exalted("Su") || k.own("Su") || k.h("Su") === 5) && k.with("Su", ["Ju", "Ve"]).length && !k.with("Su", ["Ma", "Sa"]).length, ["Su", ...k.with("Su", ["Ju", "Ve"])]));
add("9.41", "self father", "mixed", "Takes after the father: the Sun is stronger than the Moon.", (k) => hit(k, k.strongest(["Su", "Mo"]) === "Su", ["Su", "Mo"]));
add("9.41", "self mother", "mixed", "Takes after the mother: the Moon is stronger than the Sun.", (k) => hit(k, k.strongest(["Mo", "Su"]) === "Mo", ["Mo", "Su"]));
add("9.42", "self", "mixed", "Born with the cord wound about the body: Mars or Saturn rises in Leo, Aries or Taurus.", (k) => hit(k, [4, 0, 1].includes(k.sign("As")) && k.in(1, "As", ["Ma", "Sa"]).length, k.in(1, "As", ["Ma", "Sa"]), rising(k)));
add("9.43", "self", "mixed", "Born wrapped in the cord as if by a snake: a third ruled by Mars or Saturn rises with a hard planet or the Moon, gentle ones second and eleventh.", (k) => hit(k, ["Ma", "Sa"].includes(LORDS[third(k, "As")]) && [...k.in(1, "As", bad(k)), ...k.in(1, "As", ["Mo"])].length && some(k, fair(k), [2, 11]).length, [...k.in(1, "As", [...bad(k), "Mo"]), ...some(k, fair(k), [2, 11])], rising(k)));
add("9.44", "siblings self", "mixed", "Twins born in one caul: the Sun is in a four-footed sign and the strong planets are in dual signs.", (k) => hit(k, BEAST.includes(k.sign("Su")) && but(SEVEN, "Su", "Me").filter((g) => k.mode(g) === 2).length >= 4, SEVEN.filter((g) => g === "Su" || k.mode(g) === 2)));
LOOK.forEach(([g, says]) => add("9.45", "self", "mixed", says, (k) => hit(k, LORDS[k.nav("As")] === g, [g], `the navamsa of ${k.signName(k.nav("As"))} rises, ruled by ${k.name(g)}`), { kind: "division" }));
const TEMPER: [Graha, string, string][] = [["Ma", "hard", "dark and passionate, fierce, daring, quick"], ["Sa", "hard", "dark, slow, grave, hard and given to grief"], ["Ju", "good", "full of goodness, steady, kind, devoted to right conduct"], ["Me", "mixed", "restless and clever, cheerful, one who takes on the manner of those around"], ["Ve", "good", "pleasure-loving, charming, playful and warm"]];
for (const [g, tone, how] of TEMPER) add("9.47", "character", tone, `By nature ${how}: the Sun stands in a trimshamsa of ${({ Ma: "Mars", Sa: "Saturn", Ju: "Jupiter", Me: "Mercury", Ve: "Venus" } as Record<string, string>)[g]}.`, (k) => hit(k, LORDS[k.varga(30, "Su")] === g, ["Su"], `the Sun's trimshamsa is ruled by ${k.name(g)}`), { kind: "division" });

// ======== Chapter 10: dangers to life in childhood, and harm to parents, eyes and ears
const D = "hard death";
const trio = (k: Kit) => (["Su", "Ma", "Sa"] as Graha[]);
const noFair = (k: Kit, g: Graha) => !fairOn(k, g).length && !k.with(g, fair(k)).length;
/** Number of the sign, 1 for Aries, by which the book counts out the time. */
const signNo = (k: Kit, g: Graha) => `its sign, ${k.signName(k.sign(g))}, is number ${k.sign(g) + 1}`;
const thirdLord = (k: Kit) => LORDS[third(k, "As")], ninthLord = (k: Kit) => LORDS[k.nav("As")];
/** Thirds of signs drawn as a fetter, serpent, bird or noose (pictures in Brihat Jataka 27): sign * 3 + third - 1. */
const DIRE = [9 * 3, 3 * 3 + 1, 3 * 3 + 2, 7 * 3, 7 * 3 + 1, 11 * 3 + 2, 4 * 3, 6 * 3 + 1, 10 * 3, 2 * 3 + 1];
const eclipse = (k: Kit, g: "Su" | "Mo") => { const node = Math.min(k.gap(g, "Ra"), k.gap(g, "Ke")); return g === "Mo" ? k.light > 0.99 && node < 12 : k.gap("Su", "Mo") < 12 && node < 18; };
const twilight = (k: Kit) => { const a = mod(k.lon("As") - k.lon("Su"), 360); return a < 12 || a > 348 || Math.abs(a - 180) < 12; };
const early: [string, string, (k: Kit) => Hit][] = [
  ["10.4", "Dies within three years.", (k) => hit(k, k.h("Ju") === 8 && k.host("Ju") === "Ma" && (["Su", "Mo", "Ma", "Sa"] as Graha[]).every((g) => k.sees(g, "Ju")) && !k.sees("Ve", "Ju"), ["Ju", "Su", "Mo", "Ma", "Sa"])],
  ["10.5", "Lives two years.", (k) => hit(k, k.retro("Sa") && k.host("Sa") === "Ma" && [1, 4, 6, 7, 8, 10].includes(k.h("Mo")) && k.sees("Ma", "Sa"), ["Sa", "Mo", "Ma"], "Saturn turning back")],
  ["10.6", "Dies within nine years.", (k) => hit(k, k.joined("Sa", "Su", "Mo"), ["Sa", "Su", "Mo"])],
  ["10.7", "Dies within a month, whoever guards the child.", (k) => hit(k, every(k, trio(k), [8]) && ["Ma", "Ve"].includes(k.lord(8)), trio(k))],
  ["10.8", "Dies within a year, even one who has drunk nectar.", (k) => { const g = k.in(8, "As", bad(k)); return hit(k, g.length === 1 && k.lord(8) === "Ve" && badOn(k, g[0]).length, [...g, ...(g[0] ? badOn(k, g[0]) : [])]); }],
  ["10.9", "Dies within six years.", (k) => hit(k, [3, 4].includes(k.sign("Ve")) && k.dusthana("Ve") && k.sees("Ju", "Ve") && (thin(k) || k.sees("Mo", "Ve")), ["Ve", "Ju"])],
  ["10.10", "Dies in the fourth year.", (k) => hit(k, k.sign("Me") === 3 && [6, 8].includes(k.h("Me")) && k.sees("Mo", "Me"), ["Me", "Mo"])],
  ["10.12", "Dies within two months: born under the star in which Ketu has risen.", (k) => hit(k, k.star("Ke") === k.star("Mo"), ["Ke", "Mo"], "both in one star")],
  ["10.13", "Dies at once.", (k) => hit(k, k.h("Su") === 10 && ["Ma", "Sa"].includes(k.host("Su")) && badOn(k, "Su").length >= 2, ["Su", ...badOn(k, "Su")])],
  ["10.14", "Dies within seven years: the third of the sign that rises is one drawn as a fetter, serpent, bird or noose, with a hard planet in it.", (k) => hit(k, DIRE.includes(k.sign("As") * 3 + k.third("As") - 1) && k.in(1, "As", bad(k)).length && !k.sees(thirdLord(k), "As"), k.in(1, "As", bad(k)), `${rising(k)}, third ${k.third("As")}`)],
  ["10.15", "Dies within ten years, or sixteen as some teachers say.", (k) => hit(k, k.kendra("Ra") && badOn(k, "Ra").length, ["Ra", ...badOn(k, "Ra")])],
  ["10.16", "Born at sunrise, gives up life at once.", (k) => hit(k, k.gap("Su", "Su") === 0 && Math.abs(mod(k.lon("As") - k.lon("Su") + 180, 360) - 180) < 8 && every(k, but(bad(k), "Me"), [1, 4, 5, 7, 9, 10]) && fair(k).every((g) => k.dusthana(g)), SEVEN, "the Sun on the horizon")],
  ["10.17", "Dies after some few years.", (k) => { const g = [ninthLord(k), k.host("Mo"), k.lord(1)]; return hit(k, g.every((x) => k.combust(x)), g, "all lost in the Sun's light"); }],
  ["10.18", "Dies in the year counted by the sign that holds the ascendant's lord.", (k) => hit(k, k.h(k.lord(1)) === 6, [k.lord(1)], signNo(k, k.lord(1)))],
  ["10.18", "Dies in the month counted by the sign that holds the lord of the rising third.", (k) => hit(k, k.h(thirdLord(k)) === 6, [thirdLord(k)], signNo(k, thirdLord(k)))],
  ["10.18", "Dies on the day counted by the sign that holds the lord of the rising navamsa.", (k) => hit(k, k.h(ninthLord(k)) === 6, [ninthLord(k)], signNo(k, ninthLord(k)))],
  ["10.19", "Dies in sixteen days.", (k) => hit(k, k.h("Sa") === 1 && badOn(k, "Sa").length, ["Sa", ...badOn(k, "Sa")])],
  ["10.19", "Dies in a month.", (k) => hit(k, k.h("Sa") === 1 && k.with("Sa", bad(k)).length, ["Sa", ...k.with("Sa", bad(k))])],
  ["10.19", "Dies in a year.", (k) => hit(k, k.h("Sa") === 1 && !badOn(k, "Sa").length && !k.with("Sa", bad(k)).length, ["Sa"])],
  ["10.20", "Goes to heaven.", (k) => hit(k, thin(k) && k.h("Mo") === 1 && badOn(k, "Mo").length && ![0, 1, 3].includes(k.sign("Mo")), ["Mo", ...badOn(k, "Mo")])],
  ["10.21", "Dies within a year.", (k) => hit(k, [6, 8].includes(k.h("Mo")) && !badOn(k, "Mo").length && !fairOn(k, "Mo").length, ["Mo"])],
  ["10.21", "Dies at once.", (k) => hit(k, [6, 8].includes(k.h("Mo")) && badOn(k, "Mo").length && !fairOn(k, "Mo").length, ["Mo", ...badOn(k, "Mo")])],
  ["10.21", "Dies in the eighth year.", (k) => hit(k, [6, 8].includes(k.h("Mo")) && !badOn(k, "Mo").length && fairOn(k, "Mo").length, ["Mo", ...fairOn(k, "Mo")])],
  ["10.22", "Dies in the fourth year.", (k) => hit(k, [6, 8].includes(k.h("Mo")) && badOn(k, "Mo").length && fairOn(k, "Mo").length, ["Mo", ...k.seenBy("Mo")])],
  ["10.23", "Dies within a month.", (k) => { const g = some(k, fair(k), [6, 8]).filter((x) => badOn(k, x).some((y) => k.retro(y)) && !fairOn(k, x).length); return hit(k, g.length && !fair(k).some((x) => ![6, 8].includes(k.h(x)) && g.some((y) => k.joined(x, y))), [...g, ...g.flatMap((x) => badOn(k, x).filter((y) => k.retro(y)))]); }],
  ["10.24", "Dies in the sixth or eighth month.", (k) => { const g = filled(k, bad(k), [2, 12]) ? some(k, bad(k), [2, 12]) : filled(k, bad(k), [6, 8]) ? some(k, bad(k), [6, 8]) : []; return hit(k, g.length && g.every((x) => noFair(k, x)), g); }],
  ["10.25", "Dies in the year counted by the sign that holds them.", (k) => { const g = [k.lord(1), k.host("Mo")]; return hit(k, g.every((x) => k.dusthana(x) && k.combust(x)), g, ...g.map((x) => signNo(k, x))); }],
  ["10.26", "Dies within a month.", (k) => those(k, (g) => k.h(g) === 7 && !fairOn(k, g).length && (beaten(k, g) || (k.with(g, bad(k)).some((x) => x !== "Su" && k.gap(x, g) < 5))), "beaten by a hard planet", [...new Set([k.lord(1), k.host("Mo"), "Mo" as Graha])])],
  ["10.27", "Dies in the ninth year.", (k) => hit(k, k.joined("Mo", "Ma", "Su") && [2, 5].includes(k.sign("Mo")) && !fairOn(k, "Mo").length, ["Mo", "Ma", "Su"], "in a sign of the Moon's own son, Mercury")],
  ["10.28", "Dies in the fourth month.", (k) => hit(k, k.h(k.lord(1)) === 8 && but(trio(k), k.lord(1)).every((g) => k.sees(g, k.lord(1))), [k.lord(1), ...badOn(k, k.lord(1))])],
  ["10.29", "Dies in the year counted by the sign that holds the Sun.", (k) => hit(k, k.sign("Mo") === 4 && k.h("Su") === 8 && k.joined("Su", "Sa") && k.touch("Ve", "Su"), ["Mo", "Su", "Sa", "Ve"], signNo(k, "Su"))],
  ["10.30", "Is parted from life.", (k) => hit(k, [1, 6, 8, 12].includes(k.h("Mo")) && k.with("Mo", bad(k)).length && !fairOn(k, "Mo").length && !some(k, but(fair(k), "Mo"), KENDRA).length, ["Mo", ...k.with("Mo", bad(k))], "no gentle planet in an angle")],
  ["10.31", "Life is already spent, as if struck by the fist of the thunderbolt.", (k) => hit(k, k.sign("As") === 7 && every(k, bad(k), [10, 11, 12, 1, 2, 3]) && every(k, fair(k), [4, 5, 6, 7, 8, 9]), SEVEN, "Scorpio rising")],
  ["10.32", "Disaster comes without fail.", (k) => hit(k, thin(k) && k.h("Mo") === 1 && (some(k, but(bad(k), "Mo"), [4, 7, 10]).length >= 2 || some(k, but(bad(k), "Mo"), [8]).length >= 1), ["Mo", ...some(k, but(bad(k), "Mo"), [4, 7, 8, 10])])],
  ["10.33", "Dies: born at twilight in the Moon's hora, with hard planets at the ends of signs.", (k) => { const g = bad(k).filter((x) => k.deg(x) >= 80 / 3); return hit(k, twilight(k) && k.hora("As") === "Mo" && g.length >= 2, g, "born at twilight"); }],
  ["10.33", "Dies: the Moon and the hard planets each hold an angle.", (k) => hit(k, filled(k, ["Mo", "Su", "Ma", "Sa"], KENDRA), ["Mo", "Su", "Ma", "Sa"])],
  ["10.34", "Dies, though gods stand guard.", (k) => hit(k, [4, 7, 8].includes(k.h("Mo")) && k.hemmed("Mo"), ["Mo"], "shut between hard planets")],
  ["10.35", "Dies without doubt.", (k) => hit(k, [1, 7, 8].includes(k.h("Mo")) && k.hemmed("Mo") && !fairOn(k, "Mo").some((g) => k.able(g)), ["Mo"], "shut between hard planets")],
  ["10.38", "Dies at once.", (k) => { const g = some(k, but(bad(k), "Mo"), [4, 7, 8, 10]); return hit(k, thin(k) && k.h("Mo") === 1 && g.length >= 2 && !fairOn(k, "Mo").length, ["Mo", ...g]); }],
  ["10.39", "Dies before long.", (k) => hit(k, (k.h("Su") === 7 && some(k, ["Ma", "Sa"], [1]).length) || (k.h("Su") === 1 && some(k, ["Ma", "Sa"], [7]).length), ["Su", ...some(k, ["Ma", "Sa"], [1, 7])])],
  ["10.39", "Dies before long.", (k) => hit(k, k.with("Mo", ["Ma", "Sa"]).length && badOn(k, "Mo").length && !fairOn(k, "Mo").length, ["Mo", ...k.with("Mo", ["Ma", "Sa"]), ...badOn(k, "Mo")])],
  ["10.40", "Dies at once.", (k) => hit(k, thin(k) && k.h("Mo") === 12 && every(k, ["Ma", "Sa"], [1, 7, 8]) && !some(k, fair(k), KENDRA).length, ["Mo", "Ma", "Sa"], "no gentle planet in an angle")],
  ["10.41", "Dies at once.", (k) => hit(k, every(k, ["Mo", "Su", "Sa", "Ma"], [1, 8, 9, 12]) && !(["Mo", "Su", "Sa", "Ma"] as Graha[]).some((g) => k.sees("Ju", g)), ["Mo", "Su", "Sa", "Ma"])],
  ["10.42", "Dies at once.", (k) => { const a = k.in(1, "As", ["Mo", "Su"]), g = some(k, ["Su", "Ma", "Sa"], [5, 8, 9]); return hit(k, a.length && g.length >= 2 && a.every((x) => noFair(k, x)) && g.every((x) => noFair(k, x)), [...a, ...g]); }],
  ["10.43", "Dies within nine years, even under Jupiter's eye.", (k) => hit(k, k.joined("Ve", "Su", "Sa"), ["Ve", "Su", "Sa"])],
  ["10.83", "Is born dead.", (k) => hit(k, k.kendra("Ma") && !k.kendra("Ju"), ["Ma", "Ju"])],
  ["10.84", "Dies as soon as born.", (k) => hit(k, k.h("Su") === 1 && !k.kendra("Ju") && k.in(8, "As", bad(k)).length, ["Su", "Ju", ...k.in(8, "As", bad(k))])],
  ["10.85", "Dies as soon as born.", (k) => hit(k, k.kendra("Mo") && !k.kendra("Ju") && k.in(8, "As", bad(k)).length, ["Mo", "Ju", ...k.in(8, "As", bad(k))])],
  ["10.86", "Loses life at once: a hard planet stands in the third of the seventh that faces the rising one.", (k) => { const g = k.in(7, "As", bad(k)).filter((x) => k.third(x) === k.third("As")); return hit(k, k.h("Mo") === 1 && g.length, ["Mo", ...g]); }],
  ["10.87", "Lives a month, or seven nights: many planets meet in the eighth.", (k) => hit(k, k.in(8, "As", SEVEN).length >= 4, k.in(8, "As", SEVEN))],
  ["10.88", "Is born dead.", (k) => hit(k, k.h("Sa") === 1 && k.h("Ma") === 8 && !k.kendra("Ju"), ["Sa", "Ma", "Ju"])],
  ["10.90", "Dies: Mars stands in the rising third and hard planets hold both trines.", (k) => hit(k, k.h("Ma") === 1 && k.third("Ma") === k.third("As") && filled(k, bad(k), [5, 9]), ["Ma", ...some(k, bad(k), [5, 9])])],
  ["10.91", "Dies when Mars comes round again to the ascendant.", (k) => hit(k, k.h("Ma") === 1 && k.kendra("Ve"), ["Ma", "Ve"])],
  ["10.92", "Loses life at once.", (k) => hit(k, [5, 9].includes(k.h("Ju")) && k.h(k.lord(1)) === 1 && k.lord(1) !== "Ma" && k.kendra("Ma"), ["Ju", k.lord(1), "Ma"])],
  ["10.98", "Life is as good as spent.", (k) => { const g = k.with("Mo", bad(k)); return hit(k, thin(k) && g.length >= 1 && [1, 5, 7, 8, 9, 12].includes(k.h("Mo")) && !fairOn(k, "Mo").length && !k.with("Mo", fair(k)).length, ["Mo", ...g]); }],
  ["10.100", "Dies within five years.", (k) => hit(k, k.joined("Su", "Mo", "Ma", "Ju"), ["Su", "Mo", "Ma", "Ju"])],
  ["10.100", "Dies within five years.", (k) => hit(k, k.joined("Ma", "Ju", "Sa", "Mo"), ["Ma", "Ju", "Sa", "Mo"])],
  ["10.100", "Dies within five years.", (k) => hit(k, k.joined("Su", "Sa", "Ma", "Mo"), ["Su", "Sa", "Ma", "Mo"])],
  ["10.101", "Dies within eleven years, even in the lap of the gods.", (k) => hit(k, k.joined("Me", "Su") && badOn(k, "Me").length && !fairOn(k, "Me").length, ["Me", "Su", ...badOn(k, "Me")])],
  ["10.102", "Dies within seven years.", (k) => hit(k, every(k, trio(k), [1]) && k.h("Mo") === 7 && !k.waxing && !k.sees("Ju", "Mo") && !k.sees("Ju", "As"), ["Su", "Ma", "Sa", "Mo"])],
  ["10.103", "Dies in the fourth year; what need of sums?", (k) => hit(k, k.kendra("Mo") && k.combust("Mo") && (["Ma", "Sa"] as Graha[]).every((g) => k.touch(g, "Mo")), ["Mo", "Ma", "Sa"], "the Moon lost in the Sun's light")],
  ["10.104", "Dies within three years.", (k) => hit(k, k.h("Mo", k.lord(1)) === 8 && !k.waxing && (["Ma", "Sa"] as Graha[]).every((g) => k.sees(g, "Mo")) && !fairOn(k, "Mo").length, ["Mo", k.lord(1), "Ma", "Sa"])],
  ["10.105", "Dies within nine years.", (k) => { const l = k.lord(1); return hit(k, ["Su", "Ma", "Sa"].includes(l) && k.nav(l) === 3 && k.h(l, "Mo") === 12 && badOn(k, l).length, [l, "Mo", ...badOn(k, l)], `${k.name(l)} in the navamsa of Cancer`); }],
  ["10.106", "Is led to the house of death in five years.", (k) => hit(k, k.h("Ra") === 1 && every(k, but(fair(k), "Mo"), [7, 8, 9, 10, 11, 12]) && every(k, ["Ma", "Sa"], [1, 2, 3, 4, 5, 6]), ["Ra", ...fair(k), "Ma", "Sa"])],
  ["10.107", "Dies within twelve years.", (k) => hit(k, k.h("Ra") === 7 && k.sees("Mo", "Ra") && k.sees("Su", "Ra") && !fairOn(k, "Ra").some((g) => g !== "Mo"), ["Ra", "Mo", "Su"])],
  ["10.108", "Dies within seven years.", (k) => hit(k, k.h("Ra") === 1 && [10, 4, 7].includes(k.sign("As")) && badOn(k, "Ra").length, ["Ra", ...badOn(k, "Ra")], rising(k))],
  ["10.110", "Dies within a few days.", (k) => hit(k, thin(k) && k.h("Mo", "Ra") === 7 && k.with("Ra", bad(k)).length, ["Mo", "Ra", ...k.with("Ra", bad(k))])],
];
for (const [at, says, when] of early) add(at, "longevity", D, says, when);
/** The Moon's fatal degree in each sign, Aries first; death falls in the year of that number. */
const FATAL = [8, 9, 22, 22, 5, 1, 4, 23, 18, 20, 21, 10];
const fatal = (signs: number[]) => (k: Kit) => { const s = k.sign("Mo"), d = Math.floor(k.deg("Mo")) + 1; return hit(k, signs.includes(s) && d === FATAL[s], ["Mo"], `the Moon in degree ${d} of ${k.signName(s)}`); };
add("10.111", "longevity", D, "Dies in the year numbered by the degree the Moon holds.", fatal([10, 4, 1]));
add("10.112", "longevity", D, "Dies in the year numbered by the degree the Moon holds.", fatal([7, 0, 3, 6, 9]));
add("10.113", "longevity", D, "Dies in the year numbered by the degree the Moon holds.", fatal([5, 8, 11, 2]));
add("10.11", "longevity", "hard death", "Born to a great family under the fiercest royal combinations, and in danger of early death.", (k) => hit(k, those(k, (g) => k.exalted(g) && k.kendra(g), "", SEVEN, 2), SEVEN.filter((g) => k.exalted(g) && k.kendra(g)), "exalted in angles"));

const ma: [string, string, (k: Kit) => Hit][] = [
  ["10.36", "The child dies with the mother.", (k) => { const g = some(k, bad(k), [7, 8]); return hit(k, filled(k, bad(k), [7, 8]) && g.some((x) => badOn(k, x).length) && !g.some((x) => fairOn(k, x).length), g); }],
  ["10.37", "The child dies with the mother: the Moon is eclipsed and rises with a hard planet, Mars in the eighth.", (k) => hit(k, eclipse(k, "Mo") && k.h("Mo") === 1 && k.h("Ma") === 8, ["Mo", "Ma"], "the Moon eclipsed")],
  ["10.37", "The child dies with the mother by a weapon: the Sun is eclipsed and rises with a hard planet, Mars in the eighth.", (k) => hit(k, eclipse(k, "Su") && k.h("Su") === 1 && k.h("Ma") === 8, ["Su", "Ma"], "the Sun eclipsed")],
  ["10.44", "The mother dies.", (k) => hit(k, trio(k).every((g) => k.sees(g, "Mo")) && !fairOn(k, "Mo").length, ["Mo", ...trio(k)])],
  ["10.50", "The child dies with the mother.", (k) => hit(k, every(k, trio(k), [7, 8, 9], "Mo"), ["Mo", ...trio(k)])],
  ["10.55", "The mother dies with the child.", (k) => hit(k, every(k, trio(k), [1, 6, 7, 8, 12]) && filled(k, trio(k), [1]), trio(k))],
  ["10.56", "The mother lives; the child dies.", (k) => hit(k, filled(k, bad(k), [6, 12]) && every(k, trio(k), [6, 12]), trio(k))],
  ["10.56", "The child lives; the mother dies.", (k) => hit(k, every(k, trio(k), [1, 7, 8]), trio(k))],
];
for (const [at, says, when] of ma) add(at, "mother longevity", D, says, when);
add("10.36", "mother health", "hard illness", "The mother falls sick.", (k) => { const g = some(k, bad(k), [7, 8]); return hit(k, filled(k, bad(k), [7, 8]) && g.some((x) => badOn(k, x).length) && g.some((x) => fairOn(k, x).length), g, "a gentle planet looks"); });

const pa: [string, string, (k: Kit) => Hit][] = [
  ["10.45", "The father dies soon after the birth.", (k) => hit(k, k.day && (["Ma", "Sa"] as Graha[]).every((g) => k.sees(g, "Su")), ["Su", "Ma", "Sa"], "born by day")],
  ["10.46", "The father, and his father too, are already gone.", (k) => hit(k, k.joined("Su", "Ma", "Sa") && !k.with("Su", ["Me", "Ju", "Ve"]).length, ["Su", "Ma", "Sa"])],
  ["10.47", "The father dies soon after the birth.", (k) => hit(k, k.day && k.hemmed("Su"), ["Su"], "born by day", "the Sun shut between hard planets")],
  ["10.47", "The father dies soon after the birth.", (k) => hit(k, k.day && k.with("Su", ["Ma", "Sa"]).length, ["Su", ...k.with("Su", ["Ma", "Sa"])], "born by day")],
  ["10.48", "The father dies at once.", (k) => hit(k, every(k, ["Ma", "Sa"], [8], "Su") && !fairOn(k, "Ma").length, ["Su", "Ma", "Sa"])],
  ["10.49", "The father has a short life and dies by poison, a weapon or water.", (k) => hit(k, k.mode("Su") === 0 && k.with("Su", ["Ma", "Sa"]).length, ["Su", ...k.with("Su", ["Ma", "Sa"])])],
  ["10.53", "The father is dead in another country.", (k) => hit(k, !k.day && k.joined("Ma", "Sa") && k.mode("Sa") === 0, ["Ma", "Sa"], "born by night")],
  ["10.54", "The father died before the birth.", (k) => hit(k, k.joined("Su", "Sa", "Ma"), ["Su", "Sa", "Ma"])],
];
for (const [at, says, when] of pa) add(at, "father longevity", D, says, when);
add("10.51", "father travel", "mixed", "The father is in another country at the birth.", (k) => hit(k, k.day && k.mode("Su") === 0 && k.sees("Ma", "Su"), ["Su", "Ma"], "born by day"));
add("10.52", "father travel", "mixed", "The father is in another country at the birth.", (k) => hit(k, !k.day && k.mode("Sa") === 0 && k.sees("Su", "Sa"), ["Sa", "Su"], "born by night"));

const noGood = (k: Kit, x: X) => !fairOn(k, x).length;
const senses: [string, string, (k: Kit) => Hit][] = [
  ["10.57", "The right eye is harmed.", (k) => hit(k, k.h("Sa") === 12, ["Sa"])],
  ["10.57", "The left eye is harmed.", (k) => hit(k, k.h("Ma") === 12, ["Ma"])],
  ["10.58", "Blind.", (k) => hit(k, every(k, ["Su", "Mo"], [12]) && some(k, bad(k), [6, 8]).length, ["Su", "Mo", ...some(k, bad(k), [6, 8])])],
  ["10.59", "The right eye is lost.", (k) => hit(k, k.h("Su") === 12 && k.h("Mo") !== 12 && some(k, bad(k), [6, 8]).length, ["Su", ...some(k, bad(k), [6, 8])])],
  ["10.59", "The left eye is lost.", (k) => hit(k, k.h("Mo") === 12 && k.h("Su") !== 12 && some(k, bad(k), [6, 8]).length, ["Mo", ...some(k, bad(k), [6, 8])])],
  ["10.60", "Blind without doubt.", (k) => hit(k, k.h("Ra") === 1 && k.h("Su") === 7, ["Ra", "Su"])],
  ["10.61", "Blind.", (k) => hit(k, filled(k, ["Su", "Mo"], [2, 12]) && filled(k, bad(k), [6, 8]), ["Su", "Mo", ...some(k, bad(k), [6, 8])])],
  ["10.62", "Blind.", (k) => hit(k, k.h("Mo") === 6 && k.h("Su") === 8 && [9, 12].includes(k.h("Sa")) && k.h("Ma") === 2, ["Mo", "Su", "Sa", "Ma"])],
  ["10.63", "Sight is lost through disorders of bile and phlegm.", (k) => hit(k, k.joined("Mo", "Ma", "Sa") && [6, 8].includes(k.h("Mo")), ["Mo", "Ma", "Sa"])],
  ["10.64", "The right eye goes at once, or later if a gentle planet looks.", (k) => hit(k, k.h("Mo") === 8 && k.with("Mo", ["Ma", "Sa"]).length, ["Mo", ...k.with("Mo", ["Ma", "Sa"])], noGood(k, "Mo") ? "no gentle planet looks" : "a gentle planet looks")],
  ["10.64", "The left eye goes at once, or later if a gentle planet looks.", (k) => hit(k, k.h("Mo") === 6 && k.with("Mo", ["Ma", "Sa"]).length, ["Mo", ...k.with("Mo", ["Ma", "Sa"])], noGood(k, "Mo") ? "no gentle planet looks" : "a gentle planet looks")],
  ["10.65", "Sight is lost through disorders of wind and phlegm.", (k) => hit(k, k.joined("Mo", "Sa") && [8, 12].includes(k.h("Mo")) && badOn(k, "Mo").length, ["Mo", "Sa", ...badOn(k, "Mo")])],
  ["10.66", "The right eye goes, unless a gentle planet looks, which spares or delays it.", (k) => hit(k, k.joined("Mo", "Sa") && k.h("Mo") === 8, ["Mo", "Sa"], noGood(k, "Mo") ? "no gentle planet looks" : "a gentle planet looks")],
  ["10.66", "The left eye goes, unless a gentle planet looks, which spares or delays it.", (k) => hit(k, k.joined("Mo", "Sa") && k.h("Mo") === 12, ["Mo", "Sa"], noGood(k, "Mo") ? "no gentle planet looks" : "a gentle planet looks")],
  ["10.67", "Trouble of the eyes through many diseases.", (k) => hit(k, k.with("Mo", trio(k)).length >= 2, ["Mo", ...k.with("Mo", trio(k))])],
  ["10.68", "A defect of the ears, at once if hard planets look.", (k) => hit(k, [1, 3, 11].includes(k.h("Mo")) && k.with("Mo", bad(k)).length, ["Mo", ...k.with("Mo", bad(k))], badOn(k, "Mo").length ? "a hard planet looks" : "no hard planet looks")],
  ["10.69", "Great harm to the ears from birth.", (k) => { const g = some(k, trio(k), [5, 9]); return hit(k, filled(k, trio(k), [5, 9]) && g.some((x) => badOn(k, x).length), g); }],
  ["10.70", "The right ear is harmed.", (k) => { const g = k.in(9, "As", trio(k)); return hit(k, g.length && g.some((x) => badOn(k, x).length) && !fairOn(k, g[0]).length, g); }],
  ["10.70", "The left ear is harmed.", (k) => { const g = k.in(5, "As", trio(k)); return hit(k, g.length && g.some((x) => badOn(k, x).length) && !fairOn(k, g[0]).length, g); }],
  ["10.90", "Falls sick: Saturn stands in the rising third and hard planets hold both trines.", (k) => hit(k, k.h("Sa") === 1 && k.third("Sa") === k.third("As") && filled(k, bad(k), [5, 9]), ["Sa", ...some(k, bad(k), [5, 9])])],
  ["10.90", "Sick and crippled, or dead: the Sun stands in the rising third and hard planets hold both trines.", (k) => hit(k, k.h("Su") === 1 && k.third("Su") === k.third("As") && filled(k, bad(k), [5, 9]), ["Su", ...some(k, bad(k), [5, 9])])],
  ["10.74", "Falls sick and lives three nights.", (k) => hit(k, every(k, ["Su", "Mo"], [3]) && k.sign("Mo") === 11, ["Su", "Mo"])],
  ["10.75", "Lives one night more.", (k) => hit(k, k.h("Mo") === 10 && mod(k.star("Su") - k.star("Mo"), 27) === 2, ["Mo", "Su"], "the Sun in the third star from the Moon's")],
  ["10.76", "Lives seven days.", (k) => hit(k, every(k, ["Su", "Ma"], [7], "Mo"), ["Mo", "Su", "Ma"])],
];
for (const [at, says, when] of senses) { const dies = /Lives|dead/.test(says); add(at, dies ? "health longevity" : "health", dies ? D : "hard illness", says, when); }
add("10.70", "health", "good", "The ears are sound: gentle planets hold or look at the fifth and ninth.", (k) => { const g = [...some(k, fair(k), [5, 9]), ...fairOn(k, k.at(5)), ...fairOn(k, k.at(9))]; return hit(k, [5, 9].every((h) => k.in(h, "As", fair(k)).length || fairOn(k, k.at(h)).length) && !some(k, bad(k), [5, 9]).length, g); });

const long: [string, string, (k: Kit) => Hit][] = [
  ["10.93", "Lives more than a hundred and eight years.", (k) => hit(k, !k.in(8, "As", SEVEN).length && !k.in(1, "As", bad(k)).length && k.kendra("Ju"), ["Ju"], "the eighth is empty and no hard planet rises")],
  ["10.94", "Lives beyond a hundred and eight years.", (k) => hit(k, k.kendra("Ju") && k.kendra("Ve") && !some(k, bad(k), [1, 4, 7, 10, 5, 9, 8]).length, ["Ju", "Ve"], "no hard planet in an angle, a trine or the eighth")],
  ["10.95", "Lives a hundred and twenty years.", (k) => hit(k, k.h("Ve") === 1 && k.kendra("Ju") && !k.in(8, "As", bad(k)).length, ["Ve", "Ju"], "no hard planet in the eighth")],
  ["10.97", "Life is as long as a god's.", (k) => hit(k, k.sign("As") === 3 && k.h("Ju") === 1 && k.with("Ju", ["Ve", "Mo"]).length && !some(k, bad(k), [1, 4, 7, 10, 5, 9, 8]).length && !k.in(8, "As", SEVEN).length, ["Ju", ...k.with("Ju", ["Ve", "Mo"])], "Cancer rising, no hard planet in an angle, a trine or the eighth")],
];
for (const [at, says, when] of long) add(at, "longevity", "good death", says, when);

// ======== Chapters 11 and 12: what cancels those dangers
const CUT = "The dangers to life that come from the Moon are undone.", CUTS = "All dangers to life in childhood are undone.";
const friendOrGood = (k: Kit) => ["Su", "Me", "Ju", "Ve", "Mo"].includes(LORDS[k.nav("Mo")]);
const saves: [string, string, (k: Kit) => Hit][] = [
  ["11.3", CUT, (k) => hit(k, k.waxing && but(SEVEN, "Mo").every((g) => k.sees(g, "Mo")), SEVEN, "every planet looks at the growing Moon")],
  ["11.4", CUT, (k) => hit(k, full(k) && k.sees("Ve", "Mo") && ["Su", "Me"].includes(LORDS[k.nav("Mo")]), ["Mo", "Ve"], `the full Moon in the navamsa of ${k.signName(k.nav("Mo"))}`)],
  ["11.5", CUT, (k) => hit(k, k.exalted("Mo") && k.deg("Mo") <= 4 && k.sees("Ve", "Mo"), ["Mo", "Ve"], "the Moon at its highest")],
  ["11.6", CUT, (k) => hit(k, goodVarga(k, "Mo") && fairOn(k, "Mo").length, ["Mo", ...fairOn(k, "Mo")], "the Moon in good divisions")],
  ["11.7", CUT, (k) => { const g = some(k, but(fair(k), "Mo"), [6, 7, 8], "Mo"); return hit(k, g.length >= 2 && !some(k, bad(k), [6, 7, 8], "Mo").length, ["Mo", ...g], "unmixed with hard planets"); }],
  ["11.8", CUT, (k) => { const g = k.with("Mo", but(fair(k), "Mo")); return hit(k, g.length && ["Me", "Ju", "Ve"].includes(LORDS[third(k, "Mo")]), ["Mo", ...g], `the Moon in the drekkana of ${k.signName(third(k, "Mo"))}`); }],
  ["11.9", CUT, (k) => hit(k, k.waxing && !thin(k) && ["Me", "Ju", "Ve"].includes(LORDS[k.varga(12, "Mo")]), ["Mo"], `the growing Moon in the dvadashamsa of ${k.signName(k.varga(12, "Mo"))}`)],
  ["11.10", CUT, (k) => hit(k, ["Me", "Ju", "Ve"].includes(k.host("Mo")) && k.lord(1) !== "Mo" && k.sees(k.lord(1), "Mo") && k.seenBy("Mo").length === 1, ["Mo", k.lord(1)], "the ascendant's lord alone looks")],
  ["11.11", CUT, (k) => hit(k, ["Su", "Ma", "Sa"].includes(k.host("Mo")) && k.sees(k.host("Mo"), "Mo"), ["Mo", k.host("Mo")], "its own host looks at it")],
  ["11.12", CUT, (k) => { const l = k.host("Mo"); return hit(k, l !== "Mo" && k.able(l) && fairOn(k, l).length, ["Mo", l, ...fairOn(k, l)]); }],
  ["11.13", CUT, (k) => { const l = k.host("Mo"); return hit(k, l !== "Mo" && k.h(l) === 1 && k.seenBy(l).length >= 3, [l, ...k.seenBy(l)]); }],
  ["11.14", "The worst danger to life is undone, as the Sun undoes a heap of snow.", (k) => hit(k, full(k) && (k.exalted("Mo") || k.own("Mo") || friendOrGood(k)) && fairOn(k, "Mo").length && !k.with("Mo", ["Ma", "Sa"]).length && !badOn(k, "Mo").some((g) => g !== "Su"), ["Mo", ...fairOn(k, "Mo")], "the full Moon, unhurt")],
  ["11.15", CUT, (k) => hit(k, every(k, ["Me", "Ve"], [12], "Mo") && k.in(11, "Mo", trio(k)).length && k.h("Ju", "Mo") === 10, ["Mo", "Me", "Ve", "Ju", ...k.in(11, "Mo", trio(k))])],
  ["11.16", CUT, (k) => hit(k, k.lord(1) !== "Mo" && [3, 4, 6, 10, 11].includes(k.h("Mo", k.lord(1))) && fairOn(k, "Mo").length, ["Mo", k.lord(1), ...fairOn(k, "Mo")])],
  ["11.17", CUT, (k) => { const l = k.host("Mo"); return hit(k, k.strong(l) && !k.combust(l) && fairOn(k, l).length, [l, ...fairOn(k, l)], `${k.name(l)}, host of the Moon, is at full strength`); }],
  ["11.18", "The Moon guards the child as a father would, even from the sixth or eighth.", (k) => hit(k, [6, 8].includes(k.h("Mo")) && k.waxing !== k.day && k.seenBy("Mo").length, ["Mo", ...k.seenBy("Mo")], `born by ${k.day ? "day in the dark half" : "night in the bright half"}`)],
  ["12.1", CUTS, (k) => hit(k, k.h("Ju") === 1 && !k.combust("Ju"), ["Ju"])],
  ["12.2", "Born free of every misfortune.", (k) => hit(k, FAIR_LORDS.includes(k.lord(1)) && fairOn(k, "As").length, fairOn(k, "As"), rising(k))],
  ["12.3", CUTS, (k) => { const g = trio(k); return hit(k, g.every((x) => FAIR_LORDS.includes(LORDS[k.nav(x)])) && g.filter((x) => fairOn(k, x).some((y) => FAIR_LORDS.includes(LORDS[k.nav(y)]))).length >= 2, [...g, ...g.flatMap((x) => fairOn(k, x))], "the hard planets in good divisions"); }],
  ["12.4", CUTS, (k) => hit(k, [3, 6, 11].includes(k.h("Ra")) && fairOn(k, "Ra").length, ["Ra", ...fairOn(k, "Ra")])],
  ["12.5", CUTS, (k) => hit(k, SEVEN.every((g) => HEADFIRST.includes(k.sign(g)) || k.sign(g) === 11), SEVEN, "all in signs that rise by the head")],
  ["12.6", CUTS, (k) => those(k, (g) => BODIES.some((x) => x !== g && k.gap(x, g) < 1 && k.c.p[g].lat > k.c.p[x].lat) && fairOn(k, g).length > 0, "victor in a planetary war and seen by a gentle planet", ["Me", "Ju", "Ve"])],
  ["12.10", CUTS, (k) => hit(k, k.h("Ra") === 1 && [0, 1, 3].includes(k.sign("As")), ["Ra"], rising(k))],
  ["12.12", CUTS, (k) => those(k, (g) => k.able(g), "strong", SEVEN, 4)],
  ["12.13", "Lives a hundred years, with the dangers of houses and Moon undone.", (k) => hit(k, k.kendra("Ju") && k.kendra("Ve"), ["Ju", "Ve"])],
  ["12.14", "Life has no measure.", (k) => hit(k, k.joined("Ju", "Mo") && k.sign("Ju") === 3 && [1, 4, 10].includes(k.h("Ju")) && k.sign("Me") === 6 && k.sign("Sa") === 6 && every(k, ["Su", "Ma", "Ve"], [3, 6, 11]), SEVEN)],
];
for (const [at, says, when] of saves) add(at, "longevity", "good death", says, when);

// ======== Chapter 13: the Moon's combinations
const beside = (k: Kit, h: number, from: Graha = "Mo") => k.in(h, from, BODIES);
const moonName = (k: Kit) => (beside(k, 2).length ? (beside(k, 12).length ? "Durudhara" : "Sunapha") : beside(k, 12).length ? "Anapha" : null);
const lunar = (name: string) => (k: Kit) => hit(k, moonName(k) === name, [...beside(k, 2), ...beside(k, 12)], "counted from the Moon");
add("13.4", "learning fame work", "good", "Knows what the sciences mean, widely famous, graced with good qualities, calm, happy, a ruler or a minister, of large mind.", lunar("Sunapha"), { name: "Sunapha" });
add("13.5", "fortune marriage fame", "good", "Enjoys food, drink, flowers, clothes and women; famous, of settled virtue, happy and content at heart, well dressed.", lunar("Anapha"), { name: "Anapha" });
add("13.6", "fame wealth character", "good", "Known over the earth for speech, sense and valour; free, comfortable, with wealth and vehicles; generous, tired by feeding a large household, well behaved, a leader.", lunar("Durudhara"), { name: "Durudhara" });
/** No planet but the Sun beside the Moon, with it, or in an angle from it. */
const lonely = (k: Kit) => ![1, 2, 4, 7, 10, 12].some((h) => beside(k, h).length);
add("13.7", "wealth marriage home", "hard", "Even one born of kings is without wife, food, house, clothes and friends, and lives with want, sorrow, sickness and misery.", (k) => hit(k, lonely(k), ["Mo"], "no planet stands beside the Moon, with it or in an angle from it"), { name: "Kemadruma" });
add("13.7", "character work", "hard conduct", "A drudge and a rogue, at odds with the whole world.", (k) => hit(k, lonely(k), ["Mo"], "no planet stands beside the Moon, with it or in an angle from it"), { name: "Kemadruma" });
add("13.2", "wealth home", "hard", "The most grievous form of the lonely Moon: no planet beside it, none in an angle, and none that looks at it.", (k) => hit(k, lonely(k) && !k.seenBy("Mo", but(SEVEN, "Su")).length, ["Mo"], "no planet so much as looks at the Moon"), { name: "Kemadruma" });
const oneSide = (h: number) => (key: string) => (k: Kit) => hit(k, k.h(key as Graha, "Mo") === h && !beside(k, 14 - h).length, [key as Graha], `${h === 2 ? "second" : "twelfth"} from the Moon`);
table(`
13.10|Ma|character wealth work|mixed|Valiant and rich, harsh in speech, leads an army, fierce and violent, full of pride and hostile.
13.11|Me|learning character|good|Versed in scripture, science and song, devoted to right conduct, a poet, high-minded, good to all, with a bright body.
13.12|Ju|learning fame wealth|good|A teacher of knowledge, famous, a ruler or dear to one, with a good family and ample wealth.
13.13|Ve|marriage wealth home work|good|Has wife, fields, money and cattle; valiant, honoured by the ruler, steady and able.
13.14|Sa|mind wealth fame|good|Keen of mind, always honoured by villages and towns, rich, secret in action and steady.`, oneSide(2), { name: "Sunapha" });
table(`
13.15|Ma|character work gains|mixed|Chief of a band of thieves, bold, his own master, proud, fierce in battle, angry; yet foremost, praised, well built and quick to gain.
13.16|Me|learning fame work|good|Skilled in music and writing, a poet and speaker, honoured by the king, with a bright body and well-known works.
13.17|Ju|character mind fame|good|Deep, good, clever and sensible, fond of his post, with fame from the king and a good poet.
13.18|Ve|marriage wealth fame|good|Much loved by young women, affectionate, a ruler and lord of cattle, famous, handsome and rich in gold.
13.19|Sa|work wealth|good|Broad-armed, a leader whose word is heeded, rich in cattle and full of virtues.|conduct marriage|Devoted to a bad woman.`, oneSide(12), { name: "Anapha" });
const astride = (key: string) => (k: Kit) => { const [a, b] = planets(key), x = k.h(a, "Mo"), y = k.h(b, "Mo"); return hit(k, (x === 2 && y === 12) || (x === 12 && y === 2), [a, b], "on the two sides of the Moon"); };
table(`
13.20|Ma Me|wealth family character|mixed|Very rich, able, head of the family, untruthful, very crafty and greedy.|conduct marriage|Attached to old and unchaste women.
13.21|Ma Ju|work wealth rivals|mixed|Famous for deeds, wealthy, hated by many, impatient, cheerful, a guard of the family and a hoarder.
13.22|Ve Ma|marriage character rivals|good|Has an excellent wife; fortunate, fond of dispute, clean, able, fond of exercise and a hero in battle.
13.23|Ma Sa|wealth character rivals|hard|Piles up much, burns with vices, angry, a tale-bearer, destroys enemies.|conduct marriage|Takes pleasure with low women.
13.24|Me Ju|learning wealth fame|good|Devoted to right conduct, knows the sciences, talkative, a good poet, rich, generous and famous.
13.25|Me Ve|character work learning|good|Sweet of speech, handsome and well liked, fond of dance and song, served by others, brave, a minister.
13.26|Me Sa|travel wealth family|mixed|Goes from country to country after money, not highly learned, honoured by others but at odds with his own people.
13.27|Ju Ve|character wealth work|good|Steady, clever, brave, wise in policy, full of gold and jewels, famous, does the ruler's work.
13.28|Ju Sa|learning character wealth|good|Happy, wise in policy and science, sweet of speech, learned, able to carry a burden, noble, calm, rich and handsome.
13.29|Ve Sa|family wealth marriage|good|Ways of an elder, first of the family, skilful, dear to women, rich, honoured by the ruler.`, astride, { name: "Durudhara" });
const GRADES: [number[], "hard" | "mixed" | "good", string][] = [[KENDRA, "hard", "little"], [PANAPHARA, "mixed", "middling"], [APOKLIMA, "good", "very great"]];
for (const [houses, tone, how] of GRADES) add("13.30", "wealth learning character", tone, `Wealth, sense, skill, knowledge and courtesy are ${how}, by the Moon's place from the Sun.`, (k) => hit(k, houses.includes(k.h("Mo", "Su")), ["Mo", "Su"], `the Moon is ${k.h("Mo", "Su") === 1 ? "with the Sun" : `in house ${k.h("Mo", "Su")} from the Sun`}`), { kind: "house" });
const aloft = (k: Kit, g: Graha) => mod(k.lon("As") - k.lon(g), 360) < 180;
add("13.31", "mind health", "hard", "A portent: brings fear and grief. The Moon is thin and hidden by night, or thin and above ground by day.", (k) => hit(k, thin(k) && aloft(k, "Mo") === k.day, ["Mo"], `born by ${k.day ? "day" : "night"}`));
add("13.31", "work fortune", "good", "Gives lordship of the earth: the Moon is full and above the horizon at night.", (k) => hit(k, full(k) && !k.day && aloft(k, "Mo"), ["Mo"], "born by night"));
const KIND: Graha[] = ["Me", "Ju", "Ve"];
for (const from of ["As", "Mo"] as X[]) for (const [n, tone, much] of [[3, "good", "very great"], [2, "good", "middling"], [1, "mixed", "small"]] as [number, string, string][])
  add("13.32", "wealth", tone, `Wealth is ${much}${from === "Mo" ? ", and a little less than if counted from the ascendant" : ""}: ${["", "one", "two", "all three"][n]} of Mercury, Jupiter and Venus in houses of growth from the ${from === "As" ? "ascendant" : "Moon"}.`, (k) => { const g = some(k, KIND, UPACHAYA, from); return hit(k, g.length === n, g, ...(from === "Mo" ? ["counted from the Moon"] : [])); });

// ======== Chapter 14: planets beside the Sun
const sunName = (k: Kit) => (beside(k, 2, "Su").length ? (beside(k, 12, "Su").length ? "Ubhayachari" : "Veshi") : beside(k, 12, "Su").length ? "Vashi" : null);
const solar = (name: string) => (k: Kit) => hit(k, sunName(k) === name, [...beside(k, 2, "Su"), ...beside(k, 12, "Su")], "counted from the Sun");
add("14.2", "self character", "mixed", "Dull-eyed, steady in speech, worn by toil, with the upper body bent.", solar("Veshi"), { name: "Veshi" });
add("14.6", "self character fame", "good", "Excellent in speech, of good memory, hard-working, looks aside, broad in body, equal to a ruler and good at heart.", solar("Vashi"), { name: "Vashi" });
add("14.11", "character self learning", "good", "Bears everything, kindly, evenly built, very steady, of great strength, not too tall, full of body and learned.", solar("Ubhayachari"), { name: "Ubhayachari" });
add("14.12", "fortune wealth family", "good", "Fortunate, with many servants and much money, the shelter of kin, equal to a ruler, always eager, cheerful, enjoying pleasures.", solar("Ubhayachari"), { name: "Ubhayachari" });
const sunSide = (h: number) => (key: string) => (k: Kit) => hit(k, k.h(key as Graha, "Su") === h && !beside(k, 14 - h, "Su").length, [key as Graha], `${h === 2 ? "second" : "twelfth"} from the Sun`);
table(`
14.3|Ju|wealth character|good|Saves money and has good friends.
14.3|Ve|character work|hard|Timid, troubled by work, small in effort and under others.
14.4|Me|work wealth character|mixed|Does menial work, poor, gentle, courteous and shy.
14.4|Ma|travel character|good|Quick on the road, a man who helps others.
14.5|Sa|character wealth|mixed|Fierce, of many shapes, crafty, soft-hearted and rich.|conduct marriage|Runs after other men's wives.`, sunSide(2), { name: "Veshi" });
table(`
14.7|Ju|character mind|good|Steady, good and sensible, one whose speech has substance.
14.7|Ve|character fame|good|Brave, famous, full of virtue and a maker of renown.
14.8|Me|character self|good|Sweet of speech, with a bright body, and gives orders to others.
14.8|Ma|rivals fame|good|Famous in battle, and true to his word.
14.9|Sa|work character|hard|Has the nature of a trader.|conduct|Carries off other people's goods, hates teachers and is pitiless.`, sunSide(12), { name: "Vashi" });

// ======== Chapters 15 to 19: two to six planets in one sign. "Together" means these and no other of the seven
table(`
15.2|Su Mo|marriage work wealth|mixed|Ruled by women, ill-mannered, versed in trickery, very rich, good at selling liquor and skilled in work.
15.3|Su Ma|character|mixed|Vigorous, daring, foolish, strong and spirited, untruthful and fierce.|conduct|Sinful of mind and bent on killing.
15.4|Su Me|work wealth learning|mixed|Serves others, wealth unsteady, sweet of speech, eager for fame and money, noble, dear to the ruler and the good; has strength, looks and learning.
15.5|Su Ju|work wealth fortune|good|Very devout, a king's minister, prosperous, gains through friends and is known as a teacher.
15.6|Su Ve|work health marriage|mixed|Able with weapons and training, weak-eyed in later life, knows the stage, gains kin and money through women.
15.7|Su Sa|work character|mixed|Knows metals, keeps to duty and right conduct, pure in the virtues of the line.|loss children marriage|Loses children and wife.
15.8|Mo Ma|character work health|mixed|Brave, glorious in battle, a wrestler, suffers in the blood, works in clay, hides and metal, knows trickery.
15.9|Mo Me|learning wealth marriage|good|Most skilled in poetry and story, rich, liked by women, handsome, smiling, devoted to right conduct, of rare qualities.
15.10|Mo Ju|character wealth family|good|Firm in friendship, courteous, honours kin, rich, good-natured, devoted to gods and Brahmins.
15.11|Mo Ve|work self family|mixed|Wears garlands and clean clothes, knows how things are done, dear to the family, very lazy, clever in buying and selling.
15.12|Mo Sa|wealth work rivals|hard|Deals in elephants and horses, under others, without money and beaten.|conduct marriage|Takes pleasure with old women and has no character.
15.13|Ma Me|marriage wealth work|mixed|Unlucky with women, of small means, works in gold and iron, a builder, able with medicines.|conduct marriage|Keeps a bad woman or a widow.
15.14|Ma Ju|learning work fame|good|Knows crafts, scripture and science; clever, eloquent, sensible, fond of weapons and a leader.
15.15|Ma Ve|fame learning|mixed|Honoured, leads a group and knows mathematics.|conduct marriage|Takes other men's wives; a rogue given to dice, lies and fraud.
15.16|Ma Sa|work character|hard|Skilled in metals and conjuring, fond of quarrel, in danger from weapons and poison.|conduct|A cheat, skilled in theft, without religion.
15.17|Me Ju|learning fortune|good|Knows dance, is wise, versed in song and science, sensible and sure to be happy.
15.18|Me Ve|wealth learning|good|Exceedingly rich, wise in policy, of many crafts, knows scripture, speaks well, knows song, loves laughter, scents and garlands.
15.19|Me Sa|wealth travel learning|mixed|In debt, mostly for show, a contriver, a good poet, restless, able and well spoken.
15.20|Ju Ve|learning marriage character|good|Lives by learning and debate, keeps to right conduct, is taken as an authority, has an excellent wife and good sense.
15.21|Ju Sa|character wealth work|good|Brave, wealthy, lord of a town, famous, head of guilds, assemblies, villages and bands.
15.22|Ve Sa|work travel|mixed|Skilled at splitting wood, with the razor, in painting and stone; a wrestler, a wanderer, keeper of cattle.`, alone, { kind: "pair" });
table(`
16.1|Su Mo Ma|work rivals|mixed|Knows machines, brave at breaking enemies, skilled in stone work.|conduct|Shameless and given to sin.
16.2|Su Mo Me|learning work|good|Brilliant, able, fond of science, art, company and drink, steady, does the ruler's work.
16.3|Su Mo Ju|character work travel|mixed|Angry, clever at tricks, good at service, fond of foreign travel, intelligent, unsteady of mind.
16.4|Su Mo Ve|learning|mixed|Skilled in the sciences.|conduct marriage|Clever at taking others' money and given to other men's wives.
16.5|Su Mo Sa|wealth marriage|hard|Skilled in disputes of love, foolish, dependent and poor.
16.6|Su Ma Me|fame character|mixed|A famous wrestler, daring, harsh and shameless.|loss wealth children marriage|Without money, children or wife.
16.7|Su Ma Ju|work wealth|good|Able in speech, rich, a king's minister or a king, truthful and fierce.
16.8|Su Ma Ve|health family wealth|mixed|Troubled in the eyes, of good birth, fortunate, barbed in speech and well off.
16.9|Su Ma Sa|wealth family|hard|Without money, without his own people, very foolish.|illness health|Crippled in limb and always sick.
16.10|Su Me Ju|health wealth learning|mixed|Troubled in the eyes, very rich, given to science, crafts and poetry, a writer.
16.11|Su Me Ve|travel marriage|hard|Burning, talkative, fond of wandering, sent away by elders, and suffers on account of a woman.
16.12|Su Me Sa|rivals family|hard|Hated, beaten by all and cast off by kin.|conduct|Behaves like a eunuch.
16.13|Su Ju Ve|work mind wealth|mixed|Weak-eyed, brave, wise, without money, a ruler's minister, always busy with others' work.
16.14|Su Ju Sa|marriage children family|mixed|Uneven in body, honoured, disliked by kin, with good wife, children and friends, dear to the ruler, fearless.
16.15|Su Ve Sa|rivals learning|hard|Anxious from fear of enemies, without honour, art or poetry.|conduct health|Bad in conduct and leprous.
16.16|Mo Ma Me|family work|hard|Without friends and kin, living on others.|conduct|Does evil and behaves basely.
16.17|Mo Ma Ju|marriage character|mixed|Bent in body, handsome, liked by women, fierce in anger.|conduct|Runs after women and steals.
16.18|Mo Ma Ve|travel health|hard|Fond of wandering and afraid of cold.|women family marriage|Son of a woman without character, and husband of one.
16.19|Mo Ma Sa|fame character|hard|Petty, uneven and hated by people.|death mother|Loses the mother in childhood.
16.20|Mo Me Ju|wealth fame children siblings|good|Rich, healthy, eloquent, brilliant, widely famous, with many children and brothers.
16.21|Mo Me Ve|learning wealth|mixed|Polished by learning, gentle, and greedy for money.|conduct|Base in conduct for all his learning.
16.22|Mo Me Sa|health mind fame|mixed|Unwell, crippled in limb, yet wise, eloquent, well honoured and a ruler.
16.23|Mo Ju Ve|learning mother fortune|good|Son of a virtuous mother, wise, versed in the arts, widely read, good and fortunate.
16.24|Mo Ju Sa|learning health work|good|Sees the heart of the sciences, free from sickness, head of many villages, keeps company with older women.
16.25|Mo Ve Sa|learning work|good|By good deeds born among writers, readers of books, family priests and astrologers.
16.26|Ma Me Ju|learning work marriage|good|A fine poet, a ruler, with a good wife, busy for others' good and skilled in music.
16.27|Ma Me Ve|character work|mixed|Crippled in limb, unsteady, talkative and always eager.|birth|Not of good birth, and wicked.
16.28|Ma Me Sa|travel health|hard|A servant, dark-eyed, living away from home, with disease of the mouth, fond of merry company.
16.29|Ma Ju Ve|children fortune marriage|good|Dear to the ruler, with good children and much pleasure from women, a joy to all people.
16.30|Ma Ju Sa|work health|mixed|Approved by the ruler, wounded in body, blamed by friends, without pity.|conduct|Base in conduct.
16.31|Ma Ve Sa|travel fortune|hard|Without happiness and always away from home.|women family marriage|Son of a woman without character, and husband of one.
16.32|Me Ju Ve|fame rivals work|good|Well built, has destroyed his enemies, a ruler, fortunate, of wide fame and true speech.
16.33|Me Ju Sa|work wealth marriage|good|Has position, money and power; wise, with many pleasures, content with his own wife, steady and fortunate.
16.34|Me Ve Sa|learning character|mixed|Talkative, uneven, versed in the arts, attached to his own country.|conduct marriage|A rogue and a liar who goes after others' wives.
16.35|Ju Ve Sa|work fame character|good|Though born in a lesser family becomes a ruler of wide fame and good character.`, alone, { kind: "pair" });
add("16.36", "mother", "hard loss", "The mother is mostly absent from life: the Moon is joined by hard planets.", (k) => hit(k, k.with("Mo", trio(k)).length >= 2, ["Mo", ...k.with("Mo", trio(k))]), { kind: "pair" });
add("16.36", "father", "hard loss", "The father is mostly absent from life: the Sun is joined by hard planets.", (k) => hit(k, k.with("Su", ["Ma", "Sa"]).length === 2, ["Su", "Ma", "Sa"]), { kind: "pair" });
add("16.36", "mother father", "good", "Good for the parents: only gentle planets join the Sun or the Moon.", (k) => those(k, (g) => k.with(g, SEVEN).length >= 1 && k.with(g, SEVEN).every((x) => KIND.includes(x)), "with gentle planets alone", ["Su", "Mo"]), { kind: "pair" });
add("16.37", "wealth fame work", "good", "Has wealth, splendour and fame, bears himself like a king, an ornament of the earth: three gentle planets stand together.", (k) => { const s = SEVEN.filter((g) => k.soft(g) && k.with(g, fair(k)).length >= 2); return hit(k, s.length, s); }, { kind: "pair" });
add("16.38", "wealth fortune", "hard", "Most unlucky in the world, burning with want and sorrow, ill-looking and without manners: three hard planets stand together.", (k) => hit(k, k.joined("Su", "Ma", "Sa"), ["Su", "Ma", "Sa"]), { kind: "pair" });
table(`
17.1|Su Mo Ma Me|work health|hard|A writer, talkative, sick, skilled in tricks and contriving.|conduct|A thief.
17.2|Su Mo Ma Ju|wealth work|good|Rich, blamed by women, brilliant, wise in policy, free from grief, able in work and skilful.
17.3|Su Mo Ma Ve|character wealth learning children|good|Noble in speech and living, happy, able, a gatherer of money, with learning, children and wife.
17.4|Su Mo Ma Sa|self wealth|hard|Uneven and short of body, without money, lives by begging, foolish, known to all for it.
17.5|Su Mo Me Ju|work wealth health|good|A goldsmith, with large eyes, or a craftsman, very rich, steady and healthy.
17.6|Su Mo Me Ve|self work|mixed|Crippled or unsteady, fortunate, eloquent, short and approved by the ruler.
17.7|Su Mo Me Sa|father mother wealth travel|hard|Parted from father and mother, without money or comfort, wandering, living on alms, untruthful.
17.8|Su Mo Ju Ve|work fortune|good|Owner of waters, deer and forests, happy, honoured and skilful.
17.9|Su Mo Ju Sa|children wealth marriage|good|Dark-eyed, sharp, with many children and much money, and loved by fine women.
17.10|Su Mo Ve Sa|health character|hard|Womanish in ways, goes in front, very weak in body, timid everywhere.
17.11|Su Ma Me Ju|work travel|mixed|Brave, a maker of aphorisms or bearer of a disc, fond of roaming.|loss wealth marriage|Loses wife and money and lives in a sea of sorrow.
17.12|Su Ma Me Ve|self character|hard|Uneven in limb and without strength.|conduct marriage|Given to others' wives, a thief and a bad man.
17.13|Su Ma Me Sa|work mind|mixed|A fighter, wise, sharp, a leading poet, a minister or a ruler.|conduct|Base in conduct.
17.14|Su Ma Ju Ve|wealth fame|good|Fortunate, honoured in the world, rich, approved by the ruler, known over the land, wise in policy.
17.15|Su Ma Ju Sa|family work mind|mixed|Given to frenzy, honoured by the crowd, gains his ends, close to kin and friends, liked by the ruler.
17.16|Su Ma Ve Sa|rivals family|hard|Crippled, squint-eyed, hated by kin and beaten on every side.|conduct|Base in conduct.
17.17|Su Me Ju Ve|wealth family|good|Rich, set on happiness, gains his ends, has good kin and is eminent.
17.18|Su Me Ju Sa|character siblings|mixed|Womanish in ways, proud, fond of quarrel, with brothers, without energy.
17.19|Su Me Ve Sa|character mind|good|Talkative, fortunate, wise, gentle and happy, good and clean, steady, helped by friends.
17.20|Su Ju Ve Sa|work|mixed|Greedy, a leading poet, head of craftsmen and lord of low people, liked by rulers.
17.21|Mo Ma Me Ju|learning work|good|Skilled in science, a ruler or a great minister, of great mind.
17.22|Mo Ma Me Ve|family work|hard|Fond of quarrel, sleepy, chief of carpenters, fortunate, hates kin, not happy.|conduct|Base.
17.23|Mo Ma Me Sa|character marriage children|mixed|Brave, with many wives, friends and children, devoted to good work.|birth family|Without father and mother, of a bad family.
17.24|Mo Ma Ju Ve|marriage mind|mixed|Crippled in limb, with a good wife, bears everything, very proud, wise, happy in many friends.
17.25|Mo Ma Ju Sa|wealth health mind|mixed|Deaf, rich, brave, given to frenzy, able in speech, steady by nature, sensible and large-hearted.
17.26|Mo Ma Ve Sa|character mind|hard|Bold, snake-eyed, always anxious.|women marriage|Husband of an unchaste woman.
17.27|Mo Me Ju Ve|learning wealth|good|Learned, without father and mother, handsome, rich, very fortunate and without enemies.
17.28|Mo Me Ju Sa|fame work|good|Makes right conduct and fame, foremost, brilliant, loved by kin, sensible, a king's minister and excellent poet.
17.29|Mo Me Ve Sa|family|hard|Wise, without kin to help and hated by people.|conduct marriage|Goes after others' wives; his own wife is without character.
17.30|Mo Ju Ve Sa|mother health travel|mixed|Without a mother, fortunate, with disease of the skin, suffering, wandering, talks much and keeps to truth.
17.31|Ma Me Ju Ve|marriage wealth health|good|Fond of quarrel with women, rich, honoured in the world, of good character and healthy.
17.32|Ma Me Ju Sa|learning wealth|mixed|Brave, learned, eloquent, without money, true and clean, a debater who bears hardship, sensible.
17.33|Ma Me Ve Sa|work self|mixed|A wrestler, fed by others, hard of limb, mad for battle, famous, and plays with dogs.
17.34|Ma Ju Ve Sa|wealth character|mixed|Brilliant, rich, runs after women, fond of daring, restless, a gambler.
17.35|Me Ju Ve Sa|mind marriage|mixed|Clever, full of faith, attached to women, with obedient servants.
18.1|Su Mo Ma Me Ju|marriage mind|hard|Unhappy, full of contriving, burning from separation from the wife.
18.2|Su Mo Ma Me Ve|work|hard|Always doing others' work, robbed of strength by kin and friends, a friend of eunuchs.
18.3|Su Mo Ma Me Sa|wealth marriage children|hard|Wretched, without any comfort, wife, children or money.|death longevity|Short-lived and thrown into bonds.
18.4|Su Mo Ma Ju Ve|father mother learning|hard|Full of sorrow, always forsaken by mother and father, fond of song.|illness health|Blind from birth.
18.5|Su Mo Ma Ju Sa|character rivals|mixed|Skilled in war, able, unsteady, torments others and bears tales.|conduct|Takes others' money.
18.6|Su Mo Ma Ve Sa|wealth fame|hard|Without honour, money or means.|conduct marriage|Dirty in ways and given to others' wives.
18.7|Su Mo Me Ju Ve|work wealth fame|good|Knows machines, very wealthy, a king's minister or judge, famous and of good name.
18.8|Su Mo Me Ju Sa|character mind|hard|Timid, left by those he loves, given to frenzy, clever at cheating, fierce, eats others' food.
18.9|Su Mo Me Ve Sa|wealth children|hard|Tall, hairy, eager for death, without comfort, money or children.
18.10|Su Mo Ju Ve Sa|character rivals|mixed|Eloquent, given to conjuring, restless, loved by women, sensible, with many enemies and no fear.
18.11|Su Ma Me Ju Ve|work wealth|good|Passionate, with many horses and men, takes the command of an army, free from grief, dear to the ruler, very fortunate.
18.12|Su Ma Me Ju Sa|health wealth|hard|Always anxious, sick, eats alms begged from house to house, in old dirty clothes.
18.13|Mo Ma Me Ve Sa|learning fame health|mixed|Learned and well honoured in the world, without money, crippled in body.|loss|Suffers blows, bonds and disease.
18.14|Su Ma Me Ve Sa|health rivals travel|hard|Seized by sickness and enemies, driven from his place, wanders distraught, burning with sorrow.
18.15|Mo Ma Ju Ve Sa|work wealth|hard|A servant, foolish, very unlucky, crippled and without money.|conduct|A eunuch, dirty in ways.
18.16|Su Ma Ju Ve Sa|work learning|good|Most able with water engines, metals, mercury and elixirs, and known for it.
18.17|Su Me Ju Ve Sa|learning character|good|Skilled in many sciences, helpful to friends, approved by teachers, devout and kind.
18.18|Mo Ma Me Ju Ve|health wealth learning|good|Good, healthy, with learning, wealth, truth and happiness, kind to kin, with many friends.
18.19|Mo Ma Me Ju Sa|health wealth|hard|Night-blind, poor, always begging others' food, wretched, a stain on his kin.
18.20|Mo Ma Me Ve Sa|rivals character|mixed|Has many enemies and many friends, does good to others, uneven in character, very proud.
18.21|Mo Me Ju Ve Sa|work fame|good|A king's minister, like a king, head of a multitude, honoured by all the world.
18.22|Ma Me Ju Ve Sa|mind wealth|mixed|Good at heart, given to frenzy, very dear to rulers, free from grief, sleepy and poor.
19.1|Su Mo Ma Me Ju Ve|learning wealth|good|Given to learning, wealth and right conduct, thin, talkative and keen of mind.
19.2|Su Mo Ma Me Ju Sa|character work|good|Generous, works for others, restless, pure and good, happy in lonely places.
19.3|Su Mo Ma Me Ve Sa|family children|hard|Turned out by kin, foolish, driven from his place, without children.|conduct health|A thief, given to others' wives, leprous.
19.4|Su Mo Ma Ju Ve Sa|work family|hard|Low, does others' work and is blamed by kin.|illness health|Overcome by consumption, breathlessness and cough.
19.5|Su Mo Me Ju Ve Sa|work marriage wealth|mixed|A king's minister, fortunate, patient, burning with grief, without wife or money.
19.6|Su Ma Me Ju Ve Sa|travel children wealth|mixed|Always happy at holy places, without children or money, living in forests and hills.
19.7|Mo Ma Me Ju Ve Sa|work wealth marriage|good|Always clean, mighty, given to many women, dear to the ruler, a minister, with wealth, children and good fortune.`, alone, { kind: "pair" });
add("19.8", "wealth mind", "hard", "Mostly poor, unhappy and foolish: five or six planets stand together in one sign.", (k) => { const s = SEVEN.find((g) => k.with(g, SEVEN).length >= 4); return hit(k, s, s ? [s, ...k.with(s, SEVEN)] : []); }, { kind: "pair" });

// ======== Chapter 20: renunciation
/** Each verse lists groups of four or more planets; any one of them alone in a sign makes an ascetic. The first group of 20.15 is read from the 1907 edition: our text lacks that line. */
const MONKS: [string, string, string][] = [
  ["20.2", "Becomes an ascetic.", "Su Mo Ma Ju Ve, Su Mo Ma Me, Su Ma Me Ve Sa"],
  ["20.3", "Leaves home as a wandering monk.", "Su Mo Ma Me Ju, Su Mo Me Sa, Su Mo Ma Sa"],
  ["20.4", "Born to live among those who do penance.", "Su Me Ju Sa, Ma Me Ju Sa"],
  ["20.5", "Becomes an ascetic.", "Su Ma Ve Sa, Su Ma Ju Sa, Mo Ma Ju Sa"],
  ["20.6", "Takes vows.", "Ma Me Ju Sa, Su Ma Me Ve Sa, Su Mo Ma Ve Sa"],
  ["20.7", "Becomes an ascetic who lives in forests and hills.", "Su Ma Ju Ve Sa, Mo Ma Me Ju Sa, Mo Ma Me Ve Sa"],
  ["20.8", "Becomes a revered sage who never spoils his food.", "Su Mo Ma Me Ju, Su Mo Ma Me Ve"],
  ["20.9", "Takes vows.", "Su Mo Ma Me Ju Ve, Su Mo Ma Me Ju Sa, Su Mo Ma Me Ve Sa"],
  ["20.10", "Becomes a sage of renown.", "Su Mo Ma Ju Ve Sa, Su Mo Ma Me Ve Sa"],
  ["20.11", "Goes forth as an ascetic.", "Su Ma Me Ju Ve Sa, Mo Ma Me Ju Ve Sa"],
  ["20.12", "Becomes an ascetic who eats fruit and roots.", "Su Mo Ju Sa, Su Mo Ve Sa, Su Ma Me Ju"],
  ["20.13", "Takes vows and wears bark and rags.", "Su Ma Me Ve, Mo Ma Me Ju"],
  ["20.14", "Becomes an ascetic, calm at heart.", "Mo Ma Me Sa, Ma Me Ju Sa"],
  ["20.15", "Born to live as a monk who eats fruit that time has ripened.", "Su Mo Me Ve, Ma Me Ve Sa, Mo Ju Ve Sa"],
  ["20.16", "Becomes an ascetic of hill and forest, honoured by all.", "Su Mo Ma Ve, Su Mo Ma Me, Su Ju Ve Sa, Mo Ma Ju Ve, Mo Ma Me Ve"],
  ["20.17", "Becomes a monk, unhappy and wretched.", "Mo Ma Ju Ve Sa, Mo Ma Me Ju Ve, Su Mo Ma Me Ju"],
  ["20.18", "Wears matted hair and bark, when these planets are strong.", "Su Ma Me Ju Ve, Su Mo Ma Me Sa"],
  ["20.19", "Takes an ascetic's shape without fail.", "Su Mo Ma Me Ju Ve, Su Mo Ma Ju Ve Sa"],
];
for (const [at, says, sets] of MONKS) { const groups = sets.split(", ").map(planets); add(at, "release", says.includes("unhappy") ? "hard" : "mixed", says, (k) => { const g = groups.find((x) => k.only(...x)); return hit(k, g, g ?? []); }, { name: "Pravrajya" }); }
/** Four or more of the seven in one sign, and the strongest among them, who gives the order of monks. */
const abbot = (k: Kit): [Graha, Graha[]] | null => { const g = SEVEN.find((x) => k.with(x, SEVEN).length >= 3); if (!g) return null; const all = k.inSign(k.sign(g), SEVEN); return [k.strongest(all), all]; };
const ORDER: [Graha, string, string][] = [
  ["Su", "20.30", "tends the sacred fires, does penance by hill streams, worships the Sun, Ganesha and Uma, repeats the Gayatri in the forest, or keeps lifelong chastity"],
  ["Mo", "20.31", "is an old Shaiva white with ash, a devotee of the goddess, one without ties, or a skull-bearer of the Soma doctrine"],
  ["Ma", "20.32", "is a follower of the Buddha, a shaven or pale-robed beggar, or a red-robed master of the senses"],
  ["Me", "20.33", "is an Ajivika, a conjurer, a keeper of pacts, or one initiated in the Garuda or the Mayura tantra"],
  ["Ju", "20.34", "carries one staff or three, wears ochre, lives in the forest on fruit and milk, keeps his vows at home, or has bathed at holy places"],
  ["Ve", "20.35", "is bound by the vows of Shiva's sect or is a wandering follower of Vishnu"],
  ["Sa", "20.36", "keeps a heretic vow, goes naked, or is a hard penitent who sits under trees"],
];
for (const [g, at, how] of ORDER) add(at, "release", "mixed", `If he renounces the world, he ${how}.`, (k) => { const a = abbot(k); return hit(k, a && a[0] === g, a?.[1] ?? [], `${k.name(g)} is the strongest of them`); }, { name: "Pravrajya" });
add("20.20", "release", "mixed", "Has the faith but not the strength to take the vow: the planet that gives renunciation is lost in the Sun.", (k) => { const a = abbot(k); return hit(k, a && a[1].includes("Su") && a[0] !== "Su" && k.combust(a[0]), a?.[1] ?? []); });
add("20.20", "release", "mixed", "Takes the vow and later gives it up: a planet that gives renunciation is beaten by another.", (k) => { const a = abbot(k); return hit(k, a && a[1].some((g) => beaten(k, g)), a?.[1].filter((g) => beaten(k, g)) ?? [], "beaten in a planetary war"); });
add("20.21", "release", "mixed", "Begs for initiation and does not get it: the lord of renunciation is robbed of its rays or looked at by others.", (k) => { const a = abbot(k); return hit(k, a && (k.combust(a[0]) || k.seenBy(a[0]).length), a ? [a[0], ...k.seenBy(a[0])] : []); });
add("20.22", "release", "mixed", "Becomes an ascetic.", (k) => hit(k, LORDS[third(k, "Mo")] === "Sa" && k.sees("Ma", "Mo") && k.sees("Sa", "Mo"), ["Mo", "Ma", "Sa"], "the Moon in a drekkana of Saturn"), { name: "Pravrajya" });
add("20.22", "release", "mixed", "Becomes an ascetic.", (k) => hit(k, LORDS[k.nav("Mo")] === "Ma" && k.sees("Sa", "Mo"), ["Mo", "Sa"], "the Moon in a navamsa of Mars"), { name: "Pravrajya" });
add("20.23", "release", "mixed", "Takes initiation without fail, in the order of that planet.", (k) => { const l = k.host("Mo"), s = k.seenBy(l); return hit(k, l !== "Sa" && s.length === 1 && s[0] === "Sa", [l, "Sa"], `${k.name(l)}, host of the Moon, is seen by Saturn alone`); }, { name: "Pravrajya" });
add("20.24", "release fortune", "hard", "Bereft of luck, takes to the monk's life.", (k) => { const l = k.host("Mo"); return hit(k, l !== "Sa" && k.kendra("Sa") && k.able("Sa") && k.sees(l, "Sa") && !k.combust(l), [l, "Sa"], `${k.name(l)}, host of the Moon, looks at a strong Saturn`); }, { name: "Pravrajya" });
add("20.25", "release", "hard", "Becomes an ascetic who knows sorrow.", (k) => those(k, (g) => [1, 10, 12].includes(k.h(g)) && (g === "Mo" ? thin(k) : k.unable(g)) && k.sees("Sa", g) && k.able("Sa"), "weak, and seen by a strong Saturn", ["Su", "Mo", "Ju"]), { name: "Pravrajya" });
add("20.26", "release work", "good", "Becomes lord of the earth, and yet takes initiation, his own master.", (k) => { const up = but(SEVEN, "Sa", "Mo").filter((g) => k.exalted(g)); return hit(k, FAIR_LORDS.includes(LORDS[k.nav("Mo")]) && !thin(k) && k.able("Sa") && k.sees("Sa", "Mo") && up.length >= 1, ["Mo", "Sa", ...up], `the Moon in the navamsa of ${k.signName(k.nav("Mo"))}`); });
add("20.27", "release wealth", "hard", "Lives like a hermit, unhappy and burning with grief, without money or people, finding food and drink with trouble.", (k) => { const l = k.lord(1); return hit(k, l !== "Mo" && k.unable(l) && !thin(k) && k.waxing && k.sees("Mo", l), [l, "Mo"], `${k.name(l)}, lord of the ascendant, is without strength`, "the Moon is bright and growing"); });
add("20.28", "release", "mixed", "Takes initiation.", (k) => hit(k, FAIR_LORDS.includes(LORDS[k.nav("Sa")]) && k.nav("Mo") === 10 && k.sees("Sa", "Mo"), ["Sa", "Mo"], `the Moon in the navamsa of Aquarius, Saturn in that of ${k.signName(k.nav("Sa"))}`), { name: "Pravrajya" });
add("20.29", "release", "mixed", "Takes initiation without fail.", (k) => { const l = k.host("Mo"), rest = but(SEVEN, l); return hit(k, k.joined(...rest) && k.h(l, rest[0]) === 7, SEVEN, `${k.name(l)}, host of the Moon, faces all the rest in one sign`); }, { name: "Pravrajya" });
add("20.37", "release work", "good", "Uproots every ill result and becomes a ruler, initiated and good, at whose feet kings bow.", (k) => { const a = abbot(k), up = SEVEN.filter((g) => k.exalted(g) || (k.own(g) && k.kendra(g))); return hit(k, a && up.length >= 2, [...(a?.[1] ?? []), ...up], "a royal combination stands beside the one for renunciation"); });

// ======== Chapter 21: Nabhasa, the patterns of the whole sky
// Our library's text stops at 21.22, after the second result. The other results are read from verses 23 to 52 of the 1907 edition, and each
// of those rules cites the library verse that defines its pattern.
const within = (k: Kit, houses: number[]) => every(k, SEVEN, houses) && houses.every((h) => k.in(h, "As", SEVEN).length > 0);
const SHAPES: [string, string, "ashraya" | "akriti" | "dala", string, string, string, string | null, (k: Kit) => boolean][] = [
  ["21.21", "Nau", "akriti", "wealth fame character", "mixed", "Lives by water, hopeful, widely famous, cheerful, miserly, strong, greedy and restless.", null, (k) => within(k, range(1, 7))],
  ["21.22", "Kuta", "akriti", "home wealth character", "hard", "Always lives in hills and strongholds, a jailer, without money.", "Untruthful, a cheat, crafty and cruel.", (k) => within(k, range(4, 10))],
  ["21.11", "Chatra", "akriti", "family work fortune", "good", "The shelter of his people, kind, generous, dear to the ruler, of fine mind, happy in the first and last parts of life, a white umbrella over him.", null, (k) => within(k, [7, 8, 9, 10, 11, 12, 1])],
  ["21.11", "Karmuka", "akriti", "work fortune", "hard", "A keeper of prisons who loves the forest, luckless in the middle of life.", "Untruthful, a thief and a cheat.", (k) => within(k, [10, 11, 12, 1, 2, 3, 4])],
  ["21.12", "Yupa", "akriti", "character wealth release", "good", "Guards himself well, generous, rich and happy, given to vows, rule and truth, a person of distinction.", null, (k) => within(k, [1, 2, 3, 4])],
  ["21.12", "Shara", "akriti", "work character", "hard", "Makes arrows, guards prisoners, lives by the hunt and the forest, given to mean crafts.", "Violent and half mad.", (k) => within(k, [4, 5, 6, 7])],
  ["21.12", "Shakti", "akriti", "wealth work rivals", "mixed", "Without money, unsuccessful, unhappy, low and lazy, yet long-lived, skilled in battle, steady and well liked.", null, (k) => within(k, [7, 8, 9, 10])],
  ["21.12", "Danda", "akriti", "children marriage work", "hard", "Poor, cast out by his own people, unhappy, low and a servant.", "Loses children and wife.", (k) => within(k, [10, 11, 12, 1])],
  ["21.13", "Ardha Chandra", "akriti", "fortune work wealth", "good", "Fortunate, leads an army, handsome, dear to the ruler, strong, decked with gems and gold.", null, (k) => [2, 3, 5, 6, 8, 9, 11, 12].some((h) => within(k, range(h, h + 6).map((x) => mod(x - 1, 12) + 1)))],
  ["21.13", "Gada", "akriti", "wealth learning", "good", "Always after honour and money, a giver of sacrifices, skilled in science and song, rich in money, gold and gems.", null, (k) => [[1, 4], [4, 7], [7, 10], [10, 1]].some((p) => within(k, p))],
  ["21.14", "Vajra", "akriti", "fortune rivals health", "mixed", "Happy in the first and last parts of life, brave, well liked, healthy, without luck in the middle and at odds with his own people.", null, (k) => every(k, fair(k), [1, 7]) && filled(k, fair(k), [1, 7]) && every(k, bad(k), [4, 10]) && filled(k, bad(k), [4, 10])],
  ["21.14", "Yava", "akriti", "fortune wealth release", "good", "Keeps vows, rules and good rites, happy and rich in the middle of life, generous, with lasting wealth.", null, (k) => every(k, bad(k), [1, 7]) && filled(k, bad(k), [1, 7]) && every(k, fair(k), [4, 10]) && filled(k, fair(k), [4, 10])],
  ["21.14", "Padma", "akriti", "fame work self", "good", "A ruler of wide fame and many virtues, long-lived, handsome, doing good and shining deeds.", null, (k) => within(k, KENDRA)],
  ["21.14", "Vapi", "akriti", "wealth self", "good", "Clever at gathering treasure, with lasting wealth and happiness, good-looking, glad in all that pleases the eye.", null, (k) => every(k, SEVEN, PANAPHARA) || every(k, SEVEN, APOKLIMA)],
  ["21.15", "Shakata", "akriti", "health marriage work", "hard", "Foolish, lives by carts, poor, without friends or people of his own.", "Sick, with a bad wife.", (k) => within(k, [1, 7])],
  ["21.15", "Vihaga", "akriti", "travel work", "hard", "Fond of wandering, low, a messenger, bold and always fond of quarrel.", "Lives by the pleasures of love.", (k) => within(k, [4, 10])],
  ["21.15", "Hala", "akriti", "work wealth family", "hard", "Eats much, poor, a farmer, unhappy and anxious, left by kin and friends, a servant.", null, (k) => [[2, 6, 10], [3, 7, 11], [4, 8, 12]].some((p) => within(k, p))],
  ["21.15", "Shringataka", "akriti", "marriage work wealth", "good", "Fond of love-quarrels and battle, happy, dear to the ruler, with a lovely wife, rich, and no friend to young women.", null, (k) => within(k, TRIKONA)],
  ["21.16", "Chakra", "akriti", "work fame", "good", "A king whose feet shine with the crown jewels of all the rulers who bow to him.", null, (k) => within(k, [1, 3, 5, 7, 9, 11])],
  ["21.16", "Samudra", "akriti", "wealth work children", "good", "A ruler with much wealth and many jewels, full of pleasures, dear to the people, steady of mind and noble.", null, (k) => within(k, [2, 4, 6, 8, 10, 12])],
  ["21.18", "Rajju", "ashraya", "travel wealth self", "mixed", "Fond of travel, good-looking, earns in foreign countries, cruel and hard by nature.", null, (k) => SEVEN.every((g) => k.mode(g) === 0)],
  ["21.18", "Musala", "ashraya", "wealth fame work", "good", "Has honour, wealth and knowledge, busy in work, dear to rulers, famous, steady of mind and brave.", null, (k) => SEVEN.every((g) => k.mode(g) === 1)],
  ["21.18", "Nala", "ashraya", "self wealth family", "mixed", "A limb too few or too many, gathers money, very skilful, good to kin and good-looking.", null, (k) => SEVEN.every((g) => k.mode(g) === 2)],
  ["21.18", "Mala", "dala", "fortune wealth marriage", "good", "Always foremost in happiness, with vehicles, clothes, money and pleasures, handsome, loved by many women.", null, (k) => KENDRA.filter((h) => k.in(h, "As", fair(k)).length).length >= 3 && !some(k, bad(k), KENDRA).length],
  ["21.18", "Sarpa", "dala", "wealth fortune character", "hard", "Uneven, cruel, without money, always in sorrow, wretched, living on others' food and drink.", null, (k) => KENDRA.filter((h) => k.in(h, "As", bad(k)).length).length >= 3 && !some(k, fair(k), KENDRA).length],
];
const shape = (k: Kit, kind?: string) => SHAPES.filter((x) => (!kind || x[2] === kind) && x[7](k));
for (const [at, name, , topics, tone, says, graver, test] of SHAPES) {
  add(at, topics, tone, says, (k) => hit(k, test(k), SEVEN), { name });
  if (graver) add(at, topics, `hard ${/Loses/.test(graver) ? "loss" : /Sick/.test(graver) ? "illness" : "conduct"}`, graver, (k) => hit(k, test(k), SEVEN), { name });
}
const COUNTS: [string, string, string, string, string | null][] = [
  ["Gola", "wealth learning", "hard", "Poor and lazy, without learning or honour, unclean, always unhappy and wretched.", null],
  ["Yuga", "wealth children family", "hard", "Without money and cast out by people, without children, honour or right conduct.", "A heretic."],
  ["Shula", "wealth rivals character", "mixed", "Sharp, lazy, without money, violent, cast out, yet very brave and known in battle.", null],
  ["Kedara", "work wealth character", "good", "Useful to many, a farmer, truthful, happy, changeable and well off.", null],
  ["Pasha", "work wealth character", "mixed", "Busy in work, a contriver, talks much, with many servants.", "Comes to bonds and is without character."],
  ["Damini", "wealth children learning", "good", "Helpful, owner of herds, rich though simple, with many children and jewels, steady and learned.", null],
  ["Vina", "learning fortune work", "good", "Has friends, speaks well, devoted to science, fond of song and reading, happy, with many servants.", null],
];
const signsHeld = (k: Kit) => new Set(SEVEN.map((g) => k.sign(g))).size;
COUNTS.forEach(([name, topics, tone, says, graver], i) => {
  const when = (k: Kit) => hit(k, signsHeld(k) === i + 1 && !shape(k).length, SEVEN, `the seven planets stand in ${i + 1} sign${i ? "s" : ""}, in no other pattern`);
  add("21.19", topics, tone, says, when, { name });
  if (graver) add("21.19", topics, `hard ${name === "Pasha" ? "loss" : "conduct"}`, graver, when, { name });
});
add("21.7", "fortune gains", "good", "Happiness, gain and good qualities: all planets in signs of one kind, unmixed with another pattern.", (k) => hit(k, shape(k, "ashraya").length && !shape(k, "akriti").length, SEVEN, `${shape(k, "ashraya")[0]?.[1]} pattern`));
add("21.8", "fortune wealth fame", "good", "Glad in his own good luck, paid by the king and dear to him, famous and mostly happy.", (k) => hit(k, shape(k, "akriti").length, SEVEN, `${shape(k, "akriti").map((x) => x[1]).join(" and ")} pattern`));
add("21.9", "fortune wealth", "mixed", "Happiness comes through other people's luck, and life runs on other people's money and fortune.", (k) => hit(k, !shape(k).length, SEVEN, `the planets make no pattern but their number: ${signsHeld(k)} signs`));
add("21.10", "fortune", "mixed", "Sometimes lives by his own luck, sometimes by chance, sometimes by what drops from others: now happiness, now bitter sorrow.", (k) => hit(k, shape(k, "dala").length, SEVEN, `${shape(k, "dala")[0]?.[1]} pattern`));

// ======== Chapter 30: each planet in the twelve houses
const inHouse = (key: string) => (k: Kit) => hit(k, k.h(key.slice(0, 2) as Graha) === +key.slice(2), [key.slice(0, 2) as Graha]);
table(`
30.2|Su1|self character|mixed|Little hair, slow to act, quick to anger, fierce, tall, proud, rough in body and eye, brave, impatient and hard of heart.
30.3|Su2|wealth home health|hard|Has servants and cattle, but loses wealth and comfort, robbed by rulers and thieves; trouble in the mouth.
30.4|Su3|character rivals siblings|good|Valiant, strong, pleasing to people, wise, and breaks wicked opponents.|loss siblings|Loses brothers or sisters.
30.5|Su4|home family mind|hard|Without vehicles or kin, troubled at heart, wastes the father's house and wealth, and serves a bad ruler.
30.6|Su5|children wealth mind|mixed|Intelligent and restless, without comfort, children or money, living by farm, hill and fort.|death longevity|Short-lived.
30.7|Su6|rivals work fame|good|Strong in passion, digestion and body, prosperous, known for good qualities, a ruler or a commander.
30.8|Su7|marriage health|hard|Without lustre, humbled, poor in body, averse to young women and on a wrong road.|illness health|Sick, and tormented by a king's prison.
30.9|Su8|health wealth|hard|Weak-eyed, without money or comfort, burning with separation from those held dear.|death longevity|Short-lived.
30.10|Su9|wealth children fortune father|mixed|Has wealth, children and friends, devoted to gods and Brahmins, at odds with father and wife, and much tried.
30.11|Su10|mind wealth work|good|Great in mind, wealth and strength, with vehicles, kin and children; what he begins succeeds; brave, unassailable and praised.
30.12|Su11|gains work rivals|mixed|Given to saving, strong, disliked, under others yet with obedient servants, without loved ones, and finishes his work.
30.13|Su12|health father|hard|Weak in body and strength, petty, and no friend to his father.|conduct marriage health|One-eyed, fallen from his place, husband of a barren woman.
30.15|Mo2|wealth family|good|Unequalled comfort, friends and money.
30.17|Mo4|home travel mother|good|Has kin, household and vehicles; generous, fond of moving on water, neither lifted up nor cast down by joy and sorrow.
30.18|Mo5|children learning mind|mixed|Not brave; gathers learning, clothes and food; many children, gentle friends, intelligent and sharp.
30.19|Mo6|rivals health|hard|Many enemies, sharp, soft in body, weak in digestion and passion, lazy, troubled by diseases of the belly.
30.21|Mo8|mind health|mixed|Very intelligent and brilliant.|illness health|Body wasted by disease and bonds.
30.22|Mo9|fortune children wealth|good|Serves gods and forefathers, has comfort, wealth, sense and children, and pleases the eyes of young women.
30.23|Mo10|work wealth character|good|Never cast down, busy in work, succeeds in what he begins, rich, pure, very strong, brave and generous.
30.24|Mo11|gains children longevity|good|Rich, with many children, long life and good servants; high-minded, sharp, brave and bright.
30.25|Mo12|health rivals|hard|Disliked, petty, lazy, always humbled, with trouble in the eyes.|birth|Fallen, crippled, and not his father's son.
30.26|Ma1|character health|mixed|Cruel, daring, stubborn, proud and brave, well built, wounded in body, restless.|death longevity|Short-lived.
30.27|Ma2|wealth learning family|hard|Poor, content with bad food, ugly of face, leaning on bad people, without learning.
30.28|Ma3|character fame siblings|mixed|Brave, unassailable, cheerful, a vessel of every virtue, famous, but without brothers.
30.29|Ma4|home family|hard|Without kin, household or vehicles, burning with great sorrows, living in another's house.
30.30|Ma5|children wealth character|hard|Without comfort, wealth or children, unsteady in mind, a tale-bearer, mostly in trouble.|conduct|Wicked, crippled and low.
30.31|Ma6|rivals self|good|Strong in passion and digestion, well built, tall and strong, surpasses his kin and leads.
30.32|Ma7|marriage health|hard|Without lustre, unhappy, burning, dried up in body, on a wrong road.|loss marriage health|The wife dies; he is sick and sinful.
30.33|Ma8|health work|hard|Mostly sick, poor in body, does low work, burning with grief.|death longevity|Short-lived.
30.34|Ma9|work fortune|hard|Unskilled in work, disliked, yet respected by the ruler.|conduct|Kills living things, without religion, very sinful.
30.35|Ma10|work children|good|Busy in work, brave, unassailable, serves great men, happy in children and full of power.
30.36|Ma11|gains wealth children|good|Rich, with pleasures and comfort, brave, with money, grain and children, free from grief.
30.37|Ma12|health rivals|hard|Trouble in the eyes, fierce, an informer, humbled.|loss marriage|Fallen; destroys his wife and comes to bonds.
30.38|Me1|learning self longevity|good|Sound in body and mind, knows time and place, poetry and mathematics, sweet and clever in speech, long-lived.
30.39|Me2|wealth learning|good|Earns by intelligence, enjoys food and drink, speaks finely and lives by good policy.
30.40|Me3|siblings character|mixed|Fond of toil, in want, skilful, with brothers, full of tricks and restless.
30.41|Me4|learning home family|good|Learned, well liked, with vehicles, a good household and good kin.
30.42|Me5|children learning mind|good|Skilled in spells, with many children, learning, happiness and influence, full of joy.
30.43|Me6|rivals health character|hard|Always beaten in dispute and quarrel, lazy, without anger, harsh of speech, much humbled.|illness health|Sick.
30.44|Me7|marriage fame|good|The wife is wise, well dressed, not of very high family, fond of quarrel and rich; he comes to greatness.
30.45|Me8|longevity fame work|good|Of famous name, long-lived, upholds the family, equal to a ruler or a commander.
30.46|Me9|fortune wealth learning|good|Very rich and learned, good in conduct, eloquent, most able and devout.
30.47|Me10|work mind|good|Excellent in mind and deed, succeeds in all he begins, expert, steady, strong, with many ornaments.
30.48|Me11|gains wealth longevity|good|Rich, with obedient servants, mostly happy, with wide pleasures, long life and fame.
30.49|Me12|learning character|mixed|True to his word, eloquent and wise, yet lazy, humbled and in want.|conduct|Cruel.
30.50|Ju1|self longevity character|good|Well built, vigorous, long-lived, acts after thought, wise, steady and noble.
30.51|Ju2|wealth self|good|Rich, eats the best, eloquent, handsome, well spoken, well dressed, blessed in body, generous and fine of face.
30.52|Ju3|siblings character|hard|Much humbled, miserly, always beaten, weak in digestion, ruled by women.|conduct|Does evil.
30.53|Ju4|home family mind|good|Has his own people, household, vehicles, comfort, sense, pleasures and money; foremost, and the grief of his enemies.
30.54|Ju5|children wealth mind|good|Rich in comfort, children and friends, wise, steady, wealthy and happy everywhere.
30.55|Ju6|rivals health marriage|mixed|Weak in digestion and vigour, humbled, lazy, ruled by women, yet destroys enemies and is very famous.
30.56|Ju7|marriage learning fame|good|Well liked, with a lovely wife, greater than his father, a speaker and poet, a leader, wise and very famous.
30.57|Ju8|longevity work|mixed|Long-lived but humbled, a hireling or slave, serves his own people and is wretched.|conduct marriage|Takes pleasure with unclean women.
30.58|Ju9|fortune work learning|good|Serves gods and forefathers, learned, well liked, a king's minister or a leader, and foremost.
30.59|Ju10|work wealth fame|good|Succeeds in what he begins, honoured, full of means and welfare, with comfort, money, people, vehicles and fame.
30.60|Ju11|longevity gains|good|Life beyond measure, steady, with many vehicles and servants, good, not very learned and without many children.
30.61|Ju12|work character|hard|Lazy, hated by people, without speech, broken by fate, always in service.
30.62|Ve1|self longevity marriage|good|Lovely in eye, face and body, happy, long-lived, timid, a delight to the eyes of young women.
30.63|Ve2|wealth|good|Plenty of food, drink and money, the finest pleasures and good speech.
30.64|Ve3|wealth marriage siblings|mixed|Comfortable and rich, ruled by women, miserly, slow to act, without good fortune or household.
30.65|Ve4|home family|good|Has kin, friends and comfort, handsome, rich in vehicles and household, charming, never in want, well liked.
30.66|Ve5|children wealth work|good|Rich in comfort, children and friends, fond of love, of great unbroken wealth, a minister or judge.
30.67|Ve6|rivals marriage wealth|hard|Much disliked by women, with many enemies, left by wealth and distressed.|conduct|Very low.
30.68|Ve7|marriage fortune|good|Joy from a very beautiful wife, much good fortune, and a life without quarrel.
30.69|Ve8|longevity wealth|good|Long-lived, of matchless comfort, rich, equal to a ruler, pleased anew at every moment.
30.70|Ve9|fortune marriage wealth|good|Well grown, rich, generous, with wife, comfort and friends, devoted to gods, guests and teachers.
30.71|Ve10|work fame wealth|good|Has gardens, wealth, comfort, love, honour, money and fame, very sensible and well known.
30.72|Ve11|gains|good|Good-looking servants, much income and freedom from every grief.
30.73|Ve12|marriage character|mixed|Lazy, comfortable, stout, eats well, skilled in the service of the bed, ruled by women.|conduct|Fallen from his place.
30.75|Sa2|wealth travel family|mixed|Distorted of face, enjoys wealth, without people, does justice; later goes abroad and there has people, vehicles and pleasures.
30.76|Sa3|character mind|good|Dark, well kept in body, with lazy servants, brave, fond of giving, of wide understanding.
30.77|Sa4|home mind health|hard|Troubled at heart, without kin, vehicles, money, sense or comfort, sickly as a child, with coarse nails and hair.
30.78|Sa5|children mind|hard|Without comfort, children or friends, without judgement, given to frenzy and always wretched.
30.79|Sa6|rivals character|mixed|Strong passion, good body, brave, eats much, uneven in character, worn by many enemies.
30.80|Sa7|marriage wealth health|hard|Always unwell, without money, badly dressed.|loss marriage|The wife dies; he is sinful and does low work.
30.81|Sa8|health work|hard|Never begins anything.|death longevity health|Burns with leprosy and fistula, and lives a short life.
30.82|Sa9|fortune siblings children|hard|Little money, without brothers, children or comfort.|conduct|Without religion, and torments others.
30.83|Sa10|work wealth mind|good|Rich, wise, brave, a minister or commander, leader of a band, town or village.
30.84|Sa11|longevity gains work|good|Long-lived, of lasting wealth, brave, lives by a craft, free from sickness, rich in money and people.
30.85|Sa12|wealth rivals|hard|Crippled, talkative, squint-eyed, spends much and is greatly humbled.|conduct|Fallen, pitiless and shameless.`, inHouse, { kind: "house" });
const sunRise = (s: number) => (k: Kit) => hit(k, k.h("Su") === 1 && k.sign("Su") === s, ["Su"]);
add("30.2", "health", "hard illness", "Spotted eyes: the Sun rises in Cancer.", sunRise(3), { kind: "house" });
add("30.2", "health", "hard illness", "Dimness of sight: the Sun rises in Aries.", sunRise(0), { kind: "house" });
add("30.2", "health", "hard illness", "Blind at night: the Sun rises in Leo.", sunRise(4), { kind: "house" });
add("30.2", "wealth children", "hard loss", "Struck by poverty and loses children: the Sun rises in Libra.", sunRise(6), { kind: "house" });
add("30.14", "self wealth character", "good", "Foremost in kindness, looks, wealth, pleasure and virtue.", (k) => hit(k, k.h("Mo") === 1 && [0, 1, 3].includes(k.sign("Mo")), ["Mo"]), { kind: "house" });
add("30.14", "mind health", "hard illness", "Frenzied, low, deaf, crippled or dumb, above all when the Moon is waning.", (k) => hit(k, k.h("Mo") === 1 && ![0, 1, 3].includes(k.sign("Mo")), ["Mo"], k.waxing ? "the Moon is waxing" : "the Moon is waning"), { kind: "house" });
add("30.15", "wealth", "good", "Lord of very great wealth, and sparing of speech: the Moon is full.", (k) => hit(k, k.h("Mo") === 2 && full(k), ["Mo"], "the Moon is full"), { kind: "house" });
add("30.16", "siblings character learning", "good", "The support of brothers, cheerful and brave, a gatherer of learning, clothes and food.", (k) => hit(k, k.h("Mo") === 3 && !k.unable("Mo") && !thin(k), ["Mo"], "the Moon is strong"), { kind: "house" });
add("30.19", "longevity", "hard death", "Short-lived: the Moon in the sixth is thin.", (k) => hit(k, k.h("Mo") === 6 && thin(k), ["Mo"], "the Moon is thin"), { kind: "house" });
add("30.20", "marriage self", "good", "Gentle, unassailable, happy, well built and loving.", (k) => hit(k, k.h("Mo") === 7 && k.waxing, ["Mo"], "the Moon is waxing"), { kind: "house" });
add("30.20", "marriage health", "hard illness", "Body wasted by want and disease.", (k) => hit(k, k.h("Mo") === 7 && !k.waxing, ["Mo"], "the Moon is in the dark half"), { kind: "house" });
add("30.21", "longevity", "hard death", "Short-lived: the Moon in the eighth is thin.", (k) => hit(k, k.h("Mo") === 8 && thin(k), ["Mo"], "the Moon is thin"), { kind: "house" });
add("30.74", "work fame", "good", "Lord of a land or a town, equal to a king: Saturn rises in exaltation or in its own sign.", (k) => hit(k, k.h("Sa") === 1 && k.strong("Sa"), ["Sa"]), { kind: "house" });
add("30.74", "health wealth work", "hard", "Troubled by sorrow and sickness in childhood, then poor, driven by work, unclean and lazy: Saturn rises in another's sign.", (k) => hit(k, k.h("Sa") === 1 && !k.strong("Sa"), ["Sa"]), { kind: "house" });
/** 30.86: what each house stands for, and the topic it feeds. */
const MEANS: [Topic, string][] = [["self", "body and self"], ["wealth", "wealth and family"], ["siblings", "courage and brothers"], ["home", "home, kin and comfort"], ["children", "children and understanding"], ["rivals", "enemies and wounds"],
  ["marriage", "marriage"], ["longevity", "death and hidden trouble"], ["fortune", "fortune and right conduct"], ["work", "work and standing"], ["gains", "gains"], ["gains", "loss and spending"]];
MEANS.forEach(([t, what], i) => {
  const h = i + 1, upside = DUSTHANA.includes(h), held = (k: Kit, gs: Graha[], others: Graha[]) => hit(k, k.in(h, "As", gs).length && !k.in(h, "As", others).length, k.in(h, "As", gs));
  const g = h === 8 ? " death" : "";
  add("30.86", t, upside ? "hard" + g : "good", upside ? `Brings on ${what}: a gentle planet in this house feeds it.` : `Feeds ${what}: a gentle planet stands in this house.`, (k) => held(k, fair(k), bad(k)), { kind: "house" });
  add("30.86", t, upside ? "good" + g : "hard", upside ? `Destroys ${what}: a hard planet in this house wears it away.` : `Wears away ${what}: a hard planet stands in this house.`, (k) => held(k, bad(k), fair(k)), { kind: "house" });
});

// ======== Chapter 31: two planets together in an angle. 31.61 is read as the seventh, as the order of the chapter requires
const pairAt = (key: string) => (k: Kit) => { const [a, b, h] = key.split(" "); return hit(k, k.only(a as Graha, b as Graha) && k.h(a as Graha) === +h, [a as Graha, b as Graha]); };
table(`
31.2|Su Mo 1|father mother wealth|hard|Burns with sorrow over mother and father, without honour, children or money, humbled and unhappy.
31.3|Su Mo 4|home children wealth|hard|Without joy of kin or children, poor and very dull by nature.
31.4|Su Mo 7|marriage children|hard|Without friends or children, always humbled by young women, and wretched.
31.5|Su Mo 10|work rivals self|mixed|Well built, head of a force, passionate and kingly, pitiless, uneven in conduct, and wears down all enemies.
31.6|Su Ma 1|character rivals|mixed|Bilious, a hero in great battles, angry, wounded in body, cruel, crafty and harsh.
31.7|Su Ma 4|home wealth|hard|Without kin, people or money, shut out from every comfort, shaken and hated on all sides.
31.8|Su Ma 7|marriage travel|hard|Worn by the grief of separation from a wife, always humbled on account of women, fond of going abroad.
31.9|Su Ma 10|work|hard|What he begins bears no fruit; a hireling, always anxious, serves a great ruler, unsteady.
31.10|Su Me 1|mind longevity|good|Wise, talks a great deal, hard of limb, fond of brave men, sensible and long-lived.
31.11|Su Me 4|fame learning wealth|good|Equal to a ruler, famous, takes to poetry, rich as the god of wealth; stout, with a bent nose.
31.12|Su Me 7|marriage work|mixed|True to his word, not greedy, without the joys of love; deals out blows and bonds.|conduct|A killer and a thief.
31.13|Su Me 10|work fame|good|Famous in three worlds, lord of elephants and horses, a ruler; but not when either is in its fall.
31.14|Su Ju 1|work learning wealth|good|Full of good qualities, a minister or commander, good, with learning, wealth and pleasures, and famous.
31.15|Su Ju 4|learning family|good|Given to scripture, policy and poetry, pleasant, rich in people, sweet of speech and quiet in conduct.
31.16|Su Ju 7|marriage father wealth|mixed|Ruled by a woman through passion, at odds with the father, rich in gold, gems, silver and pearls, well built.
31.17|Su Ju 10|work fame|good|Even one born in a despised family becomes a ruler with fame, comfort, honour and wealth.
31.18|Su Ve 1|character marriage|hard|Fond of quarrel, ill-mannered, unclean in habits, very unhappy, low, and left by money and wife.
31.19|Su Ve 4|home work|hard|Serves others, burns with grief, hated by people and poor.
31.20|Su Ve 7|marriage wealth travel|hard|Humbled by women, without money, large of body, disliked, wanders in hills and forests.
31.21|Su Ve 10|work learning wealth|good|Given to business and law, a king's minister, skilled in sciences and arts, with wealth, vehicles and comfort.
31.22|Su Sa 1|character|hard|Of low livelihood and always unclean of mind.|birth mother|Son of a woman of ill name, and sinful.
31.23|Su Sa 4|home wealth|hard|Low, marked by poverty and humbled even by his own kin.
31.24|Su Sa 7|marriage wealth|hard|Slow, lazy and unlucky, left by wife and money, fond of hunting and very foolish.
31.25|Su Sa 10|work travel wealth|hard|A hireling in foreign lands; the money he sometimes earns from a ruler is stolen by thieves.
31.26|Mo Ma 1|work health|mixed|A ruler, sharp by nature, overcome by disorders of blood, fire and bile.
31.27|Mo Ma 4|home wealth children|hard|Distressed, without money, comfort, children or kin.
31.28|Mo Ma 7|character marriage|hard|Petty, greedy for others' money, talks a great deal, untruthful and jealous.
31.29|Mo Ma 10|work wealth|good|Surrounded by horses, elephants, foot soldiers and wealth, and full of valour.
31.30|Mo Me 1|mind self|good|Happy, clever and strong, well liked, handsome, talkative and very able.
31.31|Mo Me 4|home family wealth|good|With kin, friends, children, comfort, power, gold, horses and jewels, and well liked.
31.32|Mo Me 7|fame work learning|good|Powerful, approved by the ruler or a ruler himself, famous, a fine poet, graceful.
31.33|Mo Me 10|work wealth|mixed|Proud, rich, very famous, a king's minister; unhappy at the end of life and without kin.
31.34|Mo Ju 1|work self family|good|A ruler, broad and full of chest, with many children, friends and wives, well built, dear to kin.
31.35|Mo Ju 4|work home learning|good|A minister or equal to a king, with comfort and kin, great wealth and a mind at home in many sciences.
31.36|Mo Ju 7|marriage learning wealth|good|Very wise, a ruler, skilled in arts, a trader, dear to the king, rich and prosperous.
31.37|Mo Ju 10|learning fame wealth|good|Has learning, charity, wealth, honour and fame, gentle, long-armed, and all bow to him.
31.38|Mo Ve 1|self marriage|mixed|Lovely in body, approved by elders, with garlands, clothes and scents.|conduct marriage|Takes joy in courtesans.
31.39|Mo Ve 4|home marriage wealth|good|Happy with women, earns by travel on water, dear to people, rich in pleasures.
31.40|Mo Ve 7|marriage children|mixed|Attached to many young women, not rich and without many sons; father of daughters, intelligent, with a ruler's ways.
31.41|Mo Ve 10|work fame|good|Honour, command and wealth are his; a king's minister, famous, patient, with many people.
31.42|Mo Sa 1|character work|hard|A servant, harsh, greedy, low, sleepy and lazy.|conduct|Wicked and sinful.
31.43|Mo Sa 4|work home|good|Lives by water, pearls, gems, ships or digging; foremost, and approved by people.
31.44|Mo Sa 7|fame marriage|mixed|A great man of cities, villages and towns, honoured by the ruler, without a wife.
31.45|Mo Sa 10|rivals fame work|good|Crushes enemies with many horses, famous, a ruler of men.|birth mother|Son of a woman of ill name.
31.47|Ma Me 1|work character|mixed|Violent, skilled in work with fire, labours at metals, a messenger and keeper of secrets.
31.48|Ma Me 4|home family wealth|mixed|Without kin but with friends, with money, food, pleasures and vehicles, turned away by his own people.
31.49|Ma Me 7|travel marriage work|hard|Wanders from country to country, does others' work, humbled by low people, fond of dispute.|loss marriage|The first wife dies.
31.50|Ma Me 10|work character|mixed|Leads an army, brave, crafty, very cruel, liked by the ruler and steady.
31.51|Ma Ju 1|work fame|good|A minister, foremost in virtue, winning renown in matters of right, always full of energy.
31.52|Ma Ju 4|home mind|good|Rich in kin and friends, steady of mind, happy, serves the ruler, devoted to gods and teachers.
31.53|Ma Ju 7|marriage travel|mixed|Roams hills, forts, waters and forests, has good kin, is brave, and is without a wife.
31.54|Ma Ju 10|work fame wealth|good|A ruler of wide fame, with much money, many people and a large household, able in work.
31.55|Ma Ve 1|marriage wealth|hard|Loses money on account of women and is not long-lived.|conduct marriage|Given to courtesans, bad in deeds.
31.56|Ma Ve 4|home children mind|hard|Without kin, children or friends, tormented in mind and burnt by many sorrows.
31.57|Ma Ve 7|marriage|hard|Comes to great sorrow on account of women.|conduct marriage|Greedy for women, bad in conduct and base.
31.58|Ma Ve 10|work learning fame|good|A teacher of weapons, sensible, with learning, money, clothes and garlands, famous, a king's minister.
31.59|Ma Sa 1|rivals mother|mixed|Wins in battle, at odds with the mother, with waning fortune.|death longevity|Short-lived.
31.60|Ma Sa 4|home|hard|Without food, drink or comfort, left by his own people and by friends.|conduct|Sinful.
31.61|Ma Sa 7|marriage children health|hard|Without wife, comfort or children, wretched, sick and given to vices.
31.62|Ma Sa 10|work wealth|mixed|Gets money from the ruler, and for a great offence is punished by him; untruthful.
31.63|Me Ju 1|self learning work|good|Fine in body and character, learned, honoured by the ruler, lord of a district, with vehicles, comfort and pleasures.
31.64|Me Ju 4|home marriage|good|With kin, friends and comfort, good wife, money and luck, able, approved by the ruler.
31.65|Me Ju 7|marriage rivals|good|With a good wife, enemies destroyed, many people, friends, money and strength, rising above his father's house.
31.66|Me Ju 10|work fame|good|A king's minister or a king, with honour, command and fame, given to the meaning of scripture and courteous.
31.67|Me Ve 1|learning fame self|good|Well built, learned, dear to the good, honoured by the ruler, very blessed, devoted to gods and Brahmins, famous.
31.68|Me Ve 4|home children work|good|With children, friends and kin, well liked, a minister or ruler, full of welfare.
31.69|Me Ve 7|marriage wealth|good|Surrounded by many good young women, with pleasures, money and power, happy, approved by rulers.
31.70|Me Ve 10|work|good|Wise in policy, a ruler and good; leans on no low person, succeeds in what he begins, and is able.
31.71|Me Sa 1|self wealth|hard|Unclean of body, left by learning, money and vehicles, with waning fortune.|death longevity|Sinful and short-lived.
31.72|Me Sa 4|home|hard|Without food, drink or kin, scorned among his own people, foolish, without friends.
31.73|Me Sa 7|work character|hard|A rich man's hireling, foolish, does good to others, yet not good himself, very unclean, untruthful.
31.74|Me Sa 10|rivals work wealth|good|Has quieted every enemy, rich in his own people, friends, vehicles and money, honours Brahmins, teachers and gods.
31.75|Ju Ve 1|self work|good|Of beautiful body and a ruler; even one of a Brahmin family is obliging and equal to a king.
31.76|Ju Ve 4|home rivals wealth|good|Has quieted every enemy, rich in his own people, friends, vehicles and money, honours Brahmins, teachers and gods.
31.77|Ju Ve 7|marriage wealth fame|good|With a good wife, jewels and money, father of daughters, happy and famous, with fine vehicles and pleasures.
31.78|Ju Ve 10|work wealth fame|good|Lord of the earth, with honour, command and wide wealth, many servants, much money and good character.
31.79|Ju Sa 1|character wealth learning|mixed|Proud and lazy, harsh, well born, learned, given to money, a little happy, and wicked.
31.80|Ju Sa 4|home health work|good|A king's minister, healthy, rising by victory, with kin and friends, rich in affection and happy.
31.81|Ju Sa 7|marriage wealth father|hard|Loses money through the enmity of a woman; brave, given to vices, crafty, ill-looking, greedy for the father's money, foolish.
31.82|Ju Sa 10|work wealth|good|Dear to a king or a ruler himself, with few children, steady, with herds, many vehicles and money.
31.83|Ve Sa 1|marriage wealth|mixed|Takes joy with every woman, handsome, with comfort, money and pleasures, many servants, yet burning with grief.
31.84|Ve Sa 4|home wealth|good|Gains money from friends and kind deeds from kin, and comes close to the ruler.
31.85|Ve Sa 7|marriage wealth fame|good|Gains fine women, comforts, money, fame, all prosperity and lands.
31.86|Ve Sa 10|work fame|good|Free from every conflict, famous in the world, of distinguished deeds, and a king's minister.`, pairAt, { kind: "pair" });
add("31.46", "fortune", "good", "The Moon brings mostly good: gentle planets stand with it in an angle.", (k) => { const g = k.with("Mo", KIND); return hit(k, k.kendra("Mo") && g.length && !k.with("Mo", ["Ma", "Sa"]).length, ["Mo", ...g]); }, { kind: "pair" });
add("31.46", "work", "good", "Leads an army: the Moon is in the tenth with Mars or Saturn, or seen by them.", (k) => { const g = (["Ma", "Sa"] as Graha[]).filter((x) => k.touch(x, "Mo")); return hit(k, k.h("Mo") === 10 && g.length, ["Mo", ...g]); });

// ======== Chapter 32: the house of fortune
/** 32.2: the ninth is counted from the ascendant or from the Moon, whichever sign is the stronger; a sign is strong (3.25) when its lord, Jupiter or Mercury is in it or looks at it. */
const force = (k: Kit, s: number) => [...new Set<Graha>([LORDS[s], "Ju", "Me"])].filter((g) => k.touch(g, s)).length;
const fateFrom = (k: Kit): X => (force(k, k.sign("Mo")) > force(k, k.c.ascSign) ? "Mo" : "As");
const fate = (k: Kit) => k.at(9, fateFrom(k));
const fateWord = (k: Kit) => `house of fortune: ${k.signName(fate(k))}, ninth from the ${fateFrom(k) === "As" ? "ascendant" : "Moon"}, which is the stronger`;
const luck = (k: Kit, ok: unknown, by: Graha[], ...facts: string[]) => hit(k, ok, by, fateWord(k), ...facts);
add("32.4", "fortune home", "good", "Fortune bears fruit in the native land: the house of fortune is joined or seen by its own lord.", (k) => { const l = LORDS[fate(k)]; return luck(k, k.touch(l, fate(k)), [l]); }, { kind: "lord" });
add("32.4", "fortune travel", "mixed", "Fortune bears fruit in another land: the house of fortune is joined or seen by others and not by its lord.", (k) => { const l = LORDS[fate(k)], g = k.touching(fate(k)); return luck(k, !g.includes(l) && g.length, [l, ...g]); }, { kind: "lord" });
add("32.5", "fortune fame", "good", "Ranks among the best of people: a strong planet in the third, fifth or first looks at the house of fortune.", (k) => { const g = SEVEN.filter((x) => [1, 3, 5].includes(k.h(x, fateFrom(k))) && k.able(x) && k.sees(x, fate(k))); return luck(k, g.length, g); });
const jup = (key: string) => (k: Kit) => { const by = planets(key), all = k.seenBy("Ju"); return luck(k, k.sign("Ju") === fate(k) && all.length === by.length && by.every((g) => all.includes(g)), ["Ju", ...by], `Jupiter is seen by ${k.names(by)} alone`); };
add("32.6", "fortune work", "good", "Becomes a minister: Jupiter stands in the house of fortune.", (k) => luck(k, k.sign("Ju") === fate(k), ["Ju"]), { kind: "house" });
table(`
32.6|Su|fortune work|good|Equal to a king.
32.6|Mo|fortune self|good|Full of pleasures and handsome.
32.6|Ma|fortune wealth|good|Has a share of gold.
32.7|Me|fortune wealth|good|Wealthy.
32.7|Ve|fortune wealth home|good|Has cattle, vehicles and money.
32.7|Sa|fortune wealth|good|Has fixed property, asses and buffaloes.
32.8|Su Ma|fortune wealth character|good|Has power, jewels, gold and daring, foremost in valour, with vehicles and a household.
32.9|Su Mo|fortune family fame marriage|good|Very prosperous, dear to father and mother, famous, equal to a king, with many wives.
32.10|Su Me|fortune marriage learning|good|Graceful, handsome, well liked, with a fine wife, ornaments and money, learned in poetry and art, wise.
32.11|Su Ve|fortune wealth|good|Fond of feasts and gatherings, owns cows, buffaloes, goats and elephants, and is courteous.
32.12|Su Sa|fortune work fame|good|Head of a country, town or guild, famous, wise, virtuous, rich, a treasurer given to saving.
32.13|Mo Ma|fortune work|good|Leads an army, prosperous, or a minister, with many kinds of comfort and well liked.
32.14|Mo Me|fortune home mind|good|Enjoys the best houses and beds, brilliant, patient as the earth and very intelligent.
32.15|Mo Ve|fortune wealth children|mixed|Rich, busy in work, brave, without sons.|conduct marriage|Has other men's wives.
32.16|Mo Sa|fortune travel character|mixed|Full of pride, long-lived, fond of foreign lands, given to dispute, untruthful, short of virtue.
32.17|Ma Me|fortune learning character|good|Very wise, of excellent character and qualities, learned, true to his word, well dressed.
32.18|Ma Ve|fortune wealth learning travel|mixed|Rich and learned, goes abroad, full of goodness, very able, and cruel.
32.19|Ma Sa|fortune character travel|hard|Low, a tale-bearer, hated, goes abroad and keeps unsteady company.
32.20|Me Ve|fortune learning|good|Knows crafts, of excellent character, learned, well liked, true to his word, well dressed.
32.21|Me Sa|fortune learning character|good|Well liked, learned, a speaker, graceful, brave, happy and courteous.
32.22|Ve Sa|fortune work wealth|good|Goes before great rulers and kingdoms, rich in money.`, jup, { kind: "look" });
add("32.23", "fortune work", "good", "Becomes a king: Jupiter in the house of fortune is seen by the lord of that sign.", (k) => { const l = LORDS[fate(k)]; return luck(k, k.sign("Ju") === fate(k) && l !== "Ju" && k.sees(l, "Ju"), ["Ju", l]); });
add("32.24", "fortune work self", "good", "Of the finest looks, virtuous, brilliant, a ruler of great wealth: every planet looks at Jupiter in the house of fortune.", (k) => luck(k, k.sign("Ju") === fate(k) && but(SEVEN, "Ju").every((g) => k.sees(g, "Ju")), SEVEN));
const atFate = (k: Kit, among = SEVEN) => k.inSign(fate(k), among);
add("32.25", "fortune work longevity", "good", "Strong gentle planets here give a kingdom, land, money and grain, and lengthen life and right conduct.", (k) => { const g = atFate(k, fair(k)).filter((x) => k.able(x)); return luck(k, g.length, g); }, { kind: "house" });
add("32.26", "fortune wealth fame", "hard", "Weak, poor, unclean and without good name: hard planets in a foe's sign or their fall hold the house of fortune, unseen by gentle ones.", (k) => { const g = atFate(k, bad(k)).filter((x) => k.fallen(x) || k.inFoeSign(x)); return luck(k, g.length && !fairOn(k, g[0] ?? "As").length, g); }, { kind: "house" });
add("32.27", "fortune", "good", "Excellent: a hard planet holds the house of fortune as its own sign, and the good is greater still when gentle ones look.", (k) => { const g = atFate(k, bad(k)).filter((x) => k.own(x)); return luck(k, g.length, g); }, { kind: "house" });
add("32.28", "fortune work", "good", "Born to be a chief ruler: the full Moon holds the house of fortune while Mars, Saturn or Mercury is strong.", (k) => { const g = (["Ma", "Sa", "Me"] as Graha[]).filter((x) => k.able(x)); return luck(k, full(k) && k.sign("Mo") === fate(k) && g.length, ["Mo", ...g]); });
add("32.29", "fortune wealth", "good", "Rich in money and gold, and eminent: a planet stands exalted in the house of fortune.", (k) => { const g = atFate(k).filter((x) => k.exalted(x)); return luck(k, g.length, g); }, { kind: "house" });
add("32.29", "fortune work rivals", "good", "A ruler of godlike lustre and fair fame, with every enemy destroyed: gentle planets look at one exalted in the house of fortune.", (k) => { const g = atFate(k).filter((x) => k.exalted(x) && fairOn(k, x).length); return luck(k, g.length, [...g, ...g.flatMap((x) => fairOn(k, x))]); });
const fated = (key: string) => (k: Kit) => luck(k, k.only(...planets(key)) && k.sign(planets(key)[0]) === fate(k), planets(key));
table(`
32.30|Su Mo|fortune wealth health|mixed|Rich, well liked, fond of quarrel, with trouble in the eyes.|death longevity|Short-lived.
32.31|Su Ma|fortune character work|mixed|Full of many sorrows, fond of quarrel, fierce, brave, dear to the ruler and able.
32.32|Su Me|fortune rivals health|hard|Able, unhappy, with many opponents, seized by many diseases.
32.33|Su Ju|fortune wealth father|good|Wealthy, noble, very brave and long-lived, with a rich father.
32.34|Su Ve|fortune health|mixed|Sickly in body, fond of scents, garlands, ornaments and finery.
32.35|Su Sa|fortune wealth father|mixed|Rich, troubled in the eyes, given to quarrel.|death longevity father|Short-lived, with a sick father.
32.36|Mo Ma|fortune wealth|mixed|Prosperous, but marked by wounds and crippled in body.|death mother|The mother dies.
32.37|Mo Me|fortune learning fame|good|Knows the sciences, learned, a man of the best sort, of many words, famous; weak in body.
32.38|Mo Ju|fortune wealth|good|Of the front rank, rich in luck and money, happy everywhere, steady.
32.39|Mo Ve|fortune marriage|mixed|Sickly, prosperous, under a minister; has a stepmother.|women marriage|Husband of an unchaste woman.
32.40|Mo Sa|fortune character|hard|Drawn to a far-off religion.|birth mother|Sinful; the mother has fallen from her family.
32.41|Ma Me|fortune learning|good|A leader, always anxious, well liked, with pleasures, skilled in the sciences.
32.42|Ma Ju|fortune wealth health|mixed|Has money and grain and is honoured, but sickly, tired and scarred by wounds.
32.43|Ma Ve|fortune travel marriage|hard|Fond of foreign lands, given to dispute, cruel, at odds with women, ungrateful and false.
32.44|Ma Sa|fortune wealth family|hard|Money and comfort lost, without his own people.|conduct marriage|Sinful, unclean in ways, given to others' wives.
32.45|Me Ju|fortune learning wealth|good|Knows the sciences, learned, rich, sweet of speech, knows the arts, powerful and great.
32.46|Me Ve|fortune learning fame|good|Famous, very learned, steady, well liked, able in speech, fond of policy.
32.47|Me Sa|fortune wealth health|mixed|Sickly yet rich, with loved ones, able, disliked by the good, full of stories.
32.48|Ju Ve|fortune work longevity|good|A lord of men, long-lived, well spoken, with every kind of comfort.
32.49|Ju Sa|fortune wealth health|mixed|Has money and jewels, honoured, sickly, always without his own people.
32.50|Ve Sa|fortune children work|good|Sickly in body, but with many children, dear to the ruler, famous and of good character.
32.52|Su Mo Ma|fortune father mother|hard|Scarred, rough, petty, hated and violent.|death father mother|The father dies and the mother is lost in childhood.
32.53|Su Mo Me|fortune character|mixed|Womanish in shape, very unhappy, hated by all, yet valiant and truthful.
32.54|Su Mo Ju|fortune wealth|good|A person of the best sort, with vehicles, money and comfort.
32.55|Su Mo Ve|fortune wealth marriage|mixed|Loses all money and comfort in quarrels with women; approved by the ruler, wise in policy, sweet of speech.
32.56|Su Mo Sa|fortune work rivals|hard|Strong, fierce in conduct, a servant of others, hated by people.
32.57|Su Ma Me|fortune character travel|mixed|Sweet of speech, angry as a snake, set on battle, harsh, lives away from home.
32.58|Su Ma Ju|fortune marriage|good|Always active, worships gods and forefathers, has a good wife and many virtues.
32.59|Su Ma Ve|fortune character|hard|Fond of quarrel, well born, unsteady and disliked.|conduct|Dishonours girls.
32.60|Su Ma Sa|fortune father character|hard|Daring, very petty, hated by people, fond of lies, cruel.|loss father|Fatherless in childhood.
32.61|Su Me Ju|fortune wealth work|good|Blessed with fortune and money, well liked, dear to the ruler, well dressed and very steady.
32.62|Su Me Ve|fortune self rivals|good|Bright and handsome, his enemies worn away, equal to a ruler and a man of substance.
32.63|Su Me Sa|fortune travel|hard|Lives away from home, able, very bold.|conduct marriage|Given to others' wives, sinful, lying and drunken.
32.64|Su Ju Ve|fortune learning work|good|Very learned, handsome, lord of many lands, brave, of fine mind and wise.
32.65|Su Ju Sa|fortune work wealth|good|A king of great valour, rich, full of virtues.
32.66|Su Ve Sa|fortune wealth|hard|Without lustre, unclean, punished by the ruler, without means, foolish.
32.67|Mo Ma Me|fortune wealth|mixed|Comes to hold money, gold and jewels, but in early life is burnt by the loss of everything.
32.68|Mo Ma Ju|fortune learning|good|Master of his senses, wise, devoted to teachers and gods, with learning and money, well liked.
32.69|Mo Ma Ve|fortune marriage|hard|Scarred or ill-looking, dear to women and ruled by them; a young woman wastes his substance.
32.70|Mo Ma Sa|fortune mother|hard|Petty, and the lowest of men.|loss mother|Cast off by the mother in childhood, the mother's line destroyed.
32.71|Mo Me Ju|fortune family learning work|good|Makes his family grow; a teacher with many friends, a ruler of many means.
32.72|Mo Me Ve|fortune character|good|Glad and honoured, with many friends, gentle and peace-making; has a stepmother.
32.73|Mo Me Sa|fortune character rivals|hard|Cruel in conduct, unclean, mean of mind, turns from battle, wretched.
32.74|Mo Ju Ve|fortune work|good|Equal to a king, and a king if born in a king's family.
32.75|Mo Ju Sa|fortune character learning|good|Sweet of speech, true to vows, good in character, famous, skilled in every science.
32.76|Mo Ve Sa|fortune work fame|good|Lives by farming and cares for women, free from sin, his work done, known in the world.
32.77|Ma Me Ju|fortune work learning|good|Brilliant, free from grief, learned, steady in speech, distinguished, lord of a province.
32.78|Ma Me Ve|fortune work fame|good|Lord of many lands, famous, honoured by kings, fierce, and true to the good.
32.79|Ma Me Sa|fortune character|hard|Ruled by darkness, a stranger to every science, lost in others' arguments.|conduct|Clever at cheating others.
32.80|Me Ju Ve|fortune work learning|good|Like a god, clear, famous, lord of men, learned and devout.
32.81|Me Ve Sa|fortune mind|good|Intelligent, bright, lovely in speech and happy.
32.82|Ju Ve Sa|fortune wealth self|good|Plenty of food, drink and money, well liked, happy and handsome.
32.83|Su Mo Ma Me|fortune travel|good|A person of the best sort, goes abroad, always content.
32.84|Su Mo Ma Ju|fortune wealth learning|good|Rich, skilled in learning, well liked and approved by the ruler.
32.85|Su Mo Ma Ve|fortune marriage work|mixed|Clever at tricks, content with his own wife, does much low work.
32.86|Su Mo Ma Sa|fortune character|hard|A tale-bearer, does much low work.|conduct|A cheat of bad character.
32.87|Su Mo Me Ju|fortune work|good|Foremost, unshaken, honoured by kings and cheerful.
32.88|Su Mo Me Ve|fortune wealth character|good|Lord of wealth, righteous, prosperous, sweet of speech and calm.
32.89|Su Mo Me Sa|fortune character|hard|Keeps low company and is wretched.|conduct|Always set on taking others' property.
32.90|Su Ma Me Ju|fortune marriage|good|Worships gods and forefathers, with a good wife and many virtues.
32.91|Su Ma Me Ve|fortune rivals wealth|mixed|Harsh, well liked, daring, without money, his means eaten up by enemies.
32.92|Su Ma Me Sa|fortune wealth|hard|His treasure is lost and he is always wretched.|conduct marriage|Given to others' wives.
32.93|Su Ma Ju Ve|fortune rivals|hard|Hated by people, tormented by thirst, unsteady of mind.|conduct|Dishonours girls.
32.94|Su Ma Ju Sa|fortune character|mixed|Without comfort, always active, fierce, valiant and of great strength.
32.95|Su Me Ju Ve|fortune wealth work|good|A person of the best sort, with money, gold and power.
32.96|Su Me Ju Sa|fortune rivals|hard|Without money, hated, does low work.|conduct marriage|Sinful, given to others' wives.
32.97|Su Me Ve Sa|fortune wealth fame|good|Well liked, with money, devoted to truth, known in the world.
32.98|Su Ju Ve Sa|fortune character|good|True to vows, good in speech, devoted to teachers, Brahmins and guests.
32.99|Mo Ma Me Ju|fortune wealth mother|mixed|Rich in household and money.|loss mother|Parted from the mother in childhood.
32.100|Mo Ma Me Ve|fortune release fame|good|A famous ascetic, eloquent, very generous, set on the next world, of great wisdom.
32.101|Mo Ma Me Sa|fortune character|hard|Turned away from life, wretched, petty, clever at tricks.|conduct marriage|Given to others' wives.
32.102|Mo Ma Ju Ve|fortune work learning|good|Continues a line of kings, a leader, very brave, rich in learning and money, famous, approved by people.
32.103|Mo Ma Ju Sa|fortune|hard|Tormented by thirst, fond of quarrel, without good luck or household.
32.104|Mo Ma Ve Sa|fortune character|hard|Harsh, and without clean habits.|conduct|Sinful and deceitful.
32.105|Mo Me Ju Ve|fortune wealth learning|good|Rich, devoted to right conduct, well known in the arts.
32.105a|Mo Me Ju Ve|fortune work fame|good|Wise, born of rulers, a leader with very great wealth, handsome and famous.
32.105b|Mo Me Ju Ve|fortune fame|good|To be known as the best of men in the world.
32.106|Mo Me Ju Sa|fortune wealth|good|Of excellent policy, prosperous, knows statecraft, well dressed.
32.107|Mo Me Ve Sa|fortune mind|good|Intelligent, fierce, expert in the ways of people, blessed.
32.108|Mo Ju Ve Sa|fortune rivals|mixed|Full of tricks, fierce, not to be beaten among men, steady.
32.109|Ma Me Ju Sa|fortune rivals|good|The enemy worn away; fierce in battle and very steady.
32.110|Ma Me Ve Sa|fortune travel wealth|good|Goes to foreign lands, of good character, with money and devotion.
32.111|Ma Ju Ve Sa|fortune wealth character|hard|Left by money, petty, without pity or strength.
32.112|Me Ju Ve Sa|fortune travel wealth|mixed|Given to dispute and slander of others, earns his money in foreign lands.`, fated, { kind: "pair" });
add("32.113", "fortune wealth work", "good", "Trusted, rich and a ruler: three or more planets with Mercury among them hold the house of fortune.", (k) => { const g = atFate(k); return luck(k, g.length >= 3 && g.includes("Me"), g); }, { kind: "pair" });
add("32.114", "fortune health family", "hard", "Mostly sick, ill-looking, without people and wretched: three or more planets hold the house of fortune without Jupiter and Mercury.", (k) => { const g = atFate(k); return luck(k, g.length >= 3 && !g.includes("Ju") && !g.includes("Me"), g); }, { kind: "pair" });
add("32.114", "fortune", "hard loss", "Tormented by bonds: three or more planets hold the house of fortune without Jupiter and Mercury.", (k) => { const g = atFate(k); return luck(k, g.length >= 3 && !g.includes("Ju") && !g.includes("Me"), g); }, { kind: "pair" });

// ======== Chapter 33: work, from the tenth
/** 33.2, 33.65: the tenth is counted from the ascendant or from the Moon, whichever sign is the stronger. */
const work = (k: Kit) => k.at(10, fateFrom(k));
const workWord = (k: Kit) => `house of work: ${k.signName(work(k))}, tenth from the ${fateFrom(k) === "As" ? "ascendant" : "Moon"}, which is the stronger`;
add("33.2", "work", "good", "Work grows: the lord of the house of work is strong.", (k) => { const l = LORDS[work(k)]; return hit(k, k.able(l), [l], workWord(k)); }, { kind: "lord" });
add("33.2", "work", "hard", "Work shrinks: the lord of the house of work is weak.", (k) => { const l = LORDS[work(k)]; return hit(k, k.unable(l), [l], workWord(k)); }, { kind: "lord" });
const ground = (at: string, says: string, signs: number[]) => add(at, "work", "mixed", says, (k) => hit(k, signs.includes(work(k)), [], workWord(k)), { kind: "sign" });
ground("33.5", "Work is found in wet country, by river, lake or sea: a watery sign is the house of work.", WATER);
ground("33.5", "Work is found among people, in village and town: a human sign is the house of work.", HUMAN);
ground("33.5", "Work is found in fields, pasture and forest: a four-footed sign is the house of work.", BEAST);
ground("33.5", "Work is found in dry waste and among holes in the ground: a creeping sign is the house of work.", [7]);
const tenthFromMoon = (key: string) => (k: Kit) => { const g = planets(key); return hit(k, k.only(...g) && k.h(g[0], "Mo") === 10, g, `tenth from the Moon in ${k.signName(k.sign("Mo"))}`); };
table(`
33.8|Su|work wealth character|good|Succeeds in what he begins, rich, of the finest mettle, a ruler, lofty, a shelter to people, well fed.
33.9|Ma|work character travel|hard|Given to daring deeds, lives on the border, greedy for pleasures, cruel, with a hunter's ways.
33.10|Me|work learning wealth fame|good|Learned, rich, well read, leads rulers, famous, a master of many crafts and wise.
33.11|Ju|work wealth fame|good|Gains his ends, righteous and rich, of the finest conduct, a king's minister, famous.
33.12|Ve|work wealth|good|Well liked, graceful, wealthy, succeeds in what he begins, and is honoured by rulers.
33.13|Sa|work health children|hard|Sickly, without means, full of sorrow, without children, always uneasy at his work.
33.14|Su Ma|work health|mixed|An astrologer, reader of marks or logician who works for others, often with cough and wasting.
33.15|Su Me|work wealth|good|A merchant with clothes and ornaments, or one who lives by water.
33.16|Su Ju|work fame|good|Succeeds in what he begins, honoured by kings, steady, brave and very famous.
33.17|Su Ve|work marriage wealth|good|Leans on his own people, prospers through women, well liked and dear to the ruler.
33.18|Su Sa|work wealth|hard|A hireling, wretched and mean, robbed by thieves, full of idle talk, who meets with blows and bonds.
33.19|Ma Me|work rivals|good|With many opponents, knows weapons and the arts, lives by skill, a great hero.
33.20|Ma Ju|work wealth|good|Leads an army, gets money from friends and lives blessed under their protection.
33.21|Ma Ve|work travel wealth|mixed|Lives abroad by trade in gold, pearls and the like, or through women.
33.22|Ma Sa|work health|hard|Daring, petty, busy at work, and with a sickness.
33.23|Me Ju|work wealth fame|good|Rich, honoured by a great king, very righteous, famous, the leader of a group.
33.24|Me Ve|work learning wealth|good|Has friends, learning, wife, money and comfort; a king's minister or lord of a district.
33.25|Me Sa|work learning|good|A potter, or a well-known teacher, or a copier and writer of books.
33.26|Ju Ve|work learning|good|Serves the best of kings, a chief of Brahmins, free from grief, a teacher of learning, able.
33.27|Ju Sa|work|mixed|Low, set on helping others, of growing effort, with a settled place and steady undertakings.
33.28|Ve Sa|work|mixed|A painter, a dealer in perfume, a healer, or a maker of dyes and powders.
33.29|Su Ma Me|work fame|good|Blessed, the best of men, equal to a ruler and honoured by everyone.
33.30|Su Ma Ju|work rivals wealth|good|Well liked, a destroyer of enemies, full of prosperity.
33.31|Su Ma Ve|work character|hard|Cruel, given to daring.|conduct work|Very clever at taking others' wealth.
33.32|Su Ma Sa|work character|hard|Dull and given to cruel work.|conduct|Sinful and bad in conduct.
33.33|Su Me Ju|work learning self|good|Learned, good-looking, very righteous, dear to kin.
33.34|Su Me Ve|work fame|good|Famous, righteous, free from anger, never humbled, rich in good luck and household.
33.35|Su Me Sa|work character health|hard|Cruel, unsteady, without character, wounded by weapon or fire.
33.36|Su Ju Ve|work learning wealth|good|Well liked, earns by learning, loves what is right, always has pleasures.
33.37|Su Ju Sa|work fame|mixed|Mostly honoured by people, steady, but a breaker of good conduct.
33.38|Su Ve Sa|work character|hard|Greedy, very unsteady, parted from all people.
33.39|Ma Me Ju|work family learning|good|Very righteous, with a large household, learning and money.
33.40|Ma Me Ve|work|good|Delights in fine crafts, a maker of garlands or a goldsmith, loved by everyone.
33.41|Ma Me Sa|work character|hard|Sleepy, unclean and not righteous.|conduct|Very wicked.
33.42|Ma Ju Ve|work wealth|good|Rich and brave, devoted to the worship of gods and Brahmins.
33.43|Ma Ju Sa|work wealth|hard|Without learning, money, people or comfort, a poor creature, crippled and low.
33.44|Ma Ve Sa|work wealth|mixed|A minister, the best of men, rich, busy in many works, given to a faith not his own.
33.46|Me Ju Sa|work learning wealth|good|Given to writing and poetry, rich, with many obedient servants, fond of travel, good-looking.
33.47|Me Ve Sa|work travel|good|Skilled, a wrestler, lives abroad, always busy and self-controlled.
33.48|Ju Ve Sa|work learning character|good|Learned, loves what is right, kind and truthful.
33.50|Su Ma Me Ju|work character|good|Brave, wounded in body, generous, busy in every work.
33.51|Su Ma Me Ve|work|mixed|Makes garlands, writes, or works at painting.
33.52|Su Ma Me Sa|work wealth|good|Has money, vehicles and elephants.
33.53|Su Me Ju Ve|work children|good|Gentle, with excellent sons and ploughland, even if the livelihood itself is despised.
33.54|Su Me Ju Sa|work character|hard|Skilled in tricks and cruel.|conduct|Given to cheating others.
33.55|Su Me Ve Sa|work|good|Hard, well liked, eloquent and given to ploughing.
33.56|Su Ju Ve Sa|work travel|mixed|Lives away from home and is active in many ways.
33.57|Ma Me Ju Ve|work rivals|good|Able, clever, brave and not to be beaten in battle.
33.58|Ma Me Ju Sa|work rivals|mixed|Unclean, set on battle, and brings his enemies to ruin.
33.59|Ma Me Ve Sa|work learning|good|Rich in learning, brave and broad of body.
33.60|Ma Ju Ve Sa|work family wealth|good|Steady, with family and wealth.
33.61|Me Ju Ve Sa|work mind|good|Calm of mind, of fine intelligence, dear to people.`, tenthFromMoon, { kind: "house" });
const trio45: Graha[] = ["Me", "Ju", "Ve"];
add("33.45", "work wealth", "good", "Many desired things: Mercury, Jupiter and Venus stand tenth from the Moon in a sign of Venus.", (k) => hit(k, k.only(...trio45) && k.h("Ve", "Mo") === 10 && k.own("Ve"), trio45), { kind: "house" });
add("33.45", "work health", "hard illness", "Sickness comes with the gains: Mercury, Jupiter and Venus stand tenth from the Moon in a sign not of Venus.", (k) => hit(k, k.only(...trio45) && k.h("Ve", "Mo") === 10 && !k.own("Ve"), trio45), { kind: "house" });
const hardTenth = (k: Kit) => k.in(10, "Mo", bad(k));
add("33.62", "work", "mixed", "A physician, a priest or an astrologer, and fierce: hard planets tenth from the Moon are seen by gentle ones.", (k) => { const g = hardTenth(k), by = g.length ? fairOn(k, g[0]) : []; return hit(k, by.length, [...g, ...by]); }, { kind: "house" });
add("33.62", "work", "hard conduct", "Given to cheating others: hard planets tenth from the Moon are seen by gentle ones.", (k) => { const g = hardTenth(k), by = g.length ? fairOn(k, g[0]) : []; return hit(k, by.length, [...g, ...by]); }, { kind: "house" });
add("33.63", "work", "good", "What the planets tenth from the Moon promise comes out well: gentle planets alone look at them.", (k) => { const g = k.in(10, "Mo", SEVEN), s = k.at(10, "Mo"); return hit(k, g.length && fairOn(k, s).length && !badOn(k, s).length, [...g, ...fairOn(k, s)]); });
add("33.63", "work", "hard", "What the planets tenth from the Moon promise mostly fails: hard planets alone look at them.", (k) => { const g = k.in(10, "Mo", SEVEN), s = k.at(10, "Mo"); return hit(k, g.length && badOn(k, s).length && !fairOn(k, s).length, [...g, ...badOn(k, s)]); });
for (const [from, word] of [["As", "the ascendant"], ["Mo", "the Moon"]] as [X, string][]) {
  const held = (k: Kit, hs: number[]) => hs.flatMap((h) => k.in(h, from, bad(k)));
  add("33.64", "rivals gains", "good", `Hard planets do good here: third or sixth from ${word}.`, (k) => hit(k, held(k, [3, 6]).length, held(k, [3, 6])), { kind: "house" });
  add("33.64", "health", "hard", `Hard planets do harm here: eighth or twelfth from ${word}.`, (k) => hit(k, held(k, [8, 12]).length, held(k, [8, 12])), { kind: "house" });
  add("33.64", "health self", "hard", `Hard planets do most harm here: with ${word}.`, (k) => hit(k, held(k, [1]).filter((g) => g !== from).length, held(k, [1]).filter((g) => g !== from)), { kind: "house" });
}
const LIVING: [string, string][] = [
  ["33.66", "gardens, service, farming, trade in liquids, and errands as a messenger"], ["33.67", "carts, cattle, birds, deer and stores of grain, mostly in dry country"], ["33.68", "trade in goods of the water, pearls, conch and coral, and by writing, reckoning and records"],
  ["33.69", "weapons and fire, the care of women, pearls and counting, or by hunting"], ["33.70", "armour, gems, stone, gold and silver, and by farming, cattle and the grain trade"], ["33.71", "carts, gems, gold and the sale of perfume, and by music, craft and writing"],
  ["33.73", "teaching, changing gold, and trade of every kind: cattle, buffaloes, goods of the water, grain, roots and fruit"], ["33.75", "the company of women, ploughing, service of the ruler, healing, ironwork and grain, or by theft"], ["33.77", "a king's ministry, keeping forts, cattle, horses, timber, omens, machines, reckoning and healing"],
  ["33.78", "goods of the water, with great wealth, and by beds, garden planting and medicines"], ["33.79", "weapons, fire, breaking, digging and theft, or by carrying loads with shoulder and arm"], ["33.80", "weapons, water, the care of women, and the sale of horses"]];
LIVING.forEach(([at, says], s) => add(at, "work", "mixed", `Lives by ${says}.`, (k) => hit(k, work(k) === s, [], workWord(k)), { kind: "sign" }));
const GIVER: [Graha, string, string][] = [["Su", "the father", "father"], ["Mo", "the mother", "mother"], ["Ma", "enemies", "rivals"], ["Me", "friends", "family"], ["Ju", "brothers", "siblings"], ["Ve", "women", "marriage"], ["Sa", "servants", "work"]];
for (const [g, who, topic] of GIVER) add("33.81", `wealth ${topic}`, "good", `Money comes through ${who}: ${g === "Su" || g === "Mo" ? "the " : ""}${{ Su: "Sun", Mo: "Moon", Ma: "Mars", Me: "Mercury", Ju: "Jupiter", Ve: "Venus", Sa: "Saturn", Ra: "", Ke: "" }[g]} stands tenth from the ascendant or the Moon.`, (k) => hit(k, k.h(g) === 10 || k.h(g, "Mo") === 10, [g], `house ${k.h(g, "Mo")} from the Moon`), { kind: "house" });
add("33.82", "wealth gains", "good", "Money comes in many ways: strong planets hold the first, second and eleventh.", (k) => { const s = (h: number) => k.in(h, "As", SEVEN).filter((g) => k.able(g)); const g = [1, 2, 11].flatMap(s); return hit(k, [1, 2, 11].every((h) => s(h).length), g); });

// ======== Chapter 34: the houses one by one
/** Looks falling on the rising sign. */
table(`
34.1|Su|character father work|mixed|Valiant, short with women, cruel, gains wealth from the father's side and serves a king.
34.2|Mo|character wealth|good|In the power of women, well liked, an ocean of courtesy, of great treasure, soft, and deals in goods of the water.
34.3|Ma|character rivals|mixed|Fond of daring and battle, hot and broken with kin, yet very devoted to what is right; stout in the private parts.
34.4|Me|learning work fame|good|Full of craft, art and learning, of wide mind, and a maker of fame and honour.
34.5|Ju|character fame|good|Devoted to worship, vows and restraint, honoured by rulers, of known fame, among good people, teachers and guests.
34.6|Ve|self wealth|good|Youthful, good-looking, with pleasure, money and comfort.|conduct marriage|Much in the company of courtesans.
34.7|Sa|self mind marriage|hard|Worn by loads, roads and sickness, angry, joined to an older woman, without comfort, unclean and foolish.`, (key) => (k) => hit(k, k.sees(key as Graha, "As"), [key as Graha], rising(k)), { kind: "look" });
add("34.8", "self wealth work", "good", "Every comfort, money and mostly the ruler's love: the lord of the rising sign looks at it, and even a hard planet does good so.", (k) => { const l = k.lord(1); return hit(k, k.sees(l, "As"), [l], rising(k)); }, { kind: "look" });
add("34.9", "self", "hard", "Bare of every gift but what the rising sign gives by itself: no planet looks at it.", (k) => hit(k, !k.seenBy("As").length, [], rising(k)), { kind: "look" });
add("34.10", "self wealth", "good", "Mostly brings comfort and money: two or more planets look at the rising sign, a gentle one among them.", (k) => { const g = k.seenBy("As"); return hit(k, g.length > 1 && fairOn(k, "As").length, g); }, { kind: "look" });
add("34.10", "self", "hard", "Not what the wise wish for: only hard planets look at the rising sign.", (k) => { const g = k.seenBy("As"); return hit(k, g.length && !fairOn(k, "As").length, g); }, { kind: "look" });
add("34.11", "self work", "good", "Becomes a ruler: every planet looks at the rising sign.", (k) => hit(k, k.seenBy("As").length + k.in(1, "As", SEVEN).filter((g) => g === k.lord(1)).length === 7 && k.seenBy("As").length >= 6, k.seenBy("As")), { kind: "look" });
add("34.12", "self work", "good", "Birth of a ruler free from care: three gentle planets rise.", (k) => { const g = k.in(1, "As", fair(k)); return hit(k, g.length >= 3, g); }, { kind: "house" });
add("34.12", "self health", "hard", "Beset by sickness, fear and grief, a great eater, slighted by everyone: three hard planets rise.", (k) => { const g = k.in(1, "As", bad(k)); return hit(k, g.length >= 3, g); }, { kind: "house" });
add("34.13", "work marriage longevity health character", "good", "A minister, a judge or a ruler, husband to many women, long-lived, free from sickness and fear, good and happy.", (k) => { const g = some(k, fair(k), [6, 7, 8]); return hit(k, filled(k, fair(k), [6, 7, 8]) && ![6, 7, 8].some((h) => k.in(h, "As", bad(k)).length || badOn(k, k.at(h)).length), g, "no hard planet joins or sees them"); }, { name: "Lagnadhi" });
// the second house
const spoils = (k: Kit, h: number, gs: Graha[]) => gs.filter((g) => k.touch(g, k.at(h)));
add("34.15", "wealth", "hard", "Destroys money: the Sun, Mars and Saturn stand in the second or look at it.", (k) => { const g = spoils(k, 2, ["Su", "Ma", "Sa"]); return hit(k, g.length === 3, g); });
add("34.15", "wealth", "hard", "Destroys money all the more: a hard planet holds the second and the thin Moon looks at it.", (k) => { const g = k.in(2, "As", ["Su", "Ma", "Sa"]); return hit(k, g.length && thin(k) && k.sees("Mo", k.at(2)), [...g, "Mo"]); });
add("34.16", "wealth health", "hard illness", "Skin trouble and poverty: the Sun and Mars stand in the second.", (k) => hit(k, every(k, ["Su", "Ma"], [2]), ["Su", "Ma"]));
add("34.16", "wealth", "good", "Great wealth: Saturn alone in the second is seen by Mercury.", (k) => hit(k, k.only("Sa") && k.h("Sa") === 2 && k.sees("Me", "Sa"), ["Sa", "Me"]));
add("34.17", "wealth", "hard", "Leaves without money: the Sun in the second is seen by Saturn.", (k) => hit(k, k.h("Su") === 2 && k.sees("Sa", "Su"), ["Su", "Sa"]));
add("34.17", "wealth", "good", "Well placed for money: the Sun in the second is seen by others and not by Saturn.", (k) => { const g = k.seenBy("Su"); return hit(k, k.h("Su") === 2 && g.length && !g.includes("Sa"), ["Su", ...g]); });
add("34.17", "wealth", "good", "Money of many kinds: gentle planets stand in the second.", (k) => { const g = k.in(2, "As", fair(k)); return hit(k, g.length, g); }, { kind: "house" });
add("34.18", "wealth", "hard", "Poverty: Jupiter in the second is seen by Mercury.", (k) => hit(k, k.h("Ju") === 2 && k.sees("Me", "Ju"), ["Ju", "Me"]));
add("34.18", "wealth", "hard", "All money is lost: Mercury in the second is seen by the Moon.", (k) => hit(k, k.h("Me") === 2 && k.sees("Mo", "Me"), ["Me", "Mo"]));
add("34.19", "wealth", "hard", "Money earned before is lost and other income is blocked: the thin Moon in the second is seen by Mercury.", (k) => hit(k, k.h("Mo") === 2 && thin(k) && k.sees("Me", "Mo"), ["Mo", "Me"]));
add("34.20", "wealth", "good", "Gives much money: Venus in the second is seen by the Moon.", (k) => hit(k, k.h("Ve") === 2 && k.sees("Mo", "Ve"), ["Ve", "Mo"]));
add("34.20", "wealth", "good", "Gives money always: Venus in the second is seen by a gentle planet.", (k) => { const g = but(fairOn(k, "Ve"), "Mo"); return hit(k, k.h("Ve") === 2 && g.length, ["Ve", ...g]); });
// the third house
const HARSH: Graha[] = ["Su", "Ma", "Sa"];
add("34.21", "siblings", "hard loss", "Loses brothers and sisters: the third is a hard planet's sign and holds only hard planets.", (k) => { const g = k.in(3, "As", SEVEN); return hit(k, HARSH.includes(k.lord(3)) && g.length && g.every((x) => k.hard(x)), g, k.putLord(3)); });
add("34.21", "siblings", "good", "Best for brothers and sisters: the third is a gentle planet's sign and holds only gentle planets.", (k) => { const g = k.in(3, "As", SEVEN); return hit(k, !HARSH.includes(k.lord(3)) && g.length && g.every((x) => k.soft(x)), g, k.putLord(3)); });
/** Navamshas of a house already passed at the degree of the ascendant. */
const passed = (k: Kit) => Math.floor((k.deg("As") * 9) / 30 + 1e-9);
add("34.22", "siblings", "mixed", "As many brothers and sisters as the navamshas already passed in the third house.", (k) => hit(k, passed(k) > 0 && !k.seenBy(k.at(3)).length, [], `${passed(k)} passed, and no planet looks at the third`), { kind: "division" });
add("34.22", "siblings", "good", "Many brothers and sisters: several planets look at the third house.", (k) => { const g = k.seenBy(k.at(3)); return hit(k, g.length >= 2, g); }, { kind: "look" });
add("34.23", "siblings", "hard loss", "Destroys the brothers and sisters born: Saturn in the third is seen by Mars.", (k) => hit(k, k.h("Sa") === 3 && k.sees("Ma", "Sa"), ["Sa", "Ma"]));
add("34.23", "siblings", "good", "Brothers and sisters always thrive: Venus in the third is seen by Jupiter.", (k) => hit(k, k.h("Ve") === 3 && k.sees("Ju", "Ve"), ["Ve", "Ju"]));
// children: the fifth house
const houseNav = (k: Kit, h: number) => (k.nav("As") + 9 * (h - 1)) % 12;
const navWord = (k: Kit, h: number) => `navamsa of the ${["", "first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth", "eleventh", "twelfth"][h]} house: ${k.signName(houseNav(k, h))}`;
/** The house falls in the division (navamsa) of one of these lords. */
const inPart = (k: Kit, h: number, ...gs: Graha[]) => gs.includes(LORDS[houseNav(k, h)]);
add("34.25", "children", "good", "Children are sure: the fifth is a gentle planet's sign, or holds or is seen by gentle planets.", (k) => { const s = k.at(5), g = k.touching(s, fair(k)); return hit(k, FAIR_LORDS.includes(LORDS[s]) ? g.length || !k.in(5, "As", bad(k)).length : g.length >= 2, g, k.putLord(5)); });
add("34.25", "children", "hard", "Children do not come: the fifth is a hard planet's sign and no gentle planet joins or sees it.", (k) => { const s = k.at(5); return hit(k, HARSH.includes(LORDS[s]) && !k.touching(s, fair(k)).length, [], k.putLord(5)); });
add("34.26", "children", "good", "A child of his own body: the fifth, from the ascendant or the Moon, is a gentle sign in Jupiter's navamsa or seen by gentle planets.", (k) => { const s = k.at(5, fateFrom(k)), g = fairOn(k, s); return hit(k, FAIR_LORDS.includes(LORDS[s]) && (g.length >= 2 || (fateFrom(k) === "As" && inPart(k, 5, "Ju"))), g, `fifth from the ${fateFrom(k) === "As" ? "ascendant" : "Moon"}: ${k.signName(s)}`); });
add("34.27", "children", "good", "As many children as the navamshas passed in the fifth: its navamsa is a gentle planet's.", (k) => hit(k, passed(k) && inPart(k, 5, ...FAIR_LORDS) && !badOn(k, k.at(5)).length, [], `${passed(k)} passed`, navWord(k, 5)), { kind: "division" });
add("34.27", "children", "good", "Twice as many children as the navamshas passed in the fifth: its navamsa is a gentle planet's and gentle planets look at it.", (k) => { const g = fairOn(k, k.at(5)); return hit(k, passed(k) && inPart(k, 5, ...FAIR_LORDS) && g.length, g, `${passed(k)} passed`, navWord(k, 5)); }, { kind: "division" });
add("34.27", "children", "hard", "Children come with trouble: the navamsa of the fifth is a hard planet's and hard planets look at the house.", (k) => { const g = badOn(k, k.at(5)); return hit(k, inPart(k, 5, ...HARSH) && g.length, g, navWord(k, 5)); }, { kind: "division" });
const fifth = (k: Kit) => k.at(5);
const quiet = (k: Kit, s: number, ...gs: Graha[]) => gs.every((g) => !k.sees(g, s));
add("34.28", "children", "mixed birth", "A son raised on his wife by a kinsman: the fifth is in Saturn's sign and part, seen by Mercury and not by Jupiter, Mars or the Sun.", (k) => hit(k, LORDS[fifth(k)] === "Sa" && inPart(k, 5, "Sa") && k.sees("Me", fifth(k)) && quiet(k, fifth(k), "Ju", "Ma", "Su"), ["Me"], k.putLord(5), navWord(k, 5)));
add("34.28", "children", "mixed birth", "A son raised on his wife by a kinsman: the fifth is in Mercury's sign and part, seen by Saturn and not by Jupiter, Mars or the Sun.", (k) => hit(k, LORDS[fifth(k)] === "Me" && inPart(k, 5, "Me") && k.sees("Sa", fifth(k)) && quiet(k, fifth(k), "Ju", "Ma", "Su"), ["Sa"], k.putLord(5), navWord(k, 5)));
add("34.29", "children", "mixed", "An adopted son: the fifth is Saturn's sign, holds Saturn, and the Moon looks at it.", (k) => hit(k, k.h("Sa") === 5 && k.own("Sa") && k.sees("Mo", "Sa"), ["Sa", "Mo"]));
add("34.29", "children", "mixed", "A son got by purchase: the fifth is Mercury's sign, holds Mercury, and the Moon looks at it.", (k) => hit(k, k.h("Me") === 5 && k.own("Me") && k.sees("Mo", "Me"), ["Me", "Mo"]));
add("34.30", "children", "mixed", "A grown boy taken as a son: Saturn is in the fifth, which falls in a seventh part of Mars, and no other planet looks.", (k) => { const s = vargaSign(7, mod(k.lon("As") + 120, 360)); return hit(k, k.h("Sa") === 5 && LORDS[s] === "Ma" && !k.seenBy("Sa").length, ["Sa"], `seventh part of the fifth: ${k.signName(s)}`); }, { kind: "division" });
add("34.31", "children", "hard birth", "A son born of the lowest: the Sun is in the fifth, which falls in Saturn's part, and Mars looks at it.", (k) => hit(k, k.h("Su") === 5 && inPart(k, 5, "Sa") && k.sees("Ma", "Su"), ["Su", "Ma"], navWord(k, 5)), { kind: "division" });
const lone = (k: Kit, g: Graha, by: Graha) => k.sees(by, g) && k.seenBy(g).length === 1;
add("34.32", "children", "hard birth", "A son secretly got: the Moon is in the fifth in a navamsa of Mars, seen by Saturn alone.", (k) => hit(k, k.h("Mo") === 5 && LORDS[k.nav("Mo")] === "Ma" && lone(k, "Mo", "Sa"), ["Mo", "Sa"]), { kind: "division" });
add("34.33", "children", "mixed birth", "Takes in a son cast off by his parents: Mars is in the fifth in a part of Saturn, seen by the Sun.", (k) => hit(k, k.h("Ma") === 5 && LORDS[k.nav("Ma")] === "Sa" && k.sees("Su", "Ma"), ["Ma", "Su"]), { kind: "division" });
add("34.34", "children", "mixed birth", "A son by a wife who had been married before: the Moon in Saturn's part is in the fifth with Saturn, seen by Venus and the Sun.", (k) => hit(k, every(k, ["Mo", "Sa"], [5]) && LORDS[k.nav("Mo")] === "Sa" && k.sees("Ve", "Mo") && k.sees("Su", "Mo"), ["Mo", "Sa", "Ve", "Su"]), { kind: "division" });
add("34.35", "children", "mixed birth", "A son born to an unmarried girl: the Moon is in the seventh or the fifth, joined or seen by the Sun.", (k) => hit(k, [5, 7].includes(k.h("Mo")) && k.touch("Su", "Mo"), ["Mo", "Su"]));
add("34.36", "children", "mixed birth", "A son by a bride already with child: the fifth is in a part of the Sun or the Moon, holds both, and Venus alone looks.", (k) => hit(k, every(k, ["Su", "Mo"], [5]) && inPart(k, 5, "Su", "Mo") && lone(k, "Su", "Ve"), ["Su", "Mo", "Ve"], navWord(k, 5)), { kind: "division" });
add("34.37", "children", "hard", "Without a son: strong hard planets hold the fifth in a hard planet's sign, unseen by gentle ones.", (k) => { const g = k.in(5, "As", bad(k)).filter((x) => k.able(x)); return hit(k, g.length && HARSH.includes(k.lord(5)) && !fairOn(k, fifth(k)).length, g); });
add("34.38", "children", "mixed birth", "Children by servant women: the fifth falls in a navamsa of Venus and Venus looks at it.", (k) => hit(k, inPart(k, 5, "Ve") && k.sees("Ve", fifth(k)), ["Ve"], navWord(k, 5)), { kind: "division" });
add("34.39", "children", "good", "Mostly daughters: the fifth is in a part of Venus or the Moon, and one of them joins or sees it.", (k) => { const g = k.touching(fifth(k), ["Ve", "Mo"]); return hit(k, inPart(k, 5, "Ve", "Mo") && g.length, g, navWord(k, 5)); }, { kind: "division" });
add("34.39", "children", "good", "Mostly daughters: the fifth is an even sign in an even navamsa.", (k) => hit(k, fifth(k) % 2 === 1 && houseNav(k, 5) % 2 === 1, [], k.putLord(5), navWord(k, 5)), { kind: "division" });
add("34.39", "children", "good", "Mostly sons: the fifth is an odd sign in an odd navamsa, untouched by Venus and the Moon.", (k) => hit(k, fifth(k) % 2 === 0 && houseNav(k, 5) % 2 === 0 && !k.touching(fifth(k), ["Ve", "Mo"]).length, [], k.putLord(5), navWord(k, 5)), { kind: "division" });
add("34.40", "children family", "hard loss", "The line ends with him: the Moon is in the tenth, Venus in the seventh, and hard planets in the fourth.", (k) => { const g = k.in(4, "As", bad(k)); return hit(k, k.h("Mo") === 10 && k.h("Ve") === 7 && g.length, ["Mo", "Ve", ...g]); });
add("34.41", "children", "hard loss", "Each son is lost as he is born: Mars is in the fifth, and neither Jupiter nor Venus looks.", (k) => hit(k, k.h("Ma") === 5 && quiet(k, fifth(k), "Ju", "Ve"), ["Ma"]));
add("34.41", "children", "hard loss", "The first son is lost: Mars is in the fifth, seen by Jupiter or Venus.", (k) => { const g = k.seenBy("Ma"); return hit(k, k.h("Ma") === 5 && (g.includes("Ju") || g.includes("Ve")) && g.length < 6, ["Ma", ...g.filter((x) => x === "Ju" || x === "Ve")]); });
add("34.42", "children wealth family", "hard", "Without money, people or comfort: hard planets hold the fifth.", (k) => { const g = k.in(5, "As", bad(k)); return hit(k, g.length && !k.in(5, "As", fair(k)).length, g); }, { kind: "house" });
add("34.42", "health", "hard illness", "Crippled in body: Mars holds the fifth.", (k) => hit(k, k.h("Ma") === 5, ["Ma"]), { kind: "house" });
add("34.42", "health", "hard illness", "The body burns with diseases: Saturn holds the fifth.", (k) => hit(k, k.h("Sa") === 5, ["Sa"]), { kind: "house" });
add("34.42", "children wealth", "good", "Rich in comfort, plenty and money: Jupiter, Mercury or Venus holds the fifth.", (k) => { const g = k.in(5, "As", KIND); return hit(k, g.length, g); }, { kind: "house" });
// enemies: the sixth
add("34.43", "rivals", "hard", "Brings enemies: Mars in the sixth is seen by Saturn.", (k) => hit(k, k.h("Ma") === 6 && k.sees("Sa", "Ma"), ["Ma", "Sa"]));
add("34.43", "rivals", "mixed", "Some fear of enemies, never too great: Mars in the sixth is joined or seen by gentle planets.", (k) => { const g = k.touching("Ma", fair(k)); return hit(k, k.h("Ma") === 6 && g.length, ["Ma", ...g]); });
add("34.44", "rivals", "mixed", "As many enemies as there are planets in the sixth.", (k) => { const g = k.in(6, "As", SEVEN); return hit(k, g.length, g, `${g.length} in the sixth`); }, { kind: "house" });
// marriage: the seventh
const seventh = (k: Kit) => k.at(7);
add("34.45", "marriage", "good", "Marries, and the partner takes after the planet: gentle planets hold the seventh, its sign or part, or look at it.", (k) => { const g = k.touching(seventh(k), FAIR_LORDS); return hit(k, g.length >= 2, g, k.putLord(7)); });
add("34.46", "marriage", "hard loss", "The partner is lost: hard planets hold the seventh from the stronger of ascendant and Moon, and no gentle planet joins or sees it.", (k) => { const s = k.at(7, fateFrom(k)), g = k.inSign(s, bad(k)); return hit(k, g.length && !k.touching(s, fair(k)).length, g, `seventh from the ${fateFrom(k) === "As" ? "ascendant" : "Moon"}`); });
add("34.46", "marriage", "mixed women", "The wife has been married before: the Moon and Saturn are together in the seventh.", (k) => hit(k, every(k, ["Mo", "Sa"], [7]), ["Mo", "Sa"]));
add("34.47", "marriage", "mixed", "As many marriages as the navamshas passed in the seventh, or as the planets that look at it.", (k) => { const g = k.seenBy(seventh(k)); return hit(k, passed(k) > 1 && g.length > 1 && !inPart(k, 7, "Su", "Ma"), g, `${passed(k)} passed`, `${g.length} looking`); }, { kind: "division" });
add("34.47", "marriage", "good", "One wife only: the seventh falls in a navamsa of the Sun or Mars.", (k) => hit(k, inPart(k, 7, "Su", "Ma"), [], navWord(k, 7)), { kind: "division" });
add("34.47", "marriage", "good", "One wife only: Jupiter and Mercury are in the seventh.", (k) => hit(k, every(k, ["Ju", "Me"], [7]), ["Ju", "Me"]));
add("34.48", "marriage", "mixed", "Mostly more wives than one: the seventh is in a part of the Moon or Venus and they join or see it, above all Venus.", (k) => { const g = k.touching(seventh(k), ["Mo", "Ve"]); return hit(k, inPart(k, 7, "Mo", "Ve") && g.length, g, navWord(k, 7)); }, { kind: "division" });
add("34.48", "marriage", "mixed", "Mostly more wives than one: the Moon and Venus are both in the seventh.", (k) => hit(k, every(k, ["Mo", "Ve"], [7]), ["Mo", "Ve"]));
add("34.49", "marriage", "good", "The wife is of his own standing: Jupiter or Venus holds the seventh.", (k) => { const g = k.in(7, "As", ["Ju", "Ve"]); return hit(k, g.length && k.in(7, "As", SEVEN).length === g.length, g); }, { kind: "house" });
add("34.49", "marriage", "mixed conduct", "The wife is of a lower class: the Sun, Mars, the Moon or Saturn holds the seventh.", (k) => { const g = k.in(7, "As", ["Su", "Ma", "Mo", "Sa"]); return hit(k, g.length && k.in(7, "As", SEVEN).length === g.length, g); }, { kind: "house" });
add("34.49", "marriage", "hard conduct", "Mostly goes to courtesans: Venus holds the seventh, or the Moon, as those of Ketumala say.", (k) => { const g = k.in(7, "As", ["Ve", "Mo"]); return hit(k, g.length, g); }, { kind: "house" });
add("34.50", "marriage", "hard", "Always parted from his wife: Mars holds the seventh.", (k) => hit(k, k.h("Ma") === 7, ["Ma"]), { kind: "house" });
add("34.50", "marriage", "hard death", "The wife dies: Mars in the seventh is seen by Saturn and by no other.", (k) => hit(k, k.h("Ma") === 7 && lone(k, "Ma", "Sa"), ["Ma", "Sa"]));
for (const h of [7, 5, 9]) add("34.51", "marriage health", "hard", `The wife has a bodily defect: Mars and Venus are together in the ${h === 7 ? "seventh" : h === 5 ? "fifth" : "ninth"}.`, (k) => hit(k, every(k, ["Ma", "Ve"], [h]), ["Ma", "Ve"]));
add("34.52", "health marriage", "hard illness", "Husband and wife each have one eye: the Sun and the Moon hold the twelfth and the sixth.", (k) => hit(k, [6, 12].includes(k.h("Su")) && k.h("Mo") === 18 - k.h("Su"), ["Su", "Mo"]));
add("34.53", "marriage children", "hard women", "The wife is barren: Saturn rises, Venus is in the seventh at the seam of two signs, and the fifth has no gentle planet.", (k) => hit(k, k.h("Sa") === 1 && k.h("Ve") === 7 && gandanta(k, "Ve") && !k.in(5, "As", fair(k)).length, ["Sa", "Ve"]));
add("34.54", "marriage children", "hard loss", "Without wife or sons: hard planets hold the first, twelfth and seventh, and the thin Moon the fifth.", (k) => hit(k, filled(k, bad(k), [1, 12, 7]) && k.h("Mo") === 5 && thin(k), ["Mo", ...some(k, bad(k), [1, 7, 12])]));
add("34.55", "marriage", "hard conduct", "Husband and wife are both unfaithful: Venus is in the seventh, in a part of Saturn or Mars, and seen by them.", (k) => hit(k, k.h("Ve") === 7 && inPart(k, 7, "Sa", "Ma") && (k.sees("Ma", "Ve") || k.sees("Sa", "Ve")), ["Ve", ...k.seenBy("Ve", ["Ma", "Sa"])], navWord(k, 7)), { kind: "division" });
add("34.56", "marriage children", "hard", "Without wife or sons: Mercury and Venus are in the seventh, and no gentle planet looks.", (k) => hit(k, every(k, ["Me", "Ve"], [7]) && !fairOn(k, seventh(k)).length, ["Me", "Ve"]));
add("34.56", "marriage", "mixed", "Marries late in life: Mercury and Venus are in the seventh, seen by a gentle planet.", (k) => { const g = fairOn(k, seventh(k)); return hit(k, every(k, ["Me", "Ve"], [7]) && g.length, ["Me", "Ve", ...g]); });
add("34.57", "marriage wealth", "good", "Much prosperity: the Moon is in the seventh with Venus, Jupiter or Mercury.", (k) => { const g = k.with("Mo", KIND); return hit(k, k.h("Mo") === 7 && g.length, ["Mo", ...g]); });
// gains: the eleventh
const gain = (at: string, g: Graha, says: string, tone = "good") => add(at, "gains", tone, `Gains ${says}`, (k) => hit(k, k.touch(g, k.at(11)) || inPart(k, 11, g) && k.lord(11) === g, [g], k.putLord(11)));
gain("34.58", "Su", "from the ruler, and by battle, thieves, forest and cattle: the Sun holds or sees the eleventh.");
add("34.59", "gains", "good", "Gains through women and elephants, and they grow: the bright Moon holds or sees the eleventh.", (k) => hit(k, k.touch("Mo", k.at(11)) && k.waxing, ["Mo"]));
add("34.59", "gains", "hard", "Gains through women and elephants fall away: the waning Moon holds or sees the eleventh.", (k) => hit(k, k.touch("Mo", k.at(11)) && !k.waxing, ["Mo"]));
gain("34.60", "Ma", "gold, coral, ornaments and rubies, by daring, travel, fire and weapons: Mars holds or sees the eleventh.");
gain("34.61", "Me", "by craft, writing, poetry and mostly by method: Mercury holds or sees the eleventh.");
gain("34.62", "Ju", "through cities, people, offerings and good works, mostly gold and horses: Jupiter holds or sees the eleventh.");
gain("34.63", "Ve", "through women and travel, mostly pearls and silver: Venus holds or sees the eleventh.");
gain("34.64", "Sa", "through towns and bands of people and lasting works, iron and beasts of burden: Saturn holds or sees the eleventh.");
add("34.65", "gains", "good", "Gains come in full: only gentle planets look at the eleventh.", (k) => { const g = fairOn(k, k.at(11)); return hit(k, g.length && !badOn(k, k.at(11)).length, g); }, { kind: "look" });
add("34.65", "gains", "hard", "Gains are spoilt: only hard planets look at the eleventh.", (k) => { const g = badOn(k, k.at(11)); return hit(k, g.length && !fairOn(k, k.at(11)).length, g); }, { kind: "look" });
add("34.66", "gains wealth", "good", "Money of many kinds, most of it from the strongest: every planet joins or sees the eleventh.", (k) => hit(k, k.touching(k.at(11)).length === 7, SEVEN));
const share = (says: string, tone: string, test: (k: Kit, g: Graha) => boolean) => add("34.67", "gains", tone, says, (k) => { const g = k.in(11, "As", SEVEN).filter((x) => test(k, x)); return hit(k, g.length, g); }, { kind: "house" });
share("Gives its gains in full: a planet stands exalted in the eleventh.", "good", (k, g) => k.exalted(g) && !k.combust(g));
share("Gives half of its gains: a planet stands in its own or a friend's sign in the eleventh.", "good", (k, g) => !k.exalted(g) && !k.combust(g) && (k.own(g) || k.befriended(g)));
share("Gives a quarter of its gains: a planet stands in a foe's sign in the eleventh.", "mixed", (k, g) => k.inFoeSign(g) && !k.combust(g));
share("Gives next to nothing: a planet in the eleventh is lost in the Sun's light.", "hard", (k, g) => k.combust(g));
// loss: the twelfth
add("34.69", "wealth", "hard", "The ruler takes his money: the Sun or the thin Moon holds the twelfth.", (k) => { const g = k.in(12, "As", thin(k) ? ["Su", "Mo"] : ["Su"]); return hit(k, g.length, g); }, { kind: "house" });
add("34.69", "wealth", "hard loss", "Loss of many kinds: Mars in the twelfth is seen by Mercury.", (k) => hit(k, k.h("Ma") === 12 && k.sees("Me", "Ma"), ["Ma", "Me"]));
add("34.70", "wealth", "good", "Money is fostered: Jupiter, the Moon or Venus holds the twelfth, and Mars does not look.", (k) => { const g = k.in(12, "As", ["Ju", "Ve", ...(thin(k) ? [] : ["Mo" as Graha])]); return hit(k, g.length && !k.sees("Ma", k.at(12)), g); }, { kind: "house" });
// other matters
add("34.71", "work", "mixed", "A craftsman, even if born in a royal house: Mercury's third rises and the Moon looks from an angle.", (k) => hit(k, LORDS[third(k, "As")] === "Me" && k.kendra("Mo") && k.sees("Mo", "As"), ["Mo"], `rising third: ${k.signName(third(k, "As"))}`), { kind: "division" });
add("34.72", "mother", "hard birth", "The mother is a servant, even in a great house: Venus, fallen and in Saturn's navamsa, is in the twelfth, and Saturn looks at the Sun and Moon in the seventh.", (k) => hit(k, k.h("Ve") === 12 && k.fallen("Ve") && LORDS[k.nav("Ve")] === "Sa" && every(k, ["Su", "Mo"], [7]) && k.sees("Sa", "Su"), ["Ve", "Su", "Mo", "Sa"]));
add("34.73", "health", "hard illness", "Crippled at all times: Saturn is second from the Sun, the Moon in the tenth and Mars in the seventh.", (k) => hit(k, k.h("Sa", "Su") === 2 && k.h("Mo") === 10 && k.h("Ma") === 7, ["Sa", "Su", "Mo", "Ma"]));
add("34.74", "health", "hard illness", "Breathing trouble, wasting, abscess, swellings and spleen: the Moon is between two hard planets and Saturn is in the seventh.", (k) => hit(k, k.h("Sa") === 7 && k.hemmed("Mo"), ["Sa", "Mo"]));
add("34.75", "health", "hard illness", "Trouble from phlegm: the Moon is in the Sun's navamsa and the Sun in the Moon's.", (k) => hit(k, k.nav("Mo") === 4 && k.nav("Su") === 3, ["Mo", "Su"]), { kind: "division" });
add("34.75", "health", "hard illness", "Weak in body always: the Sun and the Moon share one sign and degree.", (k) => hit(k, k.joined("Su", "Mo") && Math.floor(k.deg("Su")) === Math.floor(k.deg("Mo")), ["Su", "Mo"]));
add("34.76", "health", "hard illness", "Loses the sight, through the strongest of them: the Sun, Moon, Mars and Saturn hold the eighth, second, sixth and twelfth.", (k) => hit(k, filled(k, ["Su", "Mo", "Ma", "Sa"], [8, 2, 6, 12]), ["Su", "Mo", "Ma", "Sa"]));
add("34.77", "health", "hard illness", "Loses the hearing: hard planets hold the ninth, eleventh, third and fifth, unseen by gentle ones.", (k) => { const g = some(k, bad(k), [9, 11, 3, 5]); return hit(k, g.length >= 3 && g.every((x) => !fairOn(k, x).length), g); });
add("34.77", "health", "hard illness", "Loses the teeth: hard planets hold the seventh, unseen by gentle ones.", (k) => { const g = k.in(7, "As", bad(k)); return hit(k, g.length && !fairOn(k, seventh(k)).length, g); });
add("34.78", "mind", "hard illness", "Frenzy: Saturn rises and Mars is in a trine or the seventh.", (k) => hit(k, k.h("Sa") === 1 && [5, 7, 9].includes(k.h("Ma")), ["Sa", "Ma"]));
add("34.78", "mind", "hard illness", "Frenzy: the thin Moon and Saturn are in the twelfth.", (k) => hit(k, every(k, ["Mo", "Sa"], [12]) && thin(k), ["Mo", "Sa"]));
add("34.24", "family", "hard loss", "Friends waste away: Mercury in the third is seen by the Sun.", (k) => hit(k, k.h("Me") === 3 && k.sees("Su", "Me"), ["Me", "Su"]));

// ======== the rules, with a letter where a verse holds several
const held = new Map<string, number>();
for (const r of list) held.set(r.at, (held.get(r.at) ?? 0) + 1);
const given = new Map<string, number>();
/** a to z, then za, zb. */
const letter = (i: number) => (i < 26 ? "" : "z") + String.fromCharCode(97 + (i % 26));
export const RULES: BookRule[] = list.map((r) => {
  const i = given.get(r.at) ?? 0;
  given.set(r.at, i + 1);
  return { ...r, id: `saravali.${r.at}${held.get(r.at)! > 1 ? letter(i) : ""}` };
});
