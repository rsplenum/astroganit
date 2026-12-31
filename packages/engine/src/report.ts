/**
 * The reading: turns a chart into plain statements, each with its evidence.
 * No randomness and no AI. The same birth gives the same words every time.
 * It never speaks of death, disease or certainty; `health` is read as vitality and habits only.
 */
import { ashtakavarga, type Ashtakavarga } from "./ashtakavarga.ts";
import { aspectsSign, benefic, housesRuled, inHouse, lordOf, lordship, signOfHouse, strongDignity, timed, weakDignity, type Chart, type Placement } from "./chart.ts";
import { subPeriods, running, vimshottari, type Period } from "./dashas.ts";
import { doshas, mangalDosha, type Dosha } from "./doshas.ts";
import { ASC, DASHA, HOUSES, IN_HOUSE, MOON, NAK_TEXT, PRACTICE, GRAHA_THEME } from "./texts.ts";
import { lifted, yogas, type Yoga } from "./yogas.ts";
import rarity from "./rarity.json" with { type: "json" };
import { vargaSign } from "./vargas.ts";
import { dignity, GRAHA_NAMES, GRAHAS, houseFrom, LORDS, NAKSHATRAS, SIGNS, type Graha } from "./zodiac.ts";
import { DAY_MS } from "./time.ts";

const n = (g: Graha) => GRAHA_NAMES[g].en;
/** Inside a sentence: "the Sun", "the Moon", and the rest by name. */
export const named = (g: Graha) => (g === "Su" || g === "Mo" ? "the " : "") + n(g);
const ord = (h: number) => h + (["th", "st", "nd", "rd"][h % 100 > 10 && h % 100 < 14 ? 0 : h % 10] ?? "th");
export interface Statement { title: string; text: string; because: string[] }
export interface Evidence { text: string; weight: number }
export interface Window { start: number; end: number; lords: [Graha, Graha]; why: string }
export type Verdict = "flows" | "steady" | "asks for care";
/** `rank` is the share of births (0 to 1) whose score for this part of life is lower, half of the ties counted; the verdict rests on it. */
export interface Area { id: string; title: string; verdict: Verdict; score: number; rank: number; houses: number[]; lead: string; evidence: Evidence[]; windows: Window[];
  /** When no stretch has both lords: the great period running now, if its lord belongs here, and stretches where only the shorter lord does. */
  throughout: { lord: Graha; end: number; why: string } | null; lighter: { start: number; end: number; lord: Graha; why: string }[] }
export interface Reading {
  headline: string; nature: Statement[]; planets: (Statement & { graha: Graha })[]; areas: Area[];
  now: { chain: Period[]; text: string[]; next: Period | null }; yogas: Yoga[]; doshas: Dosha[]; practice: { graha: Graha; text: string; why: string }[];
  ashtakavarga: Ashtakavarga;
}

const AREAS: { id: string; title: string; houses: number[]; karaka: Graha[]; varga: number; good: string; mid: string; low: string }[] = [
  { id: "work", title: "Work and standing", houses: [10], karaka: ["Su", "Sa"], varga: 10, good: "Work is one of the strong rooms of this chart. Position comes, and holds.", mid: "Work rewards steady effort. Progress comes in steps, more by persistence than by luck.", low: "Work takes patience and a few changes of direction. Skill matters more than titles here." },
  { id: "money", title: "Money", houses: [2, 11], karaka: ["Ju"], varga: 2, good: "The chart supports both earning and keeping.", mid: "Money comes with effort; keeping it needs a plan.", low: "Money needs structure: a budget, few debts, and advice you can check." },
  { id: "marriage", title: "Marriage and partnership", houses: [7], karaka: ["Ve"], varga: 9, good: "Partnership is well supported and helps you grow.", mid: "Partnership works when both speak plainly and give each other room.", low: "Partnership asks for maturity and good timing. Choose slowly, and build trust on purpose." },
  { id: "children", title: "Children and creation", houses: [5], karaka: ["Ju"], varga: 7, good: "Children, students or creative work bring joy and pride.", mid: "Creation takes its own time and repays attention.", low: "This part of life asks for patience, and for support that is easy to find when you ask." },
  { id: "home", title: "Home and peace of mind", houses: [4], karaka: ["Mo"], varga: 4, good: "Home is a source of strength, and property is favoured.", mid: "Home is good when you tend it. Settle one thing at a time.", low: "Peace at home has to be made, sometimes away from where you began." },
  { id: "learning", title: "Learning", houses: [5, 4], karaka: ["Me", "Ju"], varga: 24, good: "A strong mind for study; knowledge will feed you.", mid: "You learn best by doing and by teaching others.", low: "Formal study may wander. Follow what truly holds your attention, and finish it." },
  { id: "health", title: "Vitality and habits", houses: [1], karaka: ["Su", "Mo"], varga: 1, good: "Good natural energy. Protect it with ordinary habits.", mid: "Energy is fair and follows your routine closely.", low: "Energy dips when routine slips. Sleep, food and movement matter more for you than for most." },
  { id: "fortune", title: "Fortune, faith and teachers", houses: [9], karaka: ["Ju"], varga: 9, good: "Help arrives at the right time, often through teachers or elders.", mid: "Fortune follows effort. Good teachers are worth seeking out.", low: "You make your own luck. Belief is something you test and earn." },
];
const DWORD: Record<string, string> = { exalted: "in its strongest sign (exalted)", moolatrikona: "in its best sign", own: "in its own sign", "great-friend": "in a close friend's sign", friend: "in a friend's sign", neutral: "on neutral ground", enemy: "in an enemy's sign", "great-enemy": "in a strong enemy's sign", debilitated: "in its weakest sign (debilitated)" };

