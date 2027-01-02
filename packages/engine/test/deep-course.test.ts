import { describe, expect, it } from "vitest";
import { nameNumber, numbers, yearNumber } from "../src/deep/numbers.ts";
import { courseSvg, strengthCourse } from "../src/deep/strength-course.ts";
import { eph } from "./load.ts";
describe("numbers and the course of strength", () => {
  it("adds dates and names as Cheiro does", () => {
    const n = numbers(1990, 4, 14, "JOHN"); expect([n.birth, n.fate]).toEqual([5, 1]); expect(n.name).toMatchObject({ total: 18, number: 9 }); expect(n.square).toEqual([2, 0, 0, 2, 0, 0, 0, 0, 2]);
    expect(nameNumber("Śrī")!.total).toBe(nameNumber("SRI")!.total); expect(nameNumber("123")).toBeNull(); expect(yearNumber(4, 14, 2027)).toBe(2);
  });
  it("follows each planet's strength, and agrees with the sky on turning back", async () => {
    const r = await strengthCourse(eph, Date.UTC(2026, 11, 1), Date.UTC(2027, 1, 28), { lat: 28.61, lon: 77.21 }, { step: 2, offsetSeconds: 19800 }); expect(r.days.length).toBe(45);
    // Jupiter and Mars are both turned back in January 2027; the Moon is strongest near full.
    const mid = r.days.find((d) => d.ms > Date.UTC(2027, 0, 20))!; expect(mid.back).toEqual(expect.arrayContaining(["Ma", "Ju"]));
    for (const d of r.days) for (const v of Object.values(d.ratio)) { expect(v).toBeGreaterThan(0.2); expect(v).toBeLessThan(3); }
    expect(courseSvg(r, { graha: {} as never, when: () => "x" }).inner).not.toMatch(/NaN|undefined/);
  });
});
