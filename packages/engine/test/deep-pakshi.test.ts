import { beforeAll, describe, expect, it } from "vitest";
import { eph } from "./load.ts";
import fx from "./fixtures/deep-kp.json" with { type: "json" };
import { makeChart } from "../src/chart.ts";
import { jdFromMs } from "../src/time.ts";
import { ACTS, BIRDS, birdBySound, birdOf, birthBird, pakshiAt, pakshiContest, pakshiDay, relation, yamaActs, yamaParts, type Act, type Bird } from "../src/deep/pakshi.ts";

const clock = (bird: Bird, yama: number, weekday: number, bright: boolean, night: boolean) => {
  // The book's nominal day: six to six, 144 minutes a yama.
  const from = 360 + (yama - 1) * 144, t = (m: number) => `${Math.floor(m / 60)}.${String(Math.round(m % 60)).padStart(2, "0")}`;
  return yamaParts(bird, yama - 1, weekday, bright, night, from, from + 144).map((p) => `${p.bird} ${p.act} ${t(p.end)}`);
};
describe("five birds against Pulippani's printed tables", () => {
  it("bright Sunday, vulture: the first yamas", () => {
    expect(clock("vulture", 1, 0, true, false)).toEqual(["vulture eat 6.30", "owl walk 7.06", "crow rule 7.54", "cock sleep 8.12", "peacock die 8.24"]);
    expect(clock("vulture", 2, 2, true, false)).toEqual(["vulture walk 9.00", "owl rule 9.48", "crow sleep 10.06", "cock die 10.18", "peacock eat 10.48"]);
    expect(clock("vulture", 3, 0, true, false)[0]).toBe("vulture rule 11.36");
    expect(clock("vulture", 5, 0, true, false)).toEqual(["vulture die 15.48", "owl eat 16.18", "crow walk 16.54", "cock rule 17.42", "peacock sleep 18.00"]);
  });
  it("dark Sunday: cock, owl, crow and vulture", () => {
    expect(clock("cock", 1, 0, false, false)).toEqual(["cock eat 6.48", "owl die 7.18", "peacock sleep 7.30", "crow rule 7.48", "vulture walk 8.24"]);
    expect(clock("cock", 2, 0, false, false)).toEqual(["cock die 8.54", "owl sleep 9.06", "peacock rule 9.24", "crow walk 10.00", "vulture eat 10.48"]);
    expect(clock("owl", 1, 2, false, false)).toEqual(["owl die 6.30", "peacock sleep 6.42", "crow rule 7.00", "vulture walk 7.36", "cock eat 8.24"]);
    expect(clock("crow", 1, 0, false, false)).toEqual(["crow rule 6.18", "vulture walk 6.54", "cock eat 7.42", "owl die 8.12", "peacock sleep 8.24"]);
    expect(clock("vulture", 2, 0, false, false).slice(0, 2)).toEqual(["vulture eat 9.12", "cock die 9.42"]);
  });
  it("the worked examples", () => {
    expect(birthBird(20, true)).toBe("cock"); // Uttara Ashadha, bright half
    const wed = yamaActs(3, true, false); // Wednesday 31 October 1984, bright half
    expect([wed[1].cock, wed[2].cock]).toEqual(["sleep", "die"]);
    expect(birthBird(10, true)).toBe("owl"); // Purva Phalguni, bright half
    expect(yamaActs(2, true, true)[1].owl).toBe("die"); // Tuesday night 21 May 1991
    expect([birdBySound("a", true), birdBySound("o", true), birdBySound("A", false), birdBySound("zz", true)]).toEqual(["vulture", "peacock", "cock", null]);
  });
  it("friendship, as the printed relation columns give it", () => {
    expect((["owl", "peacock", "crow", "vulture"] as Bird[]).map((b) => relation("cock", b, false))).toEqual(["friend", "friend", "enemy", "enemy"]);
    for (const bright of [true, false]) for (const a of BIRDS) { expect(BIRDS.filter((b) => relation(a, b, bright) === "friend").length).toBe(2); for (const b of BIRDS) expect(relation(a, b, bright)).toBe(relation(b, a, bright)); }
  });
});
describe("against PyJHora's table of 3500 parts", () => {
  it("birth birds, acts and the bird of every part agree; its lengths and some relations do not", () => {
    const wrong: string[] = [], lengths = new Set<string>(); let relations = 0;
    fx.birthBird.forEach((row, h) => row.forEach((b, s) => { if (BIRDS[b - 1] !== birthBird(s, h === 0)) wrong.push(`star ${s} ${h}`); }));
    for (const [key, rows] of Object.entries(fx.birds)) {
      const [half, weekday, bird] = key.split("-").map(Number);
      rows.forEach(([night, main, doer, act, length, rel], i) => {
        const y = Math.floor(i / 5) % 5, me = BIRDS[bird - 1], part = yamaParts(me, y, weekday - 1, half === 1, night === 1, 0, 144e6)[i % 5];
        if (yamaActs(weekday - 1, half === 1, night === 1)[y][me] !== ACTS[main] || part.bird !== BIRDS[doer] || part.act !== ACTS[act]) wrong.push(`${key} row ${i}`);
        lengths.add(`${half === 1 ? "bright" : "dark"} ${night ? "night" : "day"} ${ACTS[act]} ${Math.round(length * 144)}`);
        if (["enemy", "self", "friend"][rel] !== part.relation) relations++;
      });
    }
    expect(wrong).toEqual([]);
    // Ruling for the book: PyJHora has the bright day's and night's lengths exchanged, and uses the same ones in the dark half.
    expect([...lengths].filter((x) => x.startsWith("bright day")).sort()).toEqual(["bright day die 36", "bright day eat 30", "bright day rule 24", "bright day sleep 24", "bright day walk 30"]);
    expect([...lengths].filter((x) => x.startsWith("bright night")).sort()).toEqual(["bright night die 12", "bright night eat 30", "bright night rule 48", "bright night sleep 18", "bright night walk 36"]);
    // It reads the dark day with the bright half's friends (280 rows) and has 3 slips in the bright day.
    expect(relations).toBe(283);
  });
});
describe("a real day at a place", () => {
  const ms = Date.UTC(1990, 0, 1, 1, 0), jd = jdFromMs(ms);
  beforeAll(async () => { await eph.cover(jd - 3, jd + 3); });
  it("tiles sunrise to sunrise and ranks the best parts", () => {
    const c = makeChart(eph, ms, 28.6139, 77.209), me = birdOf(eph, c), day = pakshiDay(eph, c, 19800, me.bird)!;
    expect(me).toEqual({ bird: birthBird(c.p.Mo.nak, true), star: c.p.Mo.nak, bright: true });
    expect([day.weekday, day.yamas.length]).toEqual([0, 10]); // 6.30 in the morning is before sunrise, so Sunday still runs
    const parts = day.yamas.flatMap((y) => y.subs);
    expect(parts.length).toBe(50);
    parts.forEach((p, i) => { if (i) expect(p.start).toBe(parts[i - 1].end); });
    expect([parts[0].start, day.yamas[4].end, parts[49].end]).toEqual([day.sunrise, day.sunset, day.nextSunrise]);
    expect(day.best.length).toBeGreaterThan(3);
    expect(day.best[0].peak && day.best[0].act === "rule" && day.best[0].main === "rule").toBe(true);
    expect(day.best.every((b) => b.tone === "good")).toBe(true);
    const at = pakshiAt(day, ms)!; expect(at.yama.night && at.yama.yama === 5).toBe(true);
    expect(pakshiAt(day, day.nextSunrise + 1)).toBeNull();
    const acts = new Set<Act>(day.yamas.slice(0, 5).map((y) => y.act)); expect(acts.size).toBe(5);
    expect(pakshiContest(day, pakshiDay(eph, c, 19800, "crow")!, ms)).not.toBeNull();
    expect(JSON.parse(JSON.stringify(day))).toEqual(day);
  });
});
