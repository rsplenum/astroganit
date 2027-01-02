import { readdirSync } from "node:fs";
import { expect, it } from "vitest";
import { everyRule, consult } from "../src/books/index.ts";
import { alone, ills, marked, slur, unsaid, type Line } from "../src/books/marks.ts";
import { YEAR_RULES } from "../src/books/tajika-year.ts";
import { tell } from "../src/books/tell.ts";

it("no line about illness or harm to the body reaches the ordinary report", async () => {
  const all = [...(await everyRule()), ...YEAR_RULES]; expect(all.length).toBeGreaterThan(25000);
  expect(all.filter((r) => !r.grave && (ills(r) || alone(r))).map((r) => r.id)).toEqual([]);
  expect(tell("1.1", "- health: Fever and a wound.")[0].grave).toBe("illness"); expect(tell("1.1", "- children: Distressed, and without children.")[0].grave).toBe("loss");
});
it("good news about health, and figures of speech, stay open", () => {
  const open = (says: string, tone = "good") => expect(marked<Line>({ says, tone }).grave, says).toBeUndefined();
  open("Illness is thrown off and health returns."); open("Free of illness, happy and sparing.", "mixed"); open("Blind in judgement, and blames good people.", "hard"); open("Ill will with brothers.", "hard");
  open("Trouble from thieves and the ruler.", "hard"); open("Skilled in weapons and song."); open("The danger of snakes shown by the Sun and Rahu is turned away.");
  expect(marked<Line>({ says: "Danger from poison at thirty-four.", tone: "good" }).grave).toBe("illness");
  expect(marked({ says: "Dies young.", tone: "hard", grave: "death" }).grave).toBe("death");
});
it("nobody is told of taking their own life, whatever is switched on", async () => {
  const held = [...(await everyRule()), ...YEAR_RULES].filter((r) => r.grave === "death" && unsaid(r)); expect(held.length).toBeGreaterThan(8);
  for (const r of held) expect(r.says).toMatch(/hand|hanging|noose|rope/);
  expect(consult.toString()).toContain("unsaid");
});
it("nobody is told of chastity, desire or a doubtful birth, whatever is switched on", async () => {
  const all = [...(await everyRule()), ...YEAR_RULES], held = all.filter(slur); expect(held.length).toBeGreaterThan(150);
  const BARRED = /\b(other (?:men's|people's) wives|others' wives|another's wife|paramour|prostitutes?|courtesans?|adulterer|unfaithful|unchaste|bad wom[ae]n|low wom[ae]n|bad wife|lustful|low birth|castes?|outcaste?|shudra|chandala)\b/i;
  expect(all.filter((r) => !unsaid(r) && BARRED.test(r.says)).map((r) => `${r.id}: ${r.says}`)).toEqual([]);
});
it("nobody is told whether a child is a boy or a girl, in any book, switched on or not", async () => {
  // India's Pre-Conception and Pre-Natal Diagnostic Techniques Act, 1994. A child is a child here; a verse that turns on the child's sex is not written down as a rule at all.
  const SEX = /\b(daughters?|sons?|grandsons?|grand-?daughters?|girls?|boys?|(?:fe)?male (?:child|children|issue|heirs?)|neither man nor woman)\b/i;
  const all = [...(await everyRule()), ...YEAR_RULES]; expect(all.length).toBeGreaterThan(28000);
  expect(all.filter((r) => SEX.test(r.says)).map((r) => `${r.id}: ${r.says}`)).toEqual([]);
  // The same for every sentence any file of the engine can hand out, whatever its shape, so a book added later is caught too. These few do not foretell a child.
  const FINE = /^(daughters|sons|a girl in an odd month|a girl with a pot of flowers|Give little girls a meal|Sister's or daughter's debt|trade, or a sister's or daughter's marriage)/;
  const found = new Set<string>(), seen = new Set<unknown>(), look = (x: unknown, at: string): void => {
    if (typeof x === "string") { if (SEX.test(x) && !FINE.test(x)) found.add(`${at}: ${x.slice(0, 120)}`); return; }
    if (x === null || typeof x !== "object" || seen.has(x) || ArrayBuffer.isView(x)) return; seen.add(x);
    for (const v of x instanceof Map ? x.values() : Object.values(x)) look(v, at);
  };
  const files = ["books", "deep"].flatMap((d) => readdirSync(new URL(`../src/${d}/`, import.meta.url)).filter((f) => f.endsWith(".ts")).map((f) => `../src/${d}/${f}`)); expect(files.length).toBeGreaterThan(60);
  for (const f of files) look(await import(/* @vite-ignore */ f), f);
  expect([...found]).toEqual([]);
});
