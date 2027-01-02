/** The Hindi and English meanings of the old verses agree with the Sanskrit, and with each other, on every planet, sign, house and number. */
import { execFileSync } from "node:child_process";
import { expect, test } from "vitest";
import { apart } from "../../words/meaning.ts";

const SA = "गुरुचन्द्रौ षष्ठगतौ";
test("the check sees a planet, a house, a sign or a number that went astray", () => {
  const good = { hi: "गुरु और चंद्र छठे भाव में हों तो 32 वर्ष की आयु होती है।", en: "Jupiter and the Moon in the sixth give a life of 32 years." };
  expect(apart(SA, good)).toEqual([]); expect(apart(SA, { ...good, en: good.en.replace("Moon", "Sun") }).join()).toMatch(/planet/);
  expect(apart(SA, { ...good, hi: good.hi.replace("छठे", "सातवें") }).length).toBe(2); expect(apart(SA, { ...good, en: good.en.replace("32", "23") }).join()).toMatch(/figures/);
  expect(apart("मेषे चन्द्रः", { hi: "चंद्र वृष में हो।", en: "The Moon in Taurus." }).join()).toMatch(/sign Ar/); expect(apart(SA, { ...good, hi: good.hi.replace("चंद्र", "चन्द्र") }).join()).toMatch(/nasal/);
});
test("every meaning we keep passes it, and holds no stock phrase", () => { expect(execFileSync("node", [new URL("../../../tools/meaning.mjs", import.meta.url).pathname], { encoding: "utf8" })).toMatch(/ 0 to look at/); });
