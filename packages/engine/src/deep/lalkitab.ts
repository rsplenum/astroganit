/** Lal Kitab. The birth signs are dropped: the ascendant house is always 1 and each house keeps the sign of its number.
 *  LK52 is the grammar part of the 1952 edition and LK41 the third part of 1941 (Pt. Rup Chand Joshi), by printed page; FP is the Future Point course in Hindi.
 *  Houses are 1-12. The chart of a year, month or day is the same kind of object as the birth chart, so every reading below works on all of them. */
import { mod } from "../angle.ts";
import type { Chart } from "../chart.ts";
import { GRAHAS, type Graha } from "../zodiac.ts";

export interface LalChart { kind: "birth" | "year" | "month" | "day" | "hour"; at: Record<Graha, number> }
export const lalChart = (c: Chart): LalChart => ({ kind: "birth", at: Object.fromEntries(GRAHAS.map((g) => [g, c.p[g].house])) as Record<Graha, number> });
const inside = (l: LalChart, h: number) => GRAHAS.filter((g) => l.at[g] === h);
const SINNERS: readonly Graha[] = ["Sa", "Ra", "Ke"];

// ---------------------------------------------------------------- tables
/** LK52 51. Ketu is exalted in 12, as the text on 53-55 says; the table prints Rahu there, whom the same pages debilitate in 12. */
export const LAL_EXALTED: Record<Graha, number[]> = { Su: [1], Mo: [2], Ma: [10], Me: [6], Ju: [4], Ve: [12], Sa: [7], Ra: [3, 6], Ke: [9, 12] };
export const LAL_DEBILITATED: Record<Graha, number[]> = { Su: [7], Mo: [8], Ma: [4], Me: [12], Ju: [10], Ve: [6], Sa: [1], Ra: [9, 12], Ke: [3, 6] };
/** Lords of the fixed signs; Ketu shares 6 and Rahu 12. */
export const LAL_OWN: Record<Graha, number[]> = { Su: [5], Mo: [4], Ma: [1, 8], Me: [3, 6], Ju: [9, 12], Ve: [2, 7], Sa: [10, 11], Ra: [12], Ke: [6] };
/** Pakka ghar, the house where a planet is at home for good (LK52 29, 51). */
export const PAKKA_GHAR: Record<Graha, number[]> = { Su: [1], Mo: [4], Ma: [3, 8], Me: [7], Ju: [2, 5, 9, 11], Ve: [7], Sa: [8, 10], Ra: [12], Ke: [6] };
/** LK52 31. Not mutual everywhere: the Moon counts Mercury a friend, Mercury counts the Moon an enemy. */
export const LAL_FRIENDS: Record<Graha, Graha[]> = { Ju: ["Su", "Ma", "Mo"], Su: ["Ju", "Ma", "Mo"], Mo: ["Su", "Me"], Ve: ["Sa", "Me", "Ke"], Ma: ["Su", "Mo", "Ju"], Me: ["Su", "Ve", "Ra"], Sa: ["Me", "Ve", "Ra"], Ra: ["Me", "Sa", "Ke"], Ke: ["Ve", "Ra"] };
export const LAL_ENEMIES: Record<Graha, Graha[]> = { Ju: ["Ve", "Me"], Su: ["Ve", "Sa", "Ra", "Ke"], Mo: ["Ke", "Ra"], Ve: ["Su", "Mo", "Ra"], Ma: ["Me", "Ke"], Me: ["Mo"], Sa: ["Su", "Mo", "Ma"], Ra: ["Su", "Ve", "Ma"], Ke: ["Mo", "Ma"] };
const foes = (a: Graha, b: Graha) => LAL_ENEMIES[a].includes(b) || LAL_ENEMIES[b].includes(a);
/** Pairs that in one house act as another planet, the masnui or made-up planets (LK52 27). */
export const MASNUI: readonly { pair: [Graha, Graha]; acts: Graha; as: string }[] = [
  { pair: ["Su", "Ve"], acts: "Ju", as: "Jupiter" }, { pair: ["Me", "Ve"], acts: "Su", as: "Sun" }, { pair: ["Su", "Ju"], acts: "Mo", as: "Moon" }, { pair: ["Ra", "Ke"], acts: "Ve", as: "Venus" },
  { pair: ["Su", "Me"], acts: "Ma", as: "good Mars" }, { pair: ["Su", "Sa"], acts: "Ma", as: "bad Mars, and debilitated Rahu" }, { pair: ["Ju", "Ra"], acts: "Me", as: "Mercury" },
  { pair: ["Ju", "Ve"], acts: "Sa", as: "Saturn of Ketu's temper" }, { pair: ["Ma", "Me"], acts: "Sa", as: "Saturn of Rahu's temper" }, { pair: ["Ma", "Sa"], acts: "Ra", as: "exalted Rahu" },
  { pair: ["Ve", "Sa"], acts: "Ke", as: "exalted Ketu" }, { pair: ["Mo", "Sa"], acts: "Ke", as: "debilitated Ketu" },
];
/** Which house looks at which, with its share in percent (LK52 102-104). Only house 8 looks back. */
export const LAL_ASPECTS: Readonly<Record<number, readonly (readonly [number, number])[]>> = { 1: [[7, 100]], 2: [[6, 25]], 3: [[9, 50], [11, 50]], 4: [[10, 100]], 5: [[9, 50]], 6: [[12, 25]], 8: [[2, 100], [12, 25]] };
/** Planet that wakes a sleeping house (LK52 51, 98). */
const WAKES: readonly Graha[] = ["Ma", "Mo", "Me", "Mo", "Su", "Ra", "Ve", "Mo", "Ju", "Sa", "Ju", "Ke"];
/** A planet sleeps when every house listed against its own is empty: by its aspect (LK52 97), by the notes on 2, 9 and 10 (98) and on 7 and 11 (the verses of those houses; FP). */
const SLEEPS_WITHOUT: Readonly<Record<number, readonly number[]>> = { 1: [7], 2: [10], 3: [9, 11], 4: [10], 5: [9], 6: [12], 7: [1], 8: [2, 12], 9: [2], 10: [2], 11: [3], 12: [6, 8] };
/** Age after which, and the event with which, a sleeping planet wakes by itself (LK52 99). */
export const WAKING: Record<Graha, { age: number; with: string }> = {
  Ju: { age: 16, with: "starting work" }, Su: { age: 22, with: "government service or dealings" }, Mo: { age: 24, with: "study" }, Ve: { age: 25, with: "marriage" }, Ma: { age: 28, with: "married life" },
  Me: { age: 34, with: "trade, or a sister's or daughter's marriage" }, Sa: { age: 36, with: "building a house" }, Ra: { age: 42, with: "ties with the in-laws" }, Ke: { age: 48, with: "children" },
};

