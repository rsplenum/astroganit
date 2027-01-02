import { describe, expect, it } from "vitest";
import { worldYear } from "../src/deep/world-year.ts";
import { eph } from "./load.ts";

const DELHI = { lat: 28.61, lon: 77.21 };
describe("the year and its council", () => {
  it("agrees with a printed almanac for 2025-26 on every office, by one of its two day rules", async () => {
    // Panchanga for the year Vishvavasu, as read out by the Hindu Council of Australia, India column.
    const y = await worldYear(eph, Date.UTC(2025, 6, 1), DELHI), printed = { mantri: "Mo", megha: "Su", sasya: "Me", sena: "Sa", dhana: "Ma", rasa: "Ve", dhanya: "Ma", nirasa: "Me", phala: "Sa" } as Record<string, string>;
    expect(y.king).toBe("Su"); expect(y.shaka).toBe(1947); expect(y.vikram).toBe(2082); expect(y.south).toBe(38); // Vishvavasu is the 39th.
    expect(y.council.filter((o) => o.planet !== printed[o.id] && o.midnight !== printed[o.id]).map((o) => o.id)).toEqual([]); expect(y.council.filter((o) => o.planet === printed[o.id]).length).toBe(7);
  });
  it("names the north's year as almanacs do: Kalayukta, the 52nd, in Vikram 2082", async () => { const y = await worldYear(eph, Date.UTC(2025, 6, 1), DELHI); expect(y.north).toBe(51); expect(new Date(y.northTurns).toISOString().slice(0, 7)).toBe("2025-04"); });
  it("works Krishi Parashara's arithmetic, and keeps the year's events inside it", async () => {
    for (let i = 0; i < 12; i++) {
      const y = await worldYear(eph, Date.UTC(1975 + i * 9, 8, 1), DELHI), k = (y.shaka * 3 + 2) % 7; expect(["Sa", "Su", "Mo", "Ma", "Me", "Ju", "Ve"][k]).toBe(y.krishi.king); expect(new Date(y.firstDay).getUTCMonth()).toBeGreaterThanOrEqual(2); expect(new Date(y.firstDay).getUTCMonth()).toBeLessThanOrEqual(3);
      for (const o of y.council) { expect(o.ms).toBeGreaterThan(y.opens); expect(o.ms).toBeLessThan(y.opens + 372 * 864e5); } expect([50, 80, 96, 100]).toContain(y.krishi.rain); expect(y.samhita.length).toBeGreaterThan(40);
    }
  });
});
