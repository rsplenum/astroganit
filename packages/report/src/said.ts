/** What the old books say of this chart, worked out once and shared by the parts that print it. */
import { bookOf, consult, everyRule, BOOKS, type BookRule, type More, type Said } from "../../engine/src/books/index.ts";
import type { Graha } from "@astroganit/engine";
import { moreOf } from "../../engine/src/books/more.ts";
import rarity from "../../engine/src/books/rarity.json" with { type: "json" };
import type { Ctx } from "./part.ts";

const RARE = rarity as unknown as { births: number; rules: Record<string, number>; topics: Record<string, number[]> };
/** Share of births, 0 to 1, whose books speak less well of this matter. */
export const placed = (topic: string, net: number): number | null => { const q = RARE.topics[topic]; if (!q) return null; const below = q.filter((v) => v < net).length, same = q.filter((v) => v === net).length; return (below + same / 2) / q.length; };
export interface Verse { n: string; sa: string; en?: string }
export interface Book { id: string; title: string; sanskrit: string; author: string; licence: string; source: string; chapters: { n: number | string; title: string; en?: string; verses: Verse[] }[] }
export interface Line { rule: BookRule; book: string; because: string[]; by: Graha[]; rare: number | null; /** Minutes the birth can move before it stops holding: earlier, later; 31 when it holds throughout. */ hold: [number, number] | null }
export interface Spoken { lines: Line[]; /** Left out because they speak of death, illness, disgrace and the like. */ left: number; /** Those left out. */ shut: BookRule[]; rules: number; more: More }

const kept = new WeakMap<Ctx, Promise<Spoken>>();
export const spoken = (x: Ctx): Promise<Spoken> => kept.get(x) ?? (kept.set(x, hear(x)), kept.get(x)!);
async function hear(x: Ctx): Promise<Spoken> {
  const more = moreOf(x.eph, x.c, x.day, x.offset), all = await consult(x.c, more), rare = RARE.rules;
  const use = all.filter((s) => x.pick.grave || !s.rule.grave), line = ({ rule, reason }: Said): Line => ({ rule, book: bookOf(rule), because: reason.because ?? [], by: reason.by, rare: rare[rule.id] ?? null, hold: null });
  const lines = use.map(line), lasting = lines.filter((l) => l.rule.kind !== "period"), open = new Map(lasting.map((l) => [l.rule.id, l]));
  // Move the birth two minutes at a time, each way, and note when a statement stops being true.
  const { Kit } = await import("../../engine/src/books/kit.ts"), still = { "-1": new Set(open.keys()), "1": new Set(open.keys()) } as Record<string, Set<string>>;
  for (const l of lasting) l.hold = [31, 31];
  for (let m = 2; m <= 30; m += 2) for (const dir of [-1, 1]) { const k = new Kit(x.cast(x.c.ms + dir * m * 60_000), more), set = still[dir]; for (const id of set) { const l = open.get(id)!; if (!l.rule.when(k)) { l.hold![dir < 0 ? 0 : 1] = m; set.delete(id); } } }
  return { lines, left: all.length - use.length, shut: all.filter((q) => !use.includes(q)).map((q) => q.rule), rules: (await everyRule()).length, more };
}
export const title = (b: string) => (BOOKS as unknown as Record<string, readonly [string, string]>)[b]?.[0] ?? b;
/** Where a rule is written, for the margin: "Phaladeepika 6.17". */
export const cite = (r: BookRule) => { const b = bookOf(r), m = /^(raman|practice)\.(.+)$/.exec(r.at); return m ? (m[1] === "raman" ? `Raman, Three Hundred Combinations, ${m[2]}` : "common practice") : `${title(b)} ${r.at}`; };
/** The Sanskrit of a rule's verse, in the reader's letters, or null where the library does not hold that book. */
export async function verseOf(x: Ctx, r: BookRule): Promise<string | null> {
  const b = await x.lib(bookOf(r)); if (!b) return null;
  const at = r.at.split("."), v = at.pop()!, ch = at.join("."), hit = b.chapters.find((c) => String(c.n) === ch)?.verses.find((q) => q.n === v);
  return hit ? x.L.verse(hit.sa) + " ॥" : null;
}
/** "1 in 40 births", "6 in 10 births". */
export const howRare = (p: number | null) => (p === null ? "" : p >= 0.15 ? `${Math.round(p * 10) === 10 ? "nearly all births" : `${Math.max(1, Math.round(p * 10))} in 10 births`}` : p <= 0 ? "fewer than 1 in 10,000 births" : `1 in ${1 / p >= 100 ? Math.round(1 / p / 10) * 10 : Math.round(1 / p)} births`);
export const holds = (h: [number, number] | null) => (!h || (h[0] > 30 && h[1] > 30) ? "" : `Ends if the birth was ${[h[0] <= 30 ? `${h[0]} min earlier` : "", h[1] <= 30 ? `${h[1]} min later` : ""].filter(Boolean).join(" or ")}.`);