// ---------------------------------------------------------------- the 120-year table
/** House a planet moves to, by running year of life (row) and birth house (column); A = 10, B = 11, C = 12. Printed in LK41 364-377 and LK52 222-225, read from both.
 *  Each edition has two misprints that the other corrects: LK41 year 117 house 5 and year 120 house 1, LK52 year 76 house 8 and year 96 house 12. */
const YEAR_ROWS: readonly string[] = [
  "19A352B76C48 41C9375628AB 941283A57BC6 3841A96B572C B3841592C67A 5C384B291A67 7695C41AB283 276C9A3185B4 C276B184A359 AB276C483195",
  "85BA76C39412 6A5B287C4931 15A8B672C394 4132578B6CA9 94168527BAC3 3941C86527BA B3941A56782C 5B6941C8A237 7AB3941C8562 275C39A1468B",
  "C285A3941B76 AC276B395148 86CA72B39415 687B2C4A3951 16A32874B5C9 4138672BC95A 9415ABC76823 3941B56872AC B3941682AC75 5B89413C2A67",
  "75BC941A8632 275B3CA64198 C26A8391574B AC2759B31486 8AC6724593B1 6872CA593B14 13A69C75B248 41386527CAB9 941C82AB6357 3941B86C257A",
  "B7941682AC35 5B89C13476A2 75B2341A89C6 2A5349C8176B C265A7913B84 AC2753B64891 86CA7B495123 687B2A53941C 17A6C284B935 41836C5B27A9",
  "941283C67A5B 3941B72C586A BA741639C582 5B394162AC78 75B8391A642C 235B94A186C7 C265A8974B13 AC275B483196 86CA75B39241 689C2A7513B4",
  "1BA6C2478953 41683C2A957B 941286CB73A5 3941687C52BA B2941583AC67 5A392168B7C4 75B3A419C682 235B97A1684C C875B3941A26 AC275B364198",
  "86CA79B52431 678C4A523B19 14A6CB782593 42386C1B7A59 9A13862754CB 3961285CB7A4 B394128AC675 5B497162AC38 75B294C6318A 285B47A3196C",
  "C175BA948326 AC27534968B1 86CA35B19247 678CA9354B12 13A6C28B5497 41836CB279A5 941738C526BA 39418A27C56B BA94167C3852 5B694138A27C",
  "75B2A46983C1 275B93A41C86 C8752B916A34 AC28B5469713 86CA57134B29 623C795AB148 19A6C275348B 4168ACB29735 941268CB53A7 3A81576C29B4",
  "B394168A75C2 5B3941268C7A 75B39418CA26 275B39A1684C C245B397A618 AC2785394B61 86CA7B431259 687C2A54B193 19A6C27B5348 4168AC3572B9",
  "941258CA673B 3A89B7412C65 B3941627A58C 5B314A68C972 75B3941C8A26 275B39A648C1 C24561893BA7 AC278B931654 86CA75B29413 687C2354B19A",
].flatMap((s) => s.split(" "));
export const yearHouse = (year: number, birthHouse: number): number => parseInt(YEAR_ROWS[mod(year - 1, 120)][birthHouse - 1], 13);
/** Chart of a running year of life, 1 for the first year. Null outside 1-120. */
export const lalYear = (birth: LalChart, year: number): LalChart | null => (Number.isInteger(year) && year >= 1 && year <= 120
  ? { kind: "year", at: Object.fromEntries(GRAHAS.map((g) => [g, yearHouse(year, birth.at[g])])) as Record<Graha, number> } : null);
