/** Named combinations. Each rule returns its evidence, so a reading can always say why. */
import { norm360, sep } from "./angle.ts";
import { aspectsSign, benefic, byDay, housesRuled, inHouse, linked, lordOf, signOfHouse, strongDignity, timed, together, turned, waxing, weakDignity, type Chart } from "./chart.ts";
import { GRAHA_NAMES, houseFrom, isOdd, LORDS, modality, natural, SEVEN, SIGNS, EXALT, type Graha } from "./zodiac.ts";

import rarity from "./rarity.json" with { type: "json" };

export type YogaGroup = "greatness" | "rise" | "wealth" | "mind" | "learning" | "character" | "pattern" | "trial" | "release";
export interface Yoga { id: string; name: string; group: YogaGroup; source: string; meaning: string; because: string[]; planets: Graha[]; strength: "strong" | "moderate" | "light";
  /** Share of births that have it, measured by our own engine over a large sample (tools/rarity.mjs). */
  share: number }
/** `grade` names the planets whose strength decides the yoga's, where they are not the ones that form it. `meaning` and `group` replace the rule's own. */
type Hit = { because: string[]; planets: Graha[]; grade?: Graha[]; meaning?: string; group?: YogaGroup } | null;
interface Rule { id: string; name: string; group: YogaGroup; source: string; meaning: string; test: (c: Chart) => Hit }

const n = (g: Graha) => GRAHA_NAMES[g].en;
const KENDRA = [1, 4, 7, 10], TRIKONA = [1, 5, 9], DUSTHANA = [6, 8, 12];
const fromMoon = (c: Chart, g: Graha) => houseFrom(c.signs[g], c.signs.Mo);
const fromSun = (c: Chart, g: Graha) => houseFrom(c.signs[g], c.signs.Su);
const yes = (planets: Graha[], ...because: string[]): Hit => ({ planets, because });
/** "Strong", as the books ask it of a lord: exalted, in its own sign or a friend's, and not burnt. */
const able = (c: Chart, x: Graha) => !c.p[x].combust && (strongDignity(c.p[x].dignity) || ["great-friend", "friend"].includes(c.p[x].dignity));
const FIVE: Graha[] = ["Ma", "Me", "Ju", "Ve", "Sa"];
/** Planets beside the Sun promise well when they are gentle and the reverse when they are hard; the old texts give both readings. */
const beside = (c: Chart, g: Graha[], good: string, hard: string) => {
  const soft = g.filter((x) => benefic(c, x)).length;
  return soft === g.length ? { meaning: good } : soft === 0 ? { meaning: hard, group: "trial" as const } : { meaning: `${good} Hard planets are mixed in, so it comes with effort.` };
};
/** Why a debilitated planet is held to recover (Phaladeepika 7.26-30), and the planets that lift it; null when nothing does. */
export function lifted(c: Chart, g: Graha): { why: string; by: Graha[] } | null {
  if (c.p[g].dignity !== "debilitated") return null;
  const sign = c.signs[g], host = LORDS[sign], high = LORDS[EXALT[g][0]], up = SEVEN.find((x) => EXALT[x][0] === sign), corner = (x: Graha) => (timed(c) && KENDRA.includes(c.p[x].house) ? "in an angle" : x !== "Mo" && KENDRA.includes(fromMoon(c, x)) ? "in an angle from the Moon" : ""); // the Moon is always first from itself, which proves nothing
  if (corner(host)) return { why: `the lord of ${SIGNS[sign].en}, ${n(host)}, is ${corner(host)}`, by: [host] };
  if (corner(high)) return { why: high === g ? `it is itself lord of its exaltation sign, and is ${corner(high)}` : `the lord of its exaltation sign, ${n(high)}, is ${corner(high)}`, by: [high] }; // Phaladeepika 7.30: the two lords, "or but one"
  // This one is later custom: the verses do not name the planet that is exalted in the same sign.
  if (up && corner(up)) return { why: `${n(up)}, exalted in ${SIGNS[sign].en}, is ${corner(up)}`, by: [up] };
  if (host !== g && aspectsSign(c, host, sign)) return { why: `the lord of ${SIGNS[sign].en}, ${n(host)}, looks at it`, by: [host] };
  return null;
}
const at = (c: Chart, g: Graha) => `${n(g)} in ${SIGNS[c.signs[g]].en}, house ${c.p[g].house}`;

