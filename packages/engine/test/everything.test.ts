import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { describe, expect, it } from "vitest";
import { everything, SECTIONS, type Birth } from "../src/deep/everything.ts";
import { eph } from "./load.ts";

const B: Birth = { year: 1990, month: 4, day: 14, hour: 6, minute: 25, lat: 18.52, lon: 73.86, zone: "Asia/Kolkata" }, at = Date.UTC(2027, 0, 2);
describe("one call for everything", () => {
  it("gives every section as plain JSON that survives a round trip", async () => {
    const all = await everything(eph, B, { at }), empty = SECTIONS.filter((s) => !s.shy && all[s.id] == null).map((s) => s.id);
    expect(empty).toEqual([]); expect(JSON.parse(JSON.stringify(all))).toEqual(all);
  });
  it("is the same every time, and an offset is as good as a name", async () => {
    const only = ["chart", "periods", "books"], a = await everything(eph, B, { at, only }), b = await everything(eph, { ...B, zone: "+05:30" }, { at, only });
    expect(b.chart).toEqual(a.chart); expect(b.periods).toEqual(a.periods); expect(b.books).toEqual(a.books);
  });
  it("gives the running chain, each inside the one before", async () => {
    const { periods } = (await everything(eph, B, { at, only: ["periods"], depth: 4 })) as { periods: { id: string; now: { start: number; end: number }[] }[] }, now = periods.find((p) => p.id === "vimshottari")!.now;
    expect(now).toHaveLength(4); for (const [i, s] of now.entries()) { expect(s.start).toBeLessThanOrEqual(at); expect(s.end).toBeGreaterThan(at); if (i) { expect(s.start).toBeGreaterThanOrEqual(now[i - 1].start - 1); expect(s.end).toBeLessThanOrEqual(now[i - 1].end + 1); } }
  });
  it("keeps the arithmetic of length of life and the grave verses out unless asked", async () => {
    const all = await everything(eph, B, { at, only: ["books", "periods"] }); expect(all).not.toHaveProperty("lifespan");
    const { everyRule } = await import("../src/books/index.ts"), grave = new Set((await everyRule()).filter((r) => r.grave).map((r) => r.id)); expect(grave.size).toBeGreaterThan(0);
    expect((all.books as { id: string }[]).filter((q) => grave.has(q.id))).toEqual([]);
    expect(await everything(eph, B, { at, only: ["lifespan"] })).toHaveProperty("lifespan");
  });
  it("names what it does not know", async () => { await expect(everything(eph, B, { only: ["horoscope"] })).rejects.toThrow(/No section called horoscope/); });
  it("answers from a terminal, west of Greenwich too", async () => {
    const run = promisify(execFile), { stdout } = await run(process.execPath, [new URL("../cli.ts", import.meta.url).pathname, "1985-07-21", "14:20", "40.71", "-74.01", "-04:00", "--only", "chart"], { maxBuffer: 1e7 });
    expect(JSON.parse(stdout).birth).toMatchObject({ ms: Date.UTC(1985, 6, 21, 18, 20), lon: -74.01 });
  });
});