const turn = (l: LalChart, by: number, kind: LalChart["kind"]): LalChart => ({ kind, at: Object.fromEntries(GRAHAS.map((g) => [g, mod(l.at[g] - 1 + by, 12) + 1])) as Record<Graha, number> });
/** Month chart: the Sun's house in the year chart is given the number of the month, 1-12 from the birthday (LK52 220-221). */
export const lalMonth = (year: LalChart, month: number) => turn(year, month - year.at.Su, "month");
/** Day chart: counting from Mars in the month chart as 1, Mars goes to the day's number. */
export const lalDay = (month: LalChart, day: number) => turn(month, day - 1, "day");
/** Hour chart: the same from the day chart with Jupiter. */
export const lalHour = (day: LalChart, hour: number) => turn(day, hour - 1, "hour");
/** Running year of life at an instant. */
export function runningYear(birthMs: number, ms: number): number {
  const a = new Date(birthMs), b = new Date(ms), years = b.getUTCFullYear() - a.getUTCFullYear(), back = Date.UTC(a.getUTCFullYear() + years, a.getUTCMonth(), a.getUTCDate(), a.getUTCHours(), a.getUTCMinutes()) > ms;
  return years - (back ? 1 : 0) + 1;
}
/** House that colours a running year. Grown charts take three years to a house; a minor chart takes one house a year up to twelve (LK41 364-377; LK52 49, where year 10 is misprinted 2). */
export const houseOfYear = (year: number, minor = false): number => (minor && year <= 12 ? [7, 4, 9, 10, 11, 3, 2, 5, 6, 12, 1, 8][year - 1] : [1, 2, 3, 10, 11, 12, 4, 5, 6, 7, 8, 9][Math.floor(mod(year - 1, 36) / 3)]);
/** The 35-year round of planets (LK52 33, 39). Begun with Saturn at birth, so that each planet comes in at its own age: Jupiter 16, Sun 22, and on to Ketu 48. */
export const LAL_ROUND: readonly [Graha, number][] = [["Sa", 6], ["Ra", 6], ["Ke", 3], ["Ju", 6], ["Su", 2], ["Mo", 1], ["Ve", 3], ["Ma", 6], ["Me", 2]];
export function roundPlanet(year: number): { planet: Graha; from: number; to: number; round: number } {
  const round = Math.floor((year - 1) / 35); let from = round * 35 + 1;
  for (const [planet, n] of LAL_ROUND) { if (year < from + n) return { planet, from, to: from + n - 1, round: round + 1 }; from += n; }
  throw new Error("unreachable");
}