type Topic = (typeof AREAS)[number];
/** Everything the chart says for and against one part of life. */
function weigh(c: Chart, a: Topic, av: Ashtakavarga): { ev: Evidence[]; actors: Map<Graha, string>; score: number } {
  const ev: Evidence[] = [], add = (weight: number, text: string) => ev.push({ weight, text });
  const actors = new Map<Graha, string>();
  for (const h of a.houses) {
    const sign = signOfHouse(c, h), l = lordOf(c, h), p = c.p[l], label = `the ${ord(h)} lord ${n(l)}`;
    if (!actors.has(l)) actors.set(l, `rules your ${ord(h)} house`);
    if (strongDignity(p.dignity)) add(2, `${cap(label)} is ${DWORD[p.dignity]}`);
    else if (weakDignity(p.dignity)) { const up = lifted(c, l); add(up ? -1 : -2, `${cap(label)} is ${DWORD[p.dignity]}${up ? `, though this is eased: ${up.why}` : ""}`); }
    if ([6, 8, 12].includes(p.house) && p.house !== h) add(-1, `${cap(label)} sits in the ${ord(p.house)}, a demanding house`);
    else if ([1, 4, 5, 7, 9, 10, 11].includes(p.house)) add(1, `${cap(label)} sits in the ${ord(p.house)}, a helpful house`);
    else add(0, `${cap(label)} sits in the ${ord(p.house)}, which neither helps nor hinders`);
    if (p.combust) add(-1, `${cap(label)} is hidden in the Sun's light`);
    for (const g of inHouse(c, h)) {
      actors.set(g, `sits in your ${ord(h)} house`);
      if (g === l) continue;
      // What a planet is by nature, then what it is for this ascendant, then how strong it stands.
      const soft = benefic(c, g), role = lordship(c, g), sits = `is in the ${ord(h)}`, up = timed(c) ? `${SIGNS[c.ascSign].en} rising` : `a${/^A/.test(SIGNS[c.ascSign].en) ? "n" : ""} ${SIGNS[c.ascSign].en} Moon`;
      const p = c.p[g], fallen = p.dignity === "debilitated", ease = fallen ? lifted(c, g) : null;
      if (fallen || p.combust) {
        // A weak planet is never a support where it sits, unless its weakness is lifted; a hard planet that is weak is a burden.
        const how = [p.combust ? "hidden in the Sun's light" : "", fallen ? `in its weakest sign${ease ? `, though this is eased: ${ease.why}` : ""}` : ""].filter(Boolean).join(" and "), saved = ease && !p.combust;
        add(soft ? (saved ? 1 : 0) : saved && (role === "yoga" || role === "good") ? 0 : -1, `${n(g)} ${sits} but weak there: ${how}`);
      }
      else if (role === "yoga") add(2, `${n(g)}, the best planet for ${up}, ${sits}`);
      else if (strongDignity(c.p[g].dignity)) add(1, `${n(g)} ${sits}, ${DWORD[c.p[g].dignity]}`);
      else if (role === "good") add(1, `${n(g)}, which rules good houses for ${up}, ${sits}`);
      else if (soft && role === "bad") add(0, `${n(g)} ${sits}: gentle by nature, but it rules hard houses for ${up}`);
      else if (soft) add(1, `${n(g)}, a gentle planet, ${sits}`);
      else if ([3, 6, 10, 11].includes(h)) add(1, `${n(g)} ${sits}, where hard planets do good work`);
      else add(-1, `${n(g)}, a testing planet, ${sits}`);
    }
    if (p.house !== h && aspectsSign(c, l, sign)) add(1, `${cap(label)} looks at its own house and guards it`);
    if (l !== "Ju" && aspectsSign(c, "Ju", sign)) add(1, `Jupiter looks at the ${ord(h)} house`);
    if (l !== "Sa" && aspectsSign(c, "Sa", sign)) { const kind = lordship(c, "Sa"); add(kind === "yoga" || kind === "good" ? 0 : -1, `Saturn looks at the ${ord(h)} house, which slows and matures it`); }
    if (!timed(c)) continue; // the points count from the ascendant too
    const pts = av.sav[sign];
    if (pts >= 30) add(1, `The ${ord(h)} house holds ${pts} ashtakavarga points (28 is average)`);
    else if (pts <= 25) add(-1, `The ${ord(h)} house holds ${pts} ashtakavarga points (28 is average)`);
  }
  for (const k of a.karaka) {
    if (!actors.has(k)) actors.set(k, `is the natural planet of ${a.title.toLowerCase()}`);
    if (strongDignity(c.p[k].dignity)) add(1, `${n(k)}, its natural planet, is ${DWORD[c.p[k].dignity]}`);
    else if (weakDignity(c.p[k].dignity)) { const up = lifted(c, k); add(up ? 0 : -1, `${n(k)}, its natural planet, is ${DWORD[c.p[k].dignity]}${up ? `, though this is eased: ${up.why}` : ""}`); }
  }
  if (a.id === "marriage" && timed(c)) {
    const m = mangalDosha(c).strength;
    if (m === "full" || m === "mild") add(m === "full" ? -2 : -1, m === "full" ? "Mangal dosha stands in this chart, with nothing listed that eases it" : "Mangal dosha is present, in a mild form");
  }
  if (a.varga > 2) {
    const l = lordOf(c, a.houses[0]), s = vargaSign(a.varga, c.p[l].lon);
    const signs = Object.fromEntries(GRAHAS.map((g) => [g, vargaSign(a.varga, c.p[g].lon)])) as Record<Graha, number>, d = dignity(l, s, 15, signs);
    if (strongDignity(d)) add(1, `In the D${a.varga} chart ${n(l)} is ${DWORD[d]}`);
    else if (d === "debilitated") add(-1, `In the D${a.varga} chart ${n(l)} is ${DWORD[d]}`);
  }
  return { ev, actors, score: ev.reduce((s, e) => s + e.weight, 0) };
}
/** Bare scores for every part of life, for counting how they fall across many births (tools/rarity.mjs). */
export const areaScores = (c: Chart): Record<string, number> => { const av = ashtakavarga(c); return Object.fromEntries(AREAS.map((a) => [a.id, weigh(c, a, av).score])); };
/** Share of births with a lower score, half of the ties counted. */
export function rankOf(id: string, score: number, timed = true): number {
  const all = rarity as Partial<Record<"areas" | "untimed", Record<string, Record<string, number>>>>, t = (timed ? all.areas : all.untimed)?.[id] ?? {}, ks = Object.keys(t).map(Number);
  return ks.reduce((s, k) => s + (k < score ? t[k] : k === score ? t[k] / 2 : 0), 0);
}

