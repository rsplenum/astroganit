import { expect, test } from "vitest";
import { bookOf, everyRule } from "../src/books/index.ts";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

// The old books in library/: each is a file of chapters and numbered verses that the rest of the platform cites as "chapter.verse".
type Verse = { n: string; sa: string; en?: string; hi?: string; head?: string; note?: string };
type Book = { id: string; title: string; chapters: { n: number; title: string | null; en: string | null; verses: Verse[] }[] };
const dir = fileURLToPath(new URL("../../../library/", import.meta.url));
const files = readdirSync(dir).filter((f) => f.endsWith(".json") && f !== "index.json");
const books = files.map((f) => JSON.parse(readFileSync(dir + f, "utf8")) as Book);
const at = (b: Book, c: { n: number }, v: Verse) => `${b.id} ${c.n}.${v.n}`;
const every = <T>(f: (b: Book, c: Book["chapters"][number], v: Verse) => T | undefined) =>
  books.flatMap((b) => b.chapters.flatMap((c) => c.verses.flatMap((v) => f(b, c, v) ?? [])));

test("every book is named after its file, and every chapter has verses and a title in English", () => {
  expect(books.map((b) => `${b.id}.json`)).toEqual(files);
  for (const b of books) {
    const ns = b.chapters.map((c) => c.n);
    expect(ns, b.id).toEqual([...new Set(ns)].sort((x, y) => x - y));
    expect(b.chapters.filter((c) => !c.verses.length || !c.en?.trim()).map((c) => `${b.id} ${c.n}`)).toEqual([]);
  }
});

test("no two verses share a number, and a number is digits with at most one letter", () => {
  const seen = new Set<string>();
  expect(every((b, c, v) => { const k = at(b, c, v), twice = seen.has(k); seen.add(k); return twice || !/^\d+(\.\d+)*[a-z]?$/.test(v.n) ? k : undefined; })).toEqual([]);
});

test("no verse is empty, and none holds markup or stray characters", () => {
  const sa = /^[\u0900-\u097f\u1cd0-\u1cff\s()?\-]+$/;
  expect(every((b, c, v) => (sa.test(v.sa) && /[\u0905-\u0939]/.test(v.sa) ? undefined : `${at(b, c, v)}: ${v.sa.replace(/[\u0900-\u097f\s]/g, "")}`))).toEqual([]);
  expect(every((b, c, v) => ([v.en, v.hi, v.head, v.note].some((t) => t !== undefined && (!t.trim() || /[<>{}[\]|&_=]/.test(t))) ? at(b, c, v) : undefined))).toEqual([]);
});

test("no two chapters of a book share more than a few verses", () => {
  // A chapter pasted twice under two titles has happened in the source: BPHS, Phaladeepika and Jataka Parijata all had one.
  const shared: string[] = [];
  for (const b of books) {
    const where = new Map<string, Set<number>>(), pair = new Map<string, number>();
    for (const c of b.chapters) for (const v of c.verses) {
      const k = v.sa.replace(/[^\u0900-\u0963]/g, ""), s = where.get(k) ?? new Set();
      for (const o of s) if (o !== c.n) pair.set(`${o}+${c.n}`, (pair.get(`${o}+${c.n}`) ?? 0) + 1);
      where.set(k, s.add(c.n));
    }
    for (const [p, n] of pair) if (n > (b.id === "vedanga" ? 6 : 3)) shared.push(`${b.id} ${p}: ${n}`); // the two versions of the Vedanga Jyotisha do share verses
  }
  expect(shared).toEqual([]);
});

test("the numbers run on without a break, except where the book itself breaks them", () => {
  const known = JSON.parse(readFileSync(fileURLToPath(new URL("../../../tools/library/breaks.json", import.meta.url)), "utf8")) as Record<string, string[]>;
  for (const b of books) {
    const out: string[] = [];
    for (const c of b.chapters) {
      let prev = 0;
      for (const v of c.verses) {
        const nums = v.n.match(/\d+/g)!.map(Number);
        if (nums[0] !== prev + 1 || !/^\d+$/.test(v.n)) out.push(`${c.n}.${prev}>${v.n}`);
        prev = nums[nums.length - 1]!;
      }
    }
    expect(out, b.id).toEqual(known[b.id] ?? []);
  }
});

test("every rule names a verse that is in the library, for each book whose text we hold", async () => {
  const have = new Map(books.map((b) => [b.id, new Set(b.chapters.flatMap((c) => c.verses.map((v) => `${c.n}.${v.n}`)))]));
  const rules = (await everyRule()).filter((r) => have.has(bookOf(r)));
  expect(rules.length).toBeGreaterThan(2000);
  expect(rules.filter((r) => !have.get(bookOf(r))!.has(r.at)).map((r) => `${r.id} ${r.at}`)).toEqual([]);
});