// ---------------------------------------------------------------- readings
export interface LalPlanet { planet: Graha; house: number; exalted: boolean; debilitated: boolean; own: boolean; pakka: boolean; asleep: boolean; /** Houses that had to be empty for it to sleep. */ because: number[]; enemiesWith: Graha[]; enemiesSeeing: Graha[]; /** Kayam: untouched by any enemy, by company, aspect or exchange. */ steady: boolean }
const sees = (from: number, to: number) => (LAL_ASPECTS[from] ?? []).find(([h]) => h === to)?.[1] ?? 0;
export function lalPlanets(l: LalChart): LalPlanet[] {
  const pairs = companions(l), LOW = [1, 2, 3, 4, 5, 6], HIGH = [7, 8, 9, 10, 11, 12], bare = (hs: readonly number[]) => hs.every((h) => !inside(l, h).length);
  return GRAHAS.map((g) => {
    // With one half of the chart bare, every planet of the other half sleeps (LK52 97).
    const house = l.at[g], pakka = PAKKA_GHAR[g].includes(house), far = house > 6 ? LOW : HIGH, need = bare(far) ? far : SLEEPS_WITHOUT[house], asleep = !pakka && bare(need);
    const enemiesWith = inside(l, house).filter((x) => x !== g && foes(g, x)), enemiesSeeing = GRAHAS.filter((x) => x !== g && foes(g, x) && sees(l.at[x], house) > 0);
    return { planet: g, house, exalted: LAL_EXALTED[g].includes(house), debilitated: LAL_DEBILITATED[g].includes(house), own: LAL_OWN[g].includes(house), pakka, asleep, because: asleep ? [...need] : [], enemiesWith, enemiesSeeing,
      steady: !enemiesWith.length && !enemiesSeeing.length && !pairs.some((p) => p.pair.includes(g) && foes(p.pair[0], p.pair[1])) };
  });
}
/** Empty houses that no planet looks at, and the planet whose help wakes each. */
export const sleepingHouses = (l: LalChart): { house: number; wake: Graha }[] => Array.from({ length: 12 }, (_, i) => i + 1).filter((h) => !inside(l, h).length && !GRAHAS.some((g) => sees(l.at[g], h) > 0)).map((house) => ({ house, wake: WAKES[house - 1] }));
/** Saathi grah: two planets that have taken each other's house, by home, by exaltation or by debilitation (LK52 43). They stop harming each other, even as enemies. */
export function companions(l: LalChart): { pair: [Graha, Graha]; by: "home" | "exaltation" | "debilitation"; enemies: boolean }[] {
  const home = Object.fromEntries(GRAHAS.map((g) => [g, [...LAL_OWN[g], ...PAKKA_GHAR[g]]])) as Record<Graha, number[]>;
  return GRAHAS.flatMap((a, i) => GRAHAS.slice(i + 1).flatMap((b) => ([["home", home], ["exaltation", LAL_EXALTED], ["debilitation", LAL_DEBILITATED]] as const)
    .filter(([, t]) => l.at[a] !== l.at[b] && t[b].includes(l.at[a]) && t[a].includes(l.at[b])).slice(0, 1).map(([by]) => ({ pair: [a, b] as [Graha, Graha], by, enemies: foes(a, b) }))));
}
/** Made-up planets standing in the chart. */
export const masnui = (l: LalChart) => MASNUI.filter(({ pair: [a, b] }) => l.at[a] === l.at[b]).map((m) => ({ ...m, house: l.at[m.pair[0]] }));
export type HouseTie = "help" | "facing" | "clash" | "foundation" | "deceit" | "wall" | "sudden";
/** Ties by distance (LK52 110-118): fifth helps, seventh faces, eighth clashes, ninth is a foundation, tenth deceives, second shares a wall. `sudden` is the book's own list of houses that strike each other without warning. */
const SUDDEN: readonly (readonly [number, number])[] = [[1, 3], [1, 7], [1, 11], [2, 4], [4, 6], [4, 10], [5, 7], [7, 9], [8, 10], [10, 12]];
export function houseTies(l: LalChart): { from: Graha; to: Graha; tie: HouseTie; friends: boolean; enemies: boolean }[] {
  const by: Partial<Record<number, HouseTie>> = { 1: "wall", 4: "help", 6: "facing", 7: "clash", 8: "foundation", 9: "deceit" };
  return GRAHAS.flatMap((from) => GRAHAS.filter((to) => to !== from).flatMap((to) => {
    const a = l.at[from], b = l.at[to], ties: HouseTie[] = []; if (by[mod(b - a, 12)]) ties.push(by[mod(b - a, 12)]!);
    if (SUDDEN.some(([x, y]) => x === a && y === b)) ties.push("sudden");
    return ties.map((tie) => ({ from, to, tie, friends: LAL_FRIENDS[from].includes(to), enemies: foes(from, to) }));
  }));
}

