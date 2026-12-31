/** Named combinations. Each rule returns its evidence, so a reading can always say why. */
import { norm360, sep } from "./angle.ts";
import { aspectsSign, benefic, housesRuled, inHouse, linked, lordOf, signOfHouse, strongDignity, together, waxing, weakDignity, type Chart } from "./chart.ts";
import { GRAHA_NAMES, houseFrom, isOdd, LORDS, modality, SEVEN, SIGNS, EXALT, type Graha } from "./zodiac.ts";

import rarity from "./rarity.json" with { type: "json" };

export type YogaGroup = "greatness" | "rise" | "wealth" | "mind" | "learning" | "character" | "pattern" | "trial" | "release";
export interface Yoga { id: string; name: string; group: YogaGroup; source: string; meaning: string; because: string[]; planets: Graha[]; strength: "strong" | "moderate" | "light";
  /** Share of births that have it, measured by our own engine over a large sample (tools/rarity.mjs). */
  share: number }
type Hit = { because: string[]; planets: Graha[] } | null;
interface Rule { id: string; name: string; group: YogaGroup; source: string; meaning: string; test: (c: Chart) => Hit }

const n = (g: Graha) => GRAHA_NAMES[g].en;
const KENDRA = [1, 4, 7, 10], TRIKONA = [1, 5, 9], DUSTHANA = [6, 8, 12];
const fromMoon = (c: Chart, g: Graha) => houseFrom(c.signs[g], c.signs.Mo);
const fromSun = (c: Chart, g: Graha) => houseFrom(c.signs[g], c.signs.Su);
const yes = (planets: Graha[], ...because: string[]): Hit => ({ planets, because });
const FIVE: Graha[] = ["Ma", "Me", "Ju", "Ve", "Sa"];
const at = (c: Chart, g: Graha) => `${n(g)} in ${SIGNS[c.signs[g]].en}, house ${c.p[g].house}`;

