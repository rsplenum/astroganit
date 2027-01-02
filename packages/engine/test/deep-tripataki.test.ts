import { expect, test } from "vitest";
import { JOINED, tripataki } from "../src/deep/tripataki.ts";
const S = (o: Record<string, number>) => ({ signs: { Su: 0, Mo: 0, Ma: 0, Me: 0, Ju: 0, Ve: 0, Sa: 0, Ra: 0, Ke: 0, ...o } }) as never;
test("every end has one line across and two slanted, and a line has two ends", () => {
  JOINED.forEach((l, i) => { expect(new Set(l).size).toBe(3); expect(l).not.toContain(i); for (const j of l) expect(JOINED[j]).toContain(i); expect(JOINED[l[0]][0]).toBe(i); });
});
test("the example in Madhukanta Jha's edition: fifteen years gone, Cancer rising", () => {
  // Counting a sign as one, sixteen leaves seven for the Moon and, by fours, a full four for the rest.
  const f = tripataki(S({ Su: 0, Mo: 1, Ma: 1, Me: 11, Ju: 9, Ve: 0, Sa: 6, Ra: 3, Ke: 9 }), 3, 15);
  expect(f.at).toEqual({ Su: 3, Mo: 7, Ma: 4, Me: 2, Ju: 0, Ve: 3, Sa: 9, Ra: 0, Ke: 6 }); expect(f.ends[0]).toBe(3);
  // Scorpio faces Pisces and is joined aslant to Sagittarius and Gemini. Mercury has moved to Gemini.
  expect(JOINED[4].map((i) => f.ends[i])).toEqual([11, 8, 2]); expect(f.strikes).toEqual([{ graha: "Me", kind: true, straight: false }]); expect(f.tone).toBe("kind");
});
test("the example in Sitaram's edition: twenty-one years gone, the Moon from Aquarius to Taurus", () => { expect(tripataki(S({ Mo: 10 }), 0, 21).at.Mo).toBe(1); });
test("the handbook's example: the thirty-seventh year leaves every planet where it was born, by either count", () => {
  const b = { Su: 0, Mo: 7, Ma: 5, Me: 0, Ju: 6, Ve: 1, Sa: 10, Ra: 9, Ke: 3 }; for (const w of ["sixes", "muktavali"] as const) expect(tripataki(S(b), 4, 36, w).at).toEqual(b);
});