export interface TewaKind { id: "blind" | "half-blind" | "righteous" | "minor" | "grown"; name: string; holds: boolean; why: string; planets: Graha[] }
/** Kinds of chart (LK52 42-43, 48-49, 226-227). */
export function tewaKinds(l: LalChart): TewaKind[] {
  const ten = inside(l, 10), clash: Record<string, Graha[]> = { Me: ["Ju", "Mo", "Ma"], Ve: ["Ju", "Su", "Mo", "Ra"], Sa: ["Su", "Mo", "Ma"], Ra: ["Su", "Mo", "Ma", "Ju"], Ke: ["Su", "Mo", "Ma"] };
  const blind = ten.filter((a) => ten.some((b) => clash[a]?.includes(b) || clash[b]?.includes(a))), fist = [1, 4, 7, 10].flatMap((h) => inside(l, h));
  const nodes = (["Ra", "Ke"] as const).filter((n) => l.at[n] === 4 || l.at[n] === l.at.Mo), saturn = l.at.Sa === 11 || l.at.Sa === l.at.Ju;
  const minor = !fist.length || fist.every((g) => SINNERS.includes(g)) || (fist.length === 1 && fist[0] === "Me");
  return [
    { id: "blind", name: "Andha tewa", holds: blind.length > 1, why: blind.length > 1 ? "enemies share house 10" : "no enemies share house 10", planets: blind },
    { id: "half-blind", name: "Nahorata tewa", holds: l.at.Su === 4 && l.at.Sa === 7, why: "Sun in 4 with Saturn in 7", planets: l.at.Su === 4 && l.at.Sa === 7 ? ["Su", "Sa"] : [] },
    { id: "righteous", name: "Dharmi tewa", holds: nodes.length > 0 && saturn, why: "Rahu or Ketu in 4 or with the Moon, and Saturn in 11 or with Jupiter; each so placed keeps from harm by itself", planets: [...nodes, ...(saturn ? (["Sa"] as const) : [])] },
    { id: "minor", name: "Nabalig tewa", holds: minor, why: !fist.length ? "houses 1, 4, 7 and 10 are empty" : minor ? "houses 1, 4, 7 and 10 hold only Saturn, Rahu, Ketu, or Mercury alone" : "houses 1, 4, 7 and 10 are in use", planets: minor ? fist : [] },
    { id: "grown", name: "Balig tewa", holds: l.at.Me === 6 && [1, 5, 11].includes(l.at.Su), why: "Mercury in 6 with the Sun in 1, 5 or 11", planets: l.at.Me === 6 && [1, 5, 11].includes(l.at.Su) ? ["Me", "Su"] : [] },
  ];
}

export interface Rin { id: string; name: string; of: Graha; holds: boolean; /** Planets that cause it, with the houses they sit in. */ by: { planet: Graha; house: number }[]; /** The chief planet is away from the houses that would excuse it. */ away: boolean; full: boolean }
/** Inherited debts (LK52 125-129). `by` lists the enemy in the planet's own ground (the table on 125-127, widened by the second table on 128-129). `full` also needs the planet itself outside the excusing houses
 *  and a house among 2, 5, 9 and 12 in poor state, as 129 asks. Judged from the birth chart only. The book's stories of ancestral sin are left out. */
