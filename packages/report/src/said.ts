/** What the old books say of this chart, worked out once and shared by the parts that print it. */
import { bookOf, consult, everyRule, BOOKS, type BookRule, type More, type Said } from "../../engine/src/books/index.ts";
import type { Graha } from "@astroganit/engine";
import { moreOf } from "../../engine/src/books/more.ts";
import rarity from "../../engine/src/books/rarity.json" with { type: "json" };
import type { Ctx } from "./part.ts";
import type { Meaning } from "../../words/meaning.ts";
import { unsaid } from "../../engine/src/books/marks.ts";

const RARE = rarity as unknown as { births: number; rules: Record<string, number>; topics: Record<string, number[]> };
/** Share of births, 0 to 1, whose books speak less well of this matter. */
export const placed = (topic: string, net: number): number | null => { const q = RARE.topics[topic]; if (!q) return null; const below = q.filter((v) => v < net).length, same = q.filter((v) => v === net).length; return (below + same / 2) / q.length; };
export interface Verse { n: string; sa: string; en?: string; mean?: Meaning }
export interface Book { id: string; title: string; sanskrit: string; author: string; licence: string; source: string; chapters: { n: number | string; title: string; en?: string; verses: Verse[] }[] }
export interface Line { rule: BookRule; book: string; because: string[]; by: Graha[]; rare: number | null; /** Minutes the birth can move before it stops holding: earlier, later; 31 when it holds throughout. */ hold: [number, number] | null }
export interface Spoken { lines: Line[]; /** Minutes the birth can move, earlier and later, before another sign rises; 31 when it holds throughout. */ rise: [number, number]; /** Left out because they speak of death, illness, disgrace and the like. */ left: number; /** Those left out. */ shut: BookRule[]; rules: number; more: More }

