/** The old books for the library pages, put together once when the site is built: each verse with what it says, a chart where it holds, and how many births share it. */
import { bookOf, BOOKS, everyRule, type BookRule } from "@astroganit/engine/books/index.ts";
import examples from "@astroganit/engine/books/examples.json";
import rarity from "@astroganit/engine/books/rarity.json";
import { joined, type Meaning } from "../../../../packages/words/meaning.ts";
import NAMES from "../i18n/chapters.json";

export interface Verse { n: string; sa: string; head?: string; unsure?: boolean; /** An old translation that is out of copyright. */ en?: string; note?: string; /** What it says in Hindi and in English, written by us from the Sanskrit. */ mean?: Meaning }
export interface Chapter { n: number | string; title: string; en?: string | null; verses: Verse[] }
export interface Book { id: string; title: string; sanskrit: string; author: string; licence: string; source: string; translator?: string; chapters: Chapter[] }
const FILES = import.meta.glob<Book>("../../../../library/*.json", { eager: true, import: "default" }), MEANS = import.meta.glob<Record<string, Meaning>>("../../../../packages/words/meaning/*.json", { eager: true, import: "default" }), EX = examples as Record<string, string>, RARE = (rarity as unknown as { rules: Record<string, number> }).rules;
for (const b of Object.values(FILES)) joined(b, Object.entries(MEANS).find(([f]) => f.endsWith(`/${b.id}.json`))?.[1] ?? {});
/** What a reader should know before opening it. */
export const ABOUT: Record<string, string> = {
  bphs: "Taught, it says, by the sage Parashara to his pupil Maitreya. It was gathered over many centuries, and most of today's practice rests on it: the sixteen divisions, Vimshottari, ashtakavarga and the yogas.",
  bj: "Written at Ujjain in the sixth century, in some four hundred verses so tight that later books spend pages on one. Almost every rule after it answers to it.",
  lj: "The author's own short version of the Brihat Jataka, for a pupil in a hurry.",
  saravali: "A fuller telling of Varahamihira, with every planet in every sign, seen by every other planet.",
  phala: "A book from the South on results: houses, periods, transits and ashtakavarga, in clear verse that is still taught first in many homes.",
  jparijata: "The best of the older books gathered in one, with houses and yogas set out at length.",
  dvallabha: "On questions: the chart is cast for the moment someone asks, and it answers about a journey, a loss, rain or a marriage.",
  shat: "Fifty-six verses, and the whole craft of answering a question from the hour it is asked: what was lost and where it lies, when the traveller comes home, whether the matter will be done. Its author was Varahamihira's son.",
  samhita: "The sixth century's book of everything: the courses of the planets, rain and harvest, earthquakes, building, wells, gems, perfumes, birds. What this book says of weather and omens is where that part of the craft begins.",
  ssiddhanta: "The sums behind the almanac: how to find the Sun, Moon and planets, and foretell an eclipse, with whole numbers and a table of sines. Temple almanacs in the East still follow it, and our workbench can work it step by step.",
  mchintamani: "The book most families' good days come from, written at Kashi in 1600. Each rite has its chapter, and the wedding has the longest.",
  vivaha: "The author's small book on choosing the hour of a wedding.",
  yogayatra: "On when a king should march. Later writers took its rules for journeys of every kind.",
  krishi: "A farmer's almanac: how to read the year's rain from the sky, when to plough, when to sow.",
  vedanga: "The oldest book on time in the land, from before there were signs or weekdays: how to find the new Moons, the solstices and the star of the day, for the sake of the rites. It survives in two versions.",
  laghup: "Forty-two verses that hold the key to Vimshottari: how each planet's lordship turns its period good or hard.",
};
export const books: Book[] = ["bphs", "bj", "lj", "saravali", "phala", "jparijata", "dvallabha", "shat", "laghup", "mchintamani", "vivaha", "yogayatra", "samhita", "ssiddhanta", "vedanga", "krishi", ...Object.keys(FILES).map((f) => f.split("/").pop()!.slice(0, -5))].filter((b, i, a) => a.indexOf(b) === i).map((b) => Object.values(FILES).find((f) => f.id === b)!).filter((b) => b?.chapters.length);
export const english = (book: string, i: number) => (NAMES as Record<string, string[]>)[book]?.[i] ?? books.find((b) => b.id === book)?.chapters[i]?.en ?? "";
export const by = (b: Book) => (b.author === "not named" ? "its author is not named" : b.author.startsWith("after") ? b.author : `by ${b.author}`);
/** Verses of a book, or of one chapter, that have their meaning in Hindi and English. */
export const told = (b: Book, c?: Chapter) => (c ? [c] : b.chapters).reduce((s, q) => s + q.verses.filter((v) => v.mean).length, 0);
export const count = (b: Book) => b.chapters.reduce((s, c) => s + c.verses.length, 0);

export const rules = await everyRule();
const at = new Map<string, BookRule[]>(); for (const r of rules) { const k = `${bookOf(r)}.${r.at}`; (at.get(k) ?? at.set(k, []).get(k)!).push(r); }
export const rulesAt = (book: string, ch: Chapter["n"], v: string) => at.get(`${book}.${ch}.${v}`) ?? [];
export const rulesIn = (b: Book, c?: Chapter) => (c ? [c] : b.chapters).reduce((s, q) => s + q.verses.reduce((t, v) => t + rulesAt(b.id, q.n, v.n).length, 0), 0);
/** Books whose rules are read here but whose text is still under copyright or not yet checked, so it is not printed. */
export const unprinted = Object.entries(BOOKS).filter(([id]) => id !== "custom" && !books.some((b) => b.id === id)).map(([id, [title, by]]) => ({ title, by, rules: rules.filter((r) => bookOf(r) === id).length })).filter((b) => b.rules);

export interface Say { ids: string[]; name?: string; says: string; tone: string; grave: boolean; when: string; share: number | null }
const GRAVE: Record<string, string> = { death: "length of life", illness: "illness", loss: "ruin", conduct: "a person's character, in a way we do not repeat", birth: "someone's birth or parents", women: "women, in a way we do not repeat" };
/** What one verse says, each sentence once however many planets it is said of. Verses on death, illness and disgrace are printed and named, and never applied to anyone. */
export function sayings(book: string, ch: Chapter["n"], v: string): { says: Say[]; of: string[] } {
  const all = rulesAt(book, ch, v), out = new Map<string, Say>(), of = new Set<string>();
  for (const r of all) {
    if (r.grave) { of.add(GRAVE[r.grave]); continue; }
    const had = out.get(r.says); if (had) { had.ids.push(r.id); had.share = had.share === null || RARE[r.id] === undefined ? had.share : had.share + RARE[r.id]; if (EX[r.id] && (!had.when || EX[r.id].length < had.when.length)) had.when = EX[r.id]; }
    else out.set(r.says, { ids: [r.id], ...(r.name ? { name: r.name } : {}), says: r.says, tone: r.tone, grave: false, when: EX[r.id] ?? "", share: RARE[r.id] ?? null });
  }
  return { says: [...out.values()], of: [...of] };
}
export const births = (p: number | null, n: number) => (p === null || n > 1 ? "" : p <= 0 ? "" : p > 0.15 ? `${Math.round(p * 10)} in 10 births` : `1 in ${Math.round(1 / p).toLocaleString("en-IN")} births`);
