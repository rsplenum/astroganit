/** States of the planets. Witnesses: the verses, turned here into plain conditions written apart from the module, and the worked examples printed in four books (fixtures/deep-states.json).
 * PyJHora has no such tables, so it cannot be asked. */
import { beforeAll, expect, test } from "vitest";
import ex from "./fixtures/deep-states.json" with { type: "json" };
import pj from "./fixtures/deep-divisions.json" with { type: "json" };
import { eph } from "./load.ts";
import * as E from "../src/index.ts";
import * as S from "../src/deep/states.ts";
import { divisionOf } from "../src/deep/divisions.ts";

const G = E.GRAHAS, charts: E.Chart[] = [], rises: number[] = [];
beforeAll(async () => {
  for (const r of pj.rows as any[]) {
    const [y, m, d, h, mi, lat, lon, tz] = r.birth, ms = Date.UTC(y, m - 1, d, h, mi) - tz * 3600e3, jd = E.jdFromMs(ms);
    await eph.cover(jd - 3, jd + 3);
    const c = E.makeChart(eph, ms, lat, lon, { node: "true", yearDays: 365.256364, sunrise: "centre" });
    charts.push(c); rises.push(E.dayFacts(eph, c, tz * 3600)!.sunrise);
  }
});
/** A made-up chart: longitudes given, the rest from a real one. The Sun stands at 15° of its sign unless told. */
function sky(asc: number, lon: Partial<Record<E.Graha, number>>): E.Chart {
  const c = structuredClone(charts[0]), far: Record<E.Graha, number> = { Su: 75, Mo: 195, Ma: 75, Me: 75, Ju: 75, Ve: 75, Sa: 75, Ra: 75, Ke: 75, ...lon };
  c.asc = asc; c.ascSign = E.signOf(asc);
  for (const g of G) c.signs[g] = E.signOf(far[g]);
  for (const g of G) { const x = far[g], s = E.signOf(x); Object.assign(c.p[g], { lon: x, sign: s, deg: E.degIn(x), house: E.houseFrom(s, c.ascSign), nak: E.nakOf(x).index, dignity: E.dignity(g, s, E.degIn(x), c.signs), combust: false }); }
  return c;
}
const of = (c: E.Chart, g: E.Graha, o?: S.StateOptions) => S.planetStates(c, o).find((x) => x.id === g)!, ids = (x: { id: string }[]) => x.map((m) => m.id);