const mahapurusha = (g: Graha, name: string, meaning: string): Rule => ({
  id: name.toLowerCase(), name: `${name} yoga`, group: "greatness", source: "Phaladeepika 6.1; BPHS 75 asks more", meaning,
  test: (c) => (KENDRA.includes(c.p[g].house) && strongDignity(c.p[g].dignity) ? yes([g], `${at(c, g)}: ${c.p[g].dignity === "own" ? "its own sign" : c.p[g].dignity}, in an angle`, ...(c.p[g].combust ? [`${n(g)} is burnt by the Sun; Parashara asks that it also be strong, and there does not count it`] : [])) : null),
});
/** Two planets in each other's signs. What it brings depends on which houses trade (Phaladeepika 6.32-33). */
const exchange = (id: string, name: string, group: YogaGroup, meaning: string, ok: (a: number, b: number) => boolean): Rule => ({
  id, name, group, source: "Phaladeepika 6", meaning,
  test: (c) => {
    const because: string[] = [], planets = new Set<Graha>();
    SEVEN.forEach((a, i) => SEVEN.slice(i + 1).forEach((b) => { const x = c.p[a].house, y = c.p[b].house; if (LORDS[c.signs[a]] === b && LORDS[c.signs[b]] === a && ok(x, y)) { because.push(`${n(a)} and ${n(b)} exchange houses ${x} and ${y}`); planets.add(a).add(b); } }));
    return because.length ? yes([...planets], ...because) : null;
  },
});
/** All seven planets confined to a set of houses. */
const confined = (id: string, name: string, meaning: string, ok: (c: Chart, h: number[]) => boolean): Rule => ({
  id, name: `${name} yoga`, group: "pattern", source: "BPHS, Nabhasa yogas", meaning,
  test: (c) => (ok(c, SEVEN.map((g) => c.p[g].house)) ? yes([...SEVEN], "All seven planets fall in this shape") : null),
});

