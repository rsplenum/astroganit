/** The patrika with no English: every word of it found in an old book, and not one Latin letter on its pages. */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { joined } from "../../words/meaning.ts";
import { beforeAll, expect, test } from "vitest";
import { PATRA, TERMS, YOGAS } from "../../words/patra.ts";
import { context, dossier } from "../../report/src/index.ts";
import { names } from "../../report/src/names.ts";
import { eph } from "./load.ts";

const ROOT = new URL("../../../", import.meta.url), read = (f: string) => readFileSync(new URL(f, ROOT), "utf8"), means = (f: string) => { const m = "packages/words/meaning/" + f; return existsSync(new URL(m, ROOT)) ? JSON.parse(read(m)) : {}; }, books: Record<string, any> = Object.fromEntries(readdirSync(new URL("library/", ROOT)).filter((f) => f.endsWith(".json")).map((f) => [f.slice(0, -5), joined(JSON.parse(read("library/" + f)), means(f))]));
/** Spelling of the nasal before a stop, and the marks between lines, do not matter here. */
const plain = (s: string) => s.replace(/[ङञणनम]्(?=[क-भ])/g, "ं").replace(/[।॥\s]+/g, " "), whole = plain(Object.values(books).flatMap((b) => b.chapters.flatMap((c: any) => [c.title ?? "", ...c.verses.map((v: any) => v.sa ?? "")])).join(" "));

test("every word of the patrika stands at the place it names in the old books", () => {
  const print: string[] = [], lost: string[] = [];
  for (const [k, [w, at]] of Object.entries(TERMS)) {
    if (at.startsWith("print")) { print.push(k); continue; }
    if (at.startsWith("parts: ")) { for (const p of at.slice(7).split(" ")) if (!whole.includes(plain(p))) lost.push(`${k}: ${p}`); continue; }
    const [b, r, n] = at.split(" "), ch = (c: string) => books[b]?.chapters.find((x: any) => String(x.n) === c), i = r.lastIndexOf(".");
    const text = r === "ch" ? ch(n)?.title : ch(r.slice(0, i))?.verses.find((v: any) => v.n === r.slice(i + 1))?.sa; if (!plain(text ?? "").includes(plain(w))) lost.push(`${k}: ${w} at ${at}`);
  }
  expect(lost).toEqual([]); expect(print.length).toBeLessThan(8);
});
test("the names of the yogas are the books' own", () => {
  // Names every pandit uses that stand in no book we hold.
  const KNOWN = ["Ubhayachari", "Shubha Veshi", "Maha Parivartana", "Neecha Bhanga Raja", "Budha Aditya", "Chatussagara", "Chatuhsagara"];
  expect(Object.entries(YOGAS).filter(([k, w]) => !KNOWN.includes(k) && !w.split(" ").every((x) => whole.includes(plain(x).replace(/्$/, "")))).map(([k]) => k)).toEqual([]);
});

const made: Record<string, any> = {};
beforeAll(async () => {
  for (const lang of PATRA) { const x = await context(eph, { name: "क", year: 1990, month: 1, day: 1, hour: 6, minute: 30, place: "क", lat: 28.6139, lon: 77.209, zone: "Asia/Kolkata" }, { style: "north", parts: "patra", now: Date.UTC(2027, 0, 2) }, names(lang, JSON.parse(read(`packages/words/names/${lang}.json`))), {}, async (b) => books[b] ?? null); made[lang] = await dossier(x); }
}, 120_000);
test("no Latin letter reaches a page, in any language it is made in", () => {
  // Codes the pages read and never print: a planet's letters, a colour, a side of a chart.
  const code = new Set(["g", "id", "tone", "style", "ground", "svg", "art"]), found = new Set<string>(); let seen = 0;
  const look = (v: unknown, at: string, key = ""): void => { if (typeof v === "string") { seen++; if (/[A-Za-z]/.test(v) && !code.has(key) && !/\.(signs|deg|retro|extra)(\.|$)/.test(at) && !["exalted", "moolatrikona", "own", "great-friend", "friend", "neutral", "enemy", "great-enemy", "debilitated", "varg"].includes(v)) found.add(`${at}: ${v.slice(0, 60)}`); } else if (v && typeof v === "object") for (const [k, w] of Object.entries(v)) look(w, `${at}.${k}`, k); };
  for (const lang of PATRA) for (const p of made[lang].parts) { look([p.title, p.sa, p.lead], `${lang} ${p.id}`); if (p.id !== "patrika") look(p.d, `${lang} ${p.id}`); }
  expect(seen).toBeGreaterThan(20_000); expect([...found]).toEqual([]); expect(PATRA.map((l) => made[l].parts.length)).toEqual(PATRA.map(() => 13));
});
test("the pages themselves hold no written word", () => {
  const dir = new URL("packages/report/typ/parts/", ROOT), files = readdirSync(dir).filter((f) => f.startsWith("pt-")); expect(files.length).toBe(12);
  const said = files.flatMap((f) => { const s = readFileSync(new URL(f, dir), "utf8").split("\n").filter((l) => !l.trim().startsWith("//")).join("\n"); return [...(s.match(/[\u0900-\u0dff]+/g) ?? []), ...(s.match(/\[[A-Za-z][a-z]+[^\]#]*\]/g) ?? [])].map((x) => `${f}: ${x}`); });
  expect(said).toEqual([]);
});