function area(c: Chart, a: Topic, av: Ashtakavarga, periods: Period[], from: number): Area {
  const { ev, actors, score } = weigh(c, a, av), rank = rankOf(a.id, score, timed(c));
  // Judged against other births, not on a fixed scale: some houses score low in almost everyone.
  const verdict: Verdict = rank >= 0.78 ? "flows" : rank <= 0.15 ? "asks for care" : "steady";
  // Windows: sub-periods in the next twelve years where both lords belong to this area.
  const windows: Window[] = [], until = from + 12 * 365.25 * DAY_MS;
  if (timed(c)) for (const m of periods) for (const s of m.end > from && m.start < until ? subPeriods(m) : []) {
    if (s.end <= from || s.start >= until || !actors.has(m.lord) || !actors.has(s.lord)) continue;
    windows.push({ start: Math.max(s.start, from), end: s.end, lords: [m.lord, s.lord], why: m.lord === s.lord ? `${n(m.lord)} ${actors.get(m.lord)}` : `${n(m.lord)} ${actors.get(m.lord)}; ${n(s.lord)} ${actors.get(s.lord)}` });
  }
  const maha = timed(c) ? periods.find((m) => m.start <= from && m.end > from) : undefined, throughout = maha && actors.has(maha.lord) ? { lord: maha.lord, end: maha.end, why: actors.get(maha.lord)! } : null, lighter: Area["lighter"] = [];
  if (timed(c) && !windows.length) for (const m of periods) for (const s of m.end > from && m.start < until ? subPeriods(m) : []) if (s.end > from && s.start < until && actors.has(s.lord) && !actors.has(m.lord)) lighter.push({ start: Math.max(s.start, from), end: s.end, lord: s.lord, why: actors.get(s.lord)! });
  return { throughout, lighter: lighter.slice(0, 3), id: a.id, title: a.title, verdict, score, rank, houses: a.houses, lead: verdict === "flows" ? a.good : verdict === "steady" ? a.mid : a.low, evidence: ev.sort((x, y) => Math.abs(y.weight) - Math.abs(x.weight)), windows: windows.slice(0, 4) };
}
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

