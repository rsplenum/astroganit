/** Faults found by independent checks, each held here so that it cannot come back. */
import { expect, test } from "vitest";
import { eph } from "./load.ts";
import { jdFromMs, makeChart, match, msFromJd } from "../src/index.ts";
import { goodDays, PURPOSES } from "../src/muhurta.ts";
import { eclipses, localEclipse } from "../src/deep/eclipses.ts";
import { find } from "../src/deep/elect.ts";
import { nameNumber } from "../src/deep/states.ts";
import { birthStar } from "../src/deep/points.ts";
import { sahams } from "../src/deep/sahams.ts";
const iso = (x: number) => new Date(x).toISOString().slice(5, 16), act = (id: string) => PURPOSES.find((p) => p.id === id)!, IST = "Asia/Kolkata";
test("a Moon that sets eclipsed is fasted for from the night before, not from the next sunset", async () => {
  const jd = jdFromMs(Date.UTC(2021, 4, 20)); await eph.cover(jd - 20, jd + 20);
  const s = localEclipse(eph, eclipses(eph, jd, jd + 15)[0], { lat: 43.65, lon: -79.38 }).sutak!; expect([iso(msFromJd(s.begins)), iso(msFromJd(s.ends))]).toEqual(["05-26T03:00", "05-26T09:46"]);
});
test("a day is read for the person all through, and only the hours good for them are kept", async () => {
  const who = { nak: 3, sign: 1, pada: 1 } as never, day = async (d: number) => (await goodDays(eph, act("begin"), { year: 2024, month: 2, day: d }, 1, 28.61, 77.21, IST, who))[0];
  const a = await day(26); expect(a.personal).toBe("supports"); expect(iso(a.best[0].start)).toBe("02-26T04:12");
  const b = await day(14); expect(b.personal).toBe("supports"); expect(iso(b.best.at(-1)!.end)).toBe("02-14T05:13");
});
test("no house is entered in Chaitra in the north (Muhurta Chintamani 13.4)", async () => { const h = (await goodDays(eph, act("home"), { year: 2024, month: 4, day: 20 }, 1, 28.61, 77.21, IST))[0]; expect(h.closed).toEqual([{ id: "month", month: 0 }]); });
test("a good stretch that crosses a star or a sign counts whole", async () => { const t = Date.UTC(2024, 0, 25), l = await find(eph, "first-rice", t, t + 2 * 36e5, 28.61, 77.21, IST, undefined, { most: 99 }); expect(l.some((x) => iso(x.start) === "01-25T01:33")).toBe(true); });
test("the hard th and dh of a name", () => expect(["ṭhākur", "ठाकुर", "ḍhola"].map(nameNumber)).toEqual([5, 5, 2]));
test("Mula has two poisoned spans, one by each book", async () => {
  const ms = Date.UTC(2000, 0, 6), jd = jdFromMs(ms); await eph.cover(jd - 3, jd + 3); const c = makeChart(eph, ms, 28.61, 77.21), v = birthStar(eph, c).spans.filter((s) => s.id === "visha");
  expect(c.p.Mo.nak).toBe(18); expect(v.map((s) => s.fromGhati)).toEqual([20, 56]); expect(v[1].holds).toBe(true);
});
test("above the polar circle the signs that never rise take no time", async () => {
  const ms = Date.UTC(1990, 5, 1, 12), jd = jdFromMs(ms); await eph.cover(jd - 3, jd + 3); for (const s of sahams(makeChart(eph, ms, 69.65, 18.96))) expect(s.fruitDays).toBeGreaterThanOrEqual(0);
});
test("the sign rule in a match is excused by friendship only when the nadi is clean (Muhurta Chintamani 6.32)", async () => {
  // Ashwini 1 and Uttara Phalguni 1: Aries and Leo, lords friends, one nadi.
  const at = async (star: number, from: number) => { for (let h = 0; h < 720; h++) { const ms = from + h * 36e5, jd = jdFromMs(ms); await eph.cover(jd - 1, jd + 1); const c = makeChart(eph, ms, 28.61, 77.21); if (c.p.Mo.nak === star && c.p.Mo.pada === 1) return c; } throw new Error("no such birth"); };
  const k = match(await at(0, Date.UTC(1990, 0, 1)), await at(11, Date.UTC(1992, 0, 1))).kootas.find((x) => x.id === "bhakoot")!; expect(k.got).toBe(0); expect(k.eased).toBeFalsy();
});
