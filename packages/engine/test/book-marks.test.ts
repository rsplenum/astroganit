import { expect, it } from "vitest";
import { everyRule, consult } from "../src/books/index.ts";
import { ills, marked, unsaid, type Line } from "../src/books/marks.ts";
import { YEAR_RULES } from "../src/books/tajika-year.ts";
import { tell } from "../src/books/tell.ts";

it("no line about illness or harm to the body reaches the ordinary report", async () => {
  const all = [...(await everyRule()), ...YEAR_RULES]; expect(all.length).toBeGreaterThan(25000);
  expect(all.filter((r) => !r.grave && ills(r)).map((r) => r.id)).toEqual([]);
  expect(tell("1.1", "- health: Fever and a wound.")[0].grave).toBe("illness");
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