function planetLine(c: Chart, p: Placement): Statement & { graha: Graha } {
  const rules = housesRuled(c, p.id), because = [!timed(c) && p.id === "Mo" ? `The Moon was in ${SIGNS[p.sign].en}, in ${NAKSHATRAS[p.nak].en}` : `${n(p.id)} at ${Math.floor(p.deg)}° ${SIGNS[p.sign].en}, ${ord(p.house)} house, ${NAKSHATRAS[p.nak].en} quarter ${p.pada}`];
  if (rules.length) because.push(`It rules your ${rules.map(ord).join(" and ")} house${rules.length > 1 ? "s" : ""}: ${rules.map((h) => HOUSES[h - 1].area).join("; ")}`);
  let text = IN_HOUSE[p.id][p.house - 1];
  const extra: string[] = [];
  if (strongDignity(p.dignity)) extra.push(`It is ${DWORD[p.dignity]}, so it delivers well.`);
  if (p.dignity === "debilitated") extra.push("It is in its weakest sign (debilitated), so its gifts need practice and come later.");
  if (p.combust) extra.push("It is close to the Sun, so its voice is quieter than it should be.");
  if (p.retro && p.id !== "Ra" && p.id !== "Ke") extra.push("It was moving backward at birth, so this theme turns inward and is worked over more than once.");
  if (p.vargottama) extra.push("It holds the same sign in the navamsa, which steadies it.");
  if (p.bhava !== p.house) because.push(`By house middles it also leans into the ${ord(p.bhava)} house`);
  return { graha: p.id, title: `${n(p.id)} in the ${ord(p.house)}`, text: [text, ...extra].join(" "), because };
}