export const RULES: Rule[] = [
  mahapurusha("Ma", "Ruchaka", "Courage, command and stamina; success where nerve and discipline are asked for."),
  mahapurusha("Me", "Bhadra", "A clear, quick mind; persuasive speech, business sense and long learning."),
  mahapurusha("Ju", "Hamsa", "Wisdom, fairness and the respect of good people; a teacher's nature."),
  mahapurusha("Ve", "Malavya", "Grace, comfort and taste; warmth in relationships and gain through beauty or art."),
  mahapurusha("Sa", "Shasha", "Patience and authority earned over time; the ability to lead many people."),
  { id: "gajakesari", name: "Gaja Kesari yoga", group: "greatness", source: "Phaladeepika 6.14; BPHS 36.3 asks more", meaning: "Good judgement, a good name and helpful friends; steadiness that others lean on.",
    test: (c) => { const J = c.p.Ju, h = fromMoon(c, "Ju"), poor = J.combust ? "burnt by the Sun" : J.dignity === "debilitated" ? "in its sign of fall" : ["enemy", "great-enemy"].includes(J.dignity) ? "in an enemy's sign" : ""; return KENDRA.includes(h) ? yes(["Ju", "Mo"], `Jupiter is in house ${h} from the Moon`, ...(poor ? [`Jupiter is ${poor}, and there Parashara does not count it`] : [])) : null; } },
  { id: "budhaditya", name: "Budha Aditya yoga", group: "learning", source: "Traditional; Saravali 15", meaning: "Intelligence that gets noticed; skill in analysis, writing or administration.",
    test: (c) => (together(c, "Su", "Me") ? yes(["Su", "Me"], `Sun and Mercury together in ${SIGNS[c.signs.Su].en}`, c.p.Me.combust ? "Mercury is very close to the Sun, which dims it" : "Mercury stands clear of the Sun's glare") : null) },
  { id: "chandramangala", name: "Chandra Mangala yoga", group: "wealth", source: "B. V. Raman no. 6", meaning: "Drive to earn and to act; restless energy that does well in trade.",
    test: (c) => { const l = linked(c, "Mo", "Ma"); return l === "together" || l === "facing" ? yes(["Mo", "Ma"], `Moon and Mars are ${l === "together" ? "together" : "opposite each other"}`) : null; } },
  { id: "sunapha", name: "Sunapha yoga", group: "wealth", source: "BPHS 37; Brihat Jataka 13", meaning: "Earns by own effort; keeps what is earned.",
    test: (c) => { const g = FIVE.filter((x) => fromMoon(c, x) === 2); return g.length && !FIVE.some((x) => fromMoon(c, x) === 12) ? yes(g, `${g.map(n).join(", ")} second from the Moon`) : null; } },
  { id: "anapha", name: "Anapha yoga", group: "character", source: "BPHS 37; Brihat Jataka 13", meaning: "A composed manner, easy tastes and a well-regarded name.",
    test: (c) => { const g = FIVE.filter((x) => fromMoon(c, x) === 12); return g.length && !FIVE.some((x) => fromMoon(c, x) === 2) ? yes(g, `${g.map(n).join(", ")} twelfth from the Moon`) : null; } },
  { id: "durudhara", name: "Durudhara yoga", group: "wealth", source: "BPHS 37; Brihat Jataka 13", meaning: "Support on both sides: means, movement and generous habits.",
    test: (c) => { const a = FIVE.filter((x) => fromMoon(c, x) === 2), b = FIVE.filter((x) => fromMoon(c, x) === 12); return a.length && b.length ? yes([...a, ...b], `${a.map(n).join(", ")} on one side of the Moon, ${b.map(n).join(", ")} on the other`) : null; } },
  { id: "kemadruma", name: "Kemadruma yoga", group: "trial", source: "Phaladeepika 6.5; BPHS 37.11 lifts it more readily", meaning: "Stretches of feeling alone or unsupported; self-reliance is learnt early.",
    // Phaladeepika 6.5: no planet but the Sun on either side of the Moon; undone when she is in an angle, or has any planet with her or in an angle from her. BPHS 37.11 undoes it by any planet in an angle from the ascendant.
    test: (c) => { const eased = SEVEN.filter((x) => x !== "Mo" && KENDRA.includes(c.p[x].house)); return !KENDRA.includes(c.p.Mo.house) && !FIVE.some((x) => [2, 12].includes(fromMoon(c, x))) && !SEVEN.some((x) => x !== "Mo" && KENDRA.includes(fromMoon(c, x)))
      ? yes(["Mo"], "No planet but the Sun is next to the Moon, none is with her or in an angle from her, and she is not in an angle herself", ...(eased.length ? [`Parashara lifts it: ${eased.map(n).join(", ")} in an angle from the ascendant`] : [])) : null; } },
  { id: "adhi", name: "Adhi yoga", group: "greatness", source: "BPHS 37; Brihat Jataka 13", meaning: "Leadership with good manners; reliable and prosperous.",
    test: (c) => { const g = (["Me", "Ju", "Ve"] as Graha[]).filter((x) => [6, 7, 8].includes(fromMoon(c, x))); return g.length === 3 ? yes(g, "Mercury, Jupiter and Venus all in the 6th, 7th or 8th from the Moon") : null; } },
  { id: "amala", name: "Amala yoga", group: "character", source: "BPHS 36; Phaladeepika 6", meaning: "A clean reputation that lasts; conduct others trust.",
    test: (c) => {
      const tenth = (from: number) => { const all = ([...SEVEN, "Ra", "Ke"] as Graha[]).filter((x) => houseFrom(c.signs[x], from) === 10); return all.length && all.every((x) => benefic(c, x)) ? all : []; }, a = tenth(c.ascSign), m = tenth(c.signs.Mo);
      return a.length || m.length ? yes([...new Set([...a, ...m])], ...(a.length ? [`Only gentle planets (${a.map(n).join(", ")}) are tenth from the ascendant`] : []), ...(m.length ? [`Only gentle planets (${m.map(n).join(", ")}) are tenth from the Moon`] : [])) : null;
    } },
  { id: "veshi", name: "Veshi yoga", group: "character", source: "BPHS 38; Phaladeepika 6", meaning: "Even-tempered and truthful; steady gains.",
    test: (c) => { const g = FIVE.filter((x) => fromSun(c, x) === 2); return g.length && !FIVE.some((x) => fromSun(c, x) === 12) ? { ...yes(g, `${g.map(n).join(", ")} second from the Sun`)!, ...beside(c, g, "Even-tempered and truthful; steady gains.", "Effort shows before gain does. Choose words and company with care.") } : null; } },
  { id: "voshi", name: "Voshi yoga", group: "character", source: "BPHS 38; Phaladeepika 6", meaning: "Skilled, generous and strong in memory.",
    test: (c) => { const g = FIVE.filter((x) => fromSun(c, x) === 12); return g.length && !FIVE.some((x) => fromSun(c, x) === 2) ? { ...yes(g, `${g.map(n).join(", ")} twelfth from the Sun`)!, ...beside(c, g, "Skilled, generous and strong in memory.", "A sharp mind that tires itself. Rest and method bring its skill out.") } : null; } },
  { id: "ubhayachari", name: "Ubhayachari yoga", group: "greatness", source: "BPHS 38; Phaladeepika 6", meaning: "Balanced strength on both sides of the Sun; capable of carrying weight in public life.",
    test: (c) => { const a = FIVE.filter((x) => fromSun(c, x) === 2), b = FIVE.filter((x) => fromSun(c, x) === 12), g = [...a, ...b]; return a.length && b.length ? { ...yes(g, `${a.map(n).join(", ")} on one side of the Sun, ${b.map(n).join(", ")} on the other`)!, ...beside(c, g, "Balanced strength on both sides of the Sun; capable of carrying weight in public life.", "Pressed from both sides in public matters; steadiness wins respect slowly.") } : null; } },
  { id: "rajayoga", name: "Raja yoga", group: "rise", source: "BPHS 34 and 39", meaning: "Position and recognition, which come forward in the periods of the planets that form it.",
    // A planet that rules an angle and a trine makes it alone. For Aries rising the tie of Saturn and Jupiter is no such yoga (BPHS 34.20).
    test: (c) => {
      const because: string[] = [], planets = new Set<Graha>();
      for (const k of [4, 7, 10]) for (const t of [5, 9]) {
        const a = lordOf(c, k), b = lordOf(c, t);
        if (a === b) { because.push(`${n(a)} rules both house ${k} and house ${t}`); planets.add(a); continue; }
        if (c.ascSign === 0 && k === 10 && t === 9) continue;
        const l = linked(c, a, b);
        if (l) { because.push(`Lords of ${k} and ${t} (${n(a)}, ${n(b)}) are ${l === "together" ? "together" : l === "facing" ? "looking at each other" : "in each other's signs"}`); planets.add(a).add(b); }
      }
      return because.length ? yes([...planets], ...because) : null;
    } },
  { id: "lagnaraja", name: "Ascendant-lord raja yoga", group: "rise", source: "BPHS 39", meaning: "Personal effort joins with good fortune; the person rises by being themselves.",
    test: (c) => { const l = lordOf(c, 1), hits = [5, 9].filter((h) => lordOf(c, h) !== l && linked(c, l, lordOf(c, h))); return hits.length ? yes([l, ...hits.map((h) => lordOf(c, h))], ...hits.map((h) => `The ascendant lord ${n(l)} joins ${n(lordOf(c, h))}, lord of ${h}`)) : null; } },
  { id: "dhana", name: "Dhana yoga", group: "wealth", source: "Common practice; BPHS 41 reads wealth in its own way", meaning: "Earning power and the means to keep it.",
    test: (c) => {
      const because: string[] = [], planets = new Set<Graha>(), hs = [2, 5, 9, 11];
      hs.forEach((x, i) => hs.slice(i + 1).forEach((y) => { const a = lordOf(c, x), b = lordOf(c, y), l = linked(c, a, b); if (l) { because.push(`Lords of ${x} and ${y} (${n(a)}, ${n(b)}) are ${l === "exchange" ? "in each other's signs" : l === "facing" ? "looking at each other" : "together"}`); planets.add(a).add(b); } }));
      return because.length ? yes([...planets], ...because) : null;
    } },
  { id: "lakshmi", name: "Lakshmi yoga", group: "wealth", source: "Phaladeepika 6", meaning: "Fortune with good character; ease grows with age.",
    test: (c) => { const g = lordOf(c, 9), ok = (x: Graha) => strongDignity(c.p[x].dignity) && [1, 4, 5, 7, 9, 10].includes(c.p[x].house); return ok(g) && ok("Ve") ? yes([...new Set<Graha>([g, "Ve"])], g === "Ve" ? `Venus, the ninth lord, is ${c.p.Ve.dignity} in house ${c.p.Ve.house}` : `The ninth lord ${n(g)} and Venus are both strong, in houses ${c.p[g].house} and ${c.p.Ve.house}`) : null; } },
  { id: "vipareeta", name: "Vipareeta raja yoga", group: "rise", source: "Phaladeepika 6 (Harsha, Sarala, Vimala)", meaning: "Gain that comes out of difficulty; reverses turn into openings.",
    test: (c) => {
      const names: Record<number, string> = { 6: "Harsha", 8: "Sarala", 12: "Vimala" };
      const hits = DUSTHANA.filter((h) => DUSTHANA.includes(c.p[lordOf(c, h)].house));
      return hits.length ? yes(hits.map((h) => lordOf(c, h)), ...hits.map((h) => `${names[h]}: the lord of ${h}, ${n(lordOf(c, h))}, sits in house ${c.p[lordOf(c, h)].house}`)) : null;
    } },
  { id: "neechabhanga", name: "Neecha Bhanga raja yoga", group: "rise", source: "Phaladeepika 7", meaning: "A weak start that is made good; a late but real rise in what this planet stands for.",
    test: (c) => { const got = SEVEN.flatMap((g) => { const l = lifted(c, g); return l ? [{ g, l }] : []; }); return got.length ? { ...yes(got.map((x) => x.g), ...got.map((x) => `${n(x.g)} is in its weakest sign, but ${x.l.why}`))!, grade: got.flatMap((x) => x.l.by) } : null; } },
  exchange("parivartana", "Maha Parivartana yoga", "rise", "Two parts of life trade strength and rise together.", (x, y) => ![3, 6, 8, 12].some((h) => h === x || h === y)),
  exchange("khala", "Khala exchange", "character", "Two parts of life trade places by way of the third house: fortunes that change with effort and mood.", (x, y) => (x === 3 || y === 3) && ![6, 8, 12].some((h) => h === x || h === y)),
  exchange("dainya", "Dainya exchange", "trial", "One part of life is tied to a hard house, so it asks for more work and a watchful eye.", (x, y) => [6, 8, 12].some((h) => h === x || h === y)),
  { id: "saraswati", name: "Saraswati yoga", group: "learning", source: "Phaladeepika 6.26", meaning: "Learning, eloquence and a gift for the arts or scholarship.",
    test: (c) => { const g: Graha[] = ["Ju", "Ve", "Me"]; return g.every((x) => [1, 2, 4, 5, 7, 9, 10].includes(c.p[x].house)) && (strongDignity(c.p.Ju.dignity) || natural("Ju", LORDS[c.signs.Ju]) === 1) && !c.p.Ju.combust ? yes(g, "Jupiter, Venus and Mercury all in angles, trines or the second, with Jupiter well placed") : null; } },
  { id: "gurumangala", name: "Guru Mangala yoga", group: "character", source: "Traditional", meaning: "Energy guided by principle; good at building and defending.",
    test: (c) => { const l = linked(c, "Ju", "Ma"); return l === "together" || l === "facing" ? yes(["Ju", "Ma"], `Jupiter and Mars are ${l === "together" ? "together" : "opposite each other"}`) : null; } },
  { id: "parvata", name: "Parvata yoga", group: "greatness", source: "Jataka Parijata 7.128, first form; other books define it differently", meaning: "A generous, fortunate life with public standing.",
    test: (c) => { const g = SEVEN.filter((x) => benefic(c, x)); return g.every((x) => KENDRA.includes(c.p[x].house)) && [6, 8].every((h) => inHouse(c, h).every((x) => benefic(c, x))) ? yes(g, `Every benefic (${g.map(n).join(", ")}) is in an angle, and houses 6 and 8 hold no malefic`) : null; } },
  { id: "kahala", name: "Kahala yoga", group: "rise", source: "Jataka Parijata 7.130, first form; other books define it differently", meaning: "Boldness that wins a following.",
    test: (c) => { const a = lordOf(c, 4), b = lordOf(c, 9); return a !== b && KENDRA.includes(houseFrom(c.signs[a], c.signs[b])) && able(c, lordOf(c, 1)) ? yes([a, b], "Fourth and ninth lords in mutual angles, with an able ascendant lord") : null; } },
  { id: "chamara", name: "Chamara yoga", group: "greatness", source: "BPHS 36, first form", meaning: "Honour and wide learning.",
    test: (c) => { const g = lordOf(c, 1), p = c.p[g]; return p.sign === EXALT[g][0] && KENDRA.includes(p.house) && aspectsSign(c, "Ju", p.sign) ? yes([g, "Ju"], `The ascendant lord ${n(g)} is in its sign of exaltation, in an angle under Jupiter's gaze`) : null; } },
  { id: "akhanda", name: "Akhanda Samrajya yoga", group: "greatness", source: "Phaladeepika 7.25; B. V. Raman asks Jupiter to be strong, and so do we", meaning: "Lasting command over resources.",
    test: (c) => ([2, 5, 11].some((h) => lordOf(c, h) === "Ju") && [2, 9, 11].some((h) => KENDRA.includes(fromMoon(c, lordOf(c, h)))) && strongDignity(c.p.Ju.dignity) ? yes(["Ju"], "Jupiter, strong, rules 2, 5 or 11, and a lord of 2, 9 or 11 is in an angle from the Moon") : null) },
  { id: "shubhakartari", name: "Shubha Kartari yoga", group: "character", source: "Phaladeepika 6", meaning: "Protected on both sides; help arrives when needed.",
    test: (c) => { const a = inHouse(c, 2), b = inHouse(c, 12); return a.length && b.length && [...a, ...b].every((g) => benefic(c, g)) ? yes([...a, ...b], "Benefics on both sides of the ascendant") : null; } },
  { id: "papakartari", name: "Papa Kartari yoga", group: "trial", source: "Phaladeepika 6", meaning: "Feels hemmed in at times; boundaries and patience are the remedy.",
    test: (c) => { const a = inHouse(c, 2), b = inHouse(c, 12); return a.length && b.length && [...a, ...b].every((g) => !benefic(c, g)) ? yes([...a, ...b], "Malefics on both sides of the ascendant") : null; } },
  { id: "daridra", name: "Daridra yoga", group: "trial", source: "Phaladeepika 6; we pass over a lord in its own or exaltation sign", meaning: "The old name means poverty, which it does not foretell. Gains leak unless they are given a purpose, so plan them.",
    test: (c) => { const g = lordOf(c, 11); return DUSTHANA.includes(c.p[g].house) && !strongDignity(c.p[g].dignity) ? yes([g], `The lord of gains, ${n(g)}, sits in house ${c.p[g].house}`) : null; } },
  { id: "shakata", name: "Shakata yoga", group: "trial", source: "Phaladeepika 6", meaning: "Fortune that rises and falls like a wheel; savings smooth the ride.",
    test: (c) => { const h = houseFrom(c.signs.Mo, c.signs.Ju); return [6, 8, 12].includes(h) && !KENDRA.includes(c.p.Mo.house) ? yes(["Mo", "Ju"], `The Moon is in house ${h} from Jupiter and not in an angle`) : null; } },
  { id: "guruchandala", name: "Guru Chandala yoga", group: "trial", source: "Traditional", meaning: "Questions received wisdom; does best with a teacher chosen carefully.",
    test: (c) => (together(c, "Ju", "Ra") ? yes(["Ju", "Ra"], "Jupiter and Rahu share a sign") : null) },
  { id: "angaraka", name: "Angaraka yoga", group: "trial", source: "Traditional", meaning: "Strong heat and haste; sport, craft or service gives it a good channel.",
    test: (c) => (together(c, "Ma", "Ra") ? yes(["Ma", "Ra"], "Mars and Rahu share a sign") : null) },
  { id: "vishayoga", name: "Vish yoga (Punarphoo)", group: "trial", source: "Traditional; KP Punarphoo", meaning: "A serious heart; delays teach endurance, and routine and company lift the mood.",
    test: (c) => (together(c, "Mo", "Sa") ? yes(["Mo", "Sa"], "Moon and Saturn share a sign") : null) },
  { id: "pravrajya", name: "Pravrajya yoga", group: "release", source: "Brihat Jataka 15 and BPHS 79, which also weigh the strength of the strongest of them", meaning: "A pull toward simplicity and inner life.",
    test: (c) => { const s = SEVEN.map((g) => c.signs[g]).find((x, _, all) => all.filter((y) => y === x).length >= 4); return s === undefined ? null : yes(SEVEN.filter((g) => c.signs[g] === s), `Four or more planets gathered in ${SIGNS[s].en}`); } },
  { id: "moksha", name: "Twelfth-house Ketu", group: "release", source: "Modern practice; the old texts count this place from the Karakamsa", meaning: "Detachment comes naturally; solitude restores, and spending needs an eye kept on it.",
    test: (c) => (c.p.Ke.house === 12 ? yes(["Ke"], "Ketu in the twelfth house") : null) },
  { id: "mahabhagya", name: "Mahabhagya yoga", group: "greatness", source: "Phaladeepika 6", meaning: "Great good fortune: a well-liked, generous nature.",
    test: (c) => { const odd = [c.ascSign, c.signs.Su, c.signs.Mo].map(isOdd), day = byDay(c); return day && odd.every(Boolean) ? yes(["Su", "Mo"], "Ascendant, Sun and Moon all in odd signs, in a birth by day. The old rule gives this to men") : !day && odd.every((x) => !x) ? yes(["Su", "Mo"], "Ascendant, Sun and Moon all in even signs, in a birth by night. The old rule gives this to women") : null; } },
  { id: "pushkala", name: "Pushkala yoga", group: "greatness", source: "Phaladeepika 6", meaning: "Well spoken, well supported and comfortable.",
    test: (c) => {
      const h = LORDS[c.signs.Mo], l = lordOf(c, 1), eye = SEVEN.filter((x) => able(c, x) && aspectsSign(c, x, c.ascSign)), angle = KENDRA.includes(c.p[h].house);
      return h !== l && linked(c, h, l) === "together" && (angle || c.p[h].dignity === "great-friend") && eye.length ? yes([...new Set([h, l, ...eye])], `The Moon-sign lord ${n(h)} joins the ascendant lord ${n(l)} in ${angle ? "an angle" : "a great friend's sign"}`, `${eye.map(n).join(", ")}, strong, looks at the ascendant`) : null;
    } },
  { id: "vasumati", name: "Vasumati yoga", group: "wealth", source: "Phaladeepika 6; Brihat Jataka 13", meaning: "Means that grow; independence in money.",
    test: (c) => { const g: Graha[] = ["Me", "Ju", "Ve"], from = (s: number) => g.every((x) => [3, 6, 10, 11].includes(houseFrom(c.signs[x], s))), a = from(c.ascSign), m = from(c.signs.Mo); return a || m ? yes(g, `Mercury, Jupiter and Venus all in growing houses (3, 6, 10, 11) from the ${a && m ? "ascendant and the Moon" : a ? "ascendant" : "Moon"}`) : null; } },
  { id: "poornachandra", name: "Bright Moon", group: "mind", source: "BPHS 3", meaning: "A full, giving mind that people warm to.",
    test: (c) => (sep(c.p.Mo.lon, c.p.Su.lon) > 150 ? yes(["Mo"], `Born near the full Moon (${waxing(c) ? "waxing" : "waning"})`) : null) },
  { id: "vargottama", name: "Vargottama ascendant", group: "character", source: "Brihat Jataka 1; BPHS 6", meaning: "What you see is what is there: inner and outer nature agree.",
    test: (c) => { const nav = Math.floor((c.asc * 9) / 30) % 12; return nav === c.ascSign ? yes([], `The ascendant keeps the sign ${SIGNS[nav].en} in the navamsa`) : null; } },
  confined("rajju", "Rajju", "Loves movement; travel and change bring growth.", (c) => SEVEN.every((g) => modality(c.signs[g]) === 0)),
  confined("musala", "Musala", "Firm, proud and steady; builds things that stay.", (c) => SEVEN.every((g) => modality(c.signs[g]) === 1)),
  confined("nala", "Nala", "Adaptable and clever; many skills, best when one is chosen.", (c) => SEVEN.every((g) => modality(c.signs[g]) === 2)),
  confined("kamala", "Kamala", "Virtue and wide good name.", (_, h) => h.every((x) => KENDRA.includes(x)) && new Set(h).size === 4),
  confined("vapi", "Vapi", "Quietly gathers means and keeps them.", (_, h) => h.every((x) => !KENDRA.includes(x))),
  confined("shringataka", "Shringataka", "Happy, active and liked; the later years are good.", (_, h) => h.every((x) => TRIKONA.includes(x))),
  confined("yupa", "Yupa", "Inclined to duty, giving and inner work.", (_, h) => h.every((x) => [1, 2, 3, 4].includes(x))),
  confined("nauka", "Nauka", "Gains through effort and travel; widely known.", (_, h) => h.every((x) => x <= 7) && new Set(h).size === 7),
  confined("ardhachandra", "Ardha Chandra", "Attractive presence and leadership.", (_, h) => { const s = new Set(h); return s.size === 7 && [2, 3, 5, 6, 8, 9, 11, 12].some((f) => Array.from({ length: 7 }, (_, i) => ((f - 1 + i) % 12) + 1).every((x) => s.has(x))); }),
  confined("chakra", "Chakra", "Command and respect across many fields.", (_, h) => h.every((x) => x % 2 === 1) && new Set(h).size >= 6),
  confined("samudra", "Samudra", "Comfort and plenty, enjoyed calmly.", (_, h) => h.every((x) => x % 2 === 0) && new Set(h).size >= 6),
  ...([[1, "Gola", "Lives simply; strength comes from company and shared purpose."], [2, "Yuga", "Thinks differently from the crowd; needs steady ground."], [3, "Shula", "Sharp, brave and intense."], [4, "Kedara", "Grounded and helpful; grows things, in soil or in people."], [5, "Pasha", "Hard-working, sociable and well connected."], [6, "Dama", "Generous and public-spirited."], [7, "Veena", "Loves music, skill and good company; many interests."]] as const).map(([k, nm, meaning]): Rule => ({
    id: nm.toLowerCase(), name: `${nm} yoga`, group: "pattern", source: "BPHS, Sankhya yogas", meaning,
    test: (c) => (new Set(SEVEN.map((g) => c.signs[g])).size === k ? yes([...SEVEN], `The seven planets occupy ${k} sign${k > 1 ? "s" : ""}`) : null),
  })),
];