const RINS: readonly { id: string; name: string; of: Graha; foes: Record<number, Graha[]>; excused: number[] }[] = [
  { id: "pitri", name: "Ancestral debt", of: "Ju", foes: { 2: ["Ve", "Me", "Ra", "Sa"], 5: ["Ve", "Me", "Ra"], 9: ["Ve", "Me", "Ra"], 12: ["Ve", "Me", "Ra"] }, excused: [2, 3, 5, 6, 9, 12] },
  { id: "self", name: "Own debt", of: "Su", foes: { 5: ["Ve", "Sa", "Ra", "Ke"] }, excused: [1, 11] },
  { id: "mother", name: "Mother's debt", of: "Mo", foes: { 4: ["Ke", "Ve", "Me", "Sa"] }, excused: [4] },
  { id: "wife", name: "Wife's debt", of: "Ve", foes: { 2: ["Su", "Mo", "Ra"], 7: ["Su", "Mo", "Ra"] }, excused: [1, 8] },
  { id: "kin", name: "Relatives' debt", of: "Ma", foes: { 1: ["Me", "Ke"], 8: ["Me", "Ke"] }, excused: [7] },
  { id: "sister", name: "Sister's or daughter's debt", of: "Me", foes: { 3: ["Mo"], 6: ["Mo"] }, excused: [2, 12] },
  { id: "cruelty", name: "Debt of harshness", of: "Sa", foes: { 10: ["Su", "Mo", "Ma"], 11: ["Su", "Mo", "Ma"] }, excused: [3, 4] },
  { id: "unborn", name: "Debt of the unborn", of: "Ra", foes: { 12: ["Su", "Ve", "Ma"] }, excused: [6] },
  { id: "divine", name: "Debt to God", of: "Ke", foes: { 6: ["Mo", "Ma"] }, excused: [2] },
];
export function rins(l: LalChart): Rin[] {
  const poor = [2, 5, 9, 12].some((h) => inside(l, h).some((g) => LAL_DEBILITATED[g].includes(h) || inside(l, h).some((x) => x !== g && foes(g, x))));
  return RINS.map((r) => {
    const by = Object.entries(r.foes).flatMap(([h, list]) => list.filter((g) => l.at[g] === +h).map((planet) => ({ planet, house: +h }))), away = !r.excused.includes(l.at[r.of]);
    return { id: r.id, name: r.name, of: r.of, holds: by.length > 0, by, away, full: by.length > 0 && away && poor };
  });
}

/** Small acts of care, one line each in our own words, from the do-lists of FP. Only kindness, courtesy and honesty are kept: nothing that costs much, goes to a practitioner, touches an animal beyond feeding it, or works by fear. */
const KIND: readonly [Graha, number, string][] = [
  ["Su", 4, "Share a meal with people who cannot see, at the family home."], ["Su", 7, "Look after a dark-coloured cow."], ["Su", 8, "Ask your mother for her blessing before you set out."], ["Su", 11, "Keep your word and guard what others trust you with."], ["Su", 12, "Never give false witness."],
  ["Mo", 1, "Touch the feet of an old woman and take her blessing."], ["Mo", 3, "Give little girls a meal."], ["Mo", 4, "Offer every guest milk or water."], ["Mo", 5, "Do some public service and stay with the truth."], ["Mo", 8, "Take the blessing of your mother or an old woman; keep clear of deceit."], ["Mo", 9, "Spend time caring for your elders."],
  ["Ma", 1, "Tend a peepal tree."], ["Ma", 4, "Put out sugar for the birds; ask a widowed aunt for her blessing."], ["Ma", 7, "Treat your sister to something sweet."], ["Ma", 8, "Take the blessing of a widow."], ["Ma", 9, "Stay close to your elder brother and hear his advice; water a neem tree."], ["Ma", 10, "Help someone who has no children to care for them."], ["Ma", 12, "Share sweet bread with street dogs."],
  ["Me", 10, "Keep a piece of your own bread for the crows."],
  ["Ju", 4, "Seek the blessing of elders and holy people."], ["Ju", 9, "Live in harmony with your elders and take their blessing."], ["Ju", 12, "Serve the holy and the learned; remember God daily."],
  ["Ve", 1, "Look after a dark-coloured cow."], ["Ve", 5, "Care for your mother, and feed cows green fodder."], ["Ve", 7, "Take your parents' blessing."], ["Ve", 8, "Bow your head in a place of worship."], ["Ve", 12, "Look after a cow."],
  ["Sa", 4, "Help a labourer."], ["Sa", 7, "Look after a dark-coloured cow."], ["Sa", 10, "Share a meal with people who cannot see."],
  ["Ra", 9, "Stay on good terms with your brothers and sisters; take your father's blessing."],
  ["Ke", 6, "Give a warm blanket at a place of worship."],
];
export const kindActs = (l: LalChart): { planet: Graha; house: number; act: string }[] => KIND.filter(([g, h]) => l.at[g] === h).map(([planet, house, act]) => ({ planet, house, act }));