/** Build the whole reading as seen at `at` (ms). */
export function read(c: Chart, at: number): Reading {
  const av = ashtakavarga(c), periods = vimshottari(c), chain = timed(c) ? running(periods, at, 3) : [], l1 = lordOf(c, 1), p1 = c.p[l1], moon = c.p.Mo, nk = NAK_TEXT[moon.nak];
  const known = timed(c);
  const nature: Statement[] = [
    { title: `${SIGNS[c.ascSign].en} rising`, text: ASC[c.ascSign], because: [`The ascendant is ${Math.floor(c.asc % 30)}° ${SIGNS[c.ascSign].en}`] },
    { title: `Moon in ${SIGNS[moon.sign].en}`, text: MOON[moon.sign], because: [known ? `The Moon is ${Math.floor(moon.deg)}° ${SIGNS[moon.sign].en}, ${ord(moon.house)} house` : `The Moon was in ${SIGNS[moon.sign].en}`] },
    { title: `Born under ${NAKSHATRAS[moon.nak].en}`, text: `The birth star, the ${nk[0]}, belongs to ${nk[1]}. You are ${nk[2]}.`, because: [`Moon in ${NAKSHATRAS[moon.nak].en}, ${known ? `quarter ${moon.pada}, ` : ""}ruled by ${named(moon.nakLord)}`] },
    { title: known ? `Your ruling planet is ${named(l1)}` : `Your Moon's lord is ${named(l1)}`, text: `${cap(named(l1))} steers the chart from the ${ord(p1.house)} house${known ? "" : ", counted from the Moon"}, so much of your direction comes through ${HOUSES[p1.house - 1].area}.`, because: [`${n(l1)} rules ${SIGNS[c.ascSign].en} and is ${DWORD[p1.dignity]} in ${SIGNS[p1.sign].en}`] },
  ];
  const text = chain.map((p, i) => {
    const g = c.p[p.lord], rules = housesRuled(c, p.lord), touch = [...new Set([g.house, ...rules])].map((h) => HOUSES[h - 1].area).join("; ");
    return i === 0 ? `You are in the ${n(p.lord)} period (${GRAHA_NAMES[p.lord].sa} mahadasha), ${DASHA[p.lord]}. In your chart it touches ${touch}.`
      : i === 1 && p.lord === chain[0].lord ? `This is ${n(p.lord)}'s own opening stretch, so the theme is at its plainest.`
      : i === 1 ? `Within it runs ${n(p.lord)} (the antardasha), which colours these months with ${GRAHA_THEME[p.lord]} and touches ${touch}.` : p.lord === chain[1].lord ? `${n(p.lord)} also holds the shortest period now, so its colours are at their brightest.` : `The shortest period now belongs to ${named(p.lord)}: ${GRAHA_THEME[p.lord]}.`;
  });
  const maha = chain[0], next = maha ? periods[periods.indexOf(maha) + 1] ?? null : null;
  const areas = AREAS.map((a) => area(c, a, av, periods, at));
  const seen = new Set<Graha>(), practice = [...chain.slice(0, 2).map((p, i) => ({ graha: p.lord, why: i ? `${n(p.lord)} runs the shorter period inside it` : `${n(p.lord)} runs the present period` })), ...GRAHAS.filter((g) => weakDignity(c.p[g].dignity)).map((g) => ({ graha: g, why: `${n(g)} is ${DWORD[c.p[g].dignity]} at birth` }))]
    .filter((x) => !seen.has(x.graha) && seen.add(x.graha)).slice(0, 3).map((x) => ({ ...x, text: PRACTICE[x.graha] }));
  if (!known) nature.shift();
  const order = [...areas].sort((a, b) => b.rank - a.rank), low = (a: Area) => a.title[0].toLowerCase() + a.title.slice(1);
  return {
    headline: `${known ? `${SIGNS[c.ascSign].en} rising (${SIGNS[c.ascSign].sa} lagna), ` : ""}Moon in ${SIGNS[moon.sign].en} (${SIGNS[moon.sign].sa}), born under ${NAKSHATRAS[moon.nak].en}. This chart is strongest in ${low(order[0])}. It asks the most care in ${low(order[order.length - 1])}.`,
    nature, planets: GRAHAS.map((g) => planetLine(c, c.p[g])), areas, now: { chain, text, next }, yogas: yogas(c), doshas: doshas(c), practice, ashtakavarga: av,
  };
}
export { houseFrom, LORDS };

const begins = (c: Chart, p: Period) => vimshottari(c).filter((x) => x.lord === p.lord).map((x) => x.start).sort((x, y) => Math.abs(x - p.start) - Math.abs(y - p.start))[0];
/** How much a chart changes if the clock was wrong by a few minutes: the honest limit on what can be read. */
export function sensitivity(make: (ms: number) => Chart, ms: number, minutes = 4) {
  const a = make(ms - minutes * 60_000), b = make(ms), c = make(ms + minutes * 60_000), late = vimshottari(b)[4], same = (f: (x: Chart) => unknown) => f(a) === f(b) && f(b) === f(c);
  return {
    minutes, ascendant: same((x) => x.ascSign), navamsaAscendant: same((x) => vargaSign(9, x.asc)), dasamsaAscendant: same((x) => vargaSign(10, x.asc)), shashtiamsaAscendant: same((x) => vargaSign(60, x.asc)),
    // One and the same period is followed, since the list itself begins elsewhere if the Moon changes star.
    moonNakshatra: same((x) => x.p.Mo.nak), dashaShiftDays: Math.abs(begins(c, late) - begins(a, late)) / 2 / DAY_MS,
  };
}