/** The seven patterns that only count signs (Sankhya) give way when a pattern of shape is present. */
const SANKHYA = ["gola", "yuga", "shula", "kedara", "pasha", "dama", "veena"], SHAPES = ["rajju", "musala", "nala", "kamala", "vapi", "shringataka", "yupa", "nauka", "ardhachandra", "chakra", "samudra"];
/** The fourteen other shapes of BPHS 35.8-14. They are told with their verses among the book rules; here they only take the place of a pattern of number (35.17). */
function otherShape(c: Chart): boolean {
  const h = SEVEN.map((g) => c.p[g].house), held = new Set(h), just = (l: number[]) => held.size === l.length && l.every((x) => held.has(x)), run = (from: number, k: number) => Array.from({ length: k }, (_, i) => ((from - 1 + i) % 12) + 1);
  const soft = SEVEN.map((g) => benefic(c, g)), pure = (s: boolean) => KENDRA.filter((k) => held.has(k) && h.every((x, i) => x !== k || soft[i] === s)).length >= 3, split = (s: boolean) => just(KENDRA) && h.every((x, i) => (soft[i] === s ? [1, 7] : [4, 10]).includes(x));
  return pure(true) || pure(false) || split(true) || split(false) || [[1, 4], [4, 7], [7, 10], [1, 10], [1, 7], [4, 10], [2, 6, 10], [3, 7, 11], [4, 8, 12], run(4, 4), run(7, 4), run(10, 4), run(4, 7), run(7, 7), run(10, 7)].some(just);
}
/** All combinations present, strongest first. Without a birth time, only those that would hold whichever sign was rising. */
export function yogas(c: Chart): Yoga[] {
  if (!timed(c)) {
    const turns = Array.from({ length: 12 }, (_, s) => yogas(turned(c, s))), order = ["strong", "moderate", "light"] as const;
    return turns[0].flatMap((y) => {
      const all = turns.map((t) => t.find((x) => x.id === y.id)).filter((x) => !!x);
      if (all.length < 12) return [];
      // Only a reason true for every rising sign may be given, and only the least strength.
      const because = y.because.filter((x) => !/house \d+$/.test(x) && all.every((o) => o.because.includes(x)));
      return [{ ...y, because: because.length ? because : ["It holds whatever the hour, each time through different planets"], planets: y.planets.filter((g) => all.every((o) => o.planets.includes(g))), strength: order[Math.max(...all.map((o) => order.indexOf(o.strength)))] }];
    });
  }
  const rank = { strong: 0, moderate: 1, light: 2 }, hits = RULES.flatMap((r) => { const hit = r.test(c); return hit ? [{ r, hit }] : []; });
  const shaped = otherShape(c) || hits.some((x) => SHAPES.includes(x.r.id));
  return hits.filter((x) => !(shaped && SANKHYA.includes(x.r.id))).map(({ r, hit }) => {
    const { grade = hit.planets, ...rest } = hit, group = hit.group ?? r.group, good = grade.filter((g) => strongDignity(c.p[g].dignity)).length, poor = grade.filter((g) => weakDignity(c.p[g].dignity) || c.p[g].combust).length;
    // A hard combination presses less when its planets are strong, and more when they are weak.
    const up = group === "trial" ? poor : good, down = group === "trial" ? good : poor;
    const strength: Yoga["strength"] = group === "pattern" || group === "mind" ? "light" : up > down ? "strong" : down > up && down * 2 > grade.length ? "light" : "moderate";
    return { id: r.id, name: r.name, source: r.source, meaning: r.meaning, ...rest, group, strength, share: (rarity.share as Record<string, number>)[r.id] ?? 0 };
  }).sort((a, b) => rank[a.strength] - rank[b.strength] || a.share - b.share);
}
export { housesRuled, norm360, signOfHouse };