const kept = new WeakMap<Ctx, Promise<Spoken>>();
export const spoken = (x: Ctx): Promise<Spoken> => kept.get(x) ?? (kept.set(x, hear(x)), kept.get(x)!);
async function hear(x: Ctx): Promise<Spoken> {
  const more = moreOf(x.eph, x.c, x.day, x.offset), all = await consult(x.c, more), rare = RARE.rules;
  const use = all.filter((s) => x.pick.grave || !s.rule.grave), line = ({ rule, reason }: Said): Line => ({ rule, book: bookOf(rule), because: reason.because ?? [], by: reason.by, rare: rare[rule.id] ?? null, hold: null });
  const lines = use.map(line), lasting = lines.filter((l) => l.rule.kind !== "period"), open = new Map(lasting.map((l) => [l.rule.id, l]));
  // Move the birth two minutes at a time, each way, and note when a statement stops being true.
  const { Kit } = await import("../../engine/src/books/kit.ts"), still = { "-1": new Set(open.keys()), "1": new Set(open.keys()) } as Record<string, Set<string>>;
  for (const l of lasting) l.hold = [31, 31]; const rise: [number, number] = [31, 31];
  for (let m = 2; m <= 30; m += 2) for (const dir of [-1, 1]) { const c = x.cast(x.c.ms + dir * m * 60_000), k = new Kit(c, more), set = still[dir], side = dir < 0 ? 0 : 1; if (rise[side] > 30 && c.ascSign !== x.c.ascSign) rise[side] = m; for (const id of set) { const l = open.get(id)!; if (!l.rule.when(k)) { l.hold![side] = m; set.delete(id); } } }
  return { lines, rise, left: all.length - use.length, shut: all.filter((q) => !use.includes(q)).map((q) => q.rule), rules: (await everyRule()).length, more };
}
export const title = (b: string) => (BOOKS as unknown as Record<string, readonly [string, string]>)[b]?.[0] ?? b;
/** The matters of life, as the report names them. */
export const MATTER: Record<string, string> = { self: "Body and bearing", character: "Character", mind: "Mind", learning: "Learning", wealth: "Money", family: "Family", siblings: "Brothers and sisters", home: "Home and land", mother: "Mother", father: "Father", children: "Children", rivals: "Rivals and debts", health: "Health", marriage: "Marriage", fortune: "Fortune", work: "Work", fame: "Name and honour", gains: "Gains and friends", travel: "Travel", release: "Faith and release", longevity: "Length of life" };
/** Where a rule is written, for the margin: "Phaladeepika 6.17". */
export const cite = (r: BookRule) => { const b = bookOf(r), m = /^(raman|practice)\.(.+)$/.exec(r.at); return m ? (m[1] === "raman" ? `Raman, Three Hundred Combinations, ${m[2]}` : "common practice") : `${title(b)} ${r.at}`; };
/** The tongue a verse's meaning is given in: English in the report, Hindi in the Hindi patrika, none yet in the other patrikas. */
export const tongue = (x: Ctx): keyof Meaning | null => (x.pick.parts !== "patra" || x.y ? "en" : x.L.lang === "hi" ? "hi" : null);
/** Where a rule stands, as one key for a whole verse. */
export const spot = (r: BookRule) => `${bookOf(r)} ${r.at}`;
const kinds = new Map<string, Promise<Set<string>>>(), held = (id: string, f: (r: BookRule) => unknown) => kinds.get(id) ?? (kinds.set(id, everyRule().then((all) => new Set(all.filter(f).map(spot)))), kinds.get(id)!), still = (r: BookRule) => r.grave || (r.topics.length && r.topics.every((t) => t === "longevity"));
/** Verses whose lines are said to nobody, even when the astrologer has asked for the grave ones. */
const never = () => held("never", unsaid);
/** The patrika goes into the client's hands with no word of ours, so a verse with anything hard in it stays out of it; the English report says hard things in its own words, and keeps back only verses on death, illness and disgrace. */
const shut = (x: Ctx) => (x.pick.parts === "patra" && !x.y ? held("hard", (r) => r.tone === "hard" || still(r)) : held("grave", still));
/** Whether the reader may be given the whole of this rule's verse. */
export const open = async (x: Ctx, r: BookRule) => !(await (x.pick.grave ? never() : shut(x))).has(spot(r));
const find = async (x: Ctx, r: BookRule) => { const b = await x.lib(bookOf(r)), i = r.at.lastIndexOf("."), ch = r.at.slice(0, i), n = r.at.slice(i + 1); return b?.chapters.find((c) => String(c.n) === ch)?.verses.find((q) => q.n === n); };
/** What a rule's verse says, in the reader's tongue, or nothing where we have not written it yet or he may not read all of it. */
export async function meant(x: Ctx, r: BookRule): Promise<string> { const t = tongue(x); return t && (await open(x, r)) ? ((await find(x, r))?.mean?.[t] ?? "") : ""; }
/** The Sanskrit of a rule's verse, in the reader's letters, or null where the library does not hold that book. */
export async function verseOf(x: Ctx, r: BookRule): Promise<string | null> {
  const hit = await find(x, r); return hit?.sa ? x.L.verse(hit.sa.trim().replace(/[।॥\s]+$/, "")) + " ॥" : null;
}
/** "1 in 40 births", "6 in 10 births". */
export const howRare = (p: number | null) => (p === null ? "" : p >= 0.15 ? `${Math.round(p * 10) === 10 ? "nearly all births" : `${Math.max(1, Math.round(p * 10))} in 10 births`}` : p <= 0 ? "fewer than 1 in 10,000 births" : `1 in ${1 / p >= 100 ? Math.round(1 / p / 10) * 10 : Math.round(1 / p)} births`);
/** When a statement ends with a small change of birth time. An end that comes with the rising sign itself is left to one line at the head of the part, or it would stand under every statement about a house. */
export const holds = (h: [number, number] | null, rise: [number, number] = [31, 31]) => { const at = (i: 0 | 1) => h && h[i] <= 30 && h[i] !== rise[i], l = [at(0) && `${h![0]} min earlier`, at(1) && `${h![1]} min later`].filter(Boolean); return l.length ? `Ends if the birth was ${l.join(" or ")}.` : ""; };
/** That one line, or nothing when the rising sign holds for half an hour each way. */
export const riseLine = (r: [number, number]) => { const l = [r[0] <= 30 && `${r[0]} minutes earlier`, r[1] <= 30 && `${r[1]} minutes later`].filter(Boolean); return l.length ? `Another sign rises if the birth was ${l.join(" or ")}, and what rests on the houses changes with it. Statements that end sooner say so in red.` : ""; };
const SMALL = new Set("a an the and or of in on to for with from by is are be has have this that its it who which as at no not but also very one own".split(" ")), stems = (t: string) => new Set(t.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((w) => w && !SMALL.has(w)).map((w) => w.replace(/(ings?|ed|es|s|ly)$/, "")));
/** Lines that say the same thing in nearly the same words become one, with every book that says it. The first keeps its wording. */
export function alike(lines: Line[]): { line: Line; also: Line[] }[] {
  const out: { line: Line; also: Line[]; words: Set<string> }[] = [];
  for (const line of lines) {
    const words = stems(line.rule.says), twin = out.find((o) => { if (o.line.rule.tone !== line.rule.tone) return false; const both = [...words].filter((w) => o.words.has(w)).length; return both / (words.size + o.words.size - both || 1) >= 0.7; });
    if (twin) twin.also.push(line); else out.push({ line, also: [], words });
  }
  return out.map(({ line, also }) => ({ line, also }));
}