const mahapurusha = (g: Graha, name: string, meaning: string): Rule => ({
  id: name.toLowerCase(), name: `${name} yoga`, group: "greatness", source: "BPHS, Pancha Mahapurusha; Phaladeepika 6", meaning,
  test: (c) => (KENDRA.includes(c.p[g].house) && strongDignity(c.p[g].dignity) ? yes([g], `${at(c, g)}: ${c.p[g].dignity === "own" ? "its own sign" : c.p[g].dignity}, in an angle`) : null),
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
  { id: "gajakesari", name: "Gaja Kesari yoga", group: "greatness", source: "BPHS 36; Phaladeepika 6", meaning: "Good judgement, a good name and helpful friends; steadiness that others lean on.",
    test: (c) => (KENDRA.includes(fromMoon(c, "Ju")) && !weakDignity(c.p.Ju.dignity) && !c.p.Ju.combust ? yes(["Ju", "Mo"], `Jupiter is in house ${fromMoon(c, "Ju")} from the Moon`) : null) },
  { id: "budhaditya", name: "Budha Aditya yoga", group: "learning", source: "Traditional; Saravali 15", meaning: "Intelligence that gets noticed; skill in analysis, writing or administration.",
    test: (c) => (together(c, "Su", "Me") ? yes(["Su", "Me"], `Sun and Mercury together in ${SIGNS[c.signs.Su].en}`, c.p.Me.combust ? "Mercury is very close to the Sun, which dims it" : "Mercury stands clear of the Sun's glare") : null) },
  { id: "chandramangala", name: "Chandra Mangala yoga", group: "wealth", source: "Phaladeepika 6; B. V. Raman no. 5", meaning: "Drive to earn and to act; restless energy that does well in trade.",
    test: (c) => { const l = linked(c, "Mo", "Ma"); return l === "together" || l === "facing" ? yes(["Mo", "Ma"], `Moon and Mars are ${l === "together" ? "together" : "opposite each other"}`) : null; } },
  { id: "sunapha", name: "Sunapha yoga", group: "wealth", source: "BPHS 37; Brihat Jataka 13", meaning: "Earns by own effort; keeps what is earned.",
    test: (c) => { const g = FIVE.filter((x) => fromMoon(c, x) === 2); return g.length && !FIVE.some((x) => fromMoon(c, x) === 12) ? yes(g, `${g.map(n).join(", ")} second from the Moon`) : null; } },
  { id: "anapha", name: "Anapha yoga", group: "character", source: "BPHS 37; Brihat Jataka 13", meaning: "Composed manner, good health and a well-regarded name.",
    test: (c) => { const g = FIVE.filter((x) => fromMoon(c, x) === 12); return g.length && !FIVE.some((x) => fromMoon(c, x) === 2) ? yes(g, `${g.map(n).join(", ")} twelfth from the Moon`) : null; } },
  { id: "durudhara", name: "Durudhara yoga", group: "wealth", source: "BPHS 37; Brihat Jataka 13", meaning: "Support on both sides: means, movement and generous habits.",
    test: (c) => { const a = FIVE.filter((x) => fromMoon(c, x) === 2), b = FIVE.filter((x) => fromMoon(c, x) === 12); return a.length && b.length ? yes([...a, ...b], `${a.map(n).join(", ")} on one side of the Moon, ${b.map(n).join(", ")} on the other`) : null; } },
  { id: "kemadruma", name: "Kemadruma yoga", group: "trial", source: "BPHS 37; Brihat Jataka 13", meaning: "Stretches of feeling alone or unsupported; self-reliance is learnt early.",
    test: (c) => (!FIVE.some((x) => [2, 12].includes(fromMoon(c, x))) && !SEVEN.some((x) => x !== "Mo" && (KENDRA.includes(fromMoon(c, x)) || KENDRA.includes(c.p[x].house)))
      ? yes(["Mo"], "No planet beside the Moon, and none in an angle to break it") : null) },
  { id: "adhi", name: "Adhi yoga", group: "greatness", source: "BPHS 37; Brihat Jataka 13", meaning: "Leadership with good manners; reliable, prosperous and healthy.",
    test: (c) => { const g = (["Me", "Ju", "Ve"] as Graha[]).filter((x) => [6, 7, 8].includes(fromMoon(c, x))); return g.length === 3 ? yes(g, "Mercury, Jupiter and Venus all in the 6th, 7th or 8th from the Moon") : null; } },
  { id: "amala", name: "Amala yoga", group: "character", source: "Phaladeepika 6; BPHS 36", meaning: "A clean reputation that lasts; conduct others trust.",
    test: (c) => { const g = (["Me", "Ju", "Ve"] as Graha[]).filter((x) => benefic(c, x) && (c.p[x].house === 10 || fromMoon(c, x) === 10)); return g.length ? yes(g, ...g.map((x) => `${n(x)} is tenth from ${c.p[x].house === 10 ? "the ascendant" : "the Moon"}`)) : null; } },
  { id: "veshi", name: "Veshi yoga", group: "character", source: "Brihat Jataka 13; BPHS 38", meaning: "Even-tempered and truthful; steady gains.",
    test: (c) => { const g = FIVE.filter((x) => fromSun(c, x) === 2); return g.length && !FIVE.some((x) => fromSun(c, x) === 12) ? yes(g, `${g.map(n).join(", ")} second from the Sun`) : null; } },
  { id: "voshi", name: "Voshi yoga", group: "character", source: "Brihat Jataka 13; BPHS 38", meaning: "Skilled, generous and strong in memory.",
    test: (c) => { const g = FIVE.filter((x) => fromSun(c, x) === 12); return g.length && !FIVE.some((x) => fromSun(c, x) === 2) ? yes(g, `${g.map(n).join(", ")} twelfth from the Sun`) : null; } },
  { id: "ubhayachari", name: "Ubhayachari yoga", group: "greatness", source: "Brihat Jataka 13; BPHS 38", meaning: "Balanced strength on both sides of the Sun; capable of carrying weight in public life.",
    test: (c) => { const a = FIVE.filter((x) => fromSun(c, x) === 2), b = FIVE.filter((x) => fromSun(c, x) === 12); return a.length && b.length ? yes([...a, ...b], "Planets on both sides of the Sun") : null; } },
  { id: "rajayoga", name: "Raja yoga", group: "rise", source: "BPHS 39 and 41", meaning: "Position and recognition, which come forward in the periods of the planets that form it.",
    test: (c) => {
      const because: string[] = [], planets = new Set<Graha>();
      for (const k of [4, 7, 10]) for (const t of [5, 9]) {
        const a = lordOf(c, k), b = lordOf(c, t);
        if (a === b) { because.push(`${n(a)} rules both house ${k} and house ${t}`); planets.add(a); continue; }
        const l = linked(c, a, b);
        if (l) { because.push(`Lords of ${k} and ${t} (${n(a)}, ${n(b)}) are ${l === "together" ? "together" : l === "facing" ? "facing each other" : "in each other's signs"}`); planets.add(a).add(b); }
      }
      return because.length ? yes([...planets], ...because) : null;
    } },
  { id: "lagnaraja", name: "Ascendant-lord raja yoga", group: "rise", source: "BPHS 39", meaning: "Personal effort joins with good fortune; the person rises by being themselves.",
    test: (c) => { const l = lordOf(c, 1), hits = [5, 9].filter((h) => lordOf(c, h) !== l && linked(c, l, lordOf(c, h))); return hits.length ? yes([l, ...hits.map((h) => lordOf(c, h))], ...hits.map((h) => `The ascendant lord ${n(l)} joins ${n(lordOf(c, h))}, lord of ${h}`)) : null; } },
  { id: "dhana", name: "Dhana yoga", group: "wealth", source: "BPHS 41", meaning: "Earning power and the means to keep it.",
    test: (c) => {
      const because: string[] = [], planets = new Set<Graha>(), hs = [2, 5, 9, 11];
      hs.forEach((x, i) => hs.slice(i + 1).forEach((y) => { const a = lordOf(c, x), b = lordOf(c, y), l = linked(c, a, b); if (l) { because.push(`Lords of ${x} and ${y} (${n(a)}, ${n(b)}) are ${l === "exchange" ? "in each other's signs" : l === "facing" ? "facing each other" : "together"}`); planets.add(a).add(b); } }));
      return because.length ? yes([...planets], ...because) : null;
    } },
  { id: "lakshmi", name: "Lakshmi yoga", group: "wealth", source: "Phaladeepika 6; BPHS 36", meaning: "Fortune with good character; ease grows with age.",
    test: (c) => { const g = lordOf(c, 9), p = c.p[g]; return strongDignity(p.dignity) && (KENDRA.includes(p.house) || TRIKONA.includes(p.house)) && !weakDignity(c.p[lordOf(c, 1)].dignity) ? yes([g], `The ninth lord ${n(g)} is ${p.dignity} in house ${p.house}`) : null; } },
  { id: "vipareeta", name: "Vipareeta raja yoga", group: "rise", source: "Phaladeepika 6 (Harsha, Sarala, Vimala)", meaning: "Gain that comes out of difficulty; reverses turn into openings.",
    test: (c) => {
      const names: Record<number, string> = { 6: "Harsha", 8: "Sarala", 12: "Vimala" };
      const hits = DUSTHANA.filter((h) => DUSTHANA.includes(c.p[lordOf(c, h)].house));
      return hits.length ? yes(hits.map((h) => lordOf(c, h)), ...hits.map((h) => `${names[h]}: the lord of ${h}, ${n(lordOf(c, h))}, sits in house ${c.p[lordOf(c, h)].house}`)) : null;
    } },
  { id: "neechabhanga", name: "Neecha Bhanga raja yoga", group: "rise", source: "Phaladeepika 7", meaning: "A weak start that is made good; a late but real rise in what this planet stands for.",
    test: (c) => {
      const because: string[] = [], planets: Graha[] = [];
      for (const g of SEVEN) {
        if (c.p[g].dignity !== "debilitated") continue;
        const host = LORDS[c.signs[g]], up = SEVEN.find((x) => EXALT[x][0] === c.signs[g]), ok = (x?: Graha) => !!x && x !== g && (KENDRA.includes(c.p[x].house) || KENDRA.includes(fromMoon(c, x)));
        if (ok(host)) because.push(`${n(g)} is debilitated in ${SIGNS[c.signs[g]].en}, but that sign's lord ${n(host)} is in an angle`);
        else if (ok(up)) because.push(`${n(g)} is debilitated, but ${n(up!)}, exalted in that sign, is in an angle`);
        else continue;
        planets.push(g);
      }
      return because.length ? yes(planets, ...because) : null;
    } },
  { id: "parivartana", name: "Parivartana yoga", group: "rise", source: "Phaladeepika 6", meaning: "Two parts of life trade strength and rise together.",
    test: (c) => {
      const because: string[] = [], planets = new Set<Graha>();
      SEVEN.forEach((a, i) => SEVEN.slice(i + 1).forEach((b) => { if (LORDS[c.signs[a]] === b && LORDS[c.signs[b]] === a) { because.push(`${n(a)} and ${n(b)} exchange houses ${c.p[a].house} and ${c.p[b].house}`); planets.add(a).add(b); } }));
      return because.length ? yes([...planets], ...because) : null;
    } },
  { id: "saraswati", name: "Saraswati yoga", group: "learning", source: "Phaladeepika 6", meaning: "Learning, eloquence and a gift for the arts or scholarship.",
    test: (c) => { const g: Graha[] = ["Ju", "Ve", "Me"]; return g.every((x) => [1, 2, 4, 5, 7, 9, 10].includes(c.p[x].house)) && !weakDignity(c.p.Ju.dignity) ? yes(g, "Jupiter, Venus and Mercury all in angles, trines or the second") : null; } },
  { id: "gurumangala", name: "Guru Mangala yoga", group: "character", source: "Traditional", meaning: "Energy guided by principle; good at building and defending.",
    test: (c) => { const l = linked(c, "Ju", "Ma"); return l === "together" || l === "facing" ? yes(["Ju", "Ma"], `Jupiter and Mars are ${l === "together" ? "together" : "opposite each other"}`) : null; } },
  { id: "parvata", name: "Parvata yoga", group: "greatness", source: "Phaladeepika 6", meaning: "A generous, fortunate life with public standing.",
    test: (c) => { const g = SEVEN.filter((x) => benefic(c, x) && KENDRA.includes(c.p[x].house)); return g.length && [6, 8].every((h) => inHouse(c, h).every((x) => benefic(c, x))) ? yes(g, `Benefics in angles (${g.map(n).join(", ")}) and houses 6 and 8 free of malefics`) : null; } },
  { id: "kahala", name: "Kahala yoga", group: "rise", source: "Phaladeepika 6", meaning: "Boldness that wins a following.",
    test: (c) => { const a = lordOf(c, 4), b = lordOf(c, 9); return a !== b && KENDRA.includes(houseFrom(c.signs[a], c.signs[b])) && strongDignity(c.p[lordOf(c, 1)].dignity) ? yes([a, b], "Fourth and ninth lords in mutual angles, with a strong ascendant lord") : null; } },
  { id: "chamara", name: "Chamara yoga", group: "greatness", source: "Phaladeepika 6", meaning: "Honour, long life and wide learning.",
    test: (c) => { const g = lordOf(c, 1), p = c.p[g]; return p.dignity === "exalted" && KENDRA.includes(p.house) && aspectsSign(c, "Ju", p.sign) ? yes([g, "Ju"], `The ascendant lord ${n(g)} is exalted in an angle under Jupiter's gaze`) : null; } },
  { id: "akhanda", name: "Akhanda Samrajya yoga", group: "greatness", source: "Traditional; B. V. Raman", meaning: "Lasting command over resources.",
    test: (c) => ([2, 5, 11].some((h) => lordOf(c, h) === "Ju") && [2, 9, 11].some((h) => KENDRA.includes(fromMoon(c, lordOf(c, h)))) && strongDignity(c.p.Ju.dignity) ? yes(["Ju"], "Jupiter, strong, rules 2, 5 or 11, and a lord of 2, 9 or 11 is in an angle from the Moon") : null) },
  { id: "shubhakartari", name: "Shubha Kartari yoga", group: "character", source: "Phaladeepika 6", meaning: "Protected on both sides; help arrives when needed.",
    test: (c) => { const a = inHouse(c, 2), b = inHouse(c, 12); return a.length && b.length && [...a, ...b].every((g) => benefic(c, g)) ? yes([...a, ...b], "Benefics on both sides of the ascendant") : null; } },
  { id: "papakartari", name: "Papa Kartari yoga", group: "trial", source: "Phaladeepika 6", meaning: "Feels hemmed in at times; boundaries and patience are the remedy.",
    test: (c) => { const a = inHouse(c, 2), b = inHouse(c, 12); return a.length && b.length && [...a, ...b].every((g) => !benefic(c, g)) ? yes([...a, ...b], "Malefics on both sides of the ascendant") : null; } },
  { id: "daridra", name: "Daridra yoga", group: "trial", source: "BPHS 42", meaning: "Money needs planning: gains leak unless they are given a purpose.",
    test: (c) => { const g = lordOf(c, 11); return DUSTHANA.includes(c.p[g].house) && !strongDignity(c.p[g].dignity) ? yes([g], `The lord of gains, ${n(g)}, sits in house ${c.p[g].house}`) : null; } },
  { id: "shakata", name: "Shakata yoga", group: "trial", source: "Phaladeepika 6", meaning: "Fortune that rises and falls like a wheel; savings smooth the ride.",
    test: (c) => ([6, 8, 12].includes(fromMoon(c, "Ju")) && !KENDRA.includes(c.p.Ju.house) ? yes(["Ju", "Mo"], `Jupiter is in house ${fromMoon(c, "Ju")} from the Moon and not in an angle`) : null) },
  { id: "guruchandala", name: "Guru Chandala yoga", group: "trial", source: "Traditional", meaning: "Questions received wisdom; does best with a teacher chosen carefully.",
    test: (c) => (together(c, "Ju", "Ra") ? yes(["Ju", "Ra"], "Jupiter and Rahu share a sign") : null) },
  { id: "angaraka", name: "Angaraka yoga", group: "trial", source: "Traditional", meaning: "Strong heat and haste; sport, craft or service gives it a good channel.",
    test: (c) => (together(c, "Ma", "Ra") ? yes(["Ma", "Ra"], "Mars and Rahu share a sign") : null) },
  { id: "vishayoga", name: "Vish yoga (Punarphoo)", group: "trial", source: "Traditional; KP Punarphoo", meaning: "A serious heart; delays teach endurance, and routine and company lift the mood.",
    test: (c) => (together(c, "Mo", "Sa") ? yes(["Mo", "Sa"], "Moon and Saturn share a sign") : null) },
  { id: "pravrajya", name: "Pravrajya yoga", group: "release", source: "Brihat Jataka 15; BPHS 79", meaning: "A pull toward simplicity and inner life.",
    test: (c) => { const s = SEVEN.map((g) => c.signs[g]).find((x, _, all) => all.filter((y) => y === x).length >= 4); return s === undefined ? null : yes(SEVEN.filter((g) => c.signs[g] === s), `Four or more planets gathered in ${SIGNS[s].en}`); } },
  { id: "moksha", name: "Twelfth-house Ketu", group: "release", source: "Jaimini; Phaladeepika", meaning: "Detachment comes naturally; meditation, travel and solitude restore.",
    test: (c) => (c.p.Ke.house === 12 ? yes(["Ke"], "Ketu in the twelfth house") : null) },
  { id: "mahabhagya", name: "Mahabhagya yoga", group: "greatness", source: "Phaladeepika 6; B. V. Raman", meaning: "Great good fortune: popularity, a long life and a generous nature. The rule reads day births and night births differently by sex, so an astrologer confirms it.",
    test: (c) => { const o = [c.ascSign, c.signs.Su, c.signs.Mo].map(isOdd); return o.every(Boolean) || o.every((x) => !x) ? yes(["Su", "Mo"], `Ascendant, Sun and Moon all in ${o[0] ? "odd" : "even"} signs`) : null; } },
  { id: "pushkala", name: "Pushkala yoga", group: "greatness", source: "Phaladeepika 6", meaning: "Well spoken, well supported and comfortable.",
    test: (c) => { const h = LORDS[c.signs.Mo], l = lordOf(c, 1); return h !== l && linked(c, h, l) === "together" && KENDRA.includes(c.p[h].house) ? yes([h, l], `The Moon-sign lord ${n(h)} joins the ascendant lord ${n(l)} in an angle`) : null; } },
  { id: "vasumati", name: "Vasumati yoga", group: "wealth", source: "Phaladeepika 6; Brihat Jataka 13", meaning: "Means that grow; independence in money.",
    test: (c) => { const g = (["Ju", "Ve", "Me"] as Graha[]).filter((x) => [3, 6, 10, 11].includes(fromMoon(c, x))); return g.length === 3 ? yes(g, "Mercury, Jupiter and Venus all in growing houses (3, 6, 10, 11) from the Moon") : null; } },
  { id: "poornachandra", name: "Bright Moon", group: "mind", source: "BPHS 3", meaning: "A full, giving mind that people warm to.",
    test: (c) => (sep(c.p.Mo.lon, c.p.Su.lon) > 150 ? yes(["Mo"], `Born near the full Moon (${waxing(c) ? "waxing" : "waning"})`) : null) },
  { id: "vargottama", name: "Vargottama ascendant", group: "character", source: "Brihat Jataka 1; BPHS 6", meaning: "What you see is what is there: inner and outer nature agree.",
    test: (c) => { const nav = Math.floor((c.asc * 9) / 30) % 12; return nav === c.ascSign ? yes([], `The ascendant keeps the sign ${SIGNS[nav].en} in the navamsa`) : null; } },
  confined("rajju", "Rajju", "Loves movement; travel and change bring growth.", (c) => SEVEN.every((g) => modality(c.signs[g]) === 0)),
  confined("musala", "Musala", "Firm, proud and steady; builds things that stay.", (c) => SEVEN.every((g) => modality(c.signs[g]) === 1)),
  confined("nala", "Nala", "Adaptable and clever; many skills, best when one is chosen.", (c) => SEVEN.every((g) => modality(c.signs[g]) === 2)),
  confined("kamala", "Kamala", "Virtue and wide good name.", (_, h) => h.every((x) => KENDRA.includes(x))),
  confined("vapi", "Vapi", "Quietly gathers means and keeps them.", (_, h) => h.every((x) => [2, 5, 8, 11].includes(x)) || h.every((x) => [3, 6, 9, 12].includes(x))),
  confined("shringataka", "Shringataka", "Happy, active and liked; the later years are good.", (_, h) => h.every((x) => TRIKONA.includes(x))),
  confined("yupa", "Yupa", "Inclined to duty, giving and inner work.", (_, h) => h.every((x) => [1, 2, 3, 4].includes(x))),
  confined("nauka", "Nauka", "Gains through effort and travel; widely known.", (_, h) => h.every((x) => x <= 7) && new Set(h).size === 7),
  confined("ardhachandra", "Ardha Chandra", "Attractive presence and leadership.", (c) => { const s = new Set(SEVEN.map((g) => c.p[g].house)); return s.size === 7 && !KENDRA.includes(Math.min(...s)) && Math.max(...s) - Math.min(...s) === 6; }),
  confined("chakra", "Chakra", "Command and respect across many fields.", (_, h) => h.every((x) => x % 2 === 1) && new Set(h).size >= 6),
  confined("samudra", "Samudra", "Comfort and plenty, enjoyed calmly.", (_, h) => h.every((x) => x % 2 === 0) && new Set(h).size >= 6),
  ...([[1, "Gola", "Lives simply; strength comes from company and shared purpose."], [2, "Yuga", "Thinks differently from the crowd; needs steady ground."], [3, "Shula", "Sharp, brave and intense."], [4, "Kedara", "Grounded and helpful; grows things, in soil or in people."], [5, "Pasha", "Hard-working, sociable and well connected."], [6, "Dama", "Generous and public-spirited."], [7, "Veena", "Loves music, skill and good company; many interests."]] as const).map(([k, nm, meaning]): Rule => ({
    id: nm.toLowerCase(), name: `${nm} yoga`, group: "pattern", source: "BPHS, Sankhya yogas", meaning,
    test: (c) => (new Set(SEVEN.map((g) => c.signs[g])).size === k ? yes([...SEVEN], `The seven planets occupy ${k} sign${k > 1 ? "s" : ""}`) : null),
  })),
];

/** All combinations present, strongest first. */
export function yogas(c: Chart): Yoga[] {
  const rank = { strong: 0, moderate: 1, light: 2 };
  return RULES.flatMap((r) => {
    const hit = r.test(c);
    if (!hit) return [];
    const good = hit.planets.filter((g) => strongDignity(c.p[g].dignity)).length, poor = hit.planets.filter((g) => weakDignity(c.p[g].dignity) || c.p[g].combust).length;
    const strength: Yoga["strength"] = r.group === "pattern" || r.group === "mind" ? "light" : good > poor ? "strong" : poor > good && poor * 2 > hit.planets.length ? "light" : "moderate";
    return [{ id: r.id, name: r.name, group: r.group, source: r.source, meaning: r.meaning, ...hit, strength, share: (rarity.share as Record<string, number>)[r.id] ?? 0 }];
  }).sort((a, b) => rank[a.strength] - rank[b.strength] || a.share - b.share);
}
export { housesRuled, norm360, signOfHouse };