test("the twelve states of Shayana: every worked example in the books", () => {
  const bad = ex.shayanadi.flatMap((x) => { const r = S.shayanaNumbers(x), state = S.SHAYANA_STATES[r.state - 1].id, sub = r.sub === null ? null : S.SUB_STATES[r.sub].id; return r.total === x.total && state === x.state && sub === x.sub ? [] : [[x.source, r, state, sub]]; });
  expect(bad).toEqual([]); expect(ex.shayanadi.length).toBe(6);
});
test("the number of a name's first sound", () => {
  expect(ex.names.rows.flatMap((row, i) => row.split(" ").filter((ch) => S.nameNumber(ch) !== i + 1))).toEqual([]);
  expect(["Sanjay", "Hari", "Krishna", "Chandra", "Chhaya", "Shiva", "Bharat", "Om", "Priya", "Jnana", "सीता", "आनन्द"].map(S.nameNumber)).toEqual([4, 5, 1, 5, 1, 2, 1, 5, 3, 2, 4, 1]);
  expect(S.nameNumber("?")).toBeNull();
});
test("the twelve states for whole charts, worked again by hand", () => {
  const bad: unknown[] = [];
  charts.forEach((c, i) => {
    const a = S.shayanadi(c, { sunrise: rises[i], name: "Sa" })!, b = S.shayanadi(c, { sunrise: rises[i], by: "degree" })!, gh = Math.ceil((c.jdUT - rises[i]) * 60);
    expect(gh).toBeGreaterThan(0); expect(gh).toBeLessThanOrEqual(62);
    G.forEach((g, k) => {
      const d = c.p[g].lon % 30, star = Math.ceil(c.p[g].lon / (40 / 3)), moon = Math.ceil(c.p.Mo.lon / (40 / 3)), rest = moon + gh + Math.ceil(c.asc / 30);
      const n1 = ((k + 1) * star * Math.ceil((d * 9) / 30) + rest) % 12 || 12, n2 = ((k + 1) * star * Math.ceil(d) + rest) % 12 || 12, sub = (((n1 * n1 + 4) % 12) + [5, 2, 2, 3, 5, 3, 3, 4, 4][k]) % 3;
      if (a[g].number !== n1 || b[g].number !== n2 || a[g].sub!.id !== ["vicheshta", "drishti", "cheshta"][sub] || b[g].sub !== null) bad.push([i, g]);
    });
  });
  expect(bad).toEqual([]); expect(S.shayanadi(charts[0], {})).toBeNull();
});
test("age and wakefulness agree with depth.ts for every planet of twelve births", () => {
  const key: Record<string, string> = { Awake: "jagrat", Dreaming: "svapna", Asleep: "sushupti" }, bad: string[] = [];
  charts.forEach((c, i) => { const old = E.avasthas(c); for (const g of E.SEVEN) { const x = of(c, g); if (!old[g].age.startsWith(x.age.name) || key[old[g].awake] !== x.waking.id) bad.push(`${i} ${g}`); } });
  expect(bad).toEqual([]);
});
test("moods: where depth.ts differs from the verse", () => {
  // Exalted, own, great friend, friend, neutral and enemy agree. depth.ts also calls a great enemy's sign Vikala and the sign of fall Khala; BPHS 45.10 gives Vikala to a planet joined by a malefic
  // and Khala to one in a malefic's sign, and has no word for either of those two cases beyond Duhkhita, the enemy's sign.
  const same: Partial<Record<E.Dignity, string>> = { exalted: "dipta", moolatrikona: "svastha", own: "svastha", "great-friend": "mudita", friend: "shanta", neutral: "dina", enemy: "duhkhita" }, bad: string[] = [], differ = new Set<string>();
  charts.forEach((c, i) => { const old = E.avasthas(c); for (const g of E.SEVEN) {
    const p = c.p[g], now = ids(of(c, g).moods), want = same[p.dignity];
    if (want ? !now.includes(want) : p.dignity === "great-enemy" && !now.includes("duhkhita")) bad.push(`${i} ${g} ${p.dignity} ${now}`);
    if (now.includes("kopa") !== (g !== "Su" && p.sign === c.p.Su.sign)) bad.push(`${i} ${g} kopa`); // "joined with the Sun": the same sign, near or far
    if (!now.some((m) => old[g].mood.toLowerCase().startsWith(m === "kopa" ? "kop" : m))) differ.add(p.dignity);
  } });
  expect(bad).toEqual([]); expect([...differ].every((d) => d === "great-enemy" || d === "debilitated")).toBe(true); expect(differ.size).toBeGreaterThan(0);
});
test("moods of Parashara, one made-up sky for each", () => {
  expect(ids(of(sky(0, { Su: 10 }), "Su").moods)).toEqual(["dipta"]); expect(ids(of(sky(0, { Su: 145 }), "Su").moods)).toEqual(["svastha"]);
  // Jupiter in Aries: Mars is his friend by nature, and stands 3rd from him, so a great friend; Aries is a malefic's sign.
  expect(ids(of(sky(0, { Ju: 15 }), "Ju").moods)).toEqual(["mudita", "khala"]); expect(ids(of(sky(0, { Ju: 15, Ma: 16 }), "Ju").moods)).toEqual(["dina", "vikala", "khala"]);
  expect(ids(of(sky(0, { Ve: 100, Su: 118 }), "Ve").moods)).toContain("kopa"); const c = sky(0, { Ve: 100, Su: 91, Mo: 105 }); c.p.Ve.combust = true; expect(ids(of(c, "Ve").moods)).toContain("kopa"); const d = sky(0, { Ve: 118, Su: 121 }); d.p.Ve.combust = true; expect(ids(of(d, "Ve").moods)).not.toContain("kopa");
  expect(ids(of(sky(0, { Sa: 5, Ma: 130 }), "Sa", { moods: "shambhu" }).moods)).toEqual(expect.arrayContaining(["bhita", "khala", "dina"]));
  expect(ids(of(sky(0, { Sa: 5, Ma: 130 }), "Sa", { moods: "saravali" }).moods)).toContain("bhita"); expect(ids(of(sky(0, { Sa: 5, Ma: 130 }), "Sa", { moods: "phaladeepika" }).moods)).toEqual(expect.arrayContaining(["duhkhita", "atibhita"]));
});
test("Lajjita and the rest, one made-up sky for each", () => {
  const has = (c: E.Chart, g: E.Graha, id: string) => ids(of(c, g).lajjita).includes(id);
  // Aries rising, so Leo is the 5th.
  expect(has(sky(0, { Ju: 130, Sa: 131 }), "Ju", "lajjita")).toBe(true); expect(has(sky(30, { Ju: 130, Sa: 131 }), "Ju", "lajjita")).toBe(false); expect(has(sky(0, { Ju: 130, Ve: 131 }), "Ju", "lajjita")).toBe(false);
  expect(has(sky(0, { Ju: 95 }), "Ju", "garvita")).toBe(true); expect(has(sky(0, { Ju: 245 }), "Ju", "garvita")).toBe(true); expect(has(sky(0, { Ju: 260 }), "Ju", "garvita")).toBe(false);
  expect(has(sky(0, { Ve: 200, Sa: 201 }), "Ve", "kshudhita")).toBe(true);
  // Venus in watery Pisces, seen from Virgo by the Sun, her enemy; then Jupiter in Cancer looks at her too and eases it.
  const thirst = sky(0, { Ve: 340, Su: 160, Mo: 100, Ma: 20, Me: 20, Ju: 50, Sa: 20, Ra: 20, Ke: 20 }); expect(has(thirst, "Ve", "trishita")).toBe(true);
  const eased = sky(0, { Ve: 340, Su: 160, Mo: 100, Ma: 20, Me: 20, Ju: 105, Sa: 20, Ra: 20, Ke: 20 }); expect(has(eased, "Ve", "trishita")).toBe(false);
  expect(has(sky(0, { Ve: 200, Ju: 201 }), "Ve", "mudita")).toBe(true);
  const shaken = sky(0, { Me: 20, Su: 21, Sa: 200 }); expect(has(shaken, "Me", "kshobhita")).toBe(true); expect(has(sky(0, { Me: 20, Su: 21, Mo: 80 }), "Me", "kshobhita")).toBe(false); // from Libra the Moon would do it, as Mercury's enemy
  const n = of(sky(180, { Me: 20, Su: 21, Sa: 200 }), "Me").notes; expect(n.some((x) => x.grave && /partner/.test(x.text))).toBe(true);
});
test("in a division: signs, age and company are read there", () => {
  const c = charts[2], x = S.planetStates(c, { n: 9 }), bad: string[] = [];
  for (const p of x) { const d = divisionOf(9, c.p[p.id].lon), i = Math.min(4, Math.floor(d.deg / 6)); if (p.sign !== d.sign || p.age.id !== S.AGE_STATES[d.sign % 2 ? 4 - i : i].id) bad.push(p.id); }
  expect(bad).toEqual([]); expect(x.length).toBe(9);
  expect(S.planetStates(c, { n: 9, relations: "natural", relationsFrom: "division", moods: "phaladeepika" }).length).toBe(9);
  expect(of(sky(0, { Ma: 5 }), "Ma", { waking: "thirds" }).waking.id).toBe("jagrat"); expect(of(sky(0, { Ma: 35 }), "Ma", { waking: "thirds" }).waking.id).toBe("sushupti");
});
test("the Moon's moments and the 27 samayas", () => {
  const w = 360 / 27, at = (lon: number) => { const c = structuredClone(charts[0]); c.p.Mo.lon = lon; c.p.Mo.nak = Math.floor(lon / w + 1e-9); return S.moonMoments(c); };
  expect(ex.phaladeepika.rows.filter(([v, a, b, d]) => { const m = at(3 * w + ((v + 0.01) / 3600) * w); return m.kriya.number !== a || m.avastha.number !== b || m.vela.number !== d; })).toEqual([]);
  expect(ex.pravasa.rows.filter(([star, gh, n]) => at(star * w + ((gh + 0.01) / 60) * w).pravasa.number !== n)).toEqual([]);
  const m = at(1); expect([m.kriya.of, m.avastha.of, m.vela.of]).toEqual([60, 12, 36]);
  const s = S.samayas(sky((ex.samaya.ascendant - 1) * 30 + 5, { Mo: (ex.samaya.sign - 1) * 30 + 5 })); expect(s.Mo.number).toBe(ex.samaya.number); expect(s.Mo.name).toBe("Sambhoga");
});
test("every line that speaks of death or disease is marked, and the tables are whole", () => {
  const word = /\bdeath|\bdie|disease|\bill\b|illness|sores?\b|fever|pain|ache|wound|trembl|diges|\blife at risk|beheaded|poison|trouble in the feet|lameness|danger to|child's health/i;
  const all: { text: string; grave?: true }[] = [...Object.values(S.SHAYANA_EFFECTS).flat(), ...[S.AGE_STATES, S.WAKING_STATES, ...Object.values(S.MOODS), S.LAJJITA_STATES].flat().map((x) => ({ text: x.effect, grave: x.grave }))];
  expect(all.filter((x) => word.test(x.text) && !x.grave).map((x) => x.text)).toEqual([]);
  for (const g of G) expect(S.SHAYANA_EFFECTS[g].length).toBe(12);
  expect([S.MOODS.parashara, S.MOODS.shambhu, S.MOODS.phaladeepika, S.MOODS.saravali].map((x) => x.length)).toEqual([9, 10, 11, 9]);
  const s = S.shayanadi(charts[0], { sunrise: rises[0] })!, whole = [S.planetStates(charts[0]), s, S.shayanaNotes(charts[0], s), S.moonMoments(charts[0]), S.samayas(charts[0])];
  expect(JSON.parse(JSON.stringify(whole))).toEqual(whole);
});
test("general rules on the twelve states", () => {
  const c = sky(0, { Mo: 285, Ma: 225 }), s = S.shayanadi(c, { ghatikas: 10 })!, put = (g: E.Graha, id: string) => { s[g] = { ...s[g], ...S.SHAYANA_STATES.find((x) => x.id === id)! }; };
  for (const g of G) put(g, "sabha");
  expect(S.shayanaNotes(c, s)).toEqual([]);
  put("Mo", "kautuka"); put("Ma", "nidra"); put("Ju", "shayana");
  expect(S.shayanaNotes(c, s).map((x) => [x.planet, x.source, !!x.grave])).toEqual([["Mo", "BPHS 45.154", false], ["Ma", "BPHS 45.151-152", true], ["Ju", "BPHS 45.147", false]]);
});
